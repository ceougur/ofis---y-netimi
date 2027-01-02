import json,sys
t=sys.argv[1]; W=__file__.rsplit('/',1)[0]; g=json.load(open(f'{W}/t-{t}.json'))
kk=lambda k:{a:','.join(x for x in b.split(',') if not x.endswith(':0')) for a,b in k.items()}
ref=json.load(open(f'{W}/t-{t}-rapor4-acik.json'))
for kip in sys.argv[2:]:
  o=json.load(open(f'{W}/t-{t}-rapor4-{kip}.json')); n=m=0; print(kip,o.get('#mutabakat','')[:300])
  for k in o:
    if k[0]=='#': continue
    if o[k]['hata']: print('HATA',k,o[k]['hata'][:1])
    for d in ('2027-01-20','2027-02-20','2027-05-12'):
      z=lambda r:(r['bak'],r['gec'],kk(r['k']))
      if z(o[k][d])!=z(ref[k][d]):
        n+=1
        if n<4: print('açıktan ayrı',kip,k,d,z(o[k][d]),z(ref[k][d]),g[k])
        break
    if k.endswith(' E') and '2027-02-20':
      d='2027-02-20'
      if z(o[k][d])!=z(o[k[:-1]+'D'][d]):
        m+=1
        if m<4: print('düzeltme≠baştan',kip,k,d,z(o[k][d]),z(o[k[:-1]+'D'][d]),g[k])
  print(kip,'açıktan ayrı',n,'düzeltme≠baştan',m)
