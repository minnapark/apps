import collections, io, json, pathlib, re, subprocess, zipfile, zlib
from PIL import Image
from mutagen import File as AudioFile

root=pathlib.Path(".")
files=[p for p in subprocess.check_output(["git","ls-files","-z"]).decode().split("\0") if p]
allowed={"minnapark.info@gmail.com","minnaparkinfo@gmail.com"}
email=re.compile(rb"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
rules={
 "external_github_pages":re.compile(rb"https?://(?!minnapark\.github\.io(?:/|['\" ])|minnapark\.github\.io$)[a-zA-Z0-9-]+\.github\.io",re.I),
 "chatgpt_host":re.compile(rb"https?://[^\s/\"<>]+\.chatgpt\.site",re.I),
 "secret_format":re.compile(rb"(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{35}|AKIA[A-Z0-9]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)"),
 "external_github_repo_review":re.compile(rb"https?://github\.com/(?!minnapark(?:/|$))[a-zA-Z0-9_-]+/[a-zA-Z0-9_.-]+",re.I),
}
counts=collections.Counter()
affected=collections.defaultdict(set)
stats=collections.Counter()
errors=collections.Counter()
def hit(cat,location,n=1):
    if n:
        counts[cat]+=n
        affected[cat].add(location)
def scan_text(raw,loc):
    if loc=="qa/privacy_audit.py": return
    for cat,pattern in rules.items(): hit(cat,loc,len(pattern.findall(raw)))
    hit("non_allowlisted_email",loc,sum(x.decode("ascii","ignore").lower() not in allowed for x in email.findall(raw)))
    txt=raw.decode("utf-8",errors="ignore")
    hit("phone_candidate_review",loc,len(re.findall(r"(?<![0-9])(?:0[789]0[-－ ]\d{4}[-－ ]\d{4}|0\d{1,4}[-－ ]\d{1,4}[-－ ]\d{4})(?![0-9])",txt)))
    hit("postal_address_candidate_review",loc,len(re.findall(r"〒\s*\d{3}[-－]\d{4}",txt)))
def scan(raw,loc,depth=0):
    ext=pathlib.PurePosixPath(loc).suffix.lower()
    scan_text(loc.encode(),loc)
    if ext==".zip":
        if depth>3: stats["read_failures"]+=1; return
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for item in z.infolist():
                if item.is_dir(): continue
                if item.file_size>50_000_000: stats["read_failures"]+=1; continue
                stats["zip_members"]+=1
                try: scan(z.read(item),loc+"!"+item.filename,depth+1)
                except Exception as e:
                    stats["read_failures"]+=1; errors[type(e).__name__]+=1; affected["read_failures"].add(loc+"!"+item.filename)
        return
    if ext in (".png",".jpg",".jpeg",".webp",".gif"):
        stats["images"]+=1
        with Image.open(io.BytesIO(raw)) as im:
            exif=im.getexif()
            if any(tag in exif for tag in (34853,315,33432,42032,42033,42016,270,37510,42035,42036)):
                hit("image_metadata_review",loc)
            for k,v in im.info.items():
                if k.lower() in ("icc_profile","dpi","duration","loop","background","transparency","gamma","srgb","chromaticity","jfif","jfif_version","jfif_unit","jfif_density"): continue
                if isinstance(v,(str,bytes)):
                    scan_text(v.encode("utf-8") if isinstance(v,str) else v,loc+"#metadata")
            if exif:
                scan_text(str(dict(exif)).encode("utf-8"),loc+"#exif")
        with Image.open(io.BytesIO(raw)) as verified:
            verified.verify()
        hit("binary_email_pattern_review",loc,sum(x.decode("ascii","ignore").lower() not in allowed for x in email.findall(raw)))
        return
    if ext in (".mp3",".wav",".mp4",".m4a",".ogg",".flac"):
        stats["media"]+=1
        f=AudioFile(io.BytesIO(raw))
        if f is not None and f.tags:
            stats["tagged_media"]+=1
            scan_text(str(f.tags).encode("utf-8"),loc+"#tags")
        return
    try: raw.decode("utf-8")
    except UnicodeDecodeError:
        stats["other_binary"]+=1
        hit("secret_format",loc,len(rules["secret_format"].findall(raw)))
        return
    stats["text_files"]+=1
    scan_text(raw,loc)
for name in files:
    try: scan((root/name).read_bytes(),name)
    except Exception as e: stats["read_failures"]+=1; errors[type(e).__name__]+=1; affected["read_failures"].add(name)
history=subprocess.check_output(["git","log","--format=%an%n%ae%n%cn%n%ce%n%B"])
scan_text(history,"commit-metadata")
print("Tracked files:",len(files))
for k in ("zip_members","images","media","tagged_media","text_files","other_binary","read_failures"):
    print(k+":",stats[k])
for k in list(rules)+["non_allowlisted_email","binary_email_pattern_review","image_metadata_review","phone_candidate_review","postal_address_candidate_review"]:
    print(k+":",counts[k],"matches in",len(affected[k]),"locations")
    if affected[k]:
        print("Review path checksums "+k+": "+",".join(format(zlib.crc32(p.encode()),"08x") for p in sorted(affected[k])))
if affected["read_failures"]: print("Read failure checksums: "+",".join(format(zlib.crc32(p.encode()),"08x") for p in sorted(affected["read_failures"])))
print("Read failure types:",json.dumps(errors))
print("Scope: structured image/audio metadata and UTF-8 source; visual/audio content and human identity/context require manual review.")
if stats["read_failures"] or any(counts[k] for k in ("external_github_pages","chatgpt_host","secret_format","non_allowlisted_email","image_metadata_review")): raise SystemExit(1)
