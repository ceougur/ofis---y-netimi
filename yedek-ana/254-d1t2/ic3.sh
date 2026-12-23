#!/bin/bash
# ic3.sh <tohum> <cari> — ic3.mjs: bağlı her tahsilatın kesiti, o kesitin kuyruğundaki kapamalar (ISLER / EKRAN / OCAK ortamdan)
D=/root/destek-ortam/254-hazirlik/d1t2; ICD=./ic3.mjs bash $D/ic.sh "$1" "$2" > /dev/null 2>&1
python3 -I - $D/cikti-c14 $1 $2 <<'P'
import json,sys
d,t,c=sys.argv[1:]
for a,ad in (('y0','DEVİRSİZ'),('y1','DEVİRLİ')):
    x=json.load(open(f'{d}/ic-{a}-{t}-{c}.json')); i=(x.get('ic') or {}).get('C0')
    print('=====',ad, str(x.get('hata') or '')[:300])
    if not i: continue
    for k in i['kesitler']:
        print('  KESİT',k['satir'],k['tutar'],'bağ',k['bag'],'açık',[(o['date'],o['remainingMinor']) for o in k['acik']],'pay',k['pay'],'tutulan',k['kesit']); print('     giren',k.get('girenler'))
        for z in k.get('kapama') or []: print('      ',z)
P
