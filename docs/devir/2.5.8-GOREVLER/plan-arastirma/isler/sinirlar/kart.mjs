// 2-p3 BİLİNEN SINIRLAR: Borç Yaz silme / geri yükleme ve kart (devirsiz dosya, kendi içinde ikiz)
import { hazir } from "./ikiz.mjs";
const h = await hazir(process.argv[2]);
const m = (n, ilk) => ({ n, ilk, mevcut: true });
const D = n => `2026-11-${String(n).padStart(2, "0")}`;
const H = {
  "C aynı gün AY, 120 silindi": { adim: [[D(1), "borc", 120], [D(2), "borc", 180], [D(3), "borc", 490], [D(5), "kart", 790, m(4, "2026-12-05")], [D(5), "alacak", 200], [D(8), "sil", 0, { e: 0 }]], oku: [D(6), D(9), "2027-01-06"] },
  "C ertesi gün AY": { adim: [[D(1), "borc", 120], [D(2), "borc", 180], [D(3), "borc", 490], [D(5), "kart", 790, m(4, "2026-12-05")], [D(6), "alacak", 200], [D(8), "sil", 0, { e: 0 }]], oku: [D(6), D(9), "2027-01-06"] },
  "C 120 hiç yok": { adim: [[D(2), "borc", 180], [D(3), "borc", 490], [D(5), "kart", 670, m(4, "2026-12-05")], [D(5), "alacak", 200]], oku: [D(6), D(9), "2027-01-06"] },
  "C aynı gün AY, 490 silindi": { adim: [[D(1), "borc", 120], [D(2), "borc", 180], [D(3), "borc", 490], [D(5), "kart", 790, m(4, "2026-12-05")], [D(5), "alacak", 200], [D(8), "sil", 0, { e: 2 }]], oku: [D(9)] },
  "C aynı gün tahsilat, 120 silindi": { adim: [[D(1), "borc", 120], [D(2), "borc", 180], [D(3), "borc", 490], [D(5), "kart", 790, m(4, "2026-12-05")], [D(5), "in", 200], [D(8), "sil", 0, { e: 0 }]], oku: [D(9)] },
  "C AY 100 (borçtan küçük)": { adim: [[D(1), "borc", 120], [D(2), "borc", 180], [D(3), "borc", 490], [D(5), "kart", 790, m(4, "2026-12-05")], [D(5), "alacak", 100], [D(8), "sil", 0, { e: 0 }]], oku: [D(9)] },
  "F sil + tahsilat 100 + geri": { adim: [[D(1), "borc", 300], [D(2), "borc", 300], [D(5), "kart", 600, m(4, "2026-12-05")], [D(8), "sil", 0, { e: 0 }], [D(9), "in", 200], [D(10), "geri", 0, { e: 0 }]], oku: [D(11), "2027-01-06"] },
  "F ikiz (hiç silinmemiş)": { adim: [[D(1), "borc", 300], [D(2), "borc", 300], [D(5), "kart", 600, m(4, "2026-12-05")], [D(9), "in", 200]], oku: [D(11), "2027-01-06"] },
  "F iki kart: sil + 200 + geri": { adim: [[D(1), "borc", 300], [D(2), "kart", 300, m(3, "2026-12-05")], [D(3), "borc", 400], [D(5), "kart", 400, m(4, "2026-12-15")], [D(8), "sil", 0, { e: 0 }], [D(9), "in", 200], [D(10), "geri", 0, { e: 0 }]], oku: [D(11), "2027-01-06"] },
  "F iki kart ikiz": { adim: [[D(1), "borc", 300], [D(2), "kart", 300, m(3, "2026-12-05")], [D(3), "borc", 400], [D(5), "kart", 400, m(4, "2026-12-15")], [D(9), "in", 200]], oku: [D(11), "2027-01-06"] },
};
const r = await h.kos(H, { devirli: false, sonra: async ({ p, O }) => { const x = {}; for (const [no, o] of Object.entries(O)) { x[no] = []; for (const k of o.k) x[no].push((await p.taksitler(k)).satirlar.join(" ")); } return x; } });
for (const no in H) { console.log("==", no, r.red[no].join(" | ")); for (const g in r.out[no]) { const x = r.out[no][g]; console.log(`  ${g} bakiye ${x.bakiye} gecikmiş ${x.gecikmis} kart(toplam/tahsil/iade/kalan) ${x.kart}`); } console.log("  taksitler", r.ek[no].join(" || ")); }
console.log(r.mut); process.exit(0);
