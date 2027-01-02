#!/usr/bin/env python3
"""Wiki Dorama static-only publisher. No downloaded program is executed."""
import argparse, fcntl, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, time
from pathlib import Path
from urllib.request import build_opener, HTTPRedirectHandler, Request
BASE = 'https://raw.githubusercontent.com/RegoS24/wiki-dorama/'
MANIFEST = BASE+'deploy/vps-approved/vps-static-release.json'
ROOT=Path('/var/www/wiki-dorama'); STATE=Path('/var/lib/wiki-dorama-autopublish')
SCRIPT=Path('/usr/local/lib/wiki-dorama-autopublish/publish.py')
NAME='wiki-dorama-autopublish'; SHA=re.compile(r'^[0-9a-f]{40}$'); HASH=re.compile(r'^[0-9a-f]{64}$')
PATH=re.compile(r'^public/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(?:js|css|webp|png|jpe?g|gif|svg|ico|woff2)$')
MAX_FILE=32*1024*1024; MAX_TOTAL=128*1024*1024; MAX_MANIFEST=1024*1024
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): raise ValueError('Unexpected redirect')
def fetch(url, limit):
    req=Request(url,headers={'User-Agent':'WikiDoramaPublisher/1','Cache-Control':'no-cache'})
    with build_opener(NoRedirect()).open(req,timeout=60) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError('Download too large')
    return data
def digest(b): return hashlib.sha256(b).hexdigest()
def valid_path(p):
    return isinstance(p,str) and p != "public/studio.js" and (p in ('index.html','poster-worker.js') or (PATH.fullmatch(p) and all(x not in ('.','..') for x in p.split('/'))))
def render(raw,release):
    x=raw.decode('utf-8')
    if x.count('<base href="../public/">')!=1 or x.count('<meta name="local-edition" content="1">')!=1: raise ValueError('Unknown HTML layout')
    x=x.replace('<base href="../public/">','<base href="./public/">').replace('<meta name="local-edition" content="1">','<meta name="wiki-dorama-release" content="'+release+'">')
    x=re.sub(r'<title>.*?</title>','<title>Wiki Dorama</title>',x,count=1)
    if 'clubComposeTeaser' not in x or 'notificationInboxBody' not in x or 'data-notice-read' not in x or 'data-notice-delete' not in x: raise ValueError('Required site features missing')
    return x.encode('utf-8')
def validate(m):
    if not isinstance(m,dict) or set(m)!= {'version','release','files'} or m['version']!=1 or not SHA.fullmatch(m['release']): raise ValueError('Bad manifest header')
    f=m['files']
    if not isinstance(f,dict) or not 1<=len(f)<=2000 or not {'index.html','poster-worker.js'}.issubset(f): raise ValueError('Bad file list')
    for p,e in f.items():
        if not valid_path(p) or not isinstance(e,dict) or set(e)!={'source','sha256','source_sha256','size'}: raise ValueError('Unsafe manifest path/entry')
        if e['source']!=('ru/index.html' if p=='index.html' else p) or not HASH.fullmatch(e['sha256']) or not HASH.fullmatch(e['source_sha256']) or type(e['size']) is not int or not 0<e['size']<=MAX_FILE: raise ValueError('Bad file descriptor')
        if p!='index.html' and e['sha256']!=e['source_sha256']: raise ValueError('Mismatch in file hashes')
    return m
def get_manifest(): return validate(json.loads(fetch(MANIFEST,MAX_MANIFEST)))
def safe_path(root,rel):
    if not valid_path(rel): raise ValueError('Unsafe path '+str(rel))
    p=root
    for part in rel.split('/'):
        p=p/part
        if p.is_symlink(): raise ValueError('Symlink '+str(p))
        if p.exists() and p!=root/rel and not p.is_dir(): raise ValueError('Not a directory '+str(p))
    if p.exists() and not p.is_file(): raise ValueError('Not a regular file '+str(p))
    return p
def atomic(p,b,mode=0o644):
    p.parent.mkdir(parents=True,exist_ok=True)
    fd,name=tempfile.mkstemp(prefix='.wiki-publish-',dir=str(p.parent))
    try:
        with os.fdopen(fd,'wb') as f: f.write(b); f.flush(); os.fsync(f.fileno())
        os.chmod(name,mode); os.replace(name,str(p))
    finally:
        if os.path.exists(name): os.unlink(name)
def state_check(root,m):
    p=safe_path(root,'index.html')
    if not p.is_file() or digest(p.read_bytes())!=m['files']['index.html']['sha256']: raise ValueError('Live index differs from last verified release; stopped')
def plan(root,old,new):
    state_check(root,old)
    changes=[]
    for p,e in new['files'].items():
        before=old['files'].get(p)
        if before and before['sha256']==e['sha256']: continue
        dest=safe_path(root,p)
        if dest.exists():
            h=digest(dest.read_bytes())
            if h==e['sha256']: continue
            if not before or h!=before['sha256']: raise ValueError('Local edit or unknown file: '+p)
        changes.append(p)
    if sum(new['files'][p]['size'] for p in changes)>MAX_TOTAL: raise ValueError('Release exceeds size budget')
    return sorted(changes,key=lambda p:(p=='index.html',p))
def prepare(new,changes,download=fetch):
    staged={}
    for p in changes:
        e=new['files'][p]; raw=download(BASE+new['release']+'/'+e['source'],e['size'])
        if len(raw)!=e['size'] or digest(raw)!=e['source_sha256']: raise ValueError('Source integrity failed: '+p)
        data=render(raw,new['release']) if p=='index.html' else raw
        if digest(data)!=e['sha256']: raise ValueError('Output integrity failed: '+p)
        staged[p]=data
    return staged
def apply(root,state,old,new,download=fetch,writer=atomic):
    if old['release']==new['release']:
        if old!=new: raise ValueError('Same release with altered manifest')
        state_check(root,old); return False
    changes=plan(root,old,new)
    staged=prepare(new,changes,download)
    if 'index.html' not in staged: raise ValueError('No valid release index change')
    # All downloads verified before any modification. Back up exact replaced bytes only.
    backup=Path(tempfile.mkdtemp(prefix='backup-',dir=str(state))); os.chmod(str(backup),0o700)
    originals={}
    for p in changes:
        dest=safe_path(root,p)
        if dest.exists():
            originals[p]=(dest.read_bytes(),stat.S_IMODE(dest.stat().st_mode)); b=backup/p; atomic(b,originals[p][0],0o600)
        else: originals[p]=None
    atomic(backup/'manifest.json',json.dumps(old,sort_keys=True).encode(),0o600)
    installed=[]
    try:
        for p in changes:
            dest=safe_path(root,p); installed.append(p); writer(dest,staged[p])
            if digest(dest.read_bytes())!=new['files'][p]['sha256']: raise ValueError('Installed integrity failed: '+p)
        state_check(root,new)
        atomic(state/'manifest.json',json.dumps(new,sort_keys=True).encode(),0o600)
    except BaseException:
        for p in reversed(installed):
            dest=safe_path(root,p); oldfile=originals[p]
            if oldfile: atomic(dest,*oldfile)
            elif dest.is_file() and digest(dest.read_bytes())==digest(staged[p]): dest.unlink()
        raise
    # Do not delete obsolete files in the website or anything outside own backup directory.
    backups=sorted([p for p in state.glob('backup-*') if p.is_dir() and not p.is_symlink()],key=lambda p:p.stat().st_mtime,reverse=True)
    for p in backups[3:]: shutil.rmtree(str(p))
    return True
def run(root=ROOT,state=STATE):
    if not root.is_dir() or root.is_symlink() or not state.is_dir() or state.is_symlink(): raise ValueError('Unexpected root/state')
    with (state/'publish.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        old=validate(json.loads((state/'manifest.json').read_text())); new=get_manifest()
        changed=apply(root,state,old,new)
        print(('WIKI_AUTO_PUBLISHED ' if changed else 'WIKI_AUTO_CURRENT ')+new['release'])
SERVICE='''[Unit]\nDescription=Wiki Dorama static release publisher\nAfter=network-online.target\nWants=network-online.target\n[Service]\nType=oneshot\nExecStart=/usr/bin/python3 /usr/local/lib/wiki-dorama-autopublish/publish.py run\nProtectSystem=strict\nProtectHome=yes\nPrivateTmp=yes\nNoNewPrivileges=yes\nReadWritePaths=/var/www/wiki-dorama /var/lib/wiki-dorama-autopublish\nInaccessiblePaths=-/var/lib/wiki-dorama -/opt/wiki-dorama\nTimeoutStartSec=10min\n'''
TIMER='''[Unit]\nDescription=Check approved Wiki Dorama static release\n[Timer]\nOnBootSec=2min\nOnUnitInactiveSec=5min\nUnit=wiki-dorama-autopublish.service\n[Install]\nWantedBy=timers.target\n'''
def install():
    if os.getuid()!=0 or not shutil.which('systemctl') or not Path('/usr/bin/python3').is_file(): raise ValueError('Requires root/systemd/python3')
    if ROOT.is_symlink() or not ROOT.is_dir(): raise ValueError('Unexpected website root')
    m=get_manifest(); state_check(ROOT,m)
    if STATE.exists() and STATE.is_symlink(): raise ValueError('Unexpected state')
    STATE.mkdir(mode=0o700,parents=True,exist_ok=True)
    paths={SCRIPT:Path(__file__).read_bytes(),Path('/etc/systemd/system/'+NAME+'.service'):SERVICE.encode(),Path('/etc/systemd/system/'+NAME+'.timer'):TIMER.encode(),STATE/'manifest.json':json.dumps(m,sort_keys=True).encode()}
    for p,b in paths.items():
        if p.is_symlink() or (p.exists() and (not p.is_file() or p.read_bytes()!=b)): raise ValueError('Existing configuration differs; refusing overwrite: '+str(p))
    for p,b in paths.items():
        if not p.exists(): atomic(p,b,0o600 if p==STATE/'manifest.json' else 0o644)
    subprocess.check_call(['systemctl','daemon-reload'])
    subprocess.check_call(['systemctl','start',NAME+'.service'])
    subprocess.check_call(['systemctl','enable','--now',NAME+'.timer'])
    subprocess.check_call(['systemctl','is-active',NAME+'.timer'])
    print('WIKI_AUTOPUBLISH_OK '+m['release'])
if __name__=='__main__':
    try:
        a=argparse.ArgumentParser();a.add_argument('action',choices=['install','run']);o=a.parse_args();install() if o.action=='install' else run()
    except Exception as e: print('WIKI_AUTOPUBLISH_STOP: '+str(e),file=sys.stderr);sys.exit(1)
