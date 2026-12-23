// Küçük hücreler (elle): KOD=<ağaç> node kucuk.mjs <devirli|devirsiz>
import { kos } from "./dk.mjs";
const fk = (gun, adet, vade) => ({ gun, tur: "fk", adet, fiyat: 300, taksit: adet, vade });
const A = fk("2026-12-01", 3, "2027-02-01"), B = fk("2026-12-10", 2, "2027-01-15"), T = { gun: "2026-12-25", tur: "tah", tutar: 600 };
export const H = {
  R0: [A, B, T], // I3
  R1_kapat: [A, B, T, { gun: "2027-01-10", tur: "kap", sira: 0 }],
  R2_dagit: [A, B, T, { gun: "2027-01-09", tur: "dag", sira: 1, taksit: 2, vade: "2027-03-05" }],
  R3_vade: [A, B, T, { gun: "2027-01-09", tur: "vadeKay", sira: 1, taksit: 0, vade: "2027-03-05" }],
  R4_ikisiSonra_ek_odeme: [A, B, T, { gun: "2027-01-09", tur: "vadeKay", sira: 1, taksit: 0, vade: "2027-03-05" }, { gun: "2027-01-12", tur: "tah", tutar: 300 }],
  I1_vade: [A, { ...T, gun: "2026-12-05" }, { ...B, gun: "2026-12-20" }, { gun: "2027-01-09", tur: "vadeKay", sira: 1, taksit: 0, vade: "2027-03-05" }],
  I1_kapat: [A, { ...T, gun: "2026-12-05" }, { ...B, gun: "2026-12-20" }, { gun: "2027-01-10", tur: "kap", sira: 0 }],
};
const x = await kos({ KOD: process.env.KOD, devirli: process.argv[2] === "devirli", tohum: 1, adet: Object.keys(H).length, kilit: 0, musteriler: Object.values(H) });
x.forEach((o, i) => { for (const d of ["2027-01-20", "2027-02-20"]) { const r = o.oku[d]; console.log(Object.keys(H)[i], d.slice(5), "bakiye", r.bakiye / 100, "gecikmiş", r.gecikmis, "kalan", r.kalan, "|", r.taksit.replace(/2027-/g, ""), "| wa", r.wa, "| yaş", r.yas[0]?.split("|").slice(1).join("|"), o.red.join().slice(0, 200)); } });
process.exit(0);
