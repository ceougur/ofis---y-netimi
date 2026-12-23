# surum.py <tohum…> — 2.5.3'ün kendi devri ↔ 2.5.4'ün kendi devri, ikizle: 2.5.3 doğru → 2.5.4 yanlış olanlar (bu sürümün getirdiği) tek tek
import json,collections,re,sys
K='/root/destek-ortam/ana-yk/ek-tmp/son5-seri/cikti/'
def y(t,n):
    try: return json.load(open(f'{K}t{t}-{n}.json'))
    except Exception: return None
A=['bakiye','gecikmis','kuyruk','kart','kayit','vt','yas']
def norm(r,f):
    v=r[f]
    if f=='vt':
        d=collections.Counter()
        for x in v: a=x.split(' '); d[(a[0],a[2])]+=round(float(a[1])*100)
        return sorted(d.items())
    if f=='yas': return [x.replace('~~','~') for x in v]
    return v
for t in sys.argv[1:]:
    i,u,d,b=y(t,'ikiz'),y(t,'u-kendi'),(y(t,'devir-son') or y(t,'devir-yeni')),y(t,'devir-4b')
    s=collections.Counter(); L=[]
    for g in d['okuma']:
        for m in d['okuma'][g]['R']:
            for f in A:
                a,x,z=(norm(q['okuma'][g]['R'][m],f) for q in (i,u,d))
                k='ikisi-dogru' if x==a==z else '2.5.3 doğru → 2.5.4 YANLIŞ' if x==a else '2.5.3 yanlış → 2.5.4 doğru' if z==a else 'ikisi yanlış'
                s[(f,k)]+=1
                if k.endswith('YANLIŞ') or k=='ikisi yanlış' and f!='yas':
                    w=norm(b['okuma'][g]['R'][m],f) if b else None
                    L.append((k,g[5:],m,f,str(a)[:110],str(x)[:110],str(z)[:110],'' if w is None else ('4b aynı' if w==z else '4b FARKLI '+str(w)[:90])))
    for (f,k),n in sorted(s.items()): print(t,f,k,n)
    for x in sorted(L): print('  ',x)
