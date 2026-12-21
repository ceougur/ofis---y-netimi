import { ac } from './ortak.mjs';
import { mk } from './islem.mjs';
import fs from 'node:fs';
const [,, url, saat] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api);
const id = JSON.parse(fs.readFileSync('/root/destek-ortam/ms-ux-son/d.json'));
const L = x.line;
const body = { kind:'sale', scenario:'service_sale', accountId: id.ay2, originalId:'', issueDate:'2026-12-30', issueTime:'10:00', profile:'KAGIT', currency:'TRY', rate:'', pricesIncludeVat:false, discountRate:'0', number:'', paperNo:'', orderNo:'', orderDate:'', despatchNo:'', despatchDate:'', vatPeriod:'', note:'', lines:[L('Geç Hizmet', 1000, 20)], payment:{ cash:[], cheques:[], endorse:[], rest:'open', dueDate:'', installments:{count:'3',firstDue:'',everyMonths:'1'} } };
for (const q of ['hofArchive=2026&yenile=yenile-2026-10962fad']) {
  const r = await api('POST', `/api/workspace/invoices?hofCompany=sirket-001&${q}`, body);
  console.log(q, r.s, (r.b.error || JSON.stringify(r.b).slice(0,400)));
  if (r.s < 300) break;
}
await b.close();
