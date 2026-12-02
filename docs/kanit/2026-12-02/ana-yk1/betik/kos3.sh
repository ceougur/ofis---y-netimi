#!/bin/bash
# 2.5.2 ana oturum — KÂHİN ↔ PROGRAM (CI'nin kâhin adımları) iki TZ, sınama ağacında /dev/shm/sa252 (= 62f4d078 + t251-kc34 birleşimi + t251-kd3 birleşimi).
# Geçmiş süreler (28.11 kanıtları): test:kahin-cari 534–594 sn (25.957 denetim), test:kahin-defter 4–5 sn (187). Her adım ayrı kanıt kaydı (TEST BÖLME: her biri < 30 dk);
# adım sınırı 1800 sn (≥ 1,5 × ölçülen — ders 55). Yük koşusudur: dışarıdan `flock -s olcum.lock` ile başlatılır.
SA=/dev/shm/sa252
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
cd "$SA" || exit 1
kos() { # ad tz komut...
  local ad=$1 tz=$2; shift 2
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1800 node /home/user/ofis---y-netimi/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1
  echo "$ad çıkış $?" >> "$K/ADIMLAR3.txt"
}
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos yk1-kahin-cari-$t "$tz" npm run test:kahin-cari
  kos yk1-kahin-defter-$t "$tz" npm run test:kahin-defter
done
echo BITTI >> "$K/ADIMLAR3.txt"
