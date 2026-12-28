import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { readAuthCookie } from './auth.cookie.js';
import { AuthService, type AuthUser } from './auth.service.js';

type AuthedRequest = Request & { user: AuthUser };

/**
 * Put `@UseGuards(AuthGuard)` on any route that needs a signed-in user, then
 * take the user with `@CurrentUser() user: AuthUser`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const user = await this.auth.getUser(readAuthCookie(request));
    if (!user) throw new UnauthorizedException('Log in to continue');
    request.user = user;
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>().user,
);
