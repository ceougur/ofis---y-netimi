#!/bin/bash
# 10.12.2026 — 7. ADIM BİRLEŞİK SINAMA, BİRİM TESTLER (iş listesi A 7. adım; D BM-KTAIADE-R / BM-KTAPOS2-0).
#   Ağaç: /root/destek-ortam/ana-yk/s7 = t252-s7-a = t252-ktapos2-taban (çalışma dalı + KTB + KTA-2 (KTA-X + KTA-HAZIR tabanında) + KTA-POS) + KTA-IADE b3f69c1e5.
#   TAM npm test BİR KEZ (ders 41; UTC; 'test/**/*.test.mjs' üç parçaya bölünmüş, concurrency 1 = npm test ile aynı) +
#   KOMŞU listesi (ajanların komşu listelerinin birleşimi + bütün test/devir-* + mutabakat / güvenilirlik + beş tarayıcı; ders 10, 58, 60) Europe/Istanbul iki parça.
#   Her parça ≤ ~30 dk (TEST BÖLME); kanıt her parçadan sonra ana yedek dalına. Kilit beklemesi süreye sayılmaz.
#   KC-38 (test/bagimsiz/**) birleşince yalnız test/bagimsiz/**/*.test.mjs parçası yeniden koşulur.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7
KD=$D/kanit
W=/root/destek-ortam/ana-yk/s7
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB, failcnt $(cat $CG/memory.failcnt)"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7
OZ=$D/ozet-birim.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/s7 "yedek-ana: 7. adım birim sınaması 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' '); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 't252-s7-a^{commit}')" ] || { echo "s7 ağacı t252-s7-a değil" > "$OZ"; exit 1; }
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "s7 ağacı temiz değil" > "$OZ"; exit 1; }
[ -L "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI s7 $(git -C "$W" rev-parse --short=9 HEAD); yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" > "$OZ"
( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum-birim.txt"
N=$(wc -l < "$D/tum-birim.txt"); P=$(( (N + 2) / 3 ))
split -d -l "$P" "$D/tum-birim.txt" "$D/tum-p"
K=$(wc -l < "$D/komsu-liste.txt"); Q=$(( (K + 1) / 2 ))
split -d -l "$Q" "$D/komsu-liste.txt" "$D/komsu-p"
echo "$(date -u +%H:%M:%S) LİSTE: tüm birim $N dosya (3 parça × ≤$P), komşu $K dosya (2 parça × ≤$Q)" >> "$OZ"
yedekle "listeler"
exec 9>/root/destek-ortam/tam-npm-test.lock
flock -n 9 || { echo "$(date -u +%H:%M:%S) tam npm test kilidi DOLU — durdu" >> "$OZ"; yedekle "kilit dolu"; exit 1; }
for p in 00 01 02; do
  kos s7-tam-UTC-p$p UTC 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/tum-p$p")
done
for p in 00 01; do
  kos s7-komsu-IST-p$p Europe/Istanbul 2700 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/komsu-p$p")
done
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "birim sınaması bitti"
