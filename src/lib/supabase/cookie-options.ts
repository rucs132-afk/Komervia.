import type { CookieOptions } from "@supabase/ssr";

// 30 days persistent session cookie so mobile browsers & PWAs keep the user logged in
export const PERSISTENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function getCookieDomain(hostname?: string | null): string | undefined {
  if (!hostname) return undefined;
  const host = hostname.toLowerCase();
  if (host === "komervia.lat" || host.endsWith(".komervia.lat")) {
    return ".komervia.lat";
  }
  return undefined;
}

export function buildPersistentCookieOptions(
  options: CookieOptions | undefined,
  {
    hostname,
    isSecure,
    isDeletion = false,
  }: {
    hostname?: string | null;
    isSecure: boolean;
    isDeletion?: boolean;
  }
): CookieOptions {
  const domain = getCookieDomain(hostname);

  return {
    ...options,
    path: "/",
    sameSite: "lax",
    secure: isSecure,
    ...(domain ? { domain } : {}),
    maxAge: isDeletion || options?.maxAge === 0 ? 0 : PERSISTENT_COOKIE_MAX_AGE,
  };
}
