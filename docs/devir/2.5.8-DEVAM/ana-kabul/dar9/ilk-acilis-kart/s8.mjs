const K = [["2026-10-02", "fatura", { t: 300, v: "2026-10-05" }], ["2026-10-11", "fatura", { t: 1200, v: "2026-11-20" }], ["2026-10-11", "mevcutKart", { m: "serbest", t: 1200, n: 3, v: "2026-12-11" }]];
const F = [["2026-10-10", "fatura", { t: 600, v: "2026-11-09" }], ["2026-10-11", "fatura", { t: 900, v: "2026-11-14" }], ["2026-10-19", "mevcutKart", { m: "serbest", t: 900, n: 3, v: "2026-11-05" }], ["2026-11-12", "mevcutKart", { m: "hepsi", n: 2, v: "2027-02-11" }]];
export const hucreler = {
  "eski açık + kart": K, "eski açık + kart + iade 300": [...K, ["2026-10-20", "iade", { t: 300, i: 1 }]],
  "iki kart": F, "iki kart, birinci faturadan iade 200": [...F, ["2026-12-08", "iade", { t: 200, i: 0 }]], "iki kart, ikinci fatura 700": [...F, ["2026-12-08", "faturaDegis", { t: 700, i: 1 }]],
};
