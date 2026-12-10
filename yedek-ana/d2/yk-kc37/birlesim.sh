#!/bin/bash
# KC-37 BİRLEŞİMİ (BM-KC37-YK) — çalışma dalına --no-ff; YAPIM-ASAMASI.json ve cari kos.mjs deneme 2'den (f7e917614) AYNEN
# (deneme 2 = 551378bc1 = 32a680465 + KC-37 ucu 294b2cc8c, üstüne etiket.py'nin yaptığı liste / paket adı değişikliği; iki TZ'de doğrulandı).
# Ana oturum, 10.12.2026. Koşmadan önce yedek dalına gönderildi. Çıkış: ozet-birlesim.txt
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/yk-kc37
O=$D/ozet-birlesim.txt
cd /home/user/ofis---y-netimi || exit 1
test -z "$(git status --porcelain)" || { echo "ağaç temiz değil" | tee -a $O; exit 1; }
B=$(git rev-parse --short HEAD)
F0=$(git diff --stat 32a680465 HEAD -- server client test tools package.json package-lock.json .github bulut packaging | tail -1)
test -z "$F0" || { echo "çalışma dalında 32a680465'ten beri kod farkı var: $F0" | tee -a $O; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLADI; taban $B" | tee -a $O
git merge --no-ff --no-commit 294b2cc8c >>$O 2>&1 || { echo "birleşim çakıştı" | tee -a $O; git merge --abort; exit 1; }
git show f7e917614:test/bagimsiz/cari/YAPIM-ASAMASI.json > test/bagimsiz/cari/YAPIM-ASAMASI.json || exit 1
git show f7e917614:test/bagimsiz/cari/kos.mjs > test/bagimsiz/cari/kos.mjs || exit 1
git add test/bagimsiz/cari/YAPIM-ASAMASI.json test/bagimsiz/cari/kos.mjs || exit 1
sha256sum test/bagimsiz/cari/YAPIM-ASAMASI.json test/bagimsiz/cari/kos.mjs | cut -c1-16 | tee -a $O
F=$(git diff --cached --stat f7e917614 -- server client test tools package.json package-lock.json .github bulut packaging | tail -1)
echo "deneme 2 ile kod / test / araç farkı: ${F:-YOK}" | tee -a $O
if [ -n "$F" ]; then echo "FARK VAR — birleşim geri alındı" | tee -a $O; git merge --abort; exit 1; fi
git commit -q -F - <<'EOF' || exit 1
2.5.2 birleşim: KC-37 kâhin bakımı (cari 37 + muhasebe 17 / K-D 5) + yapım aşaması listesi (d81 paketleri)

KC-37 ucu 294b2cc8c (--no-ff). Yapım aşaması listesi aynı commit'te yeniden üretildi (YAPIM AŞAMASI LİSTESİ KURALI):
eski listeyle fark yeni 9 / kapanan 0 / değeri değişen 0 (611 → 620); dokuzu da d81'de — sekizi 'KTA-2 — S-K4B3-2 = B
borç sırası (d81)', kart toplamı 'KC-38 — d81 kart gösterimi' paketine; elle verilmiş iki d64 etiketi korundu; iki yeni
paket adı cari kâhin sürücüsünün paket listesine eklendi. Sınanan deneme 2 (f7e917614) ile kod / test / araç farkı 0.
Yeniden koşu ve kanıt: iş listesi D BM-KC37-YK; betikler yedek dalı claude/ajan-252-ana yedek-ana/d2/yk-kc37.

Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
EOF
git tag t252-kc38-taban HEAD || exit 1
echo "$(date -u +%H:%M:%S) BİRLEŞİM $(git rev-parse --short HEAD) — etiket t252-kc38-taban" | tee -a $O
git diff --stat f7e917614 HEAD | tail -1 | tee -a $O
