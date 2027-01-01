#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
if grep -q 'cf0915392054ad556fdc696d4d032f108cb0aa6a' index.html; then echo WIKI_HOME_FILL_OK; exit 0; fi
grep -q 'cd1aed6f08a0c8ccdbd9c6d29930ed2cf080d0e2' index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
release=cf0915392054ad556fdc696d4d032f108cb0aa6a
stage=$(mktemp -d)
backup=/root/wiki-home-fill-backup-$(date +%Y%m%d-%H%M%S)
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in 16be1010ac22231289c7998c40627f6015feee50:public/cinema.js 2d99383bebe47b0fd81afff15da14161bd776015:public/discover.js 5dd3bddbb25d91734e3036ad9207715a31748c84:public/discovery-refresh.css ce26b4294eabecbc880ec7063264ec9be96aeecc:public/holiday.js a0516119c10cfce6c4797c580893b885a480c506:ru/index.html; do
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
assert 'function homeCollectionPicks' in x and 'homeWinter' in x and '--stroke:#B89A5A' in x
pathlib.Path(dest).write_text(x)
PY
cp -a index.html "$backup/"
for file in public/cinema.js public/discover.js public/discovery-refresh.css public/holiday.js; do
 if [ -f "$file" ]; then cp -a "$file" "$backup/$file"; fi
done
for file in public/cinema.js public/discover.js public/discovery-refresh.css public/holiday.js; do
 install -m 644 "$stage/$file" "$file.new"
 mv -f "$file.new" "$file"
done
install -m 644 "$stage/index.html" index.html.new
mv -f index.html.new index.html
if command -v restorecon >/dev/null; then restorecon index.html public/cinema.js public/discover.js public/discovery-refresh.css public/holiday.js; fi
echo WIKI_HOME_FILL_OK
