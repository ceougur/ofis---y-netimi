import { rng } from "./lib.mjs";
const gunEkle = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export { gunEkle };
// Hücre: 1–2 iş (kartlı), sonra rastgele işlemler. ayar: { isler:[…türler], islem:[…], n, bolunme }
export function uret(seed, { turler = ["F", "MB", "FMB"], islemler = ["karttan", "tahsilat", "indirim", "iade", "mahsup", "alacak"], is = [1, 2], n = [2, 5], bolum = 0.6, son = "2027-03-20", bas = "2026-10-01", sp = ["equal", "last"], iki = false } = {}) {
  const R = rng(seed), ops = []; const J = []; let d = bas;
  const adet = R.int(...is);
  for (let j = 0; j < adet; j++) {
    const tur = R.pick(turler), tutar = R.int(3, 12) * 100; d = gunEkle(d, R.int(1, 5));
    const vade = gunEkle(d, R.int(10, 150));
    if (tur === "F") { ops.push([d, "taksitli", j, tutar, R.int(2, 4), gunEkle(d, R.int(20, 90))]); J.push({ tur, tutar, kal: tutar }); continue; }
    if (tur === "MB") ops.push([d, "borc", j, tutar, vade]); else if (tur === "FMB") ops.push([d, "fatura", j, tutar, vade]);
    d = gunEkle(d, 1);
    if (iki) { // tek borç, iki kart (tam bölünmüş)
      const x = Math.max(1, Math.floor(tutar * R.int(3, 7) / 100) * 10 / 10) * 10; const p1 = Math.min(tutar - 100, x), pp = [p1, tutar - p1];
      pp.forEach((t, z) => { const g1 = R.int(15, 90), g2 = g1 + R.int(10, 80), y = Math.floor(t / 20) * 10; ops.push([d, "kart", j, t, y > 0 ? [[gunEkle(d, g1), y], [gunEkle(d, g2), t - y]] : [[gunEkle(d, g1), t]], false]); });
      J.push({ tur, tutar, kal: tutar, kk: [...pp] }); continue; }
    const bol = R.ch(bolum) ? tutar : R.int(2, 8) * Math.floor(tutar / 100) * 10; let kalan = bol; const t = []; const c = R.int(1, 3); const gunler = new Set(); while (gunler.size < c) gunler.add(R.int(20, 200));
    [...gunler].sort((a, b) => a - b).forEach((g, i) => { const x = i === c - 1 ? kalan : Math.floor(kalan * R.int(3, 6) / 100) * 10; kalan -= x; t.push([gunEkle(d, g), x]); });
    ops.push([d, "kart", j, tutar, t, tur === "YB"]); J.push({ tur, tutar, kal: tutar, bol });
  }
  const m = R.int(...n); let sira = 0;
  for (let i = 0; i < m && d < son; i++) {
    d = gunEkle(d, R.int(1, 40)); if (d > son) break;
    const t = R.pick(islemler), j = R.int(0, J.length - 1), ad = `e${sira++}`, jj = J[j];
    const topl = J.reduce((s, x) => s + x.kal, 0); const u = Math.min(jj.kal, R.int(1, 30) * 10);
    if (t === "tahsilat" || t === "alacak") { const x = Math.min(topl, R.int(1, 30) * 10); if (x < 10) continue; ops.push([d, t, ad, x]); let r = x; for (const q of J) { const y = Math.min(q.kal, r); q.kal -= y; r -= y; } }
    else if (u >= 10) {
      if (jj.kk && (t === "karttan" || t === "indirim")) { const ki = R.int(0, 1), v = Math.min(u, jj.kk[ki]); if (v < 10) continue; jj.kk[ki] -= v; ops.push(t === "karttan" ? [d, t, ad, j, v, 0, false, ki] : [d, t, ad, j, v, R.pick(sp), ki]); jj.kal -= v; continue; }
      if (t === "karttan") ops.push([d, t, ad, j, u]);
      else if (t === "indirim") ops.push([d, t, ad, j, u, R.pick(sp)]);
      else if (t === "iade") { if (jj.tur === "MB" || jj.tur === "YB") continue; ops.push([d, t, ad, j, u]); }
      else if (t === "mahsup") { if (jj.tur === "F" || jj.tur === "YB") continue; ops.push([d, t, ad, j, u]); }
      else if (t === "fDuz") { if (jj.tur === "MB" || jj.tur === "YB") continue; ops.push([d, t, j, Math.max(100, jj.tutar + R.int(-4, 3) * 100)]); }
      jj.kal -= u;
    }
  }
  return ops;
}
