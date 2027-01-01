#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
base=fd91f7ab5fd94f62a6beb4c1a94c59c4f2a3e403
release=5ba3d14acefebc1066fbe5806dd1a48fd1f53253
if grep -q "$release" index.html; then echo WIKI_KODIK_FRAME_OK; exit 0; fi
grep -q "$base" index.html || grep -q "294068352335f52c7f537608c29faf10d1bb02ef" index.html || grep -q "a9e9d630227b0d583995785bf0477aab907edcab" index.html || grep -q "18a630d7c5fc87cb10a4393f4fe5e4f9ff250fb2" index.html || grep -q "c6d2c4519097d6875429297bd8e16006ee862617" index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
stage=$(mktemp -d)
backup=$(mktemp -d /root/wiki-kodik-frame-backup-XXXXXX)
chmod 700 "$backup"
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in b6bfe86396a70322d4d27f226b87c6c0cc9eb4ab:public/cinema.js 7374e40fa2420ee5b7e08d8164e8877d724101d3:public/play.js 726bd586455ef7ffa846ed24067004488243e2ad:public/studio.js 6e75ca9b9f123ea443f9932e66af41501108c269:public/discovery-refresh.css 01f3dc9f614c8f61a337adc5c5047db1d86730d2:public/library.js e7dd08ebebb9ddd815f2116811f801358beb650d:public/club-feed.js 151654e2bfd49c6062a554d6d322e468b91d8248:public/club-feed.css ea8c85bc8fc2629985dc935f97553616ceb53b76:ru/index.html d93d72c4f25b737c7ecec76b3b2684e60e671dbd:poster-worker.js; do
 hash=${entry%%:*}; file=${entry#*:}
 python3 -c 'import urllib.request,sys,pathlib,hashlib; b=urllib.request.urlopen(sys.argv[1],timeout=60).read(); assert hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()==sys.argv[3]; pathlib.Path(sys.argv[2]).write_bytes(b)' "https://raw.githubusercontent.com/RegoS24/wiki-dorama/$release/$file" "$stage/$file" "$hash"
done
python3 - "$stage/ru/index.html" "$stage/index.html" "$release" <<'PY'
import pathlib,sys,re
src,dest,release=sys.argv[1:]
x=pathlib.Path(src).read_text().replace('<base href="../public/">','<base href="./public/">').replace('<meta name="local-edition" content="1">','<meta name="wiki-dorama-release" content="'+release+'">')
x=re.sub(r'<title>.*?</title>','<title>Wiki Dorama</title>',x,count=1)
assert 'clubComposeTeaser' in x and 'Общая лента' in x and 'data-club-filter' not in x
assert 'kodikFrame' in x and 'setupPlayerTools(d,v,src,session,0,true)' in x and 'addKodikPlayer' in x and 'API Kodik не подключён' not in x and 'На Viki доступность и языки зависят от региона' not in x and 'Профиль на MyDramaList' not in x
assert 'memberAvatarChoices' in x and 'function homeCollectionPicks' in x and 'mountClubFeedPage' in x
assert 'wiki-dorama-release" content="'+release+'"' in x
pathlib.Path(dest).write_text(x)
PY
files="public/cinema.js public/play.js public/studio.js public/discovery-refresh.css public/library.js public/club-feed.js public/club-feed.css poster-worker.js index.html"
for f in $files; do
 if [ -L "$f" ] || { [ -e "$f" ] && [ ! -f "$f" ]; }; then echo WIKI_UNEXPECTED_PATH; exit 1; fi
 if [ -f "$f" ]; then cp -a "$f" "$backup/$f"; fi
done
installed=""
rollback(){ for f in $installed; do
 if [ -f "$backup/$f" ]; then cp -a "$backup/$f" "$f.rollback"; mv -f "$f.rollback" "$f"; elif [ -f "$f" ] && cmp -s "$f" "$stage/$f"; then rm -- "$f"; fi
done; echo WIKI_KODIK_FRAME_ROLLBACK; }
trap rollback ERR
for f in $files; do
 install -m 644 "$stage/$f" "$f.new"; mv -f "$f.new" "$f"; installed="$installed $f"
done
if command -v restorecon >/dev/null; then restorecon $files; fi
trap - ERR
echo WIKI_KODIK_FRAME_OK
