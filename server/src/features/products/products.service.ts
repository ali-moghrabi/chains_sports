import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { mongo, type Model, type QueryFilter, type Types } from 'mongoose';
import { toSlug, toWords } from '../../common/words.js';
import { Category } from '../categories/schemas/category.schema.js';
import { PhotosService } from '../photos/photos.service.js';
import type { ListProductsDto, SaveProductDto } from './dto/product.dto.js';
import { Product, type ProductVariant } from './schemas/product.schema.js';

const PAGE_SIZE = 24;
/** More words than anyone types to find a product. The rest are ignored. */
const MAX_WORDS = 6;

type Stored = Product & { _id: Types.ObjectId };

export type AdminProduct = Omit<Product, 'category' | 'searchWords' | 'code'> & {
  id: string;
  category: string;
  code: string | null;
};

/** What one row of the dashboard list shows. */
export type ProductRow = {
  id: string;
  name: string;
  code: string | null;
  category: string;
  photo: string | null;
  /** The cheapest and the most expensive variant, in US cents. */
  priceFrom: number;
  priceTo: number;
  /** All variants together. null when at least one isn't counted. */
  stock: number | null;
  visible: boolean;
  featured: boolean;
};

export type ProductPage = { products: ProductRow[]; total: number; page: number; pages: number };

const toRow = ({ _id, name, code, category, photos, price, variants, visible, featured }: Stored): ProductRow => {
  const prices = variants.map((variant) => variant.price ?? price);
  return {
    id: _id.toString(),
    name,
    code: code ?? null,
    category: category.toString(),
    photo: photos[0] ?? null,
    priceFrom: Math.min(...prices),
    priceTo: Math.max(...prices),
    stock: variants.reduce<number | null>(
      (sum, { stock }) => (sum === null || stock === null ? null : sum + stock),
      0,
    ),
    visible,
    featured,
  };
};

/** Puts the variants in order, and refuses a list that doesn't match the sizes and colors. */
const orderVariants = ({ sizes, colors, variants }: SaveProductDto): ProductVariant[] => {
  const key = (size: string | null, color: string | null) => JSON.stringify([size, color]);
  const given = new Map(variants.map((variant) => [key(variant.size ?? null, variant.color ?? null), variant]));
  const ordered = (colors.length ? colors.map((color) => color.name) : [null]).flatMap((color) =>
    (sizes.length ? sizes : [null]).map((size) => {
      const variant = given.get(key(size, color));
      if (!variant) throw new BadRequestException('Stock and prices don’t match the sizes and colors. Reload the page.');
      return { size, color, price: variant.price ?? null, stock: variant.stock ?? null };
    }),
  );
  if (ordered.length !== variants.length) {
    throw new BadRequestException('Stock and prices don’t match the sizes and colors. Reload the page.');
  }
  return ordered;
};

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectModel(Product.name) private readonly products: Model<Product>,
    @InjectModel(Category.name) private readonly categories: Model<Category>,
    private readonly photos: PhotosService,
  ) {}

  async onModuleInit() {
    await this.products.init();
  }

  /** One page of products, newest first. */
  async list({ search = '', category, page }: ListProductsDto): Promise<ProductPage> {
    const filter = await this.filter(search, category);
    if (!filter) return { products: [], total: 0, page: 1, pages: 1 };

    const read = (wanted: number) =>
      this.products
        .find(filter)
        .select('name code category photos price variants visible featured')
        .sort({ createdAt: -1, _id: -1 })
        .skip((wanted - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean<Stored[]>();
    const [total, found] = await Promise.all([this.products.countDocuments(filter), read(page)]);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    // After deleting everything on the last page, show the page that is now last.
    const shown = Math.min(page, pages);
    return { products: (shown === page ? found : await read(shown)).map(toRow), total, page: shown, pages };
  }

  async get(id: string): Promise<AdminProduct> {
    const product = await this.products.findById(id).lean<Stored>();
    if (!product) throw this.gone();
    return this.toAdmin(product);
  }

  async create(dto: SaveProductDto, adminId: string): Promise<AdminProduct> {
    const fields = await this.fields(dto);
    const created = await this.save(async () =>
      this.products.create({ ...fields, slug: dto.slug ?? (await this.freeSlug(dto.name)) }),
    );
    this.logger.log(`Admin ${adminId} created product ${created.id} (${created.slug})`);
    return this.toAdmin(created.toObject<Stored>());
  }

  async update(id: string, dto: SaveProductDto, adminId: string): Promise<AdminProduct> {
    const product = await this.products.findById(id);
    if (!product) throw this.gone();
    const before = [...product.photos];
    const fields = await this.fields(dto);
    await this.save(async () => {
      product.set({ ...fields, slug: dto.slug ?? (await this.freeSlug(dto.name, product._id)) });
      return product.save();
    });
    await this.photos.remove(before.filter((photo) => !dto.photos.includes(photo)));
    this.logger.log(`Admin ${adminId} changed product ${id} (${product.slug})`);
    return this.toAdmin(product.toObject<Stored>());
  }

  /** Deletes what still exists of these products, so repeating the request does no harm. */
  async remove(ids: string[], adminId: string): Promise<number> {
    const found = await this.products.find({ _id: { $in: ids } }).select('photos').lean<Stored[]>();
    const { deletedCount } = await this.products.deleteMany({ _id: { $in: ids } });
    await this.photos.remove(found.flatMap((product) => product.photos));
    this.logger.log(`Admin ${adminId} deleted ${deletedCount} product(s): ${ids.join(', ')}`);
    return deletedCount;
  }

  /**
   * Every typed word must be the start of a word in the product, or of a word in its
   * category's name. "Starts with" lets MongoDB jump to the place in its index, where
   * "contains" would make it read every product. null: nothing can match.
   */
  private async filter(search: string, category?: string): Promise<QueryFilter<Product> | null> {
    const words = toWords(search).slice(0, MAX_WORDS);
    if (search.trim() && !words.length) return null;
    if (!words.length && !category) return {};

    const all = await this.categories.find().select('name parent').lean<(Category & { _id: Types.ObjectId })[]>();
    const conditions: QueryFilter<Product>[] = words.map((word) => {
      const named = all.filter(({ name }) => toWords(name).some((part) => part.startsWith(word)));
      return {
        $or: [
          { searchWords: { $regex: `^${word}` } },
          ...(named.length ? [{ category: { $in: named.map(({ _id }) => _id) } }] : []),
        ],
      };
    });
    if (category) {
      const inside = all.filter(({ _id, parent }) => _id.equals(category) || parent?.equals(category));
      if (!inside.length) return null;
      conditions.push({ category: { $in: inside.map(({ _id }) => _id) } });
    }
    return { $and: conditions };
  }

  private async fields({ slug: _, ...dto }: SaveProductDto) {
    const variants = orderVariants(dto as SaveProductDto);
    if (!(await this.categories.exists({ _id: dto.category }))) {
      throw new BadRequestException('That category no longer exists. Choose another one.');
    }
    if (!(await this.photos.exist(dto.photos))) throw new BadRequestException('A photo is missing. Add it again.');
    return {
      ...dto,
      // Named even when empty, so that clearing a field in the form also clears it here.
      code: dto.code,
      lengthCm: dto.lengthCm ?? null,
      widthCm: dto.widthCm ?? null,
      heightCm: dto.heightCm ?? null,
      weightKg: dto.weightKg ?? null,
      maxUserKg: dto.maxUserKg ?? null,
      variants,
      searchWords: toWords(dto.name, dto.code ?? '', ...dto.colors.map((color) => color.name)),
    };
  }

  private async freeSlug(name: string, own?: Types.ObjectId): Promise<string> {
    const base = toSlug(name);
    if (!base) throw new BadRequestException('Add a web address in English letters or numbers');
    const taken = new Set(
      await this.products.distinct('slug', { slug: { $regex: `^${base}(-[0-9]+)?$` }, _id: { $ne: own } }),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
  }

  /** Turns the database's "already exists" into a message for the admin. */
  private async save<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (!(error instanceof mongo.MongoServerError) || error.code !== 11000) throw error;
      throw new ConflictException(
        error.keyPattern?.code
          ? 'Another product already has that product code'
          : 'Another product already uses that web address',
      );
    }
  }

  private toAdmin(product: Stored): AdminProduct {
    const { _id, searchWords: _, category, code, ...rest } = product;
    // Mongoose also keeps its own version number, which nobody needs.
    delete (rest as { __v?: number }).__v;
    return { id: _id.toString(), category: category.toString(), code: code ?? null, ...rest };
  }

  private gone() {
    return new NotFoundException('That product no longer exists. Someone may have deleted it.');
  }
}
