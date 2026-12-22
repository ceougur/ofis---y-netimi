// 2.5.4 (EH-1, EH-3, MI-2): yurt dışı numara kuralının üç yeri AYNI tabloyla — kart düğmesi, seçilen resimler penceresi, sunucu. Türk numarasının kartta okunuşu
// 2.5.3 ile aynı kalır (tohumlu karşılaştırma; eski okuyucu aşağıda aynen). Kural: "+" ya da "00" + ülke kodu → rakamları olduğu gibi; oda sayısı ("3+1"),
// tutar ("1.250,00"), saat ("09:00") ve enerji sınıfı ("A+") ülke kodu değildir; "+500 111 22 33" 90'ı unutulmuş Türk cebidir, "+53 5001 1122" değildir.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { kartNumaralari, kutuNumarasi, pencereNumaralari, sunucuNumarasi } from "./fixtures/numara-okuyucular.mjs";

const T = "905001112233";
const T2 = "905004445566";
const D = "4915123456789";

// Tek numara yazılmış hücre: dört okuyucu da aynı sonucu verir ("" = numara yok / geçersiz).
const TEK = [
  ["0500 111 22 33", T], ["05001112233", T], ["500 111 22 33", T], ["5001112233", T], ["+90 500 111 22 33", T], ["+905001112233", T], ["0090 500 111 22 33", T],
  ["00905001112233", T], ["90 500 111 22 33", T], ["(0500) 111 22 33", T], ["0500-111-22-33", T], ["0500.111.22.33", T],
  ["+500 111 22 33", T], ["+5001112233", T], ["00500 111 22 33", T], ["+0500 111 22 33", T],
  ["+53 5001 1122", "5350011122"], ["+47 912 34 567", "4791234567"], ["+45 20 12 34 56", "4520123456"], ["+51 987 654 321", "51987654321"], ["+56 9 8765 4321", "56987654321"],
  ["0047 912 34 567", "4791234567"], ["+49 1512 3456789", D], ["0049 1512 3456789", D], ["+1 (505) 123-4567", "15051234567"], ["+44 7911 123456", "447911123456"],
  ["+593 987 65 43 21", "593987654321"], ["+502 1234 5678", "50212345678"], ["0212 555 11 22", ""], ["+90 212 555 11 22", ""], ["+1234567", ""], ["", ""],
];
// Başka yazıyla birlikte: kart ve pencere (okudukları alan serbest yazıdır).
const YAZI = [
  ["3+1 0500 111 22 33", [T]], ["3+1 daire 0500 111 22 33", [T]], ["2+1, 0500 111 22 33", [T]], ["4+2 05001112233", [T]], ["3+1 500 111 22 33", [T]], ["3 + 1 0500 111 22 33", [T]],
  ["3+ 1 0500 111 22 33", [T]], ["3 +1 0500 111 22 33", [T]], ["3+1\t0500 111 22 33", [T]], ["3+1\n0500 111 22 33", [T]], ["ODA 3+1 - 0500 111 22 33", [T]], ["120 m2 3+1 0500 111 22 33", [T]],
  ["3+1 +49 1512 3456789", [D]], ["+49 1512 3456789 3+1", [D]], ["+49 1512 3456789 3 + 1", [D]], ["No 3 +49 1512 3456789", [D]],
  ["A+ 0500 111 22 33", [T]], ["A+ 500 111 22 33 2+1", [T]], ["A++ 500 111 22 33", [T]], ["Kat 5+ 0500 111 22 33", [T]], ["Tel:+49 1512 3456789", [D]], ["Tel+49 1512 3456789", [D]],
  ["1.250,00 0500 111 22 33", [T]], ["1.250.000 0500 111 22 33", [T]], ["09:00 0500 111 22 33", [T]], ["0500 111 22 33 dahili 12", [T]],
  ["+ 49 1512 3456789", [D]], ["00 49 1512 3456789", [D]], ["(+49) 1512 3456789", [D]], ["+ 90 500 111 22 33", [T]], ["+49 1512 3456789\n12", [D]],
  ["0500 111 22 33 / 0500 444 55 66", [T, T2]], ["0500 111 22 33 - 0500 444 55 66", [T, T2]], ["0500 111 22 33 · 0500 111 22 33", [T]],
  ["+49 1512 3456789 - 0500 111 22 33", [D, T]], ["+49 1512 3456789 / 0500 111 22 33", [D, T]], ["+49 1512 3456789, 0500 111 22 33", [D, T]], ["+49 1512 3456789 0500 111 22 33", [D, T]],
  ["+47 912 34 567 0500 111 22 33", ["4791234567", T]], ["0500 111 22 33 / +49 1512 3456789", [T, D]], ["0500 111 22 33 +49 1512 3456789", [T, D]], ["0212 555 11 22 / 0500 111 22 33", [T]],
  ["A+ 212 555 11 22 / 0500 111 22 33", [T]], ["+49 1512 3456789 - 12", [D]],
];
// 2.5.3'ün kart okuyucusu (v2.5.3 client/assets/hof-workspace.js, AYNEN).
const eskiKart = text => {
  const matches = String(text || "").match(/(?:\+?90[\s().-]*)?(?:0?5\d{2}|5\d{2})[\s().-]*\d{3}[\s().-]*\d{2}[\s().-]*\d{2}/g) || [];
  return [...new Set(matches.map(value => {
    const digits = value.replace(/\D/g, "");
    return digits.startsWith("90") ? digits : digits.startsWith("0") ? `9${digits}` : `90${digits}`;
  }).filter(value => value.length === 12))];
};

describe("Telefon yazısı → WhatsApp numarası (tek kural, üç yer)", () => {
  it("tek numara: kart, pencere, 'Kime?' kutusu ve sunucu aynı sonucu verir", () => {
    for (const [yazi, beklenen] of TEK) {
      const liste = beklenen ? [beklenen] : [];
      assert.deepEqual(kartNumaralari(yazi), liste, `kart: ${yazi}`);
      assert.deepEqual(pencereNumaralari(yazi), liste, `pencere: ${yazi}`);
      assert.equal(kutuNumarasi(yazi), beklenen, `kutu: ${yazi}`);
      assert.equal(sunucuNumarasi(yazi), beklenen, `sunucu: ${yazi}`);
    }
  });

  it("numara başka yazının içinde: oda sayısı, tutar, saat, enerji sınıfı ülke kodu sayılmaz; iki numara karışmaz", () => {
    for (const [yazi, beklenen] of YAZI) {
      assert.deepEqual(kartNumaralari(yazi), beklenen, `kart: ${yazi}`);
      assert.deepEqual(pencereNumaralari(yazi), beklenen, `pencere: ${yazi}`);
    }
  });

  it("pencere bitişiğinde başka rakam olan yazıyı numara saymaz (kart 2.5.3'teki gibi okur)", () => {
    for (const yazi of ["0500 111 22 333", "10500111223", "15001112233", "25312345678"]) assert.deepEqual(pencereNumaralari(yazi), [], yazi);
    assert.deepEqual(kartNumaralari("0500 111 22 333"), eskiKart("0500 111 22 333"));
  });

  it("Türk numarasının kartta okunuşu 2.5.3 ile aynı (60.000 tohumlu yazı)", () => {
    let durum = 254;
    const sec = dizi => dizi[(durum = (durum * 48271) % 2147483647) % dizi.length];
    const hane = n => Array.from({ length: n }, () => sec("0123456789")).join("");
    const ON = ["", "", "3+1 ", "2+1 daire ", "3 + 1 ", "3 +1 ", "4+ 1 ", "5+1\t", "4+1\n", "3+1, ", "A+ ", "A++ ", "B+ ", "+ ", "/ ", "(eşi) ", "Tel ", "1.250,00 ", "09:00 ", "120 m2 ", "No: 12 ", "TL 1.500.000 ", "12/2026 ", "%20+KDV "];
    const SON = ["", " ", " Ahmet", " / 0500 222 33 44", ", 3+1", " (eşi)", " dahili 3", " 2+1"];
    for (let i = 0; i < 60_000; i += 1) {
      const bas = sec(["", "0", "+90", "+90 ", "90 ", "0090 ", "(0"]);
      const ara = sec(["", " ", "-", ".", " - ", "  "]);
      const yazi = `${sec(ON)}${bas}5${hane(2)}${bas === "(0" ? ")" : ""}${ara}${hane(3)}${ara}${hane(2)}${ara}${hane(2)}${sec(SON)}`;
      assert.deepEqual(kartNumaralari(yazi), eskiKart(yazi), JSON.stringify(yazi));
    }
  });
});
