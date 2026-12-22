#!/bin/bash
# Tek yer alır, isler/ altındaki işleri sırayla koşar; 40 sn yeni iş yoksa yeri bırakır.
B=/root/destek-ortam/dk-d1b; bos=0
export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules
echo "yer alindi $(date +%T)" >> $B/cikti/isci.log
while [ $bos -lt 20 ]; do
  j=$(ls $B/isler | sort | head -1)
  if [ -z "$j" ]; then bos=$((bos+1)); sleep 2; continue; fi
  bos=0; mv "$B/isler/$j" "$B/biten/$j"; t=$(date +%s); cd $B/betik; bash "$B/biten/$j" > "$B/cikti/$j.log" 2>&1; echo "$j cikis $? $(( $(date +%s)-t )) sn yuk $(cut -d' ' -f1 /proc/loadavg)" >> $B/cikti/isci.log
done
echo "yer birakildi $(date +%T)" >> $B/cikti/isci.log
