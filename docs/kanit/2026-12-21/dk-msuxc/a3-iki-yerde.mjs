// Oturumda taksitli faturanın iadesi → 'iki-yerde': farktan önce de var mı? (kilit HİÇ yok: ilkKilit "" → t0'da da koşar)
import { DEPO, K, karsilastir, kapat, yaz } from "./ortak.mjs";
console.log("DEPO", DEPO);
const D = {
  "kilitsiz iade 18.11": [{ ilkKilit: "" }, [["iade", "2026-11-18"]]],
  ...(process.argv[2] === "kilitli" ? { "kilitli: 31.10 → iade 18.11 → K": [{}, [["kilit", "2026-10-31"], ["iade", "2026-11-18"], ["kilit", K]]], "kilitli: 31.10 → iade 18.11 (geri konmaz)": [{}, [["kilit", "2026-10-31"], ["iade", "2026-11-18"]]] } : {}),
};
for (const [ad, [opt, adim]] of Object.entries(D)) { try { yaz(ad, await karsilastir(adim, { hizli: true, ...opt })); } catch (e) { console.log(`### ${ad} HATA`, e.stack.slice(0, 900)); } }
await kapat();
