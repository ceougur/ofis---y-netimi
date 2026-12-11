#!/bin/bash
# 2.5.2 ana oturum — yapım aşaması listesi paketlerine ayrıldıktan SONRA (AYRIŞTIRILMADI 0; etiket-252.py + d75-etiket.py + etiket-252b.py) kâhin ↔ program iki TZ, sınama ağacında /dev/shm/sa252.
# Beklenen: kâhin-cari kırmızı 0 (her fark listede, kapanan yok), kâhin-defter 187 / 187. Ek: d71 (BM-KS-2 — taksit kartı Toplam / Ödenen) KİLİT PAKETİ TUR 2 kodunda (/dev/shm/sa252-kl), iki TZ.
# Süreler: kahin-cari ~9–10 dk, defter ~5 sn, d71 tek senaryo ~1 dk. Her adım ayrı kanıt kaydı (TEST BÖLME; her biri < 30 dk), sınır 1800 sn.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
kos() { # ağaç ad tz komut...
  local agac=$1 ad=$2 tz=$3; shift 3
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1800 node /home/user/ofis---y-netimi/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  echo "$ad çıkış $?" >> "$K/ADIMLAR6.txt"
}
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos /dev/shm/sa252 yk1-etiketli-kahin-cari-$t "$tz" npm run test:kahin-cari
  kos /dev/shm/sa252 yk1-etiketli-kahin-defter-$t "$tz" npm run test:kahin-defter
done
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos /dev/shm/sa252-kl yk1-d71-kilit2-$t "$tz" node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/d71-c5c-mahsup-kilit-komsular.json --mutasyonsuz --cikti "$SP/k252-yk1/d71-kilit2/$t"
done
echo BITTI >> "$K/ADIMLAR6.txt"
