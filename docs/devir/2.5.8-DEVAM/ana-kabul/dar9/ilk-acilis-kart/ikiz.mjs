// node ikiz.mjs <AĞAÇ> <TOHUM> <ÇİFT> [tür,tür]: A'da kayıt silinip geri yüklenir, B'de hiç silinmez; gerisi aynı. Fark = ikiz bozuk.
import { writeFileSync } from "node:fs";
import { GENEL, ac, dizi, gunOf, islem, rnd, yeniCari, yurut } from "./ortak.mjs";
const [kok, tohum, adet, turler = "borc,para,stok,fatura,kart", ara = "0,2", cikti = ""] = process.argv.slice(2);
const r = rnd(Number(tohum)); const int = (a, b) => a + Math.floor(r() * (b - a + 1));
const YOK = new Set(["borcSil", "paraSil", "stokSil", "geriYukle", "kartSil", "kartGeri", "faturaSilGeri", "kartHareketSil"]);
const PROFIL = { mahsup: { fatura: 12, alis: 9, alacak: 9, mahsup: 30, bagli: 8, iade: 8, mevcutKart: 2, tahsilat: 4, cek: 2, faturaDegis: 4, odeme: 4 }, stokkart: { stokSatis: 14, fatura: 5, borc: 5, mevcutKart: 16, stokIade: 10, tahsilat: 8, karttan: 8, stokDegis: 4, alacak: 3 } }[process.env.PROFIL];
const AG = (PROFIL ? Object.entries(PROFIL) : GENEL).filter(([ad]) => !YOK.has(ad));
const x = await ac(kok, { gun: "2026-09-01" }); const p = islem(x.api);
const LISTE = { borc: o => [...o.b, ...o.a], para: o => o.h, stok: o => [...o.ss, ...o.si], fatura: o => [...o.f, ...o.al], kart: o => o.k };
const yol = { borc: (o, b) => p.w(`accounts/${o.C}/entries/${b.id}?cashForce=1`), stok: (o, b) => p.w(`stock/${p.U}/moves/${b.id}?force=1&cashForce=1`), fatura: (o, b) => p.w(`invoices/${b.id}?force=1&cashForce=1`), kart: (o, b) => p.w(`plans/${b.id}?force=1&cashForce=1`) }; yol.para = yol.borc;
p.op.silT = async (o, g, a) => { const l = LISTE[a.tur](o).filter(z => !z.silik); if (!l.length) { o.bos = true; throw new Error("yok"); } const b = l[a.i % l.length]; b.silik = true; o.hedef = b; if (o.sil) { try { await p.X(x.api.del(yol[a.tur](o, b))); o.silindi = true; } catch (e) { b.silik = false; o.hata = e.message; throw e; } } };
p.op.geriT = async o => { const b = o.hedef; if (!b) throw new Error("yok"); if (o.sil && o.silindi) await p.geri(b.id).then(m => { o.ileti = m.message; }, e => { o.geriRed = e.message; throw e; }); b.silik = false; };
const O = []; const T = turler.split(","); const [a0, a1] = ara.split(",").map(Number);
for (let i = 0; i < Number(adet); i += 1) {
  const adim = dizi(r, AG, { adet: [5, 10] }); const tur = T[i % T.length]; const yer = int(3, adim.length); const arada = int(a0, a1);
  const gs = adim[yer - 1][0]; const son = Math.min(adim.length, yer + arada); const gg = son > yer ? adim[son - 1][0] : gs;
  const d = [...adim.slice(0, yer), [gs, "silT", { tur, i: int(0, 5) }], ...adim.slice(yer, son), [gg, "geriT", {}], ...adim.slice(son)];
  for (const sil of [true, false]) { const ad = `Cari ${String(i).padStart(3, "0")}${sil ? "A" : "B"}`; const o = yeniCari(`${i}${sil ? "A" : "B"}`, await p.cari(ad, process.env.PROFIL === "mahsup" ? "both" : i % 5 === 4 ? "both" : "customer"), ad); o.log = []; o.p = p; o.sil = sil; o.tur = tur; o.adim = d; O.push(o); }
}
await p.urun(); await yurut(x.s, O);
const S = {}; for (const g of ["2026-12-20", "2027-02-20"]) { x.s.gun(g); S[g] = await p.oku(O); }
const m = await p.X(x.api.get(p.w("ledger/integrity"))); if (!m.ok) console.log("MUTABAKAT BOZUK", JSON.stringify(m.checks.filter(c => c.ok === false)).slice(0, 500));
await x.server.close();
const kisa = z => `${z.bakiye} gec ${z.gecikmis} kart ${z.kart.join(" , ") || "-"} fat ${z.fat.map(q => q.split("=")[1]).join(",") || "-"}`;
let say = {}, n = 0; const kayit = {};
for (let i = 0; i < O.length; i += 2) { const [A, B] = [O[i], O[i + 1]]; const c = (say[A.tur] ||= { çift: 0, silRed: 0, geriRed: 0, yok: 0, fark: 0, ayrışan: 0 });
  if (A.bos) { c.yok += 1; continue; } if (A.hata) { c.silRed += 1; continue; } if (A.geriRed) { c.geriRed += 1; kayit[A.no] = "RED " + A.geriRed; continue; } const sl = l => l.includes(" OK"); const [ia, ib] = ["silT", "geriT"].map(t => A.log.findIndex(l => l.includes(` ${t} `))); if (A.log.some((l, k) => sl(l) !== sl(B.log[k])) || A.log.slice(ia, ib).some(l => l.includes("mevcutKart"))) { c.ayrışan += 1; continue; } c.çift += 1;
  const f = Object.keys(S).filter(g => kisa(S[g][A.no]) !== kisa(S[g][B.no])); kayit[A.no] = f.length ? [kisa(S["2026-12-20"][A.no]), kisa(S["2026-12-20"][B.no])] : "aynı"; if (!f.length) continue; c.fark += 1; n += 1;
  if (process.env.AYRINTI ? process.env.AYRINTI.split(",").includes(String(i / 2)) : n <= 6) { console.log(`-- ${A.no} ${A.tur} ${A.ileti || ""}`); for (const [k, l] of A.log.entries()) console.log("    ", l.replace(/"/g, ""), l.slice(-3) !== B.log[k].slice(-3) ? `|| B: ${B.log[k].slice(-90)}` : ""); for (const g of f) { console.log("    ", g, "A", kisa(S[g][A.no])); console.log("    ", g, "B", kisa(S[g][B.no])); } } }
console.log(JSON.stringify(say)); if (cikti) writeFileSync(cikti, JSON.stringify(kayit));
console.log("geri redleri:", [...new Set(Object.values(kayit).filter(v => typeof v === "string" && v.startsWith("RED")).map(v => v.slice(0, 200)))].join("\n   "));
