// node uret.mjs <AĞAÇ> <ÇIKTI KLASÖRÜ> <TOHUM> <CARİ SAYISI>: veri klasörü + sayılar
import { mkdirSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { GENEL, ac, dizi, islem, rnd, yeniCari, yurut } from "./ortak.mjs";
const [kok, out, tohum, adet] = process.argv.slice(2);
const PROFIL = { degersiz: { stokSatis: 14, fatura: 8, borc: 4, supheli: 16, degersiz: 18, stokIade: 16, mevcutKart: 12, iade: 8, karttan: 3, tahsilat: 3, bagli: 3, faturaDegis: 3, coz: 2, yeniKart: 2 }, kart: { fatura: 10, borc: 10, stokSatis: 8, mevcutKart: 22, karttan: 12, kartHareketSil: 8, kartIade: 3, tahsilat: 8, paraSil: 4, borcSil: 4, borcDegis: 5, faturaDegis: 5, iade: 6, stokIade: 6, geriYukle: 5, alacak: 4, kartSil: 2, kartGeri: 2, supheli: 2, degersiz: 1, cek: 2, yeniKart: 5, bagli: 4, stokDegis: 3 } }[process.env.PROFIL];
const r = rnd(Number(tohum));
mkdirSync(out, { recursive: true });
rmSync(`${out}/data`, { recursive: true, force: true });
const x = await ac(kok, { dataDir: `${out}/data`, gun: "2026-09-01" });
const ikinci = (await x.api.post("/api/companies", { name: "İkinci" })).data.company.id;
const P = [islem(x.api), islem(x.api, ikinci)];
const O = [];
for (let i = 0; i < Number(adet); i += 1) { const p = P[i % 4 === 3 ? 1 : 0]; const ad = `Cari ${String(i).padStart(3, "0")}`; const o = yeniCari(`c${i}`, await p.cari(ad, i % 5 === 4 ? "both" : "customer"), ad); o.log = []; o.p = p; o.s2 = i % 4 === 3; o.adim = dizi(r, PROFIL ? Object.entries(PROFIL) : GENEL, PROFIL ? { adet: [8, 14] } : {}); O.push(o); }
await yurut(x.s, O);
const oku = async () => ({ ...(await P[0].oku(O.filter(o => !o.s2))), ...(await P[1].oku(O.filter(o => o.s2))) });
x.s.gun("2026-12-20"); const g1 = await oku();
x.s.gun("2026-12-21"); const g2 = await oku();
x.s.gun("2027-02-20"); const g3 = await oku();
await x.server.close();
for (const f of readdirSync(`${out}/data`, { recursive: true })) if (String(f).endsWith("-shm")) rmSync(`${out}/data/${f}`);
writeFileSync(`${out}/O.json`, JSON.stringify({ ikinci, O: O.map(({ p, ...o }) => o), g1, g2, g3 }));
const ok = O.flatMap(o => o.log).filter(l => l.endsWith("OK")).length, top = O.flatMap(o => o.log).length;
const say = {}; for (const l of O.flatMap(o => o.log)) { const ad = l.split(" ")[1]; (say[ad] ||= [0, 0])[l.endsWith("OK") ? 0 : 1] += 1; }
console.log(`üretildi ${adet} cari, ${ok}/${top} adım kabul`, JSON.stringify(say));
console.log([...new Set(O.flatMap(o => o.log).filter(l => / RED /.test(l)).map(l => l.split(" ")[1] + " " + l.split(" RED ")[1].slice(0, 110)))].slice(0, 25).join("\n"));
