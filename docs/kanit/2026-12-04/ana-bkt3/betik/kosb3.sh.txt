#!/bin/bash
# 2.5.2 ana oturum — BKT-3 YENİDEN KOŞUSU (AKIŞ; ders 16: ajan raporu kanıt değil). Yeni: /dev/shm/bkt3-sin = t252-bkt3-sinama1 (çalışma dalı c7243aa83 + t252-bkt3-uc
# + ana oturumun CI / package.json eki). Eski: /dev/shm/bkt3-eski = t252-bkt3-taban + YALNIZ BKT-3'ün yeni / değişen dört test dosyası (ders 7, 51).
# Kilit: kibar paylaşılan (yuk-kilit.sh). Her parça ≤ ~30 dk. Kullanım: bash kosb3.sh <parça>...
#  Y / E (birim, iki TZ) · YE / EE (BKT-3 ekran senaryosu, iki TZ) · KU1 / KU2 (komşu birim UTC / İstanbul) · KE1 / KE2 (komşu ekran senaryoları UTC / İstanbul)
#  KC (kâhin cari + defter, UTC) · T (kaynak tarayıcılar + CI / kanıt listesi — ders 58)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-bkt3; K=$D/kanit; ANA=/home/user/ofis---y-netimi; YN=/dev/shm/bkt3-sin; ES=/dev/shm/bkt3-eski
mkdir -p "$K" /dev/shm/bkt3-tmp
[ "$(git -C $YN rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-bkt3-sinama2)" ] || { echo "$(date -u +%H:%M) B3: yeni ağaç sınama etiketinde değil" >> "$K/ADIMLAR.txt"; exit 5; }
[ "$(git -C $ES rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-bkt3-taban)" ] || { echo "$(date -u +%H:%M) B3: eski ağaç taban etiketinde değil" >> "$K/ADIMLAR.txt"; exit 5; }
kos() { local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/bkt3-tmp bash "$SP/yuk-kilit.sh" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?; echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"; }
NT="node --disable-warning=ExperimentalWarning --test --test-concurrency=1"
NT2="node --disable-warning=ExperimentalWarning --test --test-concurrency=2"
BIR="test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/mi2-grup-ozeti-251.test.mjs test/bkt2-grup-tahsilat-acilis-252.test.mjs test/devir-d4a1-modul.test.mjs"
KOM="test/banka-210-kapi.test.mjs test/banka-210-tek-kaynak.test.mjs test/cheques-overview.test.mjs test/devir-d4a1-uzman.test.mjs test/mi2d-grup-raporu-252.test.mjs test/rapor-tablodaki-kisiler-f1.test.mjs test/raporlar-224.test.mjs test/reports.test.mjs test/supheli-230-ayni-gun-degersiz.test.mjs test/tablo-raporlari-u3-244.test.mjs test/tyk-kapanis-dis-250.test.mjs test/banka-210-arayuz.test.mjs test/disa-aktarim-dugmeleri.test.mjs test/hiz-243-hesap-defter.test.mjs test/kalan-metin-246.test.mjs test/liste-kapisi-daha-fazla.test.mjs test/uiux-244-ux9.test.mjs test/bkt2-canli-imlec-252.test.mjs"
KSEN="senaryo-bkt2-canli-252 senaryo-grup-raporu-252 senaryo-bkt2-rapor-merkezi-252 senaryo-mi2-251 senaryo-bkt1-cari-252 senaryo-bkt1-bildirim-252 tarih-form-tarama-252"
TAR="test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for parca in "$@"; do
  echo "$(date -u +%H:%M) B3 PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -h / | awk 'NR==2{print $4}')" >> "$K/ADIMLAR.txt"
  case $parca in
  Y) for tz in UTC Europe/Istanbul; do kos $YN b3-yeni-${tz##*/} $tz 1500 $NT $BIR; done ;;
  E) for tz in UTC Europe/Istanbul; do kos $ES b3-eski-${tz##*/} $tz 1500 $NT $BIR; done ;;
  YE) for tz in UTC Europe/Istanbul; do kos $YN b3-yeni-e2e-${tz##*/} $tz 900 node test/e2e/senaryo-bkt3-canli-yukleme-252.mjs; done ;;
  EE) for tz in UTC Europe/Istanbul; do kos $ES b3-eski-e2e-${tz##*/} $tz 900 node test/e2e/senaryo-bkt3-canli-yukleme-252.mjs; done ;;
  KU1) kos $YN b3-komsu-UTC UTC 1800 $NT2 $KOM ;;
  KU2) kos $YN b3-komsu-Istanbul Europe/Istanbul 1800 $NT2 $KOM ;;
  KE1) for s in $KSEN; do kos $YN b3-$s-UTC UTC 900 node test/e2e/$s.mjs; done ;;
  KE2) for s in $KSEN; do kos $YN b3-$s-Istanbul Europe/Istanbul 900 node test/e2e/$s.mjs; done ;;
  KC) kos $YN b3-kahin-cari-UTC UTC 1800 npm run test:kahin-cari; kos $YN b3-kahin-defter-UTC UTC 900 npm run test:kahin-defter ;;
  T) kos $YN b3-tara-UTC UTC 600 $NT $TAR ;;
  *) echo "$(date -u +%H:%M) B3 bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) B3 PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) B3 BITTI $*" >> "$K/ADIMLAR.txt"
