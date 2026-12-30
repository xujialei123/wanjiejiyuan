#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
base=/opt/epoch-rpg
conf=/etc/epoch-rpg
version=0.14.0
name=alpha${version//./}-$(date -u +%Y%m%d%H%M%S)
test ! -e "$base/releases/$name"
test -s server.cjs
test -s client/main.js
test -s client/media/observatory.webp
test -s client/media/profiles.webp
test -s client/ui/roster.css
test -s client/ui/post.css
test -s client/ui/sets.css
for mat in atelier heraldry citizens stations raiment accents brocade inlay locks hunters pelts aether spirits; do test -s "client/media/$mat.webp"; done
for chapter in {0..15}; do
  test -s "client/media/post$chapter.mp3"
  test -s "client/media/reply$chapter.mp3"
done
if [ ! -f "$conf/private.env" ]; then
  test ! -e "$base"
  grep -q '^    include /etc/epoch-rpg/locations.inc;' /etc/nginx/conf.d/sky-frontier.conf || { echo 'Prepare an isolated /epoch/ location first'; exit 1; }
  test ! -e /etc/nginx/conf.d/epoch-rpg.conf
  test ! -e /etc/systemd/system/epoch-rpg.service
  test -z "$(ss -H -ltn 'sport = :18627')"
  install -d -m 755 "$conf"
  (umask 077; printf 'EPOCH_ORIGIN=https://124.70.65.237:8443\n' > "$conf/private.env")
fi
if [ ! -f /etc/systemd/system/epoch-rpg.service ]; then
  install -m 0644 deploy/locations.inc "$conf/locations.inc"
  install -m 0644 deploy/epoch-rpg.service /etc/systemd/system/epoch-rpg.service
fi
install -d -m 755 "$base/releases/$name"
cp -r client server.cjs ws-LICENSE.txt "$base/releases/$name/"
chmod -R u=rwX,go=rX "$base/releases/$name"
ln -s /var/log/epoch-rpg "$base/releases/$name/logs"
old=$(readlink "$base/current" || true)
switch_to(){
 ln -s "$1" "$base/next-$name"
 mv -Tf "$base/next-$name" "$base/current"
}
systemctl daemon-reload
systemctl enable epoch-rpg.service
switch_to "$base/releases/$name"
ready=no
if systemctl restart epoch-rpg.service; then
 for i in {1..15}; do
  if curl -sf --max-time 2 http://127.0.0.1:18627/health | grep -Fxq "wanjie-$version"; then ready=yes;break;fi
  sleep 0.4
 done
fi
if [ "$ready" != yes ]; then
 if [ -n "$old" ]; then switch_to "$old";systemctl restart epoch-rpg;fi
 exit 2
fi
if [ ! -e /etc/nginx/conf.d/epoch-rpg.conf ]; then
 install -m 0644 deploy/epoch-rpg.conf /etc/nginx/conf.d/epoch-rpg.conf
 if ! nginx -t;then mv /etc/nginx/conf.d/epoch-rpg.conf "$conf/rejected.conf";exit 3;fi
 systemctl reload nginx
fi
echo "Ready $name";systemctl is-active epoch-rpg.service
