// argv: ağaç, hücre(JSON adımlar) — donma denemesi: her adımın süresi
import { kur, yurut, kisa } from "./lib.mjs";
const A = await kur(process.argv[2]); const H = { X: JSON.parse(process.argv[3]) };
const t0 = Date.now(); const r = await yurut(A, { hucreler: H, okuma: [H.X.at(-1)[0]] });
console.log("süre ms", Date.now() - t0, r.X.log, kisa(r.X[H.X.at(-1)[0]]), r.MUT || "ok");
