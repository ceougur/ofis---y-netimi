// (c) Devirsiz çalışma yılında Dönem Kilidi: aynı dizi iki kodda → aynı JSON. node d2 <çıktı>
import { writeFileSync } from "node:fs";
import { DEPO, K, ac, canli, ekranlar, kapat, kosular, liveOf, veri, yurut, ROOT } from "./ortak.mjs";
const o = await ac(); await veri(o);
const durum = await yurut(o, [["kilit", "2026-10-31"], ["alis", "u1", "2026-11-03", 2, 150], ["kilit", "2026-11-30"], ["tur", "u3", "service"], ["fiyat", "u2", 70], ["kilit", ""], ["borc", "2026-09-09", 12], ["kilit", "2026-12-15"], ["kilit", "2026-12-15"], ["kilit", "2027-03-01"], ["gider", "2026-12-10", 5], ["kilit", K]]);
writeFileSync(process.argv[2], JSON.stringify({ durum, ekran: await ekranlar(o, canli(o)), kosu: kosular(liveOf(o, o.company)) }, null, 1)); console.log("DEPO", DEPO, durum.map(d => d.at(-2)).join(" "));
await kapat(); process.exit(0);
