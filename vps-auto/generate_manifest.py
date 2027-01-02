#!/usr/bin/env python3
import json,subprocess,sys
from pathlib import Path
from publish import valid_path,digest,render,validate
repo=Path(sys.argv[1]); rev=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
if subprocess.check_output(['git','-C',str(repo),'status','--porcelain'],text=True).strip(): raise SystemExit('Dirty source checkout')
names=subprocess.check_output(['git','-C',str(repo),'ls-tree','-r','--name-only',rev,'public'],text=True).splitlines()
files={}
for p in ['index.html','poster-worker.js']+[p for p in names if valid_path(p)]:
 src='ru/index.html' if p=='index.html' else p; raw=(repo/src).read_bytes(); data=render(raw,rev) if p=='index.html' else raw
 files[p]={'source':src,'sha256':digest(data),'source_sha256':digest(raw),'size':len(raw)}
m=validate({'version':1,'release':rev,'files':files}); print(json.dumps(m,sort_keys=True,separators=(',',':')))
