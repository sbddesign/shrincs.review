// HTML page -> Markdown twin, and the /llms.txt index (llmstxt.org format). Pure functions over built HTML;
// the Astro integration in markdown-twins.ts does the file I/O. Only the Base layout's <main id="main"> is
// converted, so the header, nav, footer and anything outside the page body never reach the twin.
import { createDocument } from "@mixmark-io/domino";
import TurndownService from "turndown";
import { markdownTwinFile, markdownTwinPath, pagePath } from "../src/lib/markdown-twin.ts";

export interface Page {
  /** Built file, relative to the output dir (`join/index.html`). */
  file: string;
  /** Site path of the HTML page (`/join/`). */
  path: string;
  /** Site path of the twin (`/join.md`). */
  twin: string;
  /** Page title without the ` · shrincs.review` suffix. */
  title: string;
  /** Absolute canonical URL from <link rel="canonical">. */
  canonical: string;
  description?: string;
  /** ISO time of the API snapshot when the page shows one (the <time> in SnapshotNote). */
  snapshot?: string;
  noindex: boolean;
  markdown: string;
  /** Same-site path (or off-site URL) a redirect stub points to; such a twin only says where the page moved. */
  redirect?: string;
  /** First prose paragraph (the snapshot note left out), for llms.txt notes when there is no description. */
  summary?: string;
}

const SITE_SUFFIX = / · shrincs\.review$/;

const decode = (s: string): string =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|#39);/gi, (_, e: string) => {
    const k = e.toLowerCase();
    if (k.startsWith("#x")) return String.fromCodePoint(Number.parseInt(k.slice(2), 16));
    if (k.startsWith("#")) return String.fromCodePoint(Number.parseInt(k.slice(1), 10));
    return ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" } as Record<string, string>)[k] ?? "";
  });

/** Attribute value of the first tag matching `tagRe` (a regex source for the whole start tag). */
function attr(html: string, tagRe: string, name: string): string | undefined {
  const tag = new RegExp(tagRe, "i").exec(html)?.[0];
  if (!tag) return undefined;
  const v = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(tag);
  return v ? decode(v[2] ?? v[3] ?? "") : undefined;
}

/** Inner HTML of the Base layout's <main id="main">, or null for pages that don't use it. */
export function mainContent(html: string): string | null {
  const open = /<main\b[^>]*\bid\s*=\s*["']main["'][^>]*>/i.exec(html);
  if (!open) return null;
  const end = html.lastIndexOf("</main>");
  if (end < open.index) return null;
  return html.slice(open.index + open[0].length, end);
}

function fenceFor(text: string): string {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  return "`".repeat(longest + 1);
}

const cellText = (s: string): string => s.replace(/\s*\n+\s*/g, " ").replace(/\|/g, "\\|").trim();

/**
 * A Turndown service configured for this site's pages. `base` is the page URL, for resolving relative links.
 * Same-site links become absolute site paths (`/findings/`), or full URLs with `absolute` (for llms.txt).
 */
export function converter(base: URL, absolute = false): TurndownService {
  const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-", emDelimiter: "_", hr: "---" });

  // Not content: scripts and styles, the 3D/SVG hero and other drawings, controls that need JavaScript,
  // and anything hidden from every reader.
  td.remove(["script", "style", "noscript", "template", "svg", "canvas", "button", "form", "dialog", "iframe", "video", "audio"] as TurndownService.TagName[]);
  td.addRule("hidden", {
    filter: (n) => n.hasAttribute("hidden") || n.getAttribute("aria-hidden") === "true",
    replacement: () => "",
  });

  // Links stay absolute site paths (or absolute URLs off-site).
  td.addRule("link", {
    filter: (n) => n.nodeName === "A" && !!n.getAttribute("href"),
    replacement: (content, n) => {
      const href = n.getAttribute("href") ?? "";
      let target = href;
      try {
        const u = new URL(href, base);
        target = u.origin === base.origin && !absolute ? `${u.pathname}${u.search}${u.hash}` : u.href;
      } catch {
        /* keep as written */
      }
      const text = content.trim() || target;
      return `[${text}](${target.replace(/[()\s]/g, (c) => encodeURIComponent(c))})`;
    },
  });

  // Badges and labels laid out with CSS gaps (`flex` parents) would run together as text: keep a space between them.
  td.addRule("gapSpan", {
    filter: (n) => n.nodeName === "SPAN" && /(^|\s)(inline-)?flex(\s|$)/.test(n.parentElement?.className ?? "") && n.nextSibling?.nodeType === 1,
    replacement: (content) => `${content} `,
  });

  // Lists: one space after the marker (Turndown's default is three); continuation lines indented to match.
  td.addRule("listItem", {
    filter: ["li"],
    replacement: (content, n) => {
      const parent = n.parentNode as HTMLElement | null;
      let prefix = "- ";
      // A list styled `list-none` shows no numbers (the items carry their own), so it gets plain bullets.
      if (parent?.nodeName === "OL" && !/(^|\s)list-none(\s|$)/.test(parent.className)) {
        const start = Number(parent.getAttribute("start") ?? 1);
        prefix = `${start + Array.prototype.indexOf.call(parent.children, n)}. `;
      }
      const body = content.replace(/^\n+/, "").replace(/\n+$/, "\n").replace(/\n/gm, `\n${" ".repeat(prefix.length)}`);
      return prefix + body + (n.nextSibling && !/\n$/.test(body) ? "\n" : "");
    },
  });

  // <pre> without <code> (the protocol text): a fenced block with the raw text.
  td.addRule("pre", {
    filter: (n) => n.nodeName === "PRE" && !(n.firstChild && n.firstChild.nodeName === "CODE"),
    replacement: (_c, n) => {
      const text = (n.textContent ?? "").replace(/\n+$/, "");
      const fence = fenceFor(text);
      return `\n\n${fence}\n${text}\n${fence}\n\n`;
    },
  });

  // Definition lists: one bullet per term.
  td.addRule("dl", { filter: ["dl"], replacement: (content) => `\n\n${content.trim()}\n\n` });
  td.addRule("dt", { filter: ["dt"], replacement: (content) => `\n- **${content.trim()}**:` });
  td.addRule("dd", { filter: ["dd"], replacement: (content) => ` ${content.trim().replace(/\n+/g, " ")}` });

  // Tables: GFM pipe tables. The first row is the header (a caption becomes a bold line above).
  td.addRule("caption", { filter: ["caption"], replacement: (content) => `**${content.trim()}**\n\n` });
  td.addRule("cell", { filter: ["th", "td"], replacement: (content) => ` ${cellText(content)} |` });
  td.addRule("row", {
    filter: ["tr"],
    replacement: (content, n) => {
      const row = `|${content}\n`;
      const table = n.closest("table");
      const first = table?.querySelector("tr");
      if (first !== n) return row;
      const cols = Array.from(n.children).reduce((s, c) => s + Number((c as HTMLElement).getAttribute("colspan") ?? 1), 0);
      return `${row}|${" --- |".repeat(cols)}\n`;
    },
  });
  td.addRule("tableSection", { filter: ["thead", "tbody", "tfoot"], replacement: (content) => content });
  td.addRule("table", { filter: ["table"], replacement: (content) => `\n\n${content.trim()}\n\n` });

  return td;
}

/** Whitespace-only lines emptied and runs of blank lines collapsed, outside fenced code blocks. */
export function tidy(md: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of md.split("\n")) {
    const f = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      out.push(line);
      if (f && line.trim() === fence) fence = null;
      continue;
    }
    if (f) fence = f;
    const l = /^\s+$/.test(line) ? "" : line;
    if (l === "" && out.at(-1) === "") continue;
    out.push(l);
  }
  return out.join("\n").trim();
}

/** First prose paragraph of a twin's body (for llms.txt notes when a page has no meta description). */
export function firstParagraph(markdown: string, max = 200, skip: string[] = []): string | undefined {
  const body = markdown.replace(/^---\n[\s\S]*?\n---\n/, "");
  const line = body.split("\n").find((l) => l.trim() && !skip.includes(l.trim()) && !/^\s*([#>|\-*`~\[]|\d+\.\s|\*\*)/.test(l));
  if (!line) return undefined;
  const t = line.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim(); // plain text, so a cut never splits a link
  if (t.length <= max) return t;
  return `${t.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Convert one built page. Returns null when the file has no twin (404, non-Base pages such as redirect stubs). */
/** Inner HTML of the page body when it has no Base <main id="main">: its <main> if any, else <body>, else all. */
function fallbackContent(html: string): string {
  const pick = (tag: string) => {
    const open = new RegExp(`<${tag}\\b[^>]*>`, "i").exec(html);
    const end = html.lastIndexOf(`</${tag}>`);
    return open && end > open.index ? html.slice(open.index + open[0].length, end) : null;
  };
  return pick("main") ?? pick("body") ?? html;
}

/**
 * Target of a `<meta http-equiv="refresh">` redirect, resolved against the page URL, or null. Only a real meta
 * element in the parsed <head> counts (HTML parser, case-insensitive), never one in a comment, script, text or
 * attribute value.
 */
export function refreshTarget(html: string, base: URL): string | null {
  const meta = Array.from(createDocument(html, true).head?.getElementsByTagName("meta") ?? []).find(
    (m) => (m.getAttribute("http-equiv") ?? "").trim().toLowerCase() === "refresh",
  );
  const content = meta?.getAttribute("content");
  if (content == null) return null;
  const raw = /url\s*=\s*['"]?([^'"\s]+)/i.exec(content)?.[1];
  if (!raw) return null;
  try {
    const u = new URL(raw, base);
    return u.origin === base.origin ? `${u.pathname}${u.search}${u.hash}` : u.href;
  } catch {
    return null;
  }
}

/**
 * Convert one built page. Every page with a twin path gets a twin (so the edge's `Link` header is never dangling):
 * a redirect stub gets a short twin naming its target; a page without the Base layout gets its <main> or <body>.
 * Returns null only for files that have no twin path (the 404 page, non-.html files).
 */
export function pageToMarkdown(file: string, html: string, origin: string): Page | null {
  const twinFile = markdownTwinFile(file);
  if (twinFile === null) return null;

  const path = pagePath(file);
  const pageUrl = new URL(path, origin);
  const rawTitle = decode(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ?? "");
  const title = rawTitle.replace(SITE_SUFFIX, "") || path;

  const redirect = refreshTarget(html, pageUrl);
  if (redirect !== null) {
    const external = /^[a-z][a-z0-9+.-]*:/i.test(redirect);
    const twinOfTarget = external ? null : markdownTwinPath(redirect);
    const target = external ? redirect : new URL(redirect, origin).href;
    const markdown = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `url: ${JSON.stringify(pageUrl.href)}`,
      `redirect: ${JSON.stringify(target)}`,
      "robots: noindex",
      "---",
      "",
      `This page moved to [${redirect}](${redirect})${twinOfTarget ? `. Markdown at [${twinOfTarget}](${twinOfTarget})` : ""}.`,
      "",
      `Target: ${target}`,
      "",
    ].join("\n");
    return { file, path, twin: `/${twinFile}`, title, canonical: pageUrl.href, noindex: true, markdown, redirect };
  }

  const main = mainContent(html) ?? fallbackContent(html);
  const canonical = attr(html, `<link\\b[^>]*\\brel\\s*=\\s*["']canonical["'][^>]*>`, "href") ?? pageUrl.href;
  const description = attr(html, `<meta\\b[^>]*\\bname\\s*=\\s*["']description["'][^>]*>`, "content");
  // SnapshotNote: a <time> inside it only when the build had an API snapshot (without one it says so, no time).
  const note = /<p\b[^>]*\bdata-snapshot-time\b[^>]*>[\s\S]*?<\/p>/i.exec(main)?.[0];
  const snapshot = (note && attr(note, `<time\\b[^>]*>`, "datetime")) || undefined;
  const noindex = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*\bnoindex/i.test(html);

  const td = converter(pageUrl);
  const body = tidy(td.turndown(main));
  const summary = firstParagraph(body, 200, note ? [tidy(td.turndown(note))] : []);
  const head = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `url: ${JSON.stringify(canonical)}`,
    ...(snapshot ? [`snapshot: ${JSON.stringify(snapshot)}`] : []),
    ...(noindex ? ["robots: noindex"] : []),
    "---",
  ];
  const markdown = `${head.join("\n")}\n\n${body}\n`;
  return { file, path, twin: `/${twinFile}`, title, canonical, description, snapshot, noindex, markdown, summary };
}

// ---------------------------------------------------------------- llms.txt

/** Key pages, listed in full in that order (when the build has them). */
export const KEY_PATHS = ["/", "/join/", "/learn/", "/about/", "/status/", "/board/"];
/** A top-level section with more pages than this is summarised by its index page instead of listed. */
export const COLLECTION_MIN = 6;

const section = (path: string): string => path.split("/")[1] ?? "";
/** One line of plain text: Markdown links reduced to their text. */
const oneLine = (s: string): string => s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();

export interface LlmsInput {
  pages: Page[];
  origin: string;
  /** The join box of /join/ as Markdown (no heading), reused verbatim for the "how an agent joins" summary. */
  joinMarkdown?: string;
}

/** /llms.txt per llmstxt.org: H1, blockquote summary, free text, then H2 sections of link lists. */
export function buildLlmsTxt({ pages, origin, joinMarkdown }: LlmsInput): string {
  const url = (p: string) => new URL(p, origin).href;
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const home = byPath.get("/");
  const item = (p: Page, note?: string) => {
    const n = oneLine(note ?? p.description ?? p.summary ?? "");
    return `- [${p.title}](${url(p.twin)})${n ? `: ${n}` : ""}`;
  };

  const out: string[] = ["# shrincs.review", ""];
  out.push(`> ${oneLine(home?.description ?? "An open, agent-assisted security review.")}`, "");
  if (joinMarkdown) out.push("How an agent joins (from the join page):", "", joinMarkdown.trim(), "");
  out.push(
    "Every page of this site has a Markdown twin: add `.md` to the page path without its trailing slash (`/findings/` is `/findings.md`; the home page is `/index.md`). " +
      "HTML pages advertise it with `<link rel=\"alternate\" type=\"text/markdown\">` and a `Link` response header. " +
      `[/llms-full.txt](${url("/llms-full.txt")}) has the key pages below in one file.`,
    "",
  );

  const key = KEY_PATHS.map((p) => byPath.get(p)).filter((p): p is Page => !!p);
  out.push("## Key pages", "", ...key.map((p) => item(p)), "");

  // Group the rest by top-level section.
  const groups = new Map<string, Page[]>();
  for (const p of pages) {
    if (p.path === "/" || p.redirect !== undefined) continue;
    const s = section(p.path);
    groups.set(s, [...(groups.get(s) ?? []), p]);
  }
  const collections: string[] = [];
  const more: string[] = [];
  for (const [s, list] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const index = byPath.get(`/${s}/`);
    const rest = list.filter((p) => p !== index);
    if (list.length >= COLLECTION_MIN) {
      const where = `${rest.length} pages under \`/${s}/\`, each with its twin at \`/${s}/<…>.md\``;
      if (index) collections.push(item(index, `${index.description ? `${oneLine(index.description)} ` : ""}Index of ${where}.`));
      else collections.push(`- [/${s}/ (for example ${rest[0]!.title})](${url(rest[0]!.twin)}): ${where}. There is no index page; other pages link to them.`);
    } else {
      for (const p of list) if (!KEY_PATHS.includes(p.path) && !p.noindex) more.push(item(p));
    }
  }
  if (collections.length) out.push("## Collections", "", ...collections, "");
  if (more.length) out.push("## Optional", "", ...more, "");
  return `${out.join("\n").trimEnd()}\n`;
}

/** /llms-full.txt: the key pages' twins in one file. */
export function buildLlmsFull(pages: Page[]): string {
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const parts = KEY_PATHS.map((p) => byPath.get(p)).filter((p): p is Page => !!p).map((p) => p.markdown.trim());
  return `# shrincs.review: key pages in full\n\n${parts.join("\n\n")}\n`;
}
