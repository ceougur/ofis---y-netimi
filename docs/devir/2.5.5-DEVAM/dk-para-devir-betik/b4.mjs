import { sirket } from "./b3.mjs"; import * as x from "./ortak.mjs";
const { kes, sorgu } = x; const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, faturaya, iade, cek, karsiliksiz, dagit, once, elle, taksitVadesi, supheli, borcYaz } = ik;
const H = {
  P30: [kart("01.12", 2, 300, "10.01"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0)],
  P30B: [kart("01.12", 2, 300, "10.03"), fatura("05.12", 200, "20.03"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0)],
  P30C: [fatura("01.12", 300, "15.01"), kart("02.12", 1, 300, "10.03"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0), tahsilat("20.01", 100)],
  Z2C: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300), taksitVadesi("15.01", 0, 1, "20.04")],
};
for (const [ad, devirli, yen] of [["ikiz", false, false], ["devirli", true, false], ["devirli + boş Yenile", true, true], ["devirli + iki boş Yenile", true, 2]]) await sirket(ad, H, { devirli, sonra: async ({ yenile, oz, s, p, O }) => {
  for (let i = 0; i < Number(yen); i += 1) console.log("Yenile", await yenile());
  for (const g of ["2027-02-20", "2027-03-15"]) { s.gun(g); console.log(g, await oz()); }
  const yas = await p.rapor("alacak-yaslandirma"); console.log("yaş", yas.rows.map(r => r.join("·")).join("\n    ").slice(0, 900));
} });
process.exit(0);
