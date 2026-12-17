import re, pathlib, json, subprocess, sys, urllib.parse, collections, zlib
from html.parser import HTMLParser
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from pages_sites import SITES
# Links to the production host of a site kept in _sites/<name>/ are internal links:
# they are checked against that site's files here, like minnapark.github.io/apps/ below.
OWN_HOSTS={urllib.parse.urlsplit(base).netloc:name for name,base in SITES.items()}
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
        parts=pathlib.PurePosixPath(name).parts
        site_root=root.joinpath(*parts[:2]) if len(parts)>2 and parts[0]=='_sites' else root
        if len(parts)>4 and parts[0]=='_sites' and parts[2:4]==('_source','site'):
            source=pathlib.PurePosixPath(*parts[:2],*parts[4:]).as_posix()
        elif len(parts)>4 and parts[0]=='_sites' and parts[2:4]==('_source','templates'):
            # These fragments are expanded by the site's release build into the public root.
            source=pathlib.PurePosixPath(*parts[:2],'index.html').as_posix()
        if source!=name: templates+=1
        for url in parser.links:
            try: u=urllib.parse.urlsplit(url)
            except ValueError: continue
            if not u.path or url.startswith(("#","//")): continue
            # Only build tokens in source templates are deferred; generated HTML is checked normally.
            if len(parts)>4 and parts[0]=='_sites' and parts[2]=='_source' and re.fullmatch(r'@[A-Z][A-Z0-9_]*@',url): continue
            if u.scheme and u.scheme not in ("http","https"): continue
            if u.netloc:
                if u.netloc.lower()=="minnapark.github.io" and u.path.startswith("/apps/"): target=root/urllib.parse.unquote(u.path[6:])
                elif u.netloc.lower() in OWN_HOSTS: target=root/"_sites"/OWN_HOSTS[u.netloc.lower()]/urllib.parse.unquote(u.path.lstrip("/"))
                else: external+=1; continue
            else:
                target=(site_root/urllib.parse.unquote(u.path.lstrip("/"))) if u.path.startswith("/") else (root/source).parent/urllib.parse.unquote(u.path)
            checked+=1
            if not target.exists():
                # Source fragments may point at unpublished source pages. Their generated
                # counterparts are checked against the public tree above, independently.
                source_page=site_root/'_source'/'site'/urllib.parse.unquote(u.path.lstrip('/'))
                if not (len(parts)>4 and parts[0]=='_sites' and parts[2]=='_source' and u.path.startswith('/') and source_page.exists()):
                    missing[name]+=1
    except Exception: errors+=1
print("HTML files:",len(htmls))
print("Internal references checked:",checked)
print("External references not fetched:",external)
print("Missing internal references:",sum(missing.values()),"across",len(missing),"files")
print("HTML read failures:",errors)
print("Templates checked in deployment context:",templates)
print("Missing path checksums:",",".join(format(zlib.crc32(p.encode()),"08x")+":"+str(n) for p,n in sorted(missing.items())))
if errors or missing: raise SystemExit(1)
