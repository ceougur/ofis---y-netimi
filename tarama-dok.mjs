// Rastgele tarama: ADET müşteri (1–3 kart, 0–2 açık fatura, bağsız / bağlı / karttan ödemeler kartlardan önce / arada / sonra, Borç Yaz, şüpheli, Ocak kayıtları, karşı yön alış) — devirli ↔ devirsiz ikiz.
// Kullanım: TOHUM=1 ADET=300 SONUC=<json> kos.sh ikikart tarama-ikikart.mjs; iki ağacın sonucu karsilastir.py ile okunur.
import { writeFileSync } from "node:fs"; import { kos, taksitli } from "./ortak-ik.mjs";
let t = (Number(process.env.TOHUM || 1) * 2654435761) >>> 0; const r = () => { t = (t + 0x6D2B79F5) >>> 0; let x = t; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const tam = (a, b) => a + Math.floor(r() * (b - a + 1)), sec = L => L[tam(0, L.length - 1)], ek = (gun, n) => new Date(Date.parse(`${gun}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10), gun = (a, b) => ek(a, tam(0, Math.round((Date.parse(b) - Date.parse(a)) / 86400000)));
const KUME = {}, SINIF = {}, ADET = Number(process.env.ADET || 300);
for (let i = 1; i <= ADET; i++) {
  const no = `R${String(i).padStart(4, "0")}`, adim = [], say = { kart: tam(1, 3), acik: tam(0, 2) }, et = new Set();
  for (let k = 0; k < say.kart; k++) { const g = gun("2026-11-05", "2026-12-28"), n = tam(1, 5), fiyat = sec([100, 150, 210, 300]), ilk = gun(ek(g, 5), "2027-03-10"), ad = `k${k}`, elle = r() < 0.4; adim.push([g, async (d, o) => { if (elle) o[ad] = { kart: await d.kart(o.C, g, n * fiyat, n, ilk, { coversBalance: false }) }; else o[ad] = await d.fatura(o.C, g, n, fiyat, taksitli(n, ilk)); }]); if (!elle && r() < 0.15) { const ig = gun("2027-01-02", "2027-01-15"); et.add("iade"); adim.push([ig, (d, o) => d.iade({ ...o[ad], ...(d.devirli && ig >= "2027-01-05" ? { arsiv: `arsiv:2026:${o[ad].id}` } : {}) }, ig, 1)]); } }
  for (let k = 0; k < say.acik; k++) { const g = gun("2026-11-05", "2026-12-28"), n = tam(1, 3), fiyat = sec([120, 250, 310]), vade = gun(g, "2027-03-10"), ad = `x${k}`; adim.push([g, async (d, o) => { o[ad] = await d.fatura(o.C, g, n, fiyat, { vade }); }]); if (r() < 0.3) { const og = gun(g, "2026-12-30"); et.add("bağlı"); adim.push([og, (d, o) => d.kayit(o.C, "in", 50, og, { invoiceId: o[ad].id })]); } }
  for (let k = tam(0, 3); k > 0; k--) { const g = gun("2026-11-06", "2026-12-30"), m = 50 * tam(1, 16); adim.push([g, (d, o) => d.kayit(o.C, "in", m, g)]); }
  if (r() < 0.2) { const g = gun("2026-11-06", "2026-12-28"), m = 10 * tam(5, 40); et.add("borç yaz"); adim.push([g, (d, o) => d.kayit(o.C, "debt", m, g)]); }
  if (r() < 0.12) { const m = 50 * tam(1, 8); et.add("şüpheli"); adim.push(["2026-12-30", (d, o) => d.supheli(o.C, m, "2026-12-30")]); }
  if (r() < 0.1) { const g = gun("2026-11-06", "2026-12-28"), m = 10 * tam(5, 60); et.add("karşı"); adim.push([g, (d, o) => d.fatura(o.C, g, 1, m, { kind: "purchase", vade: ek(g, 20) })]); }
  for (let k = tam(0, 2); k > 0; k--) { const g = gun("2027-01-02", "2027-01-18"), m = 50 * tam(1, 8), kk = `k${tam(0, say.kart - 1)}`; if (r() < 0.5) adim.push([g, (d, o) => d.kayit(o.C, "in", m, g)]); else { et.add("karttan"); adim.push([g, async (d, o) => { const x = await d.karttan(o[kk].kart, m, g); if (x.status > 299) throw new Error(`karttan ${x.status} ${JSON.stringify(x.data).slice(0, 160)}`); }]); } }
  KUME[no] = { ad: no, adim }; SINIF[no] = `${say.kart} kart · ${say.acik} açık · ${[...et].sort().join("+") || "düz"}`;
}

for (const no of (process.env.KIM || "R0041 R0205").split(" ")) {
  console.log("==", no, SINIF[no]); const log = [], ad = n => (...a) => { log.push([n, ...a.map(x => (x && typeof x === "object" ? JSON.stringify(x) : x))].join(" ")); return { id: `<${n}>`, status: 200 }; };
  const d = { devirli: false, fatura: ad("fatura"), kart: ad("kart"), kayit: ad("kayit"), iade: ad("iade"), supheli: ad("supheli"), karttan: ad("karttan") }, o = { C: "C" };
  for (const [g, f] of KUME[no].adim.map((x, i) => [x, i]).sort((a, b) => a[0][0].localeCompare(b[0][0]) || a[1] - b[1]).map(x => x[0])) { log.push(`[${g}]`); await f(d, o); }
  console.log(log.join("\n"));
}
process.exit(0);
