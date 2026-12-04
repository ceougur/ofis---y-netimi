#!/bin/bash
# 2.5.2 ana oturum — DEVİRLİ 100 bin veride Mutabakat yanıt gövdesi, t4 (8e7532ee8) ↔ sonra (f4cc65fa4); HD süre farkının (gövdeler farklı) nedenini okumak için; yük işi (kibar paylaşılan kilit), ölçüm değil.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
O=$SP/k252-d4a2345/hiz; K=/dev/shm/d4a2345-govde-d
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d4a2345-tmp
export OLCUM_PAROLA=$(python3 -I -c "import re,sys;print(re.search(r'const PASS = \"([^\"]+)\"', open(sys.argv[1]).read()).group(1))" $SP/ana-kabul/betik/olc-kart.mjs) || exit 1
for yan in t4 sonra; do
  [ $yan = t4 ] && R=/dev/shm/d4a2345-t4 || R=/dev/shm/sa-d4a2345
  rm -rf $K && mkdir -p $K/backups && cp -a $SP/k252-d4a2345/veri/devirli-100k/data $K/data || exit 1
  (cd /tmp && TZ=UTC timeout 900 node --disable-warning=ExperimentalWarning $SP/k252-d4a2345/betik/olc-mutabakat-govde.mjs $R $K 2027-01-10T12:00:00+03:00 $O/HDG-$yan.json) || { echo "$yan başarısız"; exit 1; }
done
rm -rf $K
python3 -I - "$O/HDG-t4.json" "$O/HDG-sonra.json" <<'PY'
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
def walk(x,y,p):
    if type(x)!=type(y): print('TÜR',p,repr(x)[:300],'→',repr(y)[:300]); return
    if isinstance(x,dict):
        for k in sorted(set(x)|set(y)):
            if k not in x: print('YENİ',p+'.'+k,json.dumps(y[k],ensure_ascii=False)[:400])
            elif k not in y: print('GİTTİ',p+'.'+k,json.dumps(x[k],ensure_ascii=False)[:400])
            else: walk(x[k],y[k],p+'.'+k)
    elif isinstance(x,list):
        if len(x)!=len(y): print('UZUNLUK',p,len(x),'→',len(y))
        for i,(u,v) in enumerate(zip(x,y)): walk(u,v,f'{p}[{i}]')
    elif x!=y: print('DEĞER',p,repr(x)[:300],'→',repr(y)[:300])
walk(a,b,'')
PY
