import json,re,sys,os,glob
D='/root/destek-ortam/ana-ekran/ikiz/ekran'
KIM=re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\b[A-Za-z]{0,12}_?[0-9a-f]{12,}\b|\b[A-Za-z0-9_-]{22,}\b')
AN=re.compile(r'\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)?|\b1[6-9]\d{11}\b')
def on(s):
    for a,b in RAST: s=a.sub(b,s)
    return s
def norm(t):
    m={}
    def f(s):
        s=AN.sub('<an>',s)
        def g(x):
            x=x[0]
            if not re.search(r'\d',x): return x
            return '<k%d>'%m.setdefault(x,len(m))
        return KIM.sub(g,on(s))
    return [ {k:(f(v) if isinstance(v,str) else ('<an>' if isinstance(v,(int,float)) and 1.6e12<v<2e12 else v)) for k,v in r.items()} for r in t]
RAST=[(re.compile(r'DEN-\d{8}-[0-9A-F]{8}'),'<deneme>'),(re.compile(r'"sig":"[^"]*"'),'"sig":"<imza>"'),(re.compile(r'sb1:[A-Za-z0-9+/=_-]+'),'<mühür>'),(re.compile(r'"lineKey":"k[0-9a-z]+"'),'"lineKey":"<r>"'),(re.compile(r'\bwa-[0-9a-z]{8}\b'),'<yığın>'),(re.compile(r'(devir-\d{4})-[0-9a-f]{8}'),r'\1-<r>')]
SAY={}
def suz(P,t):
    o=[]
    for r in P:
        r=dict(r)
        for k,v in r.items():
            if isinstance(v,str):
                for a,b in RAST: v=a.sub(b,v)
                if v in('2.5.5','2.5.6') and t=='settings': v='<sürüm>'
                r[k]=v
        if t=='invoices' and 'issue_time' in r: r['issue_time']='<saat>'
        o.append(r)
    return sorted(o,key=lambda r:str(r.get('key'))) if t=='settings' else o
topT=topS=0
for s in (sys.argv[1:] or sorted(os.listdir(D))):
    e=sorted(os.path.basename(x) for x in glob.glob(f'{D}/{s}/eski/*.json')); y=sorted(os.path.basename(x) for x in glob.glob(f'{D}/{s}/yeni/*.json'))
    fark=[];tab=sat=0
    if e!=y or not e: fark.append(('DÖKÜM LİSTESİ',e,y))
    for f in e:
        if f not in y: continue
        a=json.load(open(f'{D}/{s}/eski/{f}')); b=json.load(open(f'{D}/{s}/yeni/{f}'))
        if sorted(a)!=sorted(b): fark.append((f,'dosyalar',sorted(set(a)^set(b))))
        for db in a:
            if db not in b: continue
            if isinstance(a[db],str): fark.append((f,db,a[db]));continue
            for t in sorted(set(a[db])|set(b[db])):
                p,q=a[db].get(t),b[db].get(t); tab+=1
                if isinstance(p,str) or isinstance(q,str) or p is None or q is None:
                    if p!=q: fark.append((f,db,t,str(p)[:80],str(q)[:80]))
                    continue
                sat+=len(p)
                P,Q=(suz(norm(sorted(x,key=lambda r:str(r.get('key')))) if t=='settings' else norm(x),t) for x in (p,q))
                if P!=Q:
                    if sorted(json.dumps(r,sort_keys=True) for r in P)==sorted(json.dumps(r,sort_keys=True) for r in Q): fark.append((f,db,t,'YALNIZ SIRA',len(P))); continue
                    n=[(i,{k:(P[i].get(k),Q[i].get(k)) for k in P[i] if P[i].get(k)!=Q[i].get(k)}) for i in range(min(len(P),len(Q))) if P[i]!=Q[i]]
                    fark.append((f,db,t,len(P),len(Q),'farklı satır',len(n),str(n[:2])[:700]))
    topT+=tab;topS+=sat
    print(f'== {s}: {len(e)} döküm, {tab} tablo, {sat} satır, fark {len(fark)}')
    for x in fark[:14]: print('   ',*x)
print('TOPLAM',topT,'tablo',topS,'satır')
