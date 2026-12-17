import collections, concurrent.futures, hashlib, ipaddress, json, pathlib, re, socket, subprocess, time, urllib.parse, urllib.request, urllib.error
import sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from pages_sites import SITES
OWN_HOSTS={urllib.parse.urlsplit(base).hostname for base in SITES.values()}
from html.parser import HTMLParser
root=pathlib.Path(".")
class Links(HTMLParser):
    def __init__(self): super().__init__(); self.urls=[]
    def handle_starttag(self,tag,attrs):
        if tag=='link' and set(dict(attrs).get('rel','').lower().split()) & {'preconnect','dns-prefetch'}: return
        for k,v in attrs:
            if v and k in ("href","src","poster","action","data-src") and (v.startswith("https://") or v.startswith("http://")): self.urls.append((tag,k,v))
files=[p for p in subprocess.check_output(["git","ls-files","-z"]).decode().split("\0") if p.lower().endswith(".html")]
refs=collections.defaultdict(set)
for p in files:
    parser=Links(); parser.feed((root/p).read_text("utf-8"))
    for tag,k,v in parser.urls:
        u=urllib.parse.urlsplit(v)
        if u.hostname=="minnapark.github.io" and u.path.startswith("/apps/"): continue
        # Own Cloudflare Pages hosts are checked against _sites/ by static_links.py, and the live
        # bodies by pages_sites.py after each deploy; fetching them here would race the deploy.
        if u.hostname in OWN_HOSTS: continue
        refs[urllib.parse.urldefrag(v)[0]].add((p,tag,k))
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
def safe(u):
    p=urllib.parse.urlsplit(u)
    if p.scheme!="https" or not p.hostname or p.username or p.password or p.port not in (443,None): return False
    if p.hostname.endswith((".local",".internal",".localhost")): return False
    if re.search(r"(?:login|logout|claim|delete|unsubscribe|checkout|purchase|authorize|callback|token|password|reset|signout|signin)",p.path,re.I): return False
    if re.search(r"(?:token|key|email|mail|password|auth|session|address|tel|lat|lon|uid|code|secret)=",p.query,re.I): return False
    try: return all(ipaddress.ip_address(x[4][0]).is_global for x in socket.getaddrinfo(p.hostname,443,type=socket.SOCK_STREAM))
    except OSError: return False
def probe(url,method):
    u=url
    for _ in range(4):
        try:
            if not safe(u): return ("not_checked_safety",None)
            req=urllib.request.Request(u,method=method,headers={"User-Agent":"MinnaParkLinkQA/1.0"})
            try:
                with opener.open(req,timeout=8) as res:
                    if method=="GET": res.read(65536)
                    return ("reachable" if 200<=res.status<300 else "http_other",res.status)
            except urllib.error.HTTPError as e:
                if e.code in (301,302,303,307,308) and e.headers.get("Location"):
                    u=urllib.parse.urljoin(u,e.headers["Location"]); continue
                if e.code in (401,403,405,429,503): return ("restricted_or_head_unsupported",e.code)
                if e.code in (404,410): return ("not_found",e.code)
                return ("http_other",e.code)
        except Exception: return ("transport_unverified",None)
    return ("redirect_unverified",None)
# Some servers answer HEAD with 404/405/429 while the same page opens normally. Browsers use GET,
# so an HTTP error on HEAD is confirmed with one small GET (first 64 KiB). A link that also fails
# with GET keeps the failing status, so dead links still fail the run.
GET_CONFIRMED=set()
def check(url):
    head=probe(url,"HEAD")
    # A connection that times out or resets once is retried once after a short pause; a host that
    # cannot be reached twice in a row still fails the run.
    if head[0]=="transport_unverified":
        time.sleep(2); head=probe(url,"HEAD")
    if head[0] not in ("not_found","restricted_or_head_unsupported","http_other"): return head
    get=probe(url,"GET")
    if get[0]=="reachable":
        GET_CONFIRMED.add((url,head[1])); return ("reachable",get[1])
    return get if get[0]!="transport_unverified" else head
# Official opt-out pages that AdSense privacy notices link to. They cannot be confirmed with an
# automated HEAD request (sign-in redirect / bot blocking), so they are reported for a manual
# check instead of failing the run. Open each one in a browser when this list is reviewed.
MANUAL_CHECK={
    "https://myadcenter.google.com/":"Google My Ad Center (redirects to sign-in)",
    "https://www.aboutads.info/choices/":"DAA opt-out page (rejects automated HEAD requests)",
    "https://optout.aboutads.info/":"DAA WebChoices opt-out tool (rate-limits automated requests)",
}
stats=collections.Counter(); details=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
    for url,(status,code) in zip(refs,pool.map(check,refs)):
        if status!="reachable" and url in MANUAL_CHECK: status="manual_check_required"
        stats[status]+=1
        if status!="reachable":
            details.append({"id":hashlib.sha256(url.encode()).hexdigest()[:12],"host":urllib.parse.urlsplit(url).hostname,"status":status,"http":code,"references":len(refs[url])})
print("External unique URLs:",len(refs),"references:",sum(len(v) for v in refs.values()))
print("External HEAD results:",json.dumps(stats))
print("External unresolved:",json.dumps(details,ensure_ascii=False))
print("Reachable with GET after HEAD error:",json.dumps([{"id":hashlib.sha256(u.encode()).hexdigest()[:12],"host":urllib.parse.urlsplit(u).hostname,"head_http":c} for u,c in sorted(GET_CONFIRMED,key=str)],ensure_ascii=False))
print("Manual check list:",json.dumps([{"url":u,"why":w} for u,w in MANUAL_CHECK.items() if u in refs],ensure_ascii=False))
if any(k not in ("reachable","manual_check_required") and n for k,n in stats.items()): raise SystemExit(1)
