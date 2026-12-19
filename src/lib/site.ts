export const SITE_NAME = "O2 Entertainment";
export const SITE_TAGLINE = "Stage & Story";
export const PUBLIC_SITE_ORIGIN = "https://pono-gospel-connection-duplicate.vercel.app";

/** Customer-facing links must use the public site, never a Lovable preview host. */
export function publicSiteUrl(path: string): string {
  return new URL(path.startsWith("/") ? path : `/${path}`, `${PUBLIC_SITE_ORIGIN}/`).toString();
}
