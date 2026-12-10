#!/bin/bash
# 10.12.2026 13:5x — 7. ADIM komşu listesi Europe/Istanbul, TEK PARÇA (kullanım: bash kos-komsu.sh 00|01).
#   kos-birim.sh 13:47'de harness'in 2 saatlik arka plan sınırıyla KESİLDİ (komşu p00 yarıda; DERS 55 İHLALİ — zincirin toplam süresi
#   tam test 3 parça (19 + 44 + 28 dk) + komşu 2 parça ≈ 150 dk × 1,5 > 2 sa; tek işe konmamalıydı). Kesilen parça yeniden, her parça AYRI
#   arka plan işi (kendi sınırıyla; p01 p00'ın bildirimi gelince — ders 50). Kilit beklemesi en çok 3600 sn + test 2700 sn < 2 sa sınırı.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7
KD=$D/kanit
W=/root/destek-ortam/ana-yk/s7
p=$1
case "$p" in 00|01) ;; *) echo "parça 00 ya da 01"; exit 2;; esac
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB, failcnt $(cat $CG/memory.failcnt)"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7
OZ=$D/ozet-birim.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 't252-s7-a^{commit}')" ] || { echo "s7 ağacı t252-s7-a değil" >> "$OZ"; exit 1; }
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "s7 ağacı temiz değil" >> "$OZ"; exit 1; }
ad=s7-komsu-IST-p$p
echo "$(date -u +%H:%M:%S) BAŞLA (yeniden, tek parça) $ad (TZ=Europe/Istanbul) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
( cd "$W" && TZ=Europe/Istanbul KANIT_DIR="$KD" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2700 node "$ANA/tools/kanit.mjs" kos "$ad" -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$D/komsu-p$p") ) > "$D/$ad.out" 2>&1
r=$?
echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' '); $(grup)" >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7 && git commit -q -m "yedek-ana: 7. adım komşu $1 çıkış $2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "$ad" "$r" ) >> "$D/yedek.log" 2>&1
exit $r
