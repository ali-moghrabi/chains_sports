import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';

@Schema({ timestamps: true })
export class Category {
  @Prop({ type: String, required: true, trim: true, maxlength: 60 })
  name: string;

  /** The category's part of its web address, such as "leotards". */
  @Prop({ type: String, required: true, unique: true })
  slug: string;

  /** null for a main category. A subcategory can't have subcategories of its own. */
  @Prop({ type: SchemaTypes.ObjectId, ref: Category.name, default: null })
  parent: Types.ObjectId | null;

  /** Place among the categories with the same parent, lowest first. */
  @Prop({ type: Number, required: true })
  position: number;

  /** Hidden categories, and everything under them, stay out of the store. */
  @Prop({ type: Boolean, required: true, default: true })
  visible: boolean;
}

export type CategoryDocument = HydratedDocument<Category>;
export const CategorySchema = SchemaFactory.createForClass(Category);

// No two with the same name in one place. Strength 2 makes "Grips" and "grips" the same.
CategorySchema.index({ parent: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
