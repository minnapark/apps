// The asset map is inserted by pack_worker.py. It contains only public site files.
const packedSite = "@PACKED_SITE@";
const productionHosts = new Set(@PRODUCTION_HOSTS@);
let siteFiles;

async function readSite() {
  if (siteFiles) return siteFiles;
  const compressed = Uint8Array.from(atob(packedSite), character => character.charCodeAt(0));
  const decoded = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  siteFiles = JSON.parse(await new Response(decoded).text());
  return siteFiles;
}

export default {
  async fetch(request) {
    const response = await serve(request);
    if (productionHosts.has(new URL(request.url).hostname)) return response;
    const preview = new Response(response.body, response);
    preview.headers.set("X-Robots-Tag", "noindex");
    return preview;
  }
};

async function serve(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const files = await readSite();
  const url = new URL(request.url);
  const path = url.pathname;
  const canonicalPath = path.endsWith("/index.html")
    ? path.slice(0, -"index.html".length)
    : path + "/";
  if (!Object.hasOwn(files, path) && Object.hasOwn(files, canonicalPath)) {
    url.pathname = canonicalPath;
    return Response.redirect(url.toString(), 308);
  }

  const found = Object.hasOwn(files, path);
  const [contentType, content] = files[found ? path : "/404.html"];
  let body = null;
  if (request.method === "GET") {
    body = contentType === "image/png" ? Uint8Array.from(atob(content), char => char.charCodeAt(0)) : content;
  }
  return new Response(body, {
    status: found ? 200 : 404,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": path.startsWith("/assets/") && found ? "public, max-age=3600" : "public, max-age=300",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
