import subprocess,os,re,time
R='/root/destek-ortam/dk-fatura-hesap/mut'
T={'I':'test/iptal-ters-kayit-255.test.mjs','V':'test/iptal-ters-kayit-devir-255.test.mjs','S':'test/fatura-duzenle-sira-255.test.mjs','G':'test/gider-turu-255.test.mjs','E':'test/kdv-donem-etiketi-255.test.mjs'}
M=[
('M1 months filtresi yok','server/routes/tax.mjs','.filter(([, row]) => row.out || row.input)','','IE'),
('M2 kilit alanlarinda cancel_date yok','server/lib/integrity-scope.mjs',', "cancel_date"]',']','I'),
('M3 devir donem haritasi K sinirsiz','server/lib/devir/plan-reader.mjs','vatPeriodMap(store, K)','vatPeriodMap(store)','V'),
('M5 iptalli stok hareketi siralanmaz','server/lib/stock-valuation.mjs','moves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));','','I'),
('M6 islem karti suzgeci yok','server/lib/bank/movements.mjs','reversed ? entry => !/^invoice(-cancel)?:/.test(entry.id) : undefined','undefined','I'),
('M8 firstMove en son satir','server/routes/invoices.mjs',"source_id = ? ORDER BY created_at, rowid LIMIT 1\", existing.id) || null","source_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1\", existing.id) || null",'S'),
('M9 iptal silinmis urunu tanimaz: alistan iade degeri 0','server/lib/stock-valuation.mjs','purchase_return: [MOVE_CLASS.purchaseReturn, MOVE_CLASS.purchase, -1]','purchase_return: [MOVE_CLASS.quantity, MOVE_CLASS.quantity, -1]','I'),
('M10 supheli ayirici ters kaydi tahsilat sayar (yalniz ters)','server/lib/general-ledger.mjs','credit: line.debit })), doubtful: { skip: true },','credit: line.debit })),','I'),
('M11 iade kalemi hesabi asildan degil turden','server/routes/invoices.mjs','account: kind === "sale_return" ? "610" : origin.glAccount,','account: kind === "sale_return" ? "610" : lineAccount(kind, { goods: Boolean(origin.goods), expenseCode: origin.expenseCode }),','G'),
]
env=dict(os.environ)
for ad,f,a,b,t in M:
    p=os.path.join(R,f); s=open(p).read(); n=s.count(a)
    if n<1: print(ad,'BULUNAMADI',flush=True); continue
    open(p,'w').write(s.replace(a,b))
    t0=time.time(); r=subprocess.run(['node','--test',*[T[x] for x in t]],cwd=R,env=env,capture_output=True,text=True)
    open(p,'w').write(s)
    g=lambda k:(re.findall(r'(?:#|ℹ) '+k+r' (\d+)',r.stdout) or ['?'])[0]
    print(ad,'kod',r.returncode,'tests',g('tests'),'fail',g('fail'),'skip',g('skipped'),round(time.time()-t0),'sn','OLDU' if r.returncode else 'YASADI',flush=True)
