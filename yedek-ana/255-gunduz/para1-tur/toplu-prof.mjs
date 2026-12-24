// 600 alış (tek ürün), 200'ü toplu silinir / iptal edilir: süre ve olay döngüsünün en uzun duruşu
import path from "node:path"; import { mkdtempSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { monitorEventLoopDelay } from "node:perf_hooks";
const A = process.env.AGAC, W = "/api/workspace"; const { bootVersion } = await import(pathToFileURL(path.join(A, "test/guvenilirlik/surumler.mjs")).href);
const tmp = mkdtempSync(path.join(process.env.TMPDIR, "toplu-")); let ms = Date.parse("2026-12-01T09:00:00+03:00");
const app = await bootVersion(process.env.SURUM, { dataDir: path.join(tmp, "d"), backupDir: path.join(tmp, "b"), now: () => new Date((ms += 11)), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const a = await app.login();
const iste = async (ad, p) => { const s = await p; if (s.status !== 200) throw new Error(`${ad}: ${s.status} ${JSON.stringify(s.data).slice(0, 300)}`); return s.data; };
const t = (await iste("cari", a.post(`${W}/accounts`, { name: "Toptancı", type: "supplier" }))).id; const u = (await iste("ürün", a.post(`${W}/stock`, { name: "Halı", unit: "Adet", unitPrice: "100", openingQty: "20" }))).id;
const ids = []; const N = Number(process.env.N) || 600;
for (let i = 0; i < N; i += 1) { ms += 60000; ids.push((await iste("alış", a.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: t, number: `A${i}`, issueDate: "2026-12-01", pricesIncludeVat: false, lines: [{ itemId: u, name: "Halı", qty: 1, unitPrice: 100 + (i % 37), vatRate: 0 }], payment: { rest: "open" } }))).id); }
const { Session } = await import("node:inspector/promises"); const ses = new Session(); ses.connect(); await ses.post("Profiler.enable"); await ses.post("Profiler.start"); const h = monitorEventLoopDelay({ resolution: 5 }); h.enable(); const bas = performance.now();
const s = await a.post(`${W}/invoices/bulk-delete`, { ids: ids.filter((_, i) => i % 3 === 0).slice(0, 200), force: true, stockForce: true, cashForce: true }); const sure = performance.now() - bas; h.disable(); { const { profile } = await ses.post("Profiler.stop"); (await import("node:fs")).writeFileSync(process.env.PROF, JSON.stringify(profile)); }
const k = await iste("oku", a.get(`${W}/stock/${u}`)); console.log(`${process.env.SURUM}: ${N} alış, 200 toplu silme ${s.status} ${Math.round(sure)} ms · en uzun duruş ${Math.round(h.max / 1e6)} ms · kart ${k.unitPrice} · ${JSON.stringify(s.data).slice(0, 90)}`);
await app.close(); process.exit(0);
