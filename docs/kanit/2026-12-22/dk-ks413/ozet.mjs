// Fark özeti: gösterim sınıfı (Tahsil Edilen → İade ile Kapanan; toplamı eşit), işlem geçmişi satır sayısı ve yalnız yeni alan (collectLeft…) ayrılır; KALAN farklar yazılır.
import { readFileSync } from "node:fs";
const ad = process.argv[2], ek = process.argv[3] || "", ref = process.argv[4] || "v252";
const oku = k => { const m = new Map(); let s = ""; for (const l of readFileSync(new URL(`./cikti/${ad}-${k}${ek}.txt`, import.meta.url), "utf8").split(/\r?\n/)) { if (!l.startsWith("{")) continue; const j = JSON.parse(l.replace(/user-[0-9a-f-]{30,}/g, "user")); if (j.senaryo) { s = j.senaryo; continue; } let key = `${s} » ${j.adim}`; while (m.has(key)) key += "'"; m.set(key, j); } return m; };
const A = oku("aday"), V = oku(ref);
const duz = (o, on = "", out = {}) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) duz(v, on ? `${on}.${k}` : k, out); else out[on] = o; return out; };
const k2 = x => Math.round((Number(x) || 0) * 100);
let n = 0;
for (const [key, a] of A) {
  const v = V.get(key); if (!v) { console.log("YOK", key); continue; }
  if (a.hata || v.hata) { console.log("HATA", key, a.hata?.slice(0, 200), "|", v.hata?.slice(0, 200)); continue; }
  // gösterim sınıfı: odenen + iadeIle eşitse aynı say
  const esitle = d => { for (const p of Object.values(d.kart || {})) { p.odenen = (k2(p.odenen) + k2(p.iadeIle)) / 100; p.iadeIle = 0; p.liste[1] = 0; p.taksit = p.taksit.map(t => { const [vade, r] = t.split(":"); const q = r.split("/"); return `${vade}:${q[0]}/${q[2]}/${q[3]}`; }); } for (const c of d.cariKart || []) c[3] = 0; if (d.rapor) delete d.rapor["islem-gecmisi"]; delete d.mobil?.plans?.at; return d; };
  const da = duz({ islem: a.islem, ...esitle(a.durum) }), dv = duz({ islem: v.islem, ...esitle(v.durum) });
  const rows = [];
  for (const k of new Set([...Object.keys(da), ...Object.keys(dv)])) { if (da[k] === dv[k]) continue; if (dv[k] === undefined && /^mobil/.test(k)) continue; if (/^mobil.*\.(paid|returned|ownPaid|updatedBy|text|sub|rowVersion|returnClosed)$/.test(k)) continue; rows.push(`   ${k}: aday ${JSON.stringify(da[k])} · ${ref} ${JSON.stringify(dv[k])}`); }
  if (rows.length) { n += 1; console.log(`${key} · bakiye ${a.durum.bakiye} / ${v.durum.bakiye}`); for (const r of rows) console.log(r.slice(0, 330)); }
}
console.log(`${ad}: adım ${A.size} · açıklanacak farkı olan adım ${n}`);
