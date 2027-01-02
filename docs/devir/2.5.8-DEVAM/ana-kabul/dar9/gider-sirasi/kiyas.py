import json,sys
m,t=sys.argv[1:3]; D=sys.argv[0].rsplit('/',1)[0]
y=json.load(open(f"{D}/r-{m}-{t}-rapor4.json")); o=json.load(open(f"{D}/r-{m}-{t}-dar7-agac.json"))
sm=lambda s:(s[0],s[1],tuple(s[2])); bal=lambda s:(s[0],s[1])
c={k:0 for k in "ayni yenidogru oncekidogru bozulan_bakiye duzelen_bakiye truthfark truthagac".split()}; boz=[];yan=[]
for a,b in zip(y,o):
  assert a['iz']==b['iz']
  ta=[bal(x) for x in a['dogru']]; tb=[bal(x) for x in b['dogru']]
  if ta!=tb: c['truthagac']+=1
  if len(set(ta))>1: c['truthfark']+=1
  Y=bal(a['son']) in ta; O=bal(b["son"]) in ta
  c['ayni']+=sm(a['son'])==sm(b['son']); c['yenidogru']+=Y; c['oncekidogru']+=O
  if O and not Y: c['bozulan_bakiye']+=1; boz.append((a,b))
  elif Y and not O: c['duzelen_bakiye']+=1
  elif not Y: yan.append((a,b))
print(len(y),c)
L=int(sys.argv[3]) if len(sys.argv)>3 else 6
for ad,l in(("BOZULAN",boz),("IKISI DE YANLIS",yan)):
  for a,b in sorted(l,key=lambda p:len(p[0]['iz']))[:L]: print(ad,a['i'],' | '.join(a['iz']),'\n   Y',a['son'],'O',b['son'],'D',a['dogru'])
