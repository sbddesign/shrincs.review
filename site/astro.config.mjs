import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import markdownTwins from "./integrations/markdown-twins.ts";

// Static build (ADR 0003). Inputs: CONTENT_ROOT, API_SNAPSHOT, CONTENT_REPO, PLATFORM_REPO, SITE_ORIGIN (see site/src/lib/config.ts).
// CSP-friendly output: no inline styles or scripts (stylesheets always external; scripts live in public/js).
export default defineConfig({
  site: (process.env.SITE_ORIGIN || "https://shrincs.review").replace(/\/+$/, ""),
  output: "static",
  integrations: [markdownTwins()], // .md twin of every page + /llms.txt (agent UX)
  trailingSlash: "ignore",
  build: { format: "directory", inlineStylesheets: "never" },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
