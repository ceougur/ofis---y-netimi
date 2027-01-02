import json,sys,os
L=lambda f: json.load(open(f)) if os.path.exists(f) else None
def bad(v):
    o=[]
    for c in v['kart']:
        b,i=c.split(':'); t,r=map(float,b.split('/'))
        o.append(round(r-sum(float(x) for x in i.split()),2))
    return sorted(x for x in o if abs(x)>.005)
for d in sys.argv[1:]:
    e=L(d+'/O.json')['g1']; y=L(d+'/yeni.json')['ilk']; n=L(d+'-yeni/O.json'); n=n and n['g1']
    for no in e:
        if bad(e[no])!=bad(y[no]): print(d,no,'ESKİ',bad(e[no]),'yükYENİ',bad(y[no]),'yerli',n and bad(n[no]))
