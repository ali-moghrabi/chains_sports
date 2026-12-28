import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { mongo, type Model, type Types } from 'mongoose';
import { toSlug } from '../../common/words.js';
import { Product } from '../products/schemas/product.schema.js';
import type { OrderCategoriesDto, SaveCategoryDto } from './dto/category.dto.js';
import { Category } from './schemas/category.schema.js';

export type AdminCategory = { id: string; name: string; slug: string; parent: string | null; visible: boolean };
export type StoreCategory = { id: string; name: string; slug: string; children: Omit<StoreCategory, 'children'>[] };

type Stored = Category & { _id: Types.ObjectId };

const toAdmin = ({ _id, name, slug, parent, visible }: Stored): AdminCategory => ({
  id: _id.toString(),
  name,
  slug,
  parent: parent?.toString() ?? null,
  visible,
});

@Injectable()
export class CategoriesService implements OnModuleInit {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    @InjectModel(Category.name) private readonly categories: Model<Category>,
    @InjectModel(Product.name) private readonly products: Model<Product>,
  ) {}

  async onModuleInit() {
    await this.categories.init();
  }

  /** Every category, hidden ones too, in store order. */
  async list(): Promise<AdminCategory[]> {
    const all = (await this.categories.find().sort({ position: 1, _id: 1 }).lean<Stored[]>()).map(toAdmin);
    // If a main category was deleted at the very moment one was added under it, the new
    // one shows as a main category instead of disappearing from the dashboard.
    const ids = new Set(all.map((category) => category.id));
    return all.map((category) => (category.parent && !ids.has(category.parent) ? { ...category, parent: null } : category));
  }

  /** What shoppers see: visible main categories with their visible subcategories. */
  async storeTree(): Promise<StoreCategory[]> {
    const visible = (await this.list()).filter((category) => category.visible);
    const under = (parent: string | null) =>
      visible.filter((category) => category.parent === parent).map(({ id, name, slug }) => ({ id, name, slug }));
    return under(null).map((main) => ({ ...main, children: under(main.id) }));
  }

  async create(dto: SaveCategoryDto, adminId: string): Promise<AdminCategory> {
    const parent = await this.findParent(dto.parent);
    const created = await this.save(async () =>
      this.categories.create({
        name: dto.name,
        slug: dto.slug ?? (await this.freeSlug(dto.name, parent)),
        parent: parent?._id ?? null,
        position: await this.nextPosition(parent),
        visible: dto.visible,
      }),
    );
    this.logger.log(`Admin ${adminId} created category ${created.id} (${created.slug})`);
    return toAdmin(created);
  }

  async update(id: string, dto: SaveCategoryDto, adminId: string): Promise<AdminCategory> {
    const category = await this.categories.findById(id);
    if (!category) throw this.gone();
    const parent = await this.findParent(dto.parent);
    if (parent) {
      if (parent._id.equals(category._id)) throw new BadRequestException("A category can't be inside itself");
      if (await this.categories.exists({ parent: category._id })) {
        throw new ConflictException('This category has subcategories, so it has to stay a main category');
      }
    }
    const moved = String(category.parent ?? '') !== String(parent?._id ?? '');
    await this.save(async () => {
      category.set({
        name: dto.name,
        slug: dto.slug ?? (await this.freeSlug(dto.name, parent, category._id)),
        parent: parent?._id ?? null,
        visible: dto.visible,
        ...(moved && { position: await this.nextPosition(parent) }),
      });
      return category.save();
    });
    this.logger.log(`Admin ${adminId} changed category ${id} (${category.slug})`);
    return toAdmin(category);
  }

  async order({ parent, ids }: OrderCategoriesDto, adminId: string): Promise<void> {
    const current = (await this.list()).filter((category) => category.parent === (parent ?? null));
    const known = new Set(current.map((category) => category.id));
    if (ids.length !== known.size || !ids.every((id) => known.has(id))) {
      throw new ConflictException('The categories have changed since you opened this page. Reload it and try again.');
    }
    if (!ids.length) return;
    await this.categories.bulkWrite(
      ids.map((id, position) => ({
        updateOne: { filter: { _id: id }, update: { $set: { position } } },
      })),
    );
    this.logger.log(`Admin ${adminId} reordered the categories under ${parent ?? 'the top'}`);
  }

  async remove(id: string, adminId: string): Promise<void> {
    if (await this.categories.exists({ parent: id })) {
      throw new ConflictException('Move or delete its subcategories first');
    }
    const products = await this.products.countDocuments({ category: id });
    if (products) {
      throw new ConflictException(
        `It still has ${products === 1 ? '1 product' : `${products} products`}. Move or delete ${products === 1 ? 'it' : 'them'} first.`,
      );
    }
    const removed = await this.categories.findByIdAndDelete(id);
    if (!removed) throw this.gone();
    this.logger.log(`Admin ${adminId} deleted category ${id} (${removed.slug})`);
  }

  private async findParent(id: string | null | undefined): Promise<Stored | null> {
    if (!id) return null;
    const parent = await this.categories.findById(id).lean<Stored>();
    if (!parent) throw new BadRequestException('That main category no longer exists');
    if (parent.parent) throw new BadRequestException('Choose a main category, not a subcategory');
    return parent;
  }

  private async nextPosition(parent: Stored | null): Promise<number> {
    const last = await this.categories.findOne({ parent: parent?._id ?? null }).sort({ position: -1 }).lean<Stored>();
    return last ? last.position + 1 : 0;
  }

  /** Tries "leotards", then "girls-leotards" under Girls, then adds a number. */
  private async freeSlug(name: string, parent: Stored | null, own?: Types.ObjectId): Promise<string> {
    const base = toSlug(name);
    if (!base) throw new BadRequestException('Add a web address in English letters or numbers');
    const full = parent ? `${parent.slug}-${base}` : base;
    const taken = new Set(
      await this.categories.distinct('slug', { slug: { $regex: `^(${base}|${full})(-[0-9]+)?$` }, _id: { $ne: own } }),
    );
    if (!taken.has(base)) return base;
    let slug = full;
    for (let n = 2; taken.has(slug); n++) slug = `${full}-${n}`;
    return slug;
  }

  /** Turns the database's "already exists" into a message for the admin. */
  private async save<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (!(error instanceof mongo.MongoServerError) || error.code !== 11000) throw error;
      throw new ConflictException(
        error.keyPattern?.slug
          ? 'Another category already uses that web address'
          : 'There is already a category with that name here',
      );
    }
  }

  private gone() {
    return new NotFoundException('That category no longer exists. Reload the page.');
  }
}
