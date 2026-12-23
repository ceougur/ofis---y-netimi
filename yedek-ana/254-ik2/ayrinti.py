# ayrinti.py <önek> <cari> <alanlar> <sürümler> — okuma günü başına değerler
import json,sys
on,c,al,tur=sys.argv[1],sys.argv[2],sys.argv[3].split(','),sys.argv[4].split()
J={t:json.load(open(f'cikti/{on}-{t}.json')) for t in tur}
ad=f'Cari {c}x'
print(J[tur[0]]['adim'].get(ad))
for g in J[tur[0]]['oku']:
    for a in al:
        v={t:J[t]['oku'][g]['cari'][ad][a] for t in tur}
        if len({json.dumps(x) for x in v.values()})==1: print(g[5:],a,'HEPSİ',json.dumps(v[tur[0]],ensure_ascii=False)[:260]); continue
        for t in tur: print(g[5:],a,t,json.dumps(v[t],ensure_ascii=False)[:300])
