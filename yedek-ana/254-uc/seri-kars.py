# seri-kars.py <yeni etiket> <önceki etiket> [ayrinti] — 19 seri: r-<yeni> ↔ r-<önceki> ↔ devredilmemiş ikiz ↔ 2.5.3; müşteri başına düzelen / bozulan ve 2.5.3'te doğruyken yanlış
import json, os, sys
D='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2'; IK='/root/destek-ortam/dk-ik2/cikti'
A,B=sys.argv[1:3]; ayr=len(sys.argv)>3
def yukle(p):
    if not os.path.exists(p): return None
    J=json.load(open(p))
    for g in J['oku']:
        for r in J['oku'][g]['cari'].values(): r['acikFat']=sorted(r['acikFat'])
    return J
T=dict(musteri=0,duzelen=0,bozulan=0,d253=0,g253=0,yanA=0,yanB=0,yan253=0)
for f in sorted(os.listdir(f'{D}/r-{A}')):
    seri=f.split('-')[0]
    a=yukle(f'{D}/r-{A}/{f}'); b=yukle(f'{D}/r-{B}/{f}') or yukle(f'{D}/r-{B}/{seri}-deneme.json') or yukle(f'{D}/r-{B}/{seri}-yeni.json'); i=yukle(f'{IK}/{seri}-ikiz.json'); s=yukle(f'{IK}/{seri}-s253.json')
    if not (a and i): print(seri,'eksik'); continue
    C={}
    for g in i['oku']:
        if g not in a['oku']: continue
        for c,row in i['oku'][g]['cari'].items():
            x=a['oku'][g]['cari'].get(c); y=b and b['oku'].get(g,{}).get('cari',{}).get(c); z=s and s['oku'].get(g,{}).get('cari',{}).get(c)
            r=C.setdefault(c,dict(A=[],B=[],S=[]))
            for k in row:
                if k=='wa': continue
                if x is None or x.get(k)!=row[k]: r['A'].append((g[5:],k))
                if y is not None and y.get(k)!=row[k]: r['B'].append((g[5:],k))
                if z is not None and k in z and z.get(k)!=row[k]: r['S'].append((g[5:],k))
    duz=[c for c,r in C.items() if set(r['B'])-set(r['A']) and not set(r['A'])-set(r['B'])]
    boz=[c for c,r in C.items() if set(r['A'])-set(r['B'])] if b else []
    ger=[c for c,r in C.items() if s and set(r['A'])-set(r['S'])]
    ii=[c for c,r in C.items() if s and set(r['S'])-set(r['A'])]
    print(f"{seri}: müşteri {len(C)} · düzelen {len(duz)} bozulan {len(boz)} · 2.5.3 yanlış→doğru {len(ii)}, doğru→yanlış {len(ger)} · ayrılan yeni {sum(1 for r in C.values() if r['A'])} önceki {sum(1 for r in C.values() if r['B'])} 2.5.3 {sum(1 for r in C.values() if r['S'])} · mutabakat {sorted({str(v)[:14] for v in a['mutabakat'].values()})}")
    for c in boz: print('   BOZULAN',c,sorted(set(C[c]['A'])-set(C[c]['B']))[:8])
    if ayr:
        for c in ger: print('   2.5.3 doğru',c,sorted(set(C[c]['A'])-set(C[c]['S']))[:6])
    for k,v in dict(musteri=len(C),duzelen=len(duz),bozulan=len(boz),d253=len(ii),g253=len(ger),yanA=sum(1 for r in C.values() if r['A']),yanB=sum(1 for r in C.values() if r['B']),yan253=sum(1 for r in C.values() if r['S'])).items(): T[k]+=v
print('TOPLAM',T)
