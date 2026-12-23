# ozet.py <önek> [cari,…] — ikiz ↔ öbür sürümler: her cari için ikizden ayrılan okuma sayısı ve alanlar
import json,sys
on=sys.argv[1]; ads=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else None; tur=(sys.argv[3] if len(sys.argv)>3 else 'eski yeni s253').split()
J={t:json.load(open(f'cikti/{on}-{t}.json')) for t in ['ikiz']+tur}
print('mutabakat',{t:sorted(set(J[t]['mutabakat'].values())) for t in J})
gun=list(J['ikiz']['oku']); car=list(J['ikiz']['oku'][gun[0]]['cari'])
for c in car:
    k=c.split()[-1][:-1]
    if ads and k not in ads: continue
    s=[]
    for t in tur:
        f={}
        for g in gun:
            a=J['ikiz']['oku'][g]['cari'][c]; b=J[t]['oku'][g]['cari'][c]
            for x in a:
                if x=='wa':
                    p=[a[x][i] for i in (0,1,2)] if a[x] else None; q=[b[x][i] for i in (0,1,2)] if b[x] else None
                    if p!=q: f.setdefault('wa',[]).append(g[5:])
                elif a[x]!=b[x]: f.setdefault(x,[]).append(g[5:])
        s.append(f"{t}: "+(' '.join(f"{x}({len(v)})" for x,v in f.items()) or 'AYNI'))
    print(k,' || '.join(s))
