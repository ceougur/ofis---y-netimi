// Çek / Senet (v2.0.7): alınan (müşteriden, portföy) ve verilen (kendi çekimiz/senedimiz) evrak. Cari ve taksit
// defterlerine bağlıdır; Kasa'ya yalnız tahsil ve ödeme olaylarında düşer. Kural motoru server/lib/cheques.mjs içinde
// (saf, testli); burada doğrulama, yetki ve işlem bütünlüğü vardır.
//
// Bütünlük (ACID): her yazma tek store.tx (BEGIN IMMEDIATE … COMMIT) bloğudur. Olay satırı (cheque_events), durumu
// değişen çek ve olayın defter etkileri (cari hareketi, taksit tahsilatı) birlikte yazılır; biri başarısız olursa hepsi
// geri alınır. Etkiler effects_json'da tutulur; "Geri al" bunları birebir tersine çevirir (silinen satır aynı kimlikle
// geri eklenir). İki kişi aynı çeki aynı anda işlerse ikincisi "bu arada değişti" (409) alır (beklenen durum denetimi).
import { assertNotDevirRow, devirRunOf } from "../lib/devir/kurallar.mjs";
// 2.5.2 D4a tur 2: devir tabanının ertesi günü (YYYY-MM-DD; UTC takvim aritmetiği).
const nextDayOfBase = iso => new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
import { methodInput } from "../lib/pay-method.mjs";
import { randomUUID } from "node:crypto";
import { ACTIONS, DIRECTIONS, EVENT_LABELS, INSTRUMENTS, STATUSES, dueState, initialEvent, initialStatus, mapChequeHeaders, parseDirection, parseInstrument, parseStatus, plannedEffects, portfolioSummary, transition } from "../lib/cheques.mjs";
import { HttpError, limited, ok, readJson, sendBuffer, text } from "../lib/http.mjs";
import { findHeaderRow, inferRolesByValues, sanitizeCell, validateRows } from "../lib/import-gate.mjs";
import { matrixText, parseAmount, roundMoney } from "../lib/money.mjs";
import { bankForm } from "../lib/bank/module-ref.mjs";
import { BANK_ACTIONS, collectionsFingerprint, createChequeCollections } from "../lib/bank/collections.mjs";
import { canUser, seesPlans } from "../lib/permissions.mjs";
import { dayText, isoDay, parseDay } from "../lib/plans.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { tablePdf, tl } from "../lib/report-pdf.mjs";
import { buildXlsx } from "../lib/xlsx-write.mjs";
import { systemClock } from "../lib/clock.mjs";
import { IMPORT_SCOPES, createImportRequests } from "../lib/import-request.mjs";
import { recordingHidden } from "../lib/cash-opening.mjs";
import { archiveYearsOf } from "../lib/devir/archive-invoices.mjs";
import { archivedInvoiceOf, devirBondReason } from "../lib/devir/open-items.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = value => {
  if (!DATE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
};
const MAX_IMPORT = 100_000;
const PDF_ROWS = 20_000;
/** Excel / Sheets "carilere dokunmadan" yüklenen evrakın ilk olay notu (v2.0.13'ten beri aynı metin; göç 49 eski veride işareti bundan doldurur — lib/migrations.mjs). */
export const OPENING_PORTFOLIO_NOTE = "Açılış portföyü (Excel/Sheets)";
const collator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });
// Geri çevrilebilir etkilerin yazılabileceği tablolar (effects_json'dan gelen ad SQL'e yalnız bu listeden girer).
const EFFECT_TABLES = new Set(["account_entries", "plan_entries"]);

export function registerChequeRoutes(router, { store, bank, auth, audit, events, period = null, cash = null, accounts = () => null, plans = () => null, returnRecut = () => null, bankModule = () => null, now: clock = systemClock, companies = null, companyId = "" }) {
  // İş saati (v2.1.0): context.now (config.now).
  const now = () => clock().toISOString();
  const today = () => isoDay(clock());
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const office = () => store.setting("office.name", "");
  // 2.4.5 madde 6c: rapor / ekstre PDF başlığı Tabela Adı ayarından (boşsa bugünkü unvan); makbuz ve belge unvanı değişmez.
  const header = createReportHeader({ store });
  const publish = (user, detail) => events?.publish("workspace.changed", { actorId: user.id, actorName: user.display_name, ...detail }, { except: user.id });
  const changed = (user, { chequeId = "", accountIds = [], planIds = [], cash = false } = {}) => {
    publish(user, { kind: "cheques", chequeId });
    for (const accountId of new Set(accountIds.filter(Boolean))) publish(user, { kind: "accounts", accountId });
    for (const planId of new Set(planIds.filter(Boolean))) publish(user, { kind: "plans", planId });
    if (cash) publish(user, { kind: "cash" });
  };
  const amountOf = value => {
    const amount = parseAmount(value);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) throw new HttpError(400, "Tutar sıfırdan büyük geçerli bir sayı olmalı.");
    return roundMoney(amount);
  };
  const dateOf = (value, label, fallback = "") => {
    const date = text(value) || fallback;
    if (!validDate(date)) throw new HttpError(400, `${label} için geçerli bir tarih seçin.`);
    return date;
  };
  const kindName = cheque => INSTRUMENTS[cheque.instrument] || "Çek";
  // v2.2.0 (plan §3.14): Bankaya Tahsile Ver / Bankadan Geri Al — kayıt ve iz lib/bank/collections.mjs'te; evrakın durumu "portföyde" kalır,
  // kartta ve listede sanal durum "Bankada Tahsilde · <banka> · <gün>".
  const collections = createChequeCollections({ store, bank, period, now: clock });
  const title = cheque => `${kindName(cheque)}${cheque.serialNo ? ` No ${cheque.serialNo}` : ""}`;

  // ---------- Okuma ----------
  const CHEQUE_SQL = `SELECT c.id, c.direction, c.instrument, c.serial_no AS serialNo, c.bank, c.drawer, c.account_id AS accountId, c.plan_id AS planId, c.amount,
      c.issue_date AS issueDate, c.due_date AS dueDate, c.status, c.status_date AS statusDate, c.endorse_account_id AS endorseAccountId, c.note,
      c.invoice_id AS invoiceId, COALESCE((SELECT i.number FROM invoices i WHERE i.id = c.invoice_id), '') AS invoiceNumber,
      c.bank_account_id AS bankAccountId, COALESCE((SELECT ba.bank_name || ' · ' || ba.name FROM bank_accounts ba WHERE ba.id = c.bank_account_id AND c.bank_account_id <> ''), '') AS bankAccountLabel,
      c.created_by AS createdBy, c.created_at AS createdAt, c.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName,
      COALESCE(a.name, '') AS accountName, COALESCE(a.ref_no, '') AS accountRef, COALESCE(a.phone, '') AS accountPhone, COALESCE(e.name, '') AS endorseAccountName, COALESCE(p.name, '') AS planName
    FROM cheques c LEFT JOIN users u ON u.id = c.created_by LEFT JOIN accounts a ON a.id = c.account_id AND a.deleted_at IS NULL
      LEFT JOIN accounts e ON e.id = c.endorse_account_id AND e.deleted_at IS NULL LEFT JOIN plans p ON p.id = c.plan_id AND p.deleted_at IS NULL`;
  const party = cheque => cheque.accountName || cheque.drawer || "—";
  // 2.5.2 D4c TUR 2 (D (2); d5-rapor §11-2): devrin yeni yıla taşıdığı tahsil kaydının arşiv künyesi (archive_refs — devir 6b; yıl + arşivdeki tahsil fişinin numarası ve günü). Devirsiz dosyada
  // tablo boş ya da yok → null (yanıt değişmez). Yalnız tahsildeki evrakta.
  // Liste (her evrak) satır başına okumaz (ders 47): künyeler listenin başında TEK sorguyla haritaya alınır (refs); tek evrak okumasında dizinli tek satır.
  let refsTable = null;
  const hasRefs = () => (refsTable ??= Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'archive_refs'")));
  const refShape = ref => ({ yil: ref.year, label: `Arşiv ${ref.year}`, fisNo: ref.no || "", tarih: ref.tarih || "" });
  const archiveRefMap = () => {
    const map = new Map();
    if (!hasRefs()) return map;
    for (const ref of store.all("SELECT src_id AS id, year, doc_no AS no, doc_date AS tarih FROM archive_refs WHERE src_table = 'cheque_collections' AND field = 'given_date' ORDER BY created_at, rowid")) map.set(ref.id, refShape(ref));
    return map;
  };
  const archiveRefOf = (collectionId, refs = null) => {
    if (!collectionId) return null;
    if (refs) return refs.get(collectionId) || null;
    if (!hasRefs()) return null;
    const ref = store.get("SELECT year, doc_no AS no, doc_date AS tarih FROM archive_refs WHERE src_table = 'cheque_collections' AND src_id = ? AND field = 'given_date' ORDER BY created_at DESC, rowid DESC LIMIT 1", collectionId);
    return ref ? refShape(ref) : null;
  };
  const archiveFieldOf = (id, refs = null) => {
    const archive = archiveRefOf(id, refs);
    return archive ? { archive } : {};
  };
  // pending: tahsil kaydı (bekleyen; liste tek sorguda verir) — verilmezse evrak portföydeyse kendi kaydı okunur.
  const shapeRow = (row, day = today(), pending = undefined, refs = null) => {
    const due = dueState(row.dueDate, day);
    const open = STATUSES[row.status]?.open;
    const collection = pending !== undefined ? pending || null : row.direction === "in" && row.status === "portfolio" ? collections.pendingOf(row.id) : null;
    return {
      ...row,
      party: party(row),
      directionLabel: DIRECTIONS[row.direction],
      instrumentLabel: INSTRUMENTS[row.instrument],
      statusLabel: collection ? collection.label : STATUSES[row.status]?.label || row.status,
      open: Boolean(open),
      days: due.days,
      dueStateKey: open ? due.state : "closed",
      deposited: Boolean(collection),
      collection: collection ? { id: collection.id, bankAccountId: collection.bankAccountId, bankName: collection.bankName, accountName: collection.accountName, bankLabel: collection.bankLabel, givenDate: collection.shownDate || collection.givenDate, eventNo: collection.eventNo, label: collection.label, ...archiveFieldOf(collection.id, refs) } : null,
    };
  };
  // 2.5.2 D4a TUR 5 (İş 3; BM-D4A4-1 (1)): yeni yıl dosyasında faturayla kaydedilen evrağın faturası devredilmiş yılda (arşivde) — bağ devir kalemine yönelir ya da '' olur, künyesi arşiv
  // başvurusunda (archive_refs; lib/devir/apply.mjs 9b). Evrağın "faturaya bağlı" kilidi AYNEN sürer; ekran metni "Arşiv <yıl> · Fatura No …"; kilidin nedeni açık Türkçe cümle. Faturası bu
  // dosyada olan (numarası okunan) evrakta okunmaz — devirsiz dosyada yanıt ÖNCEKİYLE AYNI.
  const invoiceArchiveOf = cheque => {
    if (cheque.invoiceNumber) return null;
    const ref = store.get("SELECT year, doc_no AS no, doc_date AS date FROM archive_refs WHERE src_table = 'cheques' AND src_id = ? AND field = 'invoice_id' ORDER BY created_at DESC LIMIT 1", cheque.id);
    return ref ? { year: String(ref.year || ""), no: String(ref.no || ""), date: String(ref.date || ""), label: `Arşiv ${ref.year}${ref.no ? ` · Fatura No ${ref.no}` : " · Fatura"}` } : null;
  };
  const archiveLockText = (archive, what) => `Bu evrak ${archive.label} ile kaydedildi; fatura devredilmiş yılda (arşivde) olduğu için ${what}. Düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı.`;
  const chequeRow = id => {
    const row = store.get(`${CHEQUE_SQL} WHERE c.id = ? AND c.deleted_at IS NULL`, limited(id, 120, "Çek"));
    if (!row) throw new HttpError(404, "Çek/senet bulunamadı. Silinmiş olabilir.");
    return row;
  };
  const eventsOf = chequeId =>
    store.all(
      `SELECT ev.id, ev.kind, ev.date, ev.amount, ev.account_id AS accountId, COALESCE(a.name, '') AS accountName, ev.from_status AS fromStatus, ev.to_status AS toStatus, ev.note, ev.invoice_id AS invoiceId, ev.method, ev.fin_ref AS finRef,
              ev.effects_json AS effectsJson, ev.created_by AS createdBy, ev.created_at AS createdAt, COALESCE(u.display_name, '') AS actorName
       FROM cheque_events ev LEFT JOIN users u ON u.id = ev.created_by LEFT JOIN accounts a ON a.id = ev.account_id WHERE ev.cheque_id = ? ORDER BY ev.created_at, ev.rowid`,
      chequeId,
    );
  const effectsOf = event => {
    try {
      const value = JSON.parse(event?.effectsJson || event?.effects_json || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  };
  // planId kalır: kartı görmeyen de evrakı düzeltir, bağ kopmaz.
  const forViewer = (row, user) => (seesPlans(user) ? row : { ...row, planName: "" });
  function detail(id, user) {
    const cheque = shapeRow(forViewer(chequeRow(id), user));
    const history = eventsOf(cheque.id);
    const manage = canUser(user, "cheques.manage");
    // Tahsildeki evrak ciro edilmez (plan §3.14); Tahsil Edildi ve Karşılıksız kalır. Bankaya Tahsile Ver / Bankadan Geri Al ayrı listede
    // (bankActions): mevcut işlem düğmeleri değişmez, arayüz bu eylemleri kendi formuyla (hesap seçici) sunar.
    const actions = manage ? Object.entries(ACTIONS).filter(([key, rule]) => rule.from.includes(cheque.status) && !(cheque.deposited && key === "endorse")).map(([key, rule]) => ({ key, label: rule.label })) : [];
    const depositable = manage && !cheque.deposited && cheque.direction === "in" && cheque.status === "portfolio";
    const bankActions = !manage ? [] : cheque.deposited ? [{ key: "bank-withdraw", label: BANK_ACTIONS["bank-withdraw"] }] : depositable ? [{ key: "bank-deposit", label: BANK_ACTIONS["bank-deposit"] }] : [];
    const last = history.at(-1);
    // 2.4.4 UX18: evrakın kapattığı fatura (Kapatılacak Fatura bağı; faturayla kaydedilen evrakta invoiceId alanı ayrıca).
    const bondId = bondOf(cheque, history[0]);
    const bondRow = bondId ? store.get("SELECT id, number, kind, status FROM invoices WHERE id = ?", bondId) : null;
    const lock = period?.lockedUntil?.() || "";
    // 2.5.2 D4a tur 2: devredilmiş yıldaki (≤ devir tabanı) evrakın ana alanları da düzenlenemez (sunucu PUT'u period.assertOpen ile zaten reddeder; form bunu önceden gösterir).
    const devirBase = period?.devirBase?.() || "";
    const coreLocked = Boolean(lock && cheque.issueDate && cheque.issueDate <= lock) || Boolean(devirBase && cheque.issueDate && cheque.issueDate <= devirBase);
    const invoiceArchive = invoiceArchiveOf(cheque);
    const invoiceLinked = Boolean(cheque.invoiceId || invoiceArchive);
    const canEditCore = manage && history.length === 1 && !invoiceLinked && !coreLocked && !cheque.deposited;
    // v2.0.26 (2. gözden geçirme İ3): formun giriş metni ve kartın kilit notu sunucuda, sunucunun gerçek kuralıyla (PUT/DELETE/undo)
    // aynı sırada seçilir: faturadan gelen → faturanın Düzenle'si; işlem görmüş → önce son işlemi geri al (son işlem ya da evrak kilitli
    // dönemdeyse bunun için önce kilit açılmalı); yalnız ilk olaylı ve kilitli → kilit. Önceden istemci kilit metnini öne alıyordu:
    // kilitli dönemde tahsil edilmiş çekte "kilidi açın" deniyor, kilit açılınca "önce son işlemi geri alın" 409'u geliyordu.
    const received = cheque.direction === "in" ? "alındı" : "verildi";
    const undoLocked = Boolean(lock && history.length > 1 && last.date <= lock);
    let coreNote = "";
    const depositNote = cheque.deposited ? `Bu evrak ${cheque.collection.bankLabel} hesabında tahsilde (${dayText(cheque.collection.givenDate)}); tutar, cari, tarih ve vade değiştirilemez, ciro edilemez, silinemez. Yalnız no, banka ve açıklama düzeltilir; önce Bankadan Geri Al'ın.` : "";
    if (manage && !canEditCore) {
      if (cheque.deposited) coreNote = depositNote;
      else if (invoiceArchive) coreNote = archiveLockText(invoiceArchive, "yalnız vade, no, banka ve açıklama değiştirilebilir; tutar, cari ve tarih faturadan gelir, evrak silinemez");
      else if (cheque.invoiceId) coreNote = `Bu evrak ${cheque.invoiceNumber || "bir fatura"} ile kaydedildi; yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih faturadan gelir; değiştirmek için faturayı açıp Düzenle'yi kullanın.`;
      else if (history.length > 1)
        coreNote = `İşlem görmüş evrakta yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih için önce son işlemi geri alın.${
          undoLocked ? ` Son işlem (${EVENT_LABELS[last.kind] || last.kind}, ${dayText(last.date)}) kapatılmış (kilitli) dönemde (${dayText(lock)} ve öncesi); geri almak için önce yönetici dönem kilidini açmalı.`
          // 2.5.2 D4a TUR 12 (DK B7 devir yanı — BM-D4A10-1 (4)(5b)): devredilmiş yılda (≤ devir tabanı) alınmış / verilmiş evrakta devir cümlesi kilit cümlesinden ÖNCE — kilit
          // devir tabanının altına inemediği için "yönetici dönem kilidini açmalı" çıkmazdı. Devirsiz dosyada taban '' → cümle AYNEN.
          : devirBase && cheque.issueDate && cheque.issueDate <= devirBase ? ` Evrak devredilmiş yılda ${received} (${dayText(cheque.issueDate)}; ${devirBase.slice(0, 4)} yılı ${dayText(devirBase)} tarihinde devredildi); işlem geri alınsa da tutar, cari ve tarih devrin açılışına girdi — düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı.`
          : coreLocked ? ` Evrak kapatılmış (kilitli) dönemde ${received} (${dayText(cheque.issueDate)}); işlem geri alınsa da tutar, cari ve tarih için yönetici dönem kilidini açmalı.`
          : ""}`;
      else if (devirBase && cheque.issueDate && cheque.issueDate <= devirBase) coreNote = `Bu evrak devredilmiş yılda ${received} (${dayText(cheque.issueDate)}; ${devirBase.slice(0, 4)} yılı ${dayText(devirBase)} tarihinde devredildi); yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih devrin açılışına girdi; düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı.`;
      else if (coreLocked) coreNote = `Bu evrak kapatılmış (kilitli) dönemde ${received}; yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih için yönetici dönem kilidini açmalı.`;
    }
    // Kartta, işlem düğmelerinin altında görünür neden (pasif/eksik düğmenin nedeni yalnız düğme ipucunda kalmasın).
    const lockNote = !manage ? ""
      : cheque.deposited ? depositNote
      : invoiceArchive ? archiveLockText(invoiceArchive, "evrak silinemez; tutarı, carisi ve tarihi değişmez. Vade, no, banka ve açıklama Düzenle ile düzeltilir")
      : history.length === 1 && !cheque.invoiceId && coreLocked ? `Bu evrak kapatılmış (kilitli) dönemde (${dayText(lock)} ve öncesi) ${received}; silinemez, tutarı, carisi ve tarihi değişmez. Vade, no, banka ve açıklama Düzenle ile düzeltilir.`
      : undoLocked ? `Son işlem (${EVENT_LABELS[last.kind] || last.kind}, ${dayText(last.date)}) kapatılmış (kilitli) dönemde (${dayText(lock)} ve öncesi); geri alınamaz.`
      : "";
    return {
      ...cheque,
      ...(invoiceArchive ? { invoiceArchive } : {}),
      closesInvoice: bondRow ? { id: bondRow.id, number: bondRow.number || "", kind: bondRow.kind, status: bondRow.status } : null,
      events: history.map(({ effectsJson, ...event }) => ({ ...event, label: EVENT_LABELS[event.kind] || event.kind, fromLabel: STATUSES[event.fromStatus]?.label || "", toLabel: STATUSES[event.toStatus]?.label || "", ledger: effectsOf({ effectsJson }).length })),
      actions,
      // v2.0.15: faturayla alınan/verilen evrak ve faturayla yapılan ciro faturanın parçasıdır (fatura iptaliyle geri alınır).
      canUndo: manage && history.length > 1 && !last.invoiceId,
      undoLabel: history.length > 1 && !last.invoiceId ? `“${EVENT_LABELS[last.kind]}” İşlemini Geri Al` : "",
      // v2.0.26 (gözden geçirme G3): kapanmış dönemde alınan/verilen evrakta form tutar, cari ve tarih alanlarını açmaz (sunucu
      // zaten 409 verir); yalnız vade, no, banka ve açıklama düzeltilir. coreLocked formun giriş metnini seçer.
      canEditCore,
      coreLocked,
      coreNote,
      lockNote,
      // İ3: kapanmış dönemdeki evrak silinmez (DELETE 409 period-locked); düğme sunulmaz, nedeni lockNote'ta.
      canDelete: manage && history.length === 1 && !invoiceLinked && !coreLocked && !cheque.deposited,
      canManage: manage,
      bankActions,
      // Bankaya Tahsile Ver seçicisi: yalnız uygun hesaplar (lib/bank/collections.mjs depositEligibility). Bakiye dönmez.
      depositAccounts: depositable ? collections.choices({ instrument: cheque.instrument }) : [],
      collections: collections.historyOf(cheque.id).map(item => ({ id: item.id, status: item.status, statusLabel: item.statusLabel, bankAccountId: item.bankAccountId, bankLabel: item.bankLabel, givenDate: item.shownDate || item.givenDate, closedDate: item.closedDate, eventNo: item.eventNo, closeEventNo: item.closeEventNo })),
    };
  }

  const SORTS = new Set(["due", "amount", "party", "created"]);
  const listQuery = params => ({
    q: text(params.get("q")).slice(0, 120),
    direction: ["in", "out"].includes(text(params.get("direction"))) ? text(params.get("direction")) : "",
    status: Object.hasOwn(STATUSES, text(params.get("status"))) || ["open", "closed", "overdue", "soon", "deposited"].includes(text(params.get("status"))) ? text(params.get("status")) : "",
    from: validDate(text(params.get("from"))) ? text(params.get("from")) : "",
    to: validDate(text(params.get("to"))) ? text(params.get("to")) : "",
    account: text(params.get("account")).slice(0, 120),
    sort: SORTS.has(text(params.get("sort"))) ? text(params.get("sort")) : "due",
  });
  function list(user, { q = "", direction = "", status = "", from = "", to = "", account = "", sort = "due" } = {}) {
    const day = today();
    const rows = store.all(`${CHEQUE_SQL} WHERE c.deleted_at IS NULL`);
    const pending = collections.pendingMap();
    const refs = archiveRefMap();
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim();
    const out = [];
    const deposited = { count: 0, amount: 0 };
    for (const stored of rows) {
      const raw = forViewer(stored, user);
      const own = raw.direction === "in" && raw.status === "portfolio" ? pending.get(raw.id) || null : null;
      if (own) {
        deposited.count += 1;
        deposited.amount = roundMoney(deposited.amount + raw.amount);
      }
      if (direction && raw.direction !== direction) continue;
      if (account && raw.accountId !== account && raw.endorseAccountId !== account) continue;
      if (from && raw.dueDate < from) continue;
      if (to && raw.dueDate > to) continue;
      // Süzgeç (plan §3.14): "Portföyde" ile "Bankada Tahsilde" ayrı.
      if (status === "deposited" && !own) continue;
      if (status === "portfolio" && own) continue;
      const row = shapeRow(raw, day, own, refs);
      if (status === "open" && !row.open) continue;
      if (status === "closed" && row.open) continue;
      if (status === "overdue" && !(row.open && row.days < 0)) continue;
      if (status === "soon" && !(row.open && row.days >= 0 && row.days <= 7)) continue;
      if (STATUSES[status] && row.status !== status) continue;
      if (needle && !`${row.serialNo} ${row.bank} ${row.drawer} ${row.accountName} ${row.endorseAccountName} ${row.planName} ${row.note}`.toLocaleLowerCase("tr-TR").includes(needle)) continue;
      out.push(row);
    }
    const compare = {
      due: (a, b) => Number(b.open) - Number(a.open) || (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0) || collator.compare(a.party, b.party),
      amount: (a, b) => b.amount - a.amount || (a.dueDate < b.dueDate ? -1 : 1),
      party: (a, b) => collator.compare(a.party, b.party) || (a.dueDate < b.dueDate ? -1 : 1),
      created: (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
    }[sort];
    out.sort(compare);
    const listed = out.reduce((acc, row) => ({ ...acc, count: acc.count + 1, amount: roundMoney(acc.amount + row.amount), [row.direction]: roundMoney(acc[row.direction] + row.amount) }), { count: 0, amount: 0, in: 0, out: 0 });
    // Doğrulama tur 2 (plan §3.14 "Portföyde ile Bankada Tahsilde ayrı"): özetin "Portföyde (alınan)"ı (in.open) tahsildeki evrakı içermez — pencere,
    // PDF ve Çek / Senet Portföyü raporu aynı sayıyı gösterir; tahsildeki "deposited"ta. Vade kümeleri (gecikmiş, bugün, 7 gün) tahsildekini de sayar.
    const summary = portfolioSummary(rows, day);
    summary.in.open = { count: summary.in.open.count - deposited.count, amount: roundMoney(summary.in.open.amount - deposited.amount) };
    return { cheques: out, listed, summary: { ...summary, deposited }, today: day, canManage: canUser(user, "cheques.manage") };
  }
  // Salt okunur liste ve dışa aktarım: çek yetkisi ya da ANLIK DURUM yetkisi (Rapor Al › Çek / Senet sekmesi) yeter.
  const requireReader = req => {
    try {
      return auth.requirePermission(req, "cheques.view");
    } catch (error) {
      if (error?.status !== 403) throw error;
      return auth.requirePermission(req, "overview.view");
    }
  };
  router.get("/api/workspace/cheques", async ({ req, res, url }) => {
    const user = requireReader(req);
    const data = list(user, listQuery(url.searchParams));
    const limit = Math.min(5000, Math.max(1, Math.trunc(Number(url.searchParams.get("limit")) || 300)));
    const offset = Math.max(0, Math.trunc(Number(url.searchParams.get("offset")) || 0));
    ok(res, { ...data, cheques: data.cheques.slice(offset, offset + limit), total: data.cheques.length, offset, limit, hasMore: offset + limit < data.cheques.length });
  });

  // ---------- Defter etkileri ----------
  const noteFor = (cheque, kind, extra = "") => {
    const head = { receive: `${kindName(cheque)} alındı`, issue: `${kindName(cheque)} verildi`, endorse: `${kindName(cheque)} ciro edildi`, bounce: `${kindName(cheque)} karşılıksız / iade` }[kind] || kindName(cheque);
    return [head, cheque.serialNo ? `No ${cheque.serialNo}` : "", cheque.bank, `vade ${dayText(cheque.dueDate)}`, extra].filter(Boolean).join(" · ").slice(0, 300);
  };
  // 2.5.5 G6: evrakın no / banka / vadesi düzeltilince daha önce yazılmış satırların (cari, taksit, bankaya tahsile verme) yazısı da yenilenir. Yalnız programın yazdığı parça değişir:
  // arkasındaki ek (fatura no, kullanıcının notu) durur, elle değiştirilmiş yazıya dokunulmaz; tutar, tarih ve sıra aynı kalır. Dönüş: yazısı değişen cari ve kartlar.
  const NOTE_KINDS = ["receive", "issue", "endorse", "bounce"];
  function renameNotes(previous, next) {
    const heads = NOTE_KINDS.map(kind => [noteFor(previous, kind), noteFor(next, kind)]).filter(([before, after]) => before !== after);
    const renamed = note => {
      const pair = heads.find(([before]) => note === before || note.startsWith(`${before} · `));
      return pair ? `${pair[1]}${note.slice(pair[0].length)}`.slice(0, 300) : note;
    };
    const touched = { accountIds: [], planIds: [] };
    for (const row of store.all("SELECT id, account_id AS accountId, note FROM account_entries WHERE source = 'cheque' AND source_id = ?", previous.id)) {
      const note = renamed(row.note || "");
      if (note === (row.note || "")) continue;
      store.run("UPDATE account_entries SET note = ? WHERE id = ?", note, row.id);
      touched.accountIds.push(row.accountId);
    }
    for (const row of store.all("SELECT e.id, e.plan_id AS planId, e.note, COALESCE(p.account_id, '') AS accountId FROM plan_entries e LEFT JOIN plans p ON p.id = e.plan_id WHERE e.cheque_id = ?", previous.id)) {
      const note = renamed(row.note || "");
      if (note === (row.note || "")) continue;
      store.run("UPDATE plan_entries SET note = ? WHERE id = ?", note, row.id);
      touched.planIds.push(row.planId);
      if (row.accountId) touched.accountIds.push(row.accountId);
    }
    // Bankaya tahsile verme / geri alma başlığının açıklaması (lib/bank/collections.mjs describe): "<başlık> · Çek No … · banka · vade … · not".
    const middle = cheque => ` · ${[`${kindName(cheque)}${cheque.serialNo ? ` No ${cheque.serialNo}` : ""}`, cheque.bank, `vade ${dayText(cheque.dueDate)}`].filter(Boolean).join(" · ")}`;
    const [before, after] = [middle(previous), middle(next)];
    for (const row of store.all("SELECT id, description FROM fin_events WHERE cheque_id = ? AND type IN ('cheque_deposit', 'cheque_withdraw')", previous.id)) {
      const at = `${row.description} · `.indexOf(`${before} · `);
      if (at >= 0) store.run("UPDATE fin_events SET description = ? WHERE id = ?", `${row.description.slice(0, at)}${after}${row.description.slice(at + before.length)}`.slice(0, 300), row.id);
    }
    return touched;
  }
  // v2.0.26 (gözden geçirme G1): evrakın karta sayılan tahsilatı, kart kapanmış dönemde kapatıldıysa eklenmez/kalkmaz (karşılıksız,
  // geri al, sil, düzenle): vazgeçilen kalan (689) kilitli günde değişirdi.
  const CLOSED_CARD = "Bu evrakın sayıldığı taksit tahsilatı değiştirilemez (karşılıksız, geri alma, silme ve düzenleme kartı değiştirir).";
  // first (2.5.5 S-255-12): Düzenle ile yeniden yazılan faturanın evrakında cari satırının ilk yazıldığı an ve yazan { at, by }.
  // receipt (2.5.8 S-258-16): çek düzeltilince taksit makbuzunun numarası değişmez, müşterinin elindeki makbuz programda durur.
  function applyEffects(user, cheque, planned, { first = null, receipt = null } = {}) {
    const done = [];
    for (const effect of planned) {
      if (effect.type === "account-entry") {
        if (!accounts()?.exists?.(effect.accountId)) throw new HttpError(409, "Çekin bağlı olduğu cari silinmiş. Önce cariyi geri yükleyin ya da çekte cariyi değiştirin.");
        const id = newId("aentry");
        // Evrakın cari etkisi (borç/alacak) para satırı değildir: para çek tahsil/ödeme olayında el değiştirir.
        store.run(
          "INSERT INTO account_entries (id, account_id, kind, amount, date, note, receipt_no, source, source_id, created_by, created_at, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, NULL, 'cheque', ?, ?, ?, ?, ?)",
          id, effect.accountId, effect.kind, effect.amount, effect.date, effect.note || "", cheque.id, first ? first.by : user.id, first ? first.at : now(), first ? user.id : null, first ? now() : null,
        );
        // Yazılan satırın kendisi denetlenir (gözden geçirme D10).
        bank.assertWrittenNonMoney("account_entries", id);
        done.push({ op: "insert", table: "account_entries", id, accountId: effect.accountId });
      } else if (effect.type === "plan-entry") {
        const plan = store.get("SELECT id, account_id AS accountId, status FROM plans WHERE id = ? AND deleted_at IS NULL", effect.planId);
        if (!plan) throw new HttpError(409, "Çekin sayıldığı taksit kartı silinmiş. Çekte taksit kartını kaldırın.");
        plans()?.assertCloseOpen?.(plan.id, CLOSED_CARD);
        const id = newId("entry");
        const receiptNo = receipt ?? (plans()?.receiptSeq ? plans().receiptSeq() : null);
        const itemId = effect.itemId && store.get("SELECT 1 AS found FROM plan_items WHERE id = ? AND plan_id = ?", effect.itemId, plan.id) ? effect.itemId : null;
        // K8 (plan §3.10/3; yargıç 2.3.0 #1, 15.10.2026): çekle sayılan taksit tahsilatı da kartın kalanına bakar — ödenmiş kart 409 plan-paid,
        // kalanı aşan 409 plan-overpay, ödenmiş taksit 409 installment-paid (routes/plans.mjs assertRoom ile aynı kodlar/metinler). Çek yolunda
        // "Fazlasını Avans Yaz" seçeneği yoktur. Ters kayıt (reverse-plan-entry, karşılıksız) bu kurala girmez.
        plans()?.assertRoom?.(user, plan.id, effect.amount, { itemId, op: "create", avans: false });
        // Çekle sayılan taksit tahsilatı (cheque_id dolu) para satırı değildir: Kasa'ya çek tahsil edilince düşer.
        store.run(
          "INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, receipt_no, cheque_id, created_by, created_at) VALUES (?, ?, ?, 'in', ?, ?, ?, ?, ?, ?, ?)",
          id, plan.id, itemId, effect.amount, effect.date, effect.note || "", receiptNo, cheque.id, first ? first.by : user.id, first ? first.at : now(),
        );
        // Yazılan satırın kendisi denetlenir (gözden geçirme D10).
        bank.assertWrittenNonMoney("plan_entries", id);
        done.push({ op: "insert", table: "plan_entries", id, planId: plan.id, accountId: plan.accountId });
      } else if (effect.type === "reverse-plan-entry") {
        // Doğrulama T11 (plan §3.14, §5.5): karşılıksız evrakın taksit tahsilatı silinmez; karşılıksız günü çekli ters kayıt (taksit iadesi,
        // para satırı değil) yazılır. Alış günündeki tahsilat ve kilitli dönem değişmez; Geri Al ters kaydı siler.
        // Taksit iadesi gibi taksite bağlanmaz (routes/plans.mjs: 'out' satırının item_id'si boş; dağıtım en son taksitten düşer).
        const row = store.get("SELECT plan_id, amount FROM plan_entries WHERE id = ?", effect.id);
        if (!row) continue;
        plans()?.assertCloseOpen?.(row.plan_id, CLOSED_CARD);
        const id = newId("entry");
        store.run(
          "INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, receipt_no, cheque_id, created_by, created_at) VALUES (?, ?, NULL, 'out', ?, ?, ?, NULL, ?, ?, ?)",
          id, row.plan_id, row.amount, effect.date, effect.note || "", cheque.id, user.id, now(),
        );
        bank.assertWrittenNonMoney("plan_entries", id);
        done.push({ op: "insert", table: "plan_entries", id, planId: row.plan_id, accountId: store.get("SELECT account_id AS a FROM plans WHERE id = ?", row.plan_id)?.a || "" });
      }
    }
    syncCards(user, done);
    return done;
  }
  // v2.0.24 (gözden geçirme G4): çekin karta sayılan tahsilatı eklenince/kalkınca faturanın kendi kartı faturanın açığına eşitlenir.
  const SYSTEM = { id: "system", role: "admin" };
  function syncCards(user, effects) {
    for (const planId of new Set(effects.filter(effect => effect.table === "plan_entries").map(effect => effect.planId || effect.row?.plan_id).filter(Boolean))) plans()?.syncInvoiceCard?.(user || SYSTEM, planId);
  }
  // Etkileri tersine çevirir (son yapılan önce). Eklenen satır silinir; silinen satır aynı kimlikle geri eklenir.
  function revertEffects(effects, user = null) {
    for (const effect of [...effects].reverse()) {
      if (!EFFECT_TABLES.has(effect.table)) continue;
      if (effect.table === "plan_entries") plans()?.assertCloseOpen?.(effect.planId || effect.row?.plan_id, CLOSED_CARD);
      if (effect.op === "insert") store.run(`DELETE FROM ${effect.table} WHERE id = ?`, effect.id);
      else if (effect.op === "delete" && effect.row && !store.get(`SELECT 1 AS found FROM ${effect.table} WHERE id = ?`, effect.row.id)) {
        // Geri eklenen evrak etkisi (çekli taksit satırı) para satırı değildir.
        const columns = Object.keys(effect.row).filter(column => /^[a-z_]+$/.test(column));
        store.run(`INSERT INTO ${effect.table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, ...columns.map(column => effect.row[column]));
        bank.assertWrittenNonMoney(effect.table, effect.row.id);
      }
    }
    syncCards(user, effects);
  }
  const touchedBy = effects => ({
    accountIds: effects.map(effect => effect.accountId).filter(Boolean),
    planIds: effects.map(effect => effect.planId).filter(Boolean),
  });
  /** Evrakın cari / taksit satırının yazım anı ve yazanı: düzeltilen ya da silinip geri yüklenen evrak sırasını korur. */
  const placeOf = effects => {
    const row = effects.find(effect => effect.op === "insert");
    return row ? store.get(`SELECT created_at AS at, created_by AS by FROM ${row.table} WHERE id = ?`, row.id) || null : null;
  };
  /** S-258-77 = A: silinen, düzeltilen, geri yüklenen ya da işlemi geri alınan evraktan sonra yazılmış iadeler ve indirimler yeniden paylaştırılır. Dönüş: haber verilecek cari ve kartlar. */
  const settled = (user, effects, since, note) => {
    const { accountIds, planIds } = touchedBy(effects);
    return { accountIds, planIds: [...planIds, ...[...new Set(since ? accountIds : [])].flatMap(id => returnRecut()?.settleAfter(user, id, since, note) || [])] };
  };
  // v2.1.0 (bank.post): tahsil ve ödeme olayı para satırıdır, İşlem No'lu işlem başlığı alır; alındı/verildi, ciro ve karşılıksız
  // olayları para satırı değildir.
  function writeEvent(user, cheque, { kind, date, amount, accountId = "", fromStatus = "", toStatus, note = "", effects = [], method = "cash", invoiceId = "", finRef = "" }) {
    const id = newId("cevent");
    const way = methodInput(method);
    const eventId = bank.eventFor("cheque_events", { kind, date, method: way, fin_ref: finRef });
    store.run(
      "INSERT INTO cheque_events (id, cheque_id, kind, date, amount, account_id, from_status, to_status, note, effects_json, method, invoice_id, fin_ref, event_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, cheque.id, kind, date, amount, accountId, fromStatus, toStatus, note, JSON.stringify(effects), way, invoiceId, finRef, eventId, user.id, now(),
    );
    return id;
  }

  // ---------- Giriş doğrulama ----------
  // dated (v2.0.26, A6): alış/veriliş tarihi bir hareket tarihidir (portföye giriş, cari etkisi): Kasa/cari ile aynı kural —
  // ileri tarih 400 date-future, kilitli dönem 409 period-locked (lib/period.mjs). Önceden ileri tarihli ve kilitli döneme
  // evrak girilebiliyordu. Yalnız vade/not gibi para dışı alanlar düzeltilirken (dated: false) eski tarih yeniden denetlenmez.
  function coreInput(body, previous = null, { checkLinks = true, dated = false } = {}) {
    const direction = previous ? previous.direction : text(body.direction);
    if (!DIRECTIONS[direction]) throw new HttpError(400, "Alınan mı verilen mi olduğunu seçin.");
    const instrument = text(body.instrument) || previous?.instrument || "cheque";
    if (!INSTRUMENTS[instrument]) throw new HttpError(400, "Evrak türü çek ya da senet olmalı.");
    const amount = amountOf(body.amount ?? previous?.amount);
    const issueLabel = direction === "in" ? "Alış Tarihi" : "Veriliş Tarihi";
    const rawIssue = text(body.issueDate ?? previous?.issueDate) || today();
    const issueDate = dated && period ? period.movementDate({ issueDate: rawIssue }, { field: "issueDate", label: issueLabel }) : dateOf(rawIssue, issueLabel, today());
    const dueDate = dateOf(body.dueDate ?? previous?.dueDate, "Vade tarihi");
    let accountId = text(body.accountId ?? previous?.accountId ?? "").slice(0, 120);
    let planId = direction === "in" ? text(body.planId ?? "").slice(0, 120) : "";
    const itemId = planId ? text(body.itemId ?? "").slice(0, 120) : "";
    if (planId && checkLinks) {
      const plan = store.get("SELECT id, account_id AS accountId, status FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
      if (!plan) throw new HttpError(400, "Seçilen taksit kartı bulunamadı; silinmiş olabilir.");
      if (plan.status !== "active") throw new HttpError(400, "Kapatılan taksit kartına çek sayılamaz.");
      if (accountId && plan.accountId && plan.accountId !== accountId) throw new HttpError(400, "Seçilen taksit kartı bu cariye ait değil.");
      accountId = accountId || plan.accountId || "";
    } else if (!planId) planId = "";
    if (accountId && checkLinks && !accounts()?.exists?.(accountId)) throw new HttpError(400, "Seçilen cari bulunamadı; silinmiş olabilir.");
    // 2.5.0 Ç5-A (S49 = A; BAŞ MİMAR KARARI 10.11 07:54 not (1)): carisiz evrak (cari de keşideci / lehtar adı da yok) REDDEDİLMEZ — defterde açılış değil, alınan B 101 / A 649.90,
    // verilen B 770.90 / A 103 (Kasa'nın carisiz girişi / çıkışı gibi). 2.4.9'da 400 "Çeki kimden aldığınızı yazın ya da cari seçin." idi.
    const drawer = limited(body.drawer ?? previous?.drawer ?? "", 160, direction === "in" ? "Keşideci / borçlu" : "Lehtar");
    return {
      direction,
      instrument,
      amount,
      issueDate,
      dueDate,
      accountId,
      planId,
      itemId,
      drawer,
      serialNo: limited(body.serialNo ?? previous?.serialNo ?? "", 60, "Seri no"),
      bank: limited(body.bank ?? previous?.bank ?? "", 120, "Banka / şube"),
      note: limited(body.note ?? previous?.note ?? "", 500, "Açıklama"),
    };
  }
  // ---------- v2.2.0 (İz 2.5, 2.6): verilen çekin Çek Hesabı, verilen senedin ödeme hesabı önerisi ----------
  // Çek: yalnız "Çek Kullan" işaretli etkin TL Vadesiz/Ticari/Diğer hesap; tekse kendiliğinden, birden çoksa seçim zorunlu (400 bank-account-required,
  // alan bankAccountId), hiç yoksa bugünkü gibi "Banka / Şube" metni (hesap boş). Hesap seçilince "Banka / Şube" hesabın adı olur. Senet: "Senet
  // Kullan" işaretli hesap isteğe bağlı öneri (kendiliğinden seçilmez). Alınan (müşteri) evrakta hesap SEÇİLMEZ (400; müşterinin bankası metin
  // kalır). Düzeltmede alan gönderilmezse eski bağ (ya da eski çekin metni) olduğu gibi kalır. Excel/Sheets'ten yükleme bu kuralı uygulamaz (metin).
  const FORM_KINDS_SQL = "kind IN ('demand', 'commercial', 'other') AND currency = 'TRY' AND status = 'active' AND deleted_at IS NULL";
  const flagOf = instrument => (instrument === "note" ? "use_note" : "use_cheque");
  const chequeAccounts = flag => store.all(`SELECT id FROM bank_accounts WHERE ${FORM_KINDS_SQL} AND ${flag} = 1 ORDER BY position, created_at`).map(row => row.id);
  const accountLabel = row => `${row.bank_name} · ${row.name}`;
  const badAccount = (status, message, code) => new HttpError(status, message, { code, field: "bankAccountId" });
  function checkChequeAccount(id, instrument) {
    const row = store.get("SELECT * FROM bank_accounts WHERE id = ?", id);
    if (!row || row.deleted_at) throw badAccount(404, "Banka hesabı bulunamadı. Silinmiş ya da başka şirkete ait olabilir.", "bank-account-missing");
    const what = instrument === "note" ? "Senet Kullan" : "Çek Kullan";
    if (row.status !== "active") throw badAccount(400, `${accountLabel(row)} pasif; ${instrument === "note" ? "senedin ödeme hesabı" : "Çek Hesabı"} etkin hesaptan seçilir.`, "bank-account-invalid");
    if (!["demand", "commercial", "other"].includes(row.kind) || row.currency !== "TRY") throw badAccount(400, `${accountLabel(row)}: ${instrument === "note" ? "senedin ödeme hesabı" : "Çek Hesabı"} yalnız Vadesiz, Ticari ya da Diğer TL hesap olabilir.`, "bank-account-invalid");
    if (!row[flagOf(instrument)]) throw badAccount(400, `${accountLabel(row)} hesabında “${what}” işaretli değil. Banka → hesap → Düzenle'den işaretleyin ya da başka hesap seçin.`, "bank-account-invalid");
    return row;
  }
  /** input'a bankAccountId (ve çekte "Banka / Şube" = hesabın adı) yazar. previous: düzeltmede eski kayıt. */
  function chequeAccountOf(input, body, previous = null) {
    const raw = body?.bankAccountId;
    const given = raw === undefined || raw === null ? null : text(raw);
    if (input.direction !== "out") {
      if (given) throw badAccount(400, "Alınan (müşteri) çek/senette banka hesabı seçilmez; müşterinin bankası “Banka / Şube”ye yazılır.", "bank-account-invalid");
      return { ...input, bankAccountId: "" };
    }
    const apply = row => ({ ...input, bankAccountId: row.id, bank: input.instrument === "cheque" ? accountLabel(row).slice(0, 120) : input.bank });
    // Kayıttaki hesap değişmeden gelirse denetlenmez (sonradan pasife alınmış ya da işareti kaldırılmış olabilir): bağ ve metin olduğu gibi kalır.
    const unchanged = Boolean(given && previous && given === previous.bankAccountId && previous.instrument === input.instrument);
    if (given && !unchanged) return apply(checkChequeAccount(given, input.instrument));
    if (previous) {
      const kept = previous.bankAccountId || "";
      // Eski çek (hesapsız) ya da aynı türde kalan: bağ ve metin olduğu gibi. Tür değiştiyse eski bağ yeni türün işaretini taşımıyorsa düşer.
      if (!kept || previous.instrument === input.instrument) return { ...input, bankAccountId: kept };
      const row = store.get(`SELECT * FROM bank_accounts WHERE id = ? AND ${FORM_KINDS_SQL} AND ${flagOf(input.instrument)} = 1`, kept);
      if (row) return { ...input, bankAccountId: kept };
      if (input.instrument === "note") return { ...input, bankAccountId: "" };
    }
    if (input.instrument === "note") return { ...input, bankAccountId: "" };
    const ids = chequeAccounts("use_cheque");
    if (ids.length === 1) return apply(store.get("SELECT * FROM bank_accounts WHERE id = ?", ids[0]));
    if (ids.length > 1) throw badAccount(400, "Çek Hesabı seçin: çek hangi banka hesabının karnesinden verildi?", "bank-account-required");
    return { ...input, bankAccountId: "" };
  }
  // Aynı seri numaralı (aynı yön, tür ve banka) kayıt varsa yanlışlıkla ikinci kez girilmesin.
  // 2.5.8 S-258-15 (ET-K2): verilen çekte banka adı hesaptan gelir ve hesabın adı sonradan değişebilir; aynı HESABIN aynı no'lu çeki de aynı çektir. Senet no'su hesaba bağlı değildir.
  const twinOf = (input, exceptId = "") =>
    store.get(
      `SELECT id FROM cheques WHERE deleted_at IS NULL AND serial_no = ? AND direction = ? AND instrument = ?
        AND (bank = ? COLLATE NOCASE OR (instrument = 'cheque' AND bank_account_id <> '' AND bank_account_id = ?)) AND id <> ?`,
      input.serialNo, input.direction, input.instrument, input.bank, input.bankAccountId || "", exceptId,
    );
  function assertUnique(input, exceptId = "") {
    if (!input.serialNo) return;
    const twin = twinOf(input, exceptId);
    if (twin) throw new HttpError(409, `${INSTRUMENTS[input.instrument]} No ${input.serialNo}${input.bank ? ` (${input.bank})` : ""} zaten kayıtlı.`, { code: "cheque-duplicate", id: twin.id });
  }
  // invoiceId: faturayla birlikte kaydedilen evrak (faturanın parçası; cheques.invoice_id + olay bağı). eventInvoiceId (2.4.4 UX18): yalnız olayın
  // kapama bağı ("Kapatılacak Fatura"); evrak faturanın parçası olmaz (cheques.invoice_id boş kalır).
  function insertCheque(user, input, { post = true, eventNote = "", invoiceId = "", eventInvoiceId = invoiceId, effectNote = "", first = null } = {}) {
    const id = newId("cheque");
    const status = initialStatus(input.direction);
    const stamp = now();
    // 2.5.0 Ç5-A (§2.5; B4; göç 49): Excel / Sheets "Açılış portföyü" (cariye işlenmeden yüklenen) evrak açılış İŞARETLİ yazılır (defter B 101 / A 519 — M-08 / M-09); işaret
    // Ç5-A tur 1e'den kilit izinde (lib/integrity.mjs LOCK_SQL cheques_opening_lock; C5-ACILIS-TASARIM §15) — INSERT'te yazılır, sonra değişmez.
    store.run(
      "INSERT INTO cheques (id, direction, instrument, serial_no, bank, drawer, account_id, plan_id, amount, issue_date, due_date, status, status_date, note, invoice_id, bank_account_id, created_by, created_at, updated_at, is_opening) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, input.direction, input.instrument, input.serialNo, input.bank, input.drawer, input.accountId, input.planId, input.amount, input.issueDate, input.dueDate, status, input.issueDate, input.note, invoiceId, input.bankAccountId || "", user.id, stamp, stamp,
      eventNote === OPENING_PORTFOLIO_NOTE ? 1 : 0,
    );
    const cheque = { id, ...input, status };
    const kind = initialEvent(input.direction);
    const effects = post ? applyEffects(user, cheque, plannedEffects(cheque, kind, { date: input.issueDate, note: noteFor(cheque, kind, effectNote) }), { first }) : [];
    writeEvent(user, cheque, { kind, date: input.issueDate, amount: input.amount, accountId: input.accountId, toStatus: status, note: eventNote, effects, invoiceId: eventInvoiceId });
    return { id, effects };
  }
  // ---------- 2.4.4 UX18: evrakın kapatacağı fatura ("Kapatılacak Fatura") ----------
  // Kullanıcı kararı (21.10.2026): faturanın "Tahsilat Ekle / Ödeme Yap"ından ya da cari "+ Tahsilat / Ödeme"de Kapatılacak Fatura seçilerek alınan
  // (verilen) çek/senet BU faturayı kapatır. Bağ YALNIZ alış/veriliş olayının invoice_id'sindedir (cheques.invoice_id boş): evrak faturanın parçası
  // değildir — fatura iptal edilince evrak portföyde kalır, yalnız bağ düşer (routes/invoices.mjs cancel). Kural cari kartındaki Kapatılacak Fatura ile
  // AYNI (accounts.invoiceLink): aynı cari, kaydedilmiş, taksitsiz, yön uyumlu (alınan evrak satış/SMM, verilen evrak alış faturası). Yevmiye
  // değişmez (B 101/121 / A 120; verilende B 320 / A 103/321): bağ yalnız fatura kapamasını belirler. Karşılıksız dönen evrak bağlı faturayı yeniden
  // açar (lib/invoice-settle.mjs). Şüpheli alacak kuralı değişmez: evrak satırı (alacak) şüpheliden düşer — BİLİNEN SINIR (doubtful-gl.mjs).
  const BOND_EXTRA = { code: "cheque-invoice", field: "invoiceId" };
  function invoiceBond(input, value, user, { posted = true } = {}) {
    const id = limited(value ?? "", 120, "Kapatılacak fatura");
    if (!id) return "";
    if (input.planId) throw new HttpError(400, "Taksit kartına sayılan evrak faturaya bağlanmaz; Taksite Say'ı ya da Kapatılacak Fatura'yı seçin.", BOND_EXTRA);
    if (!input.accountId) throw new HttpError(400, "Kapatılacak fatura için evrakın carisini seçin.", BOND_EXTRA);
    if (!posted) throw new HttpError(409, "Cariye işlenmemiş (açılış portföyü) evrak faturayı kapatmaz.", BOND_EXTRA);
    const link = accounts()?.invoiceLink;
    if (!link) throw new HttpError(503, "Fatura bağı şu an denetlenemiyor; birazdan yeniden deneyin.", BOND_EXTRA);
    const bond = link(input.accountId, input.direction === "out" ? "out" : "in", id, "", { extra: BOND_EXTRA, planHint: "Evrakı taksit kartına sayın: evrak formunda Taksite Say'dan faturanın kartını seçin." });
    accounts().openLinked(user, input.accountId, bond); // çağıran evrakın kendi işlemidir
    return bond;
  }
  // Evrakın bugünkü bağı: faturayla kaydedilen evrakta (cheques.invoice_id dolu) "" — onun bağı faturanın kendisidir.
  const bondOf = (cheque, first) => (!cheque.invoiceId && first && (first.kind === "receive" || first.kind === "issue") ? first.invoiceId || "" : "");
  const isPosted = first => effectsOf(first).length > 0 || !String(first?.note || "").startsWith("Açılış");

  // v2.0.26 (gözden geçirme G3): para alanları değeriyle karşılaştırılır. Form tutarı "2500,5" gönderir, kayıtta 2500.5 durur;
  // metin karşılaştırması bunu "tutar değişti" sayıyor, kilitli dönemdeki evrakta yalnız vade düzeltmesi 409 alıyor, açık dönemde
  // de cari/taksit satırını gereksiz yere yeniden yazıyordu. Okunamayan tutar değişiklik sayılır (coreInput 400 verir).
  function coreChanged(body, previous) {
    if (body.amount !== undefined) {
      const amount = parseAmount(body.amount);
      if (!Number.isFinite(amount) || roundMoney(amount) !== roundMoney(Number(previous.amount) || 0)) return true;
    }
    return ["accountId", "planId", "itemId", "issueDate", "instrument"].some(key => body[key] !== undefined && text(body[key] ?? "") !== text(previous[key] ?? ""));
  }

  // 2.5.0 tek aday düzeltme turu (dar kontrol t3c7a DÜŞÜK; S181 = B — KULLANICI KURALIYLA ÖNERİ 14.11 09:00, iş listesi C: "fazla 120'ye; 120 eksiye düşerse işlem reddedilir (S155 = A'nın
  // açık sözü; kullanıcı evrakı bağsız girer ya da tutarı böler)"): faturaya BAĞLI alınan evrakın reddi nakit yolundaki (routes/accounts.mjs assertNormalRoom) gibi yapılabilecek yolu
  // söyler. KURAL ve RET AYNEN (tam kapının doubtful:balance nedeni; 409 ledger-integrity, failures; hiçbir satır yazılmaz) — yalnız ileti + önerilen tutar (suggestedMinor). Ölçü kapının
  // kendi rakamı (yazımdan SONRAKİ hâl, evrakın carisi): aşan = açık şüpheli − borç; önerilen tutar = tutar − aşan (bağlı evrakın şüpheli payı tutardan önce düştüğü için 120'ye düşen
  // kısım tam şüpheli dışı borca iner). Bağsız evrakın ve başka nedenli reddin iletisi değişmez (lib/integrity.mjs doubtfulText).
  const linkedDoubtfulError = (error, hint) => {
    if (!hint?.invoiceId || hint.direction !== "in" || !(error instanceof HttpError) || error.extra?.code !== "ledger-integrity") return error;
    const failures = Array.isArray(error.extra.failures) ? error.extra.failures : [];
    if (!failures.length || !failures.every(item => item.code === "doubtful:balance")) return error;
    const figure = (failures[0].figures || []).find(item => item.party === hint.accountId);
    if (!figure) return error;
    const balanceMinor = Number(figure.balanceMinor) || 0;
    const openMinor = Number(figure.openMinor) || 0;
    const overMinor = openMinor - balanceMinor;
    const mostMinor = Math.round((Number(hint.amount) || 0) * 100) - overMinor;
    if (!(overMinor > 0) || !(mostMinor > 0)) return error;
    return new HttpError(
      409,
      `Evrakın normal cari hesaba işlenecek kısmı carinin şüpheli dışı borç bakiyesini ${tl(overMinor / 100)} aşıyor (kayıttan sonra borç ${tl(balanceMinor / 100)}, açık şüpheli ${tl(openMinor / 100)}); fazlası şüpheli alacaktan düşmek zorunda. Tutarı ${tl(mostMinor / 100)}'ye indirin ya da Kapatılacak Fatura bağını kaldırın.`,
      { ...error.extra, suggestedMinor: mostMinor },
    );
  };
  // Yazımı sarar: hint yazımın içinde (girdi okununca) doldurulur; bağlı evrakın şüpheli reddi yukarıdaki iletiye çevrilir.
  const withLinkedHint = run => {
    const hint = {};
    try {
      return run(hint);
    } catch (error) {
      throw linkedDoubtfulError(error, hint);
    }
  };

  // ---------- Yazma ----------
  const banking = bankForm(bankModule);
  const imports = createImportRequests({ store, now: clock });
  // 2.4.7 (M5 kâhininin yan bulgusu; plan §3.10/1 "bütün kapsamlar buraya"): evrak girişi de kalıcı istek kimliği alır (x-hof-request ya da gövdede
  // requestId; öbür para uçlarıyla aynı bank.post düzeni, kapsam "cheque.create"). Aynı kimlik + aynı içerik → ikinci evrak açılmaz, ilk evrakın kartı
  // döner (replayed); farklı içerik → 409 request-id-reused; yalnız başarılı sonuç saklanır (cheque-duplicate sorusundan sonra allowDuplicate'li yeniden
  // gönderim kaydedilir); kimliksiz istek eskisi gibi serbest. Önceden bağlantı kopunca yeniden denenen istek ikinci evrakı (ve ikinci cari etkisini) açıyordu.
  router.post("/api/workspace/cheques", async ({ req, res }) => {
    const user = auth.requirePermission(req, "cheques.manage");
    const body = await readJson(req);
    const created = withLinkedHint(hint => bank.post({ user, module: "cheque", op: "create", requestId: banking.requestId(req, body), scope: "cheque.create", body, write: () => {
      const input = chequeAccountOf(coreInput(body, null, { dated: true }), body);
      const bond = invoiceBond(input, body.invoiceId, user);
      Object.assign(hint, { direction: input.direction, amount: input.amount, accountId: input.accountId, invoiceId: bond });
      if (body.allowDuplicate !== true) assertUnique(input);
      const result = insertCheque(user, input, { eventInvoiceId: bond });
      audit(user, "cheque.created", result.id, { direction: input.direction, instrument: input.instrument, serialNo: input.serialNo, amount: input.amount, dueDate: input.dueDate, accountId: input.accountId, planId: input.planId, ...(input.bankAccountId ? { bankAccountId: input.bankAccountId } : {}), ...(bond ? { invoiceId: bond } : {}) });
      return result;
    } }));
    if (created?.replayed) return ok(res, { ...detail(created.refId, user), replayed: true });
    changed(user, { chequeId: created.id, ...touchedBy(created.effects) });
    ok(res, detail(created.id, user));
  });

  router.put("/api/workspace/cheques/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "cheques.manage");
    const body = await readJson(req);
    let touched = { accountIds: [], planIds: [] };
    const id = withLinkedHint(hint => bank.post({ user, module: "cheque", op: "update", prev: { chequeId: params.id }, write: () => {
      const previous = chequeRow(params.id);
      if (body.updatedAt && body.updatedAt !== previous.updatedAt) throw new HttpError(409, "Bu çek siz bakarken değişti. Kartı yenileyip yeniden deneyin.", { code: "cheque-stale" });
      const history = eventsOf(previous.id);
      const coreChange = coreChanged(body, previous);
      // v2.2.0 (plan §3.14): tahsildeki evrakın tutarı, carisi, tarihi ve vadesi değişmez (409 cheque-deposited); no, banka, açıklama serbest.
      if (coreChange || (body.dueDate !== undefined && text(body.dueDate) !== previous.dueDate)) collections.assertNotDeposited(previous, "tutarı, carisi, tarihi ve vadesi değiştirilemez");
      const previousArchive = invoiceArchiveOf(previous);
      if (coreChange && previousArchive) throw new HttpError(409, archiveLockText(previousArchive, "tutarı, carisi ve tarihi değiştirilemez"), { code: "invoice-linked", invoiceId: previous.invoiceId, archive: previousArchive });
      if (coreChange && previous.invoiceId) throw new HttpError(409, `Bu evrak ${previous.invoiceNumber || "bir fatura"} ile kaydedildi; tutarı, carisi ve tarihi faturadan gelir. Değiştirmek için faturayı açıp Düzenle'yi kullanın.`, { code: "invoice-linked", invoiceId: previous.invoiceId });
      if (coreChange && history.length > 1) throw new HttpError(409, "Tahsil, ciro ya da ödeme yapılmış evrakın tutarı, carisi ve tarihi değiştirilemez. Önce son işlemi geri alın.");
      // v2.0.26 (A6): kapanmış dönemdeki evrakın tutarı, carisi, kartı ve tarihi değişmez; yeni tarih de kilitli/ileri olamaz.
      if (coreChange) period?.assertOpen(previous.issueDate, "Bu çek/senet");
      const input = chequeAccountOf(coreInput({ ...previous, ...body }, previous, { checkLinks: coreChange, dated: coreChange }), body, previous);
      if (coreChange) collections.assertIssueBeforeDeposits(previous, input.issueDate);
      if (body.allowDuplicate !== true) assertUnique(input, previous.id);
      // 2.4.4 UX18: Kapatılacak Fatura gövdede yoksa eski bağ kalır; tutar, cari, tarih ya da taksit değişince yeni hâline göre yeniden denetlenir
      // (cari değişip bağ geçersizleşirse sessizce düşmez: 404/409 alan invoiceId). Bağ yalnız tek olaylı, tahsilde olmayan, açık dönemdeki evrakta değişir.
      const first = history[0];
      const bond = bondOf(previous, first);
      const given = body.invoiceId !== undefined && body.invoiceId !== null;
      // 31a F6: faturayla kaydedilen evrak faturanın parçasıdır (bağı faturanın kendisi; fatura iptalinde evrak geri alınır) — bağı kaldırma ya da
      // değiştirme isteği nedenli reddedilir (önceden 200 dönüp hiçbir şey yapmıyordu); aynı değer serbest.
      if (previousArchive && given && text(body.invoiceId) !== previous.invoiceId) throw new HttpError(409, archiveLockText(previousArchive, "faturanın parçasıdır; bağı kaldırılmaz ya da değişmez"), { code: "invoice-linked", invoiceId: previous.invoiceId, field: "invoiceId", archive: previousArchive });
      if (previous.invoiceId && given && text(body.invoiceId) !== previous.invoiceId) throw new HttpError(409, `Bu evrak ${previous.invoiceNumber || "bir fatura"} ile kaydedildi; faturanın parçasıdır, kapatacağı fatura kaldırılmaz ya da değişmez. Değiştirmek için faturayı açıp Düzenle'yi kullanın.`, { code: "invoice-linked", invoiceId: previous.invoiceId, field: "invoiceId" });
      const asked = previous.invoiceId || !given ? bond : text(body.invoiceId);
      if (asked !== bond) {
        if (history.length > 1) throw new HttpError(409, "Tahsil, ciro ya da ödeme yapılmış evrakın kapatacağı fatura değiştirilemez. Önce son işlemi geri alın.", BOND_EXTRA);
        collections.assertNotDeposited(previous, "kapatacağı fatura değiştirilemez");
        period?.assertOpen(previous.issueDate, "Bu çek/senet");
      }
      const nextBond = asked && (asked !== bond || coreChange) ? invoiceBond(input, asked, user, { posted: isPosted(first) }) : asked;
      Object.assign(hint, { direction: input.direction, amount: input.amount, accountId: input.accountId, invoiceId: previous.invoiceId ? "" : nextBond });
      if (coreChange) {
        // Tek olaylı (alındı/verildi) kayıt: eski defter etkileri geri alınır, yenileri yazılır (aynı işlem bloğunda).
        const oldEffects = effectsOf(first);
        const oldEntry = oldEffects.find(effect => effect.table === "plan_entries" && effect.op === "insert");
        const receipt = oldEntry ? store.get("SELECT receipt_no AS no FROM plan_entries WHERE id = ?", oldEntry.id)?.no || null : null;
        const place = placeOf(oldEffects);
        revertEffects(oldEffects, user);
        const cheque = { ...previous, ...input };
        const kind = initialEvent(previous.direction);
        const posted = oldEffects.length > 0 || !first.note.startsWith("Açılış");
        const effects = posted ? applyEffects(user, cheque, plannedEffects(cheque, kind, { date: input.issueDate, note: noteFor(cheque, kind) }), { receipt, first: place }) : [];
        // Faturayla kaydedilen evrakın bağı (cheques.invoice_id) faturanındır, değişmez; UX18 bağı (yalnız olay) yeni değeriyle.
        store.run("UPDATE cheque_events SET date = ?, amount = ?, account_id = ?, effects_json = ?, invoice_id = ? WHERE id = ?", input.issueDate, input.amount, input.accountId, JSON.stringify(effects), previous.invoiceId || nextBond, first.id);
        touched = settled(user, [...oldEffects, ...effects], place?.at, `${kindName(cheque)} düzeltildi`);
      } else if (nextBond !== bond) {
        store.run("UPDATE cheque_events SET invoice_id = ? WHERE id = ?", nextBond, first.id);
        touched = { accountIds: [previous.accountId], planIds: [] };
      }
      store.run(
        "UPDATE cheques SET instrument = ?, serial_no = ?, bank = ?, drawer = ?, account_id = ?, plan_id = ?, amount = ?, issue_date = ?, due_date = ?, note = ?, bank_account_id = ?, status_date = CASE WHEN ? THEN ? ELSE status_date END, updated_by = ?, updated_at = ? WHERE id = ?",
        input.instrument, input.serialNo, input.bank, input.drawer, input.accountId, input.planId, input.amount, input.issueDate, input.dueDate, input.note, input.bankAccountId || "", history.length === 1 ? 1 : 0, input.issueDate, user.id, now(), previous.id,
      );
      if (!coreChange && ["serialNo", "bank", "dueDate"].some(key => input[key] !== previous[key])) {
        const renamed = renameNotes(previous, { ...previous, ...input });
        touched = { accountIds: [...touched.accountIds, ...renamed.accountIds], planIds: [...touched.planIds, ...renamed.planIds] };
      }
      audit(user, "cheque.updated", previous.id, { previous: { amount: previous.amount, dueDate: previous.dueDate, accountId: previous.accountId, serialNo: previous.serialNo, bankAccountId: previous.bankAccountId || "", bank: previous.bank }, amount: input.amount, dueDate: input.dueDate, accountId: input.accountId, serialNo: input.serialNo, bankAccountId: input.bankAccountId || "", bank: input.bank, ...(nextBond !== bond ? { invoiceId: nextBond, previousInvoiceId: bond } : {}) });
      return previous.id;
    } }));
    changed(user, { chequeId: id, ...touched });
    ok(res, detail(id, user));
  });

  // Durum değişikliği: tahsil, ciro, karşılıksız, ödeme. Gövde: { action, date, note, accountId (ciro), status (beklenen) }.
  // v2.1.0 Aşama 8 (plan §3.7 #9): tahsil ve ödeme havale/EFT ile bankadan geçiyorsa olay banka hesabına bağlanır (fin_ref; tek hesapta
  // kendiliğinden, birden çokta seçim zorunlu), istek kimliği, K7 (ödemede ve geri almada hesaptan para çıkar), ödeme bank.move ister.
  // v2.2.0 (plan §3.14, §7): Bankaya Tahsile Ver ("bank-deposit") ve Bankadan Geri Al ("bank-withdraw") aynı uçta; cheque_events'e satır yazmaz
  // (lib/bank/collections.mjs). Tahsildeki evrakta Tahsil Edildi'nin yolu bank ve hesabı tahsil kaydının hesabı; Karşılıksız kaydı kapatır.
  // banking (bankForm) yukarıda, Yazma bölümünün başında.
  router.post("/api/workspace/cheques/:id/actions", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "cheques.manage");
    const body = await readJson(req);
    const action = text(body.action);
    let result = null;
    let k7 = null;
    const posted = bank.post({ user, module: "cheque", op: "create", requestId: banking.requestId(req, body), scope: "cheque.action", body: { ...body, chequeId: params.id }, similarOk: body.similarOk === true, guard: (written, ctx) => k7?.guard?.(written, ctx), write: ctx => {
      const cheque = chequeRow(params.id);
      if (body.status && body.status !== cheque.status) throw new HttpError(409, `Bu ${kindName(cheque).toLocaleLowerCase("tr-TR")} bu arada “${STATUSES[cheque.status]?.label}” oldu. Kartı yenileyin.`, { code: "cheque-stale" });
      if (Object.hasOwn(BANK_ACTIONS, action)) { // tur 2: yalnız kendi anahtarı (Object.prototype adları tahsildeki evrakı geri alıyordu)
        const done = action === "bank-deposit" ? collections.deposit(ctx, { cheque, body }) : collections.withdraw(ctx, { cheque, body });
        const account = done.account ? { bankAccountId: done.account.id } : { bankAccountId: done.previous.bankAccountId, previous: { status: "pending", bankAccountId: done.previous.bankAccountId, givenDate: done.previous.givenDate } };
        audit(user, `cheque.${action}`, cheque.id, { serialNo: cheque.serialNo, amount: cheque.amount, date: done.date, collectionId: done.record, eventNo: done.event.no, note: done.note, ...account });
        result = { id: cheque.id, effects: [], cash: false };
        return { id: cheque.id };
      }
      const rule = transition(cheque, action);
      if (!rule.ok) throw new HttpError(409, rule.reason);
      // v2.0.24: işlem tarihi Kasa/cari hareketleriyle aynı kurala bağlı: ileri tarihli olamaz, kilitli döneme yazılmaz.
      const date = period ? period.movementDate({ date: text(body.date) || today() }, { label: "İşlem Tarihi" }) : dateOf(body.date, "İşlem Tarihi", today());
      // Tahsildeki evrak (§3.14): ciro 409; tarih verilme gününden önce olamaz; tahsilde yol bank ve hesap tahsil kaydının hesabı.
      const deposit = collections.forAction(cheque, action, { date, body });
      // v2.0.13: çek/senet tahsili ya da ödemesi çoğunlukla bankadan geçer (varsayılan Banka); elden ise Nakit.
      const method = deposit.pending && action === "collect" ? "bank" : methodInput(body.method, "bank");
      if (rule.cash === "out") cash?.guardOut?.(cheque.amount, date, body.cashForce === true, method);
      // v2.2.0 (İz 2.5–2.6): verilen çekin/senedin ödemesinde hesap gönderilmezse evrakın Çek Hesabı (senette ödeme hesabı önerisi) — hâlâ
      // etkin ve havale alan TL hesapsa. Böylece "çek ödendiğinde para o hesaptan" çıkar; başka hesap seçilirse o.
      const ownAccount = rule.cash === "out" && method === "bank" && body.bankAccountId === undefined && cheque.bankAccountId && store.get(`SELECT 1 AS found FROM bank_accounts WHERE id = ? AND ${FORM_KINDS_SQL}`, cheque.bankAccountId) ? cheque.bankAccountId : undefined;
      const finRef = rule.cash ? banking.ref({ method, value: deposit.pending ? deposit.value : (ownAccount ?? deposit.value), date }) : "";
      banking.requireOut(user, rule.cash === "out", finRef);
      k7 = banking.negative([finRef], date, banking.forced(body));
      k7.capture();
      if (date < cheque.issueDate) throw new HttpError(400, `İşlem tarihi, ${cheque.direction === "in" ? "alış" : "veriliş"} tarihinden (${dayText(cheque.issueDate)}) önce olamaz.`);
      const note = limited(body.note, 300, "Açıklama");
      let endorseAccountId = "";
      if (action === "endorse") {
        endorseAccountId = text(body.accountId).slice(0, 120);
        if (!endorseAccountId) throw new HttpError(400, "Çeki kime ciro ettiğinizi seçin (tedarikçi carisi).");
        if (!accounts()?.exists?.(endorseAccountId)) throw new HttpError(400, "Seçilen cari bulunamadı; silinmiş olabilir.");
        if (endorseAccountId === cheque.accountId) throw new HttpError(400, "Çek, alındığı cariye ciro edilemez; iade için “Karşılıksız / iade” kullanın.");
      }
      // 2.5.0 Ç5-A (S48 = A: açılış evrakı; S66 = A: formdan carisiz evrak — kâhin bakımı 2 KARARLAR D4′): CARİSİZ alınan evrak karşılıksız dönünce program cariyi sorar
      // (karşılıksız penceresinde isteğe bağlı cari). Seçilirse evrak o cariye bağlanır ve cari KARŞILIKSIZ GÜNÜ borçlanır (B CH / A 101 — öteki karşılıksızlarla aynı;
      // evrakın alışı cariye işlenmemiş kalır: açılışta 519, formdan alınmışsa 649.90). Seçilmezse açılış evrakında B 519 / A 101 ("açılış geri alınmış"), formdan
      // carisizde B 649.90 / A 101 (S49 geliri geri alınır) — routes/ledger.mjs free-bounce. Carili evrakta alan yok sayılmaz: reddedilir (yanlış cariye borç yazılmasın).
      if (action === "bounce" && text(body.accountId)) {
        const chosen = text(body.accountId).slice(0, 120);
        if (cheque.direction !== "in" || cheque.accountId || cheque.planId) {
          if (chosen !== cheque.accountId) throw new HttpError(400, "Bu evrak bir cariye bağlı; karşılıksızda cari değiştirilemez.", { code: "cheque-bounce-account" });
        } else {
          if (!accounts()?.exists?.(chosen)) throw new HttpError(400, "Seçilen cari bulunamadı; silinmiş olabilir.");
          store.run("UPDATE cheques SET account_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", chosen, user.id, now(), cheque.id);
          cheque.accountId = chosen;
        }
      }
      const history = eventsOf(cheque.id);
      const receiveEffects = effectsOf(history.find(event => event.kind === "receive"));
      // 2.5.5: geçen yıl ciro edilmiş evrakın ciro olayı arşivdedir; yeni yıldaki tek olayı devir satırıdır. Ciro edilen carinin alacağı yine geri gelir (ciro her zaman cariye yazılır).
      const endorsedOn = history.filter(event => event.kind === "endorse").at(-1);
      const endorseEffects = endorsedOn || cheque.status !== "endorsed" || !history.some(event => event.kind === "devir") ? effectsOf(endorsedOn) : [{ op: "insert", table: "account_entries" }];
      const planned = plannedEffects({ ...cheque }, action, { date, note: noteFor(cheque, action, note), endorseAccountId, receiveEffects, endorseEffects });
      const effects = applyEffects(user, cheque, planned);
      const eventRow = writeEvent(user, cheque, { kind: action, date, amount: cheque.amount, accountId: endorseAccountId || (action === "bounce" ? cheque.accountId : ""), fromStatus: cheque.status, toStatus: rule.to, note, effects, method: rule.cash ? method : "cash", finRef });
      // Tahsildeki evrakın kaydı kapanır (§3.14): tahsilde collected (kapanış = tahsil olayının İşlem No'lu başlığı), karşılıksızda returned.
      if (deposit.pending && action === "collect") collections.closeCollected(ctx, deposit.pending, { date, eventId: store.get("SELECT event_id AS e FROM cheque_events WHERE id = ?", eventRow)?.e || "" });
      else if (deposit.pending && action === "bounce") collections.closeReturned(ctx, deposit.pending, { cheque, date, chequeEventId: eventRow, note });
      store.run(
        "UPDATE cheques SET status = ?, status_date = ?, endorse_account_id = CASE WHEN ? <> '' THEN ? ELSE endorse_account_id END, updated_by = ?, updated_at = ? WHERE id = ?",
        rule.to, date, endorseAccountId, endorseAccountId, user.id, now(), cheque.id,
      );
      audit(user, `cheque.${action}`, cheque.id, { serialNo: cheque.serialNo, amount: cheque.amount, date, accountId: endorseAccountId || cheque.accountId, from: cheque.status, to: rule.to });
      result = { id: cheque.id, effects, cash: Boolean(rule.cash) };
      return { id: cheque.id };
    } });
    k7?.prime(posted);
    if (posted?.replayed) return ok(res, { ...detail(posted.refId || params.id, user), replayed: true });
    changed(user, { chequeId: result.id, ...touchedBy(result.effects), cash: result.cash });
    ok(res, detail(result.id, user));
  });

  // Son işlemi geri al (ilk "alındı/verildi" olayı hariç; onu kaldırmak için kaydı silin).
  router.post("/api/workspace/cheques/:id/undo", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "cheques.manage");
    const body = await readJson(req);
    let result = null;
    let k7 = null;
    // v2.1.0 (bank.post op 'delete'): geri alınan tahsil/ödeme olayının işlem başlığı iptal olur. Aşama 8: bankaya bağlı tahsilin geri alınması
    // hesaptan para çıkarır (K7).
    const posted = bank.post({ user, module: "cheque", op: "delete", prev: { chequeId: params.id }, guard: (written, ctx) => k7?.guard?.(written, ctx), write: ctx => {
      const cheque = chequeRow(params.id);
      const history = eventsOf(cheque.id);
      const last = history.at(-1);
      if (history.length < 2) throw new HttpError(409, "Geri alınacak işlem yok. Kaydı kaldırmak için Sil'i kullanın.");
      // 2.5.2 D4a tur 1 — devir olayı (G-1) geri alınmaz (lib/devir/kurallar.mjs): evrakın yeni yıldaki açılışıdır.
      assertNotDevirRow({ devirRun: last.kind === "devir" ? "devir" : devirRunOf(store, "cheque_events", last.id) }, { what: "Bu çek / senedin son işlemi", date: last.date, action: "geri alınamaz" });
      if (last.invoiceId) throw new HttpError(409, "Bu ciro bir faturanın ödemesidir; geri almak için faturayı iptal edin.", { code: "invoice-linked", invoiceId: last.invoiceId });
      if (body.eventId && body.eventId !== last.id) throw new HttpError(409, "Bu evrakta bu arada başka bir işlem yapıldı. Kartı yenileyin.", { code: "cheque-stale" });
      // v2.0.24: kilitli dönemdeki işlem geri alınmaz (Kasa/cari etkisi kapanmış ayı değiştirirdi).
      period?.assertOpen(last.date, "Bu çek/senet işlemi");
      k7 = banking.negative([store.get("SELECT fin_ref AS f FROM cheque_events WHERE id = ?", last.id)?.f || ""], last.date, banking.forced(body));
      k7.capture();
      const effects = effectsOf(last);
      revertEffects(effects, user);
      // v2.2.0 (§3.14): geri alınan tahsil ya da karşılıksız tahsildeki evrakın kaydını kapattıysa kayıt yeniden "Bankada Tahsilde" olur.
      collections.reopenFor(ctx, cheque.id, last);
      store.run("DELETE FROM cheque_events WHERE id = ?", last.id);
      const previousEndorse = last.kind === "endorse" ? "" : cheque.endorseAccountId;
      const statusDate = history.at(-2).date;
      store.run("UPDATE cheques SET status = ?, status_date = ?, endorse_account_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", last.fromStatus, statusDate, previousEndorse, user.id, now(), cheque.id);
      audit(user, "cheque.undone", cheque.id, { event: last.kind, from: last.toStatus, to: last.fromStatus, amount: cheque.amount });
      result = { id: cheque.id, touched: settled(user, effects, last.createdAt, `${kindName(cheque)} işlemi geri alındı`), cash: Boolean(ACTIONS[last.kind]?.cash) };
      return { id: cheque.id };
    } });
    k7?.prime(posted);
    changed(user, { chequeId: result.id, ...result.touched, cash: result.cash });
    ok(res, detail(result.id, user));
  });

  // Silme: yalnız ilk olaydaki (alındı/verildi) evrak. Defter etkileri geri alınır; kayıt Silinenler'e gider.
  router.delete("/api/workspace/cheques/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "cheques.manage");
    let result = null;
    // Birleşik tur 8 (DK-B7 ORTA-1; BAŞ MİMAR KARARI 13.11 09:54): silinirken görünürlüğü kalkan nakit satırlarının özeti Silinenler için yazılır (lib/cash-opening.mjs recordingHidden).
    recordingHidden(store, "cheque", params.id, () => bank.post({ user, module: "cheque", op: "delete", prev: { chequeId: params.id }, write: () => {
      const cheque = chequeRow(params.id);
      collections.assertNotDeposited(cheque, "silinemez");
      const history = eventsOf(cheque.id);
      if (history.length > 1) throw new HttpError(409, `Tahsil, ciro ya da ödeme yapılmış ${kindName(cheque).toLocaleLowerCase("tr-TR")} silinemez. Önce işlemleri geri alın.`);
      const archive = invoiceArchiveOf(cheque);
      if (archive) throw new HttpError(409, archiveLockText(archive, "silinemez"), { code: "invoice-linked", invoiceId: cheque.invoiceId, archive });
      if (cheque.invoiceId) throw new HttpError(409, `Bu evrak ${cheque.invoiceNumber || "bir fatura"} ile kaydedildi; silmek için faturayı iptal edin.`, { code: "invoice-linked", invoiceId: cheque.invoiceId });
      // v2.0.26 (A6): kapanmış dönemde alınan/verilen evrak silinmez (portföy ve cari etkisi kilitli mizandadır).
      period?.assertOpen(cheque.issueDate, "Bu çek/senet");
      const effects = effectsOf(history[0]);
      const place = placeOf(effects);
      revertEffects(effects, user);
      store.run("UPDATE cheque_events SET effects_json = ? WHERE id = ?", JSON.stringify({ reverted: effects.length > 0, ...(place ? { place } : {}) }), history[0].id);
      store.run("UPDATE cheques SET deleted_by = ?, deleted_at = ? WHERE id = ?", user.id, now(), cheque.id);
      audit(user, "cheque.deleted", cheque.id, { serialNo: cheque.serialNo, amount: cheque.amount, dueDate: cheque.dueDate, direction: cheque.direction, instrument: cheque.instrument, accountName: cheque.accountName || cheque.drawer || "" });
      result = { id: cheque.id, touched: settled(user, effects, place?.at, `${kindName(cheque)} silindi`) };
    } }));
    changed(user, { chequeId: result.id, ...result.touched });
    ok(res, { id: result.id });
  });

  // ---------- PDF ve Excel ----------
  const filterText = query =>
    [
      query.direction ? DIRECTIONS[query.direction] : "",
      STATUSES[query.status]?.label || { open: "Açık", closed: "Kapanmış", overdue: "Vadesi Geçmiş", soon: "7 Gün İçinde", deposited: "Bankada Tahsilde" }[query.status] || "",
      query.from || query.to ? `vade ${query.from ? dayText(query.from) : "…"} – ${query.to ? dayText(query.to) : "…"}` : "",
      query.q ? `“${query.q}”` : "",
    ]
      .filter(Boolean)
      .join(" · ");
  router.get("/api/workspace/cheques/liste.pdf", async ({ req, res, url }) => {
    const user = requireReader(req);
    const query = listQuery(url.searchParams);
    const data = list(user, query);
    const rows = data.cheques.slice(0, PDF_ROWS);
    const pdf = tablePdf({
      now: clock(),
      title: "Çek / Senet Portföyü",
      subtitle: [filterText(query) || "Tüm evrak", `${data.cheques.length} kayıt`, data.cheques.length > PDF_ROWS ? "ilk 20.000 satır (tamamı Excel'de)" : ""].filter(Boolean).join(" · "),
      headers: ["Vade", "Yön", "Tür", "No", "Banka", "Kimden / Kime", "Durum", "Tutar"],
      types: ["", "", "", "", "", "", "", "money"],
      rows: rows.map(row => [dayText(row.dueDate), row.directionLabel, row.instrumentLabel, row.serialNo, row.bank, row.status === "endorsed" ? `${row.party} → ${row.endorseAccountName}` : row.party, row.statusLabel, tl(row.amount)]),
      summary: [
        ["Listelenen", `${data.listed.count} · ${data.listed.in && data.listed.out ? `alınan ${tl(data.listed.in)} · verilen ${tl(data.listed.out)}` : tl(data.listed.amount)}`],
        ["Portföyde (alınan)", `${data.summary.in.open.count} · ${tl(data.summary.in.open.amount)}`],
        ["Bankada Tahsilde", `${data.summary.deposited.count} · ${tl(data.summary.deposited.amount)}`],
        ["Ödenecek (verilen)", `${data.summary.out.open.count} · ${tl(data.summary.out.open.amount)}`],
      ],
      ...header.pdf(),
      userName: user.display_name || user.username || "",
    });
    audit(user, "cheque.exported", "pdf", { count: rows.length });
    sendBuffer(res, pdf, { type: "application/pdf", name: "Cek-Senet-Portfoyu.pdf", inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/workspace/cheques/export.xlsx", async ({ req, res, url }) => {
    const user = requireReader(req);
    const query = listQuery(url.searchParams);
    const data = list(user, query);
    const money = value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0);
    const columns = ["Vade", "Yön", "Tür", "Seri No", "Banka / Şube", "Keşideci / Lehtar", "Cari", ...(seesPlans(user) ? ["Taksit Kartı"] : []), "Ciro Edilen", "Alış / Veriliş", "Durum", "Durum Tarihi", "Tutar", "Açıklama"];
    const rows = data.cheques.map(row => ({ Vade: dayText(row.dueDate), Yön: row.directionLabel, Tür: row.instrumentLabel, "Seri No": row.serialNo, "Banka / Şube": row.bank, "Keşideci / Lehtar": row.drawer, Cari: row.accountName, "Taksit Kartı": row.planName, "Ciro Edilen": row.endorseAccountName, "Alış / Veriliş": dayText(row.issueDate), Durum: row.statusLabel, "Durum Tarihi": dayText(row.statusDate), Tutar: money(row.amount), Açıklama: row.note }));
    const buffer = buildXlsx([{ name: "Çek-Senet", columns, rows }], { now: clock(), title: "Çek / Senet Portföyü" });
    audit(user, "cheque.exported", "xlsx", { count: rows.length });
    sendBuffer(res, buffer, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: "Cek-Senet-Portfoyu.xlsx", inline: false });
  });

  // Tek evrak (statik yollardan — liste.pdf, export.xlsx — sonra kaydedilir).
  router.get("/api/workspace/cheques/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "cheques.view");
    ok(res, detail(params.id, user));
  });

  // ---------- Excel / Google Sheets'ten toplu alım ----------
  // Açılış portföyü: evrak portföye (alınan) ya da ödenecekler listesine (verilen) girer. Varsayılan olarak cari
  // bakiyelerine DOKUNULMAZ (cari bakiyeleri Excel'den ayrıca yüklendiyse çek iki kez düşülmesin); "carilere işle"
  // seçilirse alınan/verilen hareketi carilere yazılır. Kapanmış (tahsil edildi, ödendi, ciro, karşılıksız) satırlar alınmaz.
  router.post("/api/workspace/cheques/import/preview", async ({ req, res }) => {
    auth.requirePermission(req, "cheques.manage");
    const body = await readJson(req, { limit: 40_000_000 });
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = findHeaderRow(matrix, { mapper: mapChequeHeaders });
    if (headerAt < 0) throw new HttpError(400, "Sayfada başlık satırı bulunamadı.");
    const headers = matrix[headerAt].map(sanitizeCell);
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    const roles = body.roles && typeof body.roles === "object" ? body.roles : inferRolesByValues(headers, rows, mapChequeHeaders(headers), "cheque");
    ok(res, { headerAt, headers, roles, rows: matrix.length - headerAt - 1, gate: validateRows(headers, rows, roles, "cheque", { headerAt }) });
  });
  // 2.4.8 I1: kalıcı istek kimliği (lib/import-request.mjs; kapsam "cheque.import"): yanıt kaybolup yeniden "Portföye Al"a basılınca no'suz evrak ve
  // "Cariye işle"nin cari / yevmiye etkisi ikinci kez yazılmaz, ilk yüklemenin raporu döner (replayed). Denetim ve kayıt yüklemenin işleminde.
  router.post("/api/workspace/cheques/import", async ({ req, res }) => {
    const user = auth.requirePermission(req, "cheques.manage");
    const body = await readJson(req, { limit: 40_000_000 });
    const ticket = imports.ticket(req, body, user, IMPORT_SCOPES.cheques);
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = Math.max(0, Math.trunc(Number(body.headerAt) || 0));
    const headers = (matrix[headerAt] || []).map(sanitizeCell);
    const roles = body.roles && typeof body.roles === "object" ? body.roles : {};
    const columnOf = role => {
      const found = Object.entries(roles).find(([, value]) => value === role);
      return found ? Number(found[0]) : -1;
    };
    const col = Object.fromEntries(["direction", "instrument", "serial", "bank", "drawer", "amount", "due", "issue", "status", "note"].map(role => [role, columnOf(role)]));
    if (col.amount < 0) throw new HttpError(400, "Tutar kolonunu seçin.");
    if (col.due < 0) throw new HttpError(400, "Vade tarihi kolonunu seçin.");
    const defaultDirection = body.direction === "out" ? "out" : "in";
    const post = body.post === true;
    const cell = (row, index) => (index >= 0 ? sanitizeCell(row[index]) : "");
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    const report = { created: 0, ids: [], skipped: [], skippedTotal: 0, linked: 0, posted: 0, closed: 0, truncated: Math.max(0, matrix.length - headerAt - 1 - MAX_IMPORT) };
    const skip = (index, reason) => {
      report.skippedTotal += 1;
      if (report.skipped.length < 500) report.skipped.push({ row: headerAt + index + 2, reason });
    };
    // Cari eşleşmesi: keşideci/lehtar adı ile birebir aynı adlı TEK cari (şüphede bağlanmaz).
    // 2.5.0 S223 = A / S228 = A (routes/accounts.mjs matchName): önce bugünkü (NOCASE) karşılaştırma; hiç cari bulamazsa Türkçe katlamalı aynı ad
    // (yükleme başına tek ad haritası). Önbellek ADIN KENDİSİYLE: iki yazımın sonucu ayrı olabilir (önceden Türkçe küçük harf anahtarı, NOCASE sorgusu —
    // aynı dosyada 'AHMET YILMAZ' ile 'Ahmet Yılmaz' ilk satırın sonucunu paylaşıyordu).
    const accountByName = new Map();
    // S231 (hız; davranış aynen): yüklemenin keşideci / lehtar adları önceden bilinir → ad haritası yalnız bu adlarla (routes/accounts.mjs personIndexFor;
    // cariler tek metin olarak okunur). Ölçülen neden: S223'ün haritası bütün carileri satır satır katlıyordu ('hepsi yeni ad' çek 500'de ~8 ms).
    const drawers = col.drawer >= 0 ? rows.filter(Array.isArray).map(row => cell(row, col.drawer).slice(0, 160)) : [];
    const people = accounts()?.personIndexFor ? accounts().personIndexFor(drawers) : accounts()?.personIndex ? accounts().personIndex() : null;
    const findAccount = name => {
      if (!name) return "";
      if (!accountByName.has(name)) {
        if (accounts()?.matchName) accountByName.set(name, accounts().matchName(name, people));
        else {
          const found = store.all("SELECT id FROM accounts WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE LIMIT 2", name);
          accountByName.set(name, found.length === 1 ? found[0].id : "");
        }
      }
      return accountByName.get(name);
    };
    const seen = new Set();
    const replayed = store.tx(() => {
      const prior = imports.replay(ticket);
      if (prior) return prior;
      rows.forEach((row, index) => {
        if (!Array.isArray(row) || !row.some(value => sanitizeCell(value))) return;
        const amount = parseAmount(cell(row, col.amount));
        if (!Number.isFinite(amount) || amount <= 0) return skip(index, "Tutar okunamadı");
        const due = parseDay(cell(row, col.due));
        if (!due) return skip(index, "Vade tarihi okunamadı");
        const status = parseStatus(cell(row, col.status));
        if (status && status !== "open") {
          report.closed += 1;
          return skip(index, "Kapanmış evrak (tahsil edildi / ödendi / ciro / karşılıksız); portföye alınmadı");
        }
        const direction = col.direction >= 0 ? parseDirection(cell(row, col.direction), defaultDirection) : defaultDirection;
        const drawer = cell(row, col.drawer).slice(0, 160);
        const accountId = findAccount(drawer);
        const serialNo = cell(row, col.serial).slice(0, 60);
        const bank = cell(row, col.bank).slice(0, 120);
        const instrument = col.instrument >= 0 ? parseInstrument(cell(row, col.instrument), "cheque") : body.instrument === "note" ? "note" : "cheque";
        if (!drawer && !accountId) return skip(index, direction === "in" ? "Keşideci / borçlu boş" : "Lehtar boş");
        const key = `${direction}|${instrument}|${serialNo}|${bank.toLocaleLowerCase("tr-TR")}`;
        if (serialNo && (seen.has(key) || store.get("SELECT 1 AS found FROM cheques WHERE deleted_at IS NULL AND serial_no = ? AND direction = ? AND instrument = ? AND bank = ? COLLATE NOCASE", serialNo, direction, instrument, bank))) return skip(index, `No ${serialNo} zaten kayıtlı`);
        seen.add(key);
        const issue = parseDay(cell(row, col.issue)) || today();
        // v2.0.26 (A6): alış/veriliş tarihi ileri tarihli ya da kapatılmış dönemde olan satır nedeniyle atlanır (tek tek
        // girişteki kuralın aynısı; bütün aktarım kapıda geri alınmasın).
        const issueLabel = direction === "in" ? "Alış Tarihi" : "Veriliş Tarihi";
        if (issue > today()) return skip(index, `${issueLabel} ileri tarihli (${dayText(issue)}); ileri tarihli hareket girilmez`);
        // 2.5.2 D4a tur 2 (BM-DKDV (3); eksik yol — Excel / Sheets çek yüklemesi): devredilmiş yıla (≤ devir tabanı) düşen satır nedeniyle atlanır (aktarımın kalanı yazılır).
        const devirBase = period?.devirBase?.() || "";
        if (devirBase && issue <= devirBase) return skip(index, `${issueLabel} (${dayText(issue)}) devredilmiş yılda; ${devirBase.slice(0, 4)} yılı ${dayText(devirBase)} tarihinde devredildi, o günler bu dosyada kapalıdır (hareketleri arşivde). Devirden önce alınan evrak devirle gelir; tarih ${dayText(nextDayOfBase(devirBase))} ya da sonrası olmalı`);
        const lock = period?.lockedUntil?.() || "";
        if (lock && issue <= lock) return skip(index, `${issueLabel} (${dayText(issue)}) kapatılmış (kilitli) dönemde; ${dayText(lock)} ve öncesine evrak girilmez`);
        const input = { direction, instrument, amount: roundMoney(amount), issueDate: issue, dueDate: due, accountId, planId: "", itemId: "", drawer, serialNo, bank, note: cell(row, col.note).slice(0, 500) };
        const created = insertCheque(user, input, { post: post && Boolean(accountId), eventNote: post && accountId ? "" : OPENING_PORTFOLIO_NOTE });
        report.created += 1;
        // 2.5.0 Ç5-A: açılan evrakların kimlikleri (ilk 500; yanıta ek alan — kâhin sürücüsü ve ekran karşılıksız / açılış evrakını bununla bulur).
        if (report.ids.length < 500) report.ids.push(created.id);
        if (accountId) report.linked += 1;
        if (created.effects.length) report.posted += 1;
      });
      audit(user, "cheque.imported", "import", { created: report.created, skipped: report.skippedTotal, post, file: limited(body.fileName, 200, "Dosya adı") });
      imports.remember(ticket, report);
      return null;
    });
    if (replayed) return ok(res, replayed);
    publish(user, { kind: "cheques" });
    if (post && report.posted) publish(user, { kind: "accounts" });
    ok(res, report);
  });

  // ---------- Diğer modüller için ----------
  // Kasa (v2.1.0, K5): tahsil edilen alınan evrak (giriş), ödenen verilen evrak (çıkış) tek kaynaktan (lib/bank/money-lines.mjs, kaynak 8)
  // okunur; silinen evrakın olayları düşer.
  // ANLIK DURUM ve nakit akışı: açık evrak (portföydeki alınan, ödenecek verilen).
  const openRows = () => store.all(`${CHEQUE_SQL} WHERE c.deleted_at IS NULL AND c.status IN ('portfolio', 'pending')`);
  const summary = (day = today()) => portfolioSummary(store.all("SELECT direction, status, amount, due_date AS dueDate FROM cheques WHERE deleted_at IS NULL"), day);
  // expected (v2.2.0, plan §3.14; Nakit Akış ve Vade Takip): bankada tahsildeki evrak vade + hesabın iş günü takvimiyle beklenir (vade hafta
  // sonu ya da tatile düşerse sonraki iş günü; vadeden sonra verildiyse veriliş gününden). KARAR: hesap kartında valör alanı yok (plan §5.2);
  // "hesabın valörü" Banka Ayarları'ndaki iş günü takvimidir (bank.businessDayOf). Öbür okuyucular (yaşlandırma, vade dağılımı) vadeyi kullanır.
  // Tahsildeki evrakın beklenen günü: vade (vadeden sonra verildiyse veriliş günü) + iş günü takvimi. Nakit Akış, Vade Takip, zil ve takvim tek
  // kuraldan okur (doğrulama T5: zil/takvim önceden vadeyi ve "Tahsil Edilecek" adını gösteriyordu).
  const depositsOf = () => {
    const pending = collections.pendingMap();
    const shift = pending.size && bank?.businessDayOf ? bank.businessDayOf() : null;
    const of = row => (row.direction === "in" && row.status === "portfolio" ? pending.get(row.id) || null : null);
    const expectedOf = (row, deposit) => {
      // 2.5.2 D4a TUR 6 (İş 7): beklenen tahsil günü gösterilen verilme gününden (devirli = devirsiz).
      const given = deposit.shownDate || deposit.givenDate;
      const base = given > row.dueDate ? given : row.dueDate;
      return shift ? shift(base) : base;
    };
    return { of, expectedOf };
  };
  const flows = ({ expected = false } = {}) => {
    const deposits = expected ? depositsOf() : null;
    return openRows().map(row => {
      const deposit = deposits ? deposits.of(row) : null;
      return {
        date: deposit ? deposits.expectedOf(row, deposit) : row.dueDate,
        direction: row.direction === "out" ? "out" : "in",
        amount: row.amount,
        source: row.instrument === "note" ? "note" : "cheque",
        // Plan §8.9 "Akış kaynakları: … Tahsildeki Çek" (doğrulama T6): kaynak özeti (bySource) ve PDF/Excel kaynak kolonu tahsildeki evrakı ayrı
        // sayar (flow "deposit"). source çek/senet kalır: Vade Takip süzgeci ve ekrandaki kaynak etiketi bugünkü gibi çalışır.
        ...(deposit ? { flow: "deposit" } : {}),
        label: `${row.direction === "out" ? "Verilen" : "Alınan"} ${INSTRUMENTS[row.instrument].toLocaleLowerCase("tr-TR")}${row.serialNo ? ` · No ${row.serialNo}` : ""}${row.bank ? ` · ${row.bank}` : ""}${deposit ? ` · Bankada Tahsilde · ${deposit.bankName || deposit.accountName}` : ""}`,
        party: party(row),
        phone: row.accountPhone,
        ref: { type: "cheque", id: row.id },
        // MM6 (2.4.3): verilen evrakın Çek Hesabı / ödeme hesabı (Banka Nakit Akış Raporu vadesinde o hesaptan çıkış sayar).
        ...(row.direction === "out" && row.bankAccountId ? { bankAccountId: row.bankAccountId } : {}),
        ...(deposit ? { dueDate: row.dueDate, bankAccountId: deposit.bankAccountId } : {}),
      };
    });
  };
  // Tahsilat takvimi ve bildirimler: vadesi geçen, bugün ve 7 gün içinde gelecek açık evrak.
  function dueItems(day = today()) {
    const deposits = depositsOf();
    return openRows()
      .map(row => {
        // Bankada tahsildeki evrak (plan §3.14, §8.9): beklenen gün vade + iş günü takvimi (Vade Takip ve Nakit Akış ile aynı), adı "Bankada Tahsilde".
        const deposit = deposits.of(row);
        const date = deposit ? deposits.expectedOf(row, deposit) : row.dueDate;
        return { row, deposit, date, due: dueState(date, day) };
      })
      .filter(({ due }) => due.state !== "later")
      .map(({ row, deposit, date, due }) => ({
        id: `cheque|${row.id}`,
        source: "cheque",
        chequeId: row.id,
        direction: row.direction,
        person: party(row),
        caseNo: "",
        caseKey: "",
        tab: "",
        label: deposit
          ? `Bankada Tahsilde ${INSTRUMENTS[row.instrument].toLocaleLowerCase("tr-TR")}${row.serialNo ? ` No ${row.serialNo}` : ""} · ${deposit.bankName || deposit.accountName}`
          : `${row.direction === "out" ? "Ödenecek" : "Tahsil Edilecek"} ${INSTRUMENTS[row.instrument].toLocaleLowerCase("tr-TR")}${row.serialNo ? ` No ${row.serialNo}` : ""}`,
        kind: "date",
        dueDate: date,
        dueText: dayText(date),
        amount: row.amount,
        partial: false,
        days: due.days,
        state: due.state === "today" ? "today" : due.state === "overdue" ? "overdue" : "upcoming",
      }));
  }
  // Tahsil kayıtları da (Bankaya Tahsile Ver / Geri Al çekin satırını değiştirmez): zil ve takvimin önbelleği tahsile verince yenilenir; tahsildeki
  // evrak varken Banka Ayarları'nın iş günü takvimi ve hesabın adı da izdedir (lib/bank/collections.mjs collectionsFingerprint).
  const fingerprint = () => {
    const row = store.get("SELECT (SELECT COUNT(*) || '/' || COALESCE(MAX(created_at), '') FROM cheque_events) AS e, (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') || '/' || COUNT(deleted_at) FROM cheques) AS c");
    return `${row.e}|${row.c}|${collectionsFingerprint(store)}`;
  };
  // Cari silinmeden önce: bu cariye bağlı (alındığı/verildiği ya da ciro edildiği) silinmemiş evrak sayısı.
  const countForAccount = accountId => store.get("SELECT COUNT(*) AS n FROM cheques WHERE deleted_at IS NULL AND (account_id = ? OR endorse_account_id = ?)", accountId, accountId).n;
  const countForPlan = planId => store.get("SELECT COUNT(*) AS n FROM cheques WHERE deleted_at IS NULL AND plan_id = ?", planId).n;
  // Silinenler (routes/trash.mjs).
  const deletedList = () =>
    store.all("SELECT c.id, c.direction, c.instrument, c.serial_no AS serialNo, c.amount, c.due_date AS dueDate, c.drawer, COALESCE(a.name, '') AS accountName, c.deleted_at AS deletedAt, c.deleted_by AS actorId, COALESCE(u.display_name, '') AS actorName FROM cheques c LEFT JOIN accounts a ON a.id = c.account_id LEFT JOIN users u ON u.id = c.deleted_by WHERE c.deleted_at IS NOT NULL AND c.invoice_id = ''").map(item => ({
      id: `cheque:${item.id}`,
      kind: "cheque",
      title: `${DIRECTIONS[item.direction]} ${INSTRUMENTS[item.instrument].toLocaleLowerCase("tr-TR")}${item.serialNo ? ` No ${item.serialNo}` : ""} · ${item.accountName || item.drawer}`,
      detail: `${tl(item.amount)} · vade ${dayText(item.dueDate)}`,
      deletedAt: item.deletedAt,
      actorId: item.actorId,
      actorName: item.actorName,
      restorable: true,
      note: "Portföye geri döner; cari/taksit hareketi yeniden yazılır.",
    }));
  function restoreDeleted(user, id) {
    const raw = store.get(`${CHEQUE_SQL.replace("AND a.deleted_at IS NULL", "")} WHERE c.id = ? AND c.deleted_at IS NOT NULL`, id);
    if (!raw) throw new HttpError(404, "Bu evrak zaten geri yüklenmiş.");
    let effects = [];
    let touched = {};
    let dropped = null;
    // v2.0.26 (A6): kapanmış dönemde alınan/verilen evrak geri yüklenmez (silmedeki kuralın aynısı). Gözden geçirme G5: ileri
    // alış/veriliş tarihli eski evrak da (2.0.25 girebiliyordu) nedenli 400 alır; cari satırı yeni kimlikle ileri tarihe yazılırdı.
    period?.restoreDate(raw.issueDate, "Bu çek/senet");
    bank.post({ user, module: "cheque", op: "restore", prev: { chequeId: raw.id }, write: () => {
      if (raw.accountId && !accounts()?.exists?.(raw.accountId)) throw new HttpError(409, "Evrakın carisi silinmiş. Önce cariyi geri yükleyin.");
      if (raw.serialNo && twinOf(raw)) {
        throw new HttpError(409, `${INSTRUMENTS[raw.instrument]} No ${raw.serialNo} bu arada yeniden girilmiş; ikisi aynı anda duramaz.`);
      }
      const first = store.get("SELECT id, kind, effects_json AS effectsJson, invoice_id AS invoiceId FROM cheque_events WHERE cheque_id = ? ORDER BY created_at, rowid LIMIT 1", raw.id);
      let undone = {};
      try {
        undone = JSON.parse(first?.effectsJson || "{}") || {};
      } catch {
        undone = {};
      }
      const cheque = { ...raw, planId: raw.planId && store.get("SELECT 1 AS found FROM plans WHERE id = ? AND deleted_at IS NULL", raw.planId) ? raw.planId : "" };
      const kind = initialEvent(raw.direction);
      effects = undone.reverted ? applyEffects(user, cheque, plannedEffects(cheque, kind, { date: raw.issueDate, note: noteFor(cheque, kind) }), { first: undone.place || null }) : [];
      // 2.4.4 UX18: Kapatılacak Fatura bağı, fatura hâlâ aynı carinin kaydedilmiş taksitsiz faturasıysa korunur; değilse bağsız döner ve söylenir
      // (cari hareketinin geri yüklenmesiyle aynı kural, routes/accounts.mjs restoreEntry).
      const bond = bondOf(raw, first);
      if (bond) {
        let kept = "";
        try {
          kept = invoiceBond(cheque, bond, user, { posted: effects.length > 0 });
        } catch {
          kept = "";
        }
        if (!kept) {
          dropped = { ...store.get("SELECT number, status, plan_id AS planId FROM invoices WHERE id = ?", bond), devir: devirBondReason(store, bond, "artık bu evrakla kapatılamadığı için"), bond };
          store.run("UPDATE cheque_events SET invoice_id = '' WHERE id = ?", first.id);
        }
      }
      if (first) store.run("UPDATE cheque_events SET effects_json = ? WHERE id = ?", JSON.stringify(effects), first.id);
      store.run("UPDATE cheques SET deleted_at = NULL, deleted_by = NULL, plan_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", cheque.planId, user.id, now(), raw.id);
      audit(user, "cheque.restored", raw.id, { serialNo: raw.serialNo, amount: raw.amount });
      touched = settled(user, effects, undone.place?.at, `${kindName(raw)} geri yüklendi`);
    } });
    changed(user, { chequeId: raw.id, ...touched });
    const restored = `${INSTRUMENTS[raw.instrument]}${raw.serialNo ? ` No ${raw.serialNo}` : ""} geri geldi.`;
    if (!dropped) return restored;
    const archived = !dropped.status && !dropped.devir ? archivedInvoiceOf(archiveYearsOf(companies, companyId), dropped.bond) : null;
    const number = dropped.number || archived?.number;
    const why = dropped.devir ? dropped.devir : archived ? `${archived.year} yılının dosyasında kaldığı için` : !dropped.status ? "silindiği için" : dropped.status === "cancelled" ? "iptal edildiği için" : dropped.status !== "issued" ? "kaydedilmiş olmadığı için" : dropped.planId ? "taksitli olduğu (kendi taksit kartıyla kapandığı) için" : "artık bu evrakla kapatılamadığı için";
    return `${restored} Kapatacağı ${number ? `${number} faturası` : "fatura"} ${why} faturaya bağlanmadı; otomatik kapamaya girer.`;
  }

  // v2.0.15: faturanın çek/senetle ödenen kısmı. Fatura ile aynı işlem bloğunda (store.tx) çağrılır:
  //   create : satışta müşteriden alınan evrak portföye girer (carinin borcu düşer = mahsup); alışta tedarikçiye
  //            verilen kendi evrakımız "ödenecek" olur (tedarikçi alacağı düşer).
  //   endorse: alışta portföydeki müşteri çeki tedarikçiye ciro edilir (tedarikçi alacağı düşer).
  //   voidFor: fatura iptalinde faturanın evrakı ve cirosu birebir geri alınır. Evrak bu arada tahsil, ciro ya da ödeme
  //            gördüyse iptal durdurulur (önce o işlem geri alınmalı; para gerçekten el değiştirmiştir).
  const invoiceCheques = {
    // previous (2.5.4): Düzenle'de aynı evrakın eski satırı. Çek kartında kabul edilmiş ve değişmeyen bilgi yeniden denetlenmez: hesap (keepAccount; pasife alınmış olabilir), fatura
    // tarihinden önceye düzeltilmiş vade, "Yine de" ile onaylanmış aynı no.
    create(user, body, { invoiceId, note = "", previous = null, keepAccount = false, first = null }) {
      const input = chequeAccountOf(coreInput(body, null, { dated: true }), body, keepAccount ? previous : null);
      const same = (...keys) => Boolean(previous) && keys.every(key => (previous[key] || "") === (input[key] || ""));
      if (input.dueDate < input.issueDate && !same("dueDate", "issueDate")) throw new HttpError(400, `${INSTRUMENTS[input.instrument]} vadesi (${dayText(input.dueDate)}) fatura tarihinden (${dayText(input.issueDate)}) önce olamaz.`, { code: "cheque-due-before-issue" });
      const result = insertCheque(user, input, { invoiceId, effectNote: note, first });
      return { ...result, newNo: same("instrument", "serialNo", "bank") ? null : input };
    },
    // Aynı no denetimi: faturanın bütün evrakı yazıldıktan sonra, yalnız yeni ya da no'su değişen satırlar için. Satır satır bakılınca, no'su değişen çek kendisinden sonra yazılacak kardeşini görmüyordu.
    assertDistinct(created) {
      for (const { id, newNo } of created) if (newNo) assertUnique(newNo, id);
    },
    endorse(user, chequeId, { accountId, date, invoiceId, note = "", first = null }) {
      const cheque = chequeRow(chequeId);
      const rule = transition(cheque, "endorse");
      if (!rule.ok) throw new HttpError(409, rule.reason, { code: "cheque-not-in-portfolio" });
      collections.assertNotDeposited(cheque, "ciro edilemez");
      if (cheque.direction !== "in") throw new HttpError(409, "Yalnız alınan (portföydeki) evrak ciro edilir.");
      if (date < cheque.issueDate) throw new HttpError(400, `Ciro tarihi, evrakın alış tarihinden (${dayText(cheque.issueDate)}) önce olamaz.`, { code: "cheque-endorse-before-receive" });
      if (accountId === cheque.accountId) throw new HttpError(400, "Çek, alındığı cariye ciro edilemez.");
      const history = eventsOf(cheque.id);
      const planned = plannedEffects({ ...cheque }, "endorse", { date, note: noteFor(cheque, "endorse", note), endorseAccountId: accountId, receiveEffects: effectsOf(history.find(event => event.kind === "receive")) });
      const effects = applyEffects(user, cheque, planned, { first });
      writeEvent(user, cheque, { kind: "endorse", date, amount: cheque.amount, accountId, fromStatus: cheque.status, toStatus: rule.to, note, effects, invoiceId });
      store.run("UPDATE cheques SET status = ?, status_date = ?, endorse_account_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", rule.to, date, accountId, user.id, now(), cheque.id);
      return { id: cheque.id, amount: cheque.amount, effects };
    },
    voidFor(user, invoiceId) {
      const touched = { accountIds: [], chequeIds: [] };
      // Önce ciro olayları (portföydeki eski evrak faturayla ciro edildiyse): olay evrakın son olayı olmalı.
      for (const event of store.all("SELECT ev.id, ev.cheque_id AS chequeId FROM cheque_events ev WHERE ev.invoice_id = ? AND ev.kind = 'endorse'", invoiceId)) {
        const cheque = chequeRow(event.chequeId);
        const history = eventsOf(cheque.id);
        const last = history.at(-1);
        if (last.id !== event.id) throw new HttpError(409, `Faturayla ciro edilen ${title(cheque)} sonradan ${EVENT_LABELS[last.kind]?.toLocaleLowerCase("tr-TR") || "işlem gördü"}; önce o işlemi Çek/Senet'ten geri alın.`, { code: "cheque-moved", chequeId: cheque.id });
        const effects = effectsOf(last);
        revertEffects(effects, user);
        store.run("DELETE FROM cheque_events WHERE id = ?", last.id);
        store.run("UPDATE cheques SET status = ?, status_date = ?, endorse_account_id = '', updated_by = ?, updated_at = ? WHERE id = ?", last.fromStatus, history.at(-2).date, user.id, now(), cheque.id);
        touched.accountIds.push(...touchedBy(effects).accountIds);
        touched.chequeIds.push(cheque.id);
      }
      // Faturayla açılan evrak: yalnız ilk olayı (alındı/verildi) varsa geri alınır ve kaldırılır.
      for (const row of store.all("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", invoiceId)) {
        const cheque = chequeRow(row.id);
        collections.assertNotDeposited(cheque, "fatura iptal edilemez ya da düzenlenemez");
        const history = eventsOf(cheque.id);
        if (history.length > 1) throw new HttpError(409, `Faturayla ${cheque.direction === "in" ? "alınan" : "verilen"} ${title(cheque)} ${STATUSES[cheque.status]?.label?.toLocaleLowerCase("tr-TR") || "işlem gördü"}; önce o işlemi Çek/Senet'ten geri alın.`, { code: "cheque-moved", chequeId: cheque.id });
        const effects = effectsOf(history[0]);
        revertEffects(effects, user);
        store.run("UPDATE cheque_events SET effects_json = ? WHERE id = ?", JSON.stringify({ reverted: effects.length > 0, invoiceCancelled: true }), history[0].id);
        store.run("UPDATE cheques SET deleted_by = ?, deleted_at = ? WHERE id = ?", user.id, now(), cheque.id);
        touched.accountIds.push(...touchedBy(effects).accountIds);
        touched.chequeIds.push(cheque.id);
      }
      return touched;
    },
    // 2.5.8 (S-258-31 = A): silinen faturanın evrakı geri dönebilir mi; dönemezse nedeni. own: faturayla açılmış evrak (yoksa faturayla ciro edilmiş müşteri evrakı).
    restoreBlock(chequeId, { own = false } = {}) {
      const row = store.get("SELECT * FROM cheques WHERE id = ?", chequeId);
      if (!row) return "belgenin çeki / senedi artık yok. Faturayı yeniden girin.";
      const name = `${INSTRUMENTS[row.instrument]}${row.serial_no ? ` No ${row.serial_no}` : ""}`;
      if (own) {
        const twin = row.serial_no && twinOf({ serialNo: row.serial_no, direction: row.direction, instrument: row.instrument, bank: row.bank, bankAccountId: row.bank_account_id }, row.id);
        return twin ? `${name} bu arada yeniden girilmiş. Yeniden girilen evrakı Çek/Senet'ten silin, sonra faturayı geri yükleyin.` : "";
      }
      const last = eventsOf(row.id).at(-1);
      const pending = collections.pendingMap().has(row.id);
      if (row.deleted_at) return `faturayla ciro edilen ${name} bu arada silinmiş. Önce evrakı geri yükleyin.`;
      if (row.status === "portfolio" && !pending) return "";
      return `faturayla ciro edilen ${name} bu arada işlem gördü (${pending ? "bankaya tahsile verildi" : EVENT_LABELS[last?.kind]?.toLocaleLowerCase("tr-TR") || "durumu değişti"}). Önce o işlemi Çek/Senet'ten geri alın.`;
    },
    forInvoice: invoiceId => store.all(`${CHEQUE_SQL} WHERE c.deleted_at IS NULL AND (c.invoice_id = ? OR c.id IN (SELECT cheque_id FROM cheque_events WHERE invoice_id = ? AND kind = 'endorse'))`, invoiceId, invoiceId).map(row => shapeRow(row)),
    // Faturayla kaydedilen evrakın bugünkü hâli, yazılış sırasıyla (Düzenle formu): vade, no, banka, keşideci, açıklama ve hesap evrakın kendi kartından düzeltilebilir.
    ownFor: invoiceId => store.all(`${CHEQUE_SQL} WHERE c.deleted_at IS NULL AND c.invoice_id = ? ORDER BY c.rowid`, invoiceId),
    // Ciro için seçilebilecek portföy evrakı (alış faturasının ödeme bölümü).
    // v2.2.0: bankada tahsildeki evrak ciro edilmez (seçicide görünmez).
    portfolio: () => {
      const pending = collections.pendingMap();
      return store.all(`${CHEQUE_SQL} WHERE c.deleted_at IS NULL AND c.direction = 'in' AND c.status = 'portfolio' ORDER BY c.due_date`).filter(row => !pending.has(row.id)).map(row => shapeRow(row, today(), null));
    },
    publish: (user, { accountIds = [], chequeIds = [] } = {}) => {
      for (const chequeId of new Set(chequeIds)) publish(user, { kind: "cheques", chequeId });
      changed(user, { accountIds });
    },
  };

  return { summary, flows, dueItems, fingerprint, countForAccount, countForPlan, deletedList, restoreDeleted, list, detail, invoiceCheques };
}
