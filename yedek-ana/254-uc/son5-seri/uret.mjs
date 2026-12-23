// Tohumlu müşteri üreteci: { ad, tip, sinif, adim: [{gun, tur, ...}] } — sonuçlardan bağımsız.
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const V = ["2026-12-20", "2027-01-08", "2027-01-15", "2027-01-15", "2027-01-25", "2027-02-01", "2027-02-01", "2027-02-20", "2027-03-05", "2027-04-10", "2027-06-10", "2027-06-10"];
const g = (ay, n) => `${ay}-${String(n).padStart(2, "0")}`;
export function uret(seed, n, yil2 = false) {
  const out = [];
  for (let c = 0; c < n; c++) {
    const r = rng(seed * 7919 + c * 104729 + 13), pick = a => a[Math.floor(r() * a.length)], tam = (a, b) => a + Math.floor(r() * (b - a + 1));
    // sinif: A sade (fatura/borç, bağsız/bağlı), B kartlı, C karışık + dağıt/iade/çek/değersiz, D şüphelisiz, E tedarikçi
    const sinif = c < n * 0.3 ? "A" : c < n * 0.55 ? "B" : c < n * 0.85 ? "C" : c < n * 0.93 ? "D" : "E";
    const adim = []; let ref = 0; const refs = [];
    const kap = sinif === "B" && r() < 0.5; // Mevcut Borç kartı (yarı yarıya geriye tarihli)
    const borc = gun => { const t = sinif === "A" ? pick(["F", "F", "F", "B"]) : pick(["F", "F", "K", "K", "B"]); const ad = `${t}${++ref}`; refs.push({ ad, t, gun });
      adim.push(t === "K" ? { gun, tur: "K", ad, adet: tam(1, 3), tutar: tam(2, 9) * 10, el: r() < 0.3, vade: pick(V.slice(1)) } : { gun, tur: t, ad, tutar: tam(3, 40) * 10, vade: pick(V) < gun ? gun : pick(V.filter(v => v >= gun)) }); };
    const odeme = gun => { const o = r(); const fs = refs.filter(x => x.t === "F"), ks = refs.filter(x => x.t === "K");
      if (o < 0.4 || (!fs.length && !ks.length)) adim.push({ gun, tur: "T", oran: pick([0.1, 0.2, 0.35, 0.5]) });
      else if (o < 0.75 && fs.length) adim.push({ gun, tur: sinif === "C" && r() < 0.35 ? "CEK" : "TF", ad: pick(fs).ad, oran: pick([0.25, 0.5, 1]) });
      else if (ks.length) adim.push({ gun, tur: "TK", ad: pick(ks).ad, oran: pick([0.2, 0.4, 0.7]) }); else adim.push({ gun, tur: "TF", ad: pick(fs).ad, oran: 0.5 }); };
    const supheli = gun => adim.push({ gun, tur: "S", oran: pick([1, 1, 0.5, 0.5, 0.3, 0.7]) });
    const borc2 = gun => { const v = ["2027-12-20", "2028-01-10", "2028-01-15", "2028-02-01", "2028-06-10"], t = pick(["F", "F", "B"]), ad = `${t}${++ref}`; refs.push({ ad, t, gun }); adim.push({ gun, tur: t, ad, tutar: tam(3, 40) * 10, vade: pick(v) }); };
    // Aralık: borç, şüpheli, borç, şüpheli … günler sık artan (çakışan günler de var)
    let d = tam(1, 2); const kayit = sinif === "D" || sinif === "E" ? 0 : 1 + (r() < 0.75 ? 1 : 0) + (r() < 0.35 ? 1 : 0);
    if (!kayit) { for (let i = 0; i < 4; i++) { borc(g("2026-12", d)); d += tam(1, 4); if (r() < 0.5) odeme(g("2026-12", d)); } }
    for (let i = 0; i < kayit; i++) { borc(g("2026-12", d)); if (r() < 0.4) { d += tam(0, 2); borc(g("2026-12", d)); } if (r() < 0.25) { d += 1; odeme(g("2026-12", d)); } d += tam(0, 2); supheli(g("2026-12", d)); d += tam(1, 4); }
    if (kap) { const ad = `K${++ref}`; refs.push({ ad, t: "K", gun: g("2026-12", d) }); adim.push({ gun: g("2026-12", d), tur: "KAP", ad, oran: pick([0.4, 0.7, 1]), adet: tam(1, 3), vade: pick(V.filter(v => v > g("2026-12", d))), kayit: g("2026-12", Math.max(1, d - pick([0, 0, 2, 4, 6]))) }); d += 1; if (r() < 0.5) { borc(g("2026-12", d)); d += 1; supheli(g("2026-12", d)); d += 1; } }
    if (r() < 0.5) { borc(g("2026-12", d)); d += 1; }
    const ek = (gun) => { const x = r(); const ks = refs.filter(y => y.t === "K"), fs = refs.filter(y => y.t === "F");
      if (sinif === "C" && x < 0.2 && ks.length) adim.push({ gun, tur: "DAGIT", ad: pick(ks).ad, adet: tam(1, 3), vade: pick(V.filter(v => v > gun)) });
      else if (sinif === "C" && x < 0.32 && fs.length) adim.push({ gun, tur: "I", ad: pick(fs).ad, adet: tam(1, 4) });
      else if (kayit && x < 0.42) adim.push({ gun, tur: "R", no: tam(0, kayit - 1) });
      else if (kayit && x < 0.5) adim.push({ gun, tur: "W", no: tam(0, kayit - 1), oran: pick([0.3, 1]) });
      else if (kayit && x < 0.6) supheli(gun); else if (x < 0.72) borc(gun); else odeme(gun); };
    for (let i = r() < 0.4 ? 1 : 0; i > 0; i--) ek(g("2026-12", Math.min(30, d + tam(1, 3))));
    let j = tam(6, 9); for (let i = tam(1, 3); i > 0; i--) { ek(g("2027-01", j)); j += tam(2, 5); }
    let f = tam(2, 8); for (let i = tam(0, 2); i > 0; i--) { ek(g("2027-02", f)); f += tam(3, 7); }
    if (yil2) { let q = tam(1, 5); for (let i = tam(1, 3); i > 0; i--) { const gun = g("2027-11", q); q += tam(2, 6); if (r() < 0.6) { borc2(gun); } else if (kayit) supheli(gun); }
      q = tam(6, 9); for (let i = tam(1, 3); i > 0; i--) { odeme(g("2028-01", q)); q += tam(2, 4); } }
    out.push({ no: c, ad: `Cari ${seed}-${String(c).padStart(3, "0")}`, sinif, tip: sinif === "E" ? "supplier" : "customer", adim: adim.map((a, i) => ({ ...a, i })) });
  }
  return out;
}
