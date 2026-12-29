"""Reproducible, alpha-only specular animation for the exact regalia artwork.
Requires Pillow + numpy. Geometry follows the original 384 × 512 illustration;
the original static frame is not modified. Both overlays stay transparent in
the portrait aperture and are used only on owned collectibles.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import math,sys
W,H=288,384
FPS,PERIOD=18,8
N=FPS*PERIOD
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
X*=384/W;Y*=512/H
TAU=math.tau
BASE=Path('public/assets')
def curve_field(points):
    best=np.full((H,W),1e9,np.float32);arc=np.zeros_like(best)
    lengths=[math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(points,points[1:])]
    total=sum(lengths); offset=0
    for (a,b),length in zip(zip(points,points[1:]),lengths):
        dx=b[0]-a[0];dy=b[1]-a[1]
        q=np.clip(((X-a[0])*dx+(Y-a[1])*dy)/(length*length),0,1)
        dist=(X-a[0]-q*dx)**2+(Y-a[1]-q*dy)**2
        hit=dist<best
        best=np.where(hit,dist,best);arc=np.where(hit,(offset+q*length)/total,arc)
        offset+=length
    return np.sqrt(best),arc
def travel(field,phase,sigma=.10,r=15):
    dist,s=field; head=-.19+1.38*(phase%1)
    return np.exp(-.5*((s-head)/sigma)**2)*np.exp(-.5*(dist/r)**2)
def ellipse(x,y,rx,ry):
    return np.exp(-.5*((X-x)/rx)**2-.5*((Y-y)/ry)**2)
def pulse(t,center,width):
    delta=(t-center+.5)%1-.5
    return math.exp(-.5*(delta/width)**2)
def star(x,y,rad,t,power,angle=.0):
    dx=X-x;dy=Y-y
    a=dx*math.cos(angle)+dy*math.sin(angle);b=-dx*math.sin(angle)+dy*math.cos(angle)
    # Fine, tapered diffraction rays and a pin-sharp gem center, not a white blob.
    h=np.exp(-.5*(b/.66)**2)*np.clip(1-np.abs(a)/rad,0,1)**1.85
    v=np.exp(-.5*(a/.66)**2)*np.clip(1-np.abs(b)/(rad*.75),0,1)**1.85
    core=ellipse(x,y,1.35,1.35);halo=ellipse(x,y,rad*.30,rad*.30)*.16
    return np.clip((h+v+core*.9+halo)*t*power,0,1)
# Traced from the real sculpted dragon's curves, jade inlays, clouds and rail.
GOLD=[
 ([(29,494),(21,475),(23,453),(26,435),(29,414),(29,390),(20,375),(20,338),(20,290),(20,240),(20,188),(21,146),(25,109),(39,81),(53,63),(79,49),(116,48),(156,44),(193,37)],.62,.24,16,.085),
 ([(360,495),(354,477),(337,451),(350,427),(358,403),(358,382),(357,357),(356,309),(356,250),(357,205),(364,179),(356,156),(359,137),(345,118),(338,103),(350,80),(345,62),(327,47),(305,36),(278,48),(264,67)],1.00,.00,18,.095),
 ([(26,494),(60,498),(104,500),(157,500),(199,500),(246,499),(285,489),(320,469),(350,461),(360,495)],.59,.48,15,.10),
 ([(66,43),(48,55),(36,72),(30,94),(22,119),(20,151),(20,185)],.46,.65,13,.11),
 ([(356,157),(356,184),(356,225),(356,270),(356,318),(356,366),(355,393),(347,418),(326,450),(318,473),(344,489),(360,495)],.44,.41,13,.09),
]
MYTH=[
 ([(80,59),(58,62),(45,78),(30,108),(31,136),(24,166),(22,194),(20,225)],.59,.03,14,.10),
 ([(304,57),(326,63),(342,85),(350,108),(353,134),(358,165),(359,192),(363,225)],.60,.36,14,.10),
 ([(19,337),(24,366),(26,397),(32,421),(40,443),(58,462),(75,476),(103,488),(128,498),(186,500)],.54,.18,15,.10),
 ([(364,335),(360,365),(358,390),(352,417),(338,443),(322,463),(309,477),(285,488),(260,500),(197,500)],.57,.58,15,.09),
 ([(75,57),(108,49),(147,42),(190,38),(234,43),(274,49),(307,60)],.36,.74,10,.12)
]
for name,paths in [('gold',GOLD),('mythic',MYTH)]:
    if len(sys.argv)>1 and name!=sys.argv[1]:continue
    gold=name=='gold'
    base=Image.open(BASE/f'card-regalia-{name}.webp').convert('RGBA').resize((W,H),Image.Resampling.LANCZOS)
    ar=np.asarray(base).astype(np.float32)/255
    alpha=ar[:,:,3];rgb=ar[:,:,:3]
    lum=rgb[:,:,0]*.299+rgb[:,:,1]*.587+rgb[:,:,2]*.114
    blur=np.asarray(Image.fromarray(np.uint8(lum*255)).filter(ImageFilter.GaussianBlur(1.7))).astype(np.float32)/255
    # Retain raised micro-engraving and facets; recessed channels are much dimmer.
    edge=np.clip((lum-blur)*3.2,0,.7)
    spec=np.clip(.28+.55*lum**1.5+edge,0,1)
    fields=[(curve_field(points),amp,offset,radius,sigma) for points,amp,offset,radius,sigma in paths]
    green=(rgb[:,:,1]-rgb[:,:,0]>.025)&(rgb[:,:,1]-rgb[:,:,2]>.055)
    col=np.empty((H,W,3),np.float32)
    col[:]=[1,.83,.44] if gold else [1,.43,.20]
    if gold:col[green]=[.38,1,.68]
    # warm white along the original highlights, not an opaque yellow layer
    col=col*(1-lum[:,:,None]*.24)+lum[:,:,None]*.24
    gemx,gemy=192,40
    gemmask=ellipse(gemx,gemy,21,24)
    # The upper GOLD ornament is a real white diamond, not gold metal.
    # This traced polygon follows its visible facet edges, leaving gold prongs and jade outside.
    diamond=Image.new('L',(W,H),0)
    ImageDraw.Draw(diamond).polygon([(round(x*W/384),round(y*H/512)) for x,y in [(192,7),(212,34),(209,49),(192,63),(175,49),(172,34)]],fill=255)
    diamond=np.asarray(diamond.filter(ImageFilter.GaussianBlur(.65)),dtype=np.float32)/255 if gold else np.zeros((H,W),np.float32)
    scan_coord=(X-gemx)+.53*(Y-gemy)
    frames=[]
    for i in range(N):
        t=i/N
        energy=np.zeros((H,W),np.float32)
        for field,amp,offset,radius,sigma in fields:
            energy+=amp*travel(field,t+offset,sigma,radius)
        # A secondary delicate reflected light chases each metal highlight.
        if gold:
            for field,amp,offset,radius,sigma in fields[:3]:
                energy+=.19*amp*travel(field,t+offset+.48,.052,radius*.73)
        # A crystalline sweep traverses the actual top stone and its facets.
        u=(t*2+.13)%1
        scan=np.exp(-.5*((scan_coord-(-30+60*u))/5.8)**2)*gemmask
        energy+=(.14 if gold else .10)*gemmask*(.6+.4*math.cos(TAU*t*2))
        energy+=(.94 if gold else .53)*scan
        jewels=[(192,40,30,.20),(192,40,24,.70),(192,76,13,.65),(27,494,16,.48),(359,494,16,.81),(54,48,13,.34),(349,76,12,.87)] if gold else [(192,42,15,.23),(75,55,9,.53),(307,55,9,.74),(75,474,10,.45),(309,474,10,.86)]
        # Tiny metallic and gem flashes at fixed, actually illustrated stones.
        flare=np.zeros((H,W),np.float32);diamondFlare=np.zeros_like(flare)
        for j,(x,y,r,p) in enumerate(jewels):
            k=pulse(t,p,.035 if gold else .028)
            energy+=ellipse(x,y,r*.54,r*.48)*k*(.55 if gold else .30)
            ray=star(x,y,r,k,.88 if gold else .47,(-.14+j*.13))
            flare=np.maximum(flare,ray)
            if gold and x==192 and y==40:diamondFlare=np.maximum(diamondFlare,ray)
        # Restrict the moving reflection to original artwork. A few faint
        # diffraction rays may extend across the stone edge, never the photo.
        a=np.clip(energy*spec*alpha*(1.02 if gold else 1.00),0,.91 if gold else .69)
        a=np.maximum(a,flare*(.93 if gold else .62))
        a=np.where(a<.018,0,a)
        color=col*(1-flare[:,:,None]*.58)+flare[:,:,None]*.58
        # White diamond and its diffraction rays have neutral/cool-white light.
        # The metallic body and emeralds retain their original warm/green reflections.
        if gold:
            cold=np.maximum(diamond,np.clip(diamondFlare*20,0,1))[:,:,None]
            color=color*(1-cold)+np.array([.985,.995,1],np.float32)*cold
        out=np.zeros((H,W,4),np.uint8)
        out[:,:,:3]=np.uint8(np.clip(color,0,1)*255)
        out[:,:,3]=np.uint8(np.round(a*255/5)*5)
        out[out[:,:,3]==0,:3]=0
        assert out[H//2,W//2,3]==0
        frames.append(Image.fromarray(out,'RGBA'))
    dur=[round((i+1)*1000/FPS)-round(i*1000/FPS) for i in range(N)]
    target=BASE/('card-motion-gold-white.webp' if gold else 'card-motion-mythic.webp')
    frames[0].save(target,save_all=True,append_images=frames[1:],duration=dur,loop=0,quality=74,method=4,allow_mixed=False,kmin=12,kmax=24)
    with Image.open(target) as f:
        assert f.n_frames==N and f.size==(W,H)
        for i in range(N):
            f.seek(i);im=f.convert('RGBA')
            assert im.getpixel((W//2,H//2))[3]==0
    print(name,target.stat().st_size,'bytes',N,'frames')
