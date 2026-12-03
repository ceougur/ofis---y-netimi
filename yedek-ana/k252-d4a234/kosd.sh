#!/bin/bash
# 2.5.2 ana oturum — D4a TUR 2 + 3 + 4 BİRLİKTE AKIŞ yeniden koşusu (BM-D4A2-AK-2, BM-D4A4-1 (6)).
# Yeni kod: /dev/shm/sa-d4a234 = t252-d4a234-sinama1 = 7da725066 (çalışma dalı 2fb556708 + t252-d4a4-uc; Dönem Kilidi kart yanıtı çakışması 47dafae93 çözümüyle).
# Eski kod: /dev/shm/d4a234-eski = 2fb556708 seyrek kopya + YALNIZ D4a2/3/4'ün yeni / değişen test dosyaları ve test yardımcısı (ders 23, 51).
# Mutasyon: /dev/shm/d4a234-mut = 7da725066 seyrek kopya (mut234.py mutantı uygular, testleri koşar, özgün içeriği geri yazar).
# Her parça ≤ ~30 dk (TEST BÖLME). Kullanım: bash kosd.sh <parça>...
#  Y-U Y-I (değişen testler, UTC / İstanbul) · YE-U YE-I (aynı testler ESKİ KODDA) · KI1 KI2 KIB (komşular İstanbul; UTC'si tam testte)
#  P8a..P8d (TAM npm test dört parça, UTC) · KC (kâhin ↔ program cari + defter, UTC)
#  S1..S4 (muhasebe sürücüsü devir senaryoları yeni kod, iki TZ) · SE1..SE4 (aynısı eski kod — başarısız satır farkı için)
#  MA MB MC (mutasyon örneklemi, iki TZ)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-d4a234
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-d4a234
ES=/dev/shm/d4a234-eski
MUT=/dev/shm/d4a234-mut
mkdir -p "$K" /dev/shm/d4a234-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/d4a234-tmp flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
seyrek() { # hedef commit
  [ -e $1 ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 || return 1
  git -C $1 sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $1 checkout -q || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M) kopya $1 = $(git -C $1 rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
}
DEGISEN=$(git -C $ANA diff --name-only 2fb556708 7da725066 -- test | tr '\n' ' ')
TESTLER=$(echo $DEGISEN | tr ' ' '\n' | grep '\.test\.mjs$' | tr '\n' ' ')
eski_kur() {
  [ -e $ES/test/devir-d4a4-kapi.test.mjs ] && return 0
  seyrek $ES 2fb556708 || return 1
  for f in $DEGISEN; do mkdir -p "$(dirname $ES/$f)" && cp -p $AG/$f $ES/$f || return 1; done
  echo "$(date -u +%H:%M) eski kopyaya yalnız D4a2/3/4'ün yeni / değişen test dosyaları ve yardımcısı kondu ($(echo $DEGISEN | wc -w))" >> "$K/ADIMLAR.txt"
}
temiz() { local kirli; kirli=$(git -C $1 status --porcelain | grep -vx '?? node_modules'); [ -z "$kirli" ] && return 0; echo "$(date -u +%H:%M) KOPYA KİRLİ $1 — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4; }
dortte() { ( cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(glob.glob('test/**/*.test.mjs',recursive=True));k=(len(a)+3)//4;print(' '.join(a[n*k:(n+1)*k]))" "$1" ); }
KOMSU_ALL=($(cd $AG && ls test/devir-d4*.test.mjs)); H=$(( ${#KOMSU_ALL[@]} / 2 ))
KOMSU_B="test/devir-d3-ileti-tum.test.mjs test/devir-d3-kilit-bag.test.mjs test/devir-d3-mahsup-borc.test.mjs test/devir-d3-mahsup.test.mjs test/devir-d3-sifir-pay.test.mjs test/devir-d3-tarih.test.mjs test/devir-d3-damga-kaynak.test.mjs test/devir-d3-ileti.test.mjs test/fatura-217.test.mjs test/ux18-cek-fatura-244.test.mjs test/banka-210-kapi-plan.test.mjs test/defter-kaynak-iz-250.test.mjs test/donmus-defter-bellek-250.test.mjs test/mutabakat-213.test.mjs test/mutabakat-cekirdek.test.mjs test/mutabakat-yil-donumu.test.mjs test/kilit4a-s-kldk-1-252.test.mjs"
NT="node --disable-warning=ExperimentalWarning --test --test-concurrency=1"
kalan=("$@")
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: ${kalan[*]}" >> "$K/ADIMLAR.txt"; exit 3; fi
  kalan=("${kalan[@]:1}")
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  Y-U) kos $AG d4a234-yeni-UTC UTC 1800 $NT $TESTLER ;;
  Y-I) kos $AG d4a234-yeni-Istanbul Europe/Istanbul 1800 $NT $TESTLER ;;
  YE-U) eski_kur || exit 5; kos $ES d4a234-eski-UTC UTC 1800 $NT $TESTLER ;;
  YE-I) eski_kur || exit 5; kos $ES d4a234-eski-Istanbul Europe/Istanbul 1800 $NT $TESTLER ;;
  KI1) kos $AG d4a234-komsu-A1-Istanbul Europe/Istanbul 1800 $NT ${KOMSU_ALL[@]:0:$H} ;;
  KI2) kos $AG d4a234-komsu-A2-Istanbul Europe/Istanbul 1800 $NT ${KOMSU_ALL[@]:$H} ;;
  KIB) kos $AG d4a234-komsu-B-Istanbul Europe/Istanbul 1800 $NT $KOMSU_B ;;
  P8a|P8b|P8c|P8d)
    n=$(( $(printf '%d' "'${parca:2:1}") - 97 ))
    kos $AG d4a234-tam-$parca UTC 1800 $NT $(dortte $n) ;;
  KC)
    kos $AG d4a234-kahin-cari-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    kos $AG d4a234-kahin-defter-UTC UTC 900 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs ;;
  S1|S2|S3|S4|SE1|SE2|SE3|SE4)
    n=${parca: -1}; if [ ${parca:0:2} = SE ]; then eski_kur || exit 5; R=$ES; tag=eski; else R=$AG; tag=yeni; fi
    rm -rf "$D/surucu-$tag-$n"
    kos $R d4a234-surucu-$tag-$n UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$(paste -sd, $SP/k252-d4a2/surucu-p$n.liste)" --tz UTC,Europe/Istanbul --paralel 2 --cikti "$D/surucu-$tag-$n" ;;
  MA|MB|MC)
    seyrek $MUT 7da725066 || exit 5; temiz $MUT
    ( cd /tmp && TMPDIR=/dev/shm/d4a234-tmp flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 1800 python3 -I $D/mut234.py $MUT $parca $K/d4a234-mut-$parca.json > $K/d4a234-mut-$parca.konsol 2>&1 )
    echo "$(date -u +%H:%M) d4a234-mut-$parca çıkış $? · $(grep -c ÖLDÜ $K/d4a234-mut-$parca.konsol) öldü · $(grep -c YAŞADI $K/d4a234-mut-$parca.konsol) yaşadı · $(grep -c UYGULANAMADI $K/d4a234-mut-$parca.konsol) uygulanamadı" >> "$K/ADIMLAR.txt"
    temiz $MUT ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
