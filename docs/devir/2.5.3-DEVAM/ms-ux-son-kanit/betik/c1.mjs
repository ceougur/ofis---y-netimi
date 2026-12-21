import { ac, yaz } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat, faz, dosya] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api, '001');
const F = '/root/destek-ortam/ms-ux-son/' + dosya;
const L = (q=3) => [x.line('Hizmet', 250, 20, q)];
if (faz === '1') {
  const S = {};
  S.a = await x.cari('Kapsayan Kart Müşteri');
  S.fa = await x.fatura({ acc: S.a, date: '2026-12-01', lines: L() });
  S.pa = (await x.plan(S.a, 'Kapsayan Kart Müşteri', 900, 3, '2027-02-01')).id;
  S.b = await x.cari('Kendi Kart Müşteri');
  S.fb = await x.fatura({ acc: S.b, date: '2026-12-01', lines: L(), rest: 'installments', inst: { count: '3', firstDue: '2027-02-01', everyMonths: '1' } });
  S.fa = { id: S.fa.id }; S.fb = { id: S.fb.id, planId: S.fb.planId };
  console.log(JSON.stringify((await x.kilit('2026-12-31')).b).slice(0,200));
  await x.iade({ inv: S.fa, date: '2027-01-10', qtyFrac: 1/3 });
  await x.iade({ inv: S.fb, date: '2027-01-10', qtyFrac: 1/3 });
  yaz(F, S);
}
if (faz === '2') {
  const S = JSON.parse((await import('node:fs')).readFileSync(F));
  await x.kartTahsil(S.pa, 300, '2027-01-20');
  await x.kartTahsil(S.fb.planId, 300, '2027-01-20');
}
for (const c of await x.cariler()) console.log(c.name, 'bakiye', c.balance, 'kartKalan', c.planRemaining, 'gecikmiş', c.overdue);
await b.close();
