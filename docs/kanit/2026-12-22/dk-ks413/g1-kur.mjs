// 2.5.2'nin GERÇEK koduyla veri: 12 cari (kilitsiz / kilitli iade, bağsız + kart parası, kilidi kalkmış iade). node g1-kur.mjs <v2.5.2 klasörü> <hedef>
import { Dunya, T3 } from "./ortak.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const H = process.argv[3]; mkdirSync(H, { recursive: true });
const d = await new Dunya().ac({ dataDir: `${H}/data`, backupDir: `${H}/backups` });
const L = []; const cariler = [];
const v = [[300, 0, 3], [300, 0, 2], [300, 0, 1], [150, 150, 3], [150, 150, 1], [300, 300, 3], [0, 300, 3], [500, 200, 2]];
for (const grup of ["U", "K"]) for (const [i, x] of v.entries()) cariler.push([`${grup}${i}`, grup, ...x]);
d.gun("2026-12-01"); for (const c of cariler) { await d.cari(`G ${c[0]}`); await d.fatura("F", "2026-12-01", { taksit: T3 }); L.push({ ad: c[0], c, C: d.C, n: { ...d.n } }); }
d.gun("2026-12-11"); for (const k of L) { d.C = k.C; d.n = k.n; const [, , b, kp] = k.c; if (b) await d.tahsil("bagsiz", b, "2026-12-10"); if (kp) await d.kartTahsil("kartpara", "F", kp, "2026-12-10"); await d.tahsil("D", 1000, "2026-12-11", "debt"); }
d.gun("2027-01-10"); for (const k of L.filter(k => k.c[1] === "U")) { d.C = k.C; d.n = k.n; await d.iade("R", "F", "2027-01-10", k.c[4]); }
await d.kilit("2026-12-31"); for (const k of L.filter(k => k.c[1] === "K")) { d.C = k.C; d.n = k.n; await d.iade("R", "F", "2027-01-10", k.c[4]); }
const kod = d.kayit.filter(x => x[1] !== 200); console.log("ret:", JSON.stringify(kod));
writeFileSync(`${H}/liste.json`, JSON.stringify(L)); await d.kapat(); console.log("kuruldu", L.length);
