#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
if grep -q '764fc868cad0eae20329d259ed0d1df37f37285a' index.html; then echo WIKI_COMMUNITY_OK; exit 0; fi
grep -q '0acdeb08bd6118eda531851fb536da0a2aa96174' index.html || grep -q 'ed1aec10bfabdfea593467378aa33f9ca4e4ede9' index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
release=764fc868cad0eae20329d259ed0d1df37f37285a
stage=$(mktemp -d)
backup=/root/wiki-community-backup-$(date +%Y%m%d-%H%M%S)
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in cb7b939db6278af0cef6d62859db4e300afea819:public/app.js 0c0161c5181ad89d21dca8fc2108a727c0730a6b:public/community-refresh.css e9fe6fb4e052d6ad9b03ce25775a3554fb258d19:public/discover.js a61f587984a7145902bf0b534b495381985d3f2a:public/social.js 1b21e5ae53a35fa20e352ed75f32599c0aa66939:ru/index.html d78bb0858eea56d9986f32b17913add6052ee54d:public/screen.css c7824ab0c365f6f90f30720595dd16b0e2971953:public/winter-theme.css; do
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
assert 'html[data-theme] body>header nav{background:var(--panel);border-top:1px solid var(--stroke);box-shadow:none}' in x
assert 'function mountCommunityPage' in x and 'clubPageLayout' in x and "page==='community'" in x
pathlib.Path(dest).write_text(x)
PY
cp -a index.html "$backup/"
for file in public/app.js public/community-refresh.css public/discover.js public/social.js public/screen.css public/winter-theme.css; do
 if [ -f "$file" ]; then cp -a "$file" "$backup/$file"; fi
done
for file in public/app.js public/community-refresh.css public/discover.js public/social.js public/screen.css public/winter-theme.css; do
 install -m 644 "$stage/$file" "$file.new"
 mv -f "$file.new" "$file"
done
install -m 644 "$stage/index.html" index.html.new
mv -f index.html.new index.html
if command -v restorecon >/dev/null; then restorecon index.html public/app.js public/community-refresh.css public/discover.js public/social.js public/screen.css public/winter-theme.css; fi
echo WIKI_COMMUNITY_OK
