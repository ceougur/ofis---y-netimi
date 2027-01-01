// 2.5.4 (EH-1, EH-3, MI-2): telefon yazısı → WhatsApp numarası.
// KART (WhatsApp / Telefon düğmesi) ve seçilen resimler penceresi: "+" olmayan her yazı 2.5.3 ile BİREBİR aynı okunur (eski okuyucu aşağıda aynen); "+" ve ülke
// koduyla yazılmış numara rakamlarıyla olduğu gibi eklenir. "00" ile yazılmış yurt dışı numara kartta tanınmaz (kullanıcı 22.12.2026: "enerjimizi oraya çok
// sarfetmeyelim"). TEK NUMARALIK alanlar (pencerenin 'Kime?' kutusu, sunucudaki cari telefonu) "00"ı da ülke kodu sayar.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { phoneKeys } from "../server/lib/offer-input.mjs";
import { kartNumaralari, kutuNumarasi, pencereNumaralari, sunucuNumarasi } from "./fixtures/numara-okuyucular.mjs";

const T = "905001112233";
const T2 = "905004445566";
const D = "4915123456789";

// 2.5.3'ün kart okuyucusu (v2.5.3 client/assets/hof-workspace.js, AYNEN).
const eskiKart = text => {
  const matches = String(text || "").match(/(?:\+?90[\s().-]*)?(?:0?5\d{2}|5\d{2})[\s().-]*\d{3}[\s().-]*\d{2}[\s().-]*\d{2}/g) || [];
  return [...new Set(matches.map(value => {
    const digits = value.replace(/\D/g, "");
    return digits.startsWith("90") ? digits : digits.startsWith("0") ? `9${digits}` : `90${digits}`;
  }).filter(value => value.length === 12))];
};
// Tek fark: 90 ile biten sabit hattın arkasındaki cep ("0212 555 00 90 - 0500 111 22 33"). 2.5.3 o "90"ı ülke kodu sanıp numarayı kaybediyordu, şimdi bulunur.
const kartBeklenen = text => {
  const matches = String(text || "").match(/(?:\+?90[\s().-]*)?(?:0?5\d{2}|5\d{2})[\s().-]*\d{3}[\s().-]*\d{2}[\s().-]*\d{2}/g) || [];
  const beklenen = [...new Set(matches.map(value => `90${value.replace(/\D/g, "").slice(-10)}`))];
  const eski = eskiKart(text);
  assert.ok(eski.every(numara => beklenen.includes(numara)), `2.5.3'ün bulduğu her numara beklenir: ${text}`);
  if (!matches.some(value => /^\+?90[\s().-]*0/.test(value))) assert.deepEqual(eski, beklenen, text);
  return beklenen;
};

// Tek numara yazılmış alan ("" = numara yok / geçersiz). "00" ile başlayanı kart ve pencere 2.5.3'teki gibi okur; öbürlerinde dört okuyucu aynı sonucu verir.
const TEK = [
  ["0500 111 22 33", T], ["05001112233", T], ["500 111 22 33", T], ["5001112233", T], ["+90 500 111 22 33", T], ["+905001112233", T], ["0090 500 111 22 33", T],
  ["00905001112233", T], ["90 500 111 22 33", T], ["(0500) 111 22 33", T], ["0500-111-22-33", T], ["0500.111.22.33", T],
  ["+500 111 22 33", T], ["+5001112233", T], ["00500 111 22 33", T], ["+0500 111 22 33", T],
  ["+53 5001 1122", "5350011122"], ["+47 912 34 567", "4791234567"], ["+45 20 12 34 56", "4520123456"], ["+51 987 654 321", "51987654321"], ["+56 9 8765 4321", "56987654321"],
  ["0047 912 34 567", "4791234567"], ["+49 1512 3456789", D], ["0049 1512 3456789", D], ["+1 (505) 123-4567", "15051234567"], ["+44 7911 123456", "447911123456"],
  ["+593 987 65 43 21", "593987654321"], ["+502 1234 5678", "50212345678"], ["+5511 912 345 678", "5511912345678"], ["+5511912345678", "5511912345678"],
  ["0212 555 11 22", ""], ["+90 212 555 11 22", ""], ["+1234567", ""], ["", ""],
  // 2.5.5 E5: ülke kodundan hemen sonraki "(0)" numaraya girmez; "(06)", parantezsiz 0, içerideki başka "(0)" ve ülke kodsuz yazılış aynen.
  ["+49 (0) 1512 3456789", D], ["+44 (0)7500 123456", "447500123456"], ["+90 (0) 500 111 22 33", T], ["0049 (0) 1512 3456789", D], ["0090 (0) 500 111 22 33", T], ["+(49) (0) 1512 3456789", D],
  ["+49(0)15123456789", D], ["+593 (0) 987 65 43 21", "593987654321"], ["+53 (0) 5001 1122", "5350011122"],
  // 2.5.8 (S-258-22 = A): bitmiş yurt dışı numaranın sonundaki "(2)" ve "-12" numaraya girmez; kısa numaranın son öbeği, parantezli alan kodu ve Türk numarası aynen okunur.
  ["+49 1512 3456789 (2)", D], ["+49 1512 3456789(2)", D], ["+49 1512 3456789-12", D], ["0049 1512 3456789 (2)", D], ["0049 1512 3456789-12", D], ["+47 912 34 567 (2)", "4791234567"],
  ["+49 (0) 1512 3456789 (2)", D], ["+49 1512 34567-89", D], ["+33 6 12-34-56-78", "33612345678"], ["+1 (505) 123-4567 (12)", "15051234567"], ["+44 7911 123-456", "447911123456"],
  // Dar kontrol (31.12.2026): ek, ülkesinin boyuna ulaşmış her numarada atılır (Fransa 11, Norveç 10, Almanya 12 hane); boşluklu ve uzun tireyle, "+(49)" ve "+ 49" yazılışında da.
  ["+33 6 12 34 56 78-12", "33612345678"], ["+33 6 12 34 56 78 -12", "33612345678"], ["+33612345678-12", "33612345678"], ["+33 6 12 34 56 78 - 12", "33612345678"], ["+33 6 12 34 56 78-123", "33612345678"],
  ["+47 912 34 567-12", "4791234567"], ["+1 (505) 123-4567-12", "15051234567"], ["+7 912 345-67-89-12", "79123456789"], ["+44 7911 123456-12", "447911123456"], ["+380 50 123-45-67-1", "380501234567"],
  ["+49 1512 3456789 -12", D], ["+49 1512 3456789 - 12", D], ["+49 1512 3456789–12", D], ["+49 170 1234567-12", "491701234567"], ["+33 6 12 34 56 78-12 (2)", "33612345678"], ["+49 1512 3456789 (2) Ahmet", D],
  ["+(49) 1512 3456789 (2)", D], ["+ 49 1512 3456789 (2)", D], ["+(49) 1512 3456789-12", D], ["00 49 1512 3456789 (2)", D], ["+ 53 5001 1122", "5350011122"], ["+(53) 5001 1122", "5350011122"],
  // Numaranın kendi ayracı olan tire atılmaz: tireden öncesi daha kısadır.
  ["+7 912 345-67-89", "79123456789"], ["+380 50 123-45-67", "380501234567"], ["+994 50 123-45-67", "994501234567"], ["+44 7911 1234-56", "447911123456"], ["+48 501 23 45-67", "48501234567"],
  ["+49 170 12345-67", "491701234567"], ["+49 30 123456-78", "493012345678"], ["+43 664 12345-67", "436641234567"], ["+964 770 123 45-67", "9647701234567"], ["+45 20 12 34-56", "4520123456"],
  // Boyu olağandan uzun (Finlandiya, Meksika) ve kısa (Lübnan, Estonya, Maldivler) ülkeler.
  ["+358 457 123 45-67", "3584571234567"], ["+358 40 1234567-12", "358401234567"], ["+52 1 55 1234 56-78", "5215512345678"], ["+52 55 1234 5678-12", "525512345678"], ["+961 3 123 456 - 12", "9613123456"], ["+961 70 123 456-12", "96170123456"], ["+372 512 3456-12", "3725123456"], ["+960 771 2345-12", "9607712345"],
  // İkinci dar kontrol (31.12.2026): on üç haneli Benin ve Laos cebinin son öbeği kesilmez, on haneli Küba numarasının eki atılır.
  ["+229 01-97-12-34-56", "2290197123456"], ["+229 01 97 12 34 56-12", "2290197123456"], ["+856 20 5512 34-56", "8562055123456"], ["+856 20 5512 3456 (2)", "8562055123456"], ["+53 5001 1122-12", "5350011122"], ["+53 5001 11-22", "5350011122"],
  // S-258-57 = A (bulgu 5): sözcükle, köşeli ayraçla ya da "/" ile yazılan not da numaraya girmez; uzun dahili numarada da.
  ["+33 6 12 34 56 78 dahili 12", "33612345678"], ["+33 6 12 34 56 78 dahili 1234", "33612345678"], ["0033 6 12 34 56 78 dahili 12", "33612345678"], ["+31 6 12345678 [2]", "31612345678"], ["+961 3 123 456 / 12", "9613123456"],
  ["+1 (505) 123-4567 x12", "15051234567"], ["+49 1512 3456789 #2", D], ["+49 1512 3456789 (2. hat)", D], ["+47 912 34 567-1234", "4791234567"], ["+47 912 34 567 (1234)", "4791234567"], ["+49 (0) 1512 3456789 dahili 12", D],
  // Boşluklu tire numaranın kendi ayracıysa numara tam okunur.
  ["+7 912 345 - 67 - 89", "79123456789"], ["+7 912 345 - 67 - 89 - 12", "79123456789"], ["+380 50 123 - 45 - 67", "380501234567"], ["+44 7911 - 123 - 456", "447911123456"], ["+49 1512 - 345 - 6789", D],
  // S-258-84: web sayfalarının özel tireleri (bölünmez, kısa, eksi, uzun) olağan tiredir; "+ 2 kişi" nottur.
  ["+7 495 123\u201145\u201167", "74951234567"], ["+7 495 123\u201045\u201067", "74951234567"], ["+7 495 123\u221245\u221267", "74951234567"], ["+7 495 123–45–67", "74951234567"], ["+33 6\u201112\u201134\u201156\u201178", "33612345678"],
  ["+49 1512 345\u20116789", D], ["+49 1512 3456789\u201112", D], ["+49 1512 3456789 \u2212 12", D], ["+1 505\u2011123\u20114567", "15051234567"], ["0500\u2011111\u201122\u201133", T], ["+90 500\u2011111\u201122\u201133", T],
  ["+33 6 12 34 56 78 + 2 kişi", "33612345678"], ["+33 6 12 34 56 78+2 kişi", "33612345678"], ["+49 1512 3456789 + 2 kişi", D], ["+47 912 34 567 + 1", "4791234567"], ["+500 111 22 33 + 2 kişi", T],
  // S-258-103 = A: soruda yazılan satırlar ve aynı sınıftan olanlar. Boyu belli ya da ülkesinin boyunu aşmış numaranın arkasındaki oda sayısı, "2 kişi", "· 12" ve ", 12" nottur; tanınmayan işaret bitmemiş
  // numarayı kesmez; "67+2 kişi"de 67 oda sayısı olamaz, numaranın son öbeğidir.
  ["+43 664 123456 10+2", "43664123456"], ["+43 664 1234567 10+2", "436641234567"], ["+593 987 65 43 21 + 2 kişi", "593987654321"], ["+595 981 12 34 56 + 2 kişi", "595981123456"], ["+593 987 65 43 21 2+1", "593987654321"],
  ["+593 987 65 43 21 2 kişi", "593987654321"], ["+49 1512 345·6789", D], ["+49 1512 345\u00AD6789", D], ["+33 6 12 34 56·78", "33612345678"], ["+33 6 12 34 56_78", "33612345678"], ["+43 664 123456 · 12", "43664123456"],
  ["+43 664 123456, 12", "43664123456"], ["+43 664 123456 + 2 kişi", "43664123456"], ["+376 312 345 (2)", "376312345"], ["+49 170 123 45 67+2 kişi", "491701234567"], ["+49 170 123 45 67 + 2 kişi", "491701234567"],
  ["+49 1512 3456789 2 kişi", D], ["+33 6 12 34 56 78 2 kişi", "33612345678"], ["+44 7911 123456 2 numara", "447911123456"], ["+994 50 123 45 67 2 kişi", "994501234567"], ["+49 1512 3456789 ve 2 kişi", D],
  ["+500 111 22 33 2 kişi", T], ["+500 111 22 33 12", T], ["+49 151 23 45 67 89 Ahmet", D], ["+380 50 123 45 67 Ahmet", "380501234567"], ["+49 1512 345 678 9", D],
  ["+33 6·12·34·56·78", "33612345678"], ["+49 1512 345\u200B6789", D], ["+7 495 123'45'67", "74951234567"], ["+33 6 12 34 56 78 · 12", "33612345678"], ["+49 1512 3456789\u202C", D], ["+47 912 34 567 & eşi 12", "4791234567"],
  // 2.5.5 F6: İtalya'da 0 numaranın parçasıdır.
  ["+39 (0)6 1234 5678", "390612345678"], ["0039 (0)6 1234 5678", "390612345678"], ["+(39) (0)6 1234 5678", "390612345678"],
  ["+39 (06) 1234 5678", "390612345678"], ["+39 06 1234 5678", "390612345678"], ["0 (500) 111 22 33", T], ["+49 1512 (0) 3456789", "49151203456789"],
];
// "+" başka yazıyla birlikte (kart ve pencere; okudukları alan serbest yazıdır).
const YAZI = [
  ["3+1 0500 111 22 33", [T]], ["3+1 daire 0500 111 22 33", [T]], ["2+1, 0500 111 22 33", [T]], ["4+2 05001112233", [T]], ["3+1 500 111 22 33", [T]], ["3 + 1 0500 111 22 33", [T]],
  ["3+ 1 0500 111 22 33", [T]], ["3 +1 0500 111 22 33", [T]], ["3+1\t0500 111 22 33", [T]], ["3+1\n0500 111 22 33", [T]], ["ODA 3+1 - 0500 111 22 33", [T]], ["120 m2 3+1 0500 111 22 33", [T]],
  ["3+1 +49 1512 3456789", [D]], ["+49 1512 3456789 3+1", [D]], ["+49 1512 3456789 3 + 1", [D]], ["+49 1512 3456789 10+2", [D]], ["+33 6 12 34 56 78+2, 0500 111 22 33", ["33612345678", T]], ["+500 111 22 33 2+1", [T]], ["No 3 +49 1512 3456789", [D]],
  ["A+ 0500 111 22 33", [T]], ["A+ 500 111 22 33 2+1", [T]], ["A++ 500 111 22 33", [T]], ["Kat 5+ 0500 111 22 33", [T]], ["Tel:+49 1512 3456789", [D]], ["Tel+49 1512 3456789", [D]],
  ["+ 49 1512 3456789", [D]], ["(+49) 1512 3456789", [D]], ["+ 90 500 111 22 33", [T]], ["+49 1512 3456789\n12", [D]], ["A+ 212 555 11 22 / 0500 111 22 33", [T]],
  ["+49 1512 3456789 - 0500 111 22 33", [D, T]], ["+49 1512 3456789 / 0500 111 22 33", [D, T]], ["+49 1512 3456789, 0500 111 22 33", [D, T]], ["+49 1512 3456789 0500 111 22 33", [D, T]],
  ["+47 912 34 567 0500 111 22 33", ["4791234567", T]], ["0500 111 22 33 / +49 1512 3456789", [T, D]], ["0500 111 22 33 +49 1512 3456789", [T, D]], ["+49 1512 3456789 +47 912 34 567", [D, "4791234567"]],
  ["+90 212 555 00 12 - 0500 111 22 33", [T]], ["+49 1512 3456789 - 12", [D]], ["1. +49 1512 3456789", [D]], ["28.09.2026 10:00 +49 1512 3456789 arandı", [D]],
  // Bitmiş numaranın arkasından gelen saat, tarih, tutar, kısa sayı ve ayrı yazılmış 0'lı numara ona katılmaz.
  ["+49 1512 3456789 10:00", [D]], ["+49 1512 3456789 28.09.2026", [D]], ["+49 1512 3456789 - 6.987,00", [D]], ["+49 1512 3456789 0 500 111 22 33", [D, T]], ["+49 1512 3456789 0 (500) 111 22 33", [D, T]],
  ["+532 111 22 33 0212 555 11 22", ["905321112233"]], ["+532 111 22 33 - 444 00 12", ["905321112233"]], ["+532 111 22 33 15:00", ["905321112233"]], ["+500 111 22 33 0 212 555 11 22", [T]],
  ["+49 (0) 1512 3456789 - 0500 111 22 33", [D, T]], ["0500 111 22 33 / +49 (0)1512 3456789 3+1", [T, D]],
  ["+33 6 12 34 56 78 -12 Ahmet, 0500 111 22 33", ["33612345678", T]], ["+33 6 12 34 56 78 -12.500 TL", ["33612345678"]], ["+49 1512 3456789 ( 2 ) eşi", [D]],
  ["+505 111 22 33 - 2", ["905051112233"]], ["+500 111 22 33 - 12", [T]], ["+500 111 22 33 0500 444 55 66", [T, T2]],
];

// Ülke kodu "+"sız yazılmış numarayı yalnız sunucu okur (kart Türk numarası arar, kutu "+" ister): not orada da numaraya girmez, 0'sız Türk cebi eki yüzünden yurt dışı sayılmaz.
const ARTISIZ = [
  ["49 1512 3456789", D], ["49 1512 3456789 (2)", D], ["49 1512 3456789 dahili 12", D], ["49 1512 3456789-12", D], ["7 912 345-67-89", "79123456789"], ["593 98 765 4321", "593987654321"],
  ["500 111 22 33 dahili 12", T], ["500 111 22 33 (12)", T], ["500 111 22 33-12", ""], ["500 111 22 33 / 12", T], ["0500 111 22 33 dahili 12", ""], ["0500 111 22 33-12", ""], ["55 11 91234 5678", "5511912345678"],
  // Dar kontrol (01.01.2027): önünde sabit hat, T.C. kimlik no ya da sıra no duran Türk cebinde öndeki rakamlar ülke kodu sayılmaz (kart cebi kendisi bulur). Amerika numarası aynen.
  ["411 22 33 0532 123 45 67", ""], ["444 1 234 0532 123 45 67", ""], ["12345678901 0532 123 45 67", ""], ["1- 0532 123 45 67", ""], ["1) 0532 123 45 67", ""], ["2. 90 532 123 45 67", ""],
  ["1- 0532 123 45 67 2- 0500 111 22 33", ""], ["1) 532 123 45 67", ""], ["1) 0532 123 45 67 (10-12 arası)", ""], ["1 505 123 4567", "15051234567"], ["1-505-123-4567", "15051234567"], ["1 (505) 123-4567", "15051234567"],
];

// S-258-103 = A: numaranın nerede bittiği belli değilse WhatsApp düğmesi çıkmaz (dört okuyucuda da boş). Avusturya'nın on bir haneli numarasının arkasındaki "-12", tam boyundaki numaranın arkasındaki "2 kişi",
// kısa numaranın son öbeği olabilecek "10+2" ve ayraçsız uzun rakam dizisi.
const BELIRSIZ = ["+43 664 12 34 56 10+2", "+43 664 123456-12", "+43 664 123456 - 12", "+41 79 123 45 67 2 kişi", "+49 170 1234567 2 kişi", "+376 312 345 · 2", "+49 1512 34567·89", "+62 812 345 678 2 kişi", "+551 111 22 3", "+49 1512 3456789 12345", "+593 987 65 43 21 12345",
  // Tek boşluklu tirenin arkasındaki bir iki hane: not da olabilir, numaranın son öbeği de (sıra hâlindeki boşluklu tireler numaranın kendisidir: TEK).
  "+43 664 12 34 56 - 2. hat", "+43 664 12 34 56 - 12", "+49 30 123456 - 12", "+43 1 5123456 - 12", "+44 7911 1234 - 56"];

const ayni = (yazi, beklenen, ad = "") => {
  assert.deepEqual(kartNumaralari(yazi), beklenen, `kart: ${JSON.stringify(yazi)} ${ad}`);
};

describe("Telefon yazısı → WhatsApp numarası", () => {
  it("tek numara: 'Kime?' kutusu ve sunucu her yazımı, kart ve pencere '+' ile yazılanı ve Türk cebini aynı okur", () => {
    for (const [yazi, beklenen] of TEK) {
      assert.equal(kutuNumarasi(yazi), beklenen, `kutu: ${yazi}`);
      assert.equal(sunucuNumarasi(yazi), beklenen, `sunucu: ${yazi}`);
      if (/^00(?!90)/.test(yazi)) continue;
      ayni(yazi, beklenen ? [beklenen] : []);
      assert.deepEqual(pencereNumaralari(yazi), beklenen ? [beklenen] : [], `pencere: ${yazi}`);
    }
  });

  it("nerede bittiği belli olmayan yurt dışı numarada WhatsApp düğmesi çıkmaz (S-258-103)", () => {
    for (const yazi of BELIRSIZ) assert.deepEqual([kartNumaralari(yazi), pencereNumaralari(yazi), kutuNumarasi(yazi), sunucuNumarasi(yazi)], [[], [], "", ""], yazi);
  });

  it("teklif kabulündeki 'telefonu aynı' okuyucusu da aynı numarayı bulur; rakamları başka olan tutmaz (S-258-103)", () => {
    for (const [yazi, beklenen] of TEK) {
      if (!beklenen || !/^[^\d+]*(?:\+|00)[\s(]*[1-9]/.test(yazi)) continue;
      assert.ok(phoneKeys(yazi).has(/^90\d{10}$/.test(beklenen) ? beklenen.slice(2) : beklenen.length === 10 ? `+${beklenen}` : beklenen), `${yazi}: ${[...phoneKeys(yazi)]}`);
    }
    const tutar = (a, b) => [...phoneKeys(a)].some(key => phoneKeys(b).has(key));
    const ozelTire = "+49 1512 345\u20116789";
    assert.deepEqual([tutar(ozelTire, "+49 1512 3456789"), tutar(ozelTire, "+49 1512 345\u20111111"), tutar(ozelTire, "+49 1512 345-1111"), tutar("+47 912 34 567 0500 111 22 33", "0500 111 22 33")], [true, false, false, true]);
  });

  it("karttaki ve sunucudaki okuyucu birebir aynı metindir", () => {
    const blok = yol => /\/\* YURTDISI-BASLA \*\/([\s\S]*?)\/\* YURTDISI-BITIS \*\//.exec(readFileSync(new URL(`../${yol}`, import.meta.url), "utf8"))[1].split(/\r?\n/).map(satir => satir.trim()).join("\n");
    const kart = blok("client/assets/hof-workspace.js");
    assert.ok(kart.includes("function phoneAfterPlus("));
    assert.equal(kart, blok("server/lib/whatsapp/alici.mjs"));
  });

  it("ülke kodu '+'sız yazılmış numaranın sonundaki not da iletiyi başka numaraya göndermez (sunucu)", () => {
    for (const [yazi, beklenen] of ARTISIZ) assert.equal(sunucuNumarasi(yazi), beklenen, yazi);
  });

  it("'+' başka yazının içinde: oda sayısı ve enerji sınıfı ülke kodu sayılmaz; iki numara karışmaz; arkadaki sayı numaraya eklenmez", () => {
    for (const [yazi, beklenen] of YAZI) {
      ayni(yazi, beklenen);
      assert.deepEqual(pencereNumaralari(yazi), beklenen, `pencere: ${yazi}`);
    }
  });

  it("'+' olmayan yazı kartta 2.5.3 ile aynı: tesisat no, IBAN, tarih, 00'lı yazım, sabit hat, satır sonu (120.000 tohumlu yazı)", () => {
    for (const yazi of ["Tesisat 0012345678 okundu", "KAYIT · 0012345678\nAHMET KAYA\n0500 111 22 33", "0049 1512 3456789", "28.09.2026 0049 1512 3456789 arandı", "0212 555 00 12 - 0500 111 22 33", "TR12 0020 5000 0012 3456 7800 01", "0500\n111 22 33", "0500 111 22 333"])
      ayni(yazi, eskiKart(yazi));
    for (const yazi of ["0212 555 00 90 - 0500 111 22 33", "444 00 90 0500 111 22 33"]) ayni(yazi, [T]);
    let durum = 254;
    const sec = dizi => dizi[(durum = (durum * 48271) % 2147483647) % dizi.length];
    const hane = n => Array.from({ length: n }, () => sec("0123456789")).join("");
    const PARCA = [() => hane(1), () => hane(2), () => hane(3), () => hane(4), () => hane(7), () => hane(10), () => `5${hane(2)}`, () => `05${hane(2)}`, () => "00", () => `00${hane(2)}`, () => "90", () => "0090", () => "444", () => `0212`, () => "TR12", () => "Tel", () => "eşi", () => "28.09.2026", () => "10:00", () => "1.250,00"];
    const ARA = ["", " ", " ", " ", "-", " - ", ".", "(", ") ", "/", " / ", ", ", "\n", "\t", "  "];
    for (let i = 0; i < 120_000; i += 1) {
      const yazi = Array.from({ length: 3 + (i % 9) }, () => sec(PARCA)() + sec(ARA)).join("");
      ayni(yazi, kartBeklenen(yazi), `(${i})`);
    }
  });

  it("oda sayısı, enerji sınıfı ve yalnız '+' Türk numarasının okunuşunu değiştirmez (60.000 tohumlu yazı)", () => {
    let durum = 2540;
    const sec = dizi => dizi[(durum = (durum * 48271) % 2147483647) % dizi.length];
    const hane = n => Array.from({ length: n }, () => sec("0123456789")).join("");
    const ON = ["3+1 ", "2+1 daire ", "3 + 1 ", "3 +1 ", "4+ 1 ", "5+1\t", "4+1\n", "3+1, ", "A+ ", "A++ ", "B+ ", "+ ", "%20+KDV "];
    const SON = ["", " ", " Ahmet", " / 0500 222 33 44", ", 3+1", " (eşi)", " dahili 3", " 2+1", " 10:00", " 28.09.2026", " - 1.250,00"];
    for (let i = 0; i < 60_000; i += 1) {
      const bas = sec(["", "0", "+90", "+90 ", "90 ", "0090 ", "(0"]);
      const ara = sec(["", " ", "-", ".", " - ", "  "]);
      const yazi = `${sec(ON)}${bas}5${hane(2)}${bas === "(0" ? ")" : ""}${ara}${hane(3)}${ara}${hane(2)}${ara}${hane(2)}${sec(SON)}`;
      ayni(yazi, kartBeklenen(yazi));
    }
  });

  it("pencere bitişiğinde başka rakam olan yazıyı numara saymaz (kart 2.5.3'teki gibi okur)", () => {
    for (const yazi of ["0500 111 22 333", "10500111223", "15001112233", "25312345678"]) assert.deepEqual(pencereNumaralari(yazi), [], yazi);
  });
});
