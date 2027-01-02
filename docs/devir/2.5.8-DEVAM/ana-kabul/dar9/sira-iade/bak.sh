#!/bin/bash
# bak.sh <tarihçe.json> "<ağaçlar>" "<kipler>" — kısa sonuç (OKU ortam değişkeni okuma günleri)
W=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/sira-iade;B=/tmp/claude-0/s/464153500745/scratchpad/kabul258
for t in $2; do for k in $3; do o=$W/tmp/bak-$$.json; rm -f $o
 for i in 1 2 3; do bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh sira-iade $W/surucu.mjs $B/$t $k $1 $o > $W/tmp/bak-$$.txt 2>&1; [ $? = 75 ] || break; done
 echo "== $t $k"; grep -E "Error" $W/tmp/bak-$$.txt
 python3 -I -c "
import json
for a,o in json.load(open('$o')).items():
  if a[0]=='#': print(a,o[:300]); continue
  print('  ',a,o['hata'] or '')
  for d,r in o.items():
    if d!='hata': print('      ',d,'bak',r['bak'],'gec',r['gec'],{k:v for k,v in r['f'].items() if v!='kart'},r['k'] or '','vt',r['vt'])"; done; done
