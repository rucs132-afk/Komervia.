import { createBrowserClient } from "@supabase/ssr";
import {
  getCookieDomain,
  PERSISTENT_COOKIE_MAX_AGE,
} from "@/lib/supabase/cookie-options";

export function createClient() {
  const isBrowser = typeof window !== "undefined";
  const hostname = isBrowser ? window.location.hostname : undefined;
  const isSecure = isBrowser ? window.location.protocol === "https:" : true;
  const domain = getCookieDomain(hostname);

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        path: "/",
        sameSite: "lax",
        secure: isSecure,
        maxAge: PERSISTENT_COOKIE_MAX_AGE,
        ...(domain ? { domain } : {}),
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  );
}
