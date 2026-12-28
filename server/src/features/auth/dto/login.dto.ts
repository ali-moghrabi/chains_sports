import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { normalizeEmail } from './transforms.js';

export class LoginDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter your password' })
  @MaxLength(128, { message: 'Password can be up to 128 characters' })
  password: string;

  /** Keeps the shopper signed in after the browser closes. */
  @IsOptional()
  @IsBoolean()
  remember?: boolean;
}
