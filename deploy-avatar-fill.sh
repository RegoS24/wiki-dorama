#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
if grep -q '92bc7441aa7d5277567e88b1140ef0e04f45fe85' index.html; then echo WIKI_AVATARS_OK; exit 0; fi
grep -q 'cf0915392054ad556fdc696d4d032f108cb0aa6a' index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
release=92bc7441aa7d5277567e88b1140ef0e04f45fe85
stage=$(mktemp -d)
backup=/root/wiki-avatar-fill-backup-$(date +%Y%m%d-%H%M%S)
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in 448b83f60305d5d86c7a9b2ec3ed2a5878b3bde2:public/theatre.css 58daa41665e6f5d289daf3599c1d8027ca26d205:public/viewer.js 582bf23fba1021185e8127003e36851c540ae4b1:ru/index.html; do
  hash=${entry%%:*}
  file=${entry#*:}
  python3 -c 'import urllib.request,sys,pathlib; pathlib.Path(sys.argv[2]).write_bytes(urllib.request.urlopen(sys.argv[1],timeout=60).read())' "https://raw.githubusercontent.com/RegoS24/wiki-dorama/$release/$file" "$stage/$file"
  python3 -c 'import hashlib,sys; b=open(sys.argv[1],"rb").read(); assert hashlib.sha1(("blob "+str(len(b))+"\0").encode()+b).hexdigest()==sys.argv[2]' "$stage/$file" "$hash"
done
python3 - "$stage/ru/index.html" "$stage/index.html" "$release" <<'PY'
import pathlib,sys,re
src,dest,release=sys.argv[1:]
x=pathlib.Path(src).read_text()
x=x.replace('<base href="../public/">','<base href="./public/">')
x=x.replace('<meta name="local-edition" content="1">','<meta name="wiki-dorama-release" content="'+release+'">')
x=re.sub(r'<title>.*?</title>','<title>Wiki Dorama</title>',x,count=1)
assert '<meta name="wiki-dorama-release" content="'+release+'">' in x
assert 'memberAvatarChoices' in x and 'canChoosePortrait' in x and 'function homeCollectionPicks' in x and '--stroke:#B89A5A' in x
pathlib.Path(dest).write_text(x)
PY
cp -a index.html "$backup/"
for file in public/theatre.css public/viewer.js; do
 if [ -f "$file" ]; then cp -a "$file" "$backup/$file"; fi
done
for file in public/theatre.css public/viewer.js; do
 install -m 644 "$stage/$file" "$file.new"
 mv -f "$file.new" "$file"
done
install -m 644 "$stage/index.html" index.html.new
mv -f index.html.new index.html
if command -v restorecon >/dev/null; then restorecon index.html public/theatre.css public/viewer.js; fi
echo WIKI_AVATARS_OK
