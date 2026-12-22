import { rng } from "./ortak.mjs";
const IADESIZ = process.env.IADESIZ === "1";
export function uret(seed, n) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const R = rng(seed * 10007 + i), p = x => R() < x, sec = l => l[Math.floor(R() * l.length)], ara = (a, b) => a + Math.floor(R() * (b - a + 1));
    const g12 = (a, b) => `2026-12-${String(ara(a, b)).padStart(2, "0")}`;
    const s = [];
    const ekle = (g, t, x = {}) => s.push({ g, t, ...x });
    const kurusluk = p(0.25), fiyat = kurusluk ? 333.33 : 300, kdv = p(0.3) ? 20 : 0;
    const tahmin = 3 * fiyat * (1 + kdv / 100);
    ekle("2026-12-01", "cari");
    const satisG = sec(["2026-12-01", "2026-12-01", "2026-12-08"]);
    const tip = sec(["taksit", "taksit", "taksit", "acik", "acik"]);
    ekle(satisG, "fatura", { ad: "f1", qty: 3, fiyat, kdv, ode: tip === "taksit" ? { tip, n: 3, ilk: sec(["2027-02-01", "2027-01-10", "2026-12-28"]), pesin: p(0.25) ? sec([100, 300]) : 0 } : { tip, vade: sec(["", "2027-01-20", "2027-03-01"]), pesin: p(0.2) ? 200 : 0 } });
    if (p(0.55)) ekle(p(0.7) ? "2026-12-11" : "2026-12-01", "kayit", { kind: "debt", tutar: sec([1000, 450, 123.45]) });
    if (p(0.4)) ekle(g12(5, 28), "fatura", { ad: "f2", qty: 4, fiyat: 250, kdv: 0, ode: p(0.35) ? { tip: "taksit", n: 2, ilk: "2027-01-25" } : { tip: "acik", vade: sec(["", "2027-01-20", "2027-02-15"]) } });
    if (p(0.2)) ekle(g12(3, 27), "fatura", { ad: "a1", kind: "purchase", qty: 1, fiyat: sec([200, 500]), kdv: 0, ode: { tip: "acik" } });
    const odemeler = ara(0, 2);
    for (let k = 0; k < odemeler; k += 1) { const x = sec(["serbest", "serbest", "bagli", "kart"]); const tutar = sec([100, 300, 600, 250.5, 1200]); const g = g12(9, 31); if (x === "kart") ekle(g, "karttan", { tutar }); else ekle(g, "kayit", { kind: "in", tutar, ...(x === "bagli" ? { f: "f1" } : {}) }); }
    if (p(0.12)) ekle(g12(15, 30), "supheli", { tutar: sec([200, 500]) });
    if (p(0.1)) ekle(g12(20, 30), "kart", { tutar: sec([300, 600]), ilk: "2027-01-15" });
    if (!IADESIZ) {
      if (p(0.25)) { ekle(g12(16, 30), "iade", { ad: "r0", f: "f1", qty: 1 }); if (p(0.15)) ekle("2026-12-31", "iptal", { ad: "r0" }); }
      if (p(0.85)) { ekle(sec(["2027-01-01", "2027-01-02", "2027-01-03"]), "iade", { ad: "r1", f: p(0.85) ? "f1" : "f2", qty: sec([1, 1, 2, 2, 3]) });
        if (p(0.18)) ekle("2027-01-04", "iadeDuzenle", { ad: "r1", qty: sec([1, 2]) }); else if (p(0.12)) ekle("2027-01-04", "iptal", { ad: "r1" });
        if (p(0.25)) ekle("2027-01-04", "iade", { ad: "r2", f: "f1", qty: 1 }); }
      if (p(0.08)) ekle("2027-01-03", "iade", { ad: "r3", f: "a1", qty: 1 });
    }
    if (p(0.35)) { const x = sec(["serbest", "bagli", "kart"]), tutar = sec([100, 300, 500, 77.7]), g = sec(["2027-01-02", "2027-01-04"]); if (x === "kart") ekle(g, "karttan", { tutar }); else ekle(g, "kayit", { kind: "in", tutar, ...(x === "bagli" ? { f: p(0.7) ? "f1" : "f2" } : {}) }); }
    if (s.some(x => x.ad === "a1") && p(0.7)) ekle(p(0.6) ? sec(["2027-01-02", "2027-01-04"]) : "2026-12-29", "mahsup", { f: sec(["f1", "f2"]), k: "a1", tutar: sec([100, 200]) });
    if (p(0.4)) ekle("2027-01-08", "kayit", { kind: "in", tutar: sec([150, 400, 900]) });
    if (p(0.15)) ekle("2027-01-08", "karttan", { tutar: sec([100, 150]) });
    if (p(0.12)) ekle("2027-01-09", "kayit", { kind: "debt", tutar: 275 });
    s.forEach((x, no) => { x.no = no; });
    s.sort((a, b) => (a.g < b.g ? -1 : a.g > b.g ? 1 : a.no - b.no));
    out.push({ ad: `S${seed}-${String(i).padStart(3, "0")}`, s, tahmin });
  }
  return out;
}
