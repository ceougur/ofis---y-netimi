export const okumalar = ["2026-10-20", "2026-11-25", "2027-01-20"];
const K = [["2026-10-02", "fatura", { t: 700, v: "2026-10-05" }], ["2026-10-11", "fatura", { t: 1200, v: "2026-11-20" }], ["2026-10-11", "mevcutKart", { m: "serbest", t: 1200, n: 3, v: "2026-11-11" }]];
export const tur = { "alışla mahsup 500": "both", "alacakla mahsup 500": "customer" };
export const hucreler = {
  "ikinci faturaya bağlı 700": [...K, ["2026-10-13", "bagli", { t: 700, i: 1 }]],
  "birinci faturaya bağlı 700 (kartın içinde)": [...K, ["2026-10-13", "bagli", { t: 700, i: 0 }]],
  "alacakla mahsup 500": [...K, ["2026-10-13", "alacak", { t: 500 }], ["2026-10-13", "mahsup", { t: 500, i: 1, j: 0 }]],
  "alışla mahsup 500": [...K, ["2026-10-13", "alis", { t: 500, v: "2026-10-30" }], ["2026-10-13", "mahsup", { t: 500, i: 1, j: 1 }]],
  "ikinci fatura 1200 → 900": [...K, ["2026-10-13", "faturaDegis", { t: 900, i: 1 }]],
  "birinci fatura 700 → 400": [...K, ["2026-10-13", "faturaDegis", { t: 400, i: 0 }]],
  "ikinci fatura iptal": [...K, ["2026-10-13", "faturaIptal", { i: 1 }]],
  "birinci fatura iptal": [...K, ["2026-10-13", "faturaIptal", { i: 0 }]],
  "birinci faturadan iade 300": [...K, ["2026-10-13", "iade", { t: 300, i: 0 }]],
  "ikinci kart kalan 700": [...K, ["2026-10-13", "mevcutKart", { m: "hepsi", n: 2, v: "2026-12-01" }]],
  "ikinci kart, sonra ikinci faturadan iade 500": [...K, ["2026-10-13", "mevcutKart", { m: "hepsi", n: 2, v: "2026-12-01" }], ["2026-10-14", "iade", { t: 500, i: 1 }]],
};
