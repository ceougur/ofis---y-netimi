// 2.5.8 Teklif ve Sipariş: form gövdesi → belge (routes/offers.mjs). Veri tabanına yazmaz. Hesap faturanınkiyle aynı işlevdedir (lib/invoice-math.mjs computeInvoice): teklif, sipariş ve fatura
// arasında kuruş farkı çıkmaz. Tarihte dönem kilidi ve ileri tarih kuralı UYGULANMAZ (belge deftere girmez).
import { parseQty } from "./accounts.mjs";
import { HttpError, text } from "./http.mjs";
import { CURRENCIES, InvoiceInputError, VAT_RATES, computeInvoice, exclusiveParts } from "./invoice-math.mjs";
import { parseAmount, roundMoney } from "./money.mjs";
import { isIsoDate } from "./period.mjs";
import { classifyTaxId } from "./tax-id.mjs";
import { unitLabel } from "./units.mjs";
import { foreignPhone, plainDashes } from "./whatsapp/alici.mjs";

export const MAX_LINES = 500;
export const PREFIX = Object.freeze({ offer: "TKF", order: "SIP" });
export const KIND_LABEL = Object.freeze({ offer: "Teklif", order: "Sipariş" });
export const dayText = iso => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
export const invalid = (message, field, extra = {}) => new HttpError(400, message, { code: "offer-invalid", field, ...extra });

/** Alıcının belgedeki kopyası: alan → [en çok uzunluk, ekrandaki ad]. */
export const PARTY_FIELDS = Object.freeze({
  name: [160, "Firma / Ad Soyad"], contact: [120, "Yetkili"], phone: [60, "Telefon"], email: [160, "E-Posta"], address: [500, "Adres"], city: [80, "İl"], district: [80, "İlçe"],
  postalCode: [10, "Posta Kodu"], country: [80, "Ülke"], taxOffice: [120, "Vergi Dairesi"], taxNo: [20, "Vergi No"],
});

// Türk numarası: alan kodu (hangi ayraçla yazılırsa yazılsın: "0535/111…", "(0212) - 411…") + 7 hane. Sonrası ("dahili 12", "(2)", "-12") numaraya girmez.
// Yedi hane, 0 ile yazılmış başka bir numaranın başı olamaz: "dahili 245 / 0500 111 22 33" ve "444 0 532 / 0500 …" alan kodu 245 ya da 532 olan numara değildir.
const TR_PHONE = /(?<!\d)(?:(?:\+|00)?90[\s().-]{0,3})?(?:\(?0\)?[\s().-]{0,2})?\(?([2-58]\d{2})[\s()./–—-]{0,4}(?!0[2-58]\d{2}[\s().–—-]{0,4}\d{3}[\s().–—-]{0,3}\d{2}[\s().–—-]{0,3}\d{2}(?!\d))(\d(?:[\s().–—-]{0,3}\d){6})(?!\d)/g;
/** Kutudaki numaralar, "aynı telefon mu?" sorusu için: yazımı farklı aynı numara aynı anahtarı, başka numara başka anahtarı verir. Birden çok olabilir. Türk numarası on hanedir; onunla
 *  karışabilecek on haneli yurt dışı numara "+" ile durur, uzunu yalın yazılır ("+"sız yazılmışı da tutsun). */
export function phoneKeys(value) {
  const keys = new Set();
  const lines = plainDashes(value).replace(/\s-\s*(?=\(?[0+])/g, "\n");   // "… - 0500 …", "… - +49 …": yeni numara
  let [local, from] = ["", 0];   // yurt dışı numaraları çıkarılmış yazı; from: okunmuş kısmın sonu
  for (const { 0: all, 1: start, index } of lines.matchAll(/(^|[,;/|\r\n])([^\d+,;/|\r\n]*(?:\+|00)[\s(]*(?!90)[1-9][^,;/|\r\n]*)/g)) {
    const at = index + start.length;
    const { end, number } = (at >= from && foreignPhone(lines.slice(at))) || {};
    if (!number) continue;
    keys.add(/^90\d{10}$/.test(number) ? number.slice(2) : number.length === 10 ? `+${number}` : number);   // 90'ı unutulmuş Türk cebi ("+500 111 22 33") yurt dışı değildir
    const stop = index + all.length;
    local += `${lines.slice(from, at)}${lines.slice(at + end, stop).match(TR_PHONE)?.join("\n") ?? ""};`;   // aynı parçadaki Türk numarası kalır
    // "+49 171/1234567": numara ayracın ötesinde bitebilir, kalanı ayrı numara değildir; oradan başlayan Türk numarası kalır ("+43 664/123456 0500/111 22 33").
    const turkish = lines.slice(stop).search(TR_PHONE);
    from = Math.max(stop, Math.min(at + end, turkish < 0 ? Infinity : stop + turkish));
  }
  local += lines.slice(from);
  const rest = local.replace(TR_PHONE, (all, area, number, at) => {
    // 0'sız ve 90'sız yazılmış on hanenin arkasında iki hane daha varsa Türk numarası değildir ("380 50 123 45 67").
    if (/^\(?[2-58]/.test(all) && /^[ .]{1,2}\d{1,2}(?!\d)/.test(local.slice(at + all.length))) return all;
    keys.add(area + number.replace(/\D/g, ""));
    return "\n";
  });
  // Tam numara olmayan yazı ("444 0 532", alan kodu yazılmamış "411 22 36") yalnız kendisiyle aynıysa tutar; yedi haneden kısası sayılmaz.
  for (const part of rest.split(/[,;/|\r\n]/)) {
    const digits = part.replace(/\D/g, "");
    if (digits.length >= 7) keys.add(digits.replace(/^0/, ""));
  }
  return keys;
}

const limitedField = (value, max, label, field) => {
  const result = text(value);
  if (result.length > max) throw invalid(`${label} en fazla ${max} karakter olabilir.`, field);
  return result;
};
/** Elle yazılan alıcı. Vergi no yazıldıysa geçerli olmalı: teklif kabul edilince cari bu bilgiyle açılır. */
export function partyInput(raw) {
  const party = {};
  for (const [key, [max, label]] of Object.entries(PARTY_FIELDS)) party[key] = limitedField(key === "taxNo" ? String(raw?.taxNo ?? "").replace(/\s+/g, "") : raw?.[key], max, label, `party.${key}`);
  if (!party.name) throw invalid("Teklif verilecek firmanın ya da kişinin adını yazın.", "party.name");
  if (party.taxNo) {
    const id = classifyTaxId(party.taxNo, { allowAnonymous: true });
    if (!id.ok) throw invalid(id.kind === "vkn" ? "Vergi kimlik numarası (VKN) geçersiz: denetim hanesi tutmuyor." : id.kind === "tckn" ? "TC kimlik numarası geçersiz: denetim haneleri tutmuyor." : "VKN 10, TCKN 11 haneli olmalı.", "party.taxNo");
  }
  return party;
}
/** Cariye bağlı belgenin alıcısı yalnız carinin kartındandır; kartta boş olan boş kalır, belgedekiyle tamamlanmaz (S-258-58 = A). Yetkili'nin kartta kutusu yoktur, belgenindir. */
export function partyFromAccount(account, contact = "") {
  const party = {};
  for (const key of Object.keys(PARTY_FIELDS)) party[key] = key === "contact" ? contact : String(account[key] || "");
  return party;
}

const dateInput = (value, label, field, { required = false } = {}) => {
  const day = text(value);
  if (!day && !required) return "";
  if (!isIsoDate(day) || day < "2000-01-01" || day > "2199-12-31") throw invalid(`${label} geçerli bir tarih değil. Takvimden seçin.`, field);
  return day;
};
export const addDays = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const numberOf = (value, label, field, { min = 0, max = 1e12, ...extra } = {}) => {
  if (value === undefined || value === null || String(value).trim() === "") return null;
  const number = typeof value === "number" ? value : parseAmount(value);
  if (!Number.isFinite(number) || number < min || number > max) throw invalid(`${label} geçerli bir sayı olmalı.`, field, extra);
  return number;
};
export const qtyInput = (value, at, line, { zero = false } = {}) => {
  // Boş ya da rakamsız yazı sıfır sayılmaz.
  const qty = typeof value === "number" ? value : /\d/.test(String(value ?? "")) ? parseQty(value) : Number.NaN;
  if (!Number.isFinite(qty) || qty < 0 || (!zero && qty <= 0) || qty > 1e9) throw invalid(`${at}: ${zero ? "kabul edilen miktarı yazın; siparişe girmeyecekse 0 yazın" : "miktar sıfırdan büyük olmalı"}.`, "qty", { line });
  return Math.round(qty * 1000) / 1000;
};

/**
 * Kalemler. itemsById: gövdedeki ürün kimlikleri → stok kartı satırı ({ id, code, name, unit, deletedAt }); existing: Map(satır → kayıtlı satır). Düzenle'de satırın kimliği durur (fatura bağı
 * kopmaz); aynı ürünün satırı belgedeki kodunu korur ve ürünü sonradan silinmiş olsa da kalır.
 */
export function linesInput(raw, { itemsById, existing = new Map(), defaultVat = 20 }) {
  if (!Array.isArray(raw) || !raw.length) throw invalid("En az bir kalem ekleyin.", "lines");
  if (raw.length > MAX_LINES) throw invalid(`Bir belgede en çok ${MAX_LINES} kalem olabilir.`, "lines");
  const seen = new Set();
  return raw.map((item, line) => {
    const at = `${line + 1}. kalem`;
    if (!item || typeof item !== "object") throw invalid(`${at} okunamadı.`, "lines", { line });
    const old = existing.get(text(item.id)) || null;
    if (old && seen.has(old.id)) throw invalid(`${at}: aynı satır iki kez gönderildi. Pencereyi kapatıp belgeyi yeniden açın.`, "lines", { line });
    if (old) seen.add(old.id);
    const itemId = text(item.itemId);
    const same = Boolean(old && itemId && old.itemId === itemId);
    const card = itemId ? itemsById.get(itemId) : null;
    if (itemId && !same && (!card || card.deletedAt)) throw invalid(`${at}: ürün stokta bulunamadı; silinmiş olabilir. Ürünü yeniden seçin ya da adını yazın.`, "lines", { line });
    const name = limitedField(item.name || card?.name, 200, `${at} adı`, "lines");
    if (!name) throw invalid(`${at}: kalemin adını yazın ya da stoktan ürün seçin.`, "lines", { line });
    const unitPrice = numberOf(item.unitPrice, `${at} birim fiyatı`, "unitPrice", { line });
    if (unitPrice === null) throw invalid(`${at}: birim fiyatı yazın.`, "unitPrice", { line });
    const vatRate = item.vatRate === undefined || item.vatRate === "" || item.vatRate === null ? defaultVat : Number(item.vatRate);
    if (!VAT_RATES.includes(vatRate)) throw invalid(`${at}: KDV oranı ${VAT_RATES.map(rate => `%${rate}`).join(", ")} olabilir.`, "vatRate", { line });
    return {
      id: old?.id || "",
      itemId,
      code: same ? old.code : limitedField(card?.code || item.code, 60, "Stok Kodu", "lines"),
      name,
      description: limitedField(item.description, 300, `${at} açıklaması`, "lines"),
      unit: unitLabel(limitedField(item.unit || card?.unit || "Adet", 20, "Birim", "lines")),
      qty: qtyInput(item.qty, at, line),
      unitPrice: Math.round(unitPrice * 10_000) / 10_000,
      discountRate: numberOf(item.discountRate, `${at} iskontosu`, "discountRate", { min: 0, max: 100, line }) || 0,
      vatRate,
      sourceLineId: old?.sourceLineId || "",
    };
  });
}

const tl = cents => roundMoney(cents / 100);
/** Kalemlerin ve belgenin tutarları (belgenin para biriminde). Dönüş: kalemler tutarlarıyla. */
export function computeLines(lines, { pricesIncludeVat, discountRate }) {
  try {
    const computed = computeInvoice(lines, { pricesIncludeVat, discountRate });
    return lines.map((line, index) => {
      const { base, discount, net, vat, gross } = computed.lines[index];
      return { ...line, base: tl(base), discount: tl(discount), net: tl(net), vat: tl(vat), gross: tl(gross) };
    });
  } catch (error) {
    if (!(error instanceof InvoiceInputError)) throw error;
    const at = /^(\d+)\. kalem/.exec(error.message);
    throw invalid(error.message.replace("Faturanın ödenecek tutarı", "Belgenin toplamı"), error.field || "lines", at ? { line: Number(at[1]) - 1 } : {});
  }
}
/** Kayıtlı kalemlerden belge toplamları (faturanın computeInvoice toplamlarıyla aynı adlar ve sayılar). */
export function totalsOf(lines, pricesIncludeVat) {
  const cents = value => Math.round((Number(value) || 0) * 100);
  const sum = { base: 0, discount: 0, baseNet: 0, discountNet: 0, net: 0, vat: 0, gross: 0 };
  const rates = new Map();
  for (const line of lines) {
    const own = { base: cents(line.base), discount: cents(line.discount), net: cents(line.net), vat: cents(line.vat), gross: cents(line.gross) };
    Object.assign(own, exclusiveParts({ base: own.base, net: own.net, vatRate: line.vatRate }, pricesIncludeVat));
    for (const key of Object.keys(sum)) sum[key] += own[key];
    const rate = rates.get(line.vatRate) || { rate: line.vatRate, net: 0, vat: 0 };
    rate.net += own.net;
    rate.vat += own.vat;
    rates.set(line.vatRate, rate);
  }
  return {
    ...Object.fromEntries(Object.entries(sum).map(([key, value]) => [key, tl(value)])),
    payable: tl(sum.gross),
    byRate: [...rates.values()].sort((a, b) => a.rate - b.rate).map(row => ({ rate: row.rate, net: tl(row.net), vat: tl(row.vat) })),
  };
}

const TERMS = Object.freeze({ paymentTerms: [500, "Ödeme Koşulu"], deliveryTerms: [500, "Teslim"], note: [2000, "Not"] });
/**
 * Belgenin üst alanları (alıcı ve kalemler dışında). existing: düzenlenen belge (gövdede olmayan alan eski değerinde kalır). Geçerlilik yalnız teklifte; gövdede hiç yoksa teklif tarihi + validDays.
 */
export function headInput(body, { kind, existing = null, today, validDays, pricesIncludeVat }) {
  const own = kind === "order" ? "Sipariş" : "Teklif";
  const pick = key => (body[key] === undefined ? existing?.[key] : body[key]);
  // Gövdede hiç yoksa bugün; boş ya da takvimde olmayan gün bugün sayılmaz.
  const issueDate = dateInput(pick("issueDate") === undefined ? today : pick("issueDate"), `${own} tarihi`, "issueDate", { required: true });
  let validUntil = "";
  if (kind === "offer") {
    const given = pick("validUntil");
    validUntil = given === undefined ? (validDays ? addDays(issueDate, validDays) : "") : dateInput(given, "Geçerlilik", "validUntil");
    if (validUntil && validUntil < issueDate) throw invalid(`Geçerlilik (${dayText(validUntil)}) teklif tarihinden (${dayText(issueDate)}) önce olamaz.`, "validUntil");
  }
  const deliveryDate = dateInput(pick("deliveryDate"), "Teslim tarihi", "deliveryDate");
  const currency = text(pick("currency")) || "TRY";
  if (!Object.hasOwn(CURRENCIES, currency)) throw invalid("Para birimi tanınmadı; listeden seçin.", "currency");
  const rate = currency === "TRY" ? 1 : Math.round((numberOf(pick("rate"), "Döviz kuru", "rate", { max: 1e6 }) || 0) * 1e6) / 1e6;
  return {
    issueDate,
    validUntil,
    deliveryDate,
    currency,
    rate,
    pricesIncludeVat: pick("pricesIncludeVat") === undefined ? pricesIncludeVat === true : pick("pricesIncludeVat") === true,
    discountRate: numberOf(pick("discountRate"), "Genel iskonto", "discountRate", { min: 0, max: 99.99 }) || 0,
    ...Object.fromEntries(Object.entries(TERMS).map(([key, [max, label]]) => [key, limitedField(pick(key), max, label, key)])),
  };
}

// "2027'de", "2026'da", "2025'te": yılın son okunan sözcüğüne göre.
const ONES = ["", "de", "de", "te", "te", "te", "da", "de", "de", "da"];
const TENS = ["de", "da", "de", "da", "ta", "de", "ta", "te", "de", "da"];
export const onDay = iso => `${dayText(iso)}'${ONES[Number(iso[3])] || TENS[Number(iso[2])]}`;
