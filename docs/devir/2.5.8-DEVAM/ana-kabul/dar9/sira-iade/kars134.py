import json,sys
# kars134.py <tür> <tohum> <örnek>: açık yıl sonucu ölçü; her ağaçta kilitli ve devirli ayrılık; iptal = hiç yapılmamış
W=__file__.rsplit("/",1)[0]; tur,toh,LIM=sys.argv[1],sys.argv[2],int(sys.argv[3])
g=json.load(open(f'{W}/t-{tur}-{toh}.json'))
def show(k): print('    ',k,' | '.join(f"{x['d'][2:]} {x['k']}#{x.get('id','')}{'→'+x['f'] if 'f' in x else ''}{'→'+x['c'] if 'c' in x and x['k']=='kin' else ''}{'→'+x['r'] if 'r' in x else ''} {x.get('amt','')}{' v'+x['due'][2:] if 'due' in x else ''}{x.get('items','')}" for x in g[k]))
import os
from collections import Counter; C=Counter()
L=lambda a,k: json.load(open(f'{W}/t-{tur}-{toh}-{a}-{k}.json')) if os.path.exists(f'{W}/t-{tur}-{toh}-{a}-{k}.json') else None
T={(a,k):L(a,k) for a in('rapor4','dar7-agac','eski') for k in('acik','kilit','devir')}
for q,o in T.items():
  if o: h=[(k,v['hata']) for k,v in o.items() if k[0]!='#' and v['hata']]; print(q,'hatalı',len(h),h[:2],o.get('#mutabakat','')[:300])
def kk(s): # 0 kalan taksit atılır
  return ','.join(x for x in s.split(',') if not x.endswith(':0'))
def N(r): return {'bak':r['bak'],'gec':r['gec'],'hat':r['hat'],'k':{a:kk(b) for a,b in r['k'].items()},'f':r['f']}
n=Counter()
for h in g:
  A=T[('rapor4','acik')][h]
  for a in('rapor4','dar7-agac','eski'):
    if T[(a,'acik')] and {d:N(r) for d,r in T[(a,'acik')][h].items() if d!='hata'}!={d:N(r) for d,r in A.items() if d!='hata'}:
      C[f'açık yıl {a} ayrılır']+=1
      if n[a+'x']<2: n[a+'x']+=1; print('[açık yıl ayrılır]',a,h); show(h); [print('       ',d,N(A[d]),'!=',N(T[(a,'acik')][h][d])) for d in A if d!='hata' and N(A[d])!=N(T[(a,'acik')][h][d])][:2]
    for kip in('kilit','devir'):
      o=T[(a,kip)]
      if not o or T[(a,'acik')] is None: continue
      B=T[(a,'acik')][h]
      b=[d for d in B if d!='hata' and {q:N(o[h][d])[q] for q in('bak','gec','hat','k')}!={q:N(B[d])[q] for q in('bak','gec','hat','k')}]
      C[f'{a} {kip} toplam']+=1
      if b:
        C[f'{a} {kip} ayrılık']+=1
        eskiOk = a=='rapor4' and any(T[(z,kip)] and all({q:N(T[(z,kip)][h][d])[q] for q in('gec','k')}=={q:N(A[d])[q] for q in('gec','k')} for d in A if d!='hata') for z in('dar7-agac','eski'))
        if eskiOk: C['GERİLEME '+kip]+=1
        if a=='rapor4' and (eskiOk or n[kip]<LIM):
          n[kip]+=1; print('GERİLEME' if eskiOk else '[ayrılık]',kip,h); show(h)
          for d in b[:2]: print('       ',d,'açık',N(B[d]),kip,N(o[h][d]),'| önceki',N(T[('dar7-agac',kip)][h][d]) if T[('dar7-agac',kip)] else '')
  if h.endswith(' I'):
    for (a,kip),o in T.items():
      if o and a=='rapor4':
        z=h[:-1]+'Z'; 
        for d in('2027-01-20','2027-02-20'):
          if N(o[h][d])!=N(o[z][d]):
            C[f'iptal≠ikiz {kip}']+=1
            if n['i'+kip]<LIM: n['i'+kip]+=1; print('[iptal]',kip,h,d,N(o[h][d]),N(o[z][d])); show(h)
            break
print(dict(C))
