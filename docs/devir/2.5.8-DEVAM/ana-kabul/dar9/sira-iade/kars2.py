import json,sys
# kars2.py <girdi> <örnek sayısı> <ad=çıktı>…   ilk çıktı YENİ
g=json.load(open(sys.argv[1])); LIM=int(sys.argv[2])
def show(k): print('    ',k,' | '.join(f"{x['d'][2:]} {x['k']}{'#'+x.get('id','')}{'→'+x['f'] if 'f' in x else ''}{'→'+x['e'] if 'e' in x else ''}{'→'+x['c'] if 'c' in x else ''} {x.get('amt','')}{' v'+x['due'][2:] if 'due' in x else ''}{x.get('items','')}" for x in g[k]))
T={a.split('=')[0]:json.load(open(a.split('=')[1])) for a in sys.argv[3:]}
from collections import Counter; C=Counter(); ex=Counter()
def topla(l):
  r={}
  for s in l:
    v,a=s.split(); a=float(a); r[(v,a>0)]=r.get((v,a>0),0)+a
  return {k:v for k,v in r.items() if abs(v)>.004}
def norm(r): return {**{q:r[q] for q in('bak','gec','hat','f','k')},'tk':{f'{k[0]}{"+" if k[1] else "-"}':v for k,v in topla(r['tk']).items()},'vt':{f'{k[0]}{"+" if k[1] else "-"}':v for k,v in topla(r['vt']).items()}}
def rapor(n,ad,d,v,ks):
  C[n]+=1
  if ex[n]<LIM and (n,ad) not in ex: ex[n]+=1; ex[(n,ad)]=1; print(f'[{n}]',ad,d,v); [show(k) for k in ks]
Y=list(T)[0]
for n,o in T.items():
  if '#mutabakat' in o: print('MUTABAKAT',n,o['#mutabakat'][:400])
  h=[(k,v['hata']) for k,v in o.items() if k[0]!='#' and v['hata']]; print(n,'hatalı',len(h),h[:3])
adlar=[k for k in T[Y] if k[0]!='#']
def fark(a,b): return {q:(a[q],b[q]) for q in a if a[q]!=b[q]}
for k in adlar:
  ad,v=k.rsplit(' ',1)
  N={n:{d:norm(r) for d,r in o[k].items() if d!='hata'} for n,o in T.items()}
  for d in N[Y]:
    C['okuma']+=1; y=N[Y][d]
    due={x['id']:x for x in g[k] if 'id' in x}
    if y['gec']!=y['hat']: rapor('hat',k,d,(y['gec'],y['hat']),[k])
    if not any(x['k']in('cover','salei') for x in g[k]):
      gec=max(0,sum(a for q,a in y['vt'].items() if q[-1]=='+' and q[:10]<d))
      if gec!=y['gec']: rapor('gec!=vt',k,d,(y['gec'],gec),[k])
      hs={f"{z['due']}{'+' if z['k']=='debt' else '-'}" for z in due.values() if z['k'] in('debt','credit') and 'due' in z}
      acik={}
      for i,a in y['f'].items():
        z=due[i]; q=f"{z['due']}{'+' if z['k']=='sale' else '-'}"; acik[q]=acik.get(q,0)+a
      for q,a in y['vt'].items():
        if q in acik and q not in hs and abs(a)>acik[q]+.01: rapor('takvim>liste',k,d,(q,a,acik[q]),[k])
    for n in T:
      if n==Y: continue
      e=N[n][d]
      if e!=y:
        if v in 'SP': rapor(f'tek yön fark {n}',k,d,fark(y,e),[k])
        else:
          if y['f']!=e['f'] or y['k']!=e['k']: rapor(f'liste/kart fark {n}',k,d,fark(y,e),[k])
          if y['gec']>e['gec']: rapor(f'gecikmis ARTTI {n}',k,d,fark(y,e),[k])
          elif y['gec']<e['gec']: C[f'gecikmis azaldı {n}']+=1
          else: C[f'yalnız takvim {n}']+=1
  if v=='B':
    for n in T:
      if f'{ad} K' in T[n]:
        for d in N[n]:
          a,b=N[n][d],norm(T[n][f'{ad} K'][d])
          if a!=b:
            if n==Y: rapor('sıra '+n+(' GEC' if a['gec']!=b['gec'] else ''),ad,d,fark(a,b),[k,f'{ad} K'])
            else: C['sıra '+n+(' GEC' if a['gec']!=b['gec'] else '')]+=1
print(dict(C))
