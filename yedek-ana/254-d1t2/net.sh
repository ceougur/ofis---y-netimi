#!/bin/bash
# net.sh — yeni yıldaki açık alış faturası + önceki yılın açık satış faturası: Alacak Yaşlandırma devirli ↔ devirsiz; şüphelisiz (C1, C2, C4) ve şüpheli (C3). y = bu turun kodu, v = 2.5.3.
D=/root/destek-ortam/254-hazirlik/d1t2; Y=/root/destek-ortam/ana-yk/d1t2-254; V=/root/destek-ortam/ana-yk/son3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
X='{"tur":"fatura","ad":"X","qty":10,"vade":"2026-10-01","pesin":0,"gun":"2026-09-01"}'
export ISLER=$(python3 -I - <<'P'
import json
def f(c,g,ad,q,v): return dict(c=c,gun=g,tur='fatura',ad=ad,qty=q,vade=v,pesin=0)
def b(c,g,t): return dict(c=c,gun=g,tur='borc',t=t,vade='')
def a(c,g,q,ad): return dict(c=c,gun=g,tur='alis',qty=q,ad=ad)
s=[]
for c in ('C1','C2','C3'): s+=[f(c,'2026-09-01','X',10,'2026-10-01'), b(c,'2026-12-20',500)]
s.append(dict(c='C3',gun='2026-12-22',tur='supheli',oran=0.6,gun2=1))
s.append(a('C1','2027-01-03',3,'A1')); s.append(a('C3','2027-01-03',3,'A1')); s.append(a('C2','2027-01-08',3,'A1'))
s+=[f('C4','2026-05-07','F0',2,'2026-05-07'), b('C4','2026-09-03',900), dict(c='C4',gun='2026-03-16',tur='kart',t=700,n=2,ilk='2026-10-01'), a('C4','2027-01-03',2,'A1'), dict(c='C4',gun='2027-01-04',tur='mahsup',hedef='F0',t=100,alis='A1')]
s.sort(key=lambda x:x['gun'])
print(json.dumps(s))
P
)
bir() { export TMPDIR=$D/tmp/net-$1 KILITSIZ=$4; mkdir -p $TMPDIR; timeout -k 5 200 node --no-warnings $D/kos.mjs $2 $3 1 5 $D/cikti-net/$1.json 0 > $D/cikti-net/$1.gunluk 2>&1; echo "$1 $?"; rmdir $TMPDIR 2>/dev/null; }
bir y1 $Y 1 0 & bir y0 $Y 0 1 & wait; bir v1 $V 1 0 & bir v0 $V 0 1 & wait
