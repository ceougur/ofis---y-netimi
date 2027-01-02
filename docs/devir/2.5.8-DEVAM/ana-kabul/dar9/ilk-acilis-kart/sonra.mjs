// node sonra.mjs <senaryo> <üreten> <okuyan> <gün> <hücre> <json işlemler>: ilk açılıştan sonra işlem (o.k[0]…), okuma
import { mkdtempSync, readdirSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { ac, gunOf, islem, yeniCari, yurut } from "./ortak.mjs";
const [sen, ureten, okuyan, gun, parca, js] = process.argv.slice(2);
const { hucreler, tur = {} } = await import(path.resolve(sen));
const g = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.UTC(2026, 8, 1)) / 864e5);
const kok0 = mkdtempSync(path.join(os.tmpdir(), "so-")); const data = path.join(kok0, "data");
let x = await ac(ureten, { dataDir: data, gun: "2026-09-01" }); let p = islem(x.api); const O = [];
for (const [ad, adim] of Object.entries(hucreler).filter(([ad]) => ad.includes(parca))) { const o = yeniCari(`h${O.length}`, await p.cari(`Cari ${ad}`, tur[ad] || "customer"), `Cari ${ad}`); o.log = []; o.adim = adim.map(([d, op, a]) => [g(d), op, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }]); o.p = p; O.push(o); }
await yurut(x.s, O); await x.server.close();
for (const f of readdirSync(data, { recursive: true })) if (String(f).endsWith("-shm")) rmSync(path.join(data, String(f)));
x = await ac(okuyan, { dataDir: data, gun }); p = islem(x.api);
const yaz = async ad => { const r = await p.oku(O); for (const o of O) { const z = r[o.no]; console.log(`  ${ad.padEnd(34)} ${o.ad}: bakiye ${z.bakiye} gec ${z.gecikmis} kart ${z.kart.join(" , ")} fat ${z.fat.map(q => q.split("=")[1]).join(",")}`); } };
await yaz("ilk okuma");
for (const [op, a] of JSON.parse(js)) { for (const o of O) { try { await p.op[op](o, gun, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }); } catch (e) { console.log("   RED", op, e.message.slice(0, 260)); } } await yaz(`${op} ${a.t ?? ""}`); }
const m = await p.X(x.api.get(p.w("ledger/integrity"))); console.log("mutabakat", m.ok);
await x.server.close(); rmSync(kok0, { recursive: true, force: true });
