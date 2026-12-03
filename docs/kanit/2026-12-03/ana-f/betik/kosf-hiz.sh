#!/bin/bash
# 2.5.2 ana oturum — BİRLEŞİM (f) HIZ KABUL ÖLÇÜMÜ (ders 47, 52, 53 (a): DEĞİŞEN her yol, önce / sonra aynı veri kopyasıyla). ÖNCE = /dev/shm/sa-kl (kodu çalışma dalı 7ca05f6c ile
# birebir — docs dışı fark 0), SONRA = /dev/shm/sa-f (t252-f-sinama1). Hepsi TEK özel kilit (flock -x) altında; kilit alınınca 90 sn dinlenme, yük > 2 ise TEK seferlik 120 sn daha
# (döngü yok — ders 50); her satırın başında yük yazılır, başta yük > 2 olan satır GEÇERSİZ sayılır. Veri: ana oturumun temiz 100 bin verisi (OKUNUR, yazılmaz) ve Mİ-2'nin gruplu
# hazır verisi — her koşu TAZE kopya (/dev/shm). Ölçüm verisinin parolası ortamdan (temiz 100 bin verisinin ölçüm betiğinden — olc-kart.mjs — okunur; dosyaya / depoya yazılmaz; 03.12 02:45 düzeltme: önce yanlışlıkla yürüyüş betiğinin taze-veri parolası okunuyordu, koşmadan yakalandı).
# Kullanım: bash kosf-hiz.sh [H1 H2 H3 H4 H5]   (varsayılan hepsi)
#  H1 Mİ-2: Rapor Merkezi raporları + Cari Liste / Grup Özeti (API; önce ↔ sonra; YENİ rapor yalnız sonra)
#  H2 BKT-1: Cari Listesi dönemli yükleme (ekrandan; önce ↔ sonra; 3 tekrar)
#  H3 açılış (app.mjs değişti): 001 temiz 100 bin; ısınma (sonra) + önce, sonra, önce, sonra (her biri 2 açılış)
#  H4 D4b tur 2: takaslı devir 002 ve 001 (yalnız sonra — yeni yol; bütçe: olay döngüsü ≤ 50 ms, BM-D4B2 (7))
#  H5 D4c tur 1: Devri Geri Al 002 ve 001 (yalnız sonra — yeni yol)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-f
O=$D/olcum
ONCE=/dev/shm/sa-kl
SONRA=/dev/shm/sa-f
SRC=$SP/ana-kabul/temiz-100k
MI2=$SP/mi2d/veri-hazir
K=/dev/shm/f-olc
mkdir -p $O
[ $# -eq 0 ] && set -- H1 H2 H3 H4 H5
OLCUM_PAROLA=$(python3 -I -c "import re,sys;print(re.search(r'const PASS = \"([^\"]+)\"', open(sys.argv[1]).read()).group(1))" $SP/ana-kabul/betik/olc-kart.mjs) || { echo "parola okunamadı" >> $O/ADIMLAR.txt; exit 1; }
export OLCUM_PAROLA HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 TMPDIR=/dev/shm/f-tmp
cp -p /dev/shm/sa-f/docs/kanit/2026-12-03/d4c1-acilis-taban.mjs.txt $D/acilis-taban.mjs || exit 1
echo "$(date -u +%H:%M:%S) kilit bekleniyor (özel) · yük $(cat /proc/loadavg)" >> $O/ADIMLAR.txt
exec 9>$SP/olcum.lock
flock -x -w 7000 9 || { echo "$(date -u +%H:%M:%S) özel kilit 7000 sn içinde alınamadı" >> $O/ADIMLAR.txt; exit 1; }
echo "$(date -u +%H:%M:%S) özel kilit alındı · yük $(cat /proc/loadavg) — 90 sn dinlenme" >> $O/ADIMLAR.txt
sleep 90
if awk '{exit !($1 > 2.0)}' /proc/loadavg; then echo "$(date -u +%H:%M:%S) yük > 2 ($(cat /proc/loadavg)) — tek seferlik 120 sn" >> $O/ADIMLAR.txt; sleep 120; fi
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)$(awk '{if ($1 > 2.0) print " · GEÇERSİZ (yük > 2)"}' /proc/loadavg)"; }
taze() { rm -rf "$K" && mkdir -p "$K" && cp -a "$1" "$K/v" || { echo "$(date -u +%H:%M:%S) kopya kurulamadı ($1)" >> $O/ADIMLAR.txt; exit 1; }; sync; }
for h in "$@"; do
  echo "$(date -u +%H:%M:%S) $h başladı · $(yuk)" >> $O/ADIMLAR.txt
  case $h in
  H1)
    for yan in once sonra; do
      if [ $yan = once ]; then R=$ONCE; F=0; else R=$SONRA; F=1; fi
      taze $MI2
      echo "=== $yan ($(git -C $R rev-parse --short HEAD)) · $(date -u +%H:%M:%S) · $(yuk)" >> $O/H1-mi2d.txt
      timeout -k 5 900 node --disable-warning=ExperimentalWarning $SP/mi2d/olc-mi2d.mjs $R $K/v 3 $F 2>&1 | grep -v "^ısınma" >> $O/H1-mi2d.txt; echo "çıkış ${PIPESTATUS[0]}" >> $O/H1-mi2d.txt
    done ;;
  H2)
    for yan in once sonra; do
      if [ $yan = once ]; then R=$ONCE; else R=$SONRA; fi
      taze $SRC
      echo "=== $yan ($(git -C $R rev-parse --short HEAD)) · $(date -u +%H:%M:%S) · $(yuk)" >> $O/H2-bkt1.txt
      timeout -k 5 900 node --disable-warning=ExperimentalWarning $SP/bkt1/olc-cari-donem.mjs $R $K/v 3 >> $O/H2-bkt1.txt 2>&1; echo "çıkış $?" >> $O/H2-bkt1.txt
    done ;;
  H3)
    taze $SRC/data
    echo "=== açılış önce / sonra · 001 · $(date -u +%H:%M:%S) · $(yuk)" >> $O/H3-acilis.txt
    echo "ısınma (sonra; göç yok — (f) şema sürümünü değiştirmez): $(timeout -k 5 600 node $D/acilis-taban.mjs $SONRA $K/v 2>/dev/null)" >> $O/H3-acilis.txt
    for yan in once sonra once sonra; do
      if [ $yan = once ]; then R=$ONCE; else R=$SONRA; fi
      echo "$yan: $(timeout -k 5 600 node $D/acilis-taban.mjs $R $K/v 2>/dev/null)" >> $O/H3-acilis.txt
    done ;;
  H4)
    for s in 002 001; do
      taze $SRC/data
      echo "=== devir (takaslı) $s · $(date -u +%H:%M:%S) · $(yuk)" >> $O/H4-d4b2.txt
      ( cd $SONRA && timeout -k 5 1500 node --disable-warning=ExperimentalWarning test/devir-d4b2-hiz-olcum.mjs $K/v 2025-12-31 2026-10-10 $s > $O/H4-d4b2-$s.json 2> $O/H4-d4b2-$s.log ); echo "çıkış $?" >> $O/H4-d4b2.txt
    done ;;
  H5)
    for s in 002 001; do
      taze $SRC/data
      echo "=== Devri Geri Al $s · $(date -u +%H:%M:%S) · $(yuk)" >> $O/H5-d4c1.txt
      ( cd $SONRA && timeout -k 5 1500 node --disable-warning=ExperimentalWarning test/devir-d4c1-hiz-olcum.mjs $K/v 2025-12-31 2026-10-10 $s > $O/H5-d4c1-$s.json 2> $O/H5-d4c1-$s.log ); echo "çıkış $?" >> $O/H5-d4c1.txt
    done ;;
  esac
  echo "$(date -u +%H:%M:%S) $h bitti · $(yuk)" >> $O/ADIMLAR.txt
done
rm -rf "$K"
echo "$(date -u +%H:%M:%S) BİTTİ $*" >> $O/ADIMLAR.txt
