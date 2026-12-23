import { default as L1 } from "./liste1.mjs";
const F = (gun, ad, tutar, vade) => ({ gun, tur: "F", ad, tutar, vade }), B = (gun, tutar, vade) => ({ gun, tur: "B", ad: "B", tutar, vade }), S = (gun, tutar) => ({ gun, tur: "S", tutar }), R = (gun, no) => ({ gun, tur: "R", no });
const KAP = (gun, ad, tutar, adet, vade, kayit) => ({ gun, tur: "KAP", ad, tutar, adet, vade, kayit });
const H = {
  H4b: [F("2026-12-01", "F1", 100, "2027-01-20"), F("2026-12-08", "F2", 200, "2027-01-12"), KAP("2026-12-09", "K1", 300, 2, "2027-02-15", "2026-12-05"), F("2026-12-10", "F3", 90, "2027-01-08"), S("2026-12-06", 60)].map((a, i) => i === 4 ? { ...a, gun: "2026-12-07" } : a),
  // iki kayıt, 2.5.3 devri, Ocak'ta HİÇBİR işlem yok — K31'in tutarları değişik
  N1: [F("2026-12-01", "F1", 1000, "2027-05-10"), S("2026-12-02", 300), F("2026-12-05", "F2", 200, "2027-01-10"), S("2026-12-10", 120)],
  N2: [F("2026-12-01", "F1", 1000, "2027-05-10"), S("2026-12-02", 1000), F("2026-12-05", "F2", 200, "2027-01-10"), S("2026-12-10", 120), F("2026-12-12", "F3", 80, "2027-01-15")],
  N3: [{ gun: "2026-12-01", tur: "K", ad: "K1", tutar: 100, adet: 3, vade: "2027-02-10" }, S("2026-12-02", 300), F("2026-12-05", "F2", 200, "2027-01-10"), S("2026-12-10", 120)],
};
export default [...L1, ...Object.entries(H).map(([no, adim]) => ({ no, ad: `Cari ${no}`, sinif: "H", tip: "customer", adim: adim.sort((a, b) => a.gun < b.gun ? -1 : 1).map((a, i) => ({ ...a, i })) }))];
