// kuruşlu KDV + kilit: kesim kayıtları (heldCutItems / ownCutItems) ve kart satırları adım adım — iadenin iptali kestiği taksitleri geri getiriyor mu.
import { senaryo } from "./ortak.mjs";
const kisa = o => Object.values(o || {}).flat().map(c => `${c.dueDate}:${c.take}${c.held ? "h" : ""}`).join(" ");
async function dok(d, ad) { const s = d.server.app.store; const pl = d.n["F.plan"];
  const kart = s.get("SELECT total, status FROM plans WHERE id=?", pl); const it = s.all("SELECT due_date d, amount a FROM plan_items WHERE plan_id=? ORDER BY due_date, seq", pl).map(r => `${r.d}:${r.a}`);
  const o = await d.oku({ genis: false }); console.log(JSON.stringify({ adim: ad, islem: d.kayit.splice(0), durum: { bakiye: o.bakiye, gecikmis: o.gecikmis, dbToplam: kart.total, satir: it.join(" "), gorunen: o.kart["K-F"].taksit.join(" "), iade: s.all("SELECT id, status, payment_json j FROM invoices WHERE kind='sale_return' ORDER BY rowid").map(r => { const p = JSON.parse(r.j); return `${d.ad(r.id)} ${r.status} held[${kisa(p.heldCutItems)}] own[${kisa(p.ownCutItems)}]`; }) } })); }
for (const kilit of [true, false]) await senaryo(`kuruş ${kilit ? "kilitli" : "kilitsiz"}`, async d => {
  await d.cari("K"); await d.fatura("F", "2026-12-01", { qty: 7, unit: 142.85, vat: 20, taksit: { count: 7, firstDue: "2027-01-31", everyMonths: 1 } }); d.gun("2026-12-10"); await d.tahsil("bagsiz", 171.43, "2026-12-10"); await d.kartTahsil("kartpara", "F", 100.01, "2026-12-10"); d.gun("2026-12-11"); await d.tahsil("D", 333.33, "2026-12-11", "debt"); d.gun("2027-01-10"); await dok(d, "başta"); if (kilit) await d.kilit("2026-12-31");
  for (const [i, q] of [[1, 2], [2, 1], [3, 4]]) { await d.iade(`R${i}`, "F", "2027-01-10", q); await dok(d, `iade ${i}`); }
  if (kilit) { await d.kilit(""); await dok(d, "kalktı"); }
  await d.sil("bagsiz"); await dok(d, "silindi"); d.gun("2027-04-05"); for (const i of [2, 1, 3]) { await d.iptal(`R${i}`); await dok(d, `iptal ${i}`); } });
