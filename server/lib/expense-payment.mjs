// 2.5.5 — GİDER ÖDEMESİ'nin ölçümü ve çift yazımı (S-PG-1…9; docs/devir/2.5.5-DEVAM/go-sunucu-girdi.md §3.3). Kavram: P = ödemenin tutarı, A = açık borca giden kısım (ödeme satırında
// expense_open_minor; −1 = işaretsiz), K = gider karşılığı = max(0, P − A). Karşılık ayrı cari satırıdır (kind 'credit', source 'expense', source_id = ödemenin kimliği) ve yalnız KENDİ
// ödemesini kapatır: ikisi borç sırasının girdisinden birlikte çıkar (lib/expense-pairs.mjs). Ölçümler işlem içinde doğrudan veri tabanından (önbellekli kuyruk işlem içinde okunmaz).
import { createAccountLines } from "./account-lines.mjs";
import { EXPENSE_CHOICES, isExpenseCode } from "./expense-pairs.mjs";
import { HttpError, limited, text } from "./http.mjs";
import { parseAmount } from "./money.mjs";
import { buildObligations } from "./obligation-queue.mjs";
import { createObligationInput } from "./obligation-input.mjs";
import { dayText } from "./plans.mjs";

const cents = value => Math.round((Number(value) || 0) * 100);
// Ölçüm satırı (yazılmaz; measure — lib/obligation-queue.mjs): günün bütün kayıtlarından sonra, tutarı sınırsız bir Gider Ödemesi.
const PROBE = Object.freeze({ id: "expense-probe", origin: "account", kind: "out", at: "9999-12-31T23:59:59.999Z", label: "", note: "", method: "cash", sourceId: "", debit: 1e12, credit: 0, debtFirst: true, measure: true });
const ADVANCE_TYPES = new Set(["supplier", "other"]);
/** Karşılığı girilmemiş ödemenin görünen adı (Vade Takip, Nakit Akış, takvim, zil — S-PG-6). */
export const ADVANCE_LABEL = "Verilen Avans (Karşılığı Girilmedi)";

/**
 * "Karşılığı girilmemiş ödeme" kalemi mi — TEK TANIM (etiket, Yalnız avanslar süzgeci, avansLeft, hatırlatma istisnası, devrin bilgi satırı): Tedarikçi / Diğer carisinin açık kalmış
 * Ödeme'si — elle girilmiş (POS İadesi değil) ya da çek / senetle verilmiş. item: borç sırasının açık kalemi (lib/obligation-queue.mjs).
 */
export function isAdvanceItem(item, { type = "", posRefund = false } = {}) {
  if (!ADVANCE_TYPES.has(type) || item.side !== "receivable" || item.kind !== "payment") return false;
  return item.origin === "cheque" || (item.origin === "account" && item.lineKind === "out" && !posRefund);
}

export const EXPENSE_LINKED_DOC = "Faturaya ya da iadeye bağlı ödeme gider ödemesi olarak işaretlenmez; gider faturada yazılıdır.";
/** İstekteki tür kodu: boş = Diğer Giderler; listede yoksa 400. */
export function expenseCodeOf(value) {
  const code = typeof value === "string" ? text(value) : value === undefined || value === null ? "" : "?";
  if (!code) return "other";
  if (!isExpenseCode(code)) throw new HttpError(400, "Gider Türü listede yok; listeden seçin.", { code: "expense-code-invalid", field: "expenseCode" });
  return code;
}
/** Kutunun koşulu (go-sozlesme.md §1); tutmuyorsa 409. type: yeni işaret için denetlenen tür ('' = denetlenmez — türü sonradan Müşteri olan caride var olan işaret). */
export function assertExpenseAllowed({ type = "", linked = false, posRefund = false }) {
  if (type && !ADVANCE_TYPES.has(type)) throw new HttpError(409, "Gider Ödemesi yalnız Tedarikçi ve Diğer türlü caride işaretlenir.", { code: "expense-customer", field: "expense" });
  if (linked) throw new HttpError(409, EXPENSE_LINKED_DOC, { code: "expense-linked-doc", field: "invoiceId" });
  if (posRefund) throw new HttpError(409, "POS İadesi gider ödemesi olarak işaretlenmez.", { code: "expense-method", field: "expense" });
}

// "31.10.2026'ya kadar": yılın son hanesinin okunuşu; 0'la biten yılda onlar hanesi (2020'ye, 2030'a, 2070'e).
const DIGIT_SUFFIX = ["", "e", "ye", "e", "e", "e", "ya", "ye", "e", "a"];
const TENS_SUFFIX = ["e", "a", "ye", "a", "a", "ye", "a", "e", "e", "a"];
export const untilText = date => {
  const year = String(date).slice(0, 4);
  return `${dayText(date)}'${year.endsWith("0") ? TENS_SUFFIX[Number(year[2])] : DIGIT_SUFFIX[Number(year[3])]} kadar`;
};
export const MAX_OFFSETS = 500;

/**
 * @param {object} o.store şirketin veri tabanı · o.bank para yazımının tek kapısı (lib/bank/post.mjs)
 * @param {Function} o.now ISO an · o.today bugün · o.audit işlem geçmişi
 * @param {Function} o.addEntry cari satırının tek yazıcısı (routes/accounts.mjs)
 * @param {object} o.period Dönem Kilidi (lib/period.mjs) · o.allObligations bütün carilerin borç sırası (önbellekli; yalnız işlem DIŞINDA okunur)
 */
export function createExpensePayment({ store, bank, now, today, audit, addEntry, period = null, allObligations = () => null }) {
  let inputs = null;
  let accountLines = null;
  const input = () => (inputs ||= createObligationInput({ store }));
  // Yalnız bu carinin kartlarıyla (ledgerLines'ın varsayılanı bütün kartları okur — ders 47).
  const linesOf = accountId => input().ledgerLines({ ids: [accountId], plans: (accountLines ||= createAccountLines({ store })).ledgerPlansOf([accountId]) }).get(accountId) || [];
  const sumOf = (result, wanted) => result.items.filter(wanted).reduce((sum, item) => sum + cents(item.remaining), 0);

  const spent = (result, lineId, wanted) => result.spentOn(lineId).filter(wanted).reduce((sum, closure) => sum + closure.minor, 0);
  const isMoney = closure => closure.kind === "payment";

  /**
   * Carinin verilen günün SONUNDAKİ açık borcumuz (kuruş): yalnız o güne kadarki satırlar ve mahsuplar; exceptId ödemesi ve onun karşılığı hariç. Ölçü borç sırasının kendisidir: o gün,
   * bütün kayıtlardan sonra yazılan sınırsız bir Gider Ödemesi hangi AÇIK kalemleri kapatırdı. Carinin bize olan borcuyla kapanmış borcumuz açık değildir (satış 5.000 + alış 8.000 → 3.000).
   * open: alış faturası, Alacak Yaz, açılış, iade borcu (S-PG-3: ödeme önce bunları kapatır). received: cariden alınmış, geri verilmemiş para (S-255-37 = A: açık borç sayılmaz; işaretli
   * ödeme onu kapatmaz, işaretsiz ödeme kapatır).
   */
  function payableAt(accountId, date, exceptId = "") {
    const lines = linesOf(accountId).filter(line => line.date <= date && line.id !== exceptId && !(line.origin === "expense" && exceptId && line.sourceId === exceptId));
    const settle = input().accountSettleInput(accountId, [...lines, { ...PROBE, date }], date);
    settle.offsets = (settle.offsets || []).filter(offset => offset.date <= date);
    const result = buildObligations(input().withExtras(settle, input().obligationExtras(accountId, null, { history: "all" }), accountId));
    return { open: spent(result, PROBE.id, closure => !isMoney(closure)), received: spent(result, PROBE.id, isMoney) };
  }
  const openPayableAt = (accountId, date, exceptId = "") => payableAt(accountId, date, exceptId).open;
  /** Ödemenin bugün açık kalan (karşılığı girilmemiş) kısmı (kuruş); kalemi yoksa 0. */
  const openAdvanceOf = (accountId, paymentId) => sumOf(buildObligations(input().accountInput(accountId, today(), linesOf(accountId))), item => item.lineId === paymentId && item.side === "receivable" && item.kind === "payment");

  /**
   * İşaretsiz ödeme bugün işaretlenirse (kuruş): expense = gider yazılacak kısım, received = kaydedince borcumuz olarak kalacak alınmış para (ödeme onun hiçbirini kapatmamışsa 0). Ödeme borç
   * sırasına baştan işaretlenmiş gibi konur: açık borçlara giden kısmı ve kendisinden SONRA alınmış parayla dönmüş kısmı gider değildir (S-PG-3, S-PG-6), kalanı giderdir (S-255-37 = A).
   * returned: o dönmüş kısım (yalnız ekranın cümlesi için).
   */
  function markableOf(accountId, paymentId, date, payMinor) {
    const all = linesOf(accountId);
    const queueWith = own => buildObligations(input().accountInput(accountId, today(), all.flatMap(line => (line.id === paymentId ? own(line) : [line])), { history: "all" }));
    const result = queueWith(line => [{ ...line, date, debit: payMinor / 100, debtFirst: true, measure: true }]);
    const stays = spent(result, paymentId, closure => isMoney(closure) && closure.born <= date);
    const expense = Math.max(0, payMinor - spent(result, paymentId, () => true)) + stays;
    // Cümlenin söylediği, kaydedince ekranda görünecek tutardır: ödeme yalnız borca giden kısmıyla sırada.
    const saved = stays ? queueWith(line => (expense < payMinor ? [{ ...line, date, debit: (payMinor - expense) / 100, debtFirst: true }] : [])) : null;
    const returned = spent(result, paymentId, closure => isMoney(closure) && closure.born > date);
    return { expense, returned, received: saved ? sumOf(saved, item => item.side === "payable" && item.kind === "payment") : 0 };
  }

  /** Verilen cari satırlarından POS İadesi olanlar (kartla ödeme, elle, bağı bir POS kaydı, faturaya / iadeye bağsız — routes/accounts.mjs posRefundRemaining ile AYNI ölçüt). */
  function posRefundIds(ids) {
    if (!ids.length) return new Set();
    try {
      return new Set(store.all("SELECT e.id FROM json_each(?) j CROSS JOIN account_entries e ON e.id = j.value JOIN pos_terminals t ON t.id = e.fin_ref WHERE e.kind = 'out' AND e.method = 'card' AND +e.source = '' AND +e.invoice_id = '' AND e.refund_of = ''", JSON.stringify(ids)).map(row => row.id));
    } catch {
      return new Set(); // POS tabloları yok (göç öncesi veri)
    }
  }
  /** Bir carinin kalemlerinden karşılığı girilmemiş ödemeler (isAdvanceItem). */
  function advancesOf(items, type) {
    const found = items.filter(item => isAdvanceItem(item, { type }));
    if (!found.length) return found;
    const pos = posRefundIds(found.filter(item => item.origin === "account").map(item => item.lineId));
    return pos.size ? found.filter(item => !pos.has(item.lineId)) : found;
  }

  // ---------- Çift yazımı (yalnız çağıranın işlemi içinde) ----------
  const pairRows = paymentId => store.all("SELECT id, account_id AS accountId, amount, date, note, gl_reason AS glReason, created_by AS createdBy, created_at AS createdAt FROM account_entries WHERE source = 'expense' AND source_id = ? ORDER BY rowid", paymentId);
  // Karşılığın yazım anı ödemesininkinden 1 ms önce: ekstre aynı günde önce karşılığı gösterir.
  const beforeAt = at => {
    const time = Date.parse(String(at || ""));
    return Number.isFinite(time) ? new Date(time - 1).toISOString() : String(at || "");
  };
  /**
   * Ödemenin karşılığını kurar, günceller ya da (kMinor 0) siler. Değişen bir şey yoksa satıra dokunulmaz (dokunmadan kaydet).
   * payment: { id, accountId, date, note, createdAt }.
   */
  function writePair(user, payment, { kMinor, code, openMinor, op }) {
    const [pair, ...extra] = pairRows(payment.id);
    let touched = false;
    for (const row of extra) touched = store.run("DELETE FROM account_entries WHERE id = ?", row.id).changes > 0 || touched;
    const amount = kMinor / 100;
    if (!(kMinor > 0)) {
      if (pair) touched = store.run("DELETE FROM account_entries WHERE id = ?", pair.id).changes > 0 || touched;
    } else if (!pair) {
      addEntry(user, payment.accountId, { kind: "credit", amount, date: payment.date, note: payment.note, source: "expense", sourceId: payment.id, glReason: code, createdAt: beforeAt(payment.createdAt) });
      touched = true;
    } else if (pair.accountId !== payment.accountId || cents(pair.amount) !== kMinor || pair.date !== payment.date || (pair.note || "") !== (payment.note || "") || pair.glReason !== code) {
      store.run("UPDATE account_entries SET account_id = ?, amount = ?, date = ?, note = ?, gl_reason = ?, updated_by = ?, updated_at = ? WHERE id = ?", payment.accountId, amount, payment.date, payment.note || "", code, user.id, now(), pair.id);
      bank.assertWrittenNonMoney("account_entries", pair.id);
      touched = true;
    }
    if (touched) audit(user, "account.entry.expense", payment.id, { accountId: payment.accountId, amount, open: openMinor < 0 ? 0 : openMinor / 100, code, op });
  }
  /** Var olan ödemenin işaretini ve karşılığını yazar. openMinor: açık borca giden kısım (A); −1 = işaret kalkar. */
  function mark(user, payment, { kMinor, openMinor, code, op }) {
    store.run("UPDATE account_entries SET gl_reason = ?, expense_open_minor = ? WHERE id = ? AND (gl_reason <> ? OR expense_open_minor <> ?)", code, openMinor, payment.id, code, openMinor);
    writePair(user, payment, { kMinor, code, openMinor, op });
  }
  /** Silinen ödemenin karşılığını kaldırır; Silinenler yüküne giren özeti döner (karşılık yoksa null). */
  function removePair(user, payment) {
    const [pair] = pairRows(payment.id);
    if (!pair) return null;
    writePair(user, payment, { kMinor: 0, code: pair.glReason, openMinor: Number(payment.expenseOpen ?? -1), op: "delete" });
    return { id: pair.id, amount: pair.amount, createdBy: pair.createdBy, createdAt: pair.createdAt };
  }

  // ---------- Karşılığını Yaz (go-sozlesme.md §5) ----------
  const isCandidate = item => item.side === "receivable" && item.kind === "payment" && (item.origin === "cheque" || (item.origin === "account" && item.lineKind === "out"));
  const rowsOf = ids => store.all(`SELECT e.id, e.rowid AS seq, e.account_id AS accountId, e.kind, e.amount, e.date, e.note, e.source, e.invoice_id AS invoiceId, e.refund_of AS refundOf, e.created_at AS createdAt, e.gl_reason AS glReason, e.expense_open_minor AS expenseOpen, e.devir_run AS devirRun,
      a.name, a.ref_no AS refNo, a.type, a.expense_default AS expenseDefault
    FROM json_each(?) j CROSS JOIN account_entries e ON e.id = j.value JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL`, JSON.stringify(ids));
  // Yazılamama nedeni: yukarıdan aşağı ilk uyan. remaining: ödemenin bugün açık kalanı (kuruş).
  function blockOf(row, { remaining, pos, lock, base }) {
    if (!ADVANCE_TYPES.has(row.type)) return ["customer", "Müşteri carisi: gider karşılığı yalnız Tedarikçi ve Diğer türlü caride yazılır."]; // devredilen yılda da: Devri Yenile oturumunda da yazılamaz (S-KS35-3)
    if (row.devirRun || (base && row.date <= base)) return ["devir", "Bu ödeme devredilen yılın kaydı: karşılığını o yıla yazmak için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın; bu yılın gideriyse Alacak Yaz ile girin."];
    if (row.source === "cheque") return ["cheque", "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin."];
    if (lock && row.date <= lock) return ["locked", `Dönem kilitli (${untilText(lock)}) — önce Dönem Kilidi'ni kaldırın`];
    if (row.invoiceId || row.refundOf) return ["linked", "Bu ödeme bir faturaya bağlı; fazlası giderse Kapatılacak Fatura'yı Otomatik yapıp yeniden deneyin."];
    if (pos.has(row.id)) return ["pos", "POS İadesi gider ödemesi değildir."];
    if (!(remaining > 0) || row.kind !== "out" || row.source) return ["closed", "Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış."];
    return ["", ""];
  }
  /** Satırlar (rowsOf) + açık kalanları (kimlik → kuruş) → kalanı ve nedeniyle, en eski önce. */
  function classify(rows, remainings) {
    const pos = posRefundIds(rows.map(row => row.id));
    const context = { pos, lock: period?.lockedUntil?.() || "", base: period?.devirBase?.() || "" };
    return rows
      .map(row => {
        const remaining = remainings.get(row.id) || 0;
        const [block, reason] = blockOf(row, { ...context, remaining });
        return { ...row, remaining, block, reason };
      })
      .sort((a, b) => (a.date === b.date ? a.seq - b.seq : a.date < b.date ? -1 : 1));
  }
  const remainingsOf = results => {
    const out = new Map();
    for (const result of results) for (const item of result.items) if (isCandidate(item)) out.set(item.lineId, (out.get(item.lineId) || 0) + cents(item.remaining));
    return out;
  };
  // Verilen carilerin borç sırası, doğrudan veri tabanından (işlem içinde de): tek cari kendi satırlarıyla, çok cari toplu girdiyle BİR kez (kalem başına kuyruk / sorgu yok — ders 47).
  const queuesOf = ids => {
    const day = today();
    if (ids.length === 1) return [buildObligations(input().accountInput(ids[0], day, linesOf(ids[0])))];
    return [...input().batchInputs(day, { ids }).values()].map(given => buildObligations(given));
  };
  const codeFor = row => (Number(row.expenseOpen) >= 0 ? row.glReason : row.expenseDefault) || "other";
  /**
   * Ödeme → kalanının tedarikçiden iade alacağı olabilecek kısmı (kuruş). Alıştan iade bir borcumuzu kapatınca o borca yapılmış ödeme açığa çıkar: o tutar gider değil, tedarikçiden iade
   * alacağıdır (S-PG-6 stok alış iadesini de saymaz). Yalnız uyarıdır: tutar, etiket ve yazma kuralı değişmez. Carinin geri alınmamış iadesi (iadeden sonra ondan alınan para
   * düşülmüş) ödemelere en eskiden başlayarak BİR KEZ dağıtılır (2.5.7: önceden tamamı her ödemede yazıyordu); hangi ödemenin iadeye ait olduğu veride yoktur, toplam uyarı alacaktan az olmaz.
   * rows: yazılabilir ödemeler, en eski önce; queues: cari → borç sırası.
   */
  function returnDues(rows, queues) {
    const out = new Map();
    const byAccount = Map.groupBy(rows, row => row.accountId);
    if (!byAccount.size) return out;
    // Stok kartından Tedarikçiye İade (açık hesap) faturasızdır; kendi satırında açık duran kısmı ödemelerin içinde değildir.
    const returns = store.all(
      `SELECT i.account_id AS accountId, i.issue_date AS date, i.try_payable AS total, '' AS stockRow
        FROM json_each(?1) j CROSS JOIN invoices i ON i.account_id = j.value WHERE i.kind = 'purchase_return' AND i.status = 'issued'
      UNION ALL SELECT e.account_id, e.date, e.amount, e.id
        FROM json_each(?1) j CROSS JOIN account_entries e ON e.account_id = j.value JOIN stock_moves m ON m.id = e.source_id WHERE e.source = 'stock' AND e.kind = 'debt' AND m.reason = 'preturn'
      ORDER BY 2`, JSON.stringify([...byAccount.keys()]));
    for (const [accountId, own] of Map.groupBy(returns, row => row.accountId)) {
      const queue = queues.get(accountId);
      const back = store.all("SELECT date, SUM(amount) AS n FROM account_entries WHERE account_id = ? AND kind = 'in' AND date >= ? GROUP BY date", accountId, own[0].date);
      const stockRows = new Set(own.map(row => row.stockRow).filter(Boolean));
      // Gün sırasıyla (aynı günde önce iade): alacaktan fazla alınan para, sonraki iadenin alacağından düşülmez.
      const events = [...own.map(row => ({ date: row.date, minor: cents(row.total) })), ...back.map(row => ({ date: row.date, minor: -cents(row.n) }))].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
      let due = events.reduce((sum, event) => Math.max(0, sum + event.minor), 0) - (queue ? sumOf(queue, item => stockRows.has(item.lineId) && item.side === "receivable") : 0);
      for (const row of byAccount.get(accountId)) {
        const part = Math.min(row.remaining, due);
        if (!(part > 0)) break;
        out.set(row.id, part);
        due -= part;
      }
    }
    return out;
  }
  /** Avansı olan ödemeler (en eski önce); entryId verilirse yalnız o hareket. returnDue: kalanın iade alacağı olabilecek kısmı (varsa). */
  function candidates({ entryId = "" } = {}) {
    let list = [];
    let queues = new Map();
    const [wanted] = entryId ? rowsOf([entryId]) : [];
    if (wanted) queues = new Map([[wanted.accountId, queuesOf([wanted.accountId])[0]]]);
    else if (!entryId) queues = allObligations() || queues;
    const remainings = remainingsOf(queues.values());
    // Tek ödemede de uyarı, carinin bütün ödemelerine göre dağıtılır (toplu pencereyle aynı).
    const ids = new Set([...(wanted ? [entryId] : []), ...remainings.keys()]);
    if (ids.size) list = classify(rowsOf([...ids]), remainings);
    const dues = returnDues(list.filter(row => !row.block), queues);
    if (entryId) list = list.filter(row => row.id === entryId);
    const dueOf = row => dues.get(row.id) || 0;
    return {
      types: EXPENSE_CHOICES.map(({ code, label }) => ({ code, label })),
      items: list.map(row => ({ ...(dueOf(row) ? { returnDue: dueOf(row) / 100 } : {}), entryId: row.id, accountId: row.accountId, accountName: row.name, refNo: row.refNo || "", date: row.date, note: row.note || "", amount: row.remaining / 100, entryAmount: cents(row.amount) / 100, expenseCode: isExpenseCode(codeFor(row)) ? codeFor(row) : "other", code: row.block, reason: row.reason })),
      total: list.reduce((sum, row) => sum + (row.block ? 0 : row.remaining), 0) / 100,
    };
  }
  /** İstekteki kalemler: 1–500, her ödeme bir kez, tür listeden. */
  function offsetsInput(body) {
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length) throw new HttpError(400, "Karşılığı yazılacak ödemeleri seçin.");
    if (items.length > MAX_OFFSETS) throw new HttpError(400, `Tek seferde en çok ${MAX_OFFSETS} ödemenin karşılığı yazılır.`);
    const seen = new Set();
    return items.map(item => {
      const entryId = limited(item?.entryId, 120, "Hareket");
      if (!entryId || seen.has(entryId)) throw new HttpError(400, "Ödeme listesi okunamadı; listeyi yenileyip yeniden deneyin.");
      seen.add(entryId);
      return { entryId, amountMinor: cents(parseAmount(item.amount)), code: expenseCodeOf(item.expenseCode) };
    });
  }
  /** Toplu yazma (yalnız çağıranın işlemi içinde): kalanı ekrandakinden farklı ya da silinmiş tek kalem varsa 409, hiçbiri yazılmaz; nedeni olan kalem atlanır. */
  function writeOffsets(user, wanted) {
    const stale = () => new HttpError(409, "Seçilen ödemelerden birinin kalanı değişti; hiçbiri yazılmadı. Listeyi yenileyip yeniden deneyin.", { code: "expense-stale" });
    const rows = rowsOf(wanted.map(item => item.entryId));
    if (rows.length !== wanted.length) throw stale();
    const byId = new Map(wanted.map(item => [item.entryId, item]));
    const list = classify(rows, remainingsOf(queuesOf([...new Set(rows.map(row => row.accountId))])));
    if (list.some(row => row.remaining !== byId.get(row.id).amountMinor)) throw stale();
    const written = [];
    const skipped = [];
    let total = 0;
    for (const row of list) {
      if (row.block) {
        skipped.push({ entryId: row.id, code: row.block, reason: row.reason });
        continue;
      }
      // İşaretli ödemede var olan karşılık büyür; işaretsizde ödeme işaretlenir (A = P − K).
      const kMinor = row.remaining + pairRows(row.id).reduce((sum, pair) => sum + cents(pair.amount), 0);
      mark(user, row, { kMinor, openMinor: cents(row.amount) - kMinor, code: byId.get(row.id).code, op: "offset" });
      store.run("UPDATE account_entries SET updated_by = ?, updated_at = ? WHERE id = ?", user.id, now(), row.id);
      written.push({ entryId: row.id, accountId: row.accountId, amount: row.remaining / 100 });
      total += row.remaining;
    }
    return { written, skipped, total: total / 100 };
  }
  return { payableAt, openPayableAt, openAdvanceOf, markableOf, posRefundIds, advancesOf, writePair, mark, removePair, candidates, offsetsInput, writeOffsets };
}
