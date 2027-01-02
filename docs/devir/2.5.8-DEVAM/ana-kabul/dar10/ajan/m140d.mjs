// Güncelleme günü: aynı 2.5.7 dosyası ESKI / ONCEKI / YENI'de açılır; her gün bakiye + Gecikmiş.
import { A, ac, klasor, kopya, sil, izOku, gecikmis, yurut } from "./ortak.mjs";
const iki = [["2026-09-01", A.fatura(300, "2026-10-02")], ["2026-09-10", A.fatura(1200, "2026-11-20")]];
const uc = [["2026-11-11", 400], ["2026-12-11", 400], ["2027-01-11", 400]];
const tek = [...iki, ["2026-09-11", A.kart(uc)]];
// iki kart: 100 eski, 900 (vade 20.11), 600 (vade 09.11)
const ciftF = [["2026-09-01", A.fatura(100, "2026-10-02")], ["2026-09-10", A.fatura(900, "2026-11-20")], ["2026-10-02", A.fatura(600, "2026-11-09")]];
const ciftK = [["2026-10-11", A.kart([["2026-11-05", 300], ["2026-12-05", 300], ["2027-01-05", 300]])], ["2026-10-12", A.kart([["2026-12-11", 300], ["2027-01-11", 300]])]];
const cift = [...ciftF, ...ciftK];
const E300 = ["2026-09-01", A.fatura(300, "2026-10-02")];
const ft = (gun, t, v) => [gun, A.fatura(t, v)];
const k900 = ["2026-10-11", A.kart([["2026-11-05", 300], ["2026-12-05", 300], ["2027-01-05", 300]])];
const k600 = ["2026-10-12", A.kart([["2026-11-11", 300], ["2026-12-11", 300]])];
const iki3 = [E300, ft("2026-09-10", 900, "2026-11-20"), ft("2026-10-02", 600, "2026-11-25"), k900, k600];
const ikiAyri = [E300, ft("2026-09-10", 900, "2026-11-20"), k900, ft("2026-10-12", 600, "2026-11-25"), ["2026-10-13", k600[1]]]; // ikinci iş, birinci kart açıldıktan sonra
const S = {
  "iki3 düz": iki3,
  "iki3 f900→750": [...iki3, ["2026-10-20", A.tutar(1, 750)]],
  "iki3 f900→600": [...iki3, ["2026-10-20", A.tutar(1, 600)]],
  "iki3 f600→450": [...iki3, ["2026-10-20", A.tutar(2, 450)]],
  "iki3 f900→1000 sonra iade f600 150": [...iki3, ["2026-10-20", A.tutar(1, 1000)], ["2026-10-21", A.iade(2, 150)]],
  "iki3 f900→1000": [...iki3, ["2026-10-20", A.tutar(1, 1000)]],
  "iki3 iade f900 300": [...iki3, ["2026-10-20", A.iade(1, 300)]],
  "iki3 iade f600 150": [...iki3, ["2026-10-20", A.iade(2, 150)]],
  "iki3 iki iade": [...iki3, ["2026-10-20", A.iade(1, 150)], ["2026-10-21", A.iade(2, 150)]],
  "iki3 kart900→800": [...iki3, ["2026-10-20", A.kartTutar(0, 800)]],
  "iki3 kart600→500": [...iki3, ["2026-10-20", A.kartTutar(1, 500)]],
  "iki3 eski 300 iade 100": [...iki3, ["2026-10-20", A.iade(0, 100)]],
  "ayrı düz": ikiAyri,
  "ayrı f900→750": [...ikiAyri, ["2026-10-20", A.tutar(1, 750)]],
  "ayrı f900→1000 + iade f600 150": [...ikiAyri, ["2026-10-20", A.tutar(1, 1000)], ["2026-10-21", A.iade(2, 150)]],
  "ayrı iade f900 300": [...ikiAyri, ["2026-10-20", A.iade(1, 300)]],
  "ayrı iade f600 150": [...ikiAyri, ["2026-10-20", A.iade(2, 150)]],
  "ayrı f600→450": [...ikiAyri, ["2026-10-20", A.tutar(2, 450)]],
  "ayrı kart900→800": [...ikiAyri, ["2026-10-20", A.kartTutar(0, 800)]],
  "iki3 peşinatlı 1.kart 700 + iade f600 150": [E300, ft("2026-09-10", 900, "2026-11-20"), ft("2026-10-02", 600, "2026-11-25"), ["2026-10-11", A.kart([["2026-11-05", 350], ["2026-12-05", 350]])], k600, ["2026-10-20", A.iade(2, 150)]],
  "tek ödenmiş kart, fatura düşürülür": [E300, ft("2026-09-10", 1200, "2026-11-20"), ["2026-09-11", A.kart([["2026-11-11", 400], ["2026-12-11", 400], ["2027-01-11", 400]])], ["2026-10-15", A.karttan(0, 1, 400)], ["2026-10-15", A.karttan(0, 2, 400)], ["2026-10-15", A.karttan(0, 3, 400)], ["2026-10-20", A.tutar(1, 900)]],
  "iki3 k600 ödenmiş, f600→450": [...iki3, ["2026-10-15", A.karttan(1, 1, 300)], ["2026-10-15", A.karttan(1, 2, 300)], ["2026-10-20", A.tutar(2, 450)]],
  "ayrı k600 ödenmiş, f600→450": [...ikiAyri, ["2026-10-15", A.karttan(1, 1, 300)], ["2026-10-15", A.karttan(1, 2, 300)], ["2026-10-20", A.tutar(2, 450)]],
  "ayrı k900 ödenmiş, f900→750": [...ikiAyri, ["2026-10-15", A.karttan(0, 1, 300)], ["2026-10-15", A.karttan(0, 2, 300)], ["2026-10-15", A.karttan(0, 3, 300)], ["2026-10-20", A.tutar(1, 750)]],
  "ayrı k900 ödenmiş, iade f900 150": [...ikiAyri, ["2026-10-15", A.karttan(0, 1, 300)], ["2026-10-15", A.karttan(0, 2, 300)], ["2026-10-15", A.karttan(0, 3, 300)], ["2026-10-20", A.iade(1, 150)]],
  "üç kart, iade f600 150": [...ikiAyri, ft("2026-10-14", 400, "2026-11-27"), ["2026-10-15", A.kart([["2026-11-14", 200], ["2026-12-14", 200]])], ["2026-10-20", A.iade(2, 150)]],
  "üç kart, f900→750": [...ikiAyri, ft("2026-10-14", 400, "2026-11-27"), ["2026-10-15", A.kart([["2026-11-14", 200], ["2026-12-14", 200]])], ["2026-10-20", A.tutar(1, 750)]],
  "borç yaz kartı + fatura kartı iade": [E300, ["2026-09-10", A.borc(900, "2026-11-20")], k900, ft("2026-10-12", 600, "2026-11-25"), ["2026-10-13", k600[1]], ["2026-10-20", A.iade(1, 150)]],
};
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
