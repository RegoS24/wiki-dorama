"""Original scalable metallic hairline borders; rasterize for offline WebP support."""
from pathlib import Path
import subprocess,tempfile
from PIL import Image
RANKS={
 'common':('#dae4e8','#738895','#edf1f0','M11 27V11H27 M357 11H373V27 M11 485V501H27 M357 501H373V485',''),
 'epic':('#ecd9ff','#9568c6','#c2a2eb','M11 34L11 19 19 11 34 11 M350 11L365 11 373 19 373 34 M11 478L11 493 19 501 34 501 M350 501L365 501 373 493 373 478','M15 15l7 7-7 7-7-7z M369 15l7 7-7 7-7-7z'),
 'legendary':('#ffe2a1','#b36c39','#ffbc66','M11 39Q14 15 39 11 M345 11Q370 15 373 39 M11 473Q14 497 39 501 M345 501Q370 497 373 473','M16 16l11 6-5 5z M368 16l-11 6 5 5z'),
 'mythic':('#d7faff','#4488a9','#6be2f4','M11 42Q11 20 21 20Q30 20 31 11 M373 42Q373 20 363 20Q354 20 353 11 M11 470Q11 492 21 492Q30 492 31 501 M373 470Q373 492 363 492Q354 492 353 501','M192 5l6 8-6 8-6-8z M192 507l6-8-6-8-6 8z'),
 'gold':('#fff8d7','#9c793a','#fff0ad','M11 42Q17 14 42 11 M342 11Q367 14 373 42 M11 470Q17 498 42 501 M342 501Q367 498 373 470','M192 3l8 9-8 9-8-9z M192 509l8-9-8-9-8 9z M15 15l5 5-5 5-5-5z M369 15l5 5-5 5-5-5z')}
for slug,(high,low,mid,corners,gems) in RANKS.items():
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="384" height="512" viewBox="0 0 384 512"><defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{high}"/><stop offset=".20" stop-color="{low}"/><stop offset=".42" stop-color="{mid}"/><stop offset=".65" stop-color="{high}"/><stop offset="1" stop-color="{low}"/></linearGradient></defs><rect x="3" y="3" width="378" height="506" rx="17" fill="none" stroke="{low}" stroke-width="6"/><rect x="3" y="3" width="378" height="506" rx="17" fill="none" stroke="url(#metal)" stroke-width="3.4"/><rect x="8" y="8" width="368" height="496" rx="13" fill="none" stroke="{high}" opacity=".8" stroke-width="1"/><path d="{corners}" fill="none" stroke="url(#metal)" stroke-width="2" stroke-linecap="round"/><path d="{gems}" fill="{mid}" stroke="{high}" stroke-width="1.3"/></svg>'''
 with tempfile.TemporaryDirectory() as t:
  src=Path(t)/'art.svg';out=Path(t)/'art.png';src.write_text(svg);subprocess.run(['inkscape',str(src),'--export-filename='+str(out)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  im=Image.open(out).convert('RGBA');im.save('public/assets/card-rim-'+slug+'.webp',lossless=True,method=6)
