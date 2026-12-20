import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "komervia",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-16",
    workersDev: true,
    domains: ["komervia.lat", "www.komervia.lat", "app.komervia.lat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      NEXT_PUBLIC_SUPABASE_URL: bindings.text(
        "https://jfuvynxzjlemuvzuojoe.supabase.co"
      ),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: bindings.text(
        "sb_publishable_Eg_CV56dhZuzsAsRZbZzqg_NlNr7MQc"
      ),
      NEXT_PUBLIC_SITE_URL: bindings.text("https://www.komervia.lat"),
    },
  }),
});
