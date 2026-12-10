// Agent UX at the edge: the viewer-response CloudFront Function adds `Link` to an HTML page's Markdown twin and
// X-Robots-Tag noindex to twins; the viewer-request function must leave .md and llms.txt paths alone.
// The functions are plain ES5 (cloudfront-js-2.0) and run here as-is.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { markdownTwinPath } from "../../../site/src/lib/markdown-twin.ts";
import { INFRA, read, resources, stripComments } from "./hcl.ts";

type Headers = Record<string, { value: string }>;
interface Res { statusCode: number; headers: Headers }
type Handler = (event: { request: { uri: string; headers?: Headers }; response?: Res }) => Res | { uri: string; statusCode?: number };

const responseSrc = read(join(INFRA, "modules/web-host/viewer-response.js"));
const viewerResponse = new Function(`${responseSrc}\nreturn { handler, markdownTwin };`)() as { handler: Handler; markdownTwin: (u: string) => string | null };

// Render the viewer-request template the way Terraform would for these inputs.
const requestSrc = read(join(INFRA, "modules/web-host/viewer-request.js.tftpl"))
  .replace("${jsonencode(canonical)}", JSON.stringify("shrincs.review"))
  .replace("${jsonencode(redirect_hosts)}", JSON.stringify(["www.shrincs.review"]));
const viewerRequest = new Function(`${requestSrc}\nreturn handler;`)() as Handler;

const html = (uri: string, statusCode = 200, extra: Headers = {}) =>
  viewerResponse.handler({ request: { uri }, response: { statusCode, headers: { "content-type": { value: "text/html; charset=utf-8" }, ...extra } } }) as Res;

describe("viewer-response function", () => {
  it("links 200 HTML pages to their twin, before or after the viewer-request rewrite", () => {
    for (const [uri, twin] of [["/", "/index.md"], ["/index.html", "/index.md"], ["/join/", "/join.md"], ["/join/index.html", "/join.md"], ["/join", "/join.md"], ["/findings/FND-000001/index.html", "/findings/FND-000001.md"], ["/audit/op/lease.issue/index.html", "/audit/op/lease.issue.md"], ["/audit/op/lease.issue/", "/audit/op/lease.issue.md"]]) {
      expect(html(uri!).headers.link, uri).toEqual({ value: `<${twin}>; rel="alternate"; type="text/markdown"` });
    }
  });

  it("adds nothing to errors, non-HTML, the 404 page or responses that carry X-Robots-Tag", () => {
    expect(html("/nope/index.html", 404).headers.link).toBeUndefined();
    expect(html("/404.html").headers.link).toBeUndefined();
    expect(html("/findings/FND-000999/index.html", 200, { "x-robots-tag": { value: "noindex, nofollow" } }).headers.link).toBeUndefined();
    const css = viewerResponse.handler({ request: { uri: "/_astro/a.css" }, response: { statusCode: 200, headers: { "content-type": { value: "text/css" } } } }) as Res;
    expect(css.headers).toEqual({ "content-type": { value: "text/css" } });
  });

  it("marks twins noindex and leaves an existing X-Robots-Tag", () => {
    const md = viewerResponse.handler({ request: { uri: "/join.md" }, response: { statusCode: 200, headers: { "content-type": { value: "text/markdown; charset=utf-8" } } } }) as Res;
    expect(md.headers["x-robots-tag"]).toEqual({ value: "noindex" });
    expect(md.headers.link).toBeUndefined();
    const nf = viewerResponse.handler({ request: { uri: "/gone.md" }, response: { statusCode: 404, headers: { "x-robots-tag": { value: "noindex" }, "content-type": { value: "text/html" } } } }) as Res;
    expect(nf.headers["x-robots-tag"]).toEqual({ value: "noindex" });
  });

  it("maps paths exactly like the site's markdownTwinPath", () => {
    const cases = ["/", "/index.html", "/join/", "/join", "/join/index.html", "/a/b/c/", "/a/b/c/index.html", "/old.html", "/404", "/404/", "/404.html", "/activity.xml", "/llms.txt", "/x.md", "//", "/people/u9000001/", "/audit/op/finding.intake/", "/audit/op/finding.intake/index.html", "/audit/op/finding.intake", "/a.b.html", "/x.md/"];
    for (const c of cases) expect(viewerResponse.markdownTwin(c), c).toBe(markdownTwinPath(c));
  });

  it("is ES5 with no imports (cloudfront-js-2.0)", () => {
    expect(responseSrc).not.toMatch(/\b(import|require|const|let|async|await)\b|=>/);
  });
});

describe("viewer-request function", () => {
  it("leaves twins and llms.txt alone and still maps directories", () => {
    for (const uri of ["/join.md", "/findings/FND-000001.md", "/index.md", "/llms.txt", "/llms-full.txt"]) expect((viewerRequest({ request: { uri, headers: { host: { value: "shrincs.review" } } } }) as { uri: string }).uri).toBe(uri);
    expect((viewerRequest({ request: { uri: "/join/", headers: { host: { value: "shrincs.review" } } } }) as { uri: string }).uri).toBe("/join/index.html");
    expect((viewerRequest({ request: { uri: "/join", headers: { host: { value: "shrincs.review" } } } }) as { uri: string }).uri).toBe("/join/index.html");
  });
});

describe("web-host wiring", () => {
  const web = stripComments(read(join(INFRA, "modules/web-host/main.tf")));
  const fn = resources(web, "aws_cloudfront_function").find((r) => r.name === "viewer_response");
  const dist = resources(web, "aws_cloudfront_distribution").find((r) => r.name === "site")!.body;

  it("publishes the function from viewer-response.js", () => {
    expect(fn?.body).toMatch(/runtime\s*=\s*"cloudfront-js-2\.0"/);
    expect(fn?.body).toMatch(/publish\s*=\s*true/);
    expect(fn?.body).toMatch(/code\s*=\s*file\("\$\{path\.module\}\/viewer-response\.js"\)/);
  });

  it("runs it on the S3 site behaviours only (default and /findings/FND-*)", () => {
    const uses = [...dist.matchAll(/event_type\s*=\s*"viewer-response"\s*\n\s*function_arn\s*=\s*aws_cloudfront_function\.viewer_response\.arn/g)];
    expect(uses).toHaveLength(2);
    const def = /default_cache_behavior\s*\{([\s\S]*?)\n {2}\}/.exec(dist)?.[1] ?? "";
    expect(def).toMatch(/aws_cloudfront_function\.viewer_response\.arn/);
    const findings = /path_pattern\s*=\s*"\/findings\/FND-\*"([\s\S]*?)\n {2}\}/.exec(dist)?.[1] ?? "";
    expect(findings).toMatch(/aws_cloudfront_function\.viewer_response\.arn/);
  });
});
