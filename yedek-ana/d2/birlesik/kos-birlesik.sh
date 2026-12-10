#!/bin/bash
# 10.12.2026 — BİRLEŞİK AĞAÇ (son aday tabanı; iş listesi D BM-BIRLESIK-AGAC; S-BITIS-1 = A — BM-SORU-28 (a)) ANA OTURUM AĞIR KAPISI.
#   Ağaç B = /root/destek-ortam/ana-yk/birlesik — t252-s7-d (c319431b4) + sur8 (4075481ae) + K (07f78882f) + D (8ac7a85e6) + çalışma dalı belgeleri (cb612e6b0) = 7244baf60.
#   KC-39 (yalnız test/bagimsiz/cari/**, test/bagimsiz/muhasebe/** ve belge değiştiriyor — git diff ile denetlendi) ve yapım listesi ayrı ağaçta B2'de
#   (B + KC-39 birleşimi, aynı commit'te --yapim-asamasi-yaz): B'deki koşular sürerken dosyaları değişmesin diye. BAŞ MİMAR KARARI: program kodu B = B2 →
#   tam test / komşu B'de; kâhin / sürücü / test/bagimsiz'i okuyan dört test B2'de (iki TZ); kod sınananla birebir diff'i B..B2 = yalnız o yollar.
#   İşler (her biri AYRI arka plan işi, her biri < 2 saat — ders 50 / 55; sıradaki öncekinin bildirimi gelince başlar):
#     tam-1 / tam-2  : TAM npm test BİR KEZ (ders 41), UTC, 'test/**/*.test.mjs' beş parça (1: p00–p02, 2: p03–p04)
#     komsu-1 / -2   : KOMŞU Europe/Istanbul (ders 10, 58, 60): s7-d komşu listesi + D'nin komşu listesi (birlesik-d-10) + K'nin kta2-* / kilit4b* ailesi;
#                      artık olmayan dosya (K'nin sildiği test/devir-ktb-kilit-cari) listeden düşer ve yazılır; dört parça (1: p00–p01, 2: p02–p03).
#                      K × D ETKİLEŞİMİ (BM-BIRLESIK-K-R (c)): D'nin iade + KTA-IADE testleri birleşik ağaçta UTC'de tam testte, İstanbul'da komşuda.
#   Her parça ≤ ~30 dk (TEST BÖLME; sınır 2700 sn — s7-d'de parçalar 10–25 dk); kanıt her parçadan sonra ana yedek dalına. Kilit beklemesi süreye sayılmaz.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/birlesik
KD=$D/kanit
W=/root/destek-ortam/ana-yk/birlesik
BEKLENEN=7244baf60
IS=${1:?iş adı: tam-1 | tam-2 | komsu-1 | komsu-2}
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { [ -r "$CG/memory.usage_in_bytes" ] && echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-birlesik
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet-$IS.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/birlesik "yedek-ana: birleşik ağaç ağır kapı 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' '); $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-200); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$BEKLENEN" ] || { echo "birleşik ağaç $BEKLENEN değil" >> "$OZ"; exit 1; }
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "birleşik ağaç temiz değil" >> "$OZ"; exit 1; }
[ -L "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI $IS birleşik $(git -C "$W" rev-parse --short=9 HEAD); yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" >> "$OZ"
if [ ! -f "$D/tum-p00" ]; then
  ( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum-birim.txt"
  N=$(wc -l < "$D/tum-birim.txt"); P=$(( (N + 4) / 5 ))
  split -d -l "$P" "$D/tum-birim.txt" "$D/tum-p"
  { cat "$Y/yedek-ana/d2/s7d/komsu-liste.txt"
    grep -E '^test/.*\.mjs$' "$W/docs/kanit/2026-12-10/birlesik-d-10/komsu-liste.txt"
    ( cd "$W" && ls test/kta2-*.test.mjs test/kilit4b*.test.mjs )
  } | LC_ALL=C sort -u > "$D/komsu-aday.txt"
  : > "$D/komsu-liste.txt"
  while read -r f; do if [ -f "$W/$f" ]; then echo "$f" >> "$D/komsu-liste.txt"; else echo "$(date -u +%H:%M:%S) KOMŞU DOSYASI YOK (listeden düştü): $f" >> "$OZ"; fi; done < "$D/komsu-aday.txt"
  K=$(wc -l < "$D/komsu-liste.txt"); Q=$(( (K + 3) / 4 ))
  split -d -l "$Q" "$D/komsu-liste.txt" "$D/komsu-p"
  echo "$(date -u +%H:%M:%S) LİSTE: tüm birim $N dosya (5 parça × ≤$P), komşu $K dosya (4 parça × ≤$Q)" >> "$OZ"
  yedekle "listeler"
fi
case $IS in
  tam-1|tam-2)
    exec 9>/root/destek-ortam/tam-npm-test.lock
    flock -n 9 || { echo "$(date -u +%H:%M:%S) tam npm test kilidi DOLU — durdu" >> "$OZ"; yedekle "kilit dolu"; exit 1; }
    case $IS in tam-1) PS="00 01 02";; tam-2) PS="03 04";; esac
    for p in $PS; do kos birlesik-tam-UTC-p$p UTC 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/tum-p$p"); done ;;
  komsu-1|komsu-2)
    case $IS in komsu-1) PS="00 01";; komsu-2) PS="02 03";; esac
    for p in $PS; do kos birlesik-komsu-IST-p$p Europe/Istanbul 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/komsu-p$p"); done ;;
  *) echo "bilinmeyen iş $IS" >> "$OZ"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) $IS BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "$IS bitti"
