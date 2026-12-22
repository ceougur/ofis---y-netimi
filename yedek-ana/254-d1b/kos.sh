#!/bin/bash
# Kullanım: kos.sh <kod kopyası> <çıktı klasörü>  → üç kip aynı anda, sonra karşılaştırma
A=$1; O=$2; H=$(cd "$(dirname "$0")" && pwd); mkdir -p "$O"
for k in devirsiz kilitli devirli; do mkdir -p "$O/tmp-$k"; ( FARK_AGAC=$A KIP=$k TZ=Europe/Istanbul TMPDIR="$O/tmp-$k" HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 150 node "$H/hucre.mjs" "$O/$k.json" > "$O/$k.out" 2>&1; echo "çıkış $?" >> "$O/$k.out" ) & done; wait
tail -qn 2 "$O"/devirsiz.out "$O"/kilitli.out "$O"/devirli.out | cut -c1-700
python3 -I - "$O" <<'PY'
import json,sys
o=sys.argv[1]; R={k:json.load(open(f'{o}/{k}.json')) for k in('devirsiz','kilitli','devirli')}
for h in R['devirsiz']:
    if h.startswith('_'): print(h,[R[k].get(h) for k in R]); continue
    for g in R['devirsiz'][h]:
        x,y,z=(R[k].get(h,{}).get(g) for k in('devirsiz','kilitli','devirli'))
        if g=='01-10' or not(x==y==z): print(f"{h:4} {g} {'=' if x==z else '≠'} devirsiz {x}"+(f"\n{'':12}kilitli {y}" if y!=x else '')+(f"\n{'':12}devirli {z}" if z!=x else ''))
PY
