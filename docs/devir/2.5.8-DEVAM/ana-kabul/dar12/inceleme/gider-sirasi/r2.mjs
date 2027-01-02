// düzeltmeli karışım, sonunda yeni kutulu ödeme: node r2.mjs <ağaç> <tohum> <adet> <karışım>
import { writeFileSync } from "node:fs";
import { ac } from "./duzen.mjs";
const [agac, tohum, adet, kar = "duzelt"] = process.argv.slice(2);
let t = Number(tohum); const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const p = await ac(agac); const out = [];
const G = g => new Date(Date.UTC(2026, 8, g)).toISOString().slice(0, 10);
const tutar = () => 1000 * (1 + Math.floor(r() * 14)); const sec = a => a[Math.floor(r() * a.length)];
for (let i = 0; i < Number(adet); i++) {
  const ev = [{ k: "alad", ad: "m0", t: tutar(), g: 1 + Math.floor(r() * 15) }];
  const ek = (k, ad) => ev.push({ k, ad, t: tutar(), g: 1 + Math.floor(r() * 40) });
  ek(r() < 0.5 ? "alc" : "mal", "b0"); if (r() < 0.6) ek(r() < 0.5 ? "alc" : "mal", "b1"); if (r() < 0.3) ek("alad", "m1"); if (r() < 0.15) ek("borc", "s0"); if (r() < 0.15) ek("cek", "c0");
  for (let k = 0, n = 1 + Math.floor(r() * 2); k < n; k++) ek(sec(["gid", "gid", "sonra", "ode"]), "p" + k);
  ev.sort((a, b) => a.g - b.g);
  const adim = e => ["mal", "borc", "cek"].includes(e.k) ? [e.k, e.t, G(e.g)] : [e.k === "sonra" ? "ode" : e.k, e.ad, e.t, G(e.g)];
  const ad = []; for (const e of ev) { ad.push(adim(e)); if (e.k === "sonra") ad.push(["kutu", e.ad]); }
  for (let z = 0, n = kar === "duz" ? 0 : 1 + Math.floor(r() * 2); z < n; z++) {
    const e = sec(ev.filter(x => !x.yok && !["mal", "borc", "cek"].includes(x.k))); if (!e) break; const od = e.ad[0] === "p"; const q = r();
    if (q < 0.25) { e.yok = true; ad.push(["sil", e.ad]); } else if (q < 0.6) { e.t = tutar(); ad.push(od ? ["tutar", e.ad, e.t] : ["kduz", e.ad, e.t]); } else if (q < 0.85) { e.g = 1 + Math.floor(r() * 40); ad.push(od ? ["tarih", e.ad, G(e.g)] : ["kduz", e.ad, 0, G(e.g)]); } else if (od) { if (e.k !== "ode") { e.k = "ode"; ad.push(["kaldir", e.ad]); } else { e.k = "sonra"; ad.push(["kutu", e.ad]); } }
  }
  const yeni = []; if (r() < 0.5) yeni.push({ k: "mal", t: tutar(), g: 41 + Math.floor(r() * 6) }); yeni.push({ k: "gid", ad: "y", t: tutar(), g: r() < 0.8 ? 47 + Math.floor(r() * 5) : 1 + Math.floor(r() * 46) });
  ad.push(...yeni.map(adim));
  const kalan = [...ev.filter(e => !e.yok), ...yeni].map((e, n) => ({ e, n })).sort((a, b) => a.e.g - b.e.g || a.n - b.n).map(x => x.e);
  const ikiz = kalan.flatMap(e => e.k === "sonra" ? [adim(e), ["kutu", e.ad]] : [adim(e)]);
  let a, b; try { a = await p.yur(ad); b = await p.yur(ikiz); } catch (e) { out.push({ i, ad, hata: e.message.slice(0, 200) }); continue; }
  const sade = s => [s[0], Object.fromEntries(Object.entries(s[1]).filter(([k]) => ikiz.some(x => x[1] === k)))];
  out.push({ i, ad, son: sade(a.son), fat: a.fat, soz: a.soz, ikiz: b.son, ikizFat: b.fat, ikizAd: ikiz });
}
writeFileSync(new URL(`./r2-${kar}-${tohum}-${agac.split("/").pop()}.json`, import.meta.url), JSON.stringify(out));
await p.go.mutabakat("son"); console.log(out.length, "dizi; mutabakat tamam"); p.kapat(); process.exit(0);
