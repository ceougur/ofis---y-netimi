# uclu.py <girdi.json> <okuma günleri>: ağaç × kip tablosu
import json,subprocess,sys,os
W=__file__.rsplit('/',1)[0]; B='/tmp/claude-0/s/464153500745/scratchpad/kabul258'; O={}
for t in ('rapor4','dar7-agac','teklif-sunucu/eski'):
  for k in (sys.argv[3].split(',') if len(sys.argv)>3 else ('acik','kilit','devir')):
    for _ in range(8):
      r=subprocess.run(['bash','/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh','sira-iade',W+'/surucu.mjs',f'{B}/{t}',k,sys.argv[1],W+'/tmp/uc.json'],capture_output=True,text=True,env={**os.environ,'OKU':sys.argv[2]})
      if r.returncode!=75: break
    assert r.returncode==0,r.stdout[-500:]
    O[(t[-6:],k)]=json.load(open(W+'/tmp/uc.json'))
kk=lambda k:{a:','.join(x for x in b.split(',') if not x.endswith(':0')) for a,b in k.items()}
for h in json.load(open(sys.argv[1])):
  print('##',h)
  for q,o in O.items():
    print('  ',*q,o[h]['hata'] or '',' ; '.join(f"{d[2:]} gec {r['gec']} {kk(r['k'])} {[x for x in r['vt']]}" for d,r in o[h].items() if d!='hata'))
