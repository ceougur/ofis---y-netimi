// Rastgele: 2.5.7'de kurulmuş müşteriler (1-3 iş, her işin kartı ya da açık), güncellemeden önce iade / düzeltme / ödeme / iptal. ESKI, ONCEKI, YENI'de her gün.
// argümanlar: tohum adet [sonra=1: güncellemeden sonra iki ek işlem de her ağaçta]
import { A, ac, klasor, kopya, sil, izOku, gecikmis, yurut } from "./ortak.mjs";
let t = Number(process.argv[2] || 1); const adet = Number(process.argv[3] || 80); const sonra = process.argv[4] === "1";
const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const sec = l => l[Math.floor(r() * l.length)];
const gunEkle = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const VADE = ["2026-10-02", "2026-11-09", "2026-11-20", "2026-12-15", "2027-01-08"];
const S = {}, POST = {};
function islem(nf, nk, T, kt) {
  const x = r(), f = Math.floor(r() * nf), k = nk ? Math.floor(r() * nk) : 0;
  if (x < 0.34) { const tt = Math.max(50, Math.round(T[f] * sec([0.25, 0.5, 1]) / 50) * 50); return [`iade f${f} ${tt}`, A.iade(f, tt)]; }
  if (x < 0.46) { const y = T[f] + sec([-100, -50, 100]); if (y > 0) return [`tutar f${f} ${T[f]}→${y}`, A.tutar(f, y), () => { T[f] = y; }]; }
  if (x < 0.53 && nk) return [`kartTutar k${k} ${kt[k] - 50}`, A.kartTutar(k, kt[k] - 50)];
  if (x < 0.62) return [`iptal f${f}`, A.iptal(f)];
  if (x < 0.66 && nk) return [`kart sil k${k}`, A.kartSil(k)];
  if (x < 0.72 && nk) return [`kapat k${k}`, A.kartKapat(k)];
  if (x < 0.80 && nk) { return [`karttan k${k}`, A.karttan(k, 1, 50 * (1 + Math.floor(r() * 4)))]; }
  const tt = sec([100, 200, 300, 450]); return [`öde ${tt}`, A.ode(tt)];
}
for (let i = 0; i < adet; i += 1) {
  const ad = `M${i}`, adim = [], soz = [];
  const nf = 2 + Math.floor(r() * 2); const T = [], kt = []; let nk = 0;
  const tutarlar = [100, 300, 600, 900, 1200].sort(() => r() - 0.5).slice(0, nf);
  let gun = "2026-09-01";
  for (let j = 0; j < nf; j += 1) {
    T.push(tutarlar[j]); const v = j === 0 ? "2026-10-02" : sec(VADE.slice(1));
    adim.push([gun, A.fatura(T[j], v)]); soz.push(`f${j}=${T[j]}@${v.slice(5)}`);
    gun = gunEkle(gun, 3);
  }
  for (let j = 0; j < nf; j += 1) if (r() < (j === 0 ? 0.35 : 0.8)) {
    const KT = r() < 0.25 ? (r() < 0.5 && j > 0 ? T[j] + T[j - 1] : T[j] + sec([-60, 60])) : T[j]; const c = sec([2, 4]), p = KT / c, ilk = sec(["2026-11-05", "2026-11-11", "2026-12-11"]); const ay = m => { const d = new Date(Date.parse(ilk)); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
    adim.push([gun, A.kart(Array.from({ length: c }, (_, m) => [ay(m), p]))]); kt.push(KT); nk += 1; soz.push(`k${nk - 1}=f${j} ${KT}:${c}x${p}@${ilk.slice(5)}`); gun = gunEkle(gun, 1);
  }
  gun = "2026-10-05"; const m = 1 + Math.floor(r() * 2);
  for (let j = 0; j < m; j += 1) { const [s, is, son] = islem(nf, nk, T, kt); adim.push([gun, is]); soz.push(s); son?.(); gun = gunEkle(gun, 4); }
  S[ad] = { adim, soz };
  if (sonra) { const a = islem(nf, nk, T, kt), b = islem(nf, nk, T, kt); a[2]?.(); POST[ad] = [["2026-10-26", a[1]], ["2026-10-28", b[1]]]; soz.push("|| SONRA", a[0], b[0]); }
}
const GUN = ["2026-10-29", "2026-11-06", "2026-11-15", "2026-11-25", "2026-12-13", "2026-12-20", "2027-01-20"];
const yer = klasor(); const hepsi = {}; const olaylar = []; let n = 0;
const D0 = await ac("ESKI", yer, "2026-08-31");
for (const [ad, { adim }] of Object.entries(S)) { hepsi[ad] = { C: await D0.cari(ad), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) olaylar.push({ gun, is, ad, n: n += 1 }); }
await yurut(D0, olaylar, hepsi); await D0.close();
const sonuc = {}, hata2 = {};
for (const agac of ["ESKI", "ONCEKI", "YENI"]) {
  const y = kopya(yer); const D = await ac(agac, y, "2026-10-25"); await D.oku("accounts"); const iz = izOku(D);
  const H = structuredClone(Object.fromEntries(Object.entries(hepsi)));
  if (sonra) { const ol = []; let nn = 0; for (const [ad, l] of Object.entries(POST)) for (const [gun, is] of l) ol.push({ gun, is, ad, n: nn += 1 }); await yurut(D, ol, H); }
  for (const gun of GUN) { D.gun(gun); for (const [ad, o] of Object.entries(H)) ((sonuc[ad] ||= {})[agac] ||= []).push(await gecikmis(D, o.C)); }
  for (const [ad, o] of Object.entries(hepsi)) { (sonuc[ad].iz ||= {})[agac] = o.k.map(id => { const v = iz[id]; return v === null || v === undefined ? "-" : v === "" ? "boş" : v === "AYNI" ? "AYNI" : `f${o.f.indexOf(v)}`; }); (hata2[ad] ||= {})[agac] = H[ad].hata || ""; }
  const mut = await D.oku("ledger/integrity"); if (!mut.ok) console.log(`!! ${agac} mutabakat bozuk`, JSON.stringify(mut.checks.filter(c => c.ok === false)).slice(0, 500));
  await D.close(); sil(y);
}
sil(yer);
let red = 0, fark = 0, ayni = 0;
for (const [ad, x] of Object.entries(sonuc)) {
  if (hepsi[ad].hata) { red += 1; if (process.env.RED) console.log("red", hepsi[ad].hata); continue; }
  const h = hata2[ad]; if (h.ESKI || h.YENI || h.ONCEKI) { if (!!h.ESKI !== !!h.YENI || !!h.ONCEKI !== !!h.YENI) console.log(`RET FARKI ${ad} ${S[ad].soz.join(", ")} :: E ${h.ESKI} | Ö ${h.ONCEKI} | Y ${h.YENI}`); else red += 1; continue; }
  const g = a => x[a].map(v => v[1]).join(" "), b = a => x[a].map(v => v[0]).join("/");
  if (g("ESKI") === g("YENI") && b("ESKI") === b("YENI")) { ayni += 1; if (g("ONCEKI") === g("YENI")) continue; if (!process.env.HEP) continue; }
  const izY = x.iz.YENI, karma = izY.some(v => v.startsWith("f")) && izY.includes("boş");
  const dokun = S[ad].soz.some(s => /^(iade|tutar|kartTutar)/.test(s));
  fark += 1;
  console.log(`${karma ? "KARMA " : ""}${dokun ? "DOKUNULMUŞ " : ""}${g("ONCEKI") !== g("YENI") ? "Ö≠Y " : ""}${b("ESKI") !== b("YENI") ? "BAKİYE! " : ""}${ad} ${S[ad].soz.join(", ")}\n     bakiye ${x.YENI.at(-1)[0]} E ${g("ESKI")} | Ö ${g("ONCEKI")} | Y ${g("YENI")} | iz Ö ${x.iz.ONCEKI} Y ${izY}`);
}
console.log({ adet, red, ayni, fark });
