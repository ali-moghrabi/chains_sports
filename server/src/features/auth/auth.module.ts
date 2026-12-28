import { type ExecutionContext, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import type { Env } from '../../config/env.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { Session, SessionSchema } from './schemas/session.schema.js';
import { User, UserSchema } from './schemas/user.schema.js';

/** The email being tried, so guesses spread over many addresses still count together. */
function attemptedEmail(request: Request): string | undefined {
  const email: unknown = (request.body as { email?: unknown } | undefined)?.email;
  return typeof email === 'string' ? email.trim().toLowerCase() : undefined;
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Session.name, schema: SessionSchema },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: { algorithm: 'HS256' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
    ThrottlerModule.forRoot({
      errorMessage: 'Too many attempts. Please wait a few minutes and try again.',
      throttlers: [
        { name: 'address', ttl: minutes(5), limit: 30 },
        {
          name: 'account',
          ttl: minutes(5),
          limit: 10,
          skipIf: (context: ExecutionContext) => !attemptedEmail(context.switchToHttp().getRequest<Request>()),
          getTracker: (request) => attemptedEmail(request as Request) ?? '',
        },
      ],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard],
  // AuthService too, because Nest builds AuthGuard inside the module that uses it.
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
