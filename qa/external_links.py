import collections, concurrent.futures, hashlib, ipaddress, json, pathlib, re, socket, subprocess, urllib.parse, urllib.request, urllib.error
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
def check_method(url, method):
    u=url
    for _ in range(4):
        try:
            if not safe(u): return ("not_checked_safety",None)
            req=urllib.request.Request(u,method=method,headers={"User-Agent":"MinnaParkLinkQA/1.0","Accept":"text/html,application/xhtml+xml,*/*;q=0.8"})
            try:
                with opener.open(req,timeout=8) as res:
                    if method=="GET": res.read(1)
                    return ("reachable" if 200<=res.status<300 else "http_other",res.status)
            except urllib.error.HTTPError as e:
                if e.code in (301,302,303,307,308) and e.headers.get("Location"):
                    u=urllib.parse.urljoin(u,e.headers["Location"]); continue
                if e.code in (401,403,405,429,503): return ("restricted_or_head_unsupported",e.code)
                if e.code in (404,410): return ("not_found",e.code)
                return ("http_other",e.code)
        except Exception: return ("transport_unverified",None)
    return ("redirect_unverified",None)
def check(url):
    head=check_method(url,"HEAD")
    if head[0] in ("restricted_or_head_unsupported","not_found","redirect_unverified","transport_unverified","http_other"):
        get=check_method(url,"GET")
        return get[0],get[1],"GET",head[0],head[1]
    return head[0],head[1],"HEAD",head[0],head[1]
stats=collections.Counter(); methods=collections.Counter(); details=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
    for url,(status,code,method,head_status,head_code) in zip(refs,pool.map(check,refs)):
        stats[status]+=1
        methods[method]+=1
        if status!="reachable":
            details.append({"id":hashlib.sha256(url.encode()).hexdigest()[:12],"host":urllib.parse.urlsplit(url).hostname,"status":status,"http":code,"method":method,"head_status":head_status,"head_http":head_code,"references":len(refs[url])})
print("External unique URLs:",len(refs),"references:",sum(len(v) for v in refs.values()))
print("External HEAD/GET results:",json.dumps(stats))
print("Final request methods:",json.dumps(methods))
print("External unresolved:",json.dumps(details,ensure_ascii=False))
if any(k!="reachable" and n for k,n in stats.items()): raise SystemExit(1)
