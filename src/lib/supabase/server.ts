import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { buildPersistentCookieOptions } from "@/lib/supabase/cookie-options";

export async function createClient() {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const hostHeader = headerStore.get("host") ?? "";
  const hostname = hostHeader.split(":")[0] ?? "";
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  const isSecure = proto === "https" || hostname.endsWith("komervia.lat");

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(
                name,
                value,
                buildPersistentCookieOptions(options, {
                  hostname,
                  isSecure,
                  isDeletion: value === "" || options?.maxAge === 0,
                })
              )
            );
          } catch {
            // Called from a Server Component where setting cookies is not allowed.
            // Session refresh is handled by middleware.ts.
          }
        },
      },
    }
  );
}
