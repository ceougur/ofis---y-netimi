# kalan.py <A> <tohum …> — A kodunda ikizden (devirsiz) ayrılan müşteriler: alanlar, günler; kart no sütunu ve satır sırası sayılmaz
import json,sys
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'; A=sys.argv[1]
def n(f,v):
    if f=='tkart': return sorted(q.split('|',1)[1] for q in v)
    if f=='takvim': return sorted(q.split(' ',1)[1] for q in v)
    return v
for t in sys.argv[2:]:
    S=json.load(open(f'{C}{t}-yeni-siz.json'))['sonuc']; Y=json.load(open(f'{C}{t}-{A}-li.json'))['sonuc']
    for no in S:
        d={}
        for g in S[no]['gun']:
            for f in S[no]['gun'][g]:
                if n(f,S[no]['gun'][g][f])!=n(f,Y[no]['gun'][g][f]): d.setdefault(f,[]).append(g[5:])
        if d:
            g=[x for x in S[no]['gun'] if x[5:] in next(iter(d.values()))][-1]; s,y=S[no]['gun'][g],Y[no]['gun'][g]
            print(no,{k:len(v) for k,v in d.items()},'|',g[5:],'ikiz gec',s['gecikmis'],s['adet'],s['kart'],'↔',y['gecikmis'],y['adet'],y['kart'])
