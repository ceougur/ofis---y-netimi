export const okumalar = ["2026-12-20", "2027-01-20"];
const F = [["2026-10-10", "fatura", { t: 600, v: "2026-11-09" }], ["2026-10-11", "fatura", { t: 900, v: "2026-11-14" }], ["2026-10-19", "mevcutKart", { m: "serbest", t: 900, n: 3, v: "2026-11-05" }]];
const IKI = [...F, ["2026-11-12", "mevcutKart", { m: "hepsi", n: 2, v: "2026-12-11" }]];
export const hucreler = {
  "iki kart, birinci faturadan iade 200": [...IKI, ["2026-12-08", "iade", { t: 200, i: 0 }]],
  "iki kart, ikinci faturadan iade 200": [...IKI, ["2026-12-08", "iade", { t: 200, i: 1 }]],
  "iki kart, iade yok": IKI,
  "iki kart, birinci fatura 600 → 400": [...IKI, ["2026-12-08", "faturaDegis", { t: 400, i: 0 }]],
  "iki kart, ikinci fatura 900 → 700": [...IKI, ["2026-12-08", "faturaDegis", { t: 700, i: 1 }]],
  "tek kart, birinci faturadan iade 200": [...F, ["2026-12-08", "iade", { t: 200, i: 0 }]],
  "iki kart, 200 stoktan iade": [...IKI, ["2026-12-08", "stokIade", { t: 200 }]],
  "iki kart, birinci fatura iptal": [...IKI, ["2026-12-08", "faturaIptal", { i: 0 }]],
  "iki kart, ikinci fatura iptal": [...IKI, ["2026-12-08", "faturaIptal", { i: 1 }]],
};
