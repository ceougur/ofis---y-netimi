# ayri.py <seri> <A> <B> <no …> — A'da ikizle aynı olup B'de ayrılan alanlar (ve tersi), değerleriyle
import json,sys
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'; t,A,B=sys.argv[1:4]
def n(f,v):
    if f=='tkart': return sorted(q.split('|',1)[1] for q in v)
    if f=='takvim': return sorted(q.split(' ',1)[1] for q in v)
    return v
S,X,Y=(json.load(open(f'{C}{t}-{k}.json'))['sonuc'] for k in ('yeni-siz',f'{A}-li',f'{B}-li'))
for no in sys.argv[4:] or list(S):
    for g in S[no]['gun']:
        for f in S[no]['gun'][g]:
            s,x,y=(n(f,q[no]['gun'][g].get(f)) for q in (S,X,Y))
            if (x==s)!=(y==s): print(no,g[5:],f,'BOZDU' if x==s else 'düzeltti','| ikiz',str(s)[:230],'|',A,str(x)[:230],'|',B,str(y)[:230])
