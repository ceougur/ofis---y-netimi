# son.py <tohum…> — son kod ↔ önceki kod (kendi devrinde 4b, eski sürümün devrinde 4a), her alan bire bir; ikizle doğru / yanlış; geriye tarihli kartlı müşteriler ayrıca
import json,sys,collections,re
K='/root/destek-ortam/ana-yk/ek-tmp/son5-seri/cikti/'
y=lambda t,n: json.load(open(f'{K}t{t}-{n}.json'))
A=['bakiye','gecikmis','kuyruk','kart','kayit','vt','yas','af']
def norm(r,f):
    v=r[f]
    if f=='vt':
        d=collections.Counter()
        for x in v: a=x.split(' '); d[(a[0],a[2])]+=round(float(a[1])*100)
        return sorted(d.items())
    if f=='af': return [re.sub(r'(FIS|A)[0-9A-F]{8,14}-?','A-',x) for x in v]
    if f=='yas': return [x.replace('~~','~') for x in v]
    return v
for t in sys.argv[1:]:
    son='yeni' if t.startswith('y') else 'son'; t=t.lstrip('y'); i=y(t,'ikiz')
    for ad,a,b in (('2.5.4 devri: 4b','devir-4b','devir-'+son),('2.5.3 devri: 4a','u-4a','u-'+son),('2.5.2 devri: 4a','w-4a','w-'+son)):
        p,q=y(t,a),y(t,b); F=[]; ik=collections.Counter()
        for g in q['okuma']:
            for m in q['okuma'][g]['R']:
                for f in A:
                    u,v,w=(norm(z['okuma'][g]['R'][m],f) for z in (p,q,i))
                    if u!=v: F.append((g[5:],m,f,'ikiz='+str(w)[:90],'önce='+str(u)[:90],'son='+str(v)[:90],'BOZULAN' if u==w else 'düzelen' if v==w else 'ikisi yanlış'))
                    if f in ('bakiye','gecikmis','kuyruk','kart','kayit','vt'): ik['aynı' if v==w else 'fark']+=1
        print(t,ad,'→ son: fark',len(F),'· mizan aynı',all(p['okuma'][g]['mizan']==q['okuma'][g]['mizan'] for g in q['okuma']),'· red aynı',p['hata']==q['hata'],'· ikizle',dict(ik))
        for x in F[:14]: print('   ',*x)
