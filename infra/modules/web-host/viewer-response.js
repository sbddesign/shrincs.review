// CloudFront Function (cloudfront-js-2.0), viewer response. Attached by modules/web-host to the S3 site behaviours.
// Agent UX: every HTML page of the site has a Markdown twin (site/src/lib/markdown-twin.ts has the same mapping;
// infra/tests/policy/viewer-response.test.ts keeps the two equal).
// - 200 HTML: add `Link: </x/y.md>; rel="alternate"; type="text/markdown"`. Responses that already carry
//   X-Robots-Tag are skipped: the API host's /findings/FND-* intake fallback sets it and has no twin.
// - .md twins: X-Robots-Tag noindex, so search engines index the HTML page and a noindex page's twin stays out.

function markdownTwin(uri) {
  var p = uri;
  // A directory path or an .html file is a page even when a segment has a dot (/audit/op/finding.intake/).
  var page = p.slice(-1) === "/" || p.slice(-5) === ".html";
  if (p.slice(-11) === "/index.html") p = p.slice(0, -10);
  else if (p.slice(-5) === ".html") p = p.slice(0, -5);
  p = p.replace(/\/+$/, "");
  if (p === "") return "/index.md";
  if (p === "/404") return null;
  if (!page && /\.[^/]*$/.test(p)) return null;
  return p + ".md";
}

function handler(event) {
  var response = event.response;
  var headers = response.headers;
  var uri = event.request.uri;
  if (uri.slice(-3) === ".md") {
    if (!headers["x-robots-tag"]) headers["x-robots-tag"] = { value: "noindex" };
    return response;
  }
  var type = headers["content-type"] ? headers["content-type"].value : "";
  if (response.statusCode !== 200 || type.indexOf("text/html") !== 0 || headers["x-robots-tag"]) return response;
  var twin = markdownTwin(uri);
  if (twin) headers["link"] = { value: "<" + twin + '>; rel="alternate"; type="text/markdown"' };
  return response;
}
