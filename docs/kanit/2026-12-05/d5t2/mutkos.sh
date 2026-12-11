#!/bin/bash
# Mutasyon koşusu: mutkos.sh <tz> <kısa tz> <mutasyon...>  — her mutasyon ayrı kanit kaydı (d5t2-mut-<ad>-<kısa>); e2e yenile senaryosu DEPO=<mutasyon kopyası>.
# Mutasyon ÖLDÜ = koşu kırmızı (çıkış ≠ 0). Özet: $S/d5t2/mut-<kısa>.txt
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
tz=$1; k=$2; shift 2
for m in "$@"; do
  mkdir -p $S/d5t2/ekran-mut-$m-$k
  DEPO=/dev/shm/d5t2-m-$m EKRAN_DIR=$S/d5t2/ekran-mut-$m-$k bash $S/d5t2/kos.sh d5t2-mut-$m-$k $tz 600 node test/e2e/senaryo-d5t2-yenile.mjs > /dev/null
  rc=$?
  ilk=$(grep -m1 -E "✗" $S/d5t2/d5t2-mut-$m-$k.log | cut -c1-220)
  echo "$m $k çıkış=$rc $( [ $rc -ne 0 ] && echo ÖLDÜ || echo YAŞADI ) | ilk kırmızı: $ilk" >> $S/d5t2/mut-$k.txt
done
echo bitti
