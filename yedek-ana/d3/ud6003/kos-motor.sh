#!/bin/bash
# kos-motor.sh <ağaç> <commit 9 hane> — motor düzeltmesinin komşuları: motoru kullanan testler + kaynak tarayan testler, iki saat dilimi (ana oturum, 22.12.2026)
W=$1; C=$2; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/ud6003
cd "$W" || exit 1
[ "$(git rev-parse --short=9 HEAD)" = "$C" ] || { echo "commit $C değil"; exit 1; }
git status --porcelain | grep -v '^?? node_modules$' && { echo "ağaç temiz değil"; exit 1; }
F="test/p1-motor-k8-253.test.mjs test/mutabakat-cekirdek.test.mjs test/mutabakat-yil-donumu.test.mjs test/banka-210-gg-cari.test.mjs test/banka-210-gg2-hiz.test.mjs test/banka-210-altin.test.mjs test/banka-210-hiz-esdegerlik.test.mjs test/fatura-model.test.mjs test/banka-220-pos-hesap.test.mjs test/komsu-listesi-253.test.mjs test/platform-tasinabilirlik.test.mjs test/kanit-araci.test.mjs test/yazim-duzeni.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/ci-kapi-listesi.test.mjs"
for f in $F; do [ -f "$f" ] || { echo "yok: $f"; exit 1; }; done
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
for z in UTC Europe/Istanbul; do
  n=motor-$C-$( [ $z = UTC ] && echo UTC || echo IST )
  mkdir -p /root/destek-ortam/ana-yk/ud-iz/tmp-$n "$O/kanit/$n"
  echo "$(date -u +%H:%M:%S) BAŞLA $n yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a "$O/ozet-motor.txt"
  TZ=$z TMPDIR=/root/destek-ortam/ana-yk/ud-iz/tmp-$n KANIT_DIR="$O/kanit/$n" timeout -k 10 5400 node tools/kanit.mjs kos $n -- node --test --test-concurrency=2 $F > "$O/$n.out" 2>&1
  k=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $n çıkış $k; $(grep '^\[kanit\]' "$O/$n.out" | tail -1)" | tee -a "$O/ozet-motor.txt"
done
