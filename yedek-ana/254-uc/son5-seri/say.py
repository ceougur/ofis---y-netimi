# say.py <tohum> … — ikizle karşılaştırma: kendi devri (4b → yeni) ve eski sürümün devri (o sürüm / 4a → yeni). Bozulan = önceki doğru, yeni yanlış.
import json,sys,collections
K='/root/destek-ortam/ana-yk/ek-tmp/son5-seri/cikti/'
def y(t,n):
    try: return json.load(open(f'{K}t{t}-{n}.json'))
    except Exception as e: return None
ALAN=['bakiye','gecikmis','kuyruk','kart','kayit','vt']
def norm(r,f):
    v=r[f]
    if f=='vt':
        d=collections.Counter()
        for x in v: a=x.split(' '); d[(a[0],a[2])]+=round(float(a[1])*100)
        return sorted(d.items())
    return v
top=collections.Counter()
for t in sys.argv[1:]:
    ikiz=y(t,'ikiz')
    if not ikiz: print(t,'ikiz yok'); continue
    def uc(ad,once,yeni):
        a,b=y(t,once),y(t,yeni)
        if not a or not b: print(t,ad,'YOK',once,bool(a),yeni,bool(b)); return
        for g in b['okuma']:
            if a['okuma'][g]['mutabakat']!=True or b['okuma'][g]['mutabakat']!=True: print(t,ad,g,'MUTABAKAT',a['okuma'][g]['bozuk'],b['okuma'][g]['bozuk'])
            for m in b['okuma'][g]['R']:
                for f in ALAN:
                    i,x,z=(norm(q['okuma'][g]['R'][m],f) for q in (ikiz,a,b))
                    k='ayni-dogru' if x==i and z==i else 'BOZULAN' if x==i else 'duzelen' if z==i else 'ikisi-yanlis-ayni' if x==z else 'ikisi-yanlis-FARKLI'
                    top[(ad,f,k)]+=1
                    if k in('BOZULAN','ikisi-yanlis-FARKLI') : print(t,ad,g[5:],'cari',m,f,'ikiz',str(i)[:70],'| önce',str(x)[:70],'| yeni',str(z)[:70],k)
    uc('2.5.4 devri: 4b→yeni','devir-4b','devir-yeni')
    uc('2.5.3 devri: 2.5.3→yeni','u-kendi','u-yeni'); uc('2.5.3 devri: 4a→yeni','u-4a','u-yeni')
    uc('2.5.2 devri: 2.5.2→yeni','w-kendi','w-yeni'); uc('2.5.2 devri: 4a→yeni','w-4a','w-yeni')
    d=y(t,'devir-yeni')
    fark=[(g[5:],m,f) for g in d['okuma'] for m in d['okuma'][g]['R'] for f in ALAN if norm(d['okuma'][g]['R'][m],f)!=norm(ikiz['okuma'][g]['R'][m],f)]
    print(t,'yeni devir ↔ ikiz fark',len(fark),fark[:12])
print()
adlar=sorted({k[0] for k in top})
for ad in adlar:
    for f in ALAN:
        s={k[2]:v for k,v in top.items() if k[0]==ad and k[1]==f}
        if set(s)-{'ayni-dogru'}: print(f'{ad:28} {f:9}',s)
