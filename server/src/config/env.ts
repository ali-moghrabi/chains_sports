import { plainToInstance, Transform } from 'class-transformer';
import { IsInt, IsString, Matches, Max, Min, MinLength, validateSync } from 'class-validator';

export class Env {
  @IsString()
  @Matches(/^mongodb(\+srv)?:\/\//, { message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://' })
  MONGODB_URI: string;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  /** Encrypts the customers' names, phones and addresses in orders, and signs every order. */
  @IsString({ message: 'ORDERS_SECRET is missing' })
  @MinLength(32, { message: 'ORDERS_SECRET needs at least 32 characters' })
  ORDERS_SECRET: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  /** Opens the Vercel Blob store with the product photos. Empty: everything works except uploading photos. */
  @Matches(/^(vercel_blob_rw_\w+)?$/, { message: 'BLOB_READ_WRITE_TOKEN must start with vercel_blob_rw_' })
  BLOB_READ_WRITE_TOKEN: string = '';

  /** The store's main email address. Emails come from it, and the shop's own arrive at it. Empty: everything works except emails. */
  @Matches(/^([^\s@]+@[^\s@]+\.[^\s@]+)?$/, { message: 'GMAIL_USER must be an email address' })
  GMAIL_USER: string = '';

  /** An app password, not the password of the account. Google shows it with spaces, which don't count. */
  @Transform(({ value }) => String(value ?? '').replace(/\s/g, ''))
  @Matches(/^([a-z]{16})?$/i, { message: 'GMAIL_APP_PASSWORD must be the 16 letters of a Google app password' })
  GMAIL_APP_PASSWORD: string = '';

  /** The website's address, for the links in emails. */
  @Matches(/^https?:\/\/[^\s/]+\/?$/, { message: 'SITE_URL must look like https://example.com' })
  SITE_URL: string = 'http://localhost:3000';
}

/** Stops the app at startup, with a readable message, when .env is incomplete. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { enableImplicitConversion: true, exposeDefaultValues: true });
  const problems = validateSync(env).flatMap((error) => Object.values(error.constraints ?? {}));
  if (problems.length) {
    throw new Error(`Check your .env file (see .env.example): ${problems.join('; ')}`);
  }
  return env;
}
