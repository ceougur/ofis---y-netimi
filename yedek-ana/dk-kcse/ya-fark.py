import json, sys, collections
D='/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dk-kcse/'
e=json.load(open(D+'ya-eski.json'))['kayitlar']; y=json.load(open(D+'ya-yeni.json'))['kayitlar']
key=lambda r:(r['senaryo'],r['anahtar'])
E={key(r):r for r in e}; Y={key(r):r for r in y}
print('eski',len(e),len(E),'yeni',len(y),len(Y))
print('paket yeni', collections.Counter(r['paket'] for r in y))
print('paket eski', collections.Counter(r['paket'] for r in e))
yeni=[k for k in Y if k not in E]; kap=[k for k in E if k not in Y]
deg=[k for k in Y if k in E and (Y[k]['beklenen']!=E[k]['beklenen'] or Y[k]['program']!=E[k]['program'])]
pk=[k for k in Y if k in E and Y[k]['paket']!=E[k]['paket']]
print('yeni',len(yeni),'kapanan',len(kap),'deger degisen',len(deg),'paket degisen',len(pk))
print('yeni paket', collections.Counter(Y[k]['paket'] for k in yeni))
print('yeni senaryo', collections.Counter(k[0] for k in yeni))
print('--- paket degisen')
for k in pk: print(k, E[k]['paket'],'->',Y[k]['paket'], Y[k].get('not',''))
print('--- kapanan')
for k in kap: print(k, E[k]['paket'], json.dumps(E[k]['beklenen'],ensure_ascii=False)[:100], json.dumps(E[k]['program'],ensure_ascii=False)[:100])
print('--- deger degisen')
for k in deg: print(k, E[k]['paket'],'->',Y[k]['paket'],'| b',json.dumps(E[k]['beklenen'],ensure_ascii=False)[:80],'->',json.dumps(Y[k]['beklenen'],ensure_ascii=False)[:80],'| p',json.dumps(E[k]['program'],ensure_ascii=False)[:80],'->',json.dumps(Y[k]['program'],ensure_ascii=False)[:80])
