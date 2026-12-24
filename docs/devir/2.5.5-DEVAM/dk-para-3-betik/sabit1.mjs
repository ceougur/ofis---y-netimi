// Zor bileşimler (elle seçilmiş). Yenile: 14.01 düzeltmesiz, 26.01 küçük düzeltmeli (yalnız DZ carisi), 26.01 ikinci kez düzeltmesiz.
import { A, yurut, fark, yenile, iste, islemler, oturum } from "./surucu.mjs";
import { writeFileSync } from "node:fs";
const tf = (gun, tutar, n, ilk, ek = {}) => A.fatura(gun, tutar, "", { taksit: n, ilk, ...ek });
export const H = {
  // iki iade, biri iptal
  I1: [tf("10.11", 600, 3, "10.01"), A.karttan("15.12", 0, 2, 200), A.iade("20.12", 0, 100), A.iade("08.01", 0, 100), A.iade("09.01", 0, 50), A.iadeIptal("12.01", 1), A.oneriyle("21.01", 0), A.kayit("28.01", "in", 70)],
  I2: [A.fatura("10.11", 600, "20.12"), A.kayit("15.12", "in", 200), A.iade("03.01", 0, 100), A.iade("08.01", 0, 200), A.iadeIptal("12.01", 0), A.kayit("21.01", "in", 150), A.iadeIptal("28.01", 1)],
  // devirden önce yeni yılda iptal edilmiş/ sonradan iptal edilecek iade: kart büyür
  I3: [tf("10.11", 600, 2, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.oneriyle("20.01", 0), A.karttan("29.01", 0, 0, 50)],
  // iade + kart düzenleme + çek
  C1: [tf("10.11", 900, 3, "10.01"), A.cek("12.12", 300, "15.01", { plan: 0, no: 1 }), A.iade("08.01", 0, 150), A.cekIs("16.01", 0, "bounce"), A.vade("20.01", 0, 3, "25.04"), A.oneriyle("22.01", 0), A.kayit("29.01", "in", 100)],
  C2: [tf("10.11", 600, 3, "10.01"), A.cek("12.12", 300, "15.01"), A.fatura("13.12", 200, "05.01"), A.cekIs("16.01", 0, "collect"), A.iade("20.01", 0, 100), A.karttan("22.01", 0, 3, 50)],
  // iki kart
  K1: [tf("10.11", 600, 3, "10.01"), A.kart("01.12", 3, 100, "05.01"), A.kayit("10.12", "in", 250), A.karttan("15.12", 0, 3, 100), A.iade("09.01", 0, 200), A.karttan("11.01", 1, 0, 100), A.oneriyle("21.01", 0), A.oneriyle("22.01", 1), A.kpSil("29.01", 1)],
  K2: [A.kart("20.11", 3, 200, "10.12"), A.kart("25.11", 2, 300, "20.12"), A.kayit("10.12", "in", 500), A.supheli("20.12", 200), A.karttan("11.01", 0, 3, 100), A.kpDuzenle("20.01", 0, 60, "11.01"), A.supheliCoz("22.01"), A.kayit("23.01", "in", 120)],
  // tamamı ödenmiş taksitli
  O1: [tf("10.11", 300, 3, "10.12"), A.karttan("15.12", 0, 0, 300), A.iade("08.01", 0, 100), A.fatura("12.01", 200, "20.01"), A.kayit("21.01", "in", 50), A.iade("28.01", 0, 50)],
  O2: [tf("10.11", 300, 2, "10.12", { pesin: 100 }), A.karttan("15.12", 0, 0, 200), A.fatura("16.12", 200, "20.12"), A.iade("08.01", 0, 100), A.iadeIptal("20.01", 0), A.kayit("21.01", "in", 80)],
  // alış ve satışı olan cari + iade (netleşme yeni yılda)
  N1: [A.fatura("10.11", 500, "10.12"), A.kayit("20.12", "in", 200), A.iade("20.12", 0, 100), A.fatura("08.01", 150, "20.01", { tur: "purchase" }), A.iade("12.01", 0, 50), A.kayit("20.01", "in", 40), A.mahsup("23.01", 1, 0, 60)],
  N2: { tip: "supplier", adim: [A.fatura("10.11", 500, "10.12", { tur: "purchase" }), A.fatura("20.11", 300, "10.01", { tur: "purchase" }), A.kayit("20.12", "out", 600), A.iade("28.12", 0, 100), A.iade("08.01", 1, 100), A.fatura("12.01", 200, "20.01"), A.kayit("20.01", "out", 40), A.iadeIptal("23.01", 1), A.faturaya("28.01", 1, 30)] },
  N3: { tip: "supplier", adim: [A.fatura("10.11", 400, "10.12", { tur: "purchase", pesin: 100 }), A.kayit("20.12", "out", 500), A.iade("08.01", 0, 100), A.fatura("12.01", 300, "20.01", { tur: "purchase" }), A.faturaya("20.01", 1, 50)] },
  // peşin / fazla ödenmiş
  P1: [A.fatura("10.11", 300, "10.12", { pesin: 100 }), A.kayit("15.12", "in", 400), A.iade("20.12", 0, 100), A.fatura("08.01", 250, "20.01"), A.iade("12.01", 0, 50), A.kayitSil("23.01", 0)],
  P2: [A.fatura("10.11", 300, "10.12", { pesin: 300 }), A.iade("20.12", 0, 100), A.fatura("08.01", 250, "20.01"), A.iade("12.01", 0, 50), A.faturaya("20.01", 1, 60), A.kayitDuzenle("23.01", 0, "in", 90, "20.01")],
  // tahsilat sil / düzenle
  S1: [A.fatura("10.11", 300, "10.12"), A.kart("12.11", 3, 100, "10.12"), A.kayit("15.12", "in", 150), A.kayit("08.01", "in", 200), A.kayitDuzenle("12.01", 1, "in", 120, "08.01"), A.karttan("20.01", 0, 2, 60), A.kayitSil("23.01", 1), A.kpSil("28.01", 0)],
  S2: [A.fatura("10.11", 300, "10.12"), A.fatura("20.11", 200, "20.12"), A.faturaya("10.12", 1, 100), A.kayit("15.12", "in", 250), A.supheli("28.12", 100), A.iade("08.01", 1, 100), A.supheliCoz("12.01"), A.faturaya("20.01", 0, 30), A.kayit("23.01", "out", 40)],
  DZ: [A.kayit("10.12", "debt", 700, { dueDate: "10.01" }), A.kayit("20.12", "in", 100)],
};
const duzelt = (n) => ({ isler: null, n });
const okumalar = ["06.01", "08.01", "09.01", "11.01", "12.01", "13.01", "14.01", "16.01", "20.01", "21.01", "22.01", "23.01", "26.01", "28.01", "29.01", "15.03"];
const yn = {
  "14.01": ({ side, company }) => yenile(side, company),
  "26.01": async ({ side, company, O }) => {
    const a = await yenile(side, company, { isler: async q => { const r = await q.api.put(q.w(`accounts/${O.DZ.C}/entries/${O.DZ.e[0]}`), { kind: "debt", amount: "900", date: "2026-12-10", note: "düz", dueDate: "2027-01-10", method: "cash" }); if (r.status !== 200) throw new Error(`düzeltme ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); } });
    return [a, await yenile(side, company)];
  },
};
const i = process.env.IKIZ_YOK ? null : await yurut({ devirli: false, hucreler: H, okumalar });
const ham = {};
const d = await yurut({ devirli: true, hucreler: H, okumalar, yenileler: yn, ham });
writeFileSync(`/root/destek-ortam/dk-para-3/${process.env.CIKTI || "sabit1"}.json`, JSON.stringify({ i, d }, null, 1));
console.log(JSON.stringify(d.yenile)); console.log(JSON.stringify(i.mutabakat)); console.log(JSON.stringify(d.mutabakat));
for (const no in i.yanit) i.yanit[no].forEach((x, n) => { const y = d.yanit[no][n]; console.log(`${x.replace(/ → .*/, "") === y.replace(/ → .*/, "") && (x === y || (/tamam/.test(x) && /tamam/.test(y))) ? (/tamam/.test(x) ? "" : `AYNI-RET ${no} ${x}`) : `YANIT ${no}: ikiz ${x} | devirli ${y}`}`); });
console.log(fark(i.okuma, d.okuma, { atla: y => y[2] === "DZ" || y[1] === "DZ" || y[1] === "genel" }).join("\n"));
