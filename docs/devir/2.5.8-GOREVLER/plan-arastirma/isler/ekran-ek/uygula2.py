import sys,os,re
K=sys.argv[1]
def r(f,a,b,count=1):
    p=os.path.join(K,f); t=open(p,encoding='utf8',newline='').read(); c=t.count(a)
    if c!=count: print('!!',f,c,a[:90]); return
    open(p,'w',encoding='utf8',newline='').write(t.replace(a,b))
r('server/routes/invoices.mjs',"first = null, firstMove = null } = {}) {","first = null, firstMove = null, oldEndorsed = null } = {}) {")
r('server/routes/stock.mjs','import { methodInput } from','import { methodInput, methodLabel } from')
for f,o in (('client/assets/hof-stock.js','HOF.methodLabel(move.method, move.kind === "in" ? "out" : "in")'),('server/routes/stock.mjs','methodLabel(move.method, move.kind === "in" ? "out" : "in")')):
    r(f,o,o.replace('move.kind === "in" ? "out" : "in"','move.kind === "out" || move.reason === "return" ? "in" : "out"'))
r('server/lib/account-ledger.mjs',"  for (const entry of ledger.book({ from: okumaBasi, to })) {\n    if ((to && entry.date > to) || entry.date < okumaBasi) continue;\n    const once = from && entry.date < from;","  for (const entry of ledger.book({ from: okumaBasi, to })) {\n    if ((to && entry.date > to) || entry.date < okumaBasi) continue;\n    const once = from && entry.date < from;\n    // Karşı satırın carisi (Kasa / Banka satırında paranın kimden geldiği, kime gittiği): yalnız maddede tek cari varsa. Bakiye ve süzgeç satırın kendi carisinden.\n    const kisiler = once ? [] : [...new Set(entry.lines.map(line => line.party).filter(Boolean))];")
r('server/lib/account-ledger.mjs','party: line.party || "", borcMinor','party: line.party || "", ...(!line.party && kisiler.length === 1 ? { maddeParty: kisiler[0] } : {}), borcMinor')
