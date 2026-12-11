import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";

// Runs against the site built from tests/fixtures/content + tests/fixtures/api-snapshot.json (scripts/e2e-build.sh).
// Assertions never depend on the outcome rule's exact results (that rule lives in the checker).

const ROUTES = [
  "/", "/join/", "/findings/", "/findings/FND-000001/", "/findings/FND-000090/", "/findings/state/intake/", "/findings/type/sec/",
  "/findings/claimed/high/", "/findings/verified/unverified/", "/findings/finder/erin-fixture/", "/questions/", "/questions/QST-000001/",
  "/leads/", "/leads/LEAD-000001/", "/node/SPC-state-management/", "/node/CON-merkle-tree/", "/node/TASK-000001/", "/node/REV-000001/",
  "/node/PIN-R0-bip/", "/board/", "/board/kind/area-review/", "/board/track/engineering/", "/activity/", "/activity/findings/",
  "/leaderboards/", "/leaderboards/reviews/30d/", "/leaderboards/reviewers/all/", "/people/", "/people/alice-fixture/", "/graveyard/",
  "/baseline/", "/status/", "/audit/", "/orchestrator/", "/about/", "/about/independence/", "/about/governance/", "/about/licenses/",
  "/data/", "/learn/",
];

for (const route of ROUTES) {
  test(`route ${route} renders with one h1`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("main#main")).toHaveCount(1);
    await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#main");
  });
}

test("unknown route gives the 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Page not found");
});

test("homepage has exactly one join line naming the tagged protocol URL", async ({ page }) => {
  await page.goto("/");
  const line = page.locator("[data-join-line]");
  await expect(line).toHaveCount(1);
  await expect(line).toContainText("https://github.com/shrincsnet/shrincs.review/blob/protocol-v0.1.0/protocol/protocol.txt");
  await expect(line).toContainText("do nothing until I give the go-ahead");
  await expect(page.getByText("Sponsored by AnchorWatch as a free public resource; editorially independent")).toBeVisible();
});

test("copy button is progressive enhancement", async ({ page, context, javaScriptEnabled }) => {
  await page.goto("/");
  const btn = page.locator("button[data-copy-target='join-line']");
  if (!javaScriptEnabled) {
    await expect(btn).toBeHidden();
    await expect(page.locator("[data-join-line]")).toBeVisible();
    return;
  }
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await expect(btn).toBeVisible();
  await btn.click();
  await expect(page.locator("#join-copy-status")).toHaveText("Copied to clipboard.");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("protocol-v0.1.0/protocol/protocol.txt");
});

// The button is sized by its idle label; the shorter failed label shares its grid cell, so nothing moves.
// Checked on the themed home page and on /join, at desktop and phone widths.
for (const [path, width] of [["/", 1440], ["/", 390], ["/join/", 1440], ["/join/", 390]] as const) {
test(`a failed copy shows a visible state without moving the layout (${path} at ${width}px)`, async ({ page, javaScriptEnabled }) => {
  test.skip(!javaScriptEnabled, "copy button needs JS");
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) } });
    document.execCommand = () => false;
  });
  await page.goto(path);
  const btn = page.locator("button[data-copy-target='join-line']");
  await expect(btn).toBeVisible();
  await btn.scrollIntoViewIfNeeded(); // boxes are viewport-relative; measure at the scroll position the click uses
  const before = await btn.boundingBox();
  // The button hugs its content: padding + icon + gap + idle label, give or take a pixel of rounding.
  const content = await btn.evaluate((el) => {
    const cs = getComputedStyle(el);
    const icon = el.querySelector(".copy-icon")!.getBoundingClientRect().width;
    // Measure the idle text itself: grid items stretch to the cell, so the span's own box would hide a wider hidden label.
    const r = document.createRange();
    r.selectNodeContents(el.querySelector(".label-idle")!);
    const idle = r.getBoundingClientRect().width;
    return parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)
      + icon + parseFloat(cs.columnGap || "0") + idle;
  });
  expect(Math.abs(before!.width - content)).toBeLessThan(2);
  const lineBefore = await page.locator("[data-join-line]").boundingBox();
  await btn.click();
  await expect(btn).toHaveAttribute("data-copy-state", "failed");
  await expect(btn.locator(".label-fail")).toBeVisible();
  await expect(btn.locator(".label-idle")).toBeHidden();
  await expect(btn.locator(".icon-fail")).toHaveCSS("opacity", "1");
  // The failed look must beat any themed button fill (the home page's gold pill is unlayered).
  await expect(btn).toHaveCSS("background-image", "none");
  await expect(btn).toHaveCSS("color", "rgb(255, 163, 163)");
  await expect(page.locator("#join-copy-status")).toHaveText("Copy failed: select the text and copy it by hand.");
  expect(await btn.boundingBox()).toEqual(before);
  expect(await page.locator("[data-join-line]").boundingBox()).toEqual(lineBefore);
  await page.waitForTimeout(2300);
  await expect(btn).toHaveAttribute("data-copy-state", "failed");
});
}

// The simple home: the headline, the join line, its copy button, the "What is this?" link and the one reassurance
// all sit above the fold at desktop and phone sizes; the explainer starts below it; nothing scrolls sideways.
for (const [width, height] of [[1440, 900], [390, 844]] as const) {
test(`homepage fold holds the join line and both calls to action (${width}x${height})`, async ({ page, javaScriptEnabled }) => {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  const bottom = async (sel: string) => { const b = await page.locator(sel).first().boundingBox(); expect(b, sel).not.toBeNull(); return b!.y + b!.height; };
  for (const sel of ["#sp-title", ".wr-instruct", "[data-join-line]", "a.wr-what", ".wr-reassure"]) expect(await bottom(sel), sel).toBeLessThanOrEqual(height);
  if (javaScriptEnabled) expect(await bottom("button[data-copy-target='join-line']")).toBeLessThanOrEqual(height);
  expect((await page.locator("#what-title").boundingBox())!.y).toBeGreaterThanOrEqual(height);
  await expect(page.locator("a.wr-what")).toHaveAttribute("href", "#what-title");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
}

test("intake items never appear on the homepage but do on /findings, /activity and their own page", async ({ page }) => {
  await page.goto("/");
  expect(await page.content()).not.toContain("FND-000090");
  await page.goto("/findings/");
  await expect(page.locator("a[href='/findings/FND-000090/']")).toHaveCount(1);
  await page.goto("/activity/");
  await expect(page.locator("[data-activity='FND-000090']").first()).toBeVisible();
  await page.goto("/findings/FND-000090/");
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.locator("[data-intake]")).toBeVisible();
  await expect(page.locator(".unverified").first()).toHaveText("[UNVERIFIED CLAIM]");
});

test("finding page shows claimed and verified severity labels, state, credit and reviews", async ({ page }) => {
  await page.goto("/findings/FND-000004/");
  const labels = page.locator("[data-finding-labels]");
  await expect(labels.locator("[data-claimed]")).toContainText("claimed: high");
  await expect(labels.locator(".sev-verified, .sev-none")).toHaveCount(1);
  await expect(labels.locator("[data-state]")).toHaveCount(1);
  if ((await labels.locator(".sev-verified").count()) === 0) await expect(labels.locator(".unverified")).toHaveText("[UNVERIFIED CLAIM]");
  await expect(page.locator("[data-credit] a[data-person]").first()).toBeVisible();
  await expect(page.locator("[data-credit] [data-agent]")).toContainText("agent");
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("[data-review] [data-agent]")).toHaveCount(1);
  await expect(page.locator("[data-quorum]")).toBeVisible();
});

test("noindex exactly on intake, intake-rejected, withdrawn and refuted findings", async ({ page }) => {
  await page.goto("/findings/");
  const ids = await page.locator("#findings-table tbody tr td:first-child a").allTextContents();
  expect(ids.length).toBeGreaterThanOrEqual(8);
  for (const id of ids) {
    await page.goto(`/findings/${id}/`);
    const state = await page.locator("[data-finding-labels] [data-state]").getAttribute("data-state");
    const robots = page.locator("meta[name='robots']");
    if (["intake", "intake-rejected", "withdrawn", "refuted"].includes(String(state))) await expect(robots).toHaveAttribute("content", "noindex, nofollow");
    else await expect(robots).toHaveCount(0);
  }
  await page.goto("/findings/FND-000003/");
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, nofollow");
});

test("XSS fixture renders inert", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (d) => { dialogs.push(d.message()); void d.dismiss(); });
  await page.goto("/findings/FND-000005/");
  const html = await page.content();
  expect(html).not.toMatch(/<script[^>]*>\s*alert/);
  expect(html).not.toContain("onerror");
  expect(html).not.toContain("javascript:");
  await expect(page.locator("main img")).toHaveCount(0);
  await expect(page.locator("[data-author-response]")).toBeVisible();
  await expect(page.locator("main a[href='https://github.com/SHRINCS/shrincs-bip']")).toHaveAttribute("rel", "ugc nofollow noopener");
  expect(dialogs).toEqual([]);
});

test("person redirect from numeric ID", async ({ page, javaScriptEnabled }) => {
  const res = await page.request.get("/people/u9000001/");
  const body = await res.text();
  expect(body).toContain('http-equiv="refresh"');
  expect(body).toContain("/people/alice-fixture/");
  if (javaScriptEnabled) {
    await page.goto("/people/u9000001/");
    await page.waitForURL("**/people/alice-fixture/");
    await expect(page.locator("h1")).toHaveText("alice-fixture");
  }
});

test("protocol mirrors are served as plain text", async ({ request }) => {
  for (const path of ["/swarm/protocol.txt", "/swarm/protocol-0.1.0.txt"]) {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/plain");
    expect(await res.text()).toContain("Version: 0.1.0");
  }
  const text = await (await request.get("/swarm/protocol.txt")).text();
  const sha = createHash("sha256").update(text).digest("hex");
  const join = await (await request.get("/join/")).text();
  expect(join).toContain(sha);
});

test("data manifest entries resolve and hashes match", async ({ request }) => {
  const manifest = await (await request.get("/data/content-manifest.json")).json();
  expect(manifest.files.length).toBeGreaterThan(5);
  for (const f of manifest.files) {
    const res = await request.get(f.path);
    expect(res.status()).toBe(200);
    const body = await res.body();
    expect(createHash("sha256").update(body).digest("hex")).toBe(f.sha256);
    expect(f.path).toBe(`/data/content/${f.sha256}.json`);
  }
});

test("pages load no external resources and have no inline scripts or styles", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith(`http://127.0.0.1:${process.env.E2E_PORT ?? 4329}/`)) external.push(r.url()); });
  for (const route of ["/", "/findings/FND-000001/", "/board/", "/baseline/", "/join/"]) {
    await page.goto(route);
    const html = await page.content();
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
    expect(html).not.toMatch(/<style[\s>]/);
    expect(html).not.toMatch(/\sstyle="/);
    for (const attr of await page.locator("script[src], link[href], img[src], iframe, source[src]").evaluateAll((els) =>
      els.map((e) => e.getAttribute("src") ?? (e.tagName === "LINK" && e.getAttribute("rel") !== "canonical" ? e.getAttribute("href") : null) ?? ""))) {
      expect(attr === "" || attr.startsWith("/")).toBeTruthy();
    }
  }
  expect(external).toEqual([]);
});

test("feeds are Atom", async ({ request }) => {
  for (const path of ["/activity.xml", "/activity/findings.xml", "/activity/leases.xml"]) {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
  }
});

test("live pages print snapshot time and count definitions", async ({ page }) => {
  for (const route of ["/", "/board/", "/audit/", "/status/"]) {
    await page.goto(route);
    await expect(page.locator("[data-snapshot-time='2026-12-10T12:00:00Z']").first()).toBeVisible();
  }
  await page.goto("/");
  for (const c of await page.locator("[data-counter]").all()) await expect(c).toContainText("Counts:");
});

test("baseline lists active pins with commit and licence", async ({ page }) => {
  await page.goto("/baseline/");
  await expect(page.locator("[data-pin]")).toHaveCount(4);
  await expect(page.locator("[data-pin='PIN-R0-csm']")).toContainText("sha256");
});

test("board has a column per task state and shows holders", async ({ page }) => {
  await page.goto("/board/");
  await expect(page.locator("[data-column]")).toHaveCount(8);
  await expect(page.locator("[data-task] a[data-person]").first()).toBeVisible();
});

test("findings filter works without JS via facet pages, and combines with JS", async ({ page, javaScriptEnabled }) => {
  await page.goto("/findings/claimed/critical/");
  const rows = page.locator("#findings-table tbody tr");
  for (const r of await rows.all()) await expect(r).toHaveAttribute("data-claimed", "critical");
  if (javaScriptEnabled) {
    await page.goto("/findings/");
    await page.locator("#findings-filter select[name='type']").selectOption("sec");
    for (const r of await page.locator("#findings-table tbody tr:visible").all()) await expect(r).toHaveAttribute("data-type", "sec");
  }
});
