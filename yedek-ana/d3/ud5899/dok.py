import json,re,sys
t=sys.argv[1]; D='/root/destek-ortam/ana-yk/ud-iz/'
out=open(D+f't{t}.out',encoding='utf-8').read()
m=re.search(r'Taksit kartı (.+?) \((plan-[\w-]+), fatura (invoice-[\w-]+|-)',out)
if len(sys.argv)>2: plan,inv=sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else '')
else: plan,inv=m.group(2),m.group(3)
L=[json.loads(x) for x in open(D+f't{t}.jsonl',encoding='utf-8')]
acc=None
for r in L:
    y=json.dumps(r['yanit'],ensure_ascii=False)
    if inv and inv in y and r['method']=='POST' and r['url'].endswith('/invoices'):
        acc=r.get('body').get('accountId'); print('fatura açılışı op',r['op'],r['cur'],'cari',acc,json.dumps(r.get('body'),ensure_ascii=False)[:700]); break
if not acc:
    for r in L:
        if plan in json.dumps(r['yanit'],ensure_ascii=False) and isinstance(r.get('body'),dict) and r.get('body').get('accountId'): acc=r.get('body')['accountId']; print('kart açılışı op',r['op'],r['cur'],acc,json.dumps(r.get('body'),ensure_ascii=False)[:500]); break
ids={acc,plan,inv}-{None,'','-'}
# cariye ait kimlikler: yanıtında cari geçen her kayıt
print('--- cariye dokunan başarılı işlemler')
bag=set(ids)
for r in L:
    s=json.dumps(r.get('body'),ensure_ascii=False)+r['url']; y=json.dumps(r['yanit'],ensure_ascii=False)
    if any(i in s for i in bag) or (acc and acc in y and len(y)<200000 and r['status']==200):
        if r['status']==200:
            d=r['yanit'].get('data',r['yanit']) if isinstance(r['yanit'],dict) else {}
            if isinstance(d,dict) and isinstance(d.get('id'),str): bag.add(d['id'])
        b=json.dumps(r.get('body'),ensure_ascii=False) if r.get('body') is not None else ''
        kod='' if r['status']==200 else ' → '+str(r['status'])+' '+str((r['yanit'] or {}).get('code') if isinstance(r['yanit'],dict) else '')
        print(f"{r['op']:5d} {r['cur']} kilit {r['lock'] or '-':10s} {r['method']:6s} {r['url'][:110]} {b[:330]}{kod}")
