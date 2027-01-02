// Güncelleme günü: aynı 2.5.7 dosyası ESKI / ONCEKI / YENI'de açılır; her gün bakiye + Gecikmiş.
import { A, ac, klasor, kopya, sil, izOku, gecikmis, yurut } from "./ortak.mjs";
const iki = [["2026-09-01", A.fatura(300, "2026-10-02")], ["2026-09-10", A.fatura(1200, "2026-11-20")]];
const uc = [["2026-11-11", 400], ["2026-12-11", 400], ["2027-01-11", 400]];
const tek = [...iki, ["2026-09-11", A.kart(uc)]];
// iki kart: 100 eski, 900 (vade 20.11), 600 (vade 09.11)
const ciftF = [["2026-09-01", A.fatura(100, "2026-10-02")], ["2026-09-10", A.fatura(900, "2026-11-20")], ["2026-10-02", A.fatura(600, "2026-11-09")]];
const ciftK = [["2026-10-11", A.kart([["2026-11-05", 300], ["2026-12-05", 300], ["2027-01-05", 300]])], ["2026-10-12", A.kart([["2026-12-11", 300], ["2027-01-11", 300]])]];
const cift = [...ciftF, ...ciftK];
const S = {};
for (const [ad, ek] of Object.entries({ "düz": [], "iş2 300→220 (Düzenle)": [["2026-10-20", A.tutar(2, 220)]], "iş2 iade 80": [["2026-10-20", A.iade(2, 80)]], "iş2 TAM iade": [["2026-10-20", A.iade(2, 300)]], "iş1 900→700 (Düzenle)": [["2026-10-20", A.tutar(1, 700)]] }))
  S[`Ayşe ${ad}`] = [["2026-09-01", A.fatura(600, "2026-10-02")], ["2026-09-10", A.fatura(900, "2026-12-15")], ["2026-09-11", A.kart([["2026-11-05", 300], ["2026-12-05", 300], ["2027-01-05", 300]])], ["2026-09-12", A.fatura(300, "2027-01-08")], ["2026-09-14", A.kart([["2026-11-11", 150], ["2026-12-11", 150]])], ...ek];
for (const [ad, ek] of Object.entries({ "düz": [], "iş2 iade 200": [["2026-10-20", A.iade(2, 200)]], "iş1 iade 100": [["2026-10-20", A.iade(1, 100)]] }))
  S[`Mehmet (eski borç = iş1 = 300) ${ad}`] = [["2026-09-01", A.fatura(300, "2026-10-02")], ["2026-09-10", A.fatura(300, "2026-11-20")], ["2026-09-12", A.fatura(600, "2027-01-08")], ["2026-09-13", A.kart([["2026-11-05", 100], ["2026-12-05", 100], ["2027-01-05", 100]])], ["2026-09-14", A.kart([["2026-11-11", 300], ["2026-12-11", 300]])], ...ek];
const GUN = ["2026-10-26", "2026-11-15", "2026-11-25", "2026-12-20", "2027-01-20"];
const yer = klasor();
const hepsi = {};
const D0 = await ac("ESKI", yer, "2026-08-31");
const U = await D0.urun("Mal");
const olaylar = [];
let n = 0;
const suz = process.argv[2] || "";
for (const [ad, adim] of Object.entries(S)) { if (suz && !ad.includes(suz)) continue; hepsi[ad] = { C: await D0.cari(ad), U, f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) olaylar.push({ gun, is, ad, n: n += 1 }); }
await yurut(D0, olaylar, hepsi);
await D0.close();
const sonuc = {};
for (const agac of ["ESKI", "ONCEKI", "YENI"]) {
  const y = kopya(yer);
  const D = await ac(agac, y, GUN[0]);
  const iz = izOku(D);
  for (const gun of GUN) { D.gun(gun); for (const [ad, o] of Object.entries(hepsi)) ((sonuc[ad] ||= {})[agac] ||= []).push(await gecikmis(D, o.C)); }
  for (const [ad, o] of Object.entries(hepsi)) (sonuc[ad].iz ||= {})[agac] = o.k.map(id => { const v = iz[id]; return v === null || v === undefined ? "-" : v === "" ? "boş" : v === "AYNI" ? "AYNI" : o.f.includes(v) ? `f${o.f.indexOf(v)}` : o.s.includes(v) ? "stok" : "?" + String(v).slice(0, 12); });
  await D.close(); sil(y);
}
sil(yer);
for (const [ad, r] of Object.entries(sonuc)) {
  if (hepsi[ad].hata) { console.log(`!! ${ad}: ${hepsi[ad].hata}`); continue; }
  const b = a => r[a].map(x => x[0]).join("/"), g = a => r[a].map(x => x[1]).join(" ");
  const ayni = g("ESKI") === g("YENI") && b("ESKI") === b("YENI");
  console.log(`${ayni ? "  " : "≠ "}${ad} | bakiye ${b("ESKI") === b("YENI") ? r.ESKI.at(-1)[0] : `${b("ESKI")} ≠ ${b("YENI")}`} | E ${g("ESKI")} | Ö ${g("ONCEKI")} | Y ${g("YENI")} | iz Ö ${r.iz.ONCEKI} Y ${r.iz.YENI}`);
}
