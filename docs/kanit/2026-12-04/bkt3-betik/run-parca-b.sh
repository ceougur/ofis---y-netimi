#!/bin/bash
# Parça B: collectionsByAccount / Cari Listesi (dönemli) çağıranlarının öbür testleri (yeni kod, iki TZ).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3
bash "$S/run-komsu.sh" b test/rapor-tablodaki-kisiler-f1.test.mjs test/reports.test.mjs test/raporlar-224.test.mjs test/tablo-raporlari-u3-244.test.mjs \
  test/cheques-overview.test.mjs test/banka-210-kapi.test.mjs test/banka-210-tek-kaynak.test.mjs test/supheli-230-ayni-gun-degersiz.test.mjs \
  test/tyk-kapanis-dis-250.test.mjs test/mi2-tek-numara-251.test.mjs test/acilis-isareti-246.test.mjs
