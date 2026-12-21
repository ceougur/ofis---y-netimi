#!/bin/bash
# 2.5.3: master (#44, 395dbf94f) çalışma dalına birleşti (a19b76073) — dar koşu: whatsapp-w7 iki TZ + e2e senaryo-whatsapp-ayar-248.
AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/m44
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/tmp-m44
mkdir -p "$TMPDIR" "$O"
[ "$(git -C $AN rev-parse --short=9 HEAD)" = a19b76073 ] || { echo "HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
  ( cd $AN && TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos m44-w7-$s -- node --disable-warning=ExperimentalWarning --test test/whatsapp-w7-bagla-248.test.mjs ) > $O/m44-w7-$s.out 2>&1
  yaz "m44-w7-$s çıkış $? · $(grep -m1 '\[kanit\]' $O/m44-w7-$s.out | cut -c1-200)"
done
( cd $AN && TZ=Europe/Istanbul KANIT_DIR="$O/kanit" node tools/kanit.mjs kos m44-e2e-wa-ayar -- npm run test:senaryo-whatsapp-ayar-248 ) > $O/m44-e2e.out 2>&1
yaz "m44-e2e-wa-ayar çıkış $? · $(grep -m1 '\[kanit\]' $O/m44-e2e.out | cut -c1-200)"
yaz BİTTİ
