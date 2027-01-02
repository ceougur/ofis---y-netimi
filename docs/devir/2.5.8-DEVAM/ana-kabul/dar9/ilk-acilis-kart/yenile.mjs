// node yenile.mjs <senaryo> <üreten> <okuyan>: 2.5.7'de devredilmiş dosya okuyan ağaçta açılır, Devri Yenile başlatılır, yalnız ilgisiz bir carinin Aralık tahsilatı yazılır, bitirilir; sayılar önce / sonra
import { mkdtempSync, readdirSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { ac, islem, yeniCari, yurut } from "./ortak.mjs";
const [sen, ureten, okuyan] = process.argv.slice(2);
const { hucreler } = await import(path.resolve(sen)); const g = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.UTC(2026, 8, 1)) / 864e5);
const { devret } = await import(path.join(ureten, "test/fixtures/ikiz-255-ortak.mjs"));
const kok0 = mkdtempSync(path.join(os.tmpdir(), "ye-")); const data = path.join(kok0, "data");
let x = await ac(ureten, { dataDir: data, backupDir: path.join(kok0, "yedek"), gun: "2026-09-01" }); const sirket = (await x.api.post("/api/companies", { name: "Devirli" })).data.company.id; let p = islem(x.api, sirket); const O = [];
for (const [ad, adim] of Object.entries({ ...hucreler, ilgisiz: [["2026-10-01", "borc", { t: 900, v: "2026-12-01" }]] })) { const o = yeniCari(`h${O.length}`, await p.cari(`Cari ${ad}`), `Cari ${ad}`); o.p = p; o.log = []; o.adim = adim.filter(([d]) => d < "2027").map(([d, op, a]) => [g(d), op, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }]); O.push(o); }
await yurut(x.s, O); x.s.gun("2027-01-05"); await devret(x.api, sirket); x.s.gun("2027-01-20"); const S = [["2.5.7", await p.oku(O)]]; await x.server.close();
for (const f of readdirSync(data, { recursive: true })) if (String(f).endsWith("-shm")) rmSync(path.join(data, String(f)));
const { yenileBaslat, bitir } = await import(path.join(okuyan, "test/fixtures/d4c2-yenile-ortak.mjs"));
x = await ac(okuyan, { dataDir: data, backupDir: path.join(kok0, "yedek"), gun: "2027-01-20" }); p = islem(x.api, sirket); S.push(["ilk açılış", await p.oku(O)]);
const job = await yenileBaslat(x.api, sirket); const ek = u => `${u}${u.includes("?") ? "&" : "?"}hofCompany=${sirket}&hofArchive=2026&yenile=${job.id}`;
const kilit = async gun => p.X(x.api.put(ek("/api/admin/period-lock"), { lockedUntil: gun, force: true }));
const q = islem(x.api); q.w = u => ek(`/api/workspace/${u}`);
{ const out = {}; for (const o of O) { const c = await p.X(x.api.get(ek(`/api/workspace/accounts/${o.C}`))); const k = []; for (const z of c.plans) { const d = await p.X(x.api.get(ek(`/api/workspace/plans/${z.id}`))); k.push(`${d.totals.total}/${d.totals.remaining}:${d.items.map(i => i.remaining).join(" ")}`); } out[o.no] = { bakiye: c.totals.balance, gecikmis: c.totals.overdueDebt, kart: k, fat: [] }; } S.push(["oturumda (2026)", out]); }
await kilit("2026-11-30"); await p.X(x.api.post(ek(`/api/workspace/accounts/${O.at(-1).C}/entries`), { kind: "in", amount: "130", date: "2026-12-20", method: "cash", similarOk: true })); await kilit("2026-12-31");
const son = await bitir(x.api, job); console.log("yenileme", son.state, JSON.stringify(son.nedenler || "").slice(0, 600));
S.push(["yenilemeden sonra", await p.oku(O)]); const m = await p.X(x.api.get(p.w("ledger/integrity"))); console.log("mutabakat", m.ok); await x.server.close();
for (const o of O) { console.log("==", o.ad); for (const [ad, s] of S) { const z = s[o.no]; console.log(`   ${ad.padEnd(20)} ${z.bakiye} gec ${z.gecikmis} kart ${z.kart.join(" , ")}`); } }
rmSync(kok0, { recursive: true, force: true });
