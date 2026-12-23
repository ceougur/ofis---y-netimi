# kiyas-f.py <önek …> [AC=1] — hedefli seri: ikizden ayrılan müşteri-gün; Gecikmiş; yayındakinde doğru olup denemede yanlış olanlar
import json,sys,os
T=('s253','eski','yeni','deneme')+tuple(os.environ.get('EK','').split())
top={}
for on in sys.argv[1:]:
    J={t:json.load(open(f'cikti/{on}-{t}.json')) for t in ('ikiz',)+T if os.path.exists(f'cikti/{on}-{t}.json')}
    n=0; say={t:0 for t in J if t!='ikiz'}; gs={t:0 for t in say}; ms={t:set() for t in say}; kotu={}
    for g in J['ikiz']['oku']:
        for c,a in J['ikiz']['oku'][g]['cari'].items():
            n+=1
            for t in say:
                b=J[t]['oku'][g]['cari'][c]
                f=[k for k in a if k not in('takvim','wa') and a[k]!=b[k]]
                say[t]+=bool(f)
                if a['gec']!=b['gec']: gs[t]+=1; ms[t].add(c)
            for t in say:
                if t=='s253' or 's253' not in say: continue
                x=J['s253']['oku'][g]['cari'][c]['gec']; y=J[t]['oku'][g]['cari'][c]['gec']
                if x==a['gec']!=y: kotu.setdefault(t,[]).append((c,g[2:],a['gec'],y))
                if y==a['gec']!=x: top[(on,t,'iyi')]=top.get((on,t,'iyi'),0)+1
    print(on,'müşteri-gün',n,'| ayrılan (takvim adı, ileti hariç)',say,'| Gecikmiş ayrılan gün',gs,'müşteri',{t:len(x) for t,x in ms.items()},'| mutabakat',{t:set(J[t]['mutabakat'].values()) for t in J})
    for t,l in kotu.items():
        print('   ',t,'yayında doğru → burada YANLIŞ Gecikmiş:',len(l),'gün',len({x[0] for x in l}),'müşteri; düzelen gün',top.get((on,t,'iyi'),0), l if os.environ.get('AC') else sorted({x[0] for x in l})[:12])
