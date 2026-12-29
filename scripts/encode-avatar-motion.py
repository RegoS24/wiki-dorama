"""Compress a 10-second transparent avatar ornament loop; run from repo root."""
from PIL import Image
from pathlib import Path
import sys
n=sys.argv[1]
src=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/avatar-motion')/n
files=sorted(src.glob('*.png'));assert len(files)==200
lut=[min(255,round(a/8)*8) for a in range(256)]
frames=[]
for file in files:
 im=Image.open(file).convert('RGBA')
 im.putalpha(im.getchannel('A').point(lut));frames.append(im)
target=Path('public/assets')/f'avatar-motion-{n}.webp'
frames[0].save(target,save_all=True,append_images=frames[1:],duration=50,loop=0,quality=68,method=4,lossless=False,kmin=12,kmax=24)
with Image.open(target) as im:
 assert im.n_frames==200
 for i in range(im.n_frames):
  im.seek(i); alpha=im.convert('RGBA').getchannel('A')
  assert alpha.getpixel((128,128))==0,(n,i)
  assert alpha.getextrema()[0]==0 and alpha.getextrema()[1]>0
print(n,target.stat().st_size)
