#!/bin/bash
# 2.5.2 aday 3 — KC-40 birleşimi: koşucu eşlemesi + BİLİNEN kayıtlarıyla (fa56393e4) tam cari kâhin ↔ program, iki TZ, sırayla (ders 15 / 52: yük kilidi paylaşımlı).
# Beklenen: iki TZ çıkış 0; BİLİNEN DEĞİŞTİ / BİLİNEN KAPANDI 0; program kodu fef57a73a ile birebir (git diff boş denetlenir).
W=/root/destek-ortam/ana-yk/kc40-esle
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/kc40-esle
ANA=/home/user/ofis---y-netimi
OZ=$D/ozet-kahin-esle.txt
KD=$D/kanit
mkdir -p "$KD"
echo "$(date -u +%H:%M:%S) BAŞLADI kâhin-esle HEAD $(git -C $W rev-parse --short HEAD); program farkı fef57a73a..HEAD (test/bagimsiz dışı): $(git -C $W diff --name-only fef57a73a HEAD -- . ':!test/bagimsiz' | wc -l) dosya" >> "$OZ"
for tz in UTC Europe/Istanbul; do
  n=${tz/Europe\/Istanbul/IST}
  echo "$(date -u +%H:%M:%S) BAŞLA esle-kahin-cari-$n yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 3000 node "$ANA/tools/kanit.mjs" kos esle-kahin-cari-$n -- npm run test:kahin-cari ) > "$D/esle-kahin-cari-$n.out" 2>&1
  r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ esle-kahin-cari-$n çıkış $r; $(grep -E '^\[kanit\]' "$D/esle-kahin-cari-$n.out" | tail -1 | cut -c1-240); BİLİNEN DEĞİŞTİ $(grep -c 'BİLİNEN DEĞİŞTİ' "$D/esle-kahin-cari-$n.out"); BİLİNEN KAPANDI $(grep -c 'BİLİNEN KAPANDI' "$D/esle-kahin-cari-$n.out")" >> "$OZ"
  ( cd /root/destek-ortam/ana-yedek && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c "git add -A yedek-ana/d2/kc40-esle && git commit -q -m 'ana: kâhin-esle $n çıkış $r' && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep \$((2**i)); done" ) >> "$D/yedek.log" 2>&1
done
echo "$(date -u +%H:%M:%S) kâhin-esle BİTTİ" >> "$OZ"
