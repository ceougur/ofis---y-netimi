A='/root/destek-ortam/ana-yk/kdv-255/'
def yama(yol, ciftler):
    t=open(A+yol,encoding='utf-8').read()
    for eski,yeni in ciftler:
        assert t.count(eski)==1,(yol,t.count(eski),eski[:120])
        t=t.replace(eski,yeni)
    open(A+yol,'w',encoding='utf-8').write(t); print('yazıldı',yol)

yama('server/lib/obligation-queue.mjs',[('''  return { held, amount, byRecord };
}
''','''  return { held, amount, byRecord };
}

/**
 * 2.5.5 (S-MMI-5 = A): carinin şüpheli kayıtlarının tuttuğu borçlar, kayıt kayıt — holdDoubtful'un dökümü (net görünüm; buildObligations ile aynı ön geçişler). Değersiz Alacak'ın KDV payı
 * okur (lib/bank/doubtful-vat.mjs). Dönüş: Map(kayıt kimliği → [{ key, lineId, invoiceId, planId, minor }]), borçlar kapama sırasıyla (S2).
 */
export function doubtfulHoldings(given) {
  const input = withDevir(withPosRefunds(withEditCuts(given)));
  const net = runQueue(input, "net", implicitRefunds(input));
  const { byRecord } = holdDoubtful(net, input.doubtfulRecords || []);
  const out = new Map();
  for (const { key, lineId = "", invoiceId = "", planId = "" } of net.items.filter(item => byRecord.has(item.key)).sort(s2)) {
    for (const { recordId, minor } of byRecord.get(key)) {
      if (!out.has(recordId)) out.set(recordId, []);
      out.get(recordId).push({ key, lineId, invoiceId, planId, minor });
    }
  }
  return out;
}
''')])

yama('server/routes/invoices.mjs',[('''  /** Carinin borç sırasının kalemleri (Değersiz Alacak'ın KDV payı okur — lib/bank/doubtful-vat.mjs; kalemin şüpheli payı `doubtful`). */
  const doubtfulItemsOf = accountId => obligationsOf(accountId, () => ledgerFor(accountId))?.items || [];
''','''  /**
   * Carinin şüpheli kayıtlarının tuttuğu borçlar, Değersiz satırları yazılmamış sayılarak (Değersiz Alacak'ın KDV payı okur — lib/bank/doubtful-vat.mjs; yazılmış satırın hangi faturadan
   * düştüğü kendi dökümündedir). records: [{ id, date, remainingMinor: kalan + yazılmış Değersiz }]. Dönüş: Map(kayıt → borçlar) — lib/obligation-queue.mjs doubtfulHoldings.
   */
  function doubtfulHoldingsOf(accountId, records) {
    const lines = ledgerFor(accountId).filter(line => line.origin !== "doubtful");
    return doubtfulHoldings(withExtras(accountSettleInput(accountId, lines, today()), obligationExtras(accountId, new Map([[accountId, records]])), accountId));
  }
'''),(' doubtfulItemsOf, ',' doubtfulHoldingsOf, ')])

yama('server/routes/doubtful.mjs',[('itemsOf: accountId => invoices()?.doubtfulItemsOf?.(accountId) || [] });','holdingsOf: (accountId, records) => invoices()?.doubtfulHoldingsOf?.(accountId, records) || new Map() });')])

yama('server/lib/bank/doubtful.mjs',[('''    return vatShare.writeOffVatShare({ party: record.party, recordId: record.id, minor, records: records.map(row => ({ id: row.id, remainingMinor: state.get(row.id)?.remaining || 0 })) });
''','''    const heldBy = row => (state.get(row.id)?.remaining || 0) + (state.get(row.id)?.writtenOff || 0);
    return vatShare.writeOffVatShare({ party: record.party, recordId: record.id, minor, records: records.map(row => ({ id: row.id, date: row.date, remainingMinor: heldBy(row) })) });
''')])

yama('server/lib/bank/doubtful-vat.mjs',[
('''// yeniden hesaplanmaz. Kapama kuralı burada YAZILMAZ: hangi borcun şüphelide olduğu carinin borç sırasından okunur.
//
// 1. Kalemler: borç sırasının şüpheli payı olan alacak kalemleri, vadesiyle (eşitse borç sırasının kendi sırasıyla) — yıl sonu devrinin payları dizdiği sıra (devir/plan.mjs doubtfulShares).
// 2. Carinin açık şüpheli kayıtları (kayıt günü, eşitse yazım sırası) payları sırayla tüketir; yazılan kayıttan öncekilerin kalanı atlanır. Yetmeyen tutar faturasızdır.
''','''// yeniden hesaplanmaz. Kapama kuralı burada YAZILMAZ: hangi borcun hangi şüpheli kayıtta olduğu carinin borç sırasından okunur.
//
// 1. Kaydın borçları: borç sırasının o kayda ayırdığı alacak kalemleri (önce kayıt gününe kadar doğmuş olanlar), kapama sırasıyla; Değersiz satırları yazılmamış sayılarak. Borç sırası Değersiz
//    satırını her zaman en eski borçtan düşer, satırın payı ise yazıldığı günkü faturadandır: ikisi karışırsa bir satır silinip yeniden yazılınca pay kaybolur (dk-son-4).
// 2. Kaydın yazılmış satırları kendi dökümündeki faturadan, faturasız kısmı faturasız borçtan, gerisi (kutusu işaretsiz satırlar da) sırayla düşer; yeni satır kalandan alınır. Yetmeyen tutar faturasızdır.
'''),
('''import { bookTypeOf } from "../book-type.mjs";''','''import { bookTypeOf } from "../book-type.mjs";'''),
('''const lastPart = value => String(value || "").split(":").at(-1);
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

''','''const lastPart = value => String(value || "").split(":").at(-1);

'''),
])
t=open(A+'server/lib/bank/doubtful-vat.mjs',encoding='utf-8').read()
i=t.index('/**\n * Kaydın payından `minor` kadarının düştüğü kalemler (saf).'); j=t.index('/** Tek faturanın payı (saf;')
t=t[:i]+'''/** Satırın saklı dökümü (vat_detail): [{ fatura, tutar, pay }]; kutusu işaretsiz satırda boş. */
function detailOf(text) {
  try {
    const list = JSON.parse(text || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/**
 * Yeni satırın düştüğü borçlar (saf). pieces: kaydın borçları, sırayla [{ invoice, minor }] (invoice boş: faturasız); written: kaydın yazılmış satırları [{ minor, detail }].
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
    const billed = row.detail.reduce((sum, { tutar }) => sum + tutar, 0);
    for (const { fatura, tutar } of row.detail) loose += drop(tutar, piece => piece.invoice === fatura).rest;
    loose += row.detail.length ? drop(row.minor - billed, piece => !piece.invoice).rest : row.minor;
  }
  drop(loose);
  const { taken, rest } = drop(minor);
  return { taken, outsideMinor: rest };
}

'''+t[j:]
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:110]); t=t.replace(a,b)
i=t.index('/** Satırların saklı dökümünden (vat_detail) fatura →'); j=t.index('const INVOICE_COLUMNS =')
t=t[:i]+'''/** Satırların dökümünden fatura → { tutar, pay } toplamı. */
export function priorShares(details) {
  const out = new Map();
  for (const row of details.flat()) {
    const sum = out.get(row.fatura) || { tutar: 0, pay: 0 };
    out.set(row.fatura, { tutar: sum.tutar + (Number(row.tutar) || 0), pay: sum.pay + (Number(row.pay) || 0) });
  }
  return out;
}

'''+t[j:]
bir('''  none: "Bu alacak faturadan doğmadığı için KDV payı yok.",
''','''  none: "Bu alacak faturadan doğmadığı için KDV payı yok.",
  card: "Bu borç sonradan taksitlendirildiği için hangi faturadan geldiği ayrılamıyor; KDV payı yok.",
''')
bir('''  tiny: "Bu tutarın KDV payı bir kuruşun altında.",
''','''  tiny: "Bu tutarın KDV payı bir kuruşun altında.",
  done: "Bu tutarın KDV payı daha önceki Değersiz Alacak satırında alındı.",
''')
bir('''smm: "Serbest Meslek Makbuzu'ndan doğduğu" };''','''smm: "Serbest Meslek Makbuzu'ndan doğduğu", card: "sonradan taksitlendirildiği" };''')
bir('''/** itemsOf(cari): carinin borç sırasının kalemleri (routes/invoices.mjs doubtfulItemsOf). companies, companyId: arşiv yılları için. */
export function createDoubtfulVat({ store, companies = null, companyId = "", itemsOf = () => [] }) {''','''/** holdingsOf(cari, kayıtlar): şüpheli kayıtların tuttuğu borçlar (routes/invoices.mjs doubtfulHoldingsOf). companies, companyId: arşiv yılları için. */
export function createDoubtfulVat({ store, companies = null, companyId = "", holdingsOf = () => new Map() }) {''')
bir('''  // Parçaların faturaları: { refs: [{ invoice } | { unknown } | {}] (parça sırasıyla), facts: fatura → { kind, vatMinor, totalMinor }, unreadable }.
  function sourcesOf(party, pieces) {
    const refs = pieces.map(({ item }) => {''','''  // Borçların faturaları: { refs: [{ invoice } | { unknown } | { covers } | {}] (borç sırasıyla), facts: fatura → { kind, vatMinor, totalMinor }, missing(ref): faturası arşivden okunamadı }.
  function sourcesOf(party, items) {
    const refs = items.map(item => {''')
bir('''SELECT id, invoice_id AS invoice, devir_run AS run FROM plans WHERE id ${IN_LIST}`, ids(new Set(refs''','''SELECT id, invoice_id AS invoice, devir_run AS run, covers_balance AS covers FROM plans WHERE id ${IN_LIST}`, ids(new Set(refs''')
bir('''      if (card?.invoice) ref.invoice = lastPart(card.invoice);
      else if (card?.run) pendingCards.add(ref.plan);
''','''      if (card?.invoice) ref.invoice = lastPart(card.invoice);
      else if (card?.run) pendingCards.add(ref.plan);
      else ref.covers = card?.covers === 1;
''')
bir('''    let unreadable = false;
    if (pending.size || pendingCards.size) {''','''    if (pending.size || pendingCards.size) {''')
bir('''SELECT id, invoice_id AS invoice, devir_run AS run FROM plans WHERE id ${IN_LIST}`, ids(pendingCards)''','''SELECT id, invoice_id AS invoice, devir_run AS run, covers_balance AS covers FROM plans WHERE id ${IN_LIST}`, ids(pendingCards)''')
bir('''            if (!card.invoice) continue;
            const invoice = lastPart(card.invoice);
            for (const ref of refs) if (ref.plan === card.id) ref.invoice = invoice;
            if (!facts.has(invoice)) pending.add(invoice);
''','''            const invoice = lastPart(card.invoice);
            for (const ref of refs) if (ref.plan === card.id) Object.assign(ref, invoice ? { invoice } : { covers: card.covers === 1 });
            if (invoice && !facts.has(invoice)) pending.add(invoice);
''')
bir('''        if (!read) unreadable = true;
        if (unreadable || (!pending.size && !pendingCards.size)) break;
      }
      if (pending.size || pendingCards.size) unreadable = true;
    }
''','''        if (!read || (!pending.size && !pendingCards.size)) break;
      }
    }
''')
bir('''    return { refs, facts, unreadable };
''','''    return { refs, facts, missing: ref => (ref.invoice ? pending.has(ref.invoice) : pendingCards.has(ref.plan)) };
''')
i=t.index('  /**\n   * Değersiz yazılacak tutarın KDV payı:'); j=t.index('  return { writeOffVatShare };')
t=t[:i]+'''  /**
   * Değersiz yazılacak tutarın KDV payı: { minor, detail: [{ fatura, tutar, pay }], why, note } (kuruş). why doluysa pay yoktur ve nedeni odur; note: payı olan tutarın yanında payı
   * hesaplanmayan kısım. Satır YAZILMADAN önceki duruma göre çağrılır. records: carinin şüpheli kayıtları [{ id, date, remainingMinor: kalan + yazılmış Değersiz }], kayıt sırasıyla.
   */
  function writeOffVatShare({ party, records, recordId, minor }) {
    const closed = why => ({ minor: 0, detail: [], why: VAT_SHARE_WHY[why], note: "" });
    const book = bookTypeOf(store);
    if (book === "professional") return closed("professional");
    if (!(minor > 0)) return closed("noAmount");
    const debts = holdingsOf(party, records).get(recordId) || [];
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
    const rows = store.all("SELECT source_id AS recordId, CAST(ROUND(amount * 100) AS INTEGER) AS minor, vat_detail AS detail FROM account_entries WHERE account_id = ? AND source = 'doubtful' ORDER BY rowid", party)
      .map(row => ({ ...row, detail: detailOf(row.detail) }));
    const { taken, outsideMinor } = writeOffPieces({
      pieces: debts.map((debt, index) => ({ invoice: ["", "archive"].includes(apart[index]) ? refs[index].invoice || refs[index].plan : "", minor: debt.minor })),
      written: rows.filter(row => row.recordId === recordId),
      minor,
    });
    if (taken.some(({ index }) => apart[index] === "archive")) return closed("archive");
    const other = { none: outsideMinor, unknown: 0, smm: 0, card: 0 };
    const byInvoice = new Map();
    for (const { index, minor: part } of taken) {
      if (apart[index]) other[apart[index]] += part;
      else byInvoice.set(refs[index].invoice, (byInvoice.get(refs[index].invoice) || 0) + part);
    }
    if (!byInvoice.size) return closed(["smm", "unknown", "card"].find(why => other[why] > 0) || "none");
    const prior = priorShares(rows.map(row => row.detail));
    const shareOf = (fatura, tutar, before) => vatShareMinor({ minor: tutar, vat: facts.get(fatura).vatMinor, total: facts.get(fatura).totalMinor, prior: before });
    const detail = [...byInvoice].map(([fatura, tutar]) => ({ fatura, tutar, pay: shareOf(fatura, tutar, prior.get(fatura)) }));
    const total = detail.reduce((sum, row) => sum + row.pay, 0);
    if (!total) return closed(detail.every(row => !(facts.get(row.fatura).vatMinor > 0)) ? "noVat" : detail.some(row => shareOf(row.fatura, row.tutar) > 0) ? "done" : "tiny");
    const note = Object.entries(other).filter(([, value]) => value > 0).map(([why, value]) => `Tutarın ${minorText(value)}'si ${NOTE_REASON[why]} için o kısma KDV payı hesaplanmadı.`).join(" ");
    return { minor: total, detail, why: "", note };
  }
'''+t[j:]
open(A+'server/lib/bank/doubtful-vat.mjs','w',encoding='utf-8').write(t); print('yazıldı doubtful-vat.mjs')
