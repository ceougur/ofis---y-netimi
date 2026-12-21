import { ac, yaz } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api);
const bank = (await api('GET', x.P('bank/accounts'))).b.data.accounts[0].id;
const ent = async (acc, kind, amount, date, method='cash', extra={}) => x.ok(await api('POST', x.P(`accounts/${acc}/entries`), { amount:String(amount), method, date, note:'', kind, refundOf:'', bankAccountId: method==='bank'?bank:undefined, ...extra }), kind+' '+date);
const id = {};
id.beta = await x.cari('Beta Yapı Ltd', 'customer');
id.ay1 = await x.cari('Ahmet Yılmaz', 'customer');
id.ay2 = await x.cari('Ahmet Yılmaz', 'customer');
id.delta = await x.cari('Delta Ticaret', 'customer');
id.eps = await x.cari('Epsilon Market', 'customer');
id.gama = await x.cari('Gama Tedarik', 'supplier');
id.zeta = await x.cari('Zeta Kırtasiye', 'supplier');
const F = async (o) => { const d = await x.fatura(o); return d; };
const L = x.line;
// Mart
id.g1 = await F({ kind:'purchase', scenario:'expense_purchase', acc:id.gama, date:'2026-03-15', number:'GMA-001', lines:[L('Malzeme', 10000, 20)] });
id.s1 = await F({ acc:id.ay1, date:'2026-03-20', lines:[L('Danışmanlık', 5000, 10)] });
await ent(id.ay1, 'in', 5500, '2026-03-20', 'cash');
await ent(id.gama, 'out', 12000, '2026-04-30', 'bank');
// Haziran - Ağustos
id.s2 = await F({ acc:id.ay2, date:'2026-06-10', lines:[L('Bakım Hizmeti', 2000, 20)] });
id.d1 = await F({ acc:id.delta, date:'2026-07-01', lines:[L('Proje A', 3000, 20)] });
id.d2 = await F({ acc:id.delta, date:'2026-08-01', lines:[L('Proje B', 2000, 20)] });
// Eylül taksitli %1
id.e1 = await F({ acc:id.eps, date:'2026-09-05', lines:[L('Gıda Ürünü', 6000, 1)], rest:'installments', inst:{ count:'3', firstDue:'2026-10-01', everyMonths:'1' } });
// Kasım alış %10
id.z1 = await F({ kind:'purchase', scenario:'expense_purchase', acc:id.zeta, date:'2026-11-15', number:'ZT-77', lines:[L('Kırtasiye', 1000, 10)] });
// Aralık: uzman testi
id.b1 = await F({ acc:id.beta, date:'2026-12-10', lines:[L('İnşaat Hizmeti', 8333.33, 20)], rest:'open' });
await ent(id.beta, 'in', 4000, '2026-12-20', 'cash');
id.g2 = await F({ kind:'purchase', scenario:'expense_purchase', acc:id.gama, date:'2026-12-20', number:'GMA-002', lines:[L('Malzeme', 5000, 20)] });
yaz('/root/destek-ortam/ms-ux-son/d.json', id);
for (const k of ['s1','s2','d1','d2','e1','z1','b1','g1','g2']) console.log(k, JSON.stringify(id[k]).slice(0,160));
await b.close();
