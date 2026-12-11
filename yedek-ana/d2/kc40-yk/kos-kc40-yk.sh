#!/bin/bash
# 11.12.2026 — KC-40 (cari kâhini bakımı 40) ANA OTURUM YENİDEN KOŞUSU (AKIŞ; ders 7 / 16): ajanın raporundaki komutlar, iki TZ, ajanın ağacında DEĞİL ayrı
# git worktree'de (yeni = /root/destek-ortam/ana-yk/aday3k = fef57a73a; eski kâhin = /root/destek-ortam/ana-yk/aday3 = f7beac70c — KC-40'ın tabanı; ders 23 / 54).
# ÖNCEDEN YAZILAN BEKLENEN (ajan raporundan, ders 16 — ana oturum kendisi doğrular):
#   öz test / tam mutasyon: UTC 20923/20923 çıkış 0; İstanbul aynı sayı, çıkış 0, 'YAKALANMADI' satırı 0
#   yeni mutant 459–469: 11/11 yakalandı (iki TZ)
#   eski kâhin kırmızısı: yeni ve değişen 27 senaryo 27/27 kırmızı (iki TZ; nedenler: C13.4 (11) / Y35-13 (b)(c) SUS'u, Ç7b susması, yeni kart anahtarları)
#   G3: 338 koşu, 7 farklı, beklenmeyen 0 (iki TZ aynı)
#   rastgele k40 §15: 1764/1764 (iki TZ)
# Kullanım: bash kos-kc40-yk.sh  (yük sarıcısı; her adım kendi süre sınırıyla; çıktı + kanıt bu klasöre, her adımdan sonra ana yedek dalına)
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/kc40-yk
YENI=/root/destek-ortam/ana-yk/aday3k
ESKI=/root/destek-ortam/ana-yk/aday3
ANA=/home/user/ofis---y-netimi
OZ=$D/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/ana-yk/tmp-kc40-yk
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
[ "$(git -C "$YENI" rev-parse --short=9 HEAD)" = fef57a73a ] || { echo "yeni ağaç fef57a73a değil — DUR" >> "$OZ"; exit 1; }
[ "$(git -C "$ESKI" rev-parse --short=9 HEAD)" = f7beac70c ] || { echo "eski ağaç f7beac70c değil — DUR" >> "$OZ"; exit 1; }
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/kc40-yk && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "yedek-ana: KC-40 yeniden kosu — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$YENI" && TZ=$tz KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-240)" >> "$OZ"
  grep -E 'YAKALANMADI|yakaland|kırmızı|farklı|beklenmeyen|[0-9]+ */ *[0-9]+' "$D/$ad.out" | tail -6 | cut -c1-260 | sed 's/^/    /' >> "$OZ"
  yedekle "$ad çıkış $r"
}
for tz in UTC Europe/Istanbul; do
  n=${tz/Europe\/Istanbul/IST}
  kos kc40yk-yeni-mutant-$n "$tz" 600 python3 -I -B docs/kanit/2026-12-11/kc40-arac/yeni-mutant.py test/bagimsiz/cari
  kos kc40yk-eski-kirmizi-$n "$tz" 600 bash -c 'python3 -I -B docs/kanit/2026-12-11/kc40-arac/kirmizi.py "$0"/test/bagimsiz/cari test/bagimsiz/cari/senaryolar/k40-*.json test/bagimsiz/cari/senaryolar/d71-*.json test/bagimsiz/cari/senaryolar/d80-*.json test/bagimsiz/cari/senaryolar/d82-*.json' "$ESKI"
  kos kc40yk-g3-$n "$tz" 900 python3 -I -B docs/kanit/2026-12-11/kc40-arac/g3.py "$ESKI/test/bagimsiz/cari" test/bagimsiz/cari
  kos kc40yk-rastgele-$n "$tz" 600 python3 -I -B docs/kanit/2026-12-11/kc40-arac/bolum15.py test/bagimsiz/cari
  kos kc40yk-oz-test-$n "$tz" 1500 python3 -I -B test/bagimsiz/cari/oz-test.py
done
for k in "$YENI" "$ESKI"; do [ -z "$(git -C "$k" status --porcelain | grep -v node_modules)" ] || echo "$(date -u +%H:%M:%S) KOŞUDAN SONRA TEMİZ DEĞİL: $k" >> "$OZ"; done
echo "$(date -u +%H:%M:%S) BİTTİ hepsi; yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
yedekle "bitti"
