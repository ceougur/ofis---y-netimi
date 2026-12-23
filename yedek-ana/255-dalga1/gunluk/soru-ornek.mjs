// S-255-16 ve S-255-17 örneklerinin sayıları (sormadan önce programda denenir). Betik yalnız okur ve yazar, beklenen yoktur.
import { ac, kalem } from "./kabul-ortak.mjs";
const x = await ac("2026-12-05"), W = "/api/workspace";
const plan = async C => { const p = x.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", C) || {}; const d = await x.ok("kart", x.api.get(`${W}/plans/${p.id}`)); return d.plan || d; };
const yaz = (ad, p) => console.log(ad.padEnd(26), p.items.map(i => `${i.dueDate.slice(8)}.${i.dueDate.slice(5, 7)} ${i.amount}${i.note ? ` "${i.note}"` : ""}`).join(" · "), "| kart notu:", p.note || "-", "| toplam", p.total);
try {
  const C = await x.cari("Ege Lokanta"), od = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-12", everyMonths: 1 } };
  const f = await x.fatura("sale", C, "2026-12-05", [kalem(900, { vatRate: 0 })], { payment: od }); const id = f.invoice?.id || f.id;
  let p = await plan(C); yaz("ilk", p);
  await x.ok("taksit", x.api.put(`${W}/plans/${p.id}/items/${p.items[1].id}`, { dueDate: "2027-01-25", amount: p.items[1].amount, note: "söz verdi", rowVersion: p.items[1].rowVersion }));
  p = await plan(C); await x.ok("kart", x.api.put(`${W}/plans/${p.id}`, { note: "kefil: Ali", rowVersion: p.rowVersion }));
  yaz("elle düzenlenmiş", await plan(C));
  const g = (await x.faturaOku(id)); const v = g.invoice || g;
  const govde = tutar => ({ kind: v.kind, scenario: v.scenario, accountId: C, issueDate: v.issueDate, issueTime: v.issueTime, profile: v.profile, currency: "TRY", number: v.number, note: v.note || "", lines: v.lines.map(l => ({ itemId: "", name: l.name, unit: l.unit, qty: String(l.qty), unitPrice: String(tutar), discountRate: "0", vatRate: "0" })), payment: od, force: true, stockForce: true, cashForce: true });
  const r = await x.api.post(`${W}/invoices/${id}/edit`, govde(960)); console.log("düzenle 900 → 960:", r.status, r.error || "");
  yaz("bugün", await plan(C));
  // S-255-17: 400 fatura, 100 Alacak Yaz → borç 300; faturanın Açık'ı
  const D = await x.cari("Kaya Cafe"); const q = await x.fatura("sale", D, "2026-12-05", [kalem(400, { vatRate: 0 })]);
  await x.kayit(D, "credit", 100, "2026-12-05"); const w = await x.faturaOku(q.invoice?.id || q.id); const z = w.invoice || w;
  console.log("S-255-17 müşterinin borcu", await x.bakiye(D), "| faturada Açık", z.tryOpen ?? z.open ?? z.openAmount, "| Mahsup adayı var mı:", JSON.stringify(Object.keys(z).filter(k => /offset|mahsup|open/i.test(k))));
} finally { await x.kapat(); }
