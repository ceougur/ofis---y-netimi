# bak4.py <seri> <A> [B …] — ikizden ayrılan alan sayısı (müşteri × alan × gün), sürüm sürüm; kart kalanları yan yana
import json,sys
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'; t=sys.argv[1]; K=sys.argv[2:]
def n(f,v):
    if f=='tkart': return sorted(q.split('|',1)[1] for q in v)
    if f=='takvim': return sorted(q.split(' ',1)[1] for q in v)
    return v
S=json.load(open(f'{C}{t}-yeni-siz.json'))['sonuc']; Q={k:json.load(open(f'{C}{t}-{k}-li.json'))['sonuc'] for k in K}
for no in S:
    d={k:{} for k in K}
    for g in S[no]['gun']:
        for f in S[no]['gun'][g]:
            for k in K:
                y=Q[k][no]['gun'].get(g,{}).get(f)
                if n(f,S[no]['gun'][g][f])!=(n(f,y) if y is not None else None): d[k][f]=d[k].get(f,0)+1
    g=[x for x in S[no]['gun']][0]
    kart=lambda r:' '.join(x.split(':')[0] for x in r['kart'])
    print(no,'| ikiz',kart(S[no]['gun'][g]),'|',' | '.join(f"{k} {kart(Q[k][no]['gun'][g])} fark {sum(d[k].values())} (gec {d[k].get('gecikmis',0)}, adet {d[k].get('adet',0)}, kart {d[k].get('kart',0)}, şüp {d[k].get('supheli',0)})" for k in K))
