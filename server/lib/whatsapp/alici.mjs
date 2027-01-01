// WhatsApp alıcısı ve dönemi — wa.me yolu (routes/whatsapp.mjs, 2.0.13) ve WhatsApp Business API çekirdeği (lib/whatsapp/queue.mjs, 2.4.8 W2) AYNI kuralla
// okur: numara biçimi ve "Bu Ay / Geçen Ay / Son 3 Ay / Tüm Hareketler" dönemi (metin ile PDF aynı dönem). Kod routes/whatsapp.mjs'ten AYNEN taşındı.
const pad = value => String(value).padStart(2, "0");

// 2.5.4 EH-3: numaranın başında "+" ya da "00" ve ardından 1–9 varsa ülke koduyla yazılmıştır (+47 912…, 0047 912…; 2.5.8: "+(47) 912…", "+ 47 912…"). Öbek = artıdan sonraki bitişik rakamlar.
const COUNTRY_CODED = /^[^\d+]*(?:\+|00)[\s(]*([1-9]\d*)/;
// 2.5.5 E5: ülke kodundan hemen sonra parantez içinde yazılan yurt içi sıfırı ("+49 (0) 1512…") numaraya girmez. Öbür iki okuyucuda (hof-workspace.js
// phoneAfterPlus, hof-doc-share.js numaraOku) aynı kural; üçünü test/numara-kurali-254.test.mjs tutar.
// F6: İtalya'da (39) baştaki 0 numaranın parçasıdır, atlanmaz: "+39 (0)6 1234 5678" → 390612345678.
const TRUNK_ZERO = /^([^\d+]*(?:\+|00)[\s(]*(?!39(?!\d))[1-9]\d{0,2}\s*\)?\s*)\(0\)/;

// 2.5.8 (KULLANICI KARARLARI S-258-22 = A, S-258-57 = A): BİTMİŞ yurt dışı numaranın arkasındaki not — "(2)", "-12", " - 12", "dahili 12", "[2]" — numaraya girmez. Numarada bulunmayan
// işaret (harf, köşeli ayraç) sekiz haneden, "(" on haneden sonra nottur; tanınmayan işaret (web sayfasının özel tiresi, "·", görünmez işaret) ancak bitmiş numaradan sonra (S-258-84). Tire numaranın kendi ayracı da olabilir ("+7 912 345-67-89", "+49 30 123456-78"): tireden öncesi ülkesinin
// numara boyundaysa (wholeLength; ülke koduyla) nottur, kısaysa son öbektir ve aynen okunur.
// Öbür iki okuyucuda (hof-workspace.js phoneAfterPlus, hof-doc-share.js numaraOku) aynı kural.
const DASH_NOTE = /[-–—]\s*\d{1,5}\D*$/;
const wholeLength = digits => (/^(?:3[26]|4[57]|53|65|354|372|96[01])/.test(digits) ? 10 : /^(?:4[39]|5[245]|62|86|22[59]|234|358|856|880|964|977)/.test(digits) ? 12 : 11);
const digitsOf = text => text.replace(/\D/g, "").replace(/^00/, "");
const NOTE_SIGN = /[\p{L}[\]{}#/+:*]/u;
function dropNote(value) {
  const note = [...value.matchAll(/[^\d\s).–—-]/gu)].find(sign => {
    const digits = digitsOf(value.slice(0, sign.index));
    return digits.length >= (sign[0] === "(" ? 10 : NOTE_SIGN.test(sign[0]) ? 8 : wholeLength(digits));
  });
  let text = note ? value.slice(0, note.index) : value;
  for (let tail = DASH_NOTE.exec(text); tail; tail = DASH_NOTE.exec(text)) {
    const digits = digitsOf(text.slice(0, tail.index));
    if (digits.length < wholeLength(digits)) break;
    text = text.slice(0, tail.index);
  }
  return text;
}
// 0'sız yazılmış Türk cebi ("532 123 45 67-12"): on hanesi alışılmış öbekleriyle, arkasındaki yurt dışı numaranın devamı değildir.
const TURKISH_GROUPS = /^\D*5[0-6]\d[\s().-]*\d{3}[\s().-]*\d{2}[\s().-]*\d{2}(?!\d)/;
// Telefon → wa.me biçimi (ülke kodlu, yalnız rakam). Türkiye cep: 05xx… / 5xx… / +90 5xx… → 905xxxxxxxxx. Ülke koduyla yazılmış numara rakamı rakamına.
export function waNumber(phone) {
  // Hücrede birden çok numara olabilir ("0537… / 0532…"): ilki kullanılır.
  const first = String(phone || "").split(/[,;/|\n]/).find(part => /\d/.test(part))?.replace(TRUNK_ZERO, "$1") || "";
  const coded = COUNTRY_CODED.exec(first);
  const foreign = coded ? !coded[1].startsWith("90") : /^\D*(?!90)[1-9]/.test(first);
  let digits = (foreign ? dropNote(first) : first).replace(/\D/g, "");
  if (!digits) return { wa: "", valid: false, reason: "Telefon yok" };
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Başında 0 ya da (ülke kodu yazılmamışsa) 5 olan numara yurt içidir (hane sayısı yanlış olsa bile: "eksik" diye söylenir).
  else if (digits.startsWith("0")) digits = `90${digits.slice(1)}`;
  else if (!coded && digits.startsWith("5") && (digits.length <= 11 || TURKISH_GROUPS.test(first))) digits = `90${digits}`;
  // 90'ı unutulmuş Türk cebi (+500 111 22 33): 5 ile başlayan tam on hane. İlk öbeği iki hane olan (+53 5001 1122) gerçekten ülke kodludur.
  if (coded && digits.length === 10 && digits.startsWith("5") && coded[1].length !== 2) digits = `90${digits}`;
  if (digits.startsWith("90")) {
    if (digits.length !== 12) return { wa: digits, valid: false, reason: "Numara eksik ya da fazla haneli" };
    if (digits[2] !== "5") return { wa: digits, valid: false, reason: "Sabit hat (WhatsApp cep numarası değil)" };
    return { wa: digits, valid: true, reason: "" };
  }
  // Ülke kodu açıkça yazılmışsa en kısa numara sekiz hanedir; yazılmamışsa on bir haneden kısası tahmin edilmez.
  return digits.length >= (coded ? 8 : 11) && digits.length <= 15 ? { wa: digits, valid: true, reason: "" } : { wa: digits, valid: false, reason: "Numara biçimi tanınmadı" };
}

/**
 * WhatsApp Business API alıcısı (2.4.8 W2; plan §7a madde 6 — K1): E.164'e ("+" + ülke kodu + numara) çevrilebilen her numara geçerlidir. SABİT HAT VE
 * YURT DIŞI NUMARA ELENMEZ (Meta karar verir; teslim edilmeyen ileti ücretlendirilmez). Geçersiz = numara yok ya da uzunluk/ülke kodu tutmuyor. Hücrede birden
 * çok numara varsa ilki (madde 7). wa.me yolu (Kendi WhatsApp'ımla) waNumber kuralıyla kalır (sabit hat orada açılamaz).
 */
export function e164Of(phone) {
  const result = waNumber(phone);
  if (result.valid) return { e164: `+${result.wa}`, valid: true, reason: "" };
  if (result.wa && result.wa.startsWith("90") && result.wa.length === 12) return { e164: `+${result.wa}`, valid: true, reason: "" };
  return { e164: "", valid: false, reason: result.reason };
}

// "Tüm Hareketler" bugüne kadar (2.4.8 W3, plan §7a madde 22: ileri tarihli hareket dönem sonundan sonraysa girmez — Cari Ekstre ile aynı; metin ve PDF aynı dönem).
export function waPresetRange(preset, today) {
  const [y, m] = today.split("-").map(Number);
  if (preset === "all") return { from: "", to: today };
  if (preset === "last3") {
    const start = new Date(Date.UTC(y, m - 3, 1));
    return { from: `${start.getUTCFullYear()}-${pad(start.getUTCMonth() + 1)}-01`, to: today };
  }
  if (preset === "lastMonth") {
    const start = new Date(Date.UTC(y, m - 2, 1));
    const end = new Date(Date.UTC(y, m - 1, 0));
    return { from: `${start.getUTCFullYear()}-${pad(start.getUTCMonth() + 1)}-01`, to: `${end.getUTCFullYear()}-${pad(end.getUTCMonth() + 1)}-${pad(end.getUTCDate())}` };
  }
  return { from: `${y}-${pad(m)}-01`, to: today };
}

