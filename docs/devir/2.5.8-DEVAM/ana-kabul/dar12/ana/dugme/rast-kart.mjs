// tohumlu rastgele diziler: node rast.mjs <ağaç> <tohum> <adet>. Model: geri verilen cari para, son alınan cari paradan (kalmadıysa Alacak Yaz'dan) iptal sayılır (ikiz ilkesi);
// karttan alınan kendi kartının; cariden gelen vadesi en önce olana; artan avans.
import { kos } from "./ortak-kart.mjs";
let x = Number(process.argv[3]) || 1; const N = Number(process.argv[4]) || 40;
const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; const sec = a => a[Math.floor(r() * a.length)];
const gg = n => `${String(n).padStart(2, "0")}.11`;
function uret() {
  const adim = [], kal = []; // kal: {b, vade, sol}
  const e = r() < 0.5 ? sec(["2026-11-07", "2026-12-25"]) : ""; const pesin = r() < 0.2 ? 200 : 0; const b = r() < 0.3;
  if (e) { adim.push(["25.09", "debt", 300, { due: e }]); kal.push({ b: "E", vade: e, sol: 300 }); }
  adim.push(["05.11", "inv", "A", 900, pesin ? { pesin } : {}]); const kt = 900 - pesin; adim.push(["06.11", "kart", "K", kt, {}]);
  const t3 = (n, t, gun) => { const ilk = Math.round(t / 3 * 100) / 100; const d = [ilk, ilk, Math.round((t - 2 * ilk) * 100) / 100]; ["11", "12"].forEach((m, i) => kal.push({ b: n, vade: `2026-${m}-${gun}`, sol: d[i] })); kal.push({ b: n, vade: `2027-01-${gun}`, sol: d[2] }); };
  t3("A", kt, "08");
  if (b) { adim.push(["07.11", "inv", "B", 600, {}], ["07.11", "kart", "KB", 600, { first: "09.11" }]); t3("B", 600, "09"); }
  const para = [], kart = { K: 0, KB: 0 }; let ind = 0;
  const n = 1 + Math.floor(r() * 5);
  for (let i = 0; i < n; i += 1) { const g = gg(10 + i); const t = sec([100, 200, 300, 300, 450]);
    const is = sec(["in", "in", "out", "out", "credit", "kgir", "kgirB", "ind"]);
    if (is === "in" || is === "credit") { adim.push([g, is, t]); para.push({ is, sol: t }); }
    else if (is === "out") { const v = para.reduce((s, p) => s + p.sol, 0); const m = Math.min(t, v); if (!m) continue; adim.push([g, "out", m]); let k = m; for (const tur of ["in", "credit"]) for (const p of [...para].reverse()) if (p.is === tur) { const d = Math.min(k, p.sol); p.sol -= d; k -= d; } }
    else if (is === "kgir") { if (kart.K + t > kt) continue; kart.K += t; adim.push([g, "kgir", "K", t]); }
    else if (is === "kgirB") { if (!b || kart.KB + t > 600) continue; kart.KB += t; adim.push([g, "kgir", "KB", t]); }
    else if (is === "ind") { if (ind || kart.K > 300) continue; ind = 60; adim.push([g, "ind", "K", 60]); }
  }
  const ode = (f, t) => { for (const q of kal.filter(f).sort((a, c) => (a.vade < c.vade ? -1 : 1))) { const d = Math.min(t, q.sol); q.sol -= d; t -= d; } return t; };
  let art = ode(q => q.b === "A", kart.K) + ode(q => q.b === "B", kart.KB) + ode(q => q.b === "A", ind);
  for (const p of para) art += ode(() => true, p.sol);
  const dogru = Math.round(kal.filter(q => q.b === "A").reduce((s, q) => s + q.sol, 0) * 100) / 100;
  return { adim, dogru };
}
let fark = 0, hata = 0;
const YALNIZ = new Set((process.argv[5] || '').split(',').filter(Boolean).map(Number)); for (let i = 1; i <= N; i += 1) { const s = uret(); if (YALNIZ.size && !YALNIZ.has(i)) continue; let c; try { c = await kos({ ...s, kaydet: false }); } catch (e) { c = { HATA: String(e.message).slice(0, 120).replace(/\n/g, " ") }; hata += 1; }
  const ok = Math.abs((c.dugme ?? -1) - s.dogru) < 0.02; if (!ok) fark += 1;
  console.log(`${i}\t${c.HATA || c.dugme}\t${s.dogru}\t${ok ? "=" : "X"}\t${(c.dus || []).join("/")}\t${process.env.HAM ? JSON.stringify(c.kart) + ' LİSTE ' + JSON.stringify(c.listede) : `kart ${c.kart?.totals.remaining}/${c.listede?.totals.remaining}`}\tbak ${c.bakiyeOnce}\t${s.adim.slice(0).map(a => a.slice(0, 2).concat(a.slice(2).map(v => (typeof v === "object" ? Object.values(v).join("") : v))).join(" ")).join(" | ")}`); }
console.log(`toplam ${N} fark ${fark} hata ${hata}`);
