// Bir ağacın sonuçlarını dosyaya yazar: argv ağaç tohum adet ayar çıktı
import { writeFileSync } from "node:fs"; import { kur, yurut } from "./lib.mjs"; import { uret } from "./gen.mjs";
const [, , tree, s0, n, ayar, out] = process.argv; const A = await kur(tree); const H = {}; for (let s = +s0; s < +s0 + +n; s++) H[s] = uret(s, JSON.parse(ayar));
const r = await yurut(A, { hucreler: H, okuma: ["2026-12-15", "2027-01-20", "2027-02-20", "2027-04-15", "2027-06-30"] }); writeFileSync(out, JSON.stringify({ H, r })); console.log(r.MUT || "ok");
