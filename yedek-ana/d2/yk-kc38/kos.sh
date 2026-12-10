#!/bin/bash
# 10.12.2026 — KC-38 (cari kâhini 38 + muhasebe kâhini 18 / K-D 6) ANA OTURUM YENİDEN KOŞUSU (D BM-KC38-R (4); ders 2, 7, 16, 23, 38):
#   YENİ (3b695420d): muhasebe test_model iki TZ; uret_beklenen --denetle; cari oz-test iki TZ; yeni mutantlar 441:453 (UTC).
#   ESKİ KIRMIZI (İstanbul — ajan yalnız UTC koştu): taban t252-kc38-taban modeli (model.py ESKİ) + YENİ testler / senaryolar (ders 51 karşılığı); nedenler okunur.
#   Kopyalar ayrı worktree, diskte; kanıt bu klasörde, ana yedek dalına.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kc38
B=/root/destek-ortam/ana-yk
YENI=3b695420d
OZ=$D/ozet.txt
kur() { local ad=$1 rev=$2; [ -d "$B/$ad" ] || git -C "$ANA" worktree add --detach "$B/$ad" "$rev" >/dev/null 2>&1 || { echo "worktree $ad kurulamadı" >> "$OZ"; exit 1; }
  [ "$(git -C "$B/$ad" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 "$rev")" ] || { echo "$ad yanlış commit" >> "$OZ"; exit 1; }; }
kos() { local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$B/$agac" && TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sinir" "$@" ) > "$D/$ad.txt" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) $ad çıkış $r; son: $(tail -4 "$D/$ad.txt" | tr '\n' ' ' | cut -c1-300)" >> "$OZ"; }
echo "$(date -u +%H:%M:%S) BAŞLADI yük $(cut -d' ' -f1-3 /proc/loadavg)" > "$OZ"
kur kc38yk $YENI
kos kc38yk muh-test-UTC UTC 1200 python3 -I -B test/bagimsiz/muhasebe/test_model.py
kos kc38yk muh-test-IST Europe/Istanbul 1200 python3 -I -B test/bagimsiz/muhasebe/test_model.py
kos kc38yk muh-denetle UTC 600 python3 -I -B test/bagimsiz/muhasebe/uret_beklenen.py --denetle
kos kc38yk cari-oz-UTC UTC 1200 python3 -I -B test/bagimsiz/cari/oz-test.py
kos kc38yk cari-oz-IST Europe/Istanbul 1200 python3 -I -B test/bagimsiz/cari/oz-test.py
( export MUTASYON_ARALIK=441:453 MUTASYON_PARALEL=2; kos kc38yk muh-mut-441-453-UTC UTC 2400 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py )
kur kc38yk-eski t252-kc38-taban
for f in test/bagimsiz/muhasebe/test_model.py test/bagimsiz/muhasebe/senaryolar_elle.py test/bagimsiz/cari/oz-test.py; do cp "$B/kc38yk/$f" "$B/kc38yk-eski/$f" || exit 1; done
cp -r "$B/kc38yk/test/bagimsiz/muhasebe/senaryolar/." "$B/kc38yk-eski/test/bagimsiz/muhasebe/senaryolar/" || exit 1
cp -r "$B/kc38yk/test/bagimsiz/cari/senaryolar/." "$B/kc38yk-eski/test/bagimsiz/cari/senaryolar/" || exit 1
echo "eski ağaç: model.py ESKİ ($(git -C "$B/kc38yk-eski" diff --stat -- test/bagimsiz/muhasebe/model.py test/bagimsiz/cari/model.py | tail -1)); değişen (yeni test / senaryo): $(git -C "$B/kc38yk-eski" status -s | wc -l) yol" >> "$OZ"
kos kc38yk-eski eski-muh-IST Europe/Istanbul 1200 python3 -I -B test/bagimsiz/muhasebe/test_model.py -k b18 -k B18 -k SSUR1_kilit -k s179
kos kc38yk-eski eski-cari-IST Europe/Istanbul 1200 python3 -I -B test/bagimsiz/cari/oz-test.py
echo "$(date -u +%H:%M:%S) BİTTİ" >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/yk-kc38 && git commit -q -m "yedek-ana: KC-38 ana oturum yeniden koşusu" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) > "$D/yedek.log" 2>&1
