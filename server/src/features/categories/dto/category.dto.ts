import { Transform, type TransformFnParams } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const singleSpaces = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

/** An empty web address counts as not given. */
const slugText = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() || undefined : value;

/** Used to create a category and to save an edited one. */
export class SaveCategoryDto {
  @Transform(singleSpaces)
  @IsString()
  @IsNotEmpty({ message: 'Enter a name' })
  @MaxLength(60, { message: 'Name can be up to 60 characters' })
  name: string;

  /** Made from the name when left out. */
  @Transform(slugText)
  @IsOptional()
  @MaxLength(80, { message: 'Web address can be up to 80 characters' })
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'Web address can only have letters, numbers and single dashes' })
  slug?: string;

  /** The main category it belongs to. Left out or null: it is a main category itself. */
  @IsOptional()
  @IsMongoId({ message: 'Choose a main category from the list' })
  parent?: string | null;

  @IsBoolean()
  visible: boolean;
}

export class OrderCategoriesDto {
  /** Whose subcategories to order. Left out or null: the main categories. */
  @IsOptional()
  @IsMongoId()
  parent?: string | null;

  /** Every category in that place, in the new order. */
  @IsArray()
  @ArrayMaxSize(500)
  @ArrayUnique()
  @IsMongoId({ each: true })
  ids: string[];
}
