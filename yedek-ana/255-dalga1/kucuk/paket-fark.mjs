// Depodaki derlenmiş paket ↔ tools/patch-bundle.mjs'in ürettiği (salt okur; hiçbir şey yazmaz)
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
const K = process.env.KOK || "/root/destek-ortam/ana-yk/taban-255";
const { applyPatches } = await import(path.join(K, "tools/patch-bundle.mjs"));
const { output, report } = applyPatches(readFileSync(path.join(K, "tools/vendor/app-bundle.original.js"), "utf8"));
const ad = readdirSync(path.join(K, "client/assets")).find(n => /^app-[0-9a-f]{10}\.js$/.test(n));
const depo = readFileSync(path.join(K, "client/assets", ad), "utf8");
const oz = s => createHash("sha256").update(s).digest("hex").slice(0, 10);
console.log(ad, "depo", oz(depo), depo.length, "araç", oz(output), output.length, "yama", report.length, "aynı", depo === output);
const a = output.split(/(?<=[;{}])/), b = depo.split(/(?<=[;{}])/);
const kume = s => s.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
const A = kume(a), B = kume(b);
for (const [x, n] of A) if ((B.get(x) || 0) < n) console.log("- yalnız araçta:", x.slice(0, 240));
for (const [x, n] of B) if ((A.get(x) || 0) < n) console.log("+ yalnız depoda:", x.slice(0, 240));
