// Astro integration: after the static build, write a Markdown twin next to every page (x/y/index.html -> x/y.md),
// plus /llms.txt and /llms-full.txt generated from those pages. Generic over the build output, so data-driven pages
// (findings, nodes, people, tasks) need no per-page template. See page-markdown.ts for the conversion.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { buildLlmsFull, buildLlmsTxt, converter, mainContent, pageToMarkdown, tidy, type Page } from "./page-markdown.ts";

function htmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...htmlFiles(p));
    else if (e.isFile() && e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

/** The join box (JoinLine's `<section data-join>`) of the join page as Markdown, without its heading. */
export function joinBoxMarkdown(joinHtml: string, origin: string): string | undefined {
  const main = mainContent(joinHtml) ?? "";
  const box = /<section\b[^>]*\bdata-join\b[^>]*>([\s\S]*?)<\/section>/i.exec(main)?.[1];
  if (!box) return undefined;
  return tidy(converter(new URL("/join/", origin), true).turndown(box.replace(/<h2\b[\s\S]*?<\/h2>/i, "")));
}

/** Convert every page under `outDir`; returns the pages (sorted by path) after writing all files. */
export function writeTwins(outDir: string, origin: string): Page[] {
  const pages: Page[] = [];
  const seen = new Map<string, string>();
  for (const abs of htmlFiles(outDir).sort()) {
    const file = relative(outDir, abs).split(sep).join("/");
    const page = pageToMarkdown(file, readFileSync(abs, "utf8"), origin);
    if (!page) continue;
    const clash = seen.get(page.twin);
    if (clash) throw new Error(`markdown-twins: ${file} and ${clash} both map to ${page.twin}`);
    seen.set(page.twin, file);
    writeFileSync(join(outDir, page.twin), page.markdown);
    pages.push(page);
  }
  pages.sort((a, b) => a.path.localeCompare(b.path));
  const joinPage = pages.find((p) => p.path === "/join/");
  const joinMarkdown = joinPage ? joinBoxMarkdown(readFileSync(join(outDir, joinPage.file), "utf8"), origin) : undefined;
  writeFileSync(join(outDir, "llms.txt"), buildLlmsTxt({ pages, origin, joinMarkdown }));
  writeFileSync(join(outDir, "llms-full.txt"), buildLlmsFull(pages));
  return pages;
}

export default function markdownTwins(): AstroIntegration {
  let origin = "https://shrincs.review";
  return {
    name: "shrincs-markdown-twins",
    hooks: {
      "astro:config:done": ({ config }) => {
        if (config.site) origin = config.site;
      },
      "astro:build:done": ({ dir, logger }) => {
        const pages = writeTwins(fileURLToPath(dir), origin);
        logger.info(`${pages.length} Markdown twins, llms.txt and llms-full.txt written`);
      },
    },
  };
}
