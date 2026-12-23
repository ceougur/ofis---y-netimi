# goster.py <A> <B> <tohum:no …> — adımlar + ikiz / A / B / 2.5.3 okumaları (yalnız farklı alanlar)
import json,sys
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'; A,B=sys.argv[1:3]
for x in sys.argv[3:]:
    t,n=x.split(':'); no=f'{t}-{n}' if not n.startswith(('U','W','R','P','A')) else n
    S,Y,E=(json.load(open(f'{C}{t}-{k}.json')) for k in('yeni-siz',f'{A}-li',f'{B}-li'))
    try: Z=json.load(open(f'{C}{t}-s253-li.json'))
    except Exception: Z=None
    s=S['sonuc'][no]; print('==',no); print('  ',' | '.join(' '.join(str(v) for v in (a if isinstance(a,list) else [json.dumps(a,ensure_ascii=False)])) for a in s.get('adim',s['ret']))[:900])
    son=None
    for g in s['gun']:
        f=[q for q in s['gun'][g] if q!='takvim' and (s['gun'][g][q]!=Y['sonuc'][no]['gun'][g][q])]
        f=[q for q in f if q in('gecikmis','adet','kart','supheli','acikF','bakiye')]
        if f and f!=son:
            son=f
            for q in f: print('  ',g[5:],q,'\n      ikiz',s['gun'][g][q],'\n     ',A,Y['sonuc'][no]['gun'][g][q],'\n     ',B,E['sonuc'][no]['gun'][g][q],'\n      2.5.3',Z['sonuc'][no]['gun'][g][q] if Z else '')
