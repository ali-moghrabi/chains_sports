import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
import { toPhone } from '../../../common/phone.js';
import { trim } from '../../auth/dto/transforms.js';

export class SaveSettingsDto {
  /** Arrives here as "+96171262186". */
  @Transform(({ value }) => (typeof value === 'string' && value.length <= 30 ? toPhone(value) : null))
  @IsString({ message: 'Enter a WhatsApp number like 71 234 567, or with its country code' })
  whatsapp: string;

  @IsBoolean()
  emailOnConfirm: boolean;

  @IsBoolean()
  emailOnCancel: boolean;

  @IsBoolean()
  ordersOpen: boolean;

  @Transform(trim)
  @IsString()
  @MaxLength(200, { message: 'Keep the message under 200 characters' })
  closedMessage: string;

  /** In US cents. */
  @IsInt({ message: 'Enter the minimum order as an amount in dollars' })
  @Min(0, { message: 'The minimum order can’t be below zero' })
  @Max(1_000_000, { message: 'The minimum order can be up to $10,000' })
  minOrder: number;
}
