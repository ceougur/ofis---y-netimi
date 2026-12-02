#!/bin/bash
# 2.5.2 ana oturum — KDV-7 + tur 2 HIZ KABUL ÖLÇÜMÜ (ders 47, 52, 53 (a)): değişen okuma yolu KDV Özeti (vatView) — yıllık, Bu Yıl, Tüm Zamanlar, tek ay (Eylül, Ağustos) + KDV Mahsup ön izlemesi.
# Kod kökleri: taban = /dev/shm/sa-kdv-t1t (t252-kdv7-taban 9f560d9f), KDV-7 ucu = /dev/shm/sa-kdv-t2t (ca796460), birleşik = /dev/shm/sa-kdv (çalışma dalı + KDV-7 + tur 2).
# Veri: temiz-100k'nın her koşuda TAZE kopyası (aynı kaynak — ders 15); sıra taban → KDV-7 → birleşik, iki tur (sürüklenmeye karşı).
# Kilit: ölçüm `flock -x` (yük koşuları beklesin — ders 52); kilit alınınca yük TEK KEZ okunur: > 2 ise ölçüm GEÇERSİZ, yapılmaz (bekleme döngüsü YOK — ders 50).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kdv
O=$D/olcum
VERI=$SP/ana-kabul/temiz-100k
mkdir -p "$O"
exec 9>"$SP/olcum.lock"
flock -x -w 3600 9 || { echo "$(date -u +%H:%M) kilit alınamadı" >> "$O/ADIMLAR.txt"; exit 1; }
yuk=$(cut -d' ' -f1 /proc/loadavg)
if ! awk -v y="$yuk" 'BEGIN{exit !(y <= 2.0)}'; then
  echo "$(date -u +%H:%M) yük $yuk > 2 — ölçüm GEÇERSİZ, yapılmadı (ders 52)" >> "$O/ADIMLAR.txt"; exit 2
fi
echo "$(date -u +%H:%M) ölçüm başladı · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
for tur in 1 2; do
  for v in taban kdv7 birlesik; do
    case $v in taban) R=/dev/shm/sa-kdv-t1t ;; kdv7) R=/dev/shm/sa-kdv-t2t ;; birlesik) R=/dev/shm/sa-kdv ;; esac
    rm -rf "$O/veri" && cp -a "$VERI" "$O/veri" || exit 1
    HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 900 node --disable-warning=ExperimentalWarning "$D/olc-kdv-252.mjs" "$R" "$O/veri" 5 > "$O/$v-$tur.txt" 2>&1
    rc=$?
    echo "$(date -u +%H:%M) $v tur $tur çıkış $rc · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
  done
done
rm -rf "$O/veri"
echo "$(date -u +%H:%M) BITTI · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
