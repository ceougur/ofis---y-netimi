import { kur, yurut, kisa } from "./lib.mjs";
const A = await kur(process.argv[2]);
const N = "2026-11-05", X = [["2026-12-05", 2000], ["2027-01-05", 2000], ["2027-02-05", 2000], ["2027-03-05", 2000], ["2027-04-05", 2000], ["2027-05-05", 2000]];
const MB = [[N, "fatura", 0, 12000, "2026-12-01"], [N, "kart", 0, 12000, X]];
const F = [[N, "taksitli", 0, 12000, 6, "2026-12-05"]];
const H = {};
for (const [t, k] of Object.entries({ MB, F })) {
  H[t + " ind, iade3000"] = [...k, ["2026-12-10", "indirim", "i", 0, 1200], ["2026-12-11", "iade", "r", 0, 3000]];
  H[t + " iade3000, ind"] = [...k, ["2026-12-10", "iade", "r", 0, 3000], ["2026-12-11", "indirim", "i", 0, 1200]];
  H[t + " ode2000 ind iade3000"] = [...k, ["2026-12-05", "karttan", "a", 0, 2000], ["2026-12-10", "indirim", "i", 0, 1200], ["2026-12-11", "iade", "r", 0, 3000]];
  H[t + " ind iade iadeiptal"] = [...k, ["2026-12-10", "indirim", "i", 0, 1200], ["2026-12-11", "iade", "r", 0, 3000], ["2026-12-12", "iptal", "r"]];
  H[t + " ind iade indsil"] = [...k, ["2026-12-10", "indirim", "i", 0, 1200], ["2026-12-11", "iade", "r", 0, 3000], ["2026-12-12", "eSil", "i"]];
  H[t + " ind mahsup"] = [...k, ["2026-12-10", "indirim", "i", 0, 1200], ["2026-12-11", "mahsup", "m", 0, 2500]];
  H[t + " mahsup ind"] = [...k, ["2026-12-10", "mahsup", "m", 0, 2500], ["2026-12-11", "indirim", "i", 0, 1200]];
}
const r = await yurut(A, { hucreler: H, okuma: ["2026-12-15", "2027-01-20"] });
for (const ad of Object.keys(H)) { console.log("##", ad, r[ad].log.join(" ; ")); for (const g of ["2026-12-15", "2027-01-20"]) console.log("  ", g, kisa(r[ad][g])); }
console.log("MUT", r.MUT || "ok");
