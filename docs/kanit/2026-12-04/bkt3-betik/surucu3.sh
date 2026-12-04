#!/bin/bash
# Üçüncü sıralı sürücü (04.12 ~05:00 UTC, e2e'nin K/T/L/R sayımı unroute yarışından arındırıldıktan sonra):
# e2e1c yeni + taban × iki TZ; m6 iki TZ (yeni sayımla); kuru birleşim testi (d4a7) yeniden. Her parça kendi paylaşılan kilidi; ≤ ~30 dk.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
Y="$S/yuk-kilit.sh"
B=$S/bkt3
export YUK_KILIT_BEKLE=3300
timeout -k 5 3600 bash "$Y" bash "$B/run-e2e.sh" e2e1c "UTC Europe/Istanbul" ikisi test/e2e/senaryo-bkt3-canli-yukleme-252.mjs > "$B/e2e1c.log" 2>&1; echo "e2e1c bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash -c "
  bash $B/mut.sh m6-isaret-koymama e2e test/e2e/senaryo-bkt3-canli-yukleme-252.mjs
" > "$B/mut4.log" 2>&1; echo "mut4 bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash -c "
  cd /dev/shm/bkt3-k/kuru || exit 1
  for tz in UTC Europe/Istanbul; do t=\${tz//\\//_}
    HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$B/kanit TZ=\$tz timeout -k 5 900 node /home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098/tools/kanit.mjs kos bkt3-kuru-d4a7-\$t -- node --test test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/devir-d4a1-modul.test.mjs
    echo \"kuru d4a7 \$tz çıkış \$?\"
  done" > "$B/kuru.log" 2>&1; echo "kuru2 bitti $?" >> "$B/surucu.log"
echo "surucu3 bitti" >> "$B/surucu.log"
