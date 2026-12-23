# alanlar.py <önek …> — hedefli seriler: hangi alan kaç müşteri-günde ikizden ayrılıyor (sürüm sürüm)
import json,sys,collections
for ad in sys.argv[1:]:
    J={t:json.load(open(f'cikti/{ad}-{t}.json')) for t in ('ikiz','s253','yeni','f2b','deneme')}
    print('==',ad)
    for t in ('s253','yeni','f2b','deneme'):
        h=collections.Counter(); m=collections.defaultdict(set)
        for g in J['ikiz']['oku']:
            for c,a in J['ikiz']['oku'][g]['cari'].items():
                b=J[t]['oku'][g]['cari'][c]
                for k in a:
                    if k in('takvim','ileti'): continue
                    x,y=a[k],b[k]
                    if k=='wa': x,y=(x[:3] if x else None),(y[:3] if y else None)
                    if x!=y: h[k]+=1; m[k].add(c)
        print(t,{k:(v,len(m[k])) for k,v in h.most_common()})
