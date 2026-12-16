// 相性コンパス: AdSense ownership verification, 2026-11-11.
// Keep the pinned original deployment: it supplies the unchanged application.
// Do not delete d31296a9-7f60-4e2c-b63e-2e4174dd01e3 while this deployment is live.
const ORIGINAL_HOST = "d31296a9.aisho-compass.pages.dev";
const OWNERSHIP_TAG = '<meta name="google-adsense-account" content="ca-pub-3839032295690316">';
const ADS_TXT = "google.com, pub-3839032295690316, DIRECT, f08c47fec0942fa0\n";

export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.pathname === "/ads.txt" && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(request.method === "HEAD" ? null : ADS_TXT, {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "public, max-age=300",
          "x-content-type-options": "nosniff"
        }
      });
    }
    const upstream = new URL(request.url);
    upstream.hostname = ORIGINAL_HOST;
    const response = await fetch(new Request(upstream, request), { redirect: "manual" });
    const headers = new Headers(response.headers);
    const location = headers.get("location");
    if (location) {
      const destination = new URL(location, upstream);
      if (destination.hostname === ORIGINAL_HOST) {
        destination.hostname = incoming.hostname;
        headers.set("location", destination.toString());
      }
    }
    const html = /\btext\/html\b/i.test(headers.get("content-type") || "");
    if (request.method === "GET" && response.status === 200 && html && response.body) {
      for (const header of ["content-length", "etag", "content-md5", "digest", "content-digest", "repr-digest"]) {
        headers.delete(header);
      }
      return new HTMLRewriter().on("head", {
        element(element) {
          element.append(OWNERSHIP_TAG, { html: true });
        }
      }).transform(new Response(response.body, { status: response.status, statusText: response.statusText, headers }));
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
};

