# b1-goster.py — B1 örnekleri: ikiz ↔ sürümler (Gecikmiş/adet · kart kalanları)
import json,os,sys
T=sys.argv[1:] or ['ikiz','s253','eski','once','yeni','deneme']
J={t:json.load(open(f'cikti/b1-{t}.json')) for t in T if os.path.exists(f'cikti/b1-{t}.json')}
print('mutabakat',{t:sorted(set(J[t]['mutabakat'].values())) for t in J})
gun=list(J['ikiz']['oku']); hata={}
for t in J:
    for c,l in J[t]['adim'].items():
        for x in l:
            if not x.endswith(' ok'): hata.setdefault(c,[]).append((t,x[:90]))
print('reddedilen adım',hata)
ozet={t:[0,0] for t in J}
for c in J['ikiz']['oku'][gun[0]]['cari']:
    k=c.split()[-1][:-1]
    for g in gun:
        r={t:J[t]['oku'][g]['cari'][c] for t in J}
        f=lambda x:(x['gec'],x['gecAdet'],x['kartKalan'],x['bakiye'],x['supheli'],x['tak'])
        al=[t for t in r if f(r[t])!=f(r['ikiz'])]
        for t in al: ozet[t][0]+=1; ozet[t][1]+= r[t]['gec']!=r['ikiz']['gec']
        if al: print(k,g[5:],' | '.join(f"{t} {'≠' if t in al else '='} gec {r[t]['gec']/100:g}/{r[t]['gecAdet']} kalan {'+'.join(f'{v/100:g}' for v in r[t]['kartKalan'])}" for t in r))
print('ikizden ayrılan okuma / Gecikmiş yanlış',ozet)
