import { plainToInstance } from 'class-transformer';
import { IsInt, IsString, Matches, Max, Min, MinLength, validateSync } from 'class-validator';

export class Env {
  @IsString()
  @Matches(/^mongodb(\+srv)?:\/\//, { message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://' })
  MONGODB_URI: string;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  /** The folder that holds the product photos. */
  @IsString()
  @MinLength(1)
  UPLOADS_DIR: string = 'uploads';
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
