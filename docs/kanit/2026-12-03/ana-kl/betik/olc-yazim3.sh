#!/bin/bash
# 2.5.2 ana oturum — kilit birleşimi hız kabulü, YAZIM yolu TEMİZ ölçümü (3.): taze kopya, ısınmalı, 12 tekrar, sıra taban → yeni → taban → yeni.
# Özel kilit (ders 52) + 90 sn sabit dinlenme + yük TEK KEZ okunur (> 2 → GEÇERSİZ, yapılmaz).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3; O=$D/olcum; V=$O/y3veri
exec 9>"$SP/olcum.lock"
flock -x -w 3600 9 || { echo "$(date -u +%H:%M) yazım3 kilit alınamadı" >> "$O/ADIMLAR.txt"; exit 1; }
sleep 90
yuk=$(cut -d' ' -f1 /proc/loadavg)
if ! awk -v y="$yuk" 'BEGIN{exit !(y <= 2.0)}'; then echo "$(date -u +%H:%M) yazım3 yük $yuk > 2 — GEÇERSİZ, yapılmadı" >> "$O/ADIMLAR.txt"; exit 2; fi
echo "$(date -u +%H:%M) yazım3 başladı · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
for tur in 1 2; do for v in taban yeni; do
  case $v in taban) R=/dev/shm/kl-hiz-taban ;; yeni) R=/dev/shm/sa-kl ;; esac
  rm -rf "$V" && cp -a "$SP/ana-kabul/temiz-100k" "$V" || exit 1; sync
  ( cd $D && HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 900 node --disable-warning=ExperimentalWarning olc-yazim3.mjs "$R" "$V" 12 ) > "$O/yazim3-$v-$tur.txt" 2>&1
  echo "$(date -u +%H:%M) yazım3 $v tur $tur çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
done; done
rm -rf "$V"; echo "$(date -u +%H:%M) yazım3 BITTI · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
