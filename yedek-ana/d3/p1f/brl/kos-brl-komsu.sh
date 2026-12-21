#!/bin/bash
# 2.5.3 P1f birleşim ağacı — komşular İstanbul TZ (ders 10 / 22 / 60): B4 komşu listesi (kapalı kart, plan-closed, K8, mutabakat, güvenilirlik, şema kapısı, geri yükleme)
# ∪ P1f değişen alan listesi (kos-1c) ∪ göç 68'in okuyucuları (p1-goc68-253, p1-komsu-hucre-253) ∪ M44'ün testi (whatsapp-w7-bagla-248) — komsu-listesi.txt (180 dosya).
# Tam test UTC'de koşuyor; bu koşu aynı alanın öbür saat dilimi. Süre sınırı 6900 sn (2 saatlik arka plan sınırının altında).
Y=/root/destek-ortam/ana-yk/p1f-brl; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/brl
L=$(tr '\n' ' ' < $O/komsu-listesi.txt)
{ git -C $Y rev-parse HEAD; git -C $Y status -s; } > $O/komsu-head.txt
for f in $L; do [ -f "$Y/$f" ] || echo "YOK: $f"; done > $O/komsu-eksik.txt
(cd $Y && TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 6900 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/komsu-IST.txt 2>&1; echo "exit=$?" >> $O/komsu-IST.txt)
git -C $Y status -s > $O/komsu-sonra-status.txt
echo "eksik: $(wc -l < $O/komsu-eksik.txt)"
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) |^exit=" $O/komsu-IST.txt
grep -E "^not ok" $O/komsu-IST.txt | head -40
