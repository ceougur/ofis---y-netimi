# g-kiyas.py <tohum…> — devirsiz ikizden ayrılanlar, sürüm sürüm; adım yanıtı farkları; yalnız son kodda yanlış olanlar
import json,os,sys
AL=('bakiye','gec','supheli','kartKalan','tak')
TOP={}
for t in sys.argv[1:]:
    J={x:json.load(open(f'cikti/g{t}-{x}.json')) for x in ('ikiz','s253','b7','once','son') if os.path.exists(f'cikti/g{t}-{x}.json')}
    I=J['ikiz']; ad=list(I['adim'])
    print('==',t,{x:sorted(set(v[:5] for v in J[x]['mutabakat'].values())) for x in J})
    yf={x:[c for c in ad if J[x]['adim'][c]!=I['adim'][c]] for x in J if x!='ikiz'}
    print('  yanıtı farklı müşteri:',{x:len(v) for x,v in yf.items()})
    for x in ('s253','b7','once','son'):
        if x not in J: continue
        say={a:0 for a in AL}; n=0; mus=set()
        for g in I['oku']:
            for c in ad:
                if c in yf[x]: continue
                n+=1; a=I['oku'][g]['cari'][c]; b=J[x]['oku'][g]['cari'][c]
                for k in AL:
                    if a[k]!=b[k]: say[k]+=1; mus.add(c)
        TOP.setdefault(x,[0,{a:0 for a in AL}]); TOP[x][0]+=n
        for k in AL: TOP[x][1][k]+=say[k]
        print('  ',x,n,'müşteri-gün',say,'müşteri',len(mus))
    if 'once' in J:
        for c in ad:
            r=[]
            for g in I['oku']:
                a,o,s=(J[x]['oku'][g]['cari'][c] for x in ('ikiz','once','son'))
                for k in AL:
                    if a[k]==o[k]!=s[k]: r.append((g[5:],k,a[k],s[k],J['s253']['oku'][g]['cari'][c][k] if 's253' in J else '-'))
            if r: print('  YALNIZ SON',c,r[:3],len(r)); print('      ',' · '.join(J['son']['adim'][c]))
print('TOPLAM',TOP)
