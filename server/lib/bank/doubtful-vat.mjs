// Değersiz Alacak'ta KDV payı (2.5.5; KDVK 29/4, VUK 322). Kullanıcı kararı S-MMI-5 = A: kutu varsayılan işaretsiz; işaretlenirse pay FATURADAN orantılıdır (değersiz tutar × faturanın
// KDV'si / KDV dahil toplamı); Borç Yaz / açılıştan doğan alacakta pay yoktur. Pay satır yazılırken hesaplanır ve satırda saklanır (account_entries.vat_minor, vat_detail); sonradan
// yeniden hesaplanmaz. Kapama kuralı burada YAZILMAZ: hangi borcun şüphelide olduğu carinin borç sırasından okunur.
//
// 1. Kalemler: borç sırasının şüpheli payı olan alacak kalemleri, vadesiyle (eşitse borç sırasının kendi sırasıyla) — yıl sonu devrinin payları dizdiği sıra (devir/plan.mjs doubtfulShares).
// 2. Carinin açık şüpheli kayıtları (kayıt günü, eşitse yazım sırası) payları sırayla tüketir; yazılan kayıttan öncekilerin kalanı atlanır. Yetmeyen tutar faturasızdır.
// 3. Kalemin faturası: canlı dosyadan; yıl sonu devriyle gelen payda arşivden (salt okunur, yıl başına bir kez açılır).
// 4. Fatura başına K = beyan edilen KDV (KDV − tevkifat), T = ödenecek; ikisi de kaydedilmiş satıştan iadeler düşülerek.
// 5. Pay BİRİKİMLİ yuvarlanır: yuvarla(o faturadan bugüne kadar yazılan tutar × K ÷ T) − önceki paylar. Kutusu işaretsiz satırlar birikime girmez (vat_detail boş).
import { bookTypeOf } from "../book-type.mjs";
import { archiveYearsOf, withArchiveDb } from "../devir/archive-invoices.mjs";
import { UNKNOWN_ITEM, doubtfulPieceOf } from "../devir/doubtful-piece.mjs";
import { minorText, toMinor } from "../minor.mjs";

const lastPart = value => String(value || "").split(":").at(-1);
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Kaydın payından `minor` kadarının düştüğü kalemler (saf). items: borç sırasının kalemleri (side, vade, doubtful — TL); records: carinin kayıtları [{ id, remainingMinor }], kayıt sırasıyla.
 * Dönüş: { pieces: [{ item, minor }], outsideMinor } — outsideMinor: hiçbir kaleme düşmeyen tutar.
 */
export function writeOffPieces({ items = [], records = [], recordId, minor }) {
  let skip = 0;
  for (const record of records) {
    if (record.id === recordId) break;
    skip += Math.max(0, record.remainingMinor || 0);
  }
  let rest = minor;
  const pieces = [];
  const shares = items
    .map((item, index) => ({ item, index, left: item.side === "receivable" ? toMinor(Number(item.doubtful) || 0) : 0 }))
    .filter(share => share.left > 0)
    .sort((a, b) => cmp(a.item.vade || a.item.date || "", b.item.vade || b.item.date || "") || a.index - b.index);
  for (const share of shares) {
    if (!(rest > 0)) break;
    const passed = Math.min(skip, share.left);
    skip -= passed;
    const take = Math.min(share.left - passed, rest);
    if (!(take > 0)) continue;
    pieces.push({ item: share.item, minor: take });
    rest -= take;
  }
  return { pieces, outsideMinor: Math.max(0, rest) };
}

/** Tek faturanın payı (saf; kuruş, tamsayı aritmetiği, yarım yukarı). prior: aynı faturaya önceden yazılmış { tutar, pay } toplamı. Sonuç [0, vat − prior.pay] aralığındadır. */
export function vatShareMinor({ minor, vat, total, prior = { tutar: 0, pay: 0 } }) {
  if (!(vat > 0) || !(total > 0) || !(minor > 0)) return 0;
  const written = BigInt(prior.tutar + minor);
  const upTo = Number((2n * written * BigInt(vat) + BigInt(total)) / (2n * BigInt(total)));
  return Math.max(0, Math.min(upTo - prior.pay, vat - prior.pay));
}

/** Satırların saklı dökümünden (vat_detail) fatura → { tutar, pay } toplamı. */
export function priorShares(details) {
  const out = new Map();
  for (const text of details) {
    let list = [];
    try {
      list = JSON.parse(text || "[]");
    } catch {
      continue;
    }
    for (const row of Array.isArray(list) ? list : []) {
      const sum = out.get(row.fatura) || { tutar: 0, pay: 0 };
      out.set(row.fatura, { tutar: sum.tutar + (Number(row.tutar) || 0), pay: sum.pay + (Number(row.pay) || 0) });
    }
  }
  return out;
}

const INVOICE_COLUMNS = "id, kind, try_vat AS vat, try_withheld AS withheld, try_payable AS payable";
const RETURN_KIND = "kind = 'sale_return' AND status = 'issued'";
const ids = set => JSON.stringify([...set]);
const IN_LIST = "IN (SELECT value FROM json_each(?))";

export const VAT_SHARE_WHY = Object.freeze({
  professional: "Defter Türü Serbest Meslek Kazanç Defteri olduğu için değersiz alacakta KDV payı indirilmez.",
  smm: "Alacak Serbest Meslek Makbuzu'ndan doğduğu için değersiz alacakta KDV payı indirilmez.",
  archive: "Alacağın faturası geçen yılın arşivinden okunamadı; KDV payı ayrılamaz.",
  unknown: "Bu alacağın faturası bulunamadığı için KDV payı ayrılamaz.",
  none: "Bu alacak faturadan doğmadığı için KDV payı yok.",
  noVat: "Bu alacağın faturasında KDV yok.",
  tiny: "Bu tutarın KDV payı bir kuruşun altında.",
  noAmount: "Bu tarihle değersiz yazılabilecek tutar yok.",
});
const NOTE_REASON = { none: "faturadan doğmadığı", unknown: "faturası bulunamadığı", smm: "Serbest Meslek Makbuzu'ndan doğduğu" };

/** itemsOf(cari): carinin borç sırasının kalemleri (routes/invoices.mjs doubtfulItemsOf). companies, companyId: arşiv yılları için. */
export function createDoubtfulVat({ store, companies = null, companyId = "", itemsOf = () => [] }) {
  const hasTable = (db, name) => Boolean(db.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", name));

  // Dosyadaki (canlı ya da arşiv) satıştan iadeler: fatura kimliği → iadeler. Devirden sonra yazılan iadenin asıl faturası devir kaleminin kimliğindedir (son parçası fatura); kalemi
  // olmayan faturada (taksitli satış, kapanmış fatura) bağ arşiv başvurusundadır (archive_refs).
  function returnsIn(db, party, until = "") {
    const refs = hasTable(db, "archive_refs") ? "(SELECT x.archive_id FROM archive_refs x WHERE x.src_table = 'invoices' AND x.src_id = i.id AND x.field = 'original_id' LIMIT 1)" : "''";
    return db.all(`SELECT ${INVOICE_COLUMNS}, original_id AS originalId, ${refs} AS archiveId FROM invoices i WHERE account_id = ? AND ${RETURN_KIND}${until ? " AND issue_date <= ?" : ""}`, party, ...(until ? [until] : []))
      .map(row => ({ ...row, original: lastPart(row.originalId || row.archiveId) }));
  }

  // Parçaların faturaları: { refs: [{ invoice } | { unknown } | {}] (parça sırasıyla), facts: fatura → { kind, vatMinor, totalMinor }, unreadable }.
  function sourcesOf(party, pieces) {
    const refs = pieces.map(({ item }) => {
      if (item.invoiceId) return { invoice: lastPart(item.invoiceId) };
      if (String(item.key || "").startsWith("inv:")) return { invoice: lastPart(item.key) };
      const tag = doubtfulPieceOf(item.lineId)?.tag || "";
      if (tag === UNKNOWN_ITEM || tag === "k") return { unknown: true };
      if (tag.startsWith("i.")) return { invoice: tag.slice(2) };
      // Taksit kartının devirle gelen payı kartın taksitine konamadıysa (taksiti silinmiş) kartı satırın kendisinde yazılıdır.
      const plan = item.planId || (tag.startsWith("t.") ? store.get("SELECT source_id AS id FROM account_entries WHERE id = ?", item.lineId)?.id || tag.slice(2) : "");
      return plan ? { plan } : {};
    });
    const cards = new Map(store.all(`SELECT id, invoice_id AS invoice, devir_run AS run FROM plans WHERE id ${IN_LIST}`, ids(new Set(refs.map(ref => ref.plan).filter(Boolean)))).map(row => [row.id, row]));
    const pendingCards = new Set();
    for (const ref of refs) {
      if (!ref.plan) continue;
      const card = cards.get(ref.plan);
      if (card?.invoice) ref.invoice = lastPart(card.invoice);
      else if (card?.run) pendingCards.add(ref.plan);
    }
    const facts = new Map();
    const pending = new Set(refs.map(ref => ref.invoice).filter(Boolean));
    const returns = new Map();
    const collect = (db, until) => {
      for (const row of returnsIn(db, party, until)) returns.set(row.id, row);
      for (const row of db.all(`SELECT ${INVOICE_COLUMNS} FROM invoices WHERE status = 'issued' AND id ${IN_LIST}`, ids(pending))) {
        facts.set(row.id, row);
        pending.delete(row.id);
      }
    };
    if (pending.size || pendingCards.size) collect(store);
    let unreadable = false;
    if (pending.size || pendingCards.size) {
      for (const year of archiveYearsOf(companies, companyId)) {
        const read = withArchiveDb(year.file, db => {
          for (const card of db.all(`SELECT id, invoice_id AS invoice, devir_run AS run FROM plans WHERE id ${IN_LIST}`, ids(pendingCards))) {
            if (!card.invoice && card.run) continue; // kart bu yıla da devirle gelmiş: bağ daha eski arşivde
            pendingCards.delete(card.id);
            if (!card.invoice) continue;
            const invoice = lastPart(card.invoice);
            for (const ref of refs) if (ref.plan === card.id) ref.invoice = invoice;
            if (!facts.has(invoice)) pending.add(invoice);
          }
          collect(db, /^\d{4}-\d{2}-\d{2}$/.test(year.cutoff) ? year.cutoff : `${year.year}-12-31`);
          return true;
        });
        if (!read) unreadable = true;
        if (unreadable || (!pending.size && !pendingCards.size)) break;
      }
      if (pending.size || pendingCards.size) unreadable = true;
    }
    for (const fact of facts.values()) {
      const own = [fact, ...[...returns.values()].filter(row => row.original === fact.id).map(row => ({ vat: -row.vat, withheld: -row.withheld, payable: -row.payable }))];
      const sum = column => own.reduce((total, row) => total + toMinor(Number(row[column]) || 0), 0);
      fact.vatMinor = sum("vat") - sum("withheld");
      fact.totalMinor = sum("payable");
    }
    return { refs, facts, unreadable };
  }

  /**
   * Değersiz yazılacak tutarın KDV payı: { minor, detail: [{ fatura, tutar, pay }], why, note } (kuruş). why doluysa pay yoktur ve nedeni odur; note: payı olan tutarın yanında payı
   * hesaplanmayan kısım. Satır YAZILMADAN önceki duruma göre çağrılır. records: carinin şüpheli kayıtları [{ id, remainingMinor }], kayıt sırasıyla.
   */
  function writeOffVatShare({ party, records, recordId, minor }) {
    const closed = why => ({ minor: 0, detail: [], why: VAT_SHARE_WHY[why], note: "" });
    const book = bookTypeOf(store);
    if (book === "professional") return closed("professional");
    if (!(minor > 0)) return closed("noAmount");
    const { pieces, outsideMinor } = writeOffPieces({ items: itemsOf(party), records, recordId, minor });
    const { refs, facts, unreadable } = sourcesOf(party, pieces);
    if (unreadable) return closed("archive");
    const apart = { none: outsideMinor, unknown: 0, smm: 0 };
    const byInvoice = new Map();
    pieces.forEach((piece, index) => {
      const { invoice, unknown } = refs[index];
      const fact = invoice ? facts.get(invoice) : null;
      if (book === "unset" && fact?.kind === "smm") apart.smm += piece.minor;
      else if (fact && ["sale", "smm"].includes(fact.kind)) byInvoice.set(invoice, (byInvoice.get(invoice) || 0) + piece.minor);
      else apart[unknown ? "unknown" : "none"] += piece.minor;
    });
    if (!byInvoice.size) return closed(apart.smm ? "smm" : apart.unknown ? "unknown" : "none");
    const prior = priorShares(store.all("SELECT vat_detail AS detail FROM account_entries WHERE account_id = ? AND vat_minor > 0", party).map(row => row.detail));
    const detail = [...byInvoice].map(([fatura, tutar]) => ({ fatura, tutar, pay: vatShareMinor({ minor: tutar, vat: facts.get(fatura).vatMinor, total: facts.get(fatura).totalMinor, prior: prior.get(fatura) }) }));
    const total = detail.reduce((sum, row) => sum + row.pay, 0);
    if (!total) return closed(detail.every(row => !(facts.get(row.fatura).vatMinor > 0)) ? "noVat" : "tiny");
    const parts = Object.entries(apart).filter(([, value]) => value > 0);
    const note = parts.map(([key, value]) => `Tutarın ${minorText(value)}'si ${NOTE_REASON[key]} için o kısma KDV payı hesaplanmadı.`).join(" ");
    return { minor: total, detail, why: "", note };
  }
  return { writeOffVatShare };
}
