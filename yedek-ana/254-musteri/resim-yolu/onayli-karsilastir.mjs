// S-254-MUSTERI-2D = B (bilgiler en altta): ürüne taşınacak dizgi, kullanıcının onayladığı sürümle (127f0c236; "b hali gayet güzel") birebir aynı mı?
// Kullanım: node onayli-karsilastir.mjs <onaylı yerlesim.mjs>   — bugünkü yerlesim.mjs 'pay' verilmeden çağrılır.
import { pathToFileURL } from "node:url";
const yeni = await import(new URL("./yerlesim.mjs", import.meta.url)), eski = await import(pathToFileURL(process.argv[2]).href);
let t = 254; const r = () => (t = (t * 1103515245 + 12345) % 2147483648) / 2147483648, tek = d => d[Math.floor(r() * d.length)];
let fark = 0, deneme = 0;
for (let i = 0; i < 4000; i += 1) {
  const n = 1 + Math.floor(r() * 10), l = Array.from({ length: n }, () => { const o = tek([.5625, .667, .75, .75, 1, 1.333, 1.333, 1.778]), w = 900 + Math.floor(r() * 3100); return { w, h: Math.round(w / o) }; });
  const s = { kirp: tek([0, 0.2]), ekran: tek([1.9, 2.05, 1.72, 1.55, 1.39, 1.22, 0.97, 0.9]), uzun: tek([3200, 2600]) };
  deneme += 1; if (JSON.stringify(yeni.yerlestir(l, s)) !== JSON.stringify(eski.yerlestir(l, s))) { fark += 1; if (fark < 4) console.log("FARK", n, JSON.stringify(s)); }
}
console.log("deneme", deneme, "fark", fark); process.exit(fark ? 1 : 0);
