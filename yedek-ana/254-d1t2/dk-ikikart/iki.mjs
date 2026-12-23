// iki.mjs <devirli|devirsiz> — elle yazılmış müşteriler (ADIMLAR = JSON: [[adım…]…]); okuma günlerinde kart, gecikmiş, yaşlandırma, hatırlatma. KOD = ağaç, ORTAK = fixture ağacı (2.5.3 için).
import { kos } from "./dk.mjs";
const x = await kos({ KOD: process.env.KOD, devirli: process.argv[2] === "devirli", tohum: 0, adet: JSON.parse(process.env.ADIMLAR).length, kilit: 0, musteriler: JSON.parse(process.env.ADIMLAR) });
for (const o of x) for (const [gun, r] of Object.entries(o.oku)) console.log(`${o.no} ${gun.slice(5)} bak ${r.bakiye} gec ${r.gecikmis} şüp ${r.supheli} kalan ${r.kalan} | ${r.taksit} | yaş ${r.yas.map(t => t.split("|").slice(1, 11).join("|"))} | wa ${r.wa}${o.red.length ? ` RED ${o.red.join(" ").slice(0, 200)}` : ""}`);
process.exit(0);
