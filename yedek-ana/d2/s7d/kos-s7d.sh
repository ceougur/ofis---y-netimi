#!/bin/bash
# 10.12.2026 — 7. ADIM SON AĞAÇ t252-s7-d (c319431b4) ANA OTURUM SINAMASI (iş listesi A 7. adım; D BM-S7D).
#   İş (her biri AYRI arka plan işi, her biri < 2 saat — ders 50 / 55; sıradaki öncekinin bildirimi gelince başlar):
#     e2e      : 7. adımın değişen alanının uçtan uca senaryoları UTC (30) + İstanbul (7) — beş yeni KTA / KTB senaryosu, devir / kilit / KDV / rapor ve CI dışı
#                devir senaryoları (d5-*, d5t2-devirsiz, d5t3-v251, ui-ux-217, senaryo-217 — ders 8); her senaryo kendi parçası (≤ 20 dk).
#     tam-1/2  : TAM npm test BİR KEZ (ders 41 — KTA-POS2'nin göçü 67 + G1 + KC-38 s7-a'nın tam testinden SONRA girdi), UTC, 'test/**/*.test.mjs' beş parça (1: p00–p02, 2: p03–p04).
#     komsu-1/2: KOMŞU listesi Europe/Istanbul (s7-a listesi + KTA-POS2 / G1 dosyaları + ZIP testi; ders 10, 58, 60) dört parça (1: p00–p01, 2: p02–p03);
#                ölçüm verisi hazırlama betiği test/b2-249/ek-hazirla.mjs (test DEĞİL — s7-a'da argümansız koşup düştü) ve test/devir-d3-gercek-veri.mjs (argümanla d3.sh'de) ÇIKARILDI.
#   Her parça ≤ ~30 dk (TEST BÖLME); kanıt her parçadan sonra ana yedek dalına. Kilit beklemesi süreye sayılmaz.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7d
KD=$D/kanit
W=/root/destek-ortam/ana-yk/s7c-ci
IS=${1:?iş adı: e2e | tam-1 | tam-1b | tam-2 | komsu-1 | komsu-2}
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { [ -r "$CG/memory.usage_in_bytes" ] && echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7d
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet-$IS.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/s7d "yedek-ana: 7. adım s7-d sınaması 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' '); $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-200); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "c319431b4" ] || { echo "s7-d ağacı t252-s7-d değil" >> "$OZ"; exit 1; }
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "s7-d ağacı temiz değil" >> "$OZ"; exit 1; }
[ -L "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI $IS s7-d $(git -C "$W" rev-parse --short=9 HEAD); yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" >> "$OZ"
if [ ! -f "$D/tum-p00" ]; then
  ( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum-birim.txt"
  N=$(wc -l < "$D/tum-birim.txt"); P=$(( (N + 4) / 5 ))
  split -d -l "$P" "$D/tum-birim.txt" "$D/tum-p"
  { grep -v -x -e 'test/b2-249/ek-hazirla.mjs' -e 'test/devir-d3-gercek-veri.mjs' "$Y/yedek-ana/d2/s7/komsu-liste.txt"
    printf '%s\n' test/banka-210-goc.test.mjs test/banka-210-onarim.test.mjs test/banka-210-post-statik.test.mjs test/devir-d4a1-goc.test.mjs test/devir-d4a13-o1.test.mjs \
      test/devir-d4a2-goc.test.mjs test/devir-d4a6-v251-zincir.test.mjs test/devir-d4c3-v251.test.mjs test/devir-kta-is9-mahsup.test.mjs test/devir-kta-x-pos.test.mjs \
      test/devir-ktaiade-a-acik.test.mjs test/devir-ktaiade-b-alis.test.mjs test/devir-ktaiade-b-iade.test.mjs test/devir-ktaiade-b-v251.test.mjs test/devir-ktaiade-b-yenile.test.mjs \
      test/devir-ktaiade-c-iade-kalemi.test.mjs test/devir-ktapos.test.mjs test/devir-ktapos2-goc.test.mjs test/devir-ktapos2.test.mjs test/donmus-defter-250.test.mjs \
      test/donmus-defter-yasam-250.test.mjs test/kta2-g1-252.test.mjs test/kural-farki-kapi-disi-250.test.mjs test/s127-tek-kez-250.test.mjs test/t3hiz-esdegerlik-250.test.mjs test/zip.test.mjs
  } | LC_ALL=C sort -u > "$D/komsu-liste.txt"
  while read -r f; do [ -f "$W/$f" ] || echo "KOMŞU DOSYASI YOK: $f" >> "$OZ"; done < "$D/komsu-liste.txt"
  K=$(wc -l < "$D/komsu-liste.txt"); Q=$(( (K + 3) / 4 ))
  split -d -l "$Q" "$D/komsu-liste.txt" "$D/komsu-p"
  echo "$(date -u +%H:%M:%S) LİSTE: tüm birim $N dosya (5 parça × ≤$P), komşu $K dosya (4 parça × ≤$Q)" >> "$OZ"
  yedekle "listeler"
fi
case $IS in
  e2e)
    for e in senaryo-kta-x-pos-devir-252 senaryo-kta2-ileti-252 senaryo-ktaiade-iade-devir-252 senaryo-ktapos-devir-252 senaryo-ktb-sirayla-mahsup-252 senaryo-d5-devir-252 \
             senaryo-d5-devirsiz-dom-252 senaryo-d5-v251-devir-252 senaryo-d5t2-devirsiz senaryo-d5t3-001 senaryo-d5t3-b5 senaryo-d5t3-bekleme senaryo-d5t3-v251 senaryo-kilit4a-252 \
             senaryo-kilit4b1-252 senaryo-kilit4b2-252 senaryo-kilit4b3-252 senaryo-kilit3-takvim-252 senaryo-d4a11-rapor-merkezi-252 senaryo-kdv-kayitsiz-atlama-252 \
             senaryo-grup-raporu-252 senaryo-fatura-243 senaryo-defter-243 senaryo-ebelge-243 senaryo-cari-243 senaryo-banka-rapor-243 ui-ux-217 senaryo-217 uiux-a-243 uiux-b-243; do
      kos s7d-e2e-$e-UTC UTC 1200 node test/e2e/$e.mjs
    done
    for e in senaryo-kta-x-pos-devir-252 senaryo-kta2-ileti-252 senaryo-ktaiade-iade-devir-252 senaryo-ktapos-devir-252 senaryo-ktb-sirayla-mahsup-252 senaryo-d5-devir-252 senaryo-d5t3-v251; do
      kos s7d-e2e-$e-IST Europe/Istanbul 1200 node test/e2e/$e.mjs
    done ;;
  tam-1|tam-1b|tam-2)
    exec 9>/root/destek-ortam/tam-npm-test.lock
    flock -n 9 || { echo "$(date -u +%H:%M:%S) tam npm test kilidi DOLU — durdu" >> "$OZ"; yedekle "kilit dolu"; exit 1; }
    case $IS in tam-1) PS="00 01 02";; tam-1b) PS="01 02";; tam-2) PS="03 04";; esac  # tam-1b: 10.12 ~17:00 kopmasında yarım kalan p01 + p02 (p00 bitmişti — D BM-KOPMA-1012)
    for p in $PS; do kos s7d-tam-UTC-p$p UTC 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/tum-p$p"); done ;;
  komsu-1|komsu-2)
    case $IS in komsu-1) PS="00 01";; komsu-2) PS="02 03";; esac
    for p in $PS; do kos s7d-komsu-IST-p$p Europe/Istanbul 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/komsu-p$p"); done ;;
  *) echo "bilinmeyen iş $IS" >> "$OZ"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) $IS BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "$IS bitti"
