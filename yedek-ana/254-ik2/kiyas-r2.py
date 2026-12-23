# kiyas-r2.py — bütün rastgele seriler: ikiz ↔ 2.5.3 / birlesik7 / şimdiki / deneme-1 (r-f2a) / deneme-2 (r); müşteri-gün, Gecikmiş ve herhangi bir alan
import json,os,sys
ESK='/root/destek-ortam/dk-ik2/cikti'
SER=sys.argv[1:] or 'a11 a12 a13 a14 a15 a16 a17 e22 es29 g25 i23 i31 s27 s28 s33 t21 t32 y24 z26'.split()
def oku(ad,t):
    f={'d1':f'r-f2a/{ad}-deneme.json','d2':f'r/{ad}-deneme.json'}.get(t,f'{ESK}/{ad}-{t}.json')
    return json.load(open(f)) if os.path.exists(f) else None
T=('s253','eski','yeni','d1','d2')
top={t:[0,0] for t in T}; tn=0; yok={}
satir=[]
for ad in SER:
    J={t:oku(ad,t) for t in ('ikiz',)+T}
    if not J['ikiz']: print(ad,'ikiz YOK'); continue
    n=0; s={t:[0,0] for t in T if J[t]}
    for g in J['ikiz']['oku']:
        for c,a in J['ikiz']['oku'][g]['cari'].items():
            n+=1; F={}
            for t in s:
                b=J[t]['oku'].get(g,{}).get('cari',{}).get(c)
                if b is None: F[t]=None; continue
                F[t]=[k for k in a if (k!='wa' and a[k]!=b[k]) or (k=='wa' and (a[k][:3] if a[k] else None)!=(b[k][:3] if b[k] else None))]
                s[t][0]+='gec' in F[t]; s[t][1]+=bool(F[t])
            f=F.get('d2')
            if f is None: continue
            gec=lambda t: J[t]['oku'][g]['cari'][c]['gec']
            for t in s:
                if t=='d2' or F[t] is None: continue
                if 'gec' in f and 'gec' not in F[t]: satir.append((t,ad,c,g,'gec',a['gec'],gec('d2')))
                ek=[k for k in f if k not in F[t]]
                if ek and 'gec' not in ek: satir.append((t,ad,c,g,','.join(ek),'',''))
    tn+=n
    for t in s:
        top[t][0]+=s[t][0]; top[t][1]+=s[t][1]
    print(ad,n,{t:tuple(v) for t,v in s.items()},'mutabakat',set(J['d2']['mutabakat'].values()) if J['d2'] else '-')
print('TOPLAM',tn,{t:tuple(v) for t,v in top.items()},'(Gecikmiş gün, herhangi bir alan)')
for t in ('d1','yeni','eski','s253'):
    g=[x for x in satir if x[0]==t and x[4]=='gec']; o=[x for x in satir if x[0]==t and x[4]!='gec']
    print('==',t,'doğru iken deneme-2 yanlış: Gecikmiş',len(g),'gün',len({(x[1],x[2]) for x in g}),'müşteri',[x[1:] for x in g][:14])
    print('     öbür alan',len(o),'gün',len({(x[1],x[2]) for x in o}),'müşteri',[(x[1],x[2],x[3][2:],x[4]) for x in o][:14] if os.environ.get('AC') else '')
