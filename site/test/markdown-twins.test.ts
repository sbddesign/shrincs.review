// Markdown twins and /llms.txt (agent UX): the URL -> .md mapping, the converter on a fixture page, and llms.txt
// links that all resolve to files the integration wrote.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { markdownTwinFile, markdownTwinPath, pagePath } from "../src/lib/markdown-twin.ts";
import { firstParagraph, pageToMarkdown, tidy } from "../integrations/page-markdown.ts";
import { joinBoxMarkdown, writeTwins } from "../integrations/markdown-twins.ts";

const ORIGIN = "https://shrincs.review";

/** A page shaped like the Base layout's output. */
function page(o: { title: string; path: string; main: string; description?: string; noindex?: boolean }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<title>${o.title === "shrincs.review" ? o.title : `${o.title} · shrincs.review`}</title>
${o.description ? `<meta name="description" content="${o.description}" />` : ""}
${o.noindex ? '<meta name="robots" content="noindex, nofollow" />' : ""}
<link rel="canonical" href="${ORIGIN}${o.path}" />
<script is:inline src="/js/menu.js" defer></script></head>
<body class="min-h-screen flex flex-col"><a class="skip-link" href="#main">Skip to main content</a>
<header><nav aria-label="Main"><ul><li><a href="/">Home</a></li><li><a href="/findings/">Findings</a></li></ul></nav></header>
<main id="main" class="wrap flex-1 w-full py-6" tabindex="-1">${o.main}</main>
<footer><p>Sponsored by someone. <a href="/about/licenses/">licenses</a></p></footer></body></html>`;
}

describe("twin paths", () => {
  it("maps page paths to their twins", () => {
    expect(markdownTwinPath("/")).toBe("/index.md");
    expect(markdownTwinPath("")).toBe("/index.md");
    expect(markdownTwinPath("/index.html")).toBe("/index.md");
    expect(markdownTwinPath("/join/")).toBe("/join.md");
    expect(markdownTwinPath("/join")).toBe("/join.md");
    expect(markdownTwinPath("/join/index.html")).toBe("/join.md");
    expect(markdownTwinPath("/findings/FND-000001/")).toBe("/findings/FND-000001.md");
    expect(markdownTwinPath("/leaderboards/findings/30d/")).toBe("/leaderboards/findings/30d.md");
    expect(markdownTwinPath("/findings/?q=x#top")).toBe("/findings.md");
    expect(markdownTwinPath("/old.html")).toBe("/old.md");
    // A dot in a directory name is still a page (audit operation names such as finding.intake).
    expect(markdownTwinPath("/audit/op/finding.intake/")).toBe("/audit/op/finding.intake.md");
    expect(markdownTwinPath("/audit/op/finding.intake/index.html")).toBe("/audit/op/finding.intake.md");
    expect(markdownTwinPath("/a.b.html")).toBe("/a.b.md");
  });

  it("gives the 404 page and non-page files no twin", () => {
    for (const p of ["/404", "/404/", "/404.html", "/activity.xml", "/llms.txt", "/join.md", "/swarm/protocol.txt"]) expect(markdownTwinPath(p)).toBeNull();
  });

  it("maps built files to twin files and page paths", () => {
    expect(markdownTwinFile("index.html")).toBe("index.md");
    expect(markdownTwinFile("join/index.html")).toBe("join.md");
    expect(markdownTwinFile("people/alice/index.html")).toBe("people/alice.md");
    expect(markdownTwinFile("audit/op/lease.issue/index.html")).toBe("audit/op/lease.issue.md");
    expect(markdownTwinFile("404.html")).toBeNull();
    expect(markdownTwinFile("activity.xml")).toBeNull();
    expect(pagePath("index.html")).toBe("/");
    expect(pagePath("join/index.html")).toBe("/join/");
    expect(pagePath("old.html")).toBe("/old");
  });
});

describe("converter", () => {
  const html = page({
    title: "FND-000001: Restored signer state",
    path: "/findings/FND-000001/",
    description: "A finding.",
    main: `
      <p class="text-sm"><a href="/findings/">Findings</a> / FND-000001</p>
      <h1>FND-000001: Restored signer state</h1>
      <div class="flex flex-wrap"><span class="tag">State: accepted</span><span class="tag">claimed: medium</span></div>
      <svg role="img" aria-label="hero"><text>HERO SVG</text></svg>
      <canvas>HERO CANVAS</canvas>
      <script>alert("x")</script><style>p{color:red}</style>
      <button type="button" hidden>Copy the join line</button>
      <span aria-hidden="true">decoration</span>
      <p class="text-sm muted" data-snapshot-time="2026-12-10T12:00:00Z">Live data from the task API snapshot taken <time datetime="2026-12-10T12:00:00Z">2026-12-10T12:00:00Z</time> (UTC).</p>
      <h2>Credit</h2>
      <p>Found by <a href="../../people/erin/">erin</a>, see <a href="https://github.com/o/r/pull/1">PR 1</a> and <a href="evidence/">evidence</a>.</p>
      <ul class="list-disc"><li>one <code>gh</code></li><li><p>two</p><p>more</p></li></ul>
      <ol><li>first</li><li>second</li></ol>
      <ol class="list-none"><li>1. own number</li></ol>
      <dl><dt>Version</dt><dd>0.1.0</dd><dt>Mirror</dt><dd><a href="/swarm/protocol.txt">/swarm/protocol.txt</a></dd></dl>
      <table><caption>Limits per tier</caption><thead><tr><th scope="col">Tier</th><th scope="col">Leases</th></tr></thead>
        <tbody><tr><th scope="row">T1</th><td>2 | two</td></tr><tr><th scope="row">T2</th><td>4</td></tr></tbody></table>
      <pre class="card">line one
  indented \`\`\` fence
line three</pre>`,
  });
  const p = pageToMarkdown("findings/FND-000001/index.html", html, ORIGIN)!;
  const md = p.markdown;

  it("starts with the title, canonical URL and snapshot time", () => {
    expect(md.startsWith('---\ntitle: "FND-000001: Restored signer state"\nurl: "https://shrincs.review/findings/FND-000001/"\nsnapshot: "2026-12-10T12:00:00Z"\n---\n\n')).toBe(true);
    expect(p).toMatchObject({ twin: "/findings/FND-000001.md", path: "/findings/FND-000001/", description: "A finding.", noindex: false });
  });

  it("keeps only the main content", () => {
    for (const gone of ["Skip to main content", "Sponsored", "HERO SVG", "HERO CANVAS", "alert", "color:red", "Copy the join line", "decoration", "menu.js"]) expect(md).not.toContain(gone);
    expect(md).toContain("# FND-000001: Restored signer state");
    expect(md).toContain("## Credit");
  });

  it("writes links as absolute site paths, off-site links as URLs", () => {
    expect(md).toContain("[Findings](/findings/) / FND-000001");
    expect(md).toContain("[erin](/people/erin/)");
    expect(md).toContain("[evidence](/findings/FND-000001/evidence/)");
    expect(md).toContain("[PR 1](https://github.com/o/r/pull/1)");
  });

  it("converts badges, lists, definition lists, tables and preformatted text", () => {
    expect(md).toContain("State: accepted claimed: medium");
    expect(md).toContain("- one `gh`\n- two\n\n  more");
    expect(md).toContain("1. first\n2. second");
    expect(md).toContain("- 1\\. own number");
    expect(md).toContain("- **Version**: 0.1.0\n- **Mirror**: [/swarm/protocol.txt](/swarm/protocol.txt)");
    expect(md).toContain("**Limits per tier**\n\n| Tier | Leases |\n| --- | --- |\n| T1 | 2 \\| two |\n| T2 | 4 |");
    expect(md).toContain("````\nline one\n  indented ``` fence\nline three\n````");
    expect(md).not.toMatch(/\n[ \t]+\n/);
    expect(md).not.toMatch(/\n\n\n/);
  });

  it("omits the snapshot time when the build had no API snapshot", () => {
    const missing = '<h1>x</h1><p class="text-sm muted" data-snapshot-time="1970-01-01T00:00:00Z">Live task-API data was not available for this build.</p>';
    const md = pageToMarkdown("status/index.html", page({ title: "Status", path: "/status/", main: missing }), ORIGIN)!.markdown;
    expect(md).not.toContain("snapshot:");
    expect(md).toContain("Live task-API data was not available");
  });

  it("marks noindex pages and gives the 404 page no twin", () => {
    expect(pageToMarkdown("findings/FND-000002/index.html", page({ title: "x", path: "/findings/FND-000002/", main: "<h1>x</h1>", noindex: true }), ORIGIN)!.markdown).toContain("\nrobots: noindex\n");
    expect(pageToMarkdown("404.html", page({ title: "Not found", path: "/404", main: "<h1>Not found</h1>" }), ORIGIN)).toBeNull();
  });

  it("detects only a real refresh <meta> in the head, not one in a comment, text or attribute", () => {
    const tag = '<meta http-equiv="refresh" content="0; url=/about/" />';
    const join = (head: string, body = "") =>
      page({ title: "Join: what it means", path: "/join/", main: `<h1>Joining the review</h1><p>Read this first.</p>${body}` }).replace("<title>", `${head}<title>`);
    const active = pageToMarkdown("join/index.html", join(tag), ORIGIN)!;
    expect(active.redirect).toBe("/about/");
    expect(active.markdown).toContain("This page moved to [/about/](/about/).");
    expect(active.markdown).not.toContain("Joining the review");
    const upper = pageToMarkdown("join/index.html", join('<META HTTP-EQUIV="Refresh" CONTENT="0; URL=/about/">'), ORIGIN)!;
    expect(upper.redirect).toBe("/about/");
    for (const [label, html] of [
      ["commented out", join(`<!-- ${tag} -->`)],
      ["in an attribute value", join(`<meta name="description" content='${tag}' />`)],
      ["as text in the body", join("", `<pre>${tag.replace(/</g, "&lt;")}</pre><p>${tag.replace(/</g, "&lt;")}</p>`)],
      ["in a script", join(`<script type="text/plain">${tag}</script>`)],
    ] as const) {
      const p = pageToMarkdown("join/index.html", html, ORIGIN)!;
      expect(p.redirect, label).toBeUndefined();
      expect(p.markdown, label).toContain("# Joining the review\n\nRead this first.");
      expect(p.markdown, label).not.toContain("This page moved to");
    }
  });

  it("gives a redirect stub a short twin that names the target and its twin", () => {
    const stub = '<html><head><title>Redirecting to alice</title><meta http-equiv="refresh" content="0; url=/people/alice/" /><meta name="robots" content="noindex" /><link rel="canonical" href="/people/alice/" /></head><body><main><h1>Moved</h1><p>Elsewhere.</p></main></body></html>';
    const p = pageToMarkdown("people/u1/index.html", stub, ORIGIN)!;
    expect(p).toMatchObject({ twin: "/people/u1.md", path: "/people/u1/", noindex: true, redirect: "/people/alice/" });
    expect(p.markdown).toBe('---\ntitle: "Redirecting to alice"\nurl: "https://shrincs.review/people/u1/"\nredirect: "https://shrincs.review/people/alice/"\nrobots: noindex\n---\n\nThis page moved to [/people/alice/](/people/alice/). Markdown at [/people/alice.md](/people/alice.md).\n\nTarget: https://shrincs.review/people/alice/\n');
    const off = pageToMarkdown("x/index.html", "<meta http-equiv='refresh' content='5;URL=https://example.org/a'>", ORIGIN)!;
    expect(off.redirect).toBe("https://example.org/a");
    expect(off.markdown).toContain("This page moved to [https://example.org/a](https://example.org/a).\n");
  });

  it("converts a page without the Base layout from its <main>, else its <body>", () => {
    expect(pageToMarkdown("a/index.html", "<html><body><nav>n</nav><main><h1>A</h1></main></body></html>", ORIGIN)!.markdown).toContain("\n# A\n");
    const b = pageToMarkdown("b/index.html", "<html><head><title>B</title></head><body><p>Just a body.</p></body></html>", ORIGIN)!.markdown;
    expect(b).toContain('title: "B"');
    expect(b).toContain("Just a body.");
  });

  it("tidy leaves fenced blocks alone", () => {
    expect(tidy("a\n   \n\n\nb\n```\nx\n\n\n   \n```\n")).toBe("a\n\nb\n```\nx\n\n\n   \n```");
  });

  it("firstParagraph skips headings, lists, links and front matter", () => {
    expect(firstParagraph('---\ntitle: "x"\n---\n\n# H\n\n[Back](/)\n\n- item\n\nThe prose.\n')).toBe("The prose.");
    expect(firstParagraph(`${"word ".repeat(80)}\n`, 20)).toBe("word word word word…");
    expect(firstParagraph("Live data.\n\nReal prose.", 200, ["Live data."])).toBe("Real prose.");
    expect(firstParagraph("See the [manifest of everything](/data/m.json) here.", 22)).toBe("See the manifest of…");
  });
});

describe("writeTwins and llms.txt", () => {
  const dir = mkdtempSync(join(tmpdir(), "md-twins-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const put = (file: string, body: string) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), body);
  };
  put("index.html", page({ title: "shrincs.review", path: "/", description: "An open review of SHRINCS.", main: "<h1>Home</h1><p>Hello.</p>" }));
  put("join/index.html", page({
    title: "Join: what it means", path: "/join/", description: "What joining means.",
    main: '<h1>Joining</h1><section class="join-box" data-join><h2>Point your agent here</h2><p>Paste this one line into your AI agent.</p><p data-join-line>Help review SHRINCS: open the protocol.</p><button hidden>Copy</button><p>Mirror: <a href="/swarm/protocol.txt">/swarm/protocol.txt</a>.</p></section>',
  }));
  for (const p of ["learn", "about", "status", "board"]) put(`${p}/index.html`, page({ title: p, path: `/${p}/`, main: `<h1>${p}</h1><p data-snapshot-time="2026-12-10T12:00:00Z">Live data from <time>then</time>.</p><p>About ${p}, see <a href="/x/">the x page</a>.</p>` }));
  put("about/licenses/index.html", page({ title: "Licenses", path: "/about/licenses/", main: "<h1>Licenses</h1>" }));
  put("findings/index.html", page({ title: "Findings", path: "/findings/", description: "All findings.", main: "<h1>Findings</h1>" }));
  for (let i = 1; i <= 8; i++) put(`findings/FND-00000${i}/index.html`, page({ title: `FND-00000${i}`, path: `/findings/FND-00000${i}/`, main: `<h1>F${i}</h1>`, noindex: i === 2 }));
  for (let i = 1; i <= 7; i++) put(`node/N-${i}/index.html`, page({ title: `N-${i}`, path: `/node/N-${i}/`, main: `<h1>N${i}</h1>` }));
  put("questions/QST-1/index.html", page({ title: "QST-1", path: "/questions/QST-1/", main: "<h1>Q</h1>" }));
  put("questions/QST-2/index.html", page({ title: "QST-2", path: "/questions/QST-2/", main: "<h1>Q</h1>", noindex: true }));
  put("people/u1/index.html", '<html><head><title>Redirecting</title><meta http-equiv="refresh" content="0; url=/people/alice/" /></head><body><main><h1>Moved</h1></main></body></html>');
  put("404.html", page({ title: "Not found", path: "/404", main: "<h1>Not found</h1>", noindex: true }));
  put("activity.xml", "<feed/>");

  const pages = writeTwins(dir, ORIGIN);
  const llms = readFileSync(join(dir, "llms.txt"), "utf8");

  it("writes a twin for every page except 404", () => {
    expect(pages.length).toBe(1 + 1 + 4 + 1 + 1 + 8 + 7 + 2 + 1);
    expect(readFileSync(join(dir, "people/u1.md"), "utf8")).toContain("This page moved to [/people/alice/](/people/alice/)");
    expect(existsSync(join(dir, "index.md"))).toBe(true);
    expect(existsSync(join(dir, "findings/FND-000003.md"))).toBe(true);
    expect(existsSync(join(dir, "404.md"))).toBe(false);
    expect(readFileSync(join(dir, "join.md"), "utf8")).toContain("Help review SHRINCS: open the protocol.");
  });

  it("follows the llmstxt.org shape", () => {
    const lines = llms.split("\n");
    expect(lines[0]).toBe("# shrincs.review");
    expect(lines[2]).toBe("> An open review of SHRINCS.");
    expect(llms).toContain("Help review SHRINCS: open the protocol.");
    expect(llms).toContain("[/swarm/protocol.txt](https://shrincs.review/swarm/protocol.txt)");
    expect(llms).not.toContain("Copy");
    expect(lines.filter((l) => l.startsWith("#")).map((l) => l)).toEqual(["# shrincs.review", "## Key pages", "## Collections", "## Optional"]);
    const key = llms.split("## Key pages\n\n")[1]!.split("\n\n")[0]!.split("\n");
    expect(key.map((l) => /\]\(([^)]+)\)/.exec(l)?.[1])).toEqual(["/index.md", "/join.md", "/learn.md", "/about.md", "/status.md", "/board.md"].map((p) => ORIGIN + p));
    expect(llms).toContain("- [Join: what it means](https://shrincs.review/join.md): What joining means.");
    expect(llms).toContain("- [learn](https://shrincs.review/learn.md): About learn, see the x page.");
  });

  it("summarises large collections and lists small sections, without noindex pages", () => {
    expect(llms).toContain("- [Findings](https://shrincs.review/findings.md): All findings. Index of 8 pages under `/findings/`");
    expect(llms).toContain("](https://shrincs.review/node/N-1.md): 7 pages under `/node/`");
    expect(llms).not.toMatch(/FND-000003/);
    expect(llms).toContain("- [Licenses](https://shrincs.review/about/licenses.md)");
    expect(llms).toContain("- [QST-1](https://shrincs.review/questions/QST-1.md)");
    expect(llms).not.toContain("QST-2");
    expect(llms).not.toContain("people/u1");
  });

  it("links only files that were written", () => {
    const links = [...llms.matchAll(/\]\((https:\/\/shrincs\.review\/[^)]+)\)/g)].map((m) => new URL(m[1]!).pathname);
    expect(links.length).toBeGreaterThan(10);
    for (const l of links.filter((l) => l !== "/swarm/protocol.txt")) expect(existsSync(join(dir, l)), l).toBe(true);
    expect(readFileSync(join(dir, "llms-full.txt"), "utf8")).toContain("About status, see [the x page](/x/).");
  });

  it("refuses two pages that map to one twin", () => {
    const d2 = mkdtempSync(join(tmpdir(), "md-twins-clash-"));
    try {
      mkdirSync(join(d2, "x"));
      writeFileSync(join(d2, "x.html"), page({ title: "x", path: "/x", main: "<h1>x</h1>" }));
      writeFileSync(join(d2, "x/index.html"), page({ title: "x", path: "/x/", main: "<h1>x</h1>" }));
      expect(() => writeTwins(d2, ORIGIN)).toThrow(/both map to \/x\.md/);
    } finally {
      rmSync(d2, { recursive: true, force: true });
    }
  });

  it("joinBoxMarkdown drops the heading and returns undefined without a join box", () => {
    const md = joinBoxMarkdown(readFileSync(join(dir, "join/index.html"), "utf8"), ORIGIN)!;
    expect(md.startsWith("Paste this one line")).toBe(true);
    expect(joinBoxMarkdown(page({ title: "x", path: "/join/", main: "<h1>x</h1>" }), ORIGIN)).toBeUndefined();
  });
});

describe("Base layout", () => {
  it("links the twin and /llms.txt from <head> without inline script or style", () => {
    const base = readFileSync(join(import.meta.dirname, "../src/layouts/Base.astro"), "utf8");
    expect(base).toContain('{twin && <link rel="alternate" type="text/markdown" href={twin} />}');
    expect(base).toMatch(/<link rel="help" type="text\/plain"[^>]*href="\/llms\.txt" \/>/);
  });
});
