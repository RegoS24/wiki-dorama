#!/usr/bin/env python3
"""Wiki Dorama: guarded club-only install. No catalogue/account replacement."""
import os, sys, pathlib, hashlib, subprocess, sqlite3, shutil, tempfile, time, urllib.request, json, re, secrets, stat
P=pathlib.Path
release="fd91f7ab5fd94f62a6beb4c1a94c59c4f2a3e403"
base="764fc868cad0eae20329d259ed0d1df37f37285a"
manifest={
  "poster-worker.js": "553d49c7f09475bfc58b2bab99dc28fbd5763f83",
  "public/discover.js": "be7125483c42f35723173968b25e026352ffe8e7",
  "public/editor.js": "4dd1e0326582f20c7a652cdbffe09151a05b59b2",
  "public/recovery.js": "94b9adb0b9466a20b31b361ee1ae9044b643af7f",
  "ru/index.html": "d4a995b8bc0b6a554742bbd3cdf599af3575844b",
  "public/assets/avatar-base-sakura.webp": "f7f03f968fce0fceff58684a0755e70bbc0f078d",
  "backend/club-feed.mjs": "53be577b102d2d29fba19b1d91aafc07786121f3",
  "backend/club-feed.sql": "dde0e34ef1418784cd4effeb235fd25229c7d804",
  "backend/integrate-club-feed.mjs": "bb89c42b861540eafe7d0f23055dd162290fcb92",
  "backend/verify-club-feed.mjs": "db4e7edb0242000c8f54714401269cfeb00f7324",
  "public/club-feed.css": "aeb964f2f99c63f459d369072ab3bb2064fbde5b",
  "public/club-feed.js": "d849b244487c5e48e7f82487d4ca369424d3e598"
}
web=P("/var/www/wiki-dorama"); api=P("/opt/wiki-dorama"); db=P("/var/lib/wiki-dorama/catalog.sqlite")
unit="wiki-dorama.service"
def run(*a,**kw): return subprocess.run(a,check=True,**kw)
def request(op):
    body=json.dumps({"op":op,"key":secrets.token_hex(32)}).encode()
    req=urllib.request.Request("https://wikidorama.online/api",body,{"Origin":"https://wikidorama.online","Content-Type":"text/plain;charset=UTF-8","Cache-Control":"no-cache"})
    with urllib.request.urlopen(req,timeout=15) as r: return json.load(r)
def blob(b): return hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()
def tables(conn): return {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
def restore_mode(src,dest):
    st=src.stat()
    os.chmod(dest,stat.S_IMODE(st.st_mode))
    os.chown(dest,st.st_uid,st.st_gid)
def install(src,dest,mode_src=None):
    if dest.is_symlink(): raise RuntimeError("Unexpected symlink: "+str(dest))
    tmp=dest.with_name(dest.name+".club-new")
    if tmp.exists() or tmp.is_symlink(): raise RuntimeError("Existing staging path")
    shutil.copyfile(src,tmp)
    if mode_src and mode_src.exists(): restore_mode(mode_src,tmp)
    elif dest.exists(): restore_mode(dest,tmp)
    else: os.chmod(tmp,0o644)
    os.replace(tmp,dest)
    if shutil.which("restorecon"): run("restorecon",str(dest))
def check_public():
    old=request("community.feed")
    if "error" in old: raise RuntimeError("Original feed failed")
def main():
    if os.geteuid()!=0: raise RuntimeError("Run as server administrator")
    if base not in (web/"index.html").read_text(): raise RuntimeError("Unexpected live release; no changes")
    if not db.is_file() or db.is_symlink(): raise RuntimeError("Expected database not found")
    if subprocess.check_output(["systemctl","show",unit,"-p","WorkingDirectory","--value"]).decode().strip()!=str(api): raise RuntimeError("Unexpected service directory")
    run("systemctl","is-active","--quiet",unit)
    if shutil.disk_usage("/root").free<400*1024*1024: raise RuntimeError("Not enough disk space for safe backup")
    if "batch" not in (api/"storage.mjs").read_text(): raise RuntimeError("Adapter does not support batch")
    check_public()
    with tempfile.TemporaryDirectory(prefix="wiki-club-stage-") as tmp:
      stage=P(tmp)
      for name,h in manifest.items():
        dest=stage/name;dest.parent.mkdir(parents=True,exist_ok=True)
        with urllib.request.urlopen("https://raw.githubusercontent.com/RegoS24/wiki-dorama/"+release+"/"+name,timeout=90) as r: b=r.read()
        if blob(b)!=h: raise RuntimeError("Download checksum mismatch: "+name)
        dest.write_bytes(b)
      # Work on a staging copy of the exact production worker. No live edits yet.
      worker=api/"worker.mjs"; original=hashlib.sha256(worker.read_bytes()).digest()
      candidate=stage/"candidate.mjs"
      run("node",str(stage/"backend/integrate-club-feed.mjs"),str(worker),str(candidate))
      run("node","--check",str(candidate))
      run("node","backend/verify-club-feed.mjs",cwd=str(stage))
      with sqlite3.connect("file:"+str(db)+"?mode=ro",uri=True) as ro:
        need={"catalog","profiles","roles","feedback"}
        if not need.issubset(tables(ro)): raise RuntimeError("Unexpected DB schema")
        if any(n.startswith("club_") for n in tables(ro)): raise RuntimeError("Existing club tables; stop for inspection")
        schema=ro.execute("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END").fetchall()
      # Copy schema only (never real account rows) for actual integrated-worker tests.
      schema_file=stage/"fixture.sql"
      schema_file.write_text(";\n".join(r[0].rstrip(";") for r in schema)+";\n"+(stage/"backend/club-feed.sql").read_text())
      (stage/"fixture-test.mjs").write_text("""
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync as read} from 'node:fs';
import worker from './candidate.mjs';
const db=new DatabaseSync(':memory:');db.exec(read(new URL('./fixture.sql',import.meta.url),'utf8'));db.exec('PRAGMA foreign_keys=ON');
class Q{constructor(sql,args=[]){this.sql=sql;this.args=args}bind(...args){return new Q(this.sql,args)}first(){return db.prepare(this.sql).get(...this.args)||null}all(){return {results:db.prepare(this.sql).all(...this.args)}}run(){return {meta:{changes:Number(db.prepare(this.sql).run(...this.args).changes)}}}}
const env={CATALOG_RELAY:'fixture',DB:{prepare:sql=>new Q(sql),batch:async qs=>{db.exec('BEGIN');try{const results=qs.map(q=>q.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}}};
const alice='1'.repeat(64),bob='2'.repeat(64),browser='f'.repeat(64),payload=Buffer.alloc(100,77).toString('base64');
async function call(op,fields={},key=browser){const r=await worker.fetch(new Request('https://wikidorama.online/api',{method:'POST',headers:{Origin:'https://wikidorama.online'},body:JSON.stringify({op,key,...fields})}),env);return {status:r.status,...await r.json()}}
assert.equal((await call('club.feed')).status,200);
assert.equal((await call('club.publish',{body:'Fixture guest'})).status,403);
for(const key of [alice,bob])assert.equal((await call('profile.register',{payload},key)).status,200);
const p=await call('club.publish',{profileKey:alice,body:'Fixture only',author:'Alice'});assert.equal(p.status,200);assert.equal(p.visible,0);
assert.equal((await call('club.feed')).items.length,0);
assert.equal((await call('club.moderate',{profileKey:alice,kind:'post',id:p.id,action:'approve'})).status,403);
db.prepare('UPDATE club_posts SET visible=1 WHERE id=?').run(p.id);
assert.equal((await call('club.feed',{profileKey:bob})).items[0].body,'Fixture only');
assert.equal((await call('club.react',{profileKey:bob,kind:'post',id:p.id,value:1})).likes,1);
assert.equal((await call('club.react',{profileKey:alice,kind:'post',id:p.id,value:1})).status,400);
assert.equal((await call('community.feed')).status,200);
console.log('WIKI_REAL_WORKER_FIXTURE_OK');
""")
      run("node",str(stage/"fixture-test.mjs"))
      # Only then prepare the static site. Preserve all unrelated files.
      x=(stage/"ru/index.html").read_text()
      if x.count('<base href="../public/">')!=1 or x.count('<meta name="local-edition" content="1">')!=1: raise RuntimeError("Unexpected page format")
      x=x.replace('<base href="../public/">','<base href="./public/">').replace('<meta name="local-edition" content="1">','<meta name="wiki-dorama-release" content="'+release+'">')
      x=re.sub(r"<title>.*?</title>","<title>Wiki Dorama</title>",x,count=1)
      if "mountClubFeedPage" not in x or "memberAvatarChoices" not in x: raise RuntimeError("Missing selected changes")
      (stage/"index.html").write_text(x)
      files=["public/club-feed.js","public/club-feed.css","public/discover.js","public/editor.js","public/recovery.js","poster-worker.js","index.html"]
      backup=P(tempfile.mkdtemp(prefix="wiki-club-backup-",dir="/root"))
      os.chmod(backup,0o700)
      shutil.copy2(worker,backup/"worker.mjs");restore_mode(worker,backup/"worker.mjs")
      present=set()
      for name in files:
         dest=web/name
         if dest.is_symlink(): raise RuntimeError("Unexpected web symlink")
         if dest.exists():
            b=backup/name;b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dest,b);restore_mode(dest,b);present.add(name)
      # Consistent SQLite backup. Keep it private; do not copy it over live data on rollback.
      run("node","--input-type=module","-e","import {DatabaseSync,backup} from \"node:sqlite\";const src=new DatabaseSync(process.argv[1],{readOnly:true});await backup(src,process.argv[2]);src.close();",str(db),str(backup/"catalog.sqlite"))
      with sqlite3.connect(str(backup/"catalog.sqlite")) as saved:
        if saved.execute("PRAGMA quick_check").fetchone()[0]!="ok": raise RuntimeError("Backup integrity failed")
      os.chmod(backup/"catalog.sqlite",0o600)
      print("WIKI_BACKUP_OK",backup,flush=True)
      if hashlib.sha256(worker.read_bytes()).digest()!=original or base not in (web/"index.html").read_text(): raise RuntimeError("Source changed during preparation")
      migration=(stage/"backend/club-feed.sql").read_text()
      with sqlite3.connect(str(db),timeout=20) as live:
        live.execute("PRAGMA foreign_keys=ON")
        live.executescript("BEGIN IMMEDIATE;\n"+migration+"\nCOMMIT;")
        if not {"club_posts","club_comments","club_awards","club_weekly_winners"}.issubset(tables(live)): raise RuntimeError("Migration failed")
      changed=[]; worker_changed=False
      try:
        # Worker first, frontend only after old and new endpoints respond.
        worker_changed=True;install(candidate,worker,backup/"worker.mjs")
        run("systemctl","restart",unit)
        for i in range(12):
          try:
            run("systemctl","is-active","--quiet",unit)
            check_public()
            response=request("club.feed")
            if not isinstance(response.get("items"),list) or "error" in response: raise RuntimeError("New read endpoint failed")
            break
          except Exception:
            if i==11: raise
            time.sleep(2)
        for name in files:
          changed.append(name);install(stage/name,web/name)
        print("WIKI_CLUB_SOCIAL_OK",flush=True)
      except BaseException:
        print("WIKI_CLUB_ROLLBACK",flush=True)
        for name in reversed(changed):
          if name in present: install(backup/name,web/name,backup/name)
          elif (web/name).is_file() and not (web/name).is_symlink(): (web/name).unlink()
        if worker_changed:
          install(backup/"worker.mjs",worker,backup/"worker.mjs")
          run("systemctl","restart",unit)
        # Additive empty tables may remain. Never replace a live database with an old snapshot.
        raise
if __name__=="__main__":
    try: main()
    except Exception as e:
       print("WIKI_CLUB_STOP:",type(e).__name__,str(e)[:250],file=sys.stderr)
       sys.exit(1)
