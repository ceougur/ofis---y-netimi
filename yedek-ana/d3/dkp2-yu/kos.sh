#!/bin/bash
# dk-p2 Y-1'in ana oturum yeniden üretimi (ders 6 / 16): ajanın betikleri AYNEN (yedek dalı claude/ajan-253-dk-p2 = 8a7212582). Üretim v2.5.2'nin gerçek koduyla (t253-taban), açılış t253-p2b ve t253-kucuk1 ile.
D=/root/destek-ortam/ana-yk/dkp2-yu; B=$D/docs/kanit/2026-12-13/dk-p2
V252=/root/destek-ortam/ana-yk/hiz-d3/kod-taban; YENI=/root/destek-ortam/ana-yk/p2b-yk; ESKI=/root/destek-ortam/ana-yk/hiz-p2/kod-taban
[ "$(git -C $V252 rev-parse --short=9 HEAD)" = 2b3282a3a ] && [ "$(git -C $YENI rev-parse --short=9 HEAD)" = 5323a7d62 ] && [ "$(git -C $ESKI rev-parse --short=9 HEAD)" = 72e090251 ] || { echo AĞAÇ YANLIŞ; exit 1; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$D/tmp; mkdir -p $TMPDIR $D/out
for KIP in V0 V1 V2; do
  rm -rf $D/out/$KIP; (cd $V252 && KOK=$V252 KIP=$KIP OUT=$D/out timeout 600 node --disable-warning=ExperimentalWarning $B/s2-uret-v252.mjs) 2>&1 | grep -v "^\s*$" | tail -4
  for kod in YENI ESKI; do R=${!kod}; for tz in UTC Europe/Istanbul; do
    echo "=== $KIP $kod $tz"; (cd $R && TZ=$tz KOK=$R SRC=$D/out/$KIP timeout 600 node --disable-warning=ExperimentalWarning $B/s2-ac.mjs) 2>&1 | grep -v "^\s*$" | head -14 | cut -c1-400
  done; done
done
