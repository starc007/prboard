import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "prboard",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-30",
    compatibilityFlags: ["nodejs_compat"],
    // Hosting lives here, not in the dashboard, so deploys never conflict with remote settings.
    domains: ["prboard.saura3h.xyz"],
    workersDev: true,
    previewUrls: true,
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "prboard" }),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      TOKEN_KEY: bindings.secret(),
    },
  }),
});
