// 2.5.4 — yurt dışı numara kuralının ÜÇ yeri aynı tabloyla: kart (hof-workspace extractPhones), resim penceresi (hof-doc-share numaralar + numaraOku), sunucu (alici.mjs waNumber).
// Kullanım: node ortak-tablo.mjs <yeni ağaç> <eski ağaç>
import fs from "node:fs";
import vm from "node:vm";
const [YENI, ESKI] = process.argv.slice(2);
const kart = kok => {
  const s = fs.readFileSync(`${kok}/client/assets/hof-workspace.js`, "utf8");
  const son = s.indexOf("const openWhatsApp =");
  const adlar = ["const PHONE_GAP =", "const turkishPhone =", "const extractPhones ="].map(a => s.indexOf(a)).filter(i => i > 0);
  return vm.runInNewContext(`(() => { ${s.slice(Math.min(...adlar), son)}; return extractPhones; })()`);
};
const resim = kok => {
  const s = fs.readFileSync(`${kok}/client/assets/hof-doc-share.js`, "utf8");
  const a = s.indexOf("/* MI2-NUMARA-BASLA */"), b = s.indexOf("/* MI2-NUMARA-BITIS */");
  return vm.runInNewContext(`(() => { ${s.slice(a, b)}; return { numaralar: typeof numaralar === "function" ? numaralar : null, numaraOku }; })()`);
};
const { waNumber } = await import(`${YENI}/server/lib/whatsapp/alici.mjs`);
const yeni = kart(YENI), eski = kart(ESKI), r = resim(YENI);
const pencere = yazi => (process.env.TEK ? yeni(yazi, { strict: true }) : r.numaralar(yazi));
const T = "905001112233";
// [yazı, kart ve pencere listesinin beklediği (dizi), kutunun / sunucunun beklediği (tek numara; "" = geçersiz; undefined = sorulmaz)]
const TABLO = [
  ["0500 111 22 33", [T], T], ["05001112233", [T], T], ["500 111 22 33", [T], T], ["5001112233", [T], T], ["+90 500 111 22 33", [T], T], ["+905001112233", [T], T],
  ["0090 500 111 22 33", [T], T], ["00905001112233", [T], T], ["90 500 111 22 33", [T], T], ["(0500) 111 22 33", [T], T], ["0500-111-22-33", [T], T], ["0500.111.22.33", [T], T],
  ["+500 111 22 33", [T], T], ["+5001112233", [T], T], ["00500 111 22 33", [T], T], ["+0500 111 22 33", [T], T],
  ["+53 5001 1122", ["5350011122".slice(0, 10)], "5350011122"], ["+47 912 34 567", ["4791234567"], "4791234567"], ["+45 20 12 34 56", ["4520123456"], "4520123456"],
  ["+51 987 654 321", ["51987654321"], "51987654321"], ["+56 9 8765 4321", ["56987654321"], "56987654321"], ["0047 912 34 567", ["4791234567"], "4791234567"],
  ["+49 1512 3456789", ["4915123456789"], "4915123456789"], ["+1 (505) 123-4567", ["15051234567"], "15051234567"], ["+44 7911 123456", ["447911123456"], "447911123456"],
  ["+ 49 1512 3456789", ["4915123456789"], undefined], ["00 49 1512 3456789", ["4915123456789"], undefined], ["(+49) 1512 3456789", ["4915123456789"], undefined],
  ["3+1 0500 111 22 33", [T], undefined], ["3+1 daire 0500 111 22 33", [T], undefined], ["2+1, 0500 111 22 33", [T], undefined], ["4+2 05001112233", [T], undefined], ["3+1 500 111 22 33", [T], undefined],
  ["3 + 1 0500 111 22 33", [T], undefined], ["3+ 1 0500 111 22 33", [T], undefined], ["3 +1 0500 111 22 33", [T], undefined], ["3+1\t0500 111 22 33", [T], undefined], ["ODA 3+1 - 0500 111 22 33", [T], undefined],
  ["3+1 +49 1512 3456789", ["4915123456789"], undefined], ["1.250,00 0500 111 22 33", [T], undefined], ["09:00 0500 111 22 33", [T], undefined], ["1.250.000 0500 111 22 33", [T], undefined],
  ["0500 111 22 33 / 0500 444 55 66", [T, "905004445566"], undefined], ["0500 111 22 33 - 0500 444 55 66", [T, "905004445566"], undefined],
  ["+49 1512 3456789 - 0500 111 22 33", ["4915123456789", T], undefined], ["+49 1512 3456789 / 0500 111 22 33", ["4915123456789", T], undefined], ["0500 111 22 33 / +49 1512 3456789", [T, "4915123456789"], undefined],
  ["+49 1512 3456789, 0500 111 22 33", ["4915123456789", T], undefined], ["Tel: 0500 111 22 33 dahili 12", [T], undefined], ["0212 555 11 22", [], ""], ["0212 555 11 22 / 0500 111 22 33", [T], undefined],
  ["3+1\n0500 111 22 33", [T], undefined], ["120 m2 3+1 0500 111 22 33", [T], undefined], ["Kat 5+ 0500 111 22 33", [T], undefined], ["A+ 0500 111 22 33", [T], undefined], ["A+ 500 111 22 33 2+1", [T], undefined], ["A++ 500 111 22 33", [T], undefined], ["Tel:+49 1512 3456789", ["4915123456789"], undefined], ["Tel+49 1512 3456789", ["4915123456789"], undefined], ["0500 111 22 33 +49 1512 3456789", [T, "4915123456789"], undefined], ["+47 912 34 567 0500 111 22 33", ["4791234567", T], undefined], ["+49 1512 3456789 3+1", ["4915123456789"], undefined], ["+49 1512 3456789 3 + 1", ["4915123456789"], undefined], ["+47 912 34 56 12 2+1", ["479123456 12".replace(" ", "")], undefined], ["+593 987 65 43 21", ["593987654321"], "593987654321"], ["+502 1234 5678", ["50212345678"], "50212345678"], ["No 3 +49 1512 3456789", ["4915123456789"], undefined], ["+90 212 555 11 22", [], ""], ["+ 90 500 111 22 33", [T], undefined], ["+49 1512 3456789\n12", ["4915123456789"], undefined], ["TC 12345678901 0500 111 22 33", [T], undefined],
];
let fark = 0;
const y = d => JSON.stringify([...d]);
for (const [yazi, liste, tek] of TABLO) {
  const k = [...yeni(yazi)], e = [...eski(yazi)], w = [...pencere(yazi)];
  const sat = [];
  if (y(k) !== y(liste)) sat.push(`KART ${y(k)}`);
  if (y(w) !== y(liste)) sat.push(`PENCERE ${y(w)}`);
  if (tek !== undefined) {
    const kutu = r.numaraOku(yazi).no || "", s = waNumber(yazi), sn = s.valid ? s.wa : "";
    if (kutu !== tek) sat.push(`KUTU ${kutu || r.numaraOku(yazi).hata}`);
    if (sn !== tek) sat.push(`SUNUCU ${sn || s.reason}`);
  }
  if (sat.length) { fark++; console.log(`FARK ${JSON.stringify(yazi)} beklenen ${y(liste)}${tek === undefined ? "" : ` / ${tek}`} → ${sat.join(" · ")} | eski kart ${y(e)}`); }
}
// Türk numarası kuralı değişmedi: + / 00 ile ülke kodu yazılmamış her yazıda kart eski = yeni (tohumlu, 60.000 yazı)
let t = 254, eskiFark = 0, sayac = 0; const rnd = n => (t = (t * 48271) % 2147483647) % n;
const on = ["", "", "A++ ", "B+ ", "3 +1 ", "3 + 1 ", "4+ 1 ", "(eşi) ", "/ ", "+ ", "3+1 ", "2+1 daire ", "1.250,00 ", "09:00 ", "Tel ", "A+ ", "120 m2 ", "No: 12 ", "TL 1.500.000 ", "3+1, ", "5+1\t", "4+1\n", "kat 3 + çatı ", "12/2026 ", "%20+KDV "], ara = ["", " ", "-", ".", " - ", "  "], son = ["", " ", " Ahmet", " / 0500 222 33 44", ", 3+1", " (eşi)", " dahili 3", " 2+1"];
const ornek = [];
for (let i = 0; i < 60000; i++) {
  const p = ["", "0", "+90", "+90 ", "90 ", "0090 ", "(0"][rnd(7)], a = ara[rnd(6)];
  const no = `${p}5${rnd(6)}${rnd(10)}${p === "(0" ? ")" : ""}${a}${100 + rnd(900)}${a}${10 + rnd(90)}${a}${10 + rnd(90)}`;
  const yazi = `${on[rnd(on.length)]}${no}${son[rnd(son.length)]}`;
  const a1 = y(eski(yazi)), b1 = y(yeni(yazi)); sayac++;
  if (a1 !== b1) { eskiFark++; if (ornek.length < 12) ornek.push(`${JSON.stringify(yazi)} eski ${a1} yeni ${b1} pencere ${y(pencere(yazi))}`); }
}
console.log(`tablo ${TABLO.length} satır · fark ${fark} | Türk numarası ${sayac} yazı · eski ≠ yeni ${eskiFark}`);
for (const o of ornek) console.log("  ", o);
process.exit(fark || eskiFark ? 1 : 0);
