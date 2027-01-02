// node el.mjs <senaryo.mjs> <üreten ağaç> <okuyan ağaç …>: senaryoları üreten ağaçta kurar, her ağaçta açıp okur (ilk okuma, yeniden açılış, sonraki günler). "yerli" satırı: okuyan ağaçta baştan kurulmuş.
import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { ac, islem, yeniCari, yurut } from "./ortak.mjs";
const [sen, ureten, ...okuyan] = process.argv.slice(2);
const { hucreler, okumalar, tur = {}, devir = false } = await import(path.resolve(sen));
const g = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.UTC(2026, 8, 1)) / 864e5);
let SIRKET = "";
const kisa = z => `${z.bakiye} gec ${z.gecikmis} liste ${z.liste[1]} kart ${z.kart.join(" , ") || "-"} fat ${z.fat.map(x => x.split("=")[1]).join(",") || "-"}`;
async function kur(kok, dataDir) {
  const x = await ac(kok, { dataDir, gun: "2026-09-01" }); SIRKET = devir ? (await x.api.post("/api/companies", { name: "Devirli" })).data.company.id : ""; const p = islem(x.api, SIRKET);
  const O = []; let i = 0;
  for (const [ad, adim] of Object.entries(hucreler)) { const o = yeniCari(`h${i}`, await p.cari(`Cari ${ad}`, tur[ad] || "customer"), `Cari ${ad}`); o.p = p; o.log = []; i += 1; o.etiket = ad; o.adim = adim.map(([d, op, a]) => [g(d), op, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }]); O.push(o); }
  if (devir) { const { devret } = await import(path.join(kok, "test/fixtures/ikiz-255-ortak.mjs")); const hep = O.map(o => o.adim), K = g("2027-01-05"); O.forEach((o, i) => { o.adim = hep[i].filter(a => a[0] < K); }); await yurut(x.s, O); x.s.gun("2027-01-05"); await devret(x.api, SIRKET); O.forEach((o, i) => { o.adim = hep[i].filter(a => a[0] >= K); }); await yurut(x.s, O); }
  else await yurut(x.s, O);
  for (const o of O) for (const l of o.log) if (l.includes(" RED ")) console.log("RED", o.etiket, l);
  const out = {}; for (const d of okumalar) { x.s.gun(d); out[d] = await p.oku(O); }
  await x.server.close(); return { O, out, sirket: SIRKET };
}
const kok0 = mkdtempSync(path.join(os.tmpdir(), "el-"));
const esk = await kur(ureten, path.join(kok0, "data"));
for (const f of readdirSync(path.join(kok0, "data"), { recursive: true })) if (String(f).endsWith("-shm")) rmSync(path.join(kok0, "data", String(f)));
const sonuc = { üreten: esk.out };
for (const kok of okuyan) {
  const ad = path.basename(kok); const yer = path.join(kok0, ad); cpSync(path.join(kok0, "data"), yer, { recursive: true });
  for (const tur of ["ilk", "yeniden"]) { const x = await ac(kok, { dataDir: yer, gun: okumalar[0] }); const p = islem(x.api, esk.sirket); const out = {}; for (const d of okumalar) { x.s.gun(d); out[d] = await p.oku(esk.O); } sonuc[`${ad} ${tur}`] = out; const m = await p.X(x.api.get(p.w("ledger/integrity"))); if (!m.ok) console.log("MUTABAKAT BOZUK", ad, tur); await x.server.close(); }
  sonuc[`${ad} yerli`] = (await kur(kok, path.join(kok0, `${ad}-yerli`))).out;
}
for (const o of esk.O) { console.log(`== ${o.etiket}`); for (const d of okumalar) for (const [ad, out] of Object.entries(sonuc)) console.log(`   ${d} ${ad.padEnd(18)} ${kisa(out[d][o.no])}`); }
rmSync(kok0, { recursive: true, force: true });
