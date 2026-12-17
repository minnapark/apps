"""Pack the current public files; keep the original handler for unmapped requests."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
routes={'/':'index.html','/about.html':'about.html','/privacy.html':'privacy.html','/shikumi.html':'shikumi.html','/aisho-tanjoubi/':'aisho-tanjoubi/index.html','/aisho-tanjoubi':'aisho-tanjoubi/index.html','/robots.txt':'robots.txt','/sitemap.xml':'sitemap.xml','/ads.txt':'ads.txt'}
types={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'}
files={route:[types[Path(name).suffix],(ROOT/name).read_text(encoding='utf-8')] for route,name in routes.items()}
original=(ROOT/'_source/original-worker.js').read_text(encoding='utf-8').replace('export default {','const originalWorker = {',1)
wrapper='''\n// Serve the captured production bodies directly from the Git-managed files.\n// Other paths/methods retain the exact existing upstream behavior.\nconst files = @FILES@;\nexport default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    if (request.method !== "GET" || !Object.hasOwn(files, url.pathname)) return originalWorker.fetch(request);\n    const [contentType, body] = files[url.pathname];\n    const headers = new Headers({ "content-type": contentType, "cache-control": url.pathname === "/ads.txt" ? "public, max-age=300" : "public,max-age=300", "x-content-type-options": "nosniff" });\n    if (url.pathname !== "/ads.txt") headers.set("referrer-policy", "strict-origin-when-cross-origin");\n    if (url.hostname !== "aisho-compass.pages.dev") headers.set("x-robots-tag", "noindex");\n    return new Response(body, {headers});\n  }\n};\n'''
(ROOT/'_worker.js').write_text(original+wrapper.replace('@FILES@',json.dumps(files,ensure_ascii=False,separators=(',',':'))),encoding='utf-8')
