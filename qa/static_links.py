import pathlib, json, subprocess, urllib.parse, collections, zlib
from html.parser import HTMLParser
root=pathlib.Path(".").resolve()
files=[p for p in subprocess.check_output(["git","ls-files","-z"]).decode().split("\0") if p]
htmls=[p for p in files if p.lower().endswith(".html")]
class Links(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if v and k in ("href","src","poster","action","data-src"): self.links.append(v)
missing=collections.Counter(); checked=0; external=0; errors=0; templates=0
source_context={"games/deployment/games-index-before-20261104.html":"games/index.html","games/tools/_src/hub.html":"games/tools/index.html"}
for name in htmls:
    try:
        parser=Links(); parser.feed((root/name).read_text("utf-8"))
        source=source_context.get(name,name)
        if source!=name: templates+=1
        for url in parser.links:
            try: u=urllib.parse.urlsplit(url)
            except ValueError: continue
            if not u.path or url.startswith(("#","//")): continue
            if u.scheme and u.scheme not in ("http","https"): continue
            if u.netloc:
                if u.netloc.lower()=="minnapark.github.io" and u.path.startswith("/apps/"): target=root/urllib.parse.unquote(u.path[6:])
                else: external+=1; continue
            else:
                target=(root/urllib.parse.unquote(u.path.lstrip("/"))) if u.path.startswith("/") else (root/source).parent/urllib.parse.unquote(u.path)
            checked+=1
            if not target.exists(): missing[name]+=1
    except Exception: errors+=1
print("HTML files:",len(htmls))
print("Internal references checked:",checked)
print("External references not fetched:",external)
print("Missing internal references:",sum(missing.values()),"across",len(missing),"files")
print("HTML read failures:",errors)
print("Templates checked in deployment context:",templates)
print("Missing path checksums:",",".join(format(zlib.crc32(p.encode()),"08x")+":"+str(n) for p,n in sorted(missing.items())))
if errors or missing: raise SystemExit(1)
