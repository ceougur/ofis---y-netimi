#!/bin/bash
# hucre2-kos.sh <kod kökü> <etiket>: üç kipi sırayla koşar, sonra karşılaştırır.
P=/root/destek-ortam/254-hazirlik/dalga1/para; cd $P; export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 KOK=$1; O=$P/tmp/h2-$2; mkdir -p $O
for k in ${KIPLER:-devirsiz kilitli devirli}; do mkdir -p $O/t-$k; ( KIP=$k TMPDIR=$O/t-$k timeout 200 node deneme/hucre2.mjs $O/$k.json > $O/$k.out 2>&1; echo "çıkış $?" >> $O/$k.out ) & done; wait
tail -qn 2 $O/*.out | cut -c1-900; [ -n "$KIPLER" ] && exit 0
python3 -I - $O <<'PY'
import json,sys
o=sys.argv[1]; R={k:json.load(open(f'{o}/{k}.json')) for k in('devirsiz','kilitli','devirli')}
for h in R['devirsiz']:
    if h.startswith('_'): continue
    for g in R['devirsiz'][h]:
        x,y,z=(R[k].get(h,{}).get(g) for k in('devirsiz','kilitli','devirli'))
        if g=='01-12' or not(x==y==z): print(f"{h:4} {g} {'=' if x==z else ('~' if y==z else '≠')} devirsiz {x}"+(f"\n{'':12}kilitli  {y}" if y!=x else '')+(f"\n{'':12}devirli  {z}" if z!=x else ''))
PY
