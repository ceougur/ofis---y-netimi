#!/bin/bash
# ic2.sh <tohum> <cari> — ic2.mjs'nin dökümü (ISLER / OCAK ortamdan)
D=/root/destek-ortam/254-hazirlik/d1t2; ICD=./ic2.mjs bash $D/ic.sh "$1" "$2" > /dev/null 2>&1
python3 -I - $D/cikti-c14 $1 $2 <<'P'
import json,sys
d,t,c=sys.argv[1:]
for a,ad in (('y0','DEVİRSİZ'),('y1','DEVİRLİ')):
    x=json.load(open(f'{d}/ic-{a}-{t}-{c}.json')); i=(x.get('ic') or {}).get('C0')
    print('=====',t,c,ad, str(x.get('hata') or '')[:200])
    if not i: continue
    for z in i['satirlar']: print('  satır',z)
    for z in i['alacaklar']: print('  alacak',z)
    for k in i['kesitler']: print('  KESİT',k['satir'],k['tutar'],'bağ',k['bag'],'açık',[(o['date'],o['remainingMinor']) for o in k['acik']],'pay',k['pay']); print('        ',k['kesit'])
P
