#!/bin/bash
# c14.sh <tohum> <cari> [N] — bir rastgele carinin adımları tek başına: düzeltilmiş kodun devri (y1) ↔ devirsiz ikiz (y0); durma nedeni ve okumalar.
D=/root/destek-ortam/254-hazirlik/d1t2; Y=${YENI:-/root/destek-ortam/ana-yk/d1t2-254}; t=$1; c=$2; N=${3:-24}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul OCAK=${OCAK-1}
is=$(DOK=$c node $D/kos.mjs $Y 1 $t $N x | sed "s/\"c\":\"$c\"/\"c\":\"C0\"/g")
for a in "y1 1 0" "y0 0 1"; do set -- $a; export TMPDIR=$D/tmp/c-$t-$c-$1; mkdir -p $TMPDIR
  (KILITSIZ=$3 ISLER="$is" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 200 node --no-warnings $D/kos.mjs $Y $2 $t 1 $D/cikti-c14/$1-$t-$c.json 0 > $D/cikti-c14/$1-$t-$c.gunluk 2>&1; rmdir $TMPDIR 2>/dev/null) & done; wait
python3 -I - $D/cikti-c14 $t $c <<'P'
import json,sys
d,t,c=sys.argv[1:]
y1=json.load(open(f'{d}/y1-{t}-{c}.json')); y0=json.load(open(f'{d}/y0-{t}-{c}.json'))
print('==',t,c); 
for n in (y1.get('devir') or {}).get('nedenler') or []: print('  DURDU', n.get('baslik'), '|', n.get('neOldu','')[:900])
if y1.get('hata'): print('  y1 hata', str(y1['hata'])[:300])
for k,v in y0['adim'].items():
    w=y1['adim'].get(k); print('   ', k[3:], '|', v[:110], '' if v==w else '  ↔ y1: '+str(w)[:170])
for et in y0['oku']:
    for C in y0['oku'][et]:
        o=y0['oku'][et][C]; p=(y1['oku'].get(et) or {}).get(C) or {}
        print('   ',et,'y0',{k:o[k] for k in('bakiye','gecikmis','supheli','af')},'\n         y1',{k:p.get(k) for k in('bakiye','gecikmis','supheli','af')})
P
