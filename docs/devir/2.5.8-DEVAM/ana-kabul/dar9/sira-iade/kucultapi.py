# kucultapi.py <girdi.json> <ad> <çıktı.json> : YENİ'de açık≠kilit VE ÖNCEKİ'de açık=kilit=YENİ açık kalırken işleri tek tek siler
import json,subprocess,sys,os
W=__file__.rsplit('/',1)[0]; B='/tmp/claude-0/s/464153500745/scratchpad/kabul258'
ops=json.load(open(sys.argv[1]))[sys.argv[2]]
def kos(H,t,k):
  open(W+'/tmp/ka.json','w').write(json.dumps(H))
  for _ in range(8):
    r=subprocess.run(['bash','/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh','sira-iade',W+'/surucu.mjs',f'{B}/{t}',k,W+'/tmp/ka.json',W+'/tmp/kao.json'],capture_output=True,text=True)
    if r.returncode!=75: break
  assert r.returncode==0,r.stdout[-400:]
  return json.load(open(W+'/tmp/kao.json'))
def kk(k): return {a:','.join(x for x in b.split(',') if not x.endswith(':0')) for a,b in k.items()}
def z(o): return [(d,o[d]['gec'],kk(o[d]['k'])) for d in o if d!='hata']
def uygun(H):
  a=kos(H,'rapor4','acik');b=kos(H,'rapor4','kilit');c=kos(H,'dar7-agac','kilit')
  return [h for h in H if not a[h]['hata'] and not b[h]['hata'] and z(a[h])!=z(b[h]) and z(c[h])==z(a[h]) and [x[1] for x in z(a[h])]!=[x[1] for x in z(b[h])]]
def gec(o):
  ids={x['id'] for x in o if 'id' in x}; return all(('f' not in x or x['f'] in ids) for x in o)
while True:
  H={str(i):[x for j,x in enumerate(ops) if j!=i] for i in range(len(ops))}
  H={k:v for k,v in H.items() if gec(v)}
  u=uygun(H)
  print(len(ops),'→',u,flush=True)
  if not u: break
  ops=H[u[0]]
json.dump({'enkucuk':ops},open(sys.argv[3],'w')); print(json.dumps(ops))
