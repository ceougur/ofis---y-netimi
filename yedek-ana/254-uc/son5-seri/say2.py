# say2.py <tohum…> — eski sürümle devredilmiş dosya: o sürümün kendisi (kendi) ↔ yeni (4a ile aynı) ikizle: düzelen / bozulan sayısı ve bozulan müşteriler
import json,collections,sys
K='/root/destek-ortam/ana-yk/ek-tmp/son5-seri/cikti/'
def y(t,n):
    try: return json.load(open(f'{K}t{t}-{n}.json'))
    except Exception: return None
def norm(r,f):
    v=r[f]
    if f=='vt':
        d=collections.Counter()
        for x in v: a=x.split(' '); d[(a[0],a[2])]+=round(float(a[1])*100)
        return sorted(d.items())
    if f=='yas': return [x.replace('~~','~') for x in v]
    return v
for t in sys.argv[1:]:
    i=y(t,'ikiz')
    for h,ad in (('u','2.5.3'),('w','2.5.2')):
        o=y(t,h+'-kendi'); n=y(t,h+'-son') or y(t,h+'-yeni')
        if not o or not n: continue
        c=collections.Counter(); B=collections.defaultdict(set)
        for g in i['okuma']:
            for m in i['okuma'][g]['R']:
                for f in ('bakiye','gecikmis','kart','kayit','vt','yas'):
                    a,b,z=(norm(q['okuma'][g]['R'][m],f) for q in (i,o,n))
                    if b==a and z!=a: c[(f,'BOZULAN')]+=1; B[f].add(m)
                    elif b!=a and z==a: c[(f,'düzelen')]+=1
                    elif b!=a: c[(f,'ikisi yanlış')]+=1
                    else: c[(f,'ikisi doğru')]+=1
        print(t,ad,'ile devredilmiş ·',' · '.join(f'{f} '+'/'.join(str(c[(f,k)]) for k in ('ikisi doğru','düzelen','ikisi yanlış','BOZULAN')) for f in ('bakiye','gecikmis','kart','kayit','vt','yas')))
        for f in B: print('    BOZULAN',f,sorted(B[f],key=int))
