import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

const buildVersion = new Date().toISOString();
// Workbox uses browser RequestInit here; the Node typings omit its cache option.
const htmlFetchOptions = { cache: "no-store" } as unknown as RequestInit;

const emitBuildVersion = (): Plugin => ({
  name: "partisolfa-build-version",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "version.json",
      source: JSON.stringify({ version: buildVersion }),
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // Expose the version compiled into this bundle so old tabs can compare it
  // with the version currently published by the server.
  define: {
    __PARTISOLFA_BUILD_VERSION__: JSON.stringify(buildVersion),
  },
  // GitHub Pages preview uses the repository subpath; normal hosting remains at root.
  base: process.env.GITHUB_PAGES === "true" ? "/partisolfa/" : "/",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    emitBuildVersion(),
    VitePWA({
      // Automatically activate new service workers and reload open application tabs.
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["favicon.ico", "robots.txt"],
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        // Always request the current HTML from the hosting server.
        navigateFallback: null,
        globPatterns: [
          "**/*.{js,css,ico,png,svg,webp,jpg,jpeg,woff,woff2,ttf,webmanifest}",
        ],
        globIgnores: ["**/index.html"],
        runtimeCaching: [
          {
            // Do not serve an old SPA document from the Workbox runtime cache.
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkOnly",
            options: {
              fetchOptions: htmlFetchOptions,
            },
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-cache",
              expiration: { maxEntries: 50, maxAgeSeconds: 300 },
            },
          },
        ],
      },
      manifest: {
        name: "PARTISOLFA",
        short_name: "Partisolfa",
        description: "Plataforma de serviços musicais profissionais",
        theme_color: "#d4940a",
        background_color: "#0f1117",
        display: "standalone",
        orientation: "portrait-primary",
        start_url: process.env.GITHUB_PAGES === "true" ? "/partisolfa/" : "/",
        scope: process.env.GITHUB_PAGES === "true" ? "/partisolfa/" : "/",
        icons: [
          { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
