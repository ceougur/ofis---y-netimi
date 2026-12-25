#!/bin/bash
# kisa.sh <kod kökü> <etiket> : 82 dizilik kısa sınav (44 bugün yanlış + 38 gün sırası denemesinin bozduğu)
Y=/root/destek-ortam/yer-iade-kart-bul; export KOK=$1 TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 YER=4 ONCELIK=6 YER_BEKLE=3000 TMPDIR=$Y/tmp
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hakem/program.mjs $Y/h/kisa.json $Y/h/kisa-$2.json > $Y/h/kisa-$2.txt 2>&1; echo "çıkış $? $(tail -1 $Y/h/kisa-$2.txt | cut -c1-200)"
python3 -I - $2 <<'PY'
import json,sys
T='/root/destek-ortam/yer-iade-kart-bul/h/'; J=lambda x: json.load(open(T+x)); E=sys.argv[1]
ok=lambda m,p:[round(x) for x in m['gider']]==[round(x) for x in p['gider']] and round(m['bakiye'])==round(p['bakiye'])
D,M,P,A=J('kisa.json'),J('kisa-m.json'),J(f'kisa-{E}.json'),J('kisa-ad.json')
print(E,'düzelen',sum(ok(m,p) for m,p,a in zip(M,P,A) if a[0]=='Y'),'/ 44, bozulan',sum(not ok(m,p) for m,p,a in zip(M,P,A) if a[0]=='B'),'/ 38')
for d,m,p,a in zip(D,M,P,A):
    if not ok(m,p): print(a,' · '.join(f"{e['gun']}:{e['tur']} {e['n']}"+(f">{e['ref']}" if e['tur']=='iade' else '') for e in d),'| model',m['gider'],m['bakiye'],'| program',p['gider'],p['bakiye'],p['olcu'])
PY
