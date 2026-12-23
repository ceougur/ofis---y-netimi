#!/bin/bash
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul ONCELIK=3 YER_BEKLE=7000 DENEME=/root/destek-ortam/ana-yk/d2t2-eski
for x in "yeni ikiz f17-ikiz" "yeni devirli f17-son" "deneme devirli f17-once" "s253 devirli f17-s253" "eski devirli f17-eski"; do set -- $x; (mkdir -p tmp/$3; TMPDIR=$PWD/tmp/$3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node f.mjs $1 $2 cikti/$3.json > cikti/$3.txt 2>&1; echo "$3 $?") & done; wait
python3 -I - <<'PY'
import json
J={t:json.load(open(f'cikti/f17-{t}.json')) for t in ('ikiz','son','once','eski','s253')}
for c in ('F14','F17','F18','F19','F20','F21'):
    ad=f'Cari {c}x'
    for g in J['ikiz']['oku']:
        r={t:J[t]['oku'][g]['cari'][ad] for t in J}
        if len({json.dumps([r[t][k] for k in ('gec','kartKalan','bakiye')]) for t in r})>1 or g=='2027-01-20': print(c,g[5:],' · '.join(f"{t} {r[t]['gec']/100:g} {'+'.join(str(v//100) for v in r[t]['kartKalan'])}" for t in r))
PY
