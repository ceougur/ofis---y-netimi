// dk-p2d (c) P2d-a: 2.5.3'ün KENDİ devrinde RASTGELE önceki yıl dizisi (TOHUM) — KOK kodunun API'siyle. Güncellenmiş 2.4.x dosyası (kural geçiş günü 31.12.2025: alıştan iade eski yönde A 191).
// Temmuz–Aralık 2025: her ay rastgele satış / alış / önceki bir alışın eski yönlü iadesi / önceki bir alışın iptali (ayın içinde ya da sonraki ayın başında — mahsuptan sonra olabilir);
// her ay rastgele mahsuplu ya da mahsupsuz (mahsup ertesi ayın 1'inde). Kuyruk: Kasım / Aralık 2026 satış + mahsup; 03.01.2027 satış 200; devir 05.02.2027.
// Çıktı: devir durdu mu (kod + ay), devirli ↔ devirsiz Ocak 2027 fişi ve mizan 191 / 360.
import { KOK, boot, must, devirliKur, ENV, vatOpen, offsetRaw, preview, mizan, out } from "./ortak.mjs";
let seed = Number(process.env.TOHUM || 1);
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const side = await boot({ now: { time: "2025-07-01T10:00:00+03:00", fixed: true }, env: ENV });
const api = side.api;
let cur = "2025-07-01";
const at = d => { if (d > cur) { cur = d; side.server.clock.set(`${d}T10:00:00+03:00`); } };
let n = 0;
const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
const log = [];
const inv = async (kind, acc, day, price) => { at(day); log.push([kind, day, price]); return (await must(`${kind} ${day}`, api.post("/api/workspace/invoices", { kind, accountId: acc, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate: day, lines: [{ name: "x", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id; };
const iade = async (originalId, acc, day) => { at(day); log.push(["iade", day]); const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", originalId); return must(`iade ${day}`, api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: acc, originalId, number: `I-${(n += 1)}`, issueDate: day, lines: lines.map(l => ({ originLineId: l.id, qty: 1 })), payment: pay, force: true })); };
const cancel = async (day, id) => { at(day); log.push(["iptal", day]); await must(`iptal ${day}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`)); };
const fis = [];
const offset = async (day, m) => { at(day); const r = await offsetRaw(api, m); fis.push(r.status === 200 ? [m, r.data.offset.outMinor, r.data.offset.inMinor, r.data.offset.payableMinor] : [m, "RED", r.status]); };
const M = (await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
const T = (await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
side.store.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('ledger.ruleShiftThrough', '2025-12-31', '2025-07-01T07:00:00.000Z')");
const open = [];
const months = ["07", "08", "09", "10", "11", "12"];
const pending = [];
for (const [i, mm] of months.entries()) {
  const m = `2025-${mm}`;
  for (const [day, id] of pending.splice(0)) await cancel(day, id);
  if (rnd() < 0.6) await inv("sale", M, `${m}-05`, pick([100, 200, 300]));
  if (rnd() < 0.7) open.push(await inv("purchase", T, `${m}-06`, pick([50, 100, 150])));
  if (open.length && rnd() < 0.35) await iade(open.splice(Math.floor(rnd() * open.length), 1)[0], T, `${m}-20`);
  if (open.length && rnd() < 0.3) { const id = open.splice(Math.floor(rnd() * open.length), 1)[0]; if (rnd() < 0.5) await cancel(`${m}-21`, id); else pending.push([`2025-${months[i + 1] || "12"}-0${i + 1 < months.length ? 2 : 28}`, id]); }
  if (rnd() < 0.5) { const nx = i + 1 < months.length ? `2025-${months[i + 1]}-01` : "2026-01-01"; await offset(nx, m); }
}
for (const [day, id] of pending.splice(0)) await cancel(day < cur ? cur : day, id);
await inv("sale", M, "2026-11-10", 1000);
await offset("2026-12-01", "2026-11");
await inv("sale", M, "2026-12-10", 500);
await offset("2027-01-02", "2026-12");
await inv("sale", M, "2027-01-03", 200);
at("2027-02-05");
out("TOHUM", process.env.TOHUM); out("işlemler", log); out("fişler", fis);
const pv = await preview(api, "2026-12-31");
out("ön denetim", { durdurur: (pv.durdurur || []).map(r => [r.kod, r.ayrinti?.map?.(a => a.ay)]), uyarir: (pv.uyarir || []).filter(r => /kdv/.test(r.kod)).map(r => [r.kod, r.ayrinti?.map?.(a => a.ay)]) });
let d;
try { d = await devirliKur(side, { K: "2026-12-31", now: { time: "2027-02-05T10:00:00+03:00", fixed: true } }); }
catch (e) { out("SONUÇ", "DEVİR DURDU"); await side.server.close?.(); process.exit(0); }
out("vat_openings", vatOpen(d.store));
const r1 = await offsetRaw(d.api, "2027-01");
const r2 = await offsetRaw(api, "2027-01");
const a = r1.status === 200 ? [r1.data.offset.outMinor, r1.data.offset.inMinor, r1.data.offset.payableMinor] : ["RED", r1.status];
const b = r2.status === 200 ? [r2.data.offset.outMinor, r2.data.offset.inMinor, r2.data.offset.payableMinor] : ["RED", r2.status];
const ma = await mizan(d.api), mb = await mizan(api, "2024-01-01", "2027-02-28");
out("devirli Ocak / devirsiz Ocak", [a, b]); out("mizan devirli / devirsiz", [ma, mb]);
out("SONUÇ", JSON.stringify(a) === JSON.stringify(b) && ma.m191 === mb.m191 && ma.m360 === mb.m360 ? "AYNI" : "FARKLI");
await d.server.close?.(); await side.server.close?.();
process.exit(0);
