const T = (ilk = "2027-02-01", pesin = 0) => ({ tip: "taksit", n: 3, ilk, pesin }), A = { tip: "acik", vade: "" };
const cari = ["2026-12-01", "cari"], f1 = (ode, x = {}) => ["2026-12-01", "fatura", { ad: "f1", qty: 3, fiyat: 300, ode, ...x }], P = (t, g = "2026-12-10", x = {}) => [g, "kayit", { kind: "in", tutar: t, ...x }], I = (q, g = "2027-01-03", ad = "r1", f = "f1") => [g, "iade", { ad, f, qty: q }], Dd = (g = "2026-12-11") => [g, "kayit", { kind: "debt", tutar: 1000 }];
const al = (g = "2026-12-10", t = 200) => [g, "fatura", { ad: "a1", kind: "purchase", qty: 1, fiyat: t, ode: A }], KT = (t, g = "2026-12-26") => [g, "karttan", { tutar: t }];
const L = {
  "M1 bağsız600 kart600 iade2": [cari, f1(T()), P(600, "2026-12-23"), KT(600), I(2)],
  "M2 peşin300 iade1Ara bağsız1200 iade2Oca": [cari, f1({ tip: "taksit", n: 3, ilk: "2026-12-28", pesin: 300 }), I(1, "2026-12-18", "r0"), P(1200, "2026-12-28"), I(2, "2027-01-02")],
  "M3 bağsız900 iade2": [cari, f1(T()), P(900, "2026-12-28"), I(2)],
  "M4 bağsız1200 iade3": [cari, f1(T()), P(1200, "2026-12-28"), I(3)],
  "M5 açık bağsız900 iade2": [cari, f1(A), P(900, "2026-12-28"), I(2)],
  "M6 kart600 iade2": [cari, f1(T()), KT(600), I(2)],
  "M7 kart300 bağsız300 iade2": [cari, f1(T()), KT(300), P(300, "2026-12-27"), I(2)],
  "M8 kart600 iade2 D": [cari, f1(T()), KT(600), Dd(), I(2)],
  "M9 kart900 iade1": [cari, f1(T()), KT(900), I(1)],
  "N1 alış200 D iade2": [cari, f1(T()), al(), Dd(), I(2)],
  "N2 alış200 D kart100 iade2": [cari, f1(T()), al(), Dd(), KT(100, "2026-12-21"), I(2)],
  "N3 alış200 kart100 iade2": [cari, f1(T()), al(), KT(100, "2026-12-21"), I(2)],
  "N4 alış200 D kart100 iadesiz": [cari, f1(T()), al(), Dd(), KT(100, "2026-12-21")],
  "N5 alış200 D kart100 Aralık iadesi2": [cari, f1(T()), al(), Dd(), KT(100, "2026-12-21"), I(2, "2026-12-30")],
  "N6 alış200 kart100 iadesiz": [cari, f1(T()), al(), KT(100, "2026-12-21")],
  "C1 çek300 (Aralık) D iade2": [cari, f1(T()), ["2026-12-10", "cek", { tutar: 300, vade: "2027-02-20" }], Dd(), I(2)],
  "C2 bağsız300 D çek200 (Ocak) iade2": [cari, f1(T()), P(300), Dd(), ["2027-01-02", "cek", { tutar: 200, vade: "2027-02-20" }], I(2)],
  "KD kuruş KDV V1": [cari, f1(T(), { fiyat: 333.33, kdv: 20 }), P(400), Dd(), I(2)],
  "V1 temel": [cari, f1(T()), P(300), Dd(), I(2)],
  "AL1 alış900 ödeme300 borç1000 alıştan iade2": [cari, f1(A, { kind: "purchase" }), ["2026-12-10", "kayit", { kind: "out", tutar: 300 }], ["2026-12-11", "kayit", { kind: "credit", tutar: 1000 }], I(2)],
  "ST1 stok taksitli bağsız300 D stok iadesi2": [cari, ["2026-12-01", "stokSat", { ilk: "2027-02-01" }], P(300), Dd(), ["2027-01-03", "stokIade", { qty: 2 }]],
  "SR sıra: iade 03.01, tahsilat 31.12 geç girilmiş (04.01)": [cari, f1(T()), Dd(), I(2), ["2027-01-04", "kayit", { kind: "in", tutar: 300 }]],
};
const MB = (g = "2026-12-20", tutar = 500) => [g, "kart", { tutar, ilk: "2027-02-01" }], f2 = ["2026-12-11", "fatura", { ad: "f2", qty: 4, fiyat: 250, ode: { tip: "acik", vade: "2027-01-20" } }];
const L2 = {
  "X1 MevcutBorç iadesiz": [cari, f1(T()), P(300), f2, MB()],
  "X2 MevcutBorç Aralık iadesi": [cari, f1(T()), P(300), f2, MB(), I(2, "2026-12-22")],
  "X3 MevcutBorç Ocak iadesi": [cari, f1(T()), P(300), f2, MB(), I(2)],
  "X4 MevcutBorç açık f1 kapsar, Ocak iadesi": [cari, f1(A), P(300), MB("2026-12-20", 600), I(1)],
  "X5 MevcutBorç açık f1 kapsar, iadesiz": [cari, f1(A), P(300), MB("2026-12-20", 600)],
  "X6 MevcutBorç açık f1 + D, Ocak iadesi": [cari, f1(A), P(300), Dd(), MB("2026-12-20", 800), I(2)],
  "X7 şüpheli500 V1": [cari, f1(T()), P(300), Dd(), ["2026-12-15", "supheli", { tutar: 500 }], I(2)],
  "X8 şüpheli500 iade3": [cari, f1(T()), P(300), Dd(), ["2026-12-15", "supheli", { tutar: 500 }], I(3)],
  "X9 M1+D": [cari, f1(T()), P(600, "2026-12-23"), KT(600), Dd(), I(2)],
  "X10 bağsız400 kart300 iade1": [cari, f1(T()), P(400, "2026-12-23"), KT(300), I(1)],
};
const F2 = (vade = "") => ["2026-12-14", "fatura", { ad: "f2", qty: 4, fiyat: 250, ode: { tip: "acik", vade } }], SP = (t = 200) => ["2026-12-22", "supheli", { tutar: t }];
const L3 = {
  "W1 taksitli f1 + f2, şüpheli200, iade3": [cari, f1(T()), F2(), SP(), I(3)],
  "W2 açık f1 + f2, şüpheli200, iade3": [cari, f1(A), F2(), SP(), I(3)],
  "W3 açık f1 + f2, şüpheli200, iade1": [cari, f1(A), F2(), SP(), I(1)],
  "W4 açık f1 + f2 vade 20.01, şüpheli500, iade2": [cari, f1(A), F2("2027-01-20"), SP(500), I(2)],
  "W5 W2 iadesiz": [cari, f1(A), F2(), SP()],
  "W6 W2 Aralık iadesi": [cari, f1(A), F2(), SP(), I(3, "2026-12-28")],
  "W7 taksitli f1 (vade 28.12) + f2, şüpheli200, iade2": [cari, f1(T("2026-12-28")), F2("2027-01-20"), SP(), I(2)],
  "W8 W2 + Ocak tahsilatı 1000": [cari, f1(A), F2(), SP(), I(3), ["2027-01-08", "kayit", { kind: "in", tutar: 800 }]],
};
export const S = Object.entries(process.env.OZEL === "3" ? L3 : process.env.OZEL === "2" ? L2 : L).map(([ad, s]) => ({ ad: ad.replace(/ .*/, ""), s: s.map(([g, t, x], no) => ({ g, t, ...x, no })).sort((a, b) => (a.g < b.g ? -1 : a.g > b.g ? 1 : a.no - b.no)) }));
