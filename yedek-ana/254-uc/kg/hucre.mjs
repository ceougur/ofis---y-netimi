import { writeFileSync } from "node:fs";
const f = (gun, tutar, vade, ek = {}) => ({ gun, tip: "fatura", tutar, vade, ...ek }), s = (gun, tutar) => ({ gun, tip: "supheli", tutar });
const kart = (gun, tutar, adet, vade, ek = {}) => ({ gun, tip: "kart", tutar, adet, vade, ...ek }), kapat = (gun, k = 0) => ({ gun, tip: "kartPut", k, govde: { status: "closed" } });
const dagit = (k, vade, adet = 1, gun = "2027-01-08") => ({ gun, tip: "dagit", k, adet, vade });
const A = f("2026-12-01", 400, "2027-06-10"), S1 = s("2026-12-02", 400), S2 = s("2026-12-10", 150), K2 = kart("2026-12-05", 300, 1, "2027-01-10");
const hucreler = {
  // dk5 B1: kart 100, şüpheli 100, ikinci kart 300, şüpheli 150, ikinci kart kapatılır, devirden sonra ilk kart 10.06'ya
  KG2: { adim: [kart("2026-12-01", 100, 1, "2026-12-12"), s("2026-12-02", 100), K2, S2, kapat("2026-12-15", 1), dagit(0, "2027-06-10")] },
  // eşi: ikinci kart kapatılmamış
  KG2b: { adim: [kart("2026-12-01", 100, 1, "2026-12-12"), s("2026-12-02", 100), K2, S2, dagit(0, "2027-06-10")] },
  // yeniden dağıtma yok
  KG2c: { adim: [kart("2026-12-01", 100, 1, "2026-12-12"), s("2026-12-02", 100), K2, S2, kapat("2026-12-15", 1)] },
  // tek şüpheli kayıt
  KG2d: { adim: [kart("2026-12-01", 100, 1, "2026-12-12"), K2, S2, kapat("2026-12-15", 1), dagit(0, "2027-06-10")] },
  // ilk borç fatura (vadesi uzak), ikinci kart kapatılmış
  KAP1: { adim: [A, S1, K2, S2, kapat("2026-12-15")] },
  // aynı, kart kapatılmamış
  KAP1b: { adim: [A, S1, K2, S2] },
  // kart devirden SONRA kapatılır
  KAP1c: { adim: [A, S1, K2, S2, kapat("2027-01-08")] },
  // ilk kart yeniden dağıtılır ve küçülür (payı sığmaz): kapatma yok
  KUC: { adim: [kart("2026-12-01", 300, 3, "2027-06-10"), s("2026-12-02", 300), f("2026-12-05", 300, "2027-01-10"), S2, dagit(0, "2027-07-10", 1)] },
};
writeFileSync("kg.json", JSON.stringify({ hucreler, okumalar: ["2027-01-20", "2027-02-20"], mizan: ["2027-01-31"] }));
