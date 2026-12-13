// dk-p2c (a)(b): KOK kodunun (v2.5.2 = t253-taban kopyası) GERÇEK API'siyle S-KDVB-1 yolu (Kasım 2026 satış 1.000 / mahsup; Aralık satış 500 + alış A1 300 (KDV 60) / mahsup;
// Ocak 2027 satış 200; A1 iptal; Ocak mahsubu) + KIP'e göre önceki yıl verisi; sonra KOK'un KENDİ devri (05.02.2027, K 31.12.2026) → OUT/<KIP> (veri klasörü kopyası).
// Ayrıca KOK'un devirden ÖNCEKİ tek dosyasında Ocak 2027 fişi = "devirsiz eş" (aynı veri, devir yok).
//   V0: önceki yıl yok. V1: 05.12.2025 alış 50 (+10) mahsupsuz. V2: 400 (+80).
//   E1 (önceki yılda NET EKSİ mahsupsuz ay, 2.4.x'ten gelen dosya): kural geçiş günü 31.12.2025 (göç 51'in yazdığı ayar — güncellenmiş 2.4.x dosyası; alıştan iade eski yönde A 191):
//       05.11.2025 alış 100 (+20), 05.12.2025 bu alışın iadesi (191 −20); 2025'te mahsup yok.
//   E2 (azalış ile onu karşılayan mahsup ARASINDA mahsupsuz artı ay; karşılayan mahsup devredilen yılda): 05.10.2025 satış 100 (+20), 06.10.2025 alış P 50 (+10), Ekim 2025 mahsubu (01.11.2025),
//       02.11.2025 P iptal (Ekim azalışı −10), 05.11.2025 alış 50 (+10) — Kasım / Aralık 2025 mahsupsuz; 04.01.2026 satış 100 (+20), Ocak 2026 mahsubu (01.02.2026).
//   E3 (iki önceki yıl mahsupsuz): 05.06.2024 alış 50 (+10), 05.12.2025 alış 50 (+10).
//   E5 (iki 2.5.2 artığı + önceki yıl mahsupsuz): V1 + 15.11.2026 alış 100 (+20) Kasım mahsubundan önce, 05.01.2027'de A1 ile birlikte iptal.
import path from "node:path";
import { cpSync, rmSync } from "node:fs";
import { KOK, boot, must, devirliKur, ENV, vatOpen, offsetRaw } from "./ortak.mjs";
const { OUT, KIP = "V0" } = process.env;
const start = KIP === "E3" ? "2024-06-01" : KIP === "E2" ? "2025-10-01" : KIP === "E1" ? "2025-11-01" : "2025-12-01";
const side = await boot({ now: { time: `${start}T10:00:00+03:00`, fixed: true }, env: ENV });
const api = side.api;
let cur = start;
const at = d => { if (d > cur) { cur = d; side.server.clock.set(`${d}T10:00:00+03:00`); } };
let n = 0;
const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
const inv = async (kind, acc, day, price, name) => { at(day); return (await must(`${name}`, api.post("/api/workspace/invoices", { kind, accountId: acc, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate: day, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id; };
const iade = async (originalId, acc, day) => { at(day); const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", originalId); return (await must(`iade ${day}`, api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: acc, originalId, number: `I-${(n += 1)}`, issueDate: day, lines: lines.map(l => ({ originLineId: l.id, qty: 1 })), payment: pay, force: true }))).id; };
const cancel = async (day, id) => { at(day); await must(`iptal ${id}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`)); };
const fis = [];
const offset = async (day, m) => { at(day); const r = await offsetRaw(api, m); if (r.status !== 200) { fis.push([m, "RED", r.status, JSON.stringify(r.data).slice(0, 300)]); return null; } const o = r.data.offset; fis.push([m, o.outMinor, o.inMinor, o.payableMinor]); return o; };
const M = (await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
const T = (await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
if (KIP === "E1") {
  side.store.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('ledger.ruleShiftThrough', '2025-12-31', '2025-11-01T07:00:00.000Z')");
  const p = await inv("purchase", T, "2025-11-05", 100, "2025 Kasım alış (+20)");
  await iade(p, T, "2025-12-05");
}
if (KIP === "E2") {
  await inv("sale", M, "2025-10-05", 100, "Ekim 2025 satış");
  const p = await inv("purchase", T, "2025-10-06", 50, "Ekim 2025 alış P");
  await offset("2025-11-01", "2025-10");
  await cancel("2025-11-02", p);
  await inv("purchase", T, "2025-11-05", 50, "Kasım 2025 alış (mahsupsuz)");
  await inv("sale", M, "2026-01-04", 100, "Ocak 2026 satış");
  await offset("2026-02-01", "2026-01");
}
if (KIP === "E3") { await inv("purchase", T, "2024-06-05", 50, "2024 mahsupsuz"); await inv("purchase", T, "2025-12-05", 50, "2025 mahsupsuz"); }
if (KIP === "V1" || KIP === "E5") await inv("purchase", T, "2025-12-05", 50, "2025 mahsupsuz alış");
if (KIP === "V2") await inv("purchase", T, "2025-12-05", 400, "2025 mahsupsuz alış (KDV 80)");
await inv("sale", M, "2026-11-10", 1000, "Kasım");
const e5 = KIP === "E5" ? await inv("purchase", T, "2026-11-15", 100, "Kasım alış E5") : null;
await offset("2026-12-01", "2026-11");
await inv("sale", M, "2026-12-10", 500, "Aralık");
const a1 = await inv("purchase", T, "2026-12-11", 300, "Aralık alış A1");
await offset("2027-01-02", "2026-12");
await inv("sale", M, "2027-01-03", 200, "Ocak");
await cancel("2027-01-05", a1);
if (e5) await cancel("2027-01-05", e5);
await offset("2027-02-01", "2027-01");
at("2027-02-05");
const vo = side.store.all("SELECT month, out_minor o, in_minor i, payable_minor p, status FROM vat_offsets ORDER BY month, rowid").map(r => [r.month, r.o, r.i, r.p, r.status]);
console.log("KOK", KOK, "KIP", KIP, "fişler (devirsiz eş — aynı dosya)", JSON.stringify(fis), "vat_offsets", JSON.stringify(vo));
const d = await devirliKur(side, { K: "2026-12-31", now: { time: "2027-02-05T10:00:00+03:00", fixed: true } });
console.log("devir run:", d.run, "vat_openings:", JSON.stringify(vatOpen(d.store)));
await d.server.close?.();
await side.server.close?.();
const dest = path.join(OUT, KIP);
rmSync(dest, { recursive: true, force: true });
cpSync(d.root, dest, { recursive: true });
console.log("kopya:", dest);
process.exit(0);
