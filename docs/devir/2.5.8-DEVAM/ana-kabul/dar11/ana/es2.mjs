import { ac, klasor, oku, sil, yurut } from "./motor.mjs";
import { karsilastir } from "./cekirdek.mjs";
const G = "2026-10-20", gunler = ["2026-10-26", "2026-11-15", "2026-11-25", "2026-12-20", "2027-01-20"];
const uc = t => ["2026-11-05", "2026-12-05", "2027-01-05"].map(g => [g, t / 3]), iki = t => ["2026-11-11", "2026-12-11"].map(g => [g, t / 2]);
const k = (e, a, b, ...son) => [["2026-09-01", "fatura", "E", e, "2026-10-02"], ["2026-09-10", "fatura", "A", a, "2026-12-15"], ["2026-09-11", "kart", "K1", uc(a)], ["2026-09-12", "fatura", "B", b, "2027-01-08"], ["2026-09-14", "kart", "K2", iki(b)], ...son];
const es = (...son) => [["2026-09-01", "fatura", "E", 300, "2026-10-02"], ["2026-09-10", "fatura", "A", 300, "2026-12-15"], ["2026-09-12", "fatura", "B", 600, "2027-01-08"], ["2026-09-13", "kart", "K1", uc(300)], ["2026-09-14", "kart", "K2", iki(600)], ...son];
const sen = { "iki, değişmez": k(600, 900, 300), "iki, B 220": k(600, 900, 300, [G, "duzenle", "B", 220]), "iki, B 400": k(600, 900, 300, [G, "duzenle", "B", 400]), "iki, B tam iade": k(600, 900, 300, [G, "iade", "B", 300]), "iki, A 700": k(600, 900, 300, [G, "duzenle", "A", 700]), "iki, E 500": k(600, 900, 300, [G, "duzenle", "E", 500]),
  "eşit, değişmez": es(), "eşit, B 200 iade": es([G, "iade", "B", 200]), "eşit, B 400": es([G, "duzenle", "B", 400]), "eşit, A 200": es([G, "duzenle", "A", 200]), "eşit, E 360": es([G, "duzenle", "E", 360]), "eşit, A 360": es([G, "duzenle", "A", 360]), "BAŞKA": [] };
await karsilastir(sen, gunler);
{ const S = {}, y = klasor(), o = await ac("B3", y, "2026-08-31"); await yurut(o, S, structuredClone(sen)); const R = await oku(o, S, gunler); for (const [a, v] of Object.entries(R)) console.log("N ", a.padEnd(18), v.join("/"), v.bakiye); await o.kapat(); sil(y); }
