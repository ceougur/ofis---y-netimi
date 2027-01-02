// node devir-uret.mjs <AĞAÇ> <ÇIKTI> <TOHUM> <ADET>: eylül–aralık rastgele, 05.01.2027'de programın kendi devri, ocakta birkaç işlem; okuma 20.01, 21.01, 20.02
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs"; import path from "node:path";
import { GENEL, ac, dizi, islem, rnd, yeniCari, yurut } from "./ortak.mjs";
const [kok, out, tohum, adet] = process.argv.slice(2);
const { devret } = await import(path.join(kok, "test/fixtures/ikiz-255-ortak.mjs"));
mkdirSync(out, { recursive: true }); rmSync(`${out}/data`, { recursive: true, force: true });
const r = rnd(Number(tohum)); const x = await ac(kok, { dataDir: `${out}/data`, gun: "2026-09-01" });
const sirket = (await x.api.post("/api/companies", { name: "Devirli" })).data.company.id; const p = islem(x.api, sirket);
const O = []; const KART = { fatura: 10, borc: 10, stokSatis: 8, mevcutKart: 20, karttan: 10, kartHareketSil: 5, tahsilat: 8, paraSil: 3, borcSil: 3, borcDegis: 3, faturaDegis: 4, iade: 5, stokIade: 5, geriYukle: 3, alacak: 4, yeniKart: 5, bagli: 4, alis: 3, mahsup: 3, supheli: 2, cek: 2 };
for (let i = 0; i < Number(adet); i += 1) { const ad = `Cari ${String(i).padStart(3, "0")}`; const o = yeniCari(`c${i}`, await p.cari(ad, i % 5 === 4 ? "both" : "customer"), ad); o.log = []; o.p = p; o.adim = dizi(r, Object.entries(KART), { son: 120, adet: [6, 11] }); const ek = [[130, ["tahsilat", "karttan", "borc", "mevcutKart", "stokSatis", "fatura"][Math.floor(r() * 6)]], [135, ["tahsilat", "karttan", "mevcutKart"][Math.floor(r() * 3)]]].map(([g, ad]) => [g, ad, { t: [100, 300, 500][Math.floor(r() * 3)], v: g + 30, i: Math.floor(r() * 5), j: 0, ...(ad === "stokSatis" ? {} : { n: 2 }), m: "hepsi" }]); o.ek = ek; O.push(o); }
await yurut(x.s, O);
x.s.gun("2027-01-05"); await devret(x.api, sirket);
const tum = O.map(o => o.adim); for (const o of O) o.adim = o.ek; await yurut(x.s, O); O.forEach((o, i) => { o.adim = tum[i]; });
const S = {}; for (const [k, g] of [["g1", "2027-01-20"], ["g2", "2027-01-21"], ["g3", "2027-02-20"]]) { x.s.gun(g); S[k] = await p.oku(O); }
await x.server.close();
for (const f of readdirSync(`${out}/data`, { recursive: true })) if (String(f).endsWith("-shm")) rmSync(`${out}/data/${f}`);
writeFileSync(`${out}/O.json`, JSON.stringify({ ikinci: sirket, O: O.map(({ p: _, ...o }) => ({ ...o, s2: true })), ...S, gunler: ["2027-01-20", "2027-01-21", "2027-02-20"] }));
const l = O.flatMap(o => o.log); console.log(`devirli ${adet} cari, ${l.filter(z => z.endsWith("OK")).length}/${l.length} adım; ocak: ${O.flatMap(o => o.log.slice(-2)).filter(z => z.endsWith("OK")).length} kabul`);
