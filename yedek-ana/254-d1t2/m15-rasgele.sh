#!/bin/bash
# m15-rasgele.sh <mutant adı> — mutant kodu (d1t2-mut) rastgele tohumlarda koşar, düzeltilmiş kodun aynı koşusuyla (cikti-r/y1-<tohum>.json) cari cari karşılaştırır. Env aynı; ATLA özetten okunur.
D=/root/destek-ortam/254-hazirlik/d1t2; M=/root/destek-ortam/ana-yk/d1t2-mut; ad=$1; mkdir -p $D/cikti-m15
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul ONCELIK=${ONCELIK:-4} YER_BEKLE=3600
cd $D && python3 -I - "$ad" <<'P' || exit 1
import re,sys,importlib.util
s=open('/root/destek-ortam/254-hazirlik/d1t2/mutant.py',encoding='utf-8').read()
i=s.index(f"'{sys.argv[1]}':("); r=re.match(r"'[^']+':\((\w+),'(.*?)','(.*?)'\),?\n",s[i:],re.S)
dosya=re.search(rf"^{r.group(1)}\s*=\s*['\"]([^'\"]+)",s,re.M)
yol=dosya.group(1) if dosya else {'R':'server/lib/devir/plan-reader.mjs'}[r.group(1)]
p='/root/destek-ortam/ana-yk/d1t2-mut/'+yol.replace('/root/destek-ortam/ana-yk/d1t2-mut/','')
k=open(p,encoding='utf-8').read(); assert k.count(r.group(2))==1,(k.count(r.group(2)),r.group(2)[:80])
open(p,'w',encoding='utf-8').write(k.replace(r.group(2),r.group(3))); print('mutant yazıldı',p)
P
git -C $M diff --stat -- server | tail -1
kos() { # tohum ikinci env…
  local t=$1 i=$2; shift 2; export TMPDIR=$D/tmp/m15-$t; mkdir -p $TMPDIR
  local atla=$(grep "tohum $t bitti" $D/cikti-r/ekran-c.ozet | tail -1 | sed 's/.*atla=\[\([^]]*\)\].*/\1/')
  env "$@" ATLA="$atla" KILITSIZ=0 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node --no-warnings $D/kos.mjs $M 1 $t 24 $D/cikti-m15/$t.json $i > $D/cikti-m15/$t.gunluk 2>&1; }
( for t in 115 117 118 119 111 112; do kos $t 0 EKRAN=2 ALISSIZ=1 OCAK=1; done ) &
( for t in 116 120 121 113; do kos $t 1 EKRAN=1 ALISSIZ=1 OCAK=1; done ) &
( for t in 101 102 103 124; do kos $t 0 OCAK=1; done; for t in 114 122 123; do kos $t 1 EKRAN=2 ALISSIZ=1; done ) & wait
git -C $M checkout -q -- server; git -C $M status -s | head -3
python3 -I - <<'P'
import json,os
D='/root/destek-ortam/254-hazirlik/d1t2/'; n=f=0
for t in (115,117,118,119,111,112,116,120,121,113,101,102,103,124,114,122,123):
    p=D+f'cikti-m15/{t}.json'; q=D+f'cikti-r/y1-{t}.json'
    if not os.path.exists(p): print(t,'ÇIKTI YOK'); continue
    a,b=json.load(open(p)),json.load(open(q))
    if a.get('hata') or b.get('hata'): print(t,'HATA',str(a.get('hata'))[:120],'|',str(b.get('hata'))[:80])
    for et in b['oku']:
        for c,o in b['oku'][et].items():
            n+=1; z=(a['oku'].get(et) or {}).get(c) or {}
            d=[k for k in o if o[k]!=z.get(k)]
            if d: f+=1; print(t,et,c,d[:8])
print('okuma',n,'farklı',f)
P
