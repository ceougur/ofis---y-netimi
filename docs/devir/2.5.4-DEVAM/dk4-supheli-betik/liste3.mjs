const F = (gun, ad, tutar, vade) => ({ gun, tur: "F", ad, tutar, vade }), S = (gun, tutar) => ({ gun, tur: "S", tutar }), TF = (gun, ad, tutar) => ({ gun, tur: "TF", ad, tutar }), T = (gun, tutar) => ({ gun, tur: "T", tutar });
const K31 = [F("2026-12-01", "F1", 400, "2027-06-10"), S("2026-12-02", 400), F("2026-12-05", "F2", 300, "2027-01-10"), S("2026-12-10", 150)];
const H = { P1: [...K31, TF("2027-01-08", "F2", 100)], P2: [...K31, T("2027-01-08", 100)], P4: [...K31, TF("2027-02-05", "F2", 100)], P5: K31 };
export default Object.entries(H).map(([no, adim]) => ({ no, ad: `Cari ${no}`, sinif: "H", tip: "customer", adim: adim.map((a, i) => ({ ...a, i })) }));
