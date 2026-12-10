#!/bin/bash
# 10.12.2026 — s7-d (t252-s7-d = c319431b4) EK UÇTAN UCA: kos-s7d.sh e2e işinde ortam değişkeni verilmediği için 0 sn'de çıkış 2 ile düşen iki CI dışı senaryo (ders 8; ders 4: koşmadı = BAŞARISIZ / BELİRSİZ).
#   senaryo-d5-v251-devir-252 : D5_V251 = v2.5.1'in GERÇEK kodu (worktree /root/destek-ortam/ana-yk/v251-s7b1b = 2525b2f98 = v2.5.1).
#   senaryo-d5t2-devirsiz     : ESKI = 7. adım ÖNCESİ çalışma dalı ucu (t252-s7-oncesi = 476cae1d2; worktree /root/destek-ortam/ana-yk/s7d-eski-oncesi). BAŞ MİMAR KARARI: senaryonun
#                               özgün tabanı t252-d5t2-taban etiketi kayıtta yok; 7. adımın sorusu 'adımın parçaları devirsiz dosyada ekranı değiştirdi mi' → taban = adımdan önceki uç; her fark tek tek okunur (ders 6).
#   senaryo-d5t3-v251         : D5_V251 = aynı v2.5.1 kopyası; EKRAN_DIR ağaç dışında (tmp-s7d); UTC + İstanbul (e2e işinin İST listesinde de vardı).
#   d5-v251 ve d5t2 UTC; her biri ≤ 20 dk.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7d
KD=$D/kanit
W=/root/destek-ortam/ana-yk/s7c-ci
V251=/root/destek-ortam/ana-yk/v251-s7b1b
ESKI=/root/destek-ortam/ana-yk/s7d-eski-oncesi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7d
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet-e2e-ek.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/s7d "yedek-ana: 7. adım s7-d ek e2e 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "c319431b4" ] || { echo "s7-d ağacı t252-s7-d değil" >> "$OZ"; exit 1; }
[ "$(git -C "$V251" rev-parse --short=9 HEAD)" = "2525b2f98" ] || { echo "v2.5.1 kopyası değil" >> "$OZ"; exit 1; }
[ "$(git -C "$ESKI" rev-parse --short=9 HEAD)" = "476cae1d2" ] || { echo "s7-öncesi kopyası değil" >> "$OZ"; exit 1; }
for k in "$W" "$V251" "$ESKI"; do [ -z "$(git -C "$k" status --porcelain | grep -v node_modules)" ] || { echo "$k temiz değil" >> "$OZ"; exit 1; }; done
echo "$(date -u +%H:%M:%S) BAŞLADI ek e2e; yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}')" >> "$OZ"
kos() {
  local ad=$1; shift
  echo "$(date -u +%H:%M:%S) BAŞLA $ad yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$W" && TZ=UTC KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 env "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-220)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
kos s7d-e2e-senaryo-d5-v251-devir-252-UTC-ek D5_V251="$V251" node "$ANA/tools/kanit.mjs" kos s7d-e2e-senaryo-d5-v251-devir-252-UTC-ek -- node test/e2e/senaryo-d5-v251-devir-252.mjs
kos s7d-e2e-senaryo-d5t2-devirsiz-UTC-ek ESKI="$ESKI" CIKTI="$D/d5t2-devirsiz-fark.json" node "$ANA/tools/kanit.mjs" kos s7d-e2e-senaryo-d5t2-devirsiz-UTC-ek -- node test/e2e/senaryo-d5t2-devirsiz.mjs
for tz in UTC Europe/Istanbul; do t=${tz//\//_}; [ "$tz" = UTC ] || t=IST
  kosz() { local ad=$1; shift; echo "$(date -u +%H:%M:%S) BAŞLA $ad yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
    ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 env "$@" ) > "$D/$ad.out" 2>&1; local r=$?
    echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-220)" >> "$OZ"; yedekle "$ad çıkış $r"; }
  kosz s7d-e2e-senaryo-d5t3-v251-$t-ek D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-$t" node "$ANA/tools/kanit.mjs" kos s7d-e2e-senaryo-d5t3-v251-$t-ek -- node test/e2e/senaryo-d5t3-v251.mjs
done
echo "$(date -u +%H:%M:%S) ek e2e BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "ek e2e bitti"
