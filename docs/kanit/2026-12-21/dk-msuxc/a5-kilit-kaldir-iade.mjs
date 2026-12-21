// Oturumda kilit KALDIRILIP taksitli faturanın iadesi girilir, kilit K'ye döner → 'iki-yerde'? (dayanak: a3 — kilitsiz dosyada farktan önce de var)
import { DEPO, K, karsilastir, kapat, yaz } from "./ortak.mjs";
console.log("DEPO", DEPO);
for (const [ad, a] of [["kaldır → iade → K", [["kilit", ""], ["iade", "2026-11-18"], ["kilit", K]]], ["31.08 → iade → K", [["kilit", "2026-08-31"], ["iade", "2026-11-18"], ["kilit", K]]], ["31.08 → iade → kaldır → K", [["kilit", "2026-08-31"], ["iade", "2026-11-18"], ["kilit", ""], ["kilit", K]]]]) yaz(ad, await karsilastir(a, { hizli: true }));
await kapat(); process.exit(0);
