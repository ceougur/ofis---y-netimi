// Bölünmemiş kısmı olan Mevcut Borç kartında indirim: kartın "İndirim"i ve karttan alınabilecek en çok tutar
import { kur, yurut, kisa } from "./lib.mjs";
const A = await kur(process.argv[2]);
const N = "2026-11-05", T = [["2026-12-05", 150], ["2027-01-05", 150]];
const MB = t => [[N, "borc", 0, 1200, "2027-02-01"], [N, "kart", 0, 1200, t]], FMB = t => [[N, "fatura", 0, 1200, "2027-02-01"], [N, "kart", 0, 1200, t]], YB = t => [[N, "kart", 0, 1200, t, true]];
const H = {};
for (const [ad, k] of Object.entries({ MB, FMB, YB })) for (const [b, t] of [["taksitsiz", []], ["300 bölünmüş", T]]) {
  H[`${ad} ${b}: indirim 500`] = [...k(t), ["2026-12-10", "indirim", "i", 0, 500]];
  H[`${ad} ${b}: indirim 500, karttan 900`] = [...k(t), ["2026-12-10", "indirim", "i", 0, 500], ["2026-12-11", "karttan", "a", 0, 900]];
  H[`${ad} ${b}: indirim 500, karttan 701`] = [...k(t), ["2026-12-10", "indirim", "i", 0, 500], ["2026-12-11", "karttan", "a", 0, 701]];
}
const r = await yurut(A, { hucreler: H, okuma: ["2026-12-15"] });
for (const ad of Object.keys(H)) console.log("##", ad, r[ad].log.join(" ; "), "\n    ", kisa(r[ad]["2026-12-15"]));
console.log("MUT", r.MUT || "ok");
