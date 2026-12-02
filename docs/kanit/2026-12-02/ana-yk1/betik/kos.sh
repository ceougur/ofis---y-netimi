#!/bin/bash
# 2.5.2 ana oturum yeniden koşusu 1 — cari kâhini 31–34 (+ sürücü eşlemesi) ve muhasebe kâhini 2–3, sınama ağacı /dev/shm/sa252.
# Her adım ayrı kanıt kaydı (TEST BÖLME: her adım < 30 dk; geçmiş süreler: öz test ~6 dk, elle < 1 sn, G3 ~35 sn).
SA=/dev/shm/sa252
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
mkdir -p "$K" || exit 1
cd "$SA" || exit 1
kos() { # ad tz komut...
  local ad=$1 tz=$2; shift 2
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1800 node /home/user/ofis---y-netimi/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1
  echo "$ad çıkış $?" >> "$K/ADIMLAR.txt"
}
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos yk1-kc-oz-$t "$tz" python3 -I test/bagimsiz/cari/oz-test.py
  kos yk1-kc-elle-$t "$tz" python3 -I docs/kanit/2026-11-28/kc34-arac/elle.py --model test/bagimsiz/cari/model.py --senaryolar test/bagimsiz/cari/senaryolar
  kos yk1-kc-eski-kirmizi-$t "$tz" python3 -I docs/kanit/2026-11-28/kc34-arac/elle.py --model /dev/shm/sa252-eski/test/bagimsiz/cari/model.py --senaryolar test/bagimsiz/cari/senaryolar --kirmizi-bekle
  kos yk1-kc-g3-$t "$tz" python3 -I docs/kanit/2026-11-28/kc34-arac/g3.py /dev/shm/sa252-eski/test/bagimsiz/cari test/bagimsiz/cari
  kos yk1-kd-test-$t "$tz" python3 -I test/bagimsiz/muhasebe/test_model.py
  kos yk1-kd-denetle-$t "$tz" python3 -I test/bagimsiz/muhasebe/uret_beklenen.py --denetle
  kos yk1-kd-eski-kirmizi-$t "$tz" python3 -I /dev/shm/sa252-eski-kd2/test/bagimsiz/muhasebe/test_model.py
done
echo BITTI >> "$K/ADIMLAR.txt"
