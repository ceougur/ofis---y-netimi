import { ac, yaz } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api, '001');
const S = {};
const L = () => [x.line('Hizmet', 250, 20, 3)];
// K1 KS41-1
S.k1 = await x.cari('Kaya Mobilya');
S.f1 = await x.fatura({ acc: S.k1, date: '2026-12-01', lines: L(), rest: 'installments', inst: { count: '3', firstDue: '2026-12-15', everyMonths: '1' } });
console.log(JSON.stringify(S.f1).slice(0, 800));
await b.close();
yaz('/root/destek-ortam/ms-ux-son/s1.json', S);
