// Odaklı: her kartın tutarı kendi faturasına eşit; güncellemeden önce YALNIZ kartlı bir faturadan iade / düşürme (S-258-140 sınıfı) + bazen ödeme. Karar: YENİ = ESKI her gün.
import { A, ac, klasor, kopya, sil, izOku, gecikmis, yurut } from "./ortak.mjs";
let t = Number(process.argv[2] || 1); const adet = Number(process.argv[3] || 80);
const r = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
const sec = l => l[Math.floor(r() * l.length)];
const S = {};
for (let i = 0; i < adet; i += 1) {
  const eski = sec([100, 300, 600, 1200, 1500]), a = sec([300, 600, 900, 1200]), b = sec([300, 600, 900, 1200].filter(x => x !== a));
  const ik = r() < 0.75, va = sec(["2026-11-20", "2026-12-15"]), vb = sec(["2026-11-09", "2026-11-25", "2027-01-08"]);
  const ka = A.kart([["2026-11-05", a / 3], ["2026-12-05", a / 3], ["2027-01-05", a / 3]]), kb = A.kart([["2026-11-11", b / 2], ["2026-12-11", b / 2]]);
  const adim = [["2026-09-01", A.fatura(eski, "2026-10-02")], ["2026-09-10", A.fatura(a, va)]], soz = [`eski ${eski}`, `iş1 ${a}@${va.slice(5)} kart 3x${a / 3}`];
  const ayri = r() < 0.5;
  if (ik && !ayri) { adim.push(["2026-09-12", A.fatura(b, vb)], ["2026-09-13", ka], ["2026-09-14", kb]); } else { adim.push(["2026-09-11", ka]); if (ik) adim.push(["2026-09-12", A.fatura(b, vb)], ["2026-09-14", kb]); }
  if (ik) soz.push(`iş2 ${b}@${vb.slice(5)} kart 2x${b / 2} ${ayri ? "1.karttan sonra" : "1.karttan önce"}`);
  if (r() < 0.25) { const p = sec([100, 300]); adim.push(["2026-10-05", A.ode(p)]); soz.push(`öde ${p}`); }
  const h = ik && r() < 0.5 ? 2 : 1, T = h === 1 ? a : b, x = r();
  let sinif;
  if (x < 0.4) { const m = T / 3 >= 1 ? 10 * Math.round(T / 30) : 0; adim.push(["2026-10-20", A.iade(h, m)]); soz.push(`iş${h} iade ${m}`); sinif = "kısmi iade"; }
  else if (x < 0.6) { adim.push(["2026-10-20", A.iade(h, T)]); soz.push(`iş${h} TAM iade`); sinif = "tam iade"; }
  else { const y = T - 10 * Math.round(T / 40); adim.push(["2026-10-20", A.tutar(h, y)]); soz.push(`iş${h} ${T}→${y}`); sinif = "düşürme"; }
  S[`M${i}`] = { adim, soz, sinif: `${ik ? "iki kart" : "tek kart"} ${sinif}` };
}
const GUN = ["2026-10-26", "2026-11-06", "2026-11-15", "2026-11-25", "2026-12-08", "2026-12-20", "2027-01-20"];
const yer = klasor(); const hepsi = {}; const olaylar = []; let n = 0;
const D0 = await ac("ESKI", yer, "2026-08-31");
for (const [ad, { adim }] of Object.entries(S)) { hepsi[ad] = { C: await D0.cari(ad), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) olaylar.push({ gun, is, ad, n: n += 1 }); }
await yurut(D0, olaylar, hepsi); await D0.close();
const sonuc = {};
for (const agac of ["ESKI", "ONCEKI", "YENI"]) {
  const y = kopya(yer); const D = await ac(agac, y, GUN[0]); await D.oku("accounts"); const iz = izOku(D);
  for (const gun of GUN) { D.gun(gun); for (const [ad, o] of Object.entries(hepsi)) ((sonuc[ad] ||= {})[agac] ||= []).push(await gecikmis(D, o.C)); }
  for (const [ad, o] of Object.entries(hepsi)) (sonuc[ad].iz ||= {})[agac] = o.k.map(id => { const v = iz[id]; return v == null ? "-" : v === "" ? "boş" : v === "AYNI" ? "AYNI" : `f${o.f.indexOf(v)}`; });
  await D.close(); sil(y);
}
sil(yer);
const say = {};
for (const [ad, x] of Object.entries(sonuc)) {
  const c = (say[S[ad].sinif] ||= { toplam: 0, hata: 0, "E=Y": 0, "E≠Y": 0, "Ö=E idi, Y≠E": 0 }); c.toplam += 1;
  if (hepsi[ad].hata) { c.hata += 1; continue; }
  const g = a => x[a].map(v => v.join(":")).join(" "), q = a => x[a].map(v => v[1]).join(" ");
  if (g("ESKI") === g("YENI")) { c["E=Y"] += 1; continue; }
  c["E≠Y"] += 1; if (g("ESKI") === g("ONCEKI")) c["Ö=E idi, Y≠E"] += 1;
  const fazla = Math.max(...x.YENI.map((v, j) => v[1] - x.ESKI[j][1]));
  console.log(`[${S[ad].sinif}] ${S[ad].soz.join(", ")} | fazla ${fazla} | bakiye ${x.YENI.at(-1)[0]} E ${q("ESKI")} | Ö ${q("ONCEKI")} | Y ${q("YENI")} | iz ${x.iz.YENI}`);
}
console.log(say);
