// s4: (P3b-c) kilit reddi yolları eski = yeni (yanıt kodu, code, lockedUntil, date, ret kararı + veri tabanı sayısı) ve ileti; (P4a-b) Nakit Akış'ta açık alıştan iade (devirsiz). ROOT=<kopya>.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT || ".");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const NOW = { time: "2026-10-20T10:00:00+03:00", fixed: true };
const s = await boot({ now: NOW });
const api = s.api;
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
const cari = async (name, type = "customer") => (await must(name, api.post("/api/workspace/accounts", { name, type, registeredOn: "2026-01-01" }))).id;
const A = await cari("Kilit Müşteri");
const T = await cari("Peşin Tedarikçi", "supplier");
const e1 = await must("hareket", api.post(`/api/workspace/accounts/${A}/entries`, { kind: "debt", amount: "300", date: "2026-09-15", note: "Borç", similarOk: true }));
const inv1 = await must("satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-09-10" }, force: true, cashForce: true, kind: "sale", accountId: A, issueDate: "2026-09-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 0 }] }));
const tah = await must("bağlı tahsilat", api.post(`/api/workspace/accounts/${A}/entries`, { kind: "in", amount: "200", date: "2026-09-20", method: "cash", cashForce: true, invoiceId: inv1.id }));
const plan = await must("kart", api.post("/api/workspace/plans", { accountId: A, name: "Kilit Kartı", total: "900", mode: "auto", count: 3, firstDue: "2026-10-01", registeredOn: "2026-09-05" }));
const B = await cari("Başka Müşteri");
const a1 = await must("alış", api.post("/api/workspace/invoices", { payment: { cash: [{ amount: 1200, method: "cash" }], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true, kind: "purchase", accountId: T, number: "AL-K-1", issueDate: "2026-09-01", lines: [{ name: "Mal", qty: 10, unitPrice: 120, discountRate: 0, vatRate: 0 }] }));
const l0 = (await must("alış oku", api.get(`/api/workspace/invoices/${a1.id}`))).lines[0].id;
await must("açık alıştan iade", api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, kind: "purchase_return", accountId: T, originalId: a1.id, issueDate: "2026-09-25", lines: [{ originLineId: l0, qty: 1 }] }));
const nk = await must("Nakit Akış", api.get("/api/workspace/overview/nakit-akisi"));
const pick = rows => (rows || []).filter(r => r.party === "Peşin Tedarikçi").map(r => `${r.date} ${r.direction} ${r.amount} ${r.source}`);
console.log("# NAKIT", JSON.stringify({ rows: pick(nk.rows), overdue: pick(nk.overdue), opening: nk.opening, closing: nk.closing, n: nk.rowTotal }));
const ay = await must("Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
const r = ay.rows.find(x => x[0] === "Peşin Tedarikçi");
console.log("# YASLANDIRMA T", JSON.stringify(r && ay.headers.map((h, i) => `${h}=${r[i]}`).filter(t => !t.endsWith("="))));
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-09-30", force: true }));
const count = () => s.store.get("SELECT COUNT(*) AS n FROM account_entries").n + "/" + s.store.get("SELECT COUNT(*) AS n FROM invoices").n + "/" + s.store.get("SELECT COUNT(*) AS n FROM plans WHERE deleted_at IS NULL").n;
const yollar = [
  ["hareket ekle (15.09)", () => api.post(`/api/workspace/accounts/${A}/entries`, { kind: "debt", amount: "10", date: "2026-09-15", note: "x", similarOk: true })],
  ["hareket sil (15.09)", () => api.del(`/api/workspace/accounts/${A}/entries/${e1.id || e1.entry?.id}`)],
  ["fatura kaydet (12.09)", () => api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, kind: "sale", accountId: A, issueDate: "2026-09-12", lines: [{ name: "H", qty: 1, unitPrice: 50, discountRate: 0, vatRate: 0 }] })],
  ["fatura iptal (bağlı kilitli tahsilat)", () => api.post(`/api/workspace/invoices/${inv1.id}/cancel`, { reason: "deneme", force: true, cashForce: true })],
  ["kasa hareketi (10.09)", () => api.post("/api/workspace/cash", { kind: "in", amount: "5", date: "2026-09-10", description: "x" })],
  ["kart aktarımı", () => api.put(`/api/workspace/plans/${plan.id || plan.plan?.id}`, { accountId: B })],
  ["cari türü değiştir", () => api.put(`/api/workspace/accounts/${A}`, { type: "supplier" })],
];
for (const [ad, fn] of yollar) {
  const before = count();
  const res = await fn();
  const d = res.data || {};
  console.log(`# YOL ${ad} :: ${res.status} code=${d.code} lockedUntil=${d.lockedUntil} date=${d.date ?? ""} db=${before}->${count()} ileti=${d.ileti ? "var" : "yok"}`);
  console.log(`#   METIN ${d.error || d.message || ""}`);
}
await s.server.app.close();
process.exit(0);
