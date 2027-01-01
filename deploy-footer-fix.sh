#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
if grep -q 'ed1aec10bfabdfea593467378aa33f9ca4e4ede9' index.html; then echo WIKI_FOOTERS_OK; exit 0; fi
grep -q '92bc7441aa7d5277567e88b1140ef0e04f45fe85' index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
release=ed1aec10bfabdfea593467378aa33f9ca4e4ede9
stage=$(mktemp -d)
backup=/root/wiki-footer-backup-$(date +%Y%m%d-%H%M%S)
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in abe1091999b74f2bb30452984103fd2ccf3e3f18:public/style.css eeab81417166e15917d4cc7273857d2a151d6e4e:public/winter-theme.css caf19355616984aecf0c5716e6bbae525a2a631e:ru/index.html; do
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
assert 'memberAvatarChoices' in x and 'function homeCollectionPicks' in x and ':is(.bottom,.saveBar,#editForm .actions){background:var(--panel);border-color:var(--stroke);box-shadow:none}' in x
pathlib.Path(dest).write_text(x)
PY
cp -a index.html "$backup/"
for file in public/style.css public/winter-theme.css; do
 if [ -f "$file" ]; then cp -a "$file" "$backup/$file"; fi
done
for file in public/style.css public/winter-theme.css; do
 install -m 644 "$stage/$file" "$file.new"
 mv -f "$file.new" "$file"
done
install -m 644 "$stage/index.html" index.html.new
mv -f index.html.new index.html
if command -v restorecon >/dev/null; then restorecon index.html public/style.css public/winter-theme.css; fi
echo WIKI_FOOTERS_OK
