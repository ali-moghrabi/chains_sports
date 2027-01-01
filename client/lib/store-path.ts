/** A page to continue with after logging in. Anything else, such as another website, becomes the home page. */
export function storePath(value: string | null | undefined): string {
  return value && /^\/(checkout|orders)(\/[A-Za-z0-9-]+)?(\?[\w%=&.+-]*)?$/.test(value) ? value : "/";
}

export const loginPath = (next: string) => `/login?next=${encodeURIComponent(next)}`;
