import type { Request } from 'express';

/** Set after a correct authenticator code. Uses the same options as the login cookie. */
export const ADMIN_COOKIE = 'chains_admin';

export function readAdminCookie(request: Request): string | undefined {
  const value: unknown = request.cookies[ADMIN_COOKIE];
  return typeof value === 'string' ? value : undefined;
}
