// Fatura (v2.0.15): satış, alış, satıştan iade, alıştan iade ve serbest meslek makbuzu. Belge birincil kayıttır; stok
// hareketi, cari borç/alacağı, peşin tahsilat/ödeme (Kasa), çek/senet (portföy, verilen evrak, ciro) ve vadeli satışın
// taksit kartı faturaya bağlı olarak AYNI işlem bloğunda yazılır (store.tx: BEGIN IMMEDIATE … COMMIT; bir adım
// başarısız olursa ROLLBACK, hiçbir satır kalmaz). En dış COMMIT'ten önce mutabakat kapısı (lib/integrity.mjs) fatura
// ↔ kalemler ↔ cari ↔ stok ↔ çek/senet ↔ taksit ↔ Ana Defter eşitliğini denetler; sapma varsa işlem geri alınır.
//
// Yaşam döngüsü
//   taslak (draft)  : deftere dokunmaz, numarası yoktur; düzeltilir, silinir, proforma olarak yazdırılır.
//   kesildi (issued): numara verilir (seri + yıl + 9 hane; VUK sıra-tarih uyumu), defterlere yazılır. Kesilmiş fatura
//                     düzeltilmez (yasal belge): iptal edilir ya da iade faturası kesilir.
//   iptal (cancelled): numara korunur; bütün defter etkileri birebir geri alınır. Tahsilatı olan taksit kartı, tahsil
//                     ya da ciro edilmiş çek, satılmış mal (stok eksiye düşer), kilitli dönem ve iadesi olan fatura
//                     iptali durdurur (iade faturası kesilir).
import { randomInt, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseQty } from "../lib/accounts.mjs";
import { asOf } from "../lib/as-of.mjs";
import { ADAPTERS, DEFAULT_ADAPTER, adapterInfo, connect, integratorPortalUrl, integratorUrl, isPortalUrl, testOnlyUrl } from "../lib/einvoice/adapters.mjs";
import { EDM_URLS } from "../lib/einvoice/edm.mjs";
import { batchOf, batchUser } from "../lib/audit.mjs";
import { storageFailure } from "../lib/db.mjs";
import { readUbl } from "../lib/einvoice/ubl-read.mjs";
import { UNIT_CODE_KEYS, buildUbl, ublFileName } from "../lib/einvoice/ubl-tr.mjs";
import { viewXslt } from "../lib/einvoice/gorunum.mjs";
import { karekodOf } from "../lib/einvoice/karekod.mjs";
import { ATTEMPT_EVENTS, journalRowsOf, usageSinceOf, recordUsage, summarizeUsage, usageDecision, usageTransition, windowMonths } from "../lib/einvoice/kullanim.mjs";
import { EINVOICE_PROFILES, NOT_SENT_CODES, SEND_DUPLICATE, SEND_INTENT, SEND_OUTCOMES, TRANSMITTED, uncertainWindow, cancelDeadlineText, cancelLateText, cancelWindow, transmissionOf, windowLabel } from "../lib/einvoice/iptal-suresi.mjs";
import { HttpError, limited, ok, parseJson, readJson, sendBuffer, text } from "../lib/http.mjs";
import { bodyHash, createIdempotency } from "../lib/idempotency.mjs";
import { createInvoiceAdvance } from "../lib/invoice-advance.mjs";
import { createInvoiceOrder } from "../lib/invoice-order.mjs";
import { createInvoiceRestore, hasEffects } from "../lib/invoice-restore.mjs";
import { invoicePdf } from "../lib/invoice-pdf.mjs";
import { jpegInfo } from "../lib/pdf-write.mjs";
import { CURRENCIES, DEFAULT_SERIES, EXEMPTIONS, EXPENSES, INVOICE_KINDS, InvoiceInputError, SCENARIOS, STOPPAGE_DEFAULT, VAT_RATES, WITHHOLDING, amountInWords, cents, computeInvoice, exclusiveParts, lineAccount, priceForNetFee, toTry, typeCode } from "../lib/invoice-math.mjs";
import { PAY_STATES, settleInvoices } from "../lib/invoice-settle.mjs";
import { CLOSER_MODES, bondLockOf, buildObligations, devirSideOf, doubtfulHoldings, lockChainOf } from "../lib/obligation-queue.mjs";
import { cardShareKey, invoiceItemKey, invoiceShareKey } from "../lib/devir/doubtful-piece.mjs";
import { hasHistory, isSummaryRow, pastCardHeld, pastCoverKept, pastHeldPlans, readHistory, sourceOf } from "../lib/devir/history.mjs";
import { planInLabel, planItemNumbers } from "../lib/plan-item-no.mjs";
import { createObligationInput, lockPrintOf } from "../lib/obligation-input.mjs";
import { editCutsOf } from "../lib/cover-scope.mjs";
import { parseAmount, roundMoney } from "../lib/money.mjs";
import { METHODS, METHODS_IN, METHODS_OUT, methodLabel, methodInput } from "../lib/pay-method.mjs";
import { bankForm, negativeConfirmed } from "../lib/bank/module-ref.mjs";
import { posMetaOf } from "../lib/bank/pos.mjs";
import { doubtfulState, ledgerBalanceMinor, writeOffBalanceGuard, writeOffDebtGuard } from "../lib/bank/doubtful.mjs";
import { createDoubtfulVat } from "../lib/bank/doubtful-vat.mjs";
import { canUser, seesPlans } from "../lib/permissions.mjs";
import { assertRowVersion } from "../lib/row-version.mjs";
import { createSecretBox } from "../lib/secret-box.mjs";
import { addMonths, dayText, isoDay, unplannedCut } from "../lib/plans.mjs";
import { createReportHeader, readReportHeader, REPORT_HEADER_KEY, reportHeaderInput } from "../lib/report-header.mjs";
import { BOOK_TYPE_KEY, bookTypeChoices, bookTypeInput, bookTypeOf } from "../lib/book-type.mjs";
import { tablePdf, tl } from "../lib/report-pdf.mjs";
import { ANONYMOUS_TCKN, classifyTaxId, isValidIban, isValidMersis, normalizeIban, partyIssues, partyProblems, splitPersonName } from "../lib/tax-id.mjs";
import { UNITS, unitLabel } from "../lib/units.mjs";
import { buildXlsx } from "../lib/xlsx-write.mjs";
import { createZip } from "../lib/zip.mjs";
import { keptOf, mergeFloor } from "../lib/number-floor.mjs";
import { systemClock } from "../lib/clock.mjs";
import { RESTORE_NOTICE_KEY } from "../lib/company-backups.mjs";
import { archivedFaces, attachDevirSide, carriedInvoices, entryOffsets, kalemBelgesi, openReopened, pastManualEntries, reopenedOf, searchableEttn } from "../lib/devir/open-items.mjs";
import { archiveInvoiceToken, archiveReturnCandidates, archiveYearsOf, closedArchives, parseArchiveInvoiceId, parseKalemInvoiceId, readArchiveInvoice, writeReturnArchiveRef } from "../lib/devir/archive-invoices.mjs";
import { ARCHIVE_HELP } from "../lib/devir/archive-open.mjs";
import { DEVIR_YEARS_KEY, devirYearsOfSetting } from "../lib/devir/archives.mjs";
import { REPEAT_NOTICE_KEY, renewedRepeats } from "../lib/invoice-repeat.mjs";
import { reboughtItems, samePrice, settledPrices } from "../lib/stock-price.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const validDate = value => {
  if (!DATE.test(String(value || ""))) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
};
const SETTINGS_KEY = "invoice.settings";
// 2.4.4 (E5; kullanıcı sorunu 19.10.2026 "Kullanıcı Bulunamadı (11010)"): Web Servis Kullanıcı Adı alanına servis adresi yazılmış mı. İstemcide aynı
// kural (hof-invoices.js integratorUsernameIsUrl) kaydetmeden önce uyarır; sunucu da reddeder (istemci atlanabilir).
export const integratorUsernameIsUrl = value => /https?:\/\/|\.svc/i.test(String(value || ""));
export const INTEGRATOR_USERNAME_URL_MESSAGE = "Web Servis Kullanıcı Adı alanına servis adresi yazılmış. Bu alana EDM'nin verdiği web servis kullanıcı adını yazın (adres değil); servis adresi gerekiyorsa Servis Adresi alanına yazılır, boş bırakılırsa seçilen ortamın adresi kullanılır.";
export const PROFILES = Object.freeze({
  KAGIT: "Kâğıt Fatura",
  EARSIVFATURA: "e-Arşiv Fatura",
  TEMELFATURA: "e-Fatura (Temel)",
  TICARIFATURA: "e-Fatura (Ticari)",
  ESMM: "e-SMM",
});
// waiting: "Kes, Sonra Gönder" — etkileri işlenmiş, e-Belge numarası gönderimde verilir (GİB serisinde boşluk kalmaz).
// withdrawn: Gönderilecekler'den silindi — etkiler yerinde, Müşteri Fişi numarasıyla kalır; istenirse yine gönderilir (kâğıt makbuz olarak bırakılan
// serbest meslek makbuzu gönderilmez — 2.4.4 MM4 alt kararı, paperReceiptBlockOf).
const E_STATES = Object.freeze({ waiting: "Gönderilecek", withdrawn: "Gönderilmeyecek", none: "Gönderilmedi", exported: "XML Hazır", draft: "Portalda Taslak", processing: "İşleniyor", sent: "Gönderildi", accepted: "Kabul Edildi", rejected: "Reddedildi", error: "Hata", cancelled: "Entegratörde İptal" });
// Gönderilebilir (ilk kez ya da hatadan sonra yeniden) ve sorgulanabilir e-Belge durumları.
// draft (İz 7.3): EDM portalına taslak yüklendi (LoadInvoice) — henüz gönderilmedi; belge düzenlenebilir, taslak yenilenir ya da gönderilir.
const E_SENDABLE = new Set(["", "none", "exported", "error", "waiting", "withdrawn", "draft"]);
const E_TRACKED = new Set(["draft", "processing", "sent", "accepted", "rejected", "error", "cancelled"]);
// Sonucu belirsiz gönderim (2.4.0 bitiş turu, yargıç Y3 / eleştirmen S1): entegratöre istek gitti ama yanıt gelmedi (bağlantı koptu) — durum
// "none" kalır, e_adapter yazılır. Belge EDM'ye ulaşmış olabilir: durum sorulmadan silinmez, düzenlenmez, iptal edilmez, yeniden gönderilmez.
const uncertainSend = row => (row.eStatus || "none") === "none" && Boolean(row.eAdapter);
const UNCERTAIN_TEXT = "Son e-Belge gönderiminin sonucu belirsiz (entegratöre bağlantı koptu; belge ulaşmış olabilir). Önce Durum Sorgula: belge entegratörde yoksa yeniden gönderilir ya da değiştirilir.";
// 2.4.4 (31d E1): gönderim izinin iletisi — kesin sonuç gelince yerini sonucun iletisi alır; kalırsa program yanıt gelmeden kesilmiştir.
const SENDING_TEXT = "Gönderim başladı, sonuç bekleniyor. Bu ileti kalırsa (program kapandı ya da bağlantı koptu) sonuç kaydedilmemiştir: önce Durum Sorgula ile bakın; belge entegratördeyse gönderilmiş sayılır, değilse yeniden gönderilir.";
const DUPLICATE_FOUND_TEXT = "EDM bu belgeyi (aynı numara ve ETTN) önceki bir gönderimden tanıdı: belge entegratöre ulaşmış; yeniden gönderilmedi, durum güncellendi.";
// 2.4.4 (31d E4): iptal izi — EDM'ye iptal isteği gönderilmeden ÖNCE İşlem Geçmişi'ne yazılır (yanıt kaydedilmeden program kesilirse belge programda
// iletilmiş görünür, EDM'de iptaldir; süre dolduktan sonraki İptal Et "süre doldu" demeden önce EDM'ye sorar).
const CANCEL_INTENT = "invoice.e.cancelling";
// 31e İNCELE-3: iptal isteği EDM'ye ulaşıp KESİN reddedildi (EDM hata kodu) ya da hiç gitmedi — iptal izini kapatır.
const CANCEL_FAILED = "invoice.e.cancel-failed";
const CANCEL_DEFINITE_CODES = new Set(["integrator-rejected", "integrator-contract", "integrator-unreachable"]);
// 31e E1-Y: Durum Sorgula'nın yanıtı yoldayken belge başka oturumda değişti (yeniden gönderim başladı, sonuç yazıldı) — eski sonuç yazılmaz.
const STATUS_STALE_TEXT = "Durum sorgulanırken belgenin e-Belge durumu başka bir oturumda değişti (ör. yeniden gönderim başladı); sorgunun sonucu yazılmadı. Birkaç saniye sonra kartı yenileyin, gerekirse yeniden Durum Sorgula'ya basın.";
// 31e kontrol turu 2 (A3): bu arada yeni gönderim başlamadı, yalnız başka bir sorgu (başka oturumun Durum Sorgula'sı, iptal öncesi sorgu) durumu yazdı.
const STATUS_REFRESHED_TEXT = "Belgenin durumu bu sırada başka bir sorguyla güncellendi; kartı yenileyip gerekirse yeniden sorgulayın.";
const UUID_IN_TEXT = /\bUUID\s*=\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
const ID_IN_TEXT = /(?<![A-Za-z])ID\s*=\s*([A-Za-z0-9]+)/;
/**
 * 2.4.4 (31d E1): EDM 11048 ("Daha önce gönderdiğiniz bir faturayı / SMM'yi tekrar göndermeye çalıştınız") iletisi BU belgeyi mi gösteriyor? Gerçek EDM
 * iletisi "UUID=<ETTN> ID=<numara> için …" biçimindedir (17.10.2026). İletide geçen numara ve ETTN'nin HEPSİ belgeninkiyle aynıysa (en az biri geçmeli)
 * önceki gönderim EDM'ye ulaşmış olabilir: çağıran "Hata" yazmadan önce durumu sorar. Biri farklıysa ya da ikisi de yoksa bugünkü yol (Hata + iletisi).
 */
export function duplicateNamesOwn(error, doc) {
  const text = `${error?.message || ""} ${error?.extra?.detail || error?.detail || ""}`;
  const uuid = (text.match(UUID_IN_TEXT) || [])[1] || "";
  const id = (text.replace(UUID_IN_TEXT, " ").match(ID_IN_TEXT) || [])[1] || "";
  if (!uuid && !id) return false;
  if (uuid && uuid.toLowerCase() !== String(doc?.ettn || "").toLowerCase()) return false;
  if (id && id.toUpperCase() !== String(doc?.number || "").toUpperCase()) return false;
  return true;
}
// EDM: hiç gönderilmemiş belgenin durumu sorulunca "Fatura bulunamadı" (hata kodu 11017) — gerçek test ortamında görüldü (16.10.2026,
// docs/kanit/2026-10-16/edm-bilinmeyen).
// 2.4.4 madde 22: "belge entegratörde YOK" kodları servis (profil) başınadır, TEK yerde. e-SMM servisi (ESmmEDM.svc) de aynı kodu verir — gerçek EDM
// test ortamında DOĞRULANDI (madde 24, 22.10.2026, docs/kanit/2026-10-22/244-edm/gercek-2/f-bulunamadi.json): olmayan makbuz için GetSMMStatus ve CancelSMM
// "SMM bulunamadı (EDM hata kodu 11017)". Belirsiz e-SMM gönderimi bu yüzden e-Arşiv gibi Durum Sorgula'dan temizlenir, aynı numarayla yeniden gönderilir,
// 8 gün geçmişse yalnız programda iptal EDM'de yoksa serbesttir.
const MISSING_CODES = Object.freeze({ default: new Set(["11017"]), ESMM: new Set(["11017"]) });
const remoteMissing = (error, profile = "") => (MISSING_CODES[profile] || MISSING_CODES.default).has(String(error?.extra?.integratorCode || error?.integratorCode || ""));
const E_VIEWABLE = new Set(["processing", "sent", "accepted", "rejected", "cancelled"]);
// Resmî görüntü önbelleğe yalnız son hâlinde alınır (işlenirken entegratörün görüntüsü değişebilir).
const E_FINAL_VIEW = new Set(["sent", "accepted", "rejected", "cancelled"]);
// Test ortamı serileri (kullanıcı kararı 16.10.2026: "entegre et ama müşteriler şimdilik yalnız test linkiyle denesin"): entegratörün TEST
// ortamına giden e-Belge firmanın kendi serisinden değil bu serilerden numara alır — canlıya geçince firmanın serisi 1'den başlar, test
// belgesinin numarası değişmez, belgenin test olduğu serisinden anlaşılır (ekranda, PDF'te ve görünümde "Test" işareti). Firma bu adları
// kendi serisi olarak seçemez; test serisinden numara almış belge canlı ortamda gönderilmez.
export const TEST_SERIES = Object.freeze({ efatura: "TEF", earsiv: "TEA", esmm: "TES" });
const TEST_SERIES_SET = new Set(Object.values(TEST_SERIES));
// Seri alanlarının ekrandaki adları (Fatura Ayarları → Seriler; iletilerde hangi alanın değişeceği söylenir).
const SERIES_LABELS = { paper: "Belge Serisi (Fiş ve Kâğıt Belge)", smm: "Serbest Meslek Makbuzu Serisi", internal: "İç İade Serisi", efatura: "e-Fatura Serisi", earsiv: "e-Arşiv Serisi", esmm: "e-SMM Serisi" };
const SIDE_KINDS = { sale: ["sale", "smm", "sale_return"], purchase: ["purchase", "purchase_return"] };
const MAX_LINES = 500;
const DEFAULTS = Object.freeze({
  // stamp: kaşe / imza görseli (JPEG, logo kurallarıyla; İz 9, kullanıcı isteği 16.10.2026) — e-Belge görünümünde GİB logosunun altında, PDF'te
  // "Düzenleyen" kutusunda; varsayılan yalnız e-Arşivde (eView.stampEfatura ile e-Faturada da). Belgeye kopyalanmaz.
  // logo: belgenin sol üstüne basılan JPEG (data:image/jpeg;base64,…; en çok LOGO_MAX_BYTES). Belgeye kopyalanmaz (seller_json'a girmez); PDF her zaman güncel logoyu basar.
  seller: { name: "", partyKind: "company", firstName: "", familyName: "", taxNo: "", taxOffice: "", mersisNo: "", tradeRegistry: "", address: "", district: "", city: "", postalCode: "", country: "Türkiye", phone: "", email: "", website: "", banks: [], logo: "", stamp: "" },
  // e-Dönüşüm (firmanın GİB'e kayıtlı olduğu sistemler). e-Arşiv, e-Fatura kaydı olmadan kullanılamaz.
  efatura: false,
  earsiv: false,
  esmm: false,
  // paper: programın kestiği bilgi fişi / kâğıt belge serisi (FIS2026000000001); e-Belge serileri bağlantı açılınca.
  series: { ...DEFAULT_SERIES },
  start: {},
  // signatureArea: PDF'in altında "Teslim Alan" ve "Düzenleyen (Kaşe / İmza)" kutuları (v2.0.15, QA A9).
  // itemTracking: fatura kaleminde Seri No / Lot No alanları (İz 7.4, isteğe bağlı; e-Belgede cac:ItemInstance, PDF'te kalem adının altında).
  defaults: { vatRate: 20, pricesIncludeVat: false, stoppageRate: STOPPAGE_DEFAULT, efaturaProfile: "TEMELFATURA", dueDays: 0, footer: "", saleScenario: "", purchaseScenario: "", signatureArea: true, itemTracking: false },
  // Entegratör bağlantısı (kullanıcı kararı: şimdilik yalnız EDM Bilişim). Parola veritabanında şifreli tutulur
  // (lib/secret-box.mjs); ekrana ve günlüğe hiç çıkmaz.
  // mailboxAlias: firmanın kendi posta kutusu (PK, gelen fatura); senderAlias: gönderici birim (GB). earchiveEmail: e-Arşiv faturası alıcının
  // e-postasına entegratörce gönderilir (ELEKTRONIK; kapalıysa KAGIT). autoCheckUser: cari kartında VKN/TCKN yazılınca mükellefiyet sorgulanır.
  // lastTest: son Bağlantıyı Test Et sonucu (Durum satırı). Kullanıcı kararı 16.10.2026 (Entegratör Ayarları kartı).
  // eView: e-Belge görünüm tasarımı (16.10.2026; lib/einvoice/gorunum.mjs). enabled kapalıysa entegratörün varsayılan görünümü; logo, banka
  // hesapları ve alt not Fatura Ayarları'ndaki değerlerdir (tek kaynak), burada yalnız gösterilip gösterilmeyeceği seçilir.
  eView: { enabled: true, logo: true, banks: true, footer: true, stamp: true, stampEfatura: false },
  // eOptions (Wolvox karşılaştırmasının kalan maddeleri; kullanıcı kararı 16.10.2026 "isteğe bağlı olarak olsun"):
  // balanceNote: cari bakiyesi e-Belgenin notuna; paymentMeans: ödeme şekli kodu (Nakit 10, Havale / EFT 42, Kart 48, Çek 20, Senet 60);
  // draftUpload: Gönder yerine EDM portalına taslak yükle (LoadInvoice; gönderim portaldan ya da programdan).
  // 2.4.3 (kullanıcı kararı 17.10.2026): paymentMeans varsayılan AÇIK — kapalıyken nakit ödenen belgede görünüm "Ödeme Şekli: Havale / EFT"
  // diyordu (IBAN varsa 42). eOptionsSet: kullanıcının kendisi kaydettiği seçenekler; 2.4.0–2.4.2'de ayar kaydedilirken seçenek dokunulmadan
  // false yazılmış olabilir, işaretsiz false varsayılana döner (kullanıcının bilerek kapattığı korunur).
  eOptions: { balanceNote: false, paymentMeans: true, draftUpload: false },
  eOptionsSet: {},
  integrator: { id: "edm", env: "test", baseUrl: "", username: "", passwordSealed: "", senderAlias: "", mailboxAlias: "", autoSend: false, earchiveEmail: true, autoCheckUser: false, lastTest: null },
});
const clone = value => JSON.parse(JSON.stringify(value));
const LOGO_MAX_BYTES = 150 * 1024;
const LOGO_MAX_SIDE = 1200;
const fail400 = (message, field = "", extra = {}) => {
  throw new HttpError(400, message, { code: "invoice-invalid", field, ...extra });
};
const pad2 = value => String(value).padStart(2, "0");
const moneyText = (value, currency = "TRY") => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0)} ${currency === "TRY" ? "TL" : currency}`;
const c2 = value => roundMoney((Number(value) || 0) / 100);
const toCents = value => Math.round((Number(value) || 0) * 100);
// 2.5.0 Ç7b tur 2d (KG-7 = A, KDVK 29/3; EK-1 M8 (1); docs/erp/C7B-FATURA-TASARIM.md §14.2): alış faturasının "KDV İndirim Dönemi" — belge ayı … belge yılını izleyen yılın Aralık'ı. Saklanan değer
// belge ayına eşitse '' (boş = belge ayı: tarih değişince dönem yeni ayı izler). Yalnız alışta; başka türde dolu değer 400 (sessizce yok sayılmaz). Kilit ayrıca denetlenmez: dönem ≥ belge ayı,
// belge kilitli dönemdeyse kayıt / Düzenle zaten 409.
const PERIOD_MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const periodLabel = month => `${PERIOD_MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
/** Yılın ilgi eki: 2026'nın, 2027'nin, 2028'in, 2029'un, 2030'un. */
const yearOf = year => `${year}'${["", "in", "nin", "ün", "ün", "in", "nın", "nin", "in", "un"][Number(year) % 10] || ["in", "un", "nin", "un", "ın", "nin", "ın", "in", "in", "ın"][Math.floor(Number(year) / 10) % 10]}`;
function vatPeriodOf(kind, date, raw) {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (kind !== "purchase") fail400("KDV İndirim Dönemi yalnız alış faturasında seçilir.", "vatPeriod", { code: "vat-period-kind" });
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) fail400("KDV İndirim Dönemi Yıl-Ay biçiminde olmalı (ör. 2027-01).", "vatPeriod", { code: "vat-period" });
  const first = date.slice(0, 7);
  const last = `${Number(date.slice(0, 4)) + 1}-12`;
  if (value < first) fail400(`KDV İndirim Dönemi faturanın ayından (${periodLabel(first)}) önce olamaz.`, "vatPeriod", { code: "vat-period-range" });
  if (value > last) fail400(`KDV İndirim Dönemi en geç ${periodLabel(last)} olabilir (fatura yılını izleyen yılın sonu).`, "vatPeriod", { code: "vat-period-range" });
  return value === first ? "" : value;
}

export function registerInvoiceRoutes(router, { store, bank, auth, audit, events, config = {}, period = null, cash = null, trash = null, accounts = () => null, stock = () => null, plans = () => null, cheques = () => null, bankModule = () => null, offers = () => null, returnRecut = () => null, edocUsage = null, now: clock = systemClock, companies = null, companyId = "", errorLog = null }) {
  // e-Belge bağlantısı kapalıyken (varsayılan; program sahibi açana kadar) her belge kâğıt/bilgi fişidir: e-Fatura,
  // e-Arşiv, XML ve entegratör uçları çalışmaz, ekranda görünmez.
  const edocEnabled = config.edocEnabled === true;
  const edocLive = edocEnabled && config.edocLive === true;
  // İptal öncesi "işleniyor" durumunun yeniden sorulma aralıkları (ms; H7). Testler kısa verir (config.edocStatusPollMs).
  const STATUS_POLL_MS = Array.isArray(config.edocStatusPollMs) ? config.edocStatusPollMs.map(Number).filter(value => value >= 0) : [1000, 2000];
  // Dar kontrol 2.4.3 (Y1): Tümünü Gönder'in istek başına süre bütçesi (config.mjs edocSendBudgetMs; üretimde 10 sn).
  const SEND_BUDGET_MS = Number(config.edocSendBudgetMs) > 0 ? Number(config.edocSendBudgetMs) : 10_000;
  // e-SMM gönderimi (config.mjs esmmEnabled; 2.4.4'te üretim girişi açar, testler vermedikçe kapalı): kapalıyken eski "esmm: true" kaydı da etkisizdir
  // (makbuz kâğıt).
  const esmmEnabled = edocEnabled && config.esmmEnabled === true;
  // 2.4.4 madde 22 (E1): e-Belge GÖNDERİM KAPILARININ TEK kuralı — bu tür ve bu profil entegratöre e-Belge olarak gider mi? Gönderilecekler (liste ve
  // SQL), kartın Gönder / Durum Sorgula / Resmî Görüntü / Portala Taslak düğmeleri, "Kes, Sonra Gönder", kayıtta O1 sırası, kayıtta gönderim denetimi,
  // toplu XML ve /meta bununla karar verir. INVOICE_KINDS.smm.send false KALIR: e-SMM yalnız e-SMM açıkken (config.esmmEnabled) ve ESMM profilli
  // makbuzda gönderilir; bayrak kapalıyken 2.4.0'dan kalan numaralı ESMM makbuzları ve kâğıt SMM (KAGIT) hiçbir gönderim yoluna girmez (eski davranış).
  const sendKind = (kind, profile) => Boolean(INVOICE_KINDS[kind]?.send) || (kind === "smm" && profile === "ESMM" && esmmEnabled);
  // Belgenin e-Belge profili: Müşteri Fişi Olarak Bırakılmış (withdrawn) belge KAGIT görünür, e-Belge olarak e_profile'ıyla gönderilir.
  const eProfileOf = row => (row?.eStatus === "withdrawn" ? row.eProfile : row?.profile) || "";
  const sendsDoc = row => sendKind(row.kind, eProfileOf(row));
  // 2.4.4 (mali müşavir MM4 alt kararı, 22.10.2026 — kullanıcının 5 dk yetkisiyle önerilen uygulandı): "Kâğıt Makbuz Olarak Bırak" ile bırakılan serbest
  // meslek makbuzu kâğıt makbuzdur (matbu makbuz düzenlendi; 509 VUK GT V.7) — sonradan e-SMM olarak GÖNDERİLMEZ: aynı tahsilat için ikinci belge olurdu.
  // KALICI engel (PERMANENT_SEND_CODES; seriyi bekletmez): kartın Gönder düğmesi yok, nedeni görünür; tek Gönder, Tümünü / Seçilenleri Gönder (bırakılmış
  // belge zaten Gönderilecekler'de değil) ve numara işlemi (numberForSend, yarışa karşı) reddeder. Müşteri Fişi (faturada bırakılan) DEĞİŞMEZ: fişin mali
  // değeri yoktur, sonradan e-Belge olarak gönderilebilir.
  const PAPER_RECEIPT_TEXT = "Kâğıt makbuz olarak düzenlendi; e-SMM gönderilmez (aynı tahsilat için ikinci belge olur). Yanlışsa makbuzu İptal Et ile iptal edip e-SMM olarak yeniden kesin.";
  const paperReceiptBlockOf = row => (row?.status === "issued" && row.kind === "smm" && row.eStatus === "withdrawn" ? PAPER_RECEIPT_TEXT : "");
  // 2.4.2 (kullanıcı denemesi 17.10.2026): EDM'nin test hesabı ORTAKTIR; test serisi 1'den başlarsa numara başka firmanınkiyle çakışır (EDM 11048).
  // Test serisi her yıl ilk kullanımda firmaya özgü rastgele büyük numaradan başlar; başlangıç ayara yazılır (önizleme ile kayıt aynı numarayı görür).
  const testSeriesStart = typeof config.testSeriesStart === "function" ? config.testSeriesStart : () => randomInt(100_000_001, 900_000_000);
  // Fatura kapaması (lib/invoice-settle.mjs). config.legacyClosing yalnız testlerde: K1 öncesi kural (2.0.26 ile birebir karşılaştırmalar);
  // o kuralda iadenin geri ödenen kısmı da faturadan düşülür ve kartın hedefine geri eklenir (ownTarget, açılış onarımı, retarget).
  const settle = config.legacyClosing || settleInvoices;
  const legacyClosing = Boolean(config.legacyClosing);
  const requireEdoc = () => {
    if (!edocEnabled) throw new HttpError(404, "e-Belge (e-Fatura / e-Arşiv) bağlantısı bu kurulumda kapalı. Belgeler bilgi amaçlı müşteri fişi olarak kaydedilir.", { code: "edoc-disabled" });
  };
  let box = null;
  const secrets = () => (box ||= createSecretBox(config.dataDir || "."));
  // İş saati (v2.1.0): context.now (config.now); fatura saati de buradan.
  const now = () => clock().toISOString();
  const today = () => (period ? period.today() : isoDay(clock()));
  // 2.4.4 madde 23 (kullanıcı kararı 21.10.2026): e-Arşiv ve e-SMM iptal süresi — kural lib/einvoice/iptal-suresi.mjs'te TEK yerde. İletim anı belgenin
  // İşlem Geçmişi'ndeki gönderim girişimlerinden okunur (2.4.3 verisi de aynı kayıtları taşır); yazım sırasıyla (rowid; sahte saat geri alınsa da).
  // 2.4.4 (31d E1): gönderim izi (SEND_INTENT) ve onu kapatan sonuç kayıtları (SEND_OUTCOMES) da okunur — iz yalnız ardından sonuç gelmediyse girişimdir.
  const E_ATTEMPTS = [...new Set(["invoice.e.sent", "invoice.e.draft", "invoice.e.send-failed", SEND_INTENT, ...SEND_OUTCOMES])];
  const transmittedAtOf = id =>
    transmissionOf(store.all(`SELECT type, payload_json AS payload, created_at AS at FROM audit_events WHERE entity_id = ? AND type IN (${E_ATTEMPTS.map(() => "?").join(", ")}) ORDER BY rowid`, id, ...E_ATTEMPTS).map(row => ({ ...row, payload: parseJson(row.payload, {}) })));
  // eStatus: iptal sırasında entegratörden okunan yeni durum (ör. "Hata" sanılan belge EDM'de oluşturulmuş çıktıysa süre ona da uygulanır).
  const cancelWindowOf = (row, eStatus = row.eStatus) =>
    edocEnabled && row.status === "issued" && windowLabel(row.profile) && TRANSMITTED.has(eStatus)
      ? cancelWindow({ profile: row.profile, eStatus, issueDate: row.issueDate, transmittedAt: transmittedAtOf(row.id), today: today() })
      : null;
  // 2.4.4 (31d E4): iletilmiş e-Arşiv / e-SMM'nin iptal süresi dolmuş ama İşlem Geçmişi'nde iptal izi var (önceki iptal isteğinin sonucu kaydedilmemiş
  // olabilir) — İptal Et açık kalır ve "süre doldu" demeden önce EDM'ye sorar.
  // 31e İNCELE-3: iz, son iptal kaydı "iptal başladı" ise açıktır; EDM iptali KESİN reddettiyse (ya da istek EDM'ye hiç gitmediyse) "iptal başarısız"
  // (CANCEL_FAILED) izi kapatır — süre dolunca kartta yine "süre doldu" yazar. İstek gittikten sonra kopan / yanıtı belirsiz iptalde iz açık kalır.
  const cancelTraced = id => store.get("SELECT type FROM audit_events WHERE entity_id = ? AND type IN (?, ?) ORDER BY rowid DESC LIMIT 1", id, CANCEL_INTENT, CANCEL_FAILED)?.type === CANCEL_INTENT;
  const cancelRecheckOf = (row, limit = cancelWindowOf(row)) => Boolean(limit?.late) && cancelTraced(row.id);
  // 31e E1-Y: belgenin e-Belge durumunun parmak izi — durum, entegratör izi, son e-Belge damgası ve son gönderim izinin kaydı (durağan sahte saatte de
  // ayırt eder). Durum Sorgula sonucu yalnız bu değişmediyse yazar.
  const eGuardOf = id => {
    const row = store.get("SELECT e_status AS status, e_adapter AS adapter, e_at AS at FROM invoices WHERE id = ?", id) || {};
    const intent = store.get("SELECT MAX(rowid) AS n FROM audit_events WHERE entity_id = ? AND type = ?", id, SEND_INTENT)?.n || 0;
    return JSON.stringify([row.status || "", row.adapter || "", row.at || "", intent]);
  };
  const nowTime = () => {
    const d = clock();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const AUDITOR = { id: "invoices", role: "admin", permissions: [] };
  const publish = (user, detail) => events?.publish("workspace.changed", { actorId: user.id, actorName: user.display_name, ...detail }, { except: user.id });
  // İstek kimliği (v2.1.0): şirketin veri tabanında (request_keys), belge yazımıyla aynı işlemde; yeniden başlatmada da hatırlanır.
  const requests = createIdempotency({ store, now: clock });
  // 2.4.5 madde 6c: Tabela Adı ve Rapor ve Ekstre Başlığı (Fatura Ayarları → Firma Bilgisi). Yalnız rapor / ekstre başlığı; fatura, e-Belge ve makbuz unvanı DEĞİŞMEZ.
  const reportHeader = createReportHeader({ store });

  // ---------- Ayarlar ----------
  function settings() {
    const raw = parseJson(store.setting(SETTINGS_KEY, "{}"), {});
    const out = clone(DEFAULTS);
    for (const key of Object.keys(out)) {
      if (raw?.[key] === undefined) continue;
      out[key] = out[key] && typeof out[key] === "object" && !Array.isArray(out[key]) ? { ...out[key], ...(raw[key] || {}) } : raw[key];
    }
    if (!ADAPTERS[out.integrator.id]) out.integrator.id = DEFAULT_ADAPTER;
    if (!out.seller.name) out.seller.name = store.setting("office.name", "") || "";
    if (!Array.isArray(out.seller.banks)) out.seller.banks = [];
    if (out.eOptionsSet?.paymentMeans !== true) out.eOptions.paymentMeans = DEFAULTS.eOptions.paymentMeans;
    return out;
  }
  // Logo: yalnız JPEG, data URL, en çok 150 KB ve 1200 piksel (PDF'e olduğu gibi gömülür; dev dosya her belgeyi şişirir).
  // Logo ve kaşe / imza görseli aynı kurallarla (JPEG, en çok 150 KB ve 1200 piksel).
  function logoInput(value, field = "seller.logo", label = "Logo") {
    if (value === null || value === "" || value === false) return "";
    const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(value || ""));
    if (!match) fail400(`${label} JPEG olmalı (ekrandan seçilen görsel programca JPEG'e çevrilir).`, field);
    const raw = Buffer.from(match[1].replace(/\s+/g, ""), "base64");
    if (raw.length > LOGO_MAX_BYTES) fail400(`${label} en çok ${Math.round(LOGO_MAX_BYTES / 1024)} KB olmalı (şu an ${Math.round(raw.length / 1024)} KB).`, field);
    const info = jpegInfo(raw);
    if (!info) fail400(`${label} dosyası okunamadı; geçerli bir JPEG seçin.`, field);
    if (info.width > LOGO_MAX_SIDE || info.height > LOGO_MAX_SIDE) fail400(`${label} en çok ${LOGO_MAX_SIDE} piksel olmalı (${info.width}×${info.height}).`, field);
    return `data:image/jpeg;base64,${raw.toString("base64")}`;
  }
  function settingsInput(body, previous) {
    const next = clone(previous);
    const seller = body.seller && typeof body.seller === "object" ? body.seller : {};
    const pick = (key, max, label) => limited(seller[key] ?? previous.seller[key] ?? "", max, label);
    next.seller = {
      name: pick("name", 200, "Unvan"),
      partyKind: ["company", "person"].includes(text(seller.partyKind)) ? text(seller.partyKind) : previous.seller.partyKind || "company",
      firstName: pick("firstName", 80, "Adı"),
      familyName: pick("familyName", 80, "Soyadı"),
      taxNo: String(seller.taxNo ?? previous.seller.taxNo ?? "").replace(/\s+/g, ""),
      taxOffice: pick("taxOffice", 120, "Vergi Dairesi"),
      mersisNo: String(seller.mersisNo ?? previous.seller.mersisNo ?? "").replace(/\s+/g, ""),
      tradeRegistry: pick("tradeRegistry", 40, "Ticaret Sicil No"),
      address: pick("address", 500, "Adres"),
      district: pick("district", 80, "İlçe"),
      city: pick("city", 80, "İl"),
      postalCode: pick("postalCode", 10, "Posta Kodu"),
      country: pick("country", 80, "Ülke") || "Türkiye",
      phone: pick("phone", 60, "Telefon"),
      email: pick("email", 160, "E-Posta"),
      website: pick("website", 200, "Web Sitesi"),
      // 2.3.0 (İz 3.4, E2.16): Banka modülünde hesap açıldıktan sonra eski liste düzenlenmez (ekran salt okunur gösterir; gövdedekiler yok sayılır).
      banks: (Array.isArray(seller.banks) && !bankModuleActive() ? seller.banks : previous.seller.banks || []).slice(0, 4).map(bank => ({ name: limited(bank?.name, 80, "Banka"), iban: normalizeIban(bank?.iban) })).filter(bank => bank.iban || bank.name),
      logo: seller.logo === undefined ? previous.seller.logo || "" : logoInput(seller.logo),
      stamp: seller.stamp === undefined ? previous.seller.stamp || "" : logoInput(seller.stamp, "seller.stamp", "Kaşe / İmza görseli"),
    };
    if (next.seller.taxNo) {
      const id = classifyTaxId(next.seller.taxNo);
      if (!id.ok) fail400(id.kind === "vkn" ? "Firmanın VKN'si geçersiz: denetim hanesi tutmuyor." : id.kind === "tckn" ? "Firmanın TC kimlik numarası geçersiz." : "VKN 10, TCKN 11 haneli olmalı.", "seller.taxNo");
      next.seller.partyKind = id.kind === "vkn" ? "company" : "person";
    }
    if (next.seller.mersisNo && !isValidMersis(next.seller.mersisNo)) fail400("MERSİS numarası 16 haneli olmalı.", "seller.mersisNo");
    for (const bank of next.seller.banks) if (bank.iban && !isValidIban(bank.iban)) fail400(`IBAN geçersiz (${bank.iban}).`, "seller.banks");
    if (!edocEnabled && (body.efatura === true || body.earsiv === true || body.esmm === true || (body.integrator && typeof body.integrator === "object"))) requireEdoc();
    if (body.efatura !== undefined) next.efatura = body.efatura === true;
    if (body.earsiv !== undefined) next.earsiv = body.earsiv === true;
    if (next.earsiv && !next.efatura) fail400("e-Arşiv için önce e-Fatura mükellefi olmak gerekir (GİB): e-Fatura kutusunu da işaretleyin.", "earsiv");
    if (body.esmm === true && !esmmEnabled) fail400("e-SMM gönderimi bu sürümde yok; serbest meslek makbuzu kâğıt olarak düzenlenir.", "esmm", { code: "esmm-unavailable" });
    if (body.esmm !== undefined) next.esmm = body.esmm === true;
    if (body.series && typeof body.series === "object") {
      for (const key of Object.keys(DEFAULTS.series)) {
        if (body.series[key] === undefined) continue;
        const value = String(body.series[key] || "").trim().toLocaleUpperCase("tr-TR");
        if (!/^[A-Z0-9]{3}$/.test(value)) fail400("Seri 3 karakter olmalı: büyük harf (Türkçe harfsiz) ya da rakam (ör. FTR, EAR).", `series.${key}`);
        next.series[key] = value;
      }
      const used = Object.values(next.series);
      if (new Set(used).size !== used.length) fail400("Her belge türünün serisi farklı olmalı (aynı seri iki türde kullanılamaz).", "series");
    }
    // Test serisi adları (TEF, TEA, TES) firmanın serisi olamaz — her kayıtta, birleşik ayarda denetlenir (bitiş turu E3: 2.3.0'da serbestti; eski
    // kurulumda kâğıt serisi TEA kalmışsa test e-Arşiviyle aynı numara sırasını paylaşıyordu). İleti hangi alanın değişeceğini söyler.
    const reserved = Object.entries(next.series).find(([, value]) => TEST_SERIES_SET.has(value));
    if (reserved) fail400(`${reserved[1]} serisi entegratörün test ortamına ayrılmıştır (TEF, TEA, TES). Fatura Ayarları → Seriler'de ${SERIES_LABELS[reserved[0]] || reserved[0]} serisini değiştirin.`, `series.${reserved[0]}`, { code: "series-reserved" });
    if (body.start && typeof body.start === "object") {
      // Kısmi kayıt öbür serilerin başlangıcını silmez (2.4.2; test serisinin rastgele başlangıcı da burada durur).
      next.start = { ...(next.start || {}) };
      for (const [key, value] of Object.entries(body.start).slice(0, 40)) {
        if (!/^[A-Z0-9]{3}\d{4}$/.test(key)) continue;
        const seq = Math.trunc(Number(value));
        if (!Number.isFinite(seq) || seq < 1 || seq > 999_999_999) fail400("Sonraki numara 1 ile 999.999.999 arasında olmalı.", "start");
        // Test serisi (2.4.2): yalnız ileri alınır — kesilmiş son test numarasından küçük değer etkisizdi ve sessiz kalıyordu.
        // Yalnız DEĞİŞEN değer denetlenir: Fatura Ayarları ekranı her kayıtta tam haritayı (rastgele test başlangıcı dahil) geri gönderir (kontrol turu K1).
        if (TEST_SERIES_SET.has(key.slice(0, 3)) && seq !== Number(previous.start?.[key])) {
          const last = store.get("SELECT COALESCE(MAX(seq), 0) AS n FROM invoices WHERE series = ? AND year = ? AND seq > 0", key.slice(0, 3), Number(key.slice(3))).n;
          if (seq <= last) fail400(`${key.slice(0, 3)} test serisinde son numara ${last}; sıradaki numara en az ${last + 1} olabilir (yalnız ileri alınır).`, "start", { code: "start-backward" });
        }
        next.start[key] = seq;
      }
    }
    if (body.eView && typeof body.eView === "object") {
      for (const key of Object.keys(DEFAULTS.eView)) if (body.eView[key] !== undefined) next.eView[key] = body.eView[key] === true;
    }
    if (body.eOptions && typeof body.eOptions === "object") {
      for (const key of Object.keys(DEFAULTS.eOptions)) {
        if (body.eOptions[key] === undefined) continue;
        next.eOptions[key] = body.eOptions[key] === true;
        next.eOptionsSet = { ...(next.eOptionsSet || {}), [key]: true };
      }
    }
    if (body.defaults && typeof body.defaults === "object") {
      const d = body.defaults;
      if (d.vatRate !== undefined) {
        if (!VAT_RATES.includes(Number(d.vatRate))) fail400("Varsayılan KDV oranı %0, %1, %10 ya da %20 olmalı.", "defaults.vatRate");
        next.defaults.vatRate = Number(d.vatRate);
      }
      if (d.pricesIncludeVat !== undefined) next.defaults.pricesIncludeVat = d.pricesIncludeVat === true;
      if (d.stoppageRate !== undefined) {
        const rate = text(d.stoppageRate) ? parseAmount(d.stoppageRate) : 0; // kutu virgülle yazar ("17,5")
        if (!Number.isFinite(rate) || rate < 0 || rate > 40) fail400("Stopaj oranı 0 ile 40 arasında olmalı.", "defaults.stoppageRate");
        next.defaults.stoppageRate = rate;
      }
      if (d.efaturaProfile !== undefined) next.defaults.efaturaProfile = d.efaturaProfile === "TICARIFATURA" ? "TICARIFATURA" : "TEMELFATURA";
      if (d.dueDays !== undefined) {
        const days = Math.trunc(Number(d.dueDays) || 0);
        if (days < 0 || days > 3650) fail400("Vade günü 0 ile 3650 arasında olmalı.", "defaults.dueDays");
        next.defaults.dueDays = days;
      }
      if (d.footer !== undefined) next.defaults.footer = limited(d.footer, 500, "Fatura Alt Notu");
      if (d.signatureArea !== undefined) next.defaults.signatureArea = d.signatureArea === true;
      if (d.itemTracking !== undefined) next.defaults.itemTracking = d.itemTracking === true;
      if (d.saleScenario !== undefined) next.defaults.saleScenario = SCENARIOS[d.saleScenario] && ["sale", "smm"].includes(SCENARIOS[d.saleScenario].kind) ? d.saleScenario : "";
      if (d.purchaseScenario !== undefined) next.defaults.purchaseScenario = SCENARIOS[d.purchaseScenario]?.kind === "purchase" ? d.purchaseScenario : "";
    }
    if (body.integrator && typeof body.integrator === "object") {
      const input = body.integrator;
      const prev = previous.integrator;
      const id = text(input.id ?? prev.id) || DEFAULT_ADAPTER;
      if (!ADAPTERS[id]) fail400("Entegratör tanınmadı.", "integrator.id");
      const env = input.env === undefined ? prev.env : input.env === "live" ? "live" : "test";
      // Canlı ortam "entegre et" kararına dek seçilemez (yanlışlıkla canlıya belge gitmesin); kayıtlı eski "live" de test sayılmaz → reddedilir.
      if (env === "live" && !edocLive) fail400("Canlı ortam, test ortamındaki kabulden sonra açılır. Şimdilik Test Ortamı'nı kullanın.", "integrator.env", { code: "integrator-live-locked" });
      const baseUrl = input.baseUrl === undefined ? prev.baseUrl : String(input.baseUrl || "").trim().replace(/\?.*$/, "");
      if (baseUrl && !/^https:\/\/[^\s/]+\/\S+$/i.test(baseUrl) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/\S*$/i.test(baseUrl)) fail400("Servis adresi https:// ile başlayan tam adres olmalı; boş bırakılırsa seçilen ortamın adresi kullanılır.", "integrator.baseUrl");
      // Canlı kilidi Servis Adresi'nden de delinmez (bitiş turu Y1/E1): kilit açılana dek yalnız test ortamının adresi (ya da boş).
      if (!edocLive && !testOnlyUrl(baseUrl)) fail400("Canlı ortam açılana kadar Servis Adresi yalnız entegratörün test adresi olabilir; alanı boş bırakın (Test Ortamı'nın adresi kullanılır).", "integrator.baseUrl", { code: "integrator-live-locked" });
      // 2.4.1 (G3): canlı açıkken de ortam ↔ adres uyumlu olmalı — Test Ortamı + canlı adres test serisi belgeyi canlıya, Canlı Ortam + test adresi yasal numaralı belgeyi teste gönderirdi.
      const mismatch = envUrlMismatch(env, baseUrl);
      if (mismatch) fail400(mismatch, "integrator.baseUrl", { code: "integrator-env-url" });
      const username = input.username === undefined ? prev.username : limited(input.username, 120, "Kullanıcı Adı");
      // Yalnız ad DEĞİŞTİYSE reddedilir: eski sürümde adres olarak kaydedilmiş ad değişmeden gelirse ilgisiz ayarların (seri, görünüm, firma) kaydı
      // kilitlenmez; o kurulum bağlantıda 409 integrator-username-url ile aynı açıklamayı görür.
      if (username !== prev.username && integratorUsernameIsUrl(username)) fail400(INTEGRATOR_USERNAME_URL_MESSAGE, "integrator.username", { code: "integrator-username-url" });
      let passwordSealed = prev.passwordSealed;
      if (input.clearPassword === true) passwordSealed = "";
      else if (typeof input.password === "string" && input.password !== "") {
        if (input.password.length > 200) fail400("Parola en çok 200 karakter olabilir.", "integrator.password");
        passwordSealed = secrets().seal(input.password);
      }
      const senderAlias = input.senderAlias === undefined ? prev.senderAlias : String(input.senderAlias || "").trim();
      if (senderAlias && !/^urn:mail:[^\s@]+@[^\s@]+$/i.test(senderAlias)) fail400("Gönderici birim etiketi urn:mail:…@… biçiminde olmalı (ör. urn:mail:defaultgb@edmbilisim.com.tr); bilmiyorsanız boş bırakın.", "integrator.senderAlias");
      const mailboxAlias = input.mailboxAlias === undefined ? prev.mailboxAlias || "" : String(input.mailboxAlias || "").trim();
      if (mailboxAlias && !/^urn:mail:[^\s@]+@[^\s@]+$/i.test(mailboxAlias)) fail400("Posta kutusu etiketi urn:mail:…@… biçiminde olmalı (ör. urn:mail:defaultpk@firmaniz.com.tr); bilmiyorsanız boş bırakın.", "integrator.mailboxAlias");
      const flag = (name, fallback) => (input[name] === undefined ? (prev[name] === undefined ? fallback : prev[name] === true) : input[name] === true);
      const autoSend = flag("autoSend", false);
      const changed = id !== prev.id || env !== prev.env || baseUrl !== prev.baseUrl || username !== prev.username || passwordSealed !== prev.passwordSealed;
      next.integrator = { id, env, baseUrl, username, passwordSealed, senderAlias, mailboxAlias, autoSend, earchiveEmail: flag("earchiveEmail", true), autoCheckUser: flag("autoCheckUser", false), lastTest: changed ? null : prev.lastTest || null };
    }
    return next;
  }
  // MM1: asıl faturanın numarasından 16 karakterlik e-Belge referansı önerisi — seri harfleri + sıfırla doldurulmuş sıra ("A 004512" → "A000000000004512").
  // Harf ve rakam dışı karakterler atılır; 16'dan uzunsa öneri yok (kullanıcı yazar).
  const returnRefSuggestion = number => {
    const alnum = String(number || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (!alnum || alnum.length > 16) return "";
    const prefix = /^[A-Z]*/.exec(alnum)[0];
    return `${prefix}${alnum.slice(prefix.length).padStart(16 - prefix.length, "0")}`;
  };
  const RETURN_REF = /^[0-9A-Z]{16}$/;
  const returnRefText = originalNumber => {
    const original = String(originalNumber || "").trim();
    const suggested = returnRefSuggestion(original);
    return `İade e-Belgesi asıl faturayı 16 karakterlik bir numarayla gösterir (GİB). Asıl faturanın numarası (${original || "yok"}) 16 karakter değil: İade Edilen Belge No (e-Belge Referansı) alanına 16 karakterlik değeri yazın${suggested ? ` (önerilen: ${suggested})` : ""}. Asıl fatura kaydı değişmez; gerçek numarası belgenin açıklamasında yazar.`;
  };
  // GİB UBL-TR şematronu (IADEInvioceCheck): iade e-Belgesi asıl faturayı 16 haneli numarasıyla gösterir; kâğıt numaralı asıl faturaya
  // e-Belge iadesi entegratörde reddedilir. Kayıtta ve gönderimde önceden söylenir.
  // Dar kontrol 2 (MM2): iade e-Belgesinin profili TICARIFATURA olamaz (GİB Common şematronu: IADE tipinde profil TEMELFATURA / EARSIVFATURA …).
  // Dar kontrol 2 (MM1, mali müşavir): asıl faturanın numarası 16 karakter değilse (kâğıt alış faturası, ör. "A 004512") iade e-Belgesi "İade Edilen
  // Belge No (e-Belge Referansı)" ile kesilir (reference); asıl kayıt değiştirilmez (VUK 219/227) — önceki ileti "asıl faturanın numarasını düzeltin"
  // diyordu, asıl kaydın numarası düzenlenemediği için iade hiçbir yoldan kesilemiyordu. GİB şematronu (IADEInvioceCheck) yalnız UZUNLUĞU denetler.
  const returnProblems = (profile, kind, reference, originalNumber = reference) => [
    ...(profile && profile !== "KAGIT" && INVOICE_KINDS[kind]?.return && String(reference || "").trim().length !== 16
      ? [returnRefText(originalNumber)]
      : []),
    ...(profile === "TICARIFATURA" && INVOICE_KINDS[kind]?.return ? ["İade faturası e-Faturada yalnız Temel Fatura senaryosuyla gönderilir (GİB: iade belgesinde Ticari Fatura senaryosu kullanılamaz). Belgeyi Düzenle ile açıp kaydedin: Temel Fatura olarak kaydedilir (numara değişmez), sonra gönderin."] : []),
  ];
  // Kontrol turu K3: tevkifatlı kalem ile istisna kodlu (%0, 351 dışı) kalem aynı e-Belgede geçerli tip bulamaz (GİB şematronu: tevkifat → TEVKIFAT,
  // istisna kodu → ISTISNA; ikisi birden reddedilir). Kayıtta ve gönderimde önceden söylenir.
  const mixProblems = (profile, lines = []) =>
    profile && profile !== "KAGIT" && lines.some(line => line.withholdingCode) && lines.some(line => Number(line.vatRate) === 0 && line.exemptionCode && line.exemptionCode !== "351")
      ? ["Tevkifatlı kalem ile KDV istisnalı kalem (351 dışı) aynı e-Belgede olamaz (GİB: tevkifatlı belgenin tipi TEVKIFAT, istisnalınınki ISTISNA). Bu kalemleri ayrı faturalarda kesin."]
      : [];
  // e-SMM'nin taraf kuralları e-Arşiv'inkilerdir (tax-id.mjs partyIssues: ESMM → e-Arşiv kuralı, iletide "e-SMM").
  const partyProfileOf = profile => (profile === "KAGIT" ? "KAGIT" : profile === "EARSIVFATURA" ? "EARSIV" : profile === "ESMM" ? "ESMM" : "EFATURA");
  const sellerProblems = (profile, s = settings()) => partyProblems(sellerParty(s), { profile: partyProfileOf(profile), role: "seller" });
  // Alıcı denetimi (eski eşleme aynen; yalnız e-SMM kendi adıyla): e-Arşiv → EARSIV, e-SMM → ESMM, öbürü e-Fatura kuralı.
  const buyerProfileOf = profile => (profile === "EARSIVFATURA" ? "EARSIV" : profile === "ESMM" ? "ESMM" : "EFATURA");
  // GG2 (orta; plan §8.9): Banka hesap kartındaki "IBAN Faturada Gösterilsin" işaretli hesaplar faturanın satıcı banka listesine girer (önce Banka
  // hesapları, sonra Fatura Ayarları'ndaki liste; aynı IBAN bir kez; en çok 4). Önceden kutunun hiçbir etkisi yoktu.
  // 2.3.0 (İz 3.4; plan §8.9 "Fatura Ayarları → Banka Hesapları", E2.16, #31): Banka modülünde İLK HESAP AÇILANA KADAR Fatura Ayarları'ndaki eski
  // liste (seller.banks) belgeye basılır ve düzenlenebilir; ilk hesap açıldıktan sonra liste YALNIZ "IBAN Faturada Gösterilsin" işaretli hesaplardan
  // dolar, eski liste yalnız sihirbazın "Hesap Olarak Aç" önerisi olur (göç v23 eski listedeki IBAN'ı taşıyan hesapları bir kez işaretler; mevcut iş
  // kesilmez). Önceden (2.1.0 GG2) iki liste birleştiriliyordu: hesabı pasife alınan / işareti kaldırılan IBAN eski listeden basılmaya devam ediyordu.
  const bankModuleActive = () => {
    try {
      return Boolean(store.get("SELECT 1 AS found FROM bank_accounts WHERE deleted_at IS NULL LIMIT 1"));
    } catch {
      return false;
    }
  };
  const invoiceBankRows = () => {
    try {
      return store.all("SELECT id, bank_name AS bankName, name, iban FROM bank_accounts WHERE show_on_invoice = 1 AND iban <> '' AND status = 'active' AND deleted_at IS NULL ORDER BY position, created_at");
    } catch {
      return [];
    }
  };
  /** Fatura Ayarları ekranı için durum: modül etkin mi, basılacak hesaplar, eski listeden henüz hesap olarak açılmamış IBAN'lar (öneri). */
  const bankAccountsState = s => {
    const active = bankModuleActive();
    const accounts = active ? invoiceBankRows() : [];
    let known = new Set();
    try {
      known = new Set(store.all("SELECT iban FROM bank_accounts WHERE deleted_at IS NULL AND iban <> ''").map(row => normalizeIban(row.iban)));
    } catch {
      known = new Set();
    }
    const legacy = (Array.isArray(s?.seller?.banks) ? s.seller.banks : []).map(bank => ({ name: String(bank?.name || ""), iban: normalizeIban(bank?.iban || "") })).filter(bank => bank.iban);
    return { active, accounts, suggestions: active ? legacy.filter(bank => !known.has(bank.iban)) : [] };
  };
  // 2.3.0 (İz 3.2): peşininde etkin POS satışı olan belgeler (İptal / Sil penceresinin "POS İşlemi" seçimi). POS tabloları yoksa boş.
  const posCashSet = ids => {
    if (!ids.length) return new Set();
    try {
      return new Set(store.all("SELECT DISTINCT e.source_id AS id FROM account_entries e JOIN pos_sales s ON s.event_id = e.event_id WHERE e.source = 'invoice' AND s.kind = 'sale' AND s.status = 'active' AND s.src <> 'cancel' AND e.source_id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)).map(row => row.id));
    } catch {
      return new Set();
    }
  };
  const invoiceBanks = list => {
    const rows = bankModuleActive() ? invoiceBankRows().map(row => ({ name: row.bankName, iban: row.iban })) : list || [];
    const seen = new Set();
    const out = [];
    for (const bank of rows) {
      const key = normalizeIban(bank?.iban || "");
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      out.push({ name: String(bank?.name || ""), iban: key });
    }
    return out.slice(0, 4);
  };
  const sellerParty = s => {
    const seller = { ...s.seller, banks: invoiceBanks(s.seller?.banks) };
    delete seller.logo;
    delete seller.stamp;
    if (seller.partyKind === "person" && (!seller.firstName || !seller.familyName)) Object.assign(seller, { ...splitPersonName(seller.name), ...(seller.firstName ? { firstName: seller.firstName } : {}), ...(seller.familyName ? { familyName: seller.familyName } : {}) });
    return seller;
  };

  // Ekrana giden ayarlar: parola (şifreli hâli de) hiç gönderilmez; yalnız girilmiş olup olmadığı.
  // e-Belge XML'i (gönderilen, indirilen ve toplu dışa aktarılan aynı): görünüm şablonu açıksa belgeye gömülür (lib/einvoice/gorunum.mjs).
  // Şablon yalnız satıcısı biz olan belgeye gömülür: alış faturası ve satıştan iade XML'inde satıcı karşı taraftır — logomuz ve IBAN'ımız basılmaz.
  const ownsDocument = doc => doc.kind !== "purchase" && doc.kind !== "sale_return";
  // Karekod (İz 9; GİB Karekod Standardı, zorunlu): şablonsuz belge önce üretilir, karekod o XML'in kendi alanlarından okunur (karekodda ne varsa
  // belgede de o), sonra şablon karekodla gömülür. Şablon gömülmesi XML'in karekoda giren alanlarını değiştirmez.
  const ublFor = (doc, { variant = "tr" } = {}, s = settings()) => {
    const options = { variant, earchiveEmail: s.integrator.earchiveEmail !== false, notes: s.eOptions.balanceNote === true ? [balanceNoteOf(doc)] : [], paymentMeans: s.eOptions.paymentMeans === true };
    // e-SMM (2.4.4): programın görünüm şablonu fatura içindir (e-SMM alanları yok) → gömülmez; makbuzu EDM'nin kendi e-SMM görünümü çizer.
    if (!(variant === "tr" && s.eView.enabled !== false && ownsDocument(doc) && doc.profile !== "ESMM")) return buildUbl(doc, options);
    const qr = karekodOf(buildUbl(doc, options))?.dataUrl || "";
    return buildUbl(doc, { ...options, xslt: viewXslt({ logo: s.seller.logo, banks: doc.seller?.banks || [], footer: s.defaults.footer, view: s.eView, test: doc.eTest === true, qr, stamp: s.seller.stamp }) });
  };
  // Cari bakiyesi notu (İz 7.1): cari listesinin bakiyesiyle aynı hesap (taksit kartları dahil; lib tek kaynak). Belgenin üretildiği an itibarıyla,
  // bu fatura dahil; alıcının gözünden "borç" (bize borçlu) ya da "alacak". Yalnız satıcısı biz olan ve cariye bağlı belgede.
  const balanceNoteOf = doc => {
    if (!doc.accountId || !ownsDocument(doc) || !accounts()?.list) return "";
    const item = accounts().list(AUDITOR, { ids: [doc.accountId], status: "all" }).accounts.find(row => row.id === doc.accountId);
    if (!item) return "";
    const side = item.balance > 0.004 ? " borç" : item.balance < -0.004 ? " alacak" : "";
    return `Cari hesap bakiyeniz (${dayText(today())} itibarıyla, bu fatura dahil): ${moneyText(Math.abs(item.balance))}${side}`;
  };
  // Entegratör kartında bağlantının hangi yoldan çıktığı (vekil sunucu; ayar Yönetim → Sistem → Ağ Bağlantısı'nda, kimlik bilgisi yok).
  const networkSummary = () => (edocEnabled && config.describeNetwork ? config.describeNetwork().effective : null);
  // Entegratör bağlantı ayrıntısı (kullanıcı adı, servis adresi, son test iletisi, vekil) yalnız Fatura Ayarları yetkisine (bitiş turu E10); öbürleri
  // yalnız ortamı ve bağlantının kurulu olup olmadığını görür.
  const publicSettings = (raw, full = true) => {
    const s = esmmEnabled || !raw.esmm ? raw : { ...raw, esmm: false };
    const { passwordSealed, ...rest } = s.integrator;
    if (!full) return { ...s, integrator: { id: rest.id, env: rest.env, label: ADAPTERS[s.integrator.id]?.label || "", configured: Boolean(rest.username && passwordSealed), autoSend: rest.autoSend === true, autoCheckUser: rest.autoCheckUser === true, liveAllowed: edocLive } };
    return { ...s, integrator: { ...rest, hasPassword: Boolean(passwordSealed), url: integratorUrl(s.integrator), label: ADAPTERS[s.integrator.id]?.label || "", liveAllowed: edocLive, network: networkSummary() } };
  };
  const integratorSummary = s => ({ id: s.integrator.id, label: ADAPTERS[s.integrator.id]?.label || "", env: s.integrator.env, configured: Boolean(s.integrator.username && s.integrator.passwordSealed), autoSend: s.integrator.autoSend === true, autoCheckUser: s.integrator.autoCheckUser === true });
  // e-Fatura Portalı düğmesi (2.4.4 E7): adres sunucunun sabit listesinden, Çalışma Ortamı'na göre (Test → test portalı, Canlı → canlı portal).
  // Yetki: Fatura Kesme ve İptal (invoices.manage) — portalda yapılan işler (belge kesme/iptal, gelen faturaya yanıt) bu yetkinin programdaki
  // karşılığı; Faturaları Görme yetkisi portal işlerini kapsamaz. Bağlantı (kullanıcı adı + parola) kayıtlı değilse portala girilecek hesap da
  // yok. Engel varsa adres GÖNDERİLMEZ, yalnız nedeni gider (düğme pasif, nedeni görünür). Kullanıcı adı/parola hiçbir zaman gitmez.
  const portalState = (s, user) => {
    const url = integratorPortalUrl(s.integrator);
    if (!url || !isPortalUrl(url)) return { url: "", block: "Bu entegratörün portal adresi programda tanımlı değil." };
    if (!canUser(user, "invoices.manage")) return { url: "", block: "e-Fatura Portalı, Fatura Kesme ve İptal yetkisi ister; yöneticinize başvurun." };
    if (!(s.integrator.username && s.integrator.passwordSealed)) return { url: "", block: "Önce Entegratör Ayarları'nda web servis kullanıcı adını ve parolasını kaydedin." };
    return { url, env: s.integrator.env, block: "" };
  };
  // Dar kontrol B2/B3: adres yazım varyantlarıyla (sonda "/", büyük harf, :443) karşılaştırılır — istemci (edm.mjs) sondaki "/"yi zaten atar.
  const sameUrl = (a, b) => {
    const norm = url => { try { const u = new URL(String(url).trim()); return `${u.protocol}//${u.host.toLowerCase()}${u.pathname.replace(/\/+$/, "")}`; } catch { return String(url).trim(); } };
    return norm(a) === norm(b);
  };
  function envUrlMismatch(env, baseUrl) {
    const value = String(baseUrl || "").trim();
    if (!value || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/\S*)?$/i.test(value)) return "";
    const isTest = testOnlyUrl(value) || sameUrl(value, EDM_URLS.test);
    if (env !== "live" && !isTest) return "Test Ortamı seçiliyken Servis Adresi yalnız entegratörün test adresi olabilir. Canlıya geçmek için Çalışma Ortamı'nda Canlı Ortam'ı seçin; Servis Adresi boş kalabilir.";
    if (env === "live" && isTest) return "Canlı Ortam seçiliyken Servis Adresi test adresi olamaz; alanı boş bırakın (canlı adres kullanılır).";
    return "";
  }
  function integrator(s = settings()) {
    requireEdoc();
    const cfg = s.integrator;
    // Canlıya çıkış kilidi (16.10.2026): ayar ekranı canlıyı reddeder; veri tabanında eskiden kalmış "live" kaydı da bağlantı katmanında
    // reddedilir — ağa hiç çıkılmaz (test/einvoice-edm.test.mjs "canlı kilit").
    if (cfg.env === "live" && !edocLive) throw new HttpError(409, "Entegratör ayarında Canlı Ortam seçili ama canlı ortam henüz açılmadı (test ortamındaki kabulden sonra açılır). Entegratör Ayarları'nda Test Ortamı'nı seçin.", { code: "integrator-live-locked" });
    // Bitiş turu Y1/E1: veri tabanında (eski kayıt, yedekten geri yükleme) test dışı bir Servis Adresi kalmışsa da ağa çıkılmaz.
    if (!edocLive && !testOnlyUrl(cfg.baseUrl)) throw new HttpError(409, "Entegratör ayarındaki Servis Adresi test ortamının adresi değil; canlı ortam henüz açılmadı. Entegratör Ayarları'nda Servis Adresi'ni boşaltın.", { code: "integrator-live-locked" });
    const mismatch = envUrlMismatch(cfg.env, cfg.baseUrl);
    if (mismatch) throw new HttpError(409, mismatch, { code: "integrator-env-url" });
    if (integratorUsernameIsUrl(cfg.username)) throw new HttpError(409, `Entegratör Ayarları'nda ${INTEGRATOR_USERNAME_URL_MESSAGE}`, { code: "integrator-username-url" });
    if (!cfg.username || !cfg.passwordSealed) throw new HttpError(409, `${ADAPTERS[cfg.id]?.label || "Entegratör"} web servis kullanıcı adı ve parolası girilmemiş. Fatura → Entegratör Ayarları'ndan girin.`, { code: "integrator-not-configured" });
    const password = secrets().open(cfg.passwordSealed);
    if (!password) throw new HttpError(409, "Kayıtlı entegratör parolası bu bilgisayarda açılamadı (veriler başka bilgisayardan taşınmış olabilir). Fatura → Entegratör Ayarları'nda parolayı yeniden girin.", { code: "integrator-password" });
    return connect({ integrator: { ...cfg, password }, seller: sellerParty(s), fetchImpl: config.fetchImpl });
  }

  // 2.5.8 Siparişten fatura (lib/invoice-order.mjs): bağ satırda, kalan denetimi yazma işleminin içinde.
  const orderLinks = createInvoiceOrder({ store, offers, renewing: () => Boolean(period?.oturum) });

  const { advanceFor, creditFor } = createInvoiceAdvance({ store });
  const effectsLog = createInvoiceRestore({ store, bank, audit });

  // ---------- Okuma ----------
  const INVOICE_SQL = `SELECT i.id, i.kind, i.scenario, i.status, i.series, i.year, i.seq, i.number, i.ettn, i.issue_date AS issueDate, i.issue_time AS issueTime, i.account_id AS accountId,
      i.party_json AS partyJson, i.seller_json AS sellerJson, i.profile, i.type_code AS typeCode, i.currency, i.rate, i.prices_include_vat AS pricesIncludeVat, i.discount_rate AS discountRate,
      i.stoppage_rate AS stoppageRate, i.base_total AS baseTotal, i.discount_total AS discountTotal, i.net_total AS netTotal, i.goods_net AS goodsNet, i.service_net AS serviceNet, i.vat_total AS vatTotal,
      i.withheld_total AS withheldTotal, i.stoppage_total AS stoppageTotal, i.gross_total AS grossTotal, i.payable_total AS payableTotal, i.try_net AS tryNet, i.try_vat AS tryVat,
      i.try_withheld AS tryWithheld, i.try_stoppage AS tryStoppage, i.try_payable AS tryPayable, i.gl_json AS glJson, i.payment_json AS paymentJson, i.due_date AS dueDate, i.plan_id AS planId,
      i.original_id AS originalId, i.order_no AS orderNo, i.order_date AS orderDate, i.despatch_no AS despatchNo, i.despatch_date AS despatchDate, i.paper_no AS paperNo, i.return_ref AS returnRef, i.vat_period AS vatPeriod, i.note, i.e_status AS eStatus, i.e_profile AS eProfile, i.e_adapter AS eAdapter,
      i.e_message AS eMessage, i.e_at AS eAt, i.created_by AS createdBy, i.created_at AS createdAt, i.updated_at AS updatedAt, i.issued_at AS issuedAt, i.cancelled_at AS cancelledAt, i.cancel_reason AS cancelReason,
      COALESCE(a.name, '') AS accountName, COALESCE(a.ref_no, '') AS accountRef, COALESCE(a.phone, '') AS accountPhone, COALESCE(a.tax_no, '') AS accountTaxNo, COALESCE(a.type, '') AS accountType,
      COALESCE(u.display_name, '') AS actorName, COALESCE(o.number, '') AS originalNumber, COALESCE(o.issue_date, '') AS originalDate
    FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id LEFT JOIN users u ON u.id = i.created_by LEFT JOIN invoices o ON o.id = i.original_id`;
  const LINE_SQL = `SELECT l.id, l.invoice_id AS invoiceId, l.seq, l.item_id AS itemId, l.goods, l.code, l.name, l.description, l.unit, l.qty, l.unit_price AS unitPrice, l.discount_rate AS discountRate,
      l.base, l.discount, l.net, l.vat_rate AS vatRate, l.vat, l.withholding_code AS withholdingCode, l.withholding_num AS withholdingNum, l.withholding_den AS withholdingDen, l.withheld,
      CASE l.exemption_code WHEN '308' THEN '304' ELSE l.exemption_code END AS exemptionCode, l.gross, l.payable, l.gl_account AS glAccount, l.expense_code AS expenseCode, l.unit_cost AS unitCost, l.origin_line_id AS originLineId, l.move_id AS moveId,
      l.serial_no AS serialNo, l.lot_no AS lotNo
    FROM invoice_lines l`;
  const invoiceRow = id => {
    const row = store.get(`${INVOICE_SQL} WHERE i.id = ?`, limited(id, 120, "Fatura"));
    if (!row) throw new HttpError(404, "Fatura bulunamadı.");
    return row;
  };
  // 2.5.5 G2: faturanın sürümü — kendi güncelleme anı ile kendi çek / senetlerininkilerin en yenisi (evrak kendi kartından düzeltilir; fatura formu onu eski hâline döndürmesin).
  const versionOfRow = row => {
    const cheque = store.get("SELECT MAX(updated_at) AS at FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", row.id)?.at || "";
    return cheque > (row.updatedAt || "") ? cheque : row.updatedAt || "";
  };
  const versionOf = id => versionOfRow(invoiceRow(id));
  const assertInvoiceVersion = (body, id) => assertRowVersion(body, { updatedAt: versionOf(id) }, { message: "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin.", code: "invoice-stale" });
  const linesOf = invoiceId => store.all(`${LINE_SQL} WHERE l.invoice_id = ? ORDER BY l.seq`, invoiceId);
  const label = row => INVOICE_KINDS[row.kind]?.label || "Fatura";
  const displayNo = row => row.number || (row.status === "draft" ? "Taslak" : row.eStatus === "waiting" ? "Gönderilecek" : "");
  /** Düzenle'de silinip yeniden yazılan satırın eski hâli: önce aynı satır anahtarlısı, yoksa aynı özetlisi (keyOf) sırayla; her eski satır bir kez. Eşi yoksa null (yeni ya da değişmiş). */
  const sameRows = (rows, keyOf) => {
    const left = [...rows];
    return row => {
      const same = item => keyOf(item) === keyOf(row);
      const own = row.lineKey ? left.findIndex(item => item.lineKey === row.lineKey && same(item)) : -1;
      const at = own >= 0 ? own : left.findIndex(same);
      return at < 0 ? null : left.splice(at, 1)[0];
    };
  };
  // İade edilebilir miktar: asıl kalem − kesilmiş iadelerdeki miktar (iptal edilen iade sayılmaz).
  const returnedQty = (lineIds, exceptInvoiceId = "") => {
    const out = new Map();
    if (!lineIds.length) return out;
    for (const row of store.all(
      `SELECT r.origin_line_id AS originId, SUM(r.qty) AS qty FROM invoice_lines r JOIN invoices i ON i.id = r.invoice_id AND i.status = 'issued' AND i.id <> ?
       WHERE r.origin_line_id IN (${lineIds.map(() => "?").join(", ")}) GROUP BY r.origin_line_id`,
      exceptInvoiceId, ...lineIds,
    )) out.set(row.originId, Number(row.qty) || 0);
    return out;
  };

  // ---------- 2.5.2 KTA-IADE (b) — DEVİRDEN SONRA GEÇEN YILIN FATURASINA İADE ----------
  // S-DKD2-3 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula"; DEVIR-PLANI G13 (1) / G14 'G13 yanıtları (1)' AYNEN: "arşivdeki faturaya salt okunur başvuru
  // (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari; açık kalem varsa önce onu kapatır; KDV iade ayında; stok yeni yıla girer; e-Belge'de asıl belgeye başvuru").
  // Devirden sonra ≤K fatura yalnız arşiv dosyasındadır; iade belgesi onu ZORUNLU istediği için 'Fatura bulunamadı.' ile reddediliyordu (DALGA 2 dar kontrolü B3). Şimdi:
  //   - asıl fatura, kalemleri ve arşivde kesilmiş iadeleri arşivden SALT OKUNUR okunur (lib/devir/archive-invoices.mjs); istemciye kimliği `arsiv:<yıl>:<fatura>`;
  //   - iade edilebilir miktar = arşivdeki miktar − arşivdeki iadeler − yeni yıldaki iadeler (aynı 'en çok … iade edilebilir' reddi);
  //   - belge yeni yıla devrin KENDİ bağ biçimiyle yazılır (lib/devir/apply.mjs 9 / 9b — devirden ÖNCE yazılmış iade gibi): asıl fatura K'de açık kaldıysa `original_id` = devir kalemi
  //     (`devir-<yıl>-kalem-inv:<fatura>` — tek borç sırası bağı kaleme kurar: "açık kalem varsa önce onu kapatır"), kapanmışsa '' ; her ikisinde arşiv başvurusu (archive_refs — yıl, belge
  //     no, tarih, eski hedef; devrin çalışma kimliğiyle: Devri Yenile / Geri Al aynı satırı tanır);
  //   - defter, KDV (iade ayı) ve stok (yeni yıl) normal fatura kuralıyla — DEĞİŞMEZ; asıl faturanın kartı / kapsayan kartları devirli dosyada K'de donmuştur (retarget çalışmaz — devirsiz
  //     K kilitli eşinde de S-KS35-2 = A / S-KLDK-2 = A kartı küçültmez).
  // 2.5.5: geçen yılların iadeleri devredilmiş yılların arşivlerinden sayılır.
  // 2.5.8 (ET-58): Devri Yenile oturumunda düzeltilen yıl dosyanın kendisidir; faturası arşivinden ikinci kez sunulmaz. Dosyası bulunamayan yıl da listededir.
  const laterArchives = () => closedArchives(companies, companyId, period?.devirBase?.() || "");
  const archiveRefsReady = () => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'archive_refs'"));
  const ARCHIVE_RETURN_HELP = "İade, asıl faturası seçilmeden kaydedilmez. Ne yapmalı: Fatura → Satıştan İade (ya da Alıştan İade) penceresinde üstteki arama kutusundan faturayı yeniden seçin; geçen yılın faturaları listede ayrı grupta ('<yıl> (Devredilmiş Yıl)') durur.";
  const returnOriginalMissing = (id, year = "") =>
    new HttpError(404, `İade edilecek fatura bulunamadı${year ? ` (${year} arşivinde de yok)` : " (bu yılda da, devredilmiş yılların arşivinde de yok)"}: kimlik ${String(id).slice(0, 80)}. Silinmiş ya da başka şirketin faturası olabilir. ${ARCHIVE_RETURN_HELP}`, { code: "return-original-missing", field: "originalId" });
  const archiveUnreadable = year =>
    new HttpError(503, `${year} arşivi açılamadı (dosya bulunamadı ya da bozuk); asıl fatura okunamadığı için iade kaydedilmedi, hiçbir kayıt değişmedi. ${ARCHIVE_HELP} Arşiv yerine konunca iadeyi yeniden kaydedin.`, { code: "return-archive-unreadable", field: "originalId" });
  // Arşivdeki faturanın `original` nesnesi (canlı faturanın okuma biçimi + archived). Bulunamazsa null (arşiv açılamazsa 503).
  function archivedOriginal(year, id) {
    const entry = laterArchives().find(item => item.year === String(year)); // dosyası silinmiş yıl da: "fatura yok" değil "arşiv açılamadı" denir
    if (!entry) return null;
    const found = readArchiveInvoice(entry, id, { invoiceSql: INVOICE_SQL, lineSql: LINE_SQL, later: laterArchives() });
    if (found === null) throw archiveUnreadable(entry.year);
    if (!found) return null;
    if (found.unreadable) throw archiveUnreadable(found.unreadable);
    return { ...found.row, archived: { year: entry.year, cutoff: entry.cutoff, runId: entry.runId, lines: found.lines, returned: found.returned, token: archiveInvoiceToken(entry.year, found.row.id) } };
  }
  // Ham kimlikle (eski istemci / bayat form): canlı dosyada yoksa arşivlerde (yeniden eskiye).
  function archivedByRawId(id) {
    for (const entry of laterArchives()) {
      const found = archivedOriginal(entry.year, id);
      if (found) return found;
    }
    return null;
  }
  // Kayıtlı iadenin arşivdeki asıl faturasına başvurusu: { year, no, date, id } ya da null. Kaynak: arşiv başvurusu (archive_refs) ya da devir kalemi (kimlik + açıklama "Devir: <no> (<gün>)").
  const KALEM_NOTE = /^Devir: (.+) \((\d{2})\.(\d{2})\.(\d{4})\)$/;
  function archiveRefOfReturn(returnId, originalIdValue) {
    if (archiveRefsReady()) {
      const ref = store.get("SELECT year, doc_no AS no, doc_date AS date, archive_id AS id FROM archive_refs WHERE src_table = 'invoices' AND src_id = ? AND field = 'original_id' ORDER BY created_at DESC, rowid DESC LIMIT 1", returnId);
      if (ref?.id) return ref;
    }
    const kalem = parseKalemInvoiceId(originalIdValue);
    if (!kalem) return null;
    const note = KALEM_NOTE.exec(String(store.get("SELECT note FROM account_entries WHERE id = ?", originalIdValue)?.note || ""));
    return { year: kalem.year, no: note ? note[1] : "", date: note ? `${note[4]}-${note[3]}-${note[2]}` : "", id: kalem.id };
  }
  /** Asıl faturası arşivde olan iadelere (liste satırları) asıl belgenin numarası ve günü: kartın okuduğu başvurular, tek sorguda. */
  function withArchivedOriginals(list) {
    const wanted = list.filter(row => INVOICE_KINDS[row.kind]?.return && !row.originalNumber);
    if (!wanted.length || !archiveRefsReady()) return list;
    const refs = new Map(store.all("SELECT src_id AS returnId, doc_no AS no, doc_date AS date FROM archive_refs WHERE src_table = 'invoices' AND field = 'original_id' AND src_id IN (SELECT value FROM json_each(?)) ORDER BY created_at, rowid", JSON.stringify(wanted.map(row => row.id))).map(row => [row.returnId, row]));
    for (const row of wanted) {
      const ref = refs.get(row.id) || archiveRefOfReturn(row.id, row.originalId);
      if (ref) Object.assign(row, { originalNumber: ref.no || "", originalDate: ref.date || "" });
    }
    return list;
  }
  /**
   * İadenin asıl faturası: `arsiv:<yıl>:<fatura>` → arşivden (faturası bu dosyada açıksa kendisi); canlı fatura → invoiceRow; kayıtlı iadenin (existing) devir biçimindeki bağı (kalem / '' + başvuru) → arşivden;
   * canlı dosyada olmayan ham kimlik → arşivlerde. Hiçbirinde yoksa dört alanlı ileti (404 return-original-missing).
   */
  function returnOriginalOf(originalId, existing = null) {
    const token = parseArchiveInvoiceId(originalId);
    if (token && store.get("SELECT 1 AS found FROM invoices WHERE id = ?", token.id)) return invoiceRow(token.id);
    if (token) {
      const found = archivedOriginal(token.year, token.id);
      if (!found) throw returnOriginalMissing(token.id, token.year);
      return found;
    }
    if (originalId && store.get("SELECT 1 AS found FROM invoices WHERE id = ?", originalId)) return invoiceRow(originalId);
    const ref = existing?.id ? archiveRefOfReturn(existing.id, existing.originalId) : null;
    if (ref && (!originalId || originalId === existing.originalId || parseKalemInvoiceId(originalId)?.id === ref.id)) {
      const found = archivedOriginal(ref.year, ref.id);
      if (!found) throw returnOriginalMissing(ref.id, ref.year);
      return found;
    }
    const kalem = parseKalemInvoiceId(originalId);
    const found = kalem ? archivedOriginal(kalem.year, kalem.id) : originalId ? archivedByRawId(originalId) : null;
    if (!found) throw returnOriginalMissing(originalId || "—");
    return found;
  }
  // Asıl faturanın kimliği iadeyle aynı mı (Düzenle'de "asıl fatura değişmez"): biçim farkı (`arsiv:` / devir kalemi / '' + başvuru) aynı faturayı gösterir.
  function sameReturnOriginal(given, existing) {
    if (!given || given === existing.originalId) return true;
    const ref = archiveRefOfReturn(existing.id, existing.originalId);
    if (!ref) return false;
    const token = parseArchiveInvoiceId(given);
    return (token ? token.id : parseKalemInvoiceId(given)?.id || given) === ref.id;
  }
  // Yeni yıldaki belgenin `original_id` kolonu (devrin bağ biçimi): canlı faturada kimliği; arşivdekinde açık devir kalemi varsa kalem, yoksa ''.
  function originalColumnOf(original) {
    if (!original) return "";
    if (!original.archived) return original.id;
    // Ardışık devirlerde kalemin kimliği iç içedir (`devir-<yıl₂>-kalem-inv:devir-<yıl₁>-kalem-inv:<fatura>`).
    return store.get("SELECT id FROM account_entries WHERE account_id = ? AND devir_run <> '' AND id LIKE 'devir-____-kalem-inv:%' AND substr(id, -length(?2) - 1) = ':' || ?2", original.accountId, original.id)?.id || "";
  }
  // Arşiv başvurusu (archive_refs; apply.mjs 9b ile aynı sütunlar). Aynı işlemin içinde, belge yazıldıktan sonra. Satır KULLANICININ iadesine aittir, devrin değil: devir_run = ''
  // (kimlik `kullanici:invoices:<iade>:original_id`). Devri Yenile önceki devrin satırlarını (devir_run = önceki çalışma) siler ve yeni planı yalnız ≤K veriden kurar; devrin biçimiyle
  // yazılsaydı Yenile'den sonra iadenin asıl fatura künyesi (kart, e-Belge BillingReference) kaybolurdu. Devri Geri Al dosyayı devir öncesine döndürür (iade de gider).
  // Yazım lib/devir/archive-invoices.mjs writeReturnArchiveRef'te (devir sütunlarını yalnız lib/devir/ ve göç yazar — test/devir-d4a4-kilit-istisna).
  function writeArchiveRef(returnId, original, stamp) {
    if (!original?.archived || !archiveRefsReady()) return;
    writeReturnArchiveRef(store, returnId, original, stamp);
  }

  // Ödeme durumu (kapama): carinin defteri + faturaya bağlı ödemeler (lib/invoice-settle.mjs).
  // 2.5.0 Ç5-A tur 3a: kuyruğun / kapamanın girdi kurucusu lib/obligation-input.mjs'te (yalnız store ile kurulur; tasarım §18.9). Servis BİR örnek kurar; aşağıdaki adlar oradan.
  const { offsetLabel, settleTables, batchSettleInput, settleKey, obligationExtras, withExtras, withCoverDebts, accountSettleInput, lockResolver } = createObligationInput({ store });
  // v2.0.22 (Excel denetimi, yük ölçümü): liste ve sol menü rozeti her cari için ayrı ayrı cari ayrıntısı + 5–7 sorgu
  // çalıştırıyordu (2.948 faturada 1,1 sn; her açık pencere başkasının her kaydında yeniden istiyordu). Çok carili istekte
  // aynı girdiler birkaç toplu sorguyla okunur, kapama kuralı (settleInvoices) AYNIDIR; sonuç veri tabanına yazma olana
  // ya da gün dönene kadar saklanır (total_changes(): bu bağlantının her INSERT/UPDATE/DELETE'inde artar; data_version: başka
  // bir bağlantının kesinleşen yazmasında değişir — veri dosyasını paylaşan şirket, 2.0.21 "Ayır" öncesi). Tek carili
  // istek (fatura kartı) aşağıdaki cari başına yoldan hesaplanır; iki yolun aynı sonucu verdiği testle denetlenir.
  const BATCH_ACCOUNTS = 8;
  // 2.4.5 G8 (ölçüm: 2.100 cari / 10.000 fatura / 4.000 elle borçta takvim soğuk 928 → 1.354 ms): fatura durumları (allPaymentStates) ve carinin vadeli
  // elle satırlarının Kalan'ı (allEntryStates) TEK geçişte — bir allLedgers (faturası olan ∪ vadeli satırı olan cariler), bir settleTables, cari başına bir
  // settleLedger (invoices + entries aynı sonuçtan). Önceden ikisi aynı kuyruğu ayrı ayrı kuruyordu. Önbellek ve bayatlık kuralı değişmedi (settleKey;
  // işlem içinde okunmaz, yazılmaz). Sonuçlar iki ayrı geçişin çıktısıyla bayt bayt aynıdır (tools/kapama-tek-gecis-esdegerlik.mjs; toplu ↔ cari başına
  // yol: test/kapama-tek-gecis-245.test.mjs). config.legacyClosing (yalnız testler) fatura durumlarını kendi kuralıyla ayrıca hesaplar.
  // ---------- 2.5.0 Ç5-B: Tek Yükümlülük Kuyruğu (lib/obligation-queue.mjs; docs/erp/C5B-TYK-TASARIM.md) ----------
  let settledCache = { key: "", pay: null, entries: null, tyk: null };
  // 2.5.2 KTA-IADE (a) — S-KTAH-1 = A: devir kalemlerinin FATURA DURUMU geçişindeki Kalan'ı (lib/obligation-queue.mjs devirSideOf) bütün carilerin haritasına, haritanın DIŞINDA
  // (lib/devir/open-items.mjs attachDevirSide) yalnız okunduğunda kurulan işlev olarak bağlanır. `entries`'in kendisi (NET geçiş) ve öbür okuyucuları (`get` / yineleme) DEĞİŞMEZ —
  // haritaya alan da eklenmez (gizli sınıf; hız ölçümü). only: tam yolda allEntryStates'in kendi süzgeci (defteri olan cariler).
  const withDevirSide = (entries, tyk, only = null) => {
    let map = null;
    return attachDevirSide(entries, () => {
      if (map) return map;
      map = new Map();
      for (const [accountId, result] of tyk) {
        if (only && !only.has(accountId)) continue;
        const part = devirSideOf(result);
        if (part) for (const [id, state] of part) map.set(id, { ...state, accountId });
      }
      return map;
    });
  };
  // Tek carinin bu veri durumunda (aynı anahtar) kurulmuş kuyruğu — obligationsOf (aşağıda); allSettled'in artımlı yolu da okur.
  let oneCache = { key: "", map: new Map() };
  const ONE_MAX = 16;
  function allSettled() {
    const day = today();
    const inTx = store.inTransaction;
    const key = settleKey(day);
    if (!inTx && settledCache.key === key && settledCache.pay) return settledCache;
    // Ç5-B: TYK bütün carilerin defteriyle (gecikmiş cari listesinde, Anlık Durum'da, Vade Takip'te ve zilde her cari için).
    // Ç5-B (tasarım §5, ders 47): yazımdan sonra yalnız parmak izi değişen carilerin kuyruğu yeniden kurulur (gün aynıysa; en çok INCREMENTAL_MAX cari) —
    // öbür carilerin sonucu önceki önbellekten. Gün dönünce ya da çok cari değişince bütün cariler.
    const prints = legacyClosing ? null : accountPrints();
    const previous = settledCache;
    if (!inTx && prints && previous.prints && previous.day === day && previous.tyk) {
      const changed = new Set();
      for (const [id, print] of prints) if (previous.prints.get(id) !== print) changed.add(id);
      for (const id of previous.prints.keys()) if (!prints.has(id)) changed.add(id);
      // Dönem kilidinin izi (karar (3), S11, S19) bütün carilerin girdisidir: değişince bütün cariler yeniden kurulur.
      // Ç5-B tur 2a (Y-3, ders 47): iz kuyruğun BÜTÜN girdilerini kapsar (accountPrints: her satırın kuyruğun okuduğu kolonları, satır kimliğiyle karışık özet) — hiçbir
      // carinin izi değişmediyse yazım kuyruğa dokunmamıştır (stok girişi, oturum açma, cari notu …): önbellek korunur, yalnız anahtar yenilenir. Önceden bu durumda bütün
      // cariler baştan kuruluyordu (100 bin satırda ~7 sn ana iş parçacığı; dar kontrol DK-C5B Y-3). Eşdeğerlik: test/tyk-onbellek-250.test.mjs (her yazım türünden sonra
      // önbellekli sonuç = baştan kurulan; rastgele sıra).
      if (!changed.size) {
        settledCache = { ...previous, key };
        return settledCache;
      }
      if (!changed.has(LOCK_PRINT) && changed.size <= INCREMENTAL_MAX) {
        const tyk = new Map(previous.tyk);
        const pay = new Map(previous.pay);
        const entries = new Map(previous.entries);
        // Önce değişen BÜTÜN carilerin eski sonucu silinir, yenileri sonra yazılır: belge ya da satır bir cariden öbürüne geçtiyse ikisi de değişmiştir; tek geçişte eski carinin silmesi
        // yeni carinin az önce yazdığı durumu götürüyordu (liste, peşinatı alınmış faturayı "hiç ödenmemiş" gösteriyordu).
        for (const id of changed) {
          const old = tyk.get(id);
          if (old) {
            for (const invoiceId of old.invoices.keys()) pay.delete(invoiceId);
            for (const entryId of old.entries.keys()) entries.delete(entryId);
          }
          tyk.delete(id);
          for (const row of store.all("SELECT id FROM invoices WHERE account_id = ?", id)) pay.delete(row.id);
        }
        for (const id of changed) {
          // Ç5-B son tur (hız): cari bu veri durumunda (aynı anahtar) zaten kurulduysa (kart yazım yanıtı / kart okuması — obligationsOf) yeniden kurulmaz.
          const memo = oneCache.key === key ? oneCache.map.get(id) || null : null;
          let ledger = null;
          if (!memo) {
            try {
              ledger = accounts()?.detail ? accounts().detail(id, AUDITOR, { withRemaining: false }).ledger || [] : null;
            } catch {
              ledger = null; // silinmiş cari: kuyruğu yok, faturaları (varsa) açık sayılır (toplu yolla aynı)
            }
          }
          const result = memo || obligationsFor(id, ledger || [], day);
          if (memo || ledger) {
            tyk.set(id, result);
            for (const [entryId, state] of result.entries) entries.set(entryId, state);
          }
          for (const [invoiceId, state] of result.invoices) pay.set(invoiceId, state);
        }
        const out = { key, pay, entries: withDevirSide(entries, tyk), tyk, prints, day };
        settledCache = out;
        return out;
      }
    }
    const both = accounts()?.allLedgers ? accounts().allLedgers({}) : null;
    const ledgers = both ? both.lines : new Map();
    const tables = settleTables();
    const extras = obligationExtras();
    const tyk = new Map();
    const inputOf = accountId => batchSettleInput(accountId, ledgers.get(accountId) || [], tables, day);
    const queue = accountId => {
      if (!tyk.has(accountId)) tyk.set(accountId, buildObligations(withExtras(inputOf(accountId), extras, accountId)));
      return tyk.get(accountId);
    };
    for (const accountId of ledgers.keys()) queue(accountId);
    const pay = new Map();
    for (const accountId of tables.invoicesOf.keys()) for (const [id, state] of legacyClosing ? settle(inputOf(accountId)) : queue(accountId).invoices) pay.set(id, state);
    const entries = new Map();
    for (const [accountId, result] of tyk) if (ledgers.has(accountId)) for (const [id, state] of result.entries) entries.set(id, state);
    const out = { key, pay, entries: withDevirSide(entries, tyk, ledgers), tyk, prints, day };
    if (!inTx) settledCache = out;
    return out;
  }
  /** Carilerin satırlarında iz bırakmayan bir yazımdan sonra (Mevcut Borç kartının açılış izi — routes/plans.mjs nameCoverDebts) borç sırası önbellekten okunmaz, yeniden kurulur. */
  const forgetSettled = accountIds => {
    for (const id of accountIds) settledCache.prints?.set(id, "");
  };
  // Cari başına parmak izi: cari satırları (+ stok hareketinin nedeni), faturalar, kartlar, kart hareketleri, taksitler, çek olayları (evrakın carisi, ciro edilen, olayın
  // carisi), mahsup fişleri, şüpheli kayıtları ve carinin silinmesi — her biri GROUP BY ile tek sorgu. Tablo yoksa (göç öncesi veri) null → bütün cariler.
  // Ç5-B tur 2a (Y-3): iz kuyruğun okuduğu BÜTÜN kolonları kapsar ve "hiçbir carinin izi değişmedi → önbellek korunur" kuralı buna dayanır (allSettled). Her satırdan kolonların
  // tamsayı özeti (tutar kuruş, gün / an, kısa ad kümesi, bağ kimliğinin son altı karakteri + uzunluğu) satır kimliğiyle (rowid) çarpılıp asal modülde toplanır: bir satırın
  // herhangi bir kolonu değişince ya da iki satırın değerleri yer değiştirince toplam değişir (yalnız toplam / damga okuyan önceki iz durağan saatte bunları göremiyordu — eski
  // kural "yazım oldu, iz değişmedi → bütün cariler"di). Damga (updated_at) da özetin içinde: aynı değere geri dönen düzeltme de görünür (bağın anı — karar (3), O-1). Kalan
  // açık: modül çakışması (~1 / 2³¹) ve aynı uzunlukta, son altı karakteri aynı iki bağ kimliği (BİLİNEN SINIR; gün dönünce bütün cariler yeniden kurulur).
  const INCREMENTAL_MAX = 200;
  const LOCK_PRINT = "\u0000kilit";
  const PRINT_MOD = 2147483629;
  const printSql = (() => {
    const num = col => `CAST(ROUND(COALESCE(${col}, 0) * 100) AS INTEGER)`;
    const day = col => `COALESCE(CAST(julianday(NULLIF(${col}, '')) * 86400000 AS INTEGER), 0)`;
    const word = (col, list) => `(instr('|${list.join("|")}|', '|' || COALESCE(${col}, '') || '|') * 64 + length(COALESCE(${col}, '')))`;
    const id = col => `(CASE WHEN COALESCE(${col}, '') = '' THEN 0 ELSE (length(${col}) * 16777216 + COALESCE(unicode(substr(${col}, -1)), 0) * 65536 + COALESCE(unicode(substr(${col}, -2, 1)), 0) * 256 + COALESCE(unicode(substr(${col}, -3, 1)), 0)) * 16777216 + COALESCE(unicode(substr(${col}, -4, 1)), 0) * 65536 + COALESCE(unicode(substr(${col}, -5, 1)), 0) * 256 + COALESCE(unicode(substr(${col}, -6, 1)), 0) END)`;
    const hash = (rowid, parts) => `SUM(((${rowid} % 1000003) + 1) * (${parts.reduce((acc, part) => `((${acc}) * 131 + ((${part}) % ${PRINT_MOD})) % ${PRINT_MOD}`, "7")}) % ${PRINT_MOD})`;
    const head = (tag, rowid) => `'${tag}' || COUNT(*) || '/' || COALESCE(MAX(${rowid}), 0) || '/' || `;
    const KINDS = ["debt", "credit", "in", "out"];
    const SOURCES = ["stock", "cheque", "invoice", "bank", "doubtful"];
    const METHODS = ["cash", "bank", "card", "pos", "cheque", "note", "transfer"];
    return {
      entries: `SELECT account_id AS id, ${head("e", "rowid")}${hash("rowid", [word("kind", KINDS), num("amount"), day("date"), word("source", SOURCES), id("source_id"), id("invoice_id"), id("refund_of"), day("due_date"), day("expected_date"), day("created_at"), day("updated_at"), "COALESCE(is_opening, 0)", "COALESCE(doubtful_skip, 0)", word("method", METHODS), "length(COALESCE(note, ''))"])} AS f FROM account_entries GROUP BY account_id`,
      moves: `SELECT account_id AS id, ${head("m", "rowid")}${hash("rowid", [word("reason", ["return", "preturn"]), num("amount"), day("date")])} AS f FROM stock_moves WHERE COALESCE(account_id, '') <> '' GROUP BY account_id`,
      invoices: `SELECT account_id AS id, ${head("i", "rowid")}${hash("rowid", [word("kind", ["sale", "purchase", "sale_return", "purchase_return", "smm"]), word("status", ["draft", "issued", "cancelled"]), num("try_payable"), id("original_id"), day("due_date"), id("plan_id"), day("issued_at"), day("issue_date"), day("created_at"), day("updated_at")])} AS f FROM invoices GROUP BY account_id`,
      plans: `SELECT account_id AS id, ${head("p", "rowid")}${hash("rowid", [num("total"), word("status", ["active", "closed"]), day("registered_on"), "COALESCE(covers_balance, 0)", day("closed_at"), day("created_at"), day("updated_at"), day("deleted_at"), id("invoice_id")])} AS f FROM plans GROUP BY account_id`,
      planEntries: `SELECT p.account_id AS id, ${head("k", "e.rowid")}${hash("e.rowid", ["p.rowid", id("e.item_id"), word("e.kind", KINDS), num("e.amount"), day("e.date"), "COALESCE(e.opening, 0)", id("e.cheque_id"), day("e.created_at"), day("e.updated_at"), word("e.method", METHODS), "length(COALESCE(e.note, ''))"])} AS f FROM plan_entries e JOIN plans p ON p.id = e.plan_id GROUP BY p.account_id`,
      planItems: `SELECT p.account_id AS id, ${head("t", "i.rowid")}${hash("i.rowid", ["p.rowid", "COALESCE(i.seq, 0)", day("i.due_date"), num("i.amount"), day("i.updated_at")])} AS f FROM plan_items i JOIN plans p ON p.id = i.plan_id GROUP BY p.account_id`,
      cheques: column => `SELECT ${column} AS id, ${head("c", "ev.rowid")}${hash("ev.rowid", ["c.rowid", word("ev.kind", ["receive", "issue", "endorse", "bounce", "collect", "pay", "return", "cancel"]), id("ev.invoice_id"), day("ev.date"), num("ev.amount"), "length(COALESCE(ev.effects_json, ''))", id("ev.effects_json"), id("c.invoice_id"), day("c.updated_at")])} AS f FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id GROUP BY ${column}`,
      offsets: `SELECT account_id AS id, ${head("o", "rowid")}${hash("rowid", [id("invoice_id"), word("counter_type", ["invoice", "entry"]), id("counter_id"), num("amount"), day("date"), day("created_at"), "length(COALESCE(note, ''))"])} AS f FROM invoice_offsets GROUP BY account_id`,
      doubtful: `SELECT account_id AS id, ${head("d", "rowid")}${hash("rowid", [word("status", ["open", "closed", "cancelled", "written_off"]), "COALESCE(amount_minor, 0)", day("date"), day("created_at"), day("updated_at")])} AS f FROM doubtful_receivables GROUP BY account_id`,
    };
  })();
  function accountPrints() {
    const prints = new Map();
    const fold = rows => {
      for (const row of rows) if (row.id) prints.set(row.id, `${prints.get(row.id) || ""}|${row.f}`);
    };
    const has = name => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", name));
    try {
      // Kilit izi JS'te anahtarlanır: "\u0000kilit" SQL'e bağlanıp geri okununca NUL'da kesiliyor (boş kimlik → iz HİÇ yazılmıyordu; kilit değişimi yalnız eski "iz
      // değişmedi → bütün cariler" kuralıyla görülüyordu — Ç5-B tur 2a'da bulundu, yaşayan mutant N09'un nedeni).
      // 2.5.2 KİLİT PAKETİ TUR 3 (G1): iz + ayarın kendisi (izsiz kilit değişimi de bütün carileri yeniler) — takvim / Anlık Durum ile AYNI yardımcı (lockPrintOf).
      prints.set(LOCK_PRINT, `|${lockPrintOf(store)}`);
      fold(store.all("SELECT id, 'a' || COALESCE(deleted_at, '') AS f FROM accounts"));
      fold(store.all(printSql.entries));
      if (has("stock_moves")) fold(store.all(printSql.moves));
      fold(store.all(printSql.invoices));
      fold(store.all(printSql.plans));
      fold(store.all(printSql.planEntries));
      fold(store.all(printSql.planItems));
      for (const column of ["c.account_id", "c.endorse_account_id", "ev.account_id"]) fold(store.all(printSql.cheques(column)));
      if (has("invoice_offsets")) fold(store.all(printSql.offsets));
      if (has("doubtful_receivables")) fold(store.all(printSql.doubtful));
    } catch {
      return null;
    }
    return prints;
  }
  const allPaymentStates = () => allSettled().pay;
  // Bütün carilerin kuyruğu (cari kimliği → buildObligations sonucu); önbellek fatura durumlarıyla aynı anahtar (işlem içinde okunmaz, yazılmaz).
  // config.legacyClosing (yalnız testler: 2.0.26 ile birebir karşılaştırmalar) TYK görünümlerini kapatır — taksit, cari kalemi ve liste eski yollarıyla.
  const allObligations = () => (legacyClosing ? null : allSettled().tyk);
  function paymentStates(rows) {
    const out = new Map();
    const byAccount = new Map();
    for (const row of rows) {
      if (!byAccount.has(row.accountId)) byAccount.set(row.accountId, []);
      byAccount.get(row.accountId).push(row);
    }
    if (byAccount.size > BATCH_ACCOUNTS) {
      const all = allPaymentStates();
      for (const row of rows) out.set(row.id, all.get(row.id) || { payable: row.tryPayable, paid: 0, open: row.tryPayable, state: "open", label: PAY_STATES.open });
      return out;
    }
    const day = today();
    for (const [accountId, list] of byAccount) {
      // 2.5.0 İzleyen küçük tur — İş 6 (hız; ders 47, 53 (a); tasarım §19.7): carinin defteri aynı veri durumunda bir kez (ledgerFor); kuyruk tek cari önbelleğinden (obligationsOf — aynı anahtarda
      // baştan kurulanla AYNI: test/tyk-onbellek-250.test.mjs). İşlem içinde ikisi de bugünkü gibi baştan kurulur.
      const states = legacyClosing ? settle(accountSettleInput(accountId, ledgerFor(accountId), day)) : (obligationsOf(accountId, () => ledgerFor(accountId)) || obligationsFor(accountId, [], day)).invoices;
      for (const row of list) out.set(row.id, states.get(row.id) || { payable: row.tryPayable, paid: 0, open: row.tryPayable, state: "open", label: PAY_STATES.open });
    }
    return out;
  }
  // GÖSTERİLEN AÇIK — S229 = A + S230 = A (kullanıcı 20.11.2026; kullanıcının 14.11 06:31 kuralıyla öneri uygulandı): "Carinin Mevcut Borcu" kartının içine aldığı
  // kısım faturada açık GÖRÜNMEZ — o kısım kartın taksitlerinden tahsil edilir (taksitli faturadaki gibi). Gösterilen açık = faturanın KENDİ açığı (open) − kart(lar)ın
  // aldığı ve henüz ödenmemiş kısım (covered; kart kart coveredBy). Kart faturanın tamamını aldıysa durum "Taksitte". TEK kural: Açık Faturalar ve Anlık Durum'un fatura
  // özeti (openItems), fatura kartı ve Faturalar listesi (shape / leanRow: Kalan, Açık Bakiye, Ödeme Durumu süzgeci, PDF / Excel), Tahsilat Ekle / Mahsup Et'in ÖNERDİĞİ
  // tutar bunu okur. DEĞİŞMEYEN: faturanın kendi açığı (ownOpen) — kapama, Mahsup sınırı (offsetCandidates.open), yazma yolları (coverState, ownTarget) ve birleşik
  // listeler (net: TYK net kalanı; karar (5) netleşmesi ve şüpheli kuyruğu YALNIZ orada). Taksitli fatura (kendi kartı) ve iade belgesi kendi kuralında kalır.
  // S-258-14 = A: Alacak Yaz (taksit indirimi dahil) kartın Kalan'ından düştüğü gibi kartlı faturanın gösterilen açığından da düşer (noted — lib/obligation-queue.mjs); açık kalmayınca "Ödendi".
  // Ödenen tutar değişmez, pay fatura penceresinde ayrı satırdır. Kartı olmayan faturada Alacak Yaz ödeme sayılmaz (Mahsup Et).
  function shownState(row, state) {
    if (!state || INVOICE_KINDS[row.kind]?.return) return state;
    const noted = Number(state.noted) || 0;
    if (row.planId) {
      if (!(noted > 0.005)) return state;
      const open = roundMoney(Math.max(0, state.open - noted));
      const name = open <= 0.005 ? "paid" : state.notedLate ? "overdue" : "installment";
      return { ...state, open, state: name, label: PAY_STATES[name] };
    }
    const covered = Number(state.covered) || 0;
    if (!(covered > 0.005)) return state;
    const open = roundMoney(Math.max(0, (Number(state.open) || 0) - covered));
    const inPlan = roundMoney(Math.max(0, covered - noted));
    const name = open <= 0.005 && ["open", "partial", "overdue"].includes(state.state) ? (inPlan > 0.005 ? "installment" : "paid") : state.state;
    return { ...state, ownOpen: state.open, open, inPlan, state: name, label: PAY_STATES[name] || state.label };
  }
  // Ç5-B: YAZMA YOLLARI (taksitli faturanın kendi kartının hedefi — ownTarget; iade → kapsayan kartın küçülmesi — coverState) kart / bağ defterini lib/invoice-settle.mjs
  // ile AYNEN okur: kart tutarı ve kapsam payı TYK'nın bağsız dağılımından etkilenmesin (defter kuralı Ç5-B'de değişmez; karar (4) Ç7b). Görünüm (durum, Kalan, Kapatanlar) TYK.
  // 2.5.0 İzleyen küçük tur — İş 6 (hız; tasarım §19.7): fatura kartı GET'i (iptal notu — coverCancelText → coverState) carinin defterini ve kapama defterini kuyruktan AYRI yeniden kuruyordu (Ç7b'den
  // beri ~+26 ms). Aynı veri durumunda (settleKey: total_changes | data_version | gün — kuyruk önbelleğinin anahtarı) carinin defteri (ledgerFor) ve kapama defterinin sonucu (settledFor) bir kez kurulur;
  // herhangi bir yazım ya da gün dönümü anahtarı değiştirir (bayat sonuç verilmez). Veri tabanı işleminin içinde okunmaz, yazılmaz (yazma yolları — iade, iptal, Düzenle — her çağrıda baştan kurar).
  // Eşdeğerlik: test/izt-hiz-esdegerlik-250.test.mjs (önbellekli = baştan kurulan, her yazım türünden sonra).
  const LEDGER_MAX = 16;
  let ledgerMemo = { key: "", map: new Map() };
  let settleMemo = { key: "", map: new Map() };
  const memoKey = () => (store.inTransaction ? "" : settleKey(today()));
  function ledgerFor(accountId) {
    const key = memoKey();
    if (key && ledgerMemo.key === key && ledgerMemo.map.has(accountId)) return ledgerMemo.map.get(accountId);
    let ledger = [];
    try {
      ledger = accounts()?.detail ? accounts().detail(accountId, AUDITOR, { withRemaining: false }).ledger || [] : [];
    } catch {
      ledger = [];
    }
    if (key) {
      if (ledgerMemo.key !== key) ledgerMemo = { key, map: new Map() };
      if (ledgerMemo.map.size >= LEDGER_MAX) ledgerMemo.map.clear();
      ledgerMemo.map.set(accountId, ledger);
    }
    return ledger;
  }
  function settledFor(row) {
    const key = memoKey();
    let states = key && settleMemo.key === key ? settleMemo.map.get(row.accountId) : null;
    if (!states) {
      states = settle(accountSettleInput(row.accountId, ledgerFor(row.accountId), today(), { withDue: true }));
      if (key) {
        if (settleMemo.key !== key) settleMemo = { key, map: new Map() };
        if (settleMemo.map.size >= LEDGER_MAX) settleMemo.map.clear();
        settleMemo.map.set(row.accountId, states);
      }
    }
    return states.get(row.id) || { payable: row.tryPayable, paid: 0, open: row.tryPayable, state: "open", label: PAY_STATES.open };
  }
  // Tek carinin kuyruğu (cari kartı, fatura kartı): carinin defteri çağırandan (accounts.detail → burası → accounts.detail döngüsü olmaz).
  function obligationsFor(accountId, ledger, day = today()) {
    return buildObligations(withExtras(accountSettleInput(accountId, ledger || [], day), obligationExtras(accountId), accountId));
  }
  // Ç5-B son tur (hız; ders 47, 53 — iş listesi D "HIZ KABUL ÖLÇÜMÜ" 11.11 08:49): tek carinin kuyruğu AYNI veri durumunda (settleKey: total_changes | data_version | gün —
  // bütün cariler önbelleğinin anahtarı) BİR KEZ kurulur. Tur 2b-1 kart yazım yanıtını ve kart okumasını tek carinin kuyruğuna indirmişti (G-1); ama yazımdan hemen sonraki
  // kart okuması aynı kuyruğu YENİDEN kuruyor (kalabalık caride 3 ms → 160–200 ms), ardından gelen ilk zil / takvim okuması da artımlı yenilemede aynı cariyi bir kez daha
  // kuruyordu. Burada: (1) bütün carilerin önbelleği tazeyse sonuç oradan (yazım olmadıysa kart okuması kuyruk kurmaz); (2) değilse bu anahtarda kurulmuş sonuç saklanır —
  // kart okuması ve allSettled'in artımlı yolu onu kullanır. Herhangi bir yazım ya da gün dönümü anahtarı değiştirir: bayat sonuç verilmez (eşdeğerlik:
  // test/tyk-onbellek-250.test.mjs — önbellekli tek cari = baştan kurulan, her yazım türünden sonra, rastgele sırayla). İşlem içinde okunmaz, yazılmaz (bugünkü kural).
  // ledgerOf: carinin defterini veren işlev (yalnız kurmak gerekince çağrılır; null → cari yok / silinmiş → kuyruk yok).
  function obligationsOf(accountId, ledgerOf) {
    const day = today();
    if (store.inTransaction) {
      const ledger = ledgerOf();
      return ledger ? obligationsFor(accountId, ledger, day) : null;
    }
    const key = settleKey(day);
    if (settledCache.key === key && settledCache.tyk?.has(accountId)) return settledCache.tyk.get(accountId);
    if (oneCache.key !== key) oneCache = { key, map: new Map() };
    const hit = oneCache.map.get(accountId);
    if (hit) return hit;
    const ledger = ledgerOf();
    if (!ledger) return null;
    const result = obligationsFor(accountId, ledger, day);
    if (oneCache.map.size >= ONE_MAX) oneCache.map.clear();
    oneCache.map.set(accountId, result);
    return result;
  }
  /**
   * Carinin şüpheli kayıtlarının tuttuğu borçlar, Değersiz satırları yazılmamış sayılarak (Değersiz Alacak'ın KDV payı okur — lib/bank/doubtful-vat.mjs; yazılmış satırın hangi faturadan
   * düştüğü kendi dökümündedir). records: [{ id, date, remainingMinor: kalan + yazılmış Değersiz, debts: kaydın kendi borçları }]; pins: yerinde duran saklı borçlar. Dönüş: Map(kayıt → borçlar) — lib/obligation-queue.mjs doubtfulHoldings.
   * Satırlar geçmişle birleşimden (withExtras) SONRA süzülür: devredilmiş yılın Değersiz satırı da yazılmamış sayılır.
   */
  function doubtfulHoldingsOf(accountId, records, pins = []) {
    const own = records.map(record => (record.debts?.length ? { ...record, debts: withCoverDebts(record.debts) } : record));
    const input = withExtras(accountSettleInput(accountId, ledgerFor(accountId), today()), obligationExtras(accountId, new Map([[accountId, own]])), accountId);
    return doubtfulHoldings({ ...input, lines: input.lines.filter(line => line.origin !== "doubtful") }, withCoverDebts(pins));
  }
  // Değersiz satırı olan caride borç küçülürken iki ölçü: carinin bakiyesi (S-DKM2-2) ve borcun kendi kalanı (2.5.8 S-258-27, 99 = A: fatura, Borç Yaz, stok satışı, Yeni Borç kartı). Değersiz satırı yoksa null, hiçbir şey okunmaz.
  const vatOf = createDoubtfulVat({ store, companies, companyId, holdingsOf: doubtfulHoldingsOf });
  function writeOffGuardOf(party, debtIds, action, kind = "") {
    const balance = writeOffBalanceGuard(store, party, { action, kind });
    const known = [debtIds].flat().filter(Boolean);
    const own = balance && known.length ? writeOffDebtGuard(store, party, known, { action, kind, writtenOn: vatOf.writtenOn }) : null;
    return balance && { check: () => (balance.check(), own?.check()) };
  }
  // S-258-116 = A: stoktan müşteri iadesi, üründen yapılan satışın değersiz yazılmış kısmına inemez.
  const stockReturnGuardOf = (party, itemId, action) => writeOffBalanceGuard(store, party) && writeOffDebtGuard(store, party, itemId, { action, writtenOn: vatOf.returnedOn });
  // 2.4.5 madde 6 → 2.5.0 Ç5-B: carinin elle Borç / Alacak, açılış, stok ve karşılıksız satırlarının Kalan'ı — TYK'nın NET görünümünden (G1; karar (5)).
  // Dönüş: defter satırı kimliği → { side, remaining, covered } (TL).
  // result: çağıranın aynı defterle kurduğu kuyruk (cari kartı) — verilirse yeniden kurulmaz.
  const entryStates = (accountId, ledger, result = null) => (result || obligationsFor(accountId, ledger)).entries;
  // allSettled (yukarıda) fatura durumlarıyla aynı geçişte üretir.
  const allEntryStates = () => allSettled().entries;

  const unsentNumbered = row => row.status === "issued" && sendKind(row.kind, row.profile) && row.profile !== "KAGIT" && Boolean(row.number) && ["", "none", "error"].includes(row.eStatus || "");
  // unsentSql ile aynı kural: canlı ortamda test serisinden numara almış, gönderilmemiş belge (gönderilemez; iptal edilir).
  const testSeriesInLive = row => unsentNumbered(row) && TEST_SERIES_SET.has(row.series) && edocLive && settings().integrator.env === "live";
  const TEST_LIVE_TEXT = number => `${number} test ortamında numara almış bir belgedir (seri ${String(number || "").slice(0, 3)}); test serisi canlı ortamda gönderilmez. İptal Et ile iptal edip yeniden kesin: firmanızın serisinden numara alır.`;
  // S229 / S230: ödeme durumu ve açık GÖSTERİLEN açıktır (shownState); ownOpen faturanın kendi açığı, inPlan Mevcut Borç kart(lar)ının aldığı kısım.
  // 2.5.1 Mİ (S-Mİ1-1 = A — tek taksit numarası her yerde): fatura penceresinin "Bu Faturayı Kapatanlar" satırı taksit tahsilatıysa metni kuyruğun girdisindeki satırdan
  // gelir ("Taksit Tahsilatı · N. taksit", N saklanan sıra — kuyruğun girdisi bayt bayt aynı kalır); GÖSTERİLEN metin görünen numarayla (lib/plan-item-no.mjs). Yalnız fatura
  // penceresi (detay) — liste satırlarının kapatanları ekranda yazılmaz.
  const PLAN_IN_LABEL = /^(Taksit Tahsilatı|Açılış \(devir\))( · \d+\. taksit)?$/;
  function numberedClosers(closers, rowId = "") {
    closers = (closers || []).map(item => {
      if (item.mode !== "offset" || !String(item.id || "").startsWith("offset:")) return item;
      const offset = store.get("SELECT invoice_id AS invoiceId, counter_type AS counterType, counter_id AS counterId FROM invoice_offsets WHERE id = ?", item.id.slice(7));
      return offset?.counterType === "invoice" && offset.counterId === rowId ? { ...item, label: offsetLabel({ ...offset, counterId: offset.invoiceId }) } : item; // karşı belgenin kartında asıl belgenin adı
    });
    const ids = (closers || []).filter(item => String(item.id || "").startsWith("plan-entry:") && PLAN_IN_LABEL.test(item.label || "")).map(item => item.id.slice(11));
    if (!ids.length) return closers;
    const entries = new Map(store.all("SELECT id, plan_id AS planId, item_id AS itemId, opening FROM plan_entries WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify([...new Set(ids)])).map(entry => [entry.id, entry]));
    const numbers = planItemNumbers(store, [...entries.values()].map(entry => entry.planId));
    return closers.map(item => {
      const entry = String(item.id || "").startsWith("plan-entry:") && PLAN_IN_LABEL.test(item.label || "") ? entries.get(item.id.slice(11)) : null;
      return entry ? { ...item, label: planInLabel(entry.opening, entry.itemId ? numbers.get(entry.itemId) : null) } : item;
    });
  }
  // 2.5.3 G1 — madde 6 (B 258, BM-DKUD4586-R B2): iade belgesinin "Kapatanlar" verisinde, iade alacağının kapattığı TAKSİTLER kuyrukta satırsız kalemdir (lib/obligation-queue.mjs
  // closerOf: ödeyenin defter satırı yok) → adı ve kimliği boş satırlar çıkıyordu (ekranda iade belgesinin Kapatanlar'ı çizilmez; tutarlar doğru). Verinin anlamı "bu iade şu taksiti kapattı":
  // satırlar AYNI kuyruğun taksit dökümünden (tyk.installments — taksit başına bu iadenin kapattığı pay, byNote; ikinci hesap yok) taksit başına doldurulur — ad "Taksit Kartı · N. taksit"
  // (görünen numara, lib/plan-item-no.mjs), not kartın adı, kimlik kuyruk anahtarı (`plan:<kart>:<taksit>` / `plan:<kart>:rest`). Yalnız boş satırların toplamı taksit paylarının toplamına
  // kuruşu kuruşuna eşitse ve hepsi aynı günlüyse (Kapatanlar toplamı DEĞİŞMEZ); değilse satırlar AYNEN. Yalnız fatura penceresi (detay) — numberedClosers gibi.
  function returnInstallmentClosers(row, closers) {
    const blanks = (closers || []).filter(item => !item.id && !item.label);
    if (!blanks.length || !INVOICE_KINDS[row.kind]?.return || !row.accountId) return closers;
    const date = blanks[0].date;
    if (blanks.some(item => item.date !== date)) return closers;
    const tyk = obligationsOf(row.accountId, () => ledgerFor(row.accountId));
    if (!tyk?.installments) return closers;
    const picked = [];
    for (const [planId, map] of tyk.installments) for (const [itemId, inst] of map) if (inst.byNote?.[row.id] > 0) picked.push({ planId, itemId, vade: inst.vade || "", seq: inst.seq || 0, amount: inst.byNote[row.id] });
    const cents = value => Math.round((Number(value) || 0) * 100);
    if (!picked.length || picked.reduce((sum, item) => sum + cents(item.amount), 0) !== blanks.reduce((sum, item) => sum + cents(item.amount), 0)) return closers;
    picked.sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : a.seq - b.seq));
    const planIds = [...new Set(picked.map(item => item.planId))];
    const numbers = planItemNumbers(store, planIds);
    const names = new Map(store.all("SELECT id, name FROM plans WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(planIds)).map(plan => [plan.id, plan.name || ""]));
    const mode = blanks[0].mode;
    const filled = picked.map(item => {
      const no = item.itemId === "rest" ? null : numbers.get(item.itemId);
      return { id: `plan:${item.planId}:${item.itemId}`, date, label: `Taksit Kartı${no ? ` · ${no}. taksit` : ""}`, note: names.get(item.planId) || "", method: "", amount: item.amount, mode, modeLabel: CLOSER_MODES[mode] || mode, methodLabel: "" };
    });
    const out = [];
    let placed = false;
    for (const item of closers) {
      if (item.id || item.label) out.push(item);
      else if (!placed) {
        out.push(...filled);
        placed = true;
      }
    }
    return out;
  }
  // 2.5.3 G1 — madde 7 (B 179, G3 sınıfı): kilit sınırıyla faturaya yazılamayan bağın notu — kesintinin kilit gününde faturanın kart payı (kendi taksit kartı ya da Mevcut Borç kartının
  // içine aldığı kısım) hâlâ açıktıysa faturanın yalnız KART DIŞI kısmı kilitli dönemde kapanmıştır. 2.5.3 G1b — B1 (dk-g1 B1): olgu kuyruğun kesinti kaydında (`rest`, kilit günündeki
  // durum); G1'de bugünkü açığa bakılıyordu — kart sonradan tamamen ödenince not 'fatura kilitli dönemde kapandı' cümlesine dönüyordu. routes/accounts.mjs ile AYNI kayıt.
  const lockCutRestOf = state => (state?.lockCuts || []).length > 0 && state.lockCuts.every(cut => cut.rest === true);
  const shape = (row, rawState = null) => {
    const state = shownState(row, rawState);
    return {
    id: row.id,
    kind: row.kind,
    kindLabel: label(row),
    scenario: row.scenario,
    scenarioLabel: SCENARIOS[row.scenario]?.label || "",
    status: row.status,
    statusLabel: { draft: "Taslak", issued: "Kaydedildi", cancelled: "İptal Edildi" }[row.status] || row.status,
    number: row.number,
    displayNo: displayNo(row),
    // 2.4.3 (uzman UX28): müşteri numara vermediği için programın iç seriden numara verdiği satıştan iade (düzenlemede "Müşterinin İade Faturası No"
    // kutusu boş ve salt okunur gelir; iç numara açıklamada).
    internalNumber: row.kind === "sale_return" && Number(row.seq) > 0,
    ettn: row.ettn,
    issueDate: row.issueDate,
    issueTime: row.issueTime,
    accountId: row.accountId,
    accountName: parseJson(row.partyJson, {}).name || row.accountName,
    accountRef: row.accountRef,
    accountPhone: row.accountPhone,
    profile: row.profile,
    profileLabel: PROFILES[row.profile] || row.profile,
    typeCode: row.typeCode,
    currency: row.currency,
    rate: row.rate,
    netTotal: row.netTotal,
    vatTotal: row.vatTotal,
    withheldTotal: row.withheldTotal,
    stoppageTotal: row.stoppageTotal,
    payableTotal: row.payableTotal,
    tryNet: row.tryNet,
    tryVat: row.tryVat,
    tryPayable: row.tryPayable,
    dueDate: row.dueDate,
    // v2.0.23: taksitli faturanın kartı (cari kartındaki "Kapatılacak Fatura" seçenekleri taksitli faturayı göstermez).
    planId: row.planId || "",
    originalId: row.originalId,
    originalNumber: row.originalNumber,
    originalDate: row.originalDate,
    note: row.note,
    eStatus: row.eStatus,
    eStatusLabel: testSeriesInLive(row) ? "Test Serisi" : uncertainSend(row) ? "Sonucu Belirsiz" : E_STATES[row.eStatus] || row.eStatus,
    // 2.4.3 (H1): numara almış, entegratöre ulaşmamış kendi e-Belgemiz (Gönderilmedi / Sonucu Belirsiz / Hata) — listede rozet, Gönderilecekler'de.
    // Gözden geçirme 2.4.3 (5b): canlı ortamda test serili (TEF / TEA / TES) gönderilmemiş belge Gönderilecekler'de sayılmaz (unsentSql) — rozeti de
    // "Gönderilmedi" demez: "Test Serisi" (eTestLive), kartında "canlıda gönderilmez; İptal Edin".
    eUnsent: unsentNumbered(row) && !testSeriesInLive(row),
    eTestLive: testSeriesInLive(row),
    // Test ortamı belgesi (seri TEF / TEA / TES): yasal geçerliliği yok.
    eTest: row.profile !== "KAGIT" && TEST_SERIES_SET.has(row.series),
    actorName: row.actorName,
    createdAt: row.createdAt,
    payState: state?.state || (row.status === "draft" ? "draft" : row.status === "cancelled" ? "cancelled" : ""),
    payStateLabel: state?.label || (row.status === "draft" ? PAY_STATES.draft : row.status === "cancelled" ? PAY_STATES.cancelled : ""),
    paid: state?.paid ?? 0,
    open: state?.open ?? 0,
    // ownPayState (Ç7b DK + S229 ALTIN, §18.5 — yalnız okuma): faturanın KENDİ kapama durumu (GÖSTERİLEN durumdan önceki ad; ownOpen gibi yalnız inPlan varken). Sınır / kapama / gösterim okumaz.
    ...(state?.inPlan > 0.005 ? { ownOpen: state.ownOpen, ownPayState: rawState?.state || "", inPlan: state.inPlan } : {}),
    ...(state?.noted > 0.005 ? { noted: state.noted } : {}),
    // v2.0.17: "Bu Faturayı Kapatanlar" — her ödenen kuruşun kaynağı (tarih, tür, tutar, bağlı/otomatik/mahsup).
    closers: (state?.closers || []).map(item => ({ ...item, modeLabel: CLOSER_MODES[item.mode] || item.mode, methodLabel: item.method ? methodLabel(item.method) : "" })),
    // 2.5.1 KİLİT PAKETİ TUR 2 — BM (d) (karar 28 = A "program bunu kayıtta yazar"): bu faturaya bağlı olup fatura kilitli dönemde kapandığı için faturaya YAZILAMAYAN tutarlar (tek borç sırası;
    // fatura kartında kısa not). Yalnız varsa.
    // 2.5.3 G1 — madde 7 (B 179): faturanın yalnız kart dışı kısmı kilitli dönemde kapandıysa (kalanı taksit kartında) notun cümlesi bunu söyler — routes/accounts.mjs ile AYNI kural.
    ...(state?.lockCuts?.length ? { lockCuts: state.lockCuts.map(({ rest, ...cut }) => cut), ...(lockCutRestOf(state) ? { lockCutRest: true } : {}) } : {}),
    };
  };

  function exclusiveTotals(lines, includeVat) {
    let baseNet = 0;
    let discountNet = 0;
    for (const line of lines) {
      const parts = exclusiveParts(line, includeVat, 100);
      baseNet += Math.round(parts.baseNet * 100);
      discountNet += Math.round(parts.discountNet * 100);
    }
    return { baseNetTotal: baseNet / 100, discountNetTotal: discountNet / 100 };
  }
  // Düzenleme engeli (boşsa düzenlenebilir). Çek/senedin sonradan işlem görmesi kayıt anında denetlenir (voidFor).
  const E_SENT = new Set(["processing", "sent", "accepted", "rejected", "cancelled"]);
  // v2.0.17 (müşteri: "iade faturasında Düzenle pasif"): iade belgesi de düzenlenir — aynı numara, tek işlemde eski etkiler
  // geri alınır, yenisi yazılır; asıl fatura ve cari değişmez, miktar asıl faturanın kalanını aşamaz, tarih asıl faturadan
  // önce olamaz (documentInput/linesInput denetler).
  // Faturanın kendi ödeme satırları: peşin tahsilat/ödeme ve formdan alınan/verilen çek-senedin cari satırları.
  // 2.4.4 UX18: faturaya Kapatılacak Fatura ile bağlanmış (faturanın parçası olmayan, silinmemiş) evrak sayısı.
  const bondedCheques = invoiceId => store.get("SELECT COUNT(*) AS n FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id WHERE ev.invoice_id = ? AND ev.kind IN ('receive', 'issue') AND c.invoice_id = '' AND c.deleted_at IS NULL", invoiceId).n;
  // 2.4.4 UX18: "Kapatılacak Fatura" ile bağlanan evrak (yalnız olay bağı) burada da sayılır, ama sonradan taksitlendirmeyi bondedCheques zaten
  // reddeder (editInvoice; silinmiş evrakın satırı yoktur) — kural tek yerde.
  function ownPaymentLines(invoiceId) {
    const ids = new Set(store.all("SELECT id FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out')", invoiceId).map(row => row.id));
    for (const event of store.all("SELECT effects_json AS effects FROM cheque_events WHERE invoice_id = ?", invoiceId)) {
      const effects = parseJson(event.effects, []);
      for (const effect of Array.isArray(effects) ? effects : []) if (effect?.table === "account_entries" && effect.id) ids.add(effect.id);
    }
    return ids;
  }
  // v2.1.0 Aşama 4 (banka planı §3.7 #13, K2): Banka penceresinden girilen KDV'li masrafın faturası (masraf başlığı faturaya bağlı, ödeme bu
  // hesaptan havale). Fatura penceresinden düzenlenmez, iptal edilmez, silinmez, iadesi kesilmez: Banka → İşlem Kartı → Ters Kaydet faturayı ve
  // masraf başlığını TEK işlemde iptal eder (yalnız fatura iptal edilirse banka başlığı ödemesiz kalırdı; kapı bank:voucher reddeder).
  // GG2: kilitli dönemdeki KDV'li masrafın Ters Kaydet'i bugün tarihli Alıştan İade faturası keser (başlık "ters kaydedildi"); asıl fatura ve iade
  // faturası da Fatura penceresinden değiştirilmez (iade iptal edilseydi Banka'da ters kaydedilmiş görünen masraf geri gelirdi).
  const bankFeeOf = invoiceId => (invoiceId ? store.get("SELECT id, no, type, status, bank_ref AS bankRef FROM fin_events WHERE invoice_id = ? AND invoice_id <> '' AND +src_table = '' AND ((+type = 'fee' AND +status IN ('active', 'reversed')) OR (+type = 'reversal' AND +status = 'active')) LIMIT 1", invoiceId) || null : null);
  const bankFeeText = fee => {
    if (fee.type === "reversal") return `Bu iade faturası Banka masrafının Ters Kaydet'iyle kesildi (İşlem No ${fee.no}); Fatura penceresinden iptal edilmez, silinmez, düzenlenmez.`;
    if (fee.status === "reversed") return `Bu fatura Banka penceresinden girilen masrafın faturasıdır (İşlem No ${fee.no}); masraf Ters Kaydet ile iade faturasıyla geri alındı. Fatura penceresinden değiştirilmez.`;
    return `Bu fatura Banka penceresinden girilen masrafın faturasıdır (İşlem No ${fee.no}); Banka → İşlem Kartı → Ters Kaydet ile iptal edilir (kilitli dönemde bugün tarihli iade faturasıyla).`;
  };
  // 2.4.4 E7 (eleştirmen 31d; kullanıcı kararı 16.10.2026 K4, 22.10.2026 E7): "Yalnız Programda İptal" çıkış yolunun belge koşulu — TEK kural; ekran
  // (detail → canLocalCancel) ve sunucu (cancelInvoiceOnce) bunu kullanır. Yalnız entegratörde olup olmadığı BİLİNMEYEN belge: sonucu belirsiz gönderim ya
  // da EDM portalına taslak olarak yüklenmiş belge. EDM'nin işlediği / kabul ettiği / reddettiği belge İptal Et ile iptal edilir (e-Arşiv ve e-SMM EDM'de de
  // iptal edilir; EDM'de yoksa — 11017 — program kendiliğinden yalnız programda iptal eder); hiç gönderilmemiş belge İptal Et ile.
  const localCancelKind = row => edocEnabled && row.status === "issued" && (uncertainSend(row) || row.eStatus === "draft");
  function localCancelRefusal(row, remote = false) {
    const how = remote ? "İptal için İptal Et'i kullanın: belge EDM'de de iptal edilir." : "İptal için İptal Et'i kullanın.";
    if (["processing", "sent", "accepted"].includes(row.eStatus)) return `Bu belge EDM'ye iletildi (durum: ${E_STATES[row.eStatus]}); yalnız programda iptal edilmez. ${how}`;
    if (row.eStatus === "error") return `Bu belge EDM'de “${E_STATES.error}” durumunda; yalnız programda iptal edilmez. İptal için İptal Et'i kullanın: belge EDM'de yoksa program onu yalnız programda iptal eder.`;
    return `Yalnız programda iptal yalnız sonucu belirsiz gönderimde ya da EDM portalına taslak olarak yüklenmiş belgede yapılır. ${how}`;
  }
  // 2.4.4 (kâhin İNCELE 1, 23.10.2026): e-Faturanın programdaki iptal yolu — entegratörden iptal edilmez (adapters.mjs einvoice-cancel-unsupported); alıcının
  // reddi ya da GİB'in iptal yolu ya da alıcının iade faturasından SONRA İptal Et + onay kutusu (cancel → confirmExternal; istemci cancelForm sentEInvoice).
  const EINVOICE_CANCEL_PATH = "Programda iptal, e-Fatura GİB'de iptal edildikten (alıcının reddi ya da GİB'in e-Fatura iptal yolu) ya da alıcı iade faturası kestikten sonra yapılır: İptal Et → “Bu e-Fatura alıcı tarafından reddedildi ya da GİB'den iptal edildi” kutusu.";
  // Yalnız programda iptalin belgeye yazılan iletisi (EDM'ye sorulmadan; 8 gün içinde ya da portal taslağında). e-Faturada entegratörden iptal yoktur.
  function localCancelDoneText(row) {
    if (!EINVOICE_PROFILES.has(row.profile)) return "Yalnız programda iptal edildi (entegratöre iptal gönderilmedi). Entegratörde belge varsa orada ayrıca iptal edin.";
    if (row.eStatus === "draft") return "Yalnız programda iptal edildi. EDM portalındaki taslağı silin (yoksa portaldan gönderilebilir).";
    return "Yalnız programda iptal edildi (EDM'ye sorulmadı). Belge EDM'ye ulaşıp alıcıya iletildiyse GİB'de geçerlidir: alıcıdan ret ya da GİB'in e-Fatura iptal yolunu isteyin, gerekirse alıcı iade faturası keser.";
  }
  function modifyBlock(row, activeReturns = 0, plan = null) {
    const fee = row.status === "issued" ? bankFeeOf(row.id) : null;
    if (fee) return bankFeeText(fee);
    if (activeReturns) return `Bu faturanın ${activeReturns} iade faturası var; düzenlenmez. Önce iadeleri iptal edin.`;
    // Kâğıt makbuz olarak bırakılmış e-SMM (MM4 alt kararı): e-SMM kullanıcısı kâğıt makbuz düzenlemez (profileFor kuralı; kayıt 400 dönüyordu) —
    // kartta Düzenle pasif, nedeni yazılı ("pasif düğmenin nedeni görünür yazı"). Kural değişmez; yalnız önceden söylenir.
    if (row.kind === "smm" && row.eStatus === "withdrawn" && row.profile === "KAGIT" && esmmEnabled && settings().esmm) return "Bu makbuz kâğıt makbuz olarak bırakıldı; e-SMM kullanıcısı kâğıt serbest meslek makbuzu düzenlemez. Yanlışsa İptal Et ile iptal edip e-SMM olarak yeniden kesin.";
    // 2.4.4 (mali müşavir MM11): makbuzdan iade belgesi olmaz — gönderilmiş e-SMM yalnız İptal Et ile (iletimden 8 gün) düzeltilir.
    if (E_SENT.has(row.eStatus)) return row.kind === "smm" ? `Bu makbuz e-SMM olarak ${(E_STATES[row.eStatus] || "gönderildi").toLocaleLowerCase("tr-TR")}; düzenlenmez. Yanlışsa İptal Et ile iptal edip yeniden kesin (makbuzdan iade belgesi olmaz).` : `Bu belge e-Belge olarak ${(E_STATES[row.eStatus] || "gönderildi").toLocaleLowerCase("tr-TR")}; düzenlenmez. İptal ya da iade faturasıyla düzeltin.`;
    if (uncertainSend(row)) return UNCERTAIN_TEXT;
    const lock = period?.lockedUntil?.();
    if (lock && row.issueDate <= lock) return `Belge ${dayText(row.issueDate)} tarihli; ${dayText(lock)} ve öncesi kilitli dönem. ${period.oturum ? "Düzenlemek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın." : "Düzenlemek için dönem kilidi açılmalı."}`;
    const planId = plan?.id || row.planId;
    if (planId && store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", planId).n) return row.kind === "smm" ? "Makbuzun taksit kartında tahsilat var; düzenlenmez. Önce taksit kartındaki tahsilatları silin (makbuzdan iade belgesi olmaz)." : "Faturanın taksit kartında tahsilat var; düzenlenmez. İptal Et ile iptal edin (tahsilat carinin avansı olur) ya da borcu düşürmek için iade faturası kaydedin.";
    return "";
  }
  // 2.5.5 G7: satıştan iadenin Düzenle'sinde asıl fatura, tarih, cari, ödenecek tutar, kalemler (tek tek; sıra önemsiz) ve peşin geri ödemenin toplamı aynı mı?
  function isSameReturn(existing, before, oldCash, doc, payment) {
    if (existing.kind !== "sale_return" || originalColumnOf(doc.original) !== existing.originalId) return false;
    if (doc.date !== existing.issueDate || doc.account.id !== existing.accountId || c2(doc.money.payable) !== roundMoney(existing.tryPayable)) return false;
    const key = line => JSON.stringify([line.originLineId || line.itemId || "", Number(line.qty) || 0, Number(line.unitPrice) || 0, Number(line.discountRate) || 0, Number(line.vatRate) || 0]);
    const next = doc.computed.lines.map((line, index) => key({ ...line, originLineId: doc.lines[index].originLineId, itemId: doc.lines[index].itemId }));
    if (JSON.stringify(before.map(key).sort()) !== JSON.stringify(next.sort())) return false;
    const sum = rows => rows.reduce((total, row) => total + (Number(row.amount) || 0), 0);
    return Math.abs(sum(oldCash) - sum(payment.cash)) < 0.005;
  }
  // Kaydedilmiş belgeyi düzenleme: tek işlemde eski etkiler (stok, cari, Kasa, taksit, çek/senet) geri alınır, yenileri
  // yazılır; numara, seri, ETTN ve ilk kayıt bilgisi korunur. Kasa ve stok yalnız SON durumda denetlenir (ara durum yok).
  function editInvoice(user, id, body) {
    const existing = invoiceRow(id);
    if (existing.status !== "issued") throw new HttpError(409, "Yalnız kaydedilmiş belge bu yolla düzenlenir; taslak için Düzenle ve Kaydet.", { code: "invoice-not-issued" });
    const activeReturns = store.get("SELECT COUNT(*) AS n FROM invoices WHERE original_id = ? AND status = 'issued'", existing.id).n;
    const block = modifyBlock(existing, activeReturns);
    if (block) throw new HttpError(409, block, { code: "invoice-locked" });
    // v2.0.23 (gözden geçirme): taksitsiz faturaya kendi ödeme satırları dışında ödeme sayılmışsa (cari kartından, mahsup,
    // Mevcut Borç kartı) ya da borcu bir Mevcut Borç kartınca taksitlendirilmişse sonradan taksitlendirme o ödemeyi açıkta
    // bırakıyordu (kart faturanın tamamı oluyor, ödeme hiçbir yere sayılmıyordu). Kalan için doğru yol cari kartındaki kart.
    // 2.5.8: tamamı avansla kapanmış taksitli fatura (kartı yok) taksitsiz sayılmaz.
    if (!existing.planId && text(body?.payment?.rest) === "installments" && parseJson(existing.paymentJson, {}).mode !== "installments") {
      const state = paymentStates([existing]).get(existing.id);
      const own = ownPaymentLines(existing.id);
      // 2.4.4 UX18: Kapatılacak Fatura ile bağlanmış evrak varken reddedilir (karşılıksız evrak kapatanlarda yoktur).
      const foreign = roundMoney((state?.closers || []).filter(item => !own.has(item.id)).reduce((sum, item) => sum + (Number(item.amount) || 0), 0));
      const bonded = bondedCheques(existing.id);
      if (bonded) throw new HttpError(409, `Bu faturaya Kapatılacak Fatura olarak bağlanmış ${bonded} çek/senet var; sonradan taksitlendirilirse fatura ile kart ayrışır. Faturayı taksitlendirmeden kaydedin; kalanı için cari kartında + Taksit Planı → Borcun Kaynağı: Carinin Mevcut Borcu.`, { code: "invoice-paid-elsewhere" });
      if (foreign > 0.004 || (Number(state?.covered) || 0) > 0.004) {
        throw new HttpError(409, `${foreign > 0.004 ? `Bu faturaya kendi ödemesi dışında ${tl(foreign)} ödeme sayılmış` : "Bu faturanın borcu bir taksit kartıyla taksitlendirilmiş"}; sonradan taksitlendirilirse fatura ile kart ayrışır. Faturayı taksitlendirmeden kaydedin; kalanı için cari kartında + Taksit Planı → Borcun Kaynağı: Carinin Mevcut Borcu.`, { code: "invoice-paid-elsewhere" });
      }
    }
    if (INVOICE_KINDS[existing.kind].return && text(body.originalId) && !sameReturnOriginal(text(body.originalId), existing)) fail400("İadenin asıl faturası düzenlemede değişmez; iptal edip yeni iade kaydedin.", "originalId", { code: "return-original-fixed" });
    const doc = documentInput({ ...body, kind: existing.kind }, { mode: "issue", existing });
    if (doc.kind !== existing.kind) fail400("Belgenin türü düzenlemede değişmez.", "kind");
    if (doc.account?.id && doc.account.id !== existing.accountId && INVOICE_KINDS[existing.kind].return) fail400("İadenin carisi asıl faturadan gelir; değiştirilmez.", "accountId");
    // 2.4.4 UX18: Kapatılacak Fatura bağı (cari kartından tahsilat/ödeme ya da çek/senet) carinin kendi faturasınadır; cari değişince bağ başka cariyi
    // gösterirdi (kapı invoice:offset reddeder, ama nedeni söylemeden). Bağlıyken cari değiştirilmez.
    if (doc.account?.id && doc.account.id !== existing.accountId) {
      const entries = store.get("SELECT COUNT(*) AS n FROM account_entries WHERE invoice_id = ?", existing.id).n;
      const bonded = bondedCheques(existing.id);
      if (entries || bonded) fail400(`Bu faturaya cari kartından Kapatılacak Fatura olarak bağlanmış ${[entries ? `${entries} tahsilat/ödeme` : "", bonded ? `${bonded} çek/senet` : ""].filter(Boolean).join(" ve ")} var; cari değiştirilemez. Önce o kayıtlarda Kapatılacak Fatura'yı Otomatik yapın ya da faturayı iptal edip doğru cariye yeniden kaydedin.`, "accountId", { code: "invoice-bonded" });
    }
    // 2.5.5 G10: mahsup edilmiş tutarın altına inen ya da carisi değişen fatura yazılmadan reddedilir (önceden yalnız genel denetim, nedeni söylemeden).
    const offset = roundMoney(store.get("SELECT COALESCE(SUM(amount), 0) AS n FROM invoice_offsets WHERE invoice_id = ? OR (counter_type = 'invoice' AND counter_id = ?)", existing.id, existing.id).n);
    if (offset > 0.004) {
      const why = doc.account?.id && doc.account.id !== existing.accountId ? "carisi değiştirilemez" : offset > c2(doc.money.payable) + 0.004 ? `tutarı ${tl(c2(doc.money.payable))}'ye düşürülemez` : "";
      if (why) throw new HttpError(409, `Bu faturanın ${tl(offset)}'si mahsup edilmiş; ${why}. Önce fatura kartındaki Bu Faturayı Kapatanlar'da mahsubu Kaldır ile kaldırın, sonra faturayı düzeltin.`, { code: "invoice-offset" });
    }
    // 2.4.4 (UX15): kural tek yerde (editChronologyProblem); formun ön hesabı (calc) aynı fonksiyonla onaydan önce söyler.
    const chronology = editChronologyProblem(existing, doc);
    if (chronology) fail400(chronology, "issueDate", { code: "chronology" });
    const force = forceOf(body);
    const before = linesOf(existing.id);
    const beforePrices = stock()?.invoiceStock?.pricesOf(existing.id) || [];
    const rebought = reboughtItems(store, existing.id, beforePrices, doc.date);
    const settled = doc.date === existing.issueDate ? [] : settledPrices(store, beforePrices.map(row => row.itemId));
    const oldCash = store.all("SELECT kind, amount, method, date, event_id AS eventId, fin_ref AS finRef, created_by AS createdBy FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out') ORDER BY rowid", existing.id);
    // Aşama 7 (plan §3.8): eski peşin satırların satır anahtarı (lineKey) payment_json'daki sırayla (satırlar o sırayla yazıldı); anahtarsız eski
    // faturada i0, i1… (ekran da öyle gönderir). Hesap (fin_ref) satırın kendisinden: Banka'dan "Bu Hesaba Ata" sonradan bağlamış olabilir.
    const oldPay = (parseJson(existing.paymentJson, {}).cash || []).filter(item => Number(item?.amount) > 0);
    const oldLines = oldCash.map((row, index) => ({ ...row, lineKey: LINE_KEY.test(String(oldPay[index]?.lineKey || "")) ? oldPay[index].lineKey : `i${index}` }));
    const previousLines = new Map(oldLines.map(row => [row.lineKey, { method: row.method || "cash", amount: row.amount, date: row.date, finRef: row.finRef || "" }]));
    // Gözden geçirme D2 (Aşama 2): özeti (yön, tutar, yol, hesap, tarih) aynı kalan peşin satır eski işlem başlığını (İşlem No) korur; yalnız Not ya
    // da kalem düzeltmesi peşini yeni numarayla yeniden açmaz (plan §3.8). Önce aynı satır anahtarlı satır, yoksa aynı özetli satır sırayla eşlenir.
    const cashKey = row => `${row.kind}|${Math.round((Number(row.amount) || 0) * 100)}|${row.method || "cash"}|${row.finRef || ""}`;
    const keepEvents = sameRows(oldLines.filter(row => row.eventId), row => `${cashKey(row)}|${row.date}`);
    // 2.5.5: "parayı kim aldı" — değişmeyen peşin satır ilk alanda kalır, eklenen ya da tutarı / yolu / hesabı değişen satır düzenleyenindir (Kasa Hareketleri'nin kullanıcı sütunu). Mal
    // satırı da öyle (Stok Hareketleri). Faturanın yalnız tarihi ya da carisi değişince alan kişi değişmez.
    const keepers = {
      cash: sameRows(oldLines, cashKey),
      goods: sameRows(store.all("SELECT item_id AS itemId, kind, qty, created_by AS createdBy FROM stock_moves WHERE invoice_id = ? ORDER BY rowid", existing.id), row => `${row.itemId}|${row.kind}|${Math.round(row.qty * 1000)}`),
    };
    // K7 (Aşama 7): eski ve yeni hesapların bakiyesi düzenlemeden önce yakalanır. Yeni hesap ödeme bölümünden (paymentInput işlemin içinde, eski
    // etkiler geri alındıktan sonra) gelir; ön yakalama gövdedeki hesapları ve tek uygun hesabı (kendiliğinden seçim) kapsar.
    const askedRefs = (Array.isArray(body?.payment?.cash) ? body.payment.cash : []).map(item => text(item?.bankAccountId)).filter(Boolean);
    const single = banking.eligible();
    // K2: alış tarafında tek kurumsal kart da kendiliğinden seçilir (kart limiti K7'de).
    const singleCard = INVOICE_KINDS[existing.kind]?.side === "purchase" ? banking.eligible("card") : [];
    const k7 = banking.negative([...oldLines.map(row => row.finRef), ...askedRefs, ...(single.length === 1 ? single : []), ...(singleCard.length === 1 ? singleCard : [])], existing.issueDate < doc.date ? existing.issueDate : doc.date, force.negative === true);
    const touched = { accounts: new Set([existing.accountId]), items: new Set(), cash: false, cheques: { accountIds: [], chequeIds: [] }, plans: new Set() };
    const stockBefore = new Map();
    for (const itemId of new Set(before.filter(line => line.itemId && line.goods).map(line => line.itemId))) {
      try {
        stockBefore.set(itemId, stock().invoiceStock.available(itemId));
      } catch {
        // silinmiş ürün: denetlenmez
      }
    }
    // v2.1.0 (bank.post op 'update'): eski peşin satırların işlem başlıkları iptal olur, yenileri açılır (tek işlemde).
    const result = bank.post({ user, module: "invoice", op: "update", prev: existing, similarOk: force.similar === true, guard: k7.guard, write: () => {
      k7.capture();
      period?.assertOpen(existing.issueDate, "Bu fatura");
      // v2.0.24: eski iadenin küçülttüğü kartlar önce geri büyür; yeni iade kaydedilirken yeniden hesaplanır.
      // (İade Düzenle'sinde kartların geri büyümesi eski etkiler geri alındıktan SONRA — undoReturnCuts, aşağıda.)
      // 2.5.0 İzleyen küçük tur — S234-c (S234 = A + karar (4); tasarım §19.5): taksitsiz satış faturasının Düzenle'si onu içine almış Mevcut Borç kartlarını iade gibi küçültür — kart payları
      // Düzenle'den ÖNCE okunur (kapama defteri), yeni etkilerden sonra fark kadar karar (4) ile küçülür. Küçülebilecek kart yoksa okunmaz (ders 47).
      // Yalnız AZALTMADA (tutar düştü ya da cari değişti — borç bu cariden çıktı): Düzenle'de eklenen peşin ödeme kartı küçültmez (ödemedir, iade değil); tutarı düşmeyen Düzenle kapsam okumaz (ders 47).
      const decrease = doc.account?.id && doc.account.id !== existing.accountId ? Number(existing.tryPayable) || 0 : roundMoney((Number(existing.tryPayable) || 0) - c2(doc.money.payable));
      const coversNow = () => ({ pre: coverState(existing.id), shares: plans().invoiceShares(existing.accountId, existing.id, user), was: plans().coverBefore(user, existing.accountId) });
      const covers = (existing.kind === "sale" || existing.kind === "smm") && !existing.planId && decrease > 0.005 && plans()?.hasShrinkableCover?.(existing.accountId) ? coversNow() : null;
      // 2.5.1 M2 tur 2 — S-DKM2-2 = A: satıştan iadenin Düzenle'si (iade büyüdü) cariyi Değersiz Alacak satırı varken eksiye götürüyorsa 409; öncesi Düzenle'den önceki bakiye.
      // 2.5.1 M2 tur 3 — S-M2T2-2 = A ("iade gibi reddedilsin (S241 = A ile tutarlı)"): borç yönlü belgenin (satış faturası, SMM, alıştan iade) Düzenle'si TUTARI düşürüyorsa ya da cari değişiyorsa
      // (borç bu cariden çıkar) aynı denetim — eski cari için. Tutarı düşmeyen Düzenle denetlenmez: aynı Düzenle'de eklenen peşin tahsilat bir tahsilattır (sıradan tahsilat da reddedilmez).
      // Kural ve ileti lib/bank/doubtful.mjs writeOffBalanceGuard. Hiçbir şey yazılmadan ÖNCE çağrılır (öncesi Düzenle'den önceki bakiye).
      const writeOffGuard = existing.kind === "sale_return"
        ? writeOffGuardOf(existing.accountId, doc.original?.id, "return")
        : INVOICE_KINDS[existing.kind]?.party === "debt" && decrease > 0.005
          ? writeOffGuardOf(existing.accountId, existing.id, "edit")
          // 2.5.1 M2 tur 5 — SK-64 = A (28.11 06:13 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI, 20:26 yetkisi; AYNEN: "… Alacak Yaz tutarının artırılması cariyi eksiye götürüyorsa … reddedilsin …
          // Öneri A: Değersiz'li caride eksiye götüren her kayıt değişikliği tek kural."): alacak yönlü belgenin (Alış Faturası) Düzenle'si AYNI caride tutarı ARTIRIYORSA aynı denetim (S-M2T2-2'nin
          // ayna yolu — Satıştan İade yukarıda). Cari değişimi eski cariden alacağı çıkarır (yükseltir) — denetlenmez.
          // 2.5.1 M2 tur 6 — BAŞ MİMAR KARARI 28.11 11:55 UTC (1) (dar kontrol DK-M2T5 ORTA-1; SK-64 = A'nın eksik uygulanması): cari DEĞİŞMİYORSA denetim tutar koşulsuz kurulur —
          // peşin ödeme cari kartında bir Ödeme satırıdır; tutar aynı kalıp peşin düşürülür / kaldırılırsa (ya da tutar düşerken peşin daha çok düşerse) bakiye düşer. Denetim yalnız
          // 'bakiye düştü ve eksi' iken reddeder: net 0, tutar artışı ya da eksiye düşmeyen azaltma kabul. Hizmet ve Gider Alışı ile Stoğa Mal Alışı aynı tür (purchase).
          : existing.kind === "purchase" && !(doc.account?.id && doc.account.id !== existing.accountId)
            ? writeOffBalanceGuard(store, existing.accountId, { action: "edit", kind: "purchase" })
            : null;
      const discounts = plans()?.discountGuard?.(existing.accountId, user, { debtIds: [existing.id] });
      if (doc.date > existing.issueDate) plans()?.assertDiscountDay?.(existing.planId || plans().lastDiscountedCard?.(existing.id) || "", doc.date);
      // BULGU-2 (§19.6): faturanın KENDİ kartı açık, tahsilatsız ve yeni ödeme planı kayıtlıyla aynıysa kart kaldırılıp yeniden kurulmaz (writeIssued karar verir).
      const keepPlan = ownPlanToKeep(existing);
      const oldCard = existing.planId ? store.get("SELECT ref_no AS refNo, name, note, phone, group_id AS groupId, subgroup_id AS subgroupId, case_key AS caseKey, case_source AS caseSource, case_title AS caseTitle FROM plans WHERE id = ? AND invoice_id = ? AND deleted_at IS NULL", existing.planId, existing.id) : null;
      const keepCheques = new Map(ownCheques(existing.id).map(item => [item.id, item]));
      // Her çek KENDİ ilk yazıldığı anı ve yazanı taşır; formda yeni eklenen çek şimdi ve düzenleyenin adıyla yazılır (writeIssued). Yeni çek faturanın eski anını alırsa, arada açılmış Mevcut Borç
      // kartından önce verilmiş sayılır ve kartın Tahsil Edilen'ine girmez. Kimliksiz gelen satır tür, no ve tutarla, yalnız formda kimliğiyle DURMAYAN eski evrakla eşlenir (aşağıda).
      for (const item of keepCheques.values()) item.place = store.get("SELECT created_at AS at, created_by AS by FROM account_entries WHERE source = 'cheque' AND source_id = ? ORDER BY created_at, rowid LIMIT 1", item.id) || null;
      // 2.5.5 S-255-12 = A ("Ödeme ilk faturada kalsın."): satırlar silinip yeniden yazılır; düzenlemeden ÖNCE durdukları yeri korusunlar diye ilk satırın anı ve yazanı taşınır. Faturanın kesim
      // anı (issued_at) kullanılmaz: önceki sürümde düzenlenip sırası kaymış fatura kendiliğinden yer değiştirmesin. Cari değiştiyse cari satırları yeni caride sona yazılır, stok yerinde kalır.
      const oldEndorsed = new Set(store.all("SELECT cheque_id AS id FROM cheque_events WHERE invoice_id = ? AND kind = 'endorse'", existing.id).map(item => item.id));
      const firstMove = store.get("SELECT created_at AS at, created_by AS by FROM account_entries WHERE source = 'invoice' AND source_id = ? ORDER BY created_at, rowid LIMIT 1", existing.id) || null;
      // Cari önceki düzenlemede değiştiyse cari satırı sondadır; stok satırı kendi yerinden okunur (2.5.8 T2-41).
      const firstStock = store.get("SELECT created_at AS at, created_by AS by FROM stock_moves WHERE invoice_id = ? ORDER BY created_at, rowid LIMIT 1", existing.id) || firstMove;
      // S-258-77: faturadan sonra iade yazılmışsa azalışın karttaki payı o iadeler yokken ölçülür; kart önce azalış kadar, sonra iadelerle küçülür.
      const coversPast = covers ? returnRecut()?.withoutLater(user, { accountId: existing.accountId, since: firstMove?.at || "" }, coversNow) : null;
      const first = doc.account.id === existing.accountId ? firstMove : null;
      const moves = () => JSON.stringify(store.all("SELECT account_id AS a, kind AS k, date AS d, SUM(amount) AS n FROM account_entries WHERE (source = 'invoice' AND source_id = ?1) OR (source = 'cheque' AND source_id IN (SELECT id FROM cheques WHERE invoice_id = ?1 AND deleted_at IS NULL)) GROUP BY account_id, kind, date ORDER BY account_id, kind, date", existing.id));
      const movesWere = moves();
      reverseEffects(user, existing, touched, { force, edit: true, keepPlanId: keepPlan?.id || "" });
      const payment = paymentInput(body, doc, user, { previous: previousLines, keepCheques, existing, at: first?.at || "" });
      const kept = new Set(payment.cheques.map(item => item.id).filter(Boolean));
      keepers.cheque = sameRows([...keepCheques.values()].filter(item => !kept.has(item.id)), row => `${row.instrument}|${toCents(row.amount)}|${row.serialNo || ""}`);
      // 2.5.5 G7 (S-255-11 = A: "Miktar, fiyat, tarih ve müşteri aynıysa taksitlere dokunulmasın."): iadenin borcu düşüren hiçbir şeyi değişmediyse kartlar ne geri büyür ne yeniden kesilir;
      // iadenin kesim kaydı olduğu gibi taşınır (writeIssued). Ölçü bir kez burada — eski kalemler writeIssued'da silinir.
      const sameReturn = isSameReturn(existing, before, oldCash, doc, payment);
      // 2.5.0 İzleyen tur 2 — İş 4 (S238 = A'nın komşusu, ders 10; tasarım §20.4): iade Düzenle'si iptalle AYNI yardımcıdan — kapsayan kartlar VE faturanın kendi kartı eski iadenin kestiği
      // taksitlere geri büyür; yeni iade yazılınca (writeIssued → retarget) karar (4) ile yeniden kesilir, kesim kaydı tam yazılır. Kendi kartın kaydı yoksa (eski iade) bugünkü gibi: yeni
      // iadenin farkı son taksite (retarget → ownCard).
      const recut = existing.kind === "sale_return" && (existing.originalId || doc.original?.archived) && !sameReturn;
      if (recut) undoReturnCuts(user, existing, touched, `İade düzenlendi ${existing.number}`, { ownWithoutRecord: false });
      const pre = recut ? originalStateOf(doc.original, existing.accountId) : null;
      const written = writeIssued(user, doc, payment, { id: existing.id, force, edit: { ...existing, rebought, stockBefore }, pre, keepEvents, keepers, keepPlan, oldCard, keepCheques, sameReturn, first, firstStock, oldEndorsed });
      // S-258-68 = A: düzeltilen iade baştan bu hâliyle yazılmış gibidir; ondan sonraki iadeler kartı yeniden keser.
      if (recut && firstMove) for (const planId of returnRecut()?.recutLater(user, { accountId: existing.accountId, since: firstMove.at, include: first ? existing.id : "", note: `İade düzenlendi ${existing.number}`, grown: touched.grown }).cards || []) touched.plans.add(planId);
      // 2.5.0 İzleyen tur 2 — S241 = A (tasarım §20.1): Düzenle azalışlarının kaydı (payment_json.editCuts; kuyruk ve kapama defteri her kaydı faturaya gelen iade gibi okur — lib/cover-scope.mjs
      // withEditCuts). writeIssued ödeme alanını formdan yeniden yazar: önceki kayıtlar taşınır (artışta en yeniden geriye azalır — artan tutar kartı büyütmez, faturanın vadesiyle ayrı
      // açık durur: S242 = A); cari değişince ya da fatura taksitliye dönünce kayıtlar düşer (BİLİNEN SINIR §20.1). Yeni azalış kaydı kart payının azalışı ölçüldükten SONRA eklenir
      // (ölçüm önceki kayıtlarla — iade kaydının ölçümüyle aynı sıra).
      const keepCuts = editCutsFor(existing, doc, decrease);
      const shrink = past => {
        const { pre: coverPre, shares, was } = (past ? coversPast.value : covers) || {};
        if (coverPre && (Object.keys(coverPre.coveredBy).length || shares.size)) {
          const cut = shrinkCoversByEdit(user, coverPre, touched, `Fatura düzenlendi ${existing.number}`, decrease, shares, was);
          if (keepCuts && (Object.keys(cut.cuts).length || keepCuts.length)) putEditCuts(existing.id, [...keepCuts, { at: now(), date: today(), amount: roundMoney(decrease), ...cut }]);
        } else if (keepCuts?.length && decrease > 0.005) putEditCuts(existing.id, [...keepCuts, { at: now(), date: today(), amount: roundMoney(decrease), cuts: {}, items: {} }]);
      };
      if (!coversPast) shrink(false);
      // Son durum denetimi — stok: düzenleme bir ürünü eksiye düşürdüyse (ya da eksiyi büyüttüyse) sorulur.
      if (!force.stock) {
        for (const [itemId, was] of stockBefore) {
          const left = stock().invoiceStock.available(itemId);
          if (left < -1e-9 && left < was - 1e-9) {
            const item = stock().invoiceStock.itemFor(itemId);
            throw new HttpError(409, `“${item.name}” bu düzenlemeyle stokta ${String(Math.round(left * 1000) / 1000).replace(".", ",")} ${item.unit} kalır (eksi). Kayıttan sonra stok: ${String(Math.round(left * 1000) / 1000).replace(".", ",")} ${item.unit} olacak.`, { code: "stock-negative", itemId, itemName: item.name, available: left, after: left });
          }
        }
      }
      // Kasa: yöntem başına net giriş azaldıysa (peşin tahsilat küçüldü / ödeme büyüdü) eksiye düşme denetimi.
      const signed = rows => rows.reduce((map, row) => map.set(row.method || "cash", (map.get(row.method || "cash") || 0) + (row.kind === "in" ? row.amount : -row.amount)), new Map());
      const was = signed(oldCash);
      const now2 = signed(store.all("SELECT kind, amount, method FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out')", existing.id));
      for (const method of new Set([...was.keys(), ...now2.keys()])) {
        const delta = Math.round(((now2.get(method) || 0) - (was.get(method) || 0)) * 100) / 100;
        // Bakiye burada zaten SON durumdadır (eski etki çıktı, yenisi girdi): kuruşun altında bir tutarla "son bakiye eksi
        // mi" sorulur; farkı yeniden düşmek çift sayım olurdu.
        if (delta < -0.004) cash?.guardOut?.(0.001, doc.date, force.cash === true, method);
      }
      const after = linesOf(existing.id);
      // 2.5.7: belgeden çıkan, bedelsize dönen ya da fiyatı değişen kalemin eski fiyatı kartta kalmışsa kart yenilenir. İzde ürünün kendisi de durur (kalemin adı değişebilir).
      const afterPrices = new Map((stock()?.invoiceStock?.pricesOf(existing.id) || []).map(row => [row.itemId, row.price]));
      const fallen = beforePrices.filter(row => !afterPrices.has(row.itemId) || !samePrice(afterPrices.get(row.itemId), row.price)).map(row => ({ ...row, id: existing.id, at: existing.issuedAt, ...(afterPrices.has(row.itemId) ? { next: afterPrices.get(row.itemId) } : {}) }));
      const added = [...afterPrices.keys()].filter(itemId => !before.some(line => line.itemId === itemId));
      audit(user, "invoice.edited", existing.id, {
        number: existing.number,
        kind: existing.kind,
        before: { accountId: existing.accountId, date: existing.issueDate, payable: existing.tryPayable, lines: before.map(line => ({ name: line.name, qty: line.qty, unitPrice: line.unitPrice, vatRate: line.vatRate })) },
        after: { accountId: doc.account.id, date: doc.date, payable: c2(doc.money.payable), lines: after.map(line => ({ name: line.name, qty: line.qty, unitPrice: line.unitPrice, vatRate: line.vatRate })) },
        ...(fallen.length || added.length ? { stockPrices: { fallen, added } } : {}),
      });
      if (fallen.length || settled.length) stock().invoiceStock.refreshPrices([...fallen, ...settled], { traced: true });
      writeOffGuard?.check();
      // Peşini artan faturada da (S-258-101): taksitlere ya da açığa kalan, indirimin altına inmez.
      if (decrease > 0.005 || splitOf(parseJson(existing.paymentJson, {})) - splitOf(payment) > 0.005) discounts?.check("Fatura düzenlenemez", { debt: doc.account.id === existing.accountId ? splitOf(payment) : undefined });
      // S-258-77, 91: tutarı, günü, peşini ya da carisi değişen eski faturadan sonra yazılmış iadeler ve indirimler yeniden paylaştırılır (düzeltilen iadede yukarıda paylaştırıldı). Yalnız büyüyen satış
      // kartı büyütmez (S242 = A): iadenin taksitten düştüğü pay yerinde kalır, artan kısım faturanın vadesiyle durur.
      const grewOnly = decrease < -0.005 && ["sale", "smm"].includes(existing.kind) && doc.account.id === existing.accountId && doc.date === existing.issueDate;
      if (!recut && !grewOnly && firstMove && moves() !== movesWere) for (const id of new Set([existing.accountId, doc.account.id])) for (const planId of returnRecut()?.settleAfter(user, id, firstMove.at, `Fatura düzenlendi ${existing.number}`, "", id === existing.accountId && coversPast ? shrink : null) || []) touched.plans.add(planId);
      return written;
    } });
    k7.prime(result);
    publishAll(user, touched, result.id);
    return result;
  }
  // v2.0.17: iade belgesinde kart/banka iadesi "POS İadesi" / "Kredi Kartı İadesi" (müşteriye karta iade; Kredi Kartı değil).
  const refundMethodLabel = (kind, entry) => {
    if (entry.method === "card" && kind === "sale_return" && entry.kind === "out") return "POS İadesi";
    if (entry.method === "card" && kind === "purchase_return" && entry.kind === "in") return "Kredi Kartı İadesi";
    return methodLabel(entry.method, entry.kind);
  };
  // excludeReturnId: bir iade belgesi düzenlenirken asıl faturanın "iade edilebilir kalanı" o iadenin kendi miktarı hariç
  // hesaplanır (yoksa kendi miktarı kadar eksik görünür, artırma yapılamazdı).
  // Aşama 7: peşin satırın hesabı satırın kendisinden (Banka'dan "Bu Hesaba Ata" sonradan bağlamış olabilir); satırlar payment_json sırasıyla yazıldı.
  // 2.5.4: çek / senet satırları da evrakın bugünkü hâlinden (vade, no, banka, keşideci ve hesap çek kartından düzeltilebilir) — payment_json'daki ilk değerler gelince Kaydet o düzeltmeleri
  // geri alıyor, keşideciyi siliyordu. Keşideci carinin kendisiyse boş gelir (kutuda "Boşsa cari").
  const paymentView = (row, payments) => {
    const written = parseJson(row.paymentJson, {});
    // Taslakta ciro edilecek evrakın yalnız kimliği yazılıdır: toplamı evraklardan (kartın Vade'si tamamı ödenen taslakta belge günüdür).
    if (row.status === "draft" && Array.isArray(written.endorse) && written.endorse.length) return { ...written, endorseTotal: Number(store.get("SELECT SUM(amount) AS n FROM cheques WHERE deleted_at IS NULL AND id IN (SELECT value FROM json_each(?))", JSON.stringify(written.endorse))?.n) || 0 };
    if (row.status !== "issued" || !Array.isArray(written.cash)) return written;
    const own = ownCheques(row.id);
    const partyName = parseJson(row.partyJson, {}).name || "";
    const payment = own.length && own.length === (written.cheques || []).length
      ? { ...written, cheques: own.map(item => ({ id: item.id, instrument: item.instrument, amount: item.amount, dueDate: item.dueDate, serialNo: item.serialNo, bank: item.instrument === "cheque" && item.bankAccountId ? "" : item.bank, drawer: item.drawer === partyName ? "" : item.drawer, bankAccountId: item.bankAccountId })) }
      : written;
    const cash = payment.cash.filter(item => Number(item?.amount) > 0);
    if (cash.length !== payments.length) return payment;
    return { ...payment, cash: cash.map((item, index) => ({ ...item, bankAccountId: payments[index].finRef || "", ...posLineOf(payments[index]) })) };
  };
  const ownCheques = invoiceId => cheques()?.invoiceCheques?.ownFor?.(invoiceId) || [];
  // 2.2.0 (İz 3.2): POS'lu peşin satırın POS bilgisi (Düzenle formu dolu açılsın): POS, POS Taksit Sayısı, Provizyon No, kartın son 4 hanesi ve
  // POS İadesinde asıl POS işlemi — satırın etkin POS kaydından (pos_sales; payment_json bunları taşımaz).
  function posLineOf(entry) {
    if (!entry?.eventId || entry.method !== "card" || !entry.finRef) return {};
    let sale = null;
    try {
      sale = store.get("SELECT pos_id AS posId, installments, auth_code AS authCode, card_last4 AS cardLast4, origin_id AS originId, src FROM pos_sales WHERE event_id = ? AND status = 'active' AND src <> 'cancel' ORDER BY created_at DESC LIMIT 1", entry.eventId);
    } catch {
      return {}; // POS tabloları yoksa (göç öncesi veri)
    }
    if (!sale || sale.posId !== entry.finRef) return {};
    return { posId: sale.posId, posInstallments: Number(sale.installments) || 1, authCode: sale.authCode || "", cardLast4: sale.cardLast4 || "", ...(sale.originId ? { posRefundOf: sale.originId } : {}), ...(sale.src === "sourceless" ? { posSourceless: true } : {}) };
  }
  // S230 = A: faturayı içine almış Mevcut Borç kartları (kalan payı olanlar) — adı ve kart numarasıyla; tek sorgu (yalnız fatura kartı).
  function inPlansOf(row, state) {
    if (!shownState(row, state)?.inPlan) return [];
    const shares = Object.entries(state.coveredBy || {}).map(([planId, value]) => [planId, roundMoney(Number(value) - (Number(state.notedBy?.[planId]) || 0))]).filter(([, value]) => value > 0.005);
    if (!shares.length) return [];
    const names = new Map(store.all("SELECT id, name, ref_no AS refNo FROM plans WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(shares.map(([id]) => id))).map(plan => [plan.id, plan]));
    return shares.map(([planId, amount]) => ({ planId, name: names.get(planId)?.name || "Taksit Kartı", refNo: names.get(planId)?.refNo || "", amount: roundMoney(Number(amount)) }));
  }
  // 2.5.2 KTA-IADE (b): devredilmiş yılın faturası — SALT OKUNUR görünüm (iade penceresi bunu okur: kalemler + iade edilebilir miktar). Hiçbir eylem düğmesi açılmaz; belgenin
  // kendisi arşiv yılındadır.
  function archivedDetail(id, user, { excludeReturnId = "" } = {}) {
    const token = parseArchiveInvoiceId(id);
    const original = archivedOriginal(token.year, token.id);
    if (!original) throw returnOriginalMissing(token.id, token.year);
    const lines = original.archived.lines;
    const returned = returnedQty(lines.map(line => line.id), excludeReturnId);
    for (const [lineId, qty] of original.archived.returned) returned.set(lineId, (returned.get(lineId) || 0) + qty);
    const returnable = lines.map(line => ({ id: line.id, left: Math.max(0, Math.round((line.qty - (returned.get(line.id) || 0)) * 1000) / 1000) }));
    const kind = INVOICE_KINDS[original.kind];
    const can = canUser(user, "invoices.manage") && original.status === "issued" && !kind?.return && original.kind !== "smm" && returnable.some(item => item.left > 0);
    return {
      id: original.archived.token,
      archiveYear: original.archived.year,
      readOnly: true,
      kind: original.kind,
      kindLabel: label(original),
      status: original.status,
      number: original.number,
      displayNo: displayNo(original),
      issueDate: original.issueDate,
      accountId: original.accountId,
      accountName: parseJson(original.partyJson, {}).name || original.accountName,
      currency: original.currency,
      rate: original.rate,
      pricesIncludeVat: Boolean(original.pricesIncludeVat),
      discountRate: original.discountRate,
      stoppageRate: original.stoppageRate,
      netTotal: original.netTotal,
      vatTotal: original.vatTotal,
      payableTotal: original.payableTotal,
      tryPayable: original.tryPayable,
      lines: lines.map(line => ({ ...line, goods: Boolean(line.goods), returned: returned.get(line.id) || 0 })),
      returnable,
      canReturn: can,
      returnBlock: returnable.some(item => item.left > 0) ? "" : "İade edilebilecek kalem kalmadı; faturanın tamamı iade edildi.",
      canManage: false, canEdit: false, canModify: false, canIssue: false, canDelete: false, canCancel: false, canSend: false, canRepeat: false,
    };
  }
  // 2.5.5 G1 (S-255-17 = A): tahsilat kutusu faturanın açığıyla dolar; müşterinin borcu bundan küçükse (Alacak Yaz, açık alış) form borcu ve Mahsup Et ile düşülebilecek tutarı söyler.
  // Yalnız ekrana tek kart döndüren yanıtlarda (detail payHint seçeneği): cari defteri okunur. balance: cari kartının bakiyesi; offset: mahsup edilebilecek tutar.
  function payHintOf(row, open, user) {
    if (row.status !== "issued" || !["sale", "smm"].includes(row.kind) || row.planId || !(open > 0.004) || !row.accountId || !canUser(user, "accounts.view")) return null;
    const balance = ledgerBalanceMinor(store, row.accountId) / 100;
    if (balance >= open - 0.004) return null;
    const { invoices, entries } = offsetCandidates(row, user);
    const room = invoices.reduce((sum, item) => sum + item.shownOpen, 0) + entries.reduce((sum, item) => sum + item.left, 0);
    const offset = roundMoney(Math.min(open - Math.max(balance, 0), room));
    if (offset <= 0.004) return null;
    return { balance, offset: canUser(user, "invoices.manage") ? offset : 0 };
  }
  const draftEndorseOf = row => {
    const chosen = parseJson(row.paymentJson, {}).endorse;
    return Array.isArray(chosen) && chosen.length && cheques()?.invoiceCheques ? cheques().invoiceCheques.portfolio().filter(item => chosen.includes(item.id)) : [];
  };
  // Taksit Kartlarını Görme yetkisi olmayana kartın adı, tutarı, taksit vadeleri ve iadenin karttan kestiği taksitler gitmez; belgenin kendi Kalan'ı ve durumu kalır. Ödeme planı yalnız Düzenle'de
  // geri gönderebilene gider (yoksa form kendi varsayılanıyla kartı yeniden böler). handSet: elle verilen vade yerine belge günü; tarih ileri alınınca uyarı yine çıkar.
  const PAY_FIELDS = ["cash", "cheques", "endorse", "endorseTotal", "mode", "rest", "dueDate"];
  // Faturanın Mevcut Borç kartındaki payı kartın tutarıdır; yanıtta yalnız kartta olduğu kalır.
  const withoutShare = ({ ownOpen, ownPayState, inPlan, ...row }) => (inPlan > 0.005 ? { ...row, inCard: true } : row);
  function withoutCard(view, user) {
    const fields = canUser(user, "invoices.manage") && canUser(user, "plans.manage") ? [...PAY_FIELDS, "installments"] : PAY_FIELDS;
    return {
      ...withoutShare(view),
      plan: view.plan ? { status: view.plan.status, ...(view.plan.handSet ? { handSet: view.issueDate } : {}) } : null,
      inPlans: [],
      closers: view.closers.map(item => (String(item.id || "").startsWith("plan:") ? { ...item, note: "" } : item)),
      ...(view.draftEndorse ? { draftEndorse: view.draftEndorse.map(cheque => ({ ...cheque, planName: "" })) } : {}),
      payment: Object.fromEntries(Object.entries(view.payment).filter(([key]) => fields.includes(key))),
      plansHidden: true,
    };
  }
  const detail = (id, user, options) => (seesPlans(user) ? fullDetail(id, user, options) : withoutCard(fullDetail(id, user, options), user));
  function fullDetail(id, user, { excludeReturnId = "", payHint = false } = {}) {
    const row = invoiceRow(id);
    const lines = linesOf(row.id);
    const returned = returnedQty(lines.map(line => line.id), excludeReturnId);
    const state = row.status === "issued" ? paymentStates([row]).get(row.id) : null;
    const returns = store.all("SELECT id, number, issue_date AS issueDate, status, try_payable AS tryPayable, kind FROM invoices WHERE original_id = ? ORDER BY issue_date, created_at", row.id);
    const linkedCheques = cheques()?.invoiceCheques ? cheques().invoiceCheques.forInvoice(row.id) : [];
    const plan = row.planId ? store.get("SELECT id, name, total, status, ref_no AS refNo FROM plans WHERE id = ? AND deleted_at IS NULL", row.planId) : null;
    const payments = store.all("SELECT id, kind, amount, date, method, fin_ref AS finRef, event_id AS eventId FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out') ORDER BY created_at, rowid", row.id).map(entry => ({ ...entry, methodLabel: refundMethodLabel(row.kind, entry) }));
    const manage = canUser(user, "invoices.manage");
    const kind = INVOICE_KINDS[row.kind];
    const activeReturns = returns.filter(item => item.status === "issued").length;
    // 2.5.8 (G24): taksitlerine elle dokunulmuş açık kartın en erken vadesi — Düzenle'de kart yeniden kurulacaksa onay penceresi elle verilenlerin silineceğini söyler.
    const handSet = plan?.status === "active" && manage && row.status === "issued" && !modifyBlock(row, activeReturns, plan) ? handSetItems(ownPlanToKeep(row))?.[0].dueDate : "";
    if (handSet) plan.handSet = handSet;
    const bankFee = row.status === "issued" ? bankFeeOf(row.id) : null;
    const cancelLimit = cancelWindowOf(row);
    const cancelRecheck = cancelRecheckOf(row, cancelLimit);
    const cancelLocked = manage && row.status === "issued" ? cancelLockText(row) : "";
    const cancelClosed = cancelLocked || (manage && row.status === "issued" ? cancelYearText(row) : "");
    const returnable = lines.map(line => ({ id: line.id, left: Math.max(0, Math.round((line.qty - (returned.get(line.id) || 0)) * 1000) / 1000) }));
    const shaped = shape(row, state);
    const fromOrder = orderLinks.viewOf(row, lines);
    // Satırdaki ürünün stok kartındaki bugünkü fiyatı ve KDV oranı: formda ürün değişince kendiliğinden gelmiş olan yeni ürününkiyle değişir, elle yazılan kalır (S-258-67, 83).
    const cards = new Map(store.all(`SELECT id, ${kind?.side === "purchase" ? "unit_price" : "sale_price"} AS price, vat_rate AS vat FROM stock_items WHERE id IN (SELECT item_id FROM invoice_lines WHERE invoice_id = ?)`, row.id).map(item => [item.id, { cardPrice: Number(item.price) || 0, cardVat: item.vat }]));
    // 2.5.2 KTA-IADE (b): asıl faturası devredilmiş yılda (arşivde) olan iade — kartta ve e-Belge'de (BillingReference) asıl belgenin numarası / tarihi arşiv başvurusundan.
    if (kind?.return && !row.originalNumber) {
      const ref = archiveRefOfReturn(row.id, row.originalId);
      if (ref) Object.assign(shaped, { originalId: archiveInvoiceToken(ref.year, ref.id), originalNumber: ref.no || "", originalDate: ref.date || "", originalArchiveYear: String(ref.year) });
    }
    const repeat = repeatOf(row.id);
    return {
      ...shaped,
      closers: numberedClosers(returnInstallmentClosers(row, shaped.closers), row.id),
      updatedAt: versionOfRow(row),
      party: parseJson(row.partyJson, {}),
      seller: parseJson(row.sellerJson, {}),
      pricesIncludeVat: Boolean(row.pricesIncludeVat),
      discountRate: row.discountRate,
      stoppageRate: row.stoppageRate,
      baseTotal: row.baseTotal,
      discountTotal: row.discountTotal,
      // v2.0.16: Ara Toplam ve İskonto KDV hariç (KDV dahil fiyatta da Ara Toplam − İskonto = Matrah).
      ...exclusiveTotals(lines, Boolean(row.pricesIncludeVat)),
      goodsNet: row.goodsNet,
      serviceNet: row.serviceNet,
      grossTotal: row.grossTotal,
      tryWithheld: row.tryWithheld,
      tryStoppage: row.tryStoppage,
      gl: parseJson(row.glJson, []),
      orderNo: row.orderNo,
      orderDate: row.orderDate,
      despatchNo: row.despatchNo,
      despatchDate: row.despatchDate,
      paperNo: row.paperNo,
      returnRef: row.returnRef || "",
      vatPeriod: row.vatPeriod || "",
      payment: paymentView(row, payments),
      eMessage: row.eMessage,
      eAt: row.eAt,
      eAdapter: row.eAdapter,
      cancelledAt: row.cancelledAt,
      cancelReason: row.cancelReason,
      // 2.5.5 S-MMI-1 = A: iptal pencerelerinin son cümlesi; gün iptalin yazacağı günle aynı işlevden.
      cancelEntryNotice: manage && row.status === "issued" ? `Ana Defter'de faturanın kaydı kalır; ${dayText(cancelDayOf(row))} tarihiyle ters kayıt yazılır.${vatOffsetCancelText(row)}` : "",
      amountInWords: amountInWords(row.payableTotal, row.currency),
      byRate: vatBreakdown(lines),
      ...(fromOrder ? { order: fromOrder.order } : {}),
      lines: lines.map(line => ({ ...line, ...(cards.get(line.itemId) || {}), ...(fromOrder?.links.has(line.id) ? { orderLineId: fromOrder.links.get(line.id) } : {}), goods: Boolean(line.goods), returned: returned.get(line.id) || 0, expenseLabel: EXPENSES[line.expenseCode]?.label || "" })),
      returnable,
      returns,
      cheques: linkedCheques.map(cheque => ({ id: cheque.id, direction: cheque.direction, instrument: cheque.instrument, instrumentLabel: cheque.instrumentLabel, serialNo: cheque.serialNo, bank: cheque.bank, amount: cheque.amount, dueDate: cheque.dueDate, status: cheque.status, statusLabel: cheque.statusLabel, endorsed: cheque.invoiceId !== row.id, accountId: cheque.accountId })),
      // 2.5.8: taslakta ciro için seçilmiş evraktan portföyde duranlar; taslağın formu işaretli açar.
      ...(row.status === "draft" ? { draftEndorse: draftEndorseOf(row) } : {}),
      plan,
      // S230 = A: "Taksit Kartında: <kart adı> · <tutar>" — kartın bu faturadan aldığı ve henüz ödenmemiş kısım, kart kart (fatura kartında karta bağlantı).
      inPlans: inPlansOf(row, state),
      payments,
      // 2.3.0 (İz 3.2): peşininde etkin POS satışı olan belge — İptal / Sil penceresi "POS İşlemi" seçimini (Müşteriye İade Edildi / Kayıt Hatası) yalnız bunlarda gösterir.
      posCash: posCashSet([row.id]).has(row.id),
      canManage: manage,
      canEdit: manage && row.status === "draft",
      // v2.0.16 (müşteri): kaydedilmiş belge düzenlenir (aynı numara; eski etkiler geri alınıp yenileri yazılır).
      canModify: manage && row.status === "issued" && !modifyBlock(row, activeReturns, plan),
      modifyBlock: row.status === "issued" ? modifyBlock(row, activeReturns, plan) : "",
      canIssue: manage && row.status === "draft",
      // v2.0.17 (müşteri): her belge silinebilir — taslak, kaydedilmiş (etkiler iptaldeki gibi geri alınır), iptal edilmiş.
      canDelete: manage && !deleteBlock(row, activeReturns, plan),
      deleteBlock: manage ? deleteBlock(row, activeReturns, plan) : "",
      canCancel: manage && row.status === "issued" && activeReturns === 0 && !bankFee && !uncertainSend(row) && (!cancelLimit?.late || cancelRecheck) && !cancelClosed,
      // 2.4.4 madde 23: iletilmiş e-Arşiv / e-SMM'nin son iptal günü (süre içindeyse kartta "Son İptal Günü"; dolduysa cancelBlock nedeni yazar).
      cancelWindow: cancelLimit ? { start: cancelLimit.start, source: cancelLimit.source, lastDay: cancelLimit.lastDay, late: cancelLimit.late } : null,
      cancelDeadline: cancelLimit && !cancelLimit.late ? cancelDeadlineText(cancelLimit) : "",
      // Yalnız programda iptal (entegratöre ulaşılamıyorsa; belirsiz gönderim ya da portal taslağı): Fatura Ayarları yetkisi. Belge koşulu sunucuyla
      // TEK kural (localCancelKind; E7).
      canLocalCancel: manage && canUser(user, "invoices.settings") && activeReturns === 0 && !bankFee && !cancelClosed && localCancelKind(row),
      // K4: iptal penceresinde söylenir (şüpheli carinin "Normal Cariye İşlendi" tahsilatı iptalle şüpheliden düşmeye başlar).
      cancelNotice: manage && row.status === "issued" ? [doubtfulRelinkText(doubtfulRelinks(row.id)), planCancelText(row.planId, user), coverCancelText(row, user)].filter(Boolean).join(" ") : "",
      cancelBlock: row.status === "issued" && bankFee ? bankFeeText(bankFee) : cancelLimit?.late && !cancelRecheck ? cancelLateText(cancelLimit) : cancelLocked || (row.status === "issued" && activeReturns ? `Bu faturanın ${activeReturns} iade faturası var; önce iadeleri iptal edin.` : cancelClosed),
      // 31d E4: süre dolmuş ama önceki iptal isteğinin sonucu kaydedilmemiş — İptal Et önce EDM'ye sorar.
      cancelRecheck,
      canReturn: manage && row.status === "issued" && !kind?.return && row.kind !== "smm" && returnable.some(item => item.left > 0) && !bankFee,
      // v2.0.17: pasif düğmenin nedeni ekranda yazılı (yalnız title değil).
      returnBlock: row.status !== "issued" ? "" : bankFee ? bankFeeText(bankFee) : kind?.return ? "" : row.kind === "smm" ? "Serbest meslek makbuzundan iade belgesi olmaz; yanlışsa iptal edin." : returnable.some(item => item.left > 0) ? "" : "İade edilebilecek kalem kalmadı; faturanın tamamı iade edildi.",
      repeat,
      canRepeat: manage && !kind?.return && (row.status === "issued" || Boolean(repeat)),
      canSend: edocEnabled && manage && row.status === "issued" && sendsDoc(row) && (row.profile !== "KAGIT" || row.eStatus === "withdrawn") && !paperReceiptBlockOf(row) && E_SENDABLE.has(row.eStatus || "none") && !sendBlockOf(row) && !buyerBlockOf(row) && !testSeriesInLive(row),
      canWithdraw: edocEnabled && manage && row.status === "issued" && row.eStatus === "waiting",
      sendBlock: edocEnabled ? paperReceiptBlockOf(row) || sendBlockOf(row) || buyerBlockOf(row) || (testSeriesInLive(row) ? TEST_LIVE_TEXT(row.number) : "") : "",
      canRefresh: edocEnabled && manage && sendKind(row.kind, row.profile) && row.profile !== "KAGIT" && (E_TRACKED.has(row.eStatus) || uncertainSend(row)),
      // İz 7.3: portala taslak (ayar açıkken ya da belge zaten taslaktaysa yenileme). draftStale: taslak yüklendikten sonra belge düzenlendi.
      // 2.4.4 madde 22: e-SMM'de portala taslak yok (adapters.mjs: einvoice-draft-unsupported) — taslak ayarı açıkken de makbuz Gönder ile gider.
      canDraft: edocEnabled && manage && row.status === "issued" && sendsDoc(row) && eProfileOf(row) !== "ESMM" && (row.profile !== "KAGIT" || row.eStatus === "withdrawn") && E_SENDABLE.has(row.eStatus || "none") && !sendBlockOf(row) && !buyerBlockOf(row) && !testSeriesInLive(row) && (row.eStatus === "draft" || settings().eOptions.draftUpload === true),
      draftStale: row.eStatus === "draft" && Boolean(row.updatedAt && row.eAt && row.updatedAt > row.eAt),
      // Resmî görüntü (entegratörün ürettiği PDF): entegratöre ulaşmış belge (hata alanlar hariç).
      canOfficial: edocEnabled && sendKind(row.kind, row.profile) && row.profile !== "KAGIT" && E_VIEWABLE.has(row.eStatus) && Boolean(row.ettn),
      edocEnabled,
      ...(payHint ? { payHint: payHintOf(row, shaped.open, user) } : {}),
    };
  }
  const vatBreakdown = lines => {
    const map = new Map();
    for (const line of lines) {
      const item = map.get(line.vatRate) || { rate: line.vatRate, net: 0, vat: 0, withheld: 0 };
      item.net = roundMoney(item.net + line.net);
      item.vat = roundMoney(item.vat + line.vat);
      item.withheld = roundMoney(item.withheld + line.withheld);
      map.set(line.vatRate, item);
    }
    return [...map.values()].sort((a, b) => a.rate - b.rate);
  };

  // ---------- Liste ----------
  const SORTS = new Set(["date", "number", "amount", "party"]);
  // Ekran sekmeleri: Kesilen (satış + serbest meslek), Alınan (alış), İadeler, Taslaklar, İptal Edilenler, Tümü.
  const TABS = Object.freeze({
    sale: { kinds: ["sale", "smm"], status: "issued" },
    purchase: { kinds: ["purchase"], status: "issued" },
    returns: { kinds: ["sale_return", "purchase_return"], status: "issued" },
    drafts: { kinds: null, status: "draft" },
    // e-Belge: kesilmiş (etkileri işlenmiş), entegratöre sonra gönderilecek belgeler. 2.4.3 (hız testi H1, keşif B3): numara almış ama entegratöre
    // ulaşmamış e-Belge de (Gönderilmedi / Sonucu Belirsiz / Hata) burada — önceden yalnız kartından fark ediliyordu.
    pending: { kinds: null, status: "issued", unsent: true },
    cancelled: { kinds: null, status: "cancelled" },
    all: { kinds: null, status: "" },
  });
  const listQuery = params => ({
    tab: TABS[text(params.get("tab"))] ? text(params.get("tab")) : "",
    side: ["sale", "purchase"].includes(text(params.get("side"))) ? text(params.get("side")) : "",
    kind: INVOICE_KINDS[text(params.get("kind"))] ? text(params.get("kind")) : "",
    status: ["draft", "issued", "cancelled"].includes(text(params.get("status"))) ? text(params.get("status")) : "",
    pay: ["open", "paid", "overdue", "partial", "unpaid"].includes(text(params.get("pay"))) ? text(params.get("pay")) : "",
    profile: PROFILES[text(params.get("profile"))] ? text(params.get("profile")) : "",
    from: validDate(text(params.get("from"))) ? text(params.get("from")) : "",
    to: validDate(text(params.get("to"))) ? text(params.get("to")) : "",
    account: text(params.get("account")).slice(0, 120),
    item: text(params.get("item")).slice(0, 120),
    q: text(params.get("q")).slice(0, 120),
    ids: text(params.get("ids")).split(",").map(value => value.trim()).filter(Boolean).slice(0, 5000),
    sort: SORTS.has(text(params.get("sort"))) ? text(params.get("sort")) : "date",
  });
  // 2.4.3 H3 (fatura yükte hız testi): liste ucu her istekte bütün belgeleri ağır sütunlarıyla (alıcı/satıcı JSON'u, defter, ödeme) okuyup
  // her birini şekillendiriyor, sonra 200'ünü gönderiyordu: 10.000 belgede 200 satırlık sayfa 215–354 ms, tek satırlık numara araması
  // 267 ms; menü rozeti (limit=1) de aynı işi yapıyordu. page verilince ({ offset, limit }) süzgeç, ödeme durumu, sıralama ve toplamlar
  // hafif satırlardan AYNI kuralla hesaplanır; ağır sütunlar ve satırın tam şekli yalnız sayfadaki satırlar için okunur. Sonuç eski
  // list() + dilimle satır satır aynıdır (test/fatura-liste-243-fark.test.mjs). page yoksa (PDF / Excel) bütün satırlar şekillenir.
  const LIST_SQL = `SELECT i.id, i.kind, i.status, i.number, i.issue_date AS issueDate, i.issue_time AS issueTime, i.account_id AS accountId, i.party_json AS partyJson,
      i.try_net AS tryNet, i.try_vat AS tryVat, i.try_payable AS tryPayable, i.e_status AS eStatus, i.created_at AS createdAt, i.note, i.order_no AS orderNo,
      i.despatch_no AS despatchNo, i.paper_no AS paperNo, i.ettn, i.plan_id AS planId, COALESCE(a.name, '') AS accountName, COALESCE(a.tax_no, '') AS accountTaxNo
    FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id LEFT JOIN users u ON u.id = i.created_by LEFT JOIN invoices o ON o.id = i.original_id`;
  // Süzgeç, sıralama ve toplamın okuduğu alanlar; değerler shape() ile aynı (party: Cari adı yalnız cari sıralamasında gerekir).
  const leanRow = (row, rawState, party) => {
    const state = shownState(row, rawState);
    return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    displayNo: displayNo(row),
    issueDate: row.issueDate,
    issueTime: row.issueTime,
    createdAt: row.createdAt,
    accountName: party ? parseJson(row.partyJson, {}).name || row.accountName : "",
    tryNet: row.tryNet,
    tryVat: row.tryVat,
    tryPayable: row.tryPayable,
    payState: state?.state || (row.status === "draft" ? "draft" : row.status === "cancelled" ? "cancelled" : ""),
    open: state?.open ?? 0,
    };
  };
  function list(user, query, page = null) {
    const where = [];
    const args = [];
    if (query.ids?.length) {
      where.push(`i.id IN (${query.ids.map(() => "?").join(", ")})`);
      args.push(...query.ids);
    }
    if (query.side) {
      where.push(`i.kind IN (${SIDE_KINDS[query.side].map(() => "?").join(", ")})`);
      args.push(...SIDE_KINDS[query.side]);
    }
    if (query.tab) {
      const tab = TABS[query.tab];
      if (tab.kinds) {
        where.push(`i.kind IN (${tab.kinds.map(() => "?").join(", ")})`);
        args.push(...tab.kinds);
      }
      if (tab.status) {
        where.push("i.status = ?");
        args.push(tab.status);
      }
      if (tab.eStatus) {
        where.push("i.e_status = ?");
        args.push(tab.eStatus);
      }
      if (tab.unsent) {
        const unsent = unsentSql();
        where.push(unsent.sql);
        args.push(...unsent.args);
      }
    }
    if (query.kind) {
      where.push("i.kind = ?");
      args.push(query.kind);
    }
    if (query.status) {
      where.push("i.status = ?");
      args.push(query.status);
    }
    if (query.profile) {
      where.push("i.profile = ?");
      args.push(query.profile);
    }
    if (query.from) {
      where.push("i.issue_date >= ?");
      args.push(query.from);
    }
    if (query.to) {
      where.push("i.issue_date <= ?");
      args.push(query.to);
    }
    if (query.account) {
      where.push("i.account_id = ?");
      args.push(query.account);
    }
    if (query.item) {
      where.push("EXISTS (SELECT 1 FROM invoice_lines l WHERE l.invoice_id = i.id AND l.item_id = ?)");
      args.push(query.item);
    }
    const needle = String(query.q || "").toLocaleLowerCase("tr-TR").trim();
    // 2.4.3 H3: sayfalı istekte (liste ucu) önce hafif sütunlar; ağır sütunlar yalnız sayfadaki satırlar için (aşağıda). Süzgeçler aynı.
    let rows = store.all(`${page ? LIST_SQL : INVOICE_SQL}${where.length ? ` WHERE ${where.join(" AND ")}` : ""}`, ...args);
    if (needle) {
      const lineHits = new Set(store.all("SELECT DISTINCT invoice_id AS id FROM invoice_lines WHERE lower(name) LIKE ? OR lower(code) LIKE ?", `%${needle}%`, `%${needle}%`).map(row => row.id));
      rows = rows.filter(row => lineHits.has(row.id) || `${row.number} ${row.accountName} ${parseJson(row.partyJson, {}).name || ""} ${row.accountTaxNo} ${row.note} ${row.orderNo} ${row.despatchNo} ${row.paperNo} ${searchableEttn(row.ettn, needle)}`.toLocaleLowerCase("tr-TR").includes(needle));
    }
    const states = paymentStates(rows.filter(row => row.status === "issued"));
    // Sayfalı istekte ödeme durumu süzgeci, sıralama ve toplamlar hafif satırla (leanRow: shape() ile aynı değerler) yapılır; tam şekil
    // yalnız sayfadaki satırlar için kurulur (aşağıda). Sayfasız istek (PDF / Excel) eski yoldan: önce bütün satırlar şekillenir.
    let shaped;
    // 2.4.4 (E6, müşteri isteği "seçilenlerden gönderilebilir olanların sayısıyla"): numarasız bekleyenin KALICI gönderim engeli (seride daha yeni
    // numara / alıcı e-Fatura mükellefi) listede işaretlenir; ekranda "Seçilenleri Gönder (N)" sayısına girmez. Yalnız bekleyen satırlarda; seri
    // başına son numara bir kez okunur (lastOf).
    const lastCache = new Map();
    const lastOf = (key, read) => (lastCache.has(key) ? lastCache.get(key) : lastCache.set(key, read()).get(key));
    const eBlocked = row => edocEnabled && row.status === "issued" && row.eStatus === "waiting" && Boolean(sendBlockOf(row, lastOf) || buyerBlockOf(row));
    if (page) shaped = rows.map(row => leanRow(row, states.get(row.id), query.sort === "party"));
    else {
      const posCash = posCashSet(rows.filter(row => row.status === "issued").map(row => row.id));
      shaped = rows.map(row => ({ ...shape(row, states.get(row.id)), posCash: posCash.has(row.id), eBlocked: eBlocked(row) }));
    }
    if (query.pay) shaped = shaped.filter(row => (query.pay === "open" ? ["open", "partial", "overdue", "installment"].includes(row.payState) : query.pay === "unpaid" ? row.payState === "open" : row.payState === query.pay));
    const collator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });
    const compare = {
      date: (a, b) => (a.issueDate === b.issueDate ? (a.issueTime === b.issueTime ? (a.createdAt < b.createdAt ? 1 : -1) : a.issueTime < b.issueTime ? 1 : -1) : a.issueDate < b.issueDate ? 1 : -1),
      number: (a, b) => collator.compare(b.displayNo, a.displayNo),
      amount: (a, b) => b.tryPayable - a.tryPayable,
      party: (a, b) => collator.compare(a.accountName, b.accountName),
    }[query.sort];
    shaped.sort(compare);
    let invoices = shaped;
    if (page) {
      const chosen = shaped.slice(page.offset, page.offset + page.limit);
      const full = new Map(store.all(`${INVOICE_SQL} WHERE i.id IN (SELECT value FROM json_each(?))`, JSON.stringify(chosen.map(item => item.id))).map(row => [row.id, row]));
      const posCash = posCashSet(chosen.filter(item => item.status === "issued").map(item => item.id));
      invoices = chosen.map(item => ({ ...shape(full.get(item.id), states.get(item.id)), posCash: posCash.has(item.id), eBlocked: eBlocked(full.get(item.id)) }));
    }
    // Toplamlar yalnız kesilmiş faturalardan (taslak ve iptal hariç); iade faturaları ters işaretle.
    const totals = { count: shaped.length, issued: 0, sale: 0, purchase: 0, net: 0, vat: 0, payable: 0, open: 0, overdue: 0 };
    for (const row of shaped) {
      if (row.status !== "issued") continue;
      const sign = INVOICE_KINDS[row.kind].return ? -1 : 1;
      totals.issued += 1;
      totals.net = roundMoney(totals.net + sign * row.tryNet);
      totals.vat = roundMoney(totals.vat + sign * row.tryVat);
      totals.payable = roundMoney(totals.payable + sign * row.tryPayable);
      if (INVOICE_KINDS[row.kind].side === "sale") totals.sale = roundMoney(totals.sale + sign * row.tryPayable);
      else totals.purchase = roundMoney(totals.purchase + sign * row.tryPayable);
      totals.open = roundMoney(totals.open + (row.open || 0));
      if (row.payState === "overdue") totals.overdue = roundMoney(totals.overdue + (row.open || 0));
    }
    const out = { invoices: withArchivedOriginals(seesPlans(user) ? invoices : invoices.map(withoutShare)), totals, tabCounts: tabCounts(query.account), canManage: canUser(user, "invoices.manage") };
    // Gözden geçirme 2.4.3 (S2): "Tümünü Gönder" düğmesinin sayısı Gönderilecekler'in tamamı (sekme sayısı; cari süzgecinden bağımsız — sunucu
    // bütün bekleyenleri eski tarihliden başlayarak gönderir).
    if (query.tab === "pending") out.pendingTotal = query.account ? tabCounts("").pending : out.tabCounts.pending;
    if (page) out.total = shaped.length;
    // Daha Fazla Göster'in sayfalarında yeniden hesaplanmaz (ekran ilk sayfanınkini saklar).
    const carried = page?.offset ? null : carriedOf(query);
    if (carried) out.carried = carried;
    return out;
  }
  /**
   * 2.5.8 (ET-02; S-258-13 = A): geçen yıldan devreden açık faturalar, listenin süzgeçleriyle: { count, open, overdue, planned: taksitli olanların sayısı } ya da null. Açık Bakiye ve Vadesi Geçmiş'e
   * eklenir; satırlar, Toplam (KDV Dahil) ve KDV yalnız bu yılın belgeleridir. side'ı yalnız Kapatılacak Fatura seçicisi gönderir, o devreden faturayı kendi alanından okur (devirKalemleri).
   */
  function carriedOf(query) {
    const tab = TABS[query.tab] || TABS.all;
    if (legacyClosing || !period?.devirBase?.() || query.side || query.item || query.ids?.length || !["", "issued"].includes(query.status) || !["", "issued"].includes(tab.status) || tab.unsent || query.pay === "paid") return null;
    const one = query.account ? obligationsOf(query.account, () => ledgerFor(query.account)) : null;
    const readOne = id => (query.account ? one : allObligations()?.get(id));
    let rows = carriedInvoices(store, today(), { entryStates: () => (query.account ? devirSideOf(one) : allEntryStates()), obligationsOf: readOne, sideOf: devirSideOf, accountId: query.account });
    rows = rows.filter(row => (!tab.kinds || tab.kinds.includes(row.kind)) && (!query.kind || row.kind === query.kind) && (!query.from || row.issueDate >= query.from) && (!query.to || row.issueDate <= query.to));
    const needle = String(query.q || "").toLocaleLowerCase("tr-TR").trim();
    // Belge arşivdedir: aranan söz, belge türü ve kısmi ödeme (asıl tutar) oradan okunur.
    if (rows.length && (needle || query.profile || ["partial", "unpaid"].includes(query.pay))) {
      const faces = archivedFaces(rows, archiveYearsOf(companies, companyId), needle);
      rows = rows.filter(row => {
        const face = faces.get(row);
        if (needle && !face?.hit && !`${row.number} ${row.accountName} ${face?.text || ""}`.toLocaleLowerCase("tr-TR").includes(needle)) return false;
        if (query.profile && face?.profile !== query.profile) return false;
        if (face && ["open", "partial"].includes(row.state)) row.state = face.payable - row.open - row.covered > 0.005 ? "partial" : "open";
        return true;
      });
    }
    if (query.pay) rows = rows.filter(row => (query.pay === "open" ? row.state !== "return" : row.state === (query.pay === "unpaid" ? "open" : query.pay)));
    if (!rows.length) return null;
    const sum = list => roundMoney(list.reduce((total, row) => total + row.open, 0));
    return { count: rows.length, open: sum(rows), overdue: sum(rows.filter(row => row.state === "overdue")), planned: rows.filter(row => row.planned).length };
  }
  // Sekme sayıları (cari kartından açıldıysa o carininkiler).
  function tabCounts(accountId = "") {
    const unsent = unsentSql();
    const rows = store.all(`SELECT i.kind, i.status, i.e_status AS eStatus, CASE WHEN ${unsent.sql} THEN 1 ELSE 0 END AS unsent, COUNT(*) AS n FROM invoices i${accountId ? " WHERE i.account_id = ?" : ""} GROUP BY 1, 2, 3, 4`, ...unsent.args, ...(accountId ? [accountId] : []));
    const out = Object.fromEntries(Object.keys(TABS).map(key => [key, 0]));
    for (const row of rows) {
      out.all += row.n;
      for (const [key, tab] of Object.entries(TABS)) if (key !== "all" && (!tab.kinds || tab.kinds.includes(row.kind)) && (!tab.status || tab.status === row.status) && (!tab.eStatus || tab.eStatus === row.eStatus) && (!tab.unsent || row.unsent === 1)) out[key] += row.n;
    }
    return out;
  }
  // Gönderilecekler: "Kes, Sonra Gönder" ile numarasız bekleyen ya da numara almış ama entegratöre ulaşmamış (Gönderilmedi, Sonucu Belirsiz, Hata) kendi
  // e-Belgemiz. Kâğıt belge / Müşteri Fişi ve listeden silinen (withdrawn) girmez; canlı ortamda test serisinden numara almış belge gönderilemeyeceği
  // için girmez (iptal edilir).
  // 2.4.4 madde 22: tür/profil koşulu sendKind'ın SQL karşılığı (e-SMM: yalnız açıkken, ESMM profilli makbuz).
  function unsentSql() {
    const sendKinds = Object.entries(INVOICE_KINDS).filter(([, value]) => value.send).map(([key]) => key);
    const live = edocEnabled && liveEnv(settings());
    const testSeries = [...TEST_SERIES_SET];
    const kinds = `(i.kind IN (${sendKinds.map(() => "?").join(", ")})${esmmEnabled ? " OR (i.kind = 'smm' AND i.profile = 'ESMM')" : ""})`;
    return {
      sql: `(i.status = 'issued' AND (i.e_status = 'waiting' OR (COALESCE(i.e_status, '') IN ('', 'none', 'error') AND i.profile <> 'KAGIT' AND COALESCE(i.number, '') <> '' AND ${kinds}${live ? ` AND i.series NOT IN (${testSeries.map(() => "?").join(", ")})` : ""})))`,
      args: [...sendKinds, ...(live ? testSeries : [])],
    };
  }

  // ---------- Girdi ----------
  const accountOf = id => {
    const service = accounts();
    if (!id) fail400("Faturanın carisini seçin.", "accountId");
    if (!service?.exists?.(id)) fail400("Seçilen cari bulunamadı; silinmiş olabilir.", "accountId");
    return service.accountRow(id);
  };
  const numberOf = (value, label, field, { min = 0, max = 1e12 } = {}) => {
    if (value === undefined || value === null || String(value).trim() === "") return null;
    const number = typeof value === "number" ? value : parseAmount(value);
    if (!Number.isFinite(number) || number < min || number > max) fail400(`${label} geçerli bir sayı olmalı.`, field);
    return number;
  };
  const qtyOf = (value, at) => {
    const qty = typeof value === "number" ? value : parseQty(value);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 1e9) fail400(`${at}: miktar sıfırdan büyük olmalı.`, "qty");
    return Math.round(qty * 1000) / 1000;
  };
  // Belge türü (profil). Kendi kestiğimiz belgede GİB kuralı (VUK 509 Sıra No'lu Tebliğ):
  //   alıcı e-Fatura mükellefi ve biz e-Fatura kullanıcısıysak  → e-Fatura (Temel ya da Ticari; seçilebilir)
  //   alıcı e-Fatura mükellefi değilse ve biz e-Arşiv kullanıcısıysak → e-Arşiv
  //   aksi hâlde                                                 → kâğıt fatura
  // Kullanıcı türü değiştirebilir; yasal olmayan seçim nedeni söylenerek engellenir (alıcı e-Fatura mükellefiyken e-Arşiv
  // kesilmez; e-Arşiv kullanıcısı kâğıt fatura kesmez). Karşı tarafın belgesinde (alış, müşterinin iade faturası) tür
  // bize nasıl geldiğidir (bilgi).
  const allowedProfiles = (kind, account, s) => {
    if (!edocEnabled) return ["KAGIT"];
    if (kind === "smm") return esmmEnabled && s.esmm ? ["ESMM"] : ["KAGIT"];
    if (!INVOICE_KINDS[kind].own) return ["KAGIT", "EARSIVFATURA", "TEMELFATURA", "TICARIFATURA"];
    if (!s.efatura) return ["KAGIT"];
    // Dar kontrol 2 (MM2, mali müşavir): kendi kestiğimiz iade belgesi (Alıştan İade) e-Faturada yalnız TEMELFATURA olur — GİB UBL-TR Common
    // şematronu: fatura tipi IADE iken profil TICARIFATURA olamaz. Ticari profilli tedarikçiye iade önceden TICARIFATURA + IADE kesiliyor, EDM/GİB
    // reddediyor ve numara harcanıyordu.
    if (Number(account.eInvoice) === 1) return INVOICE_KINDS[kind].return ? ["TEMELFATURA"] : ["TEMELFATURA", "TICARIFATURA"];
    return s.earsiv ? ["EARSIVFATURA"] : ["KAGIT"];
  };
  function profileFor(kind, account, requested, s) {
    // 2.4.1 (gözden geçirme G1): e-SMM kapalıyken 2.4.0'dan kalan taslağın / formun "ESMM" isteği kâğıt makbuz sayılır (gizli işareti isteyen 400 yok).
    if (kind === "smm" && requested === "ESMM" && !(esmmEnabled && s.esmm)) requested = "";
    // MM2: iade belgesinde Ticari Fatura isteği (formda kalan seçim; eski sürümde kesilmiş iadenin Düzenle'si) Temel Fatura sayılır — aynı seri.
    if (INVOICE_KINDS[kind]?.return && requested === "TICARIFATURA") requested = "TEMELFATURA";
    const allowed = allowedProfiles(kind, account, s);
    const auto = kind === "smm" || !INVOICE_KINDS[kind].own ? allowed[0] : allowed.includes("TEMELFATURA") ? (allowed.includes(account.eProfile) ? account.eProfile : allowed.includes(s.defaults.efaturaProfile) ? s.defaults.efaturaProfile : "TEMELFATURA") : allowed[0];
    if (!requested || !PROFILES[requested]) return auto;
    if (allowed.includes(requested)) return requested;
    const efatura = Number(account.eInvoice) === 1;
    let reason;
    if (kind === "smm") reason = requested === "ESMM" ? "e-SMM için Fatura Ayarları'nda e-SMM kullanıcısı olduğunuzu işaretleyin." : "e-SMM kullanıcısı kâğıt serbest meslek makbuzu düzenlemez.";
    else if (!s.efatura) reason = "e-Fatura / e-Arşiv için Fatura Ayarları'nda e-Fatura mükellefi olduğunuzu işaretleyin (entegratör bilgileriyle).";
    else if (efatura && requested === "EARSIVFATURA") reason = "Alıcı e-Fatura mükellefi: GİB kuralı gereği e-Arşiv değil e-Fatura kesilir. Mükellefiyet bilgisi yanlışsa cari kartında Mükellef Sorgula ile yenileyin.";
    else if (efatura && requested === "KAGIT") reason = "Alıcı e-Fatura mükellefi: kâğıt fatura kesilmez, e-Fatura kesilir.";
    else if (!efatura && (requested === "TEMELFATURA" || requested === "TICARIFATURA")) reason = "Alıcı e-Fatura mükellefi değil: e-Fatura gönderilemez. Mükellef ise cari kartında Mükellef Sorgula ile işaretleyin.";
    else if (requested === "KAGIT" && s.earsiv) reason = "e-Arşiv kullanıcısı e-Fatura mükellefi olmayan alıcıya kâğıt değil e-Arşiv fatura keser.";
    else if (requested === "EARSIVFATURA") reason = "e-Arşiv için Fatura Ayarları'nda e-Arşiv kullanıcısı olduğunuzu işaretleyin.";
    else reason = "Bu belge türü bu alıcıya kesilemez.";
    fail400(reason, "profile", { code: "profile-not-allowed", allowed });
  }
  // 2.4.3 (kullanıcı denemesi 17.10.2026, TESTER): numara almış e-Belgenin türü düzenlemede değişmez — numara serisi türe bağlıdır (e-Fatura TEF /
  // e-Arşiv TEA). Cari kartında e-Fatura işareti kaldırılınca Düzenle'de "e-Arşiv" seçilebiliyor, belge TEF numarasıyla e-Arşiv oluyordu. Temel ↔
  // Ticari aynı seridir (serbest). Kâğıt belge (2.4.3 öncesi kural sürer) ve numarasız belge (Kes, Sonra Gönder: numara gönderimde) bu kurala girmez.
  const PROFILE_GROUP = { TEMELFATURA: "efatura", TICARIFATURA: "efatura", EARSIVFATURA: "earsiv", ESMM: "esmm" };
  // Gözden geçirme 2.4.3 (B2): kâğıt (FIS) numaralı belge de Düzenle'de e-Belge türüne geçemez — FIS numarasıyla e-Arşiv/e-Fatura EDM'ye gidiyordu.
  // Gönderilecekler'den silinmiş (withdrawn) belge istisna: gönderimde e-Belge serisinden yeni numara alır.
  function profileLock(kind, account, existing, body, s) {
    if (!existing || existing.status === "draft" || !(Number(existing.seq) > 0)) return;
    const requested = text(body.profile) || existing.profile;
    if (existing.profile === "KAGIT") {
      if (!PROFILE_GROUP[requested] || existing.eStatus === "withdrawn") return;
    } else if (!PROFILE_GROUP[existing.profile]) return;
    const allowed = allowedProfiles(kind, account, s);
    const moved = PROFILE_GROUP[requested] !== PROFILE_GROUP[existing.profile];
    // MM2: eski sürümde Ticari Fatura olarak kesilmiş iade Düzenle'de Temel Fatura olur (aynı seri; profileFor).
    if (!moved && (allowed.includes(existing.profile) || (INVOICE_KINDS[kind]?.return && existing.profile === "TICARIFATURA" && allowed.includes("TEMELFATURA")))) return;
    // B4: neden doğru söylenir — e-Belge işaretleri kapalıysa ayar, değilse carinin mükellefiyeti.
    const why = moved ? "" : allowed.every(item => item === "KAGIT") ? " Fatura Ayarları'nda e-Fatura / e-Arşiv işaretleri kapalı; belge bu türle kalamaz." : " Cari kartındaki e-Fatura mükellefiyeti değişmiş; belge bu türle kalamaz.";
    throw new HttpError(409, `${existing.number} ${PROFILES[existing.profile]} olarak numara aldı; belge türü düzenlemede değişmez (numara serisi belge türüne bağlıdır).${why} Belgeyi İptal Et ile iptal edip Kopyala ile yeniden kesin: yeni belge doğru türden numara alır.`, { code: "profile-locked", profile: existing.profile });
  }
  // 2.4.3: e-Fatura alıcısının posta kutusu bilinmiyorsa belge numara almadan durur (önceden "Kaydet ve Gönder" numarayı verip gönderimde düşüyordu).
  const aliasMissing = doc => edocEnabled && ["TEMELFATURA", "TICARIFATURA"].includes(doc.profile) && !["purchase", "sale_return"].includes(doc.kind) && !String(doc.party?.eAlias || "").trim();
  const ALIAS_HINT = "Cari kartında Mükellef Sorgula'ya basın: alıcı mükellefse posta kutusunu seçin; mükellef değilse e-Fatura işareti kalkar ve fatura e-Arşiv olarak kesilir.";
  const aliasBlockText = () => `Alıcının e-Fatura posta kutusu (PK) seçilmemiş; fatura kaydedilmedi, numara harcanmadı. ${ALIAS_HINT} Sonra faturayı yeniden kaydedin.`;
  function assertAliasBeforeNumber(doc, body) {
    if (body?.eSend === "later" || !aliasMissing(doc)) return;
    throw new HttpError(409, aliasBlockText(), { code: "buyer-alias" });
  }
  const partySnapshot = (account, override = null) => {
    const party = {
      id: account.id,
      name: account.name,
      partyKind: account.partyKind || (classifyTaxId(account.taxNo).kind === "tckn" ? "person" : account.taxNo ? "company" : "person"),
      firstName: account.firstName || "",
      familyName: account.familyName || "",
      taxNo: account.taxNo || "",
      taxOffice: account.taxOffice || "",
      mersisNo: account.mersisNo || "",
      tradeRegistry: account.tradeRegistry || "",
      address: account.address || "",
      district: account.district || "",
      city: account.city || "",
      postalCode: account.postalCode || "",
      country: account.country || "Türkiye",
      phone: account.phone || "",
      email: account.email || "",
      website: account.website || "",
      iban: account.iban || "",
      eInvoice: Number(account.eInvoice) === 1,
      eAlias: account.eAlias || "",
    };
    // Nihai tüketici (kimliksiz perakende carisi): alıcının adı/kimliği faturada ayrıca yazılabilir.
    if (override && typeof override === "object" && (!account.taxNo || account.taxNo === ANONYMOUS_TCKN)) {
      for (const key of ["name", "taxNo", "address", "district", "city", "phone", "email"]) {
        const value = limited(override[key], key === "address" ? 500 : 200, "Alıcı");
        if (value) (party.own ||= {})[key] = party[key] = key === "taxNo" ? value.replace(/\s+/g, "") : value;
      }
      if (party.taxNo) {
        const id = classifyTaxId(party.taxNo, { allowAnonymous: true });
        if (!id.ok) fail400("Alıcının VKN/TCKN'si geçersiz.", "buyer.taxNo");
        party.partyKind = id.kind === "vkn" ? "company" : "person";
      }
    }
    if (party.partyKind === "person" && (!party.firstName || !party.familyName)) {
      const split = splitPersonName(party.name);
      party.firstName = party.firstName || split.firstName;
      party.familyName = party.familyName || split.familyName;
    }
    return party;
  };

  /**
   * İstek gövdesinden belge. mode: "draft" (eksik ödeme ve stok denetimi yok) ya da "issue".
   * Dönüş: { kind, scenario, account, party, date, time, profile, currency, rate, … lines, computed, money }.
   */
  // MM1: iade belgesinin e-Belge referansı. Asıl faturanın numarası 16 karakterse boş (asıl numara kullanılır; davranış değişmez). Değilse
  // kullanıcının yazdığı (onayladığı) değer: boşluklar atılır, büyük harf; biçimi issueBlockers / preflight denetler.
  function returnRefOf(meta, original, body, existing) {
    if (!meta.return || !original || String(original.number || "").trim().length === 16) return "";
    return limited(String(body.returnRef ?? existing?.returnRef ?? "").replace(/\s+/g, "").toUpperCase(), 40, "İade Edilen Belge No");
  }
  // exceptReturnId (2.4.3, uzman UX2): ön hesapta (calc) düzenlenen iade belgesinin kimliği — iadenin kendi miktarı "önce iade edilen"e sayılmaz
  // (kayıt yolu existing ile aynısını yapar). Yalnız aynı asıl faturanın kayıtlı iadesiyse kullanılır (calc ucunda denetlenir).
  function documentInput(body, { mode = "issue", existing = null, fromBank = false, exceptReturnId = "" } = {}) {
    const s = settings();
    const scenario = SCENARIOS[text(body.scenario)] ? text(body.scenario) : existing?.scenario || "";
    const kind = INVOICE_KINDS[text(body.kind)] ? text(body.kind) : SCENARIOS[scenario]?.kind || existing?.kind || "";
    if (!INVOICE_KINDS[kind]) fail400("Fatura türünü seçin (satış, alış, iade ya da serbest meslek makbuzu).", "kind");
    if (scenario && SCENARIOS[scenario].kind !== kind) fail400("Seçilen senaryo bu fatura türüne uymuyor.", "scenario");
    const meta = INVOICE_KINDS[kind];
    // İade: asıl fatura zorunlu; cari, para birimi, kur ve fiyatlar asıl faturadan gelir.
    let original = null;
    if (meta.return) {
      const originalId = text(body.originalId) || existing?.originalId || "";
      if (!originalId) fail400("İade edilecek faturayı seçin (üstteki arama kutusundan).", "originalId");
      // 2.5.2 KTA-IADE (b): canlı ya da arşivdeki (devredilmiş yılın) fatura — returnOriginalOf.
      original = returnOriginalOf(originalId, existing);
      if (original.kind !== meta.of) fail400(`${meta.label} yalnız ${INVOICE_KINDS[meta.of].label.toLocaleLowerCase("tr-TR")} için kaydedilir.`, "originalId");
      if (original.status !== "issued") fail400("İptal edilmiş ya da taslak faturanın iadesi olmaz.", "originalId");
      if (original.eStatus === "waiting") fail400("Bu belge henüz entegratöre gönderilmedi (Gönderilecekler). İadeden önce gönderin ya da Müşteri Fişi olarak bırakın.", "originalId", { code: "invoice-waiting" });
      const fee = fromBank || original.archived ? null : bankFeeOf(original.id);
      if (fee) throw new HttpError(409, bankFeeText(fee), { code: "invoice-bank-fee", eventNo: fee.no });
    }
    const account = accountOf(original ? original.accountId : text(body.accountId) || existing?.accountId || "");
    const date = text(body.issueDate ?? body.date ?? existing?.issueDate ?? today());
    if (!validDate(date)) fail400("Fatura tarihi geçerli bir tarih değil. Takvimden seçin.", "issueDate");
    if (mode === "issue" && date > today()) fail400(`İleri tarihli fatura kaydedilemez (${dayText(date)}). Taslak olarak kaydedin; günü gelince kaydedin.`, "issueDate", { code: "date-future" });
    if (original && date < original.issueDate) fail400(`İade tarihi, asıl faturanın tarihinden (${dayText(original.issueDate)}) önce olamaz.`, "issueDate", { code: "return-before-original" });
    const time = text(body.issueTime ?? existing?.issueTime ?? "") || nowTime();
    if (!TIME.test(time)) fail400("Fatura saati SS:DD biçiminde olmalı (ör. 14:30).", "issueTime");
    // 2.4.1 (G1/G2): 2.4.0'da e-SMM serisinden numara almış makbuz düzenlenirken türü korunur (numarası TES/ESM; kâğıt belgeye geçmez, gönderilemez — 2.4.0'daki gibi).
    // Dar kontrol B1: bayrak açıkken işaret sonradan kaldırılsa da aynı kural (numaralı e-SMM makbuzu kâğıda dönmez).
    const legacyEsmm = kind === "smm" && existing && existing.status !== "draft" && existing.profile === "ESMM";
    if (!legacyEsmm && meta.own) profileLock(kind, account, existing, body, s);
    const profile = legacyEsmm ? "ESMM" : original && !meta.own ? profileFor(kind, account, text(body.profile) || "KAGIT", s) : profileFor(kind, account, text(body.profile ?? (existing && existing.status === "draft" ? "" : existing?.profile) ?? ""), s);
    const currency = original ? original.currency : CURRENCIES[text(body.currency)] ? text(body.currency) : existing?.currency || "TRY";
    let rate = 1;
    if (original) rate = Number(original.rate) || 1;
    else if (currency !== "TRY") {
      rate = numberOf(body.rate ?? existing?.rate, "Döviz kuru", "rate", { min: 0.000001, max: 1e6 });
      if (!(rate > 0)) fail400(`${CURRENCIES[currency].label} kurunu yazın (1 ${currency} kaç TL).`, "rate");
      rate = Math.round(rate * 1e6) / 1e6;
    }
    const pricesIncludeVat = original ? Boolean(original.pricesIncludeVat) : body.pricesIncludeVat === undefined ? (existing ? Boolean(existing.pricesIncludeVat) : s.defaults.pricesIncludeVat) : body.pricesIncludeVat === true;
    const discountRate = original ? Number(original.discountRate) || 0 : numberOf(body.discountRate ?? existing?.discountRate, "Genel iskonto", "discountRate", { min: 0, max: 99.99 }) || 0;
    // Stopaj: SMM'de alıcı tüzel kişiyse (vergi sorumlusu) varsayılan %20; gerçek kişiye (nihai tüketici) stopajsız.
    // Alışta (bize kesilen serbest meslek makbuzu / kira) alıcı biz olduğumuz için kesen biziz: 360'a yazılır.
    let stoppageRate = 0;
    if (original) stoppageRate = Number(original.stoppageRate) || 0;
    else if (kind === "smm" || kind === "purchase") {
      const given = numberOf(body.stoppageRate ?? existing?.stoppageRate, "Stopaj oranı", "stoppageRate", { min: 0, max: 40 });
      stoppageRate = given ?? (kind === "smm" && account.partyKind !== "person" && classifyTaxId(account.taxNo).kind !== "tckn" ? s.defaults.stoppageRate : 0);
    }
    const lines = linesInput(kind, Array.isArray(body.lines) ? body.lines : [], { original, s, existingId: existing?.id || exceptReturnId || "" });
    const order = orderLinks.resolve(kind, lines, { accountId: account.id, existing });
    let computed;
    try {
      computed = computeInvoice(lines, { pricesIncludeVat, discountRate, stoppageRate });
    } catch (error) {
      if (error instanceof InvoiceInputError) fail400(error.message, error.field);
      throw error;
    }
    const money = toTry(computed.totals, rate);
    const note = limited(body.note ?? existing?.note ?? "", 2000, "Not");
    const dateField = (value, label, field) => {
      const v = text(value);
      if (v && !validDate(v)) fail400(`${label} geçerli bir tarih değil.`, field);
      return v;
    };
    const vatPeriod = vatPeriodOf(kind, date, body.vatPeriod ?? existing?.vatPeriod);
    // 2.5.4: belgedeki alıcı bilgisi yalnız AYNI caride korunur. Carisi değiştirilen belgede eskisi öbür carinin adını ve kimliğini taşıyordu (yeni carinin vergi no'su yoksa).
    // 2.5.8 S-258-48: yalnız belgeye AYRICA yazılmış alıcı (own) korunur ve iadeye geçer; öbür bilgiler cari kartının bugünkü hâlidir (düzeltilen ad belgeye geçer).
    const ownBuyer = row => (row && row.accountId === account?.id ? parseJson(row.partyJson, null)?.own : null);
    const party = partySnapshot(account, body.buyer || ownBuyer(existing) || ownBuyer(original));
    const number = !meta.own ? limited(body.number ?? existing?.number ?? "", 40, "Fatura No").toLocaleUpperCase("tr-TR") : "";
    return {
      kind,
      scenario: scenario || (kind === "sale" ? (lines.some(line => line.goods) ? "goods_sale" : "service_sale") : kind === "purchase" ? (lines.some(line => line.goods) ? "goods_purchase" : "expense_purchase") : kind),
      meta,
      account,
      party,
      original,
      date,
      time,
      profile,
      currency,
      rate,
      pricesIncludeVat,
      discountRate,
      stoppageRate,
      note,
      number,
      orderNo: limited(body.orderNo ?? existing?.orderNo ?? "", 60, "Sipariş No"),
      orderDate: dateField(body.orderDate ?? existing?.orderDate, "Sipariş tarihi", "orderDate"),
      despatchNo: limited(body.despatchNo ?? existing?.despatchNo ?? "", 60, "İrsaliye No"),
      // Elle kesilen matbu (kâğıt) faturanın seri/numarası (varsa): program fişi yasal faturayla eşleşir.
      paperNo: limited(body.paperNo ?? existing?.paperNo ?? "", 40, "Kâğıt Fatura No"),
      returnRef: returnRefOf(meta, original, body, existing),
      despatchDate: dateField(body.despatchDate ?? existing?.despatchDate, "İrsaliye tarihi", "despatchDate"),
      vatPeriod,
      lines,
      order,
      computed,
      money,
      settings: s,
    };
  }

  function linesInput(kind, raw, { original, s, existingId = "" }) {
    if (!raw.length) fail400("Faturaya en az bir kalem ekleyin.", "lines");
    if (raw.length > MAX_LINES) fail400(`Bir faturada en çok ${MAX_LINES} kalem olabilir.`, "lines");
    const meta = INVOICE_KINDS[kind];
    if (meta.return) {
      // 2.5.2 KTA-IADE (b): arşivdeki faturada kalemler arşivden; iade edilen = arşivdeki iadeler + yeni yıldaki iadeler (kalem kimlikleri arşivin).
      const originLines = new Map((original.archived ? original.archived.lines : linesOf(original.id)).map(line => [line.id, line]));
      const returned = returnedQty([...originLines.keys()], existingId);
      if (original.archived) for (const [lineId, qty] of original.archived.returned) returned.set(lineId, (returned.get(lineId) || 0) + qty);
      const seen = new Set();
      return raw.map((item, index) => {
        const at = `${index + 1}. kalem`;
        const origin = originLines.get(text(item?.originLineId));
        if (!origin) fail400(`${at} asıl faturada yok; iade kalemleri asıl faturadan seçilir.`, "lines");
        if (seen.has(origin.id)) fail400(`${at}: aynı kalem iki kez iade edilemez; miktarı tek satırda yazın.`, "lines");
        seen.add(origin.id);
        const qty = qtyOf(item.qty, at);
        const left = Math.round((origin.qty - (returned.get(origin.id) || 0)) * 1000) / 1000;
        if (qty > left + 1e-9) fail400(`${at} (${origin.name}): en çok ${String(left).replace(".", ",")} ${origin.unit} iade edilebilir (faturada ${String(origin.qty).replace(".", ",")}, önce iade edilen ${String(returned.get(origin.id) || 0).replace(".", ",")}).`, "qty", { code: "return-exceeds" });
        return {
          originLineId: origin.id,
          itemId: origin.itemId,
          goods: Boolean(origin.goods),
          code: origin.code,
          name: origin.name,
          description: origin.description,
          serialNo: origin.serialNo,
          lotNo: origin.lotNo,
          unit: origin.unit,
          qty,
          unitPrice: origin.unitPrice,
          discountRate: origin.discountRate,
          vatRate: origin.vatRate,
          withholdingCode: origin.withholdingCode,
          exemptionCode: origin.exemptionCode,
          expenseCode: origin.expenseCode,
          account: kind === "sale_return" ? "610" : origin.glAccount,
        };
      });
    }
    return raw.map((item, index) => {
      const at = `${index + 1}. kalem`;
      if (!item || typeof item !== "object") fail400(`${at} okunamadı.`, "lines");
      const itemId = text(item.itemId);
      const stockItem = itemId ? stock()?.invoiceStock?.itemFor(itemId) : null;
      if (itemId && !stockItem) fail400(`${at}: ürün bulunamadı.`, "lines");
      // v2.0.16 (müşteri): alışta stokta olmayan mal için "+ Yeni Stok Kartı" — kart faturanın kaydıyla aynı işlemde açılır.
      const create = !stockItem && item.newItem === true && kind === "purchase" ? { code: limited(item.code, 60, "Stok Kodu"), salePrice: Math.max(0, Number(item.newSalePrice) || 0) } : null;
      const goods = Boolean(create) || Boolean(stockItem && stockItem.kind !== "service");
      if (kind === "smm" && goods) fail400(`${at}: serbest meslek makbuzunda stoklu ürün olmaz; hizmet kalemi yazın.`, "lines");
      const name = limited(item.name || stockItem?.name || "", 200, "Kalem adı");
      if (!name) fail400(`${at}: kalemin adını yazın ya da stoktan ürün seçin.`, "lines");
      const purchaseSide = INVOICE_KINDS[kind].side === "purchase";
      const expenseCode = purchaseSide && !goods && Object.hasOwn(EXPENSES, text(item.expenseCode)) ? text(item.expenseCode) : "";
      const unitPrice = numberOf(item.unitPrice, `${at} birim fiyatı`, "unitPrice", { min: 0, max: 1e12 });
      if (unitPrice === null) fail400(`${at}: birim fiyatı yazın.`, "unitPrice");
      const vatRate = item.vatRate === undefined || item.vatRate === "" || item.vatRate === null ? s.defaults.vatRate : Number(item.vatRate);
      return {
        originLineId: "",
        orderLineId: orderLinks.orderLineId(item.orderLineId),
        itemId: stockItem?.id || "",
        goods,
        // Stoklu kalemde Stok Kodu kartın kodudur (yazılan "fk-a4" değil kayıtlı "FK-A4"); stoksuzda yazılan.
        code: limited(stockItem ? stockItem.code || item.code || "" : item.code || "", 60, "Stok Kodu"),
        name,
        description: limited(item.description, 300, "Açıklama"),
        // İz 7.4 (isteğe bağlı): Seri No / Lot No — yalnız belgede (e-Belge cac:ItemInstance, PDF); stokta izlenmez.
        serialNo: limited(item.serialNo, 60, "Seri No"),
        lotNo: limited(item.lotNo, 60, "Lot No"),
        unit: unitLabel(limited(item.unit || stockItem?.unit || "Adet", 20, "Birim")),
        qty: qtyOf(item.qty, at),
        unitPrice: Math.round(unitPrice * 10000) / 10000,
        discountRate: numberOf(item.discountRate, `${at} iskontosu`, "discountRate", { min: 0, max: 100 }) || 0,
        vatRate,
        withholdingCode: text(item.withholdingCode),
        exemptionCode: text(item.exemptionCode),
        expenseCode,
        account: lineAccount(kind, { goods, expenseCode }),
        create,
      };
    });
  }
  // Yeni stok kartları (alış): kalem stoğa bağlanır; aynı ad ve birimde kart varsa o kullanılır. Yazma işleminin içinde.
  function ensureNewItems(user, doc, invoiceId, touched) {
    for (const input of doc.lines) {
      if (!input.create || input.itemId) continue;
      // 2.4.3 (H8): faturadan açılan kart kalemin KDV oranını alır (sonraki faturada önerilir).
      const made = stock().invoiceStock.createFor(user, { name: input.name, unit: input.unit, code: input.code, salePrice: input.create.salePrice, vatRate: input.vatRate, invoiceId });
      input.itemId = made.id;
      input.create = null;
      touched?.items.add(made.id);
    }
  }

  // Ödeme: { cash: [{ amount, method }], cheques: [{ instrument, amount, dueDate, serialNo, bank }], endorse: [chequeId],
  //          rest: 'open' | 'installments', dueDate, installments: { count, firstDue, everyMonths } }
  // v2.1.0 Aşama 7 (plan §3.7 #4, §3.8): peşin satırın banka hesabı. Her peşin satır bir satır anahtarı (lineKey) taşır; Düzenle'de eski satırla
  // anahtardan eşlenir (satır sırası değişse ya da biri silinse de doğru satır). previous: Map(lineKey → { method, amount, date, finRef }).
  const banking = bankForm(bankModule);
  const LINE_KEY = /^[A-Za-z0-9_-]{1,40}$/;
  // keepCheques (2.5.4; Düzenle): faturanın evrakının eski satırları — vadesi çek kartından belgenin tarihinden önceye alınmış evrak, vadesi ve tarihi değişmediyse kabul edilir.
  function paymentInput(body, doc, user, { previous = null, keepCheques = null, existing = null, at = "" } = {}) {
    const p = body.payment && typeof body.payment === "object" ? body.payment : {};
    const kind = doc.kind;
    const payable = c2(doc.money.payable);
    const amount = (value, label, field) => {
      const n = numberOf(value, label, field, { min: 0, max: 1e12 });
      return n === null ? 0 : roundMoney(n);
    };
    const cashList = (Array.isArray(p.cash) ? p.cash : p.cash && typeof p.cash === "object" ? [p.cash] : [])
      .slice(0, 3)
      .map((item, index) => ({ amount: amount(item?.amount, "Peşin tutar", "payment.cash"), method: methodInput(item?.method), lineKey: LINE_KEY.test(text(item?.lineKey)) ? text(item.lineKey) : `i${index}`, given: LINE_KEY.test(text(item?.lineKey)), bankAccountId: item?.bankAccountId === undefined || item?.bankAccountId === null ? undefined : text(item.bankAccountId).slice(0, 120), posId: item?.posId === undefined || item?.posId === null ? undefined : text(item.posId).slice(0, 120), pos: posMetaOf(item || {}), index }))
      .filter(item => item.amount > 0);
    // Yargıç K4: istemcinin verdiği satır anahtarı tekil olmalı (Düzenle'de olay eşleşmesi anahtarla); yinelenen anahtar 400. Anahtarsız satıra
    // (eski istemci) sunucunun verdiği i<n> başka satırın anahtarıyla çakışırsa tekilleştirilir.
    const given = new Set();
    for (const item of cashList.filter(row => row.given)) {
      if (given.has(item.lineKey)) fail400(`Peşin satırların satır anahtarı (lineKey) tekil olmalı: "${item.lineKey}" iki kez gönderildi.`, "payment.cash", { code: "line-key-duplicate", line: item.index });
      given.add(item.lineKey);
    }
    const keys = new Set();
    for (const item of cashList) {
      if (keys.has(item.lineKey) || (!item.given && given.has(item.lineKey))) item.lineKey = `${item.lineKey}-${item.index}`;
      keys.add(item.lineKey);
      delete item.given;
      const prev = previous?.get(item.lineKey) || null;
      const changed = !prev || prev.method !== item.method || Math.abs(Number(prev.amount) - item.amount) > 0.004 || prev.date !== doc.date;
      try {
        // K2 (plan §3.7 #5, §4.6): alış tarafında (alış faturası, alıştan iade) kart yolu kurumsal kartla ödeme / kurumsal karta iadedir (309);
        // satış tarafında POS (2.2.0).
        // 2.2.0: satış tarafında kart yolu POS'tur (posId, taksit sayısı, provizyon); satıştan iadede POS İadesi (asıl faturanın POS satışı).
        item.finRef = banking.ref({ method: item.method, value: item.bankAccountId, date: doc.date, previous: prev, changed, corporate: INVOICE_KINDS[kind]?.side === "purchase", posId: item.posId, posRefundOf: item.pos?.refundOf || "" });
      } catch (error) {
        if (error?.extra?.code !== "bank-account-required") throw error;
        const card = item.method === "card";
        throw new HttpError(400, card ? `Kredi kartı seçilmedi: ${item.index + 1}. peşin satır kredi kartı; hangi kredi kartından ödendiğini (ya da iadenin hangi karta geldiğini) seçin.` : `Banka hesabı seçilmedi: ${item.index + 1}. peşin satır havale/EFT; hangi hesaba girdiğini ya da hangi hesaptan çıktığını seçin.`, { ...error.extra, field: `payment.cash.${item.index}.bankAccountId`, line: item.index });
      }
      if (!inflow(kind) && item.finRef && item.finRef !== (prev?.finRef || "")) banking.requireOut(user, true, item.finRef);
      delete item.index;
      delete item.bankAccountId;
      if (!item.finRef || item.method !== "card") delete item.pos;
      delete item.posId;
    }
    const chequeAllowed = ["sale", "smm", "purchase"].includes(kind);
    const chequeList = (Array.isArray(p.cheques) ? p.cheques : []).slice(0, 20).map((item, index) => {
      if (!chequeAllowed) fail400("İade faturasında çek/senet alınmaz ya da verilmez; iade Kasa'dan ya da cariden mahsupla yapılır.", "payment.cheques");
      const value = amount(item?.amount, `${index + 1}. evrak tutarı`, "payment.cheques");
      if (!(value > 0)) fail400(`${index + 1}. evrakın tutarını yazın.`, "payment.cheques");
      const dueDate = text(item?.dueDate);
      if (!validDate(dueDate)) fail400(`${index + 1}. evrakın vade tarihini seçin.`, "payment.cheques");
      const kept = keepCheques?.get(text(item?.id));
      if (dueDate < doc.date && !(kept && kept.dueDate === dueDate && kept.issueDate === doc.date)) fail400(`${index + 1}. evrakın vadesi (${dayText(dueDate)}) fatura tarihinden (${dayText(doc.date)}) önce olamaz.`, "payment.cheques", { code: "cheque-due-before-issue" });
      // v2.2.0 (İz 2.5): alış faturasında verilen çekin Çek Hesabı / senedin ödeme hesabı önerisi (kural çek modülünde: lib routes/cheques.mjs
      // chequeAccountOf). Satış (alınan) evrakında hesap seçilmez.
      const accountId = text(item?.bankAccountId);
      if (accountId && kind !== "purchase") fail400(`${index + 1}. evrak: alınan (müşteri) çek/senette banka hesabı seçilmez; müşterinin bankası “Banka / Şube”ye yazılır.`, "payment.cheques", { code: "bank-account-invalid" });
      return { ...(text(item?.id) ? { id: text(item.id).slice(0, 120) } : {}), instrument: text(item?.instrument) === "note" ? "note" : "cheque", amount: value, dueDate, serialNo: limited(item?.serialNo, 60, "Seri No"), bank: limited(item?.bank, 120, "Banka / Şube"), drawer: limited(item?.drawer, 160, "Keşideci"), ...(accountId ? { bankAccountId: accountId } : {}) };
    });
    const endorseIds = kind === "purchase" ? [...new Set((Array.isArray(p.endorse) ? p.endorse : []).map(value => text(value)).filter(Boolean))].slice(0, 20) : [];
    if (!["purchase"].includes(kind) && Array.isArray(p.endorse) && p.endorse.length) fail400("Çek cirosu yalnız alış faturasının ödemesinde kullanılır.", "payment.endorse");
    const endorse = endorseIds.map(id => {
      const cheque = store.get("SELECT id, amount, status, direction, issue_date AS issueDate, account_id AS accountId, serial_no AS serialNo FROM cheques WHERE id = ? AND deleted_at IS NULL", id);
      if (!cheque || cheque.direction !== "in" || cheque.status !== "portfolio") fail400("Ciro edilecek evrak portföyde değil (tahsil edilmiş, ciro edilmiş ya da silinmiş olabilir).", "payment.endorse", { code: "cheque-not-in-portfolio" });
      if (cheque.issueDate > doc.date) fail400(`Evrak${cheque.serialNo ? ` No ${cheque.serialNo}` : ""} fatura tarihinden sonra alınmış; ciro tarihi alış tarihinden önce olamaz.`, "payment.endorse", { code: "cheque-endorse-before-receive" });
      if (cheque.accountId === doc.account.id) fail400("Evrak, alındığı cariye ciro edilemez.", "payment.endorse");
      return { id: cheque.id, amount: roundMoney(cheque.amount) };
    });
    if ((chequeList.length || endorse.length) && !canUser(user, "cheques.manage")) throw new HttpError(403, "Çek/senetle ödeme için Çek / Senet İşlemleri yetkisi gerekir.");
    const paid = roundMoney([...cashList, ...chequeList, ...endorse].reduce((sum, item) => sum + item.amount, 0));
    if (paid > payable + 0.005) fail400(`Ödemeler (${moneyText(paid)}) faturanın ödenecek tutarını (${moneyText(payable)}) aşıyor.`, "payment", { code: "payment-exceeds" });
    const rest = roundMoney(payable - paid);
    let mode = "none";
    let installments = null;
    let dueDate = doc.date;
    if (rest > 0.005 && !doc.meta.return) {
      if (p.rest === "installments") {
        if (!["sale", "smm"].includes(kind)) fail400("Taksitlendirme yalnız satışta (müşteriden alacak) yapılır; alışta vade tarihi yazın.", "payment.rest");
        if (!canUser(user, "plans.manage")) throw new HttpError(403, "Satışı taksitlendirmek taksit yönetimi yetkisidir.");
        const count = Math.trunc(Number(p.installments?.count));
        if (!(count >= 1 && count <= 120)) fail400("Taksit sayısı 1 ile 120 arasında olmalı.", "payment.installments");
        const firstDue = text(p.installments?.firstDue);
        if (!validDate(firstDue)) fail400("İlk taksitin vadesini seçin.", "payment.installments");
        if (firstDue < doc.date) fail400(`İlk vade (${dayText(firstDue)}) fatura tarihinden (${dayText(doc.date)}) önce olamaz.`, "payment.installments", { code: "due-before-start" });
        const everyMonths = Math.min(12, Math.max(1, Math.trunc(Number(p.installments?.everyMonths) || 1)));
        mode = "installments";
        installments = { count, firstDue, everyMonths };
        dueDate = addMonths(firstDue, everyMonths * (count - 1));
      } else {
        mode = "open";
        dueDate = openDueOf(p, doc);
        if (!validDate(dueDate)) fail400("Vade tarihi geçerli bir tarih değil.", "payment.dueDate");
        if (dueDate < doc.date) fail400(`Vade (${dayText(dueDate)}) fatura tarihinden (${dayText(doc.date)}) önce olamaz.`, "payment.dueDate", { code: "due-before-start" });
      }
    }
    if (doc.meta.return) mode = rest > 0.005 ? "offset" : "none";
    const payment = { cash: cashList, cheques: chequeList, endorse, paid, rest, mode, installments, dueDate };
    const own = deductChoice(p, doc, payment, existing);
    if (own) {
      payment.deductAdvance = own.wanted;
      payment.advance = !own.wanted ? 0 : own.same ? own.saved : roundMoney(Math.min(rest, advanceFor({ accountId: doc.account.id, date: doc.date, exceptId: existing?.id || "", at, ownCheques: keepCheques ? [...keepCheques.keys()] : [] }).reached / 100));
      if (!(splitOf(payment) > 0.005)) payment.dueDate = doc.date; // tamamı avansla kapanıyor: taksit kartı yok, borcun vadesi kendi günü
    }
    return payment;
  }
  /** Kaydedilmiş belgenin bu cariye yazıldığı ilk an (Düzenle'de defterdeki sırası değişmesin); başka cariye geçiyorsa boş. */
  const firstLineAt = (invoiceId, accountId) => store.get("SELECT created_at AS at FROM account_entries WHERE source = 'invoice' AND source_id = ? AND account_id = ? ORDER BY created_at, rowid LIMIT 1", invoiceId, accountId)?.at || "";
  /** Açık hesap faturanın vadesi: formda yazılan gün; boşsa carinin ya da programın vade günü kadar sonrası, o da yoksa fatura günü. */
  function openDueOf(p, doc) {
    const days = Number(doc.account.dueDays) || Number(doc.settings.defaults.dueDays) || 0;
    return text(p.dueDate) || (days ? isoDay(new Date(Date.parse(`${doc.date}T12:00:00`) + days * 86_400_000)) : doc.date);
  }
  // 2.5.8 "Önce Avansı Düş" (S-258-44, 51, 55 = A; docs/devir/2.5.8-TEKLIF-PLANI.md bölüm 8b): yalnız taksitli satış faturasında. Kart toplamı fatura kalanıdır; taksitlere avanstan artan bölünür
  // (düşen avans kartın taksitlere bölünmemiş, vadesi fatura günü olan kısmıdır). Seçim yazılmamışsa siparişten kesilende işaretli, siparişsizde işaretsiz. İşaretsiz ve siparişsiz faturada null:
  // bugünkü yol, ödeme alanına hiçbir şey yazılmaz. same: toplam, peşin, taksit planı, cari ve seçim değişmedi → kart ve düşen avans aynen (tarih değişse de).
  function deductWanted(p, doc, existing) {
    if (typeof p.deductAdvance === "boolean") return p.deductAdvance;
    const saved = parseJson(existing?.paymentJson, {});
    if (saved.mode === "installments") return saved.deductAdvance === true;
    return saved.rest === "installments" && typeof saved.deductAdvance === "boolean" ? saved.deductAdvance : Boolean(doc.order);
  }
  /** Taslağın ödeme bilgisi formdan geldiği gibi durur; taksitli taslakta kutunun ekranda görünen hâli de yazılır (satırları sonradan siparişten kopsa da seçim durur). */
  function draftPayment(body, doc, existing = null) {
    const p = body.payment && typeof body.payment === "object" ? body.payment : parseJson(existing?.paymentJson, {});
    return doc.kind === "sale" && p.rest === "installments" && deductWanted(p, doc, existing) ? { ...p, deductAdvance: true } : p;
  }
  function deductChoice(p, doc, payment, existing) {
    if (doc.kind !== "sale" || payment.mode !== "installments") return null;
    const saved = existing?.status === "issued" ? parseJson(existing.paymentJson, {}) : {};
    const planned = saved.mode === "installments";
    const wanted = deductWanted(p, doc, existing);
    if (!wanted && !doc.order) return null;
    const same = planned && saved.deductAdvance === true && doc.account.id === existing.accountId && c2(doc.money.payable) === roundMoney(existing.tryPayable) && Math.abs((Number(saved.rest) || 0) - payment.rest) < 0.005 && sameInstallments(saved.installments, payment.installments);
    return { wanted, same, saved: Number(saved.advance) || 0 };
  }
  const sameInstallments = (a, b) => Boolean(a && b) && Number(a.count) === Number(b.count) && String(a.firstDue || "") === String(b.firstDue || "") && Number(a.everyMonths || 1) === Number(b.everyMonths || 1);
  /** Taksitlere bölünen tutar: kalan − düşen avans. */
  const splitOf = payment => roundMoney((Number(payment.rest) || 0) - (Number(payment.advance) || 0));

  // ---------- Numara ----------
  // Canlı ortam açık ve seçili değilse e-Belge test serisinden numara alır (TEST_SERIES).
  const liveEnv = s => edocLive && s.integrator.env === "live";
  const seriesFor = (kind, profile, s) => {
    const own = liveEnv(s) ? s.series : { ...s.series, ...TEST_SERIES };
    if (kind === "smm") return profile === "ESMM" ? own.esmm : s.series.smm;
    if (profile === "EARSIVFATURA") return own.earsiv;
    if (profile === "TEMELFATURA" || profile === "TICARIFATURA") return own.efatura;
    return s.series.paper;
  };
  // 2.4.4 madde 22 ek (kâhin bulgusu, 22.10.2026): e-Belge olarak gönderilmeyen ("Gönderilecekler'den bırakılan") belge kâğıda döner ve KÂĞIT serisinden
  // numara alır — tek kaynak seriesFor(tür, KAGIT): serbest meslek makbuzu kâğıt makbuz serisinden (Fatura Ayarları → Serbest Meslek Makbuzu Serisi), öbür
  // türler Müşteri Fişi serisinden. Önceden her tür Müşteri Fişi (FIS) serisinden alıyordu: e-SMM makbuzu fiş numarasıyla kalıyordu.
  const paperSeriesOf = (kind, s) => seriesFor(kind, "KAGIT", s);
  // Ekrandaki ve iletilerdeki adı: makbuzda "kâğıt makbuz", faturada "Müşteri Fişi" (yazım düzeni: düğmede "Kâğıt Makbuz Olarak Bırak").
  const paperNameOf = kind => (kind === "smm" ? { name: "kâğıt makbuz", button: "Kâğıt Makbuz Olarak Bırak", number: "kâğıt makbuz numarasıyla" } : { name: "Müşteri Fişi", button: "Müşteri Fişi Olarak Bırak", number: "fiş numarasıyla" });
  function ensureTestStart(series, year, s) {
    const key = `${series}${year}`;
    if (!TEST_SERIES_SET.has(series) || Number(s.start?.[key]) >= 1) return;
    const seq = Math.trunc(Number(testSeriesStart())) || 1;
    if (seq <= 1) return; // 1'den başlamak başlangıç yazılmamasıyla aynıdır (testlerin sabit başlangıcı)
    const raw = parseJson(store.setting(SETTINGS_KEY, "{}"), {}) || {};
    raw.start = { ...(raw.start || {}), [key]: seq };
    store.setSetting(SETTINGS_KEY, JSON.stringify(raw));
    s.start = { ...(s.start || {}), [key]: seq };
  }
  // 2.4.4 (karar 22.10.2026: verilmiş kâğıt / fiş numarası BİR DAHA KULLANILMAZ — belge numarası tekildir, seride boşluk kalabilir; VUK müteselsil sıra):
  // "Müşteri Fişi / Kâğıt Makbuz Olarak Bırak" ile kâğıt serisinden (FIS / SMM) numara almış belge sonra e-Belge olarak gönderilince e-Belge serisine geçer
  // (numberForSend); kâğıt numarası seriden AYRILIR ama verilmiştir (iz: Kâğıt Fatura No, işlem geçmişi "paperNumber"). MAX(seq) yalnız seride DURAN belgeleri
  // görür — önceden boşalan numara sıradaki belgeye yeniden veriliyordu (aynı FIS/SMM numarası iki belgede). Seri + yıl başına seriden ayrılan EN BÜYÜK numara
  // (sıra, numara, belge tarihi) burada tutulur: sıradaki numara ondan sonra gelir (nextNumber) ve numara–tarih sırasında serinin son verilmiş numarası sayılır
  // (lastIssued: kayıt, bırakma, gönderim engeli, Düzenle). Kullanıcı ayarı DEĞİLDİR (Fatura Ayarları'ndaki "Sıradaki No" onu geri alamaz; ayar ekranının
  // eski haritayla kaydı ezemez). Faturalar silinince (Şirket Verisini Sıfırla) MAX(seq) gibi o da silinir (app.mjs).
  const FLOOR_KEY = "invoice.numberFloor";
  const floorOf = (series, year) => {
    const floor = parseJson(store.setting(FLOOR_KEY, "{}"), {})?.[`${series}${year}`];
    return floor && Number(floor.seq) > 0 ? floor : null;
  };
  // İşlem içinde (numberForSend, deleteInvoice): seriden ayrılan numara kaydedilir (lib/number-floor.mjs mergeFloor: en büyük numara + en büyük
  // silinmemiş numara; kayıt yalnız yükselir). deleted: numara belge silindiği için seride durmuyor — numara tabanı sayar (E6), sıra-tarih tabanı
  // saymaz (r31e N1).
  function reserveNumber(series, year, seq, number, issueDate, { deleted = false } = {}) {
    const floors = parseJson(store.setting(FLOOR_KEY, "{}"), {}) || {};
    const key = `${series}${year}`;
    const next = mergeFloor(floors[key] || null, { seq, number, issueDate, deleted });
    if (JSON.stringify(next) === JSON.stringify(floors[key] ?? null)) return;
    floors[key] = next;
    store.setSetting(FLOOR_KEY, JSON.stringify(floors));
  }
  // 2.4.4 E6 (eleştirmen 31d; karar 22.10.2026 — "verilmiş kâğıt / fiş numarası bir daha kullanılmaz" ile aynı, yaygın uygulama): programın e-Belge DIŞI
  // serileri (Fatura Ayarları → Belge Serisi (Fiş ve Kâğıt Belge), Serbest Meslek Makbuzu Serisi, İç İade Serisi). Bu serilerde verilmiş numara belge
  // SİLİNSE de kullanılmış sayılır (deleteInvoice → reserveNumber). e-Belge serisinde numara EDM'ye bağlıdır: iz bırakmış (EDM'ye gitmiş) belge zaten
  // silinmez (deleteBlock); EDM'ye hiç ulaşmamış numara serinin sonundaysa yeniden verilir (2.0.17 + releaseNumber kuralı, değişmez).
  const paperSeriesSet = s => new Set([s.series.paper, s.series.smm, s.series.internal].filter(Boolean));
  // Numara–tarih sırasının tabanı (bütün sıra-tarih denetimleri: kayıt, form ön hesabı, bırakma, gönderim engeli, Düzenle): seride duran son numaralı
  // belge ya da seriden ayrılmış ama BELGESİ DURAN daha büyük numara (e-Belge olarak gönderildi; tarihi o belgenin tarihi). r31e N1 (karar 23.10.2026,
  // 5 dk yetkisi): silinen belgenin numarası kullanılmış kalır (nextNumber floorOf'u sayar) ama TARİHİ sırayı bağlamaz (keptOf) — yanlış (ileri)
  // tarihle kesilip silinen fiş doğru tarihle yeniden kesilebilir; önceden en geç tarihli silinen belge seriyi o güne kilitliyordu. Silinen belgenin
  // geri yüklenmesi sırayı bozacaksa restoreDeleted reddeder. reserved: ileti "sonra e-Belge olarak gönderildi" der.
  function lastIssued(series, year) {
    const last = store.get("SELECT seq, number, issue_date AS issueDate FROM invoices WHERE series = ? AND year = ? AND seq > 0 ORDER BY seq DESC LIMIT 1", series, year) || null;
    const held = keptOf(floorOf(series, year));
    return held && !(last && last.seq >= held.seq) ? { ...held, reserved: true } : last;
  }
  const issuedText = last => `${last.number}${last.reserved ? " (belge sonra e-Belge olarak gönderildi; numara kullanılmış sayılır)" : ""}`;
  function nextNumber(series, year, s = settings()) {
    ensureTestStart(series, year, s);
    const max = store.get("SELECT COALESCE(MAX(seq), 0) AS n FROM invoices WHERE series = ? AND year = ? AND seq > 0", series, year).n;
    const seq = Math.max(max + 1, Number(floorOf(series, year)?.seq || 0) + 1, Number(s.start?.[`${series}${year}`]) || 1);
    if (seq > 999_999_999) throw new HttpError(409, `${series} serisinde ${year} yılı için numara kalmadı.`);
    return { seq, number: `${series}${year}${String(seq).padStart(9, "0")}` };
  }
  // Ayarlar ekranı: bu yıl her serinin sıradaki numarası (kâğıt / iç seri; e-Belge açıksa e-Belge serileri de).
  function nextNumbers(s) {
    const year = Number(today().slice(0, 4));
    const keys = edocEnabled ? Object.keys(s.series).filter(key => key !== "esmm" || esmmEnabled) : ["paper", "smm", "internal"];
    return Object.fromEntries(keys.map(key => [key, { series: s.series[key], year, ...nextNumber(s.series[key], year, s) }]));
  }
  // Test ortamındayken e-Belgenin gerçekte alacağı numara (TEST_SERIES); canlıdaysa boş.
  function testNumbers(s) {
    if (!edocEnabled || liveEnv(s)) return null;
    const year = Number(today().slice(0, 4));
    return Object.fromEntries(Object.entries(TEST_SERIES).filter(([key]) => key !== "esmm" || esmmEnabled).map(([key, series]) => [key, { series, year, ...nextNumber(series, year, s) }]));
  }
  // VUK md. 231 ve GİB: aynı seride numara sırası ile tarih sırası uyuşmalı — yeni fatura serinin son faturasından eski
  // tarihli olamaz (iptal edilmiş numara da sırada yer tutar).
  // 2.4.4 (UX15): numara / tarih çakışmaları kayıtta (writeIssued, editInvoice) ve formun ön hesabında (calc → numberingCheck) AYNI fonksiyonlarla
  // denetlenir — form onaydan önce söyler, kural tek yerde kalır. Asıl güvence işlem içindeki denetimdir (iki kişi aynı anda kaydederse).
  // "Kes, Sonra Gönder" de (numarası gönderimde serinin SONUNA verilir) aynı koşul ve AYNI ileti: ön hesap kullanıcının hangi düğmeye basacağını
  // bilmez; ileti düğmeye göre değişince form ile kayıt farklı konuşuyordu (kâhin I23, 22.10.2026). Son verilen numara seriden ayrılanı da kapsar (lastIssued).
  function chronologyProblem(series, year, date) {
    const last = lastIssued(series, year);
    if (!(last && last.issueDate > date)) return "";
    return `${series} serisinde son belge ${issuedText(last)} ${dayText(last.issueDate)} tarihli; yeni belge daha eski tarihli kaydedilemez (numara ve tarih sırası uyuşmalı). Belge tarihini ${dayText(last.issueDate)} ya da sonrası yapın.`;
  }
  function assertChronology(series, year, date) {
    const problem = chronologyProblem(series, year, date);
    if (problem) fail400(problem, "issueDate", { code: "chronology" });
  }
  // Yeni belgede numarayı program mı verir (kendi serimiz; müşterinin numara vermediği satıştan iade → iç seri) ve hangi seriden.
  const ownNumbered = doc => Boolean(doc.meta.own || (doc.kind === "sale_return" && !doc.number));
  const numberSeriesOf = doc => (doc.meta.own ? seriesFor(doc.kind, doc.profile, doc.settings) : doc.settings.series.internal);
  // e-Belge numarası kayıtta ertelenebilir mi (O1: serinin daha eski numarasız bekleyeni varken numara verilmez).
  const deferableDoc = doc => Boolean(edocEnabled && doc.meta.own && sendKind(doc.kind, doc.profile) && doc.profile !== "KAGIT");
  // Elle yazılan numara (alış, müşterinin iade faturası): aynı caride aynı türde kayıtlı belge numarası.
  function duplicateProblem(doc, invoiceId = "") {
    if (!doc.number) return "";
    const twin = store.get("SELECT number, issue_date AS issueDate FROM invoices WHERE account_id = ? AND kind = ? AND number = ? AND status = 'issued' AND id <> ?", doc.account.id, doc.kind, doc.number, invoiceId || "");
    return twin ? `${doc.number} numaralı ${doc.meta.label.toLocaleLowerCase("tr-TR")} bu caride ${dayText(twin.issueDate)} tarihiyle zaten kayıtlı.` : "";
  }
  // Düzenle'de tarih: numara, seri, yıl değişmez; yeni tarih numaranın serideki yerine uymalı.
  function editChronologyProblem(existing, doc) {
    const own = INVOICE_KINDS[existing.kind].own || existing.seq > 0;
    if (!own || doc.date === existing.issueDate) return "";
    if (!(existing.seq > 0) && existing.eStatus === "waiting" && doc.profile !== "KAGIT") {
      // Dar kontrol 2.4.3 (D4): numarasız bekleyen belge (Kes, Sonra Gönder) numarasını gönderimde serinin SONUNA alır. Tarih denetimi o konuma
      // göre: serinin son numaralı belgesinden eski olamaz; ileri almak serbesttir. (Önceden seq = 0 için "sonraki belge" serinin İLK numaralısı
      // okunuyordu; kalıcı kronoloji engelli belgenin tarihi ileri alınamıyordu.)
      const series = seriesFor(existing.kind, doc.profile, settings());
      const last = lastIssued(series, Number(doc.date.slice(0, 4)));
      return last && doc.date < last.issueDate ? `${series} serisinde son gönderilen belge ${issuedText(last)} ${dayText(last.issueDate)} tarihli; numarası gönderimde verilecek bu belge ondan eski tarihli olamaz (numara ve tarih sırası).` : "";
    }
    // Numara sırası ile tarih sırası uyuşmalı (VUK 231): yeni tarih, serideki önceki ve sonraki belgenin arasında kalmalı.
    let prev = store.get("SELECT seq, number, issue_date AS issueDate FROM invoices WHERE series = ? AND year = ? AND seq > 0 AND seq < ? ORDER BY seq DESC LIMIT 1", existing.series, existing.year, existing.seq);
    let next = store.get("SELECT seq, number, issue_date AS issueDate FROM invoices WHERE series = ? AND year = ? AND seq > ? ORDER BY seq LIMIT 1", existing.series, existing.year, existing.seq);
    // Seriden ayrılmış ama belgesi duran en büyük numara (lastIssued) belgenin komşusuysa o da sırada yer tutar; silinen belgenin tarihi tutmaz (r31e N1).
    const kept = existing.seq > 0 ? keptOf(floorOf(existing.series, existing.year)) : null;
    if (kept) {
      const held = { ...kept, reserved: true };
      if (held.seq < existing.seq && !(prev && prev.seq >= held.seq)) prev = held;
      if (held.seq > existing.seq && !(next && next.seq <= held.seq)) next = held;
    }
    if (doc.date.slice(0, 4) !== String(existing.year)) return `Numara ${existing.year} yılına ait; tarih başka yıla alınamaz.`;
    if (prev && doc.date < prev.issueDate) return `Önceki belge ${issuedText(prev)} ${dayText(prev.issueDate)} tarihli; bu belge ondan eski tarihli olamaz (numara ve tarih sırası).`;
    if (next && doc.date > next.issueDate) return `Sonraki belge ${issuedText(next)} ${dayText(next.issueDate)} tarihli; bu belge ondan yeni tarihli olamaz (numara ve tarih sırası).`;
    return "";
  }
  // Dönem kilidi: kayıttaki denetimin KENDİSİ (period.assertOpen) çağrılır; yalnız iletisi alınır.
  function lockProblem(date, what) {
    try {
      period?.assertOpen(date, what);
      return "";
    } catch (error) {
      // 2.5.2 D4a tur 1: devir tabanı (409 devir-closed) da formun sorunudur (iletisi kullanıcıya aynen).
      if (error?.extra?.code === "period-locked" || error?.extra?.code === "devir-closed") return error.message;
      throw error;
    }
  }
  // Formun ön hesabı (calc): kaydet/gönder onayından ÖNCE, kaydetmeden ve ağa çıkmadan — writeIssued / editInvoice'ın sırası ve dallarıyla.
  // problems: kaydı kesin reddedecek çakışmalar (dönem kilidi, numara/tarih sırası, elle numara çakışması).
  // orderHold: numara kayıtta verilmeyecek (aynı seride daha eski tarihli gönderilmemiş belge var; belge numarasız Gönderilecekler'e girer).
  function numberingCheck(doc, existing = null) {
    const problems = [];
    const push = text => text && problems.push(text);
    if (existing) {
      push(lockProblem(existing.issueDate, "Bu fatura"));
      push(lockProblem(doc.date, "Fatura"));
      if (INVOICE_KINDS[existing.kind].own || existing.seq > 0) push(editChronologyProblem(existing, doc));
      else push(duplicateProblem(doc, existing.id));
      return { problems, orderHold: null };
    }
    push(lockProblem(doc.date, "Fatura"));
    if (!ownNumbered(doc)) {
      push(duplicateProblem(doc));
      return { problems, orderHold: null };
    }
    const series = numberSeriesOf(doc);
    const year = Number(doc.date.slice(0, 4));
    push(chronologyProblem(series, year, doc.date));
    const count = !problems.length && deferableDoc(doc) ? olderPending(series, year, doc.date) : 0;
    return { problems, orderHold: count ? { count, text: orderText(count, "Belge numarasız Gönderilecekler'e eklenecek") } : null };
  }

  // ---------- Kesme (tek işlem bloğu) ----------
  const stockKind = kind => INVOICE_KINDS[kind].stock;
  const stockReason = kind => (kind === "sale_return" ? "return" : kind === "purchase_return" ? "preturn" : "");
  const inflow = kind => ["sale", "smm", "purchase_return"].includes(kind);
  // Kayıtlı kalemin gider türü yeniden yollanırken: türü boş yazılmış ama 770'te duran eski kalem "Diğer Giderler"dir (hesabı değişmez); 770.90'daki boş kalır.
  const savedExpense = line => line.expenseCode || (line.glAccount === "770" ? "other" : "");
  const lineTryNet = (line, rate) => (rate === 1 ? line.net : Math.round(line.net * rate));
  // Alış kaleminin ürün kartına Alış Fiyatı olarak yazılan birim maliyeti (TL, dört hane).
  const cardPriceOf = (netMinor, rate, qty) => (qty > 0 ? Math.round((lineTryNet({ net: netMinor }, rate) / 100 / qty) * 10000) / 10000 : 0);
  // 2.5.4: satış kaleminin maliyeti satış anındaki alış fiyatıdır (kârlılık raporu) — Düzenle'de aynı ürünün kayıtlı maliyeti kalır; maliyeti hiç yazılmamış (0) kalem kartın bugünkü fiyatını alır.
  const saleCostOf = (itemId, recorded) => recorded.get(itemId)?.cost || Number(stock()?.invoiceStock?.itemFor(itemId)?.unitPrice) || 0;
  // 2.5.4: Düzenle yeni bir alış değildir — kartın Alış Fiyatı yalnız bu faturadaki fiyat değiştiyse ve kart hâlâ bu faturanın fiyatını taşıyorsa yenilenir (0: yazılmaz). Eski alış açılıp
  // kaydedilince sonraki alışın ya da elle yazılanın yerine eski fiyat geçiyordu. Faturaya yeni eklenen ürün yeni alış sayılır.
  // 2.5.8 (S-258-25 = A): aynı fiyattan daha yeni günlü alış varsa kart onundur; eski faturanın düzeltmesi yazmaz.
  function editedCardPrice(edit, itemId, price, previous) {
    if (!previous) return price;
    if (edit.rebought.has(itemId)) return 0;
    const card = Number(stock().invoiceStock.itemFor(itemId).unitPrice) || 0;
    return price !== previous.price && samePrice(card, previous.price) ? price : 0;
  }

  // edit (v2.0.16): kaydedilmiş belgenin satırı; numara, seri, ETTN ve ilk kayıt bilgisi korunur, çağıran (editInvoice)
  // aynı işlemde önce eski etkileri geri alır.
  // ---------- İade ↔ taksit kartı (v2.0.24) ----------
  // Asıl faturanın açığı ve onu kapsayan Mevcut Borç kartlarının payı (kart kimliği → tutar).
  function coverState(originalId) {
    const row = store.get("SELECT id, account_id AS accountId, try_payable AS tryPayable, plan_id AS planId, payment_json AS paymentJson FROM invoices WHERE id = ?", originalId);
    if (!row || !plans()?.shrinkPlan) return null;
    // Ç5-B: kart / bağ defteri (lib/invoice-settle.mjs) — TYK görünümü değil (settledFor; kart tutarı bağsız dağılımdan etkilenmez).
    const state = settledFor(row);
    // Devredilmiş dosyada kartın içine aldığı borçlar devrin geçmişiyle birlikte seçilir (devirli = devirsiz); geçmişi olmayan dosyada bugünkü gibi.
    const coveredBy = pastCoverState(row.accountId, row.id)?.coveredBy || state.coveredBy;
    return { row, open: Number(state.open) || 0, excess: Number(state.excess) || 0, coveredBy: { ...(coveredBy || {}) }, closers: state.closers || [] };
  }
  // 2.5.5 (S-KD3-3 = a: devirli = devirsiz): asıl faturası arşivde olan iadenin kapsam durumu — aynı kapama defteri, devrin geçmişiyle birleşik girdiden (lib/devir/history.mjs mergeHistory). Geçmişi
  // olmayan (2.5.4 ve öncesiyle devredilmiş) dosyada null: iade bugünkü gibi yazılır.
  // İptal edilecek faturayı içine almış Mevcut Borç kartları: [kart kimliği, pay]. İptalle faturanın Mahsup Et fişleri de kalkar; kartlar o fişler yokmuş gibi okunur (tamamı mahsupla kapanmış faturanın
  // kartı borç sırasında borçsuz görünür, yine de o işin kartıdır).
  function coversAtCancel(row, user) {
    const own = offset => offset.invoiceId === row.id || (offset.counterType === "invoice" && offset.counterId === row.id);
    const input = accountSettleInput(row.accountId, ledgerFor(row.accountId), today(), { withDue: true });
    if (!(input.offsets || []).some(own)) return plans().invoiceCovers(row.accountId, row.id, coverState(row.id)?.coveredBy, user);
    const bare = { ...input, offsets: input.offsets.filter(offset => !own(offset)) };
    return plans().invoiceCovers(row.accountId, row.id, settle(bare).get(row.id)?.coveredBy, user, buildObligations(withExtras(bare, obligationExtras(row.accountId), row.accountId))?.coverage);
  }
  function pastCoverState(accountId, archiveId) {
    if (legacyClosing || !plans()?.shrinkPlan) return null;
    const { devir, lines, invoices, links, chequeEvents, reversals, offsets, dueDates, today: day } = withExtras(accountSettleInput(accountId, ledgerFor(accountId), today()), obligationExtras(accountId, null, { history: "all" }), accountId);
    const state = devir ? settle({ lines, invoices, links, chequeEvents, reversals, offsets, dueDates, today: day }).get(archiveId) : null;
    return state ? { past: true, row: { id: archiveId, accountId, planId: "" }, coveredBy: { ...(state.coveredBy || {}) } } : null;
  }
  const originalStateOf = (original, accountId) => (original?.archived ? pastCoverState(accountId, original.id) : original?.id ? coverState(original.id) : null);
  // 2.5.2 KİLİT TUR 4b-3 — BM 2: S-KS35-2 = A (KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — "kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ
  // kartını da küçültmez; iade L itibarıyla açık kısmı en eski taksitten kapatır") + S-KLDK-2 = A (iade kilitten sonra bağlanan tahsilat gibi — kapsayan Mevcut Borç kartı da) + S-K4B2-3 = A
  // (KULLANICI 05.12.2026 03:35 UTC, AYNEN: "önerini uygula" — "2.5.1'in kilitten sonra yazdığı iadede küçülttüğü kart OLDUĞU GİBİ kalır; yama YALNIZ 2.5.2'de yazılan iadeye").
  // İŞARET: 2.5.2'nin yazdığı her satıştan iade belgesinin ödeme alanında `lockAwareReturn: true` (retarget yazar; Düzenle'de ESKİ belgeden taşınır, yeni eklenmez — şema değişmez). İşaretsiz
  // iade (2.5.1 ve öncesi) bugünkü kuralla (kartı küçültmüş olabilir; geri büyütülmez). Kural (tek borç sırasıyla AYNI ölçü — lib/obligation-queue.mjs bondLockOf: bağın tarihi + güncel kilit
  // zinciri): L = iadenin gününden önceki son kilit günü dolu ve asıl fatura ≤ L.
  // 2.5.2 KİLİT TUR 4b-4 — S-K4B3-2 = B (KULLANICI 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — "kural yalnız iade kilit VARKEN yazıldıysa uygulansın (kilitsizken yazılan iade eskisi gibi
  // kartı küçültür)"): işaret YAZIM ANINDA verilir — yeni iadede true YALNIZ o anda kural içindeyse (iadenin günü için geçerli kilit L dolu ve asıl fatura ≤ L); değilse false (2.5.2 yazdı,
  // kural dışı: sonradan konan kilit kartı geri büyütmez — NASIL BOZULUR #17). Düzenle'de işaret ESKİ belgeden taşınır (ilk yazılış). 2.5.1'in iadesinde alan YOK (null; S-K4B2-3 = A).
  // Yeniden hesapta kural: işaret true VE güncel kilit zinciri hâlâ kapsıyor (kilit kalkınca / geri alınınca kural düşer — KS35-1 = A, 4b-3 #12).
  const LOCK_AWARE = "lockAwareReturn";
  // İadenin taksit kartlarında yaptığı kesimin kaydı (payment_json alanları; 2.5.5 G7: iadenin yalnız açıklaması düzeltilince aynen taşınır).
  const RETURN_CUT_FIELDS = [LOCK_AWARE, "coverCuts", "coverCutItems", "ownCutItems", "ownCut", "ownCutTail", "keptCovers", "keptCoverItems", "keptFreed", "keptCut", "keptSplits", "heldCutItems", "coverFreed"];
  const returnCutsOf = json => Object.fromEntries(Object.entries(parseJson(json, {})).filter(([key]) => RETURN_CUT_FIELDS.includes(key)));
  const hasCuts = (json, ...keys) => {
    const payment = parseJson(json, {});
    return keys.some(key => Object.keys(payment[key] || {}).length > 0);
  };
  const lockMarkOf = json => {
    const value = parseJson(json, {})[LOCK_AWARE];
    return value === true || value === false ? value : null;
  };
  const lockAwareOf = json => lockMarkOf(json) === true;
  const underLock = (bond, originalDay, returnDay) => {
    const lock = bond(returnDay);
    return Boolean(lock && originalDay && originalDay <= lock);
  };
  const bondLockNow = () => {
    let now = "";
    try {
      now = String(store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "");
    } catch {
      now = "";
    }
    // Devrin koyduğu kilit denetim izinde yoktur; borç sırası onu ekleyerek okur (obligation-input.mjs extras.devirLockAt), kartın sınırı da: yoksa Ocak kilitlenince devirden sonraki iade unutulur.
    return bondLockOf({ lockAt: lockResolver({ devir: true }), lockNow: /^\d{4}-\d{2}-\d{2}$/.test(now) ? now : "" });
  };
  // Asıl faturaya bağlı, kuralına giren (işaretli, kilitten sonra, fatura kilitli dönemde) etkin iadeler → iade kimliği kümesi. exceptId: sorulan tek iade (retarget) için.
  // 2.5.3 P1f (hız — ders 47; temiz 100 binde Cari Listesi ~17 sn, WhatsApp alıcı listesi ~18–20 sn idi): tür / durum kolonları tekli + ile kapatılır — istatistiksiz planlayıcı idx_invoices_status'a kayıp her
  // çağrıda bütün etkin iadeleri dolaşıyordu; asıl fatura kimliğiyle idx_invoices_original'dan okunur (aynı koşullar, aynı satırlar).
  function lockKeptReturns(originalId, only = "") {
    const rows = store.all("SELECT id, issue_date AS date, payment_json AS j FROM invoices WHERE +kind = 'sale_return' AND +status = 'issued' AND original_id = ?" + (only ? " AND id = ?" : ""), ...(only ? [originalId, only] : [originalId])).filter(row => lockAwareOf(row.j));
    if (!rows.length) return new Set();
    const day = String(store.get("SELECT issue_date AS d FROM invoices WHERE id = ?", originalId)?.d || "");
    const bond = bondLockNow();
    const out = new Set();
    for (const row of rows) if (underLock(bond, day, row.date)) out.add(row.id);
    return out;
  }
  // Kuralına giren iadelerin kartın hedefindeki payı (kart / bağ defteri). closed: asıl faturaya mahsup edilen kısım (asıl faturanın kapatanları — iadenin cari satırı).
  // 2.5.2 UD #4586 (S-UD4586-1 = A — KULLANICI 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ..."; S-KS35-2 = A): excess — iadenin (kendi geri ödemesinden sonra) asıl faturanın açığını
  // AŞAN kısmı (1. adımdan sonra kalan parası; K1 gereği en eski borca / iade açığına gider) asıl faturanın excess'ine girer; o da hedeften DÜŞÜLMEZ (önceden düşülüyordu: kart
  // küçülüyor, artan < kapatılan iken faturada hayalet açık taksit kalıyordu). Artan = iadenin alacağı − iadenin kendi kapatanlarından en eski borç sırası ('auto') DIŞINDAKİLER
  // (adım R geri ödemesi + 1. adımda asıl faturayı kapatan). excess payı faturanın excess'iyle sınırlı: iadeden GELMEYEN fazla (iadeden önce fazla ödenmiş fatura) bugünkü gibi düşülür.
  // Kart bu kadarını tutmaya devam eder (kuralına giren iade hiç yazılmamış gibi).
  const keptMemo = new WeakMap(); // aynı durum nesnesi için bir kez (ownTarget iki payı ayrı okur)
  function lockKept(state) {
    const none = { closed: 0, excess: 0 };
    if (!state?.row?.id) return none;
    if (keptMemo.has(state)) return keptMemo.get(state);
    const out = lockKeptOf(state);
    keptMemo.set(state, out);
    return out;
  }
  const lockKeptAmount = state => lockKept(state).closed;
  const lockKeptExcess = state => lockKept(state).excess;
  // 2.5.2 UD #4586 devam 4 (ud4586e — S-UD4586-4 = A, BM-UD4586E-K8): iade başına iki terim (asıl faturayı kapatan kısım closed, açığı aşan artan over) ayrı işlevde — lockKeptOf
  // toplamları buradan (DAVRANIŞ AYNEN: aynı sorgular, aynı toplama sırası); kilit kalkınca kesim kaydının bölüşümü (relockOwnCards) ve kartın kendi hesabındaki pay (ownCardHeld) da.
  function keptParts(state, ids) {
    const out = [];
    for (const id of ids) {
      const credits = store.all("SELECT id, amount FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind <> 'out'", id);
      const lineIds = new Set(credits.map(entry => entry.id));
      const closed = (state.closers || []).filter(closer => lineIds.has(closer.id)).reduce((sum, closer) => sum + (Number(closer.amount) || 0), 0);
      const own = settledFor({ id, accountId: state.row.accountId, tryPayable: 0 });
      if (!Array.isArray(own?.closers)) {
        out.push({ id, closed, over: 0 }); // iadenin kendi durumu yoksa (olmamalı) artan sayılmaz — bugünkü hedef
        continue;
      }
      const used = own.closers.filter(closer => closer.mode !== "auto").reduce((sum, closer) => sum + (Number(closer.amount) || 0), 0);
      out.push({ id, closed, over: Math.max(0, credits.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0) - used) });
    }
    return out;
  }
  function lockKeptOf(state) {
    const none = { closed: 0, excess: 0, parts: [] };
    const kept = lockKeptReturns(state.row.id);
    if (!kept.size) return none;
    let closed = 0;
    let over = 0;
    const parts = keptParts(state, kept);
    for (const part of parts) {
      closed += part.closed;
      over += part.over;
    }
    return { closed: roundMoney(closed), excess: roundMoney(Math.min(Math.max(0, Number(state.excess) || 0), over)), parts };
  }
  // İade (kaydı, düzenlemesi, iptali) sonrası asıl faturayı taksitlendiren kart yeni duruma getirilir:
  //  - faturanın kendi kartının kalanı = faturanın açığı (küçülür; iade azaldıysa/iptal edildiyse fatura kalanına kadar büyür);
  //  - kapsayan Mevcut Borç kartı, faturadaki payı ne kadar azaldıysa o kadar küçülür. Küçülen tutar iade belgesinde
  //    (payment_json.coverCuts) saklanır; iade iptal edilince ya da düzenlenince kart aynı tutarda geri büyür.
  // Başka kartlara dokunulmaz. Aynı veri tabanı işleminin içinde çalışır.
  // Parası geri verilen iade (nakit/banka/POS iadesi) müşterinin borcunu düşürmez: iadenin geri ödenen kısmı iade belgesini kapatır, asıl
  // faturaya mahsup edilmez (v2.1.0 K1, lib/invoice-settle.mjs adım R). Kart bu tutar kadar küçülmez (gözden geçirme G1).
  const refundOf = returnId => roundMoney(store.all("SELECT amount FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'out'", returnId).reduce((sum, row) => sum + (Number(row.amount) || 0), 0));
  const refundsFor = originalId => roundMoney(store.all("SELECT id FROM invoices WHERE kind = 'sale_return' AND status = 'issued' AND original_id = ?", originalId).reduce((sum, row) => sum + refundOf(row.id), 0));
  // v2.1.0 (Canlı Hata 2, 2.0.24 G1'in gerilemesi; K1): hedef = max(0, imzalı açık). İmzalı açık = fatura − (peşin + kart tahsilatı +
  // çek/senet + iadelerin mahsup edilen kısmı); faturaya bağlı ödemeler faturayı aşınca eksidir (açık 0'da kırpılmaz). Faturanın açığı aynı
  // kuralla hesaplanır: kartın kalanı = faturanın açığı. 2.0.24–2.0.26'da hedef = açık(0'da kırpılı) + geri ödenen idi (peşinli taksitli
  // faturada malın tamamı iade edilip peşin geri ödenince kart yeniden büyüyordu); K1'e kadar açık geri ödenen iadeyi de düşüyor, hedef
  // geri ödemeyi geri ekliyordu (fatura 360 ↔ kart 600).
  function ownTarget(originalId) {
    const state = coverState(originalId);
    // 2.5.2 KİLİT TUR 4b-3 — BM 2 (S-KS35-2 = A, S-K4B2-3 = A): kilitten sonra yazılmış işaretli iadenin mahsubu hedeften DÜŞÜLMEZ; UD #4586 (S-UD4586-1 = A): açığı aşan artanı da
    // (yukarıda lockKept).
    return roundMoney(Math.max(0, (state?.open ?? 0) + lockKeptAmount(state) - ((state?.excess ?? 0) - lockKeptExcess(state)) + (legacyClosing ? refundsFor(originalId) : 0)));
  }
  // 2.5.2 UD #4586 devam 4 (ud4586e — BM-UD4586E-K8, BAŞ MİMAR KARARI; S118 = B: sınır, soru ve önerilen tutar kartın KENDİ hesabından): kilitli hâlde kartın faturasına bağlı, kuralına giren
  // (işaretli, GÜNCEL kilitle tutulan) iadelerin kartta TUTULAN payı — ownTarget'ın kilitli hedefe eklediği MEVCUT lockKept (closed + excess; iade başına keptParts), yeni formül yok. Kartın kendi
  // hesabı (routes/plans.mjs assertRoom ve tek kartın ayrıntısı) bu payı iadenin gününde kartı kesmiş sayar (2.5.1'de iade kartı keserdi). Önce TEK sorgu: kart bir etkin faturanın KENDİ kartı ve
  // o faturanın etkin İŞARETLİ satış iadesi var mı — değilse null, ağır durum hesabı yok (ders 47). Kilit kuralı yoksa (kilit kalkınca — çift sayım yok) null. Yalnız tek kart için çağrılır.
  // Dönüş { invoiceId, held, returns: [{ id, date, amount }] } — iadeler yazım sırasıyla (rowid), tutarların toplamı held (excess sınırı sondan düşer).
  // 2.5.3 P1b — KS41-2 = B / KS42-1 = A (KULLANICI KARARLARI 12.12.2026 07:57 / 10:43 UTC): Mevcut Borç kartı, içine aldığı faturaya kilit VARKEN yazılmış (kuralına giren) ve kilidin
  // HÂLÂ kapsadığı iadesi varsa SINIFTADIR (iade belgesinin keptCovers alanı — retarget yazar). Yalnız yazma yolunda (assertRoom) okunur: carinin iade belgeleri tek sorgu.
  // Dönüş: sınıfın iade belgesinin kimliği (ilk — yazım sırasıyla) ya da "" (sınıf dışı).
  const keptPlansOf = payment => (Array.isArray(payment?.keptCovers) ? payment.keptCovers : payment?.keptCovers && typeof payment.keptCovers === "object" ? Object.keys(payment.keptCovers) : []);
  function coverKeptClass(planId) {
    const plan = store.get("SELECT account_id AS accountId, covers_balance AS covers, invoice_id AS invoiceId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!plan?.covers || plan.invoiceId || !plan.accountId) return "";
    // Asıl fatura arşivdeyse günü iadenin arşiv başvurusunda (devirli = devirsiz).
    const rows = store.all("SELECT r.id, r.issue_date AS date, r.payment_json AS j, r.original_id AS originalId, o.issue_date AS od FROM invoices r LEFT JOIN invoices o ON o.id = r.original_id WHERE r.account_id = ? AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%keptCovers%' ORDER BY r.rowid", plan.accountId);
    const past = pastCoverKept(store, plan.accountId, planId);
    if (!rows.length && !past.length) return "";
    const bond = bondLockNow();
    const hit = rows.find(row => lockAwareOf(row.j) && keptPlansOf(parseJson(row.j, {})).includes(planId) && underLock(bond, String(row.od || archiveRefOfReturn(row.id, row.originalId)?.date || ""), String(row.date || ""))) || past.find(row => underLock(bond, row.originDay, row.date)); // 2.5.8 (ET-06): iade de arşivde
    return hit ? hit.id : "";
  }
  // Sınıftaki kartın GÖRÜNEN Kalan'ı (TL): tek kuyrukta kartın taksitlerinin kalanı (iadenin ve kart seçilmeden alınan paranın kapattığı düşülmüş). Sınıf dışında null (bugünkü sınır).
  // Dönüş { left, returnId } — returnId: 'Fazlasını Avans Yaz'lı tahsilatın bölünmesinin yazılacağı iade belgesi (keepSplit).
  function coverKeptLeft(planId) {
    const returnId = legacyClosing ? "" : coverKeptClass(planId);
    if (!returnId) return null;
    const accountId = store.get("SELECT account_id AS a FROM plans WHERE id = ?", planId)?.a;
    let map = null;
    try {
      map = obligationsOf(accountId, () => ledgerFor(accountId))?.installments?.get(planId) || null;
    } catch {
      map = null;
    }
    if (!map) return null;
    let sum = 0;
    for (const [key, row] of map) if (key !== "back") sum += Math.max(0, Number(row?.remaining) || 0);
    return { left: roundMoney(sum), returnId };
  }
  // 2.5.3 P1c — KS42-2 = A / KS43-2 = A (KULLANICI KARARLARI 12.12.2026 10:43 / 15:54 UTC): sınıftaki karta 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tahsilat YAZILDIĞI ANDA bir kez bölünür —
  // karta bağlanan (görünen Kalan) iade belgesinin keptSplits alanına (taksit hareketi → TL); fazla carinin avansıdır. Kilit kalksa ya da iade iptal edilse de bölünme DEĞİŞMEZ (kuyruk —
  // lib/obligation-queue.mjs splitsOf — kaydı iptal edilmiş iade belgesinden de okur). Taksit hareketinin yazıldığı işlemde çağrılır (routes/plans.mjs POST entries).
  function keepSplit(returnId, entryId, bound) {
    if (!returnId || !entryId) return;
    const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j, {});
    const splits = payment.keptSplits && typeof payment.keptSplits === "object" && !Array.isArray(payment.keptSplits) ? payment.keptSplits : {};
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, keptSplits: { ...splits, [entryId]: roundMoney(Math.max(0, Number(bound) || 0)) } }), returnId);
  }
  // 2.5.3 P1f (hız — ders 47): kartın, işaretli etkin iadesi olan etkin faturası İADE TARAFINDAN okunur — etkin satış iadeleri durum / tür dizininden, asıl fatura birincil anahtarla
  // (CROSS JOIN: sıra planlayıcıya bırakılmaz). Fatura tablosunda kart sütununun dizini yok: fatura tarafından okuma her çağrıda bütün etkin faturaları, iade tarafı da (yanlış dizinle)
  // bütün etkin iadeleri dolaşıyordu (temiz 100 binde kart başına ~34 ms → ~11 ms; 12.084 kartta üç biçim aynı sonuç). Koşullar AYNEN; birden çok fatura varsa ilki tür ve yazım sırasıyla
  // (önceki planın idx_invoices_status sırası — açıkça yazıldı). Liste yolu (heldInvoicesOf) aynı sorguyu kart kümesiyle TEK kez koşar.
  const heldInvoiceSql = planWhere => `SELECT i.plan_id AS planId, i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = 'sale_return' AND r.status = 'issued'
      AND i.status = 'issued' AND ${planWhere} AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.${LOCK_AWARE}') END) = 'true' ORDER BY i.kind, i.rowid`;
  // pre: liste yolunun TEK sorguda okuduğu fatura (heldInvoicesOf — { invoiceId: kimlik | null }); verilmezse kart başına okunur.
  function ownCardHeld(planId, pre = null) {
    if (!planId) return null;
    const row = pre ? (pre.invoiceId ? { id: pre.invoiceId } : null) : store.get(`${heldInvoiceSql("i.plan_id = ?")} LIMIT 1`, planId);
    if (!row) return archivedCardHeld(planId);
    if (!lockKeptReturns(row.id).size) return null;
    const state = coverState(row.id);
    if (!state) return null;
    const kept = lockKept(state);
    const held = roundMoney(kept.closed + kept.excess);
    if (!(held > 0.005) || !kept.parts?.length) return null;
    const order = new Map(store.all("SELECT id, rowid AS rid, issue_date AS date, payment_json AS j FROM invoices WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(kept.parts.map(part => part.id))).map(r => [r.id, r]));
    const parts = [...kept.parts].sort((a, b) => (order.get(a.id)?.rid || 0) - (order.get(b.id)?.rid || 0));
    let rest = held;
    const returns = parts.map((part, index) => {
      const amount = index === parts.length - 1 ? rest : roundMoney(Math.min(rest, Math.max(0, part.closed + part.over)));
      rest = roundMoney(rest - amount);
      // 2.5.3 P1: iadenin kesim kaydı (yazıldığı anda kestiği taksitler) — kartın kendi hesabı (routes/plans.mjs heldLedger) o taksitleri keser.
      const items = heldOf(order.get(part.id)?.j, planId);
      return { id: part.id, date: String(order.get(part.id)?.date || ""), amount, ...(items ? { items } : {}) };
    });
    return { invoiceId: row.id, held, returns: returns.filter(item => item.amount > 0.005) };
  }
  // 2.5.3 P1f (hız — ders 47): ownCardHeld'in kart başına ilk okuması, kart listesi için TEK sorguda (Cari Listesi / WhatsApp alıcı listesi — tutulan payı olan kartlar): planId → fatura
  // kimliği. Koşullar ve seçim ownCardHeld'deki tek kart okumasıyla AYNI; listede bulunmayan kart null (ownCardHeld arşiv yoluna gider — tek kart okumasındaki gibi).
  function heldInvoicesOf(planIds) {
    const out = new Map();
    const list = [...(planIds || [])].filter(Boolean);
    if (!list.length) return out;
    for (const row of store.all(heldInvoiceSql("i.plan_id IN (SELECT value FROM json_each(?))"), JSON.stringify(list))) {
      if (!out.has(row.planId)) out.set(row.planId, row.id);
    }
    for (const id of list) if (!out.has(id)) out.set(id, null);
    return out;
  }
  // 2.5.3 P1 — B 259: işaretli (lockAwareReturn: true) etkin iadesi olan etkin faturaların kartları — tek sorgu (cari listesi kartın kendi kalanını yalnız bunlarda tutulan payla okur).
  // 2.5.3 P1c — B 259'un DEVİRLİ kartı (devirli = devirsiz, BM-UD4586-DVR-1 = A; P1 raporu §11 (4)): devirli dosyada kartın faturası arşivde (canlı dosyada satırı yok) → yukarıdaki birleştirme
  // o kartı bulamıyordu, Cari Listesi kartın kendi kalanını tutulan paysız (Toplam − ödenen) okuyordu (test/p1c-b259-devirli-253: devirli 900 ≠ devirsiz 600). Arşivdeki faturaya yazılmış
  // işaretli etkin iadelerin arşiv başvurusundan (archive_refs — archivedCardHeld ile aynı ilişki) o faturanın kartı da eklenir. Önce iade tarafı (devirsiz dosyada boş — ikinci sorgu yok).
  // 2.5.3 P1e (madde 1; ders 47 — test/banka-210-kapi-plan): carilerin kimlik listesi (JSON dizi; Cari Listesi'nin ids'li çağrısı — kapının süzgeç yolu, kartın bakiye / sınır okuması) verilirse
  // yalnız o carilerin faturalarından okunur: önce carinin faturaları (idx_invoices_account), sonra her birinin iadesi (idx_invoices_original); durum / tür kolonları tekli + ile kapatılır
  // (istatistiksiz planlayıcı idx_invoices_status'a kayıp bütün iade kümesini dolaşıyordu). Sonuç kümesi listesiz çağrının o carilerin kartlarıyla kesişimidir (kart faturanın carisinde
  // açılır; eşdeğerlik test/p1e-kapi-plan-esdegerlik-253). Listesiz çağrı (bütün Cari Listesi) AYNEN.
  function keptPlanIds(accountsJson = null) {
    const scoped = typeof accountsJson === "string" && accountsJson !== "";
    const out = new Set((scoped
      ? store.all(`SELECT DISTINCT i.plan_id AS planId FROM invoices i CROSS JOIN invoices r ON r.original_id = i.id WHERE i.account_id IN (SELECT value FROM json_each(?)) AND +i.status = 'issued'
        AND i.plan_id <> '' AND +r.kind = 'sale_return' AND +r.status = 'issued' AND r.payment_json LIKE '%"${LOCK_AWARE}":true%'`, accountsJson)
      : store.all(`SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return'
      AND r.status = 'issued' AND r.payment_json LIKE '%"${LOCK_AWARE}":true%'`)).map(row => row.planId));
    try {
      const archived = (scoped
        ? store.all(`SELECT DISTINCT a.archive_id AS a FROM invoices r CROSS JOIN archive_refs a ON a.src_table = 'invoices' AND a.src_id = r.id WHERE r.account_id IN (SELECT value FROM json_each(?))
          AND +r.kind = 'sale_return' AND +r.status = 'issued' AND r.payment_json LIKE '%"${LOCK_AWARE}":true%' AND a.field = 'original_id' AND a.archive_id <> ''`, accountsJson)
        : store.all(`SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> ''
        AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"${LOCK_AWARE}":true%'`)).map(row => row.a);
      if (archived.length) for (const row of store.all("SELECT DISTINCT src_id AS planId FROM archive_refs WHERE src_table = 'plans' AND field = 'invoice_id' AND archive_id IN (SELECT value FROM json_each(?))", JSON.stringify(archived))) out.add(row.planId);
      for (const id of pastHeldPlans(store, scoped ? accountsJson : null)) out.add(id);
    } catch {
      // arşiv başvurusu tablosu yoksa (çok eski dosya) devirli kart yoktur
    }
    return out;
  }
  // 2.5.3 P1 — B 261 (BAŞ MİMAR KARARI, dk-ud4586e B-1; devirli = devirsiz — BM-UD4586-DVR-1 = A): devirli dosyada kartın faturası arşivde (canlı dosyada satırı yok) → tutulan pay arşivdeki
  // faturaya yazılmış işaretli etkin iadelerden (archive_refs; asıl faturanın günü başvurunun doc_date'i): kuralı GÜNCEL kilitle (asıl fatura ≤ iadenin gününden önceki kilit — devirsizdeki
  // lockKeptReturns ölçüsü). Arşivdeki fatura canlı dosyada kapatılmadığı için iadenin tamamı (parası geri verilen kısmı düşülerek — refundOf; geri ödeme borcu düşürmez) kartın payıdır;
  // heldLedger kartın kalanıyla sınırlar. Önceden pay yoktu: K8 kartın kendi kalanını aşan tahsilatı kabul ediyor, fazlası eski borcu kapatıyordu.
  function archivedCardHeld(planId) {
    let ref = null;
    try {
      ref = store.get("SELECT r.archive_id AS a, r.doc_date AS day, p.account_id AS accountId FROM archive_refs r JOIN plans p ON p.id = r.src_id WHERE r.src_table = 'plans' AND r.src_id = ? AND r.field = 'invoice_id' AND r.archive_id <> ''", planId);
      if (!ref) return null;
      const rows = store.all(`SELECT i.id, i.issue_date AS date, i.payable_total AS amount, i.payment_json AS j, r.doc_date AS originDay FROM archive_refs r JOIN invoices i ON i.id = r.src_id
        WHERE r.src_table = 'invoices' AND r.field = 'original_id' AND r.archive_id = ? AND i.kind = 'sale_return' AND i.status = 'issued' ORDER BY i.rowid`, ref.a);
      const bond = bondLockNow();
      // 2.5.8 (ET-06): iade de devredilmiş yıldaysa arşivdedir; kartta tuttuğu pay devrin geçmişinden okunur.
      const returns = pastCardHeld(store, ref.accountId, planId).filter(ret => ret.originalId === ref.a && ret.amount > 0.005 && underLock(bond, String(ref.day || ""), ret.date));
      for (const ret of rows) {
        if (!lockAwareOf(ret.j) || !underLock(bond, String(ret.originDay || ""), ret.date)) continue;
        const amount = roundMoney(Math.max(0, (Number(ret.amount) || 0) - refundOf(ret.id)));
        if (!(amount > 0.005)) continue;
        const items = heldOf(ret.j, planId);
        returns.push({ id: ret.id, date: String(ret.date || ""), amount, ...(items ? { items } : {}) });
      }
      if (!returns.length) return null;
      return { invoiceId: ref.a, held: roundMoney(returns.reduce((sum, ret) => sum + ret.amount, 0)), returns };
    } catch {
      return null;
    }
  }
  // 2.5.0 İzleyen küçük tur (S238 = A; tasarım §19.3): log — kesilen taksitler (iade belgesine ownCutItems olarak yazılır); restore — iade iptalinde o iadenin kestiği taksitler (aynı taksitlere geri).
  // unsplit (2.5.8): iadenin taksitlere bölünmemiş kısımdan (düşen avans) kestiği pay; kartın tutarı büyür, taksit büyümez.
  function ownCard(user, original, touched, note, { log = null, restore = null, unsplit = 0 } = {}) {
    if (!original?.planId) return;
    const p = plans();
    const open = ownTarget(original.id);
    const left = p.leftOf(original.planId);
    if (left > open + 0.005) {
      // 2.5.3 S-KS413-1 = A (KULLANICI KARARI 22.12.2026, AYNEN: "Önerini uygula, kuralı geri al"): iade kartı açık kalan kadar küçültür (2.5.2'deki gibi). Kartı "iade anında ödenmiş görünen" taksitle
      // büyük bırakan KS41-3 = A geri alındı: o ödeme sonradan kalkınca (silme, karşılıksız çek, başka borca kayma) kart iade edilmiş malı borç gösteriyor, taksitlendirilebilecek borç eksik
      // çıkıyordu (Uzun Doğrulama #5899; test/ks413-iade-taksit-253.test.mjs).
      if (p.shrinkPlan(user, original.planId, roundMoney(left - open), note, { log }) > 0) touched.plans.add(original.planId);
    } else if (open > left + 0.005 && p.growForInvoice) {
      const rest = Number(parseJson(original.paymentJson, {}).rest) || 0;
      // v2.1.0 (R5; 2.0.24'ten beri): kart fazla tahsilatlıysa (iade kartı 0'a indirdikten sonra tahsilat almış; ödenen > toplam) eksi
      // kalan da kapanır — büyüme = hedef − imzalı kalan. Önceden kalan 0'da kırpılı okunuyor, kart avansa dönen tahsilat kadar kısa büyüyordu
      // (fatura açığı 1.500 ↔ kartın kalanı 1.000).
      const signed = p.signedLeftOf ? Math.min(left, p.signedLeftOf(original.planId)) : left;
      if (p.growForInvoice(user, original.planId, roundMoney(open - signed), rest, note, { items: restore, unplanned: unsplit })) touched.plans.add(original.planId);
    }
  }
  // Açılış onarımı (v2.1.0, Canlı Hata 2; plan §10.6 düzeni): 2.0.24–2.0.26 eski kuralla (hedef = açık + geri ödenen) yanlış
  // büyümüş ya da küçülmemiş faturaya ait kartlar, dokunulmadıkça yanlış kalırdı. Sessiz, tek işlem, idempotent: yalnız paralı iadesi
  // olan taksitli faturanın etkin kartı; kalan yeni hedeften büyük ve eski kuralın hedefini aşmıyorsa (yani fark bu hatadan) kalan
  // hedefe indirilir (shrinkPlan: yalnız ödenmemiş kısım, son taksitten geriye — 2.5.0 Ç7b tur 3 devam 3, S218 = B: onarım ESKİ YÖNDE keser; karar (4) yalnız yeni küçülmeler
  // içindir). Küçülecek taksitlerden biri kilitli dönemdeyse kart
  // değişmez (kilitli döneme yazılmaz), yalnız sonuçta listelenir. Her değişiklik audit'e (plan.repaired, previous) yazılır.
  //
  // 2.5.0 AH (ders 47; Ç3 ölçümü 06.11: 100.000 satırda açılış 101,7 sn, 1.000.000'da 22 dk'da bitmedi, olay döngüsü boyunca kilitli): aday kart başına
  // coverState → paymentStates → accountSettleInput (carinin bütün defteri + çek olayları tam tarama) ve refundsFor (iade başına iki sorgu) yapılıyordu.
  // DAVRANIŞ AYNEN: aday listesi (aynı SQL, aynı sıra), karar kuralı, kesilen tutar, kilit denetimi, yazım ve iz değişmez. Değişen yalnız okuma:
  //   - geri ödenen iade toplamı bütün adaylar için tek sorguda (repairRefunds: refundOf / refundsFor ile aynı satırlar, aynı sıra, aynı yuvarlama);
  //   - fatura durumu toplu kapamanın kuralıyla, yalnız adayların carileri ve parça parça (repairScreen; "toplu yol = cari başına yol" değişmezi, test/kapama-tek-gecis-245) — yalnız ELEMEK için:
  //     onarım kararı çıkan her aday yazmadan önce cari başına yoldan (coverState, eski kodun okuması) yeniden okunur ve karar onunla yeniden verilir
  //     (yazılan tutar eski yolla birebir); bu açılışta onarım yazılan kartın carisinin ve kartı taşıyan faturaların carisinin sonraki adayları da
  //     cari başına yoldan okunur (toplu sonuç o cariler için bayat). Toplu durum yalnız iadesi geri ödenmiş aday varken bir kez hesaplanır.
  // Eşdeğerlik: test/acilis-onarimi-hiz-250.test.mjs (eski ↔ yeni çıktı, kâhin = taban kodun gerçek çıktısı) + tools/acilis-onarimi-esdegerlik-250.mjs.
  const repairRefunds = () => {
    const perReturn = new Map();
    const originalOf = new Map();
    for (const row of store.all(`SELECT r.original_id AS originalId, r.id AS returnId, e.amount FROM invoices r
      JOIN account_entries e ON e.source = 'invoice' AND e.source_id = r.id AND e.kind = 'out'
      WHERE r.kind = 'sale_return' AND r.status = 'issued' AND r.original_id <> '' ORDER BY r.rowid, e.rowid`)) {
      originalOf.set(row.returnId, row.originalId);
      perReturn.set(row.returnId, (perReturn.get(row.returnId) || 0) + (Number(row.amount) || 0));
    }
    const out = new Map();
    for (const [returnId, sum] of perReturn) {
      const originalId = originalOf.get(returnId);
      out.set(originalId, (out.get(originalId) || 0) + roundMoney(sum));
    }
    for (const [originalId, sum] of out) out.set(originalId, roundMoney(sum));
    return out;
  };
  // Eleme durumu (yalnız verilen faturalar): toplu kapamanın girdisi ve kuralı (settleTables + batchSettleInput + settle; allSettled ile aynı), ama yalnız
  // bu faturaların carileri ve cariler PARÇA PARÇA (REPAIR_CHUNK) — 1.000.000 satırda allPaymentStates bütün carilerin defterini birden belleğe alıp yığını
  // aşıyordu (açılış çökerdi). Kart haritası ve kapama tabloları bir kez; sonuç önbelleğe yazılmaz. Dönüş: fatura kimliği → durum.
  const REPAIR_CHUNK = 400;
  function repairScreen(invoiceIds, { chunk: size = REPAIR_CHUNK } = {}) {
    const out = new Map();
    if (!invoiceIds.length || !accounts()?.allLedgers) return out;
    const wanted = new Set(invoiceIds);
    const accountIds = [...new Set(store.all("SELECT account_id AS accountId FROM invoices WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(invoiceIds)).map(row => row.accountId))];
    const day = today();
    const tables = settleTables();
    const planMap = plans()?.ledgerPlansByAccount ? plans().ledgerPlansByAccount() : new Map();
    const step = Math.max(1, Math.trunc(Number(size)) || REPAIR_CHUNK);
    for (let at = 0; at < accountIds.length; at += step) {
      const chunk = accountIds.slice(at, at + step);
      const ledgers = accounts().allLedgers({ ids: chunk, plans: planMap }).lines;
      for (const accountId of chunk) {
        if (!tables.invoicesOf.has(accountId)) continue;
        for (const [id, state] of settle(batchSettleInput(accountId, ledgers.get(accountId) || [], tables, day))) if (wanted.has(id)) out.set(id, state);
      }
    }
    return out;
  }
  function repairOwnCards({ log = null } = {}) {
    const p = plans();
    if (!p?.shrinkPlan || !p.leftOf) return { fixed: [], locked: [] };
    const actor = { id: "system", role: "admin", display_name: "Açılış onarımı" };
    const lock = period?.lockedUntil?.() || "";
    const rows = store.all(`SELECT DISTINCT i.id, i.number, i.plan_id AS planId FROM invoices i
      JOIN invoices r ON r.original_id = i.id AND r.kind = 'sale_return' AND r.status = 'issued'
      JOIN plans pl ON pl.id = i.plan_id AND pl.deleted_at IS NULL AND pl.status <> 'closed'
      WHERE i.status = 'issued' AND i.plan_id <> ''`);
    const fixed = [];
    const locked = [];
    const refundsOf = rows.length ? repairRefunds() : new Map();
    let batch = null;
    const dirty = new Set();
    const accountOf = invoiceId => store.get("SELECT account_id AS accountId FROM invoices WHERE id = ?", invoiceId)?.accountId || "";
    // İmzalı açık (K1: geri ödenen iade faturadan düşülmez). Yeni hedef = max(0, imzalı açık); eski kuralın (2.0.24–2.0.26) hedefi = o
    // sürümlerin açığı (geri ödenen iade de düşülmüş, 0'da kırpılı) + geri ödenen.
    // 2.5.2 UD #4586 (S-UD4586-1 = A, S-KS35-2 = A; komşu): kuralına giren iadesi olan kartın hedefi ownTarget ile AYNI (lockKept — iade hiç yazılmamış gibi); onarım işaretli
    // iadenin kestirmediği kartı yeniden başlatmada kesmez. Önceden onarım kuralı bilmiyordu (hedef = açık − fazla).
    const decide = (state, refunds, kept = null) => {
      const signed = roundMoney(state.open - state.excess + (legacyClosing ? refunds : 0));
      const held = kept ? roundMoney(kept.closed + kept.excess) : 0;
      return { target: roundMoney(Math.max(0, signed + held)), before: roundMoney(Math.max(0, signed - refunds) + refunds) };
    };
    for (const row of rows) {
      const refunds = refundsOf.get(row.id) || 0;
      if (!(refunds > 0.005)) continue;
      // Eleme: toplu durum (carisi bu açılışta yazılmadıysa ve toplu sonuçta varsa); yoksa cari başına yol. Kuralına giren iadesi olan aday (UD #4586) her zaman cari başına yoldan
      // (lockKept asıl faturanın ve iadenin kapatanlarını okur — toplu durumda yok).
      const keptHere = lockKeptReturns(row.id).size > 0;
      let exact = keptHere || (dirty.size > 0 && dirty.has(accountOf(row.id)));
      let state = null;
      if (!exact) {
        if (!batch) {
          try {
            batch = repairScreen(rows.filter(item => (refundsOf.get(item.id) || 0) > 0.005).map(item => item.id));
          } catch {
            batch = new Map(); // toplu okuma düşerse her aday eski yoldan (cari başına; o yol carinin defter hatasını yutar)
          }
        }
        const found = batch.get(row.id);
        if (found) state = { open: Number(found.open) || 0, excess: Number(found.excess) || 0 };
        else exact = true;
      }
      if (exact) state = coverState(row.id);
      if (!state) continue;
      let { target, before } = decide(state, refunds, keptHere ? lockKept(state) : null);
      const left = p.leftOf(row.planId);
      if (!(left > target + 0.005) || left > before + 0.005) continue;
      if (!exact) {
        // Onarım kararı: eski kodun okumasıyla (cari başına yol) yeniden verilir.
        state = coverState(row.id);
        if (!state) continue;
        ({ target, before } = decide(state, refunds));
        if (!(left > target + 0.005) || left > before + 0.005) continue;
      }
      const cut = roundMoney(left - target);
      const plan = store.get("SELECT total FROM plans WHERE id = ?", row.planId);
      const items = store.all("SELECT id, due_date AS dueDate, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", row.planId);
      // shrinkPlan'ın keseceği taksitler — kilit aynası kesimle AYNI yardımcıdan (plans().cutTargets, order "tail": son taksitten geriye — S218 = B; 2.5.0 Ç7b tur 3 (6):
      // ayna ayrışmasın diye tek yardımcı). Yardımcı yoksa aynı eski döngü.
      const touchedItems = p.cutTargets
        ? p.cutTargets(row.planId, cut, null, { order: "tail" }).map(({ item }) => item)
        : (() => {
            let rest = cut;
            const list = [];
            for (const item of [...items].reverse()) {
              if (!(rest > 0.005)) break;
              list.push(item);
              rest = roundMoney(rest - Math.min(rest, Number(item.amount) || 0));
            }
            return list;
          })();
      if (lock && touchedItems.some(item => item.dueDate <= lock)) {
        locked.push({ invoiceId: row.id, number: row.number, planId: row.planId, left, target });
        continue;
      }
      store.tx(() => {
        const done = p.shrinkPlan(actor, row.planId, cut, `Açılış onarımı (2.1.0): iade geri ödemesi kartı büyütmüştü · ${row.number}`, { order: "tail" });
        if (done > 0) {
          audit(actor, "plan.repaired", row.planId, { invoiceId: row.id, number: row.number, reason: "iade-geri-odeme", previous: { total: Number(plan?.total) || 0, left, items: items.map(item => ({ dueDate: item.dueDate, amount: item.amount })) }, total: roundMoney((Number(plan?.total) || 0) - done), left: target, cut: done });
          fixed.push({ invoiceId: row.id, number: row.number, planId: row.planId, from: left, to: target });
          // Toplu durum bu cariler için bayat: kartın carisi ve kartı taşıyan her faturanın carisi (kapama girdisinde kartın toplamı / taksitleri
          // yalnız bunlarda yer alır); sonraki adayları cari başına yoldan okunur.
          dirty.add(store.get("SELECT account_id AS accountId FROM plans WHERE id = ?", row.planId)?.accountId || "");
          for (const owner of store.all("SELECT DISTINCT account_id AS accountId FROM invoices WHERE plan_id = ?", row.planId)) dirty.add(owner.accountId || "");
        }
      });
    }
    if (fixed.length || locked.length) log?.info?.("Açılış onarımı: iade geri ödemesiyle büyümüş taksit kartları", { fixed: fixed.length, locked: locked.length });
    return { fixed, locked };
  }
  // 2.5.2 UD #4586 devam 3 (S-UD4586-3 = A — KULLANICI 11.12.2026, AYNEN: "hemen şimdi bir ajana düzelttir, tam teste girsin düzeltilmiş hali"; KS35-1 = A: "kilit kalkınca kural kalkar, küçülme
  // kurulur"; BM-SORU-38 (4): kart her an GÜNCEL kilide göre — yeniden konunca kilitteki hâline döner): kuralına giren iadenin kartta tuttuğu pay (lockKept) GÜNCEL kilide bakar, ama kartın
  // taksitleri yalnız iade yazılırken / düzenlenirken / iptalde ve karttaki tahsilat değişince yeniden kurulur — kilit değişince kart eski hâlinde kalıyordu (kilit kalkınca hayalet açık
  // taksit, eksik gecikmiş borç). Bu işlev kilit DEĞİŞİNCE (Dönem Kilidi'ni yazan işlemin İÇİNDE — routes/ledger.mjs) ve açılışta (app.mjs) işaretli iadesi olan her kartlı faturanın kartını
  // MEVCUT hesapla (ownCard → ownTarget; küçültme shrinkPlan, büyütme growForInvoice) yeniden kurar. Yeni hedef formülü yok. Aday seçimi tek sorgu: yalnız işaretli (lockAwareReturn: true)
  // etkin iadesi olan, etkin kartlı faturalar (ders 47 — başka fatura okunmaz); işaretsiz iade (kilitsizken ya da 2.5.1'in yazdığı) ve kartı aday OLMAZ. İdempotent: kart hedefteyse yazım yok.
  // 2.5.2 UD #4586 devam 4 (ud4586e — S-UD4586-4 = A, KULLANICI 11.12.2026 12:21 UTC, AYNEN: "düşük bulguyu, fren sorusunu hemen bir ajana düzelltirelim. ajan kapsamını özeleştirine göre yap.
  // dar kontrol sonucu gelen bulgu varsa ekleyelim düzeltmeye"; S238 = A — iade iptalinde 'aynı taksitlere geri'): kilit kalkınca kesilen taksitler KAYDEDİLİR, kilit yeniden konunca ve
  // kilit kalkıkken iade iptal edilince / düzenlenince AYNI taksitlere geri büyür (önceden kayıt yoktu: büyüme SON taksite yığılıyordu — açık tutar daha geç vadeye, eksik gecikmiş borç).
  // Kayıt: kuralını bu değişimde yitiren işaretli iadenin ödeme alanındaki MEVCUT ownCutItems ({ [kart]: [...] } — iade yazımının kesim kaydı; undoReturnCuts iptal / Düzenle'de okur).
  // Karar yalnız ŞİMDİKİ durumdan (iade başına): kuralı DIŞINDA + kaydı YOK → küçültmenin kesimi (cutPlan günlüğü) rowid sırasıyla bunlara, her biri en çok kendi payı kadar (keptParts:
  // closed + over), artan son alıcıya; kuralı İÇİNDE + kaydı VAR → kayıtlar büyümeye restore olarak verilir (growForInvoice ters sırayla aynı taksitlere), sonra kayıt SİLİNİR. Aynı kilitle
  // ikinci çağrı (açılış) hiçbir şey yazmaz. İşaretsiz iade aday sorgusuna girmez. note / logText (C1): açılış çağrısının kendi notu (app.mjs).
  const ownCutsOf = (json, planId) => {
    const items = parseJson(json, {}).ownCutItems;
    return items && Array.isArray(items[planId]) && items[planId].length ? items[planId] : null;
  };
  // 2.5.3 P1: kayıtlı iadenin kilit kaldırma kesimi kayıttan DEĞİL (ownCutItems'ta `held` işaretli satır yok — 2.5.2'nin kestiği) → kesim yeniden kurulmalı.
  const heldStale = (json, planId) => {
    const held = heldOf(json, planId);
    const cuts = ownCutsOf(json, planId);
    return Boolean(held && held.length && cuts && !cuts.some(cut => cut?.held === true));
  };
  // 2.5.8: iadenin kartın taksitlere bölünmemiş kısmından (düşen avans) kestiği pay — kesilen toplam (ownCut) − kesilen taksitler.
  const ownUnsplitOf = (json, planId) => {
    const { ownCutItems, ownCut, ownCutTail } = parseJson(json, {});
    return ownCut?.[planId] ? Math.max(0, roundMoney(unplannedCut(ownCut[planId], ownCutItems?.[planId] || []) - (Number(ownCutTail?.[planId]) || 0))) : 0;
  };
  const cardTotal = planId => Number(store.get("SELECT total FROM plans WHERE id = ?", planId)?.total) || 0;
  const cutsOwnCard = (json, planId) => Boolean(ownCutsOf(json, planId)) || ownUnsplitOf(json, planId) > 0.005;
  function putOwnCuts(returnId, planId, list, unsplit = 0) {
    const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j, {});
    const put = (field, value) => {
      const all = { ...payment[field] };
      if (value) all[planId] = value;
      else delete all[planId];
      if (Object.keys(all).length) payment[field] = all;
      else delete payment[field];
    };
    put("ownCutItems", list?.length ? list : null);
    put("ownCut", unsplit > 0.005 ? roundMoney((list || []).reduce((sum, cut) => sum + (Number(cut.take) || 0), 0) + unsplit) : null);
    put("ownCutTail", null);
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(payment), returnId);
  }
  // Kesim günlüğünü (cutPlan: kimlik, sıra, vade, not, kesilen) alıcılara böler: sırayla her biri en çok kendi payı (cap); artan sonuncuya. Bir taksitin kesileni iki alıcıya bölünebilir.
  function splitCuts(log, recipients) {
    const out = recipients.map(() => []);
    if (!recipients.length) return out;
    let at = 0;
    let room = roundMoney(Math.max(0, recipients[0].cap));
    for (const row of log) {
      let rest = roundMoney(Number(row.take) || 0);
      while (rest > 0.005) {
        while (at < recipients.length - 1 && !(room > 0.005)) {
          at += 1;
          room = roundMoney(Math.max(0, recipients[at].cap));
        }
        const last = at === recipients.length - 1;
        const take = last ? rest : roundMoney(Math.min(rest, room));
        out[at].push({ ...row, take });
        rest = roundMoney(rest - take);
        room = roundMoney(room - take);
      }
    }
    return out;
  }
  // 2.5.3 P0 (B 268 — S-HIZ-K8-1 = B, BM-SORU-43, BM-HIZ-K8-1; ders 47): kilit değişiminde YALNIZ durumu değişen kartlar, açılışta kilit değişmediyse HİÇBİR kart yeniden kurulur. PARA SONUCU AYNEN
  // (2.5.2'nin baştan kurmasıyla birebir — test/p0-kilit-artimli-253.test.mjs). Dayanak (koddan): kartın hedefi (ownTarget) kapamanın durumundan (settledFor — lib/invoice-settle.mjs Dönem Kilidi'ni
  // OKUMAZ) ve faturanın KURALINA GİREN işaretli iadeleri kümesinden (lockKeptReturns — iadenin günü, asıl faturanın günü, bondLockOf zinciri) oluşur; kilit yalnız bu kümeyi değiştirebilir.
  // DURUM İŞARETİ: kartların EN SON hangi kilit zincirine göre kurulduğu (bondLockOf'un etkin zinciri — günler, artan) ayarlarda `invoices.relockBond` = { v: 1, chain } (veri tabanının içinde;
  // yedekle birlikte taşınır; göç yok). İşaret kart yeniden kurmayla AYNI veri tabanı işleminde yazılır (yarıda kesilen değişim hiçbir şey yazmaz; açılış eski işaretle farkı yeniden bulur).
  // Seçim (tek geçiş, toplu SQL; O(işaretli iade) bellek + O(değişen kart) kart işi): işaretli her iadenin kurala girişi eski zincirlerle (işaret + kilidin bu değişimden önceki hâli) ve
  // güncel zincirle hesaplanır; girişi farklı olan iadenin faturası seçilir. Ayrıca: kuralına giren ve kesim kaydı (ownCutItems) taşıyan iadenin faturası (2.5.2 her kurmada kaydı geri yazıp
  // siliyordu — aynı), ve bu geçişte kartı YAZILAN faturanın carisindeki SONRAKİ adaylar (kapama durumu o cariler için değişti — 2.5.2'nin sırası rowid; repairOwnCards'ın dirty kuralı).
  // İşaret yoksa (2.5.2'den gelen ilk açılış, bozuk değer) ya da full: true (test kapısı — baştan kurma) 2.5.2'nin yolu: bütün adaylar. Seçilen kartta iş 2.5.2'yle AYNI (ownCard + kayıt).
  // Dönüş: { touched, rebuilt (yeniden kurulan aday sayısı), candidates, mode: "tam" | "artimli" }.
  const RELOCK_KEY = "invoices.relockBond";
  const LOCK_DAY = /^\d{4}-\d{2}-\d{2}$/;
  const lockDayOf = value => (LOCK_DAY.test(String(value || "")) ? String(value) : "");
  // bondLockNow ile AYNI zincir (izdeki zincir + verilen güncel gün); gün boşsa kilit yok.
  const bondChainOf = day => (day ? lockChainOf([...(lockResolver({ devir: true }).chain || []), day]) : []);
  const bondOfChain = chain => (chain.length ? bondLockOf({ lockAt: Object.assign(() => "", { chain: chain.slice(0, -1) }), lockNow: chain[chain.length - 1] }) : () => "");
  const relockMarkOf = chain => JSON.stringify({ v: 1, chain });
  function relockStored() {
    let raw = null;
    try {
      raw = store.get("SELECT value FROM settings WHERE key = ?", RELOCK_KEY)?.value ?? null;
    } catch {
      raw = null;
    }
    if (raw === null) return { raw: null, chain: null };
    try {
      const value = JSON.parse(raw);
      if (value?.v === 1 && Array.isArray(value.chain) && value.chain.every(day => LOCK_DAY.test(String(day)))) return { raw, chain: value.chain.map(String) };
    } catch {
      // bozuk değer: baştan kurulur
    }
    return { raw, chain: null };
  }
  function relockPick(rows, bonds, bondNow) {
    const planOf = new Map(rows.map(row => [row.id, row.planId]));
    const pick = new Set();
    const marked = store.all(`SELECT r.id, r.original_id AS originalId, r.issue_date AS date, o.issue_date AS originalDay, r.payment_json AS j FROM invoices r JOIN invoices o ON o.id = r.original_id
      WHERE r.kind = 'sale_return' AND r.status = 'issued' AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.${LOCK_AWARE}') END) = 'true'`);
    for (const ret of marked) {
      if (!planOf.has(ret.originalId) || pick.has(ret.originalId)) continue;
      const day = String(ret.originalDay || "");
      const now = underLock(bondNow, day, ret.date);
      if (bonds.some(bond => underLock(bond, day, ret.date) !== now)) pick.add(ret.originalId);
      else if (now && String(ret.j || "").includes("ownCutItems") && ownCutsOf(ret.j, planOf.get(ret.originalId))) pick.add(ret.originalId);
      // 2.5.3 P1: kesim kaydı yeniden kurmanın GİRDİSİ — kuralı dışındaki kayıtlı iadenin kesimi kayıttan değilse (göç 68'den sonraki ilk açılış) kart yeniden kurulur.
      else if (!now && String(ret.j || "").includes(HELD_KEY) && heldStale(ret.j, planOf.get(ret.originalId))) pick.add(ret.originalId);
    }
    return pick;
  }
  // 2.5.3 P1c — KS42-4 = A (KULLANICI 12.12.2026 10:43 UTC, AYNEN: "1A 2A 3A 4A" — "kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür"): kilit artık asıl faturayı
  // KAPSAMIYORSA (kilit kalktı ya da faturanın gününden geriye alındı) kuralına giren iadenin içine aldığı Mevcut Borç kartları (keptCovers — retarget) iadenin kaydettiği tutar kadar sondan
  // küçülür (plans.shrinkTail — ödenmiş tutarın altına da). Kesinti 2.5.2'nin iade yazımındaki gibi iade belgesine yazılır (coverCuts / coverCutItems — iade iptali / Düzenle aynı taksitlere geri
  // yazar) ve kart sınıftan çıkar (2.5.3 P1d: keptCovers kalır, kesinti keptCut'a; kilit yeniden kapsarsa kart geri büyür — S-P1C-1 = B, aşağıda). 'Fazlasını Avans Yaz'lı tahsilatın bölünmesi
  // (keptSplits) DEĞİŞMEZ (KS43-2 = A). Dönem Kilidi değişiminin işleminde relockOwnCards'tan çağrılır; kaydı olmayan dosyada tek sorgu (LIKE) ve iş yok.
  // 2.5.3 P1d — KS42-4 = A (gerileme düzeltmesi, kâhin k40-10 / k40-13): kart iadenin KAYDINDAN küçülür — kayıt keptCoverItems (retarget: iadenin YAZILDIĞI ANDA, kilit yokken kesilecek
  // taksitler); kaydın karşılamadığı artan sondan (plans.shrinkTail list). S-P1C-1 = B (KULLANICI 18.12.2026 04:45 UTC, AYNEN: "Önerilerini uygula" — "kilit kalkınca kayıtla küçülen kapsayan
  // kart, kilit yeniden aynı / ileri bir güne alınınca ilk kilitteki hâline döner (d71: k1 900, k2 600, k3 900); sonuç kilidin geçmişine bağlı olmaz"): keptCovers SİLİNMEZ (sınıfı kuyruk ve
  // assertRoom kilitle ölçer — kilit kapsamıyorsa sınıf dışı); kilit kalkınca yapılan kesinti keptCut'a (kart → { cut, items }) ve coverCuts / coverCutItems'a yazılır. Kilit yeniden asıl
  // faturayı kapsarsa kart keptCut'taki taksitlere geri büyür (plans.growForInvoice — aynı taksit, aynı vade, aynı sıra), o pay coverCuts / coverCutItems'tan düşer, keptCut silinir: kart ve
  // kayıt ilk kilitteki hâliyle aynı. keptCut varken kilit yine kapsamıyorsa (ör. 30.11 → kaldır) İKİNCİ kez kesilmez. Kayıt veri tabanında (iade belgesinin ödeme alanı) — yedekten geri
  // yüklenen dosya aynı kayıtla aynı sonucu verir.
  const keptCutOf = payment => (payment.keptCut && typeof payment.keptCut === "object" && !Array.isArray(payment.keptCut) ? payment.keptCut : {});
  /** Carinin iadelerinde kayıtlı (keptCovers) ama henüz kesilmemiş (keptCut'ta olmayan) kart payları: kart → TL. Kilit kalkınca relockCovers bunları keser (2.5.4 P1 EKİ — plans.trimCovers). */
  function pendingCoverCuts(accountId) {
    const out = new Map();
    const rows = store.all("SELECT r.payment_json AS j FROM invoices r WHERE r.account_id = ? AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%keptCovers%'", accountId);
    for (const { j } of rows) {
      const payment = parseJson(j, {});
      const kept = payment.keptCovers;
      if (!kept || typeof kept !== "object" || Array.isArray(kept)) continue;
      const done = keptCutOf(payment);
      for (const [planId, amount] of Object.entries(kept)) if (!done[planId]) out.set(planId, roundMoney((out.get(planId) || 0) + (Number(amount) || 0)));
    }
    return out;
  }
  function relockCovers(actor, note) {
    const p = plans();
    if (!p?.shrinkTail) return [];
    const rows = store.all("SELECT r.id, r.account_id AS accountId, r.issue_date AS date, r.payment_json AS j, o.issue_date AS od FROM invoices r JOIN invoices o ON o.id = r.original_id WHERE r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%keptCovers%' ORDER BY r.rowid");
    if (!rows.length) return [];
    const bond = bondLockNow();
    const touched = [];
    const freed = new Map();
    for (const row of rows) {
      const covered = underLock(bond, String(row.od || ""), String(row.date || ""));
      const payment = parseJson(row.j, {});
      const kept = payment.keptCovers;
      if (!kept || typeof kept !== "object" || Array.isArray(kept)) continue;
      const keptCut = { ...keptCutOf(payment) };
      if (covered && !Object.keys(keptCut).length) continue;
      const cuts = { ...(payment.coverCuts && typeof payment.coverCuts === "object" ? payment.coverCuts : {}) };
      const items = { ...(payment.coverCutItems && typeof payment.coverCutItems === "object" ? payment.coverCutItems : {}) };
      const record = payment.keptCoverItems && typeof payment.keptCoverItems === "object" && !Array.isArray(payment.keptCoverItems) ? payment.keptCoverItems : {};
      let changed = false;
      if (covered) {
        for (const [planId, done] of Object.entries(keptCut)) {
          const cut = roundMoney(Number(done?.cut) || 0);
          const log = Array.isArray(done?.items) ? done.items : [];
          const total = Number(store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", planId)?.total);
          if (cut > 0.005 && Number.isFinite(total) && p.growForInvoice) p.growForInvoice(actor, planId, cut, roundMoney(total + cut), note, { items: log, unplanned: unplannedCut(cut, done?.items) });
          const left = roundMoney((Number(cuts[planId]) || 0) - cut);
          if (left > 0.005) cuts[planId] = left;
          else delete cuts[planId];
          const list = Array.isArray(items[planId]) ? [...items[planId]] : [];
          for (const cutRow of log) {
            const at = list.findIndex(rowOf => rowOf?.id === cutRow?.id && Math.abs((Number(rowOf?.take) || 0) - (Number(cutRow?.take) || 0)) < 0.005);
            if (at >= 0) list.splice(at, 1);
          }
          if (list.length) items[planId] = list;
          else delete items[planId];
          delete keptCut[planId];
          touched.push(planId);
          changed = true;
        }
      } else {
        for (const [planId, amount] of Object.entries(kept)) {
          if (keptCut[planId]) continue;
          const log = [];
          const cut = p.shrinkTail(actor, planId, amount, note, { log, list: Array.isArray(record[planId]) ? record[planId] : null });
          if (cut > 0.005) {
            cuts[planId] = roundMoney((Number(cuts[planId]) || 0) + cut);
            items[planId] = [...(Array.isArray(items[planId]) ? items[planId] : []), ...log];
          }
          keptCut[planId] = { cut, items: log };
          touched.push(planId);
          changed = true;
        }
      }
      if (!changed) continue;
      if (!freed.has(row.accountId)) freed.set(row.accountId, new Set());
      freed.get(row.accountId).add(row.id);
      const next = { ...payment };
      delete next.coverCuts;
      delete next.coverCutItems;
      delete next.keptCut;
      // Kartın ödenmiş kısmından düşen pay yalnız kart küçükken okunur (S-258-76 = A).
      if (covered) delete next.coverFreed;
      else if (payment.keptFreed) next.coverFreed = payment.keptFreed;
      if (Object.keys(cuts).length) Object.assign(next, { coverCuts: cuts, coverCutItems: items });
      if (Object.keys(keptCut).length) next.keptCut = keptCut;
      store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(next), row.id);
    }
    for (const [accountId, ids] of freed) {
      const first = returnCuts.list(accountId).find(row => ids.has(row.id));
      if (first) touched.push(...returnRecut().recutLater(actor, { accountId, since: first.at, include: first.id, note, fromFirst: true }).cards);
    }
    return touched;
  }
  function relockOwnCards(user = null, { log = null, note = "Dönem Kilidi değişti", logText = "Dönem Kilidi değişti: kilit altında yazılmış iadenin taksit kartları yeniden kuruldu", previous = undefined, full = false } = {}) {
    const p = plans();
    if (!p?.shrinkPlan || !p.leftOf) return { touched: [], rebuilt: 0, candidates: 0, mode: "yok" };
    const actor = user || { id: "system", role: "admin", display_name: "Dönem Kilidi" };
    let nowDay = "";
    try {
      nowDay = lockDayOf(store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value);
    } catch {
      nowDay = "";
    }
    // 2.5.3 P1c — KS42-4 = A: kapsayan Mevcut Borç kartları (kaydı olmayan dosyada iş yok; kendi kartların artımlı seçiminden bağımsız).
    const coverTouched = store.tx(() => relockCovers(actor, note));
    if (coverTouched.length) log?.info?.(logText, { plans: coverTouched.length });
    const nowChain = bondChainOf(nowDay);
    const mark = relockMarkOf(nowChain);
    const stored = relockStored();
    const rows = store.all(`SELECT DISTINCT i.id, i.plan_id AS planId, i.payment_json AS paymentJson, i.account_id AS accountId, i.rowid AS rid FROM invoices i
      JOIN invoices r ON r.original_id = i.id AND r.kind = 'sale_return' AND r.status = 'issued'
        AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.${LOCK_AWARE}') END) = 'true'
      JOIN plans pl ON pl.id = i.plan_id AND pl.deleted_at IS NULL
      WHERE i.status = 'issued' AND i.plan_id <> '' ORDER BY i.rowid`);
    const incremental = !full && stored.chain !== null;
    let pick = null;
    if (rows.length && incremental) {
      const bonds = [bondOfChain(stored.chain)];
      if (previous !== undefined) bonds.push(bondOfChain(bondChainOf(lockDayOf(previous))));
      pick = relockPick(rows, bonds, bondOfChain(nowChain));
    }
    const keepMark = () => {
      if (stored.raw !== mark) store.setSetting(RELOCK_KEY, mark);
    };
    const touched = { plans: new Set() };
    let rebuilt = 0;
    const mode = incremental ? "artimli" : "tam";
    if (!rows.length || (pick && !pick.size)) {
      if (stored.raw !== mark) store.tx(keepMark);
      return { touched: [], rebuilt, candidates: rows.length, mode };
    }
    store.tx(() => {
      const dirty = new Set();
      for (const row of rows) {
        if (pick && !pick.has(row.id) && !dirty.has(row.accountId)) continue;
        rebuilt += 1;
        const mine = { plans: new Set() };
        let marked = store.all("SELECT id, payment_json AS j FROM invoices WHERE kind = 'sale_return' AND status = 'issued' AND original_id = ? ORDER BY rowid", row.id).filter(ret => lockAwareOf(ret.j));
        const inRule = lockKeptReturns(row.id);
        // 2.5.3 P1: kuralı DIŞINDAKİ (kilit kalkık) kayıtlı iadenin kesimi kayıttan değilse (2.5.2'nin en eski açıktan kestiği — göç 68 kaydı sonradan kurdu) kesim geri büyür ve kayıttan
        // yeniden kesilir (aşağıda takers). Kayıttan kesilen satırlar `held: true` taşır (heldStale).
        const stale = marked.filter(ret => !inRule.has(ret.id) && heldStale(ret.j, row.planId));
        if (stale.length && p.growForInvoice) {
          for (const ret of stale) {
            const list = ownCutsOf(ret.j, row.planId);
            const unsplit = ownUnsplitOf(ret.j, row.planId);
            const sum = roundMoney(list.reduce((total, cut) => total + (Number(cut.take) || 0), unsplit));
            const total = Number(store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", row.planId)?.total);
            if (Number.isFinite(total) && sum > 0.005 && p.growForInvoice(actor, row.planId, sum, roundMoney(total + sum), note, { items: list, unplanned: unsplit })) mine.plans.add(row.planId);
            putOwnCuts(ret.id, row.planId, null);
          }
          marked = store.all("SELECT id, payment_json AS j FROM invoices WHERE kind = 'sale_return' AND status = 'issued' AND original_id = ? ORDER BY rowid", row.id).filter(ret => lockAwareOf(ret.j));
        }
        const back = marked.filter(ret => inRule.has(ret.id) && cutsOwnCard(ret.j, row.planId));
        const takers = marked.filter(ret => !inRule.has(ret.id) && !cutsOwnCard(ret.j, row.planId));
        const restore = back.length ? back.flatMap(ret => ownCutsOf(ret.j, row.planId) || []) : null;
        const unsplit = back.reduce((sum, ret) => roundMoney(sum + ownUnsplitOf(ret.j, row.planId)), 0);
        // 2.5.3 P1 (S-DKUD4586E-1 öneri A, S-FARK251-1 = B; KB-1 'SÜRÜCÜ İÇİN' — "kilit kalkınca kart iadenin KAYDETTİĞİ taksitler kadar küçülür"): kuralını yitiren iadenin kesim kaydı
        // (heldCutItems — yazıldığı anda kestiği) varsa kart ÖNCE o taksitlerden kesilir (yazım sırasıyla; toplam en çok kartın küçülmesi kadar — kalan − hedef). Kesilen taksitler iadenin
        // ownCutItems'ına (yeniden konmada aynı taksitlere geri büyüme — S-UD4586-4 = A) yazılır; artan küçülme bugünkü yolla (ownCard — en eski açık) ve bölüşümle (splitCuts).
        const recordCuts = new Map();
        const listed = takers.map(ret => [ret, heldOf(ret.j, row.planId)]).filter(([, list]) => list && list.length);
        if (listed.length && p.shrinkListed) {
          let need = roundMoney(p.leftOf(row.planId) - ownTarget(row.id));
          for (const [ret, list] of listed) {
            if (!(need > 0.005)) break;
            const log = [];
            const cut = p.shrinkListed(actor, row.planId, list, need, note, { log });
            for (const cutRow of log) cutRow.held = true;
            if (!(cut > 0.005)) continue;
            mine.plans.add(row.planId);
            recordCuts.set(ret.id, { cut, log });
            need = roundMoney(need - cut);
          }
        }
        const cutLog = [];
        const before = cardTotal(row.planId);
        ownCard(actor, row, mine, note, { log: cutLog, restore, unsplit });
        // Taksitlerden artan kesim bölünmemiş kısımdandır; paylaşımda son sırada durur (kimliksiz satır).
        const unsplitCut = unplannedCut(roundMoney(before - cardTotal(row.planId)), cutLog);
        if (unsplitCut > 0.005) cutLog.push({ take: unsplitCut });
        const parts = takers.map(() => []);
        if (cutLog.length && takers.length) {
          const state = coverState(row.id);
          const caps = new Map(state ? keptParts(state, takers.map(ret => ret.id)).map(part => [part.id, roundMoney(part.closed + part.over)]) : []);
          splitCuts(cutLog, takers.map(ret => ({ id: ret.id, cap: roundMoney(Math.max(0, (caps.get(ret.id) || 0) - (recordCuts.get(ret.id)?.cut || 0))) }))).forEach((list, index) => {
            parts[index] = list;
          });
        }
        takers.forEach((ret, index) => {
          const list = [...(recordCuts.get(ret.id)?.log || []), ...parts[index].filter(cut => cut.id)];
          const rest = parts[index].reduce((sum, cut) => roundMoney(sum + (cut.id ? 0 : cut.take)), 0);
          if (list.length || rest > 0.005) putOwnCuts(ret.id, row.planId, list, rest);
        });
        for (const ret of back) putOwnCuts(ret.id, row.planId, null);
        for (const planId of mine.plans) {
          touched.plans.add(planId);
          // Kartı yazılan planın carisi ve planı taşıyan faturaların carileri: sonraki adayların kapama durumu değişmiş olabilir (2.5.2 onları bu durumla kurardı).
          if (!pick) continue;
          dirty.add(store.get("SELECT account_id AS accountId FROM plans WHERE id = ?", planId)?.accountId || "");
          for (const owner of store.all("SELECT DISTINCT account_id AS accountId FROM invoices WHERE plan_id = ?", planId)) dirty.add(owner.accountId || "");
        }
      }
      keepMark();
    });
    if (touched.plans.size) log?.info?.(logText, { plans: touched.plans.size });
    return { touched: [...touched.plans], rebuilt, candidates: rows.length, mode };
  }
  function retarget(user, pre, touched, note, returnId, { lockMark = null } = {}) {
    if (!pre) return;
    // 2.5.2 KİLİT TUR 4b-3 — BM 2: işaret kart hesabından ÖNCE yazılır (ownTarget işaretli iadeyi okur). lockMark (writeIssued verir): "yeni" — yeni iade, işaret YAZIM ANINDAKİ kilitle
    // (KİLİT TUR 4b-4, S-K4B3-2 = B); true / false — Düzenle, ESKİ belgeden taşınır; null — 2.5.1'in iadesinin Düzenle'si (alan yazılmaz).
    let lockAware = false;
    // Arşivdeki faturanın iadesinde işaret belgeyle birlikte yazılır (writeIssued); işaretsiz iade (2.5.1'in yazdığı) kartı değiştirmez.
    if (pre.past) {
      if (!lockAwareOf(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j)) return;
      lockAware = true;
    } else if (returnId && lockMark !== null) {
      const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j, {});
      let mark = lockMark === true;
      if (lockMark === "yeni") {
        const day = id => String(store.get("SELECT issue_date AS d FROM invoices WHERE id = ?", id)?.d || "");
        mark = underLock(bondLockNow(), day(pre.row.id), day(returnId));
      }
      if (payment[LOCK_AWARE] !== mark) store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, [LOCK_AWARE]: mark }), returnId);
      lockAware = mark;
    }
    const post = pre.past ? pastCoverState(pre.row.accountId, pre.row.id) : coverState(pre.row.id);
    if (!post) return;
    // S-KLDK-2 = A / S-KS35-2 = A: kuralına giren iade kapsayan Mevcut Borç kartını da KESMEZ (bağsız tahsilat gibi); trimCovers (carinin borcundan büyük kart) AYNEN.
    const keptReturn = Boolean(returnId && lockAware && (pre.past || lockKeptReturns(pre.row.id, returnId).size));
    const ownLog = [];
    const ownBefore = cardTotal(pre.row.planId);
    ownCard(user, pre.row, touched, note, { log: ownLog });
    const cuts = {};
    // S238 = A (§19.3): kesilen taksitler kart kart (iade iptali / düzenlemesi aynı taksitlere geri yazar).
    const cutItems = {};
    // Geri ödenen kısım borcu düşürmez (G1): K1'den beri kapama onu asıl faturaya hiç mahsup etmez, kartın payındaki azalış yalnız
    // mahsup edilen kısımdır (önceden — K1 öncesi kural, yalnız testlerde — azalıştan geri ödeme ayrıca düşülüyordu).
    let refund = legacyClosing && returnId ? refundOf(returnId) : 0;
    // S-258-62 = A: iade kendi işinin kartından düşer (plans.cutOwnCover); o yol geçerli değilse aşağıdaki ölçüler.
    const before = returnId && !pre.past && !legacyClosing ? plans().coverBefore(user, pre.row.accountId, returnId) : null;
    const ownUse = before ? cutCoverOf(user, pre.row.accountId, pre.row.id, before, note, keptReturn) : null;
    const own = keptReturn ? null : ownUse;
    // S-258-76 = A: kilit varken kart küçülmez; kilit kalkınca küçüleceği taksitler yazılır.
    const due = keptReturn ? ownUse : null;
    for (const cut of own || []) {
      cuts[cut.id] = cut.cut;
      cutItems[cut.id] = cut.items;
      touched.plans.add(cut.id);
    }
    const freed = freedCuts(own);
    for (const planId of keptReturn || own ? [] : Object.keys(pre.coveredBy)) {
      let delta = roundMoney((pre.coveredBy[planId] || 0) - (post.coveredBy[planId] || 0));
      const offset = Math.min(refund, Math.max(0, delta));
      delta = roundMoney(delta - offset);
      refund = roundMoney(refund - offset);
      if (!(delta > 0.005)) continue;
      const log = [];
      const cut = plans().shrinkPlan(user, planId, delta, note, { log });
      if (cut > 0) {
        cuts[planId] = cut;
        cutItems[planId] = log;
        touched.plans.add(planId);
      }
    }
    // Asıl faturanın açığını aşan iade avans olur; carinin borcundan büyük kalan Mevcut Borç kartları en yeniden başlayarak
    // küçülür (2.0.23 davranışı; faturanın kendi kartına dokunulmaz — trimCovers onları atlar). Kesinti de iadeye yazılır (G3).
    // 2.5.3 P1b — KS41-2 = B / KS42-1 = A: kuralına giren iadenin asıl faturasını içine alan Mevcut Borç kartları kırpılmaz (keep); bu kartlar iade belgesine yazılır (keptCovers —
    // assertRoom'un sınıf denetimi: kilit o faturayı kapsadıkça kartın Taksit Tahsilatı sınırı GÖRÜNEN Kalan). Kuralına girmeyen iadede alan yazılmaz / silinir (davranış AYNEN).
    // 2.5.3 P1c — KS42-4 = A (KULLANICI 12.12.2026 10:43 UTC, AYNEN: "1A 2A 3A 4A" — "kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür"): kayıt kart başına iadenin o
    // karttaki payı (kapsamın bu iadeyle azalışı — kilit yokken shrinkPlan'ın keseceği tutar); kilit kalkınca kart bu kadar küçülür (relockCovers).
    const keptCovers = {};
    if (keptReturn) for (const planId of Object.keys(pre.coveredBy)) if ((pre.coveredBy[planId] || 0) > 0.005) keptCovers[planId] = due ? 0 : roundMoney(Math.max(0, (pre.coveredBy[planId] || 0) - (post.coveredBy[planId] || 0)));
    for (const cut of due || []) keptCovers[cut.id] = cut.cut;
    // S-258-76 = A: borç sırası iadeyi bu işin kartlarına yazdıysa kartların payı oraya yazılandır (iş önceden alınmış parayla ödenmişse kapama defterinin payı eksik ya da boştur); kartın iadeden önceki
    // Kalan'ını aşan kısım, kilit yokken de kartı küçültmez. Tek ölçü okunur: iki ölçü iadeyi farklı karta yazar, büyükleri toplanınca iadeyi aşar (S-258-100 = A).
    const seen = {};
    const queue = keptReturn ? obligationsOf(pre.row.accountId, () => ledgerFor(pre.row.accountId)) : null;
    if (!due) for (const [planId, rows] of queue?.installments || []) {
      const own = roundMoney([...rows.values()].reduce((sum, row) => sum + (Number(row.ownNote?.[returnId]) || 0), 0));
      const share = own > 0.005 && before ? Math.min(own, plans().leftBefore(before, planId)) : own;
      if (share > 0.005 && plans().isCover(planId, pre.row.accountId)) seen[planId] = share;
    }
    if (Object.keys(seen).length) for (const planId of new Set([...Object.keys(keptCovers), ...Object.keys(seen)])) keptCovers[planId] = seen[planId] || 0;
    // İşin öbür kartları da nota girer (payları 0): kilit dururken onlar da kırpılmaz (KS41-2 = B). Yoksa Mahsup Et erken vadeli kartı bitirmişse öbür kart borçtan büyük sanılıp küçülür.
    for (const { coverage } of Object.keys(keptCovers).length ? [queue, (pre.past ? plans().coverBefore(user, pre.row.accountId, returnId) : before)?.view].filter(Boolean) : []) {
      for (const [planId, cover] of coverage) if (cover.sole?.key === `inv:${pre.row.id}` && plans().isCover(planId, pre.row.accountId)) keptCovers[planId] ??= 0;
    }
    const keptIds = Object.keys(keptCovers);
    // 2.5.3 P1d — KS42-4 = A ("kart iade KAYDINA göre küçülür"): kaydın taksit dağılımı iadenin YAZILDIĞI ANDA — kilit yokken o anda kesilecek taksitler (plans.cutTargets: kartın kendi
    // tahsilatlarına göre vadesi en önce gelen açık taksitten — shrinkPlan'ın sırası; artan sondan). Kilit kalkınca kart bu taksitlerden küçülür (relockCovers → plans.shrinkTail list).
    const keptCoverItems = Object.fromEntries((due || []).map(cut => [cut.id, cut.items]));
    if (!due && keptIds.length && plans()?.cutTargets) {
      for (const planId of keptIds) {
        if (!(keptCovers[planId] > 0.005)) continue;
        keptCoverItems[planId] = plans().cutTargets(planId, keptCovers[planId]).map(({ item, take }) => ({ id: item.id, seq: Number(item.seq) || 0, dueDate: String(item.dueDate || ""), note: item.note || "", take: roundMoney(take) }));
      }
    }
    const ownItems = ownLog.length && pre.row.planId ? { [pre.row.planId]: ownLog } : null;
    // 2.5.7 (1.7): kendi kartın kesim kaydı kırpmadan ÖNCE yazılır — kuyruk o kartın iadeden önceki büyüklüğünü bu kayıttan okur (lib/obligation-queue.mjs invoicesAt).
    if (returnId && ownItems) store.run("UPDATE invoices SET payment_json = json_set(payment_json, '$.ownCutItems', json(?)) WHERE id = ?", JSON.stringify(ownItems), returnId);
    // 2.5.8 (ET-05): kesimin bir kısmı kartın taksitlere bölünmemiş kısmından düştüyse kesimin bütünü ayrıca yazılır — devirden sonra iade iptal edilince kart bununla geri büyür (undoReturnCuts).
    const ownCut = roundMoney(ownBefore - cardTotal(pre.row.planId));
    if (returnId && ownCut > ownLog.reduce((sum, item) => sum + item.take, 0) + 0.005) store.run("UPDATE invoices SET payment_json = json_set(payment_json, '$.ownCut', json(?)) WHERE id = ?", JSON.stringify({ [pre.row.planId]: ownCut }), returnId);
    // Kapsayan kartın az önceki kesintisi de önce yazılır: kuyruk kartın iadeden önceki büyüklüğünü bu kayıttan okur.
    if (returnId && Object.keys(cuts).length) store.run("UPDATE invoices SET payment_json = json_set(payment_json, '$.coverCuts', json(?)) WHERE id = ?", JSON.stringify(cuts), returnId);
    if ((!ownUse || own?.alone) && plans()?.trimCovers) {
      const done = roundMoney(ownLog.reduce((sum, item) => sum + item.take, 0) + Object.values(cuts).reduce((sum, value) => sum + value, 0));
      const amount = Number(returnId ? store.get("SELECT try_payable AS amount FROM invoices WHERE id = ?", returnId)?.amount : 0) || 0;
      for (const plan of plans().trimCovers(pre.row.accountId, user, note, { ...(returnId ? { returnId, originalId: pre.row.id, limit: Math.max(0, roundMoney(amount - done)) } : {}), ...(keptIds.length ? { keep: keptIds, keepShare: keptCovers } : {}) })) {
        cuts[plan.id] = roundMoney((cuts[plan.id] || 0) + plan.cut);
        cutItems[plan.id] = [...(cutItems[plan.id] || []), ...(plan.items || [])];
        touched.plans.add(plan.id);
      }
    }
    if (returnId) {
      const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j, {});
      const hadKept = payment.keptCovers !== undefined;
      if (Object.keys(cuts).length || ownItems || keptIds.length || hadKept) {
        const next = { ...payment, ...(Object.keys(cuts).length ? { coverCuts: cuts, coverCutItems: cutItems } : {}), ...(freed ? { coverFreed: freed } : {}), ...(ownItems ? { ownCutItems: ownItems } : {}) };
        if (keptIds.length) next.keptCovers = keptCovers;
        else delete next.keptCovers;
        // 2.5.3 P1d: kaydın dağılımı keptCovers'la birlikte; Düzenle yeni yazım anıdır (undoReturnCuts eski kesintileri — kilit kalkınca yapılan dahil — geri büyüttü): keptCut düşer.
        if (Object.keys(keptCoverItems).length) next.keptCoverItems = keptCoverItems;
        else delete next.keptCoverItems;
        const keptFreed = freedCuts(due);
        if (keptFreed) next.keptFreed = keptFreed;
        else delete next.keptFreed;
        delete next.keptCut;
        store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(next), returnId);
      }
    }
    if (keptReturn && pre.row.planId) captureHeld(pre.row, returnId);
  }
  // 2.5.3 P1 — S-DKUD4586E-1 (2.5.3'te öneri A'nın kuralı: "kalan iade 2.5.1'deki gibi yazıldığı anda kestiği taksite bağlı kalır — iade başına taksit kaydı; kilitli hâlin dağıtımı bu kayda
  // göre"), S-FARK251-1 = B (KULLANICI 11.12.2026 15:20 UTC, AYNEN: "B" — tahsilat silme, kilit kaldırıp yeniden koyma ve kilit kalkınca kart Toplam'ı aynı kuralla), KB-1 1.1 / 1.2: kuralına
  // giren (işaretli, kilit varken yazılmış) satış iadesinin YAZILDIĞI ANDA kestiği taksitler iade belgesinin ödeme alanına KESİM KAYDI olarak yazılır: heldCutItems = { [kart]: [{ id, seq,
  // dueDate, note, take }] } — o anda tek borç sırasında bu iadenin kapattığı taksitler (kayıtlı önceki iadeler → kartın tahsilatları → bu iade; lib/obligation-queue.mjs). Aynı veri tabanı
  // işleminde (iade yazımıyla birlikte; yarıda kesilen yazım ikisini de yazmaz). Kayıt bir daha DEĞİŞMEZ: iade iptali (iade kuyruktan çıkar, kestiği taksitler açılır), karttan tahsilat silme,
  // kilit kaldırma / yeniden koyma, kilit geri / ileri alma kaydı okur, yazmaz (S-FARK251-1 = B). Düzenle yeni yazım anıdır (eski kayıt düşer, o andaki durumdan yeniden — 2.5.1'de Düzenle kartı
  // o andaki en eski açıktan yeniden keserdi). Hiçbir taksit kesmediyse boş liste (kayıt VAR — kuyruk bu iadeyi en eski açığa dağıtmaz). Kilit kalkınca kart bu kayıttan küçülür (relockOwnCards).
  const HELD_KEY = "heldCutItems";
  function captureHeld(original, returnId) {
    if (!original?.planId || !returnId) return null;
    let map = null;
    try {
      map = obligationsOf(original.accountId, () => ledgerFor(original.accountId))?.installments?.get(original.planId) || null;
    } catch {
      map = null;
    }
    const items = new Map(store.all("SELECT id, seq, due_date AS dueDate, note FROM plan_items WHERE plan_id = ?", original.planId).map(row => [row.id, row]));
    const list = [];
    for (const [itemId, row] of map || []) {
      const take = roundMoney(Number(row?.byNote?.[returnId]) || 0);
      const item = items.get(itemId);
      if (!(take > 0.005) || !item) continue;
      list.push({ id: item.id, seq: Number(item.seq) || 0, dueDate: String(item.dueDate || ""), note: item.note || "", take });
    }
    list.sort((a, b) => (a.dueDate === b.dueDate ? a.seq - b.seq : a.dueDate < b.dueDate ? -1 : 1));
    const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnId)?.j, {});
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, [HELD_KEY]: { [original.planId]: list } }), returnId);
    return list;
  }
  // Devirli dosya: arşivdeki faturanın yeni yıla taşınan kartı (archive_refs 'plans' / 'invoice_id' — lib/devir/archive-invoices.mjs archiveReturnLinksOf ile aynı bağ) ve o faturaya yazılmış
  // iadeler ('invoices' / 'original_id'). Tablo yoksa (göç öncesi kopya) boş.
  const archivedCardOf = archiveId => {
    try {
      return store.get("SELECT r.src_id AS planId FROM archive_refs r JOIN plans p ON p.id = r.src_id AND p.deleted_at IS NULL WHERE r.src_table = 'plans' AND r.field = 'invoice_id' AND r.archive_id = ?", archiveId)?.planId || "";
    } catch {
      return "";
    }
  };
  function captureArchivedHeld(returnId) {
    const row = store.get("SELECT account_id AS accountId, payment_json AS j FROM invoices WHERE id = ?", returnId);
    if (!row || !lockAwareOf(row.j)) return null;
    let archiveId = "";
    try {
      archiveId = store.get("SELECT archive_id AS a FROM archive_refs WHERE src_table = 'invoices' AND src_id = ? AND field = 'original_id'", returnId)?.a || "";
    } catch {
      archiveId = "";
    }
    const planId = archiveId ? archivedCardOf(archiveId) : "";
    return planId ? captureHeld({ planId, accountId: row.accountId }, returnId) : null;
  }
  const heldOf = (json, planId) => {
    const items = parseJson(json, {})[HELD_KEY];
    return items && typeof items === "object" && Array.isArray(items[planId]) ? items[planId] : null;
  };
  // 2.5.3 P1 — göç 68'in B'ye düşüşü (F-5 = A, "kayıt geçmişinden okunamayan dosyada B'ye düşülür ve kullanıcıya söylenir"; B = "güncelleme anındaki dağıtım donar"): işlem geçmişinden
  // yeniden kurulamayan işaretli iadenin (ödeme alanında heldLegacy — lib/held-replay.mjs) kesim kaydı AÇILIŞTAKİ dağıtımdan yazılır: kuralı içindeyse tek borç sırasının o anda bu iadeye
  // verdiği taksitler (faturanın bütün bekleyen iadeleri TEK hesaptan — biri kayda geçince öbürünün sırası değişmesin), kilit kalktığı için kartı kesmişse o kesim (ownCutItems), ikisi de
  // yoksa kayıt yazılmaz (iade 2.5.2'deki gibi en eski açık taksite dağılır). Her iade için açık Türkçe cümle (DEVİR NEDEN DURDU kuralının dili: ne oldu — fatura, cari, tarih; neden
  // kurulamadı; ne yapıldı; ne yapmalı) Mutabakat Günlüğü'ne "Açılış Onarımı" olarak ve işlem geçmişine yazılır. Tek veri tabanı işleminde; yarıda kalırsa heldLegacy durur, sonraki açılışta
  // yeniden denenir. Bekleyen iade yoksa tek sorgu.
  // 2.5.3 P1f (D BM-253-SORU-P1F-DUZELT — KULLANICI 21.12.2026, AYNEN: "bulguyu düzelt eğer gerçekten hataysa"): göç 68 olay sırasından kurduğu kaydı ADAY olarak yazar (heldReplay =
  // { plan, items } — lib/held-replay.mjs); kurulum yalnız kartın kendi tahsilatlarını ve faturanın iadelerini görür. Açılışta tek borç sırası (bu faturanın iadeleri kayıtsızken — 2.5.2'nin
  // gösterdiği dağıtım) kartın taksitlerine DIŞARIDAN para (bağlı olmayan kapanış: kart seçilmeden alınan tahsilat, avans, mahsup — taksit satırının byAccount'u) değdiğini gösteriyorsa
  // aday okunamaz sayılır → B (yukarıdaki gibi; neden "bagsiz-para", cümle); değmiyorsa aday SESSİZCE kayıt olur (F-5 = A — olay sırası AYNEN; iptal edilmiş iadenin adayı da). Sıra
  // hesaplanamazsa fatura atlanır (aday durur, iade 2.5.2'deki gibi dağılır; sonraki açılışta yeniden denenir).
  const LEGACY_KEY = "heldLegacy";
  const REPLAY_KEY = "heldReplay";
  const LEGACY_REASON_TEXT = {
    "asil-fatura-yok": "iadenin bağlı olduğu satış faturası bu dosyada yok (devirle arşive taşınmış olabilir)",
    "kural-disi-iade": "aynı faturaya Dönem Kilidi kuralı dışında yazılmış başka bir iade de var; o iade kartı yazıldığı anda küçülttüğü için o günkü taksitler okunamıyor",
    duzenlendi: "fatura ya da iadelerinden biri sonradan Düzenle ile değiştirilmiş; iadenin yazıldığı andaki tutarı okunamıyor",
    "kart-degisti": "faturanın taksit kartındaki taksitler sonradan elle değiştirilmiş; iadenin yazıldığı andaki taksitler okunamıyor",
    "kart-tutmuyor": "taksit kartının ilk tutarı işlem geçmişindeki kayıtla tutmuyor",
    "gecmis-yok": "iadenin ya da faturanın yazılış kaydı işlem geçmişinde yok (dosya eski bir yedekten geri yüklenmiş olabilir)",
    "geri-odeme": "iadenin para geri ödemesi var; iadenin karta düşen payı o gün için okunamıyor",
    "kart-disi-acik": "faturanın taksit kartı dışında kalan açık kısmı var; iadenin karta düşen payı o gün için okunamıyor",
    "tahsilat-okunamadi": "kartın tahsilatlarından birinin yazılış ya da silinme anı işlem geçmişinde okunamıyor",
    "eksi-havuz": "kartın tahsilat ve iade hareketleri o gün için eksiye düşüyor",
    "bagsiz-para": "carinin bu taksit kartına bağlı olmayan bir ödemesi (kart seçilmeden alınan tahsilat, avans ya da mahsup) kartın taksitlerinden birini de kapatıyor; o ödemenin iadenin yazıldığı gün hangi taksiti kapattığı işlem geçmişinden okunamıyor",
  };
  function settleLegacyHeld({ log = null } = {}) {
    let rows;
    try {
      rows = store.all("SELECT id, original_id AS originalId, status, number, issue_date AS date, payment_json AS j FROM invoices WHERE kind = 'sale_return' AND (payment_json LIKE '%heldLegacy%' OR payment_json LIKE '%heldReplay%') ORDER BY rowid");
    } catch {
      return { settled: 0 };
    }
    rows = rows.filter(row => {
      const payment = parseJson(row.j, {});
      return Boolean(payment[LEGACY_KEY] || payment[REPLAY_KEY]);
    });
    if (!rows.length) return { settled: 0 };
    const sentences = [];
    store.tx(() => {
      const groups = new Map();
      for (const row of rows) {
        if (!groups.has(row.originalId)) groups.set(row.originalId, []);
        groups.get(row.originalId).push(row);
      }
      for (const [originalId, list] of groups) {
        const original = originalId ? store.get("SELECT id, account_id AS accountId, plan_id AS planId, number, issue_date AS date FROM invoices WHERE id = ?", originalId) : null;
        const kept = original ? lockKeptReturns(original.id) : new Set();
        const replayed = list.some(row => parseJson(row.j, {})[REPLAY_KEY]);
        let map = null;
        if (original?.planId && (replayed || list.some(row => row.status === "issued" && kept.has(row.id)))) {
          try {
            map = obligationsOf(original.accountId, () => ledgerFor(original.accountId))?.installments?.get(original.planId) || null;
          } catch {
            map = null;
          }
        }
        if (replayed && original?.planId && !map) continue;
        const outside = replayed && Boolean(map) && [...map.values()].some(slot => Number(slot?.byAccount) > 0.005);
        const items = original?.planId ? new Map(store.all("SELECT id, seq, due_date AS dueDate, note FROM plan_items WHERE plan_id = ?", original.planId).map(item => [item.id, item])) : new Map();
        const decided = [];
        for (const row of list) {
          const payment = parseJson(row.j, {});
          const candidate = payment[REPLAY_KEY];
          if (candidate && original?.planId && !outside) {
            const items = (Array.isArray(candidate.items) ? candidate.items : []).filter(cut => cut?.id).map(cut => ({ id: String(cut.id), seq: Number(cut.seq) || 0, dueDate: String(cut.dueDate || ""), note: cut.note || "", take: roundMoney(Number(cut.take) || 0) }));
            decided.push({ row, payment, planId: original.planId, held: items, outcome: "", legacy: {}, silent: true });
            continue;
          }
          const legacy = payment[LEGACY_KEY] || (candidate ? { plan: String(candidate.plan || ""), reason: original?.planId ? "bagsiz-para" : "asil-fatura-yok" } : {});
          const planId = original?.planId || String(legacy.plan || "");
          let held = null;
          let outcome = "";
          if (row.status !== "issued") outcome = "İade iptal edilmiş; kayıt gerekmedi.";
          else if (planId && kept.has(row.id) && map) {
            held = [];
            for (const [itemId, slot] of map) {
              const take = roundMoney(Number(slot?.byNote?.[row.id]) || 0);
              const item = items.get(itemId);
              if (take > 0.005 && item) held.push({ id: item.id, seq: Number(item.seq) || 0, dueDate: String(item.dueDate || ""), note: item.note || "", take });
            }
          } else if (planId && Array.isArray(payment.ownCutItems?.[planId])) {
            held = payment.ownCutItems[planId].filter(cut => cut?.id && Number(cut.take) > 0.005).map(cut => ({ id: String(cut.id), seq: Number(cut.seq) || 0, dueDate: String(cut.dueDate || ""), note: cut.note || "", take: roundMoney(Number(cut.take)) }));
          }
          if (held) held.sort((a, b) => (a.dueDate === b.dueDate ? a.seq - b.seq : a.dueDate < b.dueDate ? -1 : 1));
          if (!outcome) outcome = held ? (held.length ? `İade güncelleme anında kapattığı taksitlerde (${held.map(cut => `${dayText(cut.dueDate)} vadeli ${tl(cut.take)}`).join(", ")}) bırakıldı.` : "İade güncelleme anında kartın hiçbir taksitini kapatmıyordu; öyle bırakıldı.") : "İade bugünkü gibi kartın en eski açık taksitine dağılmaya devam eder.";
          decided.push({ row, payment, planId, held, outcome, legacy });
        }
        for (const { row, payment, planId, held, outcome, legacy, silent } of decided) {
          const next = { ...payment };
          delete next[LEGACY_KEY];
          delete next[REPLAY_KEY];
          if (held && planId) next[HELD_KEY] = { [planId]: held };
          store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(next), row.id);
          if (silent || row.status !== "issued") continue;
          const account = original?.accountId ? store.get("SELECT name FROM accounts WHERE id = ?", original.accountId)?.name || "" : "";
          const reason = LEGACY_REASON_TEXT[legacy.reason] || "işlem geçmişi okunamadı";
          sentences.push(
            `${account ? `${account} carisinin ` : ""}${original ? `${original.number || "numarasız"} numaralı ${dayText(original.date)} tarihli satış faturasına` : "bir satış faturasına"} ${dayText(row.date)} günü yazılmış ${row.number || "numarasız"} numaralı iadenin kestiği taksitler 2.5.3 güncellemesinde işlem geçmişinden yeniden kurulamadı, çünkü ${reason}. ${outcome} Taksit kartını açıp taksitleri denetleyin; iadenin başka bir taksiti kapatması gerekiyorsa iadeyi iptal edip yeniden yazın.`,
          );
        }
      }
      if (sentences.length) {
        const at = now();
        // 2.5.3 P1f (göç testi G8): HER İADE AYRI SATIR, cümle KESİLMEDEN — Mutabakat Günlüğü yalnız özet sütununu gösterir (report-center "Denetim"); önceden birden çok iadede tek
        // genel satır ("ayrıntı ayrı satırda" — hiçbir ekran göstermiyordu) ve 500 karakterde kesilen cümle (bağsız para nedeniyle "ne yapmalı" kısmı düşüyordu) yazılıyordu.
        try {
          for (const text of sentences) store.run("INSERT INTO integrity_log (id, at, action, tables, summary, detail_json) VALUES (?, ?, 'repair', 'invoices', ?, ?)", newId("integrity"), at, text, JSON.stringify([{ notice: true, text }]));
        } catch (error) {
          log?.warn?.("Mutabakat Günlüğü'ne yazılamadı", error);
        }
        store.run("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES (?, 'invoice.held.legacy', 'invoices', 'system', 'Sistem', ?, ?)", `event-${randomUUID()}`, JSON.stringify({ count: sentences.length, sentences: sentences.slice(0, 200) }), at);
      }
    });
    for (const sentence of sentences) log?.warn?.(sentence);
    return { settled: rows.length, sentences };
  }
  // 2.5.0 İzleyen küçük tur — S234-c (§19.5): Düzenle'den önceki kart payları (pre) ile sonrası arasındaki azalış kadar her kart karar (4) ile küçülür (shrinkPlan — kalanla sınırlı, fazlası avans);
  // carinin borcundan büyük kalan kartlar iadedeki gibi kırpılır (trimCovers). Kesim kaydı yazılmaz (iade belgesi yok; artırma kartı büyütmez — SK-42 (b) bugünkü davranış).
  // decrease: faturanın azalan tutarı — kart payındaki azalış onu aşamaz (Düzenle'deki öbür değişiklik — ör. eklenen peşin — kartı küçültmez).
  // S241 = A (§20.1): dönüş — kesilen tutar ve taksitler kart kart (iade belgesinin coverCuts / coverCutItems'ı gibi; çağıran faturanın editCuts kaydına yazar).
  // S-258-62 = A: faturanın borcu before.change kadar azaldı — fatura Mevcut Borç kartındaysa o kart (bölünmüşse kartlar) küçülür (plans.cutOwnCover); değilse null.
  const cutCoverOf = (user, accountId, invoiceId, before, note, dry = false) => (before?.view ? plans().cutOwnCover(user, accountId, before, { key: `inv:${invoiceId}`, amount: before.change, note, dry }) : null);
  // Kartların ödenmiş kısmından kesilen pay: { [kart]: TL }; yoksa null.
  const freedCuts = own => {
    const list = (own || []).filter(cut => cut.freed > 0.005);
    return list.length ? Object.fromEntries(list.map(cut => [cut.id, cut.freed])) : null;
  };
  function shrinkCoversByEdit(user, pre, touched, note, decrease, shares, before) {
    const out = { cuts: {}, items: {} };
    const limit = plans().beyondGrowth(before?.view, `inv:${pre.row.id}`, decrease);
    if (!(limit > 0.005)) return out;
    const own = cutCoverOf(user, pre.row.accountId, pre.row.id, { ...before, change: limit }, note);
    if (own) {
      for (const cut of own) touched.plans.add(cut.id);
      const freed = freedCuts(own);
      Object.assign(out, { cuts: Object.fromEntries(own.map(cut => [cut.id, cut.cut])), items: Object.fromEntries(own.map(cut => [cut.id, cut.items])), ...(freed ? { freed } : {}) });
      if (!own.alone) return out;
    }
    const post = coverState(pre.row.id);
    if (!post) return out;
    let room = roundMoney(limit - (own || []).reduce((sum, cut) => sum + cut.cut, 0));
    for (const planId of own ? [] : Object.keys(pre.coveredBy)) {
      const delta = roundMoney(Math.min(room, (pre.coveredBy[planId] || 0) - (post.coveredBy[planId] || 0)));
      if (delta > 0.005) room = roundMoney(room - delta);
      if (!(delta > 0.005)) continue;
      const log = [];
      const cut = plans().shrinkPlan(user, planId, delta, note, { log });
      if (cut > 0) {
        touched.plans.add(planId);
        out.cuts[planId] = roundMoney((out.cuts[planId] || 0) + cut);
        out.items[planId] = [...(out.items[planId] || []), ...log];
        const share = shares?.get(planId);
        if (share) share.planned = Math.max(0, roundMoney(share.planned - cut));
      }
    }
    if (plans()?.trimCovers) {
      for (const plan of plans().trimCovers(pre.row.accountId, user, note, { limit: room, shares })) {
        touched.plans.add(plan.id);
        out.cuts[plan.id] = roundMoney((out.cuts[plan.id] || 0) + plan.cut);
        out.items[plan.id] = [...(out.items[plan.id] || []), ...(plan.items || [])];
      }
    }
    return out;
  }
  // S241 = A (§20.1): Düzenle'den sonra taşınacak azalış kayıtları (null — kayıt tutulmaz: cari değişti ya da fatura taksitli oldu). Artışta (decrease < 0) kayıtlar EN YENİDEN geriye
  // artış kadar azalır (kesim tutarları — kartın küçülmesi — aynen kalır: S242 = A, artış kartı büyütmez). Çağrı writeIssued'dan SONRA: önceki kayıtlar ödeme alanına hemen geri yazılır
  // (Düzenle'nin kart payı ölçümü onlarla).
  function editCutsFor(existing, doc, decrease) {
    if (existing.kind !== "sale" && existing.kind !== "smm") return null;
    const old = editCutsOf(existing.paymentJson);
    const row = store.get("SELECT plan_id AS planId FROM invoices WHERE id = ?", existing.id);
    if ((doc.account?.id && doc.account.id !== existing.accountId) || row?.planId) {
      if (old.length) putEditCuts(existing.id, []);
      return null;
    }
    const keep = old.map(record => ({ ...record }));
    let rise = decrease < -0.005 ? roundMoney(-decrease) : 0;
    for (let i = keep.length - 1; i >= 0 && rise > 0.005; i -= 1) {
      const take = roundMoney(Math.min(rise, keep[i].amount));
      keep[i].amount = roundMoney(keep[i].amount - take);
      rise = roundMoney(rise - take);
    }
    if (old.length) putEditCuts(existing.id, keep);
    return keep;
  }
  function putEditCuts(invoiceId, records) {
    const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", invoiceId)?.j, {});
    if (records.length) payment.editCuts = records;
    else delete payment.editCuts;
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(payment), invoiceId);
  }
  // BULGU-2 (§19.6): Düzenle'de korunacak kendi kart adayı — AÇIK, tahsilatsız, faturanın kayıtlı ödemesi taksitli. Son karar writeIssued'da (yeni ödeme planı kayıtlıyla aynı mı).
  function ownPlanToKeep(existing) {
    if (!existing.planId) return null;
    const plan = store.get("SELECT id, total, status FROM plans WHERE id = ? AND deleted_at IS NULL AND invoice_id = ?", existing.planId, existing.id);
    if (!plan || !["active", "closed"].includes(plan.status) || store.get("SELECT 1 AS found FROM plan_entries WHERE plan_id = ? LIMIT 1", plan.id)) return null;
    const saved = parseJson(existing.paymentJson, {});
    if (saved.mode !== "installments" || !saved.installments) return null;
    // S-256-4: kapatılmış kart yalnız tutar, tarih, müşteri ve ödeme planı aynıysa kapalı ve elle yazılmış taksitleriyle durur; biri değiştiyse S235 = B (yeni kart, pencere söyler).
    return { id: plan.id, total: Number(plan.total) || 0, installments: saved.installments, closed: plan.status === "closed", deduct: saved.deductAdvance === true, advance: Number(saved.advance) || 0 };
  }
  const samePlanChoice = (keep, payment) => Boolean(keep) && payment.mode === "installments" && keep.deduct === (payment.deductAdvance === true) && sameInstallments(keep.installments, payment.installments);
  const samePlanShape = (keep, payment) => samePlanChoice(keep, payment) && Math.abs((Number(payment.rest) || 0) - keep.total) < 0.005 && Math.abs((Number(payment.advance) || 0) - keep.advance) < 0.005;
  // Kartın taksitleri, faturanın kayıtlı ödeme planından farklıysa (vade, tutar ya da açıklama elle değişmiş); değilse null.
  function handSetItems(keep) {
    if (!(keep?.total > 0)) return null;
    const items = store.all("SELECT due_date AS dueDate, amount, note FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", keep.id);
    const shape = list => JSON.stringify(list.map(item => [item.dueDate, Math.round((Number(item.amount) || 0) * 100), item.note || ""]));
    return items.length && shape(items) !== shape(plans().validDistribution(keep.installments, roundMoney(keep.total - keep.advance))) ? items : null;
  }
  // 2.5.5 G3 (S-255-10 = B: elle verilen vade ve açıklama durur, tutar farkı son taksite): Düzenle'de elle dokunulmuş kendi kartın yeni kalanla farkı (kuruş farkı 0 olabilir: yalnız fatura
  // tarihi değişti). null: kart korunmaz, bugünkü yol (yeni plan). keep.total ↔ kayıtlı kalan: kartı başka kayıt (iade) kesmişse korunmaz.
  function touchedCardDelta(keep, edit, doc, payment) {
    if (!keep || keep.closed || !edit || payment.mode !== "installments" || doc.account.id !== edit.accountId || !samePlanChoice(keep, payment)) return null;
    if (Math.abs((Number(parseJson(edit.paymentJson, {}).rest) || 0) - keep.total) >= 0.005) return null;
    const items = handSetItems(keep);
    if (!items || items.some(item => item.dueDate < doc.date)) return null;
    if (!(splitOf(payment) > 0.005)) return null;
    // 2.5.8: taksitlere bölünen tutarın farkı (düşen avansın farkı kartın bölünmemiş kısmına yazılır — moveCardTail).
    const delta = roundMoney(splitOf(payment) - (keep.total - keep.advance));
    // S-258-102 = A: kapora sonradan silinmiş ya da azalmışsa taksitler elle tamamlanmış olabilir; fark, taksitlerin bugünkü toplamından ölçülenden büyük olmaz (toplam faturayı aşmaz).
    return (Number(payment.advance) || 0) < keep.advance - 0.005 ? Math.min(delta, roundMoney(splitOf(payment) - items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0))) : delta;
  }
  /**
   * 2.5.5 S-255-20 = A: tutarı küçültülen faturanın korunan kartından kesilen taksitler belgenin ödeme alanında durur (payment_json.tailCuts: { planId, cuts, left }); tutar geri büyütülünce önce onlar
   * eski vadesi ve açıklamasıyla dolar, artanı son taksite yazılır. left: kesimden sonra kartta kalan taksitler ve tutarları — kart o günden beri yeniden bölünmüşse kayıt kullanılmaz.
   */
  const cardAmounts = planId => store.all("SELECT id, amount FROM plan_items WHERE plan_id = ? ORDER BY id", planId).map(item => [item.id, toCents(item.amount)]);
  function tailCutsOf(edit, planId) {
    const saved = parseJson(edit.paymentJson, {}).tailCuts;
    return saved?.planId === planId && Array.isArray(saved.cuts) && JSON.stringify(saved.left) === JSON.stringify(cardAmounts(planId)) ? saved.cuts : [];
  }
  function putTailCuts(invoiceId, planId, cuts) {
    if (!cuts.length) return;
    const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", invoiceId)?.j, {});
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, tailCuts: { planId, cuts, left: cardAmounts(planId) } }), invoiceId);
  }
  /** Korunan kartı yeni kalana getirir (delta: fark). cuts: önceki kesimler; dönüş: geriye kalan kesimler. */
  function moveCardTail(user, planId, { delta, rest, cuts, note }) {
    if (delta < -0.004) {
      const log = [];
      plans().shrinkTail(user, planId, -delta, note, { log });
      return [...cuts, ...log];
    }
    if (!(delta > 0.004)) return cuts;
    let back = plans().growForInvoice(user, planId, delta, rest, note, { items: cuts })?.grow || 0;
    const kept = cuts.map(row => ({ ...row }));
    for (const row of [...kept].reverse()) {
      const taken = Math.min(back, row.take);
      row.take = roundMoney(row.take - taken);
      back = roundMoney(back - taken);
    }
    return kept.filter(row => row.take > 0.005);
  }
  /** 2.5.5 G3: yeniden kurulan karta eski kartın kullanıcı bilgileri (kart no, ad, not, telefon, grup, kayıt bağı); programın yazdığı ad ve not yenilenir. */
  function carriedCard(card, edit, doc, what) {
    if (!card || !edit || doc.account.id !== edit.accountId) return { account: doc.account, note: what };
    const { refNo, name, note, ...fields } = card;
    const label = INVOICE_KINDS[edit.kind].label;
    const auto = [`${label} ${edit.number}`, `${label} ${PENDING_TAG}`].includes(note);
    const ownName = [doc.account.name, parseJson(edit.partyJson, {}).name].includes(name);
    return { account: { ...doc.account, ...fields }, refNo, name: ownName ? "" : name, note: auto ? what : note };
  }
  // 2.5.0 İzleyen tur 2 — İş 4 (S238 = A; tasarım §19.3, §20.4): iade iptali ve iade Düzenle'si TEK yardımcıdan — iadenin küçülttüğü kapsayan Mevcut Borç kartları (coverCutItems) ve asıl
  // faturanın KENDİ kartı (ownCutItems) kayıtlı taksitlere geri büyür. Çağrı iadenin eski etkileri geri alındıktan SONRA (kendi kartın hedefi faturanın iadesiz açığıdır — ownTarget).
  // ownWithoutRecord: kendi kartın kesim kaydı yoksa (eski iade) iptalde bugünkü gibi son taksite büyür; Düzenle'de büyütülmez (yeni iadenin farkı retarget → ownCard ile — bugünkü yol).
  const cutPlansOf = json => {
    const { ownCutItems, ownCut } = parseJson(json, {});
    return new Set([...Object.keys(ownCutItems || {}), ...Object.keys(ownCut || {})]);
  };
  /**
   * Asıl faturası arşivdeki, devirden önce yazılmış iadenin karttan daha düşülmemiş kısmı karttan düşer ve iadenin kesim kaydına eklenir. Kartta tutulan (işaretli) iadeye dokunulmaz.
   * itemised: false — öbür iadenin aldığı yer: yalnız tutar yazılır (o iade iptal edilirse kart, devredilmemiş dosyadaki gibi son taksitten büyür: ownCutTail).
   */
  function cutArchivedCard(user, planId, returnId, touched, note, { itemised = true } = {}) {
    const row = store.get("SELECT payable_total AS amount, payment_json AS j FROM invoices WHERE id = ?", returnId);
    if (!row || lockAwareOf(row.j)) return;
    const payment = parseJson(row.j, {});
    const items = Array.isArray(payment.ownCutItems?.[planId]) ? payment.ownCutItems[planId] : [];
    const sumOf = list => list.reduce((sum, item) => sum + (Number(item?.take) || 0), 0);
    const before = Number(payment.ownCut?.[planId]) || sumOf(items);
    const log = [];
    const cut = plans()?.shrinkPlan?.(user, planId, roundMoney((Number(row.amount) || 0) - refundOf(returnId) - before), note, { log }) || 0;
    if (!(cut > 0.005)) return;
    touched.plans.add(planId);
    const merged = itemised ? [...items, ...log] : items;
    const total = roundMoney(before + cut);
    const tail = itemised ? 0 : roundMoney((Number(payment.ownCutTail?.[planId]) || 0) + sumOf(log));
    const next = { ...payment, ...(merged.length ? { ownCutItems: { ...payment.ownCutItems, [planId]: merged } } : {}), ...(total > sumOf(merged) + 0.005 ? { ownCut: { ...payment.ownCut, [planId]: total } } : {}), ...(tail > 0.005 ? { ownCutTail: { ...payment.ownCutTail, [planId]: tail } } : {}) };
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(next), returnId);
  }
  function undoReturnCuts(user, returnRow, touched, note, { ownWithoutRecord = true } = {}) {
    restoreCuts(user, { id: returnRow.id }, touched, note);
    const original = store.get("SELECT id, plan_id AS planId, payment_json AS paymentJson FROM invoices WHERE id = ?", returnRow.originalId);
    const saved = store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnRow.id)?.j;
    const { ownCutItems: ownItems, ownCut } = parseJson(saved, {});
    // 2.5.8 (ET-05; devirli = devirsiz — S-KD3-3 = a): devirden ÖNCE yazılmış iadenin asıl faturası arşivdedir, hedef ondan okunamaz; kart iadenin kendi kaydındaki taksitlere geri büyür.
    if (!original) {
      for (const planId of cutPlansOf(JSON.stringify({ ownCutItems: ownItems, ownCut }))) {
        const items = Array.isArray(ownItems?.[planId]) ? ownItems[planId] : [];
        const cut = roundMoney(Number(ownCut?.[planId]) || items.reduce((sum, item) => sum + (Number(item?.take) || 0), 0));
        const total = Number(store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", planId)?.total);
        if (!(cut > 0.005) || !Number.isFinite(total) || !plans()?.growForInvoice?.(user, planId, cut, roundMoney(total + cut), note, { items, unplanned: ownUnsplitOf(saved, planId) })) continue;
        touched.plans.add(planId);
        // Aynı faturanın, kart dolu olduğu için yazıldığı gün karta sığmamış öbür iadesi açılan yeri alır (devredilmemiş dosyada hedef faturanın bütün iadelerinden okunur).
        const others = store.all(`SELECT r.src_id AS id FROM archive_refs r JOIN archive_refs mine ON mine.archive_id = r.archive_id AND mine.src_table = 'invoices' AND mine.field = 'original_id' AND mine.src_id = ?
          JOIN invoices i ON i.id = r.src_id AND i.kind = 'sale_return' AND i.status = 'issued' WHERE r.src_table = 'invoices' AND r.field = 'original_id' AND r.src_id <> ? ORDER BY i.rowid`, returnRow.id, returnRow.id);
        for (const { id } of others) cutArchivedCard(user, planId, id, touched, note, { itemised: false });
      }
    }
    if (!original?.planId) return;
    const restore = ownItems && Array.isArray(ownItems[original.planId]) ? ownItems[original.planId] : null;
    const unsplit = ownUnsplitOf(saved, original.planId);
    if (restore || unsplit || ownWithoutRecord) ownCard(user, original, touched, note, { restore, unsplit });
  }
  // İadenin küçülttüğü Mevcut Borç kartları geri büyür (iade iptali / düzenlemesi).
  // S238 = A (§19.3): kayıtlı kesilen taksitler (coverCutItems) aynı taksitlere geri yazılır; kaydı olmayan eski iade son taksite (bugünkü).
  function restoreCuts(user, returnRow, touched, note) {
    const payment = parseJson(returnRow?.paymentJson ?? store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", returnRow?.id)?.j, {});
    const cuts = payment.coverCuts || {};
    const items = payment.coverCutItems && typeof payment.coverCutItems === "object" ? payment.coverCutItems : {};
    for (const [planId, cut] of Object.entries(cuts)) {
      const total = Number(store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", planId)?.total);
      if (!Number.isFinite(total) || !plans()?.growForInvoice) continue;
      if (plans().growForInvoice(user, planId, Number(cut) || 0, roundMoney(total + (Number(cut) || 0)), note, { items: Array.isArray(items[planId]) ? items[planId] : null, unplanned: unplannedCut(cut, items[planId]) })) {
        touched.plans.add(planId);
        (touched.grown ||= []).push({ id: planId, grow: Number(cut) || 0 });
      }
    }
  }

  // lib/return-recut.mjs'in fatura ayağı: bu dosyadaki faturanın iadeleri. Kilit kuralına giren iadenin kaydı değişmez (S-FARK251-1 = B); asıl faturası arşivdeki iade de olduğu gibi kalır.
  const returnCuts = {
    list: accountId =>
      store
        .all(
          `SELECT r.id, r.original_id AS originalId, r.payment_json AS json, COALESCE((SELECT MIN(e.created_at) FROM account_entries e WHERE e.source = 'invoice' AND e.source_id = r.id), r.created_at) AS at
           FROM invoices r JOIN invoices o ON o.id = r.original_id WHERE r.account_id = ? AND +r.kind = 'sale_return' AND +r.status = 'issued' ORDER BY r.rowid`,
          accountId,
        )
        .filter(row => !hasCuts(row.json, "heldCutItems"))
        .map(({ json, ...row }) => ({ ...row, accountId, cards: [...new Set([...Object.keys(parseJson(json, {}).coverCuts || {}), ...cutPlansOf(json)])] })),
    // Asıl faturası arşivdeki iadeler: kartı kesmemiştir, yalnız defterdedir.
    past: accountId =>
      store.all(
        `SELECT r.id, COALESCE((SELECT MIN(e.created_at) FROM account_entries e WHERE e.source = 'invoice' AND e.source_id = r.id), r.created_at) AS at
         FROM invoices r WHERE r.account_id = ? AND +r.kind = 'sale_return' AND +r.status = 'issued' AND NOT EXISTS (SELECT 1 FROM invoices o WHERE o.id = r.original_id)`,
        accountId,
      ),
    undo(user, { id }, note) {
      const { coverCuts, coverCutItems, coverFreed, ownCutItems, ownCut, ownCutTail, ...rest } = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j, {});
      const own = Object.fromEntries([...cutPlansOf(JSON.stringify({ ownCutItems, ownCut }))].map(planId => [planId, Number(ownCut?.[planId]) || roundMoney((ownCutItems?.[planId] || []).reduce((sum, item) => sum + (Number(item?.take) || 0), 0))]));
      for (const cuts of [{ coverCuts, coverCutItems }, { coverCuts: own, coverCutItems: Object.fromEntries(Object.keys(own).map(planId => [planId, ownCutItems?.[planId] || []])) }]) restoreCuts(user, { id, paymentJson: JSON.stringify(cuts) }, { plans: new Set() }, note);
      store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify(rest), id);
    },
    cut(user, { id, originalId, accountId, at }, note) {
      const before = asOf(store, { until: at, ref: id, own: false }, () => originalStateOf({ id: originalId }, accountId));
      const paymentOf = () => parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j, {});
      const { [LOCK_AWARE]: lockMark = null, keptCovers, keptCoverItems, keptFreed } = paymentOf();
      asOf(store, { until: at, ref: id }, () => retarget(user, before, { plans: new Set() }, note, id, { lockMark }));
      if (!keptCovers || lockKeptReturns(originalId, id).size) return;
      const payment = paymentOf();
      const keptCut = Object.fromEntries(Object.keys({ ...keptCovers, ...payment.coverCuts }).map(planId => [planId, { cut: Number(payment.coverCuts?.[planId]) || 0, items: payment.coverCutItems?.[planId] || [] }]));
      store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, keptCovers, ...(keptCoverItems ? { keptCoverItems } : {}), ...(keptFreed ? { keptFreed } : {}), keptCut }), id);
    },
  };
  // Kesimi kesin reddedecek e-Belge sorunları (satıcı, alıcı, iade referansı, tür karışımı). Hesaplama ucu (calc) da aynısını döner (B7).
  function issueBlockers(doc) {
    if (doc.profile === "KAGIT" || !doc.meta.own) return [];
    return [...sellerProblems(doc.profile, doc.settings), ...partyProblems(doc.party, { profile: buyerProfileOf(doc.profile), role: "buyer", payable: c2(doc.money.payable) }), ...returnProblems(doc.profile, doc.kind, doc.returnRef || doc.original?.number, doc.original?.number), ...returnRefShape(doc), ...mixProblems(doc.profile, doc.computed?.lines || [])];
  }
  // MM1: yazılan referans 16 karakter ama harf/rakam dışı (ör. "/") ise ayrıca söylenir.
  const returnRefShape = doc => (doc.returnRef && doc.returnRef.length === 16 && !RETURN_REF.test(doc.returnRef) ? ["İade Edilen Belge No (e-Belge Referansı) yalnız harf (A–Z) ve rakam içermeli."] : []);
  function writeIssued(user, doc, payment, { id = null, force = {}, defer = false, edit = null, pre = undefined, keepEvents = null, keepers = null, keepPlan = null, oldCard = null, keepCheques = null, sameReturn = false, first = null, firstStock = null, oldEndorsed = null } = {}) {
    const s = doc.settings;
    const meta = doc.meta;
    // "Kes, Sonra Gönder" (e-Belge): bütün etkiler şimdi işlenir; resmî numara entegratöre gönderilirken verilir.
    let later = Boolean(!edit && defer && deferableDoc(doc));
    // Dar kontrol 2.4.3 (O1): numara kayıtta verilecekse (Kaydet ve Gönder, düz Kaydet, toplu kayıt, banka iade faturası) ve aynı seride daha eski
    // tarihli gönderilebilir numarasız bekleyen varsa yeni belge numara ALMAZ: kaydedilir, numarasız Gönderilecekler'e girer (yoksa eskiler kalıcı
    // kronoloji engeline düşerdi). Kural tek yerde (olderPending); gönderimdeki numara (numberForSend) aynı kuralı işlem içinde yeniden uygular.
    const deferable = Boolean(!edit && deferableDoc(doc));
    let orderHeld = 0;
    // e-Belge: alıcı ve satıcı bilgisi eksiksiz olmalı (GİB doğrulaması).
    const problems = issueBlockers(doc);
    // MM1: iade referansı sorunu iadeye özgü kodla (alan: returnRef) söylenir.
    const refProblems = doc.profile === "KAGIT" || !doc.meta.own ? [] : [...returnProblems(doc.profile, doc.kind, doc.returnRef || doc.original?.number, doc.original?.number), ...returnRefShape(doc)];
    if (refProblems.length) fail400(refProblems.join(" "), "returnRef", { code: "einvoice-return-reference", problems: refProblems });
    if (problems.length) fail400(problems.join(" "), "party", { code: "einvoice-party", problems });
    const invoiceId = id || newId("invoice");
    const touched = { accounts: new Set([doc.account.id]), items: new Set(), cash: false, cheques: { accountIds: [], chequeIds: [] }, plans: new Set() };
    // v2.1.0 (bank.post): fatura, stok, cari, peşin tahsilat/ödeme (her peşin satır kendi İşlem No'lu işlem başlığıyla), çek/senet
    // ve taksit kartı tek işlemde. Düzenlemede (edit) çağıran editInvoice'ın bank.post işleminin içindedir.
    // K7 (Aşama 7): formdan seçilen hesaplar (finRef); Düzenle'de çağıran (editInvoice) eski ve yeni hesaplarla kendisi denetler. Banka → masraf
    // yolu (bankAccountId) Banka servisinin kendi K7'sinden geçer.
    const k7 = edit ? null : banking.negative(payment.cash.map(item => item.finRef).filter(Boolean), doc.date, force.negative === true);
    const result = bank.post({ user, module: "invoice", op: edit ? "update" : "create", prev: edit || undefined, similarOk: force.similar === true, guard: k7?.guard || null, write: () => {
      k7?.capture();
      period?.assertOpen(doc.date, "Fatura");
      orderLinks.assertWrite(doc, { edited: edit?.id || "", selfId: invoiceId, confirmed: force.order === true });
      // 2.5.1 M2 tur 2 — S-DKM2-2 = A: yeni satıştan iade cariyi Değersiz Alacak yüzünden eksiye düşürüyorsa 409 (Düzenle'de denetim editInvoice'ta — öncesi Düzenle'den önceki bakiye).
      const writeOffGuard = !edit && doc.kind === "sale_return" ? writeOffGuardOf(doc.account.id, doc.original?.id, "return") : null;
      // v2.0.24: iadeden önce asıl faturanın açığı ve onu kapsayan kartlar (düzenlemede eski iade geri alınmadan önce).
      const before = pre !== undefined ? pre : doc.kind === "sale_return" ? originalStateOf(doc.original, doc.account.id) : null;
      ensureNewItems(user, doc, invoiceId, touched);
      // Numara (kesme anında; iki kişi aynı anda kesse de BEGIN IMMEDIATE sıraya sokar).
      let series = "";
      let year = 0;
      let seq = 0;
      let number = doc.number;
      if (edit && (meta.own || edit.seq > 0)) {
        ({ series, year, seq, number } = edit);
      } else if (edit) {
        if (!number) fail400(doc.kind === "purchase" ? "Tedarikçinin fatura numarasını yazın (faturanın üstündeki No)." : "Fatura numarasını yazın.", "number");
        const twin = duplicateProblem(doc, invoiceId);
        if (twin) throw new HttpError(409, twin, { code: "invoice-duplicate", field: "number" });
      } else if (later) {
        series = numberSeriesOf(doc);
        year = Number(doc.date.slice(0, 4));
        // Dar kontrol 2 (B5): numarasız kaydedilen belge (Kes, Sonra Gönder) numarasını gönderimde serinin SONUNA alır; serinin son numaralı
        // belgesinden eski tarihliyse doğar doğmaz kalıcı kronoloji engeline düşerdi. D4 (Düzenle'de tarih) ile aynı kural, kayıtta reddedilir
        // (ileti ön hesapla aynı — I23).
        assertChronology(series, year, doc.date);
      } else if (ownNumbered(doc)) {
        series = numberSeriesOf(doc);
        year = Number(doc.date.slice(0, 4));
        assertChronology(series, year, doc.date);
        orderHeld = deferable ? olderPending(series, year, doc.date, invoiceId) : 0;
        if (orderHeld) later = true;
        else ({ seq, number } = nextNumber(series, year, s));
      } else {
        if (!number) fail400(doc.kind === "purchase" ? "Tedarikçinin fatura numarasını yazın (faturanın üstündeki No)." : "Fatura numarasını yazın.", "number");
        const twin = duplicateProblem(doc, invoiceId);
        if (twin) throw new HttpError(409, twin, { code: "invoice-duplicate", field: "number" });
      }
      const totals = doc.computed.totals;
      const money = doc.money;
      const ettn = id ? store.get("SELECT ettn FROM invoices WHERE id = ?", id)?.ettn || randomUUID() : randomUUID();
      const stamp = now();
      const columns = {
        kind: doc.kind,
        scenario: doc.scenario,
        status: "issued",
        series,
        year,
        seq,
        number,
        ettn,
        issue_date: doc.date,
        issue_time: doc.time,
        account_id: doc.account.id,
        party_json: JSON.stringify(doc.party),
        seller_json: JSON.stringify(sellerParty(s)),
        profile: doc.profile,
        type_code: typeCode(doc.kind, doc.computed.lines),
        currency: doc.currency,
        rate: doc.rate,
        prices_include_vat: doc.pricesIncludeVat ? 1 : 0,
        discount_rate: doc.discountRate,
        stoppage_rate: doc.stoppageRate,
        base_total: c2(totals.base),
        discount_total: c2(totals.discount),
        net_total: c2(totals.net),
        goods_net: c2(totals.goodsNet),
        service_net: c2(totals.serviceNet),
        vat_total: c2(totals.vat),
        withheld_total: c2(totals.withheld),
        stoppage_total: c2(totals.stoppage),
        gross_total: c2(totals.gross),
        payable_total: c2(totals.payable),
        try_net: c2(money.net),
        try_vat: c2(money.vat),
        try_withheld: c2(money.withheld),
        try_stoppage: c2(money.stoppage),
        try_payable: c2(money.payable),
        gl_json: JSON.stringify(money.byAccount),
        payment_json: JSON.stringify({ cash: payment.cash.map(item => ({ amount: item.amount, method: item.method, ...(item.lineKey ? { lineKey: item.lineKey } : {}), ...((item.finRef ?? item.bankAccountId) ? { bankAccountId: item.finRef ?? item.bankAccountId } : {}) })), cheques: payment.cheques.map(item => ({ instrument: item.instrument, amount: item.amount, dueDate: item.dueDate, serialNo: item.serialNo, bank: item.bank, ...(item.bankAccountId ? { bankAccountId: item.bankAccountId } : {}) })), endorse: payment.endorse.map(item => item.id), mode: payment.mode, installments: payment.installments, rest: payment.rest , ...(payment.deductAdvance === undefined ? {} : { deductAdvance: payment.deductAdvance, ...(payment.advance ? { advance: payment.advance } : {}) }), ...(sameReturn ? returnCutsOf(edit.paymentJson) : {}) }),
        due_date: payment.dueDate,
        plan_id: "",
        original_id: originalColumnOf(doc.original),
        order_no: doc.orderNo,
        order_date: doc.orderDate,
        despatch_no: doc.despatchNo,
        despatch_date: doc.despatchDate,
        paper_no: doc.paperNo,
        return_ref: doc.returnRef || "",
        vat_period: doc.vatPeriod || "",
        note: doc.note,
        updated_by: user.id,
        updated_at: stamp,
        issued_by: user.id,
        issued_at: stamp,
      };
      // Düzenle: ürünlerin bu faturada yazılı satış maliyeti (aynı ürün iki kalemdeyse sonuncusu) ve alış fiyatı (fiyatlı kalemlerin sonuncusu).
      const recorded = new Map();
      if (edit) {
        delete columns.issued_by;
        delete columns.issued_at;
        for (const line of linesOf(edit.id)) if (line.itemId) recorded.set(line.itemId, { cost: Number(line.unitCost) || 0, price: (line.goods ? cardPriceOf(Math.round(line.net * 100), edit.rate, line.qty) : 0) || recorded.get(line.itemId)?.price || 0 });
        store.run("DELETE FROM invoice_lines WHERE invoice_id = ?", invoiceId);
        store.run(`UPDATE invoices SET ${Object.keys(columns).map(key => `${key} = ?`).join(", ")} WHERE id = ?`, ...Object.values(columns), invoiceId);
        if (edit.eStatus) store.run("UPDATE invoices SET e_status = ? WHERE id = ?", edit.eStatus, invoiceId);
      } else if (id) {
        const draft = store.get("SELECT status FROM invoices WHERE id = ?", id);
        if (draft?.status !== "draft") throw new HttpError(409, "Bu taslak bu arada kaydedilmiş ya da silinmiş. Listeyi yenileyin.", { code: "invoice-stale" });
        store.run("DELETE FROM invoice_lines WHERE invoice_id = ?", id);
        store.run(`UPDATE invoices SET ${Object.keys(columns).map(key => `${key} = ?`).join(", ")} WHERE id = ?`, ...Object.values(columns), id);
      } else {
        const all = { id: invoiceId, ...columns, created_by: user.id, created_at: stamp };
        store.run(`INSERT INTO invoices (${Object.keys(all).join(", ")}) VALUES (${Object.keys(all).map(() => "?").join(", ")})`, ...Object.values(all));
      }
      // 2.5.2 KTA-IADE (b): arşivdeki asıl faturanın başvurusu (devrin biçimi; aynı işlemde).
      writeArchiveRef(invoiceId, doc.original, stamp);
      // 2.5.2 UD #4586 — BM-UD4586-DVR-1 = A (BAŞ MİMAR KARARI 11.12.2026 10:25 UTC; S-UD4586-1 = A, S-KS35-2 = A — devirli = devirsiz): arşivdeki faturaya satıştan iadenin İŞARETİ.
      // retarget arşivdeki faturada çalışmaz (asıl fatura canlı dosyada yok — coverState null) → işaret hiç yazılmıyordu; tek borç sırası işaretsiz satış iadesini kural dışı sayıyor
      // (S-KTA2-1 = B dalı), iade faturanın yeni yıla taşınan KENDİ kartını kapatmıyordu. Ölçü retarget ile AYNI (kopya yok): yeni iade → yazım anındaki kilit (underLock, asıl faturanın
      // günü = arşivdeki fatura); Düzenle → ESKİ belgenin işareti (S-K4B4-1 = A; yoksa yazılmaz).
      if (doc.kind === "sale_return" && doc.original?.archived) {
        // 2.5.8 (ET-05): devirden önce Mevcut Borç kartını kesmiş iadenin Düzenle'si kartı geri büyüttü (undoReturnCuts) — yeni iade kartta, devirden sonra yazılan iade gibi durur (yeniden kesilmez).
        const mark = edit && !(!sameReturn && hasCuts(edit.paymentJson, "coverCuts")) ? lockMarkOf(edit.paymentJson) : underLock(bondLockNow(), String(doc.original.issueDate || ""), doc.date);
        if (mark !== null) {
          const payment = parseJson(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", invoiceId)?.j, {});
          if (payment[LOCK_AWARE] !== mark) store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, [LOCK_AWARE]: mark }), invoiceId);
        }
      }
      if (later) store.run("UPDATE invoices SET e_status = 'waiting', e_profile = ? WHERE id = ?", doc.profile, invoiceId);
      // Kalemler ve stok hareketleri.
      const what = `${meta.label} ${number || "(gönderilecek)"}`;
      const noteFor = line => `${what} · ${doc.party.name}${line.description ? ` · ${line.description}` : ""}`.slice(0, 300);
      // Aynı ürün iki kalemdeyse kartın fiyatını fiyatlı olan sonuncusu yazar (2.5.5: Düzenle'de de — "10 al 1 bedava" kaleminin 0'ı fiyatı örtmez).
      const lastLineOf = new Map();
      const linePrices = doc.computed.lines.map(line => cardPriceOf(line.net, doc.rate, line.qty));
      doc.lines.forEach(({ itemId }, index) => {
        if (linePrices[index] > 0 || !(linePrices[lastLineOf.get(itemId)] > 0)) lastLineOf.set(itemId, index);
      });
      doc.computed.lines.forEach((line, index) => {
        const input = doc.lines[index];
        const lineId = newId("iline");
        let moveId = "";
        let unitCost = 0;
        if (input.itemId && input.goods && stockKind(doc.kind)) {
          const tryNet = lineTryNet(line, doc.rate);
          unitCost = doc.kind === "purchase" ? roundMoney(tryNet / 100 / line.qty) : 0;
          if (doc.kind === "sale") unitCost = saleCostOf(input.itemId, recorded);
          moveId = stock().invoiceStock.add(user, {
            itemId: input.itemId,
            kind: stockKind(doc.kind),
            qty: line.qty,
            unitPrice: roundMoney(tryNet / 100 / line.qty),
            amount: c2(tryNet),
            date: doc.date,
            note: noteFor(input),
            reason: stockReason(doc.kind),
            invoiceId,
            // 2.5.8 T1-22: Düzenle'de faturanın eski ürünü burada sorulmaz; son durum denetimi yalnız stok düzenlemeden öncekinden de eksiye düşerse sorar. Yeni eklenen ürün burada sorulur.
            force: force.stock === true || edit?.stockBefore.has(input.itemId) === true,
            unitCost: doc.kind !== "purchase" || index !== lastLineOf.get(input.itemId) ? 0 : edit ? editedCardPrice(edit, input.itemId, linePrices[index], recorded.get(input.itemId)) : linePrices[index],
            first: firstStock && { ...firstStock, by: keepers?.goods({ itemId: input.itemId, kind: stockKind(doc.kind), qty: line.qty })?.createdBy || user.id },
          });
          touched.items.add(input.itemId);
        } else if (input.itemId && doc.kind === "sale") unitCost = saleCostOf(input.itemId, recorded);
        store.run(
          `INSERT INTO invoice_lines (id, invoice_id, seq, item_id, goods, code, name, description, unit, qty, unit_price, discount_rate, base, discount, net, vat_rate, vat, withholding_code, withholding_num,
             withholding_den, withheld, exemption_code, gross, payable, gl_account, expense_code, unit_cost, origin_line_id, move_id, serial_no, lot_no, order_line_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          lineId, invoiceId, index + 1, input.itemId, input.goods ? 1 : 0, input.code, input.name, input.description, input.unit, line.qty, line.unitPrice, line.discountRate, c2(line.base), c2(line.discount), c2(line.net),
          line.vatRate, c2(line.vat), line.withholdingCode, line.withholdingNum, line.withholdingDen, c2(line.withheld), line.exemptionCode, c2(line.gross), c2(line.payable), input.account, input.expenseCode, unitCost,
          input.originLineId, moveId, input.serialNo || "", input.lotNo || "", input.orderLineId || "",
        );
      });
      // Cari: faturanın borcu/alacağı (TL karşılığı).
      const service = accounts();
      service.invoiceEntry.add(user, doc.account.id, { kind: meta.party, amount: c2(money.payable), date: doc.date, note: `${what}${doc.currency !== "TRY" ? ` (${moneyText(c2(totals.payable), doc.currency)} × ${doc.rate})` : ""}`, invoiceId, first });
      // Peşin tahsilat / ödeme (Kasa ↔ cari).
      for (const item of payment.cash) {
        const into = inflow(doc.kind);
        if (!into) cash?.guardOut?.(item.amount, doc.date, force.cash === true, item.method);
        // bankAccountId (v2.1.0 Aşama 4): Banka → KDV'li masraf (issueBankFee) hesabı kendisi denetleyip verir; fatura formunun satırında hesap
        // paymentInput'ta seçilir (finRef, Aşama 7). Satır o hesaba bağlı yazılır (fin_ref).
        const ref = item.finRef !== undefined ? item.finRef : item.bankAccountId || "";
        const line = { lineKey: item.lineKey, kind: into ? "in" : "out", amount: item.amount, method: item.method, date: doc.date, finRef: ref };
        service.invoiceEntry.add(user, doc.account.id, { kind: into ? "in" : "out", amount: item.amount, date: doc.date, note: `${what} · ${doc.meta.return ? (into ? "iade tahsilatı" : "iade ödemesi") : into ? "peşin tahsilat" : "peşin ödeme"}`, invoiceId, method: item.method, eventId: keepEvents?.(line)?.eventId || "", finRef: ref, pos: item.pos || null, first: keepers && { at: first?.at || "", by: keepers.cash(line)?.createdBy || user.id } });
        touched.cash = true;
      }
      // Çek / senet: satışta alınan (portföy), alışta verilen; carinin bakiyesiyle mahsup çek olayından gelir.
      // Düzenle'de aynı evrak (keepCheques): çek kartından yazılmış açıklaması kalır, otomatik açıklama yeni numarayla yazılır; hesabı değişmediyse kayıttaki gibi kalır.
      const autoNote = edit ? `${meta.label} ${edit.number || PENDING_TAG}` : "";
      const writtenCheques = [];
      for (const item of payment.cheques) {
        const before = keepCheques?.get(item.id) || null;
        keepCheques?.delete(item.id); // eski evrakın yerine tek satır geçer
        // Tutarı büyüyen evrak şimdi verilmiş sayılır: eklenen kısım, arada açılmış kartın tahsilatıdır (2.5.4'teki gibi). Aynı kalan ya da küçülen kendi ilk anında durur.
        const old = before || (item.id ? null : keepers?.cheque?.(item));
        const place = old && toCents(item.amount) <= toCents(old.amount) ? old.place : null;
        const sameAccount = before?.instrument === item.instrument && before.bankAccountId === (item.bankAccountId || "");
        const created = cheques().invoiceCheques.create(user, { direction: INVOICE_KINDS[doc.kind].side === "sale" ? "in" : "out", instrument: item.instrument, amount: item.amount, issueDate: doc.date, dueDate: item.dueDate, accountId: doc.account.id, serialNo: item.serialNo, bank: item.bank || (sameAccount && before.bankAccountId ? before.bank : ""), drawer: item.drawer || (before?.drawer === "" ? "" : doc.party.name), note: before && before.note !== autoNote ? before.note : what, ...(item.bankAccountId ? { bankAccountId: item.bankAccountId } : {}) }, { invoiceId, note: number, previous: before, keepAccount: sameAccount, first: first && place ? place : null });
        writtenCheques.push(created);
        touched.cheques.chequeIds.push(created.id);
      }
      if (writtenCheques.length) cheques().invoiceCheques.assertDistinct(writtenCheques);
      for (const item of payment.endorse) {
        const endorsed = cheques().invoiceCheques.endorse(user, item.id, { accountId: doc.account.id, date: doc.date, invoiceId, note: number, first: oldEndorsed?.has(item.id) ? first : null });
        touched.cheques.chequeIds.push(endorsed.id);
        for (const effect of endorsed.effects) if (effect.accountId) touched.accounts.add(effect.accountId);
      }
      // Kalan: taksit kartı (satış) ya da vadeli açık hesap.
      let planId = "";
      const delta = touchedCardDelta(keepPlan, edit, doc, payment);
      // BULGU-2 (§19.6): Düzenle'de kart kayıtlıyla aynıysa AYNEN kalır (kimlik, kart no, taksitler); değilse korunmuş eski kart şimdi kaldırılır (bugünkü yol).
      if (keepPlan && edit && doc.date === edit.issueDate && doc.account.id === edit.accountId && samePlanShape(keepPlan, payment) && (!keepPlan.closed || c2(doc.money.payable) === roundMoney(edit.tryPayable))) {
        planId = keepPlan.id;
        store.run("UPDATE invoices SET plan_id = ? WHERE id = ?", planId, invoiceId);
        putTailCuts(invoiceId, planId, tailCutsOf(edit, planId));
      } else if (delta !== null) {
        planId = keepPlan.id;
        const looser = roundMoney((Number(payment.rest) || 0) - keepPlan.total - delta);
        if (looser) store.run("UPDATE plans SET total = total + ?, updated_by = ?, updated_at = ? WHERE id = ?", looser, user.id, now(), planId);
        putTailCuts(invoiceId, planId, moveCardTail(user, planId, { delta, rest: payment.rest, cuts: tailCutsOf(edit, planId), note: `Fatura düzenlendi ${number}` }));
        if (delta) plans().respreadPlan?.(user, planId);
        if (doc.date !== edit.issueDate) store.run("UPDATE plans SET registered_on = ?, updated_by = ?, updated_at = ? WHERE id = ?", doc.date, user.id, now(), planId);
        store.run("UPDATE invoices SET plan_id = ? WHERE id = ?", planId, invoiceId);
        touched.plans.add(planId);
      } else if (keepPlan) {
        for (const removed of plans().removeForInvoice(user, invoiceId, { paid: "reject" })) touched.plans.add(removed);
      }
      if (payment.mode === "installments" && !planId && splitOf(payment) > 0.005) {
        const { account: cardAccount, ...carried } = carriedCard(oldCard, edit, doc, what);
        planId = plans().createForAccount(user, cardAccount, { ...carried, total: splitOf(payment), count: payment.installments.count, firstDue: payment.installments.firstDue, everyMonths: payment.installments.everyMonths, coversBalance: true, registeredOn: doc.date, invoiceId });
        if (payment.advance > 0) plans().growForInvoice(user, planId, payment.advance, payment.rest, "Önce Avansı Düş", { unplanned: payment.advance });
        store.run("UPDATE invoices SET plan_id = ? WHERE id = ?", planId, invoiceId);
        touched.plans.add(planId);
        const discounted = edit && doc.account.id === edit.accountId ? edit.planId || plans().lastDiscountedCard?.(invoiceId) : "";
        if (discounted) plans().carryDiscounts?.(user, discounted, planId);
      }
      // Satıştan iade: müşterinin borcu düştü; taksitlendirilmiş borç kalandan büyük kalmasın (kart küçülür).
      // v2.0.24: asıl faturayı taksitlendiren kart küçülür (kendi kartı / kapsayan Mevcut Borç kartı). Carinin bakiyesine
      // göre genel kırpma (trimCovers) faturada yapılmaz: müşterinin başka yerdeki avansı faturanın kartını küçültüyordu
      // (fatura açığı ≠ kartın kalanı). Asıl faturanın açığını aşan iade avans olur (kartlarla netleşmez; 2.0.23 kuralı).
      // 2.5.2 KİLİT TUR 4b-3 — BM 2 (S-K4B2-3 = A): yeni iade işaretlenir; Düzenle'de işaret ESKİ belgeden (2.5.1'in yazdığı iade işaretsiz kalır — kartı geri büyümez).
      // KİLİT TUR 4b-4 (S-K4B3-2 = B): yeni iadenin işareti yazım anındaki kilitle (true / false); Düzenle ilk yazılışın işaretini taşır.
      if (doc.kind === "sale_return" && !sameReturn) retarget(user, before, touched, `İade ${number}`, invoiceId, { lockMark: edit ? lockMarkOf(edit.paymentJson) : "yeni" });
      // 2.5.3 P1 (devirli = devirsiz — BM-UD4586-DVR-1 = A): arşivdeki faturaya yazılan işaretli iadenin kesim kaydı (retarget arşivdeki faturada çalışmaz — kartı yeni yıla taşınan kopyadır).
      if (doc.kind === "sale_return" && doc.original?.archived && !sameReturn) captureArchivedHeld(invoiceId);
      // 2.5.8 (ET-05): devirden önce faturanın kendi kartını kesmiş iadenin Düzenle'si kartı yeni tutarıyla yeniden keser.
      if (edit && !sameReturn && doc.kind === "sale_return" && doc.original?.archived && hasCuts(edit.paymentJson, "ownCutItems", "ownCut")) for (const planId of cutPlansOf(edit.paymentJson)) cutArchivedCard(user, planId, invoiceId, touched, `İade ${number}`);
      // 2.2.0 (plan §4.3/4): POS komisyon faturası taslağı kaydedilince o ayın KDV'li kesinti ve iade satırları bu faturaya bağlanır (aynı işlem).
      if (id && !edit) bankModule?.()?.pos?.invoiceIssued?.(user, invoiceId);
      // cardPrice (2.5.7): belge ürün kartının fiyat geçmişi tutulurken yazıldı (lib/stock-price.mjs).
      if (!edit) audit(user, id ? "invoice.issued" : "invoice.created", invoiceId, { kind: doc.kind, number, accountId: doc.account.id, payable: c2(money.payable), currency: doc.currency, date: doc.date, originalId: doc.original?.id || "", payment: { cash: payment.cash.length, cheques: payment.cheques.length, endorse: payment.endorse.length, mode: payment.mode }, ...(doc.kind === "purchase" ? { cardPrice: true } : {}) });
      writeOffGuard?.check();
      return { id: invoiceId, number, ...(orderHeld ? { orderHeld } : {}) };
    } });
    k7?.prime(result);
    publishAll(user, touched, result.id);
    return result;
  }
  function publishAll(user, touched, invoiceId) {
    publish(user, { kind: "invoices", invoiceId });
    for (const accountId of touched.accounts) publish(user, { kind: "accounts", accountId });
    for (const itemId of touched.items) publish(user, { kind: "stock", itemId });
    if (touched.cash) publish(user, { kind: "cash" });
    if (touched.cheques.chequeIds.length || touched.cheques.accountIds.length) cheques()?.invoiceCheques?.publish(user, touched.cheques);
    for (const planId of touched.plans) publish(user, { kind: "plans", planId });
  }

  function writeDraft(user, doc, { id = null, orderOk = false } = {}) {
    const invoiceId = id || newId("invoice");
    const totals = doc.computed.totals;
    const money = doc.money;
    const created = { items: new Set() };
    store.tx(() => {
      orderLinks.assertWrite(doc, { draft: true, selfId: invoiceId, confirmed: orderOk });
      ensureNewItems(user, doc, invoiceId, created);
      const stamp = now();
      const columns = {
        kind: doc.kind,
        scenario: doc.scenario,
        status: "draft",
        number: doc.meta.own ? "" : doc.number,
        issue_date: doc.date,
        issue_time: doc.time,
        account_id: doc.account.id,
        party_json: JSON.stringify(doc.party),
        seller_json: JSON.stringify(sellerParty(doc.settings)),
        profile: doc.profile,
        type_code: typeCode(doc.kind, doc.computed.lines),
        currency: doc.currency,
        rate: doc.rate,
        prices_include_vat: doc.pricesIncludeVat ? 1 : 0,
        discount_rate: doc.discountRate,
        stoppage_rate: doc.stoppageRate,
        base_total: c2(totals.base),
        discount_total: c2(totals.discount),
        net_total: c2(totals.net),
        goods_net: c2(totals.goodsNet),
        service_net: c2(totals.serviceNet),
        vat_total: c2(totals.vat),
        withheld_total: c2(totals.withheld),
        stoppage_total: c2(totals.stoppage),
        gross_total: c2(totals.gross),
        payable_total: c2(totals.payable),
        try_net: c2(money.net),
        try_vat: c2(money.vat),
        try_withheld: c2(money.withheld),
        try_stoppage: c2(money.stoppage),
        try_payable: c2(money.payable),
        gl_json: JSON.stringify(money.byAccount),
        payment_json: JSON.stringify(doc.paymentDraft || {}),
        original_id: originalColumnOf(doc.original),
        order_no: doc.orderNo,
        order_date: doc.orderDate,
        despatch_no: doc.despatchNo,
        despatch_date: doc.despatchDate,
        paper_no: doc.paperNo,
        return_ref: doc.returnRef || "",
        vat_period: doc.vatPeriod || "",
        note: doc.note,
        updated_by: user.id,
        updated_at: stamp,
      };
      if (id) {
        const row = store.get("SELECT status FROM invoices WHERE id = ?", id);
        if (row?.status !== "draft") throw new HttpError(409, "Yalnız taslak fatura düzeltilir; kesilmiş fatura iptal edilir ya da iade faturası kesilir.", { code: "invoice-not-draft" });
        store.run("DELETE FROM invoice_lines WHERE invoice_id = ?", id);
        store.run(`UPDATE invoices SET ${Object.keys(columns).map(key => `${key} = ?`).join(", ")} WHERE id = ?`, ...Object.values(columns), id);
      } else {
        const all = { id: invoiceId, ...columns, ettn: doc.importUuid || randomUUID(), created_by: user.id, created_at: stamp };
        store.run(`INSERT INTO invoices (${Object.keys(all).join(", ")}) VALUES (${Object.keys(all).map(() => "?").join(", ")})`, ...Object.values(all));
      }
      writeArchiveRef(invoiceId, doc.original, stamp);
      doc.computed.lines.forEach((line, index) => {
        const input = doc.lines[index];
        store.run(
          `INSERT INTO invoice_lines (id, invoice_id, seq, item_id, goods, code, name, description, unit, qty, unit_price, discount_rate, base, discount, net, vat_rate, vat, withholding_code, withholding_num,
             withholding_den, withheld, exemption_code, gross, payable, gl_account, expense_code, unit_cost, origin_line_id, move_id, serial_no, lot_no, order_line_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, '', ?, ?, ?)`,
          newId("iline"), invoiceId, index + 1, input.itemId, input.goods ? 1 : 0, input.code, input.name, input.description, input.unit, line.qty, line.unitPrice, line.discountRate, c2(line.base), c2(line.discount), c2(line.net),
          line.vatRate, c2(line.vat), line.withholdingCode, line.withholdingNum, line.withholdingDen, c2(line.withheld), line.exemptionCode, c2(line.gross), c2(line.payable), input.account, input.expenseCode, input.originLineId,
          input.serialNo || "", input.lotNo || "", input.orderLineId || "",
        );
      });
      audit(user, id ? "invoice.draft.updated" : "invoice.draft.created", invoiceId, { kind: doc.kind, accountId: doc.account.id, payable: c2(money.payable) });
    });
    publish(user, { kind: "invoices", invoiceId });
    for (const itemId of created.items) publish(user, { kind: "stock", itemId });
    return invoiceId;
  }

  // ---------- Etkileri geri alma (iptal ve düzenleme) ----------
  // Taksit kartı, çek/senet (ve ciro), Kasa, stok hareketleri ve cari kaydı birebir geri alınır. Düzenlemede (edit) ara
  // durum denetlenmez (Kasa/stok eksi): yeni etkiler yazıldıktan sonra son durum denetlenir (editInvoice).
  // paidCard (2.5.0 Ç7b tur 3 — S15 = A): "close" yalnız İptal Et'te — tahsilatlı kendi kart kapanır, tahsilatları avans; Düzenle ve Sil'de "reject" (bugünkü 409).
  // keepPlanId (2.5.0 İzleyen küçük tur — BULGU-2, §19.6): Düzenle'de korunabilecek kendi kart burada kaldırılmaz; writeIssued kayıtlıyla aynıysa tutar, değilse kaldırır.
  function reverseEffects(user, invoice, touched, { force = {}, edit = false, paidCard = "reject", keepPlanId = "" } = {}) {
    touched.accounts.add(invoice.accountId);
    if (!keepPlanId) for (const planId of plans()?.removeForInvoice ? plans().removeForInvoice(user, invoice.id, { paid: edit ? "reject" : paidCard }) : []) touched.plans.add(planId);
    if (cheques()?.invoiceCheques) {
      const voided = cheques().invoiceCheques.voidFor(user, invoice.id);
      touched.cheques.accountIds.push(...voided.accountIds);
      touched.cheques.chequeIds.push(...voided.chequeIds);
      for (const accountId of voided.accountIds) touched.accounts.add(accountId);
    }
    // Kasa: iptal edilen peşin tahsilat Kasa'dan düşer (eksiye düşürüyorsa sorulur).
    for (const entry of store.all("SELECT kind, amount, method, date FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out')", invoice.id)) {
      if (!edit) cash?.guardChange?.({ kind: entry.kind, amount: entry.amount, method: entry.method, date: entry.date }, null, force.cash === true);
      touched.cash = true;
    }
    for (const itemId of stock()?.invoiceStock ? stock().invoiceStock.removeFor(invoice.id, { force: edit || force.stock === true }) : []) touched.items.add(itemId);
    accounts().invoiceEntry.removeFor(invoice.id);
  }

  // ---------- İptal ----------
  // 2.5.5 S-MMI-1 / S-255-1 = A — ters kaydın günü TEK yerde: iptal günü; geçen yılın faturasında o yılın 31 Aralık'ı (yıl kapanmış sayılmaz, ters kayıt yıl geçmez). Banka › Ters Kaydet'te
  // masrafın kendi günü (masrafın bankadaki satırı da o günde iptal olur).
  function cancelDayOf(invoice, { fromBank = false } = {}) {
    if (fromBank) return invoice.issueDate;
    const day = today() > invoice.issueDate ? today() : invoice.issueDate;
    const yearEnd = `${invoice.issueDate.slice(0, 4)}-12-31`;
    return day > yearEnd ? yearEnd : day;
  }
  const vatMonthOf = row => (row.kind === "purchase" && row.vatPeriod) || row.issueDate.slice(0, 7);
  const vatOffsetActive = month => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'vat_offsets'") && store.get("SELECT 1 AS found FROM vat_offsets WHERE month = ? AND status = 'active'", month));
  // Ters kayıt 31 Aralık'a düşüyorsa Aralık'ın KDV mahsubu yapılmamış olmalı: fiş ayın son gününde, sonradan değişen 391 / 191'i kapatmaz.
  // Aralık mahsupsuz olsa da sonraki ay mahsup edildiyse Aralık'a artık mahsup yapılamaz (routes/tax.mjs ön izlemesi): KDV'si önceki bir ayın mahsubuyla kapanmış belgenin ters kaydı 391 / 191'de
  // kalırdı (C2). Kendi ayı da mahsupsuzsa ya da indirimi sonraki yıla bırakılmışsa ters kayıt aynı KDV'yi sıfırlar, kalan olmaz. Dönüş: geri alınacak mahsuplar, en yenisi başta.
  const closedVatMonths = (invoice, day) => {
    if (!day.endsWith("-12-31") || !store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'vat_offsets'")) return [];
    const months = store.all("SELECT DISTINCT month FROM vat_offsets WHERE status = 'active' AND month >= ? ORDER BY month DESC", day.slice(0, 7)).map(row => row.month);
    const vatMonth = vatMonthOf(invoice);
    return months.includes(day.slice(0, 7)) || (Number(invoice.tryVat) && vatMonth < day.slice(0, 7) && vatOffsetActive(vatMonth)) ? months : [];
  };
  const monthNames = months => { const names = months.map(month => periodLabel(month)); return names.length > 1 ? `${names.slice(0, -1).join(", ")} ve ${names.at(-1)}` : names[0] || ""; };
  function cancelYearWay(invoice, day, months) {
    const returnable = ["sale", "purchase"].includes(invoice.kind) && invoice.eStatus !== "cancelled";
    // Devri Yenile oturumu yalnız devredilen yılı düzeltir: yeni yılın mahsubu orada geri alınırsa Bitir durur (yenile:k-sonrasi).
    const later = period?.oturum ? months.filter(month => month > day.slice(0, 7)) : [];
    if (later.length) return `Ne yapmalı: ${monthNames(later)} ${later.length > 1 ? "mahsupları" : "mahsubu"} yeni yılın kaydıdır, bu oturumda geri alınmaz (alınırsa Bitir durur). ${returnable ? "Oturumu Bitir ya da Vazgeç ile kapatın, şirketin kendi ekranında bu yıl iade faturası kesin." : "Bu belge ancak devir geri alınınca iptal edilir: Yönetim › Yıl Sonu Devri'nde Devri Geri Al'ı kullanın."}`;
    const back = returnable ? "; ya da bu yıl iade faturası kesin" : "";
    const redo = [...new Set([...months, day.slice(0, 7)])].sort();
    const undo = months.length > 1 ? `en yeniden başlayarak ${monthNames(months)} mahsuplarını` : `${monthNames(months)} mahsubunu`;
    const again = redo.length > 1 ? `Aralık'tan başlayarak mahsupları sırayla yeniden yapın (${redo.map(periodLabel).join(", ")}; KDV'si kalmayan ay atlanır)` : "mahsubu yeniden yapın";
    return `Ne yapmalı: Raporlar › KDV Özeti'nde “KDV Mahsup Fişi Oluştur” penceresinden ${undo} geri alın, faturayı iptal edin, ${again}${back}.`;
  }
  function cancelYearWhy(invoice, day, months) {
    const month = day.slice(0, 7);
    const why = months.includes(month) ? `${periodLabel(month)} KDV mahsubu yapılmış` : `${monthNames([...months].reverse())} KDV mahsubu yapılmış; ${periodLabel(month)} mahsubu bundan sonra yapılamaz, iptalin KDV'si hesapta kalırdı`;
    return `Bu fatura ${dayText(invoice.issueDate)} tarihli; geçen yılın faturası olduğu için iptali ${dayText(day)} tarihiyle yazılır, ama ${why}.`;
  }
  // B9: iptali kesin reddedecek neden (kilitli dönem, kapanmış KDV ayı) kartta düğmenin yanında, cancel()'ın denetim sırasıyla yazar; pencere "ters kayıt yazılır" deyip sonra reddetmez.
  function cancelLockText(invoice) {
    const lock = period?.lockedUntil?.() || "";
    return lock && invoice.issueDate <= lock ? `Belge ${dayText(invoice.issueDate)} tarihli; ${dayText(lock)} ve öncesi kilitli dönem. ${period.oturum ? "İptal için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın." : "İptal için dönem kilidi açılmalı."}` : "";
  }
  function cancelYearText(invoice) {
    const day = cancelDayOf(invoice);
    const months = closedVatMonths(invoice, day);
    return months.length ? `${cancelYearWhy(invoice, day, months)} ${cancelYearWay(invoice, day, months)}` : "";
  }
  function assertCancelYear(invoice, day) {
    const months = closedVatMonths(invoice, day);
    if (!months.length) return;
    const month = day.slice(0, 7);
    throw new HttpError(409, `${cancelYearWhy(invoice, day, months)} İptal yapılmadı, hiçbir kayıt değişmedi. ${cancelYearWay(invoice, day, months)}`, { code: "invoice-cancel-year-closed", month, issueDate: invoice.issueDate });
  }
  // dryRun: bütün engeller ve yazımlar denenir, sonra geri alınır (e-Arşiv iptali entegratöre gitmeden önce programda
  // iptalin yapılabildiği kesinleşsin diye).
  const DRY_RUN = Symbol("dry-run");
  // fromBank (v2.1.0 Aşama 4): Banka → Ters Kaydet'in KDV'li masraf faturasını iptali (masraf başlığı aynı işlemde iptal edilir); başka yol 409.
  // posOutcome (2.2.0, plan §3.8 / §4.6): POS peşinli faturada "refunded" (Müşteriye İade Edildi; varsayılan: provizyon içinde ve valörden önce
  // void, değilse İptal İadesi) ya da "entry-error" (Kayıt Hatası: valörden önce void; bankaya geçtiyse yeniden planlama ya da 409 pos-settled).
  // paidCard (2.5.0 Ç7b tur 3 — S15 = A): "close" (İptal Et — varsayılan) / "reject" (Sil: tahsilatlı kartın faturası silinmez, bugünkü 409).
  // silent (2.5.5 S-255-3 = A; yalnız Sil): iptal deftere yazılmaz (cancel_date boş) — belge zaten kalkıyor, geri yüklenirse etkisiz döner.
  function cancel(user, id, { reason = "", force = {}, confirmExternal = false, dryRun = false, fromBank = false, posOutcome = "refunded", paidCard = "close", silent = false } = {}) {
    const touched = { accounts: new Set(), items: new Set(), cash: false, cheques: { accountIds: [], chequeIds: [] }, plans: new Set() };
    let row;
    try {
      row = runCancel();
    } catch (error) {
      if (error === DRY_RUN) return null;
      throw error;
    }
    publishAll(user, touched, row.id);
    return row;
    function runCancel() {
      // Hızlı Nasıl Bozarım (H1/H2): iptal ve silme bağlı peşini hesaptan düşer → K7 (Engelle 409 cash-blocked, Uyar 409 cash-negative +
      // accountId → cashForce / negativeOk; hakem K5). Önceden iptal Engelle'deki hesabı sessizce eksiye düşürüyordu (taksit/kayıt tahsilatının silmesi 409 veriyordu).
      const head = invoiceRow(id);
      const refs = store.all("SELECT DISTINCT fin_ref AS ref FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out') AND fin_ref <> ''", head.id).map(row => row.ref);
      // copy (2.5.5): Devri Yenile'nin kopyası — iptal yeni yılda yapılmıştır, kopyada eksi bakiye (Engelle) ve Değersiz Alacak denetimi yinelenmez.
      const k7 = banking.negative(force?.copy === true ? [] : refs, head.issueDate, force?.negative === true);
      // v2.1.0 (bank.post op 'delete'): peşin satırların işlem başlıkları iptal olur (kopyası kalır).
      const result = bank.post({ user, module: "invoice", op: "delete", prev: { invoiceId: id }, guard: k7.guard, posOutcome: posOutcome === "entry-error" ? "entry-error" : "refunded", write: () => {
      k7.capture();
      const invoice = invoiceRow(id);
      if (invoice.status === "draft") throw new HttpError(409, "Taslak iptal edilmez; silinir.", { code: "invoice-draft" });
      if (invoice.status === "cancelled") throw new HttpError(409, "Bu fatura zaten iptal edilmiş.", { code: "invoice-cancelled" });
      const fee = fromBank ? null : bankFeeOf(invoice.id);
      if (fee) throw new HttpError(409, bankFeeText(fee), { code: "invoice-bank-fee", eventNo: fee.no });
      period?.assertOpen(invoice.issueDate, "Bu fatura");
      const returns = store.get("SELECT COUNT(*) AS n FROM invoices WHERE original_id = ? AND status = 'issued'", invoice.id).n;
      if (returns) throw new HttpError(409, `Bu faturanın ${returns} iade faturası var; önce iade faturalarını iptal edin.`, { code: "invoice-has-returns" });
      const cancelDate = silent ? "" : cancelDayOf(invoice, { fromBank });
      if (!silent) {
        if (!fromBank) assertCancelYear(invoice, cancelDate); // masrafın ters kaydı yıl sonuna çekilmez: mahsubu yapılmış ayda da önceki gibi ters kaydedilir
        period?.assertOpen(cancelDate, "Fatura iptali");
      }
      // 2.5.1 M2 tur 2 — S-DKM2-2 = A (iptal de iade de reddedilir; kural ve ileti lib/bank/doubtful.mjs writeOffBalanceGuard): Değersiz Alacak satırı olan caride iptal öncesi bakiye.
      const writeOffGuard = force?.copy === true ? null : writeOffGuardOf(invoice.accountId, invoice.id, "cancel");
      const discounts = force?.copy === true ? null : plans()?.discountGuard?.(invoice.accountId, user, { debtIds: [invoice.id] });
      // 2.5.0 Ç5-A tur 2 — S160 = A: iptal (ve iptali çağıran silme, e-Belge iptali, Banka'dan Ters Kaydet) aşağıda bu faturaya bağlı tahsilatların bağını düşürür; bağlı
      // tahsilat (cari hareketi 'in' ya da Kapatılacak Fatura ile bağlanmış alınan evrak) kilitli dönemdeyse 409 — kilitli defter sessizce değişmez (yönetici kilidi açar).
      const lock = period?.lockedUntil() || "";
      if (lock) {
        const bonded = store.get(
          `SELECT MIN(date) AS date FROM (
             SELECT date FROM account_entries WHERE invoice_id = ?1 AND kind = 'in' AND date <= ?2
             UNION ALL
             SELECT ev.date FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id
              WHERE ev.invoice_id = ?1 AND ev.kind = 'receive' AND c.invoice_id <> ev.invoice_id AND c.deleted_at IS NULL AND ev.date <= ?2)`,
          invoice.id, lock,
        );
        period.assertBondOpen(bonded?.date || "", "Bu faturanın iptali ya da silinmesi");
      }
      // İz 7.3: e-Fatura taslağı EDM'den programla silinemez (EDM'de iptal yalnız e-Arşiv'de); kullanıcı portaldan siler, burada onaylar.
      if (invoice.eStatus === "draft" && invoice.profile !== "EARSIVFATURA" && !confirmExternal) throw new HttpError(409, "Bu e-Fatura EDM portalında taslak olarak duruyor. Önce EDM portalında taslağı silin, sonra burada onaylayın (yoksa taslak portaldan gönderilebilir).", { code: "einvoice-draft" });
      if (["sent", "accepted"].includes(invoice.eStatus) && !confirmExternal) throw new HttpError(409, `Bu belge ${E_STATES[invoice.eStatus].toLocaleLowerCase("tr-TR")}. Önce GİB / entegratör tarafında iptal edin (e-Arşiv iptali ya da e-Fatura iade/itiraz), sonra burada onaylayın.`, { code: "einvoice-sent" });
      // 2.5.0 Ç7b tur 3 — S206 / S210 / S211 = A: faturayı içine almış Mevcut Borç kartları iptalden ÖNCE kart / bağ defterinden okunur (coverState — iadedeki okumanın aynısı);
      // carinin açık Mevcut Borç kartı yoksa okunmaz (ders 47).
      const saleKind = invoice.kind === "sale" || invoice.kind === "smm";
      const covered = saleKind && Boolean(plans()?.hasOpenCover?.(invoice.accountId));
      const coversNow = () => (covered && mayBeCovered(invoice) ? coversAtCancel(invoice, user).map(([planId]) => planId) : []);
      const coverIds = coversNow();
      const cardPrices = stock()?.invoiceStock?.pricesOf(invoice.id) || [];
      const writtenAt = store.get("SELECT MIN(created_at) AS at FROM account_entries WHERE source = 'invoice' AND source_id = ?", invoice.id)?.at || "";
      // S-258-77: faturadan sonra iade yazılmışsa kartlar önce faturanın iptaliyle kapanır / küçülür (ölçü o iadeler yokken), sonra iadeler keser.
      const coversPast = covered ? returnRecut()?.withoutLater(user, { accountId: invoice.accountId, since: writtenAt }, coversNow) : null;
      reverseEffects(user, invoice, touched, { force, paidCard });
      const stamp = now();
      store.run("UPDATE invoices SET status = 'cancelled', cancel_date = ?, cancelled_by = ?, cancelled_at = ?, cancel_reason = ?, updated_by = ?, updated_at = ? WHERE id = ?", cancelDate, user.id, stamp, limited(reason, 300, "İptal nedeni"), user.id, stamp, invoice.id);
      // 2.5.7 (S-255-18 = A): iptal edilen (ve silinen) alış hiç yazılmamış gibi — ürünün kartı duran belgelerin fiyatına döner.
      if (cardPrices.length) stock().invoiceStock.refreshPrices(cardPrices);
      // 2.5.0 Ç7b tur 3 — S206 = A / S210 = A / S211 = A (+ karar (4); docs/erp/C7B-FATURA-TASARIM.md §16.4, §16.8): faturayı içine almış Mevcut Borç kartı KAPANIR (kartta başka borç
      // da varsa o borç kendi vadesiyle carinin kuyruğuna döner; tahsilatı avans); öbür kartlar borçtan büyük kalırsa küçülür (fazlası avans), borcu kalmayan kapanır.
      const settleCovers = past => {
        for (const planId of plans().settleCoverOnCancel(user, invoice.accountId, `Fatura iptali ${invoice.number || ""}`.trim(), { coverIds: past ? coversPast.value : coverIds })) touched.plans.add(planId);
      };
      if (saleKind && plans()?.settleCoverOnCancel && !coversPast) settleCovers(false);
      // İade iptali: asıl faturanın taksit kartı iadeyle küçüldüyse geri büyür (müşteri borcu yine taksitlerde izlenir).
      if (invoice.kind === "sale_return" && plans()?.shrinkPlan) {
        undoReturnCuts(user, invoice, touched, `İade iptali ${invoice.number}`, { ownWithoutRecord: true });
        // S-258-68 = A: iptal edilen iadeden sonraki iadeler taksitlere yeniden paylaştırılır.
        const later = returnRecut()?.recutLater(user, { accountId: invoice.accountId, since: writtenAt, note: `İade iptali ${invoice.number}`, grown: touched.grown });
        for (const planId of later?.cards || []) touched.plans.add(planId);
        plans().settleGrown?.(user, invoice.accountId, later?.grown || touched.grown, `İade iptali ${invoice.number}`);
      }
      // v2.0.17: iptal edilen belgenin mahsup fişleri ve ona bağlanmış tahsilat/ödemelerin bağı kalkar (satırlar kalır,
      // kapama yeniden hesaplanır: otomatik en eski açık faturaya).
      store.run("DELETE FROM invoice_offsets WHERE invoice_id = ? OR (counter_type = 'invoice' AND counter_id = ?)", invoice.id, invoice.id);
      // K4 (2.3.0 kontrol turu 2): bağ kalkınca şüpheli cariye tahsilat "Normal Cariye İşlendi" olmaktan çıkar ve şüpheli alacaktan düşer
      // (lib/doubtful-gl doubtfulSkipOf). Para kuralı aynı; değişiklik işlem kaydına yazılır, ekranda iptalden önce ve sonra söylenir.
      const relinked = doubtfulRelinks(invoice.id);
      store.run("UPDATE account_entries SET invoice_id = '' WHERE invoice_id = ?", invoice.id);
      // 2.4.6 madde 9 (DB1): iptal edilen iadeye cari kartından bağlı geri ödemenin bağı (refund_of) BİLEREK kalır (iade geri yüklenir / yeniden kesilirse
      // izi durur): iadenin kalanı 0 olduğundan geri ödemenin tamamı avanstır (K-a; lib/invoice-settle.mjs), cari kartı "iptal edildi" der. Evrak bağı
      // (aşağıda) Kapatılacak Fatura gibi düşer — evrak bağsız ödemeye döner; kapama iki durumda da aynıdır.
      // 2.4.4 UX18 (kullanıcı kararı 21.10.2026): Kapatılacak Fatura ile bağlanan çek/senet faturanın parçası değildir — evrak portföyde (ve
      // işlem geçmişiyle) kalır, yalnız bağ düşer; kapama yeniden hesaplanır (en eski açık faturaya). Faturanın kendi evrakı voidFor'la geri alındı.
      const unbonded = store.all("SELECT ev.id, ev.cheque_id AS chequeId, c.account_id AS accountId FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id WHERE ev.invoice_id = ? AND ev.kind IN ('receive', 'issue') AND c.invoice_id <> ev.invoice_id", invoice.id);
      for (const row of unbonded) {
        store.run("UPDATE cheque_events SET invoice_id = '' WHERE id = ?", row.id);
        touched.cheques.chequeIds.push(row.chequeId);
        if (row.accountId) touched.cheques.accountIds.push(row.accountId);
      }
      audit(user, "invoice.cancelled", invoice.id, { number: invoice.number, kind: invoice.kind, accountId: invoice.accountId, accountName: partyNameOf(invoice), payable: invoice.tryPayable, date: invoice.issueDate, reason, ...(silent ? { withDelete: true } : {}), ...(relinked.length ? { doubtfulRelinked: relinked.map(entry => ({ id: entry.id, date: entry.date, amount: entry.amount })) } : {}), ...(unbonded.length ? { chequesUnbonded: unbonded.map(row => row.chequeId) } : {}) });
      // 2.5.1 M2 tur 2 — S-DKM2-2 = A: iptal cariyi Değersiz Alacak yüzünden eksiye düşürüyorsa 409 (önizlemede de — e-Arşiv iptali entegratöre gitmeden önce).
      writeOffGuard?.check();
      discounts?.check(silent ? "Fatura silinemez" : "Fatura iptal edilemez");
      if (invoice.kind !== "sale_return") for (const planId of returnRecut()?.settleAfter(user, invoice.accountId, writtenAt, `Fatura iptali ${invoice.number}`, "", coversPast ? settleCovers : null) || []) touched.plans.add(planId);
      if (dryRun) throw DRY_RUN;
      return invoice;
      } });
      k7.prime(result);
      return result;
    }
  }

  // ---------- Son fiyatlar ----------
  // Ürün (ya da stoksuz kalemde ad) + cari: bu cariye son satış / bu cariden son alış ve başka carilere son satış / alış.
  // Fiyat karşılaştırılabilir olsun diye iskontolu, KDV hariç TL birim fiyat (ve KDV dahil karşılığı) verilir.
  function lastPrices({ itemId = "", name = "", accountId = "" }) {
    if (!itemId && !name) return { thisParty: {}, others: { sale: [], purchase: [] } };
    const rows = store.all(
      `SELECT l.qty, l.net, l.unit_price AS unitPrice, l.discount_rate AS discountRate, l.vat_rate AS vatRate, l.unit, i.kind, i.currency, i.rate, i.prices_include_vat AS includeVat,
              i.issue_date AS date, i.number, i.account_id AS accountId, COALESCE(a.name, '') AS accountName
       FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued' AND i.kind IN ('sale', 'purchase', 'smm') LEFT JOIN accounts a ON a.id = i.account_id
       WHERE ${itemId ? "l.item_id = ?" : "l.item_id = '' AND l.name = ? COLLATE NOCASE"}
       ORDER BY i.issue_date DESC, i.issue_time DESC, i.created_at DESC LIMIT 400`,
      itemId || name,
    );
    const shapeRow = row => {
      const net = roundMoney((row.net * (row.rate || 1)) / row.qty);
      return { side: row.kind === "purchase" ? "purchase" : "sale", date: row.date, number: row.number, accountId: row.accountId, accountName: row.accountName, qty: row.qty, unit: row.unit, unitNet: net, unitGross: roundMoney(net * (1 + row.vatRate / 100)), vatRate: row.vatRate, entered: row.unitPrice, discountRate: row.discountRate, currency: row.currency, includeVat: Boolean(row.includeVat) };
    };
    const shaped = rows.map(shapeRow);
    const thisParty = {
      sale: shaped.find(row => row.side === "sale" && row.accountId === accountId) || null,
      purchase: shaped.find(row => row.side === "purchase" && row.accountId === accountId) || null,
    };
    const others = { sale: [], purchase: [] };
    for (const side of ["sale", "purchase"]) {
      const seen = new Set();
      for (const row of shaped) {
        if (row.side !== side || row.accountId === accountId || seen.has(row.accountId)) continue;
        seen.add(row.accountId);
        others[side].push(row);
        if (others[side].length >= 3) break;
      }
    }
    // Stok kartından: son alış (maliyet) ve satış fiyatı; stok modülünden (faturasız) yapılan son satış/alış.
    let card = null;
    if (itemId) {
      const item = store.get("SELECT name, unit, unit_price AS unitPrice, sale_price AS salePrice, kind FROM stock_items WHERE id = ?", itemId);
      const move = side => store.get(`SELECT m.date, m.unit_price AS unitPrice, COALESCE(a.name, '') AS accountName FROM stock_moves m LEFT JOIN accounts a ON a.id = m.account_id WHERE m.item_id = ? AND m.invoice_id = '' AND m.pay <> 'none' AND m.kind = ? AND m.reason = '' ORDER BY m.date DESC, m.created_at DESC LIMIT 1`, itemId, side);
      const available = stock()?.invoiceStock && item?.kind !== "service" ? stock().invoiceStock.available(itemId) : null;
      card = item ? { unitCost: item.unitPrice, salePrice: item.salePrice, unit: item.unit, available, lastStockSale: move("out") || null, lastStockPurchase: move("in") || null } : null;
    }
    return { thisParty, others, card };
  }

  // ---------- İade arama ----------
  function returnable({ side = "sale", q = "", accountId = "" }) {
    const kind = side === "purchase" ? "purchase" : "sale";
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim();
    const rows = store.all(`${INVOICE_SQL} WHERE i.kind = ? AND i.status = 'issued'${accountId ? " AND i.account_id = ?" : ""} ORDER BY i.issue_date DESC, i.issue_time DESC LIMIT 2000`, kind, ...(accountId ? [accountId] : []));
    const out = [];
    for (const row of rows) {
      const party = parseJson(row.partyJson, {});
      const lines = linesOf(row.id);
      if (needle) {
        const hay = `${row.number} ${party.name || row.accountName} ${row.accountTaxNo} ${lines.map(line => `${line.name} ${line.code}`).join(" ")}`.toLocaleLowerCase("tr-TR");
        if (!hay.includes(needle)) continue;
      }
      const returned = returnedQty(lines.map(line => line.id));
      const left = lines.map(line => ({ id: line.id, name: line.name, unit: line.unit, qty: line.qty, left: Math.max(0, Math.round((line.qty - (returned.get(line.id) || 0)) * 1000) / 1000) }));
      if (!left.some(line => line.left > 0)) continue;
      out.push({ id: row.id, number: row.number, issueDate: row.issueDate, accountId: row.accountId, accountName: party.name || row.accountName, tryPayable: row.tryPayable, currency: row.currency, payableTotal: row.payableTotal, lines: left });
      if (out.length >= 50) break;
    }
    // 2.5.2 KTA-IADE (b): devredilmiş yılların faturaları (arşivden salt okunur) AYRI grupta, canlı listeden sonra — aynı süzgeç, iade edilebilir = arşivdeki miktar − arşivdeki
    // iadeler − yeni yıldaki iadeler. Kimlik `arsiv:<yıl>:<fatura>`; grup adı "<yıl> (Devredilmiş Yıl)". Açılamayan arşiv listede söylenir (S-258-96 = A).
    const later = laterArchives();
    const unread = new Set();
    for (const entry of later) {
      let count = 0;
      const found = archiveReturnCandidates(entry, { kind, accountId, invoiceSql: INVOICE_SQL, lineSql: LINE_SQL, later });
      if (found.unreadable) unread.add(found.unreadable);
      for (const { row, lines, returned: archived } of found.invoices || []) {
        const party = parseJson(row.partyJson, {});
        if (needle) {
          const hay = `${row.number} ${party.name || row.accountName} ${row.accountTaxNo} ${lines.map(line => `${line.name} ${line.code}`).join(" ")}`.toLocaleLowerCase("tr-TR");
          if (!hay.includes(needle)) continue;
        }
        const returned = returnedQty(lines.map(line => line.id));
        const left = lines.map(line => ({ id: line.id, name: line.name, unit: line.unit, qty: line.qty, left: Math.max(0, Math.round((line.qty - (returned.get(line.id) || 0) - (archived.get(line.id) || 0)) * 1000) / 1000) }));
        if (!left.some(line => line.left > 0)) continue;
        out.push({ id: archiveInvoiceToken(entry.year, row.id), number: row.number, issueDate: row.issueDate, accountId: row.accountId, accountName: party.name || row.accountName, tryPayable: row.tryPayable, currency: row.currency, payableTotal: row.payableTotal, lines: left, archiveYear: entry.year, group: `${entry.year} (Devredilmiş Yıl)` });
        count += 1;
        if (count >= 50) break;
      }
    }
    return { invoices: out, ...(unread.size ? { unread: `${[...unread].sort().join(" ve ")} arşivi açılamadı (dosya bulunamadı ya da bozuk); devredilmiş yılların faturaları eksik listeleniyor. ${ARCHIVE_HELP}` } : {}) };
  }

  // Uyarılar (engellemez): VUK md. 231 — fatura, malın teslimi / hizmetin yapılmasından itibaren 7 gün içinde düzenlenir.
  const DAY = 86_400_000;
  const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
  // 2.5.8 S-258-15 (ET-K3): KDV mahsubu yapılmış ayın KDV'si değişecekse söylenir, işlem durmaz. Mahsup kendiliğinden değişmez; azalan KDV ayı eskitmeyebilir (S4), cümle bu yüzden
  // "görünüyorsa" der.
  const vatOffsetText = (months, act, after) => {
    const [those, of] = months.length > 1 ? ["o ayların", "yapılmış mahsup fişleri eski tutarla kalır"] : ["o ayın", "yapılmış mahsup fişi eski tutarla kalır"];
    return `${monthNames(months)} KDV mahsubu yapılmış. ${act} ${those} KDV'si değişir, ${of}. ${after} Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresine bakın; ay “Mahsuptan Sonra Değişti” görünüyorsa mahsubu geri alıp yeniden yapın.`;
  };
  /** Belgenin mahsuplu aydaki KDV'si; kaydedilmiş hâliyle aynıysa uyarı yok. */
  function vatOffsetWarning(doc, edited) {
    const share = (month, kind, vat, withheld) => (vatOffsetActive(month) && (vat > 0.004 || withheld > 0.004) ? { month, kind, vat, withheld } : null);
    const after = share(vatMonthOf({ kind: doc.kind, vatPeriod: doc.vatPeriod || "", issueDate: doc.date }), doc.kind, c2(doc.money.vat), c2(doc.money.withheld));
    const before = edited ? share(vatMonthOf(edited), edited.kind, roundMoney(edited.tryVat), roundMoney(edited.tryWithheld)) : null;
    if (JSON.stringify(after) === JSON.stringify(before)) return [];
    return [vatOffsetText([...new Set([before?.month, after?.month].filter(Boolean))].sort(), "Kaydederseniz", "Kayıttan sonra")];
  }
  /**
   * İptal penceresinde: ters kaydın KDV'si iptal gününün ayına (cancelDayOf), alışın KDV İndirim Dönemi daha sonraysa o döneme yazılır (lib/invoice-cancel.mjs); belgenin kendi ayının mahsubu
   * ancak ikisi aynı aysa eskir.
   */
  function vatOffsetCancelText(row) {
    if (!Number(row.tryVat) && !Number(row.tryWithheld)) return "";
    const own = vatMonthOf(row);
    const month = [cancelDayOf(row).slice(0, 7), own].sort()[1];
    if (vatOffsetActive(month)) return ` ${vatOffsetText([month], "İptal ederseniz", "İptalden sonra")}`;
    return vatOffsetActive(own) ? ` ${periodLabel(own)} KDV mahsubu yapılmış; iptalin KDV'si ${periodLabel(month)} ayına yazılır, yapılmış mahsup değişmez.` : "";
  }
  /** 2.5.8 S-258-15 (ET-11): alış faturasının gideri aynı cariye Gider Ödemesi olarak zaten yazılmış olabilir — tutarı faturanın ödenecek, KDV'li ya da KDV'siz tutarına eşit, 45 gün içinde. */
  function expenseTwinWarning(doc) {
    if (!doc.account?.id || !doc.lines.some(line => !line.goods)) return [];
    const amounts = [doc.money.payable, doc.money.net + doc.money.vat, doc.money.net].map(c2);
    const twin = store
      .all("SELECT p.date, SUM(e.amount) AS amount FROM account_entries e JOIN account_entries p ON p.id = e.source_id WHERE e.account_id = ? AND e.source = 'expense' GROUP BY p.id ORDER BY p.date DESC, p.rowid DESC", doc.account.id)
      .find(row => Math.abs(daysBetween(row.date, doc.date)) <= 45 && amounts.includes(roundMoney(row.amount)));
    return twin ? [`Bu cariye ${dayText(twin.date)} tarihinde ${tl(twin.amount)} Gider Ödemesi yazılmış. Bu fatura aynı giderinse gider iki kez yazılır: o ödemeyi düzeltip Gider Ödemesi kutusunun işaretini kaldırın.`] : [];
  }
  function docWarnings(doc, edited = null) {
    const out = [];
    out.push(...vatOffsetWarning(doc, edited));
    if (doc.kind === "purchase") out.push(...expenseTwinWarning(doc));
    if (!doc.meta.own) return out;
    if (aliasMissing(doc)) out.push(`Alıcının e-Fatura posta kutusu (PK) seçilmemiş; belge gönderilemez. ${ALIAS_HINT}`);
    if (doc.despatchDate && daysBetween(doc.despatchDate, doc.date) > 7) out.push(`İrsaliye (teslim) tarihinden ${daysBetween(doc.despatchDate, doc.date)} gün sonra kesiliyor; fatura teslimden itibaren 7 gün içinde düzenlenmeli (VUK 231).`);
    else if (daysBetween(doc.date, today()) > 7) out.push(`Fatura tarihi bugünden ${daysBetween(doc.date, today())} gün önce; teslimden itibaren 7 gün içinde düzenlenmeli (VUK 231). Teslim tarihi buysa sorun yok.`);
    return out;
  }

  // ---------- Yollar ----------
  const requireView = req => auth.requirePermission(req, "invoices.view");
  const requireManage = req => auth.requirePermission(req, "invoices.manage");
  // Hakem K5: banka hesabının eksi bakiye onayı cashForce (plan §3.9) ya da eşanlamlı negativeOk (module-ref.mjs negativeConfirmed).
  const forceOf = body => ({ stock: body?.force === true || body?.stockForce === true, cash: body?.cashForce === true, negative: negativeConfirmed(body), similar: body?.similarOk === true, order: body?.orderForce === true });

  // open=1: Faturalar penceresi açılıyor, sonuç ekranda söylenir. Sayfanın açılıştaki okuması bir şey söylemez, hazırlanamayan tekrarı da kapatmaz.
  router.get("/api/workspace/invoices/meta", async ({ req, res, url }) => {
    const user = requireView(req);
    const repeated = safeRepeats({ stop: url.searchParams.get("open") === "1" });
    const s = settings();
    ok(res, {
      // send: bu tür HERHANGİ bir profilde gönderilir mi (madde 22: serbest meslek makbuzu yalnız e-SMM açıkken, ESMM profiliyle) — istemci profili
      // ayrıca denetler (kâğıt belgede "Kaydet ve Gönder" yok).
      kinds: Object.fromEntries(Object.entries(INVOICE_KINDS).map(([key, value]) => [key, { label: value.label, short: value.short, side: value.side, return: value.return, own: value.own, send: Object.keys(PROFILES).some(profile => sendKind(key, profile)) }])),
      scenarios: Object.fromEntries(Object.entries(SCENARIOS).map(([key, value]) => [key, { ...value, side: INVOICE_KINDS[value.kind].side }])),
      profiles: PROFILES,
      vatRates: VAT_RATES,
      withholding: Object.entries(WITHHOLDING).map(([code, value]) => ({ code, label: value.label, num: value.num, den: value.den })),
      exemptions: Object.entries(EXEMPTIONS).map(([code, label]) => ({ code, label })),
      expenses: Object.entries(EXPENSES).map(([code, value]) => ({ code, label: value.label, account: value.account })),
      currencies: Object.entries(CURRENCIES).map(([code, value]) => ({ code, label: value.label, symbol: value.symbol })),
      units: UNITS,
      // e-Belgede kendi koduyla giden birimler; öbürleri Adet (C62) + kalem notu gider (gerçek EDM, docs/kanit/2026-10-16/edm-birim).
      eUnits: edocEnabled ? UNIT_CODE_KEYS : [],
      methods: METHODS,
      methodsIn: METHODS_IN,
      methodsOut: METHODS_OUT,
      payStates: PAY_STATES,
      eStates: E_STATES,
      adapters: edocEnabled ? Object.entries(ADAPTERS).map(([id, value]) => adapterInfo(id, value)) : [],
      edocEnabled,
      settings: { efatura: edocEnabled && s.efatura, earsiv: edocEnabled && s.earsiv, esmm: esmmEnabled && s.esmm, defaults: s.defaults, series: s.series, sellerReady: sellerProblems("KAGIT", s).length === 0 && Boolean(s.seller.name), sellerName: s.seller.name, integrator: edocEnabled ? { ...integratorSummary(s), portal: portalState(s, user) } : null, draftUpload: edocEnabled && s.eOptions.draftUpload === true },
      today: today(),
      repeated: repeated.made.length,
      ...(repeated.stopped ? { repeatStopped: repeated.stopped } : {}),
      ...(repeated.unread ? { repeatUnread: repeated.unread } : {}),
      lockedUntil: period?.lockedUntil?.() || "",
      canManage: canUser(user, "invoices.manage"),
      canSettings: canUser(user, "invoices.settings"),
      canCheques: canUser(user, "cheques.manage"),
      canPlans: canUser(user, "plans.manage"),
    });
  });
  router.get("/api/workspace/invoices/settings", async ({ req, res }) => {
    const user = requireView(req);
    const s = settings();
    ok(res, { ...publicSettings(s, canUser(user, "invoices.settings")), reportHeader: readReportHeader(store), bookType: bookTypeOf(store), bookTypes: bookTypeChoices(), edocEnabled, esmmAvailable: esmmEnabled, nextNumbers: nextNumbers(s), testNumbers: testNumbers(s), testSeries: TEST_SERIES, bankAccounts: bankAccountsState(s), problems: { KAGIT: sellerProblems("KAGIT", s), EARSIVFATURA: sellerProblems("EARSIVFATURA", s), TEMELFATURA: sellerProblems("TEMELFATURA", s) } });
  });
  router.put("/api/workspace/invoices/settings", async ({ req, res }) => {
    const user = auth.requirePermission(req, "invoices.settings");
    const body = await readJson(req);
    const previous = settings();
    const next = settingsInput(body, previous);
    // 2.4.5 madde 6c: Tabela Adı ve Rapor ve Ekstre Başlığı ayrı ayarda (şirketin kendi verisi; gövdede yoksa — Entegratör Ayarları — değişmez).
    const headerBefore = readReportHeader(store);
    const headerNext = body.reportHeader === undefined ? null : reportHeaderInput(body.reportHeader, headerBefore);
    // 2.5.0 Ç4 Defter Türü (lib/book-type.mjs; şirketin kendi ayarı "accounting.bookType"): gövdede yoksa değişmez; tanınmayan değer 400 (hiçbir ayar yazılmadan).
    const bookTypeBefore = bookTypeOf(store);
    const bookTypeNext = body.bookType === undefined ? null : bookTypeInput(body.bookType);
    store.tx(() => {
      store.setSetting(SETTINGS_KEY, JSON.stringify(next), user.id);
      if (headerNext && (headerNext.signName !== headerBefore.signName || headerNext.mode !== headerBefore.mode)) {
        store.setSetting(REPORT_HEADER_KEY, JSON.stringify(headerNext), user.id);
        audit(user, "office.report_header.updated", "settings", { from: headerBefore, to: headerNext });
      }
      if (bookTypeNext && bookTypeNext !== bookTypeBefore) {
        store.setSetting(BOOK_TYPE_KEY, bookTypeNext, user.id);
        audit(user, "accounting.book_type.updated", "settings", { from: bookTypeBefore, to: bookTypeNext });
      }
      // Günlüğe parola yazılmaz; yalnız değişip değişmediği.
      const integratorLog = { id: next.integrator.id, env: next.integrator.env, username: next.integrator.username, passwordChanged: next.integrator.passwordSealed !== previous.integrator.passwordSealed, autoSend: next.integrator.autoSend };
      audit(user, "invoice.settings.updated", "settings", { efatura: next.efatura, earsiv: next.earsiv, series: next.series, integrator: integratorLog });
    });
    publish(user, { kind: "invoices", settings: true });
    ok(res, { ...publicSettings(next), reportHeader: readReportHeader(store), bookType: bookTypeOf(store), bookTypes: bookTypeChoices(), edocEnabled, esmmAvailable: esmmEnabled, nextNumbers: nextNumbers(next), testNumbers: testNumbers(next), testSeries: TEST_SERIES, bankAccounts: bankAccountsState(next), problems: { KAGIT: sellerProblems("KAGIT", next), EARSIVFATURA: sellerProblems("EARSIVFATURA", next), TEMELFATURA: sellerProblems("TEMELFATURA", next) } });
  });
  router.get("/api/workspace/invoices", async ({ req, res, url }) => {
    const user = requireView(req);
    safeRepeats();
    const limit = Math.min(5000, Math.max(1, Math.trunc(Number(url.searchParams.get("limit")) || 200)));
    const offset = Math.max(0, Math.trunc(Number(url.searchParams.get("offset")) || 0));
    const query = listQuery(url.searchParams);
    const data = list(user, query, { offset, limit });
    const kalemler = query.pay === "open" && query.account && query.side && !offset ? devirItemsOf(query.account, query.side) : [];
    // Cari kartının "faturası arşivdedir" cümlesi: devrin son günü bu listeyi okuyabilen her role gelir (dönem kilidi isteği Avukat'a kapalı). Devredilmemiş dosyada alan yok.
    const devirBase = period?.devirBase?.() || "";
    ok(res, { ...data, offset, limit, hasMore: offset + limit < data.total, restoreNotice: restoreNotice(user), ...repeatNotice(user), ...(kalemler.length ? { devirKalemleri: kalemler } : {}), ...(devirBase ? { devirBase } : {}) });
  });
  // 2.5.2 D4c TUR 2 (D (6); BM-D4A2-1 (2)): Kapatılacak Fatura / Mahsup Et seçicisinin listesine devrin yazdığı fatura KALEMLERİ (devirli dosyada ≤K açık faturanın yeni yıldaki karşılığı;
  // eski faturanın numarası, tarihi, vadesi ve KALANI). Seçilince bağ kaleme kurulur (D4a TUR 3 / B1). Yalnız ayrı alan (devirKalemleri) — fatura listesi ve devirsiz dosyanın yanıtı AYNEN.
  // Kalan = kalem tutarı − kaleme bağlı kullanıcı tahsilat / ödemeleri − mahsupları (tek dizinli toplu sorgu; cari başına birkaç satır).
  // 2.5.3 MS/UX (S-KD3-3 = a "devirli = devirsiz"): Kalan artık TEK BORÇ SIRASINDAN (carinin kuyruğunun fatura durumu — Açık Faturalar'ın devir satırıyla ve devirsiz faturanın açığıyla aynı:
  // kalan − kart payı); bağsız Ocak tahsilatı / ödemesi seçenekte düşülmüyordu (kalem 6.000, bağsız 1.000 → seçenek 6.000 ↔ devirsiz 5.000 — kullanıcı fazlasını yazabilirdi). Bütünüyle
  // kapanmış kalem listeden çıkar (devirsiz açık fatura listesi gibi). Kuyruk okunamazsa (yalnız test kipi) önceki hesap.
  const DEVIR_ITEM_NOTE = /^Devir: (.+) \((\d{2})\.(\d{2})\.(\d{4})\)$/;
  // Carinin devir kalemleri tek borç sırasında: Map(satır → { remaining: kendi açığı, covered: Mevcut Borç kartının aldığı kısım }); kalemi yoksa ya da kuyruk okunmuyorsa (yalnız test kipi) null.
  const devirStatesOf = accountId => (legacyClosing ? null : devirSideOf(obligationsOf(accountId, () => ledgerFor(accountId))));
  function devirItemsOf(accountId, side) {
    const kind = side === "sale" ? "debt" : "credit";
    const rows = store.all(
      `SELECT e.id, e.amount, e.note, e.due_date AS dueDate, e.date AS openingDate,
         COALESCE((SELECT SUM(ABS(p.amount)) FROM account_entries p WHERE p.invoice_id = e.id AND p.devir_run = ''), 0)
         + COALESCE((SELECT SUM(ABS(o.amount)) FROM invoice_offsets o WHERE o.counter_id = e.id OR o.invoice_id = e.id), 0) AS paid
       FROM account_entries e WHERE e.account_id = ? AND e.kind = ? AND e.devir_run <> '' AND e.id LIKE 'devir-____-kalem-inv:%' ORDER BY e.due_date, e.id`,
      accountId, kind,
    );
    const past = hasHistory(store);
    const kuyruk = rows.length || past ? devirStatesOf(accountId) : null;
    // 2.5.8 (A24): 31.12'de karşı belgeyle netleşmiş açık faturanın satırı yoktur; seçilince yazılır.
    if (past) rows.push(...reopenedOf(store, accountId, kuyruk).filter(row => row.kind === kind).map(row => ({ ...row, openingDate: `${Number(row.id.slice(6, 10)) + 1}-01-01`, paid: 0 })));
    const kurus = value => Math.round((Number(value) || 0) * 100);
    const out = [];
    for (const row of rows) {
      const totalMinor = kurus(Math.abs(Number(row.amount) || 0));
      const state = kuyruk?.get(row.id) || null;
      const remainingMinor = state ? kurus(state.remaining) - kurus(state.covered) : totalMinor - kurus(row.paid);
      if (remainingMinor <= 0) continue;
      const note = DEVIR_ITEM_NOTE.exec(String(row.note || ""));
      out.push({
        id: row.id, devirKalemi: true, number: note ? note[1] : "", issueDate: note ? `${note[4]}-${note[3]}-${note[2]}` : "", dueDate: row.dueDate || "", openingDate: row.openingDate,
        // 2.5.4 D1: şüpheliye alınmış faturanın kalemi yalnız şüpheli olmayan kısmı taşır; toplam, kalandan küçük görünmez.
        year: row.id.slice(6, 10), total: Math.max(totalMinor, remainingMinor) / 100, remaining: remainingMinor / 100, label: `Arşiv ${row.id.slice(6, 10)} · ${note ? note[1] : "Fatura"}`,
      });
    }
    return out;
  }
  // 2.4.4 (madde 30b, kullanıcı kararı 22.10.2026): yedek geri yüklendikten sonra Fatura'da TEK SEFERLİK uyarı (işaret geri yüklenen şirketin veri
  // tabanında; lib/company-backups.mjs RESTORE_NOTICE_KEY). Numaralama değişmez. Liste her yenilemede okur: başka oturum kapatınca uyarı gider.
  // edoc: şirket e-Belge kullanıyor mu (kullanmıyorsa uyarı yalnız kâğıt/fiş numaralarını söyler); canDismiss: sıradaki numarayı ileri alabilen
  // (Fatura Ayarları yetkisi) kapatır.
  function restoreNotice(user) {
    const raw = parseJson(store.setting(RESTORE_NOTICE_KEY, ""), null);
    if (!raw || typeof raw !== "object" || !raw.at) return null;
    const s = settings();
    const edoc = Boolean(edocEnabled && (s.efatura || s.earsiv || (esmmEnabled && s.esmm)));
    return { at: String(raw.at), backupAt: String(raw.backupAt || ""), edoc, test: edoc && !liveEnv(s), canDismiss: canUser(user, "invoices.settings") };
  }
  router.post("/api/workspace/invoices/restore-notice/dismiss", async ({ req, res }) => {
    const user = auth.requirePermission(req, "invoices.settings");
    const body = await readJson(req);
    const at = text(body?.at);
    let dismissed = false;
    store.tx(() => {
      const raw = parseJson(store.setting(RESTORE_NOTICE_KEY, ""), null);
      // Ekrandaki uyarı kapatılır: arada yeni bir geri yükleme olduysa (işaret değişti) yenisi kalır.
      if (!raw?.at || (at && at !== String(raw.at))) return;
      store.run("DELETE FROM settings WHERE key = ?", RESTORE_NOTICE_KEY);
      audit(user, "invoice.restore-notice.dismissed", "settings", { at: String(raw.at), backupAt: String(raw.backupAt || "") });
      dismissed = true;
    });
    if (dismissed) publish(user, { kind: "invoices" });
    ok(res, { dismissed, restoreNotice: restoreNotice(user) });
  });
  // ---------- Tekrarlayan fatura ----------
  // 2.5.8 S-258-98 = A: yenisi kurulduğu için durdurulan tekrarlar, kullanıcı kapatana kadar listenin üstünde yazar.
  function repeatNotice(user) {
    const raw = parseJson(store.setting(REPEAT_NOTICE_KEY, ""), null);
    return Array.isArray(raw?.rows) && raw.rows.length ? { repeatNotice: { at: String(raw.at || ""), rows: raw.rows, canDismiss: canUser(user, "invoices.manage") } } : {};
  }
  router.post("/api/workspace/invoices/repeat-notice/dismiss", async ({ req, res }) => {
    const user = requireManage(req);
    store.tx(() => {
      if (!repeatNotice(user).repeatNotice) return;
      store.run("DELETE FROM settings WHERE key = ?", REPEAT_NOTICE_KEY);
      audit(user, "invoice.repeat-notice.dismissed", "settings", {});
    });
    publish(user, { kind: "invoices" });
    ok(res, { dismissed: true });
  });
  const REPEAT_SQL = "SELECT id, template_id AS templateId, every_months AS everyMonths, next_date AS nextDate, until_date AS untilDate, active, made, last_invoice_id AS lastInvoiceId FROM invoice_repeats";
  // Yıl devredildiyse tekrarlanan fatura arşivdedir: tekrar, hazırladığı son belgede görünür ve oradan durdurulur.
  const repeatOf = invoiceId =>
    store.get(`${REPEAT_SQL} WHERE active = 1 AND (template_id = ?1 OR (last_invoice_id = ?1 AND NOT EXISTS (SELECT 1 FROM invoices t WHERE t.id = template_id))) ORDER BY template_id = ?1 DESC, created_at DESC LIMIT 1`, invoiceId) || null;
  const stopRepeats = invoiceId => store.run("UPDATE invoice_repeats SET active = 0, updated_at = ? WHERE active = 1 AND (template_id = ? OR id = ?)", now(), invoiceId, repeatOf(invoiceId)?.id || "");
  /** Tekrarlanan fatura ve kalemleri: bu dosyadan ya da devredilmiş yılların arşivinden (year). Arşiv açılamıyorsa { unread: yıl }, fatura yoksa null. */
  function repeatTemplate(id) {
    const row = store.get(`${INVOICE_SQL} WHERE i.id = ?`, id);
    if (row) return { ...row, lines: linesOf(id) };
    for (const entry of laterArchives()) {
      const found = readArchiveInvoice(entry, id, { invoiceSql: INVOICE_SQL, lineSql: LINE_SQL });
      if (found === null) return { unread: entry.year };
      if (found) return { ...found.row, lines: found.lines, year: entry.year };
    }
    return null;
  }
  const repeatUser = id => ({ id, display_name: "Tekrarlayan Fatura", role: "admin", permissions: [] });
  const isLive = id => Boolean(store.get("SELECT 1 AS found FROM invoices WHERE id = ?", id));
  // 2.5.8 S-258-98 = A: 2.5.7 ile devredilmiş dosyada yenisi elle kurulmuş tekrarın eskisini durdurur; bir kez, taslaklardan önce (göç 73'ün işareti varken). Sonradan durdurulmuş yenisi de sayılır;
  // faturası iptal edilmiş tekrar sürdüğü sürece sayılır (taslak hazırlar). Arşiv açılamıyorsa yılını döner: karar ve arşivdeki tekrarlar bekler.
  function retireRenewed() {
    if (!parseJson(store.setting(REPEAT_NOTICE_KEY, ""), null)?.check) return "";
    const momentOf = new Map(devirYearsOfSetting(store.setting(DEVIR_YEARS_KEY, "")).map(row => [row.year, row.first || row.at]));
    const preparedAt = id => store.get("SELECT created_at AS at FROM audit_events WHERE type = 'invoice.draft.created' AND entity_id = ? AND actor_name = ?", id, repeatUser("").display_name)?.at || "";
    const rows = [];
    for (const rep of store.all("SELECT id, template_id AS templateId, last_invoice_id AS lastInvoiceId, every_months AS everyMonths, active, created_by AS createdBy, created_at AS createdAt, updated_at AS updatedAt FROM invoice_repeats ORDER BY created_at, rowid")) {
      const doc = repeatTemplate(rep.templateId);
      if (doc?.unread) return doc.unread;
      if (doc && (doc.status === "issued" || (rep.active && doc.status !== "draft"))) rows.push({ ...rep, doc, since: doc.year ? momentOf.get(doc.year) || "" : "", preparedAt: preparedAt(rep.templateId) });
    }
    const renewed = renewedRepeats(rows);
    store.tx(() => {
      for (const { old, by } of renewed) for (const row of old) {
        store.run("UPDATE invoice_repeats SET active = 0, updated_at = ? WHERE id = ?", now(), row.id);
        audit(repeatUser(row.createdBy), "invoice.repeat.stop", row.templateId, { number: row.doc.number, accountName: by.doc.accountName, renewedBy: by.doc.number });
      }
      if (renewed.length) store.setSetting(REPEAT_NOTICE_KEY, JSON.stringify({ at: now(), rows: renewed.map(({ old, by, running }) => ({ name: by.doc.accountName, lines: old[old.length - 1].doc.lines.map(line => line.name), running })) }), null);
      else store.run("DELETE FROM settings WHERE key = ?", REPEAT_NOTICE_KEY);
    });
    return "";
  }
  // Günü gelen tekrarlar için taslak hazırlar (en çok 12 dönem geriye). Deftere yazmaz; kullanıcı Taslaklar'dan keser. stopped: hazırlanamayan tekrar sayısı; unread: arşivi açılamayan yıl (tekrar
  // bekler). stop: hazırlanamayan tekrar kapatılır; yalnız bunu kullanıcıya söyleyen istek (meta) ister. Liste ve devir ön denetimi kapatmaz.
  function runRepeats({ stop = false } = {}) {
    const day = today();
    const made = [];
    let stopped = 0;
    // Devri Yenile oturumu yalnız kapanan yılı düzeltir: yeni yılın taslağı burada hazırlanmaz, canlı dosyada hazırlanır (oturum onunla bitemezdi).
    if (period?.oturum) return { made, stopped, unread: "" };
    const undecided = retireRenewed();
    let unread = undecided;
    for (const rep of store.all(`${REPEAT_SQL} WHERE active = 1 AND next_date <= ?`, day)) {
      if (undecided && !isLive(rep.templateId)) continue;
      const template = repeatTemplate(rep.templateId);
      if (template?.unread) unread = template.unread;
      if (!template || template.unread || template.status === "draft") continue;
      const system = repeatUser(store.get("SELECT created_by AS id FROM invoice_repeats WHERE id = ?", rep.id).id);
      let next = rep.nextDate;
      let count = 0;
      try {
        while (next <= day && count < 12 && (!rep.untilDate || next <= rep.untilDate)) {
          const lines = template.lines.map(line => ({ itemId: line.itemId, name: line.name, code: line.code, description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate, withholdingCode: line.withholdingCode, exemptionCode: line.exemptionCode, expenseCode: savedExpense(line) }));
          const doc = documentInput({ kind: template.kind, scenario: template.scenario, accountId: template.accountId, issueDate: next, issueTime: template.issueTime, currency: template.currency, rate: template.rate, pricesIncludeVat: Boolean(template.pricesIncludeVat), discountRate: template.discountRate, stoppageRate: template.stoppageRate, note: template.note, lines, status: "draft" }, { mode: "draft" });
          doc.paymentDraft = { rest: "open" };
          const id = writeDraft(system, doc);
          made.push(id);
          count += 1;
          next = addMonths(next, rep.everyMonths);
          store.run("UPDATE invoice_repeats SET next_date = ?, made = made + 1, last_invoice_id = ?, updated_at = ? WHERE id = ?", next, id, now(), rep.id);
        }
        if (rep.untilDate && next > rep.untilDate) store.run("UPDATE invoice_repeats SET active = 0, updated_at = ? WHERE id = ?", now(), rep.id);
      } catch {
        // Faturanın carisi silinmişse ya da kalemi artık geçersizse tekrar durur; kullanıcıya söylenir.
        if (stop) store.run("UPDATE invoice_repeats SET active = 0, updated_at = ? WHERE id = ?", now(), rep.id);
        stopped += 1;
      }
    }
    return { made, stopped, unread };
  }
  const safeRepeats = options => {
    try {
      return runRepeats(options);
    } catch {
      return { made: [], stopped: 0, unread: "" };
    }
  };
  router.post("/api/workspace/invoices/:id/repeat", async ({ req, res, params }) => {
    const user = requireManage(req);
    const row = invoiceRow(params.id);
    if (row.status !== "issued" || INVOICE_KINDS[row.kind].return) throw new HttpError(409, "Yalnız kaydedilmiş satış / alış faturası tekrarlanır.", { code: "repeat-invalid" });
    const body = await readJson(req);
    const every = Math.trunc(Number(body.everyMonths) || 0);
    if (every < 1 || every > 12) fail400("Tekrar aralığı 1 ile 12 ay arasında olmalı.", "everyMonths");
    const nextDate = text(body.nextDate) || addMonths(row.issueDate, every);
    if (!validDate(nextDate) || nextDate <= row.issueDate) fail400("İlk tekrar tarihi faturanın tarihinden sonra olmalı.", "nextDate");
    const untilDate = text(body.untilDate);
    if (untilDate && (!validDate(untilDate) || untilDate < nextDate)) fail400("Bitiş tarihi ilk tekrar tarihinden önce olamaz.", "untilDate");
    store.tx(() => {
      stopRepeats(row.id);
      store.run("INSERT INTO invoice_repeats (id, template_id, every_months, next_date, until_date, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", newId("irep"), row.id, every, nextDate, untilDate, user.id, now());
      audit(user, "invoice.repeat.set", row.id, { every, nextDate, untilDate });
    });
    const { made } = safeRepeats();
    publish(user, { kind: "invoices", invoiceId: row.id });
    ok(res, { ...detail(row.id, user), repeatMade: made.length });
  });
  router.post("/api/workspace/invoices/:id/repeat-stop", async ({ req, res, params }) => {
    const user = requireManage(req);
    const row = invoiceRow(params.id);
    store.tx(() => {
      stopRepeats(row.id);
      audit(user, "invoice.repeat.stop", row.id, {});
    });
    publish(user, { kind: "invoices", invoiceId: row.id });
    ok(res, detail(row.id, user));
  });

  // Kalem için ürün/hizmet araması (fatura yetkisiyle; stok ekranı yetkisi gerekmez): ad, kod; mevcut miktar, son alış
  // (maliyet) ve satış fiyatı.
  // Ürün önerisi: fatura ve teklif formu (2.5.8, routes/offers.mjs) aynı aramayı kullanır.
  function searchItems(q) {
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim().slice(0, 120);
    const rows = store.all("SELECT id, kind, code, name, unit, unit_price AS unitPrice, sale_price AS salePrice, vat_rate AS vatRate FROM stock_items WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE");
    const hits = [];
    // v2.0.16: Stok Kodu (barkod) tam eşleşmesi en üstte ve "exact" işaretli; faturada Enter ya da barkod okuyucu onu seçer. Ardından tam adı yazılan ürünler: adında "vida" geçen 25 ürün
    // "Vida"yı listenin dışında bırakmasın (Stoktan Satış'ta ad yazılıp çıkılınca da bu yanıttan bağlanır).
    const exact = needle ? rows.find(row => row.code && row.code.toLocaleLowerCase("tr-TR") === needle) : null;
    const first = new Set([...(exact ? [exact] : []), ...(needle ? rows.filter(row => row.name.trim().toLocaleLowerCase("tr-TR") === needle) : [])]);
    for (const row of first.size ? [...first, ...rows.filter(item => !first.has(item))] : rows) {
      if (needle && !`${row.name} ${row.code}`.toLocaleLowerCase("tr-TR").includes(needle)) continue;
      const service = row.kind === "service";
      hits.push({ ...row, kind: row.kind || "product", unit: unitLabel(row.unit), exact: row === exact, available: service || !stock()?.invoiceStock ? null : stock().invoiceStock.available(row.id) });
      if (hits.length >= 25) break;
    }
    // 2.5.8 (S-258-46): yalnız açık siparişi olan üründe "Siparişte" (ordered); satışı durdurmaz, stok değişmez.
    const ordered = hits.length ? offers()?.orderedQty(hits.map(item => item.id)).items : null;
    return ordered?.size ? hits.map(item => (ordered.has(item.id) ? { ...item, ordered: ordered.get(item.id) } : item)) : hits;
  }
  router.get("/api/workspace/invoices/items", async ({ req, res, url }) => {
    requireView(req);
    ok(res, { items: searchItems(url.searchParams.get("q")) });
  });
  router.get("/api/workspace/invoices/returnable", async ({ req, res, url }) => {
    requireView(req);
    ok(res, returnable({ side: text(url.searchParams.get("side")), q: text(url.searchParams.get("q")).slice(0, 120), accountId: text(url.searchParams.get("account")).slice(0, 120) }));
  });
  router.get("/api/workspace/invoices/last-prices", async ({ req, res, url }) => {
    requireView(req);
    ok(res, lastPrices({ itemId: text(url.searchParams.get("item")).slice(0, 120), name: text(url.searchParams.get("name")).slice(0, 200), accountId: text(url.searchParams.get("account")).slice(0, 120) }));
  });
  router.get("/api/workspace/invoices/portfolio", async ({ req, res }) => {
    const user = requireView(req);
    const list = cheques()?.invoiceCheques ? cheques().invoiceCheques.portfolio() : [];
    ok(res, { cheques: seesPlans(user) ? list : list.map(cheque => ({ ...cheque, planName: "" })) });
  });
  /** Formdaki peşin satırların ve evrakın toplamı (kaydedilmemiş form: tutar metin de olabilir). */
  const formCash = payment => [payment.cash, payment.cheques].flatMap(list => (Array.isArray(list) ? list : [])).reduce((total, item) => total + (Number(typeof item?.amount === "number" ? item.amount : parseAmount(item?.amount)) || 0), 0);
  /**
   * 2.5.8 Satış formunun avans bilgisi (taksitli satışta ve siparişten gelen faturada; kayıtla aynı işlev — ekranda ikinci hesap yok; taksitsizde yalnız usable ve note): usable: bu faturaya düşecek avans, checked: kutunun durumu, amount: düşülen,
   * split: taksitlere bölünecek. note (S-258-56): siparişten gelende sipariş gününden bu yana, siparişsizde son gün alınan paranın başka borçlara sayılan kısmı. Bilgi yoksa null.
   */
  function advanceView(user, body, doc, editedId) {
    const p = body.payment && typeof body.payment === "object" ? body.payment : {};
    const planned = p.rest === "installments" && canUser(user, "plans.manage");
    if (doc.kind !== "sale" || !doc.account.id || !(planned || (doc.order && body.payment))) return null;
    const rest = roundMoney(c2(doc.money.payable) - formCash(p));
    if (!(rest > 0.005)) return null;
    const existing = editedId ? store.get("SELECT id, status, account_id AS accountId, try_payable AS tryPayable, payment_json AS paymentJson FROM invoices WHERE id = ?", editedId) || null : null;
    const issued = existing?.status === "issued";
    const at = issued ? firstLineAt(existing.id, doc.account.id) : "";
    // Taksitsiz faturada para, faturanın vadesine göre düşer (vadesi önce gelen eski borç öndedir).
    const due = planned ? "" : openDueOf(p, doc);
    const openDue = planned ? "" : validDate(due) && due > doc.date ? due : doc.date;
    const found = measuredAdvance({ accountId: doc.account.id, date: doc.date, exceptId: issued ? existing.id : "", at, ownCheques: issued ? ownCheques(existing.id).map(item => item.id) : [], ...(openDue ? { openDue } : {}) });
    const count = Math.trunc(Number(p.installments?.count)) || 0;
    const installments = { count, firstDue: text(p.installments?.firstDue), everyMonths: Math.min(12, Math.max(1, Math.trunc(Number(p.installments?.everyMonths) || 1))) };
    const own = deductChoice(p, doc, { mode: "installments", rest, installments }, existing);
    const usable = roundMoney(Math.min(rest, found.reached / 100));
    const amount = !own?.wanted ? 0 : own.same ? own.saved : usable;
    const last = found.received.reduce((day, line) => (line.date > day ? line.date : day), "");
    const since = canUser(user, "accounts.view") ? doc.order?.issueDate || last : "";
    const money = since ? found.received.filter(line => line.date >= since) : [];
    const received = money.reduce((total, line) => total + line.minor, 0);
    const elsewhere = received - money.reduce((total, line) => total + line.here, 0);
    return { usable, ...(planned ? { checked: Boolean(own?.wanted), amount, split: roundMoney(rest - amount) } : {}), ...(elsewhere > 0 ? { note: { received: received / 100, elsewhere: elsewhere / 100, date: last, order: Boolean(doc.order) } } : {}) };
  }
  /** "Kalanın Tamamını …" için: belgeyi kapatacak avans ve ona kalan alacak (TL; lib/invoice-advance.mjs creditFor). Belge deftere yazılacağı yerde, vadesiyle ölçülür. */
  function creditView(body, doc, issuedId) {
    const payment = body.payment && typeof body.payment === "object" ? body.payment : {};
    const due = openDueOf(payment, doc);
    const own = issuedId ? { exceptId: issuedId, total: c2(doc.money.payable), at: firstLineAt(issuedId, doc.account.id), ownCheques: ownCheques(issuedId).map(item => item.id), cash: body.payment ? roundMoney(formCash(payment)) : null } : {};
    return measuredCredit({ accountId: doc.account.id, accountType: doc.account.type, kind: doc.kind, date: doc.date, dueDate: validDate(due) && due > doc.date ? due : doc.date, day: today(), ...own });
  }
  // Ön hesap her değişiklikte koşar: aynı veri durumunda aynı ölçüm yinelenmez.
  const remembered = measure => {
    let memo = { key: "", value: null };
    return asked => {
      const key = JSON.stringify([settleKey(today()), asked]);
      if (memo.key !== key) memo = { key, value: measure(asked) };
      return memo.value;
    };
  };
  const measuredAdvance = remembered(advanceFor);
  const measuredCredit = remembered(creditFor);
  /** Formdaki satırın sipariş bilgisi: yaşayan bağda kalan ve taslakta; kopan satırda nedeni. Siparişle ilgisi olmayan satırın yanıtı değişmez. */
  const orderLineView = (line, form) =>
    line.orderBroken ? { orderBroken: line.orderBroken } : form && line.orderLineId ? { orderLineId: line.orderLineId, orderLeft: form.lines.get(line.orderLineId)?.remaining ?? null, orderDraft: form.lines.get(line.orderLineId)?.draft || 0 } : {};
  // Ön hesap (kaydetmeden): ekranda görülen toplam deftere yazılanla aynı motordan.
  router.post("/api/workspace/invoices/calc", async ({ req, res }) => {
    const user = requireView(req);
    const body = await readJson(req, { limit: 2_000_000 });
    // 2.4.3 (uzman UX2): tam iade Düzenle'de hiç kaydedilemiyordu — ön hesap düzenlenen iadenin kendi miktarını "önce iade edilen" sayıyordu
    // ("en çok 0 Adet iade edilebilir"). Form düzenlenen belgenin kimliğini gönderir; yalnız aynı asıl faturanın iadesiyse dışarıda bırakılır.
    const editedId = text(body.existingId);
    // 2.5.2 KTA-IADE (b): devredilmiş yılın faturasına iadede asıl faturanın kimliği biçim farkıyla gelir (`arsiv:` / devir kalemi / '' + başvuru) — aynı fatura sameReturnOriginal ile tanınır.
    const editedRow = editedId && text(body.originalId) ? store.get("SELECT id, original_id AS originalId FROM invoices WHERE id = ? AND kind IN ('sale_return', 'purchase_return')", editedId) : null;
    const exceptReturnId = editedRow && (editedRow.originalId === text(body.originalId) || sameReturnOriginal(text(body.originalId), editedRow)) ? editedRow.id : "";
    const doc = documentInput(body, { mode: "draft", exceptReturnId });
    const t = doc.computed.totals;
    // 2.4.4 (UX15): numara / tarih çakışması (dönem kilidi, seri sırası, elle numara) onaydan ÖNCE — kayıttaki fonksiyonlarla, kaydetmeden, ağa
    // çıkmadan. Düzenle'de (existingId kayıtlı belge) Düzenle kuralı; taslak ve yeni belge yeni belge kuralıyla.
    const edited = editedId ? store.get("SELECT id FROM invoices WHERE id = ? AND status = 'issued' AND kind = ?", editedId, doc.kind) : null;
    const numbering = numberingCheck(doc, edited ? invoiceRow(edited.id) : null);
    // Alıcı denetimi bir kez (partyProblems = partyIssues'un metinleri; kayıt ve gönderim denetimi aynı fonksiyondan).
    const orderForm = orderLinks.formView(doc, editedId);
    const advance = advanceView(user, body, doc, editedId);
    // S-258-92: "Kalanın Tamamını …" düğmesine basılınca sorulur.
    const credit = body.askCredit && doc.account.id && ["sale", "smm", "purchase"].includes(doc.kind) ? creditView(body, doc, edited?.id || "") : { credit: 0, owed: 0 };
    const buyerIssues = doc.profile === "KAGIT" ? [] : partyIssues(doc.party, { profile: buyerProfileOf(doc.profile), role: "buyer", payable: c2(doc.money.payable) });
    ok(res, {
      kind: doc.kind,
      profile: doc.profile,
      profileLabel: PROFILES[doc.profile],
      profiles: allowedProfiles(doc.kind, doc.account, doc.settings).map(id => ({ id, label: PROFILES[id] })),
      typeCode: typeCode(doc.kind, doc.computed.lines),
      currency: doc.currency,
      rate: doc.rate,
      stoppageRate: doc.stoppageRate,
      lines: doc.computed.lines.map((line, index) => ({ net: c2(line.net), vat: c2(line.vat), withheld: c2(line.withheld), gross: c2(line.gross), payable: c2(line.payable), discount: c2(line.discount), base: c2(line.base), goods: doc.lines[index].goods, account: doc.lines[index].account, originLineId: doc.lines[index].originLineId, ...orderLineView(doc.lines[index], orderForm) })),
      ...(orderForm ? { order: { id: orderForm.id, number: orderForm.number, currency: orderForm.currency, rate: orderForm.rate, closed: orderForm.closed } } : {}),
      totals: { base: c2(t.base), discount: c2(t.discount), baseNet: c2(t.baseNet), discountNet: c2(t.discountNet), net: c2(t.net), vat: c2(t.vat), withheld: c2(t.withheld), stoppage: c2(t.stoppage), gross: c2(t.gross), payable: c2(t.payable), goodsNet: c2(t.goodsNet), serviceNet: c2(t.serviceNet), byRate: t.byRate.map(item => ({ rate: item.rate, net: c2(item.net), vat: c2(item.vat) })), byWithholding: t.byWithholding.map(item => ({ code: item.code, num: item.num, den: item.den, vat: c2(item.vat), withheld: c2(item.withheld) })) },
      try: { net: c2(doc.money.net), vat: c2(doc.money.vat), withheld: c2(doc.money.withheld), stoppage: c2(doc.money.stoppage), payable: c2(doc.money.payable) },
      amountInWords: amountInWords(c2(t.payable), doc.currency),
      ...(advance ? { advance } : {}),
      ...(credit.credit > 0 ? { credit: credit.credit } : {}),
      ...(credit.owed > 0 ? { owed: { amount: credit.owed, toOffset: credit.toOffset } } : {}),
      ...(credit.offset > 0 ? { offset: credit.offset } : {}),
      party: doc.party,
      partyProblems: buyerIssues.map(issue => issue.text),
      // 2.4.4 (uzman UX9): sorunların cari kartındaki alanları — fatura formu "Cariyi Düzenle"de bunları zorunlu işaretler (denetimin kendisi değişmez).
      partyFields: [...new Set(buyerIssues.map(issue => issue.field))],
      // 31f U5: sorunlardan biri kimliği bilinmeyen alıcının (11111111111) tutar sınırı mı — form "gerçek alıcı gerekir" ipucunu YALNIZ o zaman yazar;
      // öbür eksiklerde (il, ad…) 11111111111'li caride de "Cariyi Düzenle" çıkar. Sınırın kendisi (ANONYMOUS_LIMIT) değişmez.
      partyLimit: buyerIssues.some(issue => issue.limit),
      warnings: docWarnings(doc, edited ? invoiceRow(edited.id) : null),
      sellerProblems: doc.profile === "KAGIT" || !doc.meta.own ? [] : sellerProblems(doc.profile, doc.settings),
      dueDays: Number(doc.account.dueDays) || Number(doc.settings.defaults.dueDays) || 0,
      nextNumber: doc.meta.own ? nextNumber(seriesFor(doc.kind, doc.profile, doc.settings), Number(doc.date.slice(0, 4)), doc.settings).number : "",
      // 2.4.3 (keşif B7): kesimi kesin reddedecek sorunlar (writeIssued'ın e-Belge denetiminin aynısı) — form, numaralı onay penceresini açmadan söyler.
      blockers: [...issueBlockers(doc), ...numbering.problems],
      // UX15: formda gösterilecek çakışmalar (blockers'ın içinde de) ve numaranın kayıtta verilmeyeceği durum (O1: seride daha eski bekleyen).
      numbering: numbering.problems,
      orderHold: numbering.orderHold,
      // MM1: iade formunun e-Belge referansı alanı (asıl numara 16 karakter değilse gerekli; öneri sunucuda da aynı kuralla).
      ...(doc.meta.return && doc.meta.own && doc.original ? { returnRef: { needed: doc.profile !== "KAGIT" && String(doc.original.number || "").trim().length !== 16, original: doc.original.number || "", suggested: returnRefSuggestion(doc.original.number), value: doc.returnRef || "" } } : {}),
      // Posta kutusu seçilmemiş e-Fatura alıcısı: "Kaydet ve Gönder" / düz Kaydet numara harcamadan durur (Kaydet, Sonra Gönder serbest).
      aliasBlock: aliasMissing(doc) ? aliasBlockText() : "",
    });
  });
  // SMM "Netten Brüte" (2.4.4 madde 26): istenen Net Ücretten (brüt − stopaj, KDV hariç; makbuzun tamamı) ilk kalemin birim fiyatı. Gövde formun
  // ön hesap gövdesidir (calc ile aynı) + net. Belge kaydın KENDİ yolundan çözülür (documentInput → computeInvoice): stopaj oranı kayıtta hangisi
  // uygulanacaksa o — kutu boşsa alıcıya göre (şirket alıcıda ayardaki oran, gerçek kişide 0; GVK md. 94), yazılmışsa yazılan —; KDV dahil fiyat,
  // iskontolar ve öbür kalemler de hesaba girer. Önceden istemci kutu boşken her alıcıda ayardaki oranı (%20) gönderiyor, KDV dahil fiyatı ve
  // iskontoyu bilmiyordu: gerçek kişi alıcıda brüt %25 fazla, "Fiyatlar KDV Dahil"de matrah KDV kadar eksik yazılıyordu.
  router.post("/api/workspace/invoices/gross-from-net", async ({ req, res }) => {
    requireView(req);
    const body = await readJson(req, { limit: 2_000_000 });
    const target = numberOf(body.net, "Net ücret", "net", { min: 0, max: 1e12 });
    if (!(target > 0)) fail400("Net ücreti sıfırdan büyük bir tutar olarak yazın.", "net");
    const lines = Array.isArray(body.lines) && body.lines.length ? body.lines : [{}];
    const first = { ...(lines[0] && typeof lines[0] === "object" ? lines[0] : {}), qty: 1, unitPrice: roundMoney(target) };
    if (!text(first.name) && !text(first.itemId)) first.name = "Serbest meslek ücreti";
    const doc = documentInput({ ...body, lines: [first, ...lines.slice(1)] }, { mode: "draft" });
    if (doc.kind !== "smm") fail400("Netten Brüte yalnız serbest meslek makbuzunda kullanılır.", "kind");
    let found;
    try {
      found = priceForNetFee(doc.lines, 0, cents(target), { pricesIncludeVat: doc.pricesIncludeVat, discountRate: doc.discountRate, stoppageRate: doc.stoppageRate });
    } catch (error) {
      if (error instanceof InvoiceInputError) fail400(error.message, error.field);
      throw error;
    }
    if (!found) fail400("Öbür kalemlerin net ücreti yazdığınız tutarı aşıyor; tutarı büyütün ya da öbür kalemleri çıkarın.", "net");
    const t = found.totals;
    ok(res, { unitPrice: found.unitPrice, gross: c2(t.net), stoppageRate: doc.stoppageRate, stoppage: c2(t.stoppage), net: c2(t.net - t.stoppage), vat: c2(t.vat), withheld: c2(t.withheld), payable: c2(t.payable) });
  });
  router.post("/api/workspace/invoices", async ({ req, res }) => {
    const user = requireManage(req);
    const body = await readJson(req, { limit: 2_000_000 });
    // v2.0.22 (madde 5): istek kimliği — aynı formun ikinci gönderimi (yanıt gecikince yeniden Kaydet, ağ tekrarı) ikinci
    // belge açmaz; ilk belge döner. Denetim ile kayıt arasında bekleme (await) yoktur: aynı anda gelen iki istekten biri
    // kaydeder, öbürü onun sonucunu görür. Taslak ve kayıt AYNI işlemdir (bir form = bir belge): "Taslak Olarak Kaydet"in
    // yanıtı kaybolup ardından "Kaydet"e basılırsa ikinci belge açılmaz, taslak söylenir. İlk belge sonradan silindiyse
    // yineleme yeni belge açmaz; nedeni söylenir.
    const requestKey = requests.key(user, "invoice.create", req.headers["x-hof-request"] || body.requestId);
    const hash = requestKey ? bodyHash(body) : "";
    const gone = () => new HttpError(409, "Bu formla kaydedilen belge sonradan silindi; yeniden kaydetmek için yeni bir fatura başlatın.", { code: "request-id-gone" });
    const prior = requests.lookup(requestKey, hash, refId => {
      const row = store.get("SELECT number, kind, status FROM invoices WHERE id = ?", refId);
      if (!row) throw gone();
      if (row.status === "draft") return "Bu form taslak olarak zaten kaydedildi; ikinci belge açılmadı. Taslağı Taslaklar sekmesinden açıp kaydedin.";
      return `Bu ${label(row).toLocaleLowerCase("tr-TR")} zaten kaydedildi${row.number ? ` (${row.number})` : ""}; sonradan yapılan değişiklik yeni belge açmaz. Kayıtlı belgeyi açıp Düzenle'yi kullanın ya da yeni bir fatura başlatın.`;
    });
    if (prior) {
      if (!store.get("SELECT 1 AS found FROM invoices WHERE id = ?", prior.refId)) throw gone();
      return ok(res, { ...detail(prior.refId, user, { payHint: true }), replayed: true });
    }
    // Kimlik belgeyle AYNI işlemde yazılır (v2.1.0): biri geri alınırsa (kapı sapması, kimlik yazılamadı) ikisi birden.
    if (body.status === "draft") {
      const doc = documentInput(body, { mode: "draft" });
      doc.paymentDraft = draftPayment(body, doc);
      const id = store.tx(() => {
        const written = writeDraft(user, doc, { orderOk: body.orderForce === true });
        requests.remember(requestKey, hash, written);
        return written;
      });
      return ok(res, detail(id, user));
    }
    const doc = documentInput(body, { mode: "issue" });
    assertAliasBeforeNumber(doc, body);
    await assertArchiveBuyerBeforeNumber(user, doc, body);
    const loginHold = await sendLoginBlock(doc, body);
    const payment = paymentInput(body, doc, user);
    const result = store.tx(() => {
      const written = writeIssued(user, doc, payment, { force: forceOf(body), defer: body.eSend === "later" || Boolean(loginHold) });
      requests.remember(requestKey, hash, written.id);
      return written;
    });
    const autoSend = loginHold ? loginHoldResult(loginHold) : result.orderHeld ? orderHeldResult(result.orderHeld) : await sendChoice(user, result.id, body.eSend);
    ok(res, { ...detail(result.id, user, { payHint: true }), ...(autoSend ? { autoSend } : {}) });
  });
  router.put("/api/workspace/invoices/:id", async ({ req, res, params }) => {
    const user = requireManage(req);
    const existing = invoiceRow(params.id);
    if (existing.status !== "draft") throw new HttpError(409, "Yalnız taslak fatura düzeltilir; kesilmiş fatura iptal edilir ya da iade faturası kesilir.", { code: "invoice-not-draft" });
    const body = await readJson(req, { limit: 2_000_000 });
    assertInvoiceVersion(body, existing.id);
    const doc = documentInput(body, { mode: "draft", existing });
    doc.paymentDraft = draftPayment(body, doc, existing);
    writeDraft(user, doc, { id: existing.id, orderOk: body.orderForce === true });
    ok(res, detail(existing.id, user));
  });
  // Taslağı kes: gövdedeki alanlar taslağın üstüne yazılır (Düzenle ve Kes); toplu kesmede yalnız zorlama ve e-Belge seçimi gelir.
  // access (isteğe bağlı; Seçilenleri Kaydet): aynı istekteki taslakların ortak erişim sonucu. Giriş reddedildi ya da EDM'ye ulaşılamadıysa
  // öbür taslaklar için entegratöre YENİDEN gidilmez (dar kontrol 2.4.3: EDM hesabı ardışık hatalı girişte kilitlenebilir).
  async function issueDraft(user, id, body, access = null, { payHint = false } = {}) {
    const existing = invoiceRow(id);
    if (existing.status !== "draft") throw new HttpError(409, "Bu fatura zaten kaydedilmiş.", { code: "invoice-not-draft" });
    assertInvoiceVersion(body, existing.id);
    const links = orderLinks.linksOf(existing.id);
    const lines = linesOf(existing.id).map(line => ({ ...(links.has(line.id) ? { orderLineId: links.get(line.id) } : {}), itemId: line.itemId, name: line.name, code: line.code, description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate, withholdingCode: line.withholdingCode, exemptionCode: line.exemptionCode, expenseCode: savedExpense(line), originLineId: line.originLineId }));
    const merged = { kind: existing.kind, scenario: existing.scenario, accountId: existing.accountId, originalId: existing.originalId, lines, payment: parseJson(existing.paymentJson, {}), ...body };
    const doc = documentInput(merged, { mode: "issue", existing });
    assertAliasBeforeNumber(doc, body);
    const known = access?.hold && sendWouldContact(doc, body) ? access.hold : "";
    if (!known) await assertArchiveBuyerBeforeNumber(user, doc, body);
    const loginHold = known || (await sendLoginBlock(doc, body));
    if (loginHold && access) access.hold = loginHold;
    const payment = paymentInput(merged, doc, user);
    assertInvoiceVersion(body, existing.id); // yukarıda EDM beklenmiş olabilir
    const written = writeIssued(user, doc, payment, { id: existing.id, force: forceOf(body), defer: body.eSend === "later" || Boolean(loginHold) });
    const autoSend = loginHold ? loginHoldResult(loginHold) : written.orderHeld ? orderHeldResult(written.orderHeld) : await sendChoice(user, existing.id, body.eSend);
    return { ...detail(existing.id, user, { payHint }), ...(autoSend ? { autoSend } : {}) };
  }
  // Portaldaki taslak (İz 7.3) EDM portalından gönderilmiş olabilir (bitiş turu, eleştirmen E2: taslak portaldan 1.200 TL gönderildi, programda
  // 6.000 TL'ye düzenlendi — defter ile yasal belge ayrıştı). Taslaktaki belge düzenlenmeden / iptal edilmeden önce EDM'ye sorulur: artık taslak
  // değilse durum güncellenir ve işlem reddedilir; portaldan silinmişse (EDM'de yok) belge e-Belge durumundan çıkar. EDM'ye ulaşılamazsa reddedilir.
  async function confirmDraft(user, id) {
    const row = invoiceRow(id);
    if (!edocEnabled || row.eStatus !== "draft") return;
    const doc = detail(row.id, user);
    let remote;
    try {
      remote = await integrator().status({ invoice: doc });
    } catch (error) {
      if (!remoteMissing(error, row.profile)) throw error;
      clearE(user, row.id, "Taslak EDM portalında bulunamadı (portaldan silinmiş); belge e-Belge olarak yeniden gönderilebilir.", { keepVersion: true });
      return;
    }
    if (remote.status === "draft") return;
    setE(user, row.id, { status: remote.status, message: remote.message }, "invoice.e.status", { raw: remote.raw || "" });
    throw new HttpError(409, `Taslak EDM'de artık taslak değil (portaldan gönderilmiş olabilir; durum: ${E_STATES[remote.status] || remote.status}). Durum güncellendi; belge bu hâliyle değiştirilmez.`, { code: "einvoice-draft-gone" });
  }
  router.post("/api/workspace/invoices/:id/edit", async ({ req, res, params }) => {
    const user = requireManage(req);
    const body = await readJson(req, { limit: 2_000_000 });
    const release = holdInvoice(params.id, "editing");
    let result;
    try {
      assertInvoiceVersion(body, params.id);
      await confirmDraft(user, params.id);
      assertInvoiceVersion(body, params.id); // EDM beklenirken faturanın çeki kendi kartından değişmiş olabilir
      result = editInvoice(user, params.id, body);
    } finally {
      release();
    }
    ok(res, detail(result.id, user, { payHint: true }));
  });
  router.post("/api/workspace/invoices/:id/issue", async ({ req, res, params }) => {
    const user = requireManage(req);
    const body = await readJson(req, { limit: 2_000_000 });
    ok(res, await issueDraft(user, params.id, body, null, { payHint: true }));
  });
  // Toplu işlemler (v2.0.15, QA A6): seçilen taslaklar tarih sırasıyla kesilir, seçilen belgeler iptal edilir. Her belge
  // kendi işleminde (biri düşerse diğerleri etkilenmez); sonuç belge belge döner. Bir istekte en çok 200 belge (ekran fazlasını parça parça gönderir); fazlası sessizce atılmaz.
  const BULK_MAX = 200;
  const bulkIds = body => {
    const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(value => text(value)).filter(Boolean))];
    if (ids.length > BULK_MAX) throw new HttpError(400, `Bir istekte en çok ${BULK_MAX} belge işlenir; ${ids.length.toLocaleString("tr-TR")} belge gönderildi. Hiçbir belgeye dokunulmadı. Ne yapmalı: ekranı yenileyip yeniden deneyin; olmazsa en çok ${BULK_MAX} belge seçin.`, { code: "bulk-too-many", field: "ids" });
    return ids;
  };
  // Parçalı gönderimde seçimin tamamı (silme kaydındaki "N belge seçilmişti"); anlamsız büyük değer okunmaz.
  const bulkSelected = (body, ids) => (Number.isInteger(body.selected) && body.selected > ids.length && body.selected <= 100_000 ? body.selected : ids.length);
  // POS İşlemi seçimi (plan §3.8 Fatura): "refunded" = Müşteriye İade Edildi (varsayılan), "entry-error" = Kayıt Hatası (POS işlemi hiç olmadı).
  const posOutcomeOf = body => (text(body?.posOutcome) === "entry-error" ? "entry-error" : "refunded");
  // Hakem K5: banka hesabının eksi bakiye reddi Kasa'nınkiyle aynı kodu (cash-negative) taşır; accountId istemcinin sorusunu ayırır.
  // 2.5.7 K1: beklenmeyen program hatasında ham (İngilizce) ileti yazılmaz; tek belgedeki yanıtla aynı cümle (ayrıntı Hata Kaydı'nda).
  const bulkMessage = error => (error?.status ? error.message : storageFailure(error)?.message || "Sunucu işlemi tamamlayamadı.");
  const bulkError = error => ({ ok: false, message: bulkMessage(error), code: error?.extra?.code || (error?.status ? "" : storageFailure(error)?.code || ""), status: error?.status || 500, ...(error?.extra?.accountId ? { accountId: error.extra.accountId } : {}) });
  router.post("/api/workspace/invoices/bulk-issue", async ({ req, res }) => {
    const user = requireManage(req);
    const body = await readJson(req);
    const ids = bulkIds(body);
    if (!ids.length) fail400("Kaydedilecek taslak seçilmedi.", "ids");
    const rows = ids.map(id => {
      try {
        return invoiceRow(id);
      } catch (error) {
        return { id, missing: error };
      }
    });
    // Tarih sırası: eski tarihli taslak önce kesilir (seri kronolojisi; aynı günde kayıt sırası).
    rows.sort((a, b) => `${a.issueDate || ""} ${a.issueTime || ""} ${a.createdAt || ""}`.localeCompare(`${b.issueDate || ""} ${b.issueTime || ""} ${b.createdAt || ""}`));
    // 2.4.3 (keşif B3): seçim gelmezse Entegratör Ayarları'ndaki "Toplu kaydedilen faturalar entegratöre hemen gönderilsin" uygulanır — kapalıyken
    // belge "Kes, Sonra Gönder" gibi numarasız Gönderilecekler'de bekler (önceden numara alıp gönderilmeden, hiçbir listede görünmeden kalıyordu).
    const autoSend = edocEnabled && settings().integrator?.autoSend === true;
    const options = { force: body.force === true, cashForce: body.cashForce === true, eSend: body.eSend === "later" ? "later" : body.eSend === "now" ? "now" : edocEnabled && !autoSend ? "later" : "" };
    const results = [];
    const access = {};
    for (const row of rows) {
      if (row.missing) {
        results.push({ id: row.id, ...bulkError(row.missing) });
        continue;
      }
      try {
        const doc = await issueDraft(user, row.id, options, access);
        results.push({ id: row.id, ok: true, number: doc.number, displayNo: doc.displayNo, accountName: doc.accountName, payable: doc.payableTotal, ...(doc.autoSend ? { autoSend: doc.autoSend } : {}) });
      } catch (error) {
        errorLog?.record(error, { user, method: "POST", route: "/api/workspace/invoices/bulk-issue", entity: row.id });
        results.push({ id: row.id, accountName: row.accountName, ...bulkError(error) });
      }
      // 2.3.0 (İz 3.4; plan A7 "kesim sürerken başka kullanıcının tekil tahsilatı beklemez"): her belge kendi bank.post işleminde (store.tx) kesilir;
      // belgeler arasında olay döngüsüne dönülür ki başka isteğin (tekil tahsilat, liste) yanıtı 200 belgenin sonunu beklemesin. e-Belge kapalıyken
      // issueDraft'ın await'i gerçek G/Ç'ye inmez, döngü tek parça koşardı.
      await new Promise(resolve => setImmediate(resolve));
    }
    // Erişim sonucu tek ileti (her taslağa ayrı ayrı yazılmaz; ekran bir kez gösterir).
    ok(res, { results, issued: results.filter(item => item.ok).length, failed: results.filter(item => !item.ok).length, ...(access.hold ? { notice: loginHoldResult(access.hold).message.replace("belge numarasız Gönderilecekler'e eklendi", "belgeler numarasız Gönderilecekler'e eklendi").replace("Belge numara verilmeden Gönderilecekler'e eklendi", "Belgeler numara verilmeden Gönderilecekler'e eklendi") } : {}) });
  });
  router.post("/api/workspace/invoices/bulk-cancel", async ({ req, res }) => {
    const user = requireManage(req);
    const body = await readJson(req);
    const ids = bulkIds(body);
    if (!ids.length) fail400("İptal edilecek belge seçilmedi.", "ids");
    // Yargıç K3: gövdedeki negativeOk / cashForce (Uyar'daki hesap için "Yine de İptal Et"; hakem K5 negativeConfirmed) toplu silmedeki gibi işlenir; Engelle hiçbir koşulda delinmez.
    // 2.3.0 (İz 3.2, plan §3.8 Fatura / §4.6): toplu iptalde de POS İşlemi seçimi (posOutcome) belge belge uygulanır; önceden toplu yol seçimi
    // taşımıyordu — "Kayıt Hatası" seçilse de İptal İadesi yapılıyordu.
    const options = { reason: text(body.reason), force: body.force === true, cashForce: body.cashForce === true, negativeOk: typeof body.negativeOk === "boolean" ? body.negativeOk : undefined, confirmExternal: body.confirmExternal === true, localOnly: body.localOnly === true, confirmLocal: body.confirmLocal === true, posOutcome: posOutcomeOf(body) };
    const results = [];
    const actor = batchUser(user, bulkSelected(body, ids), body.batch, { store, now: clock, types: ["invoice.cancelled"] });
    // Yeni tarihli belge önce iptal edilir (iade faturası asıl faturadan önce; aynı seçimde ikisi de varsa sıra tutar).
    const rows = ids.map(id => {
      try {
        return invoiceRow(id);
      } catch (error) {
        return { id, missing: error };
      }
    });
    rows.sort((a, b) => `${b.issueDate || ""} ${b.createdAt || ""}`.localeCompare(`${a.issueDate || ""} ${a.createdAt || ""}`));
    for (const row of rows) {
      if (row.missing) {
        results.push({ id: row.id, ...bulkError(row.missing) });
        continue;
      }
      try {
        const doc = await cancelInvoice(actor, row.id, options);
        results.push({ id: row.id, ok: true, number: doc.number, displayNo: doc.displayNo, accountName: doc.accountName, ...(doc.notices?.length ? { notices: doc.notices } : {}) });
      } catch (error) {
        errorLog?.record(error, { user, method: "POST", route: "/api/workspace/invoices/bulk-cancel", entity: row.id });
        results.push({ id: row.id, number: row.number, accountName: row.accountName, ...bulkError(error) });
      }
    }
    ok(res, { results, batch: batchOf(actor), cancelled: results.filter(item => item.ok).length, failed: results.filter(item => !item.ok).length });
  });
  // ---------- Silme (v2.0.17, müşteri: "tümünü seçip komple sil; kartta Sil") ----------
  // Taslak: deftere girmemişti, doğrudan Silinenler'e. Kaydedilmiş: önce iptal (bütün etkiler tek işlemde geri alınır:
  // stok, cari, Kasa, taksit, çek/senet; mutabakat kapısı), sonra Silinenler'e. İptal edilmiş: Silinenler'e. Belge
  // satırlarıyla ve (2.5.8, S-258-31 = A) etkileriyle birlikte Silinenler'de saklanır; geri yüklenirse hiç silinmemiş gibi döner. Numara (2.4.4 E6): kâğıt / fiş / iç
  // seride verilmiş numara belge silinse de kullanılmış sayılır (paperSeriesSet → reserveNumber; seride boşluk kalır, geri yüklenen belge kendi
  // numarasıyla döner). e-Belge serisinde (EDM'ye hiç ulaşmamış numara) silinen belge serinin son numarasıysa sayaç geri gelir (MAX(seq)).
  function deleteBlock(row, activeReturns = 0, plan = null) {
    if (row.status === "draft") return "";
    const lock = period?.lockedUntil?.();
    if (lock && row.issueDate <= lock) return `Belge ${dayText(row.issueDate)} tarihli; ${dayText(lock)} ve öncesi kilitli dönem. ${period.oturum ? "Silmek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın." : "Silmek için dönem kilidi açılmalı."}`;
    // Dar kontrol turu 3 (B2): numarası entegratörde kullanılmış (ya da kullanılmış olabilecek) iptal belgesi silinirse seri MAX(seq) ile geri gelir
    // ve aynı e-Belge numarası yeni belgeye verilir (EDM'de ilk belge durur). Entegratör izi olan iptal belgesi "İptal Edildi" olarak kalır.
    // Kontrol turu 4: kural iptal edilmemiş belgede de geçerli — "İşleniyor", "Reddedildi", "Hata" durumundaki kaydedilmiş belge doğrudan Sil ile
    // (arkada onaysız iptal) silinip numarası yeniden veriliyordu.
    const traced = Boolean(row.number) && (Boolean(row.eAdapter) || E_TRACKED.has(row.eStatus));
    if (row.status === "cancelled") {
      if (traced) return "Bu belgenin numarası entegratörde (EDM) kullanıldı; e-Belge numarası yeniden verilemeyeceği için belge silinmez, “İptal Edildi” olarak kalır.";
      // 2.5.5 S-255-3 = A: iptali deftere yazılmış belge kalır (silinse asıl madde de ters kaydı da düşerdi). Sütun INVOICE_SQL'de yok: aynı metin göç görmemiş arşivde de koşulur.
      const cancelDate = store.get("SELECT cancel_date AS day FROM invoices WHERE id = ?", row.id)?.day;
      return cancelDate ? `Bu belgenin iptali Ana Defter'e yazıldı (ters kayıt ${dayText(cancelDate)}); belge silinmez, “İptal Edildi” olarak kalır. Faturalar › İptal Edilenler sekmesinde durur.` : "";
    }
    const fee = bankFeeOf(row.id);
    if (fee) return bankFeeText(fee);
    if (activeReturns) return `Bu faturanın ${activeReturns} iade faturası var; önce iade faturalarını silin ya da iptal edin.`;
    if (["sent", "accepted"].includes(row.eStatus)) return `Bu belge e-Belge olarak ${(E_STATES[row.eStatus] || "gönderildi").toLocaleLowerCase("tr-TR")}; silinmez. Önce entegratör tarafında iptal edin.`;
    if (uncertainSend(row)) return UNCERTAIN_TEXT;
    if (row.eStatus === "draft") return "Bu belge EDM portalına taslak olarak yüklendi; silinmez. Önce İptal edin (e-Arşiv taslağı EDM'de de iptal edilir; e-Fatura taslağını EDM portalından silin).";
    if (traced) return `Bu belge entegratöre (EDM) iletildi (durum: ${E_STATES[row.eStatus] || row.eStatus}); numarası kullanıldı, silinmez. Gerekirse İptal edin: belge “İptal Edildi” olarak kalır.`;
    // 2.5.5 S-255-3 = A: KDV'si mahsup edilmiş ayın belgesi silinmez (silinse ayın 391 / 191'i açık kalırdı).
    const vatMonth = vatMonthOf(row);
    if (vatOffsetActive(vatMonth)) {
      const why = Number(row.tryVat) ? `Bu belge ${periodLabel(vatMonth)} KDV'sine girdi ve o ayın KDV mahsubu yapıldı` : `Bu belgenin ayı olan ${periodLabel(vatMonth).slice(0, -4)}${yearOf(vatMonth.slice(0, 4))} KDV mahsubu yapıldı`;
      // Geçen yılın belgesinde İptal Et 31 Aralık'a yazar, Aralık mahsup edildiyse kendisi de durur: yol burada da aynı yazılır.
      const day = cancelDayOf(row);
      const months = closedVatMonths(row, day);
      if (months.length) return `${why}; silinmez. ${cancelYearWay(row, day, months)}`;
      return `${why}; silinmez. İptal Et'i kullanın: belge “İptal Edildi” olarak kalır, ters kayıt ${day < today() ? `${dayText(day)} tarihiyle` : "iptal gününe"} yazılır.`;
    }
    const planId = plan?.id || row.planId;
    if (planId && store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", planId).n) return row.kind === "smm" ? "Makbuzun taksit kartında tahsilat var; silinmez. Önce tahsilatları silin." : "Faturanın taksit kartında tahsilat var; silinmez. İptal Et ile iptal edin (tahsilat carinin avansı olur), tahsilatları silin ya da iade faturası kaydedin.";
    return "";
  }
  const partyNameOf = row => parseJson(row.partyJson, {}).name || row.accountName || "";
  function deleteInvoice(user, id, { reason = "", force = {}, posOutcome = "refunded" } = {}) {
    const row = bank.post({ user, module: "invoice", op: "delete", prev: { invoiceId: id }, posOutcome: posOutcome === "entry-error" ? "entry-error" : "refunded", write: () => {
      let invoice = invoiceRow(id);
      assertNotBusy(invoice.id);
      const activeReturns = store.get("SELECT COUNT(*) AS n FROM invoices WHERE original_id = ? AND status = 'issued'", invoice.id).n;
      const block = deleteBlock(invoice, activeReturns);
      if (block) throw new HttpError(409, block, { code: "invoice-locked" });
      const inbox = store.get("SELECT id, state FROM einvoice_inbox WHERE invoice_id = ?", invoice.id) || null;
      const repeats = store.all("SELECT id FROM invoice_repeats WHERE template_id = ? AND active = 1", invoice.id).map(row => row.id);
      let effects = null;
      if (invoice.status === "issued") {
        const effectsOf = effectsLog.watch(invoice);
        const rooms = offsetRooms(invoice);
        // Etkiler iptaldeki gibi geri alınır (çeki işlem görmüş, taksitinden tahsilat alınmış belge burada 409 verir).
        cancel(user, invoice.id, { reason: reason || "Silindi", force, posOutcome, paidCard: "reject", silent: true });
        effects = effectsOf();
        for (const item of effects?.rows || []) if (item.table === "invoice_offsets" && item.before) item.rooms = rooms;
        invoice = invoiceRow(id);
      }
      const raw = store.get("SELECT * FROM invoices WHERE id = ?", invoice.id);
      // 2.4.4 E6: kâğıt / fiş / iç seride verilmiş numara silmeyle boşa çıkmaz — aynı işlemde taban (FLOOR_KEY) yükselir; sıradaki belge onu almaz,
      // Silinenler'den geri yüklenen belge kendi numarasıyla döner (önceden MAX(seq) geri geliyor, numara yeni belgeye veriliyordu: iki belgede aynı numara).
      if (Number(raw.seq) > 0 && raw.number && paperSeriesSet(settings()).has(raw.series)) reserveNumber(raw.series, Number(raw.year), Number(raw.seq), raw.number, raw.issue_date, { deleted: true });
      const lines = store.all("SELECT * FROM invoice_lines WHERE invoice_id = ? ORDER BY seq", invoice.id);
      const cardPrices = (stock()?.invoiceStock?.pricesOf(invoice.id) || []).map(row => ({ ...row, at: raw.issued_at }));
      trash?.add({
        kind: "invoice",
        ref: invoice.id,
        title: `${INVOICE_KINDS[invoice.kind]?.label || "Fatura"} ${displayNo(invoice) || ""}`.trim(),
        detail: [parseJson(invoice.partyJson, {}).name || invoice.accountName, tl(invoice.tryPayable), dayText(invoice.issueDate)].filter(Boolean).join(" · "),
        payload: { invoice: raw, lines, wasStatus: invoice.status, reason: limited(reason, 300, "Silme nedeni"), inbox, repeats, ...(effects ? { effects } : {}) },
        user,
      });
      store.run("DELETE FROM invoice_lines WHERE invoice_id = ?", invoice.id);
      store.run("DELETE FROM invoices WHERE id = ?", invoice.id);
      // Gelen e-Faturadan açılan belge silinirse kutudaki belge yeniden "Yeni" olur (tekrar alınabilir).
      store.run("UPDATE einvoice_inbox SET state = 'new', invoice_id = '', updated_at = ? WHERE invoice_id = ?", now(), invoice.id);
      store.run("UPDATE invoice_repeats SET active = 0, updated_at = ? WHERE template_id = ? AND active = 1", now(), invoice.id);
      audit(user, invoice.status === "draft" ? "invoice.draft.deleted" : "invoice.deleted", invoice.id, { number: invoice.number, kind: invoice.kind, accountId: invoice.accountId, accountName: partyNameOf(invoice), payable: invoice.tryPayable, date: invoice.issueDate, wasStatus: invoice.status, reason, ...(cardPrices.length ? { stockPrices: { fallen: cardPrices } } : {}) });
      return invoice;
    } });
    publish(user, { kind: "invoices", invoiceId: row.id, accountId: row.accountId });
    return row;
  }
  // Silinenler'den geri yükleme: belge satırlarıyla ve bütün etkileriyle geri gelir (2.5.8). 2.4.4 E6: belge KENDİ numarasıyla döner; iki belge aynı numarayı taşımaz. Numara bu arada başka belgeye verildiyse
  // (eski sürümde silinmiş belge, 2.4.3; ya da e-Belge serisinde EDM'ye ulaşmamış son numara) geri yükleme REDDEDİLİR, belge Silinenler'de kalır.
  // Önceden sıra numarası düşürülüp numara metni kalıyordu: listede iki belge aynı numarayla görünüyordu (eleştirmen 31d E6).
  // Numaranın sahibi: (1) seride o sırada duran belge; (2) numarası Kâğıt Fatura No'ya taşınmış belge (bırakılıp e-Belge olarak gönderilen);
  // (3) numarası yalnız işlem geçmişinde kalan taşınmış belge (bırakmada "invoice.withdrawn" numarası, gönderimde "invoice.numbered" paperNumber) —
  // v32 taramasının (lib/migrations.mjs scanPaperFloors) kaynaklarıyla aynı.
  function numberHolder(row) {
    if (!(Number(row.seq) > 0) || !row.number) return null;
    const pick = "SELECT id, number, issue_date AS issueDate, account_id AS accountId, party_json AS partyJson FROM invoices";
    return (
      store.get(`${pick} WHERE series = ? AND year = ? AND seq = ? AND id <> ? LIMIT 1`, row.series, row.year, row.seq, row.id) ||
      store.get(`${pick} WHERE paper_no = ? AND id <> ? LIMIT 1`, row.number, row.id) ||
      store.get(
        `${pick} WHERE id = (SELECT a.entity_id FROM audit_events a JOIN invoices i ON i.id = a.entity_id WHERE a.entity_id <> ? AND i.number <> ?
           AND ((a.type = 'invoice.withdrawn' AND json_extract(a.payload_json, '$.number') = ?) OR (a.type = 'invoice.numbered' AND json_extract(a.payload_json, '$.paperNumber') = ?)) LIMIT 1)`,
        row.id,
        row.number,
        row.number,
        row.number,
      ) ||
      null
    );
  }
  // r31e N1 (karar 23.10.2026): silinen belgenin tarihi sırayı bağlamadığı için (lastIssued) silindikten sonra seriye daha eski tarihli belge girmiş
  // olabilir; geri yüklenen belge KENDİ numarasıyla döner, sırayı bozacaksa reddedilir. Bozulma: geri dönen belgeden BÜYÜK numaralı bir belge daha ESKİ
  // tarihli ya da KÜÇÜK numaralı bir belge daha YENİ tarihli (seride duran — iptal edilmiş dahil — ya da seriden ayrılmış ama belgesi duran numara; aynı
  // gün serbest). Yalnız programın e-Belge DIŞI serileri (paperSeriesSet: Fiş ve Kâğıt Belge, Serbest Meslek Makbuzu, İç İade); e-Belge serilerinin
  // kuralı değişmez. En yakın komşu değil, sırayı bozan HER belge aranır (eski veride seri kendi içinde sırasız olabilir).
  function restoreOrderProblem(row) {
    if (!(Number(row.seq) > 0) || !row.number || !row.issue_date || !paperSeriesSet(settings()).has(row.series)) return null;
    const pick = "SELECT seq, number, issue_date AS issueDate FROM invoices WHERE series = ? AND year = ? AND seq > 0";
    const later = store.get(`${pick} AND seq > ? AND issue_date < ? ORDER BY seq LIMIT 1`, row.series, row.year, row.seq, row.issue_date);
    const earlier = store.get(`${pick} AND seq < ? AND issue_date > ? ORDER BY seq DESC LIMIT 1`, row.series, row.year, row.seq, row.issue_date);
    const kept = keptOf(floorOf(row.series, Number(row.year)));
    const keptBreaks = kept && ((kept.seq > Number(row.seq) && kept.issueDate < row.issue_date) || (kept.seq < Number(row.seq) && kept.issueDate > row.issue_date));
    const other = later || earlier || (keptBreaks ? { ...kept, reserved: true } : null);
    if (!other) return null;
    const side = Number(other.seq) > Number(row.seq) ? "sonraki numara, daha eski tarih" : "önceki numara, daha yeni tarih";
    return { other, text: `${INVOICE_KINDS[row.kind]?.label || "Belge"} ${row.number} (${dayText(row.issue_date)}) geri yüklenmez: geri yüklenirse numara ve tarih sırası bozulur — ${issuedText(other)} ${dayText(other.issueDate)} tarihli (${side}). Belge Silinenler'de kalır.` };
  }
  // S-258-31 = A — geri yüklemeyi durduran nedenler. Hiçbir şey yazılmadan ÖNCE denetlenir; her cümle ne olduğunu, nedenini ve ne yapılacağını söyler.
  const cardNames = (user, ids) => {
    const names = seesPlans(user) ? store.all("SELECT name FROM plans WHERE id IN (SELECT value FROM json_each(?)) ORDER BY name", JSON.stringify(ids)).map(row => `“${row.name}”`) : [];
    return names.length ? `${names.join(", ")} taksit ${names.length > 1 ? "kartları" : "kartı"}` : "carinin taksit kartı";
  };
  function restoreBlock(user, row, lines, effects, label, deletedAt) {
    const name = `${label} ${row.number || ""}`.trim();
    const refuse = (why, todo, code) => new HttpError(409, `${name} geri yüklenmez: ${why} ${todo}`, { code });
    const month = vatMonthOf({ kind: row.kind, vatPeriod: row.vat_period, issueDate: row.issue_date });
    if (vatOffsetActive(month)) {
      const months = store.all("SELECT DISTINCT month FROM vat_offsets WHERE status = 'active' AND month >= ? ORDER BY month DESC", month).map(item => item.month);
      throw refuse(`${periodLabel(month)} KDV mahsubu bu arada yapıldı.`, `Raporlar › KDV Özeti'nde önce ${months.length > 1 ? `en yeniden başlayarak ${monthNames(months)} mahsuplarını` : "o ayın mahsubunu"} geri alın, sonra faturayı geri yükleyin.`, "invoice-restore-vat");
    }
    // Numarasını programın vermediği belge (alış, müşterinin iade faturası): aynı numara bu arada aynı cariye yeniden girilmiş olabilir.
    if (row.number && !(Number(row.seq) > 0)) {
      const twin = duplicateProblem({ number: row.number, kind: row.kind, account: { id: row.account_id }, meta: INVOICE_KINDS[row.kind] }, row.id);
      if (twin) throw refuse(twin, "Yanlış olanı Faturalar'dan silin ya da iptal edin, sonra yeniden deneyin.", "invoice-duplicate");
    }
    const moves = effects.rows.filter(item => item.table === "stock_moves" && item.before);
    const gone = [...new Set([...moves.map(item => item.before.item_id), ...lines.map(line => line.item_id)].filter(Boolean))]
      .map(itemId => store.get("SELECT name, deleted_at AS gone FROM stock_items WHERE id = ?", itemId) || { name: lines.find(line => line.item_id === itemId)?.name || "", gone: true })
      .filter(item => item.gone);
    if (gone.length) throw refuse(`${gone.map(item => `“${item.name}”`).join(", ")} ${gone.length > 1 ? "ürünleri" : "ürünü"} silinmiş.`, "Önce ürünü geri yükleyin.", "invoice-restore-item");
    if (INVOICE_KINDS[row.kind]?.return) restoreReturnBlock(row, lines, refuse, deletedAt);
    for (const item of effects.rows.filter(entry => entry.table === "cheques")) {
      const why = cheques()?.invoiceCheques?.restoreBlock?.(item.id, { own: item.set?.deleted_at !== undefined });
      if (why) throw refuse(why, "", "invoice-restore-cheque");
    }
    // S160 = A: bağı geri kurulacak tahsilat kilitli dönemdeyse defter sessizce değişmez.
    const lock = period?.lockedUntil?.() || "";
    const bonded = lock ? effects.rows.filter(item => item.set?.invoice_id?.[0] === row.id && ["account_entries", "cheque_events"].includes(item.table)).map(item => store.get(`SELECT date FROM ${item.table} WHERE id = ? AND invoice_id = ''`, item.id)?.date || "").filter(day => day && day <= lock).sort()[0] : "";
    if (bonded) period.assertBondOpen(bonded, "Bu faturanın geri yüklenmesi", "yeniden kurar");
  }
  function restoreReturnBlock(row, lines, refuse, deletedAt) {
    // Devirden önce yazılmış iade, silinmişken Devri Yenile yapıldıysa geçen yılın dosyasında iptal edilmiştir (routes/devir.mjs cancelLateReturns): geri gelirse iki yıl ayrışırdı.
    const renewed = store.get(`SELECT json_extract(d.payload_json, '$.year') AS year FROM audit_events d JOIN audit_events y ON y.type = 'devir.renewed' AND y.created_at > ? AND json_extract(y.payload_json, '$.year') = json_extract(d.payload_json, '$.year')
      WHERE d.type = 'devir.completed' AND d.created_at > ? LIMIT 1`, deletedAt, row.created_at);
    if (renewed) throw refuse(`iade silinmişken ${renewed.year} yılının devri yenilendi ve iade o yılın dosyasında iptal edildi.`, "Gerekiyorsa iadeyi asıl faturadan yeniden girin.", "invoice-restore-renewed");
    const waiting = row.original_id && !store.get("SELECT 1 AS found FROM invoices WHERE id = ?", row.original_id) && store.get("SELECT title FROM trash WHERE kind = 'invoice' AND ref = ? AND restored_at IS NULL", row.original_id);
    if (waiting) throw refuse(`asıl faturası (${waiting.title}) da silinmiş.`, "Önce asıl faturayı geri yükleyin.", "invoice-restore-original");
    let original;
    try {
      original = returnOriginalOf(row.original_id, { id: row.id, originalId: row.original_id });
    } catch {
      return; // asıl faturası bu dosyada ve arşivde okunamayan iade: kalan miktar bilinmez, bağıyla olduğu gibi döner
    }
    if (original.status === "cancelled") throw refuse(`asıl faturası (${original.number || "numarasız"}) bu arada iptal edilmiş.`, "İade, iptal edilmiş faturaya yazılmaz; gerekiyorsa faturayı yeniden kaydedin.", "invoice-restore-original");
    const origins = new Map((original.archived ? original.archived.lines : linesOf(original.id)).map(line => [line.id, line]));
    const returned = returnedQty([...origins.keys()], row.id);
    if (original.archived) for (const [lineId, qty] of original.archived.returned) returned.set(lineId, (returned.get(lineId) || 0) + qty);
    for (const line of lines) {
      const origin = origins.get(line.origin_line_id);
      if (!origin) throw refuse(`asıl faturadaki “${line.name}” kalemi bu arada değişti.`, "İadeyi asıl faturadan yeniden girin.", "invoice-restore-original");
      const left = Math.round((origin.qty - (returned.get(origin.id) || 0)) * 1000) / 1000;
      if (Number(line.qty) > left + 1e-9) throw refuse(`“${line.name}” için iade edilebilecek miktar ${String(Math.max(0, left)).replace(".", ",")} ${origin.unit} kaldı, bu iadede ${String(line.qty).replace(".", ",")} ${origin.unit} var.`, "Sonradan girilen iadeyi silin ya da iptal edin, sonra yeniden deneyin.", "return-exceeds");
    }
  }
  // Silinen mahsup, iki belgenin de onu taşıyacak yeri varsa döner. Yer: belgenin tutarı − öbür mahsupları − iadeleri − ona bağlı para ve evrak (karşılıksız çıkan sayılmaz). Belge ve bağlar borç
  // sırasının girdisinden okunur: geçen yılın belgesi de tam tutarıyladır (S-258-13, S-258-57 = A). Bağsız para sayılmaz, mahsup kurulunca yeniden dağılır.
  function offsetRoom(input, id) {
    const is = value => value === id || value === sourceOf(id);
    const doc = input.invoices.find(item => is(item.id));
    const line = input.lines.find(item => is(item.id));
    if (doc ? doc.status !== "issued" || doc.planId : !line) return 0;
    const sum = (list, of) => list.reduce((total, item) => total + Number(of(item)), 0);
    const isDebit = doc ? ["sale", "smm"].includes(doc.kind) : line.debit > 0;
    const bounced = new Set(input.reversals.values());
    const used = sum(input.offsets.filter(item => is(item.invoiceId) || is(item.counterId)), item => item.amount);
    const returned = sum(input.invoices.filter(item => is(item.originalId) && item.status === "issued"), item => item.payable);
    const paid = sum(input.lines.filter(item => is(input.links.get(item.id)) && !bounced.has(item.id)), item => (isDebit ? item.credit : item.debit) || 0);
    return roundMoney((doc ? doc.payable : line.debit || line.credit) - used - returned - paid);
  }
  // Silinecek belgenin mahsuplarında iki tarafın silinmeden önceki yeri: { belgenin ya da satırın kimliği: yer (TL) }.
  function offsetRooms({ id, accountId }) {
    const offsets = store.all("SELECT invoice_id AS a, counter_id AS b FROM invoice_offsets WHERE invoice_id = ?1 OR counter_id = ?1", id);
    if (!offsets.length) return {};
    const input = settleInputOf(accountId);
    return Object.fromEntries([...new Set(offsets.flatMap(({ a, b }) => [a, b]))].map(key => [sourceOf(key), offsetRoom(input, key)]));
  }
  const settleInputOf = accountId => withExtras(accountSettleInput(accountId, ledgerFor(accountId), today()), obligationExtras(accountId, null, { history: "all" }), accountId);
  // Belge Silinenler'deyken yıl devredildiyse mahsubun öbür tarafı bu dosyada devir satırıyladır (devir, silinmemiş mahsubun kimliğini de ona çevirir); devreden satırı da yoksa mahsup kurulamaz.
  function offsetFitter(accountId) {
    let input = null;
    const inFile = (table, id) => store.get(`SELECT 1 AS found FROM ${table} WHERE id = ?`, id);
    const carriedAs = id => store.all("SELECT id FROM account_entries WHERE account_id = ? AND id LIKE 'devir-____-kalem-%'", accountId).find(row => sourceOf(row.id) === id)?.id || "";
    return (offset, { rooms = {} }) => {
      const fields = ["invoice_id", "counter_id"];
      for (const field of fields) if (!inFile("invoices", offset[field]) && !inFile("account_entries", offset[field])) offset[field] = carriedAs(offset[field]);
      if (!offset.invoice_id || !offset.counter_id) return false;
      input ||= settleInputOf(accountId);
      // Mahsuptan sonra girilen iade ya da bağlı para yüzünden yer silmeden önce de tutardan küçük olabilir: silmeden bu yana azalmadıysa mahsup yine döner.
      const fits = fields.every(field => {
        const room = offsetRoom(input, offset[field]);
        return offset.amount <= room + 0.004 || room >= (rooms[sourceOf(offset[field])] ?? Infinity) + offset.amount - 0.004;
      });
      if (!fits) return false;
      input.offsets.push({ invoiceId: offset.invoice_id, counterId: offset.counter_id, amount: offset.amount });
      if (offset.counter_type === "entry") openReopened(store, bank, accountId, offset.counter_id, { userId: offset.created_by, at: now(), lock: period?.lockedUntil?.() || "" });
      return true;
    };
  }
  /** Mahsubun iki faturası da silinmişse ilk dönen faturada kurulamaz: öbürünün Silinenler'deki kaydına geçer, o da dönünce kurulur. Dönüş: bekleten belgenin adı ya da "". */
  function handOffsetOver({ id: offsetId, rowid, before, rooms }) {
    const missing = [before.invoice_id, ...(before.counter_type === "invoice" ? [before.counter_id] : [])].find(id => !store.get("SELECT 1 AS found FROM invoices WHERE id = ?", id));
    const other = missing ? store.get("SELECT id, title, payload_json AS json FROM trash WHERE kind = 'invoice' AND ref = ? AND restored_at IS NULL", missing) : null;
    const payload = parseJson(other?.json, null);
    if (!hasEffects(payload)) return "";
    payload.effects.rows.push({ table: "invoice_offsets", id: offsetId, rowid, before, rooms });
    store.run("UPDATE trash SET payload_json = ? WHERE id = ?", JSON.stringify(payload), other.id);
    return other.title;
  }
  function restoreLinks(payload, row) {
    const stamp = now();
    if (payload.inbox?.id) store.run("UPDATE einvoice_inbox SET state = ?, invoice_id = ?, updated_at = ? WHERE id = ? AND invoice_id = ''", payload.inbox.state || "imported", row.id, stamp, payload.inbox.id);
    for (const id of payload.repeats || []) store.run("UPDATE invoice_repeats SET active = 1, updated_at = ? WHERE id = ? AND template_id = ?", stamp, id, row.id);
  }
  function restoreDeleted(user, item, payload, { orderOk = false, stockOk = false, cashOk = false, negativeOk = false, cardOk = false } = {}) {
    const raw = payload?.invoice;
    if (!raw?.id) throw new HttpError(409, "Belgenin bilgisi eksik; geri yüklenemez.");
    if (store.get("SELECT 1 AS found FROM invoices WHERE id = ?", raw.id)) throw new HttpError(409, "Bu belge zaten geri yüklenmiş.");
    if (raw.account_id && accounts()?.exists && !accounts().exists(raw.account_id)) throw new HttpError(409, "Belgenin carisi silinmiş. Önce cariyi geri yükleyin.");
    // S-258-31 = A: etkileri Silinenler'de duran belge bütünüyle döner. 2.5.7 ve öncesinde silinen (etkileri saklanmamış) ve iptal edilmişken silinen belge "İptal Edildi" döner.
    const effects = hasEffects(payload) ? payload.effects : null;
    if (effects && !canUser(user, "invoices.manage")) throw new HttpError(403, "Kaydedilmiş faturayı geri yüklemek için Fatura Kesme ve İptal yetkisi de gerekir.", { code: "module-permission", permission: "invoices.manage" });
    const row = { ...(effects ? effects.invoice : raw) };
    const label = INVOICE_KINDS[row.kind]?.label || "Belge";
    const holder = numberHolder(row);
    if (holder) {
      const party = parseJson(holder.partyJson, {})?.name || store.get("SELECT name FROM accounts WHERE id = ?", holder.accountId)?.name || "";
      const moved = holder.number && holder.number !== row.number ? `şimdi ${holder.number} numaralı, ` : "";
      throw new HttpError(409, `${label} ${row.number} geri yüklenmez: bu numara belge silindikten sonra başka bir belgeye verildi (${moved}${dayText(holder.issueDate)} tarihli${party ? `, ${party}` : ""}). Aynı numara iki belgede olamaz; belge Silinenler'de kalır.`, { code: "invoice-number-taken", number: row.number, holderId: holder.id });
    }
    // 2.4.4 G1: kapanmış (kilitli) döneme belge geri dönmez — silmedeki kuralın (deleteBlock) tersi; ileti öbür Silinenler kollarıyla aynı
    // (period.assertOpen, 409 period-locked). Kilit izi (lib/integrity.mjs LOCK_SQL invoices) taslak dışındaki her belgeyi, iptal edilmişi de, sayar;
    // taslak serbest (izde yok, silmede de serbest). Önceden belge kapıdan geçmeden (invoices kapının izlediği tablolarda değil) kilitli döneme
    // yazılıyor, Mutabakat Testi "Kapanmış dönem" sapması veriyordu. Kalıcı ret (numara başkasında) önce: kilit açtırıp sonra reddetmeyiz.
    if (row.status !== "draft") period?.assertOpen(row.issue_date, `Bu ${label.toLocaleLowerCase("tr-TR")}`);
    // r31e N1: sıra-tarih en son — sıra seride DURAN öbür belgelere bağlıdır (kullanıcı onları düzeltip yeniden deneyebilir); numara reddi kalıcıdır,
    // kilit yöneticinin dönem kararıdır (kilitli dönemde sıra sorusu anlamsız: kilit açılınca yeniden denetlenir). Sıra: numara → kilit → sıra-tarih.
    const order = row.status === "draft" ? null : restoreOrderProblem(row);
    if (order) throw new HttpError(409, order.text, { code: "invoice-restore-chronology", number: row.number, otherNumber: order.other.number });
    if (payload.inbox?.id && store.get("SELECT 1 AS found FROM einvoice_inbox WHERE id = ? AND invoice_id <> ''", payload.inbox.id))
      throw new HttpError(409, `${label} ${row.number || ""} geri yüklenmez: gelen e-Fatura bu arada kutudan yeniden alınmış. Aynı belge iki kez kaydedilmesin; yeniden alınanı silin, sonra geri yükleyin.`.replace("  ", " "), { code: "invoice-restore-inbox" });
    if (row.status === "issued" && !effects) {
      row.status = "cancelled";
      row.cancelled_by = user.id;
      row.cancelled_at = now();
      row.cancel_reason = row.cancel_reason || "Silinmişti; geri yüklendi (etkisiz)";
    }
    const lines = (payload.lines || []).map(line => ({ ...line }));
    if (effects) restoreBlock(user, row, lines, effects, label, item.deleted_at);
    const unlinked = orderLinks.relink(lines, { id: row.id, status: row.status, accountId: row.account_id, title: `${label} ${row.number || ""}`.trim(), confirmed: orderOk });
    if (row.ettn && store.get("SELECT 1 AS found FROM invoices WHERE ettn = ?", row.ettn)) row.ettn = randomUUID();
    row.updated_by = user.id;
    row.updated_at = now();
    const write = () => {
      effectsLog.putBack("invoices", row, effects?.rowid);
      for (const line of lines) store.run(`INSERT INTO invoice_lines (${Object.keys(line).join(", ")}) VALUES (${Object.keys(line).map(() => "?").join(", ")})`, ...Object.values(line));
      restoreLinks(payload, row);
    };
    const done = () => {
      trash?.markRestored(item.id, user);
      audit(user, "invoice.restored", row.id, { number: row.number, kind: row.kind, status: row.status, ...(effects ? { accountId: row.account_id, payable: row.try_payable, date: row.issue_date } : {}) });
    };
    const orderText = unlinked ? ` Sipariş bu arada değiştiği için ${unlinked} satırı siparişe bağlanmadan döndü; siparişin kalanı değişmez.` : "";
    if (!effects) {
      store.tx(() => {
        write();
        done();
      });
      publish(user, { kind: "invoices", invoiceId: row.id, accountId: row.account_id });
      return `${label} ${row.number || ""} geri geldi (${row.status === "draft" ? "taslak" : "iptal edilmiş, etkisiz"}).${orderText}`;
    }
    const lost = restoreEffects(user, item, { row, lines, effects, label, write, done, stockOk, cashOk, negativeOk, cardOk });
    const bonds = [lost.entries ? `${lost.entries} tahsilat / ödeme` : "", lost.offsets ? `${lost.offsets} mahsup` : ""].filter(Boolean).join(" ve ");
    const how = lost.cards ? `. ${lost.cards} bugünkü hâliyle kaldı; fatura açık hesap olarak duruyor.` : bonds ? "." : ": bütün etkileriyle, hiç silinmemiş gibi.";
    const waiting = lost.waiting.length ? ` ${[...new Set(lost.waiting)].join(", ")} ile mahsubu, o da geri yüklenince kurulur.` : "";
    return `${label} ${row.number || ""} geri geldi${how}${waiting}${bonds ? ` Bu faturaya bağlı ${bonds} bu arada değiştiği için bağı kurulmadı; gerekiyorsa faturadan yeniden bağlayın.` : ""}${lost.dropped ? ` ${bank.droppedText(lost.dropped)}` : ""}${orderText}`;
  }
  // Etkilerin yazımı (tek işlem): belge → stok, cari, çek → taksit kartları. Silinmişken yazılmış iadeler kartı ondan SONRA yeniden keser (S-258-68 = A, S-258-77 = A).
  function restoreEffects(user, item, { row, lines, effects, label, write, done, stockOk, cashOk, negativeOk, cardOk }) {
    const accountId = row.account_id;
    const note = `${label} geri yüklendi ${row.number || ""}`.trim();
    const own = effects.rows.filter(entry => entry.before).map(entry => ({ table: entry.table, ...entry.before }));
    const money = own.filter(entry => entry.table === "account_entries" && ["in", "out"].includes(entry.kind));
    const items = [...new Set(own.filter(entry => entry.table === "stock_moves").map(entry => entry.item_id))];
    const touched = { accounts: new Set([accountId, ...own.map(entry => entry.account_id).filter(Boolean)]), items: new Set(items), cash: money.length > 0, cheques: { accountIds: [], chequeIds: effects.rows.filter(entry => entry.table === "cheques").map(entry => entry.id) }, plans: new Set(Object.keys(effects.cards || {})) };
    const k7 = banking.restore(user, { refs: money.map(entry => bank.keepRef(entry.fin_ref, { method: entry.method, date: entry.date }).ref), date: row.issue_date, force: negativeOk, permission: "invoices.manage" });
    let lost = null;
    const result = bank.post({ user, module: "invoice", op: "restore", prev: { invoiceId: row.id }, guard: k7.guard, write: () => {
      k7.capture();
      const writeOffGuard = row.kind === "sale_return" ? writeOffGuardOf(accountId, row.original_id, "return-restore") : null;
      cash?.guardRemove?.(money.map(entry => ({ kind: entry.kind === "in" ? "out" : "in", amount: entry.amount, method: entry.method, date: entry.date })), cashOk, `${label} geri gelince`);
      const levels = stock()?.invoiceStock?.levels?.(items);
      write();
      lost = effectsLog.applyRecords(effects, { fits: offsetFitter(accountId), handOver: handOffsetOver });
      stock()?.invoiceStock?.assertLevels?.(items, levels, stockOk);
      for (const { itemId } of stock()?.invoiceStock?.pricesOf(row.id) || []) stock().invoiceStock.restorePrice(itemId, row.id);
      const touchedCards = Object.keys(effects.cards || {});
      // onlyCard: effectsLog.applyCards.
      const putCards = (onlyCard = null) => store.tx(() => {
        const grown = [];
        let back = null;
        const change = past => {
          grown.length = 0;
          back = effectsLog.applyCards(user, effects, note, ids => cardNames(user, ids), onlyCard);
          if (!past) grown.push(...back.grown);
        };
        const later = returnRecut()?.recutLater(user, { accountId, since: item.deleted_at, note, grown, away: touchedCards.length ? "" : item.deleted_at, fromFirst: true, change });
        if (!back) change(false);
        back.keepFreed();
        plans()?.settleGrown?.(user, accountId, later?.grown || grown, note);
        for (const planId of back.cards) plans()?.assertRestoredFits?.(planId, user);
        return later?.cards || [];
      });
      // Faturayı içine almış Mevcut Borç kartı eski hâline dönemiyorsa (içindeki başka borç artık yok, kart değişti ya da silindi) fatura bir kez sorularak kartsız döner: silinmeseydi ve o borç gitseydi de
      // kart kapanırdı (S206 = A). Belgenin kendi taksit kartı ve iadenin kestiği kart sorulmaz, onsuz dönmez.
      const covers = touchedCards.filter(planId => planId !== row.plan_id);
      try {
        for (const planId of putCards()) touched.plans.add(planId);
      } catch (error) {
        if (!covers.length || !(error instanceof HttpError) || !["cover-exceeds", "invoice-restore-changed"].includes(error.extra?.code)) throw error;
        const names = cardNames(user, covers);
        const title = `${label} ${row.number || ""}`.trim();
        const why = "Kartın taksitlendirdiği başka bir borç, bir taksit ya da kartın kendisi bu arada silinmiş veya değişmiş; o da geri gelecekse önce onu geri yükleyin.";
        if (INVOICE_KINDS[row.kind]?.return) throw new HttpError(409, `${title} geri yüklenmez: küçülttüğü ${names} eski hâline dönemiyor. ${why} Gelmeyecekse iadeyi asıl faturadan yeniden girin.`, { code: "invoice-restore-changed" });
        if (!cardOk) throw new HttpError(409, `${title}: ${names} eski hâline dönemiyor. ${why} Fatura şimdi dönerse açık hesap olarak durur, kart bugünkü hâliyle kalır.`, { code: "invoice-restore-card" });
        for (const planId of putCards(row.plan_id || "")) touched.plans.add(planId);
        lost.cards = names;
      }
      writeOffGuard?.check();
      done();
      return { id: row.id };
    } });
    k7.prime(result);
    publishAll(user, touched, row.id);
    return lost;
  }
  router.delete("/api/workspace/invoices/:id", async ({ req, res, params, url }) => {
    const user = requireManage(req);
    const row = deleteInvoice(user, params.id, { reason: text(url.searchParams.get("reason")).slice(0, 300), force: { stock: url.searchParams.get("force") === "1", cash: url.searchParams.get("cashForce") === "1", negative: negativeConfirmed(null, url) }, posOutcome: text(url.searchParams.get("posOutcome")) === "entry-error" ? "entry-error" : "refunded" });
    ok(res, { id: row.id, number: row.number, status: row.status });
  });
  // Toplu silme: iade belgeleri önce (yeni tarihli önce), sonra öbürleri yeni tarihliden eskiye (e-Belge serisinde EDM'ye ulaşmamış son numara
  // silinince sayaç geri gelir; kâğıt / fiş / iç seride numara kullanılmış kalır — E6). Her belge kendi işleminde; sonuç belge belge.
  router.post("/api/workspace/invoices/bulk-delete", async ({ req, res }) => {
    const user = requireManage(req);
    const body = await readJson(req);
    const ids = bulkIds(body);
    if (!ids.length) fail400("Silinecek belge seçilmedi.", "ids");
    const rows = ids.map(id => {
      try {
        return invoiceRow(id);
      } catch (error) {
        return { id, missing: error };
      }
    });
    const stamp = row => `${row.issueDate || ""} ${row.issueTime || ""} ${row.createdAt || ""}`;
    rows.sort((a, b) => Number(Boolean(INVOICE_KINDS[b.kind]?.return)) - Number(Boolean(INVOICE_KINDS[a.kind]?.return)) || stamp(b).localeCompare(stamp(a)));
    // S-257-1 = A: pencere yazılan adedi gönderir (sorulmadıysa 0). Pencere açıkken seçili taslak kaydedildiyse belge sorulmadan silinmez: istek bütünüyle reddedilir, pencere yeniden sorar.
    // Alanı göndermeyen çağrı (eski ekran, dış kullanım) bugünkü gibi.
    if (body.typedCount !== undefined && ids.length > 1 && Number(body.typedCount) !== new Set(body.ids).size && rows.some(row => row.status === "issued")) {
      const posCash = posCashSet(rows.filter(row => row.status === "issued").map(row => row.id));
      const documents = rows.filter(row => !row.missing).map(row => ({ id: row.id, status: row.status, number: row.number, displayNo: displayNo(row), accountName: parseJson(row.partyJson, {}).name || row.accountName, tryPayable: row.tryPayable, posCash: posCash.has(row.id) }));
      throw new HttpError(409, "Seçilenler arasında kaydedilmiş belge var. Silmek için seçili belge sayısını yazın.", { code: "bulk-count-required", documents });
    }
    const results = [];
    const actor = batchUser(user, bulkSelected(body, ids), body.batch, { store, now: clock, types: ["invoice.deleted", "invoice.draft.deleted"] });
    for (const row of rows) {
      if (row.missing) {
        results.push({ id: row.id, ...bulkError(row.missing) });
        continue;
      }
      try {
        const doc = deleteInvoice(actor, row.id, { reason: limited(body.reason, 300, "Silme nedeni"), force: forceOf(body), posOutcome: posOutcomeOf(body) });
        results.push({ id: row.id, ok: true, number: doc.number, displayNo: displayNo(doc), accountName: parseJson(doc.partyJson, {}).name || doc.accountName, amount: doc.tryPayable });
      } catch (error) {
        errorLog?.record(error, { user, method: "POST", route: "/api/workspace/invoices/bulk-delete", entity: row.id });
        results.push({ id: row.id, number: row.number, displayNo: displayNo(row), accountName: parseJson(row.partyJson, {}).name || row.accountName, ...bulkError(error) });
      }
    }
    ok(res, { results, batch: batchOf(actor), deleted: results.filter(item => item.ok).length, failed: results.filter(item => !item.ok).length });
  });
  // K4: iptal edilince Kapatılacak Fatura bağı kalkacak, şüpheli alacağı açık carideki "Normal Cariye İşlendi" tahsilatlar.
  // 2.5.0 Ç5-A tur 3d (BAŞ MİMAR KARARI 14.11 09:00 (3); S168 = B): bağlı tahsilatın yalnız 120'ye düşen kısmı normal cari hesaba işlidir — faturanın kuyrukta şüpheli
  // sayılan payı zaten 128'den düşer. Pay defterin AYIRICISINDAN (lib/bank/doubtful.mjs doubtfulState allocations; cari kartının etiketiyle aynı kaynak), cari başına
  // bir kez. normalMinor = tutar − pay; tamamı 128'den düşen satır listeye girmez (iptal onu normal cariden çıkarmaz).
  function doubtfulRelinks(invoiceId) {
    const rows = store.all(
      `SELECT e.id, e.account_id AS accountId, e.date, e.amount, e.doubtful_skip AS skip, e.created_at AS at FROM account_entries e
       WHERE e.invoice_id = ? AND e.kind = 'in' AND e.doubtful_skip <> 1 AND e.source <> 'invoice'
         AND EXISTS (SELECT 1 FROM doubtful_receivables d WHERE d.account_id = e.account_id AND d.status NOT IN ('cancelled', 'released'))
       ORDER BY e.date, e.rowid`,
      invoiceId,
    );
    if (!rows.length) return [];
    const { records, state, allocations } = doubtfulState(store, { parties: [...new Set(rows.map(row => row.accountId))] });
    // 2.5.8 (S-258-59 = A): aynı gün kuralı bağ kalkınca da sürer — o tahsilat yalnız kendisinden önce alınmış kaydın kalanı kadar düşebilir.
    const reachOf = row => (row.skip ? records.filter(record => record.party === row.accountId && !(record.date === row.date && record.createdAt >= row.at)).reduce((sum, record) => sum + state.get(record.id).remaining, 0) : Infinity);
    const shareOf = id => (allocations.get(`account:${id}`)?.records || []).reduce((sum, item) => sum + item.minor, 0);
    return rows
      .map(row => {
        const amountMinor = Math.round((Number(row.amount) || 0) * 100);
        const shareMinor = Math.min(amountMinor, shareOf(row.id));
        return { id: row.id, date: row.date, amount: row.amount, normalMinor: Math.min(amountMinor - shareMinor, reachOf(row)), shareMinor };
      })
      .filter(row => row.normalMinor > 0);
  }
  // Hız (ders 47, 53 (a); 2.5.0 Ç7b tur 3 devam 3 — kabul E): Mevcut Borç kartı yalnız AÇILDIĞI ANA kadar doğmuş borcu kapsar (lib/invoice-settle.mjs: kapsam yalnız
  // born <= plan.at satırlara; plan.at = kartın created_at, faturanın born'u = COALESCE(NULLIF(issued_at, ''), created_at); karttan sonra doğan borç kapsanmaz). Faturadan
  // SONRA (ya da aynı anda) açılmış etkin Mevcut Borç kartı yoksa fatura hiçbir etkin kartın kapsamında değildir → kapsam okuması (coverState: carinin bütün defteri + kapama)
  // yapılmaz. Biri ISO-UTC (toISOString) biçiminde değilse okumaya düşer (koruyucu). Eşdeğerlik: test/c7b-tur3-hiz-250.test.mjs.
  const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
  function mayBeCovered(row) {
    if (!row?.id || !row.accountId) return false;
    const latest = store.get("SELECT MAX(created_at) AS at FROM plans WHERE account_id = ? AND deleted_at IS NULL AND status = 'active' AND covers_balance = 1 AND invoice_id = ''", row.accountId)?.at || "";
    if (!latest) return false;
    const born = store.get("SELECT COALESCE(NULLIF(issued_at, ''), created_at) AS born FROM invoices WHERE id = ?", row.id)?.born || "";
    if (!ISO_UTC.test(born) || !ISO_UTC.test(latest)) return true;
    return born <= latest;
  }
  // 2.5.0 Ç7b tur 3 — S15 = A: İptal Et penceresi taksit kartının ne olacağını söyler (tahsilatlı kart kapanır, tahsilat carinin avansı olur).
  function planCancelText(planId, user) {
    if (!planId) return "";
    const plan = store.get("SELECT status, (SELECT COALESCE(SUM(CASE WHEN e.kind = 'in' THEN e.amount ELSE -e.amount END), 0) FROM plan_entries e WHERE e.plan_id = p.id) AS paid, (SELECT COUNT(*) FROM plan_entries e WHERE e.plan_id = p.id) AS n FROM plans p WHERE p.id = ? AND p.deleted_at IS NULL", planId);
    if (!plan || !plan.n || plan.status === "closed") return "";
    const paid = roundMoney(Number(plan.paid) || 0);
    return paid > 0.005 ? `Taksit kartına alınan ${seesPlans(user) ? `${tl(paid)} ` : ""}tahsilat iptalden sonra carinin avansı olur (sonraki borcu kapatır); kart kapanır.` : "Taksit kartında tahsilat hareketi var; iptalde kart kapanır.";
  }
  // 2.5.0 Ç7b tur 3 — S206 / S210 / S211 = A: faturayı içine almış Mevcut Borç kartı iptalde kapanır; pencere bunu söyler (iptalin okuduğu kart / bağ defterinden — coverState).
  // Carinin açık Mevcut Borç kartı yoksa okunmaz (ders 47).
  function coverCancelText(row, user) {
    if (!(row.kind === "sale" || row.kind === "smm") || !plans()?.hasOpenCover?.(row.accountId) || !mayBeCovered(row)) return "";
    const shares = coversAtCancel(row, user);
    return shares
      .map(([planId, share]) => {
        const plan = store.get("SELECT name, total, (SELECT COALESCE(SUM(CASE WHEN e.kind = 'in' THEN e.amount ELSE -e.amount END), 0) FROM plan_entries e WHERE e.plan_id = p.id) AS paid FROM plans p WHERE p.id = ? AND p.deleted_at IS NULL AND p.status = 'active' AND p.covers_balance = 1 AND p.invoice_id = ''", planId);
        if (!plan) return "";
        const paid = roundMoney(Math.max(0, Number(plan.paid) || 0));
        const other = roundMoney((Number(plan.total) || 0) - (Number(share) || 0)) > 0.005;
        const seen = seesPlans(user);
        return `Bu faturayı içine alan ${seen ? `“${plan.name}” ` : ""}taksit kartı iptalde kapanır${paid > 0.005 ? `; karta alınan ${seen ? `${tl(paid)} ` : ""}tahsilat carinin avansı olur` : ""}${other ? "; karttaki öbür borç kendi vadesiyle carinin borcunda kalır" : ""}.`;
      })
      .filter(Boolean)
      .join(" ");
  }
  function doubtfulRelinkText(list, { done = false } = {}) {
    if (!list.length) return "";
    const total = list.reduce((sum, entry) => sum + Math.round((Number(entry.amount) || 0) * 100), 0) / 100;
    const tip = done
      ? 'Normal cari hesapta kalmasını isterseniz cari kartında tahsilatı açıp "Normal Cari Hesaba İşle"yi işaretleyin.'
      : 'Normal cari hesapta kalmasını isterseniz iptalden sonra cari kartında tahsilatı açıp "Normal Cari Hesaba İşle"yi işaretleyin.';
    if (!list.some(entry => entry.shareMinor > 0)) {
      const what = list.length === 1 ? `Bu faturaya bağlı ${moneyText(total)} tahsilat` : `Bu faturaya bağlı ${list.length} tahsilat (toplam ${moneyText(total)})`;
      return done
        ? `${what} artık şüpheli alacaktan düşüyor (faturayla bağı kalktı). ${tip}`
        : `${what} şu an normal cari hesaba işli (cari şüpheli alacakta). Fatura iptal edilince bağı kalkar ve tahsilat şüpheli alacaktan düşer. ${tip}`;
    }
    // Payı olan bağlı tahsilat: yalnız 120'deki kısım söylenir (örnek: 500,00 TL tahsilatın 100,00 TL'si; 400,00 TL'si faturanın şüpheli payından 128'den düşmüş).
    const normal = list.reduce((sum, entry) => sum + entry.normalMinor, 0) / 100;
    const part = list.length === 1
      ? `Bu faturaya bağlı ${moneyText(total)} tahsilatın ${moneyText(normal)}'si`
      : `Bu faturaya bağlı ${list.length} tahsilatın (toplam ${moneyText(total)}) ${moneyText(normal)}'si`;
    return done
      ? `${part} artık şüpheli alacaktan düşüyor (faturayla bağı kalktı; kalanı zaten faturanın şüpheli alacaktaki payından düşmüştü). ${tip}`
      : `${part} şu an normal cari hesaba işli (cari şüpheli alacakta; kalanı faturanın şüpheli alacaktaki payından düşüyor). Fatura iptal edilince bağı kalkar ve bu kısım şüpheli alacaktan düşer. ${tip}`;
  }
  // Belge başına tek entegratör işlemi (gönderim YA DA iptal). Yük denemesi (iki şirket, on kullanıcı; dar kontrol turu 3 B6): iki kullanıcı aynı
  // e-Arşivi aynı anda iptal edince ikisi de entegratöre iptal gönderiyordu. Kontrol turu 4: gönderim sürerken başka kullanıcı iptal edebiliyordu
  // (numaralı, durumu "none" belge onaysız iptal edilir; gönderim bitince iptal edilmiş belge "Gönderildi" olur — GİB'de geçerli, defterde iptal).
  // Kontrol turu 5: Sil ve Düzenle de aynı kilide bakar — gönderim sürerken silinen belge EDM'de geçerli kalıp numarası yeniden veriliyordu, düzenlenen
  // belgede defter (6.000 TL) ile GİB'e giden belge (1.200 TL) ayrışıyordu.
  const busy = new Map();
  const BUSY_TEXT = {
    sending: ["Bu belge şu anda gönderiliyor; birkaç saniye bekleyin.", "einvoice-sending"],
    cancelling: ["Bu belge şu anda başka bir kullanıcı tarafından iptal ediliyor; birkaç saniye sonra yenileyin.", "invoice-cancelling"],
    editing: ["Bu belge şu anda başka bir kullanıcı tarafından düzenleniyor; birkaç saniye sonra yenileyin.", "invoice-editing"],
  };
  // Kontrol turu 6: anahtar her zaman belgenin kayıtlı kimliği (istekteki kimlik boşluklu / farklı yazılmış olsa da aynı kilide düşer).
  const busyKey = id => invoiceRow(id).id;
  function assertNotBusy(id) {
    const held = busy.get(busyKey(id));
    if (held) throw new HttpError(409, BUSY_TEXT[held][0], { code: BUSY_TEXT[held][1] });
  }
  function holdInvoice(id, kind) {
    const key = busyKey(id);
    assertNotBusy(key);
    busy.set(key, kind);
    return () => busy.delete(key);
  }
  async function cancelInvoice(user, id, body) {
    const release = holdInvoice(id, "cancelling");
    try {
      return await cancelInvoiceOnce(user, id, body);
    } finally {
      release();
    }
  }
  // Kullanıcı kararı 22.10.2026 (madde 23 ek): sonucu BELİRSİZ gönderimde "Yalnız Programda İptal", son gönderim girişiminden 8 gün geçtiyse önce EDM'ye
  // sorar. EDM "bulunamadı" (11017) derse belge iletilmemiştir → iptal serbest (true döner). Belge EDM'de varsa durum belgeye yazılır ve iptal reddedilir
  // (iletilmişse süre doldu). EDM'ye ulaşılamazsa ya da yanıt tanınmazsa iptal yapılmaz. e-SMM'de de "bulunamadı" 11017 (madde 24'te gerçek EDM'de doğrulandı).
  // 8 gün dolmadıysa sorulmaz (bugünkü K4 çıkış yolu aynen; false döner).
  // 2.4.4 (bağımsız kâhin İNCELE 1; kullanıcı kararı 23.10.2026, 5 dk yetkisiyle): e-Faturada da (Temel / Ticari) — önceden sınır yalnız e-Arşiv / e-SMM'deydi
  // (attemptWindow e-Faturada null), belirsiz e-Fatura EDM'ye hiç sorulmadan yalnız programda iptal ediliyordu: alıcıya ulaşmış, GİB'de geçerli e-Fatura
  // programda "İptal Edildi" görünebiliyordu. e-Faturanın iptal süresi DEĞİL (o yok; iptal yolu alıcının reddi / GİB'in iptal yolu / iade faturası):
  // yalnız bu kapının sınırı (iptal-suresi.mjs uncertainWindow). EDM'de varsa ileti e-Faturanın programdaki iptal yolunu söyler (İptal Et + onay kutusu).
  async function uncertainLocalCheck(user, row) {
    const limit = edocEnabled ? uncertainWindow({ profile: row.profile, issueDate: row.issueDate, transmittedAt: transmittedAtOf(row.id), today: today() }) : null;
    if (!limit?.late) return false;
    const since = `Son gönderim girişiminin (${dayText(limit.start)}) üzerinden ${limit.days} günden fazla geçti; belgenin EDM'de olup olmadığı sorulmadan yalnız programda iptal edilmez.`;
    let remote;
    try {
      remote = await integrator().status({ invoice: detail(row.id, user) });
    } catch (error) {
      if (remoteMissing(error, row.profile)) return true;
      const code = error?.extra?.code || error?.code || "";
      const reason = String(error?.message || error).slice(0, 300);
      if (["integrator-unreachable", "integrator-uncertain"].includes(code)) throw new HttpError(502, `${since} EDM'ye ulaşılamadı (${reason}). İptal yapılmadı; bağlantı kurulunca yeniden deneyin.`, { code: "einvoice-cancel-unreachable", lastDay: limit.lastDay });
      throw new HttpError(409, `${since} EDM belgenin durumunu bildirmedi (${reason}). İptal yapılmadı; Durum Sorgula ile bakın ya da entegratörle görüşün.`, { code: "einvoice-cancel-unknown", lastDay: limit.lastDay });
    }
    setE(user, row.id, { status: remote.status, message: remote.message }, "invoice.e.status", { raw: remote.raw || "", during: "cancel" });
    const found = cancelWindowOf(invoiceRow(row.id));
    if (found?.late) throw new HttpError(409, `Belge EDM'de bulundu: alıcıya iletilmiş, GİB'de geçerli. ${cancelLateText(found)}`, { code: "einvoice-cancel-late", lastDay: found.lastDay, start: found.start, source: found.source });
    if (EINVOICE_PROFILES.has(row.profile) && TRANSMITTED.has(remote.status)) throw new HttpError(409, `Belge EDM'de bulundu (durum: ${E_STATES[remote.status] || remote.status}): e-Fatura ${remote.status === "processing" ? "EDM'de işleniyor, alıcıya iletilebilir" : "alıcıya iletilmiş, GİB'de geçerli"}; durum belgeye yazıldı, yalnız programda iptal edilmedi. ${EINVOICE_CANCEL_PATH}`, { code: "einvoice-found", eStatus: remote.status });
    throw new HttpError(409, `Belge EDM'de bulundu (durum: ${E_STATES[remote.status] || remote.status}); durum belgeye yazıldı, yalnız programda iptal edilmedi. Kartı yeniden açıp İptal Et ile deneyin.`, { code: "einvoice-found" });
  }
  async function cancelInvoiceOnce(user, id, body) {
    const relinks = invoiceRow(id).status === "issued" ? doubtfulRelinks(id) : [];
    const notices = relinks.length ? [doubtfulRelinkText(relinks, { done: true })] : [];
    const options = { reason: text(body.reason), force: forceOf(body), confirmExternal: body.confirmExternal === true, posOutcome: text(body.posOutcome) === "entry-error" ? "entry-error" : "refunded" };
    // Çıkış yolu (kullanıcı kararı 16.10.2026, kontrol turu K4): entegratöre ulaşılamıyor ya da test hesabı kapandıysa belirsiz / portalda taslak belge
    // yalnız programda iptal edilir — Fatura Ayarları yetkisi + açık onay ("Entegratörde yok, yalnız programda iptal et"); işlem kaydına düşer.
    let head = invoiceRow(id);
    // 2.4.4 (31d E4): önceki İptal Et'in isteği EDM'ye gitti ama yanıtı kaydedilmeden program kesildiyse belge programda iletilmiş görünür, EDM'de iptal
    // olabilir. Süre dolduysa "süre doldu" demeden ÖNCE EDM'ye sorulur (yalnız iptal izi varsa): EDM iptal diyorsa durum belgeye yazılır ve iptal programda
    // tamamlanır (süre kuralı iletilmiş belge içindir; EDM'de iptal edilmiş belge iletilmiş durumda değildir). Sorulamazsa iptal yapılmaz, neden söylenir.
    if (cancelRecheckOf(head)) {
      let current = null;
      try {
        current = await integrator().status({ invoice: detail(head.id, user) });
      } catch (error) {
        if (!remoteMissing(error, head.profile)) {
          throw new HttpError(502, `Bu belge için daha önce EDM'ye iptal isteği gönderilmiş, sonucu programa kaydedilmemiş; iptal süresi dolduğu için önce EDM'deki durumu sorulmalı, sorulamadı (${String(error?.message || error).slice(0, 200)}). İptal yapılmadı; bağlantı kurulunca yeniden deneyin ya da Durum Sorgula ile bakın.`, { code: "einvoice-cancel-unreachable" });
        }
      }
      if (current?.status && current.status !== head.eStatus) setE(user, head.id, { status: current.status, message: current.message }, "invoice.e.status", { raw: current.raw || "", during: "cancel-recheck" });
      // 31e K45: EDM kesin yanıt verdi — belge iptal EDİLMEMİŞ: önceki iptal isteği EDM'ye işlenmemiş; iptal izi kapanır (süre dolduğu için aşağıda "süre
      // doldu"; sonraki İptal Et'ler EDM'ye yeniden sormaz). EDM'de iptalse iz açık kalır, iptal programda tamamlanır.
      if (current?.status && current.status !== "cancelled") store.tx(() => audit(user, CANCEL_FAILED, head.id, { number: head.number, reason: "recheck", status: current.status }));
      head = invoiceRow(id);
    }
    const localOnly = body.localOnly === true;
    const stuck = localCancelKind(head);
    // e-Arşiv: entegratörde de iptal edilir (EDM: taslak, hatalı ya da başarıyla oluşturulmuş e-Arşiv iptal edilebilir). e-SMM (2.4.4): e-SMM gönderimi
    // açıkken aynı yoldan (adapters.mjs cancel → CancelSMM); kapalıyken makbuz entegratöre hiç gitmemiştir.
    const remoteEligible = row => edocEnabled && row.status === "issued" && (row.profile === "EARSIVFATURA" || (row.profile === "ESMM" && esmmEnabled)) && ["draft", "processing", "sent", "accepted", "error"].includes(row.eStatus);
    // 2.4.4 madde 23: iletilmiş e-Arşiv / e-SMM iletimden sonraki 8 gün dolunca HİÇBİR yoldan iptal edilmez — "yalnız programda iptal" de (programda
    // iptal edilen belge yasal olarak geçerli kalırdı). Taslak, Hata ve sonucu belirsiz belge iletilmiş sayılmaz (K4 çıkış yolu sürer).
    const assertWindow = (row, eStatus = row.eStatus) => {
      const limit = cancelWindowOf(row, eStatus);
      if (limit?.late) throw new HttpError(409, cancelLateText(limit), { code: "einvoice-cancel-late", lastDay: limit.lastDay, start: limit.start, source: limit.source });
    };
    assertWindow(head);
    // 2.4.4 E7 (eleştirmen 31d, karar 22.10.2026; K4): yalnız programda iptal YALNIZ ekrandaki koşulda (localCancelKind: sonucu belirsiz gönderim ya da
    // portal taslağı). Önceden sunucu EDM'nin KABUL ettiği e-Arşiv / e-SMM'de de 200 dönüyordu (B3 kapısı yetki + onay istiyordu ama belgeye bakmıyordu):
    // belge GİB'de geçerli kalırken programda "İptal Edildi" oluyordu. Süre dolmuşsa önce süre söylenir (assertWindow, yukarıda).
    if (localOnly && !stuck) throw new HttpError(409, localCancelRefusal(head, remoteEligible(head)), { code: "einvoice-local-not-allowed", eStatus: head.eStatus || "none" });
    // Dar kontrol turu 3 (B3): entegratörü atlayan her "yalnız programda" iptal aynı kapıdan geçer (yetki + onay).
    const bypass = localOnly && stuck;
    if (bypass) {
      if (!canUser(user, "invoices.settings")) throw new HttpError(403, "Yalnız programda iptal, Fatura Ayarları yetkisi ister; yöneticinize başvurun.", { code: "FORBIDDEN", permission: "invoices.settings" });
      if (body.confirmLocal !== true) throw new HttpError(409, "Belgenin entegratörde olmadığını ya da entegratöre ulaşılamadığını onaylayın (onay kutusu).", { code: "einvoice-local-confirm" });
    }
    const missingAtEdm = bypass && uncertainSend(head) ? await uncertainLocalCheck(user, head) : false;
    if (uncertainSend(head) && !localOnly) throw new HttpError(409, UNCERTAIN_TEXT, { code: "einvoice-uncertain" });
    if (!bypass) await confirmDraft(user, id);
    if (bypass) options.confirmExternal = true;
    const existing = invoiceRow(id);
    // Önce programdaki iptal denenir (iade, kilitli dönem, tahsil edilmiş çek, stok…); geçerse entegratör, sonra program.
    const remote = remoteEligible(existing) && !localOnly;
    // 8 gün kuralı alıcıya iletilmiş e-Arşiv / e-SMM içindir (iletim gününden; lib/einvoice/iptal-suresi.mjs); portaldaki taslak (İz 7.3) ve "Hata"daki
    // belge (gözden geçirme 2.4.2) iletilmedi, süreye girmez. Yalnız programda iptalde de aynı kapı (assertWindow head; burada güncel satırla).
    assertWindow(existing);
    if (remote) {
      cancel(user, existing.id, { ...options, confirmExternal: true, dryRun: true });
      const doc = detail(existing.id, user);
      // Gerçek EDM test ortamı (16.10.2026): belge EDM'de işlenirken (PROCESSING) iptal reddedilir ("Fatura'ler iptal edilemedi", 11049).
      // Önce durum sorulur; işleniyorsa iptal gönderilmez, açık ileti verilir.
      // 2.4.3 (hız testi H7): gönderimden hemen sonra iptal edilen belge kısa süre "işleniyor" görünür; kullanıcı önce elle Durum Sorgula'ya basmak
      // zorundaydı. Durum birkaç saniye içinde yeniden sorulur ve sonuç belgeye yazılır; hâlâ işleniyorsa iptal gönderilmez (açık ileti).
      let current = await integrator().status({ invoice: doc }).catch(() => null);
      for (const wait of STATUS_POLL_MS) {
        if (current?.status !== "processing") break;
        await new Promise(resolve => setTimeout(resolve, wait));
        current = (await integrator().status({ invoice: doc }).catch(() => null)) || current;
      }
      if (current?.status && current.status !== existing.eStatus) setE(user, existing.id, { status: current.status, message: current.message }, "invoice.e.status", { raw: current.raw || "", during: "cancel" });
      // Taslak / Hata sanılan belge EDM'de oluşturulmuş çıktıysa süre ona da uygulanır.
      if (current?.status) assertWindow(existing, current.status);
      if (current?.status === "processing") {
        throw new HttpError(409, `${existing.profile === "ESMM" ? "e-SMM" : "e-Arşiv fatura"} EDM'de henüz işleniyor; iptal ancak işlem bitince yapılabilir. Birkaç dakika sonra Durum Sorgula ile bakıp yeniden deneyin.`, { code: "einvoice-processing" });
      }
      // 31d E4: belge EDM'de zaten iptal (önceki iptalin yanıtı kaydedilmeden program kesildi; durum yukarıda yazıldı) — ikinci iptal gönderilmez, iptal
      // programda tamamlanır.
      if (current?.status === "cancelled") {
        store.tx(() => audit(user, "invoice.e.cancelled", existing.id, { number: existing.number, adapter: existing.eAdapter, recovered: true }));
        const row = cancel(user, existing.id, { ...options, confirmExternal: true });
        return { ...detail(row.id, user), notices };
      }
      // 31d E4: iptal izi — istek ağa çıkmadan önce (yanıtı kaydedilmeden program kesilirse süre dolduktan sonra da EDM'ye sorulur).
      store.tx(() => audit(user, CANCEL_INTENT, existing.id, { number: existing.number, adapter: existing.eAdapter || "", from: current?.status || existing.eStatus || "" }));
      let result;
      try {
        result = await integrator().cancel({ invoice: doc });
      } catch (error) {
        // 2.4.2 (kullanıcı denemesi 17.10.2026): EDM'nin reddettiği ("Hata") belge EDM'de yoktur — iptal "Fatura bulunamadı" (11017) döner.
        // Belge yalnız programda iptal edilir (entegratörde iptal edilecek bir şey yok); başka her hata iptali durdurur.
        if (!(remoteMissing(error, existing.profile) && existing.eStatus === "error")) {
          // 31e İNCELE-3: kesin ret (EDM hata kodu) ya da hiç gitmeyen istek iptal izini kapatır; kopan / belirsiz istekte iz açık kalır.
          const code = error?.extra?.code || error?.code || "";
          if (CANCEL_DEFINITE_CODES.has(code) || NOT_SENT_CODES.has(code)) store.tx(() => audit(user, CANCEL_FAILED, existing.id, { number: existing.number, code, integratorCode: String(error?.extra?.integratorCode || error?.integratorCode || "") }));
          throw error;
        }
        const row = cancel(user, existing.id, { ...options, confirmExternal: true });
        store.tx(() => {
          store.run("UPDATE invoices SET e_message = ? WHERE id = ?", "EDM belgeyi kabul etmemişti (EDM'de yok); yalnız programda iptal edildi.", existing.id);
          audit(user, "invoice.e.local-cancel", existing.id, { number: existing.number, eStatus: "error", adapter: existing.eAdapter || "", reason: "integrator-missing" });
        });
        return { ...detail(row.id, user), notices };
      }
      store.tx(() => {
        store.run("UPDATE invoices SET e_status = 'cancelled', e_message = ?, e_at = ?, updated_at = ? WHERE id = ?", String(result.message || "").slice(0, 500), now(), now(), existing.id);
        audit(user, "invoice.e.cancelled", existing.id, { number: existing.number, adapter: existing.eAdapter });
      });
      const row = cancel(user, existing.id, { ...options, confirmExternal: true });
      return { ...detail(row.id, user), integratorResult: result, notices };
    }
    const row = cancel(user, existing.id, options);
    if (bypass) {
      store.tx(() => {
        store.run("UPDATE invoices SET e_message = ? WHERE id = ?", missingAtEdm ? "EDM'de bulunamadı (belge iletilmemiş); yalnız programda iptal edildi." : localCancelDoneText(head), existing.id);
        audit(user, "invoice.e.local-cancel", existing.id, { number: existing.number, eStatus: head.eStatus || "none", adapter: head.eAdapter || "", ...(missingAtEdm ? { reason: "integrator-missing" } : {}) });
      });
    }
    return { ...detail(row.id, user), notices };
  }
  router.post("/api/workspace/invoices/:id/cancel", async ({ req, res, params }) => {
    const user = requireManage(req);
    const body = await readJson(req);
    ok(res, await cancelInvoice(user, params.id, body));
  });

  // ---------- Mahsup (v2.0.17) ----------
  // Satış ↔ alış faturası (ya da fatura ↔ Alacak/Borç Yaz satırı) karşılıklı kapama yalnız açık mahsup fişiyle olur;
  // otomatik FIFO karşı yöndeki belgeyi ödeme saymaz. Cari bakiyesi değişmez; yalnız iki belgenin "ödendi" durumu.
  const OFFSET_SQL = "SELECT id, account_id AS accountId, invoice_id AS invoiceId, counter_type AS counterType, counter_id AS counterId, amount, date, note, created_by AS createdBy, created_at AS createdAt FROM invoice_offsets";
  const sideOfKind = kind => (["sale", "smm"].includes(kind) ? "sale" : kind === "purchase" ? "purchase" : "");
  // v2.0.23 (gözden geçirme): taksitli fatura kendi kartıyla kapanır; mahsup faturayı kapatıp kartı açık bırakıyordu.
  const PLANNED_OFFSET = "Taksitli fatura mahsup edilmez; kendi taksit kartıyla kapanır (tahsilat ya da iade taksit kartından girilir).";
  const offsetTarget = row => {
    // 2.5.2 KİLİT TUR 4b-2 (BM-SE2-1 (2), BM-DKKCSE-1 (3)): Mahsup Et'in her reddinde program ret KODU verir (ileti metni AYNEN) — kâhin koşucusu ret nedenini koddan okur.
    if (row.status !== "issued") throw new HttpError(409, "Yalnız kaydedilmiş fatura mahsup edilir.", { code: "offset-not-issued" });
    if (!sideOfKind(row.kind)) throw new HttpError(409, "İade faturası mahsup edilmez; iade zaten asıl faturayı kapatır.", { code: "offset-return-invoice" });
    if (row.planId) throw new HttpError(409, PLANNED_OFFSET, { code: "offset-planned" });
  };
  // Mahsupta kullanılabilecek karşı belgeler: aynı carinin karşı yöndeki açık faturaları ve kapanmamış Alacak/Borç Yaz satırları.
  function offsetCandidates(row, user) {
    offsetTarget(row);
    const side = sideOfKind(row.kind);
    const state = paymentStates([row]).get(row.id);
    const counterKinds = side === "sale" ? ["purchase"] : ["sale", "smm"];
    const rows = store.all(`${INVOICE_SQL} WHERE i.account_id = ? AND i.status = 'issued' AND i.kind IN (${counterKinds.map(() => "?").join(", ")}) ORDER BY i.issue_date, i.created_at`, row.accountId, ...counterKinds);
    const states = paymentStates(rows);
    // S230 = A: karşı faturanın SINIRI (open) kendi açığı — bugünkü gibi; formun gösterdiği / önerdiği shownOpen (Mevcut Borç kartının aldığı kısım düşülmüş).
    const invoices = rows
      .map(item => ({ item, state: states.get(item.id) }))
      .map(({ item, state }) => ({ ...shape(item, state), open: state?.open ?? 0 }))
      .filter(item => item.open > 0.004 && !item.planId)
      .map(item => ({ id: item.id, number: item.number, displayNo: item.displayNo, kindLabel: item.kindLabel, issueDate: item.issueDate, tryPayable: item.tryPayable, open: item.open, shownOpen: item.inPlan > 0.005 ? roundMoney(item.open - item.inPlan) : item.open }));
    const used = entryOffsets(store, row.accountId);
    const entryKind = side === "sale" ? "credit" : "debt";
    // 2.5.4 D1 (S-KD3-3 = a: devirli = devirsiz): devrin fatura kaleminde kalan, karşı faturadaki gibi kalemin kendi açığıdır (tek borç sırasından; şüpheli payı içinde, tahsilatı düşülmüş).
    // Şüpheli payın kendi satırı aday değildir: fatura payının tutarı kalemin açığındadır, ikinci kez mahsup edilirdi; taksit kartının payı taksitlerindedir — taksit devirsizde de aday değildir.
    let rowsOfKind = store
      .all("SELECT id, kind, amount, date, note FROM account_entries WHERE account_id = ? AND source = '' AND kind = ? ORDER BY date, created_at", row.accountId, entryKind)
      .filter(entry => !invoiceShareKey(entry.id) && !cardShareKey(entry.id) && !isSummaryRow(entry.id));
    const past = hasHistory(store);
    const devirStates = past || rowsOfKind.some(entry => invoiceItemKey(entry.id)) ? devirStatesOf(row.accountId) : null;
    if (past) rowsOfKind.push(...reopenedOf(store, row.accountId, devirStates).filter(item => item.kind === entryKind));
    // 2.5.8 (ET-47; S-258-13 = A, devirli = devirsiz): geçen yılın faturası numarasıyla ve belge günüyle; geçen yılın Alacak / Borç Yaz'ı mahsupları düşülmüş TAM tutarıyla (31.12'de başka belgeye
    // netleşmiş kısmı da serbesttir, mahsup o netleşmeyi çözer).
    const history = past ? readHistory(store, row.accountId) : null;
    if (history) {
      const bySource = new Map(rowsOfKind.map(entry => [sourceOf(entry.id), entry]));
      const manual = pastManualEntries(store, row.accountId, entryKind);
      for (const old of manual) {
        const written = bySource.get(sourceOf(old.id));
        if (written) Object.assign(written, { amount: old.amount, date: old.date, note: "" });
        else rowsOfKind.push({ ...old, note: "" });
      }
      // S-258-57 = A: devrin öbür satırları (iade belgesi, fazla ödeme; Borç Yaz'ın şüpheli payı) devredilmemiş dosyada aday değildir. Pay, tam tutarıyla listelenen Borç Yaz'ın içindedir.
      const old = new Set(manual.map(entry => sourceOf(entry.id)));
      rowsOfKind = rowsOfKind.filter(entry => !entry.id.startsWith("devir-") || invoiceItemKey(entry.id) || old.has(sourceOf(entry.id)));
    }
    // S-258-7 = A: taksit indirimi kartın taksitlerinden düşmüştür, başka belgeye mahsup edilmez (edilirse kart sessizce indirimsiz kalırdı).
    if (entryKind === "credit") rowsOfKind = rowsOfKind.filter(entry => !store.get("SELECT 1 AS found FROM audit_events WHERE entity_id = ? AND type = 'account.discount.spread' LIMIT 1", sourceOf(entry.id)));
    const kinds = new Map((history?.invoices || []).map(doc => [doc.id, doc.kind]));
    const shapeEntry = entry => {
      const left = roundMoney(Number(entry.amount) - (used.get(sourceOf(entry.id)) || 0));
      if (!invoiceItemKey(entry.id)) return { ...entry, label: entryKind === "credit" ? "Alacak Yaz" : "Borç Yaz", left };
      const doc = kalemBelgesi(entry.note);
      const title = INVOICE_KINDS[kinds.get(sourceOf(entry.id)) || (entryKind === "credit" ? "purchase" : "sale")].label;
      return { ...entry, label: `${title} ${doc.no}`.trim(), date: doc.date || entry.date, note: "", left: devirStates ? devirStates.get(entry.id)?.remaining || 0 : left };
    };
    const entries = rowsOfKind.map(shapeEntry).filter(entry => entry.left > 0.004).sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
    const offsets = store.all(`${OFFSET_SQL} WHERE invoice_id = ? OR (counter_type = 'invoice' AND counter_id = ?) ORDER BY date, created_at`, row.id, row.id).map(offset => ({ ...offset, label: offsetLabel(offset.invoiceId === row.id ? offset : { ...offset, counterType: "invoice", counterId: offset.invoiceId, field: "invoice_id" }) }));
    // open: Mahsup sınırı (faturanın kendi açığı; DEĞİŞMEZ). suggest: formun önerdiği ve "Açık tutar" diye gösterdiği — GÖSTERİLEN açık (S230 = A).
    return { invoiceId: row.id, open: state?.open ?? row.tryPayable, suggest: shownState(row, state)?.open ?? row.tryPayable, side, invoices, entries, offsets, canManage: canUser(user, "invoices.manage") };
  }
  function addOffset(user, row, body) {
    offsetTarget(row);
    const counterType = String(body.counterType || "") === "entry" ? "entry" : "invoice";
    const counterId = limited(body.counterId, 120, "Karşı belge");
    if (!counterId) throw new HttpError(400, "Mahsup edilecek karşı belge seçilmedi.", { code: "offset-counter-missing" });
    const amount = roundMoney(parseAmount(body.amount));
    if (!(amount > 0)) throw new HttpError(400, "Mahsup tutarı sıfırdan büyük olmalı.", { code: "offset-amount-invalid" });
    const date = period ? period.movementDate(body) : (body.date ? String(body.date).slice(0, 10) : today());
    const note = limited(body.note, 300, "Açıklama");
    assertOffset(user, row, { counterType, counterId, amount, date });
    const id = newId("offset");
    store.tx(() => {
      if (counterType === "entry") openReopened(store, bank, row.accountId, counterId, { userId: user.id, at: now(), lock: period?.lockedUntil?.() || "" });
      store.run("INSERT INTO invoice_offsets (id, account_id, invoice_id, counter_type, counter_id, amount, date, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, row.accountId, row.id, counterType, counterId, amount, date, note, user.id, now());
      audit(user, "invoice.offset", row.id, { number: row.number, counterType, counterId, amount, date, note });
    });
    publish(user, { kind: "invoices", invoiceId: row.id, accountId: row.accountId });
    publish(user, { kind: "accounts", accountId: row.accountId });
    return id;
  }
  /** Mahsup bugünkü açık tutarlara ve tarihlere sığıyor mu (Mahsup Et ve Silinenler'den geri yükleme). */
  function assertOffset(user, row, { counterType, counterId, amount, date }) {
    if (isSummaryRow(counterId)) throw new HttpError(409, "Devrin özet satırı mahsup edilemez; listeden açık kalemi seçin.", { code: "offset-devir-summary" });
    const candidates = offsetCandidates(row, user);
    if (counterType === "invoice" && store.get("SELECT plan_id AS planId FROM invoices WHERE id = ? AND account_id = ?", counterId, row.accountId)?.planId) throw new HttpError(409, PLANNED_OFFSET, { code: "offset-planned" });
    const counter = (counterType === "invoice" ? candidates.invoices : candidates.entries).find(item => item.id === counterId);
    if (!counter) throw new HttpError(409, counterType === "invoice" ? "Karşı fatura bu carinin açık, karşı yöndeki faturası olmalı." : "Karşı satır bu carinin kapanmamış Alacak/Borç Yaz satırı olmalı.", { code: "offset-counter-not-open" });
    const counterLeft = counterType === "invoice" ? counter.open : counter.left;
    const cards = seesPlans(user);
    if (amount > candidates.open + 0.004) throw new HttpError(409, `Mahsup tutarı faturanın açık tutarını (${tl(cards ? candidates.open : candidates.suggest)}) aşamaz.`, { code: "offset-exceeds-open" });
    if (amount > counterLeft + 0.004) throw new HttpError(409, `Mahsup tutarı karşı belgenin kalanını (${tl(cards ? counterLeft : counter.shownOpen ?? counterLeft)}) aşamaz.`, { code: "offset-exceeds-counter" });
    if (date < row.issueDate || (counterType === "invoice" && date < counter.issueDate) || (counterType === "entry" && date < counter.date)) throw new HttpError(409, "Mahsup tarihi iki belgenin tarihinden önce olamaz.", { code: "offset-date-before" });
  }
  function removeOffset(user, row, offsetId) {
    const offset = store.get(`${OFFSET_SQL} WHERE id = ? AND (invoice_id = ? OR (counter_type = 'invoice' AND counter_id = ?))`, limited(offsetId, 120, "Mahsup"), row.id, row.id);
    if (!offset) throw new HttpError(404, "Mahsup fişi bulunamadı; kaldırılmış olabilir.");
    period?.assertOpen(offset.date, "Bu mahsup");
    const cards = store.tx(() => {
      // 2.5.8 (S-258-34 = A): mahsup Silinenler'de durur; aynı gün, tutar ve karşı belgeyle geri kurulur.
      const { __rowid: rowid, ...raw } = store.get("SELECT rowid AS __rowid, * FROM invoice_offsets WHERE id = ?", offset.id);
      const owner = raw.invoice_id === row.id ? row : invoiceRow(raw.invoice_id);
      trash?.add({
        kind: "invoice-offset",
        ref: offset.id,
        title: `${displayNo(owner)} ↔ ${offsetLabel(offset)}`,
        detail: [parseJson(owner.partyJson, {}).name || owner.accountName, tl(offset.amount), dayText(offset.date)].filter(Boolean).join(" · "),
        payload: { offset: raw, rowid },
        user,
      });
      store.run("DELETE FROM invoice_offsets WHERE id = ?", offset.id);
      audit(user, "invoice.offset.removed", row.id, { number: row.number, offsetId: offset.id, amount: offset.amount, counterType: offset.counterType, counterId: offset.counterId });
      return returnRecut()?.settleAfter(user, row.accountId, offset.createdAt, `Mahsup kaldırıldı ${row.number}`) || [];
    });
    for (const planId of cards) publish(user, { kind: "plans", planId });
    publish(user, { kind: "invoices", invoiceId: row.id, accountId: row.accountId });
    publish(user, { kind: "accounts", accountId: row.accountId });
  }
  /** Kaldırılan mahsup Silinenler'den geri kurulur: Mahsup Et'in denetimleriyle, kendi günü ve yazım anıyla. */
  function restoreOffset(user, item, { offset, rowid }) {
    // Devredilmiş ya da kilitli yılın mahsubunda neden dönemdir (faturası da arşivdedir).
    period?.restoreDate(offset.date, "Bu mahsup");
    const gone = id => store.get("SELECT title FROM trash WHERE kind = 'invoice' AND ref = ? AND restored_at IS NULL", id)?.title;
    for (const id of [offset.invoice_id, ...(offset.counter_type === "invoice" ? [offset.counter_id] : [])])
      if (!store.get("SELECT 1 AS found FROM invoices WHERE id = ?", id)) throw new HttpError(409, `Mahsup geri yüklenmedi: ${gone(id) ? `${gone(id)} silinmiş. Önce faturayı geri yükleyin.` : "mahsubun faturası artık yok."}`, { code: "offset-restore" });
    const row = invoiceRow(offset.invoice_id);
    try {
      assertOffset(user, row, { counterType: offset.counter_type, counterId: offset.counter_id, amount: offset.amount, date: offset.date });
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      throw new HttpError(error.status, `Mahsup geri yüklenmedi: ${error.message} Gerekiyorsa faturanın kartından yeni mahsup yapın.`, { code: error.extra?.code || "offset-restore" });
    }
    const cards = store.tx(() => {
      if (offset.counter_type === "entry") openReopened(store, bank, row.accountId, offset.counter_id, { userId: user.id, at: now(), lock: period?.lockedUntil?.() || "" });
      const free = Number(rowid) > 0 && !store.get("SELECT 1 AS found FROM invoice_offsets WHERE rowid = ?", rowid);
      const values = { ...(free ? { rowid: Number(rowid) } : {}), ...offset };
      store.run(`INSERT INTO invoice_offsets (${Object.keys(values).join(", ")}) VALUES (${Object.keys(values).map(() => "?").join(", ")})`, ...Object.values(values));
      trash.markRestored(item.id, user);
      audit(user, "invoice.offset.restored", row.id, { number: row.number, offsetId: offset.id, amount: offset.amount, counterType: offset.counter_type, counterId: offset.counter_id });
      return returnRecut()?.settleAfter(user, row.accountId, offset.created_at, `Mahsup geri yüklendi ${row.number}`) || [];
    });
    for (const planId of cards) publish(user, { kind: "plans", planId });
    publish(user, { kind: "invoices", invoiceId: row.id, accountId: row.accountId });
    publish(user, { kind: "accounts", accountId: row.accountId });
    return `Mahsup geri kuruldu: ${displayNo(row)}, ${tl(offset.amount)}. İki belgenin ödenme durumu yeniden hesaplandı.`;
  }
  router.get("/api/workspace/invoices/:id/offsets", async ({ req, res, params }) => {
    const user = requireView(req);
    const view = offsetCandidates(invoiceRow(params.id), user);
    // Kartları görmeyene açık tutar her yerde gösterilen açıktır: farkı, faturanın karttaki payıdır (S-258-19 = A). Sınırı sunucu yine kendi açığından denetler.
    ok(res, seesPlans(user) ? view : { ...view, open: view.suggest, invoices: view.invoices.map(item => ({ ...item, open: item.shownOpen })) });
  });
  router.post("/api/workspace/invoices/:id/offsets", async ({ req, res, params }) => {
    const user = requireManage(req);
    const row = invoiceRow(params.id);
    const body = await readJson(req);
    const offsetId = addOffset(user, row, body);
    ok(res, { ...detail(row.id, user, { payHint: true }), offsetId });
  });
  router.delete("/api/workspace/invoices/:id/offsets/:offsetId", async ({ req, res, params }) => {
    const user = requireManage(req);
    const row = invoiceRow(params.id);
    removeOffset(user, row, params.offsetId);
    ok(res, detail(row.id, user, { payHint: true }));
  });

  // ---------- Belge çıktıları ----------
  const pdfFor = (ids, user) => {
    const s = settings();
    // Belge müşterinindir: basan kişinin yetkisine göre değişmez (fullDetail).
    // e-Belge (kayıtlı, satıcısı biz) PDF'inde de aynı karekod: belgenin XML'inden (karekod.mjs).
    // Bitiş turu (eleştirmen E4, yargıç Y7): karekod yalnız entegratöre ulaşmış belgede (Gönderilecekler'deki numarasız ya da hiç gönderilmemiş
    // belgenin PDF'i resmî görünmesin). E8: karekod şablonsuz XML'den (logo/kaşe gömülü şablon kurulmaz; toplu PDF'te yük).
    const docs = ids.map(id => fullDetail(id, user)).map(doc => (edocEnabled && doc.status === "issued" && doc.profile !== "KAGIT" && ownsDocument(doc) && E_VIEWABLE.has(doc.eStatus) ? { ...doc, karekodText: karekodOf(buildUbl(doc, { variant: "tr" }))?.text || "" } : doc));
    return invoicePdf(docs, { footer: s.defaults.footer, officeName: store.setting("office.name", "") || "", logo: s.seller.logo, signatureArea: s.defaults.signatureArea === true, stamp: s.eView.stamp !== false ? s.seller.stamp : "", stampEfatura: s.eView.stampEfatura === true });
  };
  const safeName = value => String(value || "Fatura").replace(/[^\p{L}\p{N} _.-]+/gu, "-").slice(0, 80);
  router.get("/api/workspace/invoices/:id/fatura.pdf", async ({ req, res, params, url }) => {
    const user = requireView(req);
    const row = invoiceRow(params.id);
    const pdf = pdfFor([row.id], user);
    audit(user, "invoice.pdf", row.id, { number: row.number });
    sendBuffer(res, pdf, { type: "application/pdf", name: `${safeName(row.number || "Taslak Fatura")} ${safeName(parseJson(row.partyJson, {}).name || row.accountName)}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  // Görünüm önizlemesi (Entegratör Ayarları → Görünüm → Önizle): firmanın bilgisiyle ÖRNEK bir e-Fatura (kayıt yazılmaz, numara harcanmaz) ve
  // ekrandaki (kaydedilmemiş olabilir) görünüm seçimleriyle şablon — entegratörün göreceği şablon. Çizimi istemcide hof-xslt.js yapar.
  router.post("/api/workspace/invoices/view-preview", async ({ req, res }) => {
    auth.requirePermission(req, "invoices.settings");
    requireEdoc();
    const body = await readJson(req);
    const s = settings();
    const view = { ...s.eView, ...Object.fromEntries(["logo", "banks", "footer", "stamp", "stampEfatura"].filter(key => body?.eView?.[key] !== undefined).map(key => [key, body.eView[key] === true])), enabled: true };
    const lines = [
      { name: "Örnek Ürün", code: "URN-001", qty: 2, unit: "Adet", unitPrice: 500, discount: 0, net: 1000, vat: 200, vatRate: 20 },
      { name: "Örnek Hizmet", description: "Kalem açıklaması örneği", qty: 1, unit: "Saat", unitPrice: 250, discount: 0, net: 250, vat: 25, vatRate: 10 },
    ];
    const day = today();
    const seller = sellerParty(s);
    const doc = {
      kind: "sale", number: `${s.series.efatura || "EFT"}${day.slice(0, 4)}000000001`, ettn: "00000000-0000-4000-8000-000000000000", issueDate: day, issueTime: "10:30",
      profile: "TEMELFATURA", typeCode: "SATIS", currency: "TRY", pricesIncludeVat: false, lines, payableTotal: 1475, amountInWords: amountInWords(1475, "TRY"),
      seller, party: { name: "Örnek Müşteri A.Ş.", partyKind: "company", taxNo: "1234567890", taxOffice: "Örnek", address: "Örnek Cad. No:1", district: "Merkez", city: "Ankara", country: "Türkiye" },
    };
    const xslt = viewXslt({ logo: s.seller.logo, banks: seller.banks || [], footer: s.defaults.footer, view, stamp: s.seller.stamp, qr: karekodOf(buildUbl(doc, { variant: "tr" }))?.dataUrl || "" });
    ok(res, { xml: buildUbl(doc, { variant: "tr", xslt }), xslt });
  });
  router.get("/api/workspace/invoices/:id/ubl.xml", async ({ req, res, params, url }) => {
    const user = requireView(req);
    requireEdoc();
    const doc = detail(params.id, user);
    if (doc.status !== "issued") throw new HttpError(409, "Yalnız kaydedilmiş faturanın e-Belgesi (UBL-TR XML) üretilir.");
    const xml = ublFor(doc, { variant: url.searchParams.get("peppol") === "1" ? "peppol" : "tr" });
    sendBuffer(res, Buffer.from(xml, "utf8"), { type: "application/xml; charset=utf-8", name: ublFileName(doc, url.searchParams.get("peppol") === "1"), inline: false });
  });
  // ---------- e-Belge: gönder, durum, mükellef, bağlantı ----------
  const sending = new Set();
  // e_at ile updated_at aynı damga: portaldaki taslağın eskidiği (belge taslaktan sonra düzenlendi) updated_at > e_at ile anlaşılır.
  const setE = (user, id, { status, adapter = null, message = "" }, action, extra = {}) => {
    let counted = null;
    store.tx(() => {
      const stamp = now();
      // 2.4.7 E4 (EDM iş ortaklığı): yazımdan ÖNCEKİ durum — kullanım sayacı kabulü (gönderim ya da belirsiz gönderimin kesinleşmesi) ondan anlar.
      const previous = store.get("SELECT e_status AS eStatus, e_adapter AS eAdapter, ettn, profile, e_profile AS eProfile FROM invoices WHERE id = ?", id) || {};
      // adapter: verilmezse (null) e_adapter değişmez; verilirse (boş metin dahil — gönderim izinin geri alınması) yazılır.
      if (adapter !== null) store.run("UPDATE invoices SET e_status = ?, e_adapter = ?, e_message = ?, e_at = ?, updated_at = ? WHERE id = ?", status, adapter, String(message || "").slice(0, 500), stamp, stamp, id);
      else store.run("UPDATE invoices SET e_status = ?, e_message = ?, e_at = ?, updated_at = ? WHERE id = ?", status, String(message || "").slice(0, 500), stamp, stamp, id);
      audit(user, action, id, { status, ...extra });
      counted = countUsage(id, previous, status, action, stamp);
    });
    // S4: işlem bittikten sonra kurulum düzeyindeki kullanım defterine (düşerse iz şirket dosyasında kalır; açılışta / özette tamamlanır).
    if (counted) edocUsage?.add(counted);
    publish(user, { kind: "invoices", invoiceId: id });
  };
  // 2.4.7 E4: EDM'nin kabul ettiği gönderim sayacı (kural lib/einvoice/kullanim.mjs). setE'nin işleminde: durum yazımı ile şirket dosyasındaki iz birlikte
  // yazılır ya da ikisi de geri alınır; eklenen iz satırı döner (setE onu işlemden sonra kullanım defterine ekler). Ay: gönderimin ayı (S1).
  function countUsage(id, previous, status, action, stamp) {
    if (!usageTransition({ action, previous, status })) return null;
    const history = store.all(`SELECT type, payload_json AS payload, created_at AS at FROM audit_events WHERE entity_id = ? AND type IN (${ATTEMPT_EVENTS.map(() => "?").join(", ")}) ORDER BY rowid`, id, ...ATTEMPT_EVENTS).map(row => ({ ...row, payload: parseJson(row.payload, {}) }));
    const decision = usageDecision({ action, previous, status, at: stamp, history, since: usageSinceOf(store) });
    if (!decision.count) return null;
    const profile = previous.profile === "KAGIT" ? previous.eProfile : previous.profile;
    return recordUsage(store, { ettn: previous.ettn, env: liveEnv(settings()) ? "live" : "test", profile, at: decision.at, invoiceId: id, source: action });
  }
  // Entegratörde bulunmayan belge (Durum Sorgula → EDM "Fatura bulunamadı"): e-Belge durumundan çıkar, yeniden gönderilebilir.
  // keepVersion (2.5.5 G2): Düzenle'nin kendi temizliği belgenin sürümünü değiştirmez — Kasa / stok sorusunu onaylayan kullanıcının ikinci gönderimi geçer.
  const clearE = (user, id, message, { keepVersion = false } = {}) => {
    store.tx(() => {
      const stamp = now();
      store.run("UPDATE invoices SET e_status = 'none', e_adapter = '', e_message = ?, e_at = ?, updated_at = CASE WHEN ? THEN updated_at ELSE ? END WHERE id = ?", String(message || "").slice(0, 500), stamp, keepVersion ? 1 : 0, stamp, id);
      audit(user, "invoice.e.status", id, { status: "none", missing: true });
    });
    publish(user, { kind: "invoices", invoiceId: id });
  };
  // Faturadan doğan satırların açıklamasındaki "(gönderilecek)" yer tutucusu verilen numarayla değişir (cari ekstre,
  // stok kartı, taksit kartı, çek/senet ve Kasa aynı numarayı gösterir).
  const PENDING_TAG = "(gönderilecek)";
  // Yalnız açıklama (note) değişir: para satırının parası ve işlem başlığı değişmez (K6 (c): para alanı olmayan kolon).
  function renumberNotes(id, number) {
    store.run("UPDATE account_entries SET note = REPLACE(note, ?, ?) WHERE source = 'invoice' AND source_id = ?", PENDING_TAG, number, id);
    store.run("UPDATE stock_moves SET note = REPLACE(note, ?, ?) WHERE invoice_id = ?", PENDING_TAG, number, id);
    store.run("UPDATE plans SET note = REPLACE(note, ?, ?) WHERE invoice_id = ?", PENDING_TAG, number, id);
    store.run("UPDATE cheques SET note = REPLACE(note, ?, ?) WHERE invoice_id = ?", PENDING_TAG, number, id);
    store.run("UPDATE account_entries SET note = REPLACE(note, ?, ?) WHERE source = 'cheque' AND source_id IN (SELECT id FROM cheques WHERE invoice_id = ?)", PENDING_TAG, number, id);
    // Dar kontrol 2.4.3 (ek 3): Banka → Ters Kaydet'in iade faturası numarasız ertelenirse (O1) banka işleminin açıklaması da "(gönderilecek)"
    // yazar; numara verilince o da değişir (açıklama para alanı değildir — K6).
    store.run("UPDATE fin_events SET description = REPLACE(description, ?, ?) WHERE invoice_id = ? AND instr(description, ?) > 0", PENDING_TAG, number, id, PENDING_TAG);
  }
  // Dar kontrol 2 (B3 + K12): gönderim isteği EDM'ye kesin ulaşmadı (bağlantı kurulamadı) — bu istekte verilen numara geri bırakılır. Koşullar (hepsi
  // işlem içinde): belge hâlâ o numarada, gönderilmemiş (durum none), numara serinin + yılın SON numarası (başka belge araya girdiyse bırakılmaz:
  // seride boşluk olmaz; belge numaralı, gönderilmemiş kalır). Açıklamalardaki numara "(gönderilecek)" yer tutucusuna döner (renumberNotes'un tersi).
  // 2.4.4 (31d E1): adapter — gönderim izinden önceki entegratör izi; numara bırakılırken aynı işlemde geri yazılır (istek EDM'ye ulaşmadı).
  function releaseNumber(user, id, number, error, { adapter = "" } = {}) {
    const released = store.tx(() => {
      const row = store.get("SELECT status, series, year, seq, number, profile, e_status AS eStatus FROM invoices WHERE id = ?", id);
      if (!row || row.status !== "issued" || !number || row.number !== number || !(row.seq > 0) || (row.eStatus || "none") !== "none" || row.profile === "KAGIT") return false;
      const top = store.get("SELECT MAX(seq) AS n FROM invoices WHERE series = ? AND year = ? AND seq > 0", row.series, row.year)?.n;
      if (top !== row.seq) return false;
      const message = `${String(error?.message || error).slice(0, 300)} Belge EDM'ye ulaşmadı; numara verilmedi, Gönderilecekler'de bekliyor.`;
      store.run("UPDATE invoices SET seq = 0, number = '', e_status = 'waiting', e_adapter = ?, e_profile = ?, e_message = ? WHERE id = ?", adapter, row.profile, message, id);
      for (const [table, where] of [["account_entries", "source = 'invoice' AND source_id = ?"], ["stock_moves", "invoice_id = ?"], ["plans", "invoice_id = ?"], ["cheques", "invoice_id = ?"], ["account_entries", "source = 'cheque' AND source_id IN (SELECT id FROM cheques WHERE invoice_id = ?)"]]) {
        store.run(`UPDATE ${table} SET note = REPLACE(note, ?, ?) WHERE ${where} AND instr(note, ?) > 0`, number, PENDING_TAG, id, number);
      }
      store.run("UPDATE fin_events SET description = REPLACE(description, ?, ?) WHERE invoice_id = ? AND instr(description, ?) > 0", number, PENDING_TAG, id, number);
      audit(user, "invoice.unnumbered", id, { number, reason: "integrator-unreachable" });
      return true;
    });
    if (released) {
      if (error && typeof error === "object") {
        error.message = `${String(error.message || "").replace(/\s+$/, "")} Belge EDM'ye ulaşmadı; numara verilmedi, Gönderilecekler'de bekliyor.`;
        if (error.extra && typeof error.extra === "object") error.extra.released = true;
        else error.released = true;
      }
      publish(user, { kind: "invoices", invoiceId: id });
    }
    return released;
  }
  // Sonra gönderilecek (ya da listeden silinip yeniden gönderilen) belgeye e-Belge numarası: gönderim anında, serinin
  // sırasıyla. Belge serideki son gönderilen belgeden eski tarihliyse gönderilmez (VUK 231 / GİB: numara ve tarih sırası).
  // lastOf (isteğe bağlı): aynı turda birçok belge için serinin son numaralı belgesini bir kez okuyan önbellek (Tümünü Gönder).
  function sendBlockOf(row, lastOf = null) {
    if (!["waiting", "withdrawn"].includes(row.eStatus) || row.status !== "issued") return "";
    const profile = row.eStatus === "withdrawn" ? row.eProfile : row.profile;
    if (!profile || profile === "KAGIT") return "";
    const series = seriesFor(row.kind, profile, settings());
    const year = Number(row.issueDate.slice(0, 4));
    const read = () => lastIssued(series, year);
    const last = lastOf ? lastOf(`${series}|${year}`, read) : read();
    if (!(last && last.issueDate > row.issueDate)) return "";
    // Gözden geçirme 2.4.3 (S1): kalıcı engel — iletisi çıkış yollarını düğme adlarıyla söyler. Dar kontrol 2 (B7): yalnız gerçekten açık olan yol —
    // Listeden Sil yalnız Gönderilecekler'deki belgede ve Müşteri Fişi serisinin sırası (K31: son fişten eski tarihli belgeye fiş numarası verilmez)
    // izin veriyorsa önerilir; değilse yalnız İptal Et.
    const paper = paperSeriesOf(row.kind, settings());
    // 2.4.4: kâğıt serisinin son VERİLMİŞ numarası (seriden ayrılmış numara dahil; lastIssued) — bırakma kaydındaki kuralla aynı.
    const readPaper = () => lastIssued(paper, year);
    // 2.4.4 (MM4): kâğıt makbuz yalnız arıza / bakım hâlinde düzenlenir (509 VUK GT V.7) — sıra sorununun çıkış yolu olarak önerilmez; makbuzda yalnız İptal Et.
    const offerPaper = row.eStatus === "waiting" && row.kind !== "smm";
    const lastPaper = offerPaper ? (lastOf ? lastOf(`${paper}|${year}`, readPaper) : readPaper()) : null;
    const withdrawOpen = offerPaper && !(lastPaper && lastPaper.issueDate > row.issueDate);
    const head = `${series} serisinde son gönderilen belge ${last.number} ${dayText(last.issueDate)} tarihli; bu belge (${dayText(row.issueDate)}) daha eski tarihli olduğu için e-Belge olarak gönderilemez.`;
    return withdrawOpen
      ? `${head} “${paperNameOf(row.kind).button}” ile ${paperNameOf(row.kind).number} bırakın ya da İptal Et ile iptal edip bugünün tarihiyle yeniden kesin.`
      : `${head} İptal Et ile iptal edip bugünün tarihiyle yeniden kesin.`;
  }
  // Dar kontrol 2.4.3 (O3): belgeye özgü, kullanıcı müdahalesi olmadan düzelmeyecek gönderim engelleri KALICIDIR — aynı serinin yeni belgelerini
  // bekletmez, Tümünü Gönder her turda yeniden denemez:
  //   chronology        seride daha yeni tarihli numara verilmiş (sendBlockOf);
  //   buyer-is-efatura  alıcı e-Fatura mükellefi; numarasız e-Arşiv belge bu seride hiç gönderilemez (İptal Et, yeniden kes: e-Fatura).
  // Düzeltilebilir belge/alıcı bilgisi (buyer-incomplete, buyer-alias, einvoice-type-mix, einvoice-return-reference), bağlantı, oturum ve ayar
  // hataları GEÇİCİDİR: belge düzeltilince AYNI seride numara alır, daha yeni belge önüne geçmemeli (B1).
  //   einvoice-paper-receipt  kâğıt makbuz olarak bırakılmış makbuz (MM4 alt kararı; paperReceiptBlockOf).
  const PERMANENT_SEND_CODES = new Set(["chronology", "buyer-is-efatura", "einvoice-paper-receipt"]);
  // Bağlantı / entegratör hesabı hatası bütün belgelerde aynı düşer: Tümünü Gönder ilk görüldüğünde durur, kalanlara numara verilmez (BİLGİ, r7).
  // integrator-reference (2.4.4 madde 22): entegratör belgeyi başka numarayla kaydetti — kendi numarasını veriyorsa kalan belgeler de ayrışırdı.
  const TURN_STOP_CODES = new Set(["integrator-unreachable", "integrator-url", "integrator-credentials", "integrator-login", "integrator-reference"]);
  const UNREACHABLE_TEXT = "EDM'ye ulaşılamadı; bağlantı gelince yeniden deneyin.";
  const LOGIN_REJECTED_TEXT = "Entegratör girişi reddedildi (kullanıcı adı/parola). Kalan belgelere numara verilmedi; Entegratör Ayarları'nı düzeltip yeniden deneyin.";
  // Dar kontrol 2.4.3 (ek 1): entegratör GİRİŞİ reddedildi mi (yanlış kullanıcı adı/parola, hesap)? EDM girişte de "isteği reddetti" der; ayıran
  // adımdır (stage: login). Mükellef sorgusundan sarılarak gelen hata (buyer-check-failed) da sayılır.
  function loginRejected(error) {
    const extra = error?.extra || {};
    const code = extra.code || error?.code || "";
    const stage = extra.stage || error?.stage || "";
    if (code === "integrator-login") return true;
    if (code === "buyer-check-failed") return extra.stage === "login" && ["integrator-rejected", "integrator-login"].includes(extra.cause);
    return stage === "login" && code === "integrator-rejected";
  }
  const withdrawnText = kind => `Gönderilmedi: belge gönderim sürerken ${paperNameOf(kind).name} olarak bırakıldı.`;
  const ALREADY_SENT_TEXT = "Bu belge başka oturumda gönderildi.";
  // O3: alıcısı e-Fatura mükellefi olarak işaretlenmiş (Mükellef Sorgula ya da gönderimdeki sorgu) carinin numarasız e-Arşiv belgesi. Kalıcı:
  // e-Arşiv olarak hiç gönderilemez. Belgedeki numara carinin şimdiki numarasıyla aynıysa (sorgunun cariyi işaretleme koşulu) anlaşılır.
  // Dar kontrol 2.4.3 (ek 2): belgedeki alıcı numarası carinin şimdiki numarasından farklıysa cari işaretlenmez; o numaranın mükellefiyeti
  // entegratörün son sorgu sonucundan (registry) okunur — turda kalıcı sayılan engel kartta da kalıcı görünür, yeni belgeleri bekletmez.
  // Kayıt: her mükellef sorgusu (gönderim öncesi denetim, Mükellef Sorgula) numaranın son sonucunu yazar; mükellef değil diyen sorgu siler.
  const REGISTRY_KEY = "einvoice.taxpayers";
  const REGISTRY_MAX = 5000;
  const taxDigits = value => String(value || "").replace(/\D/g, "");
  // Dar kontrol 2 (B4): kayıt defteri (5.000'e dek numara, ~150 KB JSON) her satırda yeniden ayrıştırılıyordu (olderPending / buyerBlockOf; 1.500
  // bekleyen + 5.000 kayıtta Kaydet ve Gönder 2,6 sn). Ayrıştırılmış hâl, ayardaki metin değişmedikçe yeniden kullanılır (metin karşılaştırması
  // geri yükleme / şirket değişimini de yakalar). Dönen nesne değiştirilmez (noteTaxpayer kopyasını değiştirir).
  // Aynı eşzamanlı adım (tek bir döngü: liste, tur ön taraması, olderPending) ayar satırını da bir kez okur (registryMemo; adım bitince — mikro
  // görevde — düşer, sonraki istek yeniden okur).
  let registryCache = { raw: null, value: {} };
  let registryMemo = null;
  function registryOf() {
    if (registryMemo) return registryMemo;
    const raw = store.setting(REGISTRY_KEY, "{}");
    if (raw !== registryCache.raw) registryCache = { raw, value: parseJson(raw, {}) || {} };
    registryMemo = registryCache.value;
    queueMicrotask(() => {
      registryMemo = null;
    });
    return registryMemo;
  }
  function noteTaxpayer(taxNo, registered) {
    const key = taxDigits(taxNo);
    if (![10, 11].includes(key.length)) return;
    const registry = { ...registryOf() };
    if (Boolean(registry[key]) === Boolean(registered)) return;
    if (registered) registry[key] = now();
    else delete registry[key];
    const keys = Object.keys(registry);
    if (keys.length > REGISTRY_MAX) for (const old of keys.sort((a, b) => String(registry[a]).localeCompare(String(registry[b]))).slice(0, keys.length - REGISTRY_MAX)) delete registry[old];
    store.setSetting(REGISTRY_KEY, JSON.stringify(registry));
    registryMemo = null;
  }
  // pre (isteğe bağlı; B4): satırla birlikte okunmuş alıcı bilgisi (partyJson, accountFound, accountTaxNo, accountEInvoice) — satır başına sorgu yok.
  function buyerBlockOf(row, pre = null) {
    if (row.status !== "issued" || row.eStatus !== "waiting" || row.profile !== "EARSIVFATURA" || row.kind === "purchase" || row.kind === "sale_return") return "";
    const partyJson = pre ? pre.partyJson : store.get("SELECT party_json AS partyJson FROM invoices WHERE id = ?", row.id)?.partyJson;
    const partyTaxNo = taxDigits(parseJson(partyJson, {})?.taxNo);
    if (![10, 11].includes(partyTaxNo.length) || partyTaxNo === "11111111111" || partyTaxNo === "2222222222") return "";
    const account = !row.accountId ? null : pre ? (pre.accountFound ? { taxNo: pre.accountTaxNo, eInvoice: pre.accountEInvoice } : null) : store.get("SELECT tax_no AS taxNo, e_invoice AS eInvoice FROM accounts WHERE id = ?", row.accountId);
    if (account && partyTaxNo === taxDigits(account.taxNo)) {
      return Number(account.eInvoice) === 1 ? "Alıcı e-Fatura mükellefi (cari kartında işaretli); bu belge e-Arşiv olarak gönderilemez (GİB). İptal Et ile iptal edip yeniden kesin: e-Fatura olarak kesilir. Mükellefiyet bilgisi yanlışsa cari kartında Mükellef Sorgula ile yenileyin." : "";
    }
    return registryOf()[partyTaxNo] ? `Belgedeki alıcı numarası (${partyTaxNo}) e-Fatura mükellefine ait; bu belge e-Arşiv olarak gönderilemez (GİB). İptal Et ile iptal edin; alıcı firmanın carisini VKN'siyle açıp faturayı ona e-Fatura olarak kesin.` : "";
  }
  // O1: aynı serinin (seri + yıl), verilen tarihten ESKİ tarihli, gönderilebilir (kalıcı engelsiz) numarasız bekleyenlerinin sayısı. Bütün numara
  // verme yolları bunu sorar: kayıtta numara (writeIssued) ve gönderimde numara (numberForSend). Aynı gün sırayı bozmaz (kronoloji katı: tarih).
  // Dar kontrol 2 (B4): tek sorgu — serinin son numaralı belgesinden ESKİ bekleyen zaten kalıcı engellidir (sendBlockOf), sayılmaz: tarih aralığı o
  // belgenin tarihinden başlar (çoğunlukla yakın bir gün; tarih dizini). Alıcı bilgisi aynı sorguda gelir; satır başına sorgu ve ayrıştırma yok.
  function olderPending(series, year, date, exceptId = "") {
    const s = settings();
    const last = lastIssued(series, year);
    const floor = last && last.issueDate > `${year}-01-01` ? last.issueDate : `${year}-01-01`;
    if (floor >= date) return 0;
    const rows = store.all(`SELECT i.id, i.kind, i.status, i.profile, i.e_status AS eStatus, i.issue_date AS issueDate, i.account_id AS accountId, i.party_json AS partyJson, a.id AS accountFound, a.tax_no AS accountTaxNo, a.e_invoice AS accountEInvoice FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id WHERE i.issue_date >= ? AND i.issue_date < ? AND i.status = 'issued' AND i.e_status = 'waiting' AND i.profile <> 'KAGIT' AND i.id <> ?`, floor, date, exceptId || "");
    return rows.filter(row => row.profile && seriesFor(row.kind, row.profile, s) === series && !buyerBlockOf(row, row)).length;
  }
  const orderText = (count, where) => `Bu seride daha eski tarihli gönderilmemiş ${count.toLocaleString("tr-TR")} belge var; GİB sıra kuralı gereği önce onlar gönderilmeli. ${where} — Tümünü Gönder ile eskiden yeniye gönderin.`;
  // Kayıtta numarası ertelenen belgenin yanıtı (autoSend yerine): hata değil, belge Gönderilecekler'de numarasız bekler.
  // Dar kontrol 2.4.3 (ek 1, kâhin BEKLENEN-AG): kayıtta hemen gönderilecek belge (Kaydet ve Gönder; otomatik gönderim açıkken Kaydet / Seçilenleri
  // Kaydet) için entegratöre erişim ve giriş numara verilmeden denenir; giriş REDDEDİLİRSE ya da EDM'ye ULAŞILAMAZSA belge numara almadan
  // Gönderilecekler'e girer (önceki 2.4.3 H1 davranışı — bugünün belgesi numarasını alıp "Gönderilmedi" bekliyordu — kalktı). Oturum
  // önbellekteyse ağa çıkılmaz.
  // Kayıtta hemen gönderim denenecek mi (entegratöre gidilecek mi)?
  function sendWouldContact(doc, body) {
    if (!edocEnabled || body?.eSend === "later" || !doc.meta?.own || !sendKind(doc.kind, doc.profile) || doc.profile === "KAGIT") return false;
    return body?.eSend === "now" || settings().integrator?.autoSend === true;
  }
  // Dar kontrol 2 (B3): geçerli oturum ve son 5 dk içinde EDM yanıtı varsa giriş yapılmaz (edm.mjs ensureSession); yoksa giriş NUMARADAN ÖNCE.
  async function sendLoginBlock(doc, body) {
    if (!sendWouldContact(doc, body)) return "";
    const s = settings();
    let link;
    try {
      link = integrator(s);
    } catch {
      return "";
    }
    try {
      // 2.4.4 (e-SMM): giriş belgenin servisinde denenir (ESMM → ESmmEDM.svc; adapters.mjs ensureSession).
      await link.ensureSession?.({ invoice: doc });
    } catch (error) {
      if (loginRejected(error)) return { code: "integrator-login", detail: String(error?.message || error).slice(0, 300) };
      if (["integrator-unreachable", "integrator-uncertain"].includes(error?.extra?.code || error?.code)) return { code: "integrator-unreachable", detail: "" };
    }
    return "";
  }
  const loginHoldResult = hold =>
    hold.code === "integrator-unreachable"
      ? { ok: false, pending: true, held: true, code: "integrator-unreachable", number: "", message: "EDM'ye ulaşılamadı; belge numarasız Gönderilecekler'e eklendi, bağlantı gelince Tümünü Gönder ile gönderin." }
      : { ok: false, pending: true, held: true, code: "integrator-login", number: "", message: `Entegratör girişi reddedildi (kullanıcı adı/parola): ${hold.detail} Belge numara verilmeden Gönderilecekler'e eklendi; Entegratör Ayarları'nı düzeltip Tümünü Gönder ile gönderin.` };
  const orderHeldResult = count => ({ ok: false, pending: true, held: true, code: "einvoice-order", number: "", message: orderText(count, "Belge Gönderilecekler'e eklendi") });
  function numberForSend(user, id, { listedOnly = false } = {}) {
    return store.tx(() => {
      const row = invoiceRow(id);
      if (row.status !== "issued" || !["waiting", "withdrawn"].includes(row.eStatus)) return null;
      // O2: Tümünü Gönder'in seçtiği belge sonradan Listeden Silindiyse (Müşteri Fişi) e-Belge olarak gönderilmez.
      if (listedOnly && row.eStatus === "withdrawn") throw new HttpError(409, withdrawnText(row.kind), { code: "einvoice-withdrawn" });
      const paper = paperReceiptBlockOf(row);
      if (paper) throw new HttpError(409, paper, { code: "einvoice-paper-receipt" });
      const block = sendBlockOf(row);
      if (block) throw new HttpError(409, block, { code: "chronology" });
      const buyer = buyerBlockOf(row);
      if (buyer) throw new HttpError(409, buyer, { code: "buyer-is-efatura" });
      const s = settings();
      const profile = row.eStatus === "withdrawn" ? row.eProfile : row.profile;
      const series = seriesFor(row.kind, profile, s);
      const year = Number(row.issueDate.slice(0, 4));
      const older = olderPending(series, year, row.issueDate, row.id);
      if (older) throw new HttpError(409, orderText(older, "Belge Gönderilecekler'de bekliyor"), { code: "einvoice-order", count: older });
      const { seq, number } = nextNumber(series, year, s);
      // Listeden silinip Müşteri Fişi numarası almış belge: fiş numarası "Kâğıt Fatura No" alanında kalır (iz).
      const paperNo = row.eStatus === "withdrawn" && !row.paperNo ? row.number : row.paperNo;
      // 2.4.4: kâğıt numarası seriden ayrılır ama kullanılmış sayılır (FLOOR_KEY) — aynı işlemde; sıradaki belge onu yeniden almaz.
      const leaving = row.eStatus === "withdrawn" && row.seq > 0 && row.number ? row.number : "";
      if (leaving) reserveNumber(row.series, row.year, row.seq, row.number, row.issueDate);
      store.run("UPDATE invoices SET profile = ?, series = ?, year = ?, seq = ?, number = ?, paper_no = ?, e_status = 'none', updated_by = ?, updated_at = ? WHERE id = ?", profile, series, year, seq, number, paperNo, user.id, now(), row.id);
      if (row.eStatus === "waiting") renumberNotes(row.id, number);
      else if (row.number) {
        // Fiş numarasıyla yazılmış açıklamalar e-Belge numarasına döner.
        for (const [table, where] of [["account_entries", "source = 'invoice' AND source_id = ?"], ["stock_moves", "invoice_id = ?"], ["plans", "invoice_id = ?"], ["cheques", "invoice_id = ?"]]) store.run(`UPDATE ${table} SET note = REPLACE(note, ?, ?) WHERE ${where}`, row.number, number, row.id);
        store.run("UPDATE fin_events SET description = REPLACE(description, ?, ?) WHERE invoice_id = ? AND instr(description, ?) > 0", row.number, number, row.id, row.number);
      }
      audit(user, "invoice.numbered", row.id, { number, series, from: row.eStatus, ...(leaving ? { paperNumber: leaving } : {}) });
      return number;
    });
  }
  // draft (İz 7.3, isteğe bağlı): EDM portalına taslak yükle / yenile (LoadInvoice; aynı ETTN ile yeniden yükleme EDM'de içeriği değiştirir —
  // gerçek test ortamında görüldü, docs/kanit/2026-10-16/edm-taslak). Taslaktaki belge "Gönder"le gönderilirken ÖNCE son hâli yüklenir, sonra
  // gönderilir: defterdeki belge ile giden e-Belge aynı kalır. Taslak portaldan gönderilmişse (EDM durumu artık taslak değil) yükleme yapılmaz.
  function preflight(doc, s) {
    const seller = sellerProblems(doc.profile, s);
    if (seller.length) throw new HttpError(409, `Firma bilgisi eksik (Fatura Ayarları): ${seller.join(" ")}`, { code: "seller-incomplete", problems: seller });
    const buyer = partyProblems(doc.party, { profile: buyerProfileOf(doc.profile), role: "buyer", payable: doc.tryPayable });
    if (buyer.length) throw new HttpError(409, `Alıcı bilgisi eksik: ${buyer.join(" ")}`, { code: "buyer-incomplete", problems: buyer });
    const ret = [...returnProblems(doc.profile, doc.kind, doc.returnRef || doc.originalNumber, doc.originalNumber), ...returnRefShape(doc)];
    if (ret.length) throw new HttpError(409, ret.join(" "), { code: "einvoice-return-reference", problems: ret });
    // e-Fatura alıcının posta kutusu etiketi bilinmeden gönderilmez (EDM istemcisi de reddeder ama numara verildikten sonra) — arayüz denemesi.
    if (["TEMELFATURA", "TICARIFATURA"].includes(doc.profile) && !["purchase", "sale_return"].includes(doc.kind) && !String(doc.party?.eAlias || "").trim()) {
      throw new HttpError(409, "Alıcının e-Fatura posta kutusu etiketi bilinmiyor: cari kartında Mükellef Sorgula ile posta kutusunu seçin, sonra bu faturayı Düzenle ile yeniden kaydedip gönderin (belge alıcı bilgisini kaydedildiği anki cari kartından alır). Sorgu alıcının mükellef olmadığını söylerse bu belgeyi İptal Et ile iptal edip Kopyala ile yeniden kesin: e-Arşiv olarak kesilir.", { code: "buyer-alias" });
    }
    const mix = mixProblems(doc.profile, doc.lines || []);
    if (mix.length) throw new HttpError(409, mix.join(" "), { code: "einvoice-type-mix", problems: mix });
  }
  // GİB: e-Fatura mükellefine e-Arşiv kesilemez. Arayüzden gerçek EDM test ortamında görüldü (16.10.2026, docs/kanit/2026-10-16/edm-arayuz): cari
  // kartında mükellefiyet sorgulanmamışsa program alıcıyı e-Arşiv sayar, EDM belgeyi e-Fatura kurallarıyla reddeder ("Geçersiz cbc:ProfileID
  // 'EARSIVFATURA'") ve numara harcanır. e-Arşiv, kimlik numaralı alıcıya gönderilmeden (numara verilmeden) önce mükellefiyet sorulur; mükellefse
  // cari kartı işaretlenir ve gönderim açık iletiyle durur. Sorgu yapılamazsa (bağlantı) gönderim sürer — sonucu entegratör söyler.
  // Gözden geçirme 2.4.3 (B3): numara hemen verilecekse (Kaydet ve Gönder) mükellefiyet KAYITTAN ÖNCE sorulur — önceden TEA numarası verilip gönderim
  // "e-Fatura mükellefi" diye düşüyordu. Sorgu yapılamazsa (bağlantı) kayıt eskisi gibi sürer; gönderimdeki denetim yine koşar.
  async function assertArchiveBuyerBeforeNumber(user, doc, body) {
    if (!edocEnabled || body?.eSend === "later" || doc.profile !== "EARSIVFATURA") return;
    const s = settings();
    let link;
    try {
      link = integrator(s);
    } catch {
      return;
    }
    try {
      await assertNotEFaturaBuyer(user, { profile: doc.profile, kind: doc.kind, party: doc.party, accountId: doc.account?.id || "", number: "" }, link, { beforeSave: true });
    } catch (error) {
      if (error?.extra?.code === "buyer-is-efatura") throw error;
    }
  }
  async function assertNotEFaturaBuyer(user, doc, link, { beforeSave = false } = {}) {
    if (doc.profile !== "EARSIVFATURA" || doc.kind === "purchase" || doc.kind === "sale_return") return;
    const taxNo = String(doc.party?.taxNo || "").replace(/\D/g, "");
    if (![10, 11].includes(taxNo.length) || taxNo === "11111111111" || taxNo === "2222222222") return;
    let result;
    try {
      result = await link.checkUser(taxNo);
    } catch (error) {
      // Dar kontrol turu 3 (B5): sorgu yapılamadıysa (bağlantı, giriş, zaman aşımı) numara verilmeden durulur — mükellefe giden e-Arşiv numarası
      // hiç gönderilemeyecek bir belgede kalmasın. Belge Gönderilecekler'de, numarasız kalır.
      const where = doc.number ? "Belge gönderilmedi" : "Belge numara verilmeden Gönderilecekler'de kaldı";
      // Dar kontrol 2.4.3 (ek 1): sorgu entegratör GİRİŞİ reddedildiği için yapılamadıysa neden açıkça söylenir.
      if (loginRejected(error)) throw new HttpError(502, `Entegratör girişi reddedildi (kullanıcı adı/parola): ${String(error?.message || error).slice(0, 300)} ${where}; Entegratör Ayarları'nı düzeltip yeniden deneyin.`, { code: "integrator-login", stage: "login" });
      throw new HttpError(502, `Alıcının e-Fatura mükellefiyeti entegratöre sorulamadı (${String(error?.message || error).slice(0, 200)}). ${where}; bağlantı düzelince yeniden gönderin.`, { code: "buyer-check-failed", cause: error?.extra?.code || error?.code || "", stage: error?.extra?.stage || error?.stage || "" });
    }
    noteTaxpayer(taxNo, Boolean(result?.registered));
    if (!result?.registered) return;
    // Posta kutusu yalnız tekse kendiliğinden yazılır; birden çoksa kullanıcı cari kartında seçer (yanlış kutuya fatura gitmesin).
    const aliases = result.aliases || [];
    // Dar kontrol turu 3 (B1): sorgulanan numara BELGEDEKİ alıcının numarasıdır; cari kartı yalnız kendi numarası aynıysa işaretlenir. Kimliksiz
    // (perakende) cariye belgede yazılan firma numarası o cariyi e-Fatura mükellefi yapmaz (sonraki kişi satışları yanlış kutuya giderdi).
    const own = doc.accountId ? String(store.get("SELECT tax_no AS taxNo FROM accounts WHERE id = ?", doc.accountId)?.taxNo || "").replace(/\D/g, "") : "";
    if (own === taxNo) {
      // 2.4.3 (uzman UX5): çok posta kutulu mükellefte kullanıcının daha önce seçtiği etiket (listedeyse) korunur; ileti korunan kutuyu söyler,
      // seçim gerekiyorsa bunu söyler (önceden seçili kutu korunsa da "Mükellef Sorgula ile seçin" deniyordu).
      const marked = accounts().taxIdentity.setEInvoice(user, doc.accountId, { registered: true, alias: aliases.length === 1 ? aliases[0] : "", aliases, title: result.title });
      const kept = aliases.length > 1 && marked?.eAlias ? marked.eAlias : "";
      const choose = kept ? ` Önceden seçtiğiniz posta kutusu (${kept}) korundu.` : aliases.length > 1 ? ` Alıcının ${aliases.length} posta kutusu var: cari kartında Mükellef Sorgula ile doğru posta kutusunu seçin.` : "";
      const next = beforeSave ? " Fatura kaydedilmedi, numara harcanmadı; yeniden kaydedin: e-Fatura olarak kesilir." : " Bu belgeyi iptal edip yeniden kaydedin: e-Fatura olarak kesilir.";
      throw new HttpError(409, `Alıcı (${taxNo}) e-Fatura mükellefi; ona e-Arşiv fatura kesilemez (GİB). Cari kartı e-Fatura mükellefi olarak işaretlendi.${choose}${next}`, { code: "buyer-is-efatura", aliases });
    }
    throw new HttpError(409, `Belgedeki alıcı numarası (${taxNo}) e-Fatura mükellefine ait; ona e-Arşiv fatura kesilemez (GİB). Belgedeki numara carinin şimdiki numarasıyla aynı olmadığı için cari kartı işaretlenmedi: alıcı firmanın carisini VKN'siyle açıp faturayı ona e-Fatura olarak kesin; ${beforeSave ? "fatura kaydedilmedi, numara harcanmadı" : "bu belgeyi iptal edin"}.`, { code: "buyer-is-efatura", aliases });
  }
  // Entegratörün yanıtındaki numara / ETTN (adapters.mjs send → reference, uuid) belgeninkinden farklı mı? Fark yoksa "".
  function referenceMismatch(doc, result) {
    const number = String(result?.reference ?? "").trim();
    const uuid = String(result?.uuid ?? "").trim();
    const numberOff = Boolean(number) && number.toUpperCase() !== String(doc.number || "").toUpperCase();
    const uuidOff = Boolean(uuid) && uuid.toLowerCase() !== String(doc.ettn || "").toLowerCase();
    if (!numberOff && !uuidOff) return "";
    const what = [numberOff ? `numarayla (${number})` : "", uuidOff ? `ETTN ile (${uuid})` : ""].filter(Boolean).join(" ve ");
    const next = ["EARSIVFATURA", "ESMM"].includes(doc.profile) ? "Belgeyi İptal Et ile entegratörde ve programda iptal edip yeniden kesin" : "e-Fatura entegratörden iptal edilmez: alıcıyla ve entegratörle görüşün (iade faturası ya da GİB iptal yolu)";
    return `Entegratör belgeyi programdakinden farklı ${what} kaydetti; programdaki numara ${doc.number}, ETTN ${doc.ettn}. Defterdeki belge ile resmî belge ayrıştı. ${next}; sorun sürerse entegratörün seri / numara ayarını sorun.`;
  }
  // 2.4.4 (31d E1; kullanıcı adına 5 dk yetkisiyle karar, 22.10.2026 — en yaygın kalıp: kalıcı niyet kaydı): GÖNDERİM İZİ. Belgeyi entegratörde
  // oluşturabilecek istek (gönderim, ilk taslak yüklemesi) ağa çıkmadan ÖNCE, tek veri tabanı işleminde: belge var olan "sonucu belirsiz" düzenine alınır
  // (e_status none + e_adapter — uncertainSend; yeni durum yok) ve İşlem Geçmişi'ne "gönderim başladı" (SEND_INTENT) yazılır. Yanıt gelmeden program
  // kesilirse (elektrik, çökme) bellekteki kilit gider, iz kalır: yeniden açılışta belge "Sonucu Belirsiz" — Sil / Düzenle / İptal Et kapalı, Durum Sorgula
  // önerilir, yeniden Gönder önce durumu sorar. Kesin sonuç (kabul, ret, belirsiz kopma) izi bugünkü gibi sonuca çevirir (setE); isteğin entegratöre hiç
  // gitmediği bilinen hatada (NOT_SENT, bağlantı hiç kurulamadı) önceki durum ve iz geri yazılır. Yayın yok: iz kendi başına ekranı yenilemez.
  function markSending(user, doc, adapter, { draft = false } = {}) {
    store.tx(() => {
      const stamp = now();
      store.run("UPDATE invoices SET e_status = 'none', e_adapter = ?, e_message = ?, e_at = ?, updated_at = ? WHERE id = ?", adapter, SENDING_TEXT, stamp, stamp, doc.id);
      audit(user, SEND_INTENT, doc.id, { adapter, number: doc.number, ettn: doc.ettn, from: doc.eStatus || "none", ...(draft ? { draft: true } : {}) });
    });
  }
  async function sendInvoice(user, id, options = {}) {
    const release = holdInvoice(id, "sending");
    try {
      return await sendInvoiceOnce(user, id, options);
    } finally {
      release();
    }
  }
  // fresh: belge numarasını bu istekte kayıtta aldı (Kaydet ve Gönder, Seçilenleri Kaydet, otomatik gönderim) — releaseNumber'a bakın.
  async function sendInvoiceOnce(user, id, { draft = false, listedOnly = false, fresh = false } = {}) {
    requireEdoc();
    // Dar kontrol 2.4.3: ağa çıkmadan bilinen sonuçlar önce söylenir (mükellef sorgusu ve numara harcanmaz) — D2: başka oturumda gönderilmiş;
    // O2: Tümünü Gönder sürerken Listeden Silinmiş; O3: alıcı e-Fatura mükellefi (kalıcı); O1: seride daha eski tarihli gönderilebilir bekleyen var.
    // Asıl güvence numberForSend'in işlemi (aynı denetimler, yarışa karşı).
    {
      const row = invoiceRow(id);
      if (row.status === "issued" && !E_SENDABLE.has(row.eStatus || "none")) throw new HttpError(409, `Bu belge zaten entegratöre iletildi (durum: ${E_STATES[row.eStatus] || row.eStatus}). Sonucu Durum Sorgula ile alın.`, { code: "einvoice-already-sent" });
      if (listedOnly && row.status === "issued" && row.eStatus === "withdrawn") throw new HttpError(409, withdrawnText(row.kind), { code: "einvoice-withdrawn" });
      const paper = paperReceiptBlockOf(row);
      if (paper) throw new HttpError(409, paper, { code: "einvoice-paper-receipt" });
      const buyer = buyerBlockOf(row);
      if (buyer) throw new HttpError(409, buyer, { code: "buyer-is-efatura" });
      // Tümünü Gönder (listedOnly) eskiden yeniye gider; O1 orada yalnız numberForSend'in işleminde denetlenir (her belgede bir sorgu: 10.000
      // faturada ~12 ms, 50.000'de ~55 ms ölçüldü).
      if (!listedOnly && row.status === "issued" && ["waiting", "withdrawn"].includes(row.eStatus) && !sendBlockOf(row)) {
        const profile = row.eStatus === "withdrawn" ? row.eProfile : row.profile;
        if (profile && profile !== "KAGIT") {
          const older = olderPending(seriesFor(row.kind, profile, settings()), Number(row.issueDate.slice(0, 4)), row.issueDate, row.id);
          if (older) throw new HttpError(409, orderText(older, "Belge Gönderilecekler'de bekliyor"), { code: "einvoice-order", count: older });
        }
      }
    }
    if (draft) {
      const row = invoiceRow(id);
      // 2.4.4 madde 22: ağa çıkmadan — e-SMM portala taslak olarak yüklenmez (bağdaştırıcının reddi "isteği gitmiş olabilir" sayılıp belgeyi
      // "Sonucu Belirsiz"e düşürürdü).
      if (eProfileOf(row) === "ESMM") throw new HttpError(409, "e-SMM portala taslak olarak yüklenmez; makbuzu e-Belge Gönder ile gönderin.", { code: "einvoice-draft-unsupported" });
      if (settings().eOptions.draftUpload !== true && row.eStatus !== "draft") throw new HttpError(409, "Portala taslak yükleme kapalı (Entegratör Ayarları → Ek Seçenekler).", { code: "einvoice-draft-off" });
    }
    // Bitiş turu Y2: bağlantı (canlı kilidi, kullanıcı adı/parola), firma, alıcı ve iade denetimleri NUMARA VERİLMEDEN önce — gönderilemeyecek
    // belge Gönderilecekler'den çıkıp test serisinden kalıcı numara almasın.
    {
      const s = settings();
      const pre = detail(id, user);
      // Gönderilecekler'den silinmiş (withdrawn) belge KAGIT görünür ama e-Belge profiliyle (eProfile) gönderilir — denetim onu da kapsar (kontrol turu K1).
      const withdrawn = pre.eStatus === "withdrawn";
      if (pre.status === "issued" && (pre.profile !== "KAGIT" || withdrawn)) {
        const clash = Object.entries(s.series).find(([, value]) => TEST_SERIES_SET.has(value));
        if (clash) throw new HttpError(409, `${clash[1]} serisi test ortamına ayrılmıştır; Fatura Ayarları → Seriler'de ${SERIES_LABELS[clash[0]] || clash[0]} serisini değiştirin, sonra gönderin.`, { code: "series-reserved" });
        const link = integrator(s);
        const checked = withdrawn ? { ...pre, profile: invoiceRow(id).eProfile } : pre;
        preflight(checked, s);
        await assertNotEFaturaBuyer(user, checked, link);
        // Dar kontrol 2.4.3 (ek 1): numara entegratör oturumu kurulduktan SONRA verilir — yanlış kullanıcı adı/parola ya da kapalı bağlantıda belge
        // numara almadan Gönderilecekler'de kalır (önceden numara girişten önce veriliyordu; her belge numara alıp düşüyordu).
        if (["waiting", "withdrawn"].includes(pre.eStatus) && link.ensureSession) {
          try {
            // B3: geçerli oturum + yakın zamanda EDM yanıtı varsa yeniden giriş yok (erişim kanıtı); yoksa giriş numaradan önce.
            // 2.4.4 (e-SMM): belgenin servisinde (checked.profile: Müşteri Fişi Olarak Bırakılmış belgede asıl e-Belge profili).
            await link.ensureSession({ invoice: checked });
          } catch (error) {
            if (loginRejected(error)) throw new HttpError(502, `Entegratör girişi reddedildi (kullanıcı adı/parola): ${String(error?.message || error).slice(0, 300)} Belge numara verilmeden Gönderilecekler'de kaldı; Entegratör Ayarları'nı düzeltip yeniden deneyin.`, { code: "integrator-login", stage: "login" });
            throw error;
          }
        }
      }
    }
    const wasWaiting = invoiceRow(id).eStatus === "waiting";
    const numberedNow = Boolean(numberForSend(user, id, { listedOnly })) && wasWaiting;
    const doc = detail(id, user);
    // B3 + K12: numara bu çağrıda (numarasız bekleyene gönderim anında; Listeden Silinmiş fiş değil) ya da bu istekte kayıtta verildiyse, gönderim
    // EDM'ye KESİN ulaşmadığında geri bırakılır.
    const releasable = !draft && doc.eStatus !== "draft" && (fresh || numberedNow);
    if (doc.eTest && liveEnv(settings())) throw new HttpError(409, `${doc.number} test ortamında numara almış bir belgedir; canlı ortamda gönderilmez (seri ${doc.number.slice(0, 3)}). Belgeyi iptal edip yeniden kaydedin: firmanızın serisinden numara alır.`, { code: "einvoice-test-series" });
    if (!doc.canSend) {
      if (doc.profile === "KAGIT") throw new HttpError(409, "Kâğıt belge / müşteri fişi e-Belge olarak gönderilmez.", { code: "einvoice-paper" });
      if (doc.status !== "issued") throw new HttpError(409, "Yalnız kaydedilmiş fatura gönderilir.", { code: "einvoice-not-issued" });
      if (!E_SENDABLE.has(doc.eStatus || "none")) throw new HttpError(409, `Bu belge zaten entegratöre iletildi (durum: ${E_STATES[doc.eStatus] || doc.eStatus}). Sonucu Durum Sorgula ile alın.`, { code: "einvoice-already-sent" });
      throw new HttpError(409, "Bu belge gönderilemez.", { code: "einvoice-not-sendable" });
    }
    const s = settings();
    preflight(doc, s);
    try {
      const link = integrator(s);
      // Önceki gönderimin sonucu belirsizse (Y3/S1) önce sorulur: belge EDM'deyse yeniden gönderilmez (aynı ETTN ikinci kez reddedilir ve belge
      // yanlışlıkla "Hata"ya düşerdi), durum güncellenir; EDM'de yoksa gönderim sürer.
      if (uncertainSend(doc)) {
        try {
          const remote = await link.status({ invoice: doc });
          setE(user, doc.id, { status: remote.status, adapter: link.id, message: remote.message }, "invoice.e.status", { raw: remote.raw || "" });
          return { ...remote, message: `Belge önceki gönderimde entegratöre ulaşmış; yeniden gönderilmedi. ${remote.message}` };
        } catch (error) {
          if (!remoteMissing(error, doc.profile)) throw error;
        }
      }
      if (doc.eStatus === "draft") {
        const remote = await link.status({ invoice: doc });
        if (remote.status !== "draft") {
          setE(user, doc.id, { status: remote.status, message: remote.message }, "invoice.e.status", { raw: remote.raw || "" });
          return { ...remote, message: `Taslak EDM'de artık taslak değil (portaldan gönderilmiş ya da işlenmiş olabilir); durum güncellendi. ${remote.message}` };
        }
      }
      const xml = ublFor(doc, {}, s);
      // 31d E1: portaldaki taslağın gönderimi (durum "draft") izsizdir — belge EDM'de zaten vardır; bir sonraki Gönder durumu sorar (aşağıda).
      if (doc.eStatus !== "draft") markSending(user, doc, link.id, { draft });
      let result;
      try {
        if (draft) result = await link.loadDraft({ invoice: doc, xml });
        else if (doc.eStatus === "draft") {
          await link.loadDraft({ invoice: doc, xml });
          result = await link.sendDraft({ invoice: doc });
        } else result = await link.send({ invoice: doc, xml });
      } catch (error) {
        // Entegratör reddettiyse belge gitmemiştir: "Hata" işlenir, düzeltilip yeniden gönderilir. Bağlantı koptuysa
        // sonuç belirsizdir: durum değişmez (aynı ETTN ikinci kez kabul edilmez; önce Durum Sorgula).
        const code = error?.extra?.code || error?.code || "";
        const rejected = ["integrator-rejected", "integrator-contract", "integrator-alias"].includes(code);
        // Portaldaki taslak reddedilse de taslak olarak kalır (yeniden yüklenir); "Hata"ya düşerse sonraki Gönder taslağı tanımaz.
        // Taslaktaki belgede damga (e_at) değişmez: yenileme başarısızsa portaldaki kopya hâlâ eskidir, "taslak eski" uyarısı kalkmamalı.
        if (doc.eStatus === "draft") {
          store.tx(() => {
            store.run("UPDATE invoices SET e_message = ? WHERE id = ?", String(error?.message || error).slice(0, 500), doc.id);
            audit(user, draft ? "invoice.e.draft-failed" : "invoice.e.send-failed", doc.id, { status: "draft", adapter: link.id, code });
          });
          publish(user, { kind: "invoices", invoiceId: doc.id });
          throw error;
        }
        // Kontrol turu K2: istek gitmiş olabilecek her hata (bağlantı, zaman aşımı, okunamayan yanıt) önceki durum ne olursa olsun (ör. "Hata"dan yeniden
        // gönderim) "belirsiz" yazılır. K5: isteğin hiç gitmediği bilinen hatalar (kanal, adres, kimlik, oturum) belirsiz sayılmaz, durum değişmez.
        // 2.4.2 (kullanıcı denemesi 17.10.2026): EDM "Daha önce gönderdiğiniz bir faturayı tekrar göndermeye çalıştınız" (11048) — numara EDM'de
        // kullanılmış; test hesabı ortak olduğu için çoğunlukla başka firmanın numarası. İleti ne yapılacağını söyler. 2.4.4 (madde 30b): yedekten geri
        // yüklemeden sonra numara yedekten sonra kendi gönderdiğimiz belgenin olabilir (numaralama EDM'den eşitlenmez) — ileti iki seride de bunu söyler.
        if (String(error?.extra?.integratorCode || error?.integratorCode || "") === "11048" && error instanceof Error) {
          // 2.4.4 (31d E1): ileti BU belgenin numarasını / ETTN'sini gösteriyorsa önceki gönderim EDM'ye ulaşmış olabilir (yanıt gelmeden kesilen program;
          // 2.4.3'ten izsiz kalan belge; yedekten geri yüklenen veri). "Hata" yazılmadan önce durum sorulur: EDM bu ETTN'i biliyorsa belge gönderilmiş
          // sayılır (yeniden gönderilmez); bilmiyorsa (bulunamadı) numara başkasınındır — Hata + aşağıdaki ileti; sorulamazsa belge Sonucu Belirsiz kalır.
          if (duplicateNamesOwn(error, doc)) {
            let remote = null;
            let lookup = null;
            try {
              remote = await link.status({ invoice: doc });
            } catch (statusError) {
              if (!remoteMissing(statusError, doc.profile)) lookup = statusError;
            }
            // 31e İNCELE-1: gerçek EDM'nin 11048 iletisi isteğin KENDİ ETTN'ini yankılar (17.10 kaydı: aynı numara, iki koşuda iki ETTN) — "bu belge mi"
            // kararını yalnız durum yanıtı verir. Belge KENDİ ETTN'iyle bulunmadıkça gönderilmiş sayılmaz: yanıttaki ETTN belgeninkiyse gönderildi; başka
            // ETTN ise numara başka belgede (Hata + aşağıdaki ileti); yanıt ETTN taşımıyorsa doğrulanamadı → Sonucu Belirsiz (Durum Sorgula), Hata değil
            // (belge bizimse "İptal Et ile iptal edip yeniden kesin" yönlendirmesi EDM'deki geçerli belgeyi iptal ettirirdi).
            const remoteUuid = String(remote?.uuid || "").toLowerCase();
            if (remote && remoteUuid && remoteUuid === String(doc.ettn || "").toLowerCase()) {
              const message = `${DUPLICATE_FOUND_TEXT} ${remote.message || ""}`.trim();
              setE(user, doc.id, { status: remote.status, adapter: link.id, message }, SEND_DUPLICATE, { adapter: link.id, code: "11048", raw: remote.raw || "" });
              return { ...remote, message };
            }
            if (remote && !remoteUuid) {
              const message = `${error.message} EDM bu numara için bir belge durumu bildirdi (${E_STATES[remote.status] || remote.status}) ama yanıtta belgenin ETTN'i yok; belgenin bu belge olduğu doğrulanamadı. Belge Sonucu Belirsiz olarak kaldı: kartında Durum Sorgula'ya basın; EDM'deki belge bu değilse numara başka bir belgede kullanılmıştır (Fatura Ayarları → Numaralar'dan sıradaki numarayı EDM'deki son numaranın ilerisine alın).`;
              setE(user, doc.id, { status: "none", adapter: link.id, message }, SEND_DUPLICATE, { adapter: link.id, code: "11048", unresolved: true, unverified: true, raw: remote.raw || "" });
              throw new HttpError(409, message, { code: "einvoice-duplicate-unverified", integratorCode: "11048" });
            }
            if (lookup) {
              const message = `${error.message} Bu numara ve ETTN'li belge EDM'ye önceki bir gönderimde ulaşmış olabilir; durumu EDM'ye sorulamadı (${String(lookup?.message || lookup).slice(0, 200)}). Belge Sonucu Belirsiz olarak kaldı: kartında Durum Sorgula'ya basın.`;
              setE(user, doc.id, { status: "none", adapter: link.id, message }, SEND_DUPLICATE, { adapter: link.id, code: "11048", unresolved: true });
              if (lookup instanceof Error) lookup.message = message;
              throw lookup;
            }
          }
          const testDoc = TEST_SERIES_SET.has(String(doc.number || "").slice(0, 3));
          error.message = `${error.message} ${testDoc
            ? "Bu numara EDM'de daha önce kullanılmış: test hesabı ortaktır, başka bir firma aynı numarayı kullanmış olabilir ya da yedekten geri yükleme yaptıysanız bu numarayla yedekten sonra siz göndermiş olabilirsiniz. Bu belgeyi İptal Et ile iptal edip yeniden kesin; yeni belge bir sonraki numarayı alır (gerekirse Entegratör Ayarları → Otomatik Seriler'den sıradaki test numarasını ileri alın)."
            : "Bu numarayla EDM'ye daha önce belge gönderilmiş; yedekten geri yükleme yaptıysanız bu numarayla yedekten sonra siz göndermiş olabilirsiniz. Bu belgeyi İptal Et ile iptal edip yeniden kesin; gerekirse Fatura Ayarları → Numaralar'dan sıradaki numarayı EDM'deki son numaranın ilerisine alın."}`;
        }
        // Dar kontrol 2 (B3 + K12): erişim kanıtı önbellekteki oturumdan geldiği için ağ, numara verildikten sonra kopmuş olabilir. Bağlantı HİÇ
        // KURULAMADIYSA (integrator-unreachable; edm.mjs B2 sınıflaması) EDM belgeyi görmemiştir: numara bu istekte verildiyse ve serinin son numarasıysa
        // geri bırakılır (seride boşluk kalmaz), belge numarasız Gönderilecekler'e döner — ağ yokken numara verilmez kuralı korunur.
        if (code === "integrator-unreachable" && releasable && releaseNumber(user, doc.id, doc.number, error, { adapter: doc.eAdapter || "" })) throw error;
        const notSent = NOT_SENT_CODES.has(code);
        // 31d E1: istek hiç gitmedi — gönderim izi geri alınır (önceki durum ve entegratör izi aynen; belge "Sonucu Belirsiz" olmaz).
        if (notSent) setE(user, doc.id, { status: doc.eStatus || "none", adapter: doc.eAdapter || "", message: error?.message || String(error) }, draft ? "invoice.e.draft-failed" : "invoice.e.send-failed", { adapter: link.id, code });
        else setE(user, doc.id, { status: rejected ? "error" : "none", adapter: link.id, message: error?.message || String(error) }, draft ? "invoice.e.draft-failed" : "invoice.e.send-failed", { adapter: link.id, code });
        throw error;
      }
      // 2.4.4 madde 22: entegratörün kaydettiği numara ve ETTN programdakiyle AYNI olmalı (numarayı program verir). Farklıysa sessizce "gönderildi"
      // denmez: belge entegratöre ulaştığı için durumu yazılır (iletim kaydı, Durum Sorgula / İptal Et açık), iletisi farkı ve ne yapılacağını söyler,
      // istek hata döner; Tümünü Gönder durur (entegratör kendi numarasını veriyorsa kalan belgeler de ayrışırdı).
      const mismatch = referenceMismatch(doc, result);
      setE(user, doc.id, { status: result.status, adapter: link.id, message: mismatch || result.message }, draft ? "invoice.e.draft" : "invoice.e.sent", { adapter: link.id, reference: result.reference, ...(mismatch ? { uuid: String(result.uuid || ""), mismatch: true } : {}) });
      if (mismatch) throw new HttpError(502, mismatch, { code: "integrator-reference", reference: String(result.reference || "") });
      return result;
    } finally {
      // kilit sendInvoice'ta (gönderim ↔ iptal)
    }
  }
  // Gönderilecekler'den silme: hiçbir etki geri alınmaz. Belge Müşteri Fişi olarak kalır ve fiş serisinden numara alır
  // (fiş resmî belge değildir; tarih sırası aranmaz). İstenirse sonra yine e-Belge olarak gönderilir.
  function withdraw(user, id) {
    const result = store.tx(() => {
      const row = invoiceRow(id);
      if (row.status !== "issued" || row.eStatus !== "waiting") throw new HttpError(409, `Yalnız Gönderilecekler'deki belge ${paperNameOf(row.kind).name} olarak bırakılır.`, { code: "invoice-not-waiting" });
      const s = settings();
      const series = paperSeriesOf(row.kind, s);
      const year = Number(row.issueDate.slice(0, 4));
      // Dar kontrol 2.4.3 (kâhin BASKA-FIS-SIRA): Müşteri Fişi serisi de numara–tarih sırasına uyar (kâğıt kaydındaki kural, assertChronology):
      // belge serinin son fişinden eski tarihliyse fiş numarası verilmez.
      // 2.4.4: son VERİLMİŞ numara (seriden ayrılmış numara dahil; lastIssued).
      const last = lastIssued(series, year);
      if (last && last.issueDate > row.issueDate) throw new HttpError(409, `${series} serisinde son belge ${issuedText(last)} ${dayText(last.issueDate)} tarihli; bu belge (${dayText(row.issueDate)}) ondan eski. Belgenin tarihini düzeltin ya da İptal Edin.`, { code: "chronology" });
      const { seq, number } = nextNumber(series, year, s);
      store.run("UPDATE invoices SET profile = 'KAGIT', series = ?, year = ?, seq = ?, number = ?, e_status = 'withdrawn', updated_by = ?, updated_at = ? WHERE id = ?", series, year, seq, number, user.id, now(), row.id);
      renumberNotes(row.id, number);
      audit(user, "invoice.withdrawn", row.id, { number, profile: row.profile });
      return { id: row.id, number };
    });
    publish(user, { kind: "invoices", invoiceId: result.id });
    publish(user, { kind: "accounts", accountId: invoiceRow(result.id).accountId });
    return result;
  }
  // Portala taslak açıkken (İz 7.3) otomatik / toplu / "Kes ve Gönder" gönderimi taslak yükler; taslaktaki belge "Gönder"le gönderilir.
  // 2.4.4 madde 22: e-SMM'de portala taslak yok — ayar açıkken de makbuz doğrudan gönderilir (yoksa taslak yükleme reddedilip belge düşerdi).
  const draftFirst = id => {
    const row = settings().eOptions.draftUpload === true ? invoiceRow(id) : null;
    return Boolean(row) && row.eStatus !== "draft" && eProfileOf(row) !== "ESMM";
  };
  async function maybeAutoSend(user, id) {
    if (!edocEnabled) return null;
    const s = settings();
    if (!s.integrator.autoSend) return null;
    const doc = detail(id, user);
    if (!doc.canSend) return null;
    try {
      return { ok: true, ...(await sendInvoice(user, id, { draft: draftFirst(id), fresh: true })) };
    } catch (error) {
      if (released(error)) return loginHoldResult({ code: "integrator-unreachable" });
      noteSendFailure(user, id, error);
      return unsentResult(id, error);
    }
  }
  // Kesimdeki seçim: "now" = Kes ve Gönder, "later" = Kes, Sonra Gönder (Gönderilecekler), boş = ayardaki otomatik gönderim.
  // Belge her durumda kesilmiştir; gönderim hatası kesimi geri almaz, kartta ve Gönderilecekler'de görünür.
  async function sendChoice(user, id, choice) {
    if (choice === "later") return null;
    if (choice !== "now") return maybeAutoSend(user, id);
    if (!edocEnabled || !detail(id, user).canSend) return null;
    try {
      return { ok: true, ...(await sendInvoice(user, id, { draft: draftFirst(id), fresh: true })) };
    } catch (error) {
      if (released(error)) return loginHoldResult({ code: "integrator-unreachable" });
      noteSendFailure(user, id, error);
      return unsentResult(id, error);
    }
  }
  // 2.4.3 (hız testi H1): "Kaydet ve Gönder"de entegratöre ulaşılamazsa (bağlantı, mükellef sorgusu) belge numarasını almış, gönderilmemiş kalıyordu;
  // nedeni belgede yazmıyordu ve Gönderilecekler'de görünmüyordu. Gönderim isteği hiç gitmeden düşen hata da (ön denetim, bağlantı) belgenin e-Belge
  // iletisine yazılır (durum değişmez; isteği gitmiş olabilecek hatayı sendInvoiceOnce zaten "belirsiz" işler). Portal taslağındaki belgenin damgası
  // (e_at) değişmez: taslağın eskiliği ona bakar.
  // Dar kontrol 2.4.3 (D2): başka oturumun işi (gönderiliyor / gönderildi), sıra beklemesi ve listeden silinme belgenin e-Belge iletisine yazılmaz
  // (gönderilmiş belgenin iletisi "zaten iletildi" hatasıyla eziliyordu).
  const NOT_NOTED = new Set(["einvoice-already-sent", "einvoice-sending", "einvoice-order", "einvoice-withdrawn", "einvoice-paper-receipt"]);
  const released = error => Boolean(error?.extra?.released || error?.released);
  function noteSendFailure(user, id, error) {
    if (NOT_NOTED.has(error?.extra?.code || error?.code || "") || released(error)) return;
    const row = store.get("SELECT status, e_status AS eStatus, e_message AS eMessage FROM invoices WHERE id = ?", id);
    const message = String(error?.message || error || "").slice(0, 500);
    if (!row || row.status !== "issued" || row.eStatus === "draft" || !message || row.eMessage === message) return;
    setE(user, id, { status: row.eStatus || "none", message }, "invoice.e.send-failed", { code: error?.extra?.code || error?.code || "", stage: "before-send", detail: String(error?.extra?.detail || error?.detail || "").slice(0, 200) });
  }
  // Kaydedilip gönderilemeyen belgenin yanıtı: numara, neden ve nerede beklediği (Gönderilecekler) açıkça söylenir.
  function unsentResult(id, error) {
    const row = invoiceRow(id);
    const reason = error?.message || String(error);
    // 2.4.4 madde 22: belge entegratöre ulaştı ama başka numarayla kaydedildi — "gönderilmedi" denmez; ileti farkı ve yapılacağı söyler.
    if ((error?.extra?.code || error?.code) === "integrator-reference") return { ok: false, pending: false, number: row.number, code: "integrator-reference", message: reason };
    const where = row.eStatus === "waiting" ? "Belge numarasız olarak Gönderilecekler'de bekliyor" : row.number ? `Belge ${row.number} numarasıyla kaydedildi, entegratöre gönderilmedi; Gönderilecekler'de bekliyor` : "Belge Gönderilecekler'de bekliyor";
    const next = uncertainSend(row) ? "Sonuç belirsiz: önce kartında Durum Sorgula'ya basın." : "Bağlantı ya da sorun düzelince Gönderilecekler'den (Tümünü Gönder) ya da kartındaki e-Belge Gönder ile gönderin.";
    return { ok: false, pending: true, number: row.number, code: error?.extra?.code || error?.code || "", message: `${reason} ${where}. ${next}` };
  }
  router.post("/api/workspace/invoices/:id/withdraw", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    // Kontrol turu 6: gönderim sürerken "Listeden Sil" belgeyi fişe çeviriyor, gönderim yine e-Arşiv olarak gidiyordu.
    const withdrawId = invoiceRow(params.id).id;
    const release = holdInvoice(withdrawId, "editing");
    try {
      withdraw(user, withdrawId);
    } finally {
      release();
    }
    ok(res, detail(params.id, user));
  });
  // Gözden geçirme 2.4.3 (S2): "Tümünü Gönder" yalnız ekrandaki sayfanın (≤200) kimliklerini gönderiyordu; listede olmayan daha eski bekleyenler
  // kronoloji engeline düşüp kalıcı olarak gönderilemiyordu. Artık istemci "tümü" der ({ all: true }); sunucu Gönderilecekler'in TAMAMINI kendisi
  // seçer (yetki ve şirket aynen), en eskiden başlayarak tarih + saat + kayıt anı + yazım sırasıyla (ders 31) gönderir. Kalıcı engelli (seride daha
  // yeni numara verilmiş; alıcı e-Fatura mükellefi) belge nedeniyle listelenir, gönderilmez.
  // Dar kontrol 2.4.3 (Y1): bir istek en çok SEND_CHUNK belgeyi entegratöre GÖNDERMEYİ DENER ya da süre bütçesi (SEND_BUDGET_MS, üretimde 10 sn)
  // dolunca durur — hangisi önce dolarsa; ulaşılmayan belge sayısı (remaining) döner, istemci kalan bitene / ilerleme durana dek yineler. (Önceden
  // bir istek 200 belgeyi gönderiyordu: gerçek EDM hızında ~37 sn+ — tarayıcı 30 sn'de "Sunucu zamanında yanıt vermedi" diyordu, sunucu arkada
  // sürüyordu.) Ağa çıkmadan bekletilen belge (sıra) sınıra sayılmaz. Seçili kimliklerle gönderim ({ ids }, en çok SEND_TURN) parçalanmaz.
  // 2.4.4 (E6, müşteri isteği "Seçilenleri Gönder"): { only: [kimlikler] } Tümünü Gönder'in AYNI turunu yürür — aynı sıra, kalıcı engel, imleç,
  // 20'lik parça / süre bütçesi, durma, belge kilidi, sonucu belirsiz önce sorulur — yalnız seçilen Gönderilecekler'le. e-Belge numarası seri + yıl
  // içinde tarih sırasıyla verilir (GİB): seçilmemiş, daha eski tarihli, gönderilebilir numarasız bekleyen belge varken seçilen yenisi numara alırsa
  // eski belge e-Belge olarak hiç gönderilemez. Bu yüzden turun İLK isteği hiçbir belgeyi göndermeden bunu sorar (409 einvoice-selection-older:
  // eski belgeler ve kimlikleri; ekran "Onları da Ekle ve Gönder / Vazgeç" der) — sessiz atlama ya da yarım tur yok. { only, check: true } aynı
  // denetimi gönderimsiz yapar (numara yok, entegratöre gidilmez). Eski { ids } biçimi (2.4.3 API'si) değişmedi; ekran kullanmaz.
  // Gönderim sırasında başka oturum daha eski tarihli belge kaydederse (ön denetimden sonra) o belge "dahil değil" (outside) ile seriyi bekletir.
  const SEND_SELECT_MAX = 5000;
  const SEND_OLDER_SHOWN = 50;
  const SEND_TURN = 200;
  const SEND_CHUNK = 20;
  const sendOrder = (x, y) => `${x.issueDate || ""} ${x.issueTime || ""} ${x.createdAt || ""}`.localeCompare(`${y.issueDate || ""} ${y.issueTime || ""} ${y.createdAt || ""}`) || x.rn - y.rn;
  const SEND_COLS = "i.id, i.kind, i.status, i.profile, i.e_status AS eStatus, i.e_profile AS eProfile, i.issue_date AS issueDate, i.issue_time AS issueTime, i.created_at AS createdAt, i.rowid AS rn, i.account_id AS accountId";
  // B1: istemcinin geri verdiği imleç (sıra anahtarı); bozuk ya da eksikse tur baştan başlar.
  const cursorOf = value => {
    if (!value || typeof value !== "object") return null;
    const rn = Number(value.rn);
    if (!Number.isSafeInteger(rn) || typeof value.issueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.issueDate)) return null;
    return { issueDate: value.issueDate, issueTime: String(value.issueTime || "").slice(0, 40), createdAt: String(value.createdAt || "").slice(0, 40), rn };
  };
  router.post("/api/workspace/invoices/send-pending", async ({ req, res }) => {
    const user = requireManage(req);
    requireEdoc();
    const body = await readJson(req);
    // E6: { only } seçilenlerle tur (all ile birlikte gelse de yalnız seçilenler — fazlası gönderilmez); { all } Gönderilecekler'in tamamı.
    const only = Array.isArray(body.only) ? [...new Set(body.only.map(value => text(value)).filter(Boolean))] : null;
    if (only && !only.length) throw new HttpError(400, "Gönderilecek belge seçilmedi.", { code: "einvoice-selection-empty" });
    if (only && only.length > SEND_SELECT_MAX) throw new HttpError(400, `Seçilenleri Gönder en çok ${SEND_SELECT_MAX.toLocaleString("tr-TR")} belgeyle çalışır; Gönderilecekler'in tamamı için Tümünü Gönder'i kullanın.`, { code: "einvoice-selection-large" });
    const all = body.all === true && !only;
    const check = Boolean(only) && body.check === true;
    // Parçalı tur (imleç, parça / süre bütçesi): Tümünü Gönder ve Seçilenleri Gönder.
    const turn = all || Boolean(only);
    const lastCache = new Map();
    const lastOf = (key, read) => (lastCache.has(key) ? lastCache.get(key) : lastCache.set(key, read()).get(key));
    const unnumberedSeries = row => {
      if (!["waiting", "withdrawn"].includes(row.eStatus) || row.status !== "issued") return "";
      const profile = row.eStatus === "withdrawn" ? row.eProfile : row.profile;
      return profile && profile !== "KAGIT" ? `${seriesFor(row.kind, profile, settings())}|${row.issueDate.slice(0, 4)}` : "";
    };
    let ids;
    let order;
    const results = [];
    // Dar kontrol 2 (2.4.3, B1): tur bir İMLEÇLE ilerler. İmleç, önceki istekte ulaşılan son belgenin sıra anahtarıdır (sendOrder); istemci onu
    // sonraki isteğe geri verir. Bir turda her belge EN ÇOK BİR KEZ denenir: imleçten önceki belgeler (gönderilemeyen / reddedilen) bu turda yeniden
    // denenmez — önceden kuyruğun başındaki reddedilen belgeler her istekte yeniden gidip 20'lik parçayı dolduruyor, yeni belgeler hiç gitmiyordu.
    const cursor = turn && !check ? cursorOf(body.after) : null;
    const held = new Map();
    const byId = new Map();
    const onlySet = only ? new Set(only) : null;
    // E6: seçilmemiş, gönderilebilir (kalıcı engelsiz) numarasız bekleyenler — eskiden yeniye; seri + yıl başına ilki "outside" (bekleten).
    const outsideRows = [];
    if (!all) {
      const unselected = only ? id => !onlySet.has(id) : () => true;
      for (const row of store.all(`SELECT ${SEND_COLS}, a.name AS accountName, i.party_json AS partyJson, a.id AS accountFound, a.tax_no AS accountTaxNo, a.e_invoice AS accountEInvoice FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id WHERE i.status = 'issued' AND i.e_status = 'waiting'`).sort(sendOrder)) {
        if (!unselected(row.id) || sendBlockOf(row, lastOf) || buyerBlockOf(row, row)) continue;
        if (unnumberedSeries(row)) outsideRows.push(row);
      }
    }
    if (turn) {
      const unsent = unsentSql();
      // B4: alıcı bilgisi (buyerBlockOf) aynı sorguda okunur — istek başına satır sayısı kadar ek sorgu yok (tur 20'lik parçalarla ilerler).
      const rows = store.all(`SELECT ${SEND_COLS}, i.party_json AS partyJson, a.id AS accountFound, a.tax_no AS accountTaxNo, a.e_invoice AS accountEInvoice FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id WHERE ${unsent.sql}${only ? " AND i.id IN (SELECT value FROM json_each(?))" : ""}`, ...unsent.args, ...(only ? [JSON.stringify(only)] : [])).sort(sendOrder);
      const sendable = [];
      const passed = [];
      const permanent = [];
      for (const row of rows) {
        const block = sendBlockOf(row, lastOf);
        const buyer = block ? "" : buyerBlockOf(row, row);
        if (block || buyer) permanent.push({ id: row.id, ok: false, permanent: true, code: block ? "chronology" : "buyer-is-efatura", message: block || buyer });
        else if (cursor && sendOrder(row, cursor) <= 0) passed.push(row);
        else sendable.push(row);
      }
      results.push(...permanent);
      if (only && !cursor) {
        // E6 ön denetim (turun ilk isteği; hiçbir belge gönderilmeden, numara verilmeden): seçilenlerden numara alacak olanların her seri + yılında,
        // seçimin o serideki en yeni tarihinden ESKİ seçilmemiş gönderilebilir numarasız bekleyenler. Aynı gün bekletmez (kronoloji katı: tarih).
        const newest = new Map();
        for (const row of sendable) {
          const key = unnumberedSeries(row);
          if (key && !(newest.get(key) >= row.issueDate)) newest.set(key, row.issueDate);
        }
        const older = outsideRows.filter(row => {
          const key = unnumberedSeries(row);
          return newest.has(key) && row.issueDate < newest.get(key);
        });
        const found = new Set(rows.map(row => row.id));
        const notPending = only.filter(id => !found.has(id));
        const olderInfo = row => ({ id: row.id, issueDate: row.issueDate, accountName: row.accountName || "", series: unnumberedSeries(row).split("|")[0] });
        const summary = { count: older.length, older: older.slice(0, SEND_OLDER_SHOWN).map(olderInfo), olderIds: older.map(row => row.id) };
        if (check) return ok(res, { check: true, sendable: sendable.length, permanent: permanent.length, notPending: notPending.length, ...summary });
        if (older.length) {
          const first = older[0];
          throw new HttpError(409, `Seçilenlerle aynı seride, seçilmemiş ve daha eski tarihli ${older.length.toLocaleString("tr-TR")} belge Gönderilecekler'de bekliyor (en eskisi: ${first.accountName || "cari"}, ${dayText(first.issueDate)}). e-Belge numarası tarih sırasıyla verilir: önce onlar gönderilmeli. Onları da seçime ekleyip gönderin ya da Tümünü Gönder'i kullanın; hiçbir belge gönderilmedi.`, { code: "einvoice-selection-older", ...summary });
        }
        // Seçimde olup artık Gönderilecekler'de olmayan belge (bu arada gönderildi, iptal edildi, Müşteri Fişi olarak bırakıldı) sessizce düşmez.
        results.push(...notPending.map(id => ({ id, ok: false, skipped: true, reason: "not-pending", code: "einvoice-not-pending", message: "Gönderilmedi: belge artık Gönderilecekler'de değil (başka oturumda gönderilmiş, iptal edilmiş ya da Müşteri Fişi olarak bırakılmış olabilir)." })));
      }
      // İmleçten önceki, hâlâ numarasız bekleyen (bu turda gönderilemedi ya da sırası bekletildi) belge aynı serinin daha yeni belgelerini bu turda
      // da bekletir (sıra kuralı; turun ilk isteğindeki "held" ile aynı). En eski olan engeldir.
      // Dar kontrol 3 (2.4.3, B-2): imleçten önce kalan belge bu turda hiç DENENMEMİŞ olabilir — tur sürerken kaydedildi (aynı gün daha erken saat) ya
      // da tarihi geri alındı. Önceden hepsi "gönderilemedi; önce onu düzeltip yeniden gönderin" diye bildiriliyordu (yanlış neden). Bu turda yeniden
      // denenmez (B1: turda her belge en çok bir kez; imleç durumsuzdur, denenmiş/denenmemiş ayrımı ancak belgenin kaydedilmiş gönderim hatasından
      // okunur). Gönderim hatası yazılmamış (e_message boş) belge "sırada" sayılır: sonrakiler GİB kronolojisi için bekletilir, ileti "daha eski belge
      // sırada; Tümünü Gönder'e yeniden basın" der ve yanıt turun yarım kaldığını bildirir (rerun) — yeni basış en eski belgeden başlar.
      if (passed.length) {
        const names = new Map(store.all(`SELECT i.id, a.name AS accountName, i.e_message AS eMessage FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id WHERE i.id IN (${passed.map(() => "?").join(", ")})`, ...passed.map(row => row.id)).map(row => [row.id, row]));
        for (const row of passed) {
          const key = unnumberedSeries(row);
          const seen = names.get(row.id) || {};
          if (key && !held.has(key)) held.set(key, { issueDate: row.issueDate, accountName: seen.accountName || "", number: "", code: "", reason: seen.eMessage ? "failed" : "queued" });
        }
      }
      order = sendable.map(row => row.id);
      for (const row of rows) byId.set(row.id, row);
      ids = [...results.map(item => item.id), ...order];
    } else {
      ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(value => text(value)).filter(Boolean))].slice(0, SEND_TURN);
      // 2.4.3 (keşif B1): belgeler istemcinin sırasıyla (liste: yeniden eskiye) gönderiliyordu; en yeni belge numarayı alınca eski tarihli bütün
      // bekleyenler seri kronolojisi yüzünden (sendBlockOf) e-Belge olamıyordu. Sıra sunucuda: tarih, saat, kayıt anı, yazım sırası (rowid; ders 31 —
      // kimlik rastgeledir, sıra anahtarı olamaz).
      const known = new Map(ids.length ? store.all(`SELECT ${SEND_COLS} FROM invoices i WHERE i.id IN (${ids.map(() => "?").join(", ")})`, ...ids).map(row => [row.id, row]) : []);
      order = ids.filter(id => known.has(id)).sort((a, b) => sendOrder(known.get(a), known.get(b)));
      results.push(...ids.filter(id => !known.has(id)).map(id => ({ id, ok: false, message: "Fatura bulunamadı; silinmiş olabilir." })));
    }
    // Gözden geçirme 2.4.3 (S2): seçili kimliklerle gönderimde, aynı serinin bu gönderime dahil olmayan daha eski numarasız bekleyeni varsa yenisi
    // numaralandırılmaz (yoksa eski belge sonradan hiç gönderilemezdi). Kalıcı engelli eski belge (sendBlockOf, buyerBlockOf) beklenmez: zaten
    // gönderilemez.
    // E6: Seçilenleri Gönder'de "dahil olmayan" = seçilmemiş (ön denetimden sonra, tur sürerken kaydedilen daha eski belge de burada yakalanır).
    const inTurn = only ? onlySet : new Set(order);
    const outside = new Map();
    for (const row of outsideRows) {
      if (inTurn.has(row.id)) continue;
      const key = unnumberedSeries(row);
      if (!outside.has(key)) outside.set(key, row);
    }
    // Numarasız bir belge GEÇİCİ bir nedenle (bağlantı, entegratör, başka oturumda gönderiliyor, düzeltilebilir alıcı bilgisi, sıra) gönderilemezse
    // aynı serinin daha yeni tarihli numarasız belgeleri bu turda gönderilmez: önce eski belge numara almalı. Gözden geçirme 2.4.3 (S1) ve dar kontrol
    // (O3): KALICI engelli belge (PERMANENT_SEND_CODES) bekletmez; o belge bu seride hiç gönderilemez, yenileri gönderilir.
    const skipText = (reason, blocker) =>
      reason === "busy"
        ? `Gönderilmedi, sırasını koruyarak bekliyor: aynı serideki daha eski tarihli belge (${blocker.accountName}, ${dayText(blocker.issueDate)}) şu anda başka oturumda gönderiliyor. Gönderim bitince listeyi yenileyin; kalan belge olursa Tümünü Gönder'e yeniden basın.`
        : reason === "outside"
          ? `Gönderilmedi, sırasını koruyarak bekliyor: aynı serideki daha eski tarihli belge (${blocker.accountName}, ${dayText(blocker.issueDate)}) Gönderilecekler'de ve bu gönderime dahil değil. Önce o gönderilmeli: Gönderilecekler'deki Tümünü Gönder eski tarihliden başlar.`
          : reason === "alias"
            ? `Gönderilmedi, sırasını koruyarak bekliyor: daha eski tarihli belgenin (${blocker.number || blocker.accountName}, ${dayText(blocker.issueDate)}) posta kutusu seçilmeli (Mükellef Sorgula / Posta Kutusu Seçin). O belge gönderilince bu belge de gönderilir.`
          : reason === "queued"
            ? `Gönderilmedi, sırasını koruyarak bekliyor: aynı serideki daha eski tarihli belge (${blocker.accountName}, ${dayText(blocker.issueDate)}) bu gönderim sürerken kaydedildi ya da tarihi değişti; bu turda denenmedi. Tümünü Gönder'e yeniden basın: gönderim en eski belgeden başlar.`
          : reason === "order"
            ? `Gönderilmedi, sırasını koruyarak bekliyor: aynı serideki daha eski tarihli belge (${blocker.accountName}, ${dayText(blocker.issueDate)}) de sırasını bekliyor. Önce daha eski tarihli belgeler gönderilmeli; Tümünü Gönder'e yeniden basın.`
            : `Gönderilmedi, sırasını koruyarak bekliyor: aynı serideki daha eski tarihli belge (${blocker.accountName}, ${dayText(blocker.issueDate)}) gönderilemedi. O belge gönderilmeden bu belge numara alırsa eski belge e-Belge olamaz; önce onu düzeltip yeniden gönderin.`;
    const started = Date.now(); // saat: gerçek (süre ölçümü / entegratör erişim tazeliği)
    let attempted = 0;
    let reached = 0;
    let stopped = null;
    let last = null;
    // Dar kontrol 2.4.3 (kâhin BASKA-ESZ): belge öbür oturumda gönderiliyorsa (einvoice-sending) o gönderimin bitmesi beklenir (en çok süre
    // bütçesi kadar): gittiyse "başka oturumda gönderildi" (hata değil, ok), gitmediyse (öbür oturumda düştü) bu oturum bir kez dener.
    const releasedWithin = async (invoiceId, ms) => {
      const until = Date.now() + ms; // saat: gerçek (süre ölçümü / entegratör erişim tazeliği)
      while (busy.has(invoiceId)) {
        if (Date.now() >= until) return false; // saat: gerçek (süre ölçümü / entegratör erişim tazeliği)
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return true;
    };
    const sentElsewhere = invoiceId => {
      const now = invoiceRow(invoiceId);
      return now.status === "issued" && !E_SENDABLE.has(now.eStatus || "none") ? now : null;
    };
    for (const id of order) {
      // Y1: parça sınırı (deneme sayısı) ya da süre bütçesi — her istekte en az bir belge denenir (ilerleme).
      if (turn && (attempted >= SEND_CHUNK || (attempted > 0 && Date.now() - started >= SEND_BUDGET_MS))) break; // saat: gerçek (süre ölçümü / entegratör erişim tazeliği)
      if (turn && stopped) break;
      reached += 1;
      if (turn) last = byId.get(id) || last;
      if (stopped) {
        results.push({ id, ok: false, skipped: true, reason: "stopped", code: stopped.code, message: `Gönderilmedi (numara verilmedi): ${stopped.message}` });
        continue;
      }
      let row;
      try {
        row = invoiceRow(id);
      } catch {
        results.push({ id, ok: false, code: "invoice-missing", message: "Fatura bulunamadı; silinmiş olabilir." });
        continue;
      }
      const key = unnumberedSeries(row);
      const blocker = key ? held.get(key) : null;
      if (blocker && blocker.issueDate < row.issueDate) {
        results.push({ id, ok: false, skipped: true, reason: blocker.reason, code: "einvoice-held", blockerCode: blocker.code || "", message: skipText(blocker.reason, blocker) });
        continue;
      }
      const older = key ? outside.get(key) : null;
      if (older && older.issueDate < row.issueDate) {
        results.push({ id, ok: false, skipped: true, reason: "outside", code: "einvoice-held", message: skipText("outside", { accountName: older.accountName || "", issueDate: older.issueDate }) });
        continue;
      }
      attempted += 1;
      let retried = false;
      for (;;) {
        try {
          // Kâhin BEKLENEN-AG: EDM'ye erişim bu tur içinde doğrulanmadıysa numara vermeden önce denenir (turun ilk belgesi).
          const sent = await sendInvoice(user, row.id, { draft: draftFirst(row.id), listedOnly: true });
          results.push({ id, ok: true, number: invoiceRow(id).number, status: sent.status });
          break;
        } catch (error) {
          const code = error?.extra?.code || error?.code || "";
          // Gözden geçirme 2.4.3 (S3) ve kâhin BASKA-ESZ: iki kişi aynı anda Tümünü Gönder — belge öbür oturumda gönderiliyor.
          if (code === "einvoice-sending" && !retried && (await releasedWithin(row.id, Math.max(2000, SEND_BUDGET_MS)))) {
            const other = sentElsewhere(id);
            if (other) {
              results.push({ id, ok: true, done: true, code, number: other.number, status: other.eStatus, message: ALREADY_SENT_TEXT });
              break;
            }
            retried = true;
            continue;
          }
          const busyNow = code === "einvoice-sending";
          // Dar kontrol 2.4.3 (D2): belge bu arada başka oturumda gönderildi — hata değil (ok, done); iletisi değişmez.
          if (code === "einvoice-already-sent") {
            const other = sentElsewhere(id);
            results.push({ id, ok: true, done: true, code, number: other?.number || "", message: ALREADY_SENT_TEXT });
            break;
          }
          // O2: tur sürerken Listeden Silindi — Müşteri Fişi kalır; seriyi bekletmez.
          if (code === "einvoice-withdrawn") {
            results.push({ id, ok: false, skipped: true, reason: "withdrawn", code, message: withdrawnText(row.kind) });
            break;
          }
          // O1: seride daha eski tarihli gönderilebilir bekleyen var (ör. tur sürerken tarihi ileri alındı, başka oturumda eski tarihli belge kaydedildi).
          const waitOrder = code === "einvoice-order";
          noteSendFailure(user, row.id, error);
          const permanent = PERMANENT_SEND_CODES.has(code);
          let state = "";
          try {
            state = invoiceRow(id).eStatus;
          } catch {
            state = "";
          }
          if (key && !permanent && ["waiting", "withdrawn"].includes(state) && !held.has(key)) held.set(key, { issueDate: row.issueDate, accountName: row.accountName || "", number: row.number || "", code, reason: busyNow ? "busy" : waitOrder ? "order" : code === "buyer-alias" ? "alias" : "failed" });
          results.push({ id, ok: false, code: code || "einvoice-failed", ...(busyNow ? { busy: true } : {}), ...(waitOrder ? { skipped: true, reason: "order" } : {}), ...(permanent ? { permanent: true } : {}), message: busyNow ? "Bu belge şu anda başka oturumda gönderiliyor; gönderim bitince listeyi yenileyin." : error?.message || String(error) || "Gönderilemedi." });
          // BİLGİ (r7): bağlantı / entegratör hesabı hatası bütün belgelerde aynı düşer — tur durur, kalanlara numara verilmez.
          const cause = code === "buyer-check-failed" ? error?.extra?.cause || "" : code;
          if (loginRejected(error)) stopped = { code: "integrator-login", message: LOGIN_REJECTED_TEXT };
          else if (TURN_STOP_CODES.has(cause)) stopped = { code: cause, message: cause === "integrator-unreachable" ? UNREACHABLE_TEXT : `${error?.message || error} Kalan belgelere numara verilmedi; ayarı düzeltip yeniden deneyin.` };
          break;
        }
      }
    }
    const remaining = turn ? order.length - reached : 0;
    const byInput = new Map(results.map(item => [item.id, item]));
    const sorted = (turn ? ids : [...order, ...ids.filter(id => !order.includes(id))]).filter(id => byInput.has(id)).map(id => byInput.get(id));
    // B1: imleç — bu istekte ulaşılan son belgenin sıra anahtarı (ulaşılan yoksa gelen imleç aynen). attempted: entegratöre gönderimi denenen belge sayısı.
    const nextCursor = turn ? (last ? { issueDate: last.issueDate || "", issueTime: last.issueTime || "", createdAt: last.createdAt || "", rn: Number(last.rn) } : cursor) : null;
    // "Başka oturumda gönderildi" (done) ve "gönderiliyor" (busy) bilgi sayılır: gönderilen ya da gönderilemeyen sayısına girmez.
    ok(res, { results: sorted, sent: sorted.filter(item => item.ok && !item.done).length, failed: sorted.filter(item => !item.ok && !item.busy).length, skipped: sorted.filter(item => item.skipped).length, done: sorted.filter(item => item.done).length, remaining, attempted, ...(turn ? { cursor: nextCursor } : {}), ...(sorted.some(item => item.skipped && item.reason === "queued") ? { rerun: true } : {}), ...(stopped ? { stopped } : {}) });
  });
  router.post("/api/workspace/invoices/:id/send", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    const result = await sendInvoice(user, invoiceRow(params.id).id);
    ok(res, { ...detail(params.id, user), sendResult: result });
  });
  // Portala taslak yükle / taslağı yenile (İz 7.3).
  router.post("/api/workspace/invoices/:id/e-draft", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    const result = await sendInvoice(user, invoiceRow(params.id).id, { draft: true });
    ok(res, { ...detail(params.id, user), sendResult: result });
  });
  // 2.4.7 E4: bu şirketin e-Belge kullanım sayacı (EDM'nin kabul ettiği gönderimler; ay × ortam × tür). months: son kaç ay (1–24, varsayılan 3).
  // Lisans doğrulamasına giden özet bütün şirketlerin toplamıdır (app.mjs); bu uç yalnız açık şirketinkini verir (denetim ve kâhin karşılaştırması).
  router.get("/api/workspace/invoices-usage", async ({ req, res, url }) => {
    auth.requirePermission(req, "invoices.settings");
    const count = Math.min(24, Math.max(1, Number.parseInt(url.searchParams.get("months") || "3", 10) || 3));
    const months = windowMonths(today(), count);
    // Okumadan önce bu şirketin izi deftere aktarılır (kesintide eksik kalan satır tamamlanır); kaç satırın eksik olduğu yanıtta (kesinti testi).
    const synced = edocUsage ? edocUsage.sync(journalRowsOf(store)) : 0;
    const rows = edocUsage ? edocUsage.counts({ from: months[0] }) : [];
    const journal = summarizeUsage(journalRowsOf(store), { months });
    ok(res, { from: months[0], months: summarizeUsage(rows, { months }).filter(row => row.efatura + row.earsiv + row.esmm > 0), window: summarizeUsage(rows, { months }), journal: journal.filter(row => row.efatura + row.earsiv + row.esmm > 0), synced });
  });
  // 2.5.8 (KULLANICI KARARI S-258-23 = A): bozulan e-Belge sayacı yeniden kuruldu — yöneticiye bir kez; "Anladım" (DELETE) bütün yöneticiler için kapatır.
  router.get("/api/admin/edoc-usage-notice", async ({ req, res }) => {
    auth.requirePermission(req, "system.manage");
    ok(res, { show: Boolean(edocUsage?.notice()) });
  });
  router.delete("/api/admin/edoc-usage-notice", async ({ req, res }) => {
    auth.requirePermission(req, "system.manage");
    edocUsage?.clearNotice();
    ok(res, { show: false });
  });
  router.post("/api/workspace/invoices/:id/e-refresh", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    const doc = detail(invoiceRow(params.id).id, user);
    // 2.4.4 (31d E1): gönderim sürerken belge izli ("Sonucu Belirsiz") görünür; o anda sorulan durum "bulunamadı" derse iz silinir, gönderim yanıtı
    // gelmeden program kesilirse belge izsiz kalırdı. Gönderim bitince sorulur.
    if (busy.get(doc.id) === "sending") throw new HttpError(409, BUSY_TEXT.sending[0], { code: BUSY_TEXT.sending[1] });
    if (!doc.canRefresh) throw new HttpError(409, doc.profile === "KAGIT" ? "Kâğıt belgenin e-Belge durumu olmaz." : "Bu belge henüz entegratöre gönderilmedi.", { code: "einvoice-not-sent" });
    // 31e E1-Y: sorgu kilit tutmaz (gönderimi bekletmez); sonucu yalnız belgenin e-Belge durumu sorgu başladığındaki gibiyse yazılır (iyimser kilit).
    const guard = eGuardOf(doc.id);
    const writeIfUnchanged = write => {
      const current = store.tx(() => {
        const now = eGuardOf(doc.id);
        if (now === guard) write();
        return now;
      });
      if (current === guard) return;
      // A3: ileti nedene göre — sorgudan sonra yeni gönderim izi yazıldıysa "yeniden gönderim", yoksa başka bir sorgu durumu güncelledi.
      const sending = JSON.parse(current).at(-1) !== JSON.parse(guard).at(-1);
      throw new HttpError(409, sending ? STATUS_STALE_TEXT : STATUS_REFRESHED_TEXT, { code: "einvoice-status-stale", reason: sending ? "send-started" : "status-updated" });
    };
    let result;
    try {
      result = await integrator().status({ invoice: doc });
    } catch (error) {
      // Belirsiz gönderim ya da portaldan silinen taslak: EDM'de yoksa belge gönderilmemiştir (Y3, E2).
      if (!(remoteMissing(error, doc.profile) && (uncertainSend(doc) || doc.eStatus === "draft"))) throw error;
      writeIfUnchanged(() => clearE(user, doc.id, "Belge entegratörde bulunamadı: gönderilmemiş. Yeniden gönderebilir ya da değiştirebilirsiniz."));
      return ok(res, { ...detail(doc.id, user), statusResult: { status: "none", message: "Belge entegratörde bulunamadı: gönderilmemiş. Yeniden gönderebilir ya da değiştirebilirsiniz." } });
    }
    writeIfUnchanged(() => setE(user, doc.id, { status: result.status, message: result.message }, "invoice.e.status", { raw: result.raw || "" }));
    const hint = result.status === "rejected" && doc.status === "issued" ? "Alıcı faturayı reddetti: faturayı programda İptal edin (stok, cari ve kasa etkileri geri alınır), gerekirse yeniden kesin." : "";
    ok(res, { ...detail(doc.id, user), statusResult: { ...result, hint } });
  });
  // Resmî görüntü (16.10.2026, Wolvox karşılaştırması madde 2): entegratörün belgeden ürettiği PDF — alıcının ve GİB'in gördüğü sayfa. İlk
  // açılışta EDM'den alınır; belge son hâlindeyse veri klasöründe saklanır (e-belge-gorunum/<ETTN>.pdf; veri tabanına girmez — her faturanın
  // ~70 KB'ı 30 yedeğin hepsini büyütmesin; yasal saklama entegratördedir, dosya silinse yeniden alınır).
  router.get("/api/workspace/invoices/:id/resmi.pdf", async ({ req, res, params, url }) => {
    const user = requireView(req);
    requireEdoc();
    const doc = detail(invoiceRow(params.id).id, user);
    if (!doc.canOfficial) throw new HttpError(409, doc.profile === "KAGIT" ? "Kâğıt belgenin resmî e-Belge görüntüsü olmaz." : "Bu belge henüz entegratöre ulaşmadı; resmî görüntüsü yok.", { code: "einvoice-not-sent" });
    const cacheDir = path.join(config.dataDir || ".", "e-belge-gorunum");
    // Önbellek dosyası belgenin e-Belge durumuna bağlı (bitiş turu E9): iptal / kabul / ret sonrası görüntü EDM'den yeniden alınır.
    const file = path.join(cacheDir, `${String(doc.ettn).replace(/[^0-9a-f-]/gi, "")}-${String(doc.eStatus).replace(/[^a-z]/g, "")}.pdf`);
    let data = existsSync(file) ? readFileSync(file) : null;
    if (!data) {
      data = (await integrator().officialPdf({ invoice: doc })).data;
      if (E_FINAL_VIEW.has(doc.eStatus)) {
        mkdirSync(cacheDir, { recursive: true });
        writeFileSync(`${file}.tmp`, data);
        renameSync(`${file}.tmp`, file);
      }
    }
    audit(user, "invoice.e.official", doc.id, { number: doc.number });
    sendBuffer(res, data, { type: "application/pdf", name: `${safeName(doc.number)} Resmi Gorunum.pdf`, inline: url.searchParams.get("inline") === "1" });
  });
  router.post("/api/workspace/invoices/integrator/test", async ({ req, res }) => {
    const user = auth.requirePermission(req, "invoices.settings");
    requireEdoc();
    const s = settings();
    let result;
    try {
      const link = integrator(s);
      result = await link.test();
      // 2.4.4 madde 22: e-SMM kullanıcısında e-SMM servisi (ESmmEDM.svc; ayrı uç nokta, ayrı oturum) de denenir — e-Fatura girişi e-SMM'nin çalıştığını
      // göstermez.
      if (esmmEnabled && s.esmm) {
        try {
          const smm = await link.testSmm();
          result = { ...result, message: `${result.message} ${smm.message}`, smmContract: smm.contract };
        } catch (error) {
          if (error instanceof Error) error.message = `e-Fatura / e-Arşiv bağlantısı çalışıyor; e-SMM servisi çalışmıyor: ${error.message}`;
          throw error;
        }
      }
    } catch (error) {
      saveLastTest({ ok: false, message: String(error?.message || error).slice(0, 300) });
      throw error;
    }
    saveLastTest({ ok: true, message: String(result.message || "").slice(0, 300) });
    audit(user, "invoice.integrator.tested", "settings", { id: s.integrator.id, env: s.integrator.env, contract: result.contract?.source || "" });
    ok(res, result);
  });
  // Durum satırı (Entegratör Ayarları): son testin sonucu ayarlarda saklanır; kullanıcı adı/parola/ortam değişince silinir (settingsInput).
  function saveLastTest({ ok: success, message }) {
    const current = settings();
    current.integrator.lastTest = { ok: success, message, at: now() };
    store.setSetting(SETTINGS_KEY, JSON.stringify(current));
  }
  // Firmanın kendi etiketleri (Entegratör Ayarları → GB / PK listeleri): kayıtlı bağlantıyla EDM'de kendi VKN'si sorgulanır.
  router.post("/api/workspace/invoices/integrator/aliases", async ({ req, res }) => {
    auth.requirePermission(req, "invoices.settings");
    requireEdoc();
    const s = settings();
    const taxNo = String(s.seller.taxNo || "").replace(/\s+/g, "");
    if (!classifyTaxId(taxNo).ok) fail400("Önce Firma / Etiket Tanımları'nda firmanın VKN'sini (ya da TCKN'sini) yazıp kaydedin.", "seller.taxNo", { code: "seller-tax-id" });
    const result = await integrator(s).checkUser(taxNo);
    ok(res, { taxNo, registered: result.registered, title: result.title, senders: result.senderAliases || [], mailboxes: result.aliases || [] });
  });
  // 2.4.3 (KÖ1, kullanıcı kararı 18.10.2026): faturada "Nihai Tüketici" hızlı seçeneği — kimliği bilinmeyen perakende alıcı için TEK cari
  // (TCKN 11111111111; GİB e-Arşiv'de kimliği bilinmeyen nihai tüketici); ilk kullanımda açılır, sonra hep aynısı (çift cari açılmaz); il / ilçe
  // firmanın adresinden (e-Arşiv alıcıda il zorunlu). Tutar sınırı (ANONYMOUS_LIMIT) belge denetiminde (partyProblems).
  // 2.4.4 (31f U1): cari 11111111111'li en eski cari DEĞİL, programın işaretli "Nihai Tüketici" carisidir (kural routes/accounts.mjs
  // taxIdentity.retailAccount); adı belli bir kişinin carisi seçilmez.
  router.post("/api/workspace/invoices/retail-account", async ({ req, res }) => {
    const user = requireManage(req);
    const seller = settings().seller || {};
    const { id, created } = accounts().taxIdentity.retailAccount(user, { city: seller.city || "", district: seller.district || "" });
    if (created) publish(user, { kind: "accounts", accountId: id });
    const row = store.get("SELECT id, name FROM accounts WHERE id = ?", id);
    ok(res, { id: row.id, name: row.name, created });
  });
  // Mükellef sorgusu: VKN/TCKN GİB e-Fatura kullanıcısı mı, posta kutusu etiketi ne? Cari verilirse kartına yazılır.
  router.post("/api/workspace/invoices/check-user", async ({ req, res }) => {
    const user = requireManage(req);
    requireEdoc();
    const body = await readJson(req);
    const taxNo = String(body.taxNo || "").replace(/\s+/g, "");
    const id = classifyTaxId(taxNo);
    if (!id.ok) fail400("Geçerli bir VKN (10 hane) ya da TC kimlik numarası (11 hane) yazın.", "taxNo");
    const result = await integrator().checkUser(taxNo);
    noteTaxpayer(taxNo, Boolean(result?.registered));
    let accountId = "";
    if (text(body.accountId)) accountId = accounts().taxIdentity.setEInvoice(user, text(body.accountId), { registered: result.registered, alias: result.aliases[0] || "", title: result.title }).id;
    ok(res, { ...result, taxNo, accountId });
  });
  // Entegratör portalına elle yüklenen belgenin durumu (Dosya adaptörü): kullanıcı GİB/entegratördeki sonucu işler.
  router.post("/api/workspace/invoices/:id/e-status", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    const body = await readJson(req);
    const status = text(body.status);
    if (!["sent", "accepted", "rejected", "exported"].includes(status)) fail400("Durum gönderildi, kabul edildi, reddedildi ya da XML hazır olabilir.", "status");
    const row = invoiceRow(params.id);
    if (row.status !== "issued") throw new HttpError(409, "Yalnız kaydedilmiş faturanın e-Belge durumu işlenir.");
    store.tx(() => {
      store.run("UPDATE invoices SET e_status = ?, e_message = ?, e_at = ?, updated_at = ? WHERE id = ?", status, limited(body.message, 500, "Açıklama"), now(), now(), row.id);
      audit(user, "invoice.e.status", row.id, { status });
    });
    publish(user, { kind: "invoices", invoiceId: row.id });
    ok(res, detail(row.id, user));
  });
  const idsOf = url => {
    const ids = text(url.searchParams.get("ids")).split(",").map(value => value.trim()).filter(Boolean);
    if (ids.length > 500) fail400(`Tek dosyaya en çok 500 belge alınır; ${ids.length.toLocaleString("tr-TR")} belge seçili. Seçimi bölüp yeniden alın.`, "ids");
    return ids;
  };
  router.get("/api/workspace/invoices/toplu.pdf", async ({ req, res, url }) => {
    const user = requireView(req);
    const ids = idsOf(url);
    if (!ids.length) fail400("Yazdırılacak faturaları seçin.", "ids");
    const pdf = pdfFor(ids.map(id => invoiceRow(id).id), user);
    audit(user, "invoice.pdf.bulk", "bulk", { count: ids.length });
    sendBuffer(res, pdf, { type: "application/pdf", name: `Faturalar (${ids.length}).pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/workspace/invoices/ubl.zip", async ({ req, res, url }) => {
    const user = requireView(req);
    requireEdoc();
    const ids = idsOf(url);
    if (!ids.length) fail400("XML'i alınacak faturaları seçin.", "ids");
    const entries = [];
    for (const id of ids) {
      const doc = detail(id, user);
      if (doc.status !== "issued" || doc.profile === "KAGIT" || !sendKind(doc.kind, doc.profile)) continue;
      entries.push({ name: ublFileName(doc, false), data: Buffer.from(ublFor(doc), "utf8") });
    }
    if (!entries.length) fail400("Seçilenler arasında e-Belge olarak gönderilecek kaydedilmiş fatura yok (kâğıt fatura, taslak, iptal ve alış faturası XML'e girmez).", "ids");
    audit(user, "invoice.ubl.bulk", "bulk", { count: entries.length });
    sendBuffer(res, createZip(entries), { type: "application/zip", name: `e-Belgeler (${entries.length}).zip`, inline: false });
  });
  router.get("/api/workspace/invoices/export.xlsx", async ({ req, res, url }) => {
    const user = requireView(req);
    const data = list(user, listQuery(url.searchParams));
    const money = value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0);
    const price = value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(Number(value) || 0); // birim fiyat kuruş altı olabilir
    const columns = ["Tarih", "Saat", "Fatura No", "Tür", "Senaryo", "Durum", "Cari", "Profil", "Para Birimi", "Kur", "Matrah (TL)", "KDV (TL)", "Ödenecek (TL)", "Ödenen (TL)", "Kalan (TL)", "Ödeme Durumu", "Vade", "Not"];
    const rows = data.invoices.map(row => ({
      Tarih: dayText(row.issueDate),
      Saat: row.issueTime,
      "Fatura No": row.displayNo,
      Tür: row.kindLabel,
      Senaryo: row.scenarioLabel,
      Durum: row.statusLabel,
      Cari: row.accountName,
      Profil: row.profileLabel,
      "Para Birimi": row.currency,
      Kur: row.rate,
      "Matrah (TL)": money(row.tryNet),
      "KDV (TL)": money(row.tryVat),
      "Ödenecek (TL)": money(row.tryPayable),
      "Ödenen (TL)": money(row.paid),
      "Kalan (TL)": money(row.open),
      "Ödeme Durumu": row.payStateLabel,
      Vade: dayText(row.dueDate),
      Not: row.note,
    }));
    const lineRows = [];
    for (const row of data.invoices.slice(0, 5000)) {
      for (const line of linesOf(row.id)) lineRows.push({ "Fatura No": row.displayNo, Tarih: dayText(row.issueDate), Cari: row.accountName, Kod: line.code, Kalem: line.name, Miktar: String(line.qty).replace(".", ","), Birim: line.unit, "Birim Fiyat": price(line.unitPrice), "İskonto %": line.discountRate, Matrah: money(line.net), "KDV %": line.vatRate, KDV: money(line.vat), Tevkifat: money(line.withheld), Toplam: money(line.payable) });
    }
    const summary = data.carried ? [["Açık (Listedeki Faturalar)", data.totals.open], ["Geçen Yıldan Devreden Açık", data.carried.open], ["Açık Bakiye", data.totals.open + data.carried.open]] : [];
    const buffer = buildXlsx([
      { name: "Faturalar", columns, rows },
      { name: "Kalemler", columns: ["Fatura No", "Tarih", "Cari", "Stok Kodu", "Kalem", "Miktar", "Birim", "Birim Fiyat", "İskonto %", "Matrah", "KDV %", "KDV", "Tevkifat", "Toplam"], rows: lineRows },
      ...(summary.length ? [{ name: "Özet", columns: ["Özet", "Tutar (TL)"], rows: summary.map(([label, value]) => ({ Özet: label, "Tutar (TL)": money(value) })) }] : []),
    ], { now: clock(), title: "Faturalar" });
    audit(user, "invoice.exported", "xlsx", { count: rows.length });
    sendBuffer(res, buffer, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: "Faturalar.xlsx", inline: false });
  });
  router.get("/api/workspace/invoices/liste.pdf", async ({ req, res, url }) => {
    const user = requireView(req);
    const query = listQuery(url.searchParams);
    const data = list(user, query);
    const pdf = tablePdf({
      now: clock(),
      title: "Fatura Listesi",
      subtitle: [query.from || query.to ? `${query.from ? dayText(query.from) : "…"} – ${query.to ? dayText(query.to) : "…"}` : "Tüm tarihler", `${data.invoices.length} belge`].join(" · "),
      headers: ["Tarih", "Fatura No", "Tür", "Cari", "Durum", "Matrah", "KDV", "Ödenecek", "Kalan"],
      types: ["", "", "", "", "", "money", "money", "money", "money"],
      rows: data.invoices.slice(0, 20_000).map(row => [dayText(row.issueDate), row.displayNo, row.kindLabel, row.accountName, row.payStateLabel || row.statusLabel, tl(row.tryNet), tl(row.tryVat), tl(row.tryPayable), tl(row.open)]),
      summary: [["Satış", tl(data.totals.sale)], ["Alış", tl(data.totals.purchase)], ["KDV", tl(data.totals.vat)], ["Açık", tl(data.totals.open)], ...(data.carried ? [["Geçen Yıldan Devreden Açık", tl(data.carried.open)]] : [])],
      ...reportHeader.pdf(),
      userName: user.display_name || user.username || "",
    });
    sendBuffer(res, pdf, { type: "application/pdf", name: "Fatura Listesi.pdf", inline: url.searchParams.get("download") !== "1" });
  });

  // Tek belge (sabit yollardan sonra: router kayıt sırasıyla eşler).
  // ---------- Gelen e-Faturalar (entegratörün gelen kutusu) ----------
  // Çekilen belgeler einvoice_inbox'a yazılır (ETTN tekil: aynı belge iki kez gelmez), entegratörde "okundu" işaretlenir.
  // "Alış Faturası Olarak Al" belgeden alış faturası TASLAĞI açar: satıcı VKN/TCKN ile cari bulunur ya da vergi
  // bilgileriyle açılır (kişi bir kez girilir), kalemler stok kartına kod ya da adla eşlenir; kullanıcı ödemeyi seçip keser.
  const INBOX_SQL = `SELECT b.id, b.uuid, b.number, b.sender_vkn AS senderVkn, b.sender_name AS senderName, b.issue_date AS issueDate, b.payable, b.currency, b.profile, b.type_code AS typeCode,
      b.status, b.state, b.invoice_id AS invoiceId, b.fetched_at AS fetchedAt, COALESCE(i.number, '') AS invoiceNumber, COALESCE(i.status, '') AS invoiceStatus
    FROM einvoice_inbox b LEFT JOIN invoices i ON i.id = b.invoice_id`;
  const INBOX_STATES = Object.freeze({ new: "Yeni", imported: "Alındı", ignored: "Yok Sayıldı" });
  const inboxShape = row => {
    const accountId = accounts()?.taxIdentity ? accounts().taxIdentity.findByTaxNo(row.senderVkn) : "";
    const twin = accountId && row.number ? store.get("SELECT id, number FROM invoices WHERE account_id = ? AND kind = 'purchase' AND number = ? AND status = 'issued' AND id <> ?", accountId, row.number, row.invoiceId || "") : null;
    return { ...row, stateLabel: INBOX_STATES[row.state] || row.state, accountId, duplicateId: twin?.id || "", duplicateNumber: twin?.number || "" };
  };
  const inboxRow = id => {
    const row = store.get(`${INBOX_SQL} WHERE b.id = ?`, text(id));
    if (!row) throw new HttpError(404, "Gelen belge bulunamadı.", { code: "inbox-not-found" });
    return row;
  };
  const matchItem = line => {
    const code = String(line.code || "").trim();
    const byCode = code ? store.get("SELECT id, name, code FROM stock_items WHERE deleted_at IS NULL AND code <> '' AND code = ? COLLATE NOCASE ORDER BY created_at LIMIT 1", code) : null;
    return byCode || store.get("SELECT id, name, code FROM stock_items WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE ORDER BY created_at LIMIT 1", String(line.name || "").trim()) || null;
  };
  function inboxPreview(row, xml) {
    const parsed = readUbl(xml);
    const s = settings();
    const ours = String(s.seller.taxNo || "");
    return {
      parsed,
      addressedToOther: Boolean(ours && parsed.customer.taxNo && parsed.customer.taxNo !== ours),
      lines: parsed.lines.map(line => {
        const item = matchItem(line);
        return { ...line, itemId: item?.id || "", itemName: item?.name || "" };
      }),
    };
  }
  router.get("/api/workspace/invoices/inbox", async ({ req, res, url }) => {
    requireView(req);
    requireEdoc();
    const state = text(url.searchParams.get("state"));
    const rows = store.all(`${INBOX_SQL}${INBOX_STATES[state] ? " WHERE b.state = ?" : ""} ORDER BY b.issue_date DESC, b.fetched_at DESC LIMIT 1000`, ...(INBOX_STATES[state] ? [state] : []));
    const counts = Object.fromEntries(store.all("SELECT state, COUNT(*) AS n FROM einvoice_inbox GROUP BY state").map(item => [item.state, item.n]));
    ok(res, { items: rows.map(inboxShape), counts, states: INBOX_STATES });
  });
  router.post("/api/workspace/invoices/inbox/fetch", async ({ req, res }) => {
    const user = requireManage(req);
    requireEdoc();
    const body = await readJson(req);
    const to = validDate(body.to) ? body.to : today();
    const from = validDate(body.from) ? body.from : isoDay(new Date(Date.parse(`${to}T00:00:00Z`) - 30 * 86_400_000));
    if (from > to) fail400("Başlangıç tarihi bitişten sonra olamaz.", "from");
    const link = integrator();
    const list = await link.inbox({ from, to, limit: 100 });
    let added = 0;
    let known = 0;
    const stamp = now();
    store.tx(() => {
      for (const item of list) {
        if (!item.uuid) continue;
        if (store.get("SELECT 1 FROM einvoice_inbox WHERE uuid = ?", item.uuid)) {
          known += 1;
          continue;
        }
        store.run(
          "INSERT INTO einvoice_inbox (id, uuid, number, sender_vkn, sender_name, issue_date, payable, currency, profile, type_code, status, xml, state, fetched_by, fetched_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)",
          newId("inb"), item.uuid, String(item.number || "").slice(0, 40), String(item.senderVkn || "").slice(0, 11), String(item.senderName || "").slice(0, 200), String(item.issueDate || "").slice(0, 10), roundMoney(item.payable),
          String(item.currency || "TRY").slice(0, 3), String(item.profile || "").slice(0, 40), String(item.typeCode || "").slice(0, 40), String(item.status || "").slice(0, 300), String(item.xml || ""), user.id, stamp, stamp,
        );
        added += 1;
      }
      audit(user, "invoice.inbox.fetched", "inbox", { from, to, received: list.length, added, known });
    });
    // Kaydedilenler entegratörde okundu işaretlenir; işaret konamasa da belge kaybolmaz (bir sonraki çekişte "zaten var").
    let marked = true;
    try {
      await link.markRead(list.map(item => item.uuid).filter(Boolean));
    } catch {
      marked = false;
    }
    publish(user, { kind: "invoices", inbox: true });
    ok(res, { from, to, received: list.length, added, known, marked });
  });
  router.get("/api/workspace/invoices/inbox/:id", async ({ req, res, params }) => {
    requireView(req);
    requireEdoc();
    const row = inboxRow(params.id);
    const xml = store.get("SELECT xml FROM einvoice_inbox WHERE id = ?", row.id).xml;
    let preview = null;
    let readError = "";
    try {
      preview = inboxPreview(row, xml);
    } catch (error) {
      readError = `Belge okunamadı: ${error?.message || error}`;
    }
    ok(res, { ...inboxShape(row), preview, readError });
  });
  router.get("/api/workspace/invoices/inbox/:id/belge.xml", async ({ req, res, params }) => {
    requireView(req);
    requireEdoc();
    const row = inboxRow(params.id);
    const xml = store.get("SELECT xml FROM einvoice_inbox WHERE id = ?", row.id).xml;
    sendBuffer(res, Buffer.from(xml, "utf8"), { type: "application/xml; charset=utf-8", name: `${safeName(row.number || row.uuid)}.xml`, inline: false });
  });
  router.post("/api/workspace/invoices/inbox/:id/import", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    const row = inboxRow(params.id);
    if (row.state === "imported" && row.invoiceId) throw new HttpError(409, `Bu belge ${row.invoiceNumber ? `${row.invoiceNumber} numarasıyla ` : ""}zaten alındı.`, { code: "inbox-imported", invoiceId: row.invoiceId });
    const xml = store.get("SELECT xml FROM einvoice_inbox WHERE id = ?", row.id).xml;
    let preview;
    try {
      preview = inboxPreview(row, xml);
    } catch (error) {
      throw new HttpError(422, `Belge okunamadı: ${error?.message || error}`, { code: "inbox-unreadable" });
    }
    const { parsed } = preview;
    if (!classifyTaxId(parsed.supplier.taxNo).ok) throw new HttpError(422, "Belgedeki satıcının VKN/TCKN'si geçersiz; alış faturasını elle girin.", { code: "inbox-supplier" });
    if (!preview.lines.length) throw new HttpError(422, "Belgede kalem yok.", { code: "inbox-empty" });
    const body = await readJson(req);
    let accountId = accounts().taxIdentity.findByTaxNo(parsed.supplier.taxNo);
    const accountCreated = !accountId;
    let draftId = "";
    store.tx(() => {
      if (!accountId) accountId = accounts().taxIdentity.createForParty(user, parsed.supplier, "supplier");
      const goods = preview.lines.some(line => line.itemId);
      const input = {
        kind: "purchase",
        scenario: goods ? "goods_purchase" : "expense_purchase",
        accountId,
        number: parsed.number,
        issueDate: parsed.issueDate,
        issueTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.issueTime) ? parsed.issueTime : "00:00",
        currency: CURRENCIES[parsed.currency] ? parsed.currency : "TRY",
        rate: parsed.rate || 1,
        pricesIncludeVat: false,
        orderNo: parsed.orderNo,
        despatchNo: parsed.despatchNo,
        note: [`e-Fatura ETTN ${parsed.uuid}`, ...parsed.notes].join(" · ").slice(0, 1000),
        lines: preview.lines.map(line => ({ itemId: line.itemId, name: line.name, code: line.code, description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate, withholdingCode: line.withholdingCode, exemptionCode: line.exemptionCode, expenseCode: line.itemId ? "" : text(body.expenseCode) || "other" })),
        status: "draft",
      };
      let doc;
      try {
        doc = documentInput(input, { mode: "draft" });
      } catch (error) {
        throw new HttpError(422, `Belge alış faturasına çevrilemedi: ${error?.message || error}`, { code: "inbox-convert", field: error?.extra?.field || "" });
      }
      doc.paymentDraft = { rest: "open" };
      doc.importUuid = parsed.uuid && !store.get("SELECT 1 FROM invoices WHERE ettn = ?", parsed.uuid) ? parsed.uuid : "";
      draftId = writeDraft(user, doc);
      store.run("UPDATE einvoice_inbox SET state = 'imported', invoice_id = ?, updated_at = ? WHERE id = ?", draftId, now(), row.id);
      audit(user, "invoice.inbox.imported", row.id, { uuid: row.uuid, draftId, accountId, accountCreated });
    });
    const draft = detail(draftId, user);
    const difference = roundMoney(draft.payableTotal - (parsed.totals.payable || 0));
    publish(user, { kind: "invoices", inbox: true, invoiceId: draftId });
    ok(res, {
      draft,
      accountCreated,
      unmatched: preview.lines.filter(line => !line.itemId).map(line => line.name),
      difference,
      warning: Math.abs(difference) >= 0.01 ? `Programın hesapladığı toplam (${moneyText(draft.payableTotal, draft.currency)}) belgedekinden (${moneyText(parsed.totals.payable, draft.currency)}) farklı; kalemleri kontrol edip kesin.` : "",
    });
  });
  router.post("/api/workspace/invoices/inbox/:id/state", async ({ req, res, params }) => {
    const user = requireManage(req);
    requireEdoc();
    const row = inboxRow(params.id);
    const body = await readJson(req);
    const state = text(body.state);
    if (!["new", "ignored"].includes(state)) fail400("Durum Yeni ya da Yok Sayıldı olabilir.", "state");
    if (row.state === "imported") throw new HttpError(409, "Alış faturası olarak alınmış belge yok sayılamaz; önce taslağı silin ya da faturayı iptal edin.", { code: "inbox-imported" });
    store.tx(() => {
      store.run("UPDATE einvoice_inbox SET state = ?, updated_at = ? WHERE id = ?", state, now(), row.id);
      audit(user, "invoice.inbox.state", row.id, { state });
    });
    publish(user, { kind: "invoices", inbox: true });
    ok(res, inboxShape(inboxRow(row.id)));
  });

  router.get("/api/workspace/invoices/:id", async ({ req, res, params, url }) => {
    const user = requireView(req);
    const excludeReturnId = text(url.searchParams.get("excludeReturn")).slice(0, 120);
    ok(res, parseArchiveInvoiceId(params.id) ? archivedDetail(params.id, user, { excludeReturnId }) : detail(params.id, user, { excludeReturnId, payHint: true }));
  });

  // ---------- Diğer modüller için ----------
  // Kasa (v2.1.0, K5): faturanın peşin tahsilat ve ödemeleri (cari satırı, source = 'invoice') tek kaynaktan (lib/bank/money-lines.mjs,
  // kaynak 4) okunur. İptal edilen faturanınki silinmiştir.
  // Vade takip ve nakit akışı: açık (kısmen ödenmiş dahil) vadeli faturalar. Taksitli olanlar taksit kartından gelir.
  // v2.0.23 (Bulgu 2 D): "Carinin Mevcut Borcu" kartı (ya da stoktan taksitli satışın kartı) açık faturanın borcunu
  // taksitlendirebilir; fatura açığının kartça kapsanan kısmı (kapama, covered) kartın taksitleriyle aynı paradır. Birleşik
  // listeler (yaşlandırma, nakit akış, vade takip, takvim/bildirim) { net: true } ile ister: o kısım faturadan düşülür, kartın
  // taksitleri gösterir. Açık Faturalar raporu, Anlık Durum'un fatura özeti, fatura kartı ve Faturalar listesi net istemez; S229 = A + S230 = A (20.11.2026) ile
  // onlar da kartın aldığı kısmı faturadan düşer (GÖSTERİLEN açık — shownState), ama karar (5) netleşmesi ve şüpheli kuyruğu (yalnız net) onlara GİRMEZ: alış faturası
  // kendi tarafında, şüpheliye alınmış fatura listede (S213 = B), mahsup edilmemiş iade belgesi kendi satırında (K1). Önceden (v2.0.23 Bulgu 2 D – 2.5.0 Ç7b) faturanın
  // kendi açığını gösteriyorlardı (aynı para kartın taksitlerinde de görünüyordu).
  // returns (v2.1.0, K1): Açık Faturalar raporu mahsup edilmemiş iade belgelerini de gösterir (iade belgesinin açığı; satıştan iade
  // müşterinin alacağı → borç tarafı, alıştan iade tedarikçinin borcu → alacak tarafı). Birleşik listeler (yaşlandırma, nakit akış, vade
  // takip, takvim/bildirim, ANLIK DURUM) iade belgesi istemez: orada iade alacağı carinin avansı gibidir (bakiye zaten net).
  const RETURN_SIDE = { sale_return: "purchase", purchase_return: "sale" };
  // Ç5-B: birleşik listeler (net) faturanın TYK NET kalanını gösterir (G1: Mevcut Borç kartının tükettiği kısım kartın taksitlerinde, alış faturası / Alacak Yaz satış
  // borcuna netleşmiş — karar (5); şüpheli kuyruğundaki kısım hariç — M13). Fatura durumu (Açık / Ödendi, Kalan) G2'den (paymentStates).
  function netInvoiceStates(rows) {
    const out = new Map();
    const accountIds = [...new Set(rows.map(row => row.accountId))];
    const many = accountIds.length > BATCH_ACCOUNTS;
    const all = many ? allObligations() : null;
    for (const accountId of accountIds) {
      let result = all ? all.get(accountId) : null;
      if (!all) {
        let ledger = [];
        try {
          ledger = accounts()?.detail ? accounts().detail(accountId, AUDITOR, { withRemaining: false }).ledger || [] : [];
        } catch {
          ledger = [];
        }
        result = obligationsFor(accountId, ledger);
      }
      if (result) for (const [id, state] of result.invoiceNet) out.set(id, state);
    }
    return out;
  }
  // withoutDoubtful (2.5.0 Ç5-B M13; zil / takvim / Vade Takip): net kalanın şüpheli kuyruğundaki kısmı kalem değildir (Vade Takip'te şüpheli ayrı satır). Nakit akışı ve
  // Alacak Yaşlandırma ("Şüpheli Alacak (dilimlere dahil)") bugünkü gibi bütün kalanı okur.
  function openItems(day = today(), { net = false, returns = false, withoutDoubtful = false } = {}) {
    const rows = store.all(`${INVOICE_SQL} WHERE i.status = 'issued' AND i.kind IN ('sale', 'smm', 'purchase'${returns ? ", 'sale_return', 'purchase_return'" : ""}) AND i.plan_id = ''`);
    const states = paymentStates(rows);
    const netStates = net && !legacyClosing ? netInvoiceStates(rows) : null;
    const netOpen = id => {
      const value = netStates.get(id);
      return value ? roundMoney(value.remaining - (withoutDoubtful ? value.doubtful || 0 : 0)) : 0;
    };
    return rows
      .map(row => ({ row, state: states.get(row.id) }))
      // Net istemeyen (Açık Faturalar, Anlık Durum): GÖSTERİLEN açık (shownState — S229 = A); eski kapama düzeninin net yolu da kart payını düşer (bugünkü gibi).
      .map(({ row, state }) => ({ row, state, shown: state ? shownState(row, state) : null }))
      .map(({ row, state, shown }) => ({ row, state: net ? state : shown, open: state ? (netStates ? netOpen(row.id) : roundMoney(net ? state.open - (state.covered || 0) : shown.open)) : 0 }))
      .filter(({ state, open }) => state && open > 0.005)
      .map(({ row, state, open }) => ({ id: row.id, number: row.number, kind: row.kind, side: RETURN_SIDE[row.kind] || INVOICE_KINDS[row.kind].side, ...(RETURN_SIDE[row.kind] ? { isReturn: true } : {}), accountId: row.accountId, accountName: parseJson(row.partyJson, {}).name || row.accountName, phone: row.accountPhone, dueDate: row.dueDate || row.issueDate, issueDate: row.issueDate, payable: row.tryPayable, open, ...(net && state.covered > 0.005 ? { coveredByPlan: state.covered } : {}), state: state.state, days: Math.round((Date.parse(`${row.dueDate || row.issueDate}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000) }));
  }
  // Tahsilat takvimi ve sağ alt bildirimler: vadesi geçen, bugün ve 7 gün içinde vadesi gelen açık faturalar.
  function dueItems(day = today()) {
    return openItems(day, { net: true, withoutDoubtful: true })
      .filter(item => item.days <= 7)
      .map(item => ({
        id: `invoice|${item.id}`,
        source: "invoice",
        invoiceId: item.id,
        direction: item.side === "sale" ? "in" : "out",
        person: item.accountName,
        caseNo: "",
        caseKey: "",
        tab: "",
        label: `${item.side === "sale" ? "Tahsil Edilecek" : "Ödenecek"} Fatura ${item.number}`,
        kind: "date",
        dueDate: item.dueDate,
        dueText: dayText(item.dueDate),
        amount: item.open,
        partial: item.open < item.payable - 0.005,
        days: item.days,
        state: item.days === 0 ? "today" : item.days < 0 ? "overdue" : "upcoming",
      }));
  }
  const fingerprint = () => {
    const row = store.get("SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') AS f FROM invoices");
    // Kapama (ödenen/kalan) cari hareketlerine de bağlıdır: tahsilat girilince açık fatura kapanır.
    const entries = store.get("SELECT COUNT(*) || '/' || COALESCE(MAX(COALESCE(updated_at, created_at)), '') AS f FROM account_entries");
    // 2.5.2 KİLİT PAKETİ TUR 3 (G1): faturanın açığı Dönem Kilidi'ne de bağlıdır (S-T4-1-K = A) — takvim ve Anlık Durum önbelleği kilit değişince yenilenir (lib/obligation-input.mjs lockPrintOf).
    return `${row.f}|${entries.f}|${lockPrintOf(store)}`;
  };
  const countForAccount = accountId => store.get("SELECT COUNT(*) AS n FROM invoices WHERE account_id = ? AND status <> 'cancelled'", accountId).n;
  // Taksit kartı tahsilatı değişince (plans.mjs) faturanın kendi kartı faturanın açığına eşitlenir; aynı işlemin içinde.
  const syncOwnCard = (user, invoiceId) => {
    const row = store.get("SELECT id, plan_id AS planId, payment_json AS paymentJson, status FROM invoices WHERE id = ?", invoiceId);
    if (row?.status === "issued" && row.planId) ownCard(user, row, { plans: new Set() }, "Taksit tahsilatı değişti");
  };
  /**
   * Banka → Masraf, KDV'li (faturalı) kip (v2.1.0 Aşama 4; banka planı §3.7 #13, K2): Hizmet ve Gider Alışı faturası (tek kalem, masraf türünün
   * adıyla; hesap 770 Banka Masrafları ya da 653 Komisyon) + bu banka hesabından peşin havale ödemesi. Çağıran Banka servisidir ve kendi
   * bank.post işleminin İÇİNDEN çağırır (fatura, cari, ödeme satırı ve masraf başlığı tek işlem). Tutarlar faturanın kendi hesabından gelir
   * (KDV dahilde ödenecek = girilen tutar). Dönüş: { id, number, netMinor, vatMinor, payableMinor, paymentEventId }.
   */
  function issueBankFee(user, { partyId, number, date, name, expenseCode, vatRate, unitPrice, pricesIncludeVat, bankAccountId, note = "" }) {
    const doc = documentInput({ kind: "purchase", scenario: "expense_purchase", accountId: partyId, number, issueDate: date, pricesIncludeVat, discountRate: 0, stoppageRate: 0, note, lines: [{ name, qty: 1, unitPrice, vatRate, expenseCode }] }, { mode: "issue" });
    const payable = c2(doc.money.payable);
    const payment = { cash: [{ amount: payable, method: "bank", bankAccountId }], cheques: [], endorse: [], paid: payable, rest: 0, mode: "none", installments: null, dueDate: doc.date };
    const written = writeIssued(user, doc, payment, {});
    const paymentRow = store.get("SELECT event_id AS eventId FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'out' AND method = 'bank' LIMIT 1", written.id);
    return { id: written.id, number: written.number, netMinor: Math.round(Number(doc.money.net) || 0), vatMinor: Math.round(Number(doc.money.vat) || 0), payableMinor: Math.round(Number(doc.money.payable) || 0), paymentEventId: paymentRow?.eventId || "" };
  }
  /**
   * GG2 (Banka → Ters Kaydet, kilitli dönemdeki KDV'li masraf): asıl faturanın bütün kalemleri için bugün (date) tarihli Alıştan İade faturası +
   * bu banka hesabına iade tahsilatı (havale, fin_ref). Kapanmış dönem değişmez (yaygın uygulama: kilitli dönemdeki faturanın düzeltmesi açık
   * dönemde iade faturasıyla). Banka servisi kendi bank.post işleminin İÇİNDEN çağırır. Dönüş: { id, number, payableMinor, paymentEventId }.
   */
  function issueBankFeeReturn(user, { invoiceId, date, bankAccountId, note = "" }) {
    const original = invoiceRow(invoiceId);
    const lines = linesOf(original.id).map(line => ({ originLineId: line.id, qty: line.qty }));
    const doc = documentInput({ kind: "purchase_return", originalId: original.id, issueDate: date, note, lines }, { mode: "issue", fromBank: true });
    const payable = c2(doc.money.payable);
    const payment = { cash: [{ amount: payable, method: "bank", bankAccountId }], cheques: [], endorse: [], paid: payable, rest: 0, mode: "none", installments: null, dueDate: doc.date };
    const written = writeIssued(user, doc, payment, {});
    const paymentRow = store.get("SELECT event_id AS eventId FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'in' AND method = 'bank' LIMIT 1", written.id);
    return { id: written.id, number: written.number, payableMinor: Math.round(Number(doc.money.payable) || 0), paymentEventId: paymentRow?.eventId || "" };
  }
  /**
   * POS komisyon faturası taslağı (2.2.0, plan §4.3/3): sağlayıcı carisine "Hizmet ve Gider Alışı", tek kalem "POS ve Ödeme Kuruluşu Komisyonları"
   * (653), KDV %20 DAHİL, tutar = ayın bağlanmamış kesintileri − komisyon iadeleri. Kullanıcı gelen e-faturayla karşılaştırıp kaydeder. Dönüş: kimlik.
   */
  function createCommissionDraft(user, { partyId, date, amountMinor, note = "" }) {
    const doc = documentInput({ kind: "purchase", scenario: "expense_purchase", accountId: partyId, issueDate: date, pricesIncludeVat: true, discountRate: 0, stoppageRate: 0, note, lines: [{ name: "POS ve Ödeme Kuruluşu Komisyonları", qty: 1, unitPrice: amountMinor / 100, vatRate: 20, expenseCode: "commission" }] }, { mode: "draft" });
    doc.paymentDraft = {};
    return writeDraft(user, doc);
  }
  return { restoreOffset, prepareRepeats: safeRepeats, writeOffGuardOf, stockReturnGuardOf, returnCuts, pendingCoverCuts, openItems, dueItems, fingerprint, countForAccount, list, listQuery, detail, settings, paymentStates, entryStates, allEntryStates, obligationsFor, obligationsOf, doubtfulHoldingsOf, allObligations, forgetSettled, cardLedgerState: settledFor, legacyView: legacyClosing, lastPrices, searchItems, returnable, cancel, deleteInvoice, restoreDeleted, syncOwnCard, repairOwnCards, relockOwnCards, settleLegacyHeld, ownCardHeld, heldInvoicesOf, coverKeptClass, coverKeptLeft, keepSplit, keptPlanIds, repairScreen, issueBankFee, issueBankFeeReturn, createCommissionDraft };
}
