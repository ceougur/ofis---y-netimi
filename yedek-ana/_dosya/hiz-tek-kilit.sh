#!/bin/bash
# 2.5.2 ana oturum — BKT-2 HIZ (ders 52, 53 (a)) — "dinlenmeli kilit": 13:53 denemesinde 2. ölçüm özel kilidi 27 dk alamadı (ajanların paylaşılan
# kilitli koşuları her seferinde araya girdi). Bu sarıcı özel kilidi BİR KEZ ve BEKLEMEDEN (-n) alır, dört ölçümü (ABBA: taban yeni yeni taban)
# aynı kilit altında yapar; her ölçümün başında /proc/loadavg yazılır (1 dk yük > 2 → o ölçüm GEÇERSİZ). Kilit doluysa ya da yük > 2 ise hiç
# başlamaz (çıkış 7 / 8) — süreli işte bekleme yok (ders 50); ana oturum yük bildirimiyle yeniden başlatır.
# Kod: yeni = /dev/shm/sa-bkt2 (t252-bkt2-sinama1), taban = /dev/shm/bkt2-eski (t252-bkt2-taban seyrek). Veri: ana-kabul/temiz-100k'nın taze kopyası her ölçümde.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-bkt2
K=$D/kanit
AG=/dev/shm/sa-bkt2
ES=/dev/shm/bkt2-eski
[ -e $AG/server/app.mjs ] && [ -e $ES/server/app.mjs ] || { echo "$(date -u +%H:%M) H2: kopya yok" >> "$K/ADIMLAR.txt"; exit 5; }
mkdir -p /dev/shm/bkt2-tmp
exec 9>"$SP/olcum.lock"
# 23:3x: özel kilit GÖRÜNÜR biçimde beklenir (flock -x -w; kibar sarıcılar yol verir — ders 50: sıra flock ile); alınınca kilitli yükler durur, 90 sn dinlenme,
# yük > 2 ise 120 sn daha; yine > 2 ise kilit bırakılır, ölçülmez (çıkış 8).
echo "$(date -u +%H:%M) H2: özel kilit bekleniyor (en çok ${BEKLE:-2400} sn) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
flock -x -w ${BEKLE:-2400} 9 || { echo "$(date -u +%H:%M) H2: özel kilit ${BEKLE:-2400} sn içinde alınamadı — BAŞLAMADI" >> "$K/ADIMLAR.txt"; exit 7; }
echo "$(date -u +%H:%M) H2: özel kilit alındı · yük $(cut -d' ' -f1-3 /proc/loadavg) — 90 sn dinlenme" >> "$K/ADIMLAR.txt"
sleep 90
awk '{exit !($1 <= 2.0)}' /proc/loadavg || sleep 120
awk '{exit !($1 <= 2.0)}' /proc/loadavg || { echo "$(date -u +%H:%M) H2: kilit altında yük $(cut -d' ' -f1-3 /proc/loadavg) > 2 — ÖLÇÜLMEDİ" >> "$K/ADIMLAR.txt"; exit 8; }
echo "$(date -u +%H:%M) H2 başladı (özel kilit tek sefer) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
n=0
for yan in taban yeni yeni taban; do
  n=$((n + 1)); if [ $yan = taban ]; then R=$ES; else R=$AG; fi
  KOPYA=/dev/shm/bkt2-hiz-veri-$n
  rm -rf "$KOPYA" && cp -a "$SP/ana-kabul/temiz-100k" "$KOPYA" || { echo "$(date -u +%H:%M) H2: hız kopyası kurulamadı" >> "$K/ADIMLAR.txt"; exit 6; }
  echo "$(date -u +%H:%M) H2 hız $n $yan başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  ( cd /tmp && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/bkt2-tmp timeout -k 5 900 node "$D/olc-bkt2.mjs" "$R" "$KOPYA" 5 > "$K/hiz2-$n-$yan.out" 2>&1 )
  rc=$?; echo "$(date -u +%H:%M) H2 hız $n $yan çıkış $rc · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  rm -rf "$KOPYA"
  [ $n -lt 4 ] && sleep 60
done
echo "$(date -u +%H:%M) H2 BITTI" >> "$K/ADIMLAR.txt"
