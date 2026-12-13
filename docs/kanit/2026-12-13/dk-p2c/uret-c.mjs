// dk-p2c (c): 2.5.3'ün KENDİ devri (KOK = yeni t253-p2c ya da eski t253-p2b) — açılışta 2.5.2 artığı yok. Veri KOK'un API'siyle:
//   KIP C0: 10.11.2026 satış 1.000 (+200), Kasım mahsubu; 10.12.2026 satış 500 (+100), Aralık mahsubu (02.01.2027); 03.01.2027 satış 200 (+40). Önceki yıl yok.
//   KIP C1 (E1 geçmişi — güncellenmiş 2.4.x dosyası, kural geçiş günü 31.12.2025; 2025 mahsupsuz): C0 + 05.11.2025 alış 100 (+20), 05.12.2025 alışın iadesi (eski yön: 191 −20).
//   KIP C2 (yalnız mahsupsuz önceki yıl alışı — V1 benzeri, iade yok): C0 + 05.12.2025 alış 50 (+10).
// Devir 05.02.2027 (K 31.12.2026). Sonra: devirsiz eş = KAYNAK dosyada Ocak 2027 mahsubu; devirli = yeni yıl dosyasında Ocak 2027 mahsubu; mizan 191 / 360; KDV Özeti.
import path from "node:path";
import { KOK, boot, must, devirliKur, ENV, vatOpen, offsetRaw, mizan, ozet, listView, out } from "./ortak.mjs";
const { KIP = "C0" } = process.env;
const start = KIP === "C0" ? "2026-11-01" : "2025-11-01";
const side = await boot({ now: { time: `${start}T10:00:00+03:00`, fixed: true }, env: ENV });
const api = side.api;
let cur = start;
const at = d => { if (d > cur) { cur = d; side.server.clock.set(`${d}T10:00:00+03:00`); } };
let n = 0;
const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
const inv = async (kind, acc, day, price, name) => { at(day); return (await must(`${name}`, api.post("/api/workspace/invoices", { kind, accountId: acc, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate: day, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id; };
const iade = async (originalId, acc, day) => { at(day); const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", originalId); return (await must(`iade ${day}`, api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: acc, originalId, number: `I-${(n += 1)}`, issueDate: day, lines: lines.map(l => ({ originLineId: l.id, qty: 1 })), payment: pay, force: true }))).id; };
const offset = async (a, day, m) => { at(day); const r = await offsetRaw(a, m); return r.status === 200 ? [r.data.offset.outMinor, r.data.offset.inMinor, r.data.offset.payableMinor] : ["RED", r.status, JSON.stringify(r.data).slice(0, 300)]; };
const M = (await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
const T = (await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
if (KIP === "C1") {
  side.store.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('ledger.ruleShiftThrough', '2025-12-31', '2025-11-01T07:00:00.000Z')");
  const p = await inv("purchase", T, "2025-11-05", 100, "2025 Kasım alış (+20)");
  await iade(p, T, "2025-12-05");
}
if (KIP === "C2") await inv("purchase", T, "2025-12-05", 50, "2025 mahsupsuz alış");
await inv("sale", M, "2026-11-10", 1000, "Kasım");
out("Kasım mahsubu", await offset(api, "2026-12-01", "2026-11"));
await inv("sale", M, "2026-12-10", 500, "Aralık");
out("Aralık mahsubu", await offset(api, "2027-01-02", "2026-12"));
await inv("sale", M, "2027-01-03", 200, "Ocak");
at("2027-02-05");
let d;
try {
  d = await devirliKur(side, { K: "2026-12-31", now: { time: "2027-02-05T10:00:00+03:00", fixed: true } });
} catch (e) { out("DEVİR DURDU", e.message.slice(0, 1500)); process.exit(0); }
out("KOK", KOK); out("KIP", KIP);
out("vat_openings (devirli)", vatOpen(d.store));
out("devirli: Ocak 2027 ön izleme [H, İ, taşınan, ödenecek]", await (async () => { const p = (await must("p", d.api.get("/api/workspace/tax/vat-offset?month=2027-01"))).preview; return [p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor]; })());
out("devirli: KDV Özeti Ocak (mahsuptan önce)", await ozet(d.api, "2027-01-01", "2027-01-31"));
out("devirli: Ocak 2027 mahsubu [H, İ, ödenecek]", await offset(d.api, "2027-02-05", "2027-01"));
out("devirli: liste", await listView(d.api));
out("devirli: mizan 01.01–28.02.2027", await mizan(d.api));
out("devirsiz eş (kaynak dosya): Ocak 2027 mahsubu [H, İ, ödenecek]", await offset(api, "2027-02-05", "2027-01"));
out("devirsiz eş: mizan 01.01.2025–28.02.2027", await mizan(api, "2025-01-01", "2027-02-28"));
await d.server.close?.();
await side.server.close?.();
process.exit(0);
