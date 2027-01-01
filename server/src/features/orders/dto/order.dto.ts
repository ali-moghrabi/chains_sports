import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { toPhone } from '../../../common/phone.js';
import { trim } from '../../auth/dto/transforms.js';
import { MOST_AT_ONCE } from '../../products/store-products.service.js';
import { ORDER_STATUSES, type OrderStatus } from '../schemas/order.schema.js';

/** Lebanon's governorates. Keep the same as the website's lib/regions.ts. */
export const REGIONS = [
  'Beirut',
  'Mount Lebanon',
  'Keserwan-Jbeil',
  'North Lebanon',
  'Akkar',
  'Beqaa',
  'Baalbek-Hermel',
  'South Lebanon',
  'Nabatieh',
] as const;

const NOT_A_PHONE = 'Enter a phone number we can reach you on, like 71 234 567';

export class OrderItemDto {
  @Matches(/^[a-z0-9-]{1,160}$/)
  slug: string;

  @ValidateIf((item: OrderItemDto) => item.size !== null)
  @IsString()
  @MaxLength(80)
  size: string | null;

  @ValidateIf((item: OrderItemDto) => item.color !== null)
  @IsString()
  @MaxLength(80)
  color: string | null;

  @IsInt()
  @Min(1)
  @Max(MOST_AT_ONCE)
  quantity: number;

  /** What the shopper saw, in US cents. Only compared, never used: the price comes from the product. */
  @IsInt()
  @Min(1)
  price: number;
}

export class PlaceOrderDto {
  @IsUUID()
  requestId: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Your cart is empty' })
  @ArrayMaxSize(50, { message: 'Order up to 50 different products at a time' })
  @ArrayUnique((item: OrderItemDto | null) => JSON.stringify([item?.slug, item?.size, item?.color]))
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Enter your name' })
  @MaxLength(80)
  name: string;

  /** Arrives here as "+9613123456". */
  @Transform(({ value }) => (typeof value === 'string' && value.length <= 30 ? toPhone(value) : null))
  @IsString({ message: NOT_A_PHONE })
  phone: string;

  @IsIn(REGIONS, { message: 'Choose your region' })
  region: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Enter your city or village' })
  @MaxLength(80)
  city: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Enter your address' })
  @MaxLength(300)
  address: string;

  @Transform(trim)
  @IsString()
  @MaxLength(300)
  note: string;
}

/** Every answer names the version it answers, so nobody agrees to something they haven't seen. */
export class AnswerDto {
  @IsInt()
  @Min(1)
  version: number;
}

export class QuoteDto extends AnswerDto {
  /** In US cents. 0 is free delivery. */
  @IsInt({ message: 'Enter the delivery price' })
  @Min(0, { message: 'The delivery price can’t be below zero' })
  @Max(1_000_000, { message: 'The delivery price can be up to $10,000' })
  delivery: number;
}

export class StoreCancelDto extends AnswerDto {
  /** The customer sees it. */
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  reason: string;
}

export class ListMyOrdersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page: number = 1;
}

export class ListOrdersDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: OrderStatus;

  /** An order number or a phone number. */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page: number = 1;
}
