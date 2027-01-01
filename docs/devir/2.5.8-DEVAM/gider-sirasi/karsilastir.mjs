// dizi.mjs çıktılarının düzelen / bozulan sayımı. Kullanım: node karsilastir.mjs <yol 1|2> <çıktı.json> [...]
import { readFileSync } from "node:fs";
const [yol, ...files] = process.argv.slice(2);
const rows = files.flatMap(f => JSON.parse(readFileSync(f)).map(r => ({ ...r, f: f.split("/").pop() })));
const iyi = rows.filter(r => !r.hata);
const ayni = (x, y, full) => x.bakiye === y.bakiye && (!full || (x.gecikmis === y.gecikmis && Object.keys(y.gider).every(k => x.gider[k] === y.gider[k])));
const T = {}, ornek = {};
for (const ref of ["r1", "r2"]) for (const full of [false, true]) {
  const ad = `${ref} ${full ? "tam" : "bakiye"}`;
  const s = { dizi: 0, eskiDogru: 0, yeniDogru: 0, duzelen: 0, bozulan: 0, yaklasan: 0, uzaklasan: 0 };
  for (const r of iyi) {
    const y = r[`v${yol}`], e = r.v, o = r[ref];
    const ed = ayni(e, o, full), yd = ayni(y, o, full);
    s.dizi += 1; s.eskiDogru += ed; s.yeniDogru += yd;
    if (!ed && yd) s.duzelen += 1;
    const not = ad => (ornek[ad] ||= []).push(`${r.f}#${r.i}`);
    if (ed && !yd) { s.bozulan += 1; not(`${ad} bozulan`); }
    if (!ed && !yd) { const d = Math.abs(y.bakiye - o.bakiye) - Math.abs(e.bakiye - o.bakiye); if (d < 0) s.yaklasan += 1; if (d > 0) { s.uzaklasan += 1; not(`${ad} uzaklaşan`); } }
  }
  T[ad] = s;
}
for (const r of iyi) r.n = r[`n${yol}`];
if (iyi[0]?.n) console.log(`sıra: yeni kodda karışık sıra = eskiden yeniye ${iyi.filter(r => ayni(r[`v${yol}`], r.n, true)).length} / ${iyi.length} (bugünkü kodda ${iyi.filter(r => ayni(r.v, r.r1, true)).length}); eskiden yeniye işaretlemenin sonucu değişen ${iyi.filter(r => !ayni(r.n, r.r1, true)).length}, bunlardan bugün baştan işaretliyle aynı olup bozulan ${iyi.filter(r => ayni(r.r1, r.r2, true) && !ayni(r.n, r.r2, true)).length}, düzelen ${iyi.filter(r => !ayni(r.r1, r.r2, true) && ayni(r.n, r.r2, true)).length}`);
for (const [ad, s] of Object.entries(T)) console.log(ad.padEnd(10), JSON.stringify(s));
// İki ölçünün birbirini tuttuğu diziler (sonraki tarihli borca giden pay — S-PG-6 — ikisini ayırmıyor): burada sonuç tartışmasızdır.
{ const k = iyi.filter(r => ayni(r.r1, r.r2, true)); const say = (e, y) => k.filter(r => ayni(r.v, r.r1, true) === e && ayni(r[`v${yol}`], r.r1, true) === y); console.log(`iki ölçü aynı: ${k.length} dizi, düzelen ${say(false, true).length}, bozulan ${say(true, false).map(r => `${r.f}#${r.i}`).join(" ") || 0}, ikisinde de farklı ${say(false, false).length}`); }
// Asıl hüküm: bugün iki ölçüden birini (bakiye, gecikmiş ve her giderle) tutarken yenide hiçbirini tutmayan = bozulan; tersi = düzelen.
{ const dogru = (r, x) => ayni(x, r.r1, true) || ayni(x, r.r2, true); const g = iyi.map(r => [r, dogru(r, r.v), dogru(r, r[`v${yol}`])]); console.log(`HÜKÜM: düzelen ${g.filter(([, e, y]) => !e && y).length}, bozulan ${g.filter(([, e, y]) => e && !y).map(([r]) => `${r.f}#${r.i}`).join(" ") || 0}; doğru ${g.filter(x => x[1]).length} → ${g.filter(x => x[2]).length} / ${iyi.length}`); }
const degisen = iyi.filter(r => JSON.stringify(r.v) !== JSON.stringify(r[`v${yol}`]));
console.log(`yol ${yol}: toplam ${rows.length}, koşulamayan ${rows.length - iyi.length}, sonucu değişen ${degisen.length}, reddi değişen ${iyi.filter(r => r.retFark).length}, nedenler ${JSON.stringify([...new Set(rows.filter(r => r.hata).map(r => r.hata.slice(0, 120)))].slice(0, 4))}`);
for (const [n, ad] of [[0, "kutuyu çevir + geri çevir"], [1, "borcun tarihini ileri al + geri al"], [2, "geriye tarihli işaretli ödeme yaz + sil"]]) { const r = iyi.filter(r => r.ikiz?.length === 3 && r[`ikiz${yol}`]?.length === 3); if (r.length) console.log(`ikiz, ${ad}: ${r.length} dizi, eskide aynı ${r.filter(x => x.ikiz[n]).length}, yenide aynı ${r.filter(x => x[`ikiz${yol}`][n]).length}, bozulan ${r.filter(x => x.ikiz[n] && !x[`ikiz${yol}`][n]).map(x => `${x.f}#${x.i}`).slice(0, 8).join(" ") || 0}`); }
for (const [ad, l] of Object.entries(ornek)) console.log(ad, l.length, l.slice(0, 10).join(" "));
