import { pathToFileURL } from "node:url";
import { kos } from "./dk.mjs";
const { pdfText } = await import(pathToFileURL(`${process.env.KOD}/test/banka-210-ortak.mjs`).href);
const fk = (gun, adet, vade) => ({ gun, tur: "fk", adet, fiyat: 300, taksit: adet, vade });
const A = fk("2026-12-01", 3, "2027-02-01"), B = fk("2026-12-10", 2, "2027-01-15"), T = { gun: "2026-12-25", tur: "tah", tutar: 600 };
const ms = [[A, B, T, { gun: "2027-01-09", tur: "dag", sira: 1, taksit: 1, vade: "2027-05-01" }], [A, { ...T, gun: "2026-12-05" }, { ...B, gun: "2026-12-20" }]];
const x = await kos({ KOD: process.env.KOD, devirli: process.argv[2] === "devirli", tohum: 1, adet: 2, kilit: 0, musteriler: ms, DBG: async ({ gun, p }) => { if (gun !== "2027-04-20") return; for (const u of ["report-center/geciken-taksitler/pdf", "report-center/taksit-kartlari/pdf?planStatus=all", "report-center/alacak-yaslandirma/pdf"]) { const r = await p.api.raw("GET", p.w(u)); console.log("PDF", u.split("/")[1], r.status, pdfText(r.buffer).split("\n").filter(t => /\d,\d\d/.test(t)).join(" ").slice(0, 330)); } } });
x.forEach((o, i) => { for (const d of ["2027-02-20", "2027-04-20"]) { const r = o.oku[d]; console.log(i ? "I1" : "R5", d.slice(5), "bakiye", r.bakiye, "gecikmiş", r.gecikmis, "liste", r.liste, "kalan", r.kalan, "|", r.taksit.replace(/2027-/g, ""), "| wa", r.wa, "| geciken", r.geciken.length, "| yaş", r.yas[0]?.split("|").slice(1).join("|")); } });
process.exit(0);
