#!/bin/bash
# dkd1-tohum.sh <N> <tohum…> — önceki bağımsız kontrolün (dk-d1) iki kodda da duran devirleri düzeltilmiş kodda; + tohum 102 C14 yayındaki 2.5.3'ün kendisinde (BM-254-IKI-KOSE kaydının denetimi)
D=/root/destek-ortam/254-hazirlik/d1t2; Y=/root/destek-ortam/ana-yk/d1t2-254; N=$1; shift
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul YER_BEKLE=7200 ONCELIK=5
for t in "$@"; do export TMPDIR=$D/tmp/dkd1-$t; mkdir -p $TMPDIR
  bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node --no-warnings /root/destek-ortam/dk-d1/betik/kos.mjs $Y 1 $t $N $D/cikti-dk/y-$t.json 1 > $D/cikti-dk/y-$t.gunluk 2>&1; echo "tohum $t çıkış $?"; rm -rf "$D/tmp/dkd1-$t"
  python3 -I -c "
import json,sys
d=json.load(open('$D/cikti-dk/y-$t.json')); v=d.get('devir') or {}
print('  hata', str(d.get('hata'))[:80], '| devir', v.get('state'), [ (n.get('baslik'), n.get('neOldu','')[:400]) for n in v.get('nedenler') or []], '| devir2', (d.get('devir2') or {}).get('state'))"
done
YENI=/root/destek-ortam/ana-yk/son3 bash $D/c14.sh 102 C14 > $D/cikti-dk/c14-253.txt 2>&1; grep -m3 "DURDU\|hata\|^==" $D/cikti-dk/c14-253.txt | cut -c1-500
