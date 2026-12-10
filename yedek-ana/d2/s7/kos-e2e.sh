#!/bin/bash
# 10.12.2026 — 7. ADIM BİRLEŞİK SINAMA, UÇTAN UCA (iş listesi A 7. adım; D BM-KTAIADE-R / BM-KTAPOS2-0).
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
OZ=$D/ozet-e2e.txt
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/s7 "yedek-ana: 7. adım e2e sınaması 10.12 — $1" ) >> "$D/yedek.log" 2>&1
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
[ -L "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI s7 e2e $(git -C "$W" rev-parse --short=9 HEAD); yük $(cat /proc/loadavg); $(grup)" > "$OZ"
for e in senaryo-kta-x-pos-devir-252 senaryo-kta2-ileti-252 senaryo-ktaiade-iade-devir-252 senaryo-ktapos-devir-252 senaryo-ktb-sirayla-mahsup-252 senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252 senaryo-d5-v251-devir-252 senaryo-d5t2-devirsiz senaryo-kilit4a-252 senaryo-kilit4b1-252 senaryo-kilit4b2-252 senaryo-kilit4b3-252 senaryo-kilit3-takvim-252 senaryo-d4a11-rapor-merkezi-252 senaryo-kdv-kayitsiz-atlama-252 senaryo-grup-raporu-252 senaryo-fatura-243 senaryo-defter-243 senaryo-ebelge-243 senaryo-cari-243 senaryo-banka-rapor-243 ui-ux-217 senaryo-217 uiux-a-243 uiux-b-243; do
  kos s7-e2e-$e-UTC UTC 1200 node test/e2e/$e.mjs
done
for e in senaryo-kta-x-pos-devir-252 senaryo-kta2-ileti-252 senaryo-ktaiade-iade-devir-252 senaryo-ktapos-devir-252 senaryo-ktb-sirayla-mahsup-252 senaryo-d5-devir-252; do
  kos s7-e2e-$e-IST Europe/Istanbul 1200 node test/e2e/$e.mjs
done
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "e2e sınaması bitti"
