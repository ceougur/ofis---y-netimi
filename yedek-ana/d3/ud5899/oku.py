import json,sys
t=sys.argv[1]; d=json.load(open(f'/root/destek-ortam/ana-yk/ud-iz/t{t}.jsonl.son.json',encoding='utf-8'))
print(f"##### TOHUM {t} op {d['op']} {d['cur']} kilit {d['lock'] or '-'}")
if 'kart' in d:
    k=d['kart']; tt=k['totals']
    print('MODEL',d['model'],'· KART total',tt['total'],'ownPaid',tt['ownPaid'],'remaining',tt['remaining'],'accountPaid',tt['accountPaid'],'returned',tt['returned'],'overdue',tt['overdue'])
    print('  taksitler',[(i['v'],i['t'],'kalan',i['k'],'own',i['own'],'acc',i['acc'],'ret',i['ret']) for i in k['items']])
    f=d['fatura']; print('FATURA',f['no'],'payable',f['payable'],'open',f['open'],'· kapatanlar',[(c['date'],c['label'],c['amount'],c['mode']) for c in f['closers']])
    print('İADELER',[(i['t'],i['tutar'],i['durum'],'lockKept',i['lockKept'],'geri',i['geri']) for i in d['iadeler']])
    for p in d['cari']['plans']: print('  KART',p['id'][:9],p['ad'],{x:p['totals'][x] for x in ('total','ownPaid','remaining','extra','overdue')})
else:
    for r in d['son']: print('İSTEK',r['op'],r['method'],r['url'][:90],json.dumps(r.get('body'),ensure_ascii=False)[:330],'→',r['status'],json.dumps(r['yanit'],ensure_ascii=False)[:420])
    print('MODEL cari',d['modelCari'])
    for k in d['kartlar']:
        pt=k['program'] or {}
        print('  KART',k['id'][:9],k['ad'],k['durum'],'fatura' if k['fatura'] else '-','kapsar' if k['kapsar'] else '-','program',{x:pt.get(x) for x in ('total','ownPaid','remaining','accountPaid','returned','extra')},'model',k['model'],'taksit',[(i['v'],i['t'],i['k'],'own',i['own'],'acc',i['acc'],'ret',i['ret']) for i in k['items']][:7])
    for i in d['iadeler']: print('  BELGE',i['tur'],i['t'],i['tutar'],i['durum'],'asıl' if i['asil'] else '-','lockKept',i['lockKept'],'kart' if i['kart'] else '-','rest',i['rest'])
c=d['cari']['totals']; print('CARİ',{x:c.get(x) for x in ('balance','planTotal','planRemaining','overdue','overdueDebt','overdueDebtCount')})
for l in d['cari']['ledger']: print('   ',l['t'],l['ne'],'B',l['b'],'A',l['a'],'bk',l['bk'],'|',(l['not'] or '')[:80])
