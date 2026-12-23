# kiyas-r.py <önek+tohum …> — ikiz ↔ yeni ↔ s253 ↔ deneme: müşteri-gün sayıları; Gecikmiş ve bütün alanlar
import json,sys,os
ESK='/root/destek-ortam/dk-ik2/cikti'; YER='r'
def oku(ad,t):
    f=f'{YER}/{ad}-{t}.json' if t in('deneme',) else f'{ESK}/{ad}-{t}.json'
    return json.load(open(f)) if os.path.exists(f) else None
top={}
for ad in sys.argv[1:]:
    J={t:oku(ad,t) for t in ('ikiz','eski','yeni','s253','deneme')}; J={t:x for t,x in J.items() if x}
    if 'deneme' not in J: print(ad,'deneme YOK'); continue
    kot=[];iyi=[];say={t:0 for t in J if t!='ikiz'}; gs={t:0 for t in J if t!='ikiz'}; n=0
    for g in J['ikiz']['oku']:
        for c,a in J['ikiz']['oku'][g]['cari'].items():
            n+=1
            def fark(t):
                b=J[t]['oku'][g]['cari'][c]
                f=[k for k in a if (k!='wa' and a[k]!=b[k]) or (k=='wa' and (a[k][:3] if a[k] else None)!=(b[k][:3] if b[k] else None))]
                return f
            F={t:fark(t) for t in say}
            for t in say:
                say[t]+=bool(F[t]); gs[t]+='gec' in F[t]
            for t in say:
                if t=='deneme': continue
                ek=[k for k in F['deneme'] if k not in F[t]]
                if ek: kot.append((t,c,g[5:] if g[:4]=='2027' else g,ek,a.get('gec'),J['deneme']['oku'][g]['cari'][c]['gec'],J[t]['oku'][g]['cari'][c]['gec']))
    print(ad,'müşteri-gün',n,'| ikizden ayrılan',say,'| Gecikmiş ayrılan',gs,'| mutabakat',set(J['deneme']['mutabakat'].values()))
    for x in kot: 
        if '-v' in os.environ.get('AC',''): print('   KÖTÜLEŞEN',x)
    s={}
    for x in kot: s.setdefault(x[0],set()).add((x[1],'gec' if 'gec' in x[3] else 'öbür'))
    print('   denemede olup o sürümde olmayan fark (müşteri):',{t:(len(v),sorted(v)[:8]) for t,v in s.items()})
