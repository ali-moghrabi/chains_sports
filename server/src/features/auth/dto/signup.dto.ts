import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { normalizeEmail, trim } from './transforms.js';

export class SignupDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Enter your name' })
  @MaxLength(80, { message: 'Name can be up to 80 characters' })
  name: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password needs at least 8 characters' })
  @MaxLength(128, { message: 'Password can be up to 128 characters' })
  password: string;
}
