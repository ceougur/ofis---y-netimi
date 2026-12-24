// m7 / m7c: geçen yıl satış ↔ alış netleşmesi olan caride (a) parası alınmış satışın iadesi satır olarak durur, (b) taksitli faturanın iadesinden artan avans satır değildir.
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { fatura, alis, faturaya, iade, karttan, kos, parcaliFatura, taksitliFatura } = await al("test/fixtures/ikiz-255-ortak.mjs");
const cift = [fatura("01.11", 300, "20.11"), alis("02.11", 300, "25.11")];
const H = {
  A: [...cift, parcaliFatura("10.11", 500, "10.12"), faturaya("20.11", 1, 500), iade("15.12", 1, 200)],
  A2: [...cift, parcaliFatura("10.11", 500, "10.12"), faturaya("20.11", 2, 500), iade("15.12", 2, 200)],
  B: [...cift, taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 600), iade("20.12", 2, 50)],
};
delete H.A;
const af = async (p, o) => { const r = await p.ok("AF", p.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`))); const i = ad => r.headers.indexOf(ad); return r.rows.map(row => `${row[i("Taraf")]} ${row[i("Kalan")]}`).sort(); };
const oku = devirli => kos({ devirli, hucreler: Object.fromEntries(Object.entries(H).map(([no, adim]) => [no, { adim }])), raporlu: false, okumalar: ["2027-01-20"], devirdenSonra: null, sonra: async ({ p, O }) => { const out = {}; for (const no in O) out[no] = [await af(p, O[no]), (await p.ok("cari", p.api.get(p.w(`accounts/${O[no].C}`)))).totals.balance]; return out; } });
const [i, d] = [(await oku(false)).ek, (await oku(true)).ek];
for (const no in H) console.log(no, "ikiz", JSON.stringify(i[no]), "\n   devirli", JSON.stringify(d[no]));
process.exit(0);
