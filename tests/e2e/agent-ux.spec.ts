import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, test } from "@playwright/test";

// Agent UX: every page links its Markdown twin and /llms.txt; the twins and llms.txt are served as text.
// The `Link` response header is added by the CloudFront viewer-response function (infra tests), not by this server.

const PAGES: [string, string][] = [
  ["/", "/index.md"],
  ["/join/", "/join.md"],
  ["/findings/FND-000001/", "/findings/FND-000001.md"],
  ["/people/alice-fixture/", "/people/alice-fixture.md"],
  ["/leaderboards/reviews/30d/", "/leaderboards/reviews/30d.md"],
];

for (const [route, twin] of PAGES) {
  test(`${route} links its Markdown twin ${twin}`, async ({ page, request }) => {
    await page.goto(route);
    await expect(page.locator('head link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", twin);
    await expect(page.locator('head link[rel="help"]')).toHaveAttribute("href", "/llms.txt");
    const res = await request.get(twin);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
    const body = await res.text();
    expect(body).toMatch(/^---\ntitle: "[^"\n]+"\nurl: "https?:\/\/[^"\n]+"\n/);
    expect(body).toContain(`${route}"`);
  });
}

test("the 404 page has no Markdown twin link", async ({ page }) => {
  await page.goto("/no-such-page/");
  await expect(page.locator('head link[type="text/markdown"]')).toHaveCount(0);
});

test("/join.md carries the join line and the protocol facts", async ({ request }) => {
  const res = await request.get("/join.md");
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain("# Joining the review");
  expect(body).toContain("Help review SHRINCS");
  expect(body).toMatch(/\| Tier \|/);
  expect(body).not.toContain("Skip to main content");
});

test("/llms.txt is plain text and every link resolves", async ({ request }) => {
  const res = await request.get("/llms.txt");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("text/plain; charset=utf-8");
  const body = await res.text();
  expect(body.startsWith("# shrincs.review\n\n> ")).toBe(true);
  expect(body).toContain("## Key pages");
  // Site links are absolute URLs on the build's SITE_ORIGIN (the home twin's origin); the join box also links GitHub.
  const urls = [...body.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => new URL(m[1]!));
  const origin = urls.find((u) => u.pathname === "/index.md")!.origin;
  const links = urls.filter((u) => u.origin === origin).map((u) => u.pathname);
  expect(links.length).toBeGreaterThan(10);
  expect(links).toContain("/join.md");
  for (const path of new Set(links)) {
    const r = await request.get(path);
    expect(r.status(), path).toBe(200);
    expect((await r.text()).length, path).toBeGreaterThan(0);
  }
  const full = await request.get("/llms-full.txt");
  expect(full.status()).toBe(200);
  expect(await full.text()).toContain("# Joining the review");
});

// The edge (infra/modules/web-host/viewer-response.js, run as-is) decorates every 200 HTML response without
// X-Robots-Tag. Over the whole build, each twin it would advertise must exist, including redirect stubs such as
// /people/u<id>/ for people with a login and real numeric profiles for people without one.
test("every twin the edge would advertise exists in the build", async ({ request }) => {
  const dist = join(process.cwd(), "site/dist-e2e");
  const src = readFileSync(join(process.cwd(), "infra/modules/web-host/viewer-response.js"), "utf8");
  type Res = { statusCode: number; headers: Record<string, { value: string }> };
  const edge = new Function(`${src}\nreturn handler;`)() as (e: { request: { uri: string }; response: Res }) => Res;
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(".html") ? [join(d, e.name)] : []));
  const files = walk(dist).map((f) => relative(dist, f).split("\\").join("/"));
  const stub = readFileSync(join(dist, "people/u9000001/index.html"), "utf8");
  const real = readFileSync(join(dist, "people/u9000008/index.html"), "utf8");
  expect(stub).toMatch(/http-equiv="refresh"/); // premise: a numeric person URL that redirects
  expect(real).not.toMatch(/http-equiv="refresh"/); // premise: a numeric person URL that is the profile
  const checked: string[] = [];
  for (const file of files) {
    if (file === "404.html") continue; // served only with status 404 (edge-not-found), never decorated
    const uri = `/${file}`;
    const res = edge({ request: { uri }, response: { statusCode: 200, headers: { "content-type": { value: "text/html; charset=utf-8" } } } });
    const link = res.headers.link?.value;
    expect(link, uri).toBeTruthy();
    const twin = /^<([^>]+)>/.exec(link!)![1]!;
    expect(existsSync(join(dist, twin)), `${uri} -> ${twin}`).toBe(true);
    checked.push(twin);
  }
  expect(checked).toContain("/people/u9000001.md");
  expect(checked).toContain("/people/u9000008.md");
  expect(checked.length).toBe(files.length - 1);
  const moved = await request.get("/people/u9000001.md");
  expect(moved.status()).toBe(200);
  const body = await moved.text();
  expect(body).toContain("robots: noindex");
  expect(body).toMatch(/This page moved to \[\/people\/[^\]]+\/\]\(\/people\/[^)]+\/\)/);
  expect((await (await request.get("/people/u9000008.md")).text())).toContain("# u9000008");
});
