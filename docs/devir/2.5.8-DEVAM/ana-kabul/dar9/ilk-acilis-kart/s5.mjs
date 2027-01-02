// Aynı aile: kartın borcu dışında kalan eski borç + yalnız 100'lük iade; iade yerine Alacak; kart dışı kalan kısmı iadenin altında / üstünde
export const okumalar = ["2026-11-25", "2026-12-28"];
const K = [["2026-10-02", "fatura", { t: 300, v: "2026-10-05" }], ["2026-10-11", "fatura", { t: 1200, v: "2026-11-20" }], ["2026-10-11", "mevcutKart", { m: "serbest", t: 1200, n: 3, v: "2026-11-11" }]];
export const hucreler = {
  "300 + 1200, iade 100": [...K, ["2026-10-20", "iade", { t: 100, i: 1 }]],
  "300 + 1200, iade 600": [...K, ["2026-10-20", "iade", { t: 600, i: 1 }]],
  "300 + 1200, iade 300": [...K, ["2026-10-20", "iade", { t: 300, i: 1 }]],
  "300 + 1200, eski ödendi sonra iade 300": [...K, ["2026-10-18", "tahsilat", { t: 300 }], ["2026-10-20", "iade", { t: 300, i: 1 }]],
  "eski borç yok, iade 300": [...K.slice(1), ["2026-10-20", "iade", { t: 300, i: 0 }]],
};
