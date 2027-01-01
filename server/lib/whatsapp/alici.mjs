// WhatsApp alıcısı ve dönemi — wa.me yolu (routes/whatsapp.mjs, 2.0.13) ve WhatsApp Business API çekirdeği (lib/whatsapp/queue.mjs, 2.4.8 W2) AYNI kuralla
// okur: numara biçimi ve "Bu Ay / Geçen Ay / Son 3 Ay / Tüm Hareketler" dönemi (metin ile PDF aynı dönem). Kod routes/whatsapp.mjs'ten AYNEN taşındı.
const pad = value => String(value).padStart(2, "0");

// 2.5.4 EH-3: numaranın başında "+" ya da "00" ve ardından 1–9 varsa ülke koduyla yazılmıştır (+47 912…, 0047 912…; 2.5.8: "+(47) 912…", "+ 47 912…"). Öbek = artıdan sonraki bitişik rakamlar.
const COUNTRY_CODED = /^[^\d+]*(?:\+|00)[\s(]*([1-9]\d*)/;
// 2.5.5 E5: ülke kodundan hemen sonra parantez içinde yazılan yurt içi sıfırı ("+90 (0) 532…") numaraya girmez. F6: İtalya'da (39) baştaki 0 numaranın parçasıdır, atlanmaz:
// "+39 (0)6 1234 5678" → 390612345678.
const TRUNK_ZERO = /^([^\d+]*(?:\+|00)[\s(]*(?!39(?!\d))[1-9]\d{0,2}\s*\)?\s*)\(0\)/;

// "+"sız yazılmış ve 5 ile başlayan yurt dışı numaranın ("55 11 91234 5678 (2)") arkasındaki not; öbür yurt dışı numaralar aşağıdaki phoneAfterPlus ile okunur.
const DASH_NOTE = /[-–—]\s*\d{1,5}\D*$/;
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
// Yurt dışı numaranın okuyucusu (KULLANICI KARARLARI S-258-22, 57, 84, 103 = A): bitmiş numaranın arkasındaki not — "(2)", "-12", "dahili 12", "10+2", "+ 2 kişi" — numaraya girmez; tire
// numaranın kendi ayracı da olabilir ("+7 912 345-67-89"): öncesi ülkesinin numara boyundaysa nottur. Nerede bittiği belli olmayan numarada WhatsApp açılmaz. BASLA … BITIS arası
// karttakiyle (client/assets/hof-workspace.js) AYNI metindir; eşitliği ve dört okuyucuyu test/numara-kurali-254.test.mjs tutar.
/* YURTDISI-BASLA */
const PHONE_GAP = String.raw`(?:[^\S\r\n]|[().\-\u00AD\u200B-\u200F\u202A-\u202E\u2060\uFEFF])*`;
const FULL_PHONE = String.raw`(?:90${PHONE_GAP})?(?:0${PHONE_GAP})?[2-5]\d{2}${PHONE_GAP}\d{3}${PHONE_GAP}\d{2}${PHONE_GAP}\d{2}`;
const NEXT_THING = new RegExp(String.raw`^(?:00[1-9](?:${PHONE_GAP}\d){7}|(?:${FULL_PHONE}|\d{1,2}:\d{2}|\d{1,2}\.\d{1,2}\.\d{4}|\d{1,3}(?:\.\d{3})*,\d{2})(?!\d))`);
const FORGOTTEN_90 = new RegExp(String.raw`[^\S\r\n(]{0,2}\(?(5\d{2})${PHONE_GAP}(\d{3})${PHONE_GAP}(\d{2})${PHONE_GAP}(\d{2})(?!\d)`, "y");
const plainDashes = value => String(value ?? "").replace(/[\u2010-\u2015\u2212\uFE63\uFF0D]/g, "-");
const wholeLength = digits => (/^(?:3[26]|4[57]|53|65|354|372|96[01])/.test(digits) ? 10 : /^(?:4[39]|5[245]|62|86|22[59]|234|358|856|880|964|977)/.test(digits) ? 12 : 11);
// Boyu hiç değişmeyen ülkeler (ABD / Kanada, Rusya, Hollanda, Fransa, İspanya, Polonya; Danimarka, Norveç): numara o hanede biter.
const FIXED_LENGTH = /^(?:[17]\d{10}|(?:3[134]|48)\d{9}|4[57]\d{8})$/;
// "+" işaretinden sonraki numara: { end, number }; number "" = nerede bittiği belli değil (WhatsApp açılmaz); null = numara değil.
function phoneAfterPlus(source, start) {
  const trunkZero = /([^\S\r\n(]{0,2}\(?(?!39(?!\d))[1-9]\d{0,2}[^\S\r\n]*\)?[^\S\r\n]*)\(0\)/y;
  trunkZero.lastIndex = start;
  const zero = trunkZero.exec(source);
  const text = zero ? `${source.slice(0, start)}${zero[1]}   ${source.slice(trunkZero.lastIndex)}` : source;
  // Öbek: [1] ayraç, [2] tanınmayan işaret ("·", "'", "/", ","; harf, "+", "#" ve köşeli ayraç numarayı bitirir), [3] rakamlar.
  const group = new RegExp(String.raw`(${PHONE_GAP})([^\d\s\p{L}[\]{}#+:*]${PHONE_GAP})?(\d+)`, "uy");
  const after = () => text.slice(group.lastIndex);
  const room = () => /^(?:\+|[^\S\r\n]\+[^\S\r\n])\d(?!\d)/.exec(after());
  const next = part => NEXT_THING.test(text.slice(group.lastIndex - part[3].length));
  const spacedDash = part => /[^\S\r\n]-[^\S\r\n]/.test(part[1]);
  FORGOTTEN_90.lastIndex = start;
  const mobile = FORGOTTEN_90.exec(text);
  if (mobile) {
    group.lastIndex = FORGOTTEN_90.lastIndex;
    const more = group.exec(text);
    const other = mobile[1][1] === "9";   // 59x gerçek ülke kodudur (593, 595): iki haneli öbek numaranın devamıdır
    if (/^5[1-8]/.test(mobile[1]) || !more || next(more) || (other ? more[3].length === 1 && room() : more[2] || spacedDash(more) || more[3].length <= 2))
      return { end: FORGOTTEN_90.lastIndex, number: `90${mobile.slice(1).join("")}` };
  }
  let digits = "", first = "", last = "", end = start, dashed = false;
  // true: numara bitti; false: öbek numaranın; null: belli değil.
  const over = part => {
    const [, gap, sign, block] = part, n = digits.length, short = block.length;
    if (short === 1 && !sign && room()) return true;
    if (sign && (next(part) || /^[,;|]/.test(sign)) && n < 8) return true;
    if (n < 8) return false;
    const size = wholeLength(digits), whole = n >= size, block6 = n >= 11 && last.length >= 6;   // block6: abone no'su tek parça yazılmış ("+43 664 123456")
    if (FIXED_LENGTH.test(digits) || next(part)) return true;
    if (n + short > 15) return whole && (sign || /[-(]/.test(gap) || short <= 2) ? true : null;   // fazla haneli
    if (sign) {
      // Arkada yedi ya da daha çok rakam varsa ayrı numaradır; boşluklu işaret ancak bitmiş görünen numaradan sonra nottur.
      const many = after().match(new RegExp(String.raw`^(?:${PHONE_GAP}\d)*`))[0].replace(/\D/g, "").length + short >= 7;
      if (whole) return true;
      if (/\s/.test(gap + sign)) return many || block6 || /^[,;|]/.test(sign) ? true : null;
      return n < 10 ? (many ? null : false) : many ? true : null;
    }
    if (/\([^\S\r\n]*$/.test(gap) && (n >= 10 || (short === 1 && /^[^\S\r\n]*\)/.test(after())))) return true;
    if (short <= 2 && n > size) return true;   // ülkesinin boyunu aşmış numaranın arkasındaki bir iki hane
    if (short <= 2 && room()) {
      if (block > 20) return whole ? null : false;   // oda sayısı olamaz ("67+2 kişi"): numaranın son öbeğidir
      const tight = after()[0] === "+";   // "10+2"
      return whole || (block6 && tight && !gap.includes("-")) ? true : block6 || (n >= 10 && tight) ? null : false;
    }
    if (short <= 2 && spacedDash(part) && !dashed && n >= 10) return whole ? true : null;   // tek boşluklu tire: not ("- 2. hat") ya da son öbek
    if (gap.includes("-") && (short <= 5 || spacedDash(part))) return whole ? true : block6 && short <= 5 ? null : false;
    return (short === 1 || (whole && short === 2)) && /^[^\S\r\n]*\p{L}/u.test(after()) ? null : false;   // "2 kişi"
  };
  group.lastIndex = start;
  for (let part = group.exec(text); part; part = group.exec(text)) {
    const done = over(part);
    if (done) break;
    if (done === null || digits.length + part[3].length > 15) return digits.startsWith("90") ? null : { end: group.lastIndex, number: "" };
    first ||= part[3];
    last = part[3];
    digits += last;
    dashed ||= spacedDash(part);
    end = group.lastIndex;
  }
  if (digits.length < 8 || digits.startsWith("90")) return null;
  if (/^5[1-8]\d$/.test(first) && digits.length !== 10) return { end, number: "" };   // böyle ülke kodu yok: 90'ı unutulmuş cep, hanesi tutmuyor
  return { end, number: digits.length === 10 && digits[0] === "5" && first.length !== 2 ? `90${digits}` : digits };
}
/* YURTDISI-BITIS */
export { plainDashes };
// Önünde sabit hat, T.C. kimlik no ya da sıra no ("1- ", "1) ") duran Türk cebi: öndeki rakamlar ülke kodu değildir.
const TURKISH_AFTER = new RegExp(String.raw`(?:\d\D*[\s().-](?:0|90)${PHONE_GAP}|^[^\d(]*\d{1,2}(?:\s?\)|[.-]\s)\s*)5\d{2}${PHONE_GAP}\d{3}${PHONE_GAP}\d{2}${PHONE_GAP}\d{2}(?!\d)`);
/** Başında "+" ya da "00" ve ülke kodu olan yazıdaki yurt dışı numara (phoneAfterPlus; end yazıdaki yerdir). */
export const foreignPhone = value => {
  const text = plainDashes(value).replace(/^([^\d+]*)00/, "$1 +");
  return phoneAfterPlus(text, text.indexOf("+") + 1);
};
// Telefon → wa.me biçimi (ülke kodlu, yalnız rakam). Türkiye cep: 05xx… / 5xx… / +90 5xx… → 905xxxxxxxxx. Ülke koduyla yazılmış numara rakamı rakamına.
export function waNumber(phone) {
  // Hücrede birden çok numara olabilir ("0537… / 0532…"): ilki kullanılır.
  const first = String(phone || "").split(/[,;/|\n]/).find(part => /\d/.test(part))?.replace(TRUNK_ZERO, "$1") || "";
  const coded = COUNTRY_CODED.exec(first);
  const foreign = coded ? !coded[1].startsWith("90") : /^\D*(?!90)[1-9]/.test(first);
  // Başında "+" olmayıp 5 ile başlayan yazı 0'sız Türk cebi olabilir (aşağıda). Ülke kodu yazılmamışsa on bir haneden kısa numara tahmin edilmez.
  if (foreign && (coded || !/^\D*5/.test(first))) {
    // "+"sız yazıda on beşten çok rakam ya da arkada bir Türk cebi varsa hangisinin numara olduğu belli değildir.
    if (!coded && (digitsOf(first).length > 15 || TURKISH_AFTER.test(first))) return { wa: digitsOf(first), valid: false, reason: "Numara biçimi tanınmadı" };
    const all = plainDashes(phone);
    const number = phoneAfterPlus(coded ? all.slice(all.search(/[^,;/|\n]*\d/)).replace(/^[^\d+]*(?:\+|00)/, "+") : first.replace(/^\D*/, "+"), 1)?.number || "";
    if (number.length >= (coded ? 8 : 11)) return { wa: number, valid: true, reason: "" };
    return { wa: number || digitsOf(first), valid: false, reason: "Numara biçimi tanınmadı" };
  }
  let digits = (foreign ? dropNote(first) : first).replace(/\D/g, "");
  if (!digits) return { wa: "", valid: false, reason: "Telefon yok" };
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Başında 0 ya da (ülke kodu yazılmamışsa) 5 olan numara yurt içidir (hane sayısı yanlış olsa bile: "eksik" diye söylenir).
  else if (digits.startsWith("0")) digits = `90${digits.slice(1)}`;
  else if (digits.startsWith("5") && (digits.length <= 11 || TURKISH_GROUPS.test(first))) digits = `90${digits}`;
  if (digits.startsWith("90")) {
    if (digits.length !== 12) return { wa: digits, valid: false, reason: "Numara eksik ya da fazla haneli" };
    if (digits[2] !== "5") return { wa: digits, valid: false, reason: "Sabit hat (WhatsApp cep numarası değil)" };
    return { wa: digits, valid: true, reason: "" };
  }
  return digits.length >= 11 && digits.length <= 15 ? { wa: digits, valid: true, reason: "" } : { wa: digits, valid: false, reason: "Numara biçimi tanınmadı" };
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

