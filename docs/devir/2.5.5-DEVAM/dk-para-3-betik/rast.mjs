// Kendi rastgele üretecim: TOHUM, CARI. İkiz ↔ devirli; devirli dosyada iki kez Devri Yenile (düzeltmesiz, küçük düzeltmeli).
import { A, yurut, fark, yenile } from "./surucu.mjs";
import { writeFileSync } from "node:fs";
const TOHUM = Number(process.env.TOHUM || 101), CARI = Number(process.env.CARI || 24);
let a = (TOHUM * 2654435761) >>> 0; const r = () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
const sec = l => l[Math.floor(r() * l.length)], sans = p => r() < p;
const gun = (ay, x, y) => `${String(x + Math.floor(r() * (y - x + 1))).padStart(2, "0")}.${ay}`;
const sirala = l => l.map((x, n) => [x, n]).sort(([x, n], [y, m]) => { const t = s => (Number(s[0].slice(3)) >= 9 ? 0 : 12) * 100 + Number(s[0].slice(3)) * 100 + Number(s[0].slice(0, 2)); return t(x) - t(y) || n - m; }).map(([x]) => x);
function hucre() {
  const tip = sans(0.2) ? "supplier" : "customer"; const tur = tip === "supplier" ? "purchase" : "sale"; const gir = tip === "supplier" ? "out" : "in", cik = tip === "supplier" ? "in" : "out";
  const l = []; const t = () => sec([50, 80, 120, 200, 250, 300, 450]); const v = () => sec(["20.12", "10.01", "18.01", "10.02", "10.03"]);
  let f = 0, k = 0, i = 0, e = 0, pe = 0, c = 0; const fk = [];
  // kasım: belgeler (açılış sırası = gün sırası için artan günler)
  let g0 = 2; const sonraki = () => { const x = `${String(g0).padStart(2, "0")}.11`; g0 += 1 + Math.floor(r() * 6); return x; };
  for (let n = 1 + Math.floor(r() * 3); n > 0; n -= 1) {
    const s = sec(["acik", "acik", "taksitli", "taksitli", "kart", "borc", "pesin"]);
    if (s === "acik") { l.push(A.fatura(sonraki(), sec([200, 300, 500]), v(), { tur })); f += 1; }
    else if (s === "pesin") { l.push(A.fatura(sonraki(), 400, v(), { tur, pesin: sec([100, 400]) })); f += 1; }
    else if (s === "taksitli" && tip === "customer") { l.push(A.fatura(sonraki(), sec([300, 600]), "", { tur, taksit: sec([2, 3]), ilk: sec(["10.12", "10.01"]), pesin: sans(0.25) ? 100 : 0 })); fk.push(f); f += 1; k += 1; }
    else if (s === "kart" && tip === "customer") { l.push(A.kart(sonraki(), sec([2, 3]), sec([100, 150]), sec(["15.12", "10.01"]))); k += 1; }
    else { l.push(A.kayit(sonraki(), tip === "supplier" ? "credit" : "debt", t(), { dueDate: v() })); e += 1; }
  }
  let ga = 1; const ara = () => { const x = `${String(Math.min(ga, 28)).padStart(2, "0")}.12`; ga += 1 + Math.floor(r() * 5); return x; };
  for (let n = Math.floor(r() * 5); n > 0; n -= 1) {
    const s = sec(["tah", "tah", "bagli", "kartno", "kart0", "iade", "cek", "suph", "tam"]);
    if (s === "bagli" && f) { l.push(A.faturaya(ara(), Math.floor(r() * f), sec([50, 100]))); }
    else if (s === "kartno" && k) { l.push(A.karttan(ara(), Math.floor(r() * k), sec([1, 2, 3]), sec([50, 100]))); }
    else if ((s === "kart0" || s === "tam") && k) { l.push(A.karttan(ara(), Math.floor(r() * k), 0, s === "tam" ? 300 : sec([50, 100, 200]))); }
    else if (s === "iade" && f) { l.push(A.iade(ara(), Math.floor(r() * f), sec([50, 100]))); i += 1; }
    else if (s === "cek" && tip === "customer") { l.push(A.cek(ara(), sec([100, 200]), sec(["28.12", "15.01"]), k && sans(0.4) ? { plan: 0, no: sec([0, 1, 2]) } : {})); c += 1; }
    else if (s === "suph" && tip === "customer") l.push(A.supheli(ara(), sec([50, 100])));
    else { l.push(A.kayit(ara(), gir, t())); e += 1; }
  }
  if (f && sans(0.35)) { l.push(A.iade("03.01", Math.floor(r() * f), sec([50, 100]))); i += 1; }
  // yeni yıl
  let gy = 6; const ocak = () => { const x = `${String(Math.min(gy, 30)).padStart(2, "0")}.01`; gy += 1 + Math.floor(r() * 6); return x; };
  let yeniF = 0;
  for (let n = 2 + Math.floor(r() * 5); n > 0; n -= 1) {
    const d = ocak(); const s = sec(["tah", "bagli", "bagli", "kartno", "oneri", "oneri", "kart0", "iade", "iade", "iadeiptal", "iadeiptal", "cekdon", "cektah", "sil", "kpsil", "kpduz", "vade", "yenifat", "ters", "coz", "suph", "geri", "kartad"]);
    const kk = k ? Math.floor(r() * k) : 0;
    if (s === "bagli" && f) l.push(A.faturaya(d, Math.floor(r() * f), sec([30, 50, 100])));
    else if (s === "kartno" && k) l.push(A.karttan(d, kk, sec([1, 2, 3]), sec([30, 50, 100])));
    else if (s === "oneri" && k) l.push(A.oneriyle(d, kk));
    else if (s === "kart0" && k) l.push(A.karttan(d, kk, 0, sec([50, 100, 300])));
    else if (s === "iade" && f) { l.push(A.iade(d, Math.floor(r() * f), sec([50, 100]))); i += 1; }
    else if (s === "iadeiptal" && i) l.push(A.iadeIptal(d, i - 1));
    else if (s === "cekdon" && c) l.push(A.cekIs(d, 0, "bounce"));
    else if (s === "cektah" && c) l.push(A.cekIs(d, 0, "collect"));
    else if (s === "sil") l.push(A.kayitSil(d, -1));
    else if (s === "kpsil") l.push(A.kpSil(d, -1));
    else if (s === "kpduz") l.push(A.kpDuzenle(d, -1, sec([20, 40]), d));
    else if (s === "vade" && k) l.push(A.vade(d, kk, 2, sec(["25.04", "12.01"])));
    else if (s === "yenifat") { l.push(A.fatura(d, sec([100, 200]), sec(["20.01", "10.02"]), { tur })); f += 1; yeniF += 1; }
    else if (s === "ters") { l.push(A.fatura(d, sec([100, 200]), sec(["20.01", "10.02"]), { tur: tur === "sale" ? "purchase" : "sale" })); f += 1; }
    else if (s === "coz") l.push(A.supheliCoz(d));
    else if (s === "suph" && tip === "customer") l.push(A.supheli(d, 50));
    else if (s === "geri") { l.push(A.kayit(d, cik, 40)); }
    else if (s === "kartad" && k) l.push(A.kartAd(d, kk, "Yeni Ad"));
    else l.push(A.kayit(d, gir, t()));
  }
  return { tip, adim: sirala(l) };
}
const H = Object.fromEntries(Array.from({ length: CARI }, (_, n) => [`R${TOHUM}x${n}`, hucre()]));
H.DZ = [A.kayit("10.12", "debt", 700, { dueDate: "10.01" })];
const okumalar = (process.env.OKU || "06.01,12.01,13.01,20.01,21.01,31.01,20.03").split(",");
const yn = process.env.YENILESIZ ? {} : {
  "13.01": ({ side, company }) => yenile(side, company),
  "21.01": ({ side, company, O }) => yenile(side, company, { isler: async q => { const x = await q.api.put(q.w(`accounts/${O.DZ.C}/entries/${O.DZ.e[0]}`), { kind: "debt", amount: "900", date: "2026-12-10", note: "düz", dueDate: "2027-01-10", method: "cash" }); if (x.status !== 200) throw new Error(`düzeltme ${x.status}`); } }),
};
const i = await yurut({ devirli: false, hucreler: H, okumalar }); const d = await yurut({ devirli: true, hucreler: H, okumalar, yenileler: yn });
writeFileSync(`/root/destek-ortam/dk-para-3/${process.env.CIKTI || `rast${TOHUM}`}.json`, JSON.stringify({ i, d }, null, 1));
console.log(JSON.stringify(d.yenile).slice(0, 1500)); console.log(JSON.stringify(i.mutabakat), JSON.stringify(d.mutabakat));
const kisa = y => y.replace(/ → ret (\d+) (\S*).*/, " → ret $1 $2");
let n = 0, tam = 0;
for (const no in H) {
  if (no === "DZ") continue;
  const yf = i.yanit[no].map((x, m) => [kisa(x), kisa(d.yanit[no][m])]).filter(([x, y]) => x !== y); tam += i.yanit[no].filter(x => /tamam/.test(x)).length;
  const ff = Object.keys(i.okuma).flatMap(g => fark(i.okuma[g][no], d.okuma[g][no]).map(z => `${g} ${z}`));
  if (yf.length || ff.length) { n += 1; console.log(`#### ${no} (${H[no].tip}): ${i.yanit[no].map(kisa).join(" · ")}`); for (const [x, y] of yf) console.log(`  YANIT ikiz ${x} | devirli ${y}`); ff.slice(0, 6).forEach(z => console.log(`  ${z}`)); if (ff.length > 6) console.log(`  … ${ff.length} fark`); }
}
console.log(`farklı cari ${n}/${CARI}, başarılı adım ${tam}`);
