// Yanlış yazılan işlem, sonra indirim, sonra yanlış işlem geri alınır ↔ hiç yazılmamış ikizi
import { kur, yurut, kisa } from "./lib.mjs";
const A = await kur(process.argv[2]); const N = "2026-11-05", O = process.argv[3] || "equal";
const X = ["2026-12-05", "2027-01-05", "2027-02-05", "2027-03-05", "2027-04-05", "2027-05-05"].map(v => [v, 2000]);
const KUR = { MB: [[N, "borc", 0, 12000, "2026-12-01"], [N, "kart", 0, 12000, X]], FMB: [[N, "fatura", 0, 12000, "2026-12-01"], [N, "kart", 0, 12000, X]], F: [[N, "taksitli", 0, 12000, 6, "2026-12-05"]], YB: [[N, "kart", 0, 12000, X, true]] };
const Z = { karttan: [["karttan", "z", 0, 4000], ["kSil", "z"]], tahsilat: [["tahsilat", "z", 4000], ["eSil", "z"]], alacak: [["alacak", "z", 4000], ["eSil", "z"]], iade: [["iade", "z", 0, 4000], ["iptal", "z"]], iadeSil: [["iade", "z", 0, 4000], ["belgeSil", "z"]], mahsup: [["mahsup", "z", 0, 4000], ["mKal", "z"]], alis: [["alis", "z", 4000], ["iptal", "z"]] };
const H = {}; const g = "2026-12-10"; const ind = [g, "indirim", "i", 0, 1200, O];
for (const [k, ku] of Object.entries(KUR)) { H[`${k} ikiz`] = [...ku, ind];
  for (const [z, [a, b]] of Object.entries(Z)) { if (k === "MB" && /iade/.test(z)) continue; if (k === "YB" && /iade|mahsup/.test(z)) continue; if (k === "F" && z === "mahsup") continue; H[`${k} ${z}`] = [...ku, [g, ...a], ind, [g, ...b]]; } }
const ok = ["2026-12-15", "2027-01-20"]; const r = await yurut(A, { hucreler: H, okuma: ok });
for (const ad of Object.keys(H)) console.log(ad.padEnd(14), ok.map(x => "gec " + r[ad][x].gec / 100).join(" / "), "bak", r[ad][ok[0]].bak / 100, r[ad][ok[0]].kartlar[0].it.map(i => i[2] / 100).join(" "), r[ad].log.join(";").slice(0, 200));
console.log(r.MUT || "ok");
