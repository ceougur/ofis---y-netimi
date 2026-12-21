// 'iki-yerde' durağının satırı: plan_items taban (devir öncesi) ↔ canlı yeni yıl ↔ oturum (iadeden sonra)
import { readdirSync } from "node:fs"; import path from "node:path";
import { DEPO, ac, kapat, liveOf, read, takas, veri, yenileBaslat, yurut } from "./ortak.mjs";
const bul = (d, ad) => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? bul(path.join(d, e.name), ad) : e.name === ad ? [path.join(d, e.name)] : []));
const o = await ac(); await veri(o, { ilkKilit: "" }); await takas(o.api, { company: o.company }); const job = await yenileBaslat(o.api, o.company); await yurut(o, [["iade", "2026-11-18"]], job);
console.log("DEPO", DEPO); for (const [ad, f] of [["taban", bul(o.server.dataDir, "yenile-taban.sqlite")[0]], ["canlı", liveOf(o, o.company)], ["oturum", bul(o.server.dataDir, "yenile-kaynak.sqlite")[0]]]) for (const t of ["plans", "plan_items"]) console.log(ad, t, JSON.stringify(read(f, `SELECT * FROM ${t}`)).replace(/"[a-z_]+":(""|null),?/g, "").slice(0, 900));
await kapat(); process.exit(0);
