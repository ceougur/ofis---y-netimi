#!/bin/bash
# P1 ailesi kapısı (t253-p1d-b) ikinci kısım: devir + kilit komşuları Europe/Istanbul (ders 10 / 60); şema kapısı e2e (ödeme alanına yeni kayıt — ders 10); kâhin defter iki TZ
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1-kapi
oz() { echo "$(date -u +%H:%M:%S) $1 çıkış $2 · $(grep -E '^# (tests|pass|fail|cancelled|skipped)' $3 | tr '\n' ' ')$(grep -m1 -E '^ÖZET' $3 | cut -c1-160)" >> $O/ozet.txt; }
cd /root/destek-ortam/ana-yk/p1d || exit 1
TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/ana-yk/p1d-tmp bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(git ls-files 'test/devir*.test.mjs' 'test/*kilit*.test.mjs' 'test/mutabakat*.test.mjs' 'test/guvenilirlik*.test.mjs') > $O/komsu-IST.out 2>&1; oz "komşu devir+kilit+mutabakat+güvenilirlik IST" $? $O/komsu-IST.out
TZ=UTC TMPDIR=/root/destek-ortam/ana-yk/p1d-tmp bash /root/destek-ortam/yuk-kilit.sh node test/e2e/sema-kapisi-bs7.mjs > $O/sema-e2e.out 2>&1; oz "şema kapısı e2e" $? $O/sema-e2e.out
for tz in UTC Europe/Istanbul; do
  TZ=$tz bash /root/destek-ortam/yuk-kilit.sh npm run test:kahin-defter > $O/kahin-defter-${tz//\//-}.out 2>&1; oz "kâhin defter $tz" $? $O/kahin-defter-${tz//\//-}.out
done
echo BITTI >> $O/ozet.txt
