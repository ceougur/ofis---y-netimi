# rast çıktısı: hücre başına gerçek farklar (bilinen sınıflar elenir), öneklerin sırasıyla
import json,sys,re
from collections import Counter
C=Counter(); n=0
tem=lambda s: re.sub(r',?"(calendar)":\{[^}]*\}|,?"balance":-?[\d.]+','',s)
def nz(k,v):
  if k in('nakit','vadeRapor') and isinstance(v,list): return sorted(tem(x) for x in v)
  if k=='adaylar' and isinstance(v,list):
    o=[]
    for x in v:
      no,_,l=x.partition(': '); l=[q for q in json.loads(l) if 'Toplamı' not in q and not re.match(r'^Cari ',q)]; o.append((no,l))
    return o
  return v
for f in sys.argv[1:]:
  d=json.load(open(f)); i,dv=d['i'],d['d']
  for no in list(i['okuma'].values())[0]:
    if no in('genel','DZ'): continue
    n+=1; sat=[]; ny=[]
    for x,y in zip(i['yanit'][no],dv['yanit'][no]):
      a,b=[re.sub(r'(ret \d+ \S*).*',r'\1',q) for q in(x,y)]
      if a!=b: ny.append(f"YANIT ikiz {x[:170]} | devirli {y[:170]}")
      if 'HATA' in y or 'HATA' in x: ny.append('HATA '+x[:200])
    for g in i['okuma']:
      a,b=i['okuma'][g][no],dv['okuma'][g][no]
      for k in a:
        if k in('vadeRapor','taksit-kartlari','taksit-vadeleri','geciken-taksitler','alacak-yaslandirma') and False: continue
        x,y=nz(k,a[k]),nz(k,b.get(k))
        if json.dumps(x,sort_keys=True)!=json.dumps(y,sort_keys=True):
          C[k]+=1
          if isinstance(x,list) and isinstance(y,list) and k!='adaylar': x,y=[q for q in x if q not in y],[q for q in y if q not in x]
          if k=='kart': x,y=[[f"top {q.get('top')} kalan {q.get('kalan')} {q.get('t')} öneri {q.get('oneri')}" for q in z] for z in(x,y)]
          sat.append((g,k,str(x)[:260],str(y)[:260]))
    if sat or ny:
      print(f"#### {no}: "+' · '.join(re.sub(r'(ret \d+ \S*).*',r'\1',q).replace(' → tamam','').replace('peşin 0,taksit 0 ','') for q in i['yanit'][no])); [print('   ',q) for q in ny]
      g0=sat[0][0] if sat else ''; gor=set()
      for g,k,x,y in sat:
        if k in gor or k in('vadeRapor','nakit','taksit-kartlari','taksit-vadeleri','geciken-taksitler','alacak-yaslandirma') and any(s[1] in('kart','toplam','vadeTakip') for s in sat): continue
        gor.add(k); gs=[s[0][5:] for s in sat if s[1]==k]; print(f"    {k} {gs}: ikiz {x} ≠ devirli {y}")
print(n,'cari',C)
