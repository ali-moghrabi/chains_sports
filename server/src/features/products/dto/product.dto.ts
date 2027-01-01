import { Transform, type TransformFnParams, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsHexColor,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PHOTO_URL } from '../../photos/photos.service.js';
import { APPARATUS, AUDIENCES, LEVELS, SOLD_AS } from '../schemas/product.schema.js';

const tidy = (value: unknown): unknown => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value);
const SingleSpaces = () =>
  Transform(({ value }: TransformFnParams): unknown => (Array.isArray(value) ? value.map(tidy) : tidy(value)));
const Trim = () => Transform(({ value }: TransformFnParams): unknown => (typeof value === 'string' ? value.trim() : value));
const lower = (text: unknown) => (typeof text === 'string' ? text.toLowerCase() : text);

const MAX_CENTS = 10_000_000;
const PRICE = 'Enter a price between $0.01 and $100,000';

/** A size in centimeters or a weight in kilograms, which can be left empty. */
const Measure = (label: string) => (target: object, key: string) => {
  IsOptional()(target, key);
  IsNumber({ maxDecimalPlaces: 2 }, { message: `${label} must be a number with up to 2 decimals` })(target, key);
  Min(0.01, { message: `${label} must be more than 0` })(target, key);
  Max(100_000, { message: `${label} is too large` })(target, key);
};

export class ColorDto {
  @SingleSpaces()
  @IsString()
  @IsNotEmpty({ message: 'Give every color a name' })
  @MaxLength(30, { message: 'Color names can be up to 30 characters' })
  name: string;

  @IsHexColor()
  @Matches(/^#[0-9a-f]{6}$/i, { message: 'Choose a color from the picker' })
  hex: string;
}

export class VariantDto {
  @IsOptional()
  @SingleSpaces()
  @IsString()
  size?: string | null;

  @IsOptional()
  @SingleSpaces()
  @IsString()
  color?: string | null;

  @IsOptional()
  @IsInt({ message: PRICE })
  @Min(1, { message: PRICE })
  @Max(MAX_CENTS, { message: PRICE })
  price?: number | null;

  @IsOptional()
  @IsInt({ message: 'Stock must be a whole number' })
  @Min(0, { message: "Stock can't be below 0" })
  @Max(1_000_000, { message: 'Stock is too large' })
  stock?: number | null;
}

/** Used to create a product and to save an edited one. */
export class SaveProductDto {
  @SingleSpaces()
  @IsString()
  @IsNotEmpty({ message: 'Enter a name' })
  @MaxLength(120, { message: 'Name can be up to 120 characters' })
  name: string;

  /** Made from the name when left out or empty. */
  @Transform(({ value }: TransformFnParams): unknown =>
    typeof value === 'string' ? value.trim().toLowerCase() || undefined : value,
  )
  @IsOptional()
  @MaxLength(140, { message: 'Web address can be up to 140 characters' })
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'Web address can only have letters, numbers and single dashes' })
  slug?: string;

  @Transform(({ value }: TransformFnParams): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() || undefined : value,
  )
  @IsOptional()
  @MaxLength(40, { message: 'Product code can be up to 40 characters' })
  @Matches(/^[A-Z0-9]+([-_./][A-Z0-9]+)*$/, { message: 'Product code can only have letters, numbers and - _ . /' })
  code?: string;

  @IsMongoId({ message: 'Choose a category' })
  category: string;

  @Trim()
  @IsString()
  @MaxLength(5000, { message: 'Description can be up to 5,000 characters' })
  description: string;

  /** In US cents. */
  @IsInt({ message: PRICE })
  @Min(1, { message: PRICE })
  @Max(MAX_CENTS, { message: PRICE })
  price: number;

  @IsIn(SOLD_AS, { message: 'Choose how it is sold' })
  soldAs: (typeof SOLD_AS)[number];

  @IsArray()
  @ArrayMaxSize(8, { message: 'A product can have up to 8 photos' })
  @ArrayUnique()
  @Matches(PHOTO_URL, { each: true, message: 'Add the photos again' })
  photos: string[];

  @IsArray()
  @ArrayMaxSize(12, { message: 'A product can have up to 12 colors' })
  @ArrayUnique((color: ColorDto) => lower(color?.name), { message: 'Two colors have the same name' })
  @ValidateNested({ each: true })
  @Type(() => ColorDto)
  colors: ColorDto[];

  @SingleSpaces()
  @IsArray()
  @ArrayMaxSize(20, { message: 'A product can have up to 20 sizes' })
  @ArrayUnique(lower, { message: 'Two sizes are the same' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true, message: "A size can't be empty" })
  @MaxLength(20, { each: true, message: 'Sizes can be up to 20 characters' })
  sizes: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(240)
  @ValidateNested({ each: true })
  @Type(() => VariantDto)
  variants: VariantDto[];

  @Trim()
  @IsString()
  @MaxLength(2000, { message: 'Size guide can be up to 2,000 characters' })
  sizeGuide: string;

  @IsArray()
  @ArrayUnique()
  @IsIn(AUDIENCES, { each: true })
  audiences: string[];

  @IsArray()
  @ArrayUnique()
  @IsIn(LEVELS, { each: true })
  levels: string[];

  @IsArray()
  @ArrayUnique()
  @IsIn(APPARATUS, { each: true })
  apparatus: string[];

  @SingleSpaces()
  @IsString()
  @MaxLength(200, { message: 'Material can be up to 200 characters' })
  material: string;

  @Trim()
  @IsString()
  @MaxLength(1000, { message: 'Care can be up to 1,000 characters' })
  care: string;

  @Measure('Length')
  lengthCm?: number | null;

  @Measure('Width')
  widthCm?: number | null;

  @Measure('Height')
  heightCm?: number | null;

  @Measure('Weight')
  weightKg?: number | null;

  @Measure('Maximum user weight')
  maxUserKg?: number | null;

  @IsBoolean()
  figCertified: boolean;

  @IsBoolean()
  featured: boolean;

  @IsBoolean()
  visible: boolean;
}

export class ListProductsDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  /** A main category also finds the products in its subcategories. */
  @IsOptional()
  @IsMongoId()
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page: number = 1;
}

export class ListStoreProductsDto {
  /** The category's part of its web address. A main category also shows its subcategories. */
  @IsOptional()
  @IsString()
  @MaxLength(140)
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page: number = 1;
}

export class DeleteProductsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200, { message: 'Delete up to 200 products at a time' })
  @ArrayUnique()
  @IsMongoId({ each: true })
  ids: string[];
}
