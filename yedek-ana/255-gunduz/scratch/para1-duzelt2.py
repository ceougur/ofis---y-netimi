K='/root/destek-ortam/ana-yk/para1-255/'
def oku(p): return open(K+p,encoding='utf-8',newline='').read()
def yaz(p,s): open(K+p,'w',encoding='utf-8',newline='').write(s)
def d(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:110]); return s.replace(a,b)
p='server/lib/devir/renew.mjs'; s=oku(p)
s=d(s,'''const cardCols = (store, table, schema = "main") => contentCols(table, columnsOf(store, table, schema)).filter(col => !(DEVIR_TOUCHED[table] || []).includes(col));''','''const cardCols = (store, table) => contentCols(table, columnsOf(store, table)).filter(col => !(DEVIR_TOUCHED[table] || []).includes(col)).sort();''')
s=d(s,'''    // Yeni yılda iptal edilmiş iadenin büyüttüğü kartlar aşağıda bütün olarak taşınır.
    for (const key of ["eklenen", "degisen", "silinen"]) row[key] = row[key].filter(item => !ownCard(table, item));
''','''    const rest = keys => keys.filter(key => !ownCard(table, key)); // yeni yılda iptal edilmiş iadenin büyüttüğü kartlar aşağıda bütün olarak taşınır
''')
s=d(s,'    for (const key of row.eklenen) {\n      const exists','    for (const key of rest(row.eklenen)) {\n      const exists')
s=d(s,'    for (const key of row.degisen) {\n      const exists','    for (const key of rest(row.degisen)) {\n      const exists')
s=d(s,'    for (const key of row.silinen) {\n      // Kartın kendisi','    for (const key of rest(row.silinen)) {\n      // Kartın kendisi')
yaz(p,s)
p='server/routes/devir.mjs'; s=oku(p)
s=d(s,'import { DEVIR_SOURCE_FILE, RENEW_TIMEOUT_MS, RENEW_WARNING, needsSecondConfirm,','import { DEVIR_SOURCE_FILE, RENEW_TIMEOUT_MS, RENEW_WARNING, cardsBeforeCancel, needsSecondConfirm,')
s=d(s,'''      if (!error?.status) log?.warn?.(`Devri Yenile başlatılamadı (${label}): ${error?.stack || error?.message || error}`);''','''      if (!error?.status || !error?.yenileNeden) log?.warn?.(`Devri Yenile başlatılamadı (${label}): ${error?.stack || error?.message || error}`);''')
s=d(s,'''    let ids = [];
    try {
      db.exec(`ATTACH DATABASE '${livePath.replaceAll("'", "''")}' AS canli`);
      ids = db.prepare(`SELECT t.id FROM main.invoices t JOIN canli.invoices c ON c.id = t.id AND c.status = 'cancelled'
        WHERE t.kind IN ('sale_return', 'purchase_return') AND t.status = 'issued' AND t.issue_date > ? ORDER BY t.issue_date DESC, t.rowid DESC`).all(job.kesim).map(row => row.id);
    } finally {
      db.close();
    }
    if (!ids.length) return;
    try {
      cancelRenewInvoices(company, { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file: kaynak, adminId: job.adminId }, admin, ids);
    } finally {''','''    let returns = [];
    try {
      db.exec(`ATTACH DATABASE '${livePath.replaceAll("'", "''")}' AS canli`);
      returns = db.prepare(`SELECT t.id, t.number AS no, t.issue_date AS tarih, COALESCE(a.name, '') AS cari FROM main.invoices t JOIN canli.invoices c ON c.id = t.id AND c.status = 'cancelled' LEFT JOIN main.accounts a ON a.id = t.account_id
        WHERE t.kind IN ('sale_return', 'purchase_return') AND t.status = 'issued' AND t.issue_date > ? ORDER BY t.issue_date DESC, t.rowid DESC`).all(job.kesim);
    } finally {
      db.close();
    }
    if (!returns.length) return;
    try {
      for (const { id, ...iade } of returns) {
        try {
          cancelRenewInvoices(company, { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file: kaynak, adminId: job.adminId }, admin, [id]);
        } catch (error) {
          if (!error?.status) throw error;
          log?.warn?.(`Devri Yenile: yeni yılda iptal edilmiş iade kopyada iptal edilemedi (${job.label}, ${iade.no}): ${error.code || ""} ${error.message}`);
          throw Object.assign(new Error("iade iptali reddedildi"), { yenileNeden: "iade-iptali", ayrinti: { ...iade, neden: error.message } });
        }
      }
    } finally {''')
yaz(p,s)
p='server/lib/devir/iletiler.mjs'; s=oku(p)
i=s.index('const DEVIR_YENILE_NEDENLERI'); print(s[i-200:i+1400])
