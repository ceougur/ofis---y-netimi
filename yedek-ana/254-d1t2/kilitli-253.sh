#!/bin/bash
# kilitli-253.sh — devredilmemiş, 31.12'si kilitli dosyada: F1 iade 100, 200 → F1 (açığı 100), 900 → F0. 2.5.3 ↔ 2.5.4 ↔ kilitsiz
D=/root/destek-ortam/254-hazirlik/d1t2; A=/root/destek-ortam/ana-yk; export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
is=$(python3 -I -c "
import json
F=lambda ad,q,v,g:dict(tur='fatura',c='C0',gun=g,ad=ad,qty=q,vade=v,pesin=0)
print(json.dumps([F('F0',12,'2026-12-08','2026-07-21'),F('F1',2,'2026-12-28','2026-10-26'),F('F2',5,'2026-12-15','2026-10-28'),dict(tur='supheli',c='C0',gun='2026-12-20',oran=.5),dict(tur='supheli',c='C0',gun='2026-12-22',oran=.9),dict(tur='iade',c='C0',gun='2027-01-02',hedef='F1',qty=1),dict(tur='tahsilat',c='C0',gun='2027-01-03',t=200,hedef='F1')]+([dict(tur='tahsilat',c='C0',gun='2027-01-04',t=900,hedef='F0')] if '$1'!='kisa' else [])))")
for x in "253-kilitli $A/son3 0" "253-kilitsiz $A/son3 1" "254-kilitli $A/d1t2-254 0"; do set -- $x; export TMPDIR=$D/tmp/k253-$1; mkdir -p $TMPDIR; rm -f $D/cikti-t/k253-$1.json
  KILITSIZ=$3 ISLER="$is" timeout -k 5 100 node --no-warnings $D/kos.mjs $2 0 1 1 $D/cikti-t/k253-$1.json 0 > /dev/null 2>&1
  python3 -I -c "
import json;x=json.load(open('$D/cikti-t/k253-$1.json'));g=x['genel']['once'];print('$1',x['oku']['once']['C0']['supheli'],g['hesaplar'],'Mutabakat',str(g['mutabakat'])[:200],[v for v in x['adim'].values() if not str(v).startswith('ok')])"
done
