K='/root/destek-ortam/ana-yk/gunluk-255/'
def isle(p,ciftler):
    s=open(K+p,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+p,'w',encoding='utf-8').write(s)
# B3
isle('server/routes/invoices.mjs',[
('''      assertInvoiceVersion(body, params.id);
      await confirmDraft(user, params.id);
      result = editInvoice(user, params.id, body);''','''      assertInvoiceVersion(body, params.id);
      await confirmDraft(user, params.id);
      assertInvoiceVersion(body, params.id); // EDM beklenirken faturanın çeki kendi kartından değişmiş olabilir
      result = editInvoice(user, params.id, body);'''),
('"Birim Fiyat": money(line.unitPrice), "İskonto %"','"Birim Fiyat": priceFormat.format(Number(line.unitPrice) || 0), "İskonto %"'),
])
s=open(K+'server/routes/invoices.mjs',encoding='utf-8').read()
import re
m=re.search(r'^const moneyFormat = .*$|^const .*Intl\.NumberFormat.*$',s,re.M)
print('biçim satırı:',m.group(0)[:160] if m else None)
# madde 29: liste.pdf
isle('server/routes/stock.mjs',[
('item.minQty ? qtyText(item.minQty) : "", tl(item.unitPrice), tl(item.value),','item.minQty ? qtyText(item.minQty) : "", `${priceFormat.format(item.unitPrice || 0)} TL`, tl(item.value),'),
])
# E5
isle('client/assets/hof-bank.js',[
('''      const state = { out: setup.sign < 0, listed: Boolean(select), linked: Boolean(kept.value && kept.recorded), own: Boolean(single && kept.value) };''',
'''      const refund = box.dataset.bankPick === "card" && Boolean(form.querySelector('input[name="cardRefund"]')?.checked); // Kredi Kartına İade hesapsız yazılmaz: tarih düzeltilir
      const state = { out: setup.sign < 0, listed: Boolean(select), linked: refund || Boolean(kept.value && kept.recorded), own: Boolean(single && kept.value) };'''),
])
# DÜŞÜK-2
s=open(K+'client/assets/hof-stock.js',encoding='utf-8').read()
i=s.index('help: preturn && !move && item.unitPrice ? `Alış fiyatı ${money(item.unitPrice)}`'); print(s[i:i+330])
