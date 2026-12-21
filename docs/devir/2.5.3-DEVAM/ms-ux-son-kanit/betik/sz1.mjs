import { ac, EK } from './ortak.mjs';
import { mk } from './islem.mjs';
import { istekler } from './dump.mjs';
const [,, url, saat] = process.argv;
const { b, page, kayit, api } = await ac(url, saat, { height: 1200 });
const x = mk(api);
const acc = (await x.cariler()).find(a => a.name === 'Ahmet Yılmaz' && a.balance > 0).id;
let r = await api('POST', x.P(`accounts/${acc}/entries`), { amount:'700', method:'bank', date:'2027-01-03', note:'', kind:'in', refundOf:'' });
console.log('bagsiz havale', r.s, JSON.stringify(r.b).slice(0, 200));
const bb = async (n) => { const d = (await api('GET', x.P('bank/accounts'))).b.data; console.log(n, 'Gerçek', d.totals.realBankMinor, 'atanmamış banka', d.totals.unassignedBankMinor, 'kart', d.totals.unassignedCardMinor, d.accounts.map(a=>a.name+':'+a.balanceMinor).join(',')); };
await bb('ONCE');
kayit.length = 0;
const M = () => page.locator('section.hof-modal').last();
await page.getByText('Banka', { exact: true }).first().click(); await page.waitForTimeout(2000);
for (let i = 0; i < 3; i++) {
  const t = (await M().innerText()).replace(/\n+/g,' / ');
  console.log(`ADIM${i}`, t.slice(0, 900));
  await page.screenshot({ path: EK + `/sz-adim${i}.png` });
  const at = M().getByRole('button', { name: /Bu Adımı Atla|Genel Bakış'a Git/ });
  if (!(await at.count())) break;
  console.log('TIKLA', await at.first().innerText());
  await at.first().click(); await page.waitForTimeout(1500);
  istekler(kayit);
  await bb('SONRA' + i);
}
await b.close();
