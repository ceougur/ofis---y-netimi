#!/bin/bash
# 11.12.2026 — ana oturum: TEK dar kontrolün O-1 (azalan İndirilecek KDV) bulgusunun YENİDEN ÜRETİMİ (ders 16); betik ajanın d-kdv-azalan.mjs'i AYNEN (kopya).
# Ağaçlar: B2 = /root/destek-ortam/ana-yk/b2 (t252-b2), s7d = /root/destek-ortam/ana-yk/s7c-ci (t252-s7-d). İki TZ B2'de, s7d UTC'de (gerileme mi).
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/dkson
export HUKUK_LICENSE_URL=http://127.0.0.1:9
kos() {  # kos <ad> <ağaç> <TZ>
  local ad=$1 R=$2 tz=$3
  [ -z "$(git -C "$R" status --porcelain | grep -v node_modules)" ] || { echo "$ad: ağaç temiz değil" >> $D/ozet.txt; return 1; }
  echo "$(date -u +%H:%M:%S) BAŞLA $ad $(git -C "$R" rev-parse --short=9 HEAD) TZ=$tz yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $D/ozet.txt
  ( cd "$R" && ROOT_KOD="$R" TZ=$tz TMPDIR=/root/destek-ortam/ana-yk/tmp-dkson bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning "$D/d-kdv-azalan.mjs" ) > "$D/$ad.json" 2> "$D/$ad.err"
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r" >> $D/ozet.txt
}
mkdir -p /root/destek-ortam/ana-yk/tmp-dkson
kos o1-b2-UTC /root/destek-ortam/ana-yk/b2 UTC
kos o1-b2-Europe-Istanbul /root/destek-ortam/ana-yk/b2 Europe/Istanbul
kos o1-s7d-UTC /root/destek-ortam/ana-yk/s7c-ci UTC
