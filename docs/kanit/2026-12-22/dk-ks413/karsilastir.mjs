// Üç kodun çıktısını adım adım karşılaştırır: node karsilastir.mjs <ad>  (cikti/<ad>-{aday,v252,taban}[-TZ].txt)
import { readFileSync } from "node:fs";
const [ad, ek = ""] = process.argv.slice(2);
const oku = k => { const m = new Map(); let s = ""; for (const l of readFileSync(new URL(`./cikti/${ad}-${k}${ek}.txt`, import.meta.url), "utf8").split(/\r?\n/)) { if (!l.startsWith("{")) continue; const j = JSON.parse(l); if (j.senaryo) { s = j.senaryo; continue; } let key = `${s} » ${j.adim}`; while (m.has(key)) key += "'"; m.set(key, j); } return m; };
const A = oku("aday"), V = oku("v252"), T = oku("taban");
const duz = (o, on = "", out = {}) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) duz(v, on ? `${on}.${k}` : k, out); else out[on] = o; return out; };
let fark = 0;
console.log(`adım: aday ${A.size} · v2.5.2 ${V.size} · taban ${T.size}`);
for (const [key, a] of A) {
  const v = V.get(key), t = T.get(key);
  if (a.hata || v?.hata || t?.hata) console.log(`HATA ${key}\n   aday ${a.hata?.slice(0,300)}\n   v252 ${v?.hata?.slice(0,300)}\n   taban ${t?.hata?.slice(0,300)}`);
  const da = duz({ islem: a.islem, ...a.durum }), dv = duz({ islem: v?.islem, ...v?.durum }), dt = duz({ islem: t?.islem, ...t?.durum });
  const rows = [];
  for (const k of new Set([...Object.keys(da), ...Object.keys(dv), ...Object.keys(dt)])) if (da[k] !== dv[k] || da[k] !== dt[k]) rows.push(`   ${da[k] !== dv[k] ? "V≠" : "  "}${da[k] !== dt[k] ? "T≠" : "  "} ${k}: aday ${JSON.stringify(da[k])} · v252 ${JSON.stringify(dv[k])} · taban ${JSON.stringify(dt[k])}`);
  const vf = rows.filter(r => r.includes("V≠")).length; fark += vf;
  console.log(`${key} — v2.5.2 farkı ${vf}, taban farkı ${rows.filter(r => r.includes("T≠")).length} · bakiye ${a.durum?.bakiye} gecikmiş ${a.durum?.gecikmis} kart ${JSON.stringify(Object.fromEntries(Object.entries(a.durum?.kart || {}).map(([k, x]) => [k, `${x.toplam}/${x.odenen}/${x.kalan}`])))}`);
  for (const r of rows) console.log(r.slice(0, 420));
}
console.log(`TOPLAM v2.5.2 farkı ${fark}`);
