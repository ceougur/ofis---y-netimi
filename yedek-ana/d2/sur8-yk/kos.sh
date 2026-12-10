#!/bin/bash
# Ana oturum (10.12.2026): sur8'in birleşik düzeltme turuna önerdiği iki bulgunun YENİDEN ÜRETİMİ (ders 16) — s188 (KDV olgusu), s174a (K sonrası kilitsiz iade, devir planı).
# Ağaç: sur8 dal ucu 4075481ae (program kodu = t252-s7-d; sur8 yalnız test/bagimsiz değiştirdi). İki saat dilimi. Yük kilidi paylaşımlı (ders 52).
set -u
AG=/root/destek-ortam/ana-yk/sur8-yk
CK=/root/destek-ortam/ana-yk/sur8-yk-cikti
OZ=/root/destek-ortam/ana-yedek/yedek-ana/d2/sur8-yk/ozet.txt
cd "$AG" || exit 1
mkdir -p "$CK/tmp" || exit 1
echo "BAŞLADI $(date -u +%H:%M:%S) commit $(git rev-parse --short HEAD) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
for S in s188-b18-mahsuptan-sonra-degisen-ay s174a-b17-kilitsiz-iade-devirli; do
  for TZ in UTC Europe/Istanbul; do
    Z=${TZ//\//-}
    echo "== $S $TZ $(date -u +%H:%M:%S) yük $(cut -d' ' -f1 /proc/loadavg)" >> "$OZ"
    HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$CK/tmp bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz "$TZ" --cikti "$CK/$S-$Z" --veri "$CK/tmp/veri-$S-$Z" > "$CK/$S-$Z.log" 2>&1
    echo "çıkış $? — son satırlar:" >> "$OZ"
    tail -3 "$CK/$S-$Z.log" | cut -c1-700 >> "$OZ"
  done
done
echo "BİTTİ $(date -u +%H:%M:%S)" >> "$OZ"
cd /root/destek-ortam/ana-yedek && flock -w 300 /root/destek-ortam/yedek-git.lock sh -c 'git add yedek-ana/d2/sur8-yk/ozet.txt && git commit -q -m "yedek-ana: sur8 yeniden üretimi (s188, s174a) bitti" && git push -q origin HEAD:refs/heads/claude/ajan-252-ana'
