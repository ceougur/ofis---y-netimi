K='/root/destek-ortam/ana-yk/gunluk-255/'
def isle(p,ciftler):
    s=open(K+p,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+p,'w',encoding='utf-8').write(s)
isle('server/routes/invoices.mjs',[
('''    const money = value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0);
''','''    const money = value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0);
    const price = value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(Number(value) || 0); // birim fiyat kuruş altı olabilir
'''),
('"Birim Fiyat": priceFormat.format(Number(line.unitPrice) || 0), "İskonto %"','"Birim Fiyat": price(line.unitPrice), "İskonto %"'),
])
isle('client/assets/hof-stock.js',[
('help: preturn && !move && item.unitPrice ? `Alış fiyatı ${money(item.unitPrice)}` : !incoming && !move && item.salePrice ? `Satış fiyatı ${money(item.salePrice)}${item.unitPrice ? ` · alış ${money(item.unitPrice)}` : ""}` : "" }',
 'help: preturn && !move && item.unitPrice ? `Alış fiyatı ${priceMoney(item.unitPrice)}` : !incoming && !move && item.salePrice ? `Satış fiyatı ${priceMoney(item.salePrice)}${item.unitPrice ? ` · alış ${priceMoney(item.unitPrice)}` : ""}` : "" }'),
])
isle('client/assets/hof-invoices.js',[
('doc.status === "draft" && !ret && doc.payment?.dueDate && doc.payment.rest !== "installments" ? esc(HOF.formatDate(`${doc.payment.dueDate}T12:00:00`)) : "")}',
 'doc.status === "draft" && !ret && doc.payment?.dueDate && doc.payment.rest !== "installments" ? esc(HOF.formatDate(draftPaid(doc) ? doc.issueDate : `${doc.payment.dueDate}T12:00:00`)) : "")}'),
('  const totalLabel = doc => (doc.kind === "smm"','''  /** Taslağın tamamı peşin ve evrakla ödeniyor mu (kaydedilince vade belge günüdür — sunucu paymentInput). */
  const draftPaid = doc => [...(doc.payment?.cash || []), ...(doc.payment?.cheques || [])].reduce((sum, item) => sum + (amountNum(item.amount) || 0), 0) > (Number(doc.payableTotal) || 0) - 0.005;
  const totalLabel = doc => (doc.kind === "smm"'''),
])
