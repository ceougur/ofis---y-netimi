import { ac } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api);
const bank = (await api('GET', x.P('bank/accounts'))).b.data.accounts[0];
console.log(bank.id, Object.keys(bank).join(','));
const a = await x.cari('Deneme Sonda', 'customer');
for (const m of ['bank','transfer','havale','eft']) {
  const r = await api('POST', x.P(`accounts/${a}/entries`), { amount:'1', method:m, date:'2026-02-01', note:'', kind:'in', refundOf:'', bankAccountId: bank.id });
  console.log(m, r.s, JSON.stringify(r.b).slice(0,300));
}
await b.close();
