#!/bin/bash
# 2.5.3 G1 adayı (t253-g1-aday) — komşular İstanbul TZ (ders 10 / 22 / 58 / 60): P1f birleşim ağacının komşu listesi (180) ∪ G1'in değişen alan taraması
# (komsu-tarama.txt: git grep — tahsilat sınırı / kart kalanı / iade ile kapanan / kilit kesimi / kalan eki / Kapatanlar / Nakit Akış / Vade Takip / takvim)
# ∪ mutabakat + güvenilirlik + şema kapısı + geri yükleme ∪ G1'in yeni ve değişen testleri ∪ kaynak tarayıcılar — komsu-listesi.txt (297 dosya).
# Tam test UTC'de koşuyor; bu koşu aynı alanın öbür saat dilimi. Süre sınırı 6900 sn (P1f komşusu 180 dosya 20 dk; 2 saatlik arka plan sınırının altında).
Y=/root/destek-ortam/ana-yk/g1-yeni; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1
L=$(tr '\n' ' ' < $O/komsu-listesi.txt)
{ git -C $Y rev-parse HEAD; git -C $Y status -s; } > $O/komsu-head.txt
for f in $L; do [ -f "$Y/$f" ] || echo "YOK: $f"; done > $O/komsu-eksik.txt
(cd $Y && TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 6900 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/komsu-IST.txt 2>&1; echo "exit=$?" >> $O/komsu-IST.txt)
git -C $Y status -s > $O/komsu-sonra-status.txt
echo "eksik: $(wc -l < $O/komsu-eksik.txt)"
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) |^exit=" $O/komsu-IST.txt
grep -E "^not ok" $O/komsu-IST.txt | head -40
