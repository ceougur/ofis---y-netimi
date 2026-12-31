// İş 4: tohumlu rastgele iki yıllık ikiz; Açık Faturalar'ın ikinci devirden sonra ayrıldığı cari sayısı. node is4-tara.mjs <ağaç> <tohum> <cari>
import { ikiYil, yaz } from "./ortak4.mjs";
const [agac, tohum, adet] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
let x = tohum >>> 0; const R = n => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((x ^ (x >>> 13)) >>> 0) % n; };
const gunU = (y, a, b) => `${y}-${String(a + R(b - a + 1)).padStart(2, "0")}-${String(1 + R(28)).padStart(2, "0")}`;
const H = {};
for (let i = 0; i < adet; i++) {
  const adim = [], ad = []; let iadeli = [];
  const ekle = (gun, isim, f) => { adim.push([gun, f]); ad.push(`${gun} ${isim}`); };
  const uret = (y, a, b, n) => { const gunler = Array.from({ length: n }, () => gunU(y, a, b)).sort(); for (const gun of gunler) {
    const t = 50 * (1 + R(12)), z = R(100);
    if (z < 35) { const kind = R(2) ? "sale" : "purchase"; const sira = iadeli.length; iadeli.push({ kind, adet: t / 50, gun }); const v = `${gun.slice(0, 4)}-12-${10 + R(18)}`; const vade = v < gun ? gun : v; ekle(gun, `${kind === "sale" ? "satış" : "alış"} ${t}`, async (p, o) => { o.f[sira] = await p.fatura(o.C, gun, t / 50, { rest: "open" }, { kind, fiyat: 50, vade }); }); }
    else if (z < 50 && iadeli.length) { const s = R(iadeli.length); const q = iadeli[s]; if (q.adet > 0 && q.gun <= gun) { const k = 1 + R(q.adet); q.adet -= k; ekle(gun, `${s + 1}. belgeden iade ${k * 50}`, (p, o) => p.iade(o.C, o.f[s], gun, k)); } }
    else { const k = ["in", "out", "debt", "credit"][R(4)]; ekle(gun, `${{ in: "tahsilat", out: "ödeme", debt: "Borç Yaz", credit: "Alacak Yaz" }[k]} ${t}`, (p, o) => p.kayit(o.C, k, t, gun)); }
  } };
  uret(2026, 10, 12, 3 + R(3)); uret(2027, 2, 12, 1 + R(3));
  adim.forEach((a, n) => { a.n = n; });
  H[`${tohum}-${i}`] = { ad: ad.join(" · "), adim };
}
const r = await ikiYil(agac, H, { okumalar: ["2027-01-10", "2028-01-10"], bitiste: async ({ devirli, dosya }) => { if (!devirli) return; const { sorgu } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const h = sorgu(dosya, "SELECT substr(data,1,1) AS i, substr(data,1,instr(data,'|')) LIKE '%\"n\":1%' AS n, COUNT(*) AS s FROM devir_history GROUP BY 1, 2"); console.log("geçmiş işaretleri", JSON.stringify(h)); } });
let fark = { "2027-01-10": 0, "2028-01-10": 0 };
for (const [no, h] of Object.entries(H)) for (const g of Object.keys(fark)) if (r.devirsiz[no][g] !== r.devirli[no][g]) { fark[g]++; console.log(`${no} ${g}\n  ${h.ad}\n  devirsiz ${r.devirsiz[no][g]}\n  devirli  ${r.devirli[no][g]}`); }
console.log(`tohum ${tohum}, ${adet} cari: farklı`, JSON.stringify(fark)); process.exit(0);
