export const devir = true;
export const okumalar = ["2027-01-20", "2027-03-20"];
const F = [["2026-11-10", "fatura", { t: 500, v: "2026-12-10" }], ["2026-11-12", "fatura", { t: 1000, v: "2027-03-10" }]];
export const hucreler = {
  "S-258-127": [...F, ["2027-01-04", "bagli", { t: 400, i: 1 }], ["2027-01-04", "paraSil", { i: 0 }], ["2027-01-06", "geriYukle", {}]],
  "ikiz (silinmez)": [...F, ["2027-01-04", "bagli", { t: 400, i: 1 }]],
  "aralıkta bağlı, silinip devirden sonra geri": [...F, ["2026-12-20", "bagli", { t: 400, i: 1 }], ["2026-12-20", "paraSil", { i: 0 }], ["2027-01-06", "geriYukle", {}]],
  "iki kart + devir": [...F, ["2026-11-14", "mevcutKart", { m: "serbest", t: 1000, n: 2, v: "2027-01-10" }], ["2026-11-20", "mevcutKart", { m: "hepsi", n: 2, v: "2027-01-15" }], ["2026-12-08", "iade", { t: 200, i: 0 }]],
  "eski açık + kart + iade 300, devir": [["2026-10-02", "fatura", { t: 300, v: "2026-10-05" }], ["2026-10-11", "fatura", { t: 1200, v: "2026-11-20" }], ["2026-10-11", "mevcutKart", { m: "serbest", t: 1200, n: 3, v: "2026-12-11" }], ["2026-10-20", "iade", { t: 300, i: 1 }]],
};
