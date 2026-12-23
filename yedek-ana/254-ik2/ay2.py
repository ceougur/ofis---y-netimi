# ay2.py <seri> <cari> <alanlar> — bağımsız kontrolün serisi: değerler (ikiz, s253, eski, yeni, deneme)
import json,sys,os
E='/root/destek-ortam/dk-ik2/cikti'
ad,c,al=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
J={}
for t in ('ikiz','s253','eski','yeni','deneme'):
    f=f'r/{ad}-{t}.json' if t=='deneme' else f'{E}/{ad}-{t}.json'
    if os.path.exists(f): J[t]=json.load(open(f))
C=f'Cari {c}'
print(J['ikiz']['adim'].get(C) or J['yeni']['adim'].get(C))
m=J['ikiz']['meta'].get(C,{}); print(json.dumps(m,ensure_ascii=False)[:1600])
for g in J['ikiz']['oku']:
    for a in al:
        v={t:J[t]['oku'][g]['cari'][C][a] for t in J}
        gr={}
        for t,x in v.items(): gr.setdefault(json.dumps(x,ensure_ascii=False),[]).append(t)
        if len(gr)==1: print(g[5:],a,'HEPSİ',next(iter(gr))[:240]); continue
        for x,ts in gr.items(): print(g[5:],a,'/'.join(ts),x[:330])
