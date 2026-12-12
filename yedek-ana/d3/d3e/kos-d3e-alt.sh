#!/bin/bash
# d3e sürücü sınıflaması (SÜRÜCÜ BAKIMI 9) — yalnız etkilenen senaryolar, iki TZ; ağaç /root/destek-ortam/ana-yk/d3e (commit'siz KB-2 birleşimi + siniflama.json)
cd /root/destek-ortam/ana-yk/d3e || exit 1
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3e
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/tmp-d3e
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg) HEAD $(git rev-parse --short HEAD) MERGE_HEAD $(git rev-parse --short MERGE_HEAD 2>/dev/null) siniflama $(sha256sum test/bagimsiz/muhasebe-surucu/siniflama.json | cut -c1-12)" >> $D/ozet.txt
node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo s176a-,s176b-,s193d-,s198a1-,s198a2-,s199b1-,s199b1d-,s199b2-,s199b2d-,s200-,s200d-,s202e4- --cikti /root/destek-ortam/ana-yk/tmp-d3e/sur-alt > $D/d3e-surucu-alt.out 2>&1
c=$?
echo "$(date -u +%H:%M:%S) d3e-surucu-alt çıkış $c yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $D/ozet.txt
