#!/bin/bash
# Ana oturum — kapsayıcı yenilenmesinden sonra (03.12 ~04:36 UTC) kol A2'nin KALANI: verilen e2e dosyaları tek tek (her biri ayrı kanıt; kesilirse yalnız yarım kalan yeniden) + isteğe bağlı KC.
# Kullanım: bash kosf-kalan.sh <e2e dosyası…> [KC]. Yük koşusu flock -s (ders 52); başta yük > 4 ise ERTELENİR (çıkış 3; döngü yok — ders 50).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-f; K=$D/kanit; ANA=/home/user/ofis---y-netimi; AG=/dev/shm/sa-f
mkdir -p "$K" /dev/shm/f-tmp
kos() { local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/f-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  echo "$(date -u +%H:%M) $ad çıkış $? · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"; }
if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) KALAN: YÜK YÜKSEK — ERTELENDİ: $*" >> "$K/ADIMLAR.txt"; exit 3; fi
echo "$(date -u +%H:%M) KALAN başladı ($# öğe) · yük $(cut -d' ' -f1-3 /proc/loadavg) · ağaç $(git -C $AG rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
for f in "$@"; do
  if [ "$f" = KC ]; then
    kos $AG f-kahin-cari-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    kos $AG f-kahin-defter-UTC UTC 900 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs
  else
    kos $AG f-k-$(basename $f .mjs)-UTC UTC 1200 node --disable-warning=ExperimentalWarning $f
  fi
done
echo "$(date -u +%H:%M) KALAN bitti" >> "$K/ADIMLAR.txt"
