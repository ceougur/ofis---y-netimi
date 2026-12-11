#!/bin/bash
# Komşu e2e: dört parça (her biri ≤ ~30 dk), iki saat dilimi; son kodla bu turun yenile senaryosu da (ikinci onay cümlesi değişti).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
A="senaryo-d5t2-yenile senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252 senaryo-d5-v251-devir-252 senaryo-220-yedek senaryo-225 senaryo-221 sirket-canli-yetki-244"
B="senaryo-217 senaryo-tahsile-ver-220 senaryo-kdv-kayitsiz-atlama-252 senaryo-banka-210 senaryo-ux18-244 senaryo-supheli-230 senaryo-211 senaryo-whatsapp-gonder-248 senaryo-kdv-mahsup-sonrasi-251"
rm -f $S/d5t2/komsu-ist.txt $S/d5t2/komsu-ny.txt
echo "A ist $(date -u +%H:%M)"; bash $S/d5t2/komsu-e2e.sh Europe/Istanbul ist $A
echo "B ist $(date -u +%H:%M)"; bash $S/d5t2/komsu-e2e.sh Europe/Istanbul ist $B
echo "A ny $(date -u +%H:%M)"; bash $S/d5t2/komsu-e2e.sh America/New_York ny $A
echo "B ny $(date -u +%H:%M)"; bash $S/d5t2/komsu-e2e.sh America/New_York ny $B
echo "zincir-bitti $(date -u +%H:%M)"
