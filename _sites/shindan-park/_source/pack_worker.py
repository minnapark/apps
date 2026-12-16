#!/usr/bin/env python3
"""Package the static output as a Cloudflare Pages advanced-mode Worker."""

import base64
import gzip
import json
from urllib.parse import urlsplit
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
}

files = {}
for path in sorted(DIST.rglob("*")):
    if not path.is_file():
        continue
    route = "/" + path.relative_to(DIST).as_posix()
    if route.endswith("/index.html"):
        route = route[:-len("index.html")]
    content = base64.b64encode(path.read_bytes()).decode("ascii") if path.suffix == ".png" else path.read_text(encoding="utf-8")
    files[route] = [TYPES[path.suffix], content]

assert "/" in files and "/404.html" in files
payload = json.dumps(files, ensure_ascii=False, separators=(",", ":")).encode()
encoded = base64.b64encode(gzip.compress(payload, compresslevel=9, mtime=0)).decode()
worker = (ROOT / "site_worker.mjs").read_text(encoding="utf-8").replace("@PACKED_SITE@", encoded)
origin = json.loads((ROOT / "settings.json").read_text())["origin"]
worker = worker.replace("@PRODUCTION_HOSTS@", json.dumps([urlsplit(origin).hostname]))
(ROOT / "worker").mkdir(exist_ok=True)
(ROOT / "worker" / "_worker.js").write_text(worker, encoding="utf-8")
print(f"Packed {len(files)} routes into {len(worker.encode()):,} bytes")
