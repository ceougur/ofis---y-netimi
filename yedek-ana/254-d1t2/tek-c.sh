#!/bin/bash
# tek-c.sh <tohum> <cari> <N> <ikinci 0|1> [ad=ağaç…] — bir rastgele carinin adımları tek başına, istenen kod kopyalarında (devirli) + devirsiz ikiz; şüpheli kayıtları ve sayılar yan yana.
# Env: OCAK, EKRAN, ALISSIZ (özgün koşudaki gibi); ISLERD: adımları elle vermek için dosya (JSON).
D=/root/destek-ortam/254-hazirlik/d1t2; A=/root/destek-ortam/ana-yk; t=$1; c=$2; N=$3; I=$4; shift 4
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul}
[ $# = 0 ] && set -- yeni=$A/d1t2-254 b6=$A/birlesik6-254 d1once=/root/destek-ortam/dk-d1/eski v253=$A/son3
if [ -n "$ISLERD" ]; then is=$(cat "$ISLERD"); else is=$(DOK=$c node $D/kos.mjs $A/d1t2-254 1 $t $N x | sed "s/\"c\":\"$c\"/\"c\":\"C0\"/g"); fi
echo "$is" | python3 -I -c "
import json,sys
for x in sorted(json.load(sys.stdin),key=lambda x:x['gun']): print('  ',x['gun'],x['tur'],{k:v for k,v in x.items() if k not in('c','gun','tur')})"
mkdir -p $D/cikti-t
bir() { export TMPDIR=$D/tmp/t-$t-$c-$1; mkdir -p $TMPDIR; KILITSIZ=$4 ISLER="$is" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 200 node --no-warnings $D/kos.mjs $2 $3 $t 1 $D/cikti-t/$1-$t-$c.json $I > $D/cikti-t/$1-$t-$c.gunluk 2>&1; rmdir $TMPDIR 2>/dev/null; }
rm -f $D/cikti-t/*-$t-$c.json
bir ikiz $A/d1t2-254 0 1 & for x in "$@"; do bir ${x%%=*} ${x#*=} 1 0 & done; wait
python3 -I - $D/cikti-t $t $c ikiz $(for x in "$@"; do echo ${x%%=*}; done) <<'P'
import json,sys,os
d,t,c,*adlar=sys.argv[1:]
V={a:json.load(open(f'{d}/{a}-{t}-{c}.json')) for a in adlar if os.path.exists(f'{d}/{a}-{t}-{c}.json')}
for a in adlar:
    if a not in V: print(a,'ÇIKTI YOK')
    else:
        for n in (V[a].get('devir') or {}).get('nedenler') or []: print(a,'DURDU',n.get('baslik'),'|',n.get('neOldu','')[:400])
for k,v in V['ikiz']['adim'].items():
    f={a:x['adim'].get(k) for a,x in V.items() if a!='ikiz' and x['adim'].get(k)!=v}
    print('  ',k[3:],'|',str(v)[:90],('↔ '+str(f)[:300]) if f else '')
for et in V['ikiz']['oku']:
    for a in V:
        o=(V[a]['oku'].get(et) or {}).get('C0') or {}
        print('  ',et,a.ljust(7),{k:o.get(k) for k in('bakiye','gecikmis','supheli','kart','supKayit','af')})
P
