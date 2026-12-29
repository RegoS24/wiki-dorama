"""Film-like holographic foil overlay for earned GOLD photo cards.
It's intentionally transparent and image-independent: no portraits or
protected content are included. 108 frames, smooth diagonal loop.
"""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
import math
W,H,FPS,N=240,320,15,108
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
x=X/(W-1);y=Y/(H-1)
d=(x+1-y)/2;along=(x+y)/2
rng=np.random.default_rng(167473)
# A stable micro-etched triangular foil relief. The underlying picture is
# never changed; each facet catches a slightly different angle of light.
u=X/17+Y/34+.12*np.sin(Y*.046);v=Y/21+.11*np.sin(X*.043)
ix=np.floor(u).astype(int);iy=np.floor(v).astype(int)
fu=u-ix;fv=v-iy;odd=(fu+fv>1).astype(int)
table=rng.random((64,64,2),dtype=np.float32)
facet=table[ix%64,iy%64,odd]
texture=np.asarray(Image.fromarray(np.uint8(facet*255)).filter(ImageFilter.GaussianBlur(.45)),dtype=np.float32)/255
# Extremely fine diffractive lines, visible only inside the live reflection.
grating=.5+.5*np.cos((X*.76+Y*.29)*2.1+facet*1.6)
seam=np.minimum.reduce([fu,1-fu,fv,1-fv,np.abs(fu+fv-1)*.72])
facet_edge=np.exp(-.5*(seam/.043)**2)*np.clip((texture-.38)*2.7,0,1)
edge=np.clip(np.minimum.reduce([x,1-x,y,1-y])*18,0,1)
fade=.55+.45*edge
def gaussian(z,w):return np.exp(-.5*(z/w)**2)
def sparkle(px,py,amp):
    dx=X-px*(W-1);dy=Y-py*(H-1)
    rad=7.8
    h=gaussian(dy,.5)*np.clip(1-np.abs(dx)/rad,0,1)**2
    v=gaussian(dx,.5)*np.clip(1-np.abs(dy)/(rad*.74),0,1)**2
    core=gaussian(dx,1.05)*gaussian(dy,1.05)
    halo=gaussian(dx,2.4)*gaussian(dy,2.4)*.10
    return np.clip((h+v+core*.82+halo)*amp,0,1)
stars=[(.11,.83),(.25,.68),(.16,.33),(.76,.71),(.88,.52),(.78,.20),(.93,.12)]
frames=[]
for i in range(N):
    t=i/(N-1)
    # The reflected surface moves from the lower-left towards upper-right,
    # pauses between sweeps, and has subtly curved wavefronts.
    s=np.clip((t-.10)/.60,0,1)
    head=-.24+1.48*(s*s*(3-2*s))
    active=math.sin(math.pi*s)**.5 if 0<s<1 else 0
    curved=d-head+.055*np.sin(2*math.pi*(along*1.1-.25*t))+.016*np.sin(2*math.pi*(along*3.1+t*.5))
    broad=gaussian(curved,.13)
    # Interleaved iridescent caustics break the reflection into angled facets
    # instead of a uniform moving bar.
    caustic1=gaussian(curved+.047*np.sin(8.5*along+4.0*t),.032)
    caustic2=gaussian(curved-.060+.055*np.cos(7*along-2.5*t),.047)
    caustic3=gaussian(curved+.085,.065)
    faceted=(.43+.57*texture)*(.80+.20*grating)
    intensity=active*(.17*broad+.17*caustic1*faceted+.16*caustic2*(.55+.45*texture)+.075*caustic3+.105*facet_edge*broad)*fade
    # Mild pearl, warm champagne and cool jade reflections, not harsh rainbow.
    pearl=np.array([.96,.98,1],np.float32)
    champagne=np.array([1,.84,.48],np.float32)
    jade=np.array([.57,.91,1],np.float32)
    w1=np.clip(caustic3*.52+(.5+.5*np.sin(5.5*along+4*t))*.16,0,.72)
    w2=np.clip(caustic2*.48+texture*.14,0,.65)*(1-w1)
    color=pearl*(1-w1[:,:,None]-w2[:,:,None])+champagne*w1[:,:,None]+jade*w2[:,:,None]
    # Tiny optical pinpoints live near the perimeter and flash only when the
    # advancing reflection crosses them. Faces remain readable.
    star=np.zeros((H,W),np.float32)
    for j,(sx,sy) in enumerate(stars):
        target=(sx+1-sy)/2
        k=math.exp(-.5*((target-head)/.035)**2)*active
        star=np.maximum(star,sparkle(sx,sy,k*(.58 if j in [0,5,6] else .38)))
    intensity=np.maximum(intensity,star)
    color=color*(1-star[:,:,None])+.995*star[:,:,None]
    a=np.where(intensity<.016,0,np.minimum(intensity,.57))
    out=np.zeros((H,W,4),np.uint8)
    out[:,:,:3]=np.uint8(np.clip(color,0,1)*255)
    out[:,:,3]=np.uint8(np.clip(np.round(a*255/5)*5,0,255));out[out[:,:,3]==0,:3]=0
    frames.append(Image.fromarray(out,'RGBA'))
dur=[round((i+1)*1000/FPS)-round(i*1000/FPS) for i in range(N)]
target=Path('public/assets/card-motion-foil.webp')
frames[0].save(target,save_all=True,append_images=frames[1:],duration=dur,loop=0,quality=70,method=4,allow_mixed=False,kmin=12,kmax=24)
with Image.open(target) as f:
    count=f.n_frames
    assert count>=50 and f.size==(W,H)
    duration=0
    for i in range(count):
        f.seek(i);f.load();duration+=f.info.get('duration',0)
    assert duration==round(N*1000/FPS)
    f.seek(0);assert f.convert('RGBA').getchannel('A').getextrema()[1]==0
print(target,count,'frames',target.stat().st_size,'bytes')
