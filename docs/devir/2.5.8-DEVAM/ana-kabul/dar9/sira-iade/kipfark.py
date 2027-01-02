import json,sys
# kipfark.py <tür-tohum> <ağaç> <kipA> <kipB> <örnek>
t,a,x,y,L=sys.argv[1:6]; g=json.load(open(f't-{t}.json')); X,Y=[json.load(open(f't-{t}-{a}-{k}.json')) for k in(x,y)]
def nz(l):
  r={}
  for s in l: v,q=s.split(); r[v+('+' if q[0]!='-' else '-')]=r.get(v+('+' if q[0]!='-' else '-'),0)+float(q)
  return {k:v for k,v in r.items() if v}
n=tot=gec=0
for k in X:
  if k[0]=='#': print(x,X[k][:200]); continue
  tot+=1
  for d in X[k]:
    if d=='hata': continue
    p,q=X[k][d],Y[k][d]; A={'gec':p['gec'],'bak':p['bak'],'vt':nz(p['vt']),'k':p['k'],'f':p['f'] if y!='devir' else 0}; B={'gec':q['gec'],'bak':q['bak'],'vt':nz(q['vt']),'k':q['k'],'f':q['f'] if y!='devir' else 0}
    if A!=B:
      n+=1; gec+=A['gec']!=B['gec']
      if n<=int(L): print(k,d,{i:(A[i],B[i]) for i in A if A[i]!=B[i]}); print('    ',' | '.join(f"{z['d'][2:]} {z['k']}#{z.get('id','')}{'→'+z['f'] if 'f' in z else ''} {z.get('amt','')}{' v'+z['due'][2:] if 'due' in z else ''}" for z in g[k]))
      break
print(t,a,x,y,'toplam',tot,'ayrılan',n,'gec',gec)
