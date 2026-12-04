#!/bin/bash
# 2.5.2 ana oturum — BKT-2 BİRLEŞİM DAR TESTİ (t252-bkt2-birlesim = çalışma dalı (KİLİT 4b-1 dahil) + t252-bkt2-sinama1; çakışma yalnız ci.yml beklenen koşular satırı).
# Ağaç /dev/shm/sa-bkt2-b. Kilit: kibar paylaşılan (yuk-kilit.sh). Her parça ≤ ~30 dk. Kullanım: bash kosbb.sh <parça>...
#  BU (BKT-2 testleri iki TZ) · BK (4b-1 tablo + 13 komşu, UTC) · BL (CI / kanıt listesi testleri) · BE (BKT-2 üç e2e + kilit4b1 e2e + grup / bkt1 cari e2e, UTC)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-bkt2; K=$D/kanit; ANA=/home/user/ofis---y-netimi; AG=/dev/shm/sa-bkt2-b
mkdir -p "$K" /dev/shm/bkt2-tmp
[ "$(git -C $AG rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-bkt2-birlesim)" ] || { echo "$(date -u +%H:%M) BB: ağaç birleşim etiketinde değil" >> "$K/ADIMLAR.txt"; exit 5; }
kos() { local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/bkt2-tmp bash "$SP/yuk-kilit.sh" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?; echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"; }
NT="node --disable-warning=ExperimentalWarning --test --test-concurrency=1"
U4="test/bkt2-grup-tahsilat-acilis-252.test.mjs test/mi2d-grup-raporu-252.test.mjs test/mi2-grup-ozeti-251.test.mjs test/bkt2-canli-imlec-252.test.mjs"
KOMSU4B1="test/kilit4b1-tablo-252.test.mjs test/kilit4a-s-kldk-1-252.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-bm-t5-3-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-alt-hesap-farki.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/kural-farki-alarm-250.test.mjs test/kural-farki-kapi-disi-250.test.mjs test/donmus-defter-kilit-ucu-250.test.mjs test/acilis-duzeni-v249-250.test.mjs"
for parca in "$@"; do
  echo "$(date -u +%H:%M) BB PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  BU) for tz in UTC Europe/Istanbul; do kos $AG bb-u-${tz##*/} $tz 900 $NT $U4; done ;;
  BK) kos $AG bb-kilit4b1-UTC UTC 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=2 $KOMSU4B1 ;;
  BL) kos $AG bb-liste-UTC UTC 600 $NT test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs ;;
  BE) for s in senaryo-bkt2-rapor-merkezi-252 senaryo-bkt2-canli-252 tarih-form-tarama-252 senaryo-kilit4b1-252 senaryo-grup-raporu-252 senaryo-bkt1-cari-252; do kos $AG bb-$s-UTC UTC 900 node test/e2e/$s.mjs; done ;;
  *) echo "$(date -u +%H:%M) BB bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) BB PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BB BITTI $*" >> "$K/ADIMLAR.txt"
