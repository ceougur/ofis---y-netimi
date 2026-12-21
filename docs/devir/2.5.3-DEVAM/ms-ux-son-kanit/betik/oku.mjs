import { ac, yaz } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat, cikti, ...pids] = process.argv;
const { b, api } = await ac(url, saat, { log: false });
const x = mk(api);
const out = { cari: {}, kart: {}, rapor: {} };
for (const a of await x.cariler()) out.cari[a.name] = { bakiye: a.balance ?? a.balanceMinor ?? a.bakiye, overdue: a.overdue ?? a.overdueMinor, raw: Object.fromEntries(Object.entries(a).filter(([k,v]) => /bal|due|debt|credit|open/i.test(k))) };
for (const id of pids) { const d = (await api('GET', x.P('plans/' + id))).b.data; const p = d.plan || d; out.kart[p.name] = { status: p.status, totals: p.totals || d.totals, items: (p.items||d.items||[]).map(i => ({ due: i.dueDate, amount: i.amount, paid: i.paid, remaining: i.remaining, status: i.status, returned: i.returned })) }; }
for (const q of ['mizan?from=2027-01-01&to=2027-12-31','mizan?from=2026-01-01&to=2026-12-31','hesap-mizani?from=2026-01-01&to=2026-12-31','hesap-mizani?from=2027-01-01&to=2027-12-31','kdv-ozeti?from=2026-01-01&to=2026-12-31','acik-faturalar','alacak-yaslandirma','geciken-taksitler','supheli-alacaklar?from=2026-01-01&to=2027-12-31','taksit-kartlari']) {
  const d = (await api('GET', x.P('report-center/' + q))).b.data; out.rapor[q] = d ? { rows: d.rows, footers: d.footers, summary: d.summary } : null;
}
yaz(cikti, out);
await b.close();
