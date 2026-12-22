# oku-red.py <son.json> — ilk 'yanlış ret' anındaki durum: istek, kart (program / model), kartın faturası, iadeleri, cari ekstresi
import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
print('op',d['op'],d['cur'],'kilit',d['lock'],'kilitler',d['kilitler'],'cari',d['accId'],'model bakiye',d['modelCari'])
for r in d['son']: print('İSTEK',r['op'],r['cur'],r['method'],r['url'][:120],json.dumps(r.get('body'),ensure_ascii=False)[:400],'→',r['status'],json.dumps(r['yanit'],ensure_ascii=False)[:500])
def tl(c): return round(c/100,2)
for k in d['kartlar']:
    p=k['program'] or {}; m=k['model']; hedef=' <== BU KART' if k['id']==d['planId'] else ''
    print('KART',k['id'][:13],p.get('name'),p.get('status'),'fatura',(m.get('invoiceId') or '-')[:16],'covers',m.get('covers'),'açılış',m.get('registeredOn'),'sıra',m.get('order'),hedef)
    t=p.get('totals') or {}
    print('    program',{x:t.get(x) for x in ('total','ownPaid','paid','remaining','ownRemaining','queueRemaining','accountPaid','returned','extra','collectLeft')},'model',{'total':tl(m['total']),'paid':tl(m['paid'])})
    if hedef: print('    taksitler',[(i.get('dueDate'),i.get('amount'),'kalan',i.get('remaining'),'own',i.get('ownPaid'),'acc',i.get('accountPaid'),'ret',i.get('returned'),'ownRem',i.get('ownRemaining')) for i in p.get('items') or []])
print('KART HAREKETLERİ',[(e['planId'][:13],e['kind'],tl(e['amount']),e['date'],e['method']) for e in d['planEntries']])
for x in d['belgeler']:
    f=d['faturalar'].get(x['id']) or {}
    print('BELGE',x['kind'],x['date'],x['number'],'tutar',tl(x['tryPayable']),x['status'],'rest',tl(x.get('rest') or 0),'asıl',(x.get('originalId') or '-')[:16],'id',x['id'][:16],'lockKept',x.get('lockKept'),'kart',(x.get('planId') or '-')[:13],'peşin/geri',[(c['kind'],tl(c['amount']),c['method']) for c in x.get('cashRows') or []],'çek',len(x.get('chequesCreated') or []),'| program açık',f.get('open'),'durum',f.get('status'),'kapatan',[(c.get('date'),c.get('label'),c.get('amount'),c.get('mode')) for c in f.get('closers') or []])
c=d['cari'] or {}; print('CARİ',{x:(c.get('totals') or {}).get(x) for x in ('balance','planTotal','planRemaining','overdue')})
for l in c.get('ledger') or []: print('   ',l.get('date'),l.get('label') or l.get('title') or l.get('kind'),'B',l.get('debit'),'A',l.get('credit'),'bk',l.get('balance'),'|',(l.get('note') or '')[:90])
