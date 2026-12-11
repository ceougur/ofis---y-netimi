#!/bin/bash
# BKT-3 mutasyonları iki parça (her biri ayrı paylaşılan kilit, ≤ ~30 dk).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
Y="$S/yuk-kilit.sh"
B=$S/bkt3
T=test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs
export YUK_KILIT_BEKLE=2700
timeout -k 5 3600 bash "$Y" bash "$B/run-e2e.sh" e2e1b "UTC Europe/Istanbul" yeni test/e2e/senaryo-bkt3-canli-yukleme-252.mjs > "$B/e2e1b.log" 2>&1; echo "e2e1b bitti $?" >> "$B/surucu.log"
timeout -k 5 3000 bash "$Y" bash -c "
  bash $B/mut.sh m1-acilisi-katmama birim $T
  bash $B/mut.sh m2-iki-kez-katma birim $T
  bash $B/mut.sh m3-paid-acilis-saymama birim $T
  bash $B/mut.sh m4-ncari-acilis-saymama birim $T
  bash $B/mut.sh m5-devir-acilisi-katma birim test/devir-d4a1-modul.test.mjs $T
  bash $B/mut.sh m10-kilavuz-cumlesi-silme birim $T
" > "$B/mut1.log" 2>&1; echo "mut1 bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash -c "
  bash $B/mut.sh m6-isaret-koymama e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
  bash $B/mut.sh m7-basarida-silmeme e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
" > "$B/mut2.log" 2>&1; echo "mut2 bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash -c "
  bash $B/mut.sh m8-403-isaretleme e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
  bash $B/mut.sh m9-isaretsiz-de-yukleme e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
  bash $B/mut.sh m11-tablo-isaret-koymama e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
  bash $B/mut.sh m12-rapor-merkezi-yeniden-denememe e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
" > "$B/mut3.log" 2>&1; echo "mut3 bitti $?" >> "$B/surucu.log"
