#!/bin/bash
# 03.12 23:2x: paylaşılan kilit kibar sarıcıyla (yuk-kilit.sh — bekleyen ölçüme yol verir; üst sınır yine 3600 sn)
# 2.5.2 ana oturum — D4a TUR 2 + 3 + 4 + 5 BİRLİKTE AKIŞ yeniden koşusu (BM-D4A5-1 (6); D4a234 parçaları k252-d4a234/kosd.sh'de KANIT olarak KALIR).
# Yeni kod: /dev/shm/sa-d4a2345 = t252-d4a2345-sinama1 (çalışma dalı t252-k4b1-birlesim + t252-d4a5-uc; çakışmasız).
# Eski kod (TUR 5 kırmızısı): /dev/shm/d4a5-ana-eski = t252-d4a5-taban (7da725066) seyrek + YALNIZ TUR 5'in YENİ dört test dosyası (ders 23, 51).
# Çalışma dalı (sürücü karşılaştırması — D4a'sız): /dev/shm/d4a5-ana-calisma = t252-k4b1-birlesim seyrek.
# Her parça ≤ ~30 dk (TEST BÖLME). Kullanım: bash kose.sh <parça>...
#  Y5-U Y5-I (TUR 5 testleri + değişen komşular) · YE5-U YE5-I (yeni dört test ESKİ kodda) · KB-U KB-I (KİLİT 4b-1 tablo + 13 komşu — birleşimde birlikte)
#  KC (kâhin ↔ program, UTC) · S1..S4 (sürücü devir senaryoları yeni) · SC1..SC4 (aynısı çalışma dalı)
#  P8a..P8d (TAM npm test dört parça, UTC) · M5-U M5-I (TUR 5 mutantları M01–M19) · SN-U SN-I (100 bin sınıf tablosu, takas kipi)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-d4a2345
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-d4a2345
ES=/dev/shm/d4a5-ana-eski
CA=/dev/shm/d4a5-ana-calisma
mkdir -p "$K" /dev/shm/d4a5-ana-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/d4a5-ana-tmp bash "$SP/yuk-kilit.sh" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
seyrek() { # hedef commit
  [ -e $1/server ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 || return 1
  git -C $1 sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $1 checkout -q || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M) kopya $1 = $(git -C $1 rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
}
YENI4="test/devir-d4a5-atanmamis.test.mjs test/devir-d4a5-supheli.test.mjs test/devir-d4a5-evrak.test.mjs test/devir-d4a5-donem-sonucu.test.mjs"
Y5="$YENI4 test/devir-d4b2-takas.test.mjs test/devir-d4a4-kapi.test.mjs test/defter-kaynak-iz-250.test.mjs test/devir-d4a4-kilit-istisna.test.mjs test/acilis-eslestirme-250.test.mjs"
eski_kur() {
  [ -e $ES/test/devir-d4a5-evrak.test.mjs ] && return 0
  seyrek $ES t252-d4a5-taban || return 1
  for f in $YENI4; do cp -p $AG/$f $ES/$f || return 1; done
  echo "$(date -u +%H:%M) eski kopyaya yalnız TUR 5'in yeni dört test dosyası kondu" >> "$K/ADIMLAR.txt"
}
KOMSU4B1="test/kilit4b1-tablo-252.test.mjs test/kilit4a-s-kldk-1-252.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-bm-t5-3-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-alt-hesap-farki.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/kural-farki-alarm-250.test.mjs test/kural-farki-kapi-disi-250.test.mjs test/donmus-defter-kilit-ucu-250.test.mjs test/acilis-duzeni-v249-250.test.mjs"
dortte() { ( cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(glob.glob('test/**/*.test.mjs',recursive=True));k=(len(a)+3)//4;print(' '.join(a[n*k:(n+1)*k]))" "$1" ); }
NT="node --disable-warning=ExperimentalWarning --test --test-concurrency=1"
temiz() { local kirli; kirli=$(git -C $1 status --porcelain | grep -vx '?? node_modules' | grep -v '^?? test/devir-d4a5-'); [ -z "$kirli" ] && return 0; echo "$(date -u +%H:%M) KOPYA KİRLİ $1 — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4; }
[ "$(git -C $AG rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-d4a2345-sinama1)" ] || { echo "$(date -u +%H:%M) SINAMA AĞACI ETİKETTE DEĞİL — DURDU" >> "$K/ADIMLAR.txt"; exit 6; }
temiz $AG
kalan=("$@")
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: ${kalan[*]}" >> "$K/ADIMLAR.txt"; exit 3; fi
  kalan=("${kalan[@]:1}")
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  Y5-U) kos $AG d4a2345-y5-UTC UTC 1800 $NT $Y5 ;;
  Y5-I) kos $AG d4a2345-y5-Istanbul Europe/Istanbul 1800 $NT $Y5 ;;
  YE5-U) eski_kur || exit 5; kos $ES d4a2345-ye5-UTC UTC 1800 $NT $YENI4 ;;
  YE5-I) eski_kur || exit 5; kos $ES d4a2345-ye5-Istanbul Europe/Istanbul 1800 $NT $YENI4 ;;
  KB-U) kos $AG d4a2345-kilit4b1-UTC UTC 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=2 $KOMSU4B1 ;;
  KB-I) kos $AG d4a2345-kilit4b1-Istanbul Europe/Istanbul 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=2 $KOMSU4B1 ;;
  KC)
    kos $AG d4a2345-kahin-cari-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    kos $AG d4a2345-kahin-defter-UTC UTC 900 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs ;;
  P8a|P8b|P8c|P8d)
    n=$(( $(printf '%d' "'${parca:2:1}") - 97 ))
    kos $AG d4a2345-tam-$parca UTC 1800 $NT $(dortte $n) ;;
  S1|S2|S3|S4|SC1|SC2|SC3|SC4)
    n=${parca: -1}; if [ ${parca:0:2} = SC ]; then seyrek $CA t252-k4b1-birlesim || exit 5; R=$CA; tag=calisma; else R=$AG; tag=yeni; fi
    rm -rf "$D/surucu-$tag-$n"
    kos $R d4a2345-surucu-$tag-$n UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$(paste -sd, $SP/k252-d4a2/surucu-p$n.liste)" --tz UTC,Europe/Istanbul --paralel 2 --cikti "$D/surucu-$tag-$n" ;;
  M5-U|M5-I)
    tz=UTC; [ ${parca: -1} = I ] && tz=Europe/Istanbul
    ( cd /tmp && TMPDIR=/dev/shm/d4a5-ana-tmp bash "$SP/yuk-kilit.sh" timeout -k 5 1800 python3 -I $D/betik/mut5.py $tz > $K/d4a5-mut-${parca}.konsol 2>&1 )
    rc=$?; echo "$(date -u +%H:%M) d4a5-mut-$parca çıkış $rc · $(grep -c ÖLDÜ $K/d4a5-mut-$parca.konsol) öldü · $(grep -c YAŞADI $K/d4a5-mut-$parca.konsol) yaşadı · $(grep -c EŞLEŞME $K/d4a5-mut-$parca.konsol) eşleşmedi" >> "$K/ADIMLAR.txt" ;;
  SN-U|SN-I)
    tz=UTC; [ ${parca: -1} = I ] && tz=Europe/Istanbul; tzd=$(echo $tz | tr '/' '-')
    V=/dev/shm/d4a5-ana-veri/sinif-$tzd; O=$D/cikti/sinif-takas-$tzd
    rm -rf "$V" && mkdir -p "$V/backups" && cp -a $SP/ana-kabul/temiz-100k/data "$V/data" || exit 1
    ( cd /tmp && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 OLCUM_PAROLA='Kapi-Olcum-2026!' TMPDIR=/dev/shm/d4a5-ana-tmp bash "$SP/yuk-kilit.sh" timeout -k 5 1700 node --disable-warning=ExperimentalWarning $D/betik/olc-sinif.mjs $AG "$V" $O.json takas > $O.log 2>&1 )
    rc=$?; echo "$(date -u +%H:%M) d4a2345-sinif-$parca çıkış $rc · çıktı $O.json" >> "$K/ADIMLAR.txt"
    rm -rf "$V" ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
