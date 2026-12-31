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
await sat(c1, { eSend: "now" }); await sat(c1, { eSend: "now" });
const f = path.join(dir, "e-belge-kullanim.sqlite"); await o.son(); console.log("dosya var", existsSync(f)); copyFileSync(f, f + ".saglam");
const { startTestServer, ADMIN_PASSWORD } = await import(`${agac}/test/helpers.mjs`);
for (const [ad, yaz] of [["dosya baştan sona bozuk", () => writeFileSync(f, Buffer.alloc(8192, 0x41))], ["dosyanın ortası bozuk", () => { const g = readFileSync(f + ".saglam"); g.fill(0x41, 100, 9000); writeFileSync(f, g); }], ["dosya boş (0 bayt)", () => writeFileSync(f, "")], ["dosya silinmiş", () => rmSync(f)], ["çare: bozuk dosya elle silinir", () => rmSync(f, { force: true })]]) {
  for (const e of ["-wal", "-shm"]) rmSync(f + e, { force: true }); yaz(); const { readdirSync } = await import("node:fs");
  try { const srv = await startTestServer({ ...sec, edocEnabled: true, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const c = srv.client(); await c.login("admin", ADMIN_PASSWORD); const u = await c.get(`${W}/accounts`); const n = srv.app.store.get("SELECT COUNT(*) AS n FROM edoc_usage").n; let m = "?"; await srv.close(); const { DatabaseSync } = await import("node:sqlite"); const db = new DatabaseSync(f, { readOnly: true }); m = db.prepare("SELECT COUNT(*) AS n FROM usage").get().n; db.close(); console.log(ad, "→ PROGRAM AÇILDI, cari listesi", u.status, "| şirketteki iz", n, "deftere aktarılan", m, "| kenara alınan", readdirSync(dir).filter(x => /bozuk-/.test(x)).length); } catch (e) { console.log(ad, "→ PROGRAM AÇILMADI:", e.code, e.message.slice(0, 200)); }
}
process.exit(0);
