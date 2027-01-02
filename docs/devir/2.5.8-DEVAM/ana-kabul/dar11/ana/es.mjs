// tutarı karta eşit iki fatura; biri karttan sonra değişti. N = baştan 2.5.8
import { ac, klasor, oku, sil, yurut } from "./motor.mjs";
import { karsilastir } from "./cekirdek.mjs";
const G = "2026-09-20", gunler = ["2026-10-15", "2026-11-05", "2026-12-20", "2027-02-10"];
const t = (...son) => [["2026-09-01", "fatura", "E", 600, "2026-10-02"], ["2026-09-10", "fatura", "A", 600, "2026-11-01"], ["2026-09-11", "kart", "K1", [["2026-11-01", 300], ["2027-02-01", 300]]], ...son];
const sen = { "değişmez": t(), "E 600→660": t([G, "duzenle", "E", 660]), "E 600→500": t([G, "duzenle", "E", 500]), "E 100 iade": t([G, "iade", "E", 100]), "E iptal": t([G, "iptal", "E"]), "E taşındı": t([G, "duzenle", "E", 600, { cari: "@BAŞKA" }]), "A 600→500": t([G, "duzenle", "A", 500]), "A 100 iade": t([G, "iade", "A", 100]), "E 600→700→600": t([G, "duzenle", "E", 700], [G, "duzenle", "E", 600]), "BAŞKA": [] };
await karsilastir(sen, gunler);
{ const S = {}, y = klasor(), o = await ac("B3", y, "2026-08-31"); await yurut(o, S, structuredClone(sen)); const R = await oku(o, S, gunler); for (const [a, v] of Object.entries(R)) console.log("N", a.padEnd(18), v.join("/"), v.bakiye); await o.kapat(); sil(y); }
