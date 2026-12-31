// S7: e-Belge kullanım dosyası bozuk → açılıyor mu; aynı anda iki iade
import { kur, W, agac } from "./ortak.mjs";
import { mkdtempSync, writeFileSync, copyFileSync, rmSync, existsSync, readFileSync } from "node:fs"; import path from "node:path";
const dir = mkdtempSync(path.join(process.env.TMPDIR, "eb-")); const sec = { dataDir: dir, dbPath: path.join(dir, "d.sqlite") };
let o = await kur({ opts: sec });
const LINES = [{ name: "Halı", qty: 10, unitPrice: 100, vatRate: 20 }];
const cari = async (n, t, ek = {}) => (await o.ok("cari", o.api.post(`${W}/accounts`, { name: n, type: "customer", city: "Ankara", district: "Çankaya", address: "Sokak 1", taxNo: t, ...ek }))).id;
const c1 = await cari("Ali Deneme", "10000000146", { partyKind: "person" }); 
const sat = async (c, ek = {}) => o.ok("satış", o.api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c, lines: LINES, payment: { rest: "open" }, force: true, ...ek }));
const s = await sat(c1, { eSend: "now" }); const kart = await o.ok("kart", o.api.get(`${W}/invoices/${s.id}`)); console.log("satış", kart.number, kart.eStatus, "10 adet");
// iki kullanıcı
const { createUser } = await import(`${agac}/test/helpers.mjs`); const c2 = await createUser(o.server, o.c, { username: "ayse", role: "admin" }).catch(async e => { console.log("rol", e.message); return createUser(o.server, o.c, { username: "ayse2", role: "yonetici" }); }); const api2 = o.sar(c2);
const iade = (api, id, line, q, ek = {}) => api.post(`${W}/invoices`, { kind: "sale_return", scenario: "sale_return", originalId: id, accountId: c1, lines: [{ originLineId: line, qty: q }], payment: { rest: "open" }, force: true, ...ek });
for (const [ad, ek] of [["Kes ve Gönder", { eSend: "now" }], ["Kes, Sonra Gönder", { eSend: "later" }], ["düz Kaydet", {}]]) {
  const f = await sat(c1, { eSend: "now" }); const k = await o.ok("k", o.api.get(`${W}/invoices/${f.id}`));
  const [a, b] = await Promise.all([iade(o.api, f.id, k.lines[0].id, 10, ek), iade(api2, f.id, k.lines[0].id, 10, ek)]);
  const t = o.server.app.store.get("SELECT COUNT(*) AS n, SUM(l.qty) AS q FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued' WHERE l.origin_line_id = ?", k.lines[0].id);
  console.log(`aynı anda iki iade (${ad}):`, a.status, b.status, JSON.stringify((a.status === 200 ? b : a).data).slice(0, 200), "| satış 10, kesilmiş iade", t.n, "belge", t.q, "adet");
  // iki taslak iade aynı anda kesilir
  const g = await sat(c1, { eSend: "now" }); const gk = await o.ok("k", o.api.get(`${W}/invoices/${g.id}`)); const L = gk.lines[0].id;
  const d1 = await iade(o.api, g.id, L, 10, { status: "draft" }), d2 = await iade(api2, g.id, L, 10, { status: "draft" });
  const kes = (api, d) => api.post(`${W}/invoices/${d.data.id}/issue`, { kind: "sale_return", scenario: "sale_return", originalId: g.id, accountId: c1, lines: [{ originLineId: L, qty: 10 }], payment: { rest: "open" }, force: true, ...ek });
  const [x, y] = await Promise.all([kes(o.api, d1), kes(api2, d2)]); const u = o.server.app.store.get("SELECT COUNT(*) AS n, SUM(l.qty) AS q FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued' WHERE l.origin_line_id = ?", L);
  console.log(`  iki taslak iade aynı anda kesilir (${ad}):`, d1.status, d2.status, "→", x.status, y.status, JSON.stringify((x.status === 200 ? y : x).data).slice(0, 180), "| kesilmiş iade", u.n, "belge", u.q, "adet");
}
// Düzenle: iki yarım iade aynı anda büyütülür
{ const g = await sat(c1, { eSend: "now" }); const L = (await o.ok("k", o.api.get(`${W}/invoices/${g.id}`))).lines[0].id; const a = await iade(o.api, g.id, L, 4), b = await iade(api2, g.id, L, 4); const ed = (api, r) => api.post(`${W}/invoices/${r.data.id}/edit`, { kind: "sale_return", scenario: "sale_return", originalId: g.id, accountId: c1, lines: [{ originLineId: L, qty: 6 }], payment: { rest: "open" }, force: true }); const [x, y] = await Promise.all([ed(o.api, a), ed(api2, b)]); const u = o.server.app.store.get("SELECT COUNT(*) AS n, SUM(l.qty) AS q FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued' WHERE l.origin_line_id = ?", L); console.log("4 + 4 iade aynı anda 6'ya çıkarılır:", x.status, y.status, JSON.stringify((x.status === 200 ? y : x).data).slice(0, 180), "| kesilmiş iade", u.n, "belge", u.q, "adet"); }
const f = path.join(dir, "e-belge-kullanim.sqlite"); await o.son(); console.log("dosya var", existsSync(f)); copyFileSync(f, f + ".saglam");
const { startTestServer, ADMIN_PASSWORD } = await import(`${agac}/test/helpers.mjs`);
for (const [ad, yaz] of [["dosya baştan sona bozuk", () => writeFileSync(f, Buffer.alloc(8192, 0x41))], ["dosya boş (0 bayt)", () => writeFileSync(f, "")], ["dosya silinmiş", () => rmSync(f)], ["çare: bozuk dosya elle silinir", () => rmSync(f, { force: true })]]) {
  for (const e of ["-wal", "-shm"]) rmSync(f + e, { force: true }); yaz();
  try { const srv = await startTestServer({ ...sec, edocEnabled: true, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const c = srv.client(); await c.login("admin", ADMIN_PASSWORD); const u = await c.get(`${W}/accounts`); const n = srv.app.store.get("SELECT COUNT(*) AS n FROM edoc_usage").n; let m = "?"; await srv.close(); const { DatabaseSync } = await import("node:sqlite"); const db = new DatabaseSync(f, { readOnly: true }); m = db.prepare("SELECT COUNT(*) AS n FROM usage").get().n; db.close(); console.log(ad, "→ PROGRAM AÇILDI, cari listesi", u.status, "| şirketteki iz", n, "deftere aktarılan", m); } catch (e) { console.log(ad, "→ PROGRAM AÇILMADI:", e.code, e.message.slice(0, 200)); }
}
process.exit(0);
