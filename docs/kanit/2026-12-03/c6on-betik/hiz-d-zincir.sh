#!/bin/bash
# Ç6-ÖN devam (04.12): BULGU-1 durumu tur 5 (taban→yeni) + tur 6 (yeni→taban); özel kilidi çağıran tutar (flock -x -w 7200); her tur kendi 30 dk sınırıyla.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad; OUT=$1
echo "zincir · kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
timeout -k 5 1800 bash $S/c6on/betik/hiz2.sh 5 "$OUT" 5 bulgu1; echo "tur 5 çıkış $?"
timeout -k 5 1800 bash $S/c6on/betik/hiz2.sh 6 "$OUT" 5 bulgu1; echo "tur 6 çıkış $?"
echo "zincir bitti $(date -u +%H:%M:%S)"
