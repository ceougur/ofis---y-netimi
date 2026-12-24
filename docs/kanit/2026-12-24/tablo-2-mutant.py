import subprocess,re,os,sys
R='/root/destek-ortam/tablo-2/mutant/'
FS='server/lib/financial-statements.mjs'; RM='server/routes/reports-mali.mjs'; GN='server/lib/gl-names.mjs'
D='test/mali-tablo-devir-255.test.mjs'; K='test/mali-tablo-kural-farki-255.test.mjs'
M=[
('M0 değişiklik yok (yeşil olmalı)',FS,'','',D),
('M1 devrin Açılış Fişi kendi yılına (−1 yok)',FS," - (COALESCE(o.type, v.type) = 'opening' AND COALESCE(o.source, v.source, '') LIKE 'devir:%') AS year"," AS year",D),
('M2 ters kayıt kendi yılına',FS,"CAST(substr(COALESCE(o.date, v.date), 1, 4) AS INTEGER) - (","CAST(substr(v.date, 1, 4) AS INTEGER) - (",D),
('M3 yıl içi fiş de geçmiş yıl (< → <=)',FS,"WHERE year < CAST","WHERE year <= CAST",D),
('M4 pay iki kez sayılır',FS,"      own -= share.minor;\n","",D),
('M5 yıllar aynı satırda (kalem anahtarı)',FS,"const key = yil ? `${hesap}|${yil}` : hesap;","const key = hesap;",D),
('M6 yıllar aynı satırda (rapor anahtarı)',RM,'${row.yil ? `|${row.yil}` : ""}','',D),
('M7 düğme hep çizilir',RM,"|| partial(pair) ?","?",D),
('M8 Gelir Tablosu Sonucu yazılmaz',RM,"if (accounts.length) for (const pair of pairs.filter(sameName))","if (false) for (const pair of pairs.filter(sameName))",D),
('M9 591 kâr kaleminde',FS,'591: Object.freeze({ kalem: "V.E"','591: Object.freeze({ kalem: "V.D"',D),
('M10 H2 fişin tersi değil kendisi',FS,"SUM(credit_minor - debit_minor) AS net FROM ledger_voucher_lines","SUM(debit_minor - credit_minor) AS net FROM ledger_voucher_lines",K),
('M11 H2 dönem dışındaki fiş de',FS,".active.filter(voucher => voucher.date >= from);",".active;",K),
('M12 H2 hesap süzgeci yok',FS,"    .filter(line => accounts(line.account));\n  return { exact: true","    ;\n  return { exact: true",K),
('M13 H3 580 da Kârı',GN,'sub.startsWith("570") ? "Kârı" : "Zararı"','"Kârı"',D),
]
env=dict(os.environ,HUKUK_LICENSE_URL='http://127.0.0.1:9',TMPDIR='/root/destek-ortam/tablo-2/tmp',TZ='UTC')
for ad,f,a,b,t in M:
    p=R+f; s=open(p,encoding='utf-8').read()
    if a:
        assert s.count(a)==1,(ad,s.count(a))
        open(p,'w',encoding='utf-8').write(s.replace(a,b))
    try:
        r=subprocess.run(['bash','/root/destek-ortam/yuk-yer.sh','timeout','-k','5','300','node','--test',t],cwd=R,env=env,capture_output=True,text=True)
        n=dict(re.findall(r'^# (tests|pass|fail|cancelled) (\d+)',r.stdout,re.M))
        names=[x.strip()[:60] for x in re.findall(r'^    not ok \d+ - (.*)$',r.stdout,re.M)]
        print(f"{ad} | çıkış {r.returncode} | {n} | {'YAKALANDI' if r.returncode and int(n.get('fail',0))>0 else 'GEÇTİ'} | {names[:4]}",flush=True)
    finally:
        open(p,'w',encoding='utf-8').write(s)
