// Tohumlu senaryo üreteci (koddan bağımsız): müşteri başına adım listesi. Tutarlar kuruş.
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const VADE = ["2026-07-15", "2026-10-01", "2026-12-22", "2026-12-28", "2027-01-10", "2027-02-01", "2027-03-01", "2027-05-15"];
export function musteri(seed, { alis = false } = {}) {
  const r = rng(seed); const p = x => r() < x; const sec = a => a[Math.floor(r() * a.length)]; const ar = (a, b) => a + Math.floor(r() * (b - a + 1));
  const kurusla = p(0.3);
  const tut = (a, b) => ar(a, b) * 10000 + (kurusla ? ar(0, 9999) : 0);
  const A = []; const F = {};
  let bal = 0; const gunler = new Set();
  const gun = (y, a, b) => { for (let i = 0; i < 50; i++) { const d = new Date(Date.UTC(y, a - 1, 1 + ar(0, b))).toISOString().slice(0, 10); if (!gunler.has(d)) { gunler.add(d); return d; } } return null; };
  const ad = ["X", "Y", "Z"];
  const nf = ar(1, 3);
  for (let i = 0; i < nf; i++) { const t = tut(2, 12); const g = gun(2026, 2, 200); const pes = p(0.15) ? Math.floor(t / 400) * 100 : 0; F[ad[i]] = { t, g, bagli: pes, kapa: t - pes }; A.push({ g, tip: "fatura", ad: ad[i], t, vade: sec(VADE.filter(v => v >= g)), pes }); }
  if (p(0.5)) { const g = gun(2026, 2, 200); A.push({ g, tip: "borc", t: tut(1, 9), vade: p(0.6) ? sec(VADE.filter(v => v >= g)) : "" }); }
  if (p(0.15)) { const g = gun(2026, 2, 200); A.push({ g, tip: "borc", t: tut(1, 6), vade: p(0.6) ? sec(VADE.filter(v => v >= g)) : "" }); }
  if (p(0.25)) { const g = gun(2026, 2, 200); A.push({ g, tip: "kart", t: ar(2, 8) * 10000, vade: sec(["2026-10-01", "2027-02-10", "2026-12-15"].filter(v => v >= g)) || "2027-02-10" }); }
  if (alis) { A.push({ g: gun(2026, 8, 60), tip: "alis", t: tut(1, 4) }); if (p(0.5)) A.push({ g: gun(2027, 1, 2), tip: "alis", t: tut(1, 3) }); }
  const bagla = (oran, maxG) => { if (!p(oran)) return ""; const l = Object.keys(F).filter(k => F[k].g < maxG && F[k].kapa > 1000); return l.length ? sec(l) : ""; };
  const tah = (g, oran, tipler) => { const hedef = bagla(oran, g); let t = tut(0, 6) + (p(0.5) ? 5000 : 10000); if (hedef) { const f = F[hedef]; if (p(0.25)) t = f.kapa; t = Math.min(t, f.kapa); f.kapa -= t; } A.push({ g, tip: "tahsilat", t, hedef, yol: sec(tipler) }); };
  const iadeT = (f, t) => seed < 2000 * 7919 ? t : Math.round((Math.max(1, Math.round((t / f.t) * 100)) / 100) * f.t);
  const yollar = ["cash", "cash", "cash", "bank", "cek"];
  for (let i = ar(0, 2); i > 0; i--) tah(p(0.4) ? gun(2026, 3, 150) : gun(2026, 9, 90), 0.35, yollar);
  if (p(0.25)) { const h = sec(Object.keys(F)); const f = F[h]; const g = gun(2026, 10, 70); if (g > f.g && f.kapa > 20000) { const t = Math.floor(f.kapa / 3 / 10000) * 10000 || 10000; f.kapa -= iadeT(f, t); A.push({ g, tip: "iade", hedef: h, t }); } }
  const once = ar(0, 9);
  if (once < 7) { A.push({ g: gun(2026, 12, 9), tip: "supheli", oran: p(0.45) ? 1 : ar(2, 9) / 10 }); if (p(0.15)) A.push({ g: gun(2026, 12, 19), tip: "supheli", oran: p(0.5) ? 1 : 0.5 }); }
  if (once < 7 && p(0.1)) A.push({ g: gun(2026, 12, 28), tip: "degersiz", t: 5000 + ar(0, 1) * 5000 });
  const ocak = ["2027-01-02", "2027-01-03", "2027-01-04"];
  if (once >= 6) A.push({ g: sec(ocak), tip: "supheli", oran: p(0.5) ? 1 : ar(2, 9) / 10 });
  const no = ar(0, 3); const ayni = p(0.15);
  for (let i = 0; i < no; i++) tah(ayni ? "2027-01-03" : ocak[i], 0.75, yollar);
  if (p(0.12)) { const h = sec(Object.keys(F)); const f = F[h]; if (f.kapa > 20000) { f.kapa -= iadeT(f, 10000); A.push({ g: "2027-01-02", tip: "iade", hedef: h, t: 10000 }); } }
  for (let i = ar(1, 4), d = 6; i > 0; i--) {
    d += ar(1, 3); const g = `2027-01-${String(d).padStart(2, "0")}`; const z = r();
    if (z < 0.55) tah(g, 0.6, yollar);
    else if (z < 0.66) A.push({ g, tip: "supheli", oran: p(0.5) ? 1 : 0.5 });
    else if (z < 0.74) A.push({ g, tip: "degersiz", t: 5000 + ar(0, 3) * 5000 });
    else if (z < 0.81) A.push({ g, tip: "cikar" });
    else if (z < 0.9) { const h = sec(Object.keys(F)); const f = F[h]; if (f.kapa > 20000) { f.kapa -= iadeT(f, 10000); A.push({ g, tip: "iade", hedef: h, t: 10000 }); } }
    else if (z < 0.95) A.push({ g, tip: "borc", t: tut(1, 4), vade: p(0.5) ? "2027-04-01" : "" });
    else { const t = tut(1, 5); F.W = { t, g, bagli: 0, kapa: t }; A.push({ g, tip: "fatura", ad: "W", t, vade: "2027-04-15", pes: 0 }); }
  }
  return A.map((a, i) => ({ ...a, i })).sort((a, b) => (a.g < b.g ? -1 : a.g > b.g ? 1 : a.i - b.i));
}
