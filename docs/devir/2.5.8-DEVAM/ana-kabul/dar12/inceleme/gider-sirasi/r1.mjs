// rastgele: node r1.mjs <ağaç> <tohum> <adet> <karışım>
import { writeFileSync } from "node:fs";
import { ac } from "./duzen.mjs";
const [agac, tohum, adet, kar = "karma"] = process.argv.slice(2);
let t = Number(tohum); const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const p = await ac(agac); const out = []; const bas = Date.now();
const G = g => new Date(Date.UTC(2026, 8, g)).toISOString().slice(0, 10);
const tutar = () => 1000 * (1 + Math.floor(r() * 14));
for (let i = 0; i < Number(adet); i++) {
  const genis = kar === "aynigun" ? 6 : 40;
  const nOde = 2 + Math.floor(r() * 2);
  const ev = [["al", tutar(), 1 + Math.floor(r() * genis / 2)]];
  for (let k = 0, m = 1 + Math.floor(r() * 2); k < m; k++) ev.push(["mal", tutar(), 1 + Math.floor(r() * genis)]);
  if (r() < 0.25) ev.push(["al", tutar(), 1 + Math.floor(r() * genis)]);
  for (let k = 0; k < nOde; k++) ev.push([["gid", "sonra", "gid", "kutusuz"][Math.floor(r() * 4)], "p" + k, tutar(), 1 + Math.floor(r() * genis)]);
  const gun = e => e[e.length - 1]; ev.sort((a, b) => gun(a) - gun(b));
  const ad = []; const gec = []; const unut = kar === "unut" ? 1 : 0;
  const yaz = []; const duzenliler = [];
  for (const e of ev) { if (unut && e[0] !== "al" && e[0] !== "mal" && r() < 0.4) gec.push(e); else yaz.push(e); }
  const sonraKutu = []; const isa = {};
  const koy = e => { const x = [...e]; x[x.length - 1] = G(gun(e)); if (e[0] === "sonra") { x[0] = "ode"; } ad.push(x); if (e[0] === "sonra") { if (r() < 0.5) { ad.push(["kutu", e[1]]); } else sonraKutu.push(e[1]); } if (e[0] === "gid" || e[0] === "sonra") isa[e[1]] = e[0]; };
  for (const e of yaz) koy(e); for (const e of gec) koy(e);
  sonraKutu.sort(() => r() - 0.5).forEach(a => ad.push(["kutu", a]));
  const ps = Object.keys(isa); let kalkan = "";
  if (ps.length && kar !== "unut") { kalkan = ps[Math.floor(r() * ps.length)]; const z = r(); if (z < 0.7) ad.push(["kaldir", kalkan]); else if (z < 0.85) { ad.push(["sil", kalkan]); ad.push(["geri", kalkan]); kalkan = ""; } else { ad.push(["kaldir", kalkan]); ad.push(["kutu", kalkan]); kalkan = ""; } }
  // ikiz: tarih sırasıyla, kaldırılan baştan kutusuz; sonradan konan kutular sonda eskiden yeniye
  const ikiz = []; const son = [];
  for (const e of ev) { const x = [...e]; x[x.length - 1] = G(gun(e)); if (e[0] === "kutusuz") x[0] = "ode"; if (e[0] === "sonra" || e[1] === kalkan) { x[0] = "ode"; if (e[1] !== kalkan) son.push(["kutu", e[1]]); } ikiz.push(x); }
  ikiz.push(...son); for (const x of ad) if (x[0] === "kutusuz") x[0] = "ode";
  let a, b; try { a = await p.yur(ad); b = await p.yur(ikiz); } catch (e) { out.push({ i, ad, hata: e.message.slice(0, 200) }); continue; }
  out.push({ i, ad, son: a.son, soz: a.soz, ikiz: b.son, ikizSoz: b.soz, ikizAd: ikiz });
}
writeFileSync(new URL(`./r1-${kar}-${tohum}-${agac.split("/").pop()}.json`, import.meta.url), JSON.stringify(out));
console.log(out.length, "dizi", Date.now() - bas, "ms; mutabakat:"); await p.go.mutabakat("son"); console.log("mutabakat tamam"); p.kapat(); process.exit(0);
