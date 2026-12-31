// 2.5.8: fatura / fiş / makbuz / proforma PDF'inin teklif çıktısından ÖNCEKİ kodla aynı kaldığının kanıtı (test/teklif-cikti-258.test.mjs). pdfOzeti sıkıştırmayı açar, oluşturma saatini ve akış
// uzunluklarını atar: kalan her bayt (yazı, yer, renk, yazı tipi) özete girer; zlib sürümü sonucu değiştirmez. Beklenen özetler 5e0fc9d3e'nin invoice-pdf.mjs'iyle üretildi:
//   node -e 'import("./test/fixtures/teklif-fatura-ornek.mjs").then(async m => console.log(m.ozetler((await import("<eski kopya>/server/lib/invoice-pdf.mjs")).invoicePdf)))'
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";

export function pdfOzeti(buffer) {
  const hash = createHash("sha256");
  let at = 0;
  for (;;) {
    const start = buffer.indexOf("stream\n", at);
    if (start < 0) break;
    hash.update(buffer.subarray(at, start).toString("latin1").replace(/\/Length\d? \d+/g, "").replace(/\/CreationDate \([^)]*\)/, "").replace(/\/ID \[[^\]]*\]/, ""));
    const end = buffer.indexOf("\nendstream", start);
    const body = buffer.subarray(start + 7, end);
    let data = body;
    try {
      data = inflateSync(body);
    } catch {
      // sıkıştırılmamış akış (JPEG) olduğu gibi
    }
    hash.update(data);
    at = end + 10;
  }
  return hash.digest("hex").slice(0, 24);
}

const seller = { name: "Örnek Mobilya San. Tic. Ltd. Şti.", taxOffice: "Kadıköy", taxNo: "1234567890", address: "Bağdat Cad. 1", district: "Kadıköy", city: "İstanbul", phone: "0216 111 22 33", email: "bilgi@ornek.example", mersisNo: "0123", banks: [{ name: "Banka", iban: "TR330006100519786457841326" }] };
const party = { name: "Yıldız İnşaat A.Ş.", taxOffice: "Nilüfer", taxNo: "0987654321", address: "Çarşı Cad. 5", district: "Nilüfer", city: "Bursa", phone: "0224 111 22 33" };
const line = (extra = {}) => ({ code: "", name: "Kapı", description: "", unit: "Adet", qty: 10, unitPrice: 1500, discountRate: 0, vatRate: 20, vat: 3000, net: 15000, withholdingCode: "", ...extra });
const doc = (extra = {}) => ({
  kind: "sale", kindLabel: "Satış Faturası", profile: "KAGIT", typeCode: "SATIS", status: "issued", displayNo: "FIS2027000000001", number: "FIS2027000000001", issueDate: "2027-01-10", issueTime: "09:00", dueDate: "2027-02-10", currency: "TRY", rate: 1,
  pricesIncludeVat: false, seller, party, lines: [line()], baseTotal: 15000, baseNetTotal: 15000, discountTotal: 0, discountNetTotal: 0, netTotal: 15000, vatTotal: 3000, grossTotal: 18000, withheldTotal: 0, stoppageTotal: 0, stoppageRate: 0,
  payableTotal: 18000, tryPayable: 18000, byRate: [{ rate: 20, net: 15000, vat: 3000 }], amountInWords: "Yalnız On Sekiz Bin Türk Lirası", note: "Teslim edildi.", payment: { mode: "open", cash: [{ method: "cash", amount: 500 }] }, ...extra,
});
export const ORNEKLER = {
  "Müşteri Fişi": [doc()],
  Proforma: [doc({ status: "draft", displayNo: "", number: "" })],
  "e-Arşiv, iskontolu, kodlu, 60 kalem": [doc({ profile: "EARSIVFATURA", discountTotal: 100, discountNetTotal: 100, lines: Array.from({ length: 60 }, (_, i) => line({ code: `STK-${i}`, name: `Kalem ${i} uzun adı satıra sığmasın diye biraz daha uzatılmış ürün`, discountRate: 5, description: i % 7 ? "" : "Açıklama" })) })],
  "e-Fatura, döviz, tevkifat": [doc({ profile: "TICARIFATURA", currency: "USD", rate: 41.2345, tryPayable: 742221, withheldTotal: 1500, lines: [line({ withholdingCode: "601", withholdingRate: 50 })] })],
  "e-SMM": [doc({ kind: "smm", kindLabel: "Serbest Meslek Makbuzu", profile: "ESMM", stoppageTotal: 3000, stoppageRate: 20, payableTotal: 15000 })],
  "Alış Kaydı": [doc({ kind: "purchase", kindLabel: "Alış Faturası" })],
  "İptal + iade": [doc({ status: "cancelled", cancelledAt: "2027-01-11T09:00:00.000Z", cancelReason: "Yanlış" }), doc({ kind: "sale_return", kindLabel: "Satıştan İade" })],
};
export const ozetler = invoicePdf => Object.fromEntries(Object.entries(ORNEKLER).map(([ad, docs]) => [ad, pdfOzeti(invoicePdf(docs, { footer: "Teşekkür ederiz.", officeName: "Örnek Ofis", signatureArea: true }))]));
/** En küçük geçerli JPEG (logo). */
export const LOGO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
