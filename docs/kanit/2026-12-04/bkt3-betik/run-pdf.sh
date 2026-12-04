#!/bin/bash
# BKT-3 kılavuz PDF'i (ders 42): üret → client/kilavuz'a kopyala → denetle → kılavuz testleri + BKT-3 birim testi (yeni, iki TZ).
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$S/kanit PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 LANG=tr_TR.UTF-8
cd "$W" || exit 1
node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu > $S/kanit/2026-12-04/bkt3-pdf-uret.log 2>&1 || exit 1
cp docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf || exit 1
node docs/kilavuz/pdf-denetle.mjs > $S/kanit/2026-12-04/bkt3-pdf-denetle.log 2>&1
echo "pdf-denetle çıkış $?"
SIDES=yeni bash "$S/run-komsu.sh" kilavuz test/kilavuz-pdf-surum.test.mjs test/kilavuz-metin-denetle.test.mjs test/kilavuz-surum.test.mjs test/yazim-duzeni.test.mjs test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs
