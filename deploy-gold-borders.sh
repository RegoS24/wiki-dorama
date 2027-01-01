#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
if grep -q 'cd1aed6f08a0c8ccdbd9c6d29930ed2cf080d0e2' index.html; then echo WIKI_GOLD_BORDERS_OK; exit 0; fi
grep -q 'ed13454326920a4fd10926d0c69fcffc366f34fe' index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
release=cd1aed6f08a0c8ccdbd9c6d29930ed2cf080d0e2
stage=$(mktemp -d)
backup=/root/wiki-gold-backup-$(date +%Y%m%d-%H%M%S)
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in b0cd48db85fe3bb1fb7c1ec87b655c88ef30b15d:public/calendar-refresh.css 3849cc495d8ec21597fbfc8fc5efad23909af0bc:public/cinema.css e0d41acfcba68b0424bc88a83024542b14abb0aa:public/club.css ed3f4e0f156231b468c7f9d0e5ac2eaa81ad6ac7:public/community-refresh.css e29285d4d2acb0c0a6a1baa08c787a72d2a06d11:public/discovery-refresh.css 72b63ed1db7cd53541c507f01289155b72c320df:public/discussion.css fb6c2588855f1458837f21b581b98df4e38fd205:public/dorameter.css f7aaab50f67f5063dfee3e10f23c5c43ddc83aaf:public/frames.css 0c96b0068b009175ebc1983758059a4271108053:public/holiday.css 5d416d2f4ef695d34f7276297f6819b102a7af0c:public/profile-dashboard.css 4bc1b346f7d3ed0ce4cdfbe6cdb98f77bc441963:public/profile.css adee23b5d862fef7c8fd0b03793a967eef99c572:public/screen.css 47f3ecc8423fd5d5453dce693008c8885df55e27:public/style.css 3b6579e3d1a26d6399f0f4666f7949a97c247146:public/theatre.css 4ad2b6a2e1cb2283509d90370672488c1c686a3f:public/winter-theme.css c41165b562a16c348c5964c4d7cb6c2947385517:ru/index.html; do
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
assert '--stroke:#B89A5A' in x and '--stroke:#A18445' in x
pathlib.Path(dest).write_text(x)
PY
cp -a index.html "$backup/"
for file in public/calendar-refresh.css public/cinema.css public/club.css public/community-refresh.css public/discovery-refresh.css public/discussion.css public/dorameter.css public/frames.css public/holiday.css public/profile-dashboard.css public/profile.css public/screen.css public/style.css public/theatre.css public/winter-theme.css; do
  if [ -f "$file" ]; then cp -a "$file" "$backup/$file"; fi
done
for file in public/calendar-refresh.css public/cinema.css public/club.css public/community-refresh.css public/discovery-refresh.css public/discussion.css public/dorameter.css public/frames.css public/holiday.css public/profile-dashboard.css public/profile.css public/screen.css public/style.css public/theatre.css public/winter-theme.css; do
  install -m 644 "$stage/$file" "$file.new"
  mv -f "$file.new" "$file"
done
install -m 644 "$stage/index.html" index.html.new
mv -f index.html.new index.html
if command -v restorecon >/dev/null; then restorecon index.html public/*.css; fi
echo WIKI_GOLD_BORDERS_OK
