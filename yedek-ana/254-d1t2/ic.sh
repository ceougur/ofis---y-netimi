#!/bin/bash
# ic.sh <tohum> <cari> — deneme ağacında (devir denetimi durdurmaz) carinin iki dosyadaki 128 payları ve kapamaları yan yana
D=/root/destek-ortam/254-hazirlik/d1t2; A=${AGAC:-/root/destek-ortam/ana-yk/d1t2-dene}; t=$1; c=$2
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul OCAK=${OCAK-1} IC=1 DENE_GEC=1
is=${ISLER:-$(DOK=$c node $D/kos.mjs $A 1 $t 24 x | sed "s/\"c\":\"$c\"/\"c\":\"C0\"/g")}
for a in "y1 1 0" "y0 0 1"; do set -- $a; export TMPDIR=$D/tmp/i-$t-$c-$1; mkdir -p $TMPDIR
  (KILITSIZ=$3 ISLER="$is" timeout -k 5 200 node --no-warnings $D/kos.mjs $A $2 $t 1 $D/cikti-c14/ic-$1-$t-$c.json 0 > $D/cikti-c14/ic-$1-$t-$c.gunluk 2>&1; rmdir $TMPDIR 2>/dev/null) & done; wait
python3 -I - $D/cikti-c14 $t $c <<'P'
import json,sys
d,t,c=sys.argv[1:]
for a,ad in (('y0','DEVİRSİZ'),('y1','DEVİRLİ')):
    x=json.load(open(f'{d}/ic-{a}-{t}-{c}.json')); i=(x.get('ic') or {}).get('C0')
    print('=====',t,c,ad, str(x.get('hata') or '')[:200]); 
    if not i: continue
    print(' kayıt',i['kayitlar'])
    for z in i['alacaklar']: print('  alacak',z)
    for z in i['kalemler']: print('  kalem',z[:4]); [print('        ',q) for q in z[4]]
P
