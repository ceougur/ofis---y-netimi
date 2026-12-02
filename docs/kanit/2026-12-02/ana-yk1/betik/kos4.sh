#!/bin/bash
# 2.5.2 ana oturum — YAPIM AŞAMASI LİSTESİNİN YENİDEN ÜRETİMİ (sınama ağacı /dev/shm/sa252 = 62f4d078 + t251-kc34 + t251-kd3).
# Kural (CLAUDE.md YAPIM AŞAMASI LİSTESİ KURALI): her kâhin bakımı birleşiminde liste yeniden üretilir, eski listeyle farkı dökülür, her yeni kayıt paketine ayrılır, 'AYRIŞTIRILMADI' bırakılmaz.
# Kâhin ↔ program iki TZ'de (kos3) 70 kırmızının HEPSİ 'YAPIM AŞAMASI KAPANDI — listeden silin' idi (yeni fark 0) → üretim kapananları düşürür.
# Süre: kâhin-cari ~9–10 dk (TEST BÖLME: tek adım < 30 dk; sınır 1800 sn ≥ 1,5 × ölçülen). Yük koşusu: dışarıdan `flock -s olcum.lock`.
SA=/dev/shm/sa252
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
cd "$SA" || exit 1
cp test/bagimsiz/cari/YAPIM-ASAMASI.json "$K/yapim-eski.json" || exit 1
TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1800 node /home/user/ofis---y-netimi/tools/kanit.mjs kos yk1-yapim-yaz-UTC -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz --mutasyonsuz > "$K/yk1-yapim-yaz-UTC.konsol" 2>&1
echo "yk1-yapim-yaz-UTC çıkış $?" >> "$K/ADIMLAR4.txt"
cp test/bagimsiz/cari/YAPIM-ASAMASI.json "$K/yapim-yeni.json"
echo BITTI >> "$K/ADIMLAR4.txt"
