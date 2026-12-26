// Örnekleri tasarım tuvaline (.dc.html) çevirir: @media blokları çıkar, kök 1920 × 1080 sabitlenir.
import { writeFileSync, mkdirSync } from "node:fs"; import path from "node:path";
import * as O from "./ortak.mjs";
const H = path.dirname(new URL(import.meta.url).pathname), T = `${H}/../tuval/project`, [b1, b2] = process.argv.slice(2); mkdirSync(T, { recursive: true });
const medyasiz = s => { let o = "", i = 0; for (;;) { const j = s.indexOf("@media", i); if (j < 0) return o + s.slice(i); o += s.slice(i, j); let d = 0, k = s.indexOf("{", j); do { if (s[k] === "{") d++; if (s[k] === "}") d--; k++; } while (d); i = k; } };
const ortak = O.KOK_CSS + O.TABLO_CSS + O.SUTUN_CSS + O.CIZGI_CSS + O.YAS_CSS + O.KAYIT_CSS + O.AJANDA_CSS + O.EK_CSS;
const kap = (baslik, stil, govde) => `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>${baslik}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&amp;family=Manrope:wght@600;700;800&amp;display=swap">
<style>
body{margin:0}
${stil}
</style>
</helmet>
${govde}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1920,"height":1080}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
const L = [["BKutulu", "e"], ["BIlkAcilis", "f"], ["Main", "c1"], ["KartAcik", "c1k"], ["CalismaTablosu", "c2"], ["IlkAcilis", "c3"], ["RenkliKutular", "a"], ["Grafikli", "b"], ["GenisTablo", "d"]], ad = {};
for (const [d, m] of L) { const x = await import(`./${m}.mjs`); ad[d] = x.ad; const g = `<div class="kok ${x.sinif || m[0]}" style="width: 1920px; height: 1080px">${x.govde()}</div>`; const s = medyasiz(ortak + x.css); if (/\{\{|@media/.test(g + s)) throw new Error("yasak kalıp " + d); writeFileSync(`${T}/${d}.dc.html`, kap(x.ad, s, g)); }
for (const [d, t, u, a] of [["Bugun", "Bugünkü Ekran", b1, "Programın bugünkü ana ekranı, örnek veriyle"], ["BugunIlk", "Bugün, Programı İlk Açan Kişi", b2, "Yeni kurulmuş programın bugünkü ilk ekranı"]]) { ad[d] = t; writeFileSync(`${T}/${d}.dc.html`, kap(t, "", `<div style="width: 1920px; height: 1080px; background: #ffffff"><img src="${u}" alt="${a}" style="display: block; width: 1920px; height: 1080px"></div>`)); }
const SON = new Set(["BKutulu", "BIlkAcilis"]);
const yer = { BKutulu: [0, 0], BIlkAcilis: [2000, 0], Bugun: [0, 0], BugunIlk: [2000, 0], RenkliKutular: [0, 1620], Grafikli: [2000, 1620], GenisTablo: [4000, 1620], Main: [0, 3240], KartAcik: [2000, 3240], CalismaTablosu: [4000, 3240], IlkAcilis: [6000, 3240] }, sira = ["BKutulu", "BIlkAcilis", "Main", "KartAcik", "CalismaTablosu", "IlkAcilis", "RenkliKutular", "Grafikli", "GenisTablo", "Bugun", "BugunIlk"];
writeFileSync(`${T}/canvas.json`, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z/, "Z") }, title: "DestekOfis ana ekran tasarımları", launch: { view: "focused", file: "BKutulu.dc.html" }, pages: [{ id: "son", name: "Son Hâli" }, { id: "ornekler", name: "Öbür Örnekler" }], boards: Object.fromEntries(sira.map(d => [`${d}.dc.html`, { x: yer[d][0], y: yer[d][1], w: 1920, h: 1080, title: d === "BKutulu" ? "Ana Ekran, Son Hâli" : ad[d], page: SON.has(d) ? "son" : "ornekler" }])), order: sira.map(d => `${d}.dc.html`), notes: { bugun: { page: "ornekler", x: 0, y: -300, text: "Bugün", kind: "title1", maxW: 3920 }, ayni: { page: "ornekler", x: 0, y: 1320, text: "Excel Aynı Ekranda", kind: "title1", maxW: 5920 }, ayri: { page: "ornekler", x: 0, y: 2940, text: "Excel Kendi Sayfasında", kind: "title1", maxW: 7920 } }, designSystems: [] }, null, 1));
console.log(Object.entries(ad).map(([d, a]) => d + ": " + a).join("\n"));
