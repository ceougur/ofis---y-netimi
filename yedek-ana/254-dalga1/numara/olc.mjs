// Dar kontrolün (dk-tablo) kodu görmeyen üreteciyle 64.000 yazı: eski (2.5.3) · önceki (ab68930ec) · yeni ağaç. Kullanım: node olc.mjs <yeni ağaç>
import { readFileSync } from "node:fs"; import vm from "node:vm";
const YENI = process.argv[2] || "/root/destek-ortam/ana-yk/dalga1b-254", ONCE = "/root/destek-ortam/ana-yk/dalga1b-eski", ESKI = "/root/destek-ortam/ana-yk/son3";
const oku = (kok, bas) => { const m = readFileSync(`${kok}/client/assets/hof-workspace.js`, "utf8"), a = m.indexOf(bas), b = Math.min(...["  const openWhatsApp = ", "  // Kayıt kartındaki numaralar"].map(s => m.indexOf(s, a)).filter(i => i > 0)); return vm.runInNewContext(`(()=>{${m.slice(a, b)};return extractPhones})()`); };
const eski = oku(ESKI, "  const extractPhones = "), once = oku(ONCE, "  const PHONE_GAP = "), yeni = oku(YENI, "  const PHONE_GAP = ");
const L = JSON.parse(readFileSync("/root/destek-ortam/dk-tablo/e/yazi.json", "utf8")); const J = JSON.stringify;
const say = { bakilan: 0, onceYanlis: 0, yeniYanlis: 0, duzelen: 0, bozulan: 0, turkBakilan: 0, turkFarkOnce: 0, turkFarkYeni: 0, ilkYanlisOnce: 0, ilkYanlisYeni: 0 }; const boz = {}, kal = {}, turk = {}, ilk = {};
const ekle = (o, k, x) => { (o[k] ||= { n: 0, ornek: x }).n += 1; };
for (const x of L) {
  const e = [...eski(x.t)], o = [...once(x.t)], y = [...yeni(x.t)], satir = x.t.includes("\n");
  const yab = /yab|unut/.test(x.sig), kod = x.sig.includes("kod");
  if (!yab && !satir && !kod && x.tur !== "karmasa") { say.turkBakilan++; if (J(e) !== J(o)) say.turkFarkOnce++; if (J(e) !== J(y)) { say.turkFarkYeni++; ekle(turk, x.sig, [x.t, x.truth, e, y]); } }
  if (!x.truth || kod) continue; say.bakilan++; const t = J(x.truth), a = J(o) === t, b = J(y) === t;
  if (!a) say.onceYanlis++; if (!b) { say.yeniYanlis++; ekle(kal, x.sig, [x.t, x.truth, e, y]); } if (!a && b) say.duzelen++; if (a && !b) { say.bozulan++; ekle(boz, x.sig, [x.t, x.truth, e, y]); }
  if (x.truth.length && e[0] === x.truth[0]) { if (o[0] !== x.truth[0]) say.ilkYanlisOnce++; if (y[0] !== x.truth[0]) { say.ilkYanlisYeni++; ekle(ilk, x.sig, [x.t, x.truth, e, y]); } }
}
console.log(J(say)); for (const [ad, o] of Object.entries({ "TÜRK FARKI": turk, "İLK NUMARA eskide doğru, şimdi yanlış": ilk, BOZULAN: boz, KALAN: kal })) { console.log("==", ad); for (const [k, v] of Object.entries(o).sort((a, b) => b[1].n - a[1].n).slice(0, 14)) console.log(`  ${v.n} ${k} | ${J(v.ornek)}`); }
const el = ["0212 555 00 12 - 0532 111 22 33", "444 00 12 - 0532 111 22 33", "0212 555 00 12-0532 111 22 33", "TR12 0020 5000 0012 3456 7800 01", "0012345678", "Kapı 0012 - 0532 111 22 33", "Kapı 0012 0532 111 22 33", "0212 555 00 12 0049 151 23456789", "0532 111 22 33 0049 151 23456789", "0212 555 00 12 - 0049 151 23456789", "0049 (0) 151 23456789", "(0049) 151 23456789", "Tel:0049 1512 3456789"];
for (const t of el) console.log(J({ t, eski: [...eski(t)], once: [...once(t)], yeni: [...yeni(t)] }));
