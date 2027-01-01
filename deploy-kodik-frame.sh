#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
base=fd91f7ab5fd94f62a6beb4c1a94c59c4f2a3e403
release=c6d2c4519097d6875429297bd8e16006ee862617
if grep -q "$release" index.html; then echo WIKI_KODIK_FRAME_OK; exit 0; fi
grep -q "$base" index.html || grep -q "294068352335f52c7f537608c29faf10d1bb02ef" index.html || grep -q "a9e9d630227b0d583995785bf0477aab907edcab" index.html || grep -q "18a630d7c5fc87cb10a4393f4fe5e4f9ff250fb2" index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
stage=$(mktemp -d)
backup=$(mktemp -d /root/wiki-kodik-frame-backup-XXXXXX)
chmod 700 "$backup"
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in 9cb84c343c94fecf5c11f8a339a18027e6232f0d:public/cinema.js 7374e40fa2420ee5b7e08d8164e8877d724101d3:public/play.js 726bd586455ef7ffa846ed24067004488243e2ad:public/studio.js d8f8745b635af11e301b678bc4061f72ed63e2b4:public/discovery-refresh.css e7dd08ebebb9ddd815f2116811f801358beb650d:public/club-feed.js 151654e2bfd49c6062a554d6d322e468b91d8248:public/club-feed.css 4b4dae9094d3855112f6c75c243b1540fe3f4f91:ru/index.html 285b84d33eb6f963fca4ad35b948537081f39dfd:poster-worker.js; do
 hash=${entry%%:*}; file=${entry#*:}
 python3 -c 'import urllib.request,sys,pathlib,hashlib; b=urllib.request.urlopen(sys.argv[1],timeout=60).read(); assert hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()==sys.argv[3]; pathlib.Path(sys.argv[2]).write_bytes(b)' "https://raw.githubusercontent.com/RegoS24/wiki-dorama/$release/$file" "$stage/$file" "$hash"
done
python3 - "$stage/ru/index.html" "$stage/index.html" "$release" <<'PY'
import pathlib,sys,re
src,dest,release=sys.argv[1:]
x=pathlib.Path(src).read_text().replace('<base href="../public/">','<base href="./public/">').replace('<meta name="local-edition" content="1">','<meta name="wiki-dorama-release" content="'+release+'">')
x=re.sub(r'<title>.*?</title>','<title>Wiki Dorama</title>',x,count=1)
assert 'clubComposeTeaser' in x and 'Общая лента' in x and 'data-club-filter' not in x
assert 'kodikFrame' in x and 'setupPlayerTools(d,v,src,session,0,true)' in x and 'addKodikPlayer' in x and 'API Kodik не подключён' not in x
assert 'memberAvatarChoices' in x and 'function homeCollectionPicks' in x and 'mountClubFeedPage' in x
assert 'wiki-dorama-release" content="'+release+'"' in x
pathlib.Path(dest).write_text(x)
PY
files="public/cinema.js public/play.js public/studio.js public/discovery-refresh.css public/club-feed.js public/club-feed.css poster-worker.js index.html"
for f in $files; do
 test -f "$f" && test ! -L "$f"
 cp -a "$f" "$backup/$f"
done
rollback(){ for f in $files; do cp -a "$backup/$f" "$f.rollback"; mv -f "$f.rollback" "$f"; done; echo WIKI_KODIK_FRAME_ROLLBACK; }
trap rollback ERR
for f in $files; do
 install -m 644 "$stage/$f" "$f.new"; mv -f "$f.new" "$f"
done
if command -v restorecon >/dev/null; then restorecon $files; fi
trap - ERR
echo WIKI_KODIK_FRAME_OK
