export const devir = true;
export const okumalar = ["2027-01-20", "2027-02-20"];
const A = [["2026-09-27", "borc", { t: 900, v: "2026-11-04" }], ["2026-10-21", "mevcutKart", { m: "serbest", t: 900, kismi: [60], v: "2026-11-11" }]];
export const hucreler = {
  "kısmen bölünmüş kart, ocakta ikinci kart, karttan 300": [...A, ["2026-12-16", "fatura", { t: 700, v: "2027-02-11" }], ["2027-01-09", "mevcutKart", { m: "hepsi", n: 2, v: "2027-02-08" }], ["2027-01-14", "karttan", { i: 0, t: 300 }]],
  "aynısı, tahsilat yok": [...A, ["2026-12-16", "fatura", { t: 700, v: "2027-02-11" }], ["2027-01-09", "mevcutKart", { m: "hepsi", n: 2, v: "2027-02-08" }]],
  "ikinci kart aralıkta": [...A, ["2026-12-16", "fatura", { t: 700, v: "2027-02-11" }], ["2026-12-20", "mevcutKart", { m: "hepsi", n: 2, v: "2027-02-08" }], ["2027-01-14", "karttan", { i: 0, t: 300 }]],
};
