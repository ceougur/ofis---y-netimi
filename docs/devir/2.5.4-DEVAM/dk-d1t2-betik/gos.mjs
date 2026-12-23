// node gos.mjs <müşteri> <okuma> <ad=dosya>...
import { readFileSync } from "node:fs"; import { musteri } from "./uret.mjs";
const [k, ev, ...L] = process.argv.slice(2);
if (/^M\d+$/.test(k)) for (const a of musteri(Number(k.slice(1)) * 7919, { alis: process.env.ALIS === "1" })) console.log("  ", a.i, a.g, a.tip, a.ad || a.hedef || "", a.t ? a.t / 100 : a.oran ?? "", a.vade || "", a.yol || "", a.pes ? `peşin ${a.pes / 100}` : "");
for (const x of L) { const [ad, f] = x.split("="); const d = JSON.parse(readFileSync(f)); console.log(ad, (d.log[k] || []).filter(z => !z.endsWith(":ok")).join(" ; ").slice(0, 500)); for (const [z, v] of Object.entries(d.oku[ev]?.R[k] || {})) console.log("   ", z.padEnd(5), Array.isArray(v) ? v.join(" · ") : v); }
