import { ac } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat, co, ...ids] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api, co);
for (const id of ids) {
  const r = await api('GET', x.P('plans/' + id)); const d = r.b.data; const p = d.plan || d;
  const t = p.totals || d.totals || {};
  console.log('KART', p.name, 'durum', p.status, 'Toplam', t.total, 'Tahsil', t.paid, 'İade', t.returned, 'Kalan', t.remaining, 'Geciken', t.overdue);
  for (const it of (p.items || d.items || [])) console.log('  ', it.no ?? it.seq, it.dueDate, it.amount, 'öd', it.paid, 'kal', it.remaining, it.status, it.returned ? 'iade '+it.returned : '', it.closedBy ? JSON.stringify(it.closedBy).slice(0,80) : '');
}
await b.close();
