#!/bin/bash
set -euo pipefail
cd /var/www/wiki-dorama
base=d30aeba7c9776657505355ff95f1cdd5a6ea8e4c
release=329f4897c9be4ca2ac9ed9144fcad88732b3bf93
if grep -q "$release" index.html; then echo WIKI_INBOX_OK; exit 0; fi
grep -q "$base" index.html || { echo WIKI_WRONG_START_VERSION; exit 1; }
stage=$(mktemp -d)
backup=$(mktemp -d /root/wiki-inbox-backup-XXXXXX)
chmod 700 "$backup"
mkdir -p "$stage/public" "$stage/ru" "$backup/public"
for entry in 49cee80a080573ab01e61b8e76584f4e9e4ed06e:public/app.js 3c3ccb8d1b73870dfe4c09cf0ea31cc16308d301:public/games.js 166cd592d34ce5739f5cdf8d75681f47bf9e16de:public/winter-theme.css d26f0516b476de68de967a71fe61b794ed5ecaff:poster-worker.js 56482f59e747987af0628392faf68cb684766b5b:ru/index.html; do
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
assert 'rewardNoticeVisual' in x and 'rewardReadReceipts' in x and 'trackingVisibleState' in x
assert 'notificationInboxBody' in x and 'data-notice-delete' in x and 'data-notice-read' in x and 'Твои уведомления' not in x
assert 'wiki-dorama-release" content="'+release+'"' in x
pathlib.Path(dest).write_text(x)
PY
files="public/app.js public/games.js public/winter-theme.css poster-worker.js index.html"
for f in $files; do
 if [ -L "$f" ] || { [ -e "$f" ] && [ ! -f "$f" ]; }; then echo WIKI_UNEXPECTED_PATH; exit 1; fi
 if [ -f "$f" ]; then cp -a "$f" "$backup/$f"; fi
done
installed=""
rollback(){ for f in $installed; do
 if [ -f "$backup/$f" ]; then cp -a "$backup/$f" "$f.rollback"; mv -f "$f.rollback" "$f"; elif [ -f "$f" ] && cmp -s "$f" "$stage/$f"; then rm -- "$f"; fi
done; echo WIKI_INBOX_ROLLBACK; }
trap rollback ERR
for f in $files; do
 install -m 644 "$stage/$f" "$f.new"; mv -f "$f.new" "$f"; installed="$installed $f"
done
if command -v restorecon >/dev/null; then restorecon $files; fi
trap - ERR
echo WIKI_INBOX_OK
