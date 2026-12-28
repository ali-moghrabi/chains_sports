import { Transform, type TransformFnParams } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const withoutSpaces = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.replace(/\s/g, '') : value;

/** Setup codes are shown as XXXX-XXXX-XXXX-XXXX, but may be typed any way. */
const bareSetupCode = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.replace(/[\s-]/g, '').toUpperCase() : value;

export class StartSetupDto {
  @Transform(bareSetupCode)
  @IsString()
  @IsNotEmpty({ message: 'Enter your setup code' })
  @MaxLength(64, { message: 'That setup code is too long' })
  setupCode: string;
}

export class CodeDto {
  @Transform(withoutSpaces)
  @Matches(/^[0-9]{6}$/, { message: 'Enter the 6 digits from your authenticator app' })
  code: string;
}

export class FinishSetupDto extends CodeDto {
  @Transform(bareSetupCode)
  @IsString()
  @IsNotEmpty({ message: 'Enter your setup code' })
  @MaxLength(64, { message: 'That setup code is too long' })
  setupCode: string;
}
