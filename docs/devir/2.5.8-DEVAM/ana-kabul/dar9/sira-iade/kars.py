import json,sys
# kars.py yon <girdi> <cikti…>: B=K, B fatura = S∪P, takvim<=liste
g=json.load(open(sys.argv[1])); 
def show(k): print('   ', ' | '.join(f"{x['d'][2:]} {x['k']}{'#'+x.get('id','')}{'→'+x['f'] if 'f' in x else ''}{'→'+x['e'] if 'e' in x else ''} {x.get('amt','')}{' v'+x['due'][2:] if 'due' in x else ''}" for x in g[k]))
LIM=int(sys.argv[3]) if len(sys.argv)>3 else 3
o=json.load(open(sys.argv[2])); print(sys.argv[2], o.get('#mutabakat','')[:300])
from collections import Counter; C=Counter(); ex=Counter()
for ad in sorted({k.rsplit(' ',1)[0] for k in o if k[0]!='#'}):
  B,K,S,P=[o[f'{ad} {v}'] for v in 'BKSP']
  if any(x['hata'] for x in (B,K,S,P)): C['hata']+=1; 
  if B['hata'] and ex['h']<3: ex['h']+=1; print('HATA',ad,B['hata'])
  due={x['id']:x for x in g[f'{ad} B']}
  for d in B:
    if d=='hata': continue
    C['okuma']+=1
    b,k=B[d],K[d]
    x=[]
    if {q:b[q] for q in('bak','gec','hat','f','k','tk','vt')}!={q:k[q] for q in('bak','gec','hat','f','k','tk','vt')}: x.append(('sira',{q:(b[q],k[q]) for q in ('gec','f','vt') if b[q]!=k[q]}))
    t={**S[d]['f'],**P[d]['f']}
    if t!=b['f']: x.append(('ikiz',{q:(b['f'][q],t[q]) for q in t if t[q]!=b['f'][q]}))
    # takvim açık > liste
    acik={}
    for i,a in b['f'].items():
      z=due.get(i); 
      if z and z['k'] in('sale','purchase'):
        kk=(z['due'],1 if z['k']=='sale' else -1); acik[kk]=acik.get(kk,0)+(a if a!='kart' else 0)
    if not any(z['k'] in('debt','credit','chin','chout') for z in due.values()) or True:
      hs={(z['due'],1 if z['k']=='debt' else -1) for z in due.values() if z['k'] in('debt','credit')}
      for r in b['vt']:
        v,a=r.split(); a=float(a); kk=(v,1 if a>0 else -1)
        if kk in hs: continue
        tot=sum(abs(float(q.split()[1])) for q in b['vt'] if q.split()[0]==v and (float(q.split()[1])>0)==(a>0))
        if tot>acik.get(kk,0): x.append(('takvim>liste',(r,acik.get(kk,0)))); break
    if b['gec']!=b['hat']: x.append(('hat',(b['gec'],b['hat'])))
    gec=max(0,sum(float(r.split()[1]) for r in b['vt'] if r.split()[0]<d))
    if gec!=b['gec']: x.append(('gec!=vt',(b['gec'],gec)))
    for n,v in x:
      C[n]+=1
      if ex[n]<LIM and (n,ad) not in ex: ex[n]+=1; ex[(n,ad)]=1; print(n,ad,d,v); show(f'{ad} B'); 
      if n=='sira' and ex[('K',ad)]==0 and ex[n]<=LIM: ex[('K',ad)]=1; show(f'{ad} K')
print(dict(C))
