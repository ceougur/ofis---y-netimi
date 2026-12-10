#!/bin/bash
# 10.12.2026 — S7-B1 YENİDEN ÜRETİM (D BM-S7-B1; ders 6, 23, 38): 'party:accounts-at-lock' kırmızısı KTB'nin kendisinden mi, birleşim etkileşiminden mi?
#   Üç test dosyası × iki TZ × üç ağaç: KTB tabanı a95d08a5f (yeni denetim YOK), KTB ucu 171c5ccf7 (yeni denetim 45beeecd2), s7 (t252-s7-a).
#   Eski / yeni kopyalar ayrı worktree (ders 23), diskte; kanıt bu klasörde, ana yedek dalına.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7b1
B=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=$B/tmp-s7b1
mkdir -p "$TMPDIR" || exit 1
OZ=$D/ozet.txt
DOSYALAR="test/banka-210-onarim.test.mjs test/s127-tek-kez-250.test.mjs test/t3hiz-esdegerlik-250.test.mjs"
kur() { local ad=$1 rev=$2; [ -d "$B/$ad" ] || git -C "$ANA" worktree add --detach "$B/$ad" "$rev" >/dev/null 2>&1 || { echo "worktree $ad kurulamadı" >> "$OZ"; exit 1; }
  [ "$(git -C "$B/$ad" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 "$rev")" ] || { echo "$ad yanlış commit" >> "$OZ"; exit 1; }
  [ -e "$B/$ad/node_modules" ] || ln -s "$ANA/node_modules" "$B/$ad/node_modules" || exit 1; }
kur s7b1-taban a95d08a5f
kur s7b1-ktb 171c5ccf7
echo "$(date -u +%H:%M:%S) BAŞLADI yük $(cut -d' ' -f1-3 /proc/loadavg)" > "$OZ"
for agac in s7b1-taban s7b1-ktb s7; do for tz in UTC Europe/Istanbul; do
  ad="$agac-$(echo $tz | tr '/' '-')"
  ( cd "$B/$agac" && TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $DOSYALAR ) > "$D/$ad.tap" 2>&1
  r=$?
  echo "$(date -u +%H:%M:%S) $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.tap" | tr '\n' ' '); kodlar: $(grep -o "party:accounts-at-lock" "$D/$ad.tap" | sort | uniq -c | tr -s ' ')" >> "$OZ"
  grep -E '^not ok|^    not ok' "$D/$ad.tap" | cut -c1-160 | sed 's/^/    /' >> "$OZ"
done; done
echo "$(date -u +%H:%M:%S) BİTTİ" >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7b1 && git commit -q -m "yedek-ana: S7-B1 yeniden üretim" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) > "$D/yedek.log" 2>&1
