# topla.py <yeni etiket> <önceki etiket> <seri …> — bağımsız kontrolün serilerinde müşteri başına: devredilmemiş ikizle aynı olan / ayrılan alan (müşteri × alan × gün); düzelen, bozulan, 2.5.3 doğruyken yanlış
import json,os,sys
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'; A,B=sys.argv[1:3]
def n(f,v):
    if v is None: return None
    if f=='tkart': return sorted(q.split('|',1)[1] for q in v)
    if f=='takvim': return sorted(q.split(' ',1)[1] for q in v)
    return v
T=dict(musteri=0,duz=0,boz=0,g253=0,g253_onceki=0); PARA=('gecikmis','kart','supheli','bakiye')
for t in sys.argv[3:]:
    if not all(os.path.exists(f'{C}{t}-{k}') for k in ('yeni-siz.json',f'{A}-li.json',f'{B}-li.json')): print(t,'eksik'); continue
    S=json.load(open(f'{C}{t}-yeni-siz.json'))['sonuc']; Q={k:json.load(open(f'{C}{t}-{k}-li.json'))['sonuc'] for k in (A,B,'s253')}
    for no in S:
        d={k:set() for k in Q}
        for g in S[no]['gun']:
            for f in S[no]['gun'][g]:
                for k in Q:
                    if n(f,S[no]['gun'][g][f])!=n(f,Q[k].get(no,{}).get('gun',{}).get(g,{}).get(f)): d[k].add((g,f))
        T['musteri']+=1
        yeni=d[A]-d[B]; eski=d[B]-d[A]
        if eski and not yeni: T['duz']+=1
        if yeni: T['boz']+=1; print('BOZULAN',t,no,sorted(yeni)[:6])
        T['g253']+=bool({x for x in d[A]-d['s253'] if x[1] in PARA}); T['g253_onceki']+=bool({x for x in d[B]-d['s253'] if x[1] in PARA})
print(T)
