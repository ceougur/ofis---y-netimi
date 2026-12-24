// node kars.mjs <ad> [ayrinti sayisi] : yeni devirli ≠ ikiz; eski devirli aynı mı
import { readFileSync, existsSync, writeFileSync } from "node:fs"; import { karsilastir } from "./karsi.mjs";
const [ad, N = 8] = process.argv.slice(2); const oku = t => existsSync(`r-${ad}-${t}.json`) ? JSON.parse(readFileSync(`r-${ad}-${t}.json`)) : null;
const g = JSON.parse(readFileSync(`g-${ad}.json`)); const [ni, nd, oi, od] = ["ni", "nd", "oi", "od"].map(oku);
const yaz = (baslik, a, b, eski) => {
  if (!a || !b) return console.log(baslik, "EKSIK");
  const { fark, dur } = karsilastir(a, b); const sinif = {};
  for (const f of fark) { f.eski = eski ? eski(f, 1) : undefined; f.eskiAyni = eski ? eski(f) : false; const k = `${f.alan}${f.eskiAyni ? " (eski kodda da aynı)" : ""}`; (sinif[k] ||= new Set()).add(f.no); }
  console.log(`== ${baslik}: cari ${Object.keys(a.iz).length} fark ${fark.length} duran ${dur.size}`); for (const [k, s] of Object.entries(sinif)) console.log(`   ${k}: ${[...s].slice(0, 25).join(",")}`);
  return fark;
};
const deger = (r, f) => { if (!r) return undefined; const m = /^adim (\d+)$/.exec(f.yer); if (m) { const x = r.iz[f.no]?.[m[1]]; return f.alan === "YANIT" || f.alan === "LISTEDE-YOK" ? x?.[0] : JSON.stringify(x?.[1]?.[f.alan]); } const e = r.ekran[f.yer]; return JSON.stringify(e?.cari?.[f.no]?.[f.alan] ?? e?.ek?.[f.no]?.[f.alan] ?? e?.ek?.[f.alan]); };
const temizle = s => { try { return JSON.stringify(JSON.parse(s), (k, v) => (k === 'cariden' ? undefined : v)); } catch { return s; } };
const f1 = yaz("P1 yeni ikiz ↔ yeni devirli", ni, nd, (f, ham) => (ham ? deger(od, f) : temizle(deger(od, f)) === f.b)) || [];
const f3 = yaz("P3 eski ikiz ↔ yeni ikiz", oi, ni) || [];
console.log("cikan", nd?.cikan, od?.cikan, "uyari", ni?.uyari.length, nd?.uyari.length, nd?.uyari.slice(0, 3));
writeFileSync(`s-${ad}.json`, JSON.stringify({ ...g, fark: f1, fark3: f3 }));
