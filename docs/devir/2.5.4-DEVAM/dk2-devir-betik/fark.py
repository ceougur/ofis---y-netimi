import json,sys
sys.argv=[sys.argv[0]]+sys.argv[1:]
t=sys.argv[1]; L=lambda n:json.load(open(f'cikti/{n}.json'))
import os
ad=sys.argv[2].split(',') if len(sys.argv)>2 else [f't{t}-yeni-0',f't{t}-son3-2',f't{t}-eski-2',f't{t}-yeni-2']
D=[L(a) if os.path.exists(f'cikti/{a}.json') else None for a in ad]; D=[d if d and len(d['okuma'])>1 else None for d in D]
F=['bakiye','gecikmis','gecikmisAlacak','gecikenAdet','supheli','kartlar','alacak-yaslandirma','vadeTakip']
bak={}
ye=D[-1]
for g in ye['okuma']:
  for c in ye['okuma'][g]:
    k=[f for f in F if ye['okuma'][g][c][f]!=D[0]['okuma'].get(g,{}).get(c,{}).get(f) and f!='vadeTakip']
    if k: bak.setdefault(c,[]).append((g,k))
for c,v in bak.items():
  print('##',c,json.dumps(ye['senaryo'][c],ensure_ascii=False))
  g,k=v[0]
  for f in k:
    for n,d in zip(['ikiz','2.5.3','eski','yeni'],D): print('  ',g,f,n,json.dumps(d['okuma'][g][c][f],ensure_ascii=False)[:330] if d else '-')
  print('   günler',[x for x,_ in v])
