#!/bin/bash
# P1f doğrulama 3: B4 komşuları (ders 10 / 60 — test/ taraması: kapalı kart, plan-closed, closeRemaining, K8 kodları, overpay, kart hareketi düzeltmesi; + mutabakat / güvenilirlik / şema kapısı / geri yükleme), İstanbul TZ, p1e-a ağacında
cd /root/destek-ortam/ana-yk/p1e-a || exit 1
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
L=$(tr '\n' ' ' < $O/b4-komsu-listesi.txt)
git rev-parse HEAD > $O/komsu-b4-head.txt
TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 6900 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/komsu-b4-IST.txt 2>&1
echo "exit=$?" >> $O/komsu-b4-IST.txt
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) |^exit=" $O/komsu-b4-IST.txt
grep -E "^not ok" $O/komsu-b4-IST.txt | head -40
