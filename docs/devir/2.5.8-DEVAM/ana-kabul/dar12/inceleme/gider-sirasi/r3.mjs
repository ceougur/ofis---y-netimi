// unutulan 2-3 ödeme, karışık kutular, kutu kaldırma, sonra yeni kutulu ödeme (günler ayrı): node r3.mjs <ağaç> <tohum> <adet> <karışım>
import { writeFileSync } from "node:fs";
import { ac } from "./duzen.mjs";
const [agac, tohum, adet, kar = "ayri"] = process.argv.slice(2);
let t = Number(tohum); const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const p = await ac(agac); const out = [];
const G = g => new Date(Date.UTC(2026, 8, g)).toISOString().slice(0, 10);
const tutar = () => 1000 * (1 + Math.floor(r() * 14));
for (let i = 0; i < Number(adet); i++) {
  const gunler = Array.from({ length: 40 }, (_, g) => g + 1).sort(() => r() - 0.5); const g = () => gunler.pop();
  const ev = [{ k: "al", t: tutar() + 4000, g: 1 + Math.floor(r() * 10) }];
  for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) ev.push({ k: "mal", t: tutar(), g: g() });
  if (r() < 0.2) ev.push({ k: "al", t: tutar(), g: g() });
  for (let k = 0, n = 2 + Math.floor(r() * 2.5); k < n; k++) { const z = r(); ev.push({ k: z < 0.4 ? "gid" : z < 0.9 ? "sonra" : "ode", ad: "p" + k, t: tutar(), g: g(), gec: z >= 0.4 && r() < 0.6 }); }
  ev.sort((a, b) => a.g - b.g);
  const adim = e => e.ad ? [e.k === "gid" ? "gid" : "ode", e.ad, e.t, G(e.g)] : [e.k, e.t, G(e.g)];
  const kutular = ev.filter(e => e.k === "sonra").map(e => e.ad);
  const ad = [...ev.filter(e => !e.gec).map(adim), ...ev.filter(e => e.gec).sort(() => r() - 0.5).map(adim), ...[...kutular].sort(() => r() - 0.5).map(a => ["kutu", a])];
  const isa = ev.filter(e => e.k === "gid" || e.k === "sonra"); let kalkan = "";
  if (isa.length && r() < 0.5) { kalkan = isa[Math.floor(r() * isa.length)].ad; ad.push(["kaldir", kalkan]); }
  const son = []; if (r() < 0.5) son.push({ k: "mal", t: tutar(), g: 43 }); if (r() < 0.7) son.push({ k: "gid", ad: "y", t: tutar(), g: 45 }); ad.push(...son.map(adim));
  const ikiz = [...ev.map(e => adim(e.ad === kalkan && e.ad ? { ...e, k: "ode" } : e)), ...kutular.filter(a => a !== kalkan).map(a => ["kutu", a]), ...son.map(adim)];
  let a, b; try { a = await p.yur(ad); b = await p.yur(ikiz); } catch (e) { out.push({ i, ad, hata: e.message.slice(0, 200) }); continue; }
  out.push({ i, ad, son: a.son, fat: a.fat, soz: a.soz, ikiz: b.son, ikizFat: b.fat, ikizAd: ikiz });
}
writeFileSync(new URL(`./r3-${kar}-${tohum}-${agac.split("/").pop()}.json`, import.meta.url), JSON.stringify(out));
await p.go.mutabakat("son"); console.log(out.length, "dizi; mutabakat tamam"); p.kapat(); process.exit(0);
