#!/bin/bash
# DALGA 2 ana oturum yeniden koşusu (05.12.2026): sınama ağacı /dev/shm/ana-snm8 (dal dalga2-sinama = t252-snm8 + t252-d4a14-uc + t252-d4c4-uc).
# (kos2: süre sınırı artık yük kilidi beklemesini SAYMAZ — 05.12 komsu1 İstanbul bu yüzden 124 verdi; TZLER ile tek TZ seçilebilir)
# Parçalar her biri ≤ 30 dk sınırla (TEST BÖLME); yük sarıcısı altında (ders 52); iki TZ; eski kod = t252-snm8 ayrı kopya (ders 23).
# Çalıştır: bash dalga2-kos.sh <parca>   parca: yeni | eski | kahin | komsu1 | komsu2 | komsu3 | komsu4
set -u
A=/dev/shm/ana-snm8
E=/dev/shm/d2-eski
K=/tmp/claude-0/s/464153500745/scratchpad/d2/kanit
SAR=/root/destek-ortam/yuk-kilit.sh
mkdir -p "$K" /dev/shm/d2-tmp || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d2-tmp KANIT_DIR="$K"
cd "$A" || exit 1
YENI=$(git diff --name-only t252-snm8 HEAD -- 'test/*.test.mjs' | tr '\n' ' ')
kos() { # ad dizin komut...
  local ad=$1 dz=$2; shift 2
  for tz in ${TZLER:-UTC Europe/Istanbul}; do
    n=${tz//\//_}
    ( cd "$dz" && TZ=$tz "$SAR" timeout 1800 node "$A/tools/kanit.mjs" kos "$ad-$n" -- "$@" ) > "$K/$ad-$n.cikis" 2>&1
    echo "$ad-$n çıkış $?" >> "$K/ozet.txt"
  done
}
case "$1" in
  yeni) kos d2-yeni "$A" node --test $YENI ;;
  eski)
    [ -d "$E" ] || git worktree add --detach "$E" t252-snm8 || exit 1
    [ -e "$E/node_modules" ] || ln -s /home/user/ofis---y-netimi/node_modules "$E/node_modules" || exit 1
    mkdir -p "$E/test/fixtures/d4a14-v251-iade" && cp test/fixtures/d4a14-v251-iade/* "$E/test/fixtures/d4a14-v251-iade/" || exit 1
    for f in $YENI; do cp "$f" "$E/$f" || exit 1; done
    for f in $YENI; do b=$(basename "$f" .test.mjs); kos "d2-eski-$b" "$E" node --test "$f"; done ;;
  kahin) kos d2-kahin-cari "$A" npm run test:kahin-cari; kos d2-kahin-defter "$A" npm run test:kahin-defter ;;
  komsu*)
    L=$(ls test/devir*.test.mjs test/kilit*.test.mjs test/mutabakat-*.test.mjs test/guvenilirlik-221-*.test.mjs test/*kdv*.test.mjs \
        test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs 2>/dev/null | sort -u)
    i=${1#komsu}; P=$(echo "$L" | awk -v i="$i" 'NR % 4 == i % 4' | tr '\n' ' ')
    echo "$P" | tr ' ' '\n' > "$K/komsu$i-liste.txt"
    kos "d2-komsu$i" "$A" node --test $P ;;
  *) echo "parça?"; exit 2 ;;
esac
