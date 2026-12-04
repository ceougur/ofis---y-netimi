#!/bin/bash
# Ç6-ÖN HIZ — kilit (flock -x) TEK kez alınır, sonra tur 2'nin kesilen kısmı (fis + bulgu1), tur 3 ve tur 4 SIRAYLA; her tur kendi 30 dk sınırıyla (ders 55: tur başına ~11 dk ölçüldü,
# zincir ~30 dk). Paylaşımlı kilit sahipleri sürekli örtüştüğü için (yazar açlığı: 22:08–22:33 ve 22:39–23:40 bekleme) turlar tek kilit altında.
# Çağrı: flock -x -w 5000 <olcum.lock> bash hiz-zincir.sh <çıktı klasörü>
B=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/c6on/betik
OUT=$1
export HIZ_KILIT_DIS=1
echo "zincir · kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
timeout -k 5 1800 bash $B/hiz.sh 2 "$OUT" 5 "fis bulgu1"; echo "tur 2 (fis bulgu1) çıkış $?"
timeout -k 5 1800 bash $B/hiz.sh 3 "$OUT" 5; echo "tur 3 çıkış $?"
timeout -k 5 1800 bash $B/hiz.sh 4 "$OUT" 5; echo "tur 4 çıkış $?"
echo "zincir bitti $(date -u +%H:%M:%S)"
