# python3 karsilastir.py <vX>: ESKİ/ÖNCEKİ/YENİ yerli (g1) + yükseltilmiş (ilk)
import json,sys,os
d=sys.argv[1]
def L(f):
    return json.load(open(f)) if os.path.exists(f) else None
e=L(d+'/O.json'); n=L(d+'-yeni/O.json'); p=L(d+'-onceki/O.json'); uy=L(d+'/yeni.json'); up=L(d+'/onceki.json')
S={'ESKİ':e and e['g1'],'ÖNC':p and p['g1'],'YENİ':n and n['g1'],'yükÖNC':up and up['ilk'],'yükYENİ':uy and uy['ilk']}
def k(v): return [v['bakiye'],v['gecikmis']]
for no in e['g1']:
    vals={a:(k(s[no]) if s else None) for a,s in S.items()}
    o={a:json.dumps([s[no]['kart'],s[no]['fat'],[r.split('|')[6] for r in s[no]['rapor']]],ensure_ascii=False) if s else None for a,s in S.items()}
    if len({json.dumps(v) for v in vals.values() if v})>1 or (S['yükÖNC'] and o['yükÖNC']!=o['yükYENİ']) or (S['ÖNC'] and [x.split(':')[0] for x in S['ÖNC'][no]['kart']]!=[x.split(':')[0] for x in S['YENİ'][no]['kart']]) or (S['ÖNC'] and o['ÖNC'].replace(' ','')!=o['YENİ'].replace(' ','')):
        print(no,vals)
def tutarsiz(v):
    out=[]
    for c in v['kart']:
        b,i=c.split(':'); t,r=map(float,b.split('/')); s=sum(float(x) for x in i.split())
        if s>r+.005: out.append(c)
    return out
for a,s in S.items():
    if s:
        x=[(no,tutarsiz(v)) for no,v in s.items() if tutarsiz(v)]; print('taksit toplamı > Kalan',a,len(x),x[:6])
