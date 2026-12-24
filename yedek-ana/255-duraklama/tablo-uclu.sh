#!/bin/bash
# tablo gizli kabulleri yeni kodda: AGAC=<ağaç> ETIKET=<ad> tablo-uclu.sh <betik…>
cd /root/destek-ortam/255-dalga1 || exit 1
export YER_BEKLE=7000 ONCELIK=${ONCELIK:-5} SURE=${SURE:-300} KOK=$AGAC
for b in "$@"; do
  CIKTI=$ETIKET-$b.txt bash kos.sh tablo $b.mjs > /dev/null 2>&1; k=$?
  echo "$ETIKET $b çıkış $k · $(grep '^hücre' tablo/$ETIKET-$b.txt | tail -1)"
  grep -E "\| TUTMADI|\| HATA|^HATA" tablo/$ETIKET-$b.txt | cut -c1-330 | head -20
done
