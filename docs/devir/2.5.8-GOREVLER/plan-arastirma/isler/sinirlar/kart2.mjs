// 2-p3 sınır (aynı gün Alacak Yaz + Borç Yaz silme): çevre örnekleri; Kalan > bakiye aranır
import { hazir } from "./ikiz.mjs";
const h = await hazir(process.argv[2]);
const m = (n, ilk) => ({ n, ilk, mevcut: true }); const D = n => `2026-11-${String(n).padStart(2, "0")}`; const son = ["2027-01-06"];
const uc = [[D(1), "borc", 120], [D(2), "borc", 180], [D(3), "borc", 490]];
const H = {
  "AY kart günü (sonra), 120 sil": [...uc, [D(5), "kart", 790, m(4, "2026-12-05")], [D(5), "alacak", 200], [D(8), "sil", 0, { e: 0 }]],
  "AY kart günü (önce), kart 590, 120 sil": [...uc, [D(5), "alacak", 200], [D(5), "kart", 590, m(4, "2026-12-05")], [D(8), "sil", 0, { e: 0 }]],
  "AY kart öncesi gün, kart 590, 120 sil": [...uc, [D(4), "alacak", 200], [D(5), "kart", 590, m(4, "2026-12-05")], [D(8), "sil", 0, { e: 0 }]],
  "tahsilat kart öncesi, kart 590, 120 sil": [...uc, [D(4), "in", 200], [D(5), "kart", 590, m(4, "2026-12-05")], [D(8), "sil", 0, { e: 0 }]],
  "alış kart günü, 120 sil": [...uc, [D(5), "kart", 790, m(4, "2026-12-05")], [D(5), "alis", 200], [D(8), "sil", 0, { e: 0 }]],
  "tek borç 1000 + 200, AY 200 kart günü, 200 sil": [[D(1), "borc", 200], [D(2), "borc", 1000], [D(5), "kart", 1200, m(6, "2026-12-05")], [D(5), "alacak", 200], [D(8), "sil", 0, { e: 0 }]],
  "aynı, AY ertesi gün": [[D(1), "borc", 200], [D(2), "borc", 1000], [D(5), "kart", 1200, m(6, "2026-12-05")], [D(6), "alacak", 200], [D(8), "sil", 0, { e: 0 }]],
  "aynı, silmeden, 200 hiç yok ikizi": [[D(2), "borc", 1000], [D(5), "kart", 1000, m(6, "2026-12-05")], [D(5), "alacak", 200]],
  "alacak AY 200, sonra 150 tahsilat, 200 sil": [[D(1), "borc", 200], [D(2), "borc", 1000], [D(5), "kart", 1200, m(6, "2026-12-05")], [D(5), "alacak", 200], [D(7), "in", 150], [D(8), "sil", 0, { e: 0 }]],
};
const X = Object.fromEntries(Object.entries(H).map(([k, adim]) => [k, { adim, oku: son }]));
const r = await h.kos(X, { devirli: false, sonra: async ({ p, O }) => { const x = {}; for (const [no, o] of Object.entries(O)) { x[no] = []; for (const k of o.k) x[no].push((await p.taksitler(k)).satirlar.join(" ")); } return x; } });
for (const no in H) { const x = r.out[no][son[0]]; const kalan = x.kart.split(" ").reduce((s, k) => s + Number(k.split("/")[3] || 0), 0) / 100; console.log(no.padEnd(50), `bakiye ${x.bakiye} gecikmiş ${x.gecikmis} kart ${x.kart}${kalan > x.bakiye ? `  <<< Kalan ${kalan} > bakiye` : ""} | ${r.ek[no].join(" || ")} ${r.red[no].join("")}`); }
console.log(r.mut); process.exit(0);
