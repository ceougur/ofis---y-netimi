#!/bin/bash
# MUTANT M2 (ders 59 / yorum (3)(i)): göç 68 faturası dosyada OLMAYAN iadeyi de atlar. Kopya /root/destek-ortam/dk-p1g/m (t253-p1f-aday2 + tek satır).
# Beklenen: G13 kırmızı ('bir Açılış Onarımı satırı' 0 ≠ 1), G12 yeşil.
cd /root/destek-ortam/dk-p1g/m || exit 1
git diff -- server/lib/held-replay.mjs
TMPDIR=/root/destek-ortam/dk-p1g/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test --test-name-pattern "G1[23]" test/p1-goc68-253.test.mjs
