"""Generate lightweight WebP copies only from bundled or owner-supplied public images.
Pass --media-dir containing verified SHA-256-named WebP originals, not private files.
Never alter originals or download from external providers.
"""
import argparse,hashlib,io,json,re
from pathlib import Path
from PIL import Image,ImageOps
parser=argparse.ArgumentParser()
parser.add_argument('--media-dir',type=Path)
parser.add_argument('--manifest',type=Path,required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]/'public/assets'
thumbs=root/'thumbs';thumbs.mkdir(exist_ok=True)
manifest={};old=new=0
def encode(key,p):
 global old,new
 raw=p.read_bytes()
 if len(raw)<100000:return
 source_hash=hashlib.sha256(raw).hexdigest()
 if key.startswith('/media/') and p.stem!=source_hash:raise ValueError('Media hash mismatch '+p.name)
 with Image.open(io.BytesIO(raw)) as im:
  if getattr(im,'is_animated',False):return
  im=ImageOps.exif_transpose(im);im.thumbnail((480,720),Image.Resampling.LANCZOS)
  out=io.BytesIO();im.save(out,'WEBP',quality=84,method=4);b=out.getvalue()
 if len(b)>len(raw)*.75:return
 name=hashlib.sha256(b).hexdigest()+'-480.webp'
 target=thumbs/name
 if target.exists() and target.read_bytes()!=b:raise ValueError('Thumbnail hash mismatch')
 if not target.exists():target.write_bytes(b)
 manifest[key]=[name,source_hash[:12]];old+=len(raw);new+=len(b)
for p in sorted(list((root/'posters').glob('*.webp'))+list(root.glob('actor-*.webp'))):
 encode('assets/'+p.relative_to(root).as_posix(),p)
if args.media_dir:
 for p in sorted(args.media_dir.glob('*.webp')):
  if re.fullmatch(r'[a-f0-9]{64}\.webp',p.name):encode('/media/'+p.name,p)
args.manifest.write_text(json.dumps(manifest,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
print(f'{len(manifest)} derivatives, {old} -> {new} bytes')
