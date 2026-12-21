#!/bin/bash
# 2.5.3 P1f birleşim ağacı — TAM npm test (DÖNGÜ FRENİ (1)), UTC; tam test kilidi doluysa BEKLEMEZ (flock -n); ölçüm kilidinde paylaşılan (yuk-kilit.sh).
# Süre sınırı: önceki tam test ~84 dk × 1,5 ≈ 7100 sn (ders 55).
Y=/root/destek-ortam/ana-yk/p1f-brl; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/brl
{ git -C $Y rev-parse HEAD; git -C $Y status -s; } > $O/tam-head.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=UTC
date -u +%FT%TZ > $O/tam-zaman.txt
(cd $Y && flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 7100 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap "test/**/*.test.mjs" > $O/tam-UTC.txt 2>&1; echo "exit=$?" >> $O/tam-UTC.txt)
date -u +%FT%TZ >> $O/tam-zaman.txt
git -C $Y status -s > $O/tam-sonra-status.txt
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) |^exit=" $O/tam-UTC.txt
grep -E "^not ok" $O/tam-UTC.txt | head -40
