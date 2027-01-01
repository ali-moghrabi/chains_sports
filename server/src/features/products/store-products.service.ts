import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, QueryFilter, Types } from 'mongoose';
import { CategoriesService } from '../categories/categories.service.js';
import { onlyStored } from '../photos/photos.service.js';
import type { ListStoreProductsDto } from './dto/product.dto.js';
import { priceRange, Product, type ProductColor, type ProductVariant } from './schemas/product.schema.js';

const PAGE_SIZE = 24;
const RELATED = 4;
const NEW_FOR_MS = 14 * 24 * 60 * 60 * 1000;
/** The most of one variant a shopper can order at once. The real stock above it stays private. */
export const MOST_AT_ONCE = 10;

export type StoredProduct = Product & { _id: Types.ObjectId; createdAt: Date };
type CategoryLink = { name: string; slug: string };
/** A category that shoppers can see, with its main category when it is a subcategory. */
type Shelf = CategoryLink & { id: string; parent: (CategoryLink & { id: string }) | null };

/** What one product card shows. Prices are in US cents. */
export type StoreCard = {
  slug: string;
  name: string;
  category: string;
  /** The main photo, and the one that shows on hover. */
  photos: string[];
  priceFrom: number;
  priceTo: number;
  soldAs: Product['soldAs'];
  colors: ProductColor[];
  sizes: string[];
  isNew: boolean;
  soldOut: boolean;
};

export type StorePage = { products: StoreCard[]; total: number; page: number; pages: number };

export type StoreVariant = {
  size: string | null;
  color: string | null;
  price: number;
  /** How many can be ordered now, 10 at most. 0: sold out. */
  available: number;
};

export type StoreProduct = Pick<
  Product,
  | 'slug'
  | 'name'
  | 'description'
  | 'soldAs'
  | 'photos'
  | 'colors'
  | 'sizes'
  | 'sizeGuide'
  | 'audiences'
  | 'levels'
  | 'apparatus'
  | 'material'
  | 'care'
  | 'lengthCm'
  | 'widthCm'
  | 'heightCm'
  | 'weightKg'
  | 'maxUserKg'
  | 'figCertified'
> & {
  code: string | null;
  category: CategoryLink & { parent: CategoryLink | null };
  variants: StoreVariant[];
  isNew: boolean;
};

const link = ({ name, slug }: CategoryLink): CategoryLink => ({ name, slug });
const isNew = (product: StoredProduct) => Date.now() - product.createdAt.getTime() < NEW_FOR_MS;
export const available = ({ stock }: ProductVariant) => Math.min(stock ?? MOST_AT_ONCE, MOST_AT_ONCE);

/** Products as shoppers see them: only visible ones, in categories that are visible too. */
@Injectable()
export class StoreProductsService {
  constructor(
    @InjectModel(Product.name) private readonly products: Model<Product>,
    private readonly categories: CategoriesService,
  ) {}

  /** One page of products, newest first. */
  async list({ category, page }: ListStoreProductsDto): Promise<StorePage> {
    const all = await this.shelves();
    const shelves = category ? all.filter((shelf) => shelf.slug === category || shelf.parent?.slug === category) : all;
    if (category && !shelves.length) throw new NotFoundException('That category isn’t in the store');

    const filter = this.on(shelves);
    const [total, products] = await Promise.all([
      this.products.countDocuments(filter),
      this.cards(filter, all, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    ]);
    return { products, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }

  /** One product, with a few others from its category or, if there are too few, from the categories beside it. */
  async get(slug: string): Promise<{ product: StoreProduct; related: StoreCard[] }> {
    const [all, found] = await Promise.all([
      this.shelves(),
      this.products.findOne({ slug, visible: true }).lean<StoredProduct>(),
    ]);
    const shelf = found && all.find(({ id }) => found.category.equals(id));
    if (!shelf) throw new NotFoundException('That product isn’t in the store');

    const others = (shelves: Shelf[], limit: number) =>
      this.cards({ ...this.on(shelves), _id: { $ne: found._id } }, all, limit);
    const main = shelf.parent?.id ?? shelf.id;
    const beside = all.filter((other) => other !== shelf && (other.id === main || other.parent?.id === main));
    const related = await others([shelf], RELATED);
    if (related.length < RELATED && beside.length) related.push(...(await others(beside, RELATED - related.length)));
    return { product: this.toProduct(found, shelf), related };
  }

  /** The full records of these products, for an order. Leaves out what shoppers can't see. */
  async forOrder(slugs: string[]): Promise<StoredProduct[]> {
    return this.products.find({ ...this.on(await this.shelves()), slug: { $in: slugs } }).lean<StoredProduct[]>();
  }

  /** Every category in the store. One under a hidden main category is hidden as well. */
  private async shelves(): Promise<Shelf[]> {
    return (await this.categories.storeTree()).flatMap(({ children, ...main }) => [
      { ...main, parent: null },
      ...children.map((child) => ({ ...child, parent: main })),
    ]);
  }

  private on(shelves: Shelf[]): QueryFilter<Product> {
    return { visible: true, category: { $in: shelves.map(({ id }) => id) } };
  }

  private async cards(filter: QueryFilter<Product>, shelves: Shelf[], limit: number, skip = 0): Promise<StoreCard[]> {
    const names = new Map(shelves.map(({ id, name }) => [id, name]));
    const found = await this.products
      .find(filter)
      .select('slug name category photos price soldAs colors sizes variants createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean<StoredProduct[]>();
    return found.map((product) => ({
      slug: product.slug,
      name: product.name,
      category: names.get(product.category.toString()) ?? '',
      photos: onlyStored(product.photos).slice(0, 2),
      ...priceRange(product.price, product.variants),
      soldAs: product.soldAs,
      colors: product.colors,
      sizes: product.sizes,
      isNew: isNew(product),
      soldOut: product.variants.every((variant) => available(variant) === 0),
    }));
  }

  /** Names every field on purpose, so a private one added to products later doesn't reach shoppers by itself. */
  private toProduct(product: StoredProduct, shelf: Shelf): StoreProduct {
    return {
      slug: product.slug,
      name: product.name,
      code: product.code ?? null,
      category: { ...link(shelf), parent: shelf.parent && link(shelf.parent) },
      description: product.description,
      soldAs: product.soldAs,
      photos: onlyStored(product.photos),
      colors: product.colors,
      sizes: product.sizes,
      variants: product.variants.map((variant) => ({
        size: variant.size,
        color: variant.color,
        price: variant.price ?? product.price,
        available: available(variant),
      })),
      sizeGuide: product.sizeGuide,
      audiences: product.audiences,
      levels: product.levels,
      apparatus: product.apparatus,
      material: product.material,
      care: product.care,
      lengthCm: product.lengthCm,
      widthCm: product.widthCm,
      heightCm: product.heightCm,
      weightKg: product.weightKg,
      maxUserKg: product.maxUserKg,
      figCertified: product.figCertified,
      isNew: isNew(product),
    };
  }
}
