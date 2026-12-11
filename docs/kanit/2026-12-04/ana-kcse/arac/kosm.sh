#!/bin/bash
# 2.5.2 ana oturum (04.12) — KC-35 + SE2 BİRLEŞİM AĞACI (t252-kcse-sinama1 = çalışma dalı c23042438 + BKT-3 sınama2 + SE2 986f07940 + d71 iki paket notu)
# üzerinde CI'nin kâhin ↔ program adımları (iki TZ) + kaynak tarayıcılar (ders 58). Geçen kâhin-cari = liste birleşik koda AYNEN uyuyor
# (listede olmayan / değeri değişen / kapanan fark kırmızıdır) → yeniden üretim aynı listeyi verir.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-se2; K=$D/kanit; ANA=/home/user/ofis---y-netimi; AG=/dev/shm/kcse-sin; TM=/dev/shm/kcse-tmp
mkdir -p "$K" "$TM"
[ "$(git -C $AG rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-kcse-sinama1)" ] || { echo "$(date -u +%H:%M) KM AĞAÇ ETİKETTE DEĞİL — DURDU" >> "$K/ADIMLAR.txt"; exit 6; }
kos() { # ad tz sınır komut...
  local ad=$1 tz=$2 sinir=$3; shift 3
  mkdir -p "$TM/$ad"
  ( cd "$AG" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K TMPDIR=$TM/$ad bash "$SP/yuk-kilit.sh" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
  rm -rf "$TM/$ad"
}
temiz() { local kirli; kirli=$(git -C $AG status --porcelain | grep -vx '?? node_modules'); [ -z "$kirli" ] && return 0; echo "$(date -u +%H:%M) KM AĞACI KİRLİ — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4; }
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — KM ERTELENDİ: $parca ve sonrası" >> "$K/ADIMLAR.txt"; exit 3; fi
  echo "$(date -u +%H:%M) KM PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  KM-U|KM-I)
    tz=UTC; [ "${parca: -1}" = I ] && tz=Europe/Istanbul
    kos kcse-kahin-cari-${parca: -1} $tz 1800 npm run -s test:kahin-cari
    kos kcse-kahin-defter-${parca: -1} $tz 1200 npm run -s test:kahin-defter
    temiz ;;
  TR)
    kos kcse-tarayicilar UTC 1200 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs
    temiz ;;
  *) echo "$(date -u +%H:%M) bilinmeyen KM parçası $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) KM PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) KM BITTI $*" >> "$K/ADIMLAR.txt"
