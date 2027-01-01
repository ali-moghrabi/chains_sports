import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';
import { Category } from '../../categories/schemas/category.schema.js';

export const SOLD_AS = ['piece', 'pair', 'set', 'pack'] as const;
export const AUDIENCES = ['girls', 'boys', 'women', 'men'] as const;
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const APPARATUS = [
  'floor',
  'vault',
  'uneven-bars',
  'balance-beam',
  'pommel-horse',
  'still-rings',
  'parallel-bars',
  'high-bar',
  'rhythmic',
  'trampoline',
] as const;

@Schema({ _id: false })
export class ProductColor {
  @Prop({ type: String, required: true })
  name: string;

  /** Such as #f5b800. */
  @Prop({ type: String, required: true })
  hex: string;
}

/** One thing a shopper can pick: a size in a color. */
@Schema({ _id: false })
export class ProductVariant {
  /** null when the product has no sizes. */
  @Prop({ type: String, default: null })
  size: string | null;

  /** The name of one of the product's colors, or null when it has none. */
  @Prop({ type: String, default: null })
  color: string | null;

  /** In US cents. null: the product's own price. */
  @Prop({ type: Number, default: null, min: 1 })
  price: number | null;

  /** How many are left. null: not counted, so it can always be ordered. */
  @Prop({ type: Number, default: null, min: 0 })
  stock: number | null;
}

@Schema({ timestamps: true })
export class Product {
  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  name: string;

  /** The product's part of its web address. */
  @Prop({ type: String, required: true, unique: true })
  slug: string;

  /** The shop's own product code (SKU). Left out when there is none. */
  @Prop({ type: String })
  code?: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: Category.name, required: true })
  category: Types.ObjectId;

  @Prop({ type: String, default: '' })
  description: string;

  /** In US cents, so sums are always exact. */
  @Prop({ type: Number, required: true, min: 1 })
  price: number;

  @Prop({ type: String, enum: SOLD_AS, default: 'piece' })
  soldAs: (typeof SOLD_AS)[number];

  /** Addresses given by PhotosService. The first one is the main photo. */
  @Prop({ type: [String], default: [] })
  photos: string[];

  @Prop({ type: [SchemaFactory.createForClass(ProductColor)], default: [] })
  colors: ProductColor[];

  @Prop({ type: [String], default: [] })
  sizes: string[];

  /** Every size in every color. A product without either has exactly one. */
  @Prop({ type: [SchemaFactory.createForClass(ProductVariant)], required: true })
  variants: ProductVariant[];

  @Prop({ type: String, default: '' })
  sizeGuide: string;

  @Prop({ type: [String], enum: AUDIENCES, default: [] })
  audiences: string[];

  @Prop({ type: [String], enum: LEVELS, default: [] })
  levels: string[];

  @Prop({ type: [String], enum: APPARATUS, default: [] })
  apparatus: string[];

  @Prop({ type: String, default: '' })
  material: string;

  @Prop({ type: String, default: '' })
  care: string;

  @Prop({ type: Number, default: null })
  lengthCm: number | null;

  @Prop({ type: Number, default: null })
  widthCm: number | null;

  @Prop({ type: Number, default: null })
  heightCm: number | null;

  @Prop({ type: Number, default: null })
  weightKg: number | null;

  /** The heaviest user the equipment may carry. */
  @Prop({ type: Number, default: null })
  maxUserKg: number | null;

  /** Certified by the International Gymnastics Federation for competitions. */
  @Prop({ type: Boolean, default: false })
  figCertified: boolean;

  @Prop({ type: Boolean, default: false })
  featured: boolean;

  /** Hidden products stay out of the store. */
  @Prop({ type: Boolean, required: true, default: true })
  visible: boolean;

  /** Lowercase words of the name, code and colors. Search looks here, never at the texts themselves. */
  @Prop({ type: [String], default: [], select: false })
  searchWords: string[];
}

/** The cheapest and the most expensive variant, in US cents. */
export const priceRange = (price: number, variants: ProductVariant[]) => {
  const prices = variants.map((variant) => variant.price ?? price);
  return { priceFrom: Math.min(...prices), priceTo: Math.max(...prices) };
};

export type ProductDocument = HydratedDocument<Product>;
export const ProductSchema = SchemaFactory.createForClass(Product);

// Two products can't share a code, but many can have none.
ProductSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: 'string' } } });
// The dashboard list, newest first: all products, or those of some categories.
ProductSchema.index({ createdAt: -1, _id: -1 });
ProductSchema.index({ category: 1, createdAt: -1, _id: -1 });
ProductSchema.index({ searchWords: 1 });
