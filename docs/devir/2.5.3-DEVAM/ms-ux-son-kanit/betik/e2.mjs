import { ac, yaz } from './ortak.mjs';
import { mk } from './islem.mjs';
import fs from 'node:fs';
const [,, url, saat] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api); const L = x.line;
const id = JSON.parse(fs.readFileSync('/root/destek-ortam/ms-ux-son/e.json'));
id.f5 = await x.fatura({ acc:id.k5, date:'2026-12-12', lines:[L('Hizmet', 1000, 20)] });
let r = await api('POST', x.P(`accounts/${id.k5}/doubtful`), { amount:'1200', date:'2026-12-14', reason:'note', note:'' }); console.log('supheli', r.s, JSON.stringify(r.b).slice(0,150));
r = await api('GET', x.P('tax/vat-offset')); console.log('liste', r.s, JSON.stringify(r.b).slice(0,600));
const off = (r.b.data?.offsets || r.b.data?.items || r.b.data || []).filter?.(o => (o.month||o.period) === '2026-12' && !(o.reversed||o.reversedAt));
console.log('aralik', JSON.stringify(off).slice(0,300));
if (off?.length) { r = await api('POST', x.P(`tax/vat-offset/${off[0].id}/reverse`), {}); console.log('geri', r.s, JSON.stringify(r.b).slice(0,200)); r = await api('POST', x.P('tax/vat-offset'), { month:'2026-12' }); console.log('yeniden', r.s, JSON.stringify(r.b).slice(0,300)); }
yaz('/root/destek-ortam/ms-ux-son/e.json', id);
await b.close();
