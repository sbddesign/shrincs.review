// Markdown twins (agent UX): every HTML page of the static build also exists as Markdown next to it.
// `/x/y/` (built as x/y/index.html) has its twin at `/x/y.md`; `/` has `/index.md`. The 404 page has none.
// Used by the Base layout (<link rel="alternate">) and the build integration (site/integrations/markdown-twins.ts).
// infra/modules/web-host/viewer-response.js repeats this mapping for the `Link` response header; a test keeps them equal.

/** Site path of the Markdown twin for a page path, or null when the page has none. */
export function markdownTwinPath(pathname: string): string | null {
  let p = pathname.split(/[?#]/)[0] ?? "";
  if (!p.startsWith("/")) p = `/${p}`;
  // A directory path or an .html file is a page even when a segment has a dot (/audit/op/finding.intake/).
  const page = p.endsWith("/") || p.endsWith(".html");
  if (p.endsWith("/index.html")) p = p.slice(0, -"index.html".length);
  else if (p.endsWith(".html")) p = p.slice(0, -".html".length);
  p = p.replace(/\/+$/, "");
  if (p === "") return "/index.md";
  if (p === "/404") return null; // the 404 page
  if (!page && /\.[^/]*$/.test(p)) return null; // a file, not a page (/activity.xml, /x.md)
  return `${p}.md`;
}

/** Build-relative path of the twin file for a built HTML file (`x/y/index.html` -> `x/y.md`), or null. */
export function markdownTwinFile(htmlFile: string): string | null {
  if (!/\.html$/.test(htmlFile)) return null;
  const twin = markdownTwinPath(`/${htmlFile}`);
  return twin === null ? null : twin.slice(1);
}

/** Site path of the HTML page a built file serves (`x/y/index.html` -> `/x/y/`, `index.html` -> `/`). */
export function pagePath(htmlFile: string): string {
  if (htmlFile === "index.html") return "/";
  if (htmlFile.endsWith("/index.html")) return `/${htmlFile.slice(0, -"index.html".length)}`;
  return `/${htmlFile.replace(/\.html$/, "")}`;
}
