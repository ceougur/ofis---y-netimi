// dk-son-2 B1'in ana oturum üretimi: 2.5.1'de 100'e doğru alış, 1.000'e yanlış alış (2.5.1'de iptal); yeni kodda 110'a alış ve iptali. node fiyat-b1.mjs <ağaç>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { tmpdir } from "node:os";
const kok = path.resolve(process.argv[2]); const { bootVersion } = await import(pathToFileURL(path.join(kok, "test/guvenilirlik/surumler.mjs")).href);
const W = "/api/workspace"; const dir = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "fb1-")); let t = Date.parse("2026-12-10T09:00:00+03:00"), no = 0;
const opt = { dataDir: path.join(dir, "v"), backupDir: path.join(dir, "y"), now: () => new Date(t), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
let p, api, C, U; const ok = async (ad, q) => { const r = await q; if (r.status !== 200) console.log("  RED", ad, r.status, String(r.data?.error || "").slice(0, 200)); return r.data; };
const ac = async surum => { if (p) await p.close(); t += 60e3; p = await bootVersion(surum, opt); api = await p.login(); };
const alis = async fiyat => { t += 60e3; return (await ok(`alış ${fiyat}`, api.post(`${W}/invoices`, { kind: "purchase", scenario: "goods_purchase", accountId: C, number: `A${no += 1}`, issueDate: "2026-12-10", pricesIncludeVat: false, lines: [{ itemId: U, name: "Halı", unit: "Adet", qty: 1, unitPrice: fiyat, vatRate: 0 }], payment: { rest: "open" }, force: true })))?.id; };
const iptal = async id => { t += 60e3; await ok("iptal", api.post(`${W}/invoices/${id}/cancel`, { reason: "yanlış", force: true, cashForce: true, stockForce: true })); };
const kart = async () => (await ok("kart", api.get(`${W}/stock/${U}`))).unitPrice;
await ac("v2.5.1"); C = (await ok("cari", api.post(`${W}/accounts`, { name: "Toptancı", type: "supplier" }))).id; U = (await ok("ürün", api.post(`${W}/stock`, { name: "Halı", unit: "Adet", openingQty: "20", unitPrice: "90" }))).id;
await alis("100"); const y = await alis("1000"); await iptal(y); console.log("2.5.1: 100'e alış, 1.000'e yanlış alış ve iptali → kart", await kart());
for (const surum of ["v2.5.4", "guncel"]) { await ac(surum); const a = await alis("110"); console.log(`${surum}: 110'a alış → kart`, await kart()); await iptal(a); console.log(`${surum}: 110'luk alış iptal → kart`, await kart()); }
await p.close(); rmSync(dir, { recursive: true, force: true });
