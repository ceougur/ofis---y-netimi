#!/bin/bash
# MM-1 yeniden üretimi (ana oturum, 11.12.2026; ders 16): t252-b2 (04fa11d18) geçici kopyasında Devri Yenile -> oturumda geç Aralık alış faturası (mahsup geri alınmadan) -> Bitir.
# Beklenen (MS/UX raporu): Bitir ön denetimde durur ('Mahsuptan Sonra Değişen KDV Ayı Var'), iş 'stopped', ileti 'Verileriniz değişmedi' der, oturuma girilen fatura yeni oturumda YOK.
KOK=/root/destek-ortam/ana-yk/mm1-kok
TMPK=/root/destek-ortam/ana-yk/mm1-tmp
OUT=/root/destek-ortam/ana-yedek/yedek-ana/d2/b2/mm1-kanit
[ -e "$KOK" ] && { echo "KOK zaten var: $KOK"; exit 1; }
mkdir -p "$KOK" "$TMPK" "$OUT" || exit 1
git -C /root/destek-ortam/ana-yk/b2 archive 04fa11d18 server client test/fixtures test/helpers.mjs test/banka-210-ortak.mjs package.json | tar -x -C "$KOK" || exit 1
ln -s /home/user/ofis---y-netimi/node_modules "$KOK/node_modules" || exit 1
cp /root/destek-ortam/ana-yedek/yedek-ana/d2/b2/mm1-yeniden.test.mjs "$KOK/test/" || exit 1
cd "$KOK" || exit 1
for tz in Europe/Istanbul UTC; do
  ad=$(echo "$tz" | tr '/' '-')
  TZ=$tz TMPDIR=$TMPK HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 900 node --test --test-reporter=tap test/mm1-yeniden.test.mjs > "$OUT/mm1-$ad.tap" 2>&1
  echo "$tz cikis=$?" >> "$OUT/cikis.txt"
done
grep -h -E '^# (MM1|tests|pass|fail|cancelled)' "$OUT"/mm1-*.tap
cat "$OUT/cikis.txt"
