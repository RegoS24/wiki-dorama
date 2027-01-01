#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
base=fd91f7ab5fd94f62a6beb4c1a94c59c4f2a3e403
release=294068352335f52c7f537608c29faf10d1bb02ef
if grep -q "$release" index.html; then echo WIKI_CLUB_POLISH_OK; exit 0; fi
grep -q "$base" index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
stage=$(mktemp -d)
backup=$(mktemp -d /root/wiki-club-polish-backup-XXXXXX)
chmod 700 "$backup"
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in e7dd08ebebb9ddd815f2116811f801358beb650d:public/club-feed.js 151654e2bfd49c6062a554d6d322e468b91d8248:public/club-feed.css a37c22a3ab2ccc155f425a9199128e8e6f421338:ru/index.html 5808f558355db37be3bb54941362f1d7be33d2e8:poster-worker.js; do
 hash=${entry%%:*}; file=${entry#*:}
 python3 -c 'import urllib.request,sys,pathlib,hashlib; b=urllib.request.urlopen(sys.argv[1],timeout=60).read(); assert hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()==sys.argv[3]; pathlib.Path(sys.argv[2]).write_bytes(b)' "https://raw.githubusercontent.com/RegoS24/wiki-dorama/$release/$file" "$stage/$file" "$hash"
done
python3 - "$stage/ru/index.html" "$stage/index.html" "$release" <<'PY'
import pathlib,sys,re
src,dest,release=sys.argv[1:]
x=pathlib.Path(src).read_text().replace('<base href="../public/">','<base href="./public/">').replace('<meta name="local-edition" content="1">','<meta name="wiki-dorama-release" content="'+release+'">')
x=re.sub(r'<title>.*?</title>','<title>Wiki Dorama</title>',x,count=1)
assert 'clubComposeTeaser' in x and 'Общая лента' in x and 'data-club-filter' not in x
assert 'memberAvatarChoices' in x and 'function homeCollectionPicks' in x and 'mountClubFeedPage' in x
assert 'wiki-dorama-release" content="'+release+'"' in x
pathlib.Path(dest).write_text(x)
PY
files="public/club-feed.js public/club-feed.css poster-worker.js index.html"
for f in $files; do
 test -f "$f" && test ! -L "$f"
 cp -a "$f" "$backup/$f"
done
rollback(){ for f in $files; do cp -a "$backup/$f" "$f.rollback"; mv -f "$f.rollback" "$f"; done; echo WIKI_CLUB_POLISH_ROLLBACK; }
trap rollback ERR
for f in $files; do
 install -m 644 "$stage/$f" "$f.new"; mv -f "$f.new" "$f"
done
if command -v restorecon >/dev/null; then restorecon $files; fi
trap - ERR
echo WIKI_CLUB_POLISH_OK
