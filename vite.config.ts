// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    plugins: [
      VitePWA({
        strategies: "generateSW",
        outDir: "dist/client",
        filename: "sw.js",
        manifest: false,
        injectRegister: null,
        registerType: "autoUpdate",
        devOptions: { enabled: false },
        workbox: {
          importScripts: ["/push-sw.js"],
          navigateFallback: null,
          globPatterns: ["**/*.{js,css,woff2}"],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" &&
                url.origin === self.location.origin &&
                ["/", "/repository"].includes(url.pathname) &&
                !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 5 },
            },
            {
              urlPattern: ({ url }) =>
                url.origin === self.location.origin &&
                /\/assets\/.*-[a-zA-Z0-9_-]{8,}\.(js|css|woff2)$/.test(url.pathname),
              handler: "CacheFirst",
            },
            {
              urlPattern: ({ url }) =>
                url.origin === self.location.origin &&
                url.pathname.startsWith("/__l5e/assets-v1/"),
              handler: "CacheFirst",
              options: { cacheName: "school-offline-images", expiration: { maxEntries: 30 } },
            },
          ],
        },
      }),
    ],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
