// Değersiz Alacak'ta KDV payı (2.5.5; KDVK 29/4, VUK 322). Kullanıcı kararı S-MMI-5 = A: kutu varsayılan işaretsiz; işaretlenirse pay FATURADAN orantılıdır (değersiz tutar × faturanın
// KDV'si / KDV dahil toplamı); Borç Yaz / açılıştan doğan alacakta pay yoktur. Pay satır yazılırken hesaplanır ve satırda saklanır (account_entries.vat_minor, vat_detail); sonradan
// yeniden hesaplanmaz. Kapama kuralı burada YAZILMAZ: hangi borcun hangi şüpheli kayıtta olduğu carinin borç sırasından okunur.
//
// 1. Kaydın borçları: borç sırasının o kayda ayırdığı alacak kalemleri (önce kayıt gününe kadar doğmuş olanlar), kapama sırasıyla; Değersiz satırları yazılmamış sayılarak. Borç sırası Değersiz
//    satırını her zaman en eski borçtan düşer, satırın payı ise yazıldığı günkü faturadandır: ikisi karışırsa bir satır silinip yeniden yazılınca pay kaybolur (dk-son-4).
// 2. Kaydın yazılmış satırları kendi dökümündeki faturadan, faturasız kısmı faturasız borçtan, gerisi (kutusu işaretsiz satırlar da) sırayla düşer; yeni satır kalandan alınır. Yetmeyen tutar faturasızdır.
// 3. Kalemin faturası: canlı dosyadan; yıl sonu devriyle gelen payda arşivden (salt okunur, yıl başına bir kez açılır).
// 4. Fatura başına K = beyan edilen KDV (KDV − tevkifat), T = ödenecek; ikisi de kaydedilmiş satıştan iadeler düşülerek.
// 5. Yıl sonu devri kalanı borç sırasının bıraktığı kalemlerle taşır (Değersiz satırı en eski borçtan düşmüş olarak). Devrin sakladığı geçmişte (devir_history) o yılın Değersiz satırları vardır:
//    dökümleri arşivden okunur, pay devredilmemiş dosyadaki gibi hesaplanır (pastOf). Arşiv okunamıyorsa pay hesaplanmaz. Geçmişi olmayan yılda (2.5.4 ve öncesiyle devredilmiş) borçların KDV
//    oranı farklıysa kaydın kendi borcu bilinmez → pay hesaplanmaz, nedeni yazılır (carriedUnclear).
// 6. Borçlar bugünkü kayıt ve borç sırasıyla dağıtılır: Değersiz satırı yazıldıktan sonra sırada ondan önce duran kayıt listeden çıkarılmışsa ya da oraya yeni kayıt / borç girmişse
//    (geriye tarihli yazım, geri yükleme) satır başka borca kayar → borçlar karışıksa pay hesaplanmaz, nedeni yazılır (shiftedBy).
//    2.5.8: satır düştüğü borçları kendisi saklar (account_entries.debt_detail; kutusu işaretsiz satır da). Tamamı değersiz yazılmış ve bütün satırları dökümlü öbür kaydın borçları yerinde
//    durur, sırayı kaydırmaz. Dökümü boş satır (2.5.7 ve öncesi, ya da borcu ayrılamayan satır) bugünkü gibi sıradan okunur; döküm sonradan doldurulmaz.
//    S-258-112 = A: kayıt alındıktan sonra carinin başka bir kaydı şüpheliden çıkarıldıysa çıkarılan borç artık şüpheli değildir, açık kalan kayıt onu tutamaz. Kaydın kendi borcu alınırken saklanır
//    (doubtful_receivables.held_debts); ancak tutarı hangi borç olduğunu belli ediyorsa (ownDebts). Çıkarma yoksa dağıtım sıradandır (M13).
// 7. Pay BİRİKİMLİ yuvarlanır: yuvarla(o faturadan bugüne kadar yazılan tutar × K ÷ T) − önceki paylar. Kutusu işaretsiz satırlar birikime girmez (vat_detail boş).
import { bookTypeOf } from "../book-type.mjs";
import { archiveYearsOf, closedArchives, withArchiveDb } from "../devir/archive-invoices.mjs";
import { UNKNOWN_ITEM, doubtfulPieceOf } from "../devir/doubtful-piece.mjs";
import { hasHistory, readHistory } from "../devir/history.mjs";
import { DEVIR_YEARS_KEY, devirBaseOf } from "../devir/kurallar.mjs";
import { minorText, toMinor } from "../minor.mjs";

const lastPart = value => String(value || "").split(":").at(-1);

/** Satırın saklı dökümü: vat_detail [{ fatura, tutar, pay }] (kutusu işaretsiz satırda boş), debt_detail [{ key, invoice, plan, minor }] (2.5.8'den önce yazılmış satırda boş). */
function detailOf(text) {
  try {
    const list = JSON.parse(text || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Saklı borç ile bugünkü borç aynı faturanın ya da aynı kartın mı. */
const sameDebtHome = (debt, piece) => Boolean((debt.invoice && debt.invoice === piece.invoice) || (debt.plan && debt.plan === piece.plan));

/**
 * Yeni satırın düştüğü borçlar (saf). pieces: kaydın borçları, sırayla [{ invoice, minor, key }] (invoice boş: faturasız); written: kaydın yazılmış satırları [{ minor, detail, debts }].
 * Borçları saklı satır yalnız onlardan düşer: önce borcun kendisi, yoksa (taksitleri yeniden dağıtılmış kart) aynı faturanın ya da kartın öbür borcu.
 * Dönüş: { taken: [{ index, minor }], outsideMinor } — outsideMinor: hiçbir borca düşmeyen tutar.
 */
export function writeOffPieces({ pieces = [], written = [], minor }) {
  const left = pieces.map(piece => piece.minor);
  const drop = (amount, fits = () => true) => {
    let rest = amount;
    const taken = [];
    pieces.forEach((piece, index) => {
      const take = rest > 0 && fits(piece) ? Math.min(left[index], rest) : 0;
      if (!(take > 0)) return;
      left[index] -= take;
      rest -= take;
      taken.push({ index, minor: take });
    });
    return { taken, rest: Math.max(0, rest) };
  };
  let loose = 0;
  for (const row of written) {
    if (row.debts?.length) {
      for (const debt of row.debts) loose += drop(drop(debt.minor, piece => piece.key === debt.key).rest, piece => sameDebtHome(debt, piece)).rest;
      continue;
    }
    const billed = row.detail.reduce((sum, { tutar }) => sum + tutar, 0);
    for (const { fatura, tutar } of row.detail) loose += drop(tutar, piece => piece.invoice === fatura).rest;
    loose += row.detail.length ? drop(row.minor - billed, piece => !piece.invoice).rest : row.minor;
  }
  drop(loose);
  const { taken, rest } = drop(minor);
  return { taken, outsideMinor: rest };
}

/**
 * Şüpheli kayıtların kendi borçları (saf; S-258-112, S-258-120 = A). pieces: carinin bütün açık borçları, sırayla [{ key, invoice, plan, minor, at: yazıldığı an, day: belge günü }]; records: kayıtlar, sırayla [{ id, minor, at, date,
 * debts: bilinen borçları }]. Borcu bilinmeyen kayıtta borç ancak tutar onu belli ediyorsa bulunur: öbür kayıtların tutmadığı borçlarda tek faturanın (kartın) açığı ya da en eski borçların toplamı kuruşu kuruşuna o
 * tutarsa (ikisi de tutuyorsa fatura), ya da açık tek borç varsa. Kayıttan sonra yazılmış (at) ya da kaydın gününden sonra kesilmiş (day; geçmiş tarihle girilen kayıt) borç aranmaz: kayıt alınırken yoktu. Dönüş: Map(kayıt → [{ key, invoice, plan, minor }]); belli
 * olmayan kayıt haritada yoktur.
 */
export function ownDebts({ pieces = [], records = [] }) {
  const left = pieces.map(piece => piece.minor);
  const places = pieces.map((_, index) => index);
  const sum = list => list.reduce((total, index) => total + left[index], 0);
  const take = (list, minor) => {
    const debts = [];
    let rest = minor;
    for (const index of list) {
      const part = Math.min(left[index], rest);
      if (!(part > 0)) continue;
      left[index] -= part;
      rest -= part;
      debts.push({ key: pieces[index].key, invoice: pieces[index].invoice || "", plan: pieces[index].plan || "", minor: part });
    }
    return { debts, rest };
  };
  const out = new Map();
  for (const { id, debts = [] } of records) {
    if (!debts.length) continue;
    out.set(id, debts);
    for (const debt of debts) take(places.filter(index => sameDebtHome(debt, pieces[index])), take(places.filter(index => pieces[index].key === debt.key), debt.minor).rest);
  }
  for (const { id, minor, at = "\uffff", date = "\uffff" } of records) {
    if (out.has(id) || !(minor > 0)) continue;
    const open = places.filter(index => left[index] > 0 && !(pieces[index].at > at) && !(pieces[index].day > date));
    const homes = new Map();
    for (const index of open) {
      const home = pieces[index].invoice || pieces[index].plan || pieces[index].key;
      homes.set(home, [...(homes.get(home) || []), index]);
    }
    const eldest = open.filter((_, place) => sum(open.slice(0, place + 1)) <= minor);
    const single = homes.size === 1 ? open : [...homes.values()].find(home => sum(home) === minor);
    const list = single || (eldest.length && sum(eldest) === minor ? eldest : null);
    if (list) out.set(id, take(list, minor).debts);
  }
  return out;
}

/** Tek faturanın payı (saf; kuruş, tamsayı aritmetiği, yarım yukarı). prior: aynı faturaya önceden yazılmış { tutar, pay } toplamı. Sonuç [0, vat − prior.pay] aralığındadır. */
export function vatShareMinor({ minor, vat, total, prior = { tutar: 0, pay: 0 } }) {
  if (!(vat > 0) || !(total > 0) || !(minor > 0)) return 0;
  const written = BigInt(prior.tutar + minor);
  const upTo = Number((2n * written * BigInt(vat) + BigInt(total)) / (2n * BigInt(total)));
  return Math.max(0, Math.min(upTo - prior.pay, vat - prior.pay));
}

/** Satırların dökümünden fatura → { tutar, pay } toplamı. */
export function priorShares(details) {
  const out = new Map();
  for (const row of details.flat()) {
    const sum = out.get(row.fatura) || { tutar: 0, pay: 0 };
    out.set(row.fatura, { tutar: sum.tutar + (Number(row.tutar) || 0), pay: sum.pay + (Number(row.pay) || 0) });
  }
  return out;
}

const INVOICE_COLUMNS = "id, kind, number, try_vat AS vat, try_withheld AS withheld, try_payable AS payable, COALESCE(NULLIF(issued_at, ''), created_at) AS at, issue_date AS day";
const RETURN_KIND = "kind = 'sale_return' AND status = 'issued'";
const ids = set => JSON.stringify([...set]);
const IN_LIST = "IN (SELECT value FROM json_each(?))";
const EVERY_DEBT = Object.freeze([{ id: "", date: "9999-12-31", remainingMinor: Number.MAX_SAFE_INTEGER }]); // bütün borçları tutan kayıt

export const VAT_SHARE_WHY = Object.freeze({
  professional: "Defter Türü Serbest Meslek Kazanç Defteri olduğu için değersiz alacakta KDV payı indirilmez.",
  smm: "Alacak Serbest Meslek Makbuzu'ndan doğduğu için değersiz alacakta KDV payı indirilmez.",
  archive: "Alacağın faturası geçen yılın arşivinden okunamadı; KDV payı ayrılamaz.",
  unknown: "Bu alacağın faturası bulunamadığı için KDV payı ayrılamaz.",
  none: "Bu alacak faturadan doğmadığı için KDV payı yok.",
  card: "Bu borç sonradan taksitlendirildiği için faturasıyla eşleştirilemiyor; KDV payı yok.",
  noVat: "Bu alacağın faturasında KDV yok.",
  tiny: "Bu tutarın KDV payı bir kuruşun altında.",
  done: "Bu tutarın KDV payı daha önceki Değersiz Alacak satırında alındı.",
  devir: "Yıl sonu devrinden önce de Değersiz Alacak yazıldığı için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.",
  past: "Geçen yılın Değersiz Alacak satırları arşivden okunamadı; KDV payı ayrılamaz.",
  released: "Değersiz Alacak yazıldıktan sonra bir şüpheli alacak listeden çıkarıldığı için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.",
  inserted: "Değersiz Alacak yazıldıktan sonra daha eski tarihli bir şüpheli alacak ya da borç eklendiği için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.",
  late: "Şüpheli alacağa alındıktan sonra vadesi daha erken bir borç eklendiği için tutarın hangi faturadan geldiği ayrılamıyor; KDV payı önerilmez, mali müşavirinize danışın.",
  noAmount: "Bu tarihle değersiz yazılabilecek tutar yok.",
});
const NOTE_REASON = { none: "faturadan doğmadığı", unknown: "faturası bulunamadığı", smm: "Serbest Meslek Makbuzu'ndan doğduğu", card: "sonradan taksitlendirildiği" };

/** holdingsOf(cari, kayıtlar, yerinde duran borçlar): şüpheli kayıtların tuttuğu borçlar (routes/invoices.mjs doubtfulHoldingsOf). companies, companyId: arşiv yılları için. */
export function createDoubtfulVat({ store, companies = null, companyId = "", holdingsOf = () => new Map() }) {
  const hasTable = (db, name) => Boolean(db.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", name));
  const columnOf = (db, table, name) => (db.get("SELECT 1 AS found FROM pragma_table_info(?) WHERE name = ?", table, name) ? name : "''"); // arşiv eski düzende olabilir

  // Dosyadaki (canlı ya da arşiv) satıştan iadeler: fatura kimliği → iadeler. Devirden sonra yazılan iadenin asıl faturası devir kaleminin kimliğindedir (son parçası fatura); kalemi
  // olmayan faturada (taksitli satış, kapanmış fatura) bağ arşiv başvurusundadır (archive_refs).
  function returnsIn(db, party, until = "") {
    const refs = hasTable(db, "archive_refs") ? "(SELECT x.archive_id FROM archive_refs x WHERE x.src_table = 'invoices' AND x.src_id = i.id AND x.field = 'original_id' LIMIT 1)" : "''";
    return db.all(`SELECT ${INVOICE_COLUMNS}, original_id AS originalId, ${refs} AS archiveId FROM invoices i WHERE account_id = ? AND ${RETURN_KIND}${until ? " AND issue_date <= ?" : ""}`, party, ...(until ? [until] : []))
      .map(row => ({ ...row, original: lastPart(row.originalId || row.archiveId) }));
  }

  // Borçların faturaları: { refs: [{ invoice } | { unknown } | { covers } | {}] (borç sırasıyla), facts: fatura → { kind, vatMinor, totalMinor }, missing(ref): faturası arşivden okunamadı }.
  function sourcesOf(party, items) {
    const refs = items.map(item => {
      if (item.invoiceId) return { invoice: lastPart(item.invoiceId) };
      if (String(item.key || "").startsWith("inv:")) return { invoice: lastPart(item.key) };
      const tag = doubtfulPieceOf(item.lineId)?.tag || "";
      if (tag === UNKNOWN_ITEM || tag === "k") return { unknown: true };
      if (tag.startsWith("i.")) return { invoice: tag.slice(2) };
      // Taksit kartının devirle gelen payı kartın taksitine konamadıysa (taksiti silinmiş) kartı satırın kendisinde yazılıdır.
      const plan = item.planId || (tag.startsWith("t.") ? store.get("SELECT source_id AS id FROM account_entries WHERE id = ?", item.lineId)?.id || tag.slice(2) : "");
      return plan ? { plan } : {};
    });
    const cards = new Map(store.all(`SELECT id, invoice_id AS invoice, devir_run AS run, covers_balance AS covers FROM plans WHERE id ${IN_LIST}`, ids(new Set(refs.map(ref => ref.plan).filter(Boolean)))).map(row => [row.id, row]));
    const pendingCards = new Set();
    for (const ref of refs) {
      if (!ref.plan) continue;
      const card = cards.get(ref.plan);
      if (card?.invoice) ref.invoice = lastPart(card.invoice);
      else if (card?.run) pendingCards.add(ref.plan);
      else ref.covers = card?.covers === 1;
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
    if (pending.size || pendingCards.size) {
      for (const year of archiveYearsOf(companies, companyId)) {
        const read = withArchiveDb(year.file, db => {
          for (const card of db.all(`SELECT id, invoice_id AS invoice, devir_run AS run, covers_balance AS covers FROM plans WHERE id ${IN_LIST}`, ids(pendingCards))) {
            if (!card.invoice && card.run) continue; // kart bu yıla da devirle gelmiş: bağ daha eski arşivde
            pendingCards.delete(card.id);
            const invoice = lastPart(card.invoice);
            for (const ref of refs) if (ref.plan === card.id) Object.assign(ref, invoice ? { invoice } : { covers: card.covers === 1 });
            if (invoice && !facts.has(invoice)) pending.add(invoice);
          }
          collect(db, /^\d{4}-\d{2}-\d{2}$/.test(year.cutoff) ? year.cutoff : `${year.year}-12-31`);
          return true;
        });
        if (!read || (!pending.size && !pendingCards.size)) break;
      }
    }
    for (const fact of facts.values()) {
      const own = [fact, ...[...returns.values()].filter(row => row.original === fact.id).map(row => ({ vat: -row.vat, withheld: -row.withheld, payable: -row.payable }))];
      const sum = column => own.reduce((total, row) => total + toMinor(Number(row[column]) || 0), 0);
      fact.vatMinor = sum("vat") - sum("withheld");
      fact.totalMinor = sum("payable");
    }
    return { refs, facts, missing: ref => (ref.invoice ? pending.has(ref.invoice) : pendingCards.has(ref.plan)) };
  }

  // Dosyadaki (canlı ya da arşiv) Değersiz satırları ve şüpheli kayıtlar; kayıtlar kapama sırasıyla.
  function rowsOf(party, db = store) {
    const column = name => columnOf(db, "account_entries", name);
    return db.all(`SELECT id, source_id AS recordId, date, created_at AS at, CAST(ROUND(amount * 100) AS INTEGER) AS minor, ${column("vat_detail")} AS detail, ${column("debt_detail")} AS debts FROM account_entries WHERE account_id = ? AND source = 'doubtful' ORDER BY rowid`, party)
      .map(row => ({ ...row, detail: detailOf(row.detail), debts: detailOf(row.debts) }));
  }
  // left: listeden çıktığı an (çıkarılıp sonra silinen kayıtta çıkarma anı; updated_at silinme anına kayar); closedMinor: çıkarılan tutar; debts: kaydın saklı kendi borcu.
  const recordsIn = (party, db = store) => db.all(
    `SELECT id, date, status, created_at AS at, ${columnOf(db, "doubtful_receivables", "held_debts")} AS debts, COALESCE((SELECT e.amount_minor FROM fin_events e WHERE e.id = d.close_event_id AND d.close_event_id <> ''), 0) AS closedMinor,
            CASE WHEN status IN ('released', 'cancelled') THEN COALESCE((SELECT e.created_at FROM fin_events e WHERE e.id = d.close_event_id AND d.close_event_id <> ''), updated_at) ELSE '' END AS "left"
       FROM doubtful_receivables d WHERE account_id = ? ORDER BY date, rowid`, party).map(row => ({ ...row, debts: detailOf(row.debts) }));
  // Çıkarılmış kayıtlar; devir onları yeni yıla taşımaz, devirle gelmiş açık kaydı olan caride arşivden de okunur (okunamayan arşivdeki bilinmez).
  function releasedIn(party) {
    const released = list => list.filter(record => record.status === "released");
    const out = new Map(released(recordsIn(party)).map(record => [record.id, record]));
    if (store.get("SELECT 1 AS found FROM doubtful_receivables WHERE account_id = ? AND status = 'open' AND devir_run <> '' LIMIT 1", party))
      for (const year of closedArchives(companies, companyId, devirBaseOf(store.setting(DEVIR_YEARS_KEY, "")))) for (const record of withArchiveDb(year.file, db => released(recordsIn(party, db))) || []) if (!out.has(record.id)) out.set(record.id, record);
    return [...out.values()];
  }

  /**
   * Devredilmiş yıllarda yazılmış Değersiz satırları: { rows, records, unread, missing, unknown, lost }. rows: devrin geçmişinde duran satırlar (dökümleri arşivden); records: o yılların kayıtları, eskiden
   * yeniye; unread: arşivlerden biri okunamadı ya da geçmişteki satır arşivde yok; missing: bu carinin okunamayan satırı var ya da olabilir (geçmişi bütün olan caride ilgisiz yılın arşivi sayılmaz); unknown: geçmişte olmayan (2.5.4 ve öncesiyle devredilmiş) satırı bulunan yıllar, lost: o satırlar. Geçmiş
   * bütün yılları tutuyorsa (whole) arşivler yalnız onda satır varsa açılır; tutmuyorsa devirle gelmiş kayıt sorulduğunda (carried) ya da cariye devirle borç gelmişse.
   */
  function pastOf(party, carried = false) {
    const history = hasHistory(store) ? readHistory(store, party, { tolerant: true }) : null;
    const whole = Boolean(history) && !history.lines.some(line => String(line.id).startsWith("devir-"));
    const known = new Set((history?.lines || []).filter(line => line.origin === "doubtful" && line.credit > 0).map(line => line.id));
    const out = { rows: [], records: [], unread: false, missing: false, unknown: [], lost: [] };
    if (!known.size && (whole || (!carried && !store.get("SELECT 1 AS found FROM account_entries WHERE account_id = ?1 AND devir_run <> '' UNION ALL SELECT 1 FROM plans WHERE account_id = ?1 AND devir_run <> '' LIMIT 1", party)))) return out;
    for (const year of closedArchives(companies, companyId, devirBaseOf(store.setting(DEVIR_YEARS_KEY, ""))).reverse()) {
      const read = withArchiveDb(year.file, db => ({ rows: rowsOf(party, db), records: recordsIn(party, db) }));
      if (!read) {
        out.unread = true;
        continue;
      }
      out.rows.push(...read.rows.filter(row => known.has(row.id)));
      out.records.push(...read.records);
      const lost = read.rows.filter(row => !known.has(row.id));
      if (lost.length) out.unknown.push(year);
      out.lost.push(...lost);
    }
    out.missing = out.rows.length < known.size || (out.unread && !whole);
    out.unread ||= out.rows.length < known.size;
    return out;
  }

  // Kayıtlar geçen yılların Değersiz satırları yazılmamış sayılarak, devredilmemiş dosyadaki sırayla (gün → yazım sırası; o yıl kapanmış kayıt da).
  function withPast(records, past) {
    if (!past.rows.length) return records;
    const order = new Map([...past.records, ...records].map(row => [row.id, row]));
    const held = new Map(records.map(row => [row.id, row.remainingMinor]));
    for (const row of past.rows) held.set(row.recordId, (held.get(row.recordId) || 0) + row.minor);
    return [...order.values()].filter(row => held.has(row.id)).map(row => ({ id: row.id, date: row.date, at: row.at, remainingMinor: held.get(row.id) })).sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  }

  /**
   * Yazıldıktan sonra borcu kaymış olabilecek Değersiz satırları [{ row, why }]: sırada hem kendisinden hem sorulan kayıttan önce duran bir kayıt sonradan listeden çıkmış (released) ya da listeye
   * girmişse (inserted; sorulan kaydın kendisi de olabilir), ya da böyle bir kaydın veya satırın kendi kaydının borçlarının arasına sonradan borç yazılmışsa. Daha önceki kaydın borçları değişmez.
   * holdings: kayıtların bugün tuttuğu borçlar. Geçmişi olmayan yılda (2.5.4) borcun yazıldığı an bilinmez: devrin satırı sayılmaz, carriedUnclear bakar. freed: borcu belli, çıkarılmış kayıtlar — dökümlü
   * satırı kaydırmazlar (çıkarılan borç tutulamaz).
   */
  function shiftedBy(party, past, rows, recordId, holdings, freed = new Set()) {
    if (!rows.length) return [];
    const order = [...new Map([...past.records, ...recordsIn(party)].map(row => [row.id, row])).values()].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
    const place = id => order.findIndex(record => record.id === id);
    const upTo = order.slice(0, place(recordId) + 1);
    // Silinip geri yüklenmiş kayıt, aradaki sürede yazılan satır için sonradan girmiş kayıttır.
    const away = store.all(`SELECT ref, deleted_at AS "from", restored_at AS "to" FROM trash WHERE kind = 'doubtful' AND restored_at IS NOT NULL AND ref ${IN_LIST}`, ids(new Set(upTo.map(record => record.id))));
    const enteredAfter = (record, at) => record.at > at || away.some(gap => gap.ref === record.id && gap.from <= at && gap.to > at);
    const lateDebt = (record, at) => (holdings.get(record.id) || []).some(debt => debt.at > at && !String(debt.lineId).startsWith("devir-"));
    return rows.flatMap(row => {
      const own = place(row.recordId);
      if (upTo.some((record, index) => index < own && record.left > row.at && !(row.debts.length && freed.has(record.id)))) return [{ row, why: "released" }];
      return upTo.some((record, index) => (index < own && enteredAfter(record, row.at)) || (index <= own && lateDebt(record, row.at))) ? [{ row, why: "inserted" }] : [];
    });
  }
  // 2.5.8 7-1.11/6 (S-258-28 = A): kaydın tuttuğu borçlardan biri kayıt alındıktan SONRA yazılmış mı. Böyle borç kayda ancak vadesi erken olup kaydın borçlarının önüne geçtiyse girer (borç azalınca
  // kayıt da küçülür, yerine sonraki borç gelmez). Devrin satırı sayılmaz: yazıldığı an devrin anıdır.
  function lateDebtIn(party, recordId, past, debts) {
    const bornAt = [...past.records, ...recordsIn(party)].find(row => row.id === recordId)?.at || "";
    return Boolean(bornAt) && debts.some(debt => debt.at > bornAt && !String(debt.lineId).startsWith("devir-"));
  }
  // Kayan satır payı değiştirir mi: carinin borçları birden çok faturadaysa (ya da bir kısmı faturasızsa) ve oranları farklıysa "rate"; oranlar aynı ama satırın payı alınmışsa "taken".
  function shiftEffect(party, records, shifted) {
    const { refs, facts } = sourcesOf(party, [...holdingsOf(party, [...records, ...EVERY_DEBT]).values()].flat());
    const homes = new Set(refs.map(ref => ref.invoice || ""));
    const rates = new Set([...homes].map(id => (facts.get(id)?.totalMinor > 0 ? `${facts.get(id).kind} ${Math.round((facts.get(id).vatMinor / facts.get(id).totalMinor) * 1e3)}` : "")));
    return homes.size < 2 ? "" : rates.size > 1 ? "rate" : shifted.some(({ row }) => row.detail.length) ? "taken" : "";
  }

  /**
   * Borçları yerinde duran öbür kayıtlar (2.5.8): tamamı değersiz yazılmış ve bütün satırlarının borcu saklı olanlar. Başka açık kayıt varsa hangi borcun kime kaldığı yine sıradan çıkar
   * (S-256-9 = A'nın susma kuralı olduğu gibi): o zaman hiçbiri sabitlenmez.
   */
  function fixedRecords(records, rows, recordId) {
    const fixed = new Set();
    for (const record of records) {
      if (record.id === recordId || !(record.remainingMinor > 0)) continue;
      const own = rows.filter(row => row.recordId === record.id);
      if (!own.every(row => row.debts.length) || own.reduce((sum, row) => sum + row.minor, 0) < record.remainingMinor) return new Set();
      fixed.add(record.id);
    }
    return fixed;
  }

  /** Carinin kayıtlarının kendi borçları: saklı olanlar, yoksa bütünü dökümlü Değersiz satırlarınınki, yoksa bugünkü açık borçlardan belli olanlar. records: writeOffVatShare'in kayıtları; Map(kayıt → borçlar). */
  function ownDebtsOf(party, records, rows = rowsOf(party), released = releasedIn(party)) {
    const known = new Map([...records, ...released, ...recordsIn(party)].map(record => [record.id, record]));
    const held = new Map(records.map(record => [record.id, record.remainingMinor]));
    for (const { id, closedMinor } of released) held.set(id, (held.get(id) || 0) + closedMinor);
    const all = [...new Map([...records, ...released].map(({ id, date }) => [id, date]))].sort((a, b) => (a[1] === b[1] ? 0 : a[1] < b[1] ? -1 : 1)).map(([id]) => {
      const record = { id, minor: held.get(id), at: known.get(id).at, date: known.get(id).date, debts: known.get(id).debts || [] };
      const own = rows.filter(row => row.recordId === id);
      return record.debts.length || !own.length || !own.every(row => row.debts.length) || own.reduce((sum, row) => sum + row.minor, 0) < record.minor ? record : { ...record, debts: own.flatMap(row => row.debts) };
    });
    const open = [...holdingsOf(party, EVERY_DEBT).values()].flat();
    const { refs, facts } = sourcesOf(party, open);
    // Borcun doğduğu an: faturada faturanın kesildiği an (sonradan taksitlendirilse de); Mevcut Borç kartı önceden duran borcu bölüştürür, devrin satırı devrin anını taşır — ikisinde aranmaz.
    const bornAs = (debt, ref) => facts.get(ref.invoice) || (ref.covers || ref.unknown || debt.lineId.startsWith("devir-") ? { at: "", day: "" } : debt);
    const pieces = open.map((debt, index) => ({ key: debt.key, invoice: refs[index].invoice || "", plan: debt.planId, minor: debt.minor, at: bornAs(debt, refs[index]).at, day: bornAs(debt, refs[index]).day }));
    // Çıkarılmış kayıt borcunu yalnız kendisi listedeyken alınmış kayıtlara karşı tutar; sonra alınan kayıt o borcu alabilir. Çıkarılmadan önce değersiz yazılmış kısım geri dönmez (S-258-128 = A).
    const writtenPart = id => {
      const debts = rows.filter(row => row.recordId === id).flatMap(row => row.debts);
      return debts.length ? [{ id, debts }] : [];
    };
    const views = new Map();
    const viewOf = id => {
      const gone = new Set(released.filter(record => record.left <= (known.get(id).at ?? "\uffff")).map(record => record.id));
      if (!views.has(gone.size)) views.set(gone.size, ownDebts({ pieces, records: all.flatMap(record => (gone.has(record.id) ? writtenPart(record.id) : [record])) }));
      return views.get(gone.size);
    };
    return new Map(all.flatMap(({ id }) => (viewOf(id).has(id) ? [[id, viewOf(id).get(id)]] : [])));
  }
  /**
   * Kayıtların kendi borçları: of(kayıt) değersiz yazılan tutarın önce düştüğü borçlar (S-258-120 = A; borcu belli değilse boş: sıradaki borçlar). S-258-112 = A: freedAfter(kayıt) kayıt alındıktan SONRA
   * şüpheliden çıkarılmış öbür kayıtların borçları (tutulamaz), freed borcu belli çıkarılmış kayıtlar.
   */
  function ownedBy(party, records, rows) {
    const released = releasedIn(party);
    const takenAt = new Map(recordsIn(party).map(record => [record.id, record.at]));
    const later = recordId => released.filter(record => record.left > (takenAt.get(recordId) ?? "\uffff"));
    const own = ownDebtsOf(party, records, rows, released);
    return {
      of: recordId => own.get(recordId) || [],
      freedAfter: recordId => later(recordId).flatMap(record => own.get(record.id) || []),
      freed: new Set(released.map(record => record.id).filter(id => own.has(id))),
    };
  }

  const carriedRecord = recordId => Boolean(store.get("SELECT 1 AS found FROM doubtful_receivables WHERE id = ? AND devir_run <> ''", recordId));
  // Devirle gelen kayıtta kalanın faturası belirsiz mi (years: geçmişi olmayan yıllar). Tek kayıtta devrin kalemleri kaydın kendi borçlarıdır (yazılmış dökümle birlikte faturanın tutarını
  // aşmadıkça); birden çok kayıtta hangi borcun kime ait olduğu ancak bütün borçlar aynı oranda KDV'li faturaysa sonucu değiştirmez.
  function carriedUnclear(party, years, debts, refs, facts) {
    const rateOf = row => `${row.kind} ${Math.round(((Number(row.vat) - Number(row.withheld)) / Number(row.payable)) * 1e4)}`;
    const held = priorShares([debts.map((debt, index) => ({ fatura: refs[index].invoice || "", tutar: debt.minor }))]);
    return years.some(year => withArchiveDb(year.file, db => {
      if (Number(db.get("SELECT COUNT(*) AS n FROM doubtful_receivables WHERE account_id = ? AND status <> 'cancelled'", party).n) === 1)
        return [...priorShares(rowsOf(party, db).map(row => row.detail))].some(([invoice, { tutar }]) => facts.has(invoice) && tutar + (held.get(invoice)?.tutar || 0) > facts.get(invoice).totalMinor);
      const rates = new Set([...db.all(`SELECT ${INVOICE_COLUMNS} FROM invoices WHERE account_id = ? AND status = 'issued' AND kind IN ('sale', 'smm')`, party), ...facts.values()].map(rateOf));
      const unbilled = "SELECT 1 AS found FROM account_entries WHERE account_id = ?1 AND kind = 'debt' AND source <> 'invoice' UNION ALL SELECT 1 FROM plans WHERE account_id = ?1 AND invoice_id = '' LIMIT 1";
      return rates.size > 1 || held.has("") || Boolean(db.get(unbilled, party));
    }) !== false);
  }

  /**
   * Silinmiş satırın saklı payı bugün geri alınabilir mi: "" alınabilir; "taken" aynı faturaya sonradan yazılmış satırlarla birlikte faturanın tutarını ya da KDV'sini aşar; "unread" geçen yılın
   * satırları arşivden okunamadığı için bilinemez (2.5.8). detail: satırın vat_detail metni.
   */
  function shareStillFree({ party, detail }) {
    const parts = detailOf(detail);
    if (!parts.length) return "";
    const past = pastOf(party);
    if (past.missing) return "unread";
    const { facts } = sourcesOf(party, parts.map(({ fatura }) => ({ invoiceId: fatura })));
    const prior = priorShares([...past.rows, ...rowsOf(party)].map(row => row.detail));
    const free = parts.every(({ fatura, tutar, pay }) => {
      const fact = facts.get(fatura);
      const before = prior.get(fatura) || { tutar: 0, pay: 0 };
      return !fact || (before.tutar + tutar <= fact.totalMinor && before.pay + pay <= fact.vatMinor);
    });
    return free ? "" : "taken";
  }

  /**
   * Değersiz yazılacak tutarın KDV payı: { minor, detail: [{ fatura, tutar, pay }], why, note, debts } (kuruş). why doluysa pay yoktur ve nedeni odur; note: payı olan tutarın yanında payı
   * hesaplanmayan kısım; debts: tutarın düştüğü borçlar [{ key, invoice, plan, minor }] (ayrılamıyorsa boş). Satır YAZILMADAN önceki duruma göre çağrılır. records: carinin şüpheli kayıtları [{ id, date, remainingMinor: kalan + yazılmış Değersiz }], kayıt sırasıyla.
   */
  function writeOffVatShare({ party, records, recordId, minor }) {
    let debtsTaken = [];
    const closed = why => ({ minor: 0, detail: [], why: VAT_SHARE_WHY[why], note: "", debts: debtsTaken });
    const book = bookTypeOf(store);
    const professional = book === "professional";
    if (!(minor > 0)) return closed(professional ? "professional" : "noAmount");
    const carried = carriedRecord(recordId);
    const past = pastOf(party, carried);
    const rows = [...past.rows, ...rowsOf(party)];
    const ledger = withPast(records, past);
    const fixed = fixedRecords(ledger, rows, recordId);
    const own = ownedBy(party, ledger, rows);
    const all = ledger.map(row => (fixed.has(row.id) ? { ...row, remainingMinor: 0 } : { ...row, debts: own.of(row.id) }));
    const holdings = holdingsOf(party, all, [...rows.filter(row => fixed.has(row.recordId)).flatMap(row => row.debts), ...own.freedAfter(recordId)]);
    const debts = holdings.get(recordId) || [];
    const { refs, facts, missing } = sourcesOf(party, debts);
    // Payı hesaplanmayan borcun nedeni; faturalıysa boş.
    const apartOf = ref => {
      if (missing(ref)) return "archive";
      const kind = facts.get(ref.invoice)?.kind;
      if (kind === "smm" && book === "unset") return "smm";
      if (kind === "sale" || kind === "smm") return "";
      return ref.unknown ? "unknown" : ref.covers ? "card" : "none";
    };
    const apart = refs.map(apartOf);
    if (carried && carriedUnclear(party, past.unknown, debts, refs, facts)) return closed(professional ? "professional" : "devir");
    const { taken, outsideMinor } = writeOffPieces({
      pieces: debts.map((debt, index) => ({ invoice: ["", "archive"].includes(apart[index]) ? refs[index].invoice || refs[index].plan : "", key: debt.key, plan: debt.planId, minor: debt.minor })),
      written: rows.filter(row => row.recordId === recordId),
      minor,
    });
    const storedOf = list => list.map(({ index, minor: part }) => ({ key: debts[index].key, invoice: refs[index].invoice || "", plan: debts[index].planId, minor: part }));
    // Kaydın kendi borcundan düşen kısım, payı aşağıdaki nedenlerle hesaplanamasa da bellidir.
    debtsTaken = storedOf(taken.filter(({ index }) => debts[index].own));
    const shifted = shiftedBy(party, past, [...past.lost, ...rows.filter(row => !fixed.has(row.recordId) && !(row.debts.length && own.of(row.recordId).length))], recordId, holdings, own.freed);
    const shift = shifted.length ? shiftEffect(party, all, shifted) : "";
    if (shift === "rate") return closed(professional ? "professional" : shifted[0].why);
    const unsure = own.of(recordId).length ? taken.map(({ index }) => debts[index]).filter(debt => !debt.own) : debts;
    if (lateDebtIn(party, recordId, past, unsure) && shiftEffect(party, all, []) === "rate") return closed(professional ? "professional" : "late");
    // Geçen yılın satırları okunamadıysa borcun hangisinden düştüğü de bilinmez: döküm boş kalır.
    if (!past.unread) debtsTaken = storedOf(taken);
    if (professional) return closed("professional");
    if (taken.some(({ index }) => apart[index] === "archive")) return closed("archive");
    const other = { none: outsideMinor, unknown: 0, smm: 0, card: 0 };
    const byInvoice = new Map();
    for (const { index, minor: part } of taken) {
      if (apart[index]) other[apart[index]] += part;
      else byInvoice.set(refs[index].invoice, (byInvoice.get(refs[index].invoice) || 0) + part);
    }
    if (!byInvoice.size) return closed(["smm", "unknown", "card"].find(why => other[why] > 0) || "none");
    if (past.unread) return closed("past");
    const prior = priorShares(rows.map(row => row.detail));
    const shareOf = (fatura, tutar, before) => vatShareMinor({ minor: tutar, vat: facts.get(fatura).vatMinor, total: facts.get(fatura).totalMinor, prior: before });
    const detail = [...byInvoice].map(([fatura, tutar]) => ({ fatura, tutar, pay: shareOf(fatura, tutar, prior.get(fatura)) }));
    const total = detail.reduce((sum, row) => sum + row.pay, 0);
    // Bütün faturalar aynı oranlıyken doğru pay tutarın payıdır; kayan satırın aldığı pay onu kesiyorsa tutar başka faturanındır.
    if (shift === "taken" && Math.abs(total - detail.reduce((sum, row) => sum + shareOf(row.fatura, row.tutar), 0)) > detail.length) return closed(shifted[0].why);
    if (!total) return closed(detail.every(row => !(facts.get(row.fatura).vatMinor > 0)) ? "noVat" : detail.some(row => shareOf(row.fatura, row.tutar) > 0) ? "done" : "tiny");
    // S-258-28 = A (ET-20): pay birden çok faturadan geliyorsa hangisinden ne kadar.
    const from = detail.length > 1 ? `${detail.map(row => `${minorText(row.pay)}'si ${facts.get(row.fatura).number || "numarasız"}`).join(", ")} numaralı faturadan.` : "";
    const rest = Object.entries(other).filter(([, value]) => value > 0).map(([why, value]) => `Tutarın ${minorText(value)}'si ${NOTE_REASON[why]} için o kısma KDV payı hesaplanmadı.`).join(" ");
    return { minor: total, detail, why: "", note: [from, rest].filter(Boolean).join(" "), debts: debtsTaken };
  }
  /**
   * 2.5.8 iş 6 (S-258-27, 99 = A) — borçtan (fatura, cari borç satırı, Yeni Borç kartı) değersiz yazılmış tutar: { rows: [{ date, recordId, past, minor }], total, left } (kuruş). rows: dökümü borcu
   * gösteren satırlar (geçen yılın satırı past; 2.5.8'den önce kutusuz yazılmış satırın borcu bilinmez, sayılmaz); total: faturanın iadeler düşülmüş tutarı ya da borcun tutarı (iptal edilmiş, silinmiş
   * ya da başka cariye geçmişse 0); left: Değersiz satırları yazılmamış sayılınca borcun açık kalanı (tahsilat da düşülmüş). debtIds: borcun kimlikleri (stoktan satışta cari satırı ve hareket).
   */
  const writtenOn = (party, debtIds) => writtenReader(party)(debtIds);
  // Birden çok borç sorulurken satırlar, kartlar ve açık borçlar bir kez okunur (açık borçlar ancak değersiz yazılmış borçta).
  function writtenReader(party) {
    // Borcu taksitlendiren Mevcut Borç kartı (açılış izindeki coverDebt; stoktan taksitli satışta saleMoveId): kartın taksitinden yazılan da bu borçtandır.
    const cards = store.all(
      `SELECT p.id, json_extract(c.payload_json, '$.coverDebt') AS debt, json_extract(c.payload_json, '$.saleMoveId') AS sale, json_extract(c.payload_json, '$.coverBase') AS base
         FROM plans p CROSS JOIN audit_events c ON c.entity_id = p.id AND c.type = 'plan.created' WHERE p.account_id = ? AND p.covers_balance = 1`,
      party,
    );
    const written = [...pastOf(party, true).rows.map(row => ({ ...row, past: true })), ...rowsOf(party).map(row => ({ ...row, past: false }))];
    const bases = new Map(cards.filter(card => card.base).map(card => [card.id, JSON.parse(card.base)]));
    const mayHold = (plan, names) => !bases.has(plan) || [...names].some(name => bases.get(plan)[name]?.[1] > 0);
    let open = null;
    return debtIds => {
      const names = new Set(debtIds.filter(Boolean).map(lastPart));
      for (const card of cards) if (names.has(card.debt) || names.has(card.sale)) names.add(card.id);
      const isOn = ({ key = "", invoice = "", plan = "" }) => [invoice, plan, lastPart(key)].some(name => names.has(name));
      const minorOn = row => (row.debts.length ? row.debts.filter(isOn).map(debt => debt.minor) : row.detail.filter(part => names.has(part.fatura)).map(part => part.tutar)).reduce((sum, minor) => sum + minor, 0);
      const rows = written.map(row => ({ date: row.date, recordId: row.recordId, past: row.past, minor: minorOn(row) })).filter(row => row.minor > 0);
      if (!rows.length || store.get(`SELECT 1 AS found FROM invoices WHERE id ${IN_LIST} AND account_id <> ?`, ids(names), party)) return { rows, total: 0, left: 0, shared: 0 };
      open ||= [...holdingsOf(party, EVERY_DEBT).values()].flat();
      const { refs } = sourcesOf(party, open);
      const plain = store.get(
        `SELECT amount FROM account_entries WHERE id ${IN_LIST} AND account_id = ? AND kind IN ('debt', 'out') UNION ALL SELECT total FROM plans WHERE id ${IN_LIST} AND account_id = ? AND covers_balance = 0 AND deleted_at IS NULL`,
        ids(names), party, ids(names), party,
      );
      // Geçen yıl değersiz yazılan kısım, sıra o yılın satırlarıyla kurulduysa borcun açığındadır; borç devir satırıysa (değersizi düşülmüş kalanıyla) ya da kapanıp devretmediyse o yılın satırlarından eklenir.
      const mine = open.filter((debt, index) => isOn({ key: debt.key, invoice: refs[index].invoice, plan: refs[index].plan }));
      const replayed = mine.length > 0 && !mine.some(debt => /:devir-\d{4}-kalem-/.test(debt.key));
      return {
        rows,
        total: [...sourcesOf(party, debtIds.map(invoiceId => ({ invoiceId }))).facts.values()][0]?.totalMinor || toMinor(Number(plain?.amount) || 0),
        left: mine.reduce((sum, debt) => sum + debt.minor, 0) + (replayed ? 0 : rows.reduce((sum, row) => (row.past ? sum + row.minor : sum), 0)),
        // Birden çok borcu taşıyan Mevcut Borç kartının açığı, kart açılırken bu borç da açıksa: ne kadarının bu borca ait olduğu sıradan okunmaz.
        shared: open.reduce((sum, debt, index) => (refs[index].covers && !names.has(refs[index].plan) && mayHold(refs[index].plan, names) ? sum + debt.minor : sum), 0),
      };
    };
  }

  // Ürünün bu cariyle alışverişi: açık hesap stok satışları ve stoktan müşteri iadeleri (back), faturalar ve iade faturaları (iadeler eksi).
  const TRADE = `SELECT m.id, COALESCE(e.id, '') AS entry, '' AS invoice, m.kind = 'in' AS back, CAST(ROUND(m.amount * 100) AS INTEGER) AS minor
      FROM stock_moves m LEFT JOIN account_entries e ON e.source = 'stock' AND e.source_id = m.id
     WHERE m.item_id = ?1 AND m.account_id = ?2 AND m.pay = 'account' AND ((m.kind = 'out' AND m.reason <> 'preturn') OR (m.kind = 'in' AND m.reason = 'return'))
    UNION ALL
    SELECT i.id, '', CASE i.kind WHEN 'sale' THEN i.id ELSE i.original_id END, 0, SUM(CASE i.kind WHEN 'sale' THEN 1 ELSE -1 END * CAST(ROUND(l.payable * 100) AS INTEGER))
      FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id
     WHERE l.item_id = ?1 AND i.account_id = ?2 AND i.status = 'issued' AND i.kind IN ('sale', 'sale_return') GROUP BY i.id`;
  /**
   * S-258-116 = A — stoktan (faturasız) müşteri iadesi: writtenOn'un karşılığı, { rows, total, left }. İadenin hangi satıştan geldiği kayıtta yoktur: aynı üründen bu cariye yapılan bütün satışlar (devredilmiş
   * yıllardakiler de) birlikte okunur, iade önce değersiz yazılmamış satışlardan sayılır; total / left değersiz yazılmış satışların, kesin olarak onlara düşen iadeden sonraki kalanıdır.
   */
  function returnedOn(party, itemId) {
    const sales = new Map();
    const seen = new Set();
    let back = 0;
    const collect = db => db.all(TRADE, itemId, party).forEach(row => {
      if (seen.has(row.id)) return;
      seen.add(row.id);
      if (row.back) {
        back += row.minor;
        return;
      }
      const key = lastPart(row.invoice) || row.id;
      const sale = sales.get(key) || { ids: row.invoice ? [key] : [row.id, row.entry], billed: Boolean(row.invoice), minor: 0 };
      sales.set(key, { ...sale, minor: sale.minor + row.minor });
    });
    collect(store);
    for (const year of closedArchives(companies, companyId, devirBaseOf(store.setting(DEVIR_YEARS_KEY, "")))) withArchiveDb(year.file, collect);
    const writtenOf = writtenReader(party);
    const out = { rows: [], total: 0, left: 0 };
    for (const sale of sales.values()) {
      const state = writtenOf(sale.ids);
      const total = sale.billed ? state.total : sale.minor;
      if (!state.rows.length || !(total > 0)) back -= Math.max(0, sale.minor);
      else {
        out.rows.push(...state.rows);
        out.total += total;
        out.left += Math.min(Math.max(total, state.left), state.left + state.shared);
      }
    }
    return { ...out, total: out.total - Math.max(0, back) };
  }

  // Fatura canlı dosyada duruyor (iptal) ya da bütün arşivler okundu ve hiçbirinde yok (silinmiş). Arşivde duran ya da arşivi okunamayan faturanın bugünkü tutarı bilinmez.
  const vanished = id => {
    const inFile = db => Boolean(db.get("SELECT 1 AS found FROM invoices WHERE id = ?", id));
    return inFile(store) || archiveYearsOf(companies, companyId, { missing: true }).every(year => withArchiveDb(year.file, inFile) === false);
  };
  /**
   * Silinenler'den dönen satırın düştüğü borç arada iptal edilmiş, silinmiş ya da küçülmüşse: { invoice: fatura mı, minor: o borçtan değersiz yazılan, leftMinor: borcun bugünkü tutarı }; yerindeyse
   * null. Satır yazıldıktan SONRA çağrılır. Taksiti dağıtılmış kartın borcu kartındadır, burada bakılmaz; faturası canlı dosyada olmayan ve arşivden okunamayan borç bilinmez, sayılmaz.
   */
  function goneDebt(party, text) {
    for (const { key, invoice } of detailOf(text)) {
      const id = invoice || (String(key).startsWith("line:") ? lastPart(key) : "");
      if (!id) continue;
      const sold = invoice ? null : store.get("SELECT m.item_id AS item FROM account_entries e JOIN stock_moves m ON m.id = e.source_id WHERE e.id = ? AND e.source = 'stock'", id);
      const { rows, total } = sold ? returnedOn(party, sold.item) : writtenOn(party, [id]);
      const minor = rows.reduce((sum, row) => sum + (row.past ? 0 : row.minor), 0);
      if (minor <= total) continue;
      if (invoice && !(total > 0) && !vanished(id)) continue;
      return { invoice: Boolean(invoice), minor, leftMinor: total };
    }
    return null;
  }

  /** Saklanacak kendi borçlar (S-258-112 = A): carinin borcu belli olup saklanmamış açık kayıtları, [{ id, debts }]. */
  const ownDebtsToKeep = (party, records) => {
    const open = new Set(recordsIn(party).filter(record => record.status === "open" && !record.debts.length).map(record => record.id));
    return open.size ? [...ownDebtsOf(party, records)].filter(([id]) => open.has(id)).map(([id, debts]) => ({ id, debts })) : [];
  };
  return { writeOffVatShare, shareStillFree, writtenOn, returnedOn, goneDebt, ownDebtsToKeep };
}
