// Odaklı: her kartın tutarı kendi faturasına eşit; güncellemeden önce YALNIZ kartlı bir faturadan iade / düşürme (S-258-140 sınıfı) + bazen ödeme. Karar: YENİ = ESKI her gün.
import { A, ac, klasor, kopya, sil, izOku, gecikmis, yurut } from "./ortak.mjs";
const S = {};
const iki = [["2026-09-01", A.fatura(600, "2026-10-02")], ["2026-09-10", A.fatura(900, "2026-12-15")], ["2026-09-11", A.kart([["2026-11-05", 300], ["2026-12-05", 300], ["2027-01-05", 300]])], ["2026-09-12", A.fatura(300, "2027-01-08")], ["2026-09-14", A.kart([["2026-11-11", 150], ["2026-12-11", 150]])]];
const ekle = (ad, once, post) => { S[ad] = { adim: [...iki, ...once], soz: [ad], post, sinif: "x" }; };
ekle("iş2 iade 80, kart2 silinmiş; sonra geri yüklenir", [["2026-10-20", A.iade(2, 80)], ["2026-10-21", A.kartSil(1)]], ["kart2 geri", A.kartGeri(1)]);
ekle("iş1 iade 300, kart1 silinmiş; sonra geri yüklenir", [["2026-10-20", A.iade(1, 300)], ["2026-10-21", A.kartSil(0)]], ["kart1 geri", A.kartGeri(0)]);
ekle("kart2 silinmiş (iade yok); sonra geri yüklenir", [["2026-10-21", A.kartSil(1)]], ["kart2 geri", A.kartGeri(1)]);
ekle("iş2 iade 80; sonra iade silinir", [["2026-10-20", A.iade(2, 80)]], ["iade sil", A.iadeSil(0)]);
ekle("iş2 iade 80; sonra iş1 iade 100", [["2026-10-20", A.iade(2, 80)]], ["iş1 iade 100", A.iade(1, 100)]);
ekle("iş2 iade 80; sonra iş1 1000", [["2026-10-20", A.iade(2, 80)]], ["iş1 1000", A.tutar(1, 1000)]);
ekle("iş2 iade 80; sonra öde 300", [["2026-10-20", A.iade(2, 80)]], ["öde 300", A.ode(300)]);
ekle("iş2 iade 80; sonra kart2 silinir", [["2026-10-20", A.iade(2, 80)]], ["kart2 sil", A.kartSil(1)]);
ekle("iş2 iade 80; sonra iş2 iptal edilir (önce iade)", [["2026-10-20", A.iade(2, 80)]], ["öde iş1 500", A.odeF(500, 1)]);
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
  const onceFark = g(x, "ESKI") !== g(x, "YENI"); if (onceFark) { once += 1; console.log(`(güncelleme günü farklı) ${ad}: E ${q(x, "ESKI")} | Ö ${q(x, "ONCEKI")} | Y ${q(x, "YENI")} iz ${x.iz.YENI}`); }
  const h = h2[ad], p = sonra[ad];
  if (h.ESKI || h.YENI) { if (!!h.ESKI !== !!h.YENI || !!h.YENI !== !!h.ONCEKI) console.log(`RET ${S[ad].soz.join(", ")} || ${S[ad].post[0]} :: E ${h.ESKI} Ö ${h.ONCEKI} Y ${h.YENI}`); else red += 1; continue; }
  if (g(p, "ESKI") === g(p, "YENI")) { esit += 1; console.log('  aynı: ' + S[ad].soz[0]); continue; }
  fark += 1;
  console.log(`${S[ad].soz.join(", ")} || SONRA ${S[ad].post[0]} | bakiye ${p.ESKI.at(-1)[0]}/${p.YENI.at(-1)[0]} E ${q(p, "ESKI")} | Ö ${q(p, "ONCEKI")} | Y ${q(p, "YENI")} | iz ${x.iz.YENI}`);
}
console.log({ esit, red, once, fark });
