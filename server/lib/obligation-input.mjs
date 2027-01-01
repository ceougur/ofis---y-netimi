// 2.5.0 Ç5-A tur 3a (tasarım notu docs/erp/C5-ACILIS-TASARIM.md §18.9; BAŞ MİMAR KARARI 13.11 — §18.3 (a)): Tek Yükümlülük Kuyruğu'nun (lib/obligation-queue.mjs buildObligations)
// ve fatura kapamasının (lib/invoice-settle.mjs) GİRDİ KURUCUSU — yalnız store ile kurulur (servis ağacı yok; saat yok — gün parametreyle). Gövdeler routes/invoices.mjs
// registerInvoiceRoutes kapanışından AYNEN taşındı (girinti aynı; kapanış değişkeni yalnız store). Fatura servisi BİR örnek kurar (kilit izi belleği örnekte — ömrü aynı);
// defter yükleyicileri ve işçiler (tur 3b) kendi örneğini kurar: createObligationInput({ store }). Carinin satırları çağırandan gelir (§18.9 (4)) ya da — tur 3b (§18.11) — modül kendisi kurar
// (ledgerLines / accountInput / batchInputs; lib/account-lines.mjs).
import { parseJson } from "./http.mjs";
import { INVOICE_KINDS } from "./invoice-math.mjs";
import { lockAtOf, lockHistory } from "./obligation-queue.mjs";
import { doubtfulState } from "./bank/doubtful.mjs";
import { dayText } from "./plans.mjs";
import { createAccountLines } from "./account-lines.mjs";
import { viewingPast, writtenBy } from "./as-of.mjs";
import { keptDueSql } from "./accounts.mjs";
import { archiveReturnLinksOf } from "./devir/archive-invoices.mjs";
import { withoutExpensePairs } from "./expense-pairs.mjs";
import { historyNeeds, mergeHistory, readHistories, readHistory } from "./devir/history.mjs";
import { pastCounterName } from "./devir/open-items.mjs";

/**
 * 2.5.2 KİLİT PAKETİ TUR 3 (rapor §1 satır 1 — G1, ders 10): Dönem Kilidi'nin tek borç sırasına giren durumu — denetim izi (sayı / son satır) + ayarın kendisi (güncel kilit; iz kaybında da).
 * S-T4-1-K = A'dan (2.5.1 tur 2) beri kilidi değiştirmek açık kalemleri / Kalan'ı / gecikmişi değiştirir; tek borç sırasının SONUCUNU saklayan HER önbelleğin anahtarı bunu içerir: takvim
 * (routes/dues.mjs — fatura ve cari vade parmak izleri), Anlık Durum (routes/overview.mjs — aynı iki iz), bütün carilerin kuyruk önbelleği (routes/invoices.mjs accountPrints LOCK_PRINT).
 * Önceden takvim ve Anlık Durum kilit değişince ESKİ sonucu veriyordu (kâhin d66 k2, d75 k3 / k5). Okunamazsa "" (sahte depo).
 */
export function lockPrintOf(store) {
  try {
    const trail = store.get("SELECT COUNT(*) || '/' || COALESCE(MAX(rowid), 0) AS f FROM audit_events WHERE entity_id = 'period' AND type IN ('ledger.period.locked', 'ledger.period.unlocked')")?.f || "";
    const now = store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
    return `${trail}|${now}`;
  } catch {
    return "";
  }
}
export function createObligationInput({ store }) {
  // 2.5.0 İzleyen küçük tur (docs/erp/C7B-FATURA-TASARIM.md §19.2): iadenin Mevcut Borç kartlarından kestiği tutar (payment_json.coverCuts — yalnız kesilmiş satıştan iadede; kuyruk kartın açıldığı
  // andaki kapsamını bununla kurar: lib/obligation-queue.mjs returnCutsOf). Öbür belgelerde NULL.
  // 2.5.0 İzleyen tur 2 (S241 = A; tasarım §20.1): satış faturasının Düzenle ile azaltılışlarının kaydı (payment_json.editCuts — yalnız azaltma bir Mevcut Borç kartını kestiyse ve sonrasında;
  // kuyruk ve kapama defteri her kaydı faturaya gelen bir iade gibi okur: lib/cover-scope.mjs withEditCuts). Öbür belgelerde NULL.
  // 2.5.2 KTA-2 (d81 — S-K4B3-2 = B; BM-KC37-D81 SONUÇ 1): iadenin YAZIM ANI işareti (payment_json.lockAwareReturn — KİLİT TUR 4b-4'ün yazdığı; 1 / 0, yoksa NULL). Kuyruğun iade bağı
  // (lib/obligation-queue.mjs returnBondLockable) S-KLDK-2 kuralını yalnız kilit VARKEN yazılmış iadeye uygular — kart tarafıyla (routes/invoices.mjs lockAwareOf) AYNI işaret.
  // 2.5.3 P1 (S-DKUD4586E-1 öneri A, S-FARK251-1 = B): kuralına giren satış iadesinin YAZILDIĞI ANDA kestiği taksitlerin kaydı (payment_json.heldCutItems — routes/invoices.mjs captureHeld);
  // kuyruk kayıtlı iadeyi kartın tahsilatlarından ÖNCE kaydın taksitlerine dağıtır (lib/obligation-queue.mjs). Öbür belgelerde NULL.
  // 2.5.7 (1.7): iadenin taksitli faturanın KENDİ kartından kestiği taksitler (payment_json.ownCutItems — routes/invoices.mjs retarget); kuyruk kartın o iadeden önceki büyüklüğünü bununla kurar
  // (lib/obligation-queue.mjs invoicesAt). Öbür belgelerde NULL.
  // S-258-51 = A: "Önce Avansı Düş" kutulu taksitli faturada düşen avans (payment_json.advance); öbür belgelerde NULL.
  // S-258-62 = A: iadenin karttan ödenmiş kısımdan kestiği pay (payment_json.coverFreed = { [kart]: TL }): o para öbür borca geçti, kartın Tahsil Edilen'inde ikinci kez görünmez (coverage.freed).
  const COVER_CUTS = "CASE WHEN kind = 'sale_return' AND status = 'issued' AND payment_json LIKE '%coverCuts%' THEN json_extract(payment_json, '$.coverCuts') END AS coverCuts, CASE WHEN kind IN ('sale', 'smm') AND status = 'issued' AND payment_json LIKE '%editCuts%' THEN json_extract(payment_json, '$.editCuts') END AS editCuts, CASE WHEN kind IN ('sale_return', 'purchase_return') AND payment_json LIKE '%lockAwareReturn%' THEN json_extract(payment_json, '$.lockAwareReturn') END AS lockMark, CASE WHEN kind = 'sale_return' AND status = 'issued' AND payment_json LIKE '%heldCutItems%' THEN json_extract(payment_json, '$.heldCutItems') END AS heldCuts, CASE WHEN kind = 'sale_return' AND status = 'issued' AND payment_json LIKE '%keptCovers%' THEN json_extract(payment_json, '$.keptCovers') END AS keptCovers, CASE WHEN kind = 'sale_return' AND payment_json LIKE '%keptSplits%' THEN json_extract(payment_json, '$.keptSplits') END AS keptSplits, CASE WHEN kind = 'sale_return' AND status = 'issued' AND payment_json LIKE '%ownCutItems%' THEN json_extract(payment_json, '$.ownCutItems') END AS ownCuts, CASE WHEN kind = 'sale_return' AND status = 'issued' AND payment_json LIKE '%coverFreed%' THEN json_extract(payment_json, '$.coverFreed') END AS coverFreed, CASE WHEN kind = 'sale' AND status = 'issued' AND payment_json LIKE '%\"deductAdvance\":true%' THEN json_extract(payment_json, '$.advance') END AS deducted";
  // 2.5.3 P1c — KS42-2 = A / KS43-2 = A (KULLANICI KARARLARI 12.12.2026 10:43 / 15:54 UTC): kapsayan Mevcut Borç kartının kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı Taksit
  // Tahsilatının YAZILDIĞI ANDAKİ bölünmesi (payment_json.keptSplits = { [taksit hareketi]: karta bağlanan TL } — routes/invoices.mjs keepSplit; sınıfın iade belgesinde). İade sonradan İPTAL
  // edilse de bölünme değişmez (KS43-2 = A) → durum süzgeci YOK (iptal edilmiş iade belgesinden de okunur). Öbür belgelerde NULL.
  // v2.0.17: mahsup fişinin karşı belgesinin adı ("Mahsup · ALS2026…" / "Mahsup · Alacak Yaz 15.09.2026").
  function offsetLabel(offset) {
    const past = !offset.counterId || offset.counterId.startsWith("devir-") ? pastCounterName(store, offset.id, offset.field) : "";
    if (past) return `Mahsup · ${past}`;
    if (offset.counterType === "invoice") {
      const counter = store.get("SELECT number, kind FROM invoices WHERE id = ?", offset.counterId);
      return counter ? `Mahsup · ${INVOICE_KINDS[counter.kind]?.short || "Fatura"} ${counter.number}` : "Mahsup · fatura";
    }
    const entry = store.get("SELECT kind, date, note FROM account_entries WHERE id = ?", offset.counterId);
    return entry ? `Mahsup · ${entry.kind === "credit" ? "Alacak Yaz" : "Borç Yaz"} ${dayText(entry.date)}${entry.note ? ` (${entry.note})` : ""}` : "Mahsup · cari satırı";
  }
  // Çek/senet olaylarının kapama girdisi (iki yol da bu tek kuralla): satırın olay türü (chequeEvents), faturaya bağı (links) ve karşılıksızın ters
  // çevirdiği satır (reversals). events: { chequeId, kind, invoiceId, own (cheques.invoice_id), effects } — olay sırasında (rowid). planned: taksitli faturalar.
  //   - Faturanın kendi evrakı (fatura kesilirken alınan/verilen; cheques.invoice_id = olay bağı) ve faturayla ciro: bağ her zaman (v2.0.15).
  //   - 2.4.4 UX18: "Kapatılacak Fatura" ile alınan/verilen evrak (yalnız olay bağı): cari kartından kurulan bağ gibi taksitli faturada yok sayılır
  //     (taksitli fatura kendi kartıyla kapanır; v2.0.23 Bulgu 2 — eski/bozuk veride de).
  //   - Karşılıksız (bounce) satırı, alış/ciro satırını ters çevirir: alındığı caride borç satırı alış satırını, ciro edilen caride alacak satırı
  //     ciroyu. Kapama bu çifti birlikte çıkarır → evrakın kapattığı fatura (bağlıysa bağlı fatura, bağsızsa en eski açık fatura) kendi tarihiyle
  //     yeniden açılır, kalan ödemeler en eski açık faturadan yeniden dağılır (lib/invoice-settle.mjs; taksitli faturanın evrakında değil).
  //     2.4.4: önce yalnız bağlı evrakta (31a F2); bağsız evrak da (31a F3, kullanıcı kararı 22.10.2026 "en yaygın uygulama").
  function chequeLinks(events, planned, links, chequeEvents, reversals) {
    const byCheque = new Map();
    for (const event of events) {
      if (!byCheque.has(event.chequeId)) byCheque.set(event.chequeId, []);
      byCheque.get(event.chequeId).push(event);
    }
    for (const list of byCheque.values()) {
      const linked = new Map();
      for (const event of list) {
        // İptal edilen faturanın evrakında olay etkileri geri alınmıştır ve alan nesne olarak işaretlenir ({ reverted }).
        const effects = parseJson(event.effects, []);
        const lines = (Array.isArray(effects) ? effects : []).filter(effect => effect?.table === "account_entries" && effect.id);
        const own = event.kind === "endorse" || (Boolean(event.own) && event.own === event.invoiceId);
        const link = event.invoiceId && (own || !planned.has(event.invoiceId)) ? event.invoiceId : "";
        for (const effect of lines) {
          chequeEvents.set(effect.id, event.kind);
          if (event.kind === "bounce") {
            const from = linked.get(effect.accountId || "");
            if (from) reversals.set(effect.id, from);
            continue;
          }
          if (link) links.set(effect.id, link);
          if (["receive", "issue", "endorse"].includes(event.kind)) linked.set(effect.accountId || "", effect.id);
        }
      }
    }
  }
  const groupBy = (rows, field) => {
    const map = new Map();
    for (const row of rows) {
      const id = row[field];
      if (!map.has(id)) map.set(id, []);
      map.get(id).push(row);
    }
    return map;
  };
  // Toplu yolun kapama girdileri (bütün cariler; birkaç toplu sorgu). allPaymentStates ve allEntryStates (2.4.5 madde 6) aynı tablolardan okur.
  function settleTables() {
    // issuedAt (v2.0.23): borcun doğduğu an (Mevcut Borç kartının kapsamı, lib/invoice-settle.mjs).
    const invoicesOf = groupBy(store.all(`SELECT id, account_id AS accountId, kind, status, try_payable AS payable, original_id AS originalId, due_date AS dueDate, plan_id AS planId, COALESCE(NULLIF(issued_at, ''), created_at) AS issuedAt, ${COVER_CUTS} FROM invoices`), "accountId");
    const baseLinks = new Map();
    for (const entry of store.all("SELECT id, account_id AS accountId, source_id AS invoiceId FROM account_entries WHERE source = 'invoice' AND kind IN ('in', 'out')")) {
      if (!baseLinks.has(entry.accountId)) baseLinks.set(entry.accountId, new Map());
      baseLinks.get(entry.accountId).set(entry.id, entry.invoiceId);
    }
    // v2.0.23: taksitli faturaya cari kartından kurulmuş bağ (eski veri) yok sayılır: taksitli fatura kendi kartıyla kapanır.
    const planned = new Set(store.all("SELECT id FROM invoices WHERE plan_id <> ''").map(row => row.id));
    // 2.2.0: POS komisyon kesintisi/iadesi (source 'bank') yalnız bağlandığı komisyon faturasını kapatır (pos-fee, lib/invoice-settle.mjs).
    for (const entry of store.all("SELECT id, account_id AS accountId, invoice_id AS invoiceId FROM account_entries WHERE source IN ('', 'bank') AND invoice_id <> ''")) {
      if (planned.has(entry.invoiceId)) continue;
      if (!baseLinks.has(entry.accountId)) baseLinks.set(entry.accountId, new Map());
      baseLinks.get(entry.accountId).set(entry.id, entry.invoiceId);
    }
    // Çek olayı, cari başına yolda olduğu gibi evrakın carisine, ciro edilen cariye ve olayın carisine sayılır.
    const eventsOf = new Map();
    for (const event of store.all("SELECT ev.cheque_id AS chequeId, ev.kind, ev.invoice_id AS invoiceId, ev.effects_json AS effects, c.invoice_id AS own, c.account_id AS a1, c.endorse_account_id AS a2, ev.account_id AS a3 FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id ORDER BY ev.rowid")) {
      for (const accountId of new Set([event.a1, event.a2, event.a3].filter(Boolean))) {
        if (!eventsOf.has(accountId)) eventsOf.set(accountId, []);
        eventsOf.get(accountId).push(event);
      }
    }
    const offsetsOf = groupBy(store.all("SELECT id, account_id AS accountId, invoice_id AS invoiceId, counter_type AS counterType, counter_id AS counterId, amount, date, note, created_at AS createdAt FROM invoice_offsets ORDER BY date, created_at"), "accountId");
    const planTotals = new Map(store.all("SELECT id, total FROM plans WHERE deleted_at IS NULL").map(row => [row.id, Number(row.total) || 0]));
    // 2.5.0 Ç7b tur 3b (S205 = A): Borçta Kalsın ile kapatılmış kartın kalemleri kapanışın ertesi günü vadeli (lib/accounts.mjs keptDueSql — üç sorguda aynı ifade). Sıra kalemin
    // kendi vadesiyle (değişmedi).
    const scheduleOf = groupBy(store.all(`SELECT i.plan_id AS planId, ${keptDueSql("p", "i.due_date")} AS dueDate, i.amount FROM plan_items i LEFT JOIN plans p ON p.id = i.plan_id ORDER BY i.due_date`), "planId");
    const writeOffsOf = writeOffDebts().reduce((map, row) => map.set(row.accountId, [...(map.get(row.accountId) || []), row]), new Map());
    return { invoicesOf, baseLinks, planned, eventsOf, offsetsOf, planTotals, scheduleOf, writeOffsOf };
  }
  // S-258-50 = A: Değersiz Alacak satırının düştüğü borçlar (account_entries.debt_detail, göç 72). Dolu satır borç sırasında önce o borçları kapatır; boş satır (2.5.7 ve öncesi) haritada yoktur, bugünkü
  // gibi vadesi en önce geleni kapatır. Sütun yoksa (eski arşiv, göç öncesi kopya) boş.
  let debtColumn = false;
  function writeOffDebts(accountId = "") {
    debtColumn ||= Boolean(store.get("SELECT 1 AS found FROM pragma_table_info('account_entries') WHERE name = 'debt_detail'"));
    if (!debtColumn) return [];
    return store.all(`SELECT id, account_id AS accountId, debt_detail AS debts FROM account_entries WHERE ${accountId ? "account_id = ? AND +source" : "source"} = 'doubtful' AND debt_detail <> ''`, ...(accountId ? [accountId] : []));
  }
  const writeOffMap = rows => {
    const writeOffs = new Map((rows || []).map(row => [row.id, parseJson(row.debts, [])]).filter(([, debts]) => Array.isArray(debts) && debts.length).map(([id, debts]) => [id, withCoverDebts(debts)]));
    return writeOffs.size ? { writeOffs } : {}; // dolu satırı olmayan carinin girdisi değişmez
  };
  // Mevcut Borç kartının taksitinden yazılan borç, kartın bölüştürdüğü borcu da taşır (cover; S-258-81 = A): kart silinir ya da küçülürse değersiz tutar o borçta kalır.
  function withCoverDebts(debts) {
    const covers = linesOwn().coverDebts([...new Set(debts.map(debt => debt.plan).filter(Boolean))]);
    return debts.map(debt => (covers.get(debt.plan) ? { ...debt, cover: covers.get(debt.plan) } : debt));
  }
  function batchSettleInput(accountId, lines, tables, day) {
    const links = new Map(tables.baseLinks.get(accountId) || []);
    const chequeEvents = new Map();
    const reversals = new Map();
    chequeLinks(tables.eventsOf.get(accountId) || [], tables.planned, links, chequeEvents, reversals);
    const offsets = (tables.offsetsOf.get(accountId) || []).map(({ accountId: _, ...offset }) => ({ ...offset, label: offsetLabel(offset) }));
    const invoices = (tables.invoicesOf.get(accountId) || []).map(({ accountId: _, ...item }) => (item.planId ? { ...item, planTotal: tables.planTotals.get(item.planId) || 0, schedule: (tables.scheduleOf.get(item.planId) || []).map(({ planId: __, ...row }) => row) } : item));
    return { lines: withoutExpensePairs(lines), invoices, links, chequeEvents, reversals, offsets, ...writeOffMap(tables.writeOffsOf.get(accountId)), today: day };
  }
  // Veri tabanı işleminin içinde (yazmalar henüz kesinleşmemiş, geri alınabilir) önbellek ne okunur ne yazılır: geri
  // alınan işlemin durumu saklanıp sonra gösterilmesin (total_changes() geri alınca azalmaz).
  const settleKey = day => `${store.get("SELECT total_changes() AS n").n}|${store.get("PRAGMA data_version").data_version}|${day}`;
  // Kapamanın girdisine TYK'nın ekleri: bütün kartların taksit takvimi (S50, M1e), elle satırın Vade Tarihi (S1: yoksa belge günü) ve Beklenen Ödeme Tarihi (S52 / S67 /
  // S69 takvim kalemi), açık şüpheli kayıtların kalanı (M13), kilit izi (karar (3), S11, S19 — yazım anındaki kilit; B12 göç yerine denetim izinden).
  const groupInto = (map, key, value) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  let lockCache = { key: "", at: null };
  // devir (2.5.5; yalnız geçmişle okunan cari): devir kilidi K'ye kendisi koyar ve denetim izi yazmaz; devredilmemiş dosyada aynı gün konan kilit izdedir (S11: karşılıksızın yazıldığı andaki kilit).
  function lockResolver({ devir = false } = {}) {
    if (devir) return lockAtOf(lockHistory(withDevirLocks(lockRows())));
    const key = settleKey("");
    if (!store.inTransaction && lockCache.key === key && lockCache.at) return lockCache.at;
    const at = lockAtOf(lockHistory(lockRows()));
    if (!store.inTransaction) lockCache = { key, at };
    return at;
  }
  function lockRows() {
    try {
      return store.all("SELECT type, payload_json AS payload, created_at AS at FROM audit_events WHERE entity_id = 'period' AND type IN ('ledger.period.locked', 'ledger.period.unlocked') ORDER BY rowid");
    } catch {
      return [];
    }
  }
  function withDevirLocks(rows) {
    const out = [...rows];
    for (const year of parseJson(store.get("SELECT value FROM settings WHERE key = 'devir.years'")?.value, []) || []) {
      const at = year?.first || year?.at; // Devri Yenile kilidi yeniden koymaz: ilk devrin anı
      if (!at || !year.cutoff) continue;
      const index = out.findIndex(row => String(row.at) > String(at));
      const place = index < 0 ? out.length : index;
      const before = lockAtOf(lockHistory(out.slice(0, place)))("\uffff");
      if (before < year.cutoff) out.splice(place, 0, { type: "ledger.period.locked", at, payload: { lockedUntil: year.cutoff } });
    }
    return out;
  }
  function doubtfulRecordsOf(parties = null) {
    const out = new Map();
    try {
      if (!store.get("SELECT 1 AS found FROM doubtful_receivables LIMIT 1")) return out;
      const { records, state } = doubtfulState(store, parties ? { parties } : {});
      for (const record of records) {
        const s = state.get(record.id);
        if (s && s.remaining > 0 && writtenBy(store, record.createdAt)) groupInto(out, record.party, { id: record.id, date: record.date, remainingMinor: s.remaining });
      }
    } catch {
      return out; // şüpheli tabloları yoksa (göç öncesi veri)
    }
    return out;
  }
  // 2.5.0 Ç5-A tur 3c (§19.1 DÖNGÜ): doubtful — şüpheli kalanları DIŞARIDAN (Map cari → [{ id, date, remainingMinor }]; lib/bank/doubtful.mjs ayırıcısının o anki durumu); verilmezse bugünkü doubtfulRecordsOf.
  // history (2.5.5; lib/devir/history.mjs): devrin borç sırası geçmişi — "needed": gereken caride okunur; "all": geçmişi olan her caride (devir planı ve sonraki devrin geçmişi); "none": okunmaz.
  function obligationExtras(accountId = null, doubtful = null, { history = "needed" } = {}) {
    const only = accountId ? " AND p.account_id = ?" : "";
    const args = accountId ? [accountId] : [];
    const schedules = new Map();
    // S205 = A (2.5.0 Ç7b tur 3b): Borçta Kalsın ile kapatılmış kartın kalemi kapanışın ertesi günü vadeli (keptDueSql); sıra kalemin kendi vadesiyle (değişmedi).
    for (const row of store.all(`SELECT i.id, i.plan_id AS planId, i.seq, ${keptDueSql("p", "i.due_date")} AS dueDate, i.amount FROM plan_items i JOIN plans p ON p.id = i.plan_id AND p.deleted_at IS NULL WHERE 1 = 1${only} ORDER BY i.due_date, i.seq`, ...args)) groupInto(schedules, row.planId, { id: row.id, seq: row.seq, dueDate: row.dueDate, amount: row.amount });
    const dueDates = new Map();
    const promises = new Map();
    // 2.5.0 TEK ADAY HIZ (t3hiz; ders 47): tek cari yolunda `+source` — dizinsiz planlayıcı `source = ''` için idx_account_entries_source'u seçip BÜTÜN elle satırları dolaşıyordu (100 bin
    // satırda ~18 ms; şüpheli ↔ kuyruk ayırıcısı bunu her kurulumda çağırır). Satır kümesi AYNI; sıra eski planın sırası (source_id, rowid) — haritalar yalnız get ile okunur, yine de aynı
    // tutuldu (eşdeğerlik test/t3hiz-esdegerlik-250.test.mjs: eski sorgu hakem). Bütün cariler yolu DEĞİŞMEDİ.
    const datedSql = accountId
      ? "SELECT id, account_id AS accountId, due_date AS dueDate, expected_date AS expectedDate FROM account_entries WHERE account_id = ? AND +source = '' AND kind IN ('debt', 'credit') AND (due_date <> '' OR expected_date <> '') ORDER BY source_id, rowid"
      : "SELECT id, account_id AS accountId, due_date AS dueDate, expected_date AS expectedDate FROM account_entries WHERE source = '' AND kind IN ('debt', 'credit') AND (due_date <> '' OR expected_date <> '')";
    for (const row of store.all(datedSql, ...args)) {
      if (row.dueDate) dueDates.set(row.id, row.dueDate);
      if (row.expectedDate) promises.set(row.id, row.expectedDate);
    }
    const lockAt = lockResolver();
    const needs = history === "none" ? null : historyNeeds(store, accountId, { schedules, all: history === "all" });
    if (needs?.needed.size) needs.chequeRefs ||= chequeRefsOf(needs.refs);
    return { needs, tolerant: !accountId, schedules, dueDates, promises, doubtful: doubtful || doubtfulRecordsOf(accountId ? [accountId] : null), lockAt, linkTimes: lockAt.active ? linkTimesOf(accountId) : new Map(), linkMoments: lockAt.active ? chequeLinkMoments(accountId) : new Map(), lockNow: lockNowOf(), posRefunds: posRefundsOf(accountId), devirPayments: devirPaymentsOf(accountId), devirDoubtful: devirDoubtfulOf(accountId), archiveReturns: archiveReturnLinksOf(store, accountId) };
  }
  // Bağı devirde boşaltılmış evrak olaylarının cari satırı → asıl fatura (arşiv başvurusu).
  function chequeRefsOf(refs) {
    const out = new Map();
    const ids = [...refs.keys()].filter(key => key.startsWith("cheque_events|")).map(key => key.split("|")[1]);
    if (!ids.length) return out;
    for (const row of store.all("SELECT ev.id, ev.kind, ev.effects_json AS effects FROM json_each(?) j JOIN cheque_events ev ON ev.id = j.value WHERE ev.invoice_id = '' AND ev.kind <> 'bounce'", JSON.stringify(ids))) {
      const effects = parseJson(row.effects, []);
      for (const effect of Array.isArray(effects) ? effects : []) if (effect?.table === "account_entries" && effect.id) out.set(effect.id, refs.get(`cheque_events|${row.id}|invoice_id`));
    }
    return out;
  }
  // 2.5.2 D4a TUR 6 — BM-6 (göç 62; BAŞ MİMAR KARARI BM-D4A3-1 (2) = B): devrin ÖDEME rolündeki açık kalemleri (account_entries.devir_role = 'odeme'; yalnız devir uygulayıcısı yazar).
  // Devirsiz dosyada küme boş (kısmi dizin; tek satırlık okuma). Sütun yoksa (göç öncesi kopya) boş küme.
  let devirRoleColumn = false;
  function devirPaymentsOf(accountId = null) {
    if (!devirRoleColumn) {
      if (!store.all("PRAGMA table_info(account_entries)").some(column => column.name === "devir_role")) return new Set();
      devirRoleColumn = true;
    }
    const rows = accountId
      ? store.all("SELECT id FROM account_entries WHERE devir_role <> '' AND account_id = ?", accountId)
      : store.all("SELECT id FROM account_entries WHERE devir_role <> ''");
    return new Set(rows.map(row => row.id));
  }
  // 2.5.2 D4a TUR 6 — İş 5 (v2.5.1 zincirinde bulundu): devrin ŞÜPHELİ açılış satırı (apply.mjs 7. adım; kimlik `devir-<yıl>-supheli-<kayıt>`, tarih K+1) kuyrukta şüpheli kaydın
  // GÜNÜNDE doğmuş sayılır (M13 holdDoubtful 'kayıt gününe kadar doğmuş kalemler önce'): yoksa kayıt, aynı gün (K+1) yazılmış devir kalemlerinden S2 sırasıyla (vadesi eski olan önce)
  // tutuyor, carinin şüpheli DIŞI kalanı K'deki asıl vadesi yerine şüpheli satırın K+1 gününde görünüyordu (Vade Takip, gecikme günü) — devirsizde şüpheli payı kaydın gününe kadar doğmuş
  // asıl borçtan tutulur. Dönüş: satır kimliği → kaydın günü. Devirsiz dosyada boş (birincil anahtar aralığı 'devir-'…; satır yok).
  function devirDoubtfulOf(accountId = null) {
    const out = new Map();
    try {
      // 2.5.3 P4a (S-BRLD-2 = A): kalemlere bölünmüş satırın kimliği ek taşır (`<kayıt>:<sıra><k|f>`) — kayıt kimliği ekten önceki kısım; her parça kaydın gününde doğmuş sayılır.
      const sql = `SELECT e.id, d.date FROM (SELECT id, substr(id, instr(id, '-supheli-') + 9) AS rest FROM account_entries
          WHERE id >= 'devir-' AND id < 'devir.' AND instr(id, '-supheli-') > 0 AND devir_run <> ''${accountId ? " AND account_id = ?" : ""}) e
        JOIN doubtful_receivables d ON d.id = CASE WHEN instr(e.rest, ':') > 0 THEN substr(e.rest, 1, instr(e.rest, ':') - 1) ELSE e.rest END`;
      for (const row of store.all(sql, ...(accountId ? [accountId] : []))) out.set(row.id, row.date);
    } catch {
      return out; // şüpheli tablosu / devir sütunu yoksa (göç öncesi kopya)
    }
    return out;
  }
  // 2.5.1 KİLİT PAKETİ TUR 2 — S-T4-1-K = A (lib/obligation-queue.mjs bondLockOf): GÜNCEL Dönem Kilidi günü ayarın kendisinden (lib/period.mjs LOCK_KEY — denetim izi kaybolmuş eski veride de);
  // geçersiz / boş → "". Tek satırlık okuma (önbellek yok: kilit yazımı bu satırı değiştirir).
  function lockNowOf() {
    try {
      const value = String(store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "");
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
    } catch {
      return "";
    }
  }
  // 2.5.1 KİLİT PAKETİ TUR 2 — S-SUR-1 = B (lib/obligation-queue.mjs withPosRefunds): Banka › POS İşlemleri › İade'nin (ve aynı satırı yazan cari POS İadesi yollarının) cari satırı → iade
  // edilen ASIL tahsilatın defter satırı. Zincir: iade satırı (account_entries; Ödeme, Kredi Kartı yolu, elle, Kapatılacak Fatura / Geri Ödenen İade bağı YOK) → işlem başlığı (fin_events,
  // src_table / src_id) → POS İadesi kaydı (pos_sales kind 'refund', etkin, origin_id dolu) → asıl POS satışı (pos_sales kind 'sale') → onun işlem başlığı → asıl tahsilat satırı
  // (account_entries: cari tahsilatı ya da fatura peşini; plan_entries: taksit kartı tahsilatı — `plan-entry:` önekli). Kaynaksız (Eski Satış) iade ve belgeli iade (iade faturası, stok iadesi —
  // mal iadesi) eşleşmez: ayrı kalem / belgenin kendi kuralı (bugünkü gibi). Sorgu POS İadesi kayıtlarından sürülür (birincil anahtarlarla; ders 47 — öğe başına okuma yok); POS tabloları
  // yoksa (göç öncesi veri) boş. Dönüş: Map(iade satırı → asıl satır).
  function posRefundsOf(accountId = null) {
    const out = new Map();
    try {
      if (!store.get("SELECT 1 AS found FROM pos_sales WHERE kind = 'refund' AND status = 'active' AND origin_id <> '' LIMIT 1")) return out;
      const rows = store.all(
        `SELECT r.id AS refundId, oe.src_table AS tbl, oe.src_id AS src
           FROM pos_sales rs
           JOIN fin_events re ON re.id = rs.event_id AND re.src_table = 'account_entries'
           JOIN account_entries r ON r.id = re.src_id
           JOIN pos_sales os ON os.id = rs.origin_id AND os.kind = 'sale' AND os.status = 'active'
           JOIN fin_events oe ON oe.id = os.event_id
          WHERE rs.kind = 'refund' AND rs.status = 'active' AND rs.origin_id <> '' AND r.kind = 'out' AND r.method = 'card' AND r.source = ''
            AND COALESCE(r.invoice_id, '') = '' AND COALESCE(r.refund_of, '') = ''${accountId ? " AND r.account_id = ?" : ""}`,
        ...(accountId ? [accountId] : []),
      );
      for (const row of rows) {
        if (row.tbl === "account_entries" && row.src) out.set(row.refundId, row.src);
        else if (row.tbl === "plan_entries" && row.src) out.set(row.refundId, `plan-entry:${row.src}`);
      }
    } catch {
      return new Map(); // POS / işlem tabloları yok (göç öncesi veri)
    }
    return out;
  }
  // Ç5-B tur 2a (O-1, karar (3) — "kilitten sonraki bağ"): bağın KURULDUĞU an. Bağ (Kapatılacak Fatura, "Hangi Taksite") kaydın düzeltilmesiyle kurulduysa / değiştiyse an,
  // bağı değiştiren son düzeltmenin denetim izindeki anıdır (account.entry.updated: önceki ↔ yeni invoiceId; plan.entry.updated: önceki ↔ yeni itemId); değişmediyse kaydın
  // oluşturulma anı (bugünkü kural). Önceden kilit yalnız oluşturulma anına göre okunuyordu: kilitten ÖNCE yazılmış, kilitten SONRA düzeltmeyle kilitli dönemdeki faturaya bağlanan
  // tahsilat kilidi aşıyor, kilitli dönemde bağsız kapanmış faturanın kapatanı serbest kalıp başka kalemi kapatıyordu (dar kontrol DK-C5B O-1; yeni kayıtla kurulan aynı bağ
  // doğruydu). Tutar / tarih düzeltmesi bağın anını değiştirmez (bağ aynı). Kilit izi yoksa okunmaz. Dönüş: satır kimliği (defterdeki) → an.
  function linkTimesOf(accountId = null) {
    const out = new Map();
    const rows = (type, entityIn, previousKey, nextKey, prefix) => {
      try {
        for (const row of store.all(
          `SELECT entity_id AS id, MAX(created_at) AS at FROM audit_events WHERE type = ? AND entity_id IN (${entityIn})
             AND COALESCE(json_extract(payload_json, '$.previous.${previousKey}'), '') <> COALESCE(json_extract(payload_json, '$.${nextKey}'), '') GROUP BY entity_id`,
          type, ...(accountId ? [accountId] : []),
        )) if (row.id && row.at) out.set(`${prefix}${row.id}`, row.at);
      } catch {
        // denetim izi okunamadı (göç öncesi veri): oluşturulma anı
      }
    };
    rows("account.entry.updated", `SELECT id FROM account_entries WHERE invoice_id <> ''${accountId ? " AND account_id = ?" : ""}`, "invoiceId", "invoiceId", "");
    rows("plan.entry.updated", `SELECT e.id FROM plan_entries e JOIN plans p ON p.id = e.plan_id WHERE COALESCE(e.item_id, '') <> ''${accountId ? " AND p.account_id = ?" : ""}`, "itemId", "itemId", "plan-entry:");
    return out;
  }
  // Ç5-B tur 2b-1 (DK-C5BT2A ORTA-1; karar (3), O-1'in kardeşi): çek / senedin "Kapatılacak Fatura" bağı ilk olaydadır (cheque_events receive / issue .invoice_id) ve
  // evrak düzeltmesiyle kurulur / değişir / kalkar (cheque.updated izinde `invoiceId` yalnız bağ değişince yazılır — routes/cheques.mjs). Bağın anı = bağı değiştiren son
  // düzeltmenin anı, yoksa ilk olayın kaydı. KESİN an: tutar / cari / tarih düzeltmesi olayın cari satırlarını YENİDEN yazar (yeni satır kimliği, yeni kayıt anı) ama bağ aynıdır
  // — cari tahsilatının "tutar / tarih düzeltmesi bağın anını değiştirmez" kuralıyla aynı (önceden yeni satırın anı bağın anı sayılıyordu). Önceden bu iz hiç okunmuyordu:
  // kilitten SONRA düzeltmeyle kurulan çek bağı kilidi aşıyordu (gecikmiş 0 → 300; aynı bağ yeni evrakla 0). Dönüş: satır kimliği (defterdeki) → an.
  // Ç5-B kapanış düzeltmesi (hız; Borç Yaz — kabul koşulu iş listesi D "… S132"): TEK cari sorgusu carinin KENDİ evrak satırlarından sürülür. Önceden bütün ilk olaylar
  // (alınan / verilen evrak) taranıp cariye süzülüyordu — kilit açıkken her yazımda (100 bin satırlık veride ~16 ms). Kuyruk bu haritaya yalnız carinin defter satırlarını
  // sorar; evrakın cari satırı her zaman evrakın kimliğini taşır (routes/cheques.mjs applyEffects: source 'cheque', source_id = evrak) — o satırı yazan olay o evrakındır.
  // Bu yüzden carinin evrak satırı olan evrakların olayları yeter: carinin defter satırları için harita öncekiyle AYNI (eşdeğerlik: test/takvim-govde-250.test.mjs — eski
  // sorgu hakem; 100 bin satırlık veride 1.484 cari, 102.295 defter satırı, fark 0). Cari süzgeci aynen durur. Bütün cariler yolu (tek tarama) değişmedi.
  const MOMENT_COLUMNS = `SELECT ev.effects_json AS effects, ev.created_at AS created,
           (SELECT MAX(a.created_at) FROM audit_events a WHERE a.entity_id = ev.cheque_id AND a.type = 'cheque.updated' AND json_extract(a.payload_json, '$.invoiceId') IS NOT NULL) AS changed`;
  const MOMENTS_ALL_SQL = `${MOMENT_COLUMNS}
         FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id
         WHERE ev.kind IN ('receive', 'issue') AND ev.invoice_id <> ''`;
  const MOMENTS_ONE_SQL = `${MOMENT_COLUMNS}
         FROM (SELECT DISTINCT source_id AS id FROM account_entries WHERE account_id = ?1 AND +source = 'cheque') own
           CROSS JOIN cheque_events ev ON ev.cheque_id = own.id
           CROSS JOIN cheques c ON c.id = ev.cheque_id
         WHERE +ev.kind IN ('receive', 'issue') AND ev.invoice_id <> '' AND (c.account_id = ?1 OR c.endorse_account_id = ?1 OR ev.account_id = ?1)`;
  function chequeLinkMoments(accountId = null) {
    const out = new Map();
    try {
      for (const row of accountId ? store.all(MOMENTS_ONE_SQL, accountId) : store.all(MOMENTS_ALL_SQL)) {
        const at = String(row.changed || "") > String(row.created || "") ? String(row.changed) : String(row.created || "");
        if (!at) continue;
        const effects = parseJson(row.effects, []);
        for (const effect of Array.isArray(effects) ? effects : []) if (effect?.table === "account_entries" && effect.id) out.set(effect.id, at);
      }
    } catch {
      // denetim izi / çek tabloları okunamadı (göç öncesi veri): satırın kayıt anı
    }
    return out;
  }
  // BM-6: devrin ödeme rolündeki açık kalemi (borç / alacak satırı olarak yazılı) kuyruk girdisinde ÖDEME satırıdır — borç tarafında Ödeme (çıkış), alacak tarafında Tahsilat (giriş);
  // lib/invoice-settle.mjs classifyLine onu bağsız ödeme sayar (devirsiz dosyada K'de netleşmemiş ödeme neyse o). Ödemenin günü ASIL tarihi (satırın Vade Tarihi — plan.mjs açık kalem
  // 'vade': ödemede asıl belge günü): devirsiz dosyada artan ödeme o günden gecikmiş sayılır (Vade Takip, gecikme günü). İşaretli satır yoksa girdinin satır dizisi AYNEN (aynı nesne).
  const devirPaymentLines = (lines, ids, dueDates, doubtfulDays) => {
    const payments = ids?.size ? ids : null;
    const doubtful = doubtfulDays?.size ? doubtfulDays : null;
    if ((!payments && !doubtful) || !Array.isArray(lines) || !lines.some(line => payments?.has(line.id) || doubtful?.has(line.id))) return lines;
    return lines.map(line => {
      if (payments?.has(line.id)) return { ...line, kind: Number(line.debit) > 0 ? "out" : "in", date: dueDates?.get(line.id) || line.date };
      // İş 5: devrin şüpheli açılış satırı kaydın gününde doğmuş (devirDoubtfulOf).
      if (doubtful?.has(line.id)) return { ...line, date: doubtful.get(line.id) || line.date };
      return line;
    });
  };
  // 2.5.5 (S-KD3-3 = a): geçmişi gereken caride girdi hiç devredilmemiş dosyanınkidir (mergeHistory); öbürlerinde kartların K'deki taksit kapanışları eklenir (withDevir okur), geçmişi olmayan dosyada AYNEN.
  const withExtras = (input, extras, accountId) => withStockCuts(baseExtras(input, extras, accountId));
  // 2.5.7 (S-256-10 = A): stoktan iadenin (açık hesaba) Mevcut Borç kartından düştüğü tutar — iadenin izinden (routes/stock.mjs trimReturn 'stock.return.cuts'; son kayıt geçerli). Kuyruk kartın
  // gösterilen paylarını bununla adlandırır (lib/obligation-queue.mjs coverShares): iade kartı küçülttüyse aynı tutar ayrıca İade ile Kapanan'da sayılmaz. Yalnız kartı ve stok iadesi olan caride okunur.
  function withStockCuts(plain) {
    const input = withDiscounts(plain);
    if (!input.lines?.some(line => line.origin === "plan" && line.covers)) return input;
    const moves = input.lines.filter(line => line.origin === "stock" && line.stockReason === "return" && line.sourceId).map(line => String(line.sourceId));
    if (!moves.length) return input;
    const cuts = new Map();
    for (const row of store.all("SELECT a.entity_id AS id, a.payload_json AS payload FROM json_each(?) j CROSS JOIN audit_events a ON a.entity_id = j.value WHERE a.type = 'stock.return.cuts' ORDER BY a.rowid", JSON.stringify(moves))) cuts.set(row.id, parseJson(row.payload, {})?.cuts || {});
    return cuts.size ? { ...input, stockCuts: cuts } : input;
  }
  // S-258-7 = A: taksit kartında yapılan indirim (Alacak Yaz satırı) hangi karttan, hangi taksitlerden düşecek — satırın izinden (routes/accounts.mjs 'account.discount.spread'; son kayıt geçerli).
  function withDiscounts(input) {
    if (!input.lines?.some(line => line.origin === "plan")) return input;
    const credits = input.lines.filter(line => line.origin === "account" && line.kind === "credit").map(line => String(line.id));
    if (!credits.length) return input;
    const discounts = new Map();
    for (const row of store.all("SELECT a.entity_id AS id, a.payload_json AS payload FROM json_each(?) j CROSS JOIN audit_events a ON a.entity_id = j.value WHERE a.type = 'account.discount.spread' ORDER BY a.rowid", JSON.stringify(credits))) {
      const { planId = "", items = {} } = parseJson(row.payload, {}) || {};
      discounts.set(row.id, { planId, items });
    }
    return discounts.size ? { ...input, discounts } : input;
  }
  const baseExtras = (input, extras, accountId) => {
    const history = !extras.needs?.needed.has(accountId) ? null : extras.tolerant ? (extras.histories ||= readHistories(store, extras.needs.needed)).get(accountId) : readHistory(store, accountId);
    if (history) {
      const { schedules, dueDates, promises, linkTimes, linkMoments, lockNow, posRefunds, needs } = extras;
      extras.devirLockAt ||= lockResolver({ devir: true });
      return mergeHistory({ ...input, schedules, dueDates, promises, doubtfulRecords: extras.doubtful.get(accountId) || [], lockAt: extras.devirLockAt, linkTimes, linkMoments, lockNow, posRefunds }, history, needs);
    }
    const plain = plainExtras(input, extras, accountId);
    return extras.needs?.closures.size ? { ...plain, devirClosures: extras.needs.closures } : plain;
  };
  const plainExtras = (input, extras, accountId) => ({ ...input, lines: devirPaymentLines(input.lines, extras.devirPayments, extras.dueDates, extras.devirDoubtful), schedules: extras.schedules, dueDates: extras.dueDates, promises: extras.promises, doubtfulRecords: extras.doubtful.get(accountId) || [], lockAt: extras.lockAt, linkTimes: extras.linkTimes, linkMoments: extras.linkMoments, lockNow: extras.lockNow, posRefunds: extras.posRefunds, archiveReturns: extras.archiveReturns || null });
  // Bir carinin kapama girdisi (tek carili yol): carinin defteri + faturaları + bağlar (paymentStates ve entryStates aynı kuralla).
  // withDue (2.5.0 İzleyen tur 2, §20.2): kapama defterinin kapsam seçimi (lib/cover-scope.mjs) elle borcun Vade Tarihi'ni de okur — kuyruk girdisi dueDates'i ekten (withExtras) alır;
  // kapama defteri tek başına kurulurken (routes/invoices.mjs settledFor) carinin vadeli elle satırları burada okunur (obligationExtras'ın tek cari sorgusunun vade kısmı).
  // lib/as-of.mjs: geçmişteki bir anın defterinde yalnız satırı (ya da taksit kartı) o defterde olan faturalar vardır.
  function shownIn(ledger) {
    if (!viewingPast(store)) return () => true;
    const refs = new Set(ledger.flatMap(line => [line.sourceId, line.planId]).filter(Boolean));
    return invoice => refs.has(invoice.id) || refs.has(invoice.planId);
  }
  function accountSettleInput(accountId, ledger, day, { withDue = false } = {}) {
    // Bu carinin bütün faturaları (listede olmayanlar da kapamada yer tutar).
    const all = store.all(`SELECT id, kind, status, try_payable AS payable, original_id AS originalId, due_date AS dueDate, plan_id AS planId, COALESCE(NULLIF(issued_at, ''), created_at) AS issuedAt, ${COVER_CUTS} FROM invoices WHERE account_id = ?`, accountId).filter(shownIn(ledger));
    const links = new Map();
    // 2.5.0 TEK ADAY HIZ (t3hiz): `+source` (yukarıdaki datedSql notu — idx_account_entries_source bütün fatura peşinlerini dolaşıyordu, ~40 ms); küme aynı, sıra eski planınki.
    for (const entry of store.all("SELECT id, source_id AS invoiceId FROM account_entries WHERE account_id = ? AND +source = 'invoice' AND kind IN ('in', 'out') ORDER BY source_id, rowid", accountId)) links.set(entry.id, entry.invoiceId);
    // v2.0.17: cari kartından "Kapatılacak Fatura" seçilerek girilen tahsilat/ödeme.
    // v2.0.23: taksitli faturaya kurulmuş bağ (eski veri) yok sayılır (toplu yolla aynı kural).
    const planned = new Set(all.filter(item => item.planId).map(item => item.id));
    for (const entry of store.all("SELECT id, invoice_id AS invoiceId FROM account_entries WHERE account_id = ? AND source IN ('', 'bank') AND invoice_id <> ''", accountId)) if (!planned.has(entry.invoiceId)) links.set(entry.id, entry.invoiceId);
    // Çek/senet satırlarının olay türü (karşılıksız → yükümlülük yeniden açılır) ve faturaya bağı.
    const chequeEvents = new Map();
    const reversals = new Map();
    // Bağlı fatura başka carinin olsa (bozuk veri) kapamada zaten yer almaz (yalnız bu carinin faturaları); taksitli olanlar bu carinin kümesinde.
    // 2.5.0 TEK ADAY HIZ (t3hiz): üç kolun VEYA'sı her olay satırında evrakı arayan tam taramaydı (~17 ms); kollar ayrı (evrakın carisi idx_cheques_account'tan) ve birleşimi — olay kümesi
    // ve sırası (rowid) AYNI (evrak kimliği tekil: her olay en çok bir evrakla eşleşir).
    chequeLinks(store.all(`SELECT ev.cheque_id AS chequeId, ev.kind, ev.invoice_id AS invoiceId, ev.effects_json AS effects, c.invoice_id AS own FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id
      WHERE ev.rowid IN (SELECT x.rowid FROM cheques y CROSS JOIN cheque_events x ON x.cheque_id = y.id WHERE y.account_id = ?1
        UNION SELECT x.rowid FROM cheques y CROSS JOIN cheque_events x ON x.cheque_id = y.id WHERE y.endorse_account_id = ?1
        UNION SELECT rowid FROM cheque_events WHERE account_id = ?1) ORDER BY ev.rowid`, accountId), planned, links, chequeEvents, reversals);
    const offsets = store.all("SELECT id, invoice_id AS invoiceId, counter_type AS counterType, counter_id AS counterId, amount, date, note, created_at AS createdAt FROM invoice_offsets WHERE account_id = ? ORDER BY date, created_at", accountId).filter(offset => writtenBy(store, offset.createdAt)).map(offset => ({ ...offset, label: offsetLabel(offset) }));
    const plansById = new Map();
    for (const invoice of all.filter(item => item.planId)) {
      const plan = store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", invoice.planId);
      const schedule = store.all(`SELECT ${keptDueSql("p", "i.due_date")} AS dueDate, i.amount FROM plan_items i LEFT JOIN plans p ON p.id = i.plan_id WHERE i.plan_id = ? ORDER BY i.due_date`, invoice.planId);
      plansById.set(invoice.id, { planTotal: Number(plan?.total) || 0, schedule });
    }
    const dueDates = withDue ? new Map(store.all("SELECT id, due_date AS dueDate FROM account_entries WHERE account_id = ? AND +source = '' AND kind IN ('debt', 'credit') AND due_date <> ''", accountId).map(row => [row.id, row.dueDate])) : null;
    return { lines: withoutExpensePairs(ledger), invoices: all.map(item => ({ ...item, ...(plansById.get(item.id) || {}) })), links, chequeEvents, reversals, offsets, ...writeOffMap(ledger.some(line => line.origin === "doubtful") ? writeOffDebts(accountId) : []), today: day, ...(dueDates ? { dueDates } : {}) };
  }
  // 2.5.0 Ç5-A tur 3b (§18.11 (4)): carinin SATIRLARI da modülün kendisinden (lib/account-lines.mjs — routes/accounts.mjs allLedgers'ın satır kuralı, routes/plans.mjs'in kart haritası;
  // servis ağacı yok). Taşıma değil: yalnız taşınan parçaları bağlar. Eski "satırlar parametreyle" yolları (accountSettleInput / batchSettleInput) AYNEN kalır.
  // Örnek gerekince (ilk çağrıda) kurulur; bellekleri (iade kesimi, satış kaynağı) bu modül örneğinin ömründedir.
  let accountLines = null;
  const linesOwn = () => (accountLines ||= createAccountLines({ store }));
  // Silinmemiş carilerin (ids verilirse yalnız onların) defter satırları: Map(cari → satırlar); plans: kart haritası (ledgerPlansByAccount) — çok carili çağıran BİR kez verir.
  function ledgerLines({ ids = null, plans = null } = {}) {
    const own = linesOwn();
    const list = Array.isArray(ids) ? JSON.stringify(ids.map(String)) : "";
    const scope = list ? "SELECT value FROM json_each(?)" : "";
    const args = list ? [list] : [];
    const rows = store.all(`SELECT id FROM accounts WHERE deleted_at IS NULL${scope ? ` AND id IN (${scope})` : ""} ORDER BY name COLLATE NOCASE`, ...args);
    const entries = own.entriesByAccount(scope, args);
    return own.ledgerLinesOf(rows, entries, plans || own.ledgerPlansByAccount());
  }
  // Tek carinin kuyruk girdisi (routes/invoices.mjs obligationsFor'un girdisi); ledger verilmezse satırlar ledgerLines'tan (silinmiş / olmayan cari: satırsız).
  function accountInput(accountId, day, ledger = null, { history = "needed" } = {}) {
    return withExtras(accountSettleInput(accountId, ledger || ledgerLines({ ids: [accountId] }).get(accountId) || [], day), obligationExtras(accountId, null, { history }), accountId);
  }
  // Bütün (ya da ids) carilerin kuyruk girdileri: Map(cari → girdi) — routes/invoices.mjs allSettled'in kurgusu (settleTables + batchSettleInput + obligationExtras()).
  function batchInputs(day, { ledgers = null, ids = null, history = "needed" } = {}) {
    const map = ledgers || ledgerLines({ ids });
    const tables = settleTables();
    const extras = obligationExtras(null, null, { history });
    // Az cari istenince yalnız onların geçmişi okunur (işlem içinde bellek yok: her çağrı bütün geçmişleri yeniden ayrıştırırdı).
    if (extras.needs?.needed.size) extras.histories = readHistories(store, [...map.keys()].filter(id => extras.needs.needed.has(id)));
    const out = new Map();
    for (const [accountId, lines] of map) out.set(accountId, withExtras(batchSettleInput(accountId, lines, tables, day), extras, accountId));
    return out;
  }
  return { offsetLabel, chequeLinks, settleTables, batchSettleInput, settleKey, lockResolver, doubtfulRecordsOf, obligationExtras, linkTimesOf, chequeLinkMoments, withExtras, withStockCuts, withCoverDebts, accountSettleInput, ledgerLines, accountInput, batchInputs };
}
