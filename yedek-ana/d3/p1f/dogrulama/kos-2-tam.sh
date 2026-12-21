#!/bin/bash
# P1f doğrulama 2: TAM npm test (DÖNGÜ FRENİ (1)), UTC, p1e-a ağacında; kilit doluysa BEKLEMEZ (flock -n)
cd /root/destek-ortam/ana-yk/p1e-a || exit 1
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
git rev-parse HEAD > $O/tam-head.txt
git status -s > $O/tam-status.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=UTC
date -u +%FT%TZ > $O/tam-basla.txt
flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 7100 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap "test/**/*.test.mjs" > $O/tam-UTC.txt 2>&1
echo "exit=$?" >> $O/tam-UTC.txt
date -u +%FT%TZ >> $O/tam-basla.txt
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) |^exit=" $O/tam-UTC.txt
grep -E "^not ok" $O/tam-UTC.txt | head -40
