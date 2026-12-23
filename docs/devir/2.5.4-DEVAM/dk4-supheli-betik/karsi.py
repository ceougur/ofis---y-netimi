import json,sys,collections,re
K='/root/destek-ortam/dk4-supheli/cikti/'
T=sys.argv[1]
def y(n):
    try: return json.load(open(f'{K}t{T}-{n}.json'))
    except Exception as e: print('YOK',n,e); return None
def norm(r,f):
    v=r[f]
    if f=='vt':
        d=collections.Counter()
        for x in v: a=x.split(' '); d[(a[0],a[2])]+=round(float(a[1])*100)
        return sorted(d.items())
    if f=='af': return [re.sub(r'A[0-9A-F]{12}-','A-',x) for x in v]
    if f=='yas': return [x.replace('~~','~') for x in v]
    return v
F=['bakiye','gecikmis','kuyruk','kart','kayit','af','yas','vt']
iy,ie,dy,de=y('ikiz-yeni'),y('ikiz-eski'),y('devir-yeni'),y('devir-eski')
if iy and ie:
    fark=[(g,m,f) for g in iy['okuma'] for m in iy['okuma'][g]['R'] for f in F if norm(iy['okuma'][g]['R'][m],f)!=norm(ie['okuma'][g]['R'][m],f)]
    print('IKIZ eski<->yeni fark',len(fark),fark[:5],'mizan',[iy['okuma'][g]['mizan']==ie['okuma'][g]['mizan'] for g in iy['okuma']],'hata',iy['hata']==ie['hata'])
def uc(ad,ikiz,eski,yeni,u=None):
    print('==',ad); s=collections.defaultdict(lambda: collections.defaultdict(set))
    for g in yeni['okuma']:
        if g not in ikiz['okuma']: continue
        for m in yeni['okuma'][g]['R']:
            for f in F:
                a,b,c=norm(ikiz['okuma'][g]['R'][m],f),norm(eski['okuma'][g]['R'][m],f),norm(yeni['okuma'][g]['R'][m],f)
                d=norm(u['okuma'][g]['R'][m],f) if u and g in u['okuma'] else None
                k=('E=' if b==a else 'E!')+('Y=' if c==a else 'Y!')+('' if d is None else ('U=' if d==a else 'U!'))+(' e==y' if b==c else '')
                s[k][f].add((g[5:],m))
    for k in sorted(s):
        print(k,{f:(len(v),sorted({m for _,m in v})[:40]) if ('!' in k) else len(v) for f,v in s[k].items()})
    for g in yeni['okuma']:
        if g in ikiz['okuma']: print(g,'mizan ikiz/eski/yeni',ikiz['okuma'][g]['mizan'],eski['okuma'][g]['mizan'],yeni['okuma'][g]['mizan'],'mutabakat',ikiz['okuma'][g]['mutabakat'],eski['okuma'][g]['mutabakat'],yeni['okuma'][g]['mutabakat'], 'aylar=',ikiz['okuma'][g]['aylar']==yeni['okuma'][g]['aylar'])
    dif=[(m,i,ikiz['hata'].get(m,{}).get(i),eski['hata'].get(m,{}).get(i),yeni['hata'].get(m,{}).get(i)) for m in set(ikiz['hata'])|set(yeni['hata'])|set(eski['hata']) for i in set(ikiz['hata'].get(m,{}))|set(yeni['hata'].get(m,{}))|set(eski['hata'].get(m,{})) if not(ikiz['hata'].get(m,{}).get(i)==eski['hata'].get(m,{}).get(i)==yeni['hata'].get(m,{}).get(i))]
    for x in dif[:12]: print('KABUL/RET',[str(z)[:170] for z in x])
uc('kendi devri',iy,de,dy)
se,sy,su=y('s-eski'),y('s-yeni'),y('s-u253')
if se and sy: uc('2.5.3 devri',iy,se,sy,su)
hs=[(m,i,v) for m,h in iy['hata'].items() for i,v in h.items() if v!='boş']
print('ikiz ret',len(hs),[ (m,i,v[:140]) for m,i,v in hs[:8]], 'boş',sum(v=='boş' for h in iy['hata'].values() for v in h.values()))
