import collections, hashlib, io, json, pathlib, re, struct, subprocess, zipfile, tempfile, shutil
from PIL import Image
from mutagen import File as AudioFile
root=pathlib.Path(".")
email=re.compile(rb"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
counts=collections.Counter(); errors=[]
seen=set()
def scan_image(raw,loc):
    key=hashlib.sha256(raw).digest()
    counts["image_references"]+=1
    if key in seen: return
    seen.add(key); counts["distinct_images"]+=1
    with Image.open(io.BytesIO(raw)) as im:
        for frame in range(getattr(im, 'n_frames', 1)):
            im.seek(frame); im.load()
    chunks=[]; provenance=[]
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        pos=8
        while pos+12<=len(raw):
            n=struct.unpack(">I",raw[pos:pos+4])[0]; typ=raw[pos+4:pos+8]; end=pos+8+n
            if end+4>len(raw): raise ValueError("invalid PNG chunk")
            chunks.append((pos+8,end,typ==b"IDAT"))
            if typ==b"caBX": provenance.append((pos+8,end))
            pos=end+4
    elif raw[:4]==b"RIFF" and raw[8:12]==b"WEBP":
        pos=12
        while pos+8<=len(raw):
            typ=raw[pos:pos+4]; n=struct.unpack("<I",raw[pos+4:pos+8])[0];end=pos+8+n
            if end>len(raw):raise ValueError("invalid WebP chunk")
            chunks.append((pos+8,end,typ in (b"VP8 ",b"VP8L",b"ANMF",b"ALPH")));pos=end+(n%2)
    for m in email.finditer(raw):
        if any(lo<=m.start() and m.end()<=hi and pixel for lo,hi,pixel in chunks): counts["email_pattern_inside_encoded_pixels"]+=1
        elif key.hex()=="37dab15ad526a5ca44feace68b625b2312c018243b0d382082d7aaa706455c5a" and any(lo<=m.start() and m.end()<=hi for lo,hi in provenance): counts["reviewed_provenance_email"]+=1
        else: counts["email_pattern_other_review"]+=1
def scan(raw,loc):
    suffix=pathlib.PurePosixPath(loc).suffix.lower()
    if suffix in (".png",".jpg",".jpeg",".webp",".gif"):
        scan_image(raw,loc)
    elif suffix==".zip":
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for it in z.infolist():
                if not it.is_dir():
                    counts["zip_members"]+=1
                    try: scan(z.read(it),loc+"!"+it.filename)
                    except Exception as e: errors.append({"file":hashlib.sha256((loc+"!"+it.filename).encode()).hexdigest()[:12],"error":type(e).__name__})
    elif suffix in (".mp3",".wav",".mp4",".m4a",".ogg",".flac"):
        counts["media_files"]+=1
        if suffix==".mp4" and shutil.which("ffprobe"):
            with tempfile.NamedTemporaryFile(suffix=".mp4") as tmp:
                tmp.write(raw); tmp.flush()
                result=subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",tmp.name],capture_output=True,text=True,check=True)
                if not float(result.stdout.strip())>0: raise ValueError("unreadable video duration")
        else:
            f=AudioFile(io.BytesIO(raw))
            if f is None or not getattr(f.info,"length",0)>0: raise ValueError("unreadable media duration")
        if loc.startswith("games/ipa-quiz/"): counts["pronunciation_audio_assets"]+=1
        if suffix==".mp4": counts["video_files"]+=1
files=[p for p in subprocess.check_output(["git","ls-files","-z"]).decode().split("\0") if p]
for p in files:
    if pathlib.PurePosixPath(p).suffix.lower() not in (".png",".jpg",".jpeg",".webp",".gif",".zip",".mp3",".wav",".mp4",".m4a",".ogg",".flac"):continue
    try: scan((root/p).read_bytes(),p)
    except Exception as e: errors.append({"file":hashlib.sha256(p.encode()).hexdigest()[:12],"error":type(e).__name__})
print("Media integrity and encoded-pixel evidence:",json.dumps(counts));print("Media integrity errors:",json.dumps(errors))
print("Not a semantic image/audio review.")
if errors or counts["email_pattern_other_review"]: raise SystemExit(1)
