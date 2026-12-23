import re,sys
K='/root/destek-ortam/255-dalga1/fatura/kopya/server/'
def sub(f,a,b,n=1):
    p=K+f; s=open(p,encoding='utf8').read(); assert s.count(a)>=1,(f,a[:80],s.count(a)); s=s.replace(a,b,n); open(p,'w',encoding='utf8').write(s)
# defter
sub('lib/general-ledger.mjs','  for (const row of rows.invoices || []) {\n    party = row.party || "";','  for (const row of rows.invoices || []) {\n    const once = out.length;\n    party = row.party || "";')
sub('lib/general-ledger.mjs','''        { account: oldReturnVat(shift, row.date) ? "191" : "391", side: "credit", amount: vat },
      ]);
    }
''','''        { account: oldReturnVat(shift, row.date) ? "191" : "391", side: "credit", amount: vat },
      ]);
    }
    if (row.cancelDate && out.length > once) {
      const asil = out[out.length - 1];
      asil.doubtful = { skip: true };
      out.push(stamp({ id: `invoice-cancel:${row.id}`, date: row.cancelDate, source: "Fatura İptali", text: label, lines: asil.lines.map(l => ({ ...l, debit: l.credit, credit: l.debit })), doubtful: { skip: true } }));
    }
''')
sub('lib/general-ledger.mjs','  "stock-open": 22,','  "stock-open": 22,\n  "invoice-cancel": 23,')
sub('routes/ledger.mjs',"i.try_payable AS tryPayable, a.type","i.try_payable AS tryPayable, i.cancel_date AS cancelDate, a.type")
sub('routes/ledger.mjs',"WHERE ${X}i.status = 'issued'${where(\"i\", [[set?.parties, \"SELECT id FROM invoices","WHERE (${X}i.status = 'issued' OR (${X}i.status = 'cancelled' AND ${X}i.cancel_date <> ''))${where(\"i\", [[set?.parties, \"SELECT id FROM invoices")
# iptal
sub('routes/invoices.mjs','''user.id, stamp, limited(reason, 300, "İptal nedeni"), user.id, stamp, invoice.id);
''','''user.id, stamp, limited(reason, 300, "İptal nedeni"), user.id, stamp, invoice.id);
      if (!silent) {
        const son = `${invoice.issueDate.slice(0, 4)}-12-31`;
        let gun = fromBank && process.env.MASRAF !== "iptal" ? invoice.issueDate : today() > invoice.issueDate ? today() : invoice.issueDate;
        if (gun > son) {
          if (store.get("SELECT 1 AS x FROM vat_offsets WHERE month = ? AND status = 'active'", son.slice(0, 7))) throw new HttpError(409, "ARALIK MAHSUPLU", { code: "invoice-cancel-year-closed" });
          gun = son;
        }
        period?.assertOpen(gun, "Fatura iptali");
        store.run("UPDATE invoices SET cancel_date = ? WHERE id = ?", gun, invoice.id);
      }
''')
sub('routes/invoices.mjs','posOutcome = "refunded", paidCard = "close" } = {}) {\n    const touched','posOutcome = "refunded", paidCard = "close", silent = false } = {}) {\n    const touched')
sub('routes/invoices.mjs','force, posOutcome, paidCard: "reject" });\n        invoice','force, posOutcome, paidCard: "reject", silent: true });\n        invoice')
# kapı
sub('lib/integrity-scope.mjs','entry.id.startsWith("invoice:")), account)','entry.id.startsWith("invoice:") || entry.id.startsWith("invoice-cancel:")), account)')
# dönem haritaları
eski="SELECT id, vat_period AS period FROM invoices WHERE kind = 'purchase' AND status = 'issued' AND vat_period <> '' AND vat_period <> substr(issue_date, 1, 7)"
yeni="SELECT 'invoice:' || id AS id, vat_period AS period FROM invoices WHERE kind = 'purchase' AND (status = 'issued' OR (status = 'cancelled' AND cancel_date <> '')) AND vat_period <> '' AND vat_period <> substr(issue_date, 1, 7) UNION ALL SELECT 'invoice-cancel:' || id, MAX(vat_period, substr(cancel_date, 1, 7)) FROM invoices WHERE kind = 'purchase' AND status = 'cancelled' AND cancel_date <> '' AND vat_period <> ''"
sub('routes/tax.mjs',eski,yeni); sub('routes/tax.mjs','[`invoice:${row.id}`, row.period]','[row.id, row.period]')
p=K+'lib/devir/plan-reader.mjs'; s=open(p,encoding='utf8').read(); assert s.count(eski)==2
s=s.replace(eski+' AND issue_date <= ?", K)',yeni+' AND issue_date <= ?1".replace("substr(issue_date, 1, 7) UNION", "substr(issue_date, 1, 7) AND issue_date <= ?1 UNION"), K)').replace(eski,yeni).replace('[`invoice:${row.id}`, row.period]','[row.id, row.period]'); open(p,'w',encoding='utf8').write(s)
# devir cari toplamı
sub('lib/devir/plan.mjs','''  const accounts = [];
  const netByParty = new Map();''','''  for (const entry of entries) {
    if (!String(entry.id).startsWith("invoice-cancel:")) continue;
    for (const line of entry.lines) {
      const row = line.party && CH_ACCOUNTS.has(String(line.account)) ? chByParty.get(line.party)?.get(String(line.account)) : null;
      if (!row) continue;
      const minor = (Number(line.debit) || 0) + (Number(line.credit) || 0);
      row.debit -= minor;
      row.credit -= minor;
    }
  }
  const accounts = [];
  const netByParty = new Map();''')
# değerleme
sub('lib/stock-valuation.mjs','export function loadValuationInput(store) {','export function loadValuationInput(store, { cancelled = false } = {}) {')
sub('lib/stock-valuation.mjs','  if (!frozen.runs.length) return { items, moves };','''  if (cancelled && hasColumn(store, "invoices", "cancel_date")) {
    for (const row of store.all(`SELECT l.item_id AS itemId, i.kind, l.qty, CASE WHEN i.rate = 1 THEN l.net ELSE ROUND(l.net * i.rate, 2) END AS amount, i.issue_date AS date, i.cancel_date AS cancelDate
      FROM invoices i JOIN invoice_lines l ON l.invoice_id = i.id WHERE i.status = 'cancelled' AND i.cancel_date <> '' AND l.goods = 1 AND l.item_id <> ''`)) {
      if (!known.has(row.itemId)) continue;
      const giris = row.kind === "purchase" || row.kind === "sale_return";
      const qty = toMilli(row.qty) * (giris ? 1 : -1);
      const cls = row.kind === "purchase" ? MOVE_CLASS.purchase : row.kind === "purchase_return" ? MOVE_CLASS.purchaseReturn : MOVE_CLASS.quantity;
      const back = cls === MOVE_CLASS.purchase ? MOVE_CLASS.purchaseReturn : cls === MOVE_CLASS.purchaseReturn ? MOVE_CLASS.purchase : cls;
      const valueMinor = cls === MOVE_CLASS.quantity ? 0 : toMinor(row.amount);
      moves.push({ itemId: row.itemId, date: row.date, cls, qtyMilli: qty, valueMinor }, { itemId: row.itemId, date: row.cancelDate, cls: back, qtyMilli: -qty, valueMinor });
    }
    moves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  if (!frozen.runs.length) return { items, moves };''')
p=K+'lib/financial-statements.mjs'; s=open(p,encoding='utf8').read(); a='createStockValuation(loadValuationInput(store))'; assert s.count(a)==3
i=s.rindex(a); s=s[:i].replace(a,'createStockValuation(loadValuationInput(store, { cancelled: process.env.DEGER !== "0" }))')+s[i:]; open(p,'w',encoding='utf8').write(s)
print('tamam')
