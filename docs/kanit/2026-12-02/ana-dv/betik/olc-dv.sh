#!/bin/bash
# 2.5.2 ana oturum — (c) DEVİR BİRLEŞİMİ HIZ KABUL ÖLÇÜMÜ (ders 47, 52, 53 (a)). Kod kökleri: taban = /dev/shm/sa-dv-g5taban (94aef13c — çalışma dalı, birleşimden önce), yeni = /dev/shm/sa-dv (37893ab8).
# Veri: temiz-100k'nın her koşuda TAZE kopyası (ders 15); sıra taban → yeni, iki tur. Ayrıca: kabul.sh (yazım + kart yolları) iki kökte; D4b tur 1'in devir kuru koşusu (yeni).
# Kilit: `flock -x -w 3600` (yük koşuları beklesin — ders 52); kilit alınınca 90 sn sabit dinlenme (yük ortalamasının sönmesi — bekleme DÖNGÜSÜ değil), sonra yük TEK KEZ okunur: > 2 ise ölçüm GEÇERSİZ, yapılmaz (ders 50, 52).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-dv
O=$D/olcum
VERI=$SP/ana-kabul/temiz-100k
mkdir -p "$O"
exec 9>"$SP/olcum.lock"
flock -x -w 3600 9 || { echo "$(date -u +%H:%M) kilit alınamadı (1 sa)" >> "$O/ADIMLAR.txt"; exit 1; }
sleep 90
yuk=$(cut -d' ' -f1 /proc/loadavg)
if ! awk -v y="$yuk" 'BEGIN{exit !(y <= 2.0)}'; then
  echo "$(date -u +%H:%M) yük $yuk > 2 — ölçüm GEÇERSİZ, yapılmadı (ders 52)" >> "$O/ADIMLAR.txt"; exit 2
fi
echo "$(date -u +%H:%M) ölçüm başladı · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
for tur in 1 2; do
  for v in taban yeni; do
    case $v in taban) R=/dev/shm/sa-dv-g5taban ;; yeni) R=/dev/shm/sa-dv ;; esac
    rm -rf "$O/veri" && cp -a "$VERI" "$O/veri" || exit 1
    HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 900 node --disable-warning=ExperimentalWarning "$D/olc-dv-252.mjs" "$R" "$O/veri" 5 > "$O/okuma-$v-$tur.txt" 2>&1
    echo "$(date -u +%H:%M) okuma $v tur $tur çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
  done
done
for v in taban yeni; do
  case $v in taban) R=/dev/shm/sa-dv-g5taban ;; yeni) R=/dev/shm/sa-dv ;; esac
  timeout -k 5 2400 bash $SP/ana-kabul/betik/kabul.sh "$R" "$O/kabul-$v.txt"
  echo "$(date -u +%H:%M) kabul.sh $v çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
done
rm -rf "$O/veri" && cp -a "$VERI" "$O/veri" || exit 1
( cd /dev/shm/sa-dv && HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/devir-d4b1-hiz-olcum.mjs "$O/veri/data" 2025-12-31 2026-10-10 > "$O/devir-kuru-kosu.txt" 2>&1 )
echo "$(date -u +%H:%M) devir kuru koşu çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
rm -rf "$O/veri"
echo "$(date -u +%H:%M) BITTI · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
