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
  const px = r(), pf = ik && r() < 0.5 ? 2 : 1; let post;
  if (px < 0.2) { const p = sec([100, 300, 500]); post = [`öde ${p}`, A.ode(p)]; } else if (px < 0.45) { const m = sec([50, 100]); post = [`iş${pf} iade ${m}`, A.iade(pf, m)]; } else if (px < 0.6) post = ['ilk iade silinir', A.iadeSil(0)]; else if (px < 0.75) post = [`iş${pf} tutar 250`, A.tutar(pf, 250)]; else if (px < 0.85) post = ['k0 dağıt', A.dagit(0, 2, '2026-11-18')]; else if (px < 0.93) post = ['k0 sil', A.kartSil(0)]; else post = ['yeni iş 500 + kart', async (D, o, g) => { await A.fatura(500, '2026-11-28')(D, o, g); await A.kart([['2026-11-12', 250], ['2026-12-12', 250]])(D, o, g); }];
  S[`M${i}`] = { adim, soz, post, sinif: `${ik ? "iki kart" : "tek kart"} ${sinif}` };
}
const GUN = ["2026-10-26", "2026-11-06", "2026-11-15", "2026-11-25", "2026-12-08", "2026-12-20", "2027-01-20"];
const yer = klasor(); const hepsi = {}; const olaylar = []; let n = 0;
const D0 = await ac("ESKI", yer, "2026-08-31");
for (const [ad, { adim }] of Object.entries(S)) { hepsi[ad] = { C: await D0.cari(ad), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) olaylar.push({ gun, is, ad, n: n += 1 }); }
await yurut(D0, olaylar, hepsi); await D0.close();
const sonuc = {}, sonra = {}, h2 = {};
for (const agac of ["ESKI", "ONCEKI", "YENI"]) {
  const y = kopya(yer); const D = await ac(agac, y, GUN[0]); await D.oku("accounts"); const iz = izOku(D);
  for (const gun of GUN) { D.gun(gun); for (const [ad, o] of Object.entries(hepsi)) ((sonuc[ad] ||= {})[agac] ||= []).push(await gecikmis(D, o.C)); }
  for (const [ad, o] of Object.entries(hepsi)) (sonuc[ad].iz ||= {})[agac] = o.k.map(id => { const v = iz[id]; return v == null ? "-" : v === "" ? "boş" : v === "AYNI" ? "AYNI" : `f${o.f.indexOf(v)}`; });
  await D.close(); sil(y);
  const y2 = kopya(yer); const E = await ac(agac, y2, "2026-10-24"); await E.oku("accounts"); const H = structuredClone(hepsi); const ol = []; let nn = 0;
  for (const [ad, x] of Object.entries(S)) ol.push({ gun: "2026-10-25", is: x.post[1], ad, n: nn += 1 });
  await yurut(E, ol, H);
  for (const gun of GUN) { E.gun(gun); for (const [ad, o] of Object.entries(H)) ((sonra[ad] ||= {})[agac] ||= []).push(await gecikmis(E, o.C)); }
  for (const ad of Object.keys(H)) (h2[ad] ||= {})[agac] = H[ad].hata || "";
  const mut = await E.oku("ledger/integrity"); if (!mut.ok) console.log("!! mutabakat", agac, JSON.stringify(mut.checks.filter(c => c.ok === false)).slice(0, 400));
  await E.close(); sil(y2);
}
sil(yer);
let esit = 0, red = 0, once = 0, fark = 0;
for (const [ad, x] of Object.entries(sonuc)) {
  if (hepsi[ad].hata) { red += 1; continue; }
  const g = (o, a) => o[a].map(v => v.join(":")).join(" "), q = (o, a) => o[a].map(v => v[1]).join(" ");
  if (g(x, "ESKI") !== g(x, "YENI")) { once += 1; continue; }
  const h = h2[ad], p = sonra[ad];
  if (h.ESKI || h.YENI) { if (!!h.ESKI !== !!h.YENI || !!h.YENI !== !!h.ONCEKI) console.log(`RET ${S[ad].soz.join(", ")} || ${S[ad].post[0]} :: E ${h.ESKI} Ö ${h.ONCEKI} Y ${h.YENI}`); else red += 1; continue; }
  if (g(p, "ESKI") === g(p, "YENI")) { esit += 1; continue; }
  fark += 1;
  console.log(`${S[ad].soz.join(", ")} || SONRA ${S[ad].post[0]} | bakiye ${p.ESKI.at(-1)[0]}/${p.YENI.at(-1)[0]} E ${q(p, "ESKI")} | Ö ${q(p, "ONCEKI")} | Y ${q(p, "YENI")} | iz ${x.iz.YENI}`);
}
console.log({ esit, red, once, fark });
