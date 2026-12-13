// dk-p2d (c)(d): ölçünün kenarları — KOK kodunun GERÇEK API'siyle veri (KOK = v2.5.2 [t253-taban] → 2.5.2 ile devredilmiş dosya; KOK = yeni / eski → 2.5.3'ün kendi devri).
// Ortak kuyruk (KUYRUK=std): 10.11.2026 satış 1.000 / Kasım mahsubu (01.12.2026); 10.12.2026 satış 500 + alış A1 300 (KDV 60) / Aralık mahsubu (02.01.2027); 03.01.2027 satış 200;
//   V252=1 ise S-KDVB-1 yolu: 05.01.2027 A1 iptal + Ocak 2027 mahsubu devirden ÖNCE (01.02.2027). KUYRUK=bos: 2026'da KDV hareketi yok; 03.01.2027 satış 200 (+ V252=1 ise Ocak mahsubu).
// KIP:
//   G1  önceki yılın MAHSUPLU ayında S4 azalışı (Ekim 2025 mahsubundan sonra Ekim alışı P iptal, −10) — devredilen yılda mahsup YOK (KUYRUK=bos); 2.5.2'nin Ocak 2027 fişi taşıyor mu?
//   G1b aynı + KUYRUK=std (Kasım 2026 mahsubu −10'u taşır: yıl aşan çift) — denetim eşi.
//   G2  P2d-b kısmi yıl aşan çift: Aralık 2025 satış 500, alış P1 50 (+10), P2 100 (+20); Aralık 2025 mahsubu (02.01.2026); 03.01.2026 P1 iptal; 04.01.2026 satış 100; Ocak 2026 mahsubu
//       (01.02.2026; −10'u taşır); KUYRUK=std; 05.01.2027 P2 iptal (2025-12'ye −20 daha) — 2.5.2 bu −20'yi nereye taşıyor?
//   G3  S-P2D-1 (d): kural geçiş günü 31.12.2025 (güncellenmiş 2.4.x); 05.10.2025 satış 200 (+40), 06.10.2025 alış P 100 (+20), Ekim 2025 mahsubu (01.11.2025); 05.12.2025 P'nin
//       eski yönlü iadesi (191 −20, Aralık 2025 mahsupsuz); KUYRUK=std.
//   G4  G3 + 20.11.2026 tarihli alış 50 (+10) Kasım 2026 mahsubundan SONRA (05.12.2026) girilir (devredilen yılda mahsuptan sonra ARTAN ay) — eski yıl eksisiyle 'eşleşir' mi?
//   G5  yalnız 20.11.2026 alışı (G4'ün eski yılsız denetim eşi).
//   G7  önceki yılın MAHSUPLU ayına ait alışın devirden önce (05.01.2027) iptali: Aralık 2025 satış 500, alış P2 100 (+20); Aralık 2025 mahsubu (02.01.2026); KUYRUK=std;
//       05.01.2027 P2 iptal (2025-12 −20; yıl aşan çifti YOK) — S-KDVB-1'in (A1) önceki yıl faturasıyla eşi.
//   IPTAL=2: yalnız G2 / G7'nin P2'si (A1 iptal edilmez).
//   IPTAL=1 (V252=0 iken): geç iptaller (A1 + G2 / G7'nin P2'si) 05.01.2027'de devirden ÖNCE yapılır, Ocak mahsubu devirden sonra.
//   G6  V3 benzeri önceki yıl S4 çifti (Aralık 2024 mahsubundan sonra azalış −10, Ocak 2025 mahsubu taşır) + G5'in mahsuptan sonra artan Kasım 2026'sı.
import path from "node:path";
import { cpSync, rmSync } from "node:fs";
import { KOK, boot, must, devirliKur, ENV, vatOpen, offsetRaw, listView, preview, kdvRows, mizan, ozet, out } from "./ortak.mjs";
const { OUT, KIP = "G1", V252 = "0" } = process.env;
const KUYRUK = process.env.KUYRUK || (KIP === "G1" ? "bos" : "std");
const start = { G1: "2025-10-01", G1b: "2025-10-01", G2: "2025-12-01", G7: "2025-12-01", G3: "2025-10-01", G4: "2025-10-01", G5: "2026-11-01", G6: "2024-12-01" }[KIP];
const side = await boot({ now: { time: `${start}T10:00:00+03:00`, fixed: true }, env: ENV });
const api = side.api;
let cur = start;
const at = d => { if (d > cur) { cur = d; side.server.clock.set(`${d}T10:00:00+03:00`); } };
let n = 0;
const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
const inv = async (kind, acc, day, price, name, entered = day) => { at(entered); return (await must(`${name}`, api.post("/api/workspace/invoices", { kind, accountId: acc, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate: day, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id; };
const iade = async (originalId, acc, day) => { at(day); const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", originalId); return (await must(`iade ${day}`, api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: acc, originalId, number: `I-${(n += 1)}`, issueDate: day, lines: lines.map(l => ({ originLineId: l.id, qty: 1 })), payment: pay, force: true }))).id; };
const cancel = async (day, id) => { at(day); await must(`iptal ${id}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`)); };
const fis = [];
const offset = async (day, m) => { at(day); const r = await offsetRaw(api, m); if (r.status !== 200) { fis.push([m, "RED", r.status, JSON.stringify(r.data).slice(0, 300)]); return null; } const o = r.data.offset; fis.push([m, o.outMinor, o.inMinor, o.payableMinor]); return o; };
const M = (await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
const T = (await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
let late = [];
if (KIP === "G1" || KIP === "G1b") {
  await inv("sale", M, "2025-10-05", 100, "Ekim 2025 satış");
  const p = await inv("purchase", T, "2025-10-06", 50, "Ekim 2025 alış P");
  await offset("2025-11-01", "2025-10");
  await cancel("2025-11-02", p);
}
if (KIP === "G2") {
  await inv("sale", M, "2025-12-05", 500, "Aralık 2025 satış");
  const p1 = await inv("purchase", T, "2025-12-06", 50, "P1");
  const p2 = await inv("purchase", T, "2025-12-07", 100, "P2");
  await offset("2026-01-02", "2025-12");
  await cancel("2026-01-03", p1);
  await inv("sale", M, "2026-01-04", 100, "Ocak 2026 satış");
  await offset("2026-02-01", "2026-01");
  late.push(p2);
}
if (KIP === "G7") {
  await inv("sale", M, "2025-12-05", 500, "Aralık 2025 satış");
  const p2 = await inv("purchase", T, "2025-12-07", 100, "P2");
  await offset("2026-01-02", "2025-12");
  late.push(p2);
}
if (KIP === "G3" || KIP === "G4") {
  side.store.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('ledger.ruleShiftThrough', '2025-12-31', '2025-10-01T07:00:00.000Z')");
  await inv("sale", M, "2025-10-05", 200, "Ekim 2025 satış");
  const p = await inv("purchase", T, "2025-10-06", 100, "Ekim 2025 alış P");
  await offset("2025-11-01", "2025-10");
  await iade(p, T, "2025-12-05");
}
if (KIP === "G6") {
  await inv("sale", M, "2024-12-05", 100, "Aralık 2024");
  const p = await inv("purchase", T, "2024-12-06", 50, "Aralık 2024 alış P");
  await offset("2025-01-02", "2024-12");
  await cancel("2025-01-03", p);
  await inv("sale", M, "2025-01-04", 100, "Ocak 2025");
  await offset("2025-02-01", "2025-01");
}
let a1 = null;
if (KUYRUK === "std") {
  await inv("sale", M, "2026-11-10", 1000, "Kasım");
  await offset("2026-12-01", "2026-11");
  if (KIP === "G4" || KIP === "G5" || KIP === "G6") await inv("purchase", T, "2026-11-20", 50, "Kasım 2026 alış — mahsuptan sonra", "2026-12-05");
  await inv("sale", M, "2026-12-10", 500, "Aralık");
  a1 = await inv("purchase", T, "2026-12-11", 300, "Aralık alış A1");
  await offset("2027-01-02", "2026-12");
}
await inv("sale", M, "2027-01-03", 200, "Ocak");
if (V252 === "1" || process.env.IPTAL === "1" || process.env.IPTAL === "2") {
  if (a1 && process.env.IPTAL !== "2") await cancel("2027-01-05", a1);
  for (const id of late) await cancel("2027-01-05", id);
}
if (V252 === "1") await offset("2027-02-01", "2027-01");
at("2027-02-05");
out("KOK", KOK); out("KIP", `${KIP} KUYRUK=${KUYRUK} V252=${V252}`);
out("kaynak fişler [ay, H, İ, ödenecek]", fis);
out("kaynak liste", await listView(api));
const pv = await preview(api, "2026-12-31");
out("kaynak devir ön izleme", { state: pv.state, durdurur: kdvRows(pv.durdurur || []), digerDurdurur: (pv.durdurur || []).filter(r => !/kdv/.test(r.kod)).map(r => [r.kod, String(r.neOldu || "").slice(0, 200)]), kdvUyarir: kdvRows(pv.uyarir || []).map(r => [r.kod, r.ayrinti, r.neOldu]) });
let d;
try {
  d = await devirliKur(side, { K: "2026-12-31", now: { time: "2027-02-05T10:00:00+03:00", fixed: true } });
} catch (e) { out("DEVİR DURDU", e.message.slice(0, 1500)); await side.server.close?.(); process.exit(0); }
out("vat_openings (devirli)", vatOpen(d.store));
if (OUT) {
  await d.server.close?.(); await side.server.close?.();
  const dest = path.join(OUT, KIP);
  rmSync(dest, { recursive: true, force: true });
  cpSync(d.root, dest, { recursive: true });
  out("kopya", dest);
  process.exit(0);
}
out("devirli liste", await listView(d.api));
const p = (await must("p", d.api.get("/api/workspace/tax/vat-offset?month=2027-01"))).preview;
out("devirli: Ocak 2027 ön izleme [H, İ, taşınan, ödenecek, izin]", [p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor, p.allowed]);
out("devirli: KDV Özeti Ocak (mahsuptan önce)", await ozet(d.api, "2027-01-01", "2027-01-31"));
const r1 = await offsetRaw(d.api, "2027-01");
out("devirli: Ocak 2027 mahsubu [H, İ, ödenecek]", r1.status === 200 ? [r1.data.offset.outMinor, r1.data.offset.inMinor, r1.data.offset.payableMinor] : ["RED", r1.status, JSON.stringify(r1.data).slice(0, 300)]);
out("devirli: mizan 01.01–28.02.2027", await mizan(d.api));
const r2 = await offsetRaw(api, "2027-01");
out("devirsiz eş: Ocak 2027 mahsubu [H, İ, ödenecek]", r2.status === 200 ? [r2.data.offset.outMinor, r2.data.offset.inMinor, r2.data.offset.payableMinor] : ["RED", r2.status, JSON.stringify(r2.data).slice(0, 300)]);
out("devirsiz eş: liste", await listView(api));
out("devirsiz eş: mizan 01.01.2024–28.02.2027", await mizan(api, "2024-01-01", "2027-02-28"));
await d.server.close?.();
await side.server.close?.();
process.exit(0);
