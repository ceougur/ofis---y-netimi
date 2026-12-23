import json,sys,re,collections
import os
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'
A=os.environ.get('A','yeni'); B=os.environ.get('B','eski')
def norm(f,v): return sorted(q.split('|',1)[1] for q in v) if f=='tkart' else v
def yukle(t,k,s):
    try: return json.load(open(f'{C}{t}-{k}-{s}.json'))
    except FileNotFoundError: return None
KES=set()
AD={'geciken-taksitler':'geciken','taksit-kartlari':'tkart','taksit-vadeleri':'vadeler','alacak-yaslandirma':'yas'}
def fark(a,b,gun):
    x,y=a['gun'][gun],b['gun'][gun]
    out=set()
    for f in x:
        if (gun,f) in KES: continue
        u,v=norm(f,x[f]),norm(f,y[f])
        if f in('takvim',): u,v=(sorted(q.split(' ',1)[1] for q in w) for w in (u,v))
        if u!=v: out.add(f)
    return out
ay='-a' in sys.argv; T=[a for a in sys.argv[1:] if a!='-a']
top=collections.Counter(); ret=0; duz=0; both=0; N=0; ger=[]
for t in T:
    Y,S,E,Z=yukle(t,A,'li'),yukle(t,'yeni','siz'),yukle(t,B,'li'),yukle(t,'s253','li')
    for ad,d in (('yeni li',Y),('yeni siz',S),('eski li',E),('253 li',Z)):
        if d: 
            bad=[g for g,m in d['mutabakat'].items() if g!='kesik' and not m['ok']]
            if bad: print(t,ad,'MUTABAKAT',bad)
    KES.clear(); KES.update((q.split()[0],AD[q.split()[1]]) for d in(Y,S,E,Z) if d for q in d['mutabakat'].get('kesik',[]))
    ES=yukle(t,'eski','siz')
    for no,s in S['sonuc'].items():
        N+=1; y,e=Y['sonuc'][no],E['sonuc'][no]; z=Z and Z['sonuc'][no]
        r=lambda o:[(q[0],q[1]) for q in o['ret']]
        if r(s)!=r(y): ret+=1; top['ret yeni≠ikiz']+=1
        if r(e)!=r(y): top['ret yeni≠eski']+=1; print('RET eski/yeni',no,e['ret'],y['ret'])
        if ES and ES['sonuc'][no]!=s:
            top['devirsiz eski≠yeni']+=1
        fy=collections.defaultdict(set);fe=collections.defaultdict(set);fz=collections.defaultdict(set);g=set()
        for gun in s['gun']:
            a,b=fark(y,s,gun),fark(e,s,gun)
            for q in a: fy[q].add(gun)
            for q in b: fe[q].add(gun)
            if z:
                for q in fark(z,s,gun): fz[q].add(gun)
            g|={(q,gun) for q in a-b}
            # alan ikisinde de yanlış ama yenide eskiden farklı
            for q in a&b:
                if y['gun'][gun][q]!=e['gun'][gun][q]: top['ikisi de yanlış, farklı: '+q]+=0; 
        for q in fy: top['yeni '+q]+=1
        for q in fe: top['eski '+q]+=1
        for q in fz: top['253 '+q]+=1
        top['yeni ANY']+=bool(fy); top['eski ANY']+=bool(fe); top['253 ANY']+=bool(fz)
        if any(y['gun'][x]!=e['gun'][x] for x in y['gun']): top['yeni≠eski musteri']+=1
        if g: ger.append((no,sorted(g),r(s)!=r(y),sorted({q for q,d in g if z and d not in fz[q]})))
        gg={(q,d) for q in fe for d in fe[q]-fy[q]}
        if gg: duz+=1; both+=bool(g)
print('musteri',N); 
for k,v in sorted(top.items()): print(k,v)
print('DUZELEN musteri',duz,'hem duzelen hem bozulan',both); print('GERILEME ADAYI',len(ger))
for g in ger: print(g[0],'retfarki' if g[2] else '',sorted({q for q,_ in g[1]}),sorted({d[5:] for _,d in g[1]}), '253 DOGRU:',g[3])
