import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { readAuthCookie } from '../auth/auth.cookie.js';
import { AuthService, type AuthUser, type LoginSession } from '../auth/auth.service.js';
import { readAdminCookie } from './admin.cookie.js';
import { AdminService } from './admin.service.js';

type AdminRequest = Request & { user: AuthUser; loginSession: LoginSession; route: { path: string } };

const BEFORE_MFA = 'admin:before-mfa';
/** Lets an admin in before the authenticator code. Only for the routes that ask for that code. */
export const BeforeMfa = () => SetMetadata(BEFORE_MFA, true);

/**
 * Runs on every route of the API and protects all that start with /api/admin:
 * the visitor must be logged in, be an admin, and have entered an authenticator
 * code. A new admin controller is protected as soon as its path starts with
 * "admin", so nobody has to remember to add a guard.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  private readonly logger = new Logger(AdminGuard.name);

  constructor(
    private readonly auth: AuthService,
    private readonly admin: AdminService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    // The path as written in the controller, so spelling tricks in the address change nothing.
    if (!request.route.path.toLowerCase().startsWith('/api/admin')) return true;

    const login = await this.auth.getSession(readAuthCookie(request));
    if (!login) throw new UnauthorizedException('Log in to continue');
    if (login.user.role !== 'admin') {
      this.logger.warn(`User ${login.user.id} is not an admin and tried ${request.method} ${request.route.path}`);
      throw new ForbiddenException('Only admins can do this');
    }
    request.user = login.user;
    request.loginSession = login;

    if (this.reflector.getAllAndOverride<boolean>(BEFORE_MFA, [context.getHandler(), context.getClass()])) return true;
    if (!(await this.admin.isUnlocked(login, readAdminCookie(request)))) {
      throw new ForbiddenException('Enter a code from your authenticator app to continue');
    }
    return true;
  }
}

export const CurrentLogin = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AdminRequest>().loginSession,
);
