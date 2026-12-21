import { K, karsilastir, kapat, yaz } from "./ortak.mjs";
const D = {
  "1 tür Ürün→Hizmet kilitler arasında": [["kilit", "2026-10-31"], ["alis", "u1", "2026-11-20", 2, 150], ["kilit", "2026-11-30"], ["tur", "u2", "service"], ["gider", "2026-12-10"], ["kilit", K]],
  "2 ürün silme kilitler arasında": [["kilit", "2026-10-31"], ["fiyat", "u3", 9], ["kilit", "2026-11-30"], ["sil", "u3"], ["kilit", K], ["kilit", "2026-11-15"], ["gider", "2026-12-01"], ["kilit", K]],
  "3 iade, tahsilat, satış, çıkış": [["kilit", "2026-09-30"], ["iade", "2026-10-20"], ["tahsil", "2026-11-16", 200], ["kilit", "2026-10-31"], ["fiyat", "u1", 130], ["satis", "u2", "2026-11-12", 4, 90], ["cikis", "u3", "2026-11-13", 11], ["kilit", "2026-12-15"], ["sayim", "u1", "2026-12-20", 3], ["fiyat", "u1", 160], ["kilit", K]],
  "4 kilit kaldır, düzelt, koy": [["fiyat", "u1", 130], ["kilit", ""], ["alis", "u1", "2026-08-15", 1, 170], ["borc", "2026-09-15", 55], ["kilit", "2026-08-31"], ["fiyat", "u2", 60], ["kilit", K]],
  "5 K'de kilit dururken alış fiyatı, geri konmaz": [["fiyat", "u1", 130], ["kilit", "2026-11-30"], ["alis", "u1", "2026-12-15", 1, 170], ["fiyat", "u2", 61]],
};
for (const [ad, adim] of Object.entries(D)) { if (process.argv[2] && !ad.startsWith(process.argv[2])) continue; try { yaz(ad, await karsilastir(adim)); } catch (e) { console.log(`### ${ad} HATA`, e.stack.slice(0, 900)); } }
await kapat();
