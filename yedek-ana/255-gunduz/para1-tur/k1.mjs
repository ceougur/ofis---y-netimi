// küçük hücreler: ikiz ↔ devirli (düzeltilmiş kod). Kullanım: AGAC=<ağaç> node k1.mjs
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const ik = await al("test/fixtures/ikiz-255-ortak.mjs");
const { alis, borcKarti, borcYaz, cek, elleKart, fatura, faturaya, iade, kart, karttan, odeme, parcaliFatura, tahsilat, taksite, taksitliFatura, kos, ozet, sorgu } = ik;
const H = {
  A1: [elleKart("02.12", 600, [["10.02", 200], ["10.03", 200]]), tahsilat("05.12", 200), karttan("23.12", 0, 200), taksite("12.02", 0, 2, 50)],
  A2: [elleKart("02.12", 600, [["10.02", 200], ["10.03", 200]]), karttan("23.12", 0, 200), taksite("12.02", 0, 2, 50)],
  A3: [fatura("24.11", 300, "20.12"), elleKart("02.12", 600, [["10.02", 200], ["10.03", 200]]), tahsilat("05.12", 200), karttan("23.12", 0, 200), taksite("12.02", 0, 2, 50)],
  A4: [fatura("24.11", 300, "20.12"), elleKart("02.12", 600, [["10.02", 200], ["10.03", 200]]), tahsilat("05.12", 400), karttan("23.12", 0, 200), taksite("12.02", 0, 2, 50)],
  A5: [fatura("24.11", 300, "20.12"), kart("02.12", 2, 200, "10.02"), tahsilat("05.12", 200), karttan("23.12", 0, 200), taksite("12.02", 0, 2, 50)],
  A6: [fatura("24.11", 300, "20.12"), kart("02.12", 3, 200, "10.01"), tahsilat("05.12", 500), karttan("23.12", 0, 200), taksite("12.02", 0, 3, 50)],
  C1: [fatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), faturaya("13.12", 0, 100), karttan("19.12", 0, 50), iade("11.01", 0, 200), odeme("13.01", 50)],
  C2: [fatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), faturaya("13.12", 0, 100), karttan("19.12", 0, 50), iade("11.01", 0, 200)],
  C3: [fatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), iade("11.01", 0, 200)],
  C4: [parcaliFatura("11.11", 300, "10.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), iade("11.01", 0, 100)],
  C5: [parcaliFatura("11.11", 300, "10.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), karttan("19.12", 0, 100), iade("11.01", 0, 100)],
  C6: [parcaliFatura("11.11", 300, "10.12"), fatura("20.11", 200, "20.12"), borcKarti("03.12", "03.12", 300, 3, "10.01"), iade("11.01", 0, 200)],
  C7: [fatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), faturaya("13.12", 0, 100), iade("11.01", 0, 200)],
  C8: [fatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), faturaya("13.12", 0, 200), iade("11.01", 0, 200)],
};
const yalniz = (process.env.YALNIZ || "").split(",").filter(Boolean);
const hucreler = Object.fromEntries(Object.entries(H).filter(([no]) => !yalniz.length || yalniz.includes(no)).map(([no, adim]) => [no, { adim }]));
const oku = async devirli => kos({ devirli, hucreler, raporlu: false, sonra: async ({ dosya }) => (devirli ? sorgu(dosya, "SELECT account_id AS id, substr(data, 1, instr(data, '|') - 1) AS bas FROM devir_history") : null) });
const [i, d] = [await oku(false), await oku(true)];
const yaz = r => `${r.bakiye / 100} | ${ozet(r)} | AF ${r.acikFaturalar.map(a => `${a.no.slice(-2)}:${a.kalan / 100}`).join(",")} | kendi ${r.kartlar.map(k => k.kendi.map(x => x / 100).join()).join(" / ")}`;
for (const no of Object.keys(hucreler)) for (const gun of ["2027-01-20", "2027-02-20"]) { const [x, y] = [yaz(i[gun][no]), yaz(d[gun][no])]; console.log(no, gun.slice(5), x === y ? `aynı  ${x}` : `AYRI ikiz ${x}\n            devirli ${y}`); }
if (process.env.BAS) console.log(d.ek.map(r => r.bas.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, m => m.slice(0, 4))).join("\n"));
process.exit(0);
