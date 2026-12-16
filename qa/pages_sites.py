"""Verify managed Pages source/output parity and deployed bodies without credentials."""
import argparse, base64, gzip, hashlib, json, pathlib, re, subprocess, sys, tempfile, shutil, urllib.request, urllib.error, concurrent.futures
ROOT=pathlib.Path(__file__).resolve().parents[1]
SITES={'shindan-park':'https://shindan-park-bgq.pages.dev','aisho-compass':'https://aisho-compass.pages.dev','ketahazure':'https://ketahazure.pages.dev'}
def public_files(site):
    root=ROOT/'_sites'/site
    return {p.relative_to(root).as_posix():p.read_bytes() for p in root.rglob('*') if p.is_file() and not any(part.startswith('_') or part.startswith('.') for part in p.relative_to(root).parts)}
def digest(data):return hashlib.sha256(data).hexdigest()
def worker_map(data):
    return json.loads(gzip.decompress(base64.b64decode(re.search(rb'const packedSite = "([^"]+)"',data)[1])))
def route_file(route):return route.lstrip('/')+('index.html' if route.endswith('/') else '')
def local(site):
    root=ROOT/'_sites'/site; files=public_files(site)
    if site=='shindan-park':
        with tempfile.TemporaryDirectory() as d:
            src=pathlib.Path(d)/'source';shutil.copytree(root/'_source',src,ignore=shutil.ignore_patterns('dist','worker','__pycache__'))
            for command in [['build.py','--release'],['verify.py'],['pack_worker.py']]:subprocess.run([sys.executable,*command],cwd=src,check=True)
            build={p.relative_to(src/'dist').as_posix():p.read_bytes() for p in (src/'dist').rglob('*') if p.is_file()}
            assert files==build,'Generated files differ from checked-in public files'
            actual=(root/'_worker.js').read_bytes();generated=(src/'worker/_worker.js').read_bytes()
            assert worker_map(actual)==worker_map(generated),'Generated Worker body differs'
            scrub=lambda b: re.sub(rb'const packedSite = "[^"]+"',b'const packedSite = "DATA"',b)
            assert scrub(actual)==scrub(generated),'Generated Worker handler differs'
    elif site=='aisho-compass':
        with tempfile.TemporaryDirectory() as d:
            temp=pathlib.Path(d)/'site';shutil.copytree(root,temp)
            subprocess.run([sys.executable,str(temp/'_source/pack.py')],check=True)
            assert (root/'_worker.js').read_bytes()==(temp/'_worker.js').read_bytes(),'Aisho Worker needs regeneration'
    print(f'{site}: {len(files)} public source files checked')
def remote(site,base,baseline=False):
    files=public_files(site)
    expected={('/'+name[:-10] if name.endswith('index.html') else '/'+name):digest(body) for name,body in files.items()}
    if site=='ketahazure': expected['/404']=expected.pop('/404.html')
    if site=='aisho-compass':expected['/aisho-tanjoubi']=expected['/aisho-tanjoubi/']
    if baseline:
        rows=json.loads((ROOT/'_sites/_evidence'/f'{site}.json').read_text())
        expected_status={r['path']:r['status'] for r in rows};expected={r['path']:r['sha256'] for r in rows}
    else:expected_status={p:200 for p in expected}
    def check(pair):
        path,sha=pair
        try:
            req=urllib.request.Request(base.rstrip('/')+path,headers={'Accept-Encoding':'identity','User-Agent':'minnapark release parity audit','Cache-Control':'no-cache'})
            try:r=urllib.request.urlopen(req,timeout=25)
            except urllib.error.HTTPError as e:r=e
            with r: status=r.status; actual=digest(r.read())
            return (path,status,actual) if status!=expected_status[path] or actual!=sha else None
        except Exception as e:return (path,'error',str(e))
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:bad=[x for x in pool.map(check,expected.items()) if x]
    print(f'{site}: {len(expected)-len(bad)}/{len(expected)} URL bodies matched')
    for row in bad:print('MISMATCH',*row)
    if bad:raise SystemExit(1)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('site',choices=['all',*SITES]);parser.add_argument('--remote',action='store_true');parser.add_argument('--baseline',action='store_true');parser.add_argument('--base');args=parser.parse_args()
    for site in SITES if args.site=='all' else [args.site]:
        if args.remote:remote(site,args.base or SITES[site],args.baseline)
        else:local(site)
