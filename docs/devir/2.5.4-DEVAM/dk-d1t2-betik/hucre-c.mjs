let i = 0; const T = x => Math.round(x * 100);
const X = (t = 900, g = "2026-08-11", v = "2026-12-28", ad = "X", pes = 0) => ({ g, tip: "fatura", ad, t: T(t), vade: v, pes: T(pes) });
const Y = (t = 600, v = "2027-03-01") => X(t, "2026-08-26", v, "Y");
const th = (g, t, hedef = "", yol = "cash", n) => ({ g, tip: "tahsilat", t: T(t), hedef, yol, ...(n ? { i: n } : {}) });
const su = (g, t) => ({ g, tip: "supheli", t: T(t) }); const ia = (g, h, t) => ({ g, tip: "iade", hedef: h, t: T(t) }); const de = (g, t) => ({ g, tip: "degersiz", t: T(t) }); const ck = g => ({ g, tip: "cikar" });
const bo = (g, t, vade = "") => ({ g, tip: "borc", t: T(t), vade });
const sil = (g, n) => ({ g, tip: "sil", kayit: `t${n}` }); const dz = (g, n, t, hedef, kg = "2027-01-03") => ({ g, tip: "duzelt", kayit: `t${n}`, t: T(t), hedef, kg });
const Y2 = t => X(t, "2026-08-01", "2026-09-01", "Y"); const taban = [X(), Y(), th("2026-12-02", 500), su("2026-12-20", 1000)]; const J = (t = 500) => th("2027-01-03", t, "X", "cash", 77);
const tabanC = [X(), Y(), th("2026-12-02", 500), su("2027-01-03", 1000), { ...J(), g: "2027-01-04" }];
const H = {
 BB1: [bo("2026-02-11", 300, "2026-12-28"), bo("2026-04-27", 300), su("2026-12-20", 600), th("2027-01-13", 400)],
 BB2: [bo("2026-02-11", 300, "2026-12-28"), bo("2026-04-27", 300), X(500), su("2026-12-20", 700), J(500), th("2027-01-13", 400)],
 BB3: [bo("2026-02-11", 300, "2026-12-28"), bo("2026-04-27", 300), th("2026-06-10", 200), su("2026-12-05", 400), th("2027-01-13", 200)],
 BB4: [bo("2026-02-11", 300, "2026-12-28"), bo("2026-04-27", 300), th("2027-01-13", 400)],
 BB5: [bo("2026-02-11", 275.6, "2026-12-28"), bo("2026-04-27", 330.94), th("2026-06-10", 217.68), X(345.01, "2026-05-28", "2027-01-10"), su("2026-12-05", 500), th("2027-01-03", 345.01, "X"), th("2027-01-13", 171.64)],
 BB6: [bo("2026-02-11", 300, "2026-12-28"), bo("2026-04-27", 300), su("2026-12-20", 300), th("2027-01-13", 400)],
};
export default Object.fromEntries(Object.entries(H).map(([k, A]) => [k, A.map((a, n) => ({ i: n, ...a }))]));
// Devri Yenile oturumunda (2026 arşivinde) yapılan düzeltmeler: YD1 bağsız 500 silinir; YD2 aynı (yeni yılda tahsilat 300'e düzeltilmiş); YD3 bağsız 500 → 100; YD4 bağsız 200 → 600; YD5 Aralık'a 100 borç eklenir.
export const duzeltme = { YD1: [{ tip: "sil", n: 50 }], YD2: [{ tip: "sil", n: 50 }], YD3: [{ tip: "duzelt", n: 50, t: 10000, g: "2026-12-02" }], YD4: [{ tip: "duzelt", n: 50, t: 50000, g: "2026-12-02" }], YD5: [{ tip: "debt", t: 10000, g: "2026-12-05" }] };
