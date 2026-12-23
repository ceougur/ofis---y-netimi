# g-goster.py <tohum> <müşteri no> — bir müşterinin bütün sürümlerdeki adım yanıtları ve okumaları (aynı olan ardışık günler atlanır)
import json,sys
t,n=sys.argv[1],int(sys.argv[2]); c=f'Cari {t}-{n:03d}x'
J={x:json.load(open(f'cikti/g{t}-{x}.json')) for x in ('ikiz','s253','b7','once','son')}
for a in J['ikiz']['meta'][c]['adim']: print('  ',{k:v for k,v in a.items()})
I=J['ikiz']['adim'][c]
for x in J:
    d=[(p,q) for p,q in zip(I,J[x]['adim'][c]) if p!=q]
    print(x,'yanıt farkı',d if x!='ikiz' else I)
son={}
for g in J['ikiz']['oku']:
    for x in J:
        r=J[x]['oku'][g]['cari'][c]; s=f"bak {r['bakiye']//100} gec {r['gec']/100:g} şüp {r['supheli']/100:g} kal {[v/100 for v in r['kartKalan']]} "+' | '.join('/'.join(f"{q.split(':')[0][5:]}={int(q.split(':')[2])//100}" for q in k) for k in r['tak'])
        if son.get(x)!=s: print(g[5:],f'{x:5}',s)
        son[x]=s
