/** A page of the dashboard to return to. Anything else, such as another website, becomes /admin. */
export function adminPath(value: string | null | undefined): string {
  return value && /^\/admin(\/[a-z0-9-]+)*$/i.test(value) ? value : "/admin";
}
