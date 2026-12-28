import type { CookieOptions, Request } from 'express';

export const AUTH_COOKIE = 'chains_session';

export const AUTH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  get secure() {
    return process.env.NODE_ENV === 'production';
  },
  path: '/',
};

export function readAuthCookie(request: Request): string | undefined {
  const value: unknown = request.cookies[AUTH_COOKIE];
  return typeof value === 'string' ? value : undefined;
}
