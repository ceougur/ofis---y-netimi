// 2.5.8 Teklif ve Sipariş çıktısı: belge PDF'i (faturanın çizimi, lib/invoice-pdf.mjs belge metinleriyle), belge Excel'i, liste PDF / Excel'i.
// Başlık KENDİ tabelamız (kural 18, S-258-4): logo + Tabela Adı (boşsa unvan); altında adres, vergi no, telefon ve e-posta "Yalnız Tabela Adı" seçiliyken de yazar. Müşteri imza kutusu
// BASILMAZ (kural 17). Tutarlar belgenin para biriminde; Excel'de gerçek sayı.
import { invoicePdf } from "./invoice-pdf.mjs";
import { dayText } from "./offer-input.mjs";
import { tablePdf } from "./report-pdf.mjs";
import { buildXlsx } from "./xlsx-write.mjs";

const unitOf = currency => (currency === "TRY" ? "TL" : currency);
const moneyFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const priceFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 });
const money = value => moneyFormat.format(Number(value) || 0);
const plain = value => numberFormat.format(Number(value) || 0);
const TITLES = Object.freeze({ offer: "FİYAT TEKLİFİ", order: "SİPARİŞ FORMU" });

/** Başlıktaki ad ve altındaki unvan. signLines: rapor başlığı ayarı (lib/report-header.mjs); null = Tabela Adı boş. */
export function sellerHead({ seller, signLines, officeName }) {
  const firm = seller.name || [seller.firstName, seller.familyName].filter(Boolean).join(" ") || officeName;
  if (!signLines) return { name: firm, sub: "" };
  return { name: signLines[0], sub: signLines.length > 1 && firm !== signLines[0] ? firm : "" };
}
const facts = doc => [
  [doc.kind === "order" ? "Sipariş No" : "Teklif No", doc.number],
  [doc.kind === "order" ? "Sipariş Tarihi" : "Teklif Tarihi", dayText(doc.issueDate)],
  doc.validUntil ? ["Geçerlilik", dayText(doc.validUntil)] : null,
  doc.deliveryDate ? ["Teslim Tarihi", dayText(doc.deliveryDate)] : null,
  doc.source ? ["Teklif No", `${doc.source.number} · ${dayText(doc.source.issueDate)}`] : null,
  doc.currency === "TRY" ? null : doc.rate > 0 ? ["Döviz / Kur", `${doc.currency} · ${String(doc.rate).replace(".", ",")}`] : ["Para Birimi", doc.currency],
].filter(Boolean);
const conditions = doc => [
  doc.paymentTerms ? `Ödeme Koşulu: ${doc.paymentTerms}` : "",
  doc.deliveryTerms ? `Teslim: ${doc.deliveryTerms}` : "",
  doc.note ? `Not: ${doc.note}` : "",
].filter(Boolean);
// Kapanış cümlesi (kural 17): "bağlayıcı değildir" sözü konmaz.
const closing = doc => (doc.kind === "offer" && doc.validUntil ? `Bu teklif ${dayText(doc.validUntil)} tarihine kadar geçerlidir.` : "");
const ibans = seller => (seller.banks || []).filter(bank => bank.iban).map(bank => `${bank.name ? `${bank.name} ` : ""}IBAN: ${bank.iban.replace(/(.{4})/g, "$1 ").trim()}`).join("   ");

/** doc: routes/offers.mjs detail(). seller: Fatura Ayarları › Firma Bilgisi. */
export function offerPdf(doc, { seller = {}, signLines = null, officeName = "" } = {}) {
  const { totals } = doc;
  return invoicePdf(
    [{
      ...doc,
      displayNo: doc.number,
      status: "",
      seller,
      baseTotal: totals.base,
      baseNetTotal: totals.baseNet,
      discountTotal: totals.discount,
      discountNetTotal: totals.discountNet,
      netTotal: totals.net,
      vatTotal: totals.vat,
      grossTotal: totals.gross,
      payableTotal: totals.payable,
      byRate: totals.byRate,
      texts: {
        title: TITLES[doc.kind],
        seller: sellerHead({ seller, signLines, officeName }),
        facts: facts(doc),
        buyerExtra: doc.party.contact ? [`Yetkili: ${doc.party.contact}`] : [],
        total: "Genel Toplam",
        notes: [doc.amountInWords, ...conditions(doc), ibans(seller), closing(doc)],
      },
    }],
    { officeName, logo: seller.logo || "" },
  );
}

export function offerXlsx(doc, { seller = {}, signLines = null, officeName = "", now } = {}) {
  const head = sellerHead({ seller, signLines, officeName });
  const { party, totals } = doc;
  const place = [party.address, [party.district, party.city].filter(Boolean).join(" / ")].filter(Boolean).join(" ");
  const own = [seller.address, [seller.district, seller.city].filter(Boolean).join(" / ")].filter(Boolean).join(" ");
  const tax = row => [row.taxOffice ? `Vergi Dairesi: ${row.taxOffice}` : "", row.taxNo ? `Vergi No: ${row.taxNo}` : ""].filter(Boolean).join(" · ");
  const contact = row => [row.phone ? `Tel: ${row.phone}` : "", row.email ? `E-Posta: ${row.email}` : ""].filter(Boolean).join(" · ");
  const unit = unitOf(doc.currency);
  const price = `Birim Fiyat (${unit})`;
  const vat = `KDV (${unit})`;
  const total = `Tutar (${unit})`;
  const coded = doc.lines.some(line => line.code);
  const described = doc.lines.some(line => line.description);
  const columns = ["Sıra", ...(coded ? ["Stok Kodu"] : []), "Mal / Hizmet", ...(described ? ["Açıklama"] : []), "Miktar", "Birim", price, "İskonto %", "KDV %", vat, total];
  const rows = doc.lines.map((line, index) => ({
    Sıra: String(index + 1), "Stok Kodu": line.code, "Mal / Hizmet": line.name, Açıklama: line.description, Miktar: plain(line.qty), Birim: line.unit, [price]: priceFormat.format(line.unitPrice),
    "İskonto %": line.discountRate ? plain(line.discountRate) : "", "KDV %": String(line.vatRate), [vat]: money(line.vat), [total]: money(line.net),
  }));
  const sum = (label, value) => ({ "Mal / Hizmet": label, [total]: money(value) });
  const discounted = totals.discountNet > 0;
  const buffer = buildXlsx(
    [{
      name: doc.kindLabel,
      columns,
      rows,
      preamble: [
        { text: head.name, bold: true }, head.sub, own, tax(seller), contact(seller),
        { text: TITLES[doc.kind], bold: true }, ...facts(doc).map(([label, value]) => `${label}: ${value}`),
        { text: `Sayın ${party.name}`, bold: true }, party.contact ? `Yetkili: ${party.contact}` : "", place, tax(party), contact(party),
      ].filter(Boolean),
      footers: [
        ...(discounted ? [sum("Mal / Hizmet Toplamı", totals.baseNet), sum("Toplam İskonto", totals.discountNet)] : []),
        sum("Matrah (KDV Hariç)", totals.net),
        ...totals.byRate.map(row => sum(`KDV %${row.rate}`, row.vat)),
        sum("Genel Toplam", totals.payable),
      ],
      footnotes: [doc.amountInWords, ...conditions(doc), ibans(seller), closing(doc)],
    }],
    { now, title: `${doc.kindLabel} ${doc.number}`, company: head.name },
  );
  return buffer;
}

// ---------- Liste ----------
const listHeads = kind => ["Tarih", kind === "order" ? "Sipariş No" : "Teklif No", "Alıcı", kind === "order" ? "Teslim Tarihi" : "Geçerlilik", "Durum"];
const listCells = row => [dayText(row.issueDate), row.number, row.partyName, dayText(row.kind === "order" ? row.deliveryDate : row.validUntil), row.stateLabel];
// Para birimleri toplanmaz: tek para biriminde bir TOPLAM, birden çoğunda para birimi başına bir satır.
const totalLabel = (data, sum) => (data.totals.byCurrency.length > 1 ? `TOPLAM ${unitOf(sum.currency)}` : "TOPLAM");

export function offerListPdf(data, { now, header, userName }) {
  const cell = (value, currency) => `${money(value)} ${unitOf(currency)}`;
  const amounts = row => [cell(row.net, row.currency), cell(row.vat, row.currency), cell(row.payable, row.currency)];
  return tablePdf({
    now,
    title: data.title,
    subtitle: data.subtitle,
    headers: [...listHeads(data.kind), "Matrah", "KDV", "Toplam"],
    types: ["", "", "", "", "", "money", "money", "money"],
    rows: data.items.map(row => [...listCells(row), ...amounts(row)]),
    footers: data.totals.byCurrency.map(sum => [totalLabel(data, sum), `${sum.count} belge`, "", "", "", ...amounts(sum)]),
    notes: data.remainingError ? [data.remainingError] : undefined,
    ...header,
    userName,
  });
}
export function offerListXlsx(data, { now, preamble }) {
  const heads = listHeads(data.kind);
  const columns = [...heads, "Para Birimi", "Matrah", "KDV", "Toplam"];
  const amounts = row => ({ "Para Birimi": unitOf(row.currency), Matrah: money(row.net), KDV: money(row.vat), Toplam: money(row.payable) });
  return buildXlsx(
    [{
      name: data.title,
      columns,
      preamble,
      rows: data.items.map(row => ({ ...Object.fromEntries(listCells(row).map((value, index) => [heads[index], value])), ...amounts(row) })),
      footers: data.totals.byCurrency.map(sum => ({ [heads[0]]: totalLabel(data, sum), [heads[1]]: `${sum.count} belge`, ...amounts(sum) })),
      footnotes: data.remainingError ? [data.remainingError] : [],
    }],
    { now, title: data.title },
  );
}
