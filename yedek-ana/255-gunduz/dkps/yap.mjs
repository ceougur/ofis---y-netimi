import { writeFileSync } from "node:fs"; import { hucre, rast } from "./uret.mjs";
const [t, N] = [Number(process.argv[2]), Number(process.argv[3])]; const z = rast(t * 104729); const hucreler = {}, tipler = {};
for (let i = 1; i <= N; i += 1) { tipler[i] = z.sec(["customer", "customer", "customer", "customer", "supplier", "other"]); hucreler[i] = hucre(z, { sinif: z.sec(["satis", "satis", "karma"]) }); }
writeFileSync(`g-${t}.json`, JSON.stringify({ hucreler, tipler }));
