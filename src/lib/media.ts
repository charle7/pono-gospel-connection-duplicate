const HOSTED_ASSET_ORIGIN = "https://pono-gospel-connection.lovable.app";
const HOSTED_ASSET_PREFIX = "/__l5e/";

/** Lovable asset paths need their public origin when the app is hosted elsewhere. */
export function hostedMediaUrl(url: string): string;
export function hostedMediaUrl(url: string | null): string | null;
export function hostedMediaUrl(url: string | null): string | null {
  return url?.startsWith(HOSTED_ASSET_PREFIX) ? `${HOSTED_ASSET_ORIGIN}${url}` : url;
}

/** Resolve asset paths throughout a plain public-data response, including nested events and artists. */
export function withHostedMediaUrls<T>(value: T): T {
  if (typeof value === "string") return hostedMediaUrl(value) as T;
  if (Array.isArray(value)) return value.map((item) => withHostedMediaUrls(item)) as unknown as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, withHostedMediaUrls(item)]),
    ) as T;
  }
  return value;
}
