from PIL import Image,ImageChops
import sys,pathlib
name=sys.argv[1]
files=sorted(pathlib.Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/alpha-render',name).glob('*.png'))
fps=18; size=256
indexes=[int(i*24/fps) for i in range(12*fps)]
alpha_lut=[min(255,round(i/8)*8) for i in range(256)]
frames=[]
for i in indexes:
 im=Image.open(files[i]).convert('RGBA').resize((size,size),Image.Resampling.LANCZOS)
 im.putalpha(im.getchannel('A').point(alpha_lut));frames.append(im)
durations=[round((i+1)*1000/fps)-round(i*1000/fps) for i in range(len(frames))]
target=pathlib.Path('public/assets')/f'frame-motion-{name}.webp'
frames[0].save(target,save_all=True,append_images=frames[1:],duration=durations,loop=0,quality=66,method=4,lossless=False,allow_mixed=False,kmin=12,kmax=24)
with Image.open(target) as im:
 assert im.n_frames==len(frames) and im.size==(size,size)
 for i in range(im.n_frames):
  im.seek(i); p=im.convert('RGBA')
  assert p.getpixel((0,0))[3]==0 and p.getpixel((size//2,size//2))[3]==0,(name,i)
print(name,target.stat().st_size)
