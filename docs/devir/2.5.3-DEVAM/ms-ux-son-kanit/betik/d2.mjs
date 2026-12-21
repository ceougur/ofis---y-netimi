import { ac, yaz } from './ortak.mjs';
import { mk } from './islem.mjs';
import fs from 'node:fs';
const [,, url, saat] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api);
const id = JSON.parse(fs.readFileSync('/root/destek-ortam/ms-ux-son/d.json'));
let r = await api('POST', x.P('bank/accounts'), {"bankName":"Örnek Bankası","name":"POS Hesabı","kind":"commercial","currency":"TRY","code":"","iban":"","showOnInvoice":false,"useCard":false,"useCheque":false,"useNote":false,"usePos":true,"opening":{"date":"2026-01-01","amount":"0","confirmed":true}});
console.log('pos hesap', r.s, JSON.stringify(r.b).slice(0,200)); id.pos = r.b?.data?.id || r.b?.data?.account?.id;
const banks = (await api('GET', x.P('bank/accounts'))).b.data.accounts; id.bank = banks[0].id;
// Epsilon 2. taksit POS ile 28.12
r = await api('POST', x.P(`plans/${id.e1.planId}/entries`), { amount:'2020', date:'2026-12-28', method:'card', itemId:'', note:'', kind:'in', bankAccountId:id.pos });
console.log('pos tahsil', r.s, JSON.stringify(r.b).slice(0,300));
// Gama alıştan iade 28.12 (GMA-002'nin 1/5'i)
const iad = await x.iade({ inv: id.g2, date:'2026-12-28', qtyFrac:0.2, kind:'purchase_return' });
console.log('iade', JSON.stringify(iad).slice(0,300)); id.gi = iad;
// Uzman testi: 2 Ocak 1.000 banka tahsilatı
r = await api('POST', x.P(`accounts/${id.beta}/entries`), { amount:'1000', method:'bank', date:'2027-01-02', note:'', kind:'in', refundOf:'', bankAccountId:id.bank });
console.log('beta banka', r.s, JSON.stringify(r.b).slice(0,200));
yaz('/root/destek-ortam/ms-ux-son/d.json', id);
await b.close();
