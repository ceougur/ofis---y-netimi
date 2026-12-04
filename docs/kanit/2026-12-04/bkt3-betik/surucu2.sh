#!/bin/bash
# İkinci sıralı sürücü (T adımı eklendikten sonra): e2e parçaları, kuru birleşim testi, mutasyonlar. Her parça kendi paylaşılan kilidi; ≤ ~30 dk.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
Y="$S/yuk-kilit.sh"
B=$S/bkt3
export YUK_KILIT_BEKLE=2700
timeout -k 5 3600 bash "$Y" bash "$B/run-e2e.sh" e2e1 "UTC Europe/Istanbul" ikisi test/e2e/senaryo-bkt3-canli-yukleme-252.mjs > "$B/e2e1.log" 2>&1; echo "e2e1 bitti $?" >> "$B/surucu.log"
timeout -k 5 2400 bash "$Y" bash -c "
  cd /dev/shm/bkt3-k/kuru || exit 1
  for tz in UTC Europe/Istanbul; do t=\${tz//\\//_}
    HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$B/kanit TZ=\$tz node /home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098/tools/kanit.mjs kos bkt3-kuru-d4a7-\$t -- node --test test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/devir-d4a1-modul.test.mjs
    echo \"kuru d4a7 \$tz çıkış \$?\"
  done" > "$B/kuru.log" 2>&1; echo "kuru bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash "$B/run-e2e.sh" e2e2 "Europe/Istanbul" ikisi test/e2e/senaryo-bkt2-canli-252.mjs > "$B/e2e2.log" 2>&1; echo "e2e2 bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash "$B/run-e2e.sh" e2e3 "Europe/Istanbul" yeni test/e2e/senaryo-grup-raporu-252.mjs test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs test/e2e/senaryo-mi2-251.mjs > "$B/e2e3.log" 2>&1; echo "e2e3 bitti $?" >> "$B/surucu.log"
timeout -k 5 3600 bash "$Y" bash "$B/run-e2e.sh" e2e4 "Europe/Istanbul" yeni test/e2e/senaryo-bkt1-cari-252.mjs test/e2e/senaryo-bkt1-bildirim-252.mjs test/e2e/tarih-form-tarama-252.mjs > "$B/e2e4.log" 2>&1; echo "e2e4 bitti $?" >> "$B/surucu.log"
bash "$B/mut-surucu.sh"
echo "surucu2 bitti" >> "$B/surucu.log"
