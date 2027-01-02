// Cari (v2.0.6): Operasyon Merkezi'ndeki müşteri/tedarikçi kartları. Her sektöre uyar (öğrenci, veli, sakin, hasta,
// müşteri, firma); fatura ve KDV yoktur. Cari merkezdedir: taksit kartları bir cariye aittir (plans.account_id) ve
// carinin defterinde görünür. Hareketler: borç yaz, alacak yaz, tahsilat (Kasa'ya giriş), ödeme (Kasa'dan çıkış).
// Excel'den toplu alım: bilinen kolonlar (ad, telefon, adres, kayıt tarihi, grup…) alanlara, kalan her kolon kartta
// aynı adla "ek alan" olur; taksit sorulmaz. Toplu taksitlendirme: seçilen carilere tek seferde taksit kartı.
// Hesap kuralı server/lib/accounts.mjs içinde (saf, testli); burada doğrulama, kayıt ve yetki vardır.
import { assertNotDevirRow, devirRunOf } from "../lib/devir/kurallar.mjs";
import { DEVIR_TARGETS, devirIletisi } from "../lib/devir/iletiler.mjs";
import { archiveYearsOf, withArchiveDb } from "../lib/devir/archive-invoices.mjs";
import { shareRemaining } from "../lib/devir/doubtful-piece.mjs";
import { hasHistory, historyRows } from "../lib/devir/history.mjs";
import { archivedInvoiceOf, carriedInvoiceOf, devirBondReason, openReopened, withOriginalPayables } from "../lib/devir/open-items.mjs";
import { createHash, randomUUID } from "node:crypto";
import { methodInput } from "../lib/pay-method.mjs";
import { SKIP_LATER, doubtfulKeepOf, doubtfulSkipOf } from "../lib/doubtful-gl.mjs";
import { negativeConfirmed } from "../lib/bank/module-ref.mjs";
import { posMetaOf } from "../lib/bank/pos.mjs";
import { doubtfulState, ledgerBalanceMinor, pastWriteOffs, writeOffBalanceGuard } from "../lib/bank/doubtful.mjs";
import { ADVANCE_LABEL, assertExpenseAllowed, createExpensePayment, expenseCodeOf, isAdvanceItem } from "../lib/expense-payment.mjs";
import { EXPENSE_CHOICES, expenseLabel, isExpenseCode } from "../lib/expense-pairs.mjs";
import { ACCOUNT_TYPES, ENTRY_KINDS, TYPE_DEFAULT, accountLedger, accountTypeKey, balanceSide, classifyAccountType, closeDaySql, devirClosedAtK, isAccountType, isDevirCardEntry, mapAccountHeaders, waivedOf, waivesSql } from "../lib/accounts.mjs";
import { createAccountLines } from "../lib/account-lines.mjs";
import { itemNumbers, numbersOfPlans, planItemNumbers, shownLines, withNo } from "../lib/plan-item-no.mjs";
import { COLLECTION_LABELS, COLLECTION_WAYS, PERIOD_LABELS, addCollected, collectionsByAccount, emptyCollected, periodOf, withOpening } from "../lib/account-collections.mjs";
import { NO_GROUP, matchesGroup } from "../lib/account-groups.mjs";
import { HttpError, limited, ok, readJson, sendBuffer, text } from "../lib/http.mjs";
import { matrixText, parseAmount, roundMoney } from "../lib/money.mjs";
import { canUser, seesPlans } from "../lib/permissions.mjs";
import { receiptPdf } from "../lib/plan-report.mjs";
import { dayText, isoDay, parseDay } from "../lib/plans.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { tablePdf, tl } from "../lib/report-pdf.mjs";
import { statementData, statementFileName, statementPdf } from "../lib/statement-pdf.mjs";
import { readSheetMatrices } from "../lib/sheets.mjs";
import { DUE_WINDOW } from "../lib/insight/dues.mjs";
import { calendarState, withPosRefunds } from "../lib/obligation-queue.mjs";
import { createObligationInput, lockPrintOf } from "../lib/obligation-input.mjs";
import { inferRolesByValues, findHeaderRow, sanitizeCell, validateRows } from "../lib/import-gate.mjs";
import { buildXlsx } from "../lib/xlsx-write.mjs";
import { ANONYMOUS_TCKN, RETAIL_NAME, classifyTaxId, isRetailName, isValidIban, isValidMersis, normalizeIban } from "../lib/tax-id.mjs";
import { systemClock } from "../lib/clock.mjs";
import { IMPORT_SCOPES, createImportRequests } from "../lib/import-request.mjs";
import { accountMovements, movementBlockText } from "../lib/account-movements.mjs";
import { assertRowVersion, rowVersion } from "../lib/row-version.mjs";
import { restoredOpeningReview } from "../lib/ledger-opening.mjs";
import { recordingHidden } from "../lib/cash-opening.mjs";
import { foldPersonName, foldedNameIndex, foldedNameLookup } from "../lib/names.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = value => DATE.test(value) && !Number.isNaN(new Date(value).getTime());
// 2.4.5 madde 6: Vade Tarihi / Beklenen Ödeme Tarihi takvimde gerçek gün olmalı (2026-02-30 gibi kayan gün reddedilir).
// (Kâhin 2.4.5 c6b v3: "2026-13-01" geçersiz Date'tir — toISOString atar; önce sayı denetlenir, 500 yerine 400.)
const realDay = value => {
  if (!DATE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
};
// Tek seferde en çok bu kadar satır (100 bin cari ~ 7 sn); fazlası raporda "kesildi" olarak bildirilir.
const MAX_IMPORT = 250_000;
const MAX_FIELDS = 60;
const EPS = 0.005;
const KIND_TEXT = { debt: "Borç", credit: "Alacak", in: "Tahsilat", out: "Ödeme" };
// Türkçe sıralama: Intl.Collator, localeCompare'den kat kat hızlıdır (200 bin caride saniyeler yerine yüz ms).
const collator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });

const MONEY_FORMAT = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function registerAccountRoutes(router, { store, bank, auth, audit, events, trash, config = {}, dataset = null, cash = null, period = null, plans = () => null, stock = () => null, cheques = () => null, invoices = () => null, bankModule = () => null, doubtful = () => null, offers = () => null, returnRecut = () => null, now: clock = systemClock, companies = null, companyId = "" }) {
  const invoiceModule = () => (typeof invoices === "function" ? invoices() : invoices) || null;
  // İş saati (v2.1.0): context.now (config.now); sahte saatli testlerde de tek kaynak.
  const now = () => clock().toISOString();
  const today = () => isoDay(clock());
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const office = () => store.setting("office.name", "");
  // 2.4.5 madde 6c: rapor / ekstre PDF başlığı Tabela Adı ayarından (boşsa bugünkü unvan); makbuz ve belge unvanı değişmez.
  const header = createReportHeader({ store });
  const currentSource = () => (dataset?.currentKey ? dataset.currentKey() : "");
  const changed = (user, detail = {}) => events?.publish("workspace.changed", { kind: "accounts", actorId: user.id, actorName: user.display_name, ...detail }, { except: user.id });
  const touched = (user, account, extra = {}) => {
    changed(user, { accountId: account.id, ...extra });
    if (account.caseKey) changed(user, { kind: "activity", caseKey: account.caseKey, datasetKey: account.caseSource || "" });
  };
  const amountOf = (value, label = "Tutar") => {
    const amount = parseAmount(value);
    if (!Number.isFinite(amount) || amount < 0 || amount > 1e12) throw new HttpError(400, `${label} geçerli bir sayı olmalı.`);
    return roundMoney(amount);
  };
  const dateOf = (value, label = "Tarih", fallback = "") => {
    const date = text(value) || fallback;
    if (!validDate(date)) throw new HttpError(400, `${label} için geçerli bir tarih seçin.`);
    return date;
  };
  const digits = value => String(value || "").replace(/\D/g, "");
  // 2.4.5 madde 6 (BAŞ MİMAR KARARI K6.1): Vade Tarihi (dueDate) ve Beklenen Ödeme Tarihi (expectedDate) yalnız elle girilen Borç / Alacak kaydında ve
  // Açılış Bakiyesi'nde (kaynağı boş, tür debt / credit). Tahsilat / ödeme ve faturadan, stoktan, çekten, şüpheli alacaktan gelen satır alan taşımaz.
  const DUE_KINDS = new Set(["debt", "credit"]);
  const isManualDue = entry => !entry.source && DUE_KINDS.has(entry.kind);
  // 2.5.0 Ç5-B (B1, S1, M1f, S52, S72, S73): carinin TEK gecikmiş tanımı — Tek Yükümlülük Kuyruğu'nun açık borç kalemlerinden vadesi bugünden önce olanlar (şüpheli
  // kuyruğu hariç, M13). Ödeme Sözü gecikmişi değiştirmez (S52); carinin sözü = açık kalemlerin bugün ya da sonraki en geç Beklenen Ödeme Tarihi (söz günü dahil, S72;
  // bütün borcu kapsar, S73 / K9-2) — "Ödeme Sözü Var" görünümü ve Ödeme Hatırlatma'nın elemesi (lib/whatsapp/queue.mjs).
  // 2.5.5 (S-255-6, S-255-14): reminderDebt* — aynı gecikmiş kalemler, karşılığı girilmemiş ödemeler (Tedarikçi / Diğer carisine verilen avans; lib/expense-payment.mjs isAdvanceItem) HARİÇ:
  // Ödeme Hatırlatma, toplu gecikmiş borç iletisi ve ekstre iletisinin "Vadesi geçen" satırı bunu okur. overdueDebt* (kart, listeler) DEĞİŞMEZ.
  const tykTotals = (tyk, { type = "", day = today(), reminders = true } = {}) => {
    const overdue = tyk.overdue(day);
    const reminder = reminders ? reminderItems(overdue.items, type) : overdue.items; // liste (reminders: false) reminderDebt* okumaz: cari başına ek sorgu yok
    const promiseUntil = tyk.items.filter(item => item.side === "receivable" && item.promise && item.promise >= day).reduce((max, item) => (item.promise > max ? item.promise : max), "");
    return { overdueDebt: overdue.amount, overdueDebtCount: overdue.count, overdueSince: overdue.since, doubtfulQueue: tyk.doubtful.amount, promiseUntil, promiseActive: Boolean(promiseUntil) && overdue.amount > 0, reminderDebt: roundMoney(reminder.reduce((sum, item) => sum + item.remaining - item.doubtful, 0)), reminderDebtCount: reminder.length, reminderSince: reminder.reduce((min, item) => (!min || item.vade < min ? item.vade : min), "") };
  };
  const reminderItems = (items, type) => {
    const advances = new Set(expenses.advancesOf(items, type));
    return advances.size ? items.filter(item => !advances.has(item)) : items;
  };
  const dueDateOf = (value, label, field) => {
    const day = text(value);
    if (!day) return "";
    if (!realDay(day)) throw new HttpError(400, `${label} için geçerli bir tarih seçin.`, { code: "due-date-invalid", field });
    return day;
  };
  // Biçim YYYY-MM-DD, boş = yok; ikisi de kaydın tarihinden ÖNCE olamaz (400, field). Gövdede anahtar yoksa önceki değer kalır (düzeltme); tür borç /
  // alacak değilse ikisi de boştur (gönderilse de kaydedilmez). Beklenen Ödeme Tarihi Vade Tarihi'nden önce olabilir (müşteri erken ödeme sözü verir).
  function dueInput(body, { kind, date, previous = null, fields = { due: "dueDate", expected: "expectedDate" }, what = "kaydın" }) {
    if (!DUE_KINDS.has(kind)) return { dueDate: "", expectedDate: "" };
    const pick = (key, keep) => (body && Object.hasOwn(body, key) && body[key] !== undefined && body[key] !== null ? body[key] : previous?.[keep] ?? "");
    const dueDate = dueDateOf(pick(fields.due, "dueDate"), "Vade Tarihi", fields.due);
    const expectedDate = dueDateOf(pick(fields.expected, "expectedDate"), "Beklenen Ödeme Tarihi", fields.expected);
    if (dueDate && dueDate < date) throw new HttpError(400, `Vade Tarihi (${dayText(dueDate)}) ${what} tarihinden (${dayText(date)}) önce olamaz.`, { code: "due-date-before", field: fields.due });
    if (expectedDate && expectedDate < date) throw new HttpError(400, `Beklenen Ödeme Tarihi (${dayText(expectedDate)}) ${what} tarihinden (${dayText(date)}) önce olamaz.`, { code: "due-date-before", field: fields.expected });
    return { dueDate, expectedDate };
  }
  // 31.12'de kapalıyken yeni yılda yeniden açılan kalemin cari kartındaki satırı: devrin tamamı şüpheliye alınmış fatura kalemi gibi 0,00 TL (tutarı Borç / Alacak Toplamı'nın içindedir, bakiye
  // değişmez), altında Vade ve Kalan; yalnız ekranda (ekstrede yok — reopened). Devrin satırlarının sonuna girer; düzeltilemez (veri tabanında satırı yok — lib/devir/history.mjs historyRows; faturanınki seçilince yazılır).
  // ownLeft: şüpheli payı ayrı satırda duran kalemin kendi satırına kalan (shareRemaining).
  function withReopened(accountId, entries, lines, tyk, ownLeft) {
    if (!tyk || !hasHistory(store)) return lines;
    const known = new Set(entries.map(entry => entry.id));
    const open = new Map(tyk.items.filter(item => !item.planId && item.lineId.startsWith("devir-") && !known.has(item.lineId)).map(item => [item.lineId, ownLeft.get(item.lineId) ?? item.remaining]).filter(([, left]) => left > EPS));
    if (!open.size) return lines;
    const out = [...lines];
    const at = lines.findLastIndex(line => String(line.id).startsWith("devir-") || line.devirOpening);
    for (const [id, row] of historyRows(store, [...open.keys()].map(id => ({ id, accountId })))) {
      const day = `${Number(id.slice(6, 10)) + 1}-01-01`;
      entries.push({ id, kind: row.kind, amount: 0, date: day, note: row.note, method: "", receiptNo: null, source: "", sourceId: "", invoiceId: "", dueDate: row.dueDate, expectedDate: row.expectedDate, editable: false, remaining: open.get(id) });
      out.splice(at + 1, 0, { id, origin: "account", kind: row.kind, date: day, at: "", label: ENTRY_KINDS[row.kind].label, sourceId: "", invoiceId: "", method: "", note: row.note, receiptNo: null, debit: 0, credit: 0, balance: lines[at]?.balance || 0, reopened: true });
    }
    return out;
  }

  const openDoubtfulIds = accountId => new Set(store.all("SELECT id FROM doubtful_receivables WHERE account_id = ? AND status = 'open'", accountId).map(row => row.id));

  // ---------- Okuma ----------
  const ACCOUNT_SQL = `SELECT a.id, a.ref_no AS refNo, a.type, a.name, a.phone, a.email, a.address, a.registered_on AS registeredOn, a.group_id AS groupId, a.subgroup_id AS subgroupId,
      a.note, a.fields_json AS fieldsJson, a.case_key AS caseKey, a.case_source AS caseSource, a.case_title AS caseTitle, a.status,
      a.tax_no AS taxNo, a.tax_office AS taxOffice, a.mersis_no AS mersisNo, a.trade_registry AS tradeRegistry, a.party_kind AS partyKind, a.first_name AS firstName, a.family_name AS familyName,
      a.city, a.district, a.postal_code AS postalCode, a.country, a.website, a.iban, a.due_days AS dueDays, a.e_invoice AS eInvoice, a.e_alias AS eAlias, a.e_profile AS eProfile,
      a.wa_opt_out AS waOptOut, a.expense_default AS expenseDefault,
      a.created_by AS createdBy, a.created_at AS createdAt, a.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName,
      COALESCE(g.name, '') AS groupName, COALESCE(s.name, '') AS subgroupName
    FROM accounts a LEFT JOIN users u ON u.id = a.created_by LEFT JOIN plan_groups g ON g.id = a.group_id LEFT JOIN plan_groups s ON s.id = a.subgroup_id`;
  const parseFields = json => {
    try {
      const value = JSON.parse(json || "[]");
      return Array.isArray(value) ? value.filter(item => item && typeof item.label === "string").map(item => ({ label: item.label, value: String(item.value ?? "") })) : [];
    } catch {
      return [];
    }
  };
  const withFields = row => {
    const { fieldsJson, ...rest } = row;
    return { ...rest, fields: parseFields(fieldsJson) };
  };
  const accountRow = id => {
    const row = store.get(`${ACCOUNT_SQL} WHERE a.id = ? AND a.deleted_at IS NULL`, limited(id, 120, "Cari"));
    if (!row) throw new HttpError(404, "Cari bulunamadı. Silinmiş olabilir.");
    return withFields(row);
  };
  const exists = id => Boolean(id && store.get("SELECT 1 AS found FROM accounts WHERE id = ? AND deleted_at IS NULL", id));
  const { entriesOf, entriesByAccount, ledgerLinesOf } = createAccountLines({ store });
  // 2.4.9 P1-b (kullanıcı kararı 03.11.2026): müşteride "Kredi Kartına İade" yalnız bu cariye kredi kartıyla yapılmış, silinmemiş bir Ödeme varken (ekrandaki
  // kutu cari ayrıntısının hasCardPayment bayrağıyla, POST aynı denetimle). Kartla ödeme = çıkış + kart yolu + bağı bir Kredi Kartı hesabı (POS iadesi POS'a
  // bağlıdır; hesapsız kart satırı fatura / stok POS iadesinden ayırt edilemez, sayılmaz). Tek sorgu (idx_account_entries_account), öğe başına okuma yok.
  const hasCardPaymentOf = accountId => {
    try {
      return Boolean(store.get("SELECT 1 AS found FROM account_entries e JOIN bank_accounts b ON b.id = e.fin_ref AND b.kind = 'card' WHERE e.account_id = ? AND e.kind = 'out' AND e.method = 'card' LIMIT 1", accountId));
    } catch {
      return false; // banka tabloları yoksa (göç öncesi veri)
    }
  };

  // Cari kartındaki taksit kartı özeti (detail ve waFacts AYNI eşlemeyle; İş Z 2.4.8).
  // next.no (2.5.1 Mİ): sıradaki taksitin görünen numarası (lib/plan-item-no.mjs; kartın taksitlerinden) — özet gösterimdir, kuyruğun girdisi değildir.
  const planSummaryOf = plan => ({ id: plan.id, name: plan.name, refNo: plan.refNo, status: plan.status, state: plan.state, ...(plan.returnedAll ? { returnedAll: true } : {}), totals: plan.totals, next: plan.next ? withNo(plan.next, itemNumbers(plan.items || [])) : plan.next, itemCount: plan.itemCount, registeredOn: plan.registeredOn, total: plan.total, coversBalance: Boolean(plan.coversBalance) });
  // 2.5.3 P1f — B1 (S-P1-FREN = A — KULLANICI 21.12.2026 08:58 UTC, AYNEN: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme"; öneri: "WhatsApp / Ödeme Hatırlatma
  // ekranlardaki gecikmiş hesabını kullanır"; iş listesi D BM-253-SORU-P1FREN: "WhatsApp / Ödeme Hatırlatma'nın eski anlam gecikmişi kartın görünen dağılımını kullanır; ekranlar AYNEN"):
  // kartın GÖSTERİLEN dağılımı = kart penceresi (routes/plans.mjs queueSummaryOf — kart tahsilatı + kart seçilmeden alınan tahsilatın / avansın payı). Kartın kendi hesabı (lib/plans.mjs
  // allocate) kart seçilmeden alınan parayı görmez: bağsız parayla ödenmiş taksit orada 'vadesi geçmiş' kalıyordu (dar kontrol dk-p1 B1: alacaklı müşteriye
  // 'Vadesi geçen: 1 taksit, 300,00 TL'). Görünüm yoksa (işlem içi okuma, carisiz kart) kartın kendi hesabı — bugünkü gibi.
  const planViewsOf = (planList, tyk) => (tyk && plans()?.queueSummaryOf ? new Map(planList.map(plan => [plan.id, plans().queueSummaryOf(plan, tyk)])) : null);
  // ESKİ anlam (açık — kapatılmamış — kartların vadesi geçmiş TAKSİTLERİ; taksitlendirilmemiş kalan / Taksit İadesi kalemi sayılmaz, lib/accounts.mjs accountLedger toplamındaki gibi)
  // GÖSTERİLEN dağılımdan. 2.5.4 oh'dan beri okuyan yalnız Ödeme Hatırlatma'nın "bu seçimde N cari yeni" bilgi satırı (lib/whatsapp/queue.mjs plan); ileti tutarı ve eleme Gecikmiş Borç'tan
  // (overdueDebt). Ekranlar bu alanı okumaz (cari kartı "Gecikmiş Borç" = overdueDebt, Tek Yükümlülük Kuyruğu).
  const waOverdueOf = (planList, views) => {
    let overdue = 0;
    let overdueCount = 0;
    for (const plan of planList) {
      if (plan.status === "closed") continue;
      const view = views?.get(plan.id);
      const late = view ? roundMoney((Number(view.totals.overdue) || 0) - (Number(view.totals.overdueRest) || 0)) : Number(plan.totals?.overdue) || 0;
      overdue = roundMoney(overdue + Math.max(0, late));
      overdueCount += Number((view ? view.totals : plan.totals)?.overdueCount) || 0;
    }
    return { overdue, overdueCount };
  };

  // 2.5.3 G1 — madde 1 (BM-KALEM-KALAN): POS İadesi satırı = Ödeme (çıkış), Kredi Kartı yolu, POS terminaline yazılmış (finRef), elle, fatura / geri ödenen iade bağı yok (lib/obligation-input.mjs
  // posRefundsOf ile aynı satır sınıfı; kaynaksız 'Eski Satış' iadesi de — kuyrukta her zaman ayrı kalem). Kuyruk girdisi (withExtras) yalnız açık kalemlerde bulunmayan POS iadesi varsa kurulur.
  let obligationInput = null;
  function posRefundRemaining(accountId, entries, lines, tyk) {
    const candidates = entries.filter(entry => entry.kind === "out" && entry.method === "card" && !entry.source && entry.finRef && !entry.invoiceId && !entry.refundOf);
    if (!candidates.length) return;
    let terminals;
    try {
      terminals = new Set(store.all("SELECT t.id FROM json_each(?) j JOIN pos_terminals t ON t.id = j.value", JSON.stringify([...new Set(candidates.map(entry => entry.finRef))])).map(row => row.id));
    } catch {
      return; // POS tabloları yok (göç öncesi veri)
    }
    const refunds = candidates.filter(entry => terminals.has(entry.finRef));
    if (!refunds.length) return;
    const openByLine = new Map();
    for (const item of tyk.items) if (item.lineId && item.side === "receivable" && !openByLine.has(item.lineId)) openByLine.set(item.lineId, item);
    let netted = null;
    for (const entry of refunds) {
      const item = openByLine.get(entry.id);
      if (item) {
        entry.remaining = roundMoney(Number(item.remaining) || 0);
        continue;
      }
      if (!netted) {
        obligationInput ||= createObligationInput({ store });
        const input = withPosRefunds(obligationInput.withExtras({ lines }, obligationInput.obligationExtras(accountId), accountId));
        netted = new Map((input.lines || []).filter(line => line.posRefundNetted).map(line => [line.id, Math.round(Number(line.posRefundNetted) * 100)]));
      }
      if (Math.round((Number(entry.amount) || 0) * 100) - (netted.get(entry.id) || 0) > 0) entry.remaining = 0;
    }
  }

  // withRemaining (2.4.5 madde 6): false → borç kayıtlarının Kalan'ı hesaplanmaz (fatura kapaması yalnız defteri ister; aynı kapama iki kez koşmasın);
  // geri ödenecek iadeler ve silme engeli (2.4.9 C1 TUR 1) de okunmaz.
  // shown (2.5.0 Ç5-B kapanış düzeltmesi, S129 = A — KULLANICI KARARI 12.11 13:26: kart penceresinin 'Tahsil Edilen' / 'Kalan'ı TEK KUYRUKTAN, "ekranda tek sayı"): true →
  // taksit özetinin (plans[].totals.paid / remaining) ve "Taksitten Kalan"ın (totals.planRemaining) GÖSTERİLEN sayıları kart penceresiyle aynı (routes/plans.mjs
  // shownTotalsOf); kartın kendi hesabı plans[].totals.ownPaid / ownRemaining'de durur. Yalnız EKRANA / PDF'e giden yanıtlarda (viewOf): iç çağıranlar (kartı bakiyeye göre
  // kırpma, taksitlendirilebilecek borç, WhatsApp, fatura kapaması) kartın kendi hesabını okumayı sürdürür — bakiye ve defter DEĞİŞMEZ.
  function detail(id, user, { withRemaining = true, shown = false } = {}) {
    const account = accountRow(id);
    const manage = canUser(user, "accounts.manage");
    // Stok ve çek/senetten gelen satırlar (v2.0.6, v2.0.7) kendi kartlarından düzeltilir.
    // 2.3.0 (İz 3.2): giriş + kart + kart hesabına bağlı satır "Kredi Kartına İade"dir (ekran düzeltme formunu kart seçicisiyle açar; POS alanı değil).
    let cardIds = new Set();
    try {
      cardIds = new Set(store.all("SELECT id FROM bank_accounts WHERE kind = 'card'").map(row => row.id));
    } catch {
      cardIds = new Set(); // banka tabloları yoksa (göç öncesi veri)
    }
    // Karar 15.10.2026 (plan §3.11b/2): doubtfulSkip = kullanıcı işareti ("Normal Cari Hesaba İşle"); doubtfulNormal = satırın şüpheliden
    // düşmediği (işaret, fatura peşini ya da — tur 3d'den beri ayırıcının payı 0 olan — Kapatılacak Fatura bağı; normalOf) — ekranda "Normal Cariye İşlendi";
    // yalnız şüpheli kaydı olan caride (yoksa her peşin satırı etiketlenirdi).
    const doubtfulSummary = doubtful()?.summary ? doubtful().summary(account.id) : null;
    const hasDoubtful = Boolean(doubtfulSummary && doubtfulSummary.count > 0);
    // 2.5.0 Ç5-A tur 3d (BAŞ MİMAR KARARI 14.11 09:00 (2); S168 = B): Kapatılacak Fatura bağlı tahsilatın etiketi defterin AYIRICISININ o satıra verdiği şüpheli
    // payından (lib/bank/doubtful.mjs doubtfulState allocations — assertNormalRoom'un allocatedMinor'ı ile aynı kaynak; ikinci hesap yok). Kart açılışında cari
    // başına en çok BİR kez ve yalnız ilk bağlı satır gerektirince (ders 47; bağlı tahsilatı olmayan şüpheli carisinde ek iş yok); yalnız şüpheli kaydı olan caride. İşaretli ("Normal Cari Hesaba İşle") ve fatura peşini tahsilatı ayırıcıya girmez (doubtfulKeepOf) →
    // tamamı 120. Bağlı satır: pay 0 → "Normal Cariye İşlendi"; pay = tutar → etiket yok (tamamı 128'den); arada → "Kısmen Normal Cariye İşlendi" + 120'ye düşen tutar.
    // 2.5.8 (S-258-11, S-258-59 = A): programın işareti (SKIP_LATER) yalnız bir tutarı normal caride tutuyorsa görünür — kutu işaretli gelir, etiket pay kadar.
    let split = null;
    const splitOf = () => (split ||= doubtfulState(store, { parties: [account.id] }));
    const shareOf = entryId => (splitOf().allocations.get(`account:${entryId}`)?.records || []).reduce((sum, item) => sum + item.minor, 0);
    const isKept = entry => hasDoubtful && Number(entry.doubtfulSkip) === SKIP_LATER && splitOf().kept.has(`account:${entry.id}`);
    const normalOf = entry => {
      if (!hasDoubtful || !(doubtfulSkipOf(entry) || isKept(entry))) return { doubtfulNormal: false };
      if (doubtfulKeepOf(entry)) return { doubtfulNormal: true };
      const amountMinor = Math.round((Number(entry.amount) || 0) * 100);
      const shareMinor = Math.min(amountMinor, shareOf(entry.id));
      if (shareMinor <= 0) return { doubtfulNormal: true };
      if (shareMinor >= amountMinor) return { doubtfulNormal: false };
      return { doubtfulNormal: false, doubtfulNormalPart: roundMoney((amountMinor - shareMinor) / 100) };
    };
    // 2.4.6 madde 9 (DB1): iadeye bağlı geri ödemenin iadesi (refundLabel; iade silinmişse / iptal edilmişse söylenir).
    const refundText = id => {
      const target = refundTargetOf(account.id, id);
      if (!target) return "İade bulunamadı (silinmiş)";
      return target.valid ? refundLabelOf(target) : `${refundLabelOf(target)} · ${target.type === "invoice" ? "iptal edildi" : "cariye yazılmıyor"}`;
    };
    // 2.5.2 D4a TUR 12 (D1 — BM-D4A10-1 (4)(5c)): devrin yazdığı açılış satırı (devir_run) düzenlenemez işaretli — ekranda Düzelt / Sil çıkmaz (başka yoldan gelen istek yine
    // açık iletili 409 devir-row). Devirsiz dosyada (devir tabanı '') sorgu yok, yanıt AYNEN.
    const devirRows = period?.devirBase?.() ? new Set(store.all("SELECT id FROM account_entries WHERE account_id = ? AND devir_run <> ''", account.id).map(row => row.id)) : null;
    const entries = entriesOf(account.id).map(entry => ({ ...entry, doubtfulSkip: Number(entry.doubtfulSkip) === 1 || isKept(entry), ...normalOf(entry), editable: entry.source === "" && !devirRows?.has(entry.id) && (manage || (entry.createdBy === user.id && entry.kind === "in")), ...(entry.kind === "in" && entry.method === "card" && cardIds.has(entry.finRef) ? { cardRefund: true } : {}), ...(entry.refundOf ? { refundLabel: refundText(entry.refundOf) } : {}) }));
    const planList = plans()?.forAccount ? plans().forAccount(account.id, user) : [];
    const ledger = accountLedger(entries, planList);
    // 2.4.5 madde 6 (BAŞ MİMAR KARARI K6.2): elle Borç / Alacak ve Açılış Bakiyesi satırının Kalan'ı (TL, kuruşa yuvarlı) — fatura kapamasıyla aynı
    // kuyruktan (routes/invoices.mjs entryStates → lib/invoice-settle.mjs settleLedger). Kalan > 0 olan satır açıktır; Vade Tarihi sırayı değiştirmez.
    // 2.5.0 Ç5-B: Kalan ve gecikmiş TEK YÜKÜMLÜLÜK KUYRUĞU'ndan (routes/invoices.mjs obligationsFor → lib/obligation-queue.mjs; NET görünüm G1).
    const tyk = withRemaining && invoiceModule()?.obligationsFor ? invoiceModule().obligationsFor(account.id, ledger.lines) : null;
    // Kalan haritası kartın "ekran eki"dir (entryStates; kuyruk bir kez kurulur, sonuç verilir): eki hata verirse cari kartı da hata verir (2.4.9 whatsapp-elle-alici §13 b).
    const remaining = tyk ? (invoiceModule().entryStates ? invoiceModule().entryStates(account.id, ledger.lines, tyk) : tyk.entries) : null;
    if (remaining) for (const entry of entries) if (isManualDue(entry)) entry.remaining = remaining.get(entry.id)?.remaining ?? roundMoney(Number(entry.amount) || 0);
    const ownLeft = tyk && devirRows ? shareRemaining(entries, tyk.items, tyk.heldOf, openDoubtfulIds(account.id)) : new Map();
    // 2.5.3 G1 — madde 1 (BM-KALEM-KALAN, BAŞ MİMAR KARARI 10.12.2026 15:33 UTC; görünüm, para değil): ayrı 'POS İadesi' kaleminin (kuyrukta asıl tahsilattan DÜŞMEYEN POS iadesi satırı —
    // lib/obligation-queue.mjs withPosRefunds; ör. kilitli dönemdeki tahsilatın kilitten sonraki iadesi, S-KD3-1 = a) Kalan'ı — vadeli kayıtlarla AYNI alan (`remaining`, TL). Değer yeni formülle
    // hesaplanmaz: Tahsilat Takvimi / Vade Takip'in aynı kalem için gösterdiği kuyruk kalanından (yukarıda bir kez kurulan tyk'nin açık kalemleri; ikinci kuyruk yok — ders 47). Açık kalemlerde
    // yoksa kalem ya kapanmıştır (Kalan 0 → 'Kapandı') ya da iade asıl tahsilattan düşmüştür (kalem değil → alan YOK); ayrım kuyruğun kendi girdi kuralıyla (withPosRefunds), yalnız bu durumda.
    // Vade / Beklenen Ödeme alanları ve bakiye / gecikmiş / kalem sayıları DEĞİŞMEZ.
    if (tyk) posRefundRemaining(account.id, entries, ledger.lines, tyk);
    // 2.5.5 (go-sozlesme.md §4, §7): işaretli ödemenin karşılığı (K) ve kayıtta duran açık borç payı (A); elle girilmiş ödemenin karşılığı girilmemiş kısmı (avansLeft — aynı tyk'den).
    const pairOf = new Map();
    for (const entry of entries) if (entry.source === "expense") pairOf.set(entry.sourceId, roundMoney((pairOf.get(entry.sourceId) || 0) + (Number(entry.amount) || 0)));
    const avansLeft = new Map((tyk ? expenses.advancesOf(tyk.items, account.type) : []).filter(item => item.origin === "account" && !devirRows?.has(item.lineId)).map(item => [item.lineId, roundMoney(item.remaining)]));
    for (const entry of entries) {
      const openMinor = Number(entry.expenseOpen);
      delete entry.expenseOpen;
      if (entry.kind === "out" && openMinor >= 0) entry.expense = { code: entry.glReason, label: expenseLabel(entry.glReason), amount: pairOf.get(entry.id) || 0, open: roundMoney(openMinor / 100) };
      if (entry.source === "" && avansLeft.get(entry.id) > 0) entry.avansLeft = avansLeft.get(entry.id);
    }
    // 2.5.1 KİLİT PAKETİ TUR 2 — BM (d) (karar 28 = A "program bunu kayıtta yazar"): faturaya bağlı ödemenin kilit sınırıyla faturaya YAZILAMAYAN kısmı (tek borç sırası — lockCuts);
    // hareket satırında kısa not. Yalnız varsa.
    if (tyk?.invoices) {
      const cuts = new Map();
      // 2.5.3 G1b — B1 (B 179, dk-g1 B1): faturanın yalnız KART DIŞI kısmı kilitli dönemde kapanmışsa (kesintinin kilit gününde faturanın kart payı — kendi kartı ya da Mevcut Borç
      // kartının kapsadığı kısım — hâlâ açıktı) not bunu söyler (lockCutRest). Olgu kuyruğun kesinti kaydında (lib/obligation-queue.mjs assemble — `rest`; ölçü kilit günündeki durum: kart
      // sonradan tamamen ödense de değişmez; G1'de bugünkü açığa bakılıyordu). routes/invoices.mjs lockCutRestOf ile AYNI kayıt; tutar AYNEN.
      const rests = new Map();
      for (const row of tyk.invoices.values()) for (const cut of row.lockCuts || []) if (cut.id) {
        cuts.set(cut.id, roundMoney((cuts.get(cut.id) || 0) + (Number(cut.amount) || 0)));
        rests.set(cut.id, rests.get(cut.id) !== false && cut.rest === true);
      }
      for (const entry of entries) if (cuts.has(entry.id)) {
        entry.lockCut = cuts.get(entry.id);
        if (rests.get(entry.id)) entry.lockCutRest = true;
      }
    }
    // Birleşik tur 8 (S142 = A): özetin durum etiketi, geciken taksit sayısı ve sıradaki taksiti de kart penceresinin görünümünden (routes/plans.mjs queueSummaryOf); kartın kendi
    // hesabı totals.ownPaid / ownRemaining'de durur.
    // 2.5.3 P1f — B1: kartın görünümü her kipte BİR KEZ (planViewsOf); kipsiz okumada (iç çağıranlar, WhatsApp gönderim anı) özetin yalnız SIRADAKİ taksiti görünümden (Ödeme Hatırlatma'nın
    // {{3}} en eski vadesi — waFacts ile aynı); toplamları kartın kendi hesabında kalır (taksitlendirilebilecek borç, kartı bakiyeye göre kırpma bunları okur).
    const views = planViewsOf(planList, tyk);
    // Yalnız satırın gösterdiği alanlar (Tahsil Edilen / Kalan / iade / geciken taksit sayısı) kuyruktan; kuyruğun iç alanları (queueRemaining, accountPaid, ownOverdue,
    // overdueRest / overdueExtras) özete SIZMAZ — gecikmiş tutar ve own* kartın kendi hesabında kalır (WhatsApp eleme çekirdeği ile aynı alanlar; whatsapp-onizleme-olcek-248).
    const shownTotalsOfView = ({ paid, remaining, returned, nettedNote, nettedBuy, overdueCount, discount }) => ({ paid, remaining, returned, nettedNote, nettedBuy, overdueCount, ...(discount ? { discount } : {}) });
    const summaries = planList.map(plan => {
      const view = views?.get(plan.id) || null;
      if (!view) return planSummaryOf(plan);
      return planSummaryOf(shown ? { ...plan, totals: { ...plan.totals, ...shownTotalsOfView(view.totals) }, state: view.state, next: view.next } : { ...plan, next: view.next });
    });
    // 2.5.3 G1 — madde 5 (B 262, BM-UD4586E-B2): Tahsilat seçicisinin karta yazılabilir kalanı (özetin üst düzeyindeki collectLeft) sunucunun tahsilat sınırıyla AYNI hesaptan (routes/plans.mjs roomOf —
    // assertRoom'un kalanı). Yalnız sınırın kartın kendi hesabından ayrıldığı kartlarda okunur: kilit varken yazılmış iadenin kartta tuttuğu payı olan kart (keptPlanIds — Cari Listesi'nin
    // planOwnRemaining'iyle aynı küme, tek sorgu) ve Mevcut Borç kartı (görünen Kalan sınıfı — coverKeptLeft). Öbür kartlarda sınır kartın kendi kalanıdır (ownRemaining — alan yok).
    // Ekranda gösterilen sayı değişmez (seçicinin 'Kalan'ı totals.remaining — kuyruk); yalnız ekrana giden yanıtta (shown).
    if (shown && plans()?.collectRoom && summaries.some(plan => plan.status === "active")) {
      const invoiceOf = new Map(planList.map(plan => [plan.id, plan.invoiceId || ""]));
      const keptPlans = summaries.some(plan => plan.status === "active" && invoiceOf.get(plan.id)) && invoiceModule()?.keptPlanIds ? invoiceModule().keptPlanIds(JSON.stringify([account.id])) : null;
      for (const plan of summaries) {
        if (plan.status !== "active" || !((plan.coversBalance && !invoiceOf.get(plan.id)) || keptPlans?.has(plan.id) || (devirRows && plans().bouncedOf?.(plan.id) > 0) || plan.totals.discount > 0)) continue;
        const left = plans().collectRoom(plan.id);
        if (left !== null) plan.collectLeft = left;
      }
    }
    const shownOf = lines => (shown && devirRows ? withReopened(account.id, entries, lines, tyk, ownLeft) : lines);
    return {
      ...account,
      typeLabel: ACCOUNT_TYPES[account.type] || "",
      // 2.5.5 (S-PG-1): gider türü seçenekleri (yalnız Tedarikçi / Diğer); expenseDefault carinin satırından (ACCOUNT_SQL).
      expenseTypes: account.type === "customer" ? [] : EXPENSE_TYPES,
      entries,
      plans: summaries,
      // 2.5.1 Mİ (S-Mİ1-1 = A): ekrana / ekstreye (PDF, Excel, WhatsApp, Rapor Merkezi'nin Cari Ekstre'si, mobil) giden satırda "Taksit Tahsilatı · N. taksit"in N'i görünen
      // numara (lib/plan-item-no.mjs). withRemaining: false — fatura kapamasının / Tek Yükümlülük Kuyruğu'nun DEFTER OKUMASI (routes/invoices.mjs, routes/plans.mjs queueBuild):
      // satırlar saklanan sırayla AYNEN (kuyruğun girdisi bayt bayt aynı — BAŞ MİMAR KARARI 27.11 (1)). Kuyruk (tyk) yukarıda numarasız satırlardan kuruldu.
      ledger: withRemaining ? shownOf(shownLines(ledger.lines, numbersOfPlans(planList))) : ledger.lines,
      // totals.overdue / overdueCount: ESKİ anlam (açık taksit kartlarının gecikmişi; okuyanı waOverdueOf açıklamasında). TYK gecikmişi overdueDebt* — ekranda "Gecikmiş Borç",
      // WhatsApp Ödeme Hatırlatma ve elle ileti (2.5.4 oh).
      // 2.5.3 P1f — B1: totals.overdue / overdueCount GÖSTERİLEN dağılımdan (waOverdueOf); kartların kendi hesabıyla toplam overdueInstallments'ta (onarım / göç karşılaştırmaları).
      totals: tyk ? { ...ledger.totals, ...waOverdueOf(planList, views), overdueInstallments: ledger.totals.overdue, ...tykTotals(tyk, { type: account.type }), ...(shown ? { planRemaining: roundMoney(summaries.reduce((sum, plan) => sum + (plan.status === "closed" ? 0 : Math.max(0, Number(plan.totals?.remaining) || 0)), 0)) } : {}) } : ledger.totals,
      side: balanceSide(ledger.totals.balance),
      canManage: manage,
      canCollect: canUser(user, "accounts.collect"),
      // 2.4.9 P1-b: bu cariye kredi kartıyla yapılmış Ödeme var mı (müşteride Tahsilat formunun "Kredi Kartına İade" kutusu bununla görünür).
      hasCardPayment: hasCardPaymentOf(account.id),
      // 2.3.0 İz 1 (plan §3.11b/5 "cari kartında Şüpheli Alacak bilgisi"): açık şüpheli, karşılık, tahsil edilen, değersiz yazılan (kuruş).
      doubtful: doubtfulSummary,
      canDoubtful: manage && canUser(user, "accounts.doubtful"),
      // 2.4.3 (keşif A5): silinemeyen caride Sil pasif, nedeni kartta yazılı (silme ucuyla aynı denetim).
      // 2.4.9 C1 TUR 1 (dar kontrol ORTA-1, ders 47): fatura kapamasının defter okuması (withRemaining: false; cari başına, fatura listesinde) silme
      // engelini — hareket sayacını — hesaplamaz; yalnız kart görünümünde (refundables ile aynı kural).
      deleteBlock: manage && withRemaining ? deleteBlock(account)?.message || "" : "",
      // 2.4.5 madde 6: Açılış Bakiyesi satırı (Düzenle formundaki açılış Vade Tarihi / Beklenen Ödeme Tarihi; PUT openingDueDate / openingExpectedDate).
      openingEntryId: openingEntryOf(account.id)?.id || "",
      // 2.4.6 madde 9 (DB1): Ödeme / Tahsilat formunun "Geri Ödenen İade" seçenekleri (geri ödenmemiş kalanı olan iadeler; yalnız kart görünümünde —
      // fatura kapamasının defter okuması withRemaining: false ile gelir).
      refundables: withRemaining ? refundablesOf(account.id) : [],
    };
  }

  const EXPENSE_TYPES = EXPENSE_CHOICES.map(({ code, label }) => ({ code, label }));

  // Ekrana / PDF'e giden cari kartı (S129 = A): taksit özeti ve "Taksitten Kalan" kart penceresiyle aynı sayılar.
  const viewOf = (id, user) => (seesPlans(user) ? detail(id, user, { shown: true }) : withoutCards(detail(id, user, { shown: true })));
  // Bakiye, Gecikmiş Borç ve hareket satırlarının tutarı kalır: müşteriye borcu söylenir, ekstre tutar.
  // İndirim satırının açıklaması kartın adını taşır (discountEntry); görmeyene yalnız "Taksit indirimi" gider, değiştirmeden kaydederse saklı açıklama kalır.
  const DISCOUNT_NOTE = "Taksit indirimi";
  const cardFreeNote = note => (String(note || "").startsWith(`${DISCOUNT_NOTE}: `) ? DISCOUNT_NOTE : note);
  const CARD_LINE_FIELDS = ["id", "origin", "kind", "opening", "cheque", "date", "collectedOn", "at", "label", "note", "receiptNo", "method", "debit", "credit", "balance"];
  function cardFreeLines(view) {
    const names = new Map(view.plans.map(plan => [plan.id, plan.name]));
    return view.ledger.map(line => {
      if (line.origin !== "plan") return { ...line, note: cardFreeNote(line.note) };
      const rest = Object.fromEntries(CARD_LINE_FIELDS.filter(key => key in line).map(key => [key, line[key]]));
      const name = names.get(line.planId) || "";
      if (line.kind === "plan") rest.note = (/ · \d+ taksit(?= · |$)/.exec(line.note.slice(name.length))?.[0] || "").slice(3);
      else if (line.kind === "plan-close") rest.note = "kalan düşüldü";
      return rest;
    });
  }
  function withoutCards(view) {
    const { planTotal, planRemaining, overdueInstallments, overdue, overdueCount, ...totals } = view.totals;
    return { ...view, plans: [], plansHidden: true, ledger: cardFreeLines(view), entries: view.entries.map(entry => ({ ...entry, note: cardFreeNote(entry.note) })), totals };
  }
  const cardFree = ({ planCount, activePlans, planRemaining, planOwnRemaining, overdueInstallments, overdueInstallmentCount, planOverdueCount, next, ...row }) => row;

  // İş Z (2.4.8, T9 ORTA: 2.000 carili şirkette WhatsApp önizlemesi ~23 sn, olay döngüsü kilitli): WhatsApp toplu gönderiminin önizleme / açma okuması
  // (lib/whatsapp/queue.mjs plan()). Cari kartının (detail) AYNI çekirdeği — accountRow (silinmiş / olmayan cari 404), entriesOf, plans().forAccount, accountLedger —
  // aynı girdiyle; kartın yalnız ekrana ait ekleri (açılış satırı, geri ödenecek iadeler, fatura kalanları, silme engeli, şüpheli özeti, satır işaretleri) okunmaz.
  // Eleme alanları (ad, telefon, durum, waOptOut, totals.overdue, kartların status / next, hareket tarihleri ve sırası) detail() ile birebir aynıdır
  // (test/whatsapp-onizleme-olcek-248.test.mjs). Gönderim anı (queue.mjs işçisi) tam kartı okur.
  function waFacts(id, user) {
    const account = accountRow(id);
    const planList = plans()?.forAccount ? plans().forAccount(account.id, user) : [];
    const ledger = accountLedger(entriesOf(account.id), planList);
    // Ç5-B: TYK gecikmişi ve Ödeme Sözü (overdueDebt*, promise*) bütün carilerin önbelleğinden (cari başına ağır okuma yok — ders 47) — Ödeme Hatırlatma'nın tutarı, vadesi ve
    // elemesi (2.5.4 oh). İşlem içinde (store.inTransaction) kuyruk okunmaz, alanlar YOKTUR: hatırlatma kişiyi "Gecikmiş Borç Okunamadı" ile eler (borçsuz saymaz).
    const tyk = !store.inTransaction && invoiceModule()?.allObligations ? invoiceModule().allObligations()?.get(account.id) : null;
    // 2.5.3 P1f — B1: sıradaki taksit ve eski anlam gecikmiş kartın GÖSTERİLEN dağılımından (detail() kipsiz okumasıyla birebir aynı alanlar).
    const views = planViewsOf(planList, tyk);
    const summaries = planList.map(plan => {
      const view = views?.get(plan.id) || null;
      return planSummaryOf(view ? { ...plan, next: view.next } : plan);
    });
    // overdueUndated (S-C5C-1 eki; yalnız önizlemenin bilgi satırı): gecikmişin tamamı vadesi yazılmamış kalemden — kalemin vadesi kendi günüdür (S1), taksit değildir.
    const late = reminderItems(tyk?.overdue(today()).items || [], account.type); // 2.5.5: karşılığı girilmemiş ödeme hatırlatmada sayılmaz
    const overdueUndated = late.length > 0 && late.every(item => item.kind !== "installment" && item.vade === item.date);
    return { ...account, overdueUndated, plans: summaries, ledger: shownLines(ledger.lines, numbersOfPlans(planList)), totals: tyk ? { ...ledger.totals, ...waOverdueOf(planList, views), overdueInstallments: ledger.totals.overdue, ...tykTotals(tyk, { type: account.type }) } : ledger.totals };
  }

  // Liste: hareket toplamları tek sorguda, taksit özetleri tek geçişte (5 bin caride de hızlı).
  const SORTS = new Set(["no", "name", "balance", "registered", "overdue"]);
  const listQuery = (params, user) => ({
    q: text(params.get("q")).slice(0, 120),
    group: text(params.get("group")),
    subgroup: text(params.get("subgroup")),
    type: isAccountType(text(params.get("type"))) ? text(params.get("type")) : "",
    status: ["active", "passive", "all"].includes(text(params.get("status"))) ? text(params.get("status")) : "active",
    balance: ["debtor", "creditor", "zero", "nonzero", "overdue", "all"].includes(text(params.get("balance"))) ? text(params.get("balance")) : "all",
    sort: SORTS.has(text(params.get("sort"))) ? text(params.get("sort")) : "no",
    // Taksit durumu (v2.0.11, Taksitler › Cari Seç): "none" açık taksit kartı olmayanlar, "has" olanlar.
    plan: seesPlans(user) && ["none", "has"].includes(text(params.get("plan"))) ? text(params.get("plan")) : "",
    // 2.5.1 Mİ-2: dönemlik tahsilat (Bugün / Dün / Bu Hafta / Bu Ay / Tarih Aralığı) ve "Bu Dönemde Ödeme Yapanlar". Dönem yoksa liste BUGÜNKÜ gibi.
    period: Object.hasOwn(PERIOD_LABELS, text(params.get("period"))) ? text(params.get("period")) : "",
    from: text(params.get("from")).slice(0, 10),
    to: text(params.get("to")).slice(0, 10),
    paid: text(params.get("paid")) === "1",
  });
  const refCompare = (a, b) => {
    const x = String(a.refNo || "");
    const y = String(b.refNo || "");
    if (!x || !y) return x ? -1 : y ? 1 : 0;
    return collator.compare(x, y);
  };
  const withExtra = item => {
    const { fieldsJson, ...rest } = item;
    return { ...rest, extra: parseFields(fieldsJson).slice(0, 3) };
  };
  // Arama ve kart süzgeci (listede ve seçici aramasında AYNI kural): durum, tür, grup, alt grup ve arama metni (ad, not, adres, grup, ek
  // alanlar; telefon ve VKN/TCKN rakamla; Cari No tam). Bakiyeye bakmaz.
  const searchOf = q => {
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim();
    return { needle, numbers: needle.replace(/\D/g, "") };
  };
  function rowMatches(row, { status, type, group, subgroup }, { needle, numbers }) {
    if (status !== "all" && row.status !== status) return false;
    if (type && row.type !== type) return false;
    // 2.5.1 Mİ-2: "Grupsuz" / "Alt Grupsuz" (Grup Özeti satırından): görünen grubu olmayan cari (grubu silinmişse de — listede "Grupsuz" yazar).
    // 2.5.2 Mİ-2 (d): kural TEK yerde (lib/account-groups.mjs) — Rapor Merkezi'nin Grup / Alt Grup süzgeci de onu kullanır.
    if (!matchesGroup(row, { group, subgroup })) return false;
    if (needle) {
      // Ek alanlar ham JSON metninde aranır (200 bin caride her satırı ayrıştırmadan); ad, not, adres, grup ayrıca.
      const hay = `${row.name} ${row.note} ${row.address} ${row.city} ${row.district} ${row.taxOffice} ${row.email} ${row.groupName} ${row.subgroupName} ${row.caseTitle} ${row.fieldsJson}`.toLocaleLowerCase("tr-TR");
      // v2.0.15: VKN/TCKN ile de bulunur (faturada cari çoğu zaman vergi numarasıyla aranır).
      const phoneHit = numbers.length >= 3 && (digits(row.phone).includes(numbers) || (numbers.length >= 5 && String(row.taxNo || "").includes(numbers)));
      const refHit = String(row.refNo || "").toLocaleLowerCase("tr-TR") === needle;
      if (!hay.includes(needle) && !phoneHit && !refHit) return false;
    }
    return true;
  }
  // ids (v2.1.0, §3.11 mutabakat kapısı): yalnız bu carilerin satırları ve bakiyeleri (kapı dokunulan carileri denetler); hesap her
  // cari için aynıdır.
  // 2.5.0 Ç5-B: mutabakat kapısının ve Mutabakat Testi'nin list() çağrıları (ids ile ya da iç kimlikle — routes/ledger.mjs expected "ledger", lib/integrity.mjs
  // "integrity") TYK HESAPLAMAZ (tasarım §3 madde 12; her para yazımının kapısı yavaşlamasın). Gecikmiş alanları orada eski (taksit) değeriyle kalır, kullanılmaz.
  const GATE_USERS = new Set(["ledger", "integrity"]);
  function assertTypeFree(previous, type) {
    if (!store.all("PRAGMA table_info(account_entries)").some(column => column.name === "devir_run")) return;
    const row = store.get("SELECT devir_run AS run, date FROM account_entries WHERE account_id = ? AND devir_run <> '' ORDER BY date LIMIT 1", previous.id);
    if (!row) return;
    const labels = { customer: "Müşteri", supplier: "Tedarikçi", other: "Diğer" };
    const year = String(Number(String(row.date).slice(0, 4)) - 1);
    const ileti = devirIletisi({
      kod: "devir-account-type",
      seviye: "durdurur",
      baslik: "Devirli Carinin Türü Değiştirilemez",
      neOldu: `${previous.name} carisinin ${year} yılından devreden açılış bakiyesi var (yıl sonu devri); türü ${labels[previous.type] || previous.type} olarak devredildi`,
      neden: `Tür ${labels[type] || type} olursa devreden bakiye ana defterde başka bir cari hesabına geçer ve arşivdeki ${year} kapanışıyla eşleşmez`,
      neYapmali: ["Bu carinin türünü değiştirmeyin; farklı türde çalışacaksanız yeni bir cari açın", `Türün ${year} yılında da farklı olması gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri alıp türü düzelttikten sonra yeniden devretmeli`],
      nereye: DEVIR_TARGETS.cari,
      guvence: "Verileriniz değişmedi",
    });
    throw new HttpError(409, ileti.metin, { code: "devir-account-type", ileti });
  }
  // 2.5.2 KTA-HAZIR — KS36-2 = A (kullanıcı 05.12.2026 07:14 UTC, AYNEN: "önerini uygula"): devirde satırı yazılmamış (K bakiyesi 0, açık kalemi yok) ama devredilmiş yılda hareketi
  // olan cari — izi yeni yıl dosyasında yalnız devrin arşiv başvurusunda (lib/devir/apply.mjs 1b). YALNIZ tür değiştirme reddi okur: movedThrough (silme / geri yükleme / kilit izi —
  // lockedSince) DEĞİŞMEZ. Tablo yoksa (göç 59'dan önceki dosya — devirli olamaz) işaret yok.
  function devirTypeMarked(accountId) {
    if (!store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'archive_refs'")) return false;
    return Boolean(store.get("SELECT 1 AS found FROM archive_refs WHERE src_table = 'accounts' AND src_id = ? AND field = 'type' LIMIT 1", accountId));
  }
  function assertTypeDevirBase(previous, type) {
    const base = period?.devirBase?.() || "";
    if (!base || !(movedThrough(previous.id, base) || devirTypeMarked(previous.id))) return;
    const labels = { customer: "Müşteri", supplier: "Tedarikçi", other: "Diğer" };
    const year = base.slice(0, 4);
    const ileti = devirIletisi({
      kod: "devir-account-type",
      seviye: "durdurur",
      baslik: "Devirli Carinin Türü Değiştirilemez",
      neOldu: `${previous.name} carisinin devredilmiş ${year} yılında (${dayText(base)} ve öncesi) kaydı var; ${year} yılı ${dayText(base)} tarihinde yıl sonu devriyle arşive ayrıldı ve cari ${labels[previous.type] || previous.type} türüyle devredildi`,
      neden: `Tür ${labels[type] || type} olursa bu carinin ${year} kayıtları ana defterde başka bir cari hesabına geçer ve arşivdeki ${year} kapanışıyla eşleşmez`,
      neYapmali: ["Bu carinin türünü değiştirmeyin; farklı türde çalışacaksanız yeni bir cari açın", `Türün ${year} yılında da farklı olması gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri alıp türü düzelttikten sonra yeniden devretmeli`],
      nereye: DEVIR_TARGETS.cari,
      guvence: "Verileriniz değişmedi",
    });
    throw new HttpError(409, ileti.metin, { code: "devir-account-type", ileti });
  }
  // KTA-X: devir POS izi sütunu (göç 62 devir_role) var mı — bir kez okunur.
  let posTraceColumn = null;
  const posTraceReady = () => (posTraceColumn ??= store.all("PRAGMA table_info(account_entries)").some(column => column.name === "devir_role"));
  function list(user, { q = "", group = "", subgroup = "", type = "", status = "active", balance = "all", sort = "no", plan = "", ids = null, withOverdue = null, period = "", from = "", to = "", paid = false } = {}) {
    const only = ids ? JSON.stringify([...ids]) : null;
    // 2.5.1 Mİ-2: dönem verilmişse carilerin o dönemdeki tahsilatı (lib/account-collections.mjs — 'Cari Bazında Tahsilat' raporunun tanımı, toplu SQL). Dönem yoksa
    // hiçbir şey okunmaz, yanıta alan eklenmez (liste bugünkü gibi).
    const range = period ? periodOf(period, today(), { from, to }) : null;
    if (range?.error) throw new HttpError(400, range.error, { code: "period-invalid", field: "period" });
    const collections = range ? collectionsByAccount(store, range) : null;
    // config.legacyClosing (yalnız testler; eski sürümle birebir karşılaştırmalar — K1 öncesi kapama) eski gecikmiş tanımını (taksit) korur.
    // Kullanıcı isteği (ekran, mobil, WhatsApp alıcı seçimi) TYK'yı okur; iç çağıranlar (kimliksiz: yaşlandırma ve projeksiyonun bakiye okuması) okumaz — gecikmişi gösterenler
    // withOverdue: true verir (Anlık Durum, Birleşik Rapor; 2.5.4'ten beri Cari Listesi ve Bakiyeler raporu ve Cari Mizanı'nın "Gecikmiş Borcu Olanlar" süzgeci).
    const useTyk = (withOverdue ?? (!ids && Boolean(user?.id) && !GATE_USERS.has(user?.id))) && !store.inTransaction && Boolean(invoiceModule()?.allObligations) && !invoiceModule()?.legacyView;
    const tykAll = useTyk ? invoiceModule().allObligations() : null;
    const day = today();
    // ids: tekli + deleted_at indeksini kapatır (birincil anahtar seçilir; değer aynı).
    const rows = only ? store.all(`${ACCOUNT_SQL} WHERE +a.deleted_at IS NULL AND a.id IN (SELECT value FROM json_each(?)) ORDER BY a.name COLLATE NOCASE`, only) : store.all(`${ACCOUNT_SQL} WHERE a.deleted_at IS NULL ORDER BY a.name COLLATE NOCASE`);
    const sums = new Map();
    for (const row of only ? store.all("SELECT account_id AS accountId, kind, SUM(amount) AS amount FROM account_entries WHERE account_id IN (SELECT value FROM json_each(?)) GROUP BY account_id, kind", only) : store.all("SELECT account_id AS accountId, kind, SUM(amount) AS amount FROM account_entries GROUP BY account_id, kind")) {
      if (!sums.has(row.accountId)) sums.set(row.accountId, { debt: 0, credit: 0, in: 0, out: 0 });
      sums.get(row.accountId)[row.kind] = Number(row.amount) || 0;
    }
    // KTA-X (S-D4A11-2 = A; BM-D4A13-1 (1)): K'de bankaya geçmemiş POS kaydının yeni yılda kalan ≤K izi (devir_role 'pos' — lib/devir/apply.mjs keepPosTrace) carinin bakiyesine GİRMEZ
    // (tahsilat K bakiyesinde, carinin devir açılışında). Kısmi dizinle ayrı okunup düşülür (idx_account_entries_devir_role; devirsiz dosyada boş — ana sorgu AYNEN).
    if (sums.size && posTraceReady()) {
      for (const row of only ? store.all("SELECT account_id AS accountId, kind, SUM(amount) AS amount FROM account_entries WHERE devir_role <> '' AND devir_role = 'pos' AND account_id IN (SELECT value FROM json_each(?)) GROUP BY account_id, kind", only) : store.all("SELECT account_id AS accountId, kind, SUM(amount) AS amount FROM account_entries WHERE devir_role <> '' AND devir_role = 'pos' GROUP BY account_id, kind")) {
        const sum = sums.get(row.accountId);
        if (sum) sum[row.kind] = roundMoney((Number(sum[row.kind]) || 0) - (Number(row.amount) || 0));
      }
    }
    const planMap = plans()?.summariesByAccount ? plans().summariesByAccount(ids, { queue: tykAll }) : new Map();
    // 2.5.3 P1 — B 259 (S-BITIS-1 = A): kilit varken yazılmış iadenin kartta tuttuğu payı olan kartlar (tek sorgu; yoksa boş) — planOwnRemaining onlarda kartın KENDİ kalanı (Toplam − tutulan
    // iade payı − ödenen; BM-UD4586E-K8 — K8 ve kart penceresinin ownRemaining'iyle aynı hesap: routes/plans.mjs heldOwnRemaining).
    // 2.5.3 P1e: ids'li çağrıda (kapının süzgeç yolu) yalnız o carilerin faturalarından okunur (ders 47).
    const keptPlans = invoiceModule()?.keptPlanIds ? invoiceModule().keptPlanIds(only) : null;
    // 2.5.3 P1f (hız — ders 47; temiz 100 binde 636 kartta Cari Listesi ~17 sn, WhatsApp alıcı listesi ~18–20 sn idi → ~1,6 sn / ~3,3–4,2 sn): o kartların faturaları TEK sorguda (heldOwnRemaining'in kart başına ilk
    // okuması — invoices.heldInvoicesOf; aynı koşullar, aynı seçim).
    const keptInvoices = keptPlans?.size && invoiceModule()?.heldInvoicesOf ? invoiceModule().heldInvoicesOf(keptPlans) : null;
    // 2.5.2 D4a TUR 3 (BM-D4A2-1 (1); tasarım d4a3 §2): devir kartı (açılış izi `devir-<yıl>-kart-`, lib/accounts.mjs isDevirCardEntry) carinin bakiyesine accountLedger'daki gibi girer —
    // kartın K'deki kalanı devrin net satırında: kart toplamı borç değil, devir açılışı alacak değil (yalnız K sonrası tahsilatlar); K'de kapanmış kartın kalanı da devrin satırlarında (vazgeçme yok).
    // Birincil anahtar aralığıyla okunur (devirsiz dosyada boş; tarama yok).
    const devirOpenings = new Map();
    for (const entry of store.all("SELECT id, plan_id AS planId, amount, date, opening FROM plan_entries WHERE id >= 'devir-' AND id < 'devir.' AND opening = 1 AND kind = 'in'")) if (isDevirCardEntry(entry)) devirOpenings.set(entry.planId, entry);
    // 2.5.2 D4a TUR 10 — İş 1 (7a; BM-D4A9-4 (3)): devir kartında kalan Excel açılışı (K'den SONRA yüklenmiş, Kayıt Tarihi ≤ K — yeni yılda yalnız Tahsilat okumaları için İZ) K'de ödenmiş
    // sayılıp devrin net satırına girdi (devir/plan-reader.mjs cardsAt excelIzMinor) — accountLedger'daki gibi carinin bakiyesine ikinci kez alacak yazılmaz (lib/accounts.mjs izCredit). Yalnız devir
    // kartı olan dosyada okunur (devirsiz dosyada sorgu yok).
    const devirIz = new Map();
    if (devirOpenings.size) for (const row of store.all("SELECT e.plan_id AS planId, SUM(e.amount) AS amount FROM plan_entries e JOIN plans p ON p.id = e.plan_id WHERE e.plan_id IN (SELECT value FROM json_each(?)) AND e.opening = 1 AND e.kind = 'in' AND NOT (e.id >= 'devir-' AND e.id < 'devir.') AND COALESCE(p.import_id, '') <> '' AND COALESCE(p.covers_balance, 0) = 0 GROUP BY e.plan_id", JSON.stringify([...devirOpenings.keys()]))) devirIz.set(row.planId, roundMoney(Number(row.amount) || 0));
    // KTA-X: devir kartının bekleyen POS izi (açılıştan önce tarihli, açılış olmayan satır — lib/accounts.mjs posIz ile AYNI tanım) da carinin bakiyesine ikinci kez girmez.
    if (devirOpenings.size) {
      for (const row of store.all("SELECT e.plan_id AS planId, e.kind, e.amount, e.date FROM plan_entries e WHERE e.plan_id IN (SELECT value FROM json_each(?)) AND e.opening = 0 AND e.date < ?", JSON.stringify([...devirOpenings.keys()]), [...devirOpenings.values()].reduce((max, entry) => (String(entry.date) > max ? String(entry.date) : max), ""))) {
        if (String(row.date) >= String(devirOpenings.get(row.planId)?.date || "")) continue;
        devirIz.set(row.planId, roundMoney((devirIz.get(row.planId) || 0) + (row.kind === "out" ? -1 : 1) * (Number(row.amount) || 0)));
      }
    }
    // 2.3.0 İz 1.6 (plan §3.11b/5): cari başına açık şüpheli alacak (TL) — listede "Şüpheli" rozeti, ANLIK DURUM alacak toplamında ayrı satır.
    // Şüpheli hiç kullanılmamışsa tek sorgu, boş (lib/bank/doubtful.mjs doubtfulOpenByAccount).
    // TEK ADAY HIZ (t3hiz): ids'li çağrıda (kartın bakiye / sınır okuması, yazım yanıtı) yalnız o carilerin şüphelisi — önceden her çağrıda bütün şirketin ayırıcısı koşuyordu.
    const doubtfulMap = doubtful()?.openByAccount ? doubtful().openByAccount(only ? { parties: [...ids] } : {}).byAccount : new Map();
    const search = searchOf(q);
    const totals = { count: 0, debtor: 0, creditor: 0, debtorCount: 0, creditorCount: 0, balance: 0, overdue: 0, overdueCount: 0, planRemaining: 0, doubtful: 0, doubtfulCount: 0, ...(range ? { collected: emptyCollected(), collectedCount: 0 } : {}) };
    const labels = new Set();
    const out = [];
    for (const row of rows) {
      if (!rowMatches(row, { status, type, group, subgroup }, search)) continue;
      // Ek alanlar sayfaya girerken ayrıştırılır (200 bin satırda hepsini ayrıştırmak boşuna); etiketler ham metinden.
      if (row.fieldsJson && row.fieldsJson !== "[]") for (const match of row.fieldsJson.matchAll(/"label":"((?:[^"\\]|\\.)*)"/g)) labels.add(JSON.parse(`"${match[1]}"`));
      const sum = sums.get(row.id) || { debt: 0, credit: 0, in: 0, out: 0 };
      const accountPlans = planMap.get(row.id) || [];
      let planDebit = 0;
      let planCredit = 0;
      let overdue = 0;
      let overdueCount = 0;
      let planRemaining = 0;
      let planOwnRemaining = 0;
      let planOverdueCount = 0;
      let next = null;
      for (const plan of accountPlans) {
        const total = roundMoney(Number(plan.total) || 0);
        const paid = roundMoney(Number(plan.totals.paid) || 0);
        const devirOpening = devirOpenings.get(plan.id);
        planDebit += plan.coversBalance || devirOpening ? 0 : total;
        // 2.5.0 Ç7b tur 3b: kapalı kartın düşülen kalanı TEK yardımcıdan (eski kuralda paid + max(0, tutar − paid) = bugünkü max(tutar, paid); Borçta Kalsın'da 0).
        planCredit += devirOpening ? paid - roundMoney(Number(devirOpening.amount) || 0) - (devirIz.get(plan.id) || 0) + (devirClosedAtK(plan, devirOpening) ? 0 : waivedOf(plan, paid)) : paid + waivedOf(plan, paid);
        if (plan.status !== "closed") {
          // S129 = A: "Taksitten Kalan" (liste, PDF, Excel) kart penceresinin Kalan'ıyla aynı — kullanıcı isteğinde kuyruktan; iç çağıranlarda (kuyruk okunmaz) kartın kendi hesabı.
          const view = tykAll && plans()?.shownTotalsOf ? plans().shownTotalsOf(plan, tykAll.get(row.id)) : null;
          planRemaining += view ? Math.max(0, view.remaining) : Math.max(0, total - paid);
          const held = keptPlans?.has(plan.id) && plans()?.heldOwnRemaining ? plans().heldOwnRemaining(plan.id, keptInvoices ? { invoiceId: keptInvoices.get(plan.id) ?? null } : null) : null;
          planOwnRemaining += Math.max(0, held ?? total - paid);
          overdue += plan.totals.overdue || 0;
          overdueCount += plan.totals.overdueCount || 0;
          // Birleşik tur 8 (S142 = A): satırın "N geciken" ve sıradaki taksiti kart penceresiyle aynı hesaptan (kullanıcı isteğinde kuyruk görünümü; iç çağıranlarda kartın kendi hesabı).
          planOverdueCount += plan.view ? plan.view.overdueCount : plan.totals.overdueCount || 0;
          const planNext = plan.view ? plan.view.next : plan.next;
          if (planNext && (!next || planNext.dueDate < next.dueDate)) next = { ...planNext, planId: plan.id };
        }
      }
      const debit = roundMoney(sum.debt + sum.out + planDebit);
      const credit = roundMoney(sum.credit + sum.in + planCredit);
      const bal = roundMoney(debit - credit);
      const side = balanceSide(bal);
      // Ç5-B: satırın gecikmişi TYK'dan (cari kartı "Gecikmiş Borç" ile aynı sayı); taksit kartlarının eski gecikmişi overdueInstallments*.
      const overdueInstallments = overdue;
      const overdueInstallmentCount = overdueCount;
      let promiseUntil = "";
      if (tykAll) {
        const tyk = tykAll.get(row.id);
        const t = tyk ? tykTotals(tyk, { day, reminders: false }) : { overdueDebt: 0, overdueDebtCount: 0, promiseUntil: "" };
        overdue = t.overdueDebt;
        overdueCount = t.overdueDebtCount;
        promiseUntil = t.promiseActive ? t.promiseUntil : "";
      }
      if (balance === "debtor" && side !== "debtor") continue;
      if (balance === "creditor" && side !== "creditor") continue;
      if (balance === "zero" && side !== "zero") continue;
      // "Sadece bakiyesi olanlar" (v2.0.10): borçlu ya da alacaklı; kapalı cariler gizlenir.
      if (balance === "nonzero" && side === "zero") continue;
      if (balance === "overdue" && !overdueCount) continue;
      const activePlans = accountPlans.filter(item => item.status !== "closed").length;
      if (plan === "none" && activePlans) continue;
      if (plan === "has" && !activePlans) continue;
      // 2.5.2 S-BKT2-1 = A (kullanıcı 03.12.2026 11:15 UTC): carinin Tahsilat'ı Excel'den gelen açılışı (Önceden Ödenen) İÇERİR (lib/account-collections.mjs withOpening —
      // Grup Özeti ile TEK kural); satır, kart, TOPLAM, "Tahsilat · N cari", PDF / Excel / Yazdır bu sayıyı okur. 'Önceden Ödenen (Açılış)' kırılım olarak kalır.
      const collected = collections ? withOpening(collections.get(row.id) || emptyCollected()) : null;
      // "Bu Dönemde Ödeme Yapanlar": dönemde tahsilatı olan (beş yol + Diğer + Excel'den gelen önceden ödenen — yalnız açılışı olan cari de görünür; S-BKT2-1 = A).
      if (collections && paid && !(collected.total > 0.005)) continue;
      totals.count += 1;
      if (collected) {
        addCollected(totals.collected, collected);
        if (collected.total > 0.005) totals.collectedCount += 1;
      }
      totals.balance = roundMoney(totals.balance + bal);
      if (side === "debtor") {
        totals.debtor = roundMoney(totals.debtor + bal);
        totals.debtorCount += 1;
      }
      if (side === "creditor") {
        totals.creditor = roundMoney(totals.creditor - bal);
        totals.creditorCount += 1;
      }
      totals.overdue = roundMoney(totals.overdue + overdue);
      totals.overdueCount += overdueCount;
      totals.planRemaining = roundMoney(totals.planRemaining + planRemaining);
      const doubtfulOpen = roundMoney((doubtfulMap.get(row.id)?.openMinor || 0) / 100);
      if (doubtfulOpen > 0) {
        totals.doubtful = roundMoney(totals.doubtful + doubtfulOpen);
        totals.doubtfulCount += 1;
      }
      out.push({
        id: row.id,
        refNo: row.refNo || "",
        type: row.type,
        name: row.name,
        phone: row.phone,
        email: row.email,
        address: row.address,
        note: row.note,
        registeredOn: row.registeredOn || "",
        groupId: row.groupId,
        subgroupId: row.subgroupId,
        groupName: row.groupName,
        subgroupName: row.subgroupName,
        caseKey: row.caseKey || "",
        caseSource: row.caseSource || "",
        caseTitle: row.caseTitle || "",
        status: row.status,
        // v2.0.15: fatura kimliği (listede VKN/TCKN ile arama, fatura ekranında cari seçimi).
        taxNo: row.taxNo || "",
        taxOffice: row.taxOffice || "",
        partyKind: row.partyKind || "",
        city: row.city || "",
        district: row.district || "",
        eInvoice: Number(row.eInvoice) === 1,
        dueDays: Number(row.dueDays) || 0,
        debit,
        credit,
        balance: bal,
        side,
        planCount: accountPlans.length,
        activePlans,
        planRemaining: roundMoney(planRemaining),
        // Kartların KENDİ hesabıyla kalan toplamı (S129 öncesinin "Taksitten Kalan"ı) — onarım / göç karşılaştırmaları için (overdueInstallments ile aynı düzen).
        planOwnRemaining: roundMoney(planOwnRemaining),
        overdue: roundMoney(overdue),
        overdueCount,
        overdueInstallments: roundMoney(overdueInstallments),
        overdueInstallmentCount,
        // S142 = A: listedeki "N geciken" (kart penceresinin geciken taksit sayısı; kuyruk görünümü).
        planOverdueCount,
        // "Ödeme Sözü Var" (S52 / S72 / S73; görünüm — otomatik hatırlatma elemesi Ç5-C): söz bugün ya da sonra ve gecikmiş borç var.
        promiseUntil,
        next,
        // Açık şüpheli alacak (TL; 0 = yok). Kart bakiyesi şüpheliyi de kapsar (120 + 128 = kart).
        doubtfulOpen,
        ...(collected ? { collected } : {}),
        fieldsJson: row.fieldsJson,
      });
    }
    const byName = (a, b) => collator.compare(a.name, b.name);
    const compare = {
      no: (a, b) => refCompare(a, b) || byName(a, b),
      name: byName,
      balance: (a, b) => b.balance - a.balance || byName(a, b),
      registered: (a, b) => String(b.registeredOn).localeCompare(String(a.registeredOn)) || refCompare(a, b),
      overdue: (a, b) => b.overdue - a.overdue || byName(a, b),
    }[sort];
    out.sort(compare);
    // Grup ağacı carilerin sayısıyla (taksit kartlarıyla aynı gruplar).
    const counts = new Map();
    for (const row of rows) {
      if (row.groupId) counts.set(row.groupId, (counts.get(row.groupId) || 0) + 1);
      if (row.subgroupId) counts.set(row.subgroupId, (counts.get(row.subgroupId) || 0) + 1);
    }
    // ids (kapı): grup ağacı istenmez (bütün kartları sayar; 100.000 satırda ~5 ms/yazım).
    const tree = (!only && plans()?.groupTree ? plans().groupTree() : []).map(item => ({ ...item, count: counts.get(item.id) || 0, subgroups: item.subgroups.map(sub => ({ ...sub, count: counts.get(sub.id) || 0 })) }));
    return { accounts: out, totals, sort, groups: tree, fieldLabels: [...labels].slice(0, 200), canManage: canUser(user, "accounts.manage"), canCollect: canUser(user, "accounts.collect"), canPlan: canUser(user, "plans.manage"), today: today(), ...(range ? { period: { key: range.key, from: range.from, to: range.to, label: PERIOD_LABELS[range.key] } } : {}) };
  }

  // Liste sayfa sayfa gelir (200 bin caride tek yanıt 80 MB olurdu): limit/offset; toplamlar ve sayı tüm süzgeç için.
  const pageOf = (data, key, params, user) => {
    const limit = Math.min(5000, Math.max(1, Math.trunc(Number(params.get("limit")) || 300)));
    const offset = Math.max(0, Math.trunc(Number(params.get("offset")) || 0));
    const shown = data[key].slice(offset, offset + limit).map(withExtra);
    return { ...data, [key]: seesPlans(user) ? shown : shown.map(cardFree), ...(seesPlans(user) ? {} : { totals: cardFree(data.totals), plansHidden: true }), total: data[key].length, offset, limit, hasMore: offset + limit < data[key].length };
  };
  router.get("/api/workspace/accounts", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    ok(res, pageOf(list(user, listQuery(url.searchParams, user)), "accounts", url.searchParams, user));
  });

  // 2.5.1 Mİ-2 — GRUP ÖZETİ (KULLANICI 27.11, AYNEN: "… A grubu carisi, B grubu carisi, yada firma hangi isimlerle kaç tane cari grubu açtıysa, grup bazında çeşitli
  // senaryoları görüntüleme seçenekleri ekle"): firmanın açtığı HER grup bir satır, alt grupları kırılım, görünen grubu olmayanlar "Grupsuz". Liste'nin list()'i BİR kez,
  // aynı süzgeçlerle (grup / alt grup hariç) koşar; satırlar carilerin Liste'deki sayılarından toplanır → grup satırlarının toplamı = TOPLAM = süzgeçsiz Liste kartları
  // (yapı gereği; ikinci hesap yok). Sütunlar: Cari, Bakiye (borçlu +, alacaklı −), Taksitlerden Kalan, Gecikmiş Borç (Liste kartıyla aynı), Geciken Taksit (satırlardaki
  // "N geciken"), dönemin Tahsilat'ı ve kırılımı (Nakit, POS, Havale / EFT, Çek, Senet, Diğer) + Önceden Ödenen (Açılış) ayrı. Carinin eski tahsilatı BUGÜNKÜ grubunda.
  const GROUP_SUM_KEYS = ["count", "balance", "planRemaining", "overdue", "overdueCount", "lateInstallments"];
  const blankGroupRow = (id, name, kind) => ({ id, name, kind, count: 0, balance: 0, planRemaining: 0, overdue: 0, overdueCount: 0, lateInstallments: 0, collected: emptyCollected() });
  const addToGroupRow = (target, item) => {
    target.count += 1;
    target.balance = roundMoney(target.balance + item.balance);
    target.planRemaining = roundMoney(target.planRemaining + item.planRemaining);
    target.overdue = roundMoney(target.overdue + item.overdue);
    target.overdueCount += item.overdueCount || 0;
    target.lateInstallments += item.planOverdueCount ?? item.overdueInstallmentCount ?? 0;
    addCollected(target.collected, item.collected);
  };
  function groupSummary(user, query) {
    const range = periodOf(query.period || "today", today(), { from: query.from, to: query.to });
    if (range?.error) throw new HttpError(400, range.error, { code: "period-invalid", field: "period" });
    const data = list(user, { ...query, group: "", subgroup: "", period: range.key, from: range.from, to: range.to });
    const rows = new Map();
    for (const group of data.groups) {
      const row = blankGroupRow(group.id, group.name, "group");
      row.subgroups = new Map(group.subgroups.map(sub => [sub.id, blankGroupRow(sub.id, sub.name, "subgroup")]));
      rows.set(group.id, row);
    }
    const none = blankGroupRow(NO_GROUP, "Grupsuz", "none");
    const lateInstallments = { value: 0 };
    for (const item of data.accounts) {
      lateInstallments.value += item.planOverdueCount ?? item.overdueInstallmentCount ?? 0;
      if (!item.groupName) {
        addToGroupRow(none, item);
        continue;
      }
      if (!rows.has(item.groupId)) rows.set(item.groupId, { ...blankGroupRow(item.groupId, item.groupName, "group"), subgroups: new Map() });
      const row = rows.get(item.groupId);
      addToGroupRow(row, item);
      const subKey = item.subgroupName ? item.subgroupId : NO_GROUP;
      if (!row.subgroups.has(subKey)) row.subgroups.set(subKey, blankGroupRow(subKey, item.subgroupName || "Alt Grupsuz", subKey === NO_GROUP ? "none" : "subgroup"));
      addToGroupRow(row.subgroups.get(subKey), item);
    }
    const groups = [...rows.values()].map(row => {
      // Alt grubu hiç olmayan grupta kırılım yok; alt grubu olan grupta alt gruba bağlı olmayan cariler "Alt Grupsuz" satırında (kırılımın toplamı = grup).
      const subs = [...row.subgroups.values()];
      const real = subs.filter(sub => sub.kind === "subgroup");
      const rest = subs.find(sub => sub.kind === "none");
      return { ...row, subgroups: real.length ? [...real, ...(rest ? [rest] : [])] : [] };
    });
    if (none.count) groups.push({ ...none, subgroups: [] });
    // 2.5.2 S-GRT-1 = A (kullanıcı 03.12.2026 05:55 UTC) + S-BKT2-1 = A (kullanıcı 03.12.2026 11:15 UTC): Grup Özeti'nin (ve onu okuyan 'Grup Bazında Tahsilat ve Gecikme'
    // raporunun) Tahsilat'ı ve TOPLAM'ı Excel'den gelen açılışı (Önceden Ödenen) İÇERİR; 'Önceden Ödenen (Açılış)' kırılım sütunu (kırılımların toplamı = Tahsilat). Açılış
    // list()'te (cari başına, lib/account-collections.mjs withOpening — TEK kural) katılır; burada yalnız Liste'nin sayıları toplanır → Grup Özeti satırı = o gruba süzülmüş
    // Liste kartı (Tahsilat ve "Tahsilat · N cari"), "Bu Dönemde Ödeme Yapanlar" işaretli / işaretsiz TOPLAM aynı (yalnız açılışı olan cari süzgeçte de var — BKT-2 dar kontrolü ORTA-2).
    const totals = { count: data.totals.count, balance: data.totals.balance, planRemaining: data.totals.planRemaining, overdue: data.totals.overdue, overdueCount: data.totals.overdueCount, lateInstallments: lateInstallments.value, collected: data.totals.collected, collectedCount: data.totals.collectedCount };
    return { groups, totals, period: data.period, canManage: data.canManage, today: data.today };
  }
  // Grup Özeti'nin sütunları (ekran = PDF = Excel): Diğer ve Önceden Ödenen yalnız değer varsa.
  function groupSummaryColumns(summary, cards = true) {
    const ways = COLLECTION_WAYS.filter(way => way !== "other" || summary.totals.collected.other > 0.005);
    return [
      ["name", "Grup", "text"],
      ["count", "Cari", "number"],
      ["balance", "Bakiye", "money"],
      ...(cards ? [["planRemaining", "Taksitlerden Kalan", "money"]] : []),
      ["overdue", "Gecikmiş Borç", "money"],
      ...(cards ? [["lateInstallments", "Geciken Taksit", "number"]] : []),
      ["total", "Tahsilat", "money"],
      ...ways.map(way => [way, COLLECTION_LABELS[way], "money"]),
      ...(summary.totals.collected.opening > 0.005 ? [["opening", COLLECTION_LABELS.opening, "money"]] : []),
    ];
  }
  const cardFreeGroup = ({ planRemaining, lateInstallments, ...row }) => ({ ...row, ...(row.subgroups ? { subgroups: row.subgroups.map(cardFreeGroup) } : {}) });
  const groupCell = (row, key) => (key === "name" ? row.name : key === "total" || COLLECTION_WAYS.includes(key) || key === "opening" ? row.collected[key] : row[key]);
  const flatGroupRows = summary => summary.groups.flatMap(row => [row, ...row.subgroups.map(sub => ({ ...sub, name: `   › ${sub.name}`, sub: true }))]);
  const periodText = period => (period ? `${period.label}: ${period.from === period.to ? dayText(period.from) : `${dayText(period.from)} – ${dayText(period.to)}`}` : "");
  // Seçici araması (11.10.2026 hız düzeltmesi; plan §3.11 madde 5 "arama < 1 sn"): eşleşen cariler listedeki kuralla (rowMatches) ve listedeki
  // sırayla (Cari No, ad) bulunur; bakiye ve taksit özeti YALNIZ gösterilecek ilk `limit` cari için hesaplanır (list'in ids kipi — kapının
  // da kullandığı, cari başına aynı hesap). Önceden her harfte bütün carilerin hareket toplamları ve taksit özetleri kuruluyordu (100.000 para
  // satırında istek başına ~0,3 sn; çok kullanıcıda saniyeler). Sonuç aynı.
  function searchAccounts(user, { q = "", type = "", prefer = "", limit = 20 } = {}) {
    const search = searchOf(q);
    const byName = (a, b) => collator.compare(a.name, b.name);
    const matched = store.all(`${ACCOUNT_SQL} WHERE a.deleted_at IS NULL ORDER BY a.name COLLATE NOCASE`)
      .filter(row => rowMatches(row, { status: "all", type, group: "", subgroup: "" }, search))
      .map(row => ({ id: row.id, refNo: row.refNo || "", name: row.name, type: row.type }))
      .sort((a, b) => refCompare(a, b) || byName(a, b));
    // v2.0.17 (müşteri: çek cirosunda cari bulunmuyor): tür KISITI yerine "prefer" — o türdekiler üstte, bütün cariler listede
    // (müşteriye de ciro edilir: borç ödemesi, mal alımı). Ciro, tahsil/ödeme ve teminat seçicileri bunu kullanır.
    if (prefer) matched.sort((a, b) => Number(b.type === prefer) - Number(a.type === prefer));
    const top = matched.slice(0, limit);
    if (!top.length) return [];
    const byId = new Map(list(user, { q, status: "all", type, ids: top.map(item => item.id) }).accounts.map(item => [item.id, item]));
    return top.map(item => byId.get(item.id)).filter(Boolean);
  }
  // Seçici (taksit kartı formu, stok hareketi): hafif arama, en çok 20 sonuç.
  router.get("/api/workspace/accounts/search", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const prefer = isAccountType(text(url.searchParams.get("prefer"))) ? text(url.searchParams.get("prefer")) : "";
    const found = searchAccounts(user, { q: text(url.searchParams.get("q")).slice(0, 120), type: isAccountType(text(url.searchParams.get("type"))) ? text(url.searchParams.get("type")) : "", prefer });
    ok(res, found.map(withExtra).map(item => ({ id: item.id, refNo: item.refNo, name: item.name, phone: item.phone, type: item.type, registeredOn: item.registeredOn || "", groupId: item.groupId || "", subgroupId: item.subgroupId || "", groupName: item.groupName, subgroupName: item.subgroupName, balance: item.balance, status: item.status, caseKey: item.caseKey || "", caseSource: item.caseSource || "", caseTitle: item.caseTitle || "" })));
  });

  // ---------- Yazma ----------
  function fieldsInput(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const out = [];
    for (const item of value.slice(0, MAX_FIELDS)) {
      const label = String(item?.label ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
      const fieldValue = String(item?.value ?? "").trim().slice(0, 1000);
      if (!label || seen.has(label.toLocaleLowerCase("tr-TR"))) continue;
      seen.add(label.toLocaleLowerCase("tr-TR"));
      out.push({ label, value: fieldValue });
    }
    return out;
  }
  const accountInput = (body, user, previous = null) => {
    const name = limited(body.name, 160, "Ad / Unvan");
    if (!name) throw new HttpError(400, "Carinin adını ya da unvanını yazın.");
    const type = isAccountType(text(body.type)) ? text(body.type) : previous?.type || "customer";
    const caseKey = limited(body.caseKey, 200, "Kayıt");
    const caseSource = caseKey ? limited(body.caseSource, 200, "Veri oturumu") || currentSource() : "";
    const caseTitle = caseKey ? limited(body.caseTitle, 200, "Kayıt adı") : "";
    // Tablodaki kayda yeni ya da değişen bağ, açık veri oturumunda var olan kayda gitmeli (taksit kartıyla aynı kural).
    const linkChanged = caseKey !== String(previous?.caseKey || "") || caseSource !== String(previous?.caseSource || "");
    if (caseKey && linkChanged && caseSource === currentSource() && dataset?.hasRecord && !dataset.hasRecord(caseKey)) throw new HttpError(400, "Bağlanacak kayıt açık veri oturumunda bulunamadı. Tablodan seçerek bağlayın.");
    // Bir kayda tek cari bağlanır (v2.0.7): aynı kişi iki carinin defterine bölünmesin.
    if (caseKey && linkChanged) {
      const taken = store.get("SELECT name FROM accounts WHERE deleted_at IS NULL AND case_key = ? AND case_source = ? AND id <> ?", caseKey, caseSource, previous?.id || "");
      if (taken) throw new HttpError(409, `Bu kayda zaten "${taken.name}" carisi bağlı. Aynı kişiyse o cariyi kullanın.`);
    }
    const groups = plans()?.resolveGroups ? plans().resolveGroups(body, user) : { groupId: null, subgroupId: null };
    return {
      ...taxInput(body, previous),
      name,
      type,
      refNo: limited(body.refNo, 30, "Cari No"),
      phone: limited(body.phone, 60, "Telefon"),
      email: limited(body.email, 160, "E-posta"),
      address: limited(body.address, 500, "Adres"),
      note: limited(body.note, 2000, "Bilgi notu"),
      registeredOn: dateOf(body.registeredOn, "Kayıt tarihi", previous?.registeredOn || today()),
      fields: fieldsInput(body.fields ?? previous?.fields),
      status: body.status === "passive" ? "passive" : body.status === "active" ? "active" : previous?.status || "active",
      caseKey,
      caseSource,
      caseTitle,
      ...groups,
    };
  };
  // v2.0.15: carinin fatura kimliği (UBL-TR Party). Kimlik yazıldıysa geçerli olmalı; tür (tüzel/gerçek) seçilmediyse
  // kimliğin uzunluğundan çıkarılır (10 hane VKN → tüzel, 11 hane TCKN → gerçek kişi). Gerçek kişide ad ve soyad e-Belgede
  // ayrı yazılır: kartta boşsa tam addan önerilir (son sözcük soyadı). IBAN ve MERSİS biçim/denetim hanesiyle sınanır.
  // e-Fatura mükellefi işaretli caride VKN/TCKN zorunludur (e-Fatura ancak kimlikle gönderilir).
  function taxInput(body, previous = null) {
    const pick = (key, max, label) => limited(body[key] ?? previous?.[key] ?? "", max, label);
    const taxNo = String(body.taxNo ?? previous?.taxNo ?? "").replace(/\s+/g, "");
    let partyKind = ["company", "person"].includes(text(body.partyKind)) ? text(body.partyKind) : body.partyKind === "" ? "" : previous?.partyKind || "";
    if (taxNo) {
      const id = classifyTaxId(taxNo, { allowAnonymous: true });
      if (!id.ok) throw new HttpError(400, id.kind === "vkn" ? "Vergi kimlik numarası (VKN) geçersiz: denetim hanesi tutmuyor." : id.kind === "tckn" ? "TC kimlik numarası geçersiz: denetim haneleri tutmuyor." : "VKN 10, TCKN 11 haneli olmalı.", { code: "tax-id-invalid", field: "taxNo" });
      if (!partyKind) partyKind = id.kind === "vkn" ? "company" : "person";
      if (partyKind === "company" && id.kind === "tckn" && taxNo !== ANONYMOUS_TCKN) throw new HttpError(400, "Tüzel kişide (şirket) 10 haneli vergi kimlik numarası (VKN) yazılır.", { code: "tax-id-invalid", field: "taxNo" });
    }
    const mersisNo = String(body.mersisNo ?? previous?.mersisNo ?? "").replace(/\s+/g, "");
    if (mersisNo && !isValidMersis(mersisNo)) throw new HttpError(400, "MERSİS numarası 16 haneli olmalı.", { code: "mersis-invalid", field: "mersisNo" });
    const iban = normalizeIban(body.iban ?? previous?.iban ?? "");
    if (iban && !isValidIban(iban)) throw new HttpError(400, "IBAN geçersiz: TR ile başlayan 26 karakter olmalı ve denetim haneleri tutmalı.", { code: "iban-invalid", field: "iban" });
    const eInvoice = body.eInvoice === undefined ? Number(previous?.eInvoice || 0) : body.eInvoice === true || body.eInvoice === 1 || body.eInvoice === "1" || body.eInvoice === "true" ? 1 : 0;
    if (eInvoice && !taxNo) throw new HttpError(400, "e-Fatura mükellefi carinin VKN ya da TCKN'si yazılmalı.", { code: "tax-id-required", field: "taxNo" });
    const dueRaw = body.dueDays ?? previous?.dueDays ?? 0;
    const dueDays = dueRaw === "" || dueRaw === null ? 0 : Math.trunc(Number(dueRaw));
    if (!Number.isFinite(dueDays) || dueDays < 0 || dueDays > 3650) throw new HttpError(400, "Vade günü 0 ile 3650 arasında olmalı.", { code: "due-days-invalid", field: "dueDays" });
    const eProfile = ["TEMELFATURA", "TICARIFATURA"].includes(text(body.eProfile ?? previous?.eProfile)) ? text(body.eProfile ?? previous?.eProfile) : "";
    let firstName = pick("firstName", 80, "Adı");
    let familyName = pick("familyName", 80, "Soyadı");
    if (partyKind !== "person") firstName = familyName = "";
    return {
      taxNo,
      taxOffice: pick("taxOffice", 120, "Vergi Dairesi"),
      mersisNo,
      tradeRegistry: pick("tradeRegistry", 40, "Ticaret Sicil No"),
      partyKind,
      firstName,
      familyName,
      city: pick("city", 80, "İl"),
      district: pick("district", 80, "İlçe"),
      postalCode: pick("postalCode", 10, "Posta Kodu"),
      country: pick("country", 80, "Ülke"),
      website: pick("website", 200, "Web Sitesi"),
      iban,
      dueDays,
      eInvoice,
      eAlias: pick("eAlias", 160, "e-Fatura Posta Kutusu"),
      eProfile,
    };
  }
  const TAX_COLUMNS = [
    ["tax_no", "taxNo"], ["tax_office", "taxOffice"], ["mersis_no", "mersisNo"], ["trade_registry", "tradeRegistry"], ["party_kind", "partyKind"], ["first_name", "firstName"], ["family_name", "familyName"],
    ["city", "city"], ["district", "district"], ["postal_code", "postalCode"], ["country", "country"], ["website", "website"], ["iban", "iban"], ["due_days", "dueDays"], ["e_invoice", "eInvoice"], ["e_alias", "eAlias"], ["e_profile", "eProfile"],
  ];
  const writeTax = (id, input) =>
    store.run(
      `UPDATE accounts SET ${TAX_COLUMNS.map(([column]) => `${column} = ?`).join(", ")} WHERE id = ?`,
      ...TAX_COLUMNS.map(([column, key]) => (["due_days", "e_invoice"].includes(column) ? Math.trunc(Number(input[key]) || 0) : String(input[key] ?? ""))),
      id,
    );
  const nextRef = () => {
    let max = 0;
    for (const row of store.all("SELECT ref_no AS refNo FROM accounts WHERE deleted_at IS NULL")) {
      const value = Number(String(row.refNo || "").replace(",", "."));
      if (Number.isFinite(value) && value > max) max = Math.floor(value);
    }
    return String(max + 1);
  };
  // Numara başka bir caride kullanılıyorsa sıradaki numara verilir (iki carinin aynı numarası olmaz).
  const freeRef = refNo => (refNo && !store.get("SELECT 1 AS found FROM accounts WHERE deleted_at IS NULL AND ref_no = ?", refNo) ? refNo : "");
  function insertAccount(user, input) {
    const id = newId("account");
    store.run(
      "INSERT INTO accounts (id, ref_no, type, name, phone, email, address, registered_on, group_id, subgroup_id, note, fields_json, case_key, case_source, case_title, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, freeRef(input.refNo) || nextRef(), input.type || "customer", input.name, input.phone || "", input.email || "", input.address || "", input.registeredOn || today(), input.groupId || null, input.subgroupId || null, input.note || "", JSON.stringify(input.fields || []),
      input.caseKey || "", input.caseKey ? input.caseSource || currentSource() : "", input.caseKey ? input.caseTitle || "" : "", input.status || "active", user.id, now(), now(),
    );
    if (input.taxNo !== undefined) writeTax(id, input);
    if (input.waOptOut) store.run("UPDATE accounts SET wa_opt_out = 1 WHERE id = ?", id);
    return id;
  }
  // 2.4.8 W2: "WhatsApp Mesajı İstemiyor" (accounts.wa_opt_out; bilgi alanı — defteri ve mutabakatı değiştirmez, lib/db.mjs INFO_COLUMNS). Gövdede
  // anahtar yoksa önceki değer kalır (Pasife Al gibi kısmi PUT'lar işareti silmez).
  const optOutOf = (body, previous = 0) => (body && Object.hasOwn(body, "waOptOut") ? (body.waOptOut === true || body.waOptOut === 1 || body.waOptOut === "1" ? 1 : 0) : Number(previous) === 1 ? 1 : 0);

  // Açılış bakiyesinin yönü (v2.0.13). "auto": türe göre — müşteride artı tutar Borçlu (bize borçlu), tedarikçide artı tutar
  // Alacaklı (tedarikçiye borcumuz; tedarikçi listelerinde bakiye böyle yazılır). "debt"/"credit": kullanıcı seçer.
  // Eksi tutar her zaman ters yöndür.
  const openingKind = (amount, type, side = "auto") => {
    const natural = side === "debt" ? "debt" : side === "credit" ? "credit" : type === "supplier" ? "credit" : "debt";
    return amount > 0 ? natural : natural === "debt" ? "credit" : "debt";
  };
  const sideOf = value => (["debt", "credit"].includes(text(value)) ? text(value) : "auto");
  // 2.4.5 madde 6 (K6.1): Açılış Bakiyesi'nin vade alanları (POST / PUT /api/workspace/accounts). Açılış satırı programın yazdığı açıklamadan tanınır
  // (POST bu adla yazar; Excel'den cari yükleme de) — ilk yazılan; kullanıcı açıklamasını değiştirdiyse satır cari kartındaki Borç / Alacak düzeltmesinden.
  const OPENING_NOTE = "Açılış bakiyesi";
  const OPENING_DUE_FIELDS = Object.freeze({ due: "openingDueDate", expected: "openingExpectedDate" });
  // 2.4.6 madde 12 (K6.5 (2)): açılış satırı işaretinden (is_opening, göç v35) tanınır, açıklamasından değil — kullanıcı açıklamayı değiştirse de açılış kalır.
  const openingEntryOf = accountId => store.get("SELECT id, kind, date, due_date AS dueDate, expected_date AS expectedDate FROM account_entries WHERE account_id = ? AND is_opening = 1 AND source = '' AND kind IN ('debt', 'credit') ORDER BY rowid LIMIT 1", accountId);
  const assertNoOpeningDue = due => {
    if (due.dueDate || due.expectedDate) throw new HttpError(400, "Vade Tarihi ve Beklenen Ödeme Tarihi açılış bakiyesiyle birlikte girilir; Açılış Bakiyesi'ni yazın ya da tarihleri silin.", { code: "opening-missing", field: due.dueDate ? OPENING_DUE_FIELDS.due : OPENING_DUE_FIELDS.expected });
  };
  // Düzenle (PUT): gövdede openingDueDate / openingExpectedDate anahtarı varsa açılış satırına yazılır (bilgi alanı; tutar, tarih, yön değişmez).
  // Kapanmış dönemdeki açılışın tarihleri cari hareketi gibi kilitlidir. Dönüş: değişti mi.
  function setOpeningDue(user, accountId, body) {
    if (!body || ![OPENING_DUE_FIELDS.due, OPENING_DUE_FIELDS.expected].some(key => Object.hasOwn(body, key))) return false;
    const opening = openingEntryOf(accountId);
    if (!opening) {
      assertNoOpeningDue(dueInput(body, { kind: "debt", date: "", fields: OPENING_DUE_FIELDS }));
      return false;
    }
    const next = dueInput(body, { kind: opening.kind, date: opening.date, previous: opening, fields: OPENING_DUE_FIELDS, what: "açılış bakiyesinin" });
    if (next.dueDate === opening.dueDate && next.expectedDate === opening.expectedDate) return false;
    period?.assertOpen(opening.date, "Açılış bakiyesi");
    // 2.5.2 D4a tur 2 (BM-DKDV (2); eksik yol): devrin yazdığı açılış satırının (devir_run) vadesi / beklenen tarihi bu formdan değişmez — tek borç sırasındaki yeri devrin planından.
    assertNotDevirRow({ devirRun: devirRunOf(store, "account_entries", opening.id) }, { what: "Açılış bakiyesinin vadesi", date: opening.date });
    store.run("UPDATE account_entries SET due_date = ?, expected_date = ?, updated_by = ?, updated_at = ? WHERE id = ?", next.dueDate, next.expectedDate, user.id, now(), opening.id);
    audit(user, "account.entry.due", opening.id, { accountId, previous: { dueDate: opening.dueDate, expectedDate: opening.expectedDate }, ...next });
    return true;
  }
  router.post("/api/workspace/accounts", async ({ req, res }) => {
    const user = auth.requirePermission(req, "accounts.manage");
    const body = await readJson(req);
    const result = store.tx(() => {
      const input = { ...accountInput(body, user), waOptOut: optOutOf(body) };
      if (input.refNo && !freeRef(input.refNo)) throw new HttpError(409, `${input.refNo} numarası başka bir caride kullanılıyor.`);
      // Açılış bakiyesi: ör. önceki programdan devreden borç (+) ya da alacak (−).
      const opening = parseAmount(body.openingBalance);
      const hasOpening = Number.isFinite(opening) && roundMoney(Math.abs(opening)) > 0;
      const kind = hasOpening ? openingKind(opening, input.type, sideOf(body.openingSide)) : "";
      // 2.4.5 madde 6 (K6.1): Açılış Bakiyesi'nin Vade Tarihi / Beklenen Ödeme Tarihi (openingDueDate, openingExpectedDate); açılış yoksa tarih girilmez.
      const due = dueInput(body, { kind: kind || "debt", date: input.registeredOn, fields: OPENING_DUE_FIELDS, what: "açılış bakiyesinin" });
      if (!hasOpening) assertNoOpeningDue(due);
      const id = insertAccount(user, input);
      if (hasOpening) addEntry(user, id, { kind, amount: roundMoney(Math.abs(opening)), date: input.registeredOn, note: OPENING_NOTE, opening: true, ...due });
      audit(user, "account.created", id, { name: input.name, type: input.type });
      return viewOf(id, user);
    });
    touched(user, result);
    ok(res, result);
  });
  router.put("/api/workspace/accounts/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "accounts.manage");
    const previous = accountRow(params.id);
    const body = await readJson(req);
    let dueChanged = false;
    const result = store.tx(() => {
      // 2.4.3 (uzman UX1): iyimser eşzamanlılık (çek: routes/cheques.mjs "cheque-stale"; tablo hücresi: workspace.mjs). Form, açıldığı andaki
      // sürümü (updatedAt) gönderir; arada başka biri (ya da gönderimde mükellefiyeti düzelten sunucu) kaydettiyse 409 — ikinci kaydeden ilkinin
      // değişikliğini sessizce silmez. Sürüm göndermeyen çağrılar (Pasife Al / Aktif Et, eski istemci) eskisi gibi yazar.
      const current = store.get("SELECT updated_at AS updatedAt FROM accounts WHERE id = ?", previous.id);
      if (body.updatedAt && current && body.updatedAt !== current.updatedAt) throw new HttpError(409, "Bu cari siz düzenlerken başka biri tarafından değiştirildi.", { code: "account-stale", updatedAt: current.updatedAt });
      const wantedRef = limited(body.refNo, 30, "Cari No");
      if (wantedRef && wantedRef !== previous.refNo && store.get("SELECT 1 AS found FROM accounts WHERE deleted_at IS NULL AND ref_no = ? AND id <> ?", wantedRef, previous.id)) throw new HttpError(409, `${wantedRef} numarası başka bir caride kullanılıyor.`);
      // Görünen grup adları birleştirilmez: grup boşaltılınca eski adla yeniden açılmasın.
      const input = accountInput({ ...previous, groupName: "", subgroupName: "", ...body }, user, previous);
      // 2.5.2 D4a tur 2 (S-D4A1-1 = A): devirle açılış bakiyesi gelmiş carinin türü değişmez — devrin satırı arşivdeki yılın kontrol hesabından (120 / 320 / 336) geldi; tür değişirse
      // yeni yılın açılışı başka hesaba kayar, arşivin kapanışıyla eşleşmez. DEVİR NEDEN DURDU düzeni (dört alan gövdede).
      // 2.5.2 D4a TUR 9 (BULGU-1, BM-D4A2345-EKRAN): devir denetimi kilit denetiminden ÖNCE — devirli dosyada kilit K'de (devir tabanı) ve devirle gelen kartın Kayıt Tarihi ≤K olduğundan
      // kilit iletisi ("… Gerekirse yönetici dönem kilidini açmalı.") önce çıkıyordu; kilit devir tabanının altına inemediği için kullanıcı çıkmaza düşüyordu. Devirsiz dosyada devir satırı
      // yok → assertTypeFree hiçbir şey yapmaz, sıra ve ileti AYNEN.
      if (input.type !== previous.type) assertTypeFree(previous, input.type);
      // 2.5.2 D4a TUR 12 (DK B7 devir yanı — BM-D4A10-1 (4)(5b)): devir açılış satırı ALMAMIŞ ama devredilmiş yılda (≤ devir tabanı) hareketi / kartı olan cari (örn. KAPALI
      // taksit kartlı cari) de devir cümlesini alır — kilit cümlesi ("… yönetici dönem kilidini açmalı") kilit devir tabanının altına inemediği için çıkmazdı. Devirsiz dosyada
      // taban '' → denetim yok, sıra ve ileti AYNEN.
      if (input.type !== previous.type) assertTypeDevirBase(previous, input.type);
      // v2.0.26 (A3): kapanmış dönemde hareketi olan carinin türü değişmez (kilitli mizanda 120/320/336 sınıfı kayardı).
      if (input.type !== previous.type) assertUnlocked(previous.id, "türü değiştirilemez");
      // Yargıç 2.3.0 #5 (15.10.2026; kabul K2 yalnız müşteri): şüpheli alacak kaydı olan carinin türü değişmez (128 satırları 320/336'ya kayardı).
      if (input.type !== previous.type) doubtful()?.assertNone?.(previous.id, "türü değiştirilemez", "Şüpheli ticari alacak yalnız müşteri (120) carisinde izlenir; önce kayıtları silin.");
      // v2.0.22: bilgi kolonları ayrı yazılır; tür ve durum yalnız değiştiyse (bilgi düzeltmesi mutabakat kapısını
      // tetiklemez — lib/db.mjs INFO_COLUMNS).
      store.run(
        "UPDATE accounts SET ref_no = ?, name = ?, phone = ?, email = ?, address = ?, registered_on = ?, group_id = ?, subgroup_id = ?, note = ?, fields_json = ?, case_key = ?, case_source = ?, case_title = ?, updated_by = ?, updated_at = ? WHERE id = ?",
        input.refNo || previous.refNo || nextRef(), input.name, input.phone, input.email, input.address, input.registeredOn, input.groupId, input.subgroupId, input.note, JSON.stringify(input.fields), input.caseKey, input.caseSource, input.caseTitle, user.id, now(), previous.id,
      );
      if (input.type !== previous.type || input.status !== previous.status) store.run("UPDATE accounts SET type = ?, status = ? WHERE id = ?", input.type, input.status, previous.id);
      writeTax(previous.id, input);
      const waOptOut = optOutOf(body, previous.waOptOut);
      if (waOptOut !== Number(previous.waOptOut || 0)) store.run("UPDATE accounts SET wa_opt_out = ?, updated_by = ?, updated_at = ? WHERE id = ?", waOptOut, user.id, now(), previous.id);
      plans()?.followAccount?.(previous.id, { name: previous.name, phone: previous.phone }, { name: input.name, phone: input.phone });
      audit(user, "account.updated", previous.id, { previous: { name: previous.name, phone: previous.phone, status: previous.status, ...(waOptOut !== Number(previous.waOptOut || 0) ? { waOptOut: Number(previous.waOptOut || 0) } : {}) }, name: input.name, phone: input.phone, status: input.status, ...(waOptOut !== Number(previous.waOptOut || 0) ? { waOptOut } : {}) });
      dueChanged = setOpeningDue(user, previous.id, body);
      return viewOf(previous.id, user);
    });
    // Para defterini etkileyen değişiklik (tür, durum) ya da başka pencerelerde görünen ad/telefon/Cari No (taksit kartı,
    // fatura, Kasa satırı) yoksa olay "bilgi" olarak gider: ANLIK DURUM ve açık pencerelerin para/vade yenilemesi
    // tetiklenmez (routes/overview.mjs).
    const money = result.type !== previous.type || result.status !== previous.status;
    const followed = result.name !== previous.name || result.phone !== previous.phone || result.refNo !== previous.refNo;
    touched(user, result, money || followed || dueChanged ? {} : { info: true });
    if (money || followed) changed(user, { kind: "plans" });
    ok(res, result);
  });
  router.delete("/api/workspace/accounts/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "accounts.manage");
    const account = accountRow(params.id);
    // Birleşik tur 8 (DK-B7 ORTA-1; BAŞ MİMAR KARARI 13.11 09:54): silinirken görünürlüğü kalkan nakit satırlarının özeti Silinenler için yazılır (lib/cash-opening.mjs recordingHidden).
    recordingHidden(store, "account", account.id, () => store.tx(() => {
      // 2.4.3 (keşif A5): silme engelleri tek yerde (deleteBlock) — cari kartı Sil düğmesini aynı nedenle pasif gösterir.
      // 2.4.9 C1: hareketi olan cari silinmez (409 account-has-movements); denetim yazımla AYNI işlemde.
      const block = deleteBlock(account);
      if (block) throw new HttpError(block.status || 409, block.message, block.extra);
      // Yumuşak silme yalnız hareketsiz caride: Kasa, banka ve defter değişmez (eski "Kasa'dan düşer" sorusu — cash.guardRemove — gereksiz; ?cashForce=1
      // yok sayılır). Yönetim panelindeki Silinenler'den geri gelir.
      store.run("UPDATE accounts SET deleted_by = ?, deleted_at = ? WHERE id = ? AND deleted_at IS NULL", user.id, now(), account.id);
      audit(user, "account.deleted", account.id, { name: account.name, refNo: account.refNo });
    }));
    touched(user, account);
    changed(user, { kind: "cash" });
    ok(res, { id: account.id });
  });

  // v2.0.26 (A3): carinin kapanmış dönemde (kilit tarihi ve öncesi) hareketi var mı — cari satırı (tahsilat/ödeme, Borç Yaz/
  // Alacak Yaz, açılış) ya da taksit kartının borcu/tahsilatı. Varsa silme, geri yükleme ve tür değişikliği kilitli mizanı
  // değiştirir; mutabakat kapısındaki kilit izi (party_lock) aynı tanımı kullanır.
  function lockedSince(accountId) {
    const lock = period?.lockedUntil?.() || "";
    if (!lock) return "";
    return movedThrough(accountId, lock) ? lock : "";
  }
  // Carinin verilen gün ve öncesinde hareketi var mı (lockedSince'in tanımı; 2.5.2 D4a TUR 12'de devir tabanı denetimi de aynı tanımı kullanır).
  function movedThrough(accountId, lock) {
    const hit = store.get(
      `SELECT 1 AS found WHERE EXISTS (SELECT 1 FROM account_entries WHERE account_id = ?1 AND date <= ?2)
          OR EXISTS (SELECT 1 FROM plans p WHERE p.account_id = ?1 AND p.deleted_at IS NULL
                       AND ((p.covers_balance = 0 AND p.registered_on <> '' AND p.registered_on <= ?2)
                            OR EXISTS (SELECT 1 FROM plan_entries pe WHERE pe.plan_id = p.id AND pe.date <= ?2)
                            -- gözden geçirme G1: kapanmış dönemde kapatılmış kartın vazgeçilen kalanı (689) carinin türüne göre yazılır
                            -- 2.5.0 Ç7b tur 3b: yalnız kalanı düşülen (eski kural) kart — Borçta Kalsın kartının kapanışı defter olayı değil (lib/accounts.mjs waivesSql)
                            OR (${waivesSql("p")} AND ${closeDaySql("p")} <= ?2)))
          -- 2.5.5: iptal edilmiş faturanın cari satırı silinir, Ana Defter kaydı ve ters kaydı (cancel_date) durur; ikisi de carinin türüne göre yazılır
          OR EXISTS (SELECT 1 FROM invoices i WHERE i.account_id = ?1 AND i.cancel_date <> '' AND i.issue_date <= ?2)`,
      accountId, lock,
    );
    return Boolean(hit);
  }
  /**
   * 2.4.3 (keşif A5): cari silinemiyorsa nedeni ({ message, extra }), silinebiliyorsa null. Silme ucu bununla 409 verir; cari kartı (detail)
   * aynı nedeni deleteBlock olarak taşır, Sil düğmesi pasif ve nedeni görünür yazılır (fatura kartındaki kural).
   * 2.4.9 C1 (KARAR 03.11.2026 ~11:45 A + İLKE ~11:50; S1–S3 A): HAREKETİ OLAN CARİ SİLİNMEZ. Tek tanım lib/account-movements.mjs (tahsilat/ödeme, Borç/Alacak
   * Yaz, açılış, stok satırı, fatura — taslak/iptal dahil —, mahsup, taksit kartı, çek/senet, şüpheli alacak, banka fişi); tek kod account-has-movements
   * (BAŞ MİMAR YORUMU Y1: silmedeki eski account-has-invoices / account-bank-linked / account-doubtful-open / period-locked kalktı). İleti Pasife Al önerir;
   * eski "önce kartları / stok hareketlerini silin" yönlendirmesi yok (gerçek işlem cariyi silmek için silinmez).
   */
  // KTA-2 (g): devredilmiş yılda hareketi olan (yeni yılda satırı olmayan) carinin silme reddi — dört alan (lib/devir/iletiler.mjs devirIletisi).
  function devirliCariSilmeIletisi(account, years, passive) {
    const yearText = years.length > 1 ? `${years.slice(0, -1).join(", ")} ve ${years.at(-1)} yıllarında` : `${years[0]} yılında`;
    return devirIletisi({
      kod: "devir-account-delete",
      seviye: "durdurur",
      baslik: "Devredilmiş Yılda Kaydı Olan Cari Silinmez",
      neOldu: `${account.name} carisinin ${yearText} kaydı var; o yılın kayıtları yıl sonu devriyle arşive taşındığı ve bakiyesi sıfır devrettiği için yeni yılda hareketi görünmüyor`,
      neden: "Hareketi olan cari silinmez; devir yapılmamış olsaydı bu cari o yılın hareketleri yüzünden yine silinmezdi",
      neYapmali: passive ? ["Bir şey yapmanız gerekmez; cari zaten pasif (geçmişi ve bakiyesi korunur)"] : ["Kullanmayacaksanız Pasife Al ile pasife alın (geçmişi ve bakiyesi korunur, cari listede Pasif altında durur)"],
      nereye: DEVIR_TARGETS.cari,
      guvence: "Verileriniz değişmedi",
    });
  }
  /** Carinin hareketi olan arşiv yılları (artan; arşiv yoksa / okunamazsa boş). */
  function archivedMovementYears(accountId) {
    const years = [];
    for (const entry of archiveYearsOf(companies, companyId)) {
      if (withArchiveDb(entry.file, db => accountMovements(db, accountId).total > 0) === true) years.push(String(entry.year));
    }
    return years.sort();
  }
  function deleteBlock(account) {
    const found = accountMovements(store, account.id);
    if (found.total > 0) {
      const passive = account.status === "passive";
      // 2.5.2 KTA-2 (g) — S-KTAH-2 = A (kullanıcı 10.12.2026 03:46 UTC): devirli dosyada carinin TEK izi devredilmiş yıldaki hareketiyse (arşiv başvurusu — lib/account-movements.mjs
      // devirYillari) ret devrin cümlesiyle (DEVİR NEDEN DURDU: dört alan); kod devirsizdeki gibi account-has-movements (çıkmaz kilit cümlesi değil), yol devirsiz ret cümlesinin yolu (Pasife Al).
      const years = found.devirYillari || [];
      if (years.length && found.total === years.length) {
        const ileti = devirliCariSilmeIletisi(account, years, passive);
        return { message: ileti.metin, extra: { code: "account-has-movements", counts: found.counts, passive, devirYillari: years, ileti } };
      }
      return { message: movementBlockText(found.counts, { passive }), extra: { code: "account-has-movements", counts: found.counts, passive } };
    }
    // 2.5.3 P4b — B 209 (devirli = devirsiz; dar kontrol dk-s7 B1): devredilen yılda YALNIZ para hareketi olmayan izi (iptal edilmiş / taslak fatura) olan cari yeni yıl dosyasında hiç iz
    // bırakmaz (fatura arşive ayrılır ve budanır; devrin 1b işareti yalnız ≤K borç / alacak hareketi olan cariye yazılır) → devirsizde 409 olan silme devirlide geçiyordu. Yeni yılda hareketi
    // OLMAYAN carinin arşiv yılları salt okunur ve AYNI tanımla (lib/account-movements.mjs) sayılır — arşivde hareketi varsa devrin ret cümlesiyle (yukarıdaki KTA-2 (g) dört alanı; kod
    // devirsizdeki gibi account-has-movements). Arşiv yılı başına bir salt okunur açılış, yalnız bu cari için (ders 47 — toplu yol yok); devirsiz dosyada arşiv yok → hiçbir şey okunmaz.
    // Açılamayan arşiv bugünkü gibi sayılmaz (ret yazılmaz).
    const archived = archivedMovementYears(account.id);
    if (archived.length) {
      const passive = account.status === "passive";
      const ileti = devirliCariSilmeIletisi(account, archived, passive);
      return { message: ileti.metin, extra: { code: "account-has-movements", counts: found.counts, passive, devirYillari: archived, ileti } };
    }
    // Savunma (yeni kuralda erişilmez: kilitli dönem denetiminin baktığı satırlar ve kartlar yukarıda zaten hareket sayılır).
    try {
      assertUnlocked(account.id, "silinemez");
    } catch (error) {
      if (error instanceof HttpError) return { message: error.message, extra: error.extra, status: error.status };
      throw error;
    }
    // 2.5.8 (teklif planı kural 16): açık teklif ya da siparişi olan cari silinmez (hareket değildir; Pasife Al önerilmez).
    const open = offers()?.accountBlock(account.id);
    return open ? { message: open.message, extra: { code: "offer-linked", offers: open.numbers } } : null;
  }
  function assertUnlocked(accountId, what) {
    const lock = lockedSince(accountId);
    if (lock) throw new HttpError(409, `Bu carinin ${dayText(lock)} ve öncesinde (kapatılmış dönem) hareketi var; cari ${what}. Kapanmış dönemin mizanı değişirdi. Gerekirse yönetici dönem kilidini açmalı.`, { code: "period-locked", lockedUntil: lock });
  }

  // ---------- Hareketler ----------
  const receiptNumber = () => {
    if (plans()?.receiptSeq) return plans().receiptSeq();
    const current = Number(store.setting("plans.receiptSeq", "0")) || 0;
    store.setSetting("plans.receiptSeq", String(current + 1));
    return current + 1;
  };
  function addEntry(user, accountId, { kind, amount, date, note, source = "", sourceId = "", method = "cash", invoiceId = "", eventId: keepEvent = "", finRef = "", pos = null, doubtfulSkip = false, dueDate = "", expectedDate = "", opening = false, refundOf = "", id: givenId = "", createdAt = "", createdBy = null, glReason = "", expenseOpenMinor = -1 }) {
    // 2.4.9 C1 (§9, BAŞ MİMAR KARARI): silinmiş cariye hareket yazılmaz — cari YAZIM ANINDA (çağıranın işlemi içinde) yeniden denetlenir. Önceden cari
    // isteğin başında okunuyordu; gövde beklenirken (await readJson) cari silinirse tahsilat silinmiş cariye yazılıyor, Kasa'da görünmüyordu (yanıt 404).
    // Bütün addEntry yazıcıları (tahsilat/ödeme, Borç/Alacak, açılış, stok, fatura, şüpheli, POS iadesi) buradan geçer; 404 işlemi geri alır.
    if (!exists(accountId)) throw new HttpError(404, "Cari bulunamadı. Silinmiş olabilir.");
    // Açılış bakiyesi, stoktan ve çekten gelen satırlar dahil: kapanmış döneme cari satırı yazılmaz.
    period?.assertOpen(date, "Cari hareketi");
    // 2.5.5 (S-PG-1): Gider Ödemesi'nin karşılığı ödemesinden ÖNCE yazılır → ödemenin kimliği ve yazım anı çağırandan gelir. Karşılık para satırı değildir: yolu boştur.
    const id = givenId || newId("aentry");
    const receiptNo = kind === "in" && source !== "stock" && source !== "invoice" ? receiptNumber() : null;
    const way = source === "expense" ? "" : methodInput(method);
    // v2.1.0 (bank.post): tahsilat/ödeme (para satırı) İşlem No'lu işlem başlığı alır; Borç Yaz / Alacak Yaz, açılış, fatura borcu ve
    // stoktan gelen satır para satırı değildir (olay yok). Para satırı yalnız bank.post'un write geri çağrısında yazılır (K6).
    // keepEvent (gözden geçirme D2): fatura düzenlenirken özeti (yön, tutar, yol, tarih) aynı kalan peşin satır eski işlem başlığıyla yeniden
    // yazılır (İşlem No değişmez); bank.post satırı kalmayan olayı iptal eder, satırı geri gelen olayı yeniden etkin yapar.
    // pos (2.2.0): POS satırının taksit sayısı, provizyon, kart son 4 hanesi, asıl POS işlemi (bank.post'un POS kancası okur).
    openLinked(user, accountId, invoiceId);
    const eventId = bank.eventFor("account_entries", { kind, source, date, method: way, event_id: keepEvent, fin_ref: finRef, ...(pos ? { pos } : {}) });
    // finRef (v2.1.0 Aşama 4): banka hesabına bağlı satır (şimdilik yalnız Banka → KDV'li masrafın faturasının havale ödemesi; modül formlarındaki
    // hesap seçimi Aşama 5/7).
    store.run(
      "INSERT INTO account_entries (id, account_id, kind, amount, date, note, receipt_no, source, source_id, method, invoice_id, fin_ref, event_id, created_by, created_at, updated_by, updated_at, doubtful_skip, due_date, expected_date, is_opening, refund_of, gl_reason, expense_open_minor) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, accountId, kind, amount, date, note || "", receiptNo, source, sourceId, way, invoiceId || "", finRef || "", eventId, createdBy ?? user.id, createdAt || now(),
      // 2.5.5 S-255-12: createdBy yalnız yerini koruyan fatura satırında gelir; düzenleyen ve anı aynı satırda (liste ve rapor önbelleklerinin izi).
      createdBy === null ? null : user.id, createdBy === null ? null : now(), doubtfulSkip === true ? 1 : 0,
      // 2.4.5 madde 6: Vade Tarihi / Beklenen Ödeme Tarihi yalnız elle Borç / Alacak ve açılışta (dueInput); başka satırda boş.
      source === "" && DUE_KINDS.has(kind) ? dueDate || "" : "", source === "" && DUE_KINDS.has(kind) ? expectedDate || "" : "",
      // 2.4.6 madde 12: Açılış Bakiyesi işareti yalnız elle Borç / Alacak satırında (Yeni Cari, Excel'den cari yükleme).
      opening === true && source === "" && DUE_KINDS.has(kind) ? 1 : 0,
      // 2.4.6 madde 9 (DB1): iade geri ödemesi bağı yalnız elle Tahsilat / Ödeme'de (refundLink).
      source === "" && (kind === "in" || kind === "out") ? refundOf || "" : "",
      // 2.5.5: gider türü (işaretli ödeme ve karşılığı) / Alacak Yaz'ın nedeni; ödemenin açık borca giden kısmı (−1 = Gider Ödemesi değil).
      glReason, expenseOpenMinor,
    );
    return { id, receiptNo };
  }
  const expenses = createExpensePayment({ store, bank, now, today, audit, addEntry, period, allObligations: () => invoiceModule()?.allObligations?.() || null });
  // 2.5.5 (S-PG-1, S-KS35-3; go-sozlesme.md §1, §3): Ödeme'nin Gider Ödemesi kutusu. Dönüş: null (işaret yok) ya da { mode, code }: "set" yeni işaret, "keep" işaret korunur, "clear" kalkar.
  // Düzeltmede alan yoksa işaret değişmez. Kutu yalnız Ödeme'dedir; başka türde alan yok sayılır (vade alanlarının tahsilattaki kuralı gibi).
  const expenseInput = (body, { kind, type, linked, posRefund, previous = null, moved = false }) => {
    if (kind !== "out") return null;
    const flag = body && Object.hasOwn(body, "expense") && body.expense !== undefined && body.expense !== null ? [true, 1, "1", "true"].includes(body.expense) : null;
    const marked = Number(previous?.expenseOpen ?? -1) >= 0;
    if (!(flag ?? marked)) return marked ? { mode: "clear", code: "" } : null;
    // Türü sonradan Müşteri olan caride var olan işaret düzeltilebilir; yeni işaret ve taşıma tür ister.
    assertExpenseAllowed({ type: marked && !moved ? "" : type, linked, posRefund });
    const keepCode = marked && !text(body?.expenseCode ?? "") && (body?.expenseCode === undefined || typeof body.expenseCode === "string");
    return { mode: marked ? "keep" : "set", code: keepCode ? previous.glReason || "other" : expenseCodeOf(body?.expenseCode) };
  };
  // 2.5.5 (S-MMI-2; go-sozlesme.md §3): Alacak Yaz'ın nedeni — "discount" (İndirim) yalnız Müşteri carisinde. Alan yoksa: yeni kayıtta '', düzeltmede kayıtlı neden kalır; yön Borç'a dönerse
  // ya da kayıt Müşteri olmayan cariye taşınırsa ''. Dolu neden başka yerde 400. Açılış bakiyesinde neden yoktur.
  const reasonInput = (body, { kind, type, previous = null, moved = false }) => {
    const raw = body?.reason;
    const allowed = kind === "credit" && type === "customer" && Number(previous?.isOpening || 0) !== 1;
    if (raw !== undefined && raw !== null && raw !== "") {
      if (!allowed || raw !== "discount") throw new HttpError(400, "Neden yalnız müşterinin Alacak Yaz kaydında seçilir.", { code: "reason-invalid", field: "reason" });
      return raw;
    }
    if (raw === "" || !previous || kind !== "credit" || (moved && type !== "customer")) return "";
    return previous.glReason === "discount" ? "discount" : "";
  };
  // 2.5.5 (S-MMI-7): Değersiz Alacak'lı caride YENİ Alacak Yaz cariyi alacaklı yapıyorsa sorulur (reddedilmez: BM-M2T4-3 — "Yine de Kaydet" = writeOffOk). Satır yazıldıktan sonra ölçülür;
  // soru işlemi geri alır.
  const assertCreditOverWriteOff = (accountId, body) => {
    if (body?.writeOffOk === true) return;
    const own = Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE account_id = ? AND source = 'doubtful' LIMIT 1", accountId));
    if (!own && !pastWriteOffs(store, accountId).length) return;
    const after = ledgerBalanceMinor(store, accountId);
    if (after >= 0) return;
    const creditBalance = roundMoney(-after / 100);
    const shown = `${creditBalance.toLocaleString("tr-TR", { minimumFractionDigits: after % 100 ? 2 : 0, maximumFractionDigits: 2 })} TL`;
    throw new HttpError(409, `Bu caride Değersiz Alacak var; bu kayıt cariyi ${shown} alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin.`, { code: "credit-over-write-off", creditBalance });
  };
  // "Bu caride hep işaretli gelsin": yalnız kutu alanıyla birlikte okunur; değer değişmiyorsa yazılmaz. Carinin bilgi alanı (updated_at değişmez; mutabakat kapısını tetiklemez — lib/db.mjs).
  const saveExpenseDefault = (user, body, account, expense) => {
    if (!body || !Object.hasOwn(body, "expense") || typeof body.expenseDefault !== "boolean") return;
    const next = body.expenseDefault ? (expense && expense.mode !== "clear" ? expense.code : null) : "";
    if (next === null || next === (account.expenseDefault || "")) return;
    store.run("UPDATE accounts SET expense_default = ? WHERE id = ?", next, account.id);
    audit(user, "account.expense-default", account.id, { name: account.name, code: next });
  };
  // Karar 15.10.2026 (plan §3.11b/2): "Normal Cari Hesaba İşle" — tahsilat şüpheliden düşmez, 120'de kalır (lib/doubtful-gl.mjs doubtfulSkipOf).
  // Yalnız tahsilatta (kind 'in'); borç/alacak/ödemede verilirse 400. Düzeltmede anahtar yoksa önceki işaret korunur.
  // 2.5.8: programın işareti (SKIP_LATER) kutuya dokunulmadıkça kalır; kutunun gösterdiği previous.doubtfulKept'tir.
  const doubtfulSkipInput = (body, kind, previous = null) => {
    const later = Number(previous?.doubtfulSkip) === SKIP_LATER;
    if (!body || !Object.hasOwn(body, "doubtfulSkip") || body.doubtfulSkip === undefined || (later && Number(body.doubtfulSkip) === SKIP_LATER)) return later ? SKIP_LATER : Number(previous?.doubtfulSkip) === 1;
    const value = body.doubtfulSkip === true || body.doubtfulSkip === 1 || body.doubtfulSkip === "1" || body.doubtfulSkip === "true";
    if (value && kind !== "in") throw new HttpError(400, "“Normal Cari Hesaba İşle” yalnız tahsilatta seçilir.", { code: "doubtful-skip-kind", field: "doubtfulSkip" });
    return later && value === previous.doubtfulKept ? SKIP_LATER : value;
  };
  const boxOf = skip => (Number(skip) === SKIP_LATER ? SKIP_LATER : Number(skip) === 1);
  // 2.5.8: aynı gün kuralını bu tahsilattan en son program mı kaldırdı (düzeltilince ya da geri yüklenince normal borca sığmadığı için)? Kutuya son dokunan kullanıcıysa onun dediği kalır.
  const ruleDropped = entryId => {
    for (const { json } of store.all("SELECT payload_json AS json FROM audit_events WHERE entity_id = ? AND type IN ('account.entry.updated', 'account.entry.restored') ORDER BY rowid DESC", entryId)) {
      const { ruleDropped: dropped, normalAuto, previous, doubtfulSkip } = JSON.parse(json || "{}");
      if (dropped) return true;
      if (typeof normalAuto === "boolean") return !normalAuto;
      if (boxOf(previous?.doubtfulSkip) !== boxOf(doubtfulSkip)) return false;
    }
    return false;
  };
  // Normal cari hesaba işlenen tahsilat (işaret ya da Kapatılacak Fatura bağı) carinin şüpheli dışı borç bakiyesini (120 = kart − açık şüpheli)
  // aşamaz: aşan kısım şüpheli alacaktan düşmek zorundadır (tam kapı doubtful:balance aynı kuralı sonradan "ledger-integrity" ile reddederdi;
  // burada açık 409 doubtful-normal-exceeds). Düzeltmede yalnız eklenen fark sayılır.
  // 2.5.0 Ç5-A tur 3c (S168 = B; C5-ACILIS-TASARIM §19.1 SINIR): sınır YALNIZ 120'ye düşecek kısma uygulanır. "Normal Cari Hesaba İşle" işaretli tahsilatın tamamı 120'dir (bugünkü
  // gibi; yazımdan önce). Yalnız Kapatılacak Fatura bağlı tahsilatta faturanın kuyrukta şüpheli sayılan kısmı önce 128'den düşer (lib/doubtful-gl.mjs `linked`) — 120'ye düşecek kısım
  // = tutar − ayırıcının bu satıra verdiği 128 payı; pay yazımın AYNI işleminde, satır yerindeyken okunur (ayırıcının aynı gün sırası satırın kimliğine bağlı — yazımdan önce bilinemez).
  // Dönüş: bağlı tahsilatta yazımdan SONRA çağrılacak denetim (satır kimliğiyle; aşarsa 409, işlem geri alınır), öbür durumda null.
  const assertNormalRoom = (account, input, previous = null) => {
    if (input.kind !== "in" || account.type !== "customer" || !doubtful()?.headroom) return null;
    const flagged = doubtfulKeepOf({ kind: "in", doubtfulSkip: input.doubtfulSkip });
    const later = input.doubtfulSkip === SKIP_LATER;
    if (!flagged && !later && !input.invoiceId) return null;
    const room = doubtful().headroom(account.id);
    if (!(room.openMinor > 0) && !later) return null;
    // Önceki satırın ZATEN 120'de olan kısmı sayılmaz (işaretliyse tamamı; değilse ayırma kuralının şüpheliye düşürmediği kısmı — ör. kayıt
    // tarihinden önceki tahsilat, Ç5-A tur 3c'den beri bağlı tahsilatın 120 payı; kontrol turu 2 K3: önceden tamamı yeni sayılıp defter değişmediği hâlde 409).
    const previousMinor = previous && previous.kind === "in"
      ? (doubtfulKeepOf({ kind: "in", source: previous.source, doubtfulSkip: previous.doubtfulSkip })
        ? Math.round(Number(previous.amount) * 100)
        : Math.round(Number(previous.amount) * 100) - (doubtful().allocatedMinor?.(account.id, previous.id, { uncut: true }) ?? 0))
      : 0;
    const amountMinor = Math.round(input.amount * 100);
    const why = flagged ? "“Normal Cari Hesaba İşle” işaretini kaldırın" : "Kapatılacak Fatura bağını kaldırın";
    // 2.5.0 Ç5-B (K10-3, S85): düzeltmede tarih de değişirse sınır kaydın YENİ gününde — o güne kadarki bakiye (kayıt hariç) − açık şüpheli; bugünkü sınırla küçüğü.
    let roomDay = null;
    if (previous && input.date && input.date !== previous.date) {
      const system = { id: "integrity", role: "admin", permissions: [] };
      const ledger = accountLedger(entriesOf(account.id).filter(entry => entry.id !== previous.id), plans()?.forAccount ? plans().forAccount(account.id, system) : []);
      const dayMinor = ledger.lines.filter(line => line.date <= input.date).reduce((sum, line) => sum + Math.round((Number(line.debit) || 0) * 100) - Math.round((Number(line.credit) || 0) * 100), 0);
      roomDay = dayMinor - room.openMinor;
      if (roomDay < room.roomMinor) room.roomMinor = roomDay;
    }
    // İletinin ilk yarısı: bağlı tahsilatta 120'ye düşecek KISIM ve faturanın şüpheli payı; işaretlide tahsilatın tamamı (bugünkü metin).
    const what = (normalMinor, shareMinor) => (shareMinor > 0
      ? `Normal cari hesaba işlenecek kısım (${tl(roundMoney(normalMinor / 100))}; ${tl(input.amount)} tahsilatın ${tl(roundMoney(shareMinor / 100))}'si faturanın şüpheli alacaktaki payından düşüyor)`
      : `Normal cari hesaba işlenecek tahsilat (${tl(roundMoney(normalMinor / 100))})`);
    // Kayıt hariç ölçüldüğü için önceki payı düşülmez: yeni hâlin 120'ye yazacağı tutarın tamamı sayılır.
    const dayCheck = (normalMinor, shareMinor) => {
      if (roomDay === null || normalMinor <= roomDay) return;
      const roomTl = roundMoney(Math.max(0, roomDay) / 100);
      throw new HttpError(409, `${what(normalMinor, shareMinor)} ${dayText(input.date)} tarihinde carinin şüpheli dışı borç bakiyesini (${tl(roomTl)}) aşıyor; fazlası şüpheli alacaktan düşmek zorunda. Tutarı ya da tarihi değiştirin veya ${why}.`, { code: "doubtful-normal-exceeds", field: "date", roomMinor: roomDay, openMinor: room.openMinor, normalMinor, shareMinor });
    };
    const amountCheck = (normalMinor, shareMinor) => {
      if (normalMinor - previousMinor <= room.roomMinor) return;
      const roomTl = roundMoney(Math.max(0, room.roomMinor) / 100);
      // Önerilen tutar: şüpheli dışı borç + bağlı tahsilatın şüpheli payı + düzeltmede kaydın zaten 120'de olan kısmı (2.5.5: önceden payı olmayan kaydın düzeltmesinde son kısım sayılmıyor, "0,00 TL'ye indirin" yazıyordu).
      const most = roundMoney(Math.max(0, room.roomMinor + previousMinor + shareMinor) / 100);
      throw new HttpError(409, `${what(normalMinor, shareMinor)} carinin şüpheli dışı borç bakiyesini (${tl(roomTl)}) aşıyor; fazlası şüpheli alacaktan düşmek zorunda. Tutarı ${tl(most)}'ye indirin ya da ${why}.`, { code: "doubtful-normal-exceeds", field: "amount", roomMinor: room.roomMinor, openMinor: room.openMinor, normalMinor, shareMinor });
    };
    if (flagged) {
      dayCheck(amountMinor, 0);
      amountCheck(amountMinor, 0);
      return null;
    }
    // S-255-33 = A: kabulün ölçüsü 2.5.4'ünkü — Dönem Kilidi'nin faturaya yazdırmadığı kısım şüpheliden düşmüş sayılmaz (düzeltmede iki hâl de öyle ölçülür: eskiden yazılmış tutar korunur, artışı reddedilir).
    // 2.5.8 (S-258-59): aynı gün kuralı bu tahsilattan kalkınca (kept = false) ölçü 2.5.7'ninkidir — açık şüpheli yoksa (ör. tamamı Değersiz) sınır da yoktur, borcu aşan kısım avanstır.
    return (entryId, kept = later) => {
      if (!kept && !(room.openMinor > 0)) return;
      const shareMinor = Math.min(amountMinor, doubtful().allocatedMinor?.(account.id, entryId, { uncut: true }) ?? 0);
      dayCheck(amountMinor - shareMinor, shareMinor);
      amountCheck(amountMinor - shareMinor, shareMinor);
    };
  };
  // v2.0.17: tahsilat/ödeme "Kapatılacak Fatura" ile bağlanabilir (boş = otomatik: carinin en eski açık faturası).
  // Bağ yalnız kapamayı belirler; cari bakiyesi ve Kasa değişmez. Fatura aynı carinin, kesilmiş, aynı yönde olmalı.
  // keep (v2.0.23): hareket düzeltilirken değişmeyen eski bağ yeni kurallara takılmaz (taksitli ya da iptal edilmiş faturaya
  // eskiden kurulmuş bağ yalnız açıklama düzeltmesini engelliyordu); fatura artık yoksa bağ düşer. Kapama böyle bir bağı
  // zaten yok sayar (taksitli fatura kendi kartıyla kapanır).
  // 2.4.4 UX18: çek/senet formu da (routes/cheques.mjs) AYNI kuralı kullanır (alınan evrak = tahsilat, verilen evrak = ödeme); extra hata gövdesine
  // eklenir (alan adı), planHint taksitli faturadaki yol önerisidir.
  // 2.4.6: taksitli faturanın iadesi (asıl fatura kendi kartıyla kapanır; iade kartı küçültür). Geri ödemesi cari kartından / evrakla iadeye bağlanmaz — cari
  // satırı kartı eşitlemez (v2.0.24: taksitli faturanın açığı = kartın kalanı); taksit kartından (Ödeme / İade) ya da iade belgesinin ödemesinden girilir.
  const RETURN_KINDS = new Set(["sale_return", "purchase_return"]);
  const plannedReturn = returnId => Boolean(store.get("SELECT o.plan_id AS planId FROM invoices r JOIN invoices o ON o.id = r.original_id WHERE r.id = ? AND o.plan_id <> ''", returnId)?.planId);
  const PLANNED_RETURN_TEXT = "Bu iade taksitli bir faturanın; geri ödemesi buradan iadeye bağlanmaz (taksit kartı faturayla birlikte izlenir). Geri ödemeyi faturanın taksit kartından (Ödeme / İade) ya da iade belgesinin ödemesinden girin.";
  const invoiceLink = (accountId, kind, value, keep = "", { extra = {}, planHint = "Tahsilatı taksite yazın: cari kartında + Tahsilat → Taksite Yaz." } = {}) => {
    const invoiceId = limited(value, 120, "Fatura");
    if (!invoiceId) return "";
    if (kind !== "in" && kind !== "out") throw new HttpError(400, "Fatura bağı yalnız tahsilat ve ödemede seçilir.", extra);
    const invoice = store.get("SELECT id, kind, status, account_id AS accountId, plan_id AS planId FROM invoices WHERE id = ?", invoiceId);
    // 2.5.2 D4c TUR 2 (B1; BM-D4A4-1 (4)): devirli dosyada ≤K açık faturanın bağı devrin yazdığı fatura KALEMİNE yönelir (`devir-<yıl>-kalem-inv:<fatura>` — aynı carinin devir satırı;
    // lib/obligation-queue.mjs onu faturanın kalemi gibi okur). Düzeltmede bu bağ GEÇERLİDİR (önceden fatura tablosunda bulunamadığından sessizce '' oluyordu — KAYIT BAĞI B1: bağ sessizce
    // kopmaz); yeni kayıtta da aynı caride ve yönde seçilebilir (Kapatılacak Fatura seçicisi kalemi listeler — routes/invoices.mjs). Devirsiz dosyada kalem yok → yol AYNEN.
    if (!invoice && /^devir-\d{4}-kalem-inv:/.test(invoiceId)) {
      const item = store.get("SELECT id, kind, account_id AS accountId FROM account_entries WHERE id = ? AND devir_run <> ''", invoiceId) || historyRows(store, [{ id: invoiceId, accountId }]).get(invoiceId);
      if (keep && invoiceId === keep && item && item.accountId === accountId) return item.id;
      if (!item || item.accountId !== accountId) throw new HttpError(404, "Kapatılacak fatura bu caride bulunamadı.", extra);
      if (item.planned) throw new HttpError(409, `Bu fatura taksitli; kendi taksit kartıyla kapanır. ${planHint}`, extra);
      const itemSide = item.kind === "debt" ? "in" : item.kind === "credit" ? "out" : "";
      if (itemSide !== kind) throw new HttpError(409, kind === "in" ? "Tahsilat yalnız satış faturasını ya da alıştan iadeyi (tedarikçinin geri ödemesi) kapatır; alış faturası ve satıştan iade için Ödeme girin." : "Ödeme yalnız alış faturasını ya da satıştan iadeyi (müşteriye geri ödeme) kapatır; satış faturası ve alıştan iade için Tahsilat girin.", extra);
      return item.id;
    }
    if (keep && invoiceId === keep) return invoice && invoice.accountId === accountId ? invoice.id : "";
    if (!invoice || invoice.accountId !== accountId) throw new HttpError(404, "Kapatılacak fatura bu caride bulunamadı.", extra);
    if (invoice.status !== "issued") throw new HttpError(409, "Yalnız kaydedilmiş fatura kapatılır (taslak ya da iptal edilmiş fatura seçilemez).", extra);
    // v2.0.23 (Bulgu 2 F): taksitli fatura kendi taksit kartıyla kapanır; cari kartından bağ kurulursa fatura ile kartı
    // çelişirdi (fatura ödendi, kart ödenmedi). Tahsilat kartın taksitine girilir.
    if (invoice.planId) throw new HttpError(409, `Bu fatura taksitli; kendi taksit kartıyla kapanır. ${planHint}`, extra);
    // 2.4.6 K-d / K-c / K-e (5 dk yetkisiyle karar): Ödeme (verilen evrak) müşteriye ait SATIŞTAN İADEYİ, Tahsilat (alınan evrak) tedarikçiye ait ALIŞTAN
    // İADEYİ de kapatır — iadenin geri ödemesidir (lib/invoice-settle.mjs: iadenin alacağıyla kapanır, fazlası avans). Öbür yönler aynen reddedilir.
    const side = ["sale", "smm"].includes(invoice.kind) ? "in" : invoice.kind === "purchase" ? "out" : invoice.kind === "sale_return" ? "out" : invoice.kind === "purchase_return" ? "in" : "";
    if (side !== kind) throw new HttpError(409, kind === "in" ? "Tahsilat yalnız satış faturasını ya da alıştan iadeyi (tedarikçinin geri ödemesi) kapatır; alış faturası ve satıştan iade için Ödeme girin." : "Ödeme yalnız alış faturasını ya da satıştan iadeyi (müşteriye geri ödeme) kapatır; satış faturası ve alıştan iade için Tahsilat girin.", extra);
    if (RETURN_KINDS.has(invoice.kind) && plannedReturn(invoice.id)) throw new HttpError(409, PLANNED_RETURN_TEXT, { ...extra, code: extra.code || "refund-planned" });
    return invoice.id;
  };
  // 2.5.8 (A24): bağ, satırı yazılmamış eski faturaya kuruluyorsa kalemi bağı yazan işlemin içinde yazılır (invoiceLink yalnız doğrular; istek reddedilirse satır da kalmaz).
  const openLinked = (user, accountId, invoiceId) => openReopened(store, bank, accountId, invoiceId, { userId: user.id, at: now(), lock: period?.lockedUntil?.() || "" });
  // 2.4.6 madde 9 (DB1; v2.1.0 R1 düzeni — iade belgesinin kendi geri ödemesi): cari kartından girilen Ödeme / Tahsilat'ın geri ödediği iade (formda
  // "Kapatılacak Fatura" seçeneği — K-d; saklandığı yer account_entries.refund_of, invoice_id boş kalır: şüpheli alacak kuralı ve yevmiye değişmez).
  // Ödeme → müşteriye geri ödenen satıştan iade (iade faturası ya da faturasız stok Satış İadesi, açık hesap); Tahsilat → tedarikçinin geri ödediği alıştan
  // iade (iade faturası ya da faturasız stok Alış İadesi, açık hesap; K-c). Bağ yalnız kapamayı belirler: iadenin geri ödenmemiş kalanı kadarı geri ödemedir
  // (iadenin alacağı onu kapatır, asıl faturaya ve en eski borca gitmez), FAZLASI AVANSTIR (K-a; bağsız ödeme gibi) — tutar sınırı yok. Cari bakiye, Kasa ve
  // yevmiye değişmez. Seçilmezse ödeme iadeye bağlanmaz (K-b: açık iadeler ve öbür yükümlülükler arasında tek sıra). Ödeme yolu sınırlanmaz (K-e). Kural
  // cari türüne bakmaz (K-f). Düzeltmede değişmeyen eski bağ korunur (iade sonradan silinmiş / iptal edilmiş olsa da: kalanı 0 → tamamı avans).
  const refundTargetOf = (accountId, id) => {
    const invoice = store.get("SELECT id, kind, status, account_id AS accountId, number, issue_date AS date, try_payable AS amount FROM invoices WHERE id = ?", id);
    if (invoice) {
      if (invoice.accountId !== accountId) return null;
      const refundKind = invoice.kind === "sale_return" ? "out" : invoice.kind === "purchase_return" ? "in" : "";
      return { id: invoice.id, type: "invoice", kind: invoice.kind, refundKind, valid: invoice.status === "issued", status: invoice.status, date: invoice.date, amount: Number(invoice.amount) || 0, no: invoice.number || "", planned: Boolean(refundKind && plannedReturn(invoice.id)) };
    }
    const move = store.get("SELECT m.id, m.kind, m.reason, m.pay, m.account_id AS accountId, m.amount, m.date, COALESCE(i.name, '') AS itemName FROM stock_moves m LEFT JOIN stock_items i ON i.id = m.item_id WHERE m.id = ?", id);
    if (!move || move.accountId !== accountId) return null;
    const refundKind = move.reason === "return" ? "out" : move.reason === "preturn" ? "in" : "";
    return { id: move.id, type: "stock", kind: move.reason, refundKind, valid: move.pay === "account", status: move.pay, date: move.date, amount: Number(move.amount) || 0, no: "", itemName: move.itemName };
  };
  // İadenin geri ödenmiş kısmı (kuruş): cari kartından bu iadeye bağlanan geri ödemeler (except: düzeltilen satır hariç) + iade faturasının kendi geri ödemesi.
  const refundedMinor = (target, except = "") => {
    const cents = value => Math.round((Number(value) || 0) * 100);
    let sum = store.all("SELECT amount FROM account_entries WHERE refund_of = ? AND source = '' AND kind = ? AND id <> ?", target.id, target.refundKind, except).reduce((total, row) => total + cents(row.amount), 0);
    if (target.type === "invoice") sum += store.all("SELECT amount FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = ?", target.id, target.refundKind).reduce((total, row) => total + cents(row.amount), 0);
    return sum;
  };
  const refundLink = (accountId, kind, value, { previous = null, invoiceId = "" } = {}) => {
    const id = limited(value, 120, "Geri Ödenen İade");
    if (!id) return "";
    const keep = Boolean(previous?.refundOf) && id === previous.refundOf && previous.kind === kind;
    if (kind !== "in" && kind !== "out") throw new HttpError(400, "İade bağı yalnız tahsilat ve ödemede seçilir.", { code: "refund-kind", field: "refundOf" });
    if (invoiceId) throw new HttpError(400, "Geri Ödenen İade ile Kapatılacak Fatura birlikte seçilmez: iade geri ödemesi fatura kapatmaz.", { code: "refund-with-invoice", field: "refundOf" });
    const target = refundTargetOf(accountId, id);
    if (!target) {
      if (keep) return id;
      throw new HttpError(404, "Geri ödenen iade bu caride bulunamadı.", { code: "refund-missing", field: "refundOf" });
    }
    if (target.refundKind !== kind) {
      if (keep) return id;
      if (!target.refundKind) throw new HttpError(409, "Seçilen kayıt bir iade değil; yalnız satıştan / alıştan iade geri ödenir.", { code: "refund-not-return", field: "refundOf" });
      throw new HttpError(409, kind === "out" ? "Ödeme yalnız satıştan iadeyi (müşteriye geri ödeme) karşılar; alıştan iadenin geri ödemesi için Tahsilat girin." : "Tahsilat yalnız alıştan iadeyi (tedarikçinin geri ödemesi) karşılar; satıştan iadenin geri ödemesi için Ödeme girin.", { code: "refund-side", field: "refundOf" });
    }
    if (target.planned) {
      if (keep) return id;
      throw new HttpError(409, PLANNED_RETURN_TEXT, { code: "refund-planned", field: "refundOf" });
    }
    if (!target.valid) {
      if (keep) return id;
      throw new HttpError(409, target.type === "invoice" ? "Yalnız kaydedilmiş iade faturası geri ödenir (taslak ya da iptal edilmiş iade seçilemez)." : "Bu stok iadesi cariye yazılmadı (para iade anında ödendi ya da yalnız miktar girildi); geri ödenecek alacağı yok.", { code: "refund-invalid", field: "refundOf" });
    }
    return target.id;
  };
  // Ad + tarih (withAmount: + tutar; seçenek listesinde tutar ve kalan istemcide biçimlenir).
  const refundLabelOf = (target, withAmount = true) => {
    const what = target.type === "invoice" ? `${target.kind === "sale_return" ? "Satıştan İade" : target.kind === "purchase_return" ? "Alıştan İade" : "Fatura"} ${target.no}`.trim() : `${target.kind === "return" ? "Satış İadesi" : target.kind === "preturn" ? "Alış İadesi" : "Stok Hareketi"} (Faturasız)${target.itemName ? ` · ${target.itemName}` : ""}`;
    return `${what} · ${dayText(target.date)}${withAmount ? ` · ${tl(target.amount)}` : ""}`;
  };
  // Cari kartının "Geri Ödenen İade" seçenekleri (yalnız geri ödenmemiş kalanı olan, cariye yazılmış iadeler; en eskiden). refundKind: out = Ödeme ile müşteriye,
  // in = Tahsilat ile tedarikçiden.
  const refundablesOf = accountId => {
    const rows = [
      ...store.all("SELECT id FROM invoices WHERE account_id = ? AND status = 'issued' AND kind IN ('sale_return', 'purchase_return') ORDER BY rowid", accountId),
      ...store.all("SELECT id FROM stock_moves WHERE account_id = ? AND pay = 'account' AND reason IN ('return', 'preturn') ORDER BY rowid", accountId),
    ];
    return rows
      .map(row => refundTargetOf(accountId, row.id))
      .filter(target => target && !target.planned)
      .map(target => {
        const leftMinor = Math.max(0, Math.round(target.amount * 100) - refundedMinor(target));
        return { id: target.id, type: target.type, refundKind: target.refundKind, date: target.date, amount: roundMoney(target.amount), left: roundMoney(leftMinor / 100), label: refundLabelOf(target, false) };
      })
      .filter(item => item.left > 0.004)
      // Aynı gün: yazım sırası (ders 31; sıralama kararlıdır, kimliğe bakılmaz).
      .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  };
  const entryInput = (body, accountId = "", previous = null) => {
    const kind = text(body.kind);
    if (!KIND_TEXT[kind]) throw new HttpError(400, "Hareket türü borç, alacak, tahsilat ya da ödeme olmalı.");
    const amount = amountOf(body.amount);
    if (!(amount > 0)) throw new HttpError(400, "Tutar sıfırdan büyük olmalı.");
    // v2.0.13: tahsilat/ödemenin yolu (nakit, havale/EFT, kredi kartı); borç/alacak yazmada para hareketi yoktur.
    const date = period ? period.movementDate(body) : dateOf(body.date, "Tarih", today());
    // 2.4.5 madde 6 (K6.1): borç / alacakta Vade Tarihi ve Beklenen Ödeme Tarihi (tahsilat / ödemede boş).
    // K-d: "Kapatılacak Fatura" olarak seçilen İADE (iade faturası ya da faturasız stok iadesi bu carinin) iade geri ödemesi bağıdır → refund_of (invoice_id
    // boş); API refundOf'u da kabul eder. İade seçildiyse o geçerlidir (düzeltmede gövdeye karışan eski refundOf'un yerine).
    let invoiceValue = text(body.invoiceId);
    let refundValue = text(body.refundOf);
    if (invoiceValue && refundTargetOf(accountId, invoiceValue)?.refundKind) {
      refundValue = invoiceValue;
      invoiceValue = "";
    }
    const invoiceId = invoiceLink(accountId, kind, invoiceValue, previous?.invoiceId || "");
    const refundOf = refundLink(accountId, kind, refundValue, { previous, invoiceId });
    return { kind, amount, date, note: limited(body.note, 300, "Açıklama"), method: methodInput(body.method), invoiceId, doubtfulSkip: doubtfulSkipInput(body, kind, previous), ...dueInput(body, { kind, date, previous }), refundOf };
  };
  const entryOf = (accountId, entryId) => {
    const entry = store.get("SELECT id, kind, amount, date, note, method, receipt_no AS receiptNo, source, source_id AS sourceId, invoice_id AS invoiceId, event_id AS eventId, fin_ref AS finRef, created_by AS createdBy, created_at AS createdAt, doubtful_skip AS doubtfulSkip, due_date AS dueDate, expected_date AS expectedDate, is_opening AS isOpening, refund_of AS refundOf, gl_reason AS glReason, expense_open_minor AS expenseOpen FROM account_entries WHERE account_id = ? AND id = ?", accountId, limited(entryId, 120, "Hareket"));
    if (!entry) throw new HttpError(404, "Hareket bulunamadı. Başka biri silmiş olabilir.");
    return entry;
  };
  const requireKindRight = (user, kind) => {
    if (kind === "in" && !canUser(user, "accounts.collect")) throw new HttpError(403, "Tahsilat girme yetkiniz yok.");
    if (kind !== "in" && !canUser(user, "accounts.manage")) throw new HttpError(403, "Borç, alacak ve ödeme girişi yönetici, uzman ve muhasebe yetkisidir; tahsilatı herkes girer.");
  };
  const requireEntryRight = (user, entry) => {
    if (entry.source === "stock") throw new HttpError(409, "Bu hareket bir stok hareketinden geldi; Stok'taki hareketten düzeltin ya da silin.");
    if (entry.source === "invoice") throw new HttpError(409, "Bu hareket bir faturadan geldi; Fatura ekranından iptal edin ya da iade faturası kesin.", { code: "invoice-linked", invoiceId: entry.sourceId });
    if (entry.source === "bank") throw new HttpError(409, "Bu hareket Banka penceresinden geldi; Banka → Hareketler'deki işlemden düzeltin (Ters Kaydet ya da Düzelt).", { code: "bank-linked", eventId: entry.eventId || "" });
    if (entry.source === "cheque") throw new HttpError(409, "Bu hareket bir çek/senetten geldi; Çek/Senet'teki evraktan düzeltin (geri al ya da sil).", { code: "cheque-linked", chequeId: entry.sourceId });
    // 2.3.0 İz 1: Değersiz Alacak satırı cari kartından silinmez/düzeltilmez; şüpheli alacak kaydından (Değersiz Alacaklar → Sil) kaldırılır.
    if (entry.source === "doubtful") throw new HttpError(409, "Bu satır şüpheli alacağın değersiz yazılmasından geldi; cari kartındaki Şüpheli Alacak kaydından silin.", { code: "doubtful-linked", recordId: entry.sourceId });
    // 2.5.5 (S-PG-1): gider karşılığı yalnız ödemesinden değişir / silinir.
    if (entry.source === "expense") throw new HttpError(409, "Bu satır bir gider ödemesinin karşılığı; ödemeyi açıp Gider Ödemesi kutusundan değiştirin.", { code: "expense-linked", paymentId: entry.sourceId });
    if (entry.createdBy !== user.id && !canUser(user, "accounts.manage")) throw new HttpError(403, "Başkasının girdiği hareketi yalnızca yönetici, uzman ve muhasebe değiştirebilir.");
    requireKindRight(user, entry.kind);
  };

  // v2.0.26 (A9): mahsup fişinde karşı belge olan Alacak Yaz / Borç Yaz satırı. Silinirse ya da tutarı mahsubun altına
  // iner, yönü değişir, tarihi mahsuptan sonraya kayarsa mahsup fişi boşa düşer (kapı bunu nedensiz 409 ile durduruyordu).
  // Nedenli 409 "offset-linked": önce mahsup kaldırılır.
  const offsetsOf = entryId =>
    hasOffsets()
      ? store.all("SELECT o.amount, o.date, COALESCE(i.number, '') AS number FROM invoice_offsets o LEFT JOIN invoices i ON i.id = o.invoice_id WHERE o.counter_type = 'entry' AND o.counter_id = ? ORDER BY o.date", entryId)
      : [];
  let offsetTable = null;
  const hasOffsets = () => (offsetTable ??= Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'invoice_offsets'")));
  function assertOffsetFree(previous, next = null) {
    const offsets = offsetsOf(previous.id);
    if (!offsets.length) return;
    const used = roundMoney(offsets.reduce((sum, row) => sum + (Number(row.amount) || 0), 0));
    const list = [...new Set(offsets.map(row => row.number).filter(Boolean))];
    const numbers = list.join(", ") || "bir fatura";
    const head = `Bu satır ${numbers} faturasıyla ${tl(used)} mahsup edilmiş.`;
    // v2.0.26 (gözden geçirme G8): mahsup, faturanın kartındaki "Bu Faturayı Kapatanlar" listesinden Kaldır ile kalkar (arayüzde
    // "Fatura → Mahsup" diye bir yer yok).
    const how = `${list.length ? `${numbers} ${list.length > 1 ? "faturalarını" : "faturasını"}` : "Faturayı"} açın; Bu Faturayı Kapatanlar listesindeki mahsup satırında Kaldır'a basın`;
    if (!next) throw new HttpError(409, `${head} Önce mahsubu kaldırın: ${how}, sonra satırı silin.`, { code: "offset-linked", used });
    if (next.kind !== previous.kind) throw new HttpError(409, `${head} Yönü değiştirilemez; önce mahsubu kaldırın: ${how}.`, { code: "offset-linked", used });
    // 2. gözden geçirme İ7: tutar ve tarih kuralı yalnız DEĞİŞEN alana uygulanır. 2.0.25 mahsuplu satırın tarihini mahsuptan sonraya
    // ya da tutarını mahsubun altına çekmeye izin veriyordu; böyle eski bir satırda yalnız açıklama düzeltmesi bile 409 alıyordu.
    const amountChanged = Math.abs(roundMoney(next.amount) - roundMoney(previous.amount)) > 0.004;
    if (amountChanged && next.amount < used - 0.005) throw new HttpError(409, `${head} Tutar mahsup edilenden (${tl(used)}) az olamaz; önce mahsubu kaldırın ya da azaltın: ${how}.`, { code: "offset-linked", used });
    if (next.date !== previous.date && next.date > offsets[0].date) throw new HttpError(409, `${head} Tarih mahsup tarihinden (${dayText(offsets[0].date)}) sonra olamaz; önce mahsubu kaldırın: ${how}.`, { code: "offset-linked", used });
  }
  // v2.1.0 Aşama 5 (plan §3.5, §3.9, §3.10): havale/EFT tahsilat ve ödemesinin banka hesabı (fin_ref; tek hesapta kendiliğinden, birden çokta
  // seçim zorunlu), kalıcı istek kimliği (x-hof-request: aynı istek ikinci kez yazılmaz), Benzer İşlem (hesaba bağlı satırda; similarOk),
  // hesap bazında eksi bakiye (K7; Bakiye Doğrulandı hesapta Uyar/Engelle; onay cashForce ya da negativeOk). Nakit satır bugünkü kuralla (Kasa eksi bakiye).
  const requestIdOf = (req, body) => text(req.headers["x-hof-request"]) || text(body?.requestId);
  const banking = () => bankModule?.() || null;
  const isMoney = kind => kind === "in" || kind === "out";
  // Bankadan çıkış (havale ödemesi) "Banka Hareketi Girme ve Bankadan Çıkış" ister (plan §3.7 #3, §9.1); hesapsız eski kurulumda bugünkü gibi.
  const requireBankOut = (user, kind, ref) => {
    if (kind === "out" && ref && !canUser(user, "bank.move")) throw new HttpError(403, "Bankadan ödeme için \"Banka Hareketi Girme ve Bankadan Çıkış\" yetkisi gerekir.", { code: "bank-permission", permission: "bank.move" });
  };
  const refOf = (input, body, previous = null) => {
    const module = banking();
    if (!module || !isMoney(input.kind)) return "";
    const corporate = corporateOf(input, body, previous);
    // 2.4.9 P1 tur 1: kart yolunun ANLAMI değişirse (Kredi Kartına İade ↔ POS tahsilatı) satır yeni kayıt gibi bağlanır — önceki bağ öbür ailenin hesabıdır
    // (kart ↔ POS), korunmaz; tek POS / tek kart kendiliğinden, birden çoksa seçim istenir. Önceden kutu kaldırılınca tutar aynıysa satır hesapsız kalırdı.
    const flipped = Boolean(previous && previous.method === "card" && input.method === "card" && corporateOf({ kind: previous.kind, method: "card" }, {}, previous) !== corporate);
    const prior = flipped ? null : previous;
    const changed = !prior || prior.method !== input.method || Math.abs(roundMoney(prior.amount) - roundMoney(input.amount)) > 0.004 || prior.date !== input.date;
    // K2 (plan §3.7 #3, §4.6): cari ödemesinde kart yolu firmanın kartıyla ödemedir (309); tahsilatta POS (2.2.0). Cari "POS İadesi"
    // (posRefund / posRefundOf / posSourceless) çıkış olsa da POS'tur (plan §4.6 "alan belge türüne göre seçilir").
    return module.pickRef({ method: input.method, value: body.bankAccountId, date: input.date, previous: prior, changed, corporate, posId: body.posId, posRefundOf: body.posRefundOf });
  };
  // 2.2.0: cari "POS İadesi" — kart yolunda müşteriye POS'tan iade (POS'a bağlı önceki satır da öyledir).
  const posRefundOf = (body, previous = null) =>
    body?.posRefund === true || Boolean(text(body?.posRefundOf)) || body?.posSourceless === true || Boolean(previous && previous.kind === "out" && previous.method === "card" && previous.finRef && store.get("SELECT 1 AS found FROM pos_terminals WHERE id = ?", previous.finRef));
  // 2.3.0 (İz 3.2; plan §4.6 "ödeme iadesi (giriş) → Kurumsal Kart, POS satışı oluşmaz, 309 düşer"): cari "Kredi Kartına İade" — tedarikçi parayı
  // firmanın kredi kartına iade etti (cardRefund). Giriş olsa da kart yolu POS değil Kredi Kartı hesabıdır; karta bağlı önceki satır da öyledir.
  const isCardAccount = id => Boolean(id && store.get("SELECT 1 AS found FROM bank_accounts WHERE id = ? AND kind = 'card'", id));
  // 2.4.9 P1 tur 1 (dar kontrol DÜŞÜK-1): ekran kutu formdayken işaretsizse cardRefund: false gönderir → önceki satıra bakılmaz (kart iadesi POS'a / başka yola
  // çevrilir; önceden "Hareket düzeltildi" deyip satır kartta kalıyordu). Alan hiç yoksa (eski istemci, mobil) önceki satırın bağı sürer.
  // Var olan "Kredi Kartına İade" satırı: giriş + kart yolu + bağı bir Kredi Kartı hesabı (cari ayrıntısındaki cardRefund işaretiyle aynı tanım).
  const wasCardRefund = previous => Boolean(previous && previous.kind === "in" && previous.method === "card" && isCardAccount(previous.finRef));
  const cardRefundOf = (body, previous = null) => body?.cardRefund === true || (body?.cardRefund !== false && wasCardRefund(previous));
  // 2.4.9 P1-b: müşteride yeni "Kredi Kartına İade" (POST) yalnız bu cariye kartla Ödeme varken; düzeltmede (PUT) var olan kart iadesi satırları korunur
  // (kullanıcı kararı). P1 tur 2 (tur 1 dar kontrol DÜŞÜK-2; 03.11 yetkisiyle BAŞ MİMAR KARARI): "korunur" yalnız VAR OLAN iade satırlarını kapsar — PUT iade
  // olmayan satırı (POS, Nakit, Havale) iadeye çevirirken bu denetim aynen uygulanır (çağıran: PUT, wasCardRefund değilse).
  const assertCardRefundRoom = (account, input, body) => {
    if (account.type === "customer" && input.kind === "in" && input.method === "card" && body?.cardRefund === true && !hasCardPaymentOf(account.id))
      throw new HttpError(400, "Bu müşteriye kredi kartıyla yapılmış bir ödeme yok; Kredi Kartına İade girilemez. Müşteriden kartla alınan para POS tahsilatıdır: \"Kredi Kartına İade\" işaretini kaldırın.", { code: "card-refund-no-payment", field: "cardRefund" });
  };
  // Yargıç 2.3.0 #6 (15.10.2026): "Kredi Kartına İade" (cardRefund) kart hesabı ister; tanımlı etkin kart yoksa 108.00'a sessiz yazım yok (400). P1 tur 2 (tur 1 dar
  // kontrol DÜŞÜK-1): düzeltmede (PUT) de aynı — tur 1'in "kart yolunun anlamı değişince yeni kayıt gibi bağla" kuralıyla POS / Nakit satırı iadeye çevrilirken
  // etkin kart yoksa (0 kart ya da tek kart pasif) satır sessizce hesapsıza yazılıyordu. Var olan kart iadesi satırı buraya boş bağla gelmez: pickRef önceki kart
  // bağını korur ya da (parası değişince) pasif hesap / açılış kuralıyla kendi 400/409'unu verir — satır korunur.
  const assertCardTarget = (input, body, finRef) => {
    if (input.kind === "in" && input.method === "card" && body?.cardRefund === true && !finRef) throw new HttpError(400, "Kredi Kartına İade için etkin bir kredi kartı hesabı gerekir; tanımlı kart yoksa Banka → Hesaplar'dan ekleyin ya da yolu değiştirin.", { code: "bank-account-invalid", field: "bankAccountId" });
  };
  // Kart yolunun anlamı (plan §4.6 "alan belge türüne göre"): çıkış = kartla ödeme (309) — "POS İadesi" değilse; giriş = POS — "Kredi Kartına İade" değilse.
  const corporateOf = (input, body, previous = null) => (input.kind === "out" ? !posRefundOf(body, previous) : input.kind === "in" && input.method === "card" && cardRefundOf(body, previous));
  const negativeOf = (refs, date, force) => banking()?.negative({ refs, date, force }) || { capture() {}, guard: null, prime() {} };
  // 2.5.1 M2 tur 5 — SK-64 = A: Değersiz Alacak bakiye denetiminin (lib/bank/doubtful.mjs writeOffBalanceGuard) kurulduğu hareket türleri. Silme: Borç ve Ödeme (silinince bakiye düşer);
  // düzeltme: Borç, Ödeme ve Alacak (tutar / tür / cari değişince bakiye düşebilir). Tahsilat yok (BM-M2T4-3: tahsilat artışı avans — kabul). Denetim yalnız bakiye DÜŞÜP EKSİYE giderse reddeder.
  const WRITE_OFF_GUARDED = { delete: new Set(["debt", "out"]), edit: new Set(["debt", "out", "credit"]) };
  const guardKindOf = previous => (previous.kind === "out" && posRefundOf(null, previous) ? "pos-refund" : previous.kind);
  // 2.5.8 (S-258-99 = A): değersiz yazılmış borç (Borç Yaz; cariye verilen para) carinin başka borcu olsa da durur (faturadaki kural).
  const writeOffGuardFor = (accountId, previous, op) => {
    if (!WRITE_OFF_GUARDED[op].has(previous.kind)) return null;
    const kind = guardKindOf(previous);
    const ofDebt = (kind === "debt" || kind === "out") && invoiceModule()?.writeOffGuardOf;
    return ofDebt ? ofDebt(accountId, previous.id, `entry-${op}`, kind) : writeOffBalanceGuard(store, accountId, { action: `entry-${op}`, kind });
  };
  // 2.5.0 BİRLEŞİK TUR 1 (YB-1): hareket düzeltmesinde iyimser kilit (lib/row-version.mjs; gövdede updatedAt varsa).
  const ENTRY_STALE = { code: "account-entry-stale", message: "Bu cari hareketi siz açtıktan sonra başka biri tarafından değiştirildi; düzeltmeniz kaydedilmedi. Listeyi yenileyip yeniden deneyin." };
  // Hakem K5: onay cashForce (plan §3.9) ya da eşanlamlı negativeOk (module-ref.mjs negativeConfirmed).
  const negativeForced = (body, url) => negativeConfirmed(body, url);
  router.post("/api/workspace/accounts/:id/entries", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const account = accountRow(params.id);
    const body = await readJson(req);
    const input = entryInput(body, account.id);
    requireKindRight(user, input.kind);
    const normalAfter = assertNormalRoom(account, input);
    assertCardRefundRoom(account, input, body);
    const finRef = refOf(input, body);
    requireBankOut(user, input.kind, finRef);
    assertCardTarget(input, body, finRef);
    const expense = expenseInput(body, { kind: input.kind, type: account.type, linked: Boolean(input.invoiceId || input.refundOf), posRefund: input.kind === "out" && input.method === "card" && posRefundOf(body) });
    const reason = reasonInput(body, { kind: input.kind, type: account.type });
    let expenseWritten = null;
    const k7 = negativeOf([finRef], input.date, negativeForced(body));
    const created = bank.post({
      user,
      module: "account",
      op: "create",
      requestId: requestIdOf(req, body),
      scope: "account.entry.create",
      body: { ...body, accountId: account.id },
      similarOk: body.similarOk === true,
      // Hakem K4 (plan §3.3 sırası "1 istek kimliği → 2 prepare", C12 "eksi bakiye işlemin içindedir"): Kasa ön denetimi istek kimliği bakışından
      // SONRA. Önceden önce çalışıyordu: Kasa'yı 0'a indiren ödemenin yinelemesi kaydedilmiş ödemeye 409 "Kasa eksiye düşer" diyordu.
      prepare: () => {
        if (input.kind === "out") cash?.guardOut?.(input.amount, input.date, body.cashForce === true, input.method);
      },
      write: () => {
        k7.capture();
        const cardRefund = corporateOf(input, body) && input.kind === "in";
        const extra = {};
        const sharesWere = expense ? expenses.sharesBefore(account.id) : null;
        if (expense) {
          // Gider Ödemesi (S-PG-3): önce ödeme gününün sonundaki açık borç kapanır (A), kalanı gider karşılığı olur (K). Karşılık önce yazılır; Kasa / banka / kilit reddi ikisini de geri alır.
          const payMinor = Math.round(input.amount * 100);
          const openMinor = Math.min(payMinor, expenses.openPayableAt(account.id, input.date).open);
          Object.assign(extra, { id: newId("aentry"), createdAt: now(), glReason: expense.code, expenseOpenMinor: openMinor });
          expenses.writePair(user, { id: extra.id, accountId: account.id, date: input.date, note: input.note, createdAt: extra.createdAt }, { kMinor: payMinor - openMinor, openMinor, code: expense.code, op: "create" });
          expenseWritten = { amount: roundMoney((payMinor - openMinor) / 100), open: roundMoney(openMinor / 100) };
        }
        saveExpenseDefault(user, body, account, expense);
        const entry = addEntry(user, account.id, { ...input, ...(reason ? { glReason: reason } : {}), ...extra, finRef, pos: finRef && !corporateOf(input, body) ? posMetaOf(body) : null });
        if (expense) expenses.resplit(user, account.id, sharesWere, { paymentId: entry.id, sign: -1 }); // S-258-136 = A: geriye tarihli işaretli ödeme
        normalAfter?.(entry.id); // Ç5-A tur 3c: bağlı tahsilatın 120 payı yazımdan sonra (aşarsa 409, işlem geri alınır)
        if (input.kind === "credit") assertCreditOverWriteOff(account.id, body);
        audit(user, `account.entry.${input.kind}`, entry.id, { accountId: account.id, accountName: account.name, ...input, finRef, receiptNo: entry.receiptNo, ...(cardRefund ? { cardRefund: true } : {}), ...(reason ? { reason } : {}), ...(expense ? { expense: expense.code, expenseOpen: extra.expenseOpenMinor } : {}) });
        return entry;
      },
      guard: k7.guard,
    });
    k7.prime(created);
    touched(user, account);
    if (isMoney(input.kind) && !created?.replayed) changed(user, { kind: "cash" });
    ok(res, { ...viewOf(account.id, user), entryId: created?.replayed ? created.refId : created.id, ...(created?.replayed ? { replayed: true } : expenseWritten ? { expenseWritten } : {}) });
  });
  router.put("/api/workspace/accounts/:id/entries/:entryId", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const account = accountRow(params.id);
    // Gövde okunmadan önceki denetimler yalnız erken yanıt içindir (yok / yetkisiz / kilitli dönem); karar aşağıda işlemin İÇİNDE güncel satırla yinelenir.
    const opened = entryOf(account.id, params.entryId);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "account_entries", opened.id) }, { what: "Bu cari hareketi", date: opened.date });
    const body = await readJson(req);
    if (!seesPlans(user) && body && opened.note !== cardFreeNote(opened.note) && text(body.note) === cardFreeNote(opened.note)) body.note = opened.note;
    // 2.5.0 Ç5-B — düzeltmede CARİ değişimi (gövdede accountId; BAŞ MİMAR 06.11 12:09: bugüne kadar yok sayılıyordu). Red sırası K10-1: kilitli dönem → (Kasa açılışı,
    // Ç5-K) → FATURA_DUZENLENMELI (S80 / S83 / S84: fatura formunda alınan / yapılan peşinin carisi ya da bağı yalnız faturadan değişir) → BAG_KALDIRILMALI (S57) →
    // SUPHELI_NORMAL_ASIM (S81 / S85). S54 / S79: cari ile bağ AYNI düzeltmede değişirse kabul (bağ yeni carinin belgesine ya da kaldırılır).
    const targetId = Object.hasOwn(body || {}, "accountId") ? text(body.accountId) : "";
    const cariChange = Boolean(targetId) && targetId !== account.id;
    const linkTouched = Object.hasOwn(body || {}, "invoiceId") || Object.hasOwn(body || {}, "refundOf");
    if (opened.source === "invoice" && (cariChange || (linkTouched && (text(body.invoiceId) || text(body.refundOf)) !== (opened.sourceId || "")))) {
      period?.assertOpen(opened.date, "Bu cari hareketi");
      throw new HttpError(409, "Bu ödeme faturanın formunda kaydedildi; carisi ve bağlı olduğu fatura yalnız faturadan değişir. Faturayı düzenleyin.", { code: "invoice-payment-edit", invoiceId: opened.sourceId });
    }
    requireEntryRight(user, opened);
    period?.assertOpen(opened.date, "Bu cari hareketi");
    // 2.5.0 BİRLEŞİK TUR 1 (YB-1): isteğin başındaki okuma gövde beklenirken eskir — arada başka kullanıcı aynı hareketi düzeltirse Kasa / bakiye denetimleri
    // bayat satırla hesaplanıyordu (Kasa "Engelle" atlanıp Kasa eksiye düşüyordu) ve bayat satır gövdeyle birleşip öbür kullanıcının düzeltmesini siliyordu.
    // Artık hareket yazım işleminin İÇİNDE (bank.post prepare: istek kimliği bakışından sonra, yazımdan hemen önce) yeniden okunur; bütün denetimler, gövdeyle
    // birleştirme ve Değişiklik Geçmişi'nin "önceki"si bu güncel satırdan. Silinmişse 404 (BS-3 iletisi) — yanıltıcı Kasa sorusu da çıkmaz. Gövdede updatedAt
    // varsa iyimser kilit (lib/row-version.mjs): satır form açıldıktan sonra değiştiyse 409 account-entry-stale.
    const current = []; // bank.post'un "prev"i: prepare güncel satırı koyar (adım 3 ondan sonra okur)
    let step = null;
    const result = bank.post({
      user,
      module: "account",
      op: "update",
      prev: current,
      requestId: requestIdOf(req, body),
      scope: "account.entry.update",
      body: { ...body, entryId: opened.id },
      // 2.5.0 BS-3 ailesi (cari hareket düzeltme yarışı; stock.mjs PUT moves / plans.mjs PUT entries ile aynı desen): gövde beklenirken hareket silinirse
      // 404 "Hareket bulunamadı. Başka biri silmiş olabilir." (önceden UPDATE 0 satır, 200 ve Değişiklik Geçmişi'ne silinmiş hareket için "düzeltildi" satırı).
      prepare: () => {
        const previous = entryOf(account.id, opened.id);
        assertRowVersion(body, rowVersion(store, "account_entries", previous.id), ENTRY_STALE);
        requireEntryRight(user, previous);
        period?.assertOpen(previous.date, "Bu cari hareketi");
        const party = cariChange ? accountRow(targetId) : accountRow(account.id);
        if (cariChange) {
          if (Number(previous.isOpening) === 1) throw new HttpError(409, "Açılış bakiyesi başka cariye taşınmaz; bu carinin açılışını düzeltin, öbür cariye kendi açılışını girin.", { code: "entry-opening-party", field: "accountId" });
          if (hasOffsets() && store.get("SELECT 1 AS found FROM invoice_offsets WHERE counter_type = 'entry' AND counter_id = ? LIMIT 1", previous.id)) throw new HttpError(409, "Bu kayıt bir mahsup fişinde karşı belge; carisi değişmeden önce mahsubu kaldırın.", { code: "entry-offset-party", field: "accountId" });
          if (text(body.date)) period?.assertOpen(text(body.date), "Yeni tarih");
          // S57 (S45 ile aynı): bağlı kaydın carisi bağ değişmeden düzeltilmez — bağ sessizce kopmaz (2.4.4 KAYIT BAĞI).
          const previousLink = previous.refundOf || previous.invoiceId || "";
          const nextLink = linkTouched ? text(body.refundOf) || text(body.invoiceId) : previousLink;
          if (previousLink && nextLink === previousLink) throw new HttpError(409, "Bu kayıt bir faturaya (Kapatılacak Fatura) ya da iadeye bağlı; carisini değiştirmeden önce bağı kaldırın ya da aynı düzeltmede yeni carinin belgesine bağlayın.", { code: "entry-link-first", field: "invoiceId" });
        }
        // v2.0.13: borç ↔ alacak yönü düzeltilebilir (yanlış yönde yazılan açılış bakiyesi gibi); tahsilat/ödeme yön değiştirmez.
        const flip = ["debt", "credit"].includes(previous.kind) && ["debt", "credit"].includes(text(body.kind)) ? text(body.kind) : previous.kind;
        // Cari değişiminde bağ yeni carinin belgesine kurulur (S54 / S79): eski bağ "değişmeyen bağ" sayılmaz.
        const doubtfulKept = Number(previous.doubtfulSkip) === SKIP_LATER && doubtful()?.keptMinor(account.id, previous.id) > 0;
        const base = { ...previous, ...(cariChange ? { invoiceId: "", refundOf: "" } : {}), doubtfulKept };
        const input = entryInput({ ...base, ...body, kind: flip }, party.id, base);
        assertOffsetFree(previous, input);
        // S81 (S56 gibi): yeni hâl şüpheli kaydı açık bir cariye 120'den yazıyorsa sınır o carinin şüpheli dışı bakiyesi; cari değişince önceki satırın payı sayılmaz.
        // 2.5.8 (S-258-11, S-258-59 = A): günü ya da carisi düzeltilen (tutarı sığmadığı için kuraldan çıkmışsa tutarı düzeltilen) tahsilat baştan bu hâliyle yazılmış gibidir, kendisinden sonra alınmış kayıttan düşmez. Kutuya dokunulduysa kullanıcının
        // dediği olur; kullanıcının kendi işareti kalır.
        const boxed = boxOf(previous.doubtfulSkip);
        const untouched = input.kind === "in" && input.doubtfulSkip === boxed;
        const moved = cariChange || input.date !== previous.date || (roundMoney(input.amount) !== roundMoney(previous.amount) && ruleDropped(previous.id));
        if (untouched && !boxed && moved && doubtful()?.takenAfter(party.id, input.date, previous.createdAt)) input.doubtfulSkip = SKIP_LATER;
        const normalAfter = assertNormalRoom(party, input, cariChange ? null : previous);
        // 2.4.9 P1 tur 2: kart iadesi kuralları POST'la aynı — iade olmayan satır müşteride iadeye çevrilirken kartla ödeme denetimi (DÜŞÜK-2), etkin kart
        // yoksa 400 (DÜŞÜK-1). Var olan iade satırının tutar / tarih / kart düzeltmesi serbest.
        if (!wasCardRefund(previous)) assertCardRefundRoom(party, input, body);
        const finRef = refOf(input, body, previous);
        assertCardTarget(input, body, finRef);
        if (finRef !== previous.finRef) requireBankOut(user, input.kind, finRef);
        // 2.5.5 (S-PG-8, S-KS35-4): Gider Ödemesi — işaretli ödeme Müşteri carisine taşınmaz, faturaya / iadeye bağlanmaz (önce kutu kaldırılır: expense false).
        const expense = expenseInput(body, { kind: input.kind, type: party.type, linked: Boolean(input.invoiceId || input.refundOf), posRefund: input.kind === "out" && input.method === "card" && posRefundOf(body, previous), previous, moved: cariChange });
        const reason = reasonInput(body, { kind: input.kind, type: party.type, previous, moved: cariChange });
        const cashSide = e => (e.kind === "in" || e.kind === "out" ? e : null);
        cash?.guardChange?.(cashSide(previous), cashSide(input), body.cashForce === true);
        const k7 = negativeOf([previous.finRef, finRef], previous.date < input.date ? previous.date : input.date, negativeForced(body));
        current.push(previous);
        step = { previous, input, finRef, k7, normalAfter, party, expense, reason, normalWas: untouched ? boxed === true || doubtfulKept : null };
        if (previous.kind === "credit" && input.kind === "credit" && !cariChange) plans()?.assertDiscountEdit?.(user, account.id, previous, input);
      },
      write: () => {
        const { previous, input, finRef, k7, normalAfter, party, expense, reason, normalWas } = step;
        k7.capture();
        // S-258-136 = A: kutu konunca, kalkınca ya da işaretli ödeme başka cariye taşınınca öbür işaretli ödemelerin gideri de sıraya uyar. Eski cari silme, yeni cari ekleme gibidir.
        const boxed = Boolean(expense) && (expense.mode !== "keep" || cariChange);
        const sharesWere = boxed ? expenses.sharesBefore(account.id, expense.mode === "set" ? previous.id : "") : null;
        const partyShares = boxed && cariChange && expense.mode !== "clear" ? expenses.sharesBefore(party.id) : null;
        // 2.5.1 M2 tur 4 — S-DKM2T3-1 = A (28.11 04:49 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI, 20:26 yetkisi; AYNEN: "Borç Yaz silme / düzeltmesi de aynı kuralla reddedilsin — bakiye 423,55
        // kalır, ileti aynı dört alanlı düzende"): Değersiz Alacak satırı olan caride Borç Yaz satırının düzeltmesi (tutar düşürme, Alacak'a çevirme, başka cariye taşıma) cariyi eksiye götürüyorsa
        // fatura iptaliyle AYNI denetim (lib/bank/doubtful.mjs writeOffBalanceGuard; işlem bakiyeyi DÜŞÜRDÜ ve sonuç EKSİ). Denetlenen eski cari (taşımada borç onun kartından çıkar).
        // 2.5.1 M2 tur 5 — SK-64 = A (28.11 06:13 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI, 20:26 yetkisi; AYNEN: "Değersiz Alacak satırı olan caride Ödeme satırının silinmesi ya da Alacak Yaz
        // tutarının artırılması cariyi eksiye götürüyorsa … reddedilsin (S-M2T2-1 / S-DKM2T3-1 ile aynı kural) … Öneri A: Değersiz'li caride eksiye götüren her kayıt değişikliği tek kural."): Ödeme
        // (POS İadesi dahil) ve Alacak satırının düzeltmesi de aynı denetimden geçer (Ödeme tutarını düşürme, Alacak tutarını artırma, başka cariye taşıma). Tahsilat düzeltmesi DENETLENMEZ —
        // BAŞ MİMAR KARARI 28.11 07:14 (4) BM-M2T4-3: "tahsilat artışı ve YENİ Alacak Yaz avans — KABUL".
        // 2.5.7 (S-256-7 = A): azalan Borç Yaz, onu taksitlendiren kartı da küçültür (routes/plans.mjs shrinkForDebt).
        const decrease = previous.kind === "debt" ? roundMoney(previous.amount - (!cariChange && input.kind === "debt" ? input.amount : 0)) : 0;
        const coversNow = () => plans()?.debtCovers?.(account.id, previous.id, user);
        const covers = decrease > 0.005 ? coversNow() : null;
        // S-258-77: borçtan sonra iade yazılmışsa silinen / azalan borcun karttaki payı o iadeler yokken ölçülür.
        const coversPast = covers ? returnRecut()?.withoutLater(user, { accountId: account.id, since: previous.createdAt }, coversNow) : null;
        const writeOffGuard = writeOffGuardFor(account.id, previous, "edit");
        const discounts = decrease > 0.005 ? plans()?.discountGuard?.(account.id, user, { debtIds: [previous.id] }) : null;
        const meta = finRef && !corporateOf(input, body, previous) ? posMetaOf(body) : null;
        const eventId = bank.eventFor("account_entries", { kind: input.kind, source: previous.source, date: input.date, method: input.method, event_id: previous.eventId, fin_ref: finRef, ...(meta ? { pos: meta } : {}) });
        openLinked(user, party.id, input.invoiceId);
        store.run("UPDATE account_entries SET kind = ?, amount = ?, date = ?, note = ?, method = ?, invoice_id = ?, fin_ref = ?, event_id = ?, doubtful_skip = ?, due_date = ?, expected_date = ?, refund_of = ?, updated_by = ?, updated_at = ? WHERE id = ?", input.kind, input.amount, input.date, input.note, input.method, input.invoiceId, finRef, eventId, Number(input.doubtfulSkip), previous.source ? "" : input.dueDate, previous.source ? "" : input.expectedDate, previous.source ? "" : input.refundOf, user.id, now(), previous.id);
        // Ç5-B: cari değişimi aynı satırda (kimlik, Kasa / banka hareketi ve iz aynı); defterde cari boyutu yeni cariye geçer.
        if (cariChange) store.run("UPDATE account_entries SET account_id = ? WHERE id = ?", targetId, previous.id);
        // 2.5.5 (S-MMI-2): Alacak Yaz'ın nedeni (yalnız borç / alacak satırında; ödemenin gl_reason'ı gider türüdür).
        if (["debt", "credit"].includes(input.kind) && reason !== (previous.glReason || "")) store.run("UPDATE account_entries SET gl_reason = ? WHERE id = ?", reason, previous.id);
        // 2.5.5 (S-PG-8, S-KS35-4, S-PG-6): karşılık, ödeme satırının YENİ hâliyle ölçülür. İşaretli ödeme aynı caride: açık borca giden kısım (A) sabit, K = max(0, P − A). Cari değiştiyse
        // A yeni caride yeniden. Kutu sonradan işaretlendiyse K = ödemenin bugün açık kalanı + daha önce alınmış parayı kapatan kısmı (S-255-37 = A; expenses.markableOf).
        if (expense) {
          const payMinor = Math.round(input.amount * 100);
          const payment = { id: previous.id, accountId: party.id, date: input.date, note: input.note, createdAt: previous.createdAt };
          if (expense.mode === "clear") expenses.mark(user, payment, { kMinor: 0, openMinor: -1, code: "", op: "clear" });
          else {
            const openMinor = cariChange ? Math.min(payMinor, expenses.openPayableAt(party.id, input.date, previous.id).open) : expense.mode === "keep" ? Number(previous.expenseOpen) : payMinor - expenses.markableOf(party.id, previous.id, input.date, payMinor).expense;
            const kMinor = Math.max(0, payMinor - openMinor);
            expenses.mark(user, payment, { kMinor, openMinor, code: expense.code, op: expense.mode === "set" ? "mark" : "update" });
            step.expenseWritten = { amount: roundMoney(kMinor / 100), open: roundMoney((payMinor - kMinor) / 100) };
          }
          if (boxed && cariChange) {
            expenses.resplit(user, account.id, sharesWere, { sign: 1, undo: true });
            if (expense.mode !== "clear") expenses.resplit(user, party.id, partyShares, { paymentId: previous.id, sign: -1 });
          } else if (boxed) {
            const own = expenses.resplit(user, account.id, sharesWere, { paymentId: previous.id, own: expense.mode === "set", sign: expense.mode === "set" ? -1 : 1 });
            if (own !== null) step.expenseWritten = { amount: roundMoney((payMinor - own) / 100), open: roundMoney(own / 100) };
          }
        }
        saveExpenseDefault(user, body, party, expense);
        let dropped = false;
        try {
          normalAfter?.(previous.id); // Ç5-A tur 3c: bağlı tahsilatın 120 payı yazımdan sonra (aşarsa 409, işlem geri alınır)
        } catch (error) {
          // 2.5.8: aynı gün kuralının normal caride tuttuğu tutar normal borca sığmıyorsa kural bu tahsilattan kalkar, tahsilat 2.5.7'deki gibi şüpheliden düşer (ret yok).
          if (input.doubtfulSkip !== SKIP_LATER || error?.extra?.code !== "doubtful-normal-exceeds") throw error;
          dropped = true;
          input.doubtfulSkip = false;
          store.run("UPDATE account_entries SET doubtful_skip = 0 WHERE id = ?", previous.id);
          if (input.invoiceId) normalAfter(previous.id, false);
        }
        writeOffGuard?.check();
        // Başka cariye taşınan ya da Alacak'a çevrilen borç bu caride kalmaz: silinmiş gibi, borcu biten kart kapanır.
        let shrunk = [];
        const shrink = past => {
          shrunk = plans().shrinkForDebt(user, account.id, past ? coversPast.value : covers, decrease, "Borç Yaz düzeltildi", { removed: cariChange || input.kind !== "debt" }).ids;
        };
        if (covers && !coversPast) shrink(false);
        // Yalnız notu ya da tarihi değişen indirim taksitlerde yer değiştirmez.
        if (previous.kind === "credit" && (cariChange || input.kind !== previous.kind || roundMoney(input.amount) !== roundMoney(previous.amount))) plans()?.respreadDiscount?.(user, account.id, previous.id);
        // Parası, günü, türü, carisi ya da faturası değişen eski hareket: ondan sonra yazılmış iadeler ve indirimler taksitlere yeniden paylaştırılır (S-258-77, 91). Yalnız büyüyen borç kartı büyütmez
        // (S242 = A): iadenin taksitten düştüğü pay yerinde kalır, artan kısım kendi vadesiyle durur.
        const elsewhere = cariChange || ["kind", "date", "invoiceId"].some(key => input[key] !== previous[key]);
        const change = roundMoney(input.amount - previous.amount);
        if (elsewhere || (["debt", "out"].includes(input.kind) ? change < 0 : change !== 0)) for (const id of new Set([account.id, party.id])) step.cards = [...(step.cards || []), ...(returnRecut()?.settleAfter(user, id, previous.createdAt, `${KIND_TEXT[previous.kind]} düzeltildi`, previous.id, id === account.id && coversPast ? shrink : null) || [])];
        step.cards = [...shrunk, ...(step.cards || [])];
        discounts?.check("Borç hareketi düzeltilemez", { debt: !cariChange && input.kind === "debt" ? input.amount : undefined });
        const normalNow = input.doubtfulSkip === SKIP_LATER ? doubtful().keptMinor(party.id, previous.id) > 0 : input.doubtfulSkip;
        const normalChanged = normalWas === null || normalWas === normalNow ? null : normalNow;
        audit(user, "account.entry.updated", previous.id, { accountId: cariChange ? targetId : account.id, ...(cariChange ? { previousAccountId: account.id } : {}), previous, ...input, finRef, ...(normalChanged === null ? {} : { normalAuto: normalChanged }), ...(dropped ? { ruleDropped: true } : {}) });
        return { id: previous.id };
      },
      guard: (outcome, ctx) => step?.k7.guard?.(outcome, ctx),
    });
    step?.k7.prime(result);
    for (const planId of new Set(step?.cards)) changed(user, { kind: "plans", planId });
    if (cariChange) {
      touched(user, accountRow(targetId));
      touched(user, account);
      changed(user, { kind: "cash" });
      return ok(res, { ...viewOf(targetId, user), movedFrom: account.id, ...(result?.replayed ? { replayed: true } : step?.expenseWritten ? { expenseWritten: step.expenseWritten } : {}) });
    }
    touched(user, account);
    changed(user, { kind: "cash" });
    ok(res, { ...viewOf(account.id, user), ...(result?.replayed ? { replayed: true } : step?.expenseWritten ? { expenseWritten: step.expenseWritten } : {}) });
  });
  router.delete("/api/workspace/accounts/:id/entries/:entryId", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const account = accountRow(params.id);
    const previous = entryOf(account.id, params.entryId);
    requireEntryRight(user, previous);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "account_entries", previous.id) }, { what: "Bu cari hareketi", date: previous.date });
    period?.assertOpen(previous.date, "Bu cari hareketi");
    assertOffsetFree(previous);
    if (previous.kind === "in" || previous.kind === "out") cash?.guardChange?.(previous, null, url.searchParams.get("cashForce") === "1", previous.kind === "in" ? "Bu tahsilat silinince" : "Bu ödeme silinince");
    const k7 = negativeOf([previous.finRef], previous.date, negativeForced(null, url));
    let cards = [];
    const result = bank.post({
      user,
      module: "account",
      op: "delete",
      prev: previous,
      // 2.2.0 (§3.8): POS'lu satırı silmek kayıt hatası düzeltmesidir (valörden önce void; bankaya geçtiyse yeniden planlama ya da 409 pos-settled).
      posOutcome: "entry-error",
      write: () => {
        k7.capture();
        // 2.5.0 Ç5-A tur 1e (S51 = A; dar kontrol G-2): yük KG-16 durumunu taşır (geri alma silinmeden önceki durumla döner — restoredOpeningReview).
        const review = openingReviewOf(previous.id);
        // 2.5.1 M2 tur 4 — S-DKM2T3-1 = A (AYNEN yukarıda, PUT): Borç Yaz satırının SİLİNMESİ cariyi eksiye götürüyorsa fatura iptaliyle aynı ret (bakiye 423,55 kalır).
        // 2.5.1 M2 tur 5 — SK-64 = A (AYNEN yukarıda, PUT): Ödeme satırının (POS İadesi dahil) SİLİNMESİ de aynı ret (örnek: bakiye −76,45 iken 500'lük Ödeme silinirse −576,45 → ret, −76,45 kalır).
        const writeOffGuard = writeOffGuardFor(account.id, previous, "delete");
        // 2.5.5 (S-PG-1): Gider Ödemesi karşılığıyla birlikte silinir; Silinenler'de tek öğe — karşılık yükte (geri alınca aynı kimlik, tutar ve yazım anıyla döner).
        const sharesWere = Number(previous.expenseOpen) >= 0 ? expenses.sharesBefore(account.id) : null;
        const ordered = sharesWere?.[0]?.get(previous.id) === Number(previous.expenseOpen); // S-258-136: payı sıraya uyuyor; geri yüklenince de uyar
        const pair = expenses.removePair(user, { ...previous, accountId: account.id });
        const coversNow = () => plans()?.debtCovers?.(account.id, previous.id, user);
        const covers = previous.kind === "debt" ? coversNow() : null;
        const coversPast = covers ? returnRecut()?.withoutLater(user, { accountId: account.id, since: previous.createdAt }, coversNow) : null;
        const discounts = previous.kind === "debt" ? plans()?.discountGuard?.(account.id, user, { debtIds: [previous.id] }) : null;
        store.run("DELETE FROM account_entries WHERE id = ?", previous.id);
        if (sharesWere) expenses.resplit(user, account.id, sharesWere, { sign: 1, undo: true });
        writeOffGuard?.check();
        if (previous.kind === "credit") plans()?.respreadDiscount?.(user, account.id, previous.id, { removed: true });
        let shrunk = null;
        const shrink = past => {
          shrunk = plans().shrinkForDebt(user, account.id, past ? coversPast.value : covers, previous.amount, "Borç Yaz silindi", { removed: true });
        };
        if (covers && !coversPast) shrink(false);
        // S-258-77: borçtan sonra yazılmış iade varsa kart önce borcun payı kadar küçülür, sonra iadeler keser.
        const recut = returnRecut()?.settleAfter(user, account.id, previous.createdAt, `${KIND_TEXT[previous.kind]} silindi`, previous.id, coversPast ? shrink : null) || [];
        discounts?.check("Borç hareketi silinemez");
        const cardLeft = previous.kind === "credit" ? plans()?.discountLeft?.(user, account.id, previous.id) ?? null : null;
        cards = shrunk?.ids || [];
        trash?.add({ kind: "account-entry", ref: previous.id, title: account.name, detail: previous.note || (Number(previous.expenseOpen) >= 0 ? "Gider Ödemesi" : KIND_TEXT[previous.kind]), payload: { ...previous, ...review, ...(pair ? { expense: pair } : {}), ...(ordered ? { expenseOrdered: true } : {}), ...(cards.length ? { cards: shrunk.cuts } : {}), ...(cardLeft === null ? {} : { cardLeft }), accountId: account.id, accountName: account.name }, user });
        cards = [...new Set([...cards, ...recut])];
        audit(user, "account.entry.deleted", previous.id, { accountId: account.id, accountName: account.name, ...previous, ...(pair ? { expense: pair } : {}) });
        return { id: previous.id };
      },
      guard: k7.guard,
    });
    k7.prime(result);
    for (const planId of cards) changed(user, { kind: "plans", planId });
    touched(user, account);
    changed(user, { kind: "cash" });
    ok(res, viewOf(account.id, user));
  });

  // ---------- PDF ve Excel ----------
  const sideText = balance => (balance > EPS ? "borçlu" : balance < -EPS ? "alacaklı" : "");
  router.get("/api/workspace/accounts/:id/ekstre.pdf", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const account = viewOf(params.id, user);
    account.ledger = account.ledger.filter(line => !line.reopened);
    // 2.4.8 W3 (plan §6 W3, S5): WhatsApp penceresinin (wa.me yolu) "Cari Ekstre - PDF"i seçilen DÖNEMLE (?donem=1&from=&to=): ANLIK DURUM ekstresiyle aynı
    // üretici (lib/statement-pdf.mjs) — devir + dönem hareketleri + dönem sonu bakiye, iletideki metinle aynı dönem ve aynı bakiye. Başlangıç boşsa "Tüm Hareketler"
    // (bitiş gününe kadar). Parametresiz çağrı (cari kartı) eskisi gibi bütün hareketleri basar.
    if (url.searchParams.has("donem")) {
      const from = text(url.searchParams.get("from"));
      const to = text(url.searchParams.get("to")) || today();
      if ((from && !realDay(from)) || !realDay(to)) throw new HttpError(400, "Ekstre dönemi geçerli değil.");
      if (from && from > to) throw new HttpError(400, "Başlangıç tarihi bitiş tarihinden sonra olamaz.");
      const data = statementData(account, { from, to });
      const pdf = statementPdf(data, { today: today(), now: clock(), userName: user.display_name || user.username || "", header: header.pdf({ brand: office() || "DestekOfis" }) });
      audit(user, "account.statement.exported", account.id, { name: account.name, from, to });
      return sendBuffer(res, pdf, { type: "application/pdf", name: statementFileName(data, today()), inline: url.searchParams.get("download") !== "1" });
    }
    const t = account.totals;
    const pdf = tablePdf({
      now: clock(),
      title: `Cari Ekstre · ${account.name}`,
      subtitle: [account.refNo ? `Cari No ${account.refNo}` : "", ACCOUNT_TYPES[account.type], [account.groupName, account.subgroupName].filter(Boolean).join(" › "), account.phone, account.address].filter(Boolean).join(" · "),
      headers: ["Tarih", "İşlem", "Açıklama", "Borç", "Alacak", "Bakiye"],
      types: ["text", "text", "text", "money", "money", "money"],
      rows: account.ledger.map(line => [dayText(line.date), `${line.label}${line.receiptNo ? ` · Makbuz ${line.receiptNo}` : ""}`, line.note || "", line.debit ? tl(line.debit) : "", line.credit ? tl(line.credit) : "", `${tl(Math.abs(line.balance))} ${sideText(line.balance)}`.trim()]),
      // 2.4.3 (keşif A22; kalıcı karar "her raporda alt TOPLAM satırı"): satırların borç/alacak toplamı ve son bakiye (ekrandaki kart tablosuyla aynı).
      footer: account.ledger.length ? ["", "TOPLAM", "", tl(roundMoney(account.ledger.reduce((sum, line) => sum + line.debit, 0))), tl(roundMoney(account.ledger.reduce((sum, line) => sum + line.credit, 0))), `${tl(Math.abs(t.balance))} ${sideText(t.balance)}`.trim()] : null,
      summary: [["Borç Toplamı", tl(t.debit)], ["Alacak Toplamı", tl(t.credit)], ["Bakiye", `${tl(Math.abs(t.balance))} ${sideText(t.balance)}`.trim()], ...(t.planRemaining ? [["Taksitlerden Kalan (bakiyeye dahil)", tl(t.planRemaining)]] : []), ...(t.overdueDebtCount ? [["Gecikmiş Borç", `${tl(t.overdueDebt)} · ${t.overdueDebtCount} kalem`]] : [])],
      userName: user.display_name || user.username || "",
      ...header.pdf({ brand: office() }),
    });
    audit(user, "account.statement.exported", account.id, { name: account.name });
    sendBuffer(res, pdf, { type: "application/pdf", name: `Cari-ekstre ${account.name}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/workspace/accounts/:id/entries/:entryId/makbuz.pdf", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const account = detail(params.id, user);
    const entry = account.entries.find(item => item.id === params.entryId);
    if (!entry || !["in", "out"].includes(entry.kind)) throw new HttpError(404, "Makbuz yalnız tahsilat ve ödemeler için alınır.");
    const pdf = receiptPdf(
      { name: account.name, refNo: account.refNo, refLabel: "Cari No", phone: account.phone, groupName: account.groupName, subgroupName: account.subgroupName, items: [], balanceOnly: true, totals: { total: account.totals.debit, paid: account.totals.collected, remaining: account.totals.balance } },
      { ...entry, label: entry.kind === "in" ? "Cari Tahsilat" : "Cariye Ödeme" },
      { officeName: office(), userName: user.display_name || user.username || "", now: clock() },
    );
    sendBuffer(res, pdf, { type: "application/pdf", name: `Makbuz ${entry.receiptNo ? `No ${entry.receiptNo} ` : ""}${account.name} ${dayText(entry.date)}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  const STATUS_TEXT = { active: "Aktif", passive: "Pasif", all: "Tümü" };
  const BALANCE_TEXT = { debtor: "Borçlular", creditor: "Alacaklılar", nonzero: "Sadece Bakiyesi Olanlar", zero: "Bakiyesi Sıfır", overdue: "Gecikmiş Borcu Olanlar" };
  // 2.5.1 Mİ-2: Liste PDF'inin özetinde dönemin tahsilatı ve kırılımı (Diğer / Önceden Ödenen yalnız değer varsa).
  const collectedSummary = totals => [
    ["Tahsilat", `${tl(totals.collected.total)} · ${totals.collectedCount} cari`],
    ...COLLECTION_WAYS.filter(way => way !== "other" || totals.collected.other > 0.005).map(way => [COLLECTION_LABELS[way], tl(totals.collected[way])]),
    ...(totals.collected.opening > 0.005 ? [[COLLECTION_LABELS.opening, tl(totals.collected.opening)]] : []),
  ];
  // PDF'te en çok bu kadar satır basılır (kâğıt için anlamlı sınır; 200 bin satır 22 MB olurdu). Tamamı Excel'de.
  const PDF_ROWS = 20_000;
  router.get("/api/workspace/accounts/liste.pdf", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const query = listQuery(url.searchParams, user);
    const data = list(user, query);
    const cards = seesPlans(user);
    const clipped = data.accounts.length > PDF_ROWS;
    if (clipped) data.accounts = data.accounts.slice(0, PDF_ROWS);
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Cari";
    const pdf = tablePdf({
      now: clock(),
      title: `${title} Listesi`,
      // 2.5.1 Mİ-2: dönem seçiliyse dönem, "Bu Dönemde Ödeme Yapanlar" ve Tahsilat sütunu (ekrandaki sütunla aynı) + özet satırında kırılım.
      subtitle: [STATUS_TEXT[query.status], query.type ? ACCOUNT_TYPES[query.type] : "", query.q ? `“${query.q}”` : "", periodText(data.period), query.paid && data.period ? "Bu Dönemde Ödeme Yapanlar" : "", clipped ? `ilk ${PDF_ROWS.toLocaleString("tr-TR")} satır (tamamı Excel'de)` : ""].filter(Boolean).join(" · "),
      headers: ["No", "Ad / Unvan", "Tür", "Grup", "Telefon", "Kayıt", "Borç", "Alacak", "Bakiye", ...(cards ? ["Taksitten Kalan"] : []), ...(data.period ? ["Tahsilat"] : []), "Bilgi Notu"],
      types: ["text", "text", "text", "text", "text", "text", "money", "money", "money", ...(cards ? ["money"] : []), ...(data.period ? ["money"] : []), "text"],
      rows: data.accounts.map(item => [item.refNo, item.name, ACCOUNT_TYPES[item.type] || "", [item.groupName, item.subgroupName].filter(Boolean).join(" › "), item.phone, dayText(item.registeredOn), tl(item.debit), tl(item.credit), `${tl(Math.abs(item.balance))} ${sideText(item.balance)}`.trim(), ...(cards ? [item.planRemaining ? tl(item.planRemaining) : ""] : []), ...(data.period ? [item.collected.total ? tl(item.collected.total) : ""] : []), item.note || ""]),
      summary: [["Cari", String(data.totals.count)], ["Borçlular", tl(data.totals.debtor)], ["Alacaklılar", tl(data.totals.creditor)], ["Gecikmiş Borç", `${tl(data.totals.overdue)} · ${data.totals.overdueCount} kalem`], ...(data.period ? collectedSummary(data.totals) : [])],
      userName: user.display_name || user.username || "",
      ...header.pdf({ brand: office() }),
    });
    audit(user, "account.list.exported", "list", { ...query, count: data.totals.count });
    sendBuffer(res, pdf, { type: "application/pdf", name: `${title}-listesi ${dayText(today())}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  // Tüm cariler Excel'e: bilinen alanlar, bakiye ve kartın ek alanlarının hepsi (her ek alan bir kolon).
  router.get("/api/workspace/accounts/export.xlsx", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const query = listQuery(url.searchParams, user);
    const data = list(user, query);
    const fieldsById = new Map(store.all("SELECT id, fields_json AS fieldsJson FROM accounts WHERE deleted_at IS NULL").map(row => [row.id, parseFields(row.fieldsJson)]));
    // 2.5.1 Mİ-2: dönem seçiliyse Tahsilat ve yol kırılımı sütunları. "Geciken" sütunu satırların "Gecikmiş Borç" anahtarıyla eşleşmediğinden Excel'de hep BOŞ kalıyordu —
    // sütunun adı ekrandaki kartın adı "Gecikmiş Borç" oldu (değer aynı alandan).
    const cards = seesPlans(user);
    const collectedColumns = data.period ? ["Tahsilat", ...COLLECTION_WAYS.map(way => COLLECTION_LABELS[way]), COLLECTION_LABELS.opening] : [];
    const base = ["Cari No", "Ad / Unvan", "Tür", "Grup", "Alt Grup", "Telefon", "E-Posta", "Adres", "Kayıt Tarihi", "Durum", "Borç", "Alacak", "Bakiye", ...(cards ? ["Taksitten Kalan"] : []), "Gecikmiş Borç", ...collectedColumns, "Bilgi Notu"];
    const extras = [...new Set(data.accounts.flatMap(item => (fieldsById.get(item.id) || []).map(field => field.label)))].filter(label => !base.includes(label));
    const money = value => MONEY_FORMAT.format(value || 0);
    const rows = data.accounts.map(item => {
      const row = {
        "Cari No": item.refNo,
        "Ad / Unvan": item.name,
        Tür: ACCOUNT_TYPES[item.type] || "",
        Grup: item.groupName,
        "Alt Grup": item.subgroupName,
        Telefon: item.phone,
        "E-Posta": item.email,
        Adres: item.address,
        "Kayıt Tarihi": dayText(item.registeredOn),
        Durum: item.status === "passive" ? "Pasif" : "Aktif",
        Borç: money(item.debit),
        Alacak: money(item.credit),
        Bakiye: money(item.balance),
        ...(cards ? { "Taksitten Kalan": money(item.planRemaining) } : {}),
        "Gecikmiş Borç": money(item.overdue),
        ...(data.period ? { Tahsilat: money(item.collected.total), ...Object.fromEntries([...COLLECTION_WAYS, "opening"].map(way => [COLLECTION_LABELS[way], money(item.collected[way])])) } : {}),
        "Bilgi Notu": item.note,
      };
      for (const field of fieldsById.get(item.id) || []) if (!base.includes(field.label)) row[field.label] = field.value;
      return row;
    });
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Cari";
    const footer = data.period ? { "Ad / Unvan": "TOPLAM", Tahsilat: money(data.totals.collected.total), ...Object.fromEntries([...COLLECTION_WAYS, "opening"].map(way => [COLLECTION_LABELS[way], money(data.totals.collected[way])])) } : null;
    const preamble = data.period ? [{ text: `${title} Listesi`, bold: true }, [periodText(data.period), query.paid ? "Bu Dönemde Ödeme Yapanlar" : ""].filter(Boolean).join(" · ")] : undefined;
    const buffer = buildXlsx([{ name: title.slice(0, 31), columns: [...base, ...extras], rows, ...(footer ? { footer } : {}), ...(preamble ? { preamble } : {}) }], { now: clock(), title: `${title} Listesi` });
    audit(user, "account.list.exported", "xlsx", { ...query, count: rows.length });
    sendBuffer(res, buffer, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: `${title}-listesi ${dayText(today())}.xlsx` });
  });

  // 2.5.1 Mİ-2: Grup Özeti (ekran), PDF ve Excel — aynı hesap, aynı satırlar ve sütunlar, alt TOPLAM satırı.
  router.get("/api/workspace/accounts/group-summary", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const summary = groupSummary(user, listQuery(url.searchParams, user));
    ok(res, seesPlans(user) ? summary : { ...summary, groups: summary.groups.map(cardFreeGroup), totals: cardFreeGroup(summary.totals), plansHidden: true });
  });
  const groupSubtitle = (query, summary) => [periodText(summary.period), STATUS_TEXT[query.status], query.type ? ACCOUNT_TYPES[query.type] : "", query.q ? `“${query.q}”` : "", query.balance !== "all" ? BALANCE_TEXT[query.balance] || "" : "", query.paid ? "Bu Dönemde Ödeme Yapanlar" : ""].filter(Boolean).join(" · ");
  router.get("/api/workspace/accounts/group-summary.pdf", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const query = listQuery(url.searchParams, user);
    const summary = groupSummary(user, query);
    const columns = groupSummaryColumns(summary, seesPlans(user));
    const format = (type, value) => (type === "money" ? tl(value || 0) : type === "number" ? String(value || 0) : String(value ?? ""));
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Cari";
    const pdf = tablePdf({
      now: clock(),
      title: `${title} Grup Özeti`,
      subtitle: groupSubtitle(query, summary),
      headers: columns.map(([, label]) => label),
      types: columns.map(([, , type]) => (type === "text" ? "" : type)),
      rows: flatGroupRows(summary).map(row => columns.map(([key, , type]) => format(type, groupCell(row, key)))),
      footer: columns.map(([key, , type]) => (key === "name" ? "TOPLAM" : format(type, groupCell(summary.totals, key)))),
      userName: user.display_name || user.username || "",
      ...header.pdf({ brand: office() }),
    });
    audit(user, "account.groups.exported", "pdf", { ...query, period: summary.period });
    sendBuffer(res, pdf, { type: "application/pdf", name: `${title}-grup-ozeti ${dayText(today())}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/workspace/accounts/group-summary.xlsx", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const query = listQuery(url.searchParams, user);
    const summary = groupSummary(user, query);
    const columns = groupSummaryColumns(summary, seesPlans(user));
    const money = value => MONEY_FORMAT.format(value || 0);
    const cellOf = (type, value) => (type === "money" ? money(value) : type === "number" ? Number(value || 0) : String(value ?? ""));
    const rows = flatGroupRows(summary).map(row => Object.fromEntries(columns.map(([key, label, type]) => [label, cellOf(type, groupCell(row, key))])));
    const footer = Object.fromEntries(columns.map(([key, label, type]) => [label, key === "name" ? "TOPLAM" : cellOf(type, groupCell(summary.totals, key))]));
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Cari";
    const buffer = buildXlsx([{ name: "Grup Özeti", columns: columns.map(([, label]) => label), rows, footer, preamble: [{ text: `${title} Grup Özeti`, bold: true }, groupSubtitle(query, summary)] }], { now: clock(), title: `${title} Grup Özeti` });
    audit(user, "account.groups.exported", "xlsx", { ...query, period: summary.period });
    sendBuffer(res, buffer, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: `${title}-grup-ozeti ${dayText(today())}.xlsx` });
  });

  // ---------- 2.5.5: karşılığı girilmemiş ödemeler (Karşılığını Yaz; lib/expense-payment.mjs, docs/devir/2.5.5-DEVAM/go-sozlesme.md §5) ----------
  router.get("/api/workspace/accounts/expense-candidates", async ({ req, res, url }) => {
    auth.requirePermission(req, "accounts.manage");
    ok(res, expenses.candidates({ entryId: limited(url.searchParams.get("entryId"), 120, "Hareket") }));
  });
  router.post("/api/workspace/accounts/expense-offsets", async ({ req, res }) => {
    const user = auth.requirePermission(req, "accounts.manage");
    const body = await readJson(req);
    const wanted = expenses.offsetsInput(body);
    const result = bank.post({ user, module: "account", op: "create", requestId: requestIdOf(req, body), scope: "account.expense.offsets", body, write: () => ({ id: "", ...expenses.writeOffsets(user, wanted) }) });
    if (result.replayed) return ok(res, { written: [], skipped: [], total: 0, replayed: true });
    if (result.written.length) for (const accountId of new Set(result.written.map(item => item.accountId))) changed(user, { accountId });
    ok(res, { written: result.written, skipped: result.skipped, total: result.total });
  });
  router.get("/api/workspace/accounts/:id/open-payable", async ({ req, res, params, url }) => {
    auth.requirePermission(req, "accounts.manage");
    const account = accountRow(params.id);
    const date = dateOf(url.searchParams.get("date"));
    if (!realDay(date)) throw new HttpError(400, "Tarih için geçerli bir tarih seçin.");
    // Düzelt'te kutusu işaretlenen ödeme (payment, amount): kaydedince yazılacak gider, borcumuz olarak kalacak alınmış para ve ödemenin sonradan alınan parayla dönmüş kısmı — yazımla aynı ölçü (previewOf).
    // others: gideri de değişecek öbür işaretli ödemeler (S-258-136 = A); kutusu kaldırılan ödemede (box=clear) ve tutarı yazılmış yeni ödemede (amount) de. Değişen yoksa alan yok.
    const paymentId = text(url.searchParams.get("payment"));
    const othersOf = list => (list.length ? { others: list.map(item => ({ date: item.date, amount: item.amount / 100, from: item.from / 100, to: item.to / 100 })) } : {});
    if (paymentId) {
      if (!store.get("SELECT 1 AS found FROM account_entries WHERE id = ? AND account_id = ? AND kind = 'out' AND source = ''", paymentId, account.id)) throw new HttpError(404, "Hareket bulunamadı.");
      const amount = parseAmount(url.searchParams.get("amount"));
      if (!(amount > 0)) throw new HttpError(400, "Tutar sıfırdan büyük olmalı.", { field: "amount" });
      const on = url.searchParams.get("box") !== "clear";
      const { expense, received, returned, others } = expenses.previewOf(account.id, { id: paymentId, date, payMinor: Math.round(amount * 100), on });
      return ok(res, { date, ...(on ? { expense: expense / 100, received: received / 100, ...(returned ? { returned: returned / 100 } : {}) } : {}), ...othersOf(others) });
    }
    const { open, received } = expenses.openPayableAt(account.id, date);
    const amount = parseAmount(url.searchParams.get("amount"));
    ok(res, { date, open: open / 100, received: received / 100, ...(amount > 0 ? othersOf(expenses.previewOf(account.id, { id: "", date, payMinor: Math.round(amount * 100), on: true }).others) : {}) });
  });

  // Tek cari (statik adreslerden sonra kayıtlı: "liste.pdf", "export.xlsx" kimlik sanılmasın).
  router.get("/api/workspace/accounts/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "accounts.view");
    ok(res, viewOf(params.id, user));
  });

  // ---------- Google Sheets'ten toplu alım (Cari, Stok, Taksitler ortak) ----------
  // Sunucu Sheet'in sekmelerini hücre matrisi olarak okur; tarayıcı Excel'deki gibi sayfayı seçip kolonları eşler.
  router.post("/api/workspace/import/google-sheet", async ({ req, res }) => {
    const user = auth.requireUser(req);
    if (!["accounts.manage", "stock.manage", "plans.manage"].some(permission => canUser(user, permission))) throw new HttpError(403, "Toplu yükleme yönetici, uzman ve muhasebe yetkisidir.");
    const body = await readJson(req);
    const url = limited(body.url, 2000, "Bağlantı");
    if (!url) throw new HttpError(400, "Google Sheets bağlantısını yapıştırın.");
    try {
      const result = await readSheetMatrices(url, { fetchImpl: config.fetchImpl || fetch });
      audit(user, "import.sheet.read", "google-sheet", { tabs: result.sheets.length, rows: result.sheets.reduce((sum, sheet) => sum + sheet.matrix.length, 0) });
      ok(res, result);
    } catch (error) {
      throw new HttpError(400, error.message || "Google Sheets okunamadı.");
    }
  });

  // ---------- Excel'den toplu alım ----------
  // Tarayıcı dosyayı okur (hof-excel-worker.js); başlıklar rollerle eşlenir. 2.0.18: açık tablodan alım (caseKeys ile
  // kayda bağlama) kullanıcı kararıyla kalktı; gelen caseKeys yok sayılır.
  // Taksit sorulmaz. Aynı cari (tablodaki kayıt, Cari No ya da ad + telefon) varsa "atla" ya da "güncelle".
  router.post("/api/workspace/accounts/import/preview", async ({ req, res }) => {
    auth.requirePermission(req, "accounts.manage");
    const body = await readJson(req, { limit: 40_000_000 });
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = findHeaderRow(matrix, { mapper: mapAccountHeaders });
    if (headerAt < 0) throw new HttpError(400, "Sayfada başlık satırı bulunamadı.");
    const headers = matrix[headerAt].map(sanitizeCell);
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    // Eşleme: başlıktan, başlık tanınmadıysa değerlerden; kullanıcı eşlemeyi gönderirse (roles) yalnız kapı yeniden hesaplanır.
    const roles = body.roles && typeof body.roles === "object" ? body.roles : inferRolesByValues(headers, rows, mapAccountHeaders(headers), "account");
    const typeMap = typeMapOf(body.typeMap);
    ok(res, { headerAt, headers, roles, rows: matrix.length - headerAt - 1, gate: validateRows(headers, rows, roles, "account", { headerAt, typeMap }), types: typeValues(rows, roles) });
  });
  // v2.0.22: Tür kolonundaki farklı değerler (en çok 60) ve programın okuması — Kolonları Eşle ekranında değer başına tür
  // seçilir; "Müşteri/Tedarikçi" gibi iki türü birden yazan ya da tanınmayan değer sessizce bir türe atanmaz.
  // Değer: bir tür ya da "default" (kullanıcı tanınan değer için "Varsayılan Tür" seçti). Kalıtımsız nesne: "__proto__"
  // gibi Excel değerleri sıradan anahtar olur.
  const typeMapOf = value => {
    const out = Object.create(null);
    if (!value || typeof value !== "object" || Array.isArray(value)) return out;
    for (const [key, type] of Object.entries(value).slice(0, 500)) if (isAccountType(type) || type === TYPE_DEFAULT) out[accountTypeKey(key)] = type;
    return out;
  };
  function typeValues(rows, roles) {
    const index = Number(Object.entries(roles || {}).find(([, role]) => role === "type")?.[0] ?? -1);
    if (!(index >= 0)) return [];
    const byKey = new Map();
    for (const row of rows) {
      if (!Array.isArray(row)) continue;
      const value = sanitizeCell(row[index]);
      const key = accountTypeKey(value);
      if (!key) continue;
      const item = byKey.get(key) || { value: value.slice(0, 80), key, count: 0 };
      item.count += 1;
      byKey.set(key, item);
    }
    return [...byKey.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 60)
      .map(item => ({ ...item, ...classifyAccountType(item.value) }));
  }
  // S228 = A sırası (matchExisting, matchPerson, matchName): önce BUGÜNKÜ karşılaştırma (SQLite NOCASE, yalnız A–Z katlanır; bugün bağlanan satır
  // değişmez); o hiç cari bulamazsa Türkçe katlamalı (index verilmişse); o da tek değilse bugünkü gibi şüpheli.
  function matchExisting({ caseKey, caseSource, refNo, name, phone }, index = null) {
    if (caseKey) {
      const found = store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND case_key = ? AND case_source = ?", caseKey, caseSource);
      if (found) return found.id;
    }
    // Cari No tek başına kimlik sayılmaz (Excel'deki "S.N" satır numarasıdır, başka carinin numarasıyla çakışabilir):
    // aynı numara ancak ad da aynıysa aynı cari.
    if (refNo) {
      const found = store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND ref_no = ? AND name = ? COLLATE NOCASE", refNo, name);
      if (found) return found.id;
      const folded = foldedCandidates(index, name).filter(row => String(row.refNo ?? "") === refNo);
      if (folded.length === 1) return folded[0].id;
    }
    const phoneDigits = digits(phone);
    if (phoneDigits.length >= 7) {
      const found = store.all("SELECT id, phone FROM accounts WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE", name).filter(row => digits(row.phone) === phoneDigits);
      if (found.length === 1) return found[0].id;
      if (found.length) return "";
      const folded = foldedCandidates(index, name).filter(row => digits(row.phone) === phoneDigits);
      if (folded.length === 1) return folded[0].id;
    }
    return "";
  }
  // 2.5.0 S223 = A: içe aktarma başına BİR ad haritası (lib/names.mjs foldedNameIndex; ilk Türkçe sorguda silinmemiş carilerin kimliği + adı tek
  // okumayla). Yüklemede açılan / adı değişen cari add ile eklenir.
  function personIndex() {
    return foldedNameIndex(() => store.all("SELECT id, name FROM accounts WHERE deleted_at IS NULL"));
  }
  // 2.5.0 S231 (çek / senet içe aktarmasının hızı): adları önceden bilinen yükleme için personIndex'in eşdeğeri (lib/names.mjs foldedNameLookup) — silinmemiş
  // carilerin ADLARI tek metin olarak okunur, yalnız aranan adlarla aynı katlanan adların carileri (kimlik + ad) okunur; aranmamış ad ya da beklenmeyen
  // metin personIndex'e düşer.
  function personIndexFor(names) {
    return foldedNameLookup(
      names,
      () => store.get("SELECT COUNT(*) AS n, COALESCE(group_concat(name, char(31)), '') AS s FROM accounts WHERE deleted_at IS NULL"),
      hits => store.all("SELECT id, name FROM accounts WHERE deleted_at IS NULL AND name IN (SELECT value FROM json_each(?))", JSON.stringify(hits)),
      personIndex(),
    );
  }
  // Haritadaki adayların GÜNCEL satırları: silinmiş, geri alınmış iç işlemde açılmış ya da adı sonradan değişmiş cari düşer.
  function foldedCandidates(index, name) {
    const ids = index ? index.ids(name) : [];
    if (!ids.length) return [];
    const wanted = foldPersonName(name);
    return store
      .all("SELECT id, name, phone, group_id AS groupId, ref_no AS refNo FROM accounts WHERE deleted_at IS NULL AND id IN (SELECT value FROM json_each(?)) ORDER BY rowid", JSON.stringify(ids))
      .filter(row => foldPersonName(row.name) === wanted);
  }
  // Çek / senet içe aktarma (routes/cheques.mjs): keşideci / lehtar adıyla TEK cari (şüphede bağlanmaz); S228 = A sırasıyla.
  function matchName(name, index = null) {
    const found = store.all("SELECT id FROM accounts WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE LIMIT 2", name);
    if (found.length) return found.length === 1 ? found[0].id : "";
    const folded = foldedCandidates(index, name);
    return folded.length === 1 ? folded[0].id : "";
  }
  // 2.4.8 I1: kalıcı istek kimliği (lib/import-request.mjs; kapsam "account.import"): yanıt kaybolup yeniden "Carileri Oluştur"a basılınca Cari No'suz /
  // telefonsuz cariler ve açılış bakiyeleri (cari + yevmiye) ikinci kez yazılmaz, ilk yüklemenin raporu döner (replayed). Denetim ve kayıt yüklemenin işleminde.
  const imports = createImportRequests({ store, now: clock });
  router.post("/api/workspace/accounts/import", async ({ req, res }) => {
    const user = auth.requirePermission(req, "accounts.manage");
    const body = await readJson(req, { limit: 40_000_000 });
    const ticket = imports.ticket(req, body, user, IMPORT_SCOPES.accounts);
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = Math.max(0, Math.trunc(Number(body.headerAt) || 0));
    const headers = (matrix[headerAt] || []).map(cell => String(cell ?? "").replace(/\s+/g, " ").trim());
    const roles = body.roles && typeof body.roles === "object" ? body.roles : {};
    const columnOf = role => {
      const found = Object.entries(roles).find(([, value]) => value === role);
      return found ? Number(found[0]) : -1;
    };
    const col = Object.fromEntries(["seq", "name", "phone", "email", "address", "city", "district", "taxNo", "taxOffice", "registered", "group", "subgroup", "balance", "type", "note"].map(role => [role, columnOf(role)]));
    const extraColumns = Object.entries(roles).filter(([, value]) => value === "extra").map(([index]) => Number(index)).filter(index => headers[index]);
    if (col.name < 0) throw new HttpError(400, "Ad Soyad / Unvan kolonunu seçin.");
    const mode = body.mode === "update" ? "update" : "skip";
    const openingSide = sideOf(body.openingSide);
    const defaultType = isAccountType(text(body.type)) ? text(body.type) : "customer";
    const typeMap = typeMapOf(body.typeMap);
    const defaults = { groupName: limited(body.groupName, 80, "Grup adı") };
    const source = currentSource();
    const cell = (row, index) => (index >= 0 ? sanitizeCell(row[index]) : "");
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    const report = { created: 0, updated: 0, skipped: [], groups: 0, balances: 0, renumbered: 0, taxInvalid: [], typeDefaulted: [], typeDefaultedTotal: 0, truncated: Math.max(0, matrix.length - headerAt - 1 - MAX_IMPORT) };
    // Tür: kullanıcının değer başına seçimi (typeMap) önce; yoksa tek türü açıkça yazan hücre; iki tür birden ya da tanınmayan
    // değer varsayılan türle açılır ve satır numarasıyla raporlanır (sessizce bir türe atanmaz).
    const typeOf = row => {
      const raw = cell(row, col.type);
      if (!raw) return { type: defaultType, warn: null };
      const mapped = typeMap[accountTypeKey(raw)];
      if (isAccountType(mapped)) return { type: mapped, warn: null };
      if (mapped === TYPE_DEFAULT) return { type: defaultType, warn: null };
      const found = classifyAccountType(raw);
      if (found.state === "ok") return { type: found.type, warn: null };
      return { type: defaultType, warn: { value: raw.slice(0, 80), reason: found.state === "ambiguous" ? "İki tür birden" : "Tanınmadı", type: defaultType } };
    };
    // v2.0.15: vergi kimliği kolonu — geçerli VKN/TCKN karta yazılır; denetim hanesi tutmayan yazılmaz, satır numarasıyla raporlanır.
    const taxOf = (row, index) => {
      const raw = cell(row, col.taxNo).replace(/\s+/g, "").replace(/^TR/i, "");
      if (!raw) return { taxNo: "", partyKind: "" };
      const id = classifyTaxId(raw, { allowAnonymous: true });
      if (!id.ok) {
        if (report.taxInvalid.length < 500) report.taxInvalid.push({ row: headerAt + index + 2, value: raw.slice(0, 20) });
        return { taxNo: "", partyKind: "" };
      }
      return { taxNo: id.value, partyKind: id.kind === "vkn" ? "company" : "person" };
    };
    let skippedTotal = 0;
    // Atlanan satırların hepsi listelenmez (100 bin satırda yanıt şişmesin); sayı ve nedenler tam gelir.
    const skip = (index, reason) => {
      skippedTotal += 1;
      if (report.skipped.length < 500) report.skipped.push({ row: headerAt + index + 2, reason });
      report.skippedTotal = skippedTotal;
    };
    // S231 = A: yükleme başına grup bulucusu (routes/plans.mjs groupFinder) — grup / alt grup NOCASE bulunamazsa Türkçe harf katlamalı tek grup.
    const folded = plans()?.groupFinder ? plans().groupFinder() : null;
    const ensure = (name, parentId = null) => (name && plans()?.resolveGroups ? plans().resolveGroups(parentId ? { groupId: parentId, subgroupName: name } : { groupName: name }, user, folded)[parentId ? "subgroupId" : "groupId"] : null);
    const before = store.get("SELECT COUNT(*) AS n FROM plan_groups").n;
    const replayed = store.tx(() => {
      const prior = imports.replay(ticket);
      if (prior) return prior;
      let autoRef = Number(nextRef()) - 1;
      const people = personIndex();
      rows.forEach((row, index) => {
        if (!Array.isArray(row) || !row.some(value => sanitizeCell(value))) return;
        const name = cell(row, col.name).slice(0, 160);
        if (!name) return skip(index, "Ad boş");
        const fields = [];
        for (const column of extraColumns) {
          const value = cell(row, column);
          if (value) fields.push({ label: headers[column].slice(0, 80), value: value.slice(0, 1000) });
        }
        const typed = typeOf(row);
        const person = {
          name,
          refNo: cell(row, col.seq).slice(0, 30),
          type: typed.type,
          phone: cell(row, col.phone).slice(0, 60),
          email: cell(row, col.email).slice(0, 160),
          address: cell(row, col.address).slice(0, 500),
          note: cell(row, col.note).slice(0, 2000),
          registeredOn: parseDay(cell(row, col.registered)) || today(),
          groupName: (cell(row, col.group) || defaults.groupName).slice(0, 80),
          subgroupName: cell(row, col.subgroup).slice(0, 80),
          fields: fieldsInput(fields),
          caseKey: "",
          caseSource: "",
          caseTitle: "",
        };
        const tax = { ...taxOf(row, index), taxOffice: cell(row, col.taxOffice).slice(0, 120), city: cell(row, col.city).slice(0, 80), district: cell(row, col.district).slice(0, 80) };
        const matched = matchExisting(person, people);
        if (matched && mode === "skip") return skip(index, "Bu cari zaten var");
        const groupId = person.groupName ? ensure(person.groupName) : null;
        const subgroupId = groupId && person.subgroupName ? ensure(person.subgroupName, groupId) : null;
        if (matched) {
          // Güncelle: dolu gelen alanlar yazılır, boş gelenler eskisi kalır; ek alanlar birleşir. Bakiye tekrar yazılmaz.
          const previous = accountRow(matched);
          const merged = [...previous.fields];
          for (const field of person.fields) {
            const at = merged.findIndex(item => item.label.toLocaleLowerCase("tr-TR") === field.label.toLocaleLowerCase("tr-TR"));
            if (at >= 0) merged[at] = field;
            else merged.push(field);
          }
          store.run(
            "UPDATE accounts SET name = ?, phone = ?, email = ?, address = ?, note = ?, registered_on = ?, group_id = ?, subgroup_id = ?, fields_json = ?, case_key = ?, case_source = ?, case_title = ?, updated_by = ?, updated_at = ? WHERE id = ?",
            person.name, person.phone || previous.phone, person.email || previous.email, person.address || previous.address, person.note || previous.note, cell(row, col.registered) ? person.registeredOn : previous.registeredOn,
            groupId || previous.groupId, subgroupId || previous.subgroupId, JSON.stringify(fieldsInput(merged)), person.caseKey || previous.caseKey, person.caseKey ? person.caseSource : previous.caseSource, person.caseKey ? person.caseTitle : previous.caseTitle, user.id, now(), matched,
          );
          people.add(matched, person.name);
          plans()?.followAccount?.(matched, { name: previous.name, phone: previous.phone }, { name: person.name, phone: person.phone || previous.phone });
          // Vergi bilgisi: dolu gelen yazılır, boş gelen eskisi kalır.
          const keep = (value, old) => value || old || "";
          writeTax(matched, { ...previous, taxNo: keep(tax.taxNo, previous.taxNo), partyKind: tax.taxNo ? tax.partyKind : previous.partyKind, taxOffice: keep(tax.taxOffice, previous.taxOffice), city: keep(tax.city, previous.city), district: keep(tax.district, previous.district) });
          report.updated += 1;
          return;
        }
        // Numara: Excel'deki boş değilse ve başka caride yoksa o; değilse sıradaki boş numara (tablo taranmadan).
        let wanted = person.refNo && freeRef(person.refNo) ? person.refNo : "";
        if (!wanted) {
          if (person.refNo) report.renumbered += 1;
          do wanted = String((autoRef += 1));
          while (!freeRef(wanted));
        }
        const id = insertAccount(user, { ...person, ...tax, refNo: wanted, groupId, subgroupId });
        people.add(id, person.name);
        if (typed.warn) {
          report.typeDefaultedTotal += 1;
          if (report.typeDefaulted.length < 500) report.typeDefaulted.push({ row: headerAt + index + 2, ...typed.warn });
        }
        const opening = parseAmount(cell(row, col.balance));
        // 31e N1: eşik kuruşa yuvarlanmış tutarla (0,005 → 0,01 yazılır, 0,004 yazılmaz) — öbür içe alma yollarıyla aynı.
        if (Number.isFinite(opening) && roundMoney(Math.abs(opening)) > 0) {
          addEntry(user, id, { kind: openingKind(opening, person.type, openingSide), amount: roundMoney(Math.abs(opening)), date: person.registeredOn, note: OPENING_NOTE, opening: true });
          report.balances += 1;
        }
        report.created += 1;
      });
      report.groups = store.get("SELECT COUNT(*) AS n FROM plan_groups").n - before;
      audit(user, "account.imported", "import", { created: report.created, updated: report.updated, skipped: report.skipped.length, groups: report.groups, file: limited(body.fileName, 200, "Dosya adı") });
      imports.remember(ticket, report);
      return null;
    });
    if (replayed) return ok(res, replayed);
    changed(user, {});
    changed(user, { kind: "plans", groups: true });
    ok(res, report);
  });

  // ---------- Toplu taksitlendirme ----------
  // Seçilen carilere tek seferde taksit kartı: tutar herkese aynı ya da kartın bir ek alanından (ör. "SERVİS ÜCRETİ").
  router.post("/api/workspace/accounts/bulk-plan", async ({ req, res }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const body = await readJson(req, { limit: 5_000_000 });
    // Seçim: kimlik listesi ya da "süzgeçteki hepsi" (all: true + liste süzgeçleri; 200 bin cari için kimlik taşınmaz).
    const fromFilter = body.all === true ? list(user, { q: text(body.q).slice(0, 120), group: text(body.group), subgroup: text(body.subgroup), type: isAccountType(text(body.type)) ? text(body.type) : "", status: ["active", "passive", "all"].includes(text(body.status)) ? text(body.status) : "active", balance: text(body.balance) || "all", plan: ["none", "has"].includes(text(body.plan)) ? text(body.plan) : "" }).accounts.map(item => item.id) : [];
    // Ön izleme (v2.0.11): hiçbir şey yazılmadan kaç kart açılacağı, toplam ve atlanacaklar (nedeniyle) döner.
    const dryRun = body.dryRun === true;
    // "Hepsini seç, sonra birkaçını çıkar": except — süzgeçteki hepsinden işareti kaldırılanlar.
    const except = new Set(body.all === true && Array.isArray(body.except) ? body.except.map(value => String(value || "")) : []);
    const ids = [...new Set((body.all === true ? fromFilter : Array.isArray(body.ids) ? body.ids : []).map(value => String(value || "").slice(0, 120)).filter(Boolean))].filter(id => !except.has(id));
    if (!ids.length) throw new HttpError(400, "Taksitlendirilecek carileri seçin.");
    if (ids.length > MAX_IMPORT) throw new HttpError(400, `Tek seferde en çok ${MAX_IMPORT} cari seçilebilir.`);
    const byField = body.amountMode === "field";
    // v2.0.13: "Carinin mevcut borcu" — her carinin taksitlendirilmemiş borcu kendi kartına bölünür; ikinci kez borç yazılmaz
    // (veresiye müşterilerin birikmiş borcunu toplu taksitlendirme).
    const byBalance = body.amountMode === "balance";
    const field = limited(body.field, 80, "Alan");
    if (byField && !field) throw new HttpError(400, "Tutarın okunacağı alanı seçin.");
    const fixed = byField || byBalance ? 0 : amountOf(body.total, "Tutar");
    if (!byField && !byBalance && !(fixed > 0)) throw new HttpError(400, "Herkese uygulanacak toplam tutarı yazın.");
    // Taksit sayısı, ilk vade ve aralık, tek kart açılırken kullanılan doğrulamadan geçer.
    const distribution = { count: Math.trunc(Number(body.count)), firstDue: text(body.firstDue), everyMonths: Math.trunc(Number(body.everyMonths) || 1) };
    plans().validDistribution({ ...distribution }, 1);
    const skipExisting = body.skipExisting !== false;
    const planName = limited(body.name, 160, "Kart adı");
    const note = limited(body.note, 1000, "Bilgi notu");
    const report = { created: 0, skipped: [], total: 0, dryRun, names: [] };
    // Hız (ders 47): taksitlendirilebilecek borcun kuyruğu cari başına kurulmaz, bütün carilerinki işlemden önce bir kez okunur (kart yalnız kendi carisinin kuyruğunu değiştirir).
    const queues = byBalance ? invoiceModule()?.allObligations?.() || null : null;
    store.tx(() => {
      const active = new Set(store.all("SELECT DISTINCT account_id AS id FROM plans WHERE deleted_at IS NULL AND status = 'active' AND account_id <> ''").map(row => row.id));
      let refNo = Number(plans().nextRef()) - 1;
      for (const id of ids) {
        const found = store.get(`${ACCOUNT_SQL} WHERE a.id = ? AND a.deleted_at IS NULL`, id);
        if (!found) {
          report.skipped.push({ name: id, reason: "Cari bulunamadı" });
          continue;
        }
        const account = withFields(found);
        if (skipExisting && !byBalance && active.has(account.id)) {
          report.skipped.push({ name: account.name, reason: "Açık taksit kartı var" });
          continue;
        }
        let total = fixed;
        if (byField) {
          const value = account.fields.find(item => item.label.toLocaleLowerCase("tr-TR") === field.toLocaleLowerCase("tr-TR"))?.value;
          total = roundMoney(parseAmount(value));
          if (!Number.isFinite(total) || total <= 0) {
            report.skipped.push({ name: account.name, reason: `“${field}” alanında tutar yok` });
            continue;
          }
        }
        if (byBalance) {
          total = plans().uncoveredDebt(account.id, user, "", queues?.get(account.id));
          if (!(total > 0)) {
            report.skipped.push({ name: account.name, reason: "Taksitlendirilecek borcu yok" });
            continue;
          }
        }
        if (!dryRun) plans().createForAccount(user, account, { total, ...distribution, name: planName ? `${account.name} · ${planName}` : "", note, refNo: String((refNo += 1)), coversBalance: byBalance });
        report.created += 1;
        report.total = roundMoney(report.total + total);
        if (report.names.length < 8) report.names.push(account.name);
      }
      if (!dryRun) audit(user, "account.bulk-plan", "bulk", { created: report.created, skipped: report.skipped.length, total: report.total, count: distribution.count, firstDue: distribution.firstDue, field: byField ? field : "", balance: byBalance });
    });
    if (!dryRun && byBalance) {
      try {
        plans().nameCoverDebts();
      } catch {
        // Kartlar açıldı; borçları programın sonraki açılışında yazılır.
      }
    }
    if (!dryRun) {
      changed(user, {});
      changed(user, { kind: "plans" });
    }
    ok(res, report);
  });

  // ---------- Tablodaki kayıt ----------
  // Kişinin kartı (ortadaki tablo): kayda bağlı cari varsa özeti ve bakiyesi.
  // 2.0.18: kayıttan cari açan uç (POST cases/:key/account) kullanıcı kararıyla kaldırıldı; cari yalnız + Yeni Cari
  // ya da Excel'den açılır, kayda bağ cari formundaki "Tablodaki Kayıt" alanıyla kurulur.
  router.get("/api/workspace/cases/:key/account", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "accounts.view");
    const key = limited(params.key, 200, "Kayıt");
    const found = store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND case_key = ? AND case_source = ? ORDER BY created_at LIMIT 1", key, currentSource());
    if (!found) return ok(res, { account: null, canManage: canUser(user, "accounts.manage") });
    const account = viewOf(found.id, user);
    ok(res, { account: { id: account.id, name: account.name, refNo: account.refNo, type: account.type, totals: account.totals, side: account.side, planCount: account.plans.length }, canManage: account.canManage });
  });

  // ---------- Diğer modüller için ----------
  // Taksit kartı açılırken cari: tablodaki aynı kayda bağlı cari varsa o, yoksa kartın bilgileriyle yeni cari.
  // outcome (isteğe bağlı): { created, linked } — aktarma geri alınırken yalnız kendi açtığı/bağladığı cariye dokunur.
  // index (isteğe bağlı; S223 = A): içe aktarmanın ad haritası (personIndex) — verilirse Türkçe katlamalı eşleşme, açılan cari haritaya eklenir.
  function createFromPlan(user, person, outcome = null, index = null) {
    const source = person.caseSource || currentSource();
    const found = planPerson(person, index);
    if (found.id) {
      if (found.link) {
        store.run("UPDATE accounts SET case_key = ?, case_source = ?, case_title = ?, updated_by = ?, updated_at = ? WHERE id = ? AND case_key = ''", person.caseKey, source, person.caseTitle || person.name, user.id, now(), found.id);
        if (outcome) outcome.linked = true;
      }
      return found.id;
    }
    const id = insertAccount(user, { name: person.name, phone: person.phone, note: person.note, registeredOn: person.registeredOn, groupId: person.groupId, subgroupId: person.subgroupId, caseKey: person.caseKey, caseSource: person.caseKey ? source : "", caseTitle: person.caseTitle, type: "customer", fields: [] });
    audit(user, "account.created", id, { name: person.name, from: "plan" });
    index?.add(id, person.name);
    if (outcome) outcome.created = true;
    return id;
  }
  // Taksit Excel'inden gelen kişi için kesin eşleşme: aynı ad + aynı telefon (7+ hane) ya da telefonsuz aynı ad + aynı grup
  // ve bu eşleşme tek olmalı. Şüpheli durumda yeni cari açılır (başka kişinin hesabına yazılmaz).
  // S223 = A / S228 = A: bugünkü (NOCASE) karşılaştırma hiç kesin eşleşme bulamazsa (index verilmişse) Türkçe katlamalı aynı ad; o da tek değilse şüpheli.
  function matchPerson(person, index = null) {
    const candidates = store.all("SELECT id, phone, group_id AS groupId FROM accounts WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE", person.name);
    const hits = candidates.filter(row => samePerson(person, row));
    if (hits.length || !index) return hits.length === 1 ? hits[0].id : "";
    const folded = foldedCandidates(index, person.name).filter(row => samePerson(person, row));
    return folded.length === 1 ? folded[0].id : "";
  }
  // Kişi eşleştirme kuralının TEK yeri (matchPerson, planPerson, planDuplicate; aynı ad varsayılır): kişinin telefonu 7+ haneyse aynı telefon;
  // değilse telefonsuz + aynı grup.
  const phoneKey = value => (digits(value).length >= 7 ? digits(value) : "");
  function samePerson(person, row) {
    const phone = phoneKey(person.phone);
    return phone ? digits(row.phone) === phone : !digits(row.phone) && (row.groupId || "") === (person.groupId || "");
  }
  // Taksit kartı açılırken kişinin carisi (YAZMADAN; createFromPlan da bunu kullanır): tablodaki kayıt bağı (case_key), yoksa matchPerson.
  // v2.0.7: aynı ad + aynı telefon (ya da telefonsuz, aynı grupta tek aynı ad) kesin eşleşirse o cari; boşa cari açılmaz.
  // v2.0.8: kart bir kayda bağlıysa, başka bir kayda bağlı cari kullanılmaz (aynı adlı iki kişinin hesabı karışmaz).
  // { id: "" } → yeni cari açılır; link → bulunan cari kayda bağlanır.
  function planPerson(person, index = null) {
    const source = person.caseSource || currentSource();
    if (person.caseKey) {
      const found = store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND case_key = ? AND case_source = ?", person.caseKey, source);
      if (found) return { id: found.id, link: false };
    }
    const matched = matchPerson({ name: person.name, phone: person.phone, groupId: person.groupId || "" }, index);
    const owner = matched ? store.get("SELECT case_key AS caseKey, case_source AS caseSource FROM accounts WHERE id = ?", matched) : null;
    const foreign = Boolean(person.caseKey && owner?.caseKey && (owner.caseKey !== person.caseKey || owner.caseSource !== source));
    if (matched && !foreign) return { id: matched, link: Boolean(person.caseKey && !owner?.caseKey) };
    return { id: "", link: false };
  }
  // 2.5.0 Ç7b P7 (S219 = A): Excel taksit satırının kişisi, aynı adlı (aynı gruptaki) açık kartlardan birinin sahibi mi? Kişi, kartın bağlanacağı
  // cariyi bulan kuralla (planPerson) belirlenir. cards: [{ accountId, phone }] — carili kartta carinin telefonu, carisiz kartta kartın telefonu.
  // "same": kişinin kendi kartı var (atlanır); "unknown": kişi kesin seçilemiyor (atlanır; çift kart / borç açılmaz); "": kartlar başka kişilerin (kart açılır).
  function planDuplicate(person, cards, index = null) {
    if (!cards.length) return "";
    const own = planPerson(person, index).id;
    const phone = phoneKey(person.phone);
    let unknown = false;
    for (const card of cards) {
      const other = phoneKey(card.phone);
      let relation = "unknown";
      if (card.accountId && own) relation = card.accountId === own ? "same" : "other";
      else if (phone && other) relation = other !== phone ? "other" : card.accountId ? "unknown" : "same";
      if (relation === "same") return "same";
      if (relation === "unknown") unknown = true;
    }
    return unknown ? "unknown" : "";
  }
  // Mizan (v2.0.7): tüm carilerin defter satırları tek geçişte. Her carinin satırları Cari kartındaki defterle aynı
  // kuraldan (accountLedger) gelir; mizan bakiyesi = Cari listesindeki bakiye.
  // invoiced (v2.0.22, bağımsız gözden geçirme bulgusu): fatura ödeme durumu yalnız faturası olan carilerin defterini ister;
  // 20.000 carili kurulumda hepsinin defterini kurmak her yazmadan sonraki ilk listeyi 0,6 sn'ye çıkarıyordu.
  // dated (2.4.5 madde 6): yalnız Vade Tarihi ya da Beklenen Ödeme Tarihi girilmiş elle borç / alacak satırı olan cariler (takvim, zil, Vade Takip).
  const DATED_SQL = "SELECT DISTINCT account_id FROM account_entries WHERE source = '' AND kind IN ('debt', 'credit') AND (due_date <> '' OR expected_date <> '')";
  // İkisi birlikte (2.4.5 G8, routes/invoices.mjs allSettled): iki kümenin birleşimi tek geçişte; dated = vadeli satırı olan carilerin kümesi.
  // 2.5.0 AH (routes/invoices.mjs repairScreen): ids — yalnız bu carilerin defteri (açılış onarımı carileri parça parça okur: 1.000.000 satırda bütün
  // carilerin defteri birden belleğe alınınca yığın aşılıyordu); plans — kart haritası (ledgerPlansByAccount) bir kez kurulup parçalara verilir. Satırlar,
  // sıraları ve kural aynı (ids kümesi içindeki her carinin defteri, kümesiz çağrıdaki defteriyle birebir).
  // numbered (2.5.1 Mİ, S-Mİ1-1 = A): GÖSTERİM yolları (Rapor Merkezi'nin Tüm Cari Hareketleri) satır metnindeki taksit numarasını görünen numarayla ister; varsayılan
  // (false) satırlar saklanan sırayla AYNEN — fatura kapamasının / kuyruğun toplu girdisi (routes/invoices.mjs) bayt bayt aynı.
  function allLedgers({ invoiced = false, dated = false, ids = null, plans: planMapIn = null, numbered = false } = {}) {
    const list = Array.isArray(ids) ? JSON.stringify(ids.map(String)) : "";
    const scope = list ? "SELECT value FROM json_each(?)" : [invoiced ? "SELECT DISTINCT account_id FROM invoices" : "", dated ? DATED_SQL : ""].filter(Boolean).join(" UNION ");
    const args = list ? [list] : [];
    const only = scope ? ` AND a.id IN (${scope})` : "";
    const rows = store.all(`${ACCOUNT_SQL} WHERE a.deleted_at IS NULL${only} ORDER BY a.name COLLATE NOCASE`, ...args).map(({ fieldsJson, ...row }) => row);
    const entries = entriesByAccount(scope, args);
    const planMap = planMapIn || (plans()?.ledgerPlansByAccount ? plans().ledgerPlansByAccount() : new Map());
    const lines = ledgerLinesOf(rows, entries, planMap);
    if (numbered) {
      const numbers = planItemNumbers(store);
      for (const [id, list] of lines) lines.set(id, shownLines(list, numbers));
    }
    return { accounts: rows, lines, ...(dated ? { dated: new Set(store.all(DATED_SQL).map(row => row.account_id)) } : {}) };
  }
  // Kasa (v2.1.0, K5): cari tahsilat ve ödemeleri Kasa'ya tek kaynaktan (lib/bank/money-lines.mjs, kaynak 3) düşer; silinen carinin
  // hareketi orada da düşer.
  // Stok hareketi cariye yazılınca (routes/stock.mjs): borç/alacak satırı stok hareketine bağlı açılır, düzeltilir, silinir.
  const stockEntry = {
    upsert(user, move, { accountId, kind, amount, date, note, createdAt = "", entryId = "" }) {
      // Açık hesaba yazılan stok hareketinin cari borcu/alacağı para satırı değildir (Kasa'yı değiştirmez).
      const existing = store.get("SELECT id FROM account_entries WHERE source = 'stock' AND source_id = ?", move);
      let id = existing?.id;
      if (existing) store.run("UPDATE account_entries SET account_id = ?, kind = ?, amount = ?, date = ?, note = ?, updated_by = ?, updated_at = ? WHERE id = ?", accountId, kind, amount, date, note, user.id, now(), existing.id);
      else id = addEntry(user, accountId, { kind, amount, date, note, source: "stock", sourceId: move, createdAt, id: entryId }).id;
      // Yazılan satırın kendisi denetlenir (gözden geçirme D10).
      bank.assertWrittenNonMoney("account_entries", id);
    },
    remove(move) {
      const existing = store.get("SELECT account_id AS accountId FROM account_entries WHERE source = 'stock' AND source_id = ?", move);
      store.run("DELETE FROM account_entries WHERE source = 'stock' AND source_id = ?", move);
      return existing?.accountId || "";
    },
  };
  // v2.0.15: e-Belge kimliği. Mükellef sorgusundan (entegratör) gelen e-Fatura kullanıcılığı ve posta kutusu etiketi; gelen
  // e-Faturanın satıcısı için cari: önce VKN/TCKN ile aranır (kişi bir kez girilir), yoksa vergi bilgileriyle açılır.
  // 2.4.4 (31f U1): "Nihai Tüketici" carisinin kimliği (taxIdentity.retailAccount).
  const RETAIL_ACCOUNT_KEY = "invoice.retailAccountId";
  const taxIdentity = {
    findByTaxNo: taxNo => (taxNo ? store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND tax_no = ? ORDER BY created_at LIMIT 1", String(taxNo).replace(/\s+/g, ""))?.id || "" : ""),
    setEInvoice(user, accountId, { registered, alias = "", aliases = null, title = "" }) {
      const row = accountRow(accountId);
      // 2.4.3 (uzman UX5): mükellefin birden çok posta kutusu varken (alias boş gelir) kullanıcının daha önce Mükellef Sorgula ile SEÇTİĞİ etiket
      // silinmez; liste verilmişse etiket listede olmalıdır (başka mükellefin etiketi kalmaz). Önceden işaret geri konurken etiket boşalıyordu.
      const keep = registered && !alias && row.eAlias && (!Array.isArray(aliases) || aliases.includes(row.eAlias)) ? row.eAlias : "";
      store.run("UPDATE accounts SET e_invoice = ?, e_alias = ?, updated_by = ?, updated_at = ? WHERE id = ?", registered ? 1 : 0, registered ? String(alias || keep).slice(0, 160) : "", user.id, now(), row.id);
      audit(user, "account.einvoice.checked", row.id, { registered, alias, title });
      touched(user, row);
      return accountRow(row.id);
    },
    createForParty(user, party, type = "supplier") {
      const existing = taxIdentity.findByTaxNo(party.taxNo);
      if (existing) return existing;
      const input = accountInput({ name: party.name || party.taxNo, type, phone: party.phone, email: party.email, address: party.address, taxNo: party.taxNo, taxOffice: party.taxOffice, partyKind: party.partyKind, firstName: party.firstName, familyName: party.familyName, city: party.city, district: party.district, postalCode: party.postalCode, country: party.country, website: party.website, mersisNo: party.mersisNo, tradeRegistry: party.tradeRegistry }, user);
      const id = insertAccount(user, input);
      audit(user, "account.created", id, { name: input.name, type, from: "einvoice" });
      return id;
    },
    // 2.4.4 (31f U1, YÜKSEK; 2.4.3'te de): faturadaki "Nihai Tüketici" hızlı seçeneğinin carisi. Önceden 11111111111'li EN ESKİ cari seçiliyordu;
    // adı belli bir kişiye (ör. "Ayşe Şahin") bu numara yazılmışsa anonim perakende satışlar onun carisine borç yazılıyordu. Şimdi program kendi
    // carisini ayar anahtarında kimliğiyle tanır (Banka Ayarları'ndaki Varsayılan Tahsilat Hesabı kalıbı; ayar şirketin veri dosyasında, yedekle
    // birlikte gider). Kural (sırayla):
    //   1. İşaretli cari geçerliyse o: silinmemiş, VKN/TCKN'si hâlâ 11111111111 ve adı "Nihai Tüketici" (harf büyüklüğü/boşluk gözetilmez). Pasif cari
    //      geçerlidir (pasif cari faturayı engellemez). Adı ya da kimliği değiştirilmiş cari artık bu rolde değildir.
    //   2. Değilse (ilk kullanım, eski sürüm verisi, silinmiş/yeniden adlandırılmış cari): silinmemiş, 11111111111'li ve adı "Nihai Tüketici" olan
    //      carilerin EN ESKİSİ (açılış zamanı, eşitse yazım sırası) benimsenir ve işaretlenir.
    //   3. O da yoksa yeni "Nihai Tüketici" carisi açılır ve işaretlenir. Adı belli bir cari hiçbir adımda seçilmez.
    // Tek işlem içinde (eşzamanlı iki istek iki cari açmaz). Tutar sınırı (ANONYMOUS_LIMIT) ve e-Arşiv kuralları belge denetiminde, değişmez.
    retailAccount(user, { city = "", district = "" } = {}) {
      return store.tx(() => {
        const usable = id => {
          const row = id ? store.get("SELECT id, name, tax_no AS taxNo FROM accounts WHERE id = ? AND deleted_at IS NULL", id) : null;
          return row && row.taxNo === ANONYMOUS_TCKN && isRetailName(row.name) ? row.id : "";
        };
        const previous = store.setting(RETAIL_ACCOUNT_KEY, "") || "";
        const marked = usable(previous);
        if (marked) return { id: marked, created: false, adopted: false };
        const adopted = store.all("SELECT id, name FROM accounts WHERE deleted_at IS NULL AND tax_no = ? ORDER BY created_at, rowid", ANONYMOUS_TCKN).find(row => isRetailName(row.name))?.id || "";
        let id = adopted;
        if (!id) {
          const input = accountInput({ name: RETAIL_NAME, type: "customer", taxNo: ANONYMOUS_TCKN, partyKind: "person", firstName: "Nihai", familyName: "Tüketici", city, district, country: "Türkiye" }, user);
          id = insertAccount(user, input);
          audit(user, "account.created", id, { name: input.name, type: "customer", from: "retail" });
        }
        store.setSetting(RETAIL_ACCOUNT_KEY, id, user.id);
        audit(user, "account.retail.marked", id, { adopted: Boolean(adopted), previous });
        return { id, created: !adopted, adopted: Boolean(adopted) };
      });
    },
  };
  // 2.3.0 İz 1 (plan §3.11b/3 "Değersiz Alacak Yaz … cari bakiyesi o tutar kadar kapanır"): şüpheli alacağın değersiz yazılması cari kartına
  // ALACAK satırı yazar (source 'doubtful', source_id = şüpheli alacak kaydı; para satırı değil, olay yok). Yevmiyesi B 129/659 / A 128
  // (lib/doubtful-gl.mjs). Satır cari kartından düzeltilmez/silinmez (requireEntryRight); kaydın kendi silmesi (reinsert ile geri yükleme).
  const doubtfulEntry = {
    // vatMinor / vatDetail (2.5.5, S-MMI-5): satırın KDV payı (kuruş) ve fatura dökümü (JSON); debtDetail (2.5.8): düştüğü borçlar (JSON). Yazıldıktan sonra değişmezler.
    add(user, accountId, { amount, date, note, recordId, vatMinor = 0, vatDetail = "", debtDetail = "" }) {
      const id = addEntry(user, accountId, { kind: "credit", amount: amountOf(amount), date, note: limited(note, 300, "Açıklama"), source: "doubtful", sourceId: recordId }).id;
      if (vatMinor > 0 || debtDetail) store.run("UPDATE account_entries SET vat_minor = ?, vat_detail = ?, debt_detail = ? WHERE id = ?", vatMinor, vatDetail, debtDetail, id);
      bank.assertWrittenNonMoney("account_entries", id);
      return { id };
    },
    remove(entryId) {
      return store.run("DELETE FROM account_entries WHERE id = ? AND source = 'doubtful'", entryId).changes;
    },
    // Silinenler'den geri yükleme: aynı kimlik, tarih ve tutarla (Değersiz Alacak satırı).
    reinsert(user, row) {
      store.run(
        "INSERT INTO account_entries (id, account_id, kind, amount, date, note, receipt_no, source, source_id, method, invoice_id, fin_ref, event_id, created_by, created_at, vat_minor, vat_detail, debt_detail) VALUES (?, ?, 'credit', ?, ?, ?, NULL, 'doubtful', ?, 'cash', '', '', '', ?, ?, ?, ?, ?)",
        row.id, row.account_id, amountOf(row.amount), row.date, String(row.note || ""), row.source_id, row.created_by || user.id, row.created_at || now(), row.vat_minor || 0, row.vat_detail || "", row.debt_detail || "",
      );
      bank.assertWrittenNonMoney("account_entries", row.id);
      return { id: row.id };
    },
  };
  // v2.0.15: faturadan doğan cari satırları (borç/alacak + varsa peşin tahsilat/ödeme). source = 'invoice', source_id = fatura.
  // Kasa'ya etkisi fatura modülünün kendi kaynağından gelir (routes/invoices.mjs cashSource); cari kartından düzeltilemez.
  const invoiceEntry = {
    add(user, accountId, { kind, amount, date, note, invoiceId, method = "cash", eventId = "", finRef = "", pos = null, first = null }) {
      return addEntry(user, accountId, { kind, amount, date, note, source: "invoice", sourceId: invoiceId, method, eventId, finRef, pos, ...(first ? { createdAt: first.at, createdBy: first.by } : {}) });
    },
    removeFor(invoiceId) {
      return store.run("DELETE FROM account_entries WHERE source = 'invoice' AND source_id = ?", invoiceId).changes;
    },
  };
  // 2.2.0 (plan §7 "POST /bank/pos/sales/:id/refund · void"): Banka → POS İşlemleri'nden cari satırı. refund: cari "POS İadesi" (cari kartındaki
  // ile aynı satır, aynı yetki: ödeme girişi + bankadan çıkış); remove: POS İşlemleri → İptal Et (void; satır Silinenler'e gider).
  const posEntry = {
    refund(user, accountId, { amount, date, note = "", posId = "", refundOf = "", requestId = "" }) {
      requireKindRight(user, "out");
      if (!canUser(user, "bank.move")) throw new HttpError(403, 'POS İadesi için "Banka Hareketi Girme ve Bankadan Çıkış" yetkisi gerekir.', { code: "bank-permission", permission: "bank.move" });
      const account = accountRow(accountId);
      const input = { kind: "out", amount, date, note: limited(note, 300, "Açıklama"), method: "card", invoiceId: "" };
      period?.assertOpen(date, "Cari hareketi");
      const finRef = refOf(input, { posId, posRefundOf: refundOf, posRefund: true });
      const created = bank.post({
        user, module: "account", op: "create", requestId, scope: "account.entry.create", body: { accountId: account.id, amount, date, posId, refundOf },
        write: () => {
          const entry = addEntry(user, account.id, { ...input, finRef, pos: { installments: 1, authCode: "", cardLast4: "", refundOf, sourceless: false } });
          audit(user, "account.entry.out", entry.id, { accountId: account.id, accountName: account.name, ...input, finRef, posRefundOf: refundOf });
          return entry;
        },
      });
      touched(user, account);
      changed(user, { kind: "cash" });
      return created;
    },
    remove(user, entryId) {
      const head = store.get("SELECT account_id AS accountId FROM account_entries WHERE id = ?", text(entryId));
      if (!head) throw new HttpError(404, "Hareket bulunamadı. Başka biri silmiş olabilir.");
      const account = accountRow(head.accountId);
      const previous = entryOf(account.id, entryId);
      requireEntryRight(user, previous);
      period?.assertOpen(previous.date, "Bu cari hareketi");
      assertOffsetFree(previous);
      let cards = [];
      const result = bank.post({
        user, module: "account", op: "delete", prev: previous, posOutcome: "void",
        write: () => {
          const review = openingReviewOf(previous.id); // Ç5-A tur 1e (S51 = A): yük KG-16 durumunu taşır.
          store.run("DELETE FROM account_entries WHERE id = ?", previous.id);
          trash?.add({ kind: "account-entry", ref: previous.id, title: account.name, detail: previous.note || KIND_TEXT[previous.kind], payload: { ...previous, ...review, accountId: account.id, accountName: account.name }, user });
          cards = returnRecut()?.settleAfter(user, account.id, previous.createdAt, `${KIND_TEXT[previous.kind]} silindi`, previous.id) || []; // S-258-77: cari kartından silmeyle aynı.
          audit(user, "account.entry.deleted", previous.id, { accountId: account.id, accountName: account.name, ...previous, posVoid: true });
          return { id: previous.id };
        },
      });
      for (const planId of cards) changed(user, { kind: "plans", planId });
      touched(user, account);
      changed(user, { kind: "cash" });
      return result;
    },
  };
  // ---------- 2.4.5 madde 6: carinin vadeli / sözlü borç kayıtları (BAŞ MİMAR KARARI K6.3) ----------
  // Kalan > 0 olan VE Vade Tarihi ya da Beklenen Ödeme Tarihi girilmiş elle Borç / Alacak ve Açılış Bakiyesi bir kalemdir: tarih Beklenen Ödeme Tarihi
  // varsa o ("(Ödeme Sözü)"), yoksa Vade Tarihi; tutar Kalan (fatura kapamasıyla aynı kuyruk, routes/invoices.mjs allEntryStates). Kalanın Mevcut Borç
  // kartınca kapsanan kısmı (covered) kartın taksitleriyle gelir, burada düşülür (birleşik listelerde bir kez — açık faturadaki covered kuralı). Silinmiş
  // carinin satırı kalem değildir. openDueItems ufuksuzdur (Vade Takip kendi aralığını süzer); dueItems takvim / zil ufku (faturayla aynı: geçmişin
  // tamamı + bugünden DUE_WINDOW.aheadDays gün). "Ödendi Say" yoktur: kalem para kaydıyla (tahsilat / ödeme) kapanır.
  // 2.5.0 Ç5-B (S1, §2.10 "aynı borç bir kez"): kalemler TEK YÜKÜMLÜLÜK KUYRUĞU'nun NET açık kalemlerinden — fatura ve taksit DIŞINDAKİ borç kalemleri (elle Borç /
  // Alacak ve açılış — vadeli ya da vadesiz: vade yoksa belge günü, S1 —, stok veresiye, karşılıksız evrak). Tutar kuyruk kalanı (Mevcut Borç kartının tükettiği kısım
  // kartın taksitlerinde; şüpheli kuyruğundaki kısım hariç). Gün / durum: S67, S69 = A, BAŞ MİMAR Y3-1 / Y3-2 (lib/obligation-queue.mjs calendarState).
  // Netleşmemiş BORÇ yönlü bağsız ödeme (cari kartından müşteriye ödeme — T-09 müşteriye para iadesi; tedarikçiye avans) da açık borç kalemidir (EK-1 §1, gecikmiş ile
  // aynı küme — değişmez (iii)); karşı yön (alınan avans) kalem değildir (bugünkü gibi). Çek / senet ve banka kaynaklı verilen avans: tur 2b-2 (aşağıda).
  // Ç5-B tur 2b-1 (DK-C5BT2A ORTA-2; S91 = A, EK-1 §1 (iii) "Vade Takip gecikmiş tutarı = gecikmiş"): ALACAK tarafındaki (carinin bize borcu) her açık kalem — gecikmiş
  // (lib/obligation-queue.mjs overdue) yükümlülük rolüne bakmadan bütün alacak kalemlerini sayar. Önceden yalnız cari kartından yapılan ödeme alınıyordu: tedarikçiye
  // faturasız Alış İadesi (stoktan; bağsız ödeme rolü — 2.4.5 KS7 (a)) ve karşılığı gelmemiş faturalı Alış İadesi (iade belgesi) gecikmişte sayılıp Vade Takip / zil /
  // takvimde yoktu (nakit akışında "Faturasız Cari Alacağı"). Fatura kalemi faturanın, taksit / kart kalemleri kartın kaynağında (çek / senet ve banka
  // kaynaklı verilen avans: tur 2b-2, RECEIVABLE_ITEM_ORIGINS).
  const DUE_ITEM_KINDS = new Set(["entry", "stock", "bounce"]);
  // Ç5-B tur 2b-2 (S96 = A + S93, KULLANICI KARARI 10.11 13:20 AYNEN: "verilen, karşılığı gelmemiş avans takvim / zil / Vade Takip / nakit akışında AYRI KALEM ('Tahsil
  // Edilecek Borç', ödeme gününde vadeli)"): çek / senetle (tedarikçiye verilen / ciro edilen evrak — cari satırı source 'cheque') ve banka kaynaklı (POS komisyon tahsili
  // — source 'bank', origin 'pos-fee') verilen avans da kalemdir; gecikmiş toplamı her ekranda aynı (EK-1 §1 (iii)). Kalemin hareketi carinin defterinde (Kayda Git).
  const RECEIVABLE_ITEM_ORIGINS = new Set(["account", "stock", "invoice", "cheque", "pos-fee"]);
  // 2.5.8 ET-57 (S-258-14 = A; S-KS35-6 = A, S96 = A): Mahsup Et'in kilitli döneme sığmayan kısmı (origin 'offset') iki yönde de kalemdir — kilitsiz dosyada aynı borç faturanın kalanında görünür.
  const dueItemOf = item => item.lineId && (item.origin === "offset" || (DUE_ITEM_KINDS.has(item.kind) && item.due) || (item.side === "receivable" && item.kind !== "invoice" && RECEIVABLE_ITEM_ORIGINS.has(item.origin)));
  function openDueItems(day = today()) {
    const all = invoiceModule()?.allObligations ? invoiceModule().allObligations() : null;
    if (!all) return [];
    const wanted = [];
    const owners = new Map();
    // Sıra, kuyruğun baştan kurulduğu andaki cari sırasıdır (lib/obligation-input.mjs batchInputs): önbellek değişen cariyi sona koyar, program yeniden açılınca aynı günlü kalemler yer değiştirirdi.
    for (const { id: accountId } of store.all("SELECT id FROM accounts WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE, rowid")) for (const item of all.get(accountId)?.items || []) if (dueItemOf(item)) {
      wanted.push(item);
      if (item.origin === "offset" || item.lineId.startsWith("devir-")) owners.set(item.lineId, accountId);
    }
    if (!wanted.length) return [];
    const rowsById = new Map(store.all(`SELECT e.id, e.account_id AS accountId, e.kind, e.amount, e.date, e.note, e.source, e.due_date AS dueDate, e.expected_date AS expectedDate, a.name, a.phone, a.ref_no AS refNo, a.type
      FROM json_each(?) j JOIN account_entries e ON e.id = j.value JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL`, JSON.stringify(wanted.map(item => item.lineId))).map(row => [row.id, row]));
    // 31.12'de kapalıyken yeni yılda yeniden açılan kalemin satırı veri tabanında yoktur: devrin geçmişinden (yalnız gösterim).
    const reopened = [...owners].filter(([id]) => id.startsWith("devir-") && !rowsById.has(id)).map(([id, accountId]) => ({ id, accountId }));
    if (reopened.length) for (const [id, row] of historyRows(store, reopened)) {
      const owner = store.get("SELECT name, phone, ref_no AS refNo, type FROM accounts WHERE id = ? AND deleted_at IS NULL", row.accountId);
      if (owner) rowsById.set(id, { ...row, ...owner, source: "" });
    }
    // Mahsubun kesilen kısmının cari satırı yoktur, yıl devrinden sonra mahsup kaydı da yalnız geçmiştedir: gün ve tutar kalemden, açıklama varsa mahsup kaydından.
    const cuts = wanted.filter(item => item.origin === "offset");
    if (cuts.length) {
      const list = values => JSON.stringify([...new Set(values)]);
      const notes = new Map(store.all("SELECT id, note FROM invoice_offsets WHERE id IN (SELECT substr(value, 12) FROM json_each(?))", list(cuts.map(item => item.lineId))).map(row => [`offset-cut:${row.id}`, row.note]));
      const people = new Map(store.all("SELECT id AS accountId, name, phone, ref_no AS refNo, type FROM accounts WHERE deleted_at IS NULL AND id IN (SELECT value FROM json_each(?))", list(cuts.map(item => owners.get(item.lineId)))).map(row => [row.accountId, row]));
      for (const item of cuts) {
        const owner = people.get(owners.get(item.lineId));
        if (owner) rowsById.set(item.lineId, { ...owner, id: item.lineId, date: item.date, amount: item.amount, note: notes.get(item.lineId) || "Mahsup Et", source: "", dueDate: "", expectedDate: "" });
      }
    }
    // 2.5.5 (S-PG-6; go-sozlesme.md §7): Tedarikçi / Diğer carisine verilen, karşılığı girilmemiş ödeme kendi adıyla (avans: true) — tutar, gün, durum, yön, kimlik AYNEN. POS İadesi değil.
    const posRefunds = expenses.posRefundIds(wanted.filter(item => item.origin === "account" && isAdvanceItem(item, { type: rowsById.get(item.lineId)?.type })).map(item => item.lineId));
    const out = [];
    for (const item of wanted) {
      const row = rowsById.get(item.lineId);
      if (!row) continue;
      // Şüpheli kuyruğundaki kısım vade kalemi değildir (M13; S3 "otomatik hatırlatmaya girmez"; Vade Takip'te "Şüpheli Alacak (vade takibinin dışında)" ayrı satır).
      const amount = roundMoney(item.remaining - (item.doubtful || 0));
      if (!(amount > EPS)) continue;
      const promise = Boolean(row.expectedDate);
      const calendar = calendarState({ vade: item.vade, promise: row.expectedDate || "", day });
      const dueDate = calendar.date;
      const days = calendar.days;
      const incoming = item.side === "receivable";
      const avans = isAdvanceItem(item, { type: row.type, posRefund: posRefunds.has(item.lineId) });
      const what = item.kind === "bounce" ? "Karşılıksız Çek / Senet" : avans ? ADVANCE_LABEL : incoming ? "Tahsil Edilecek Borç" : "Ödenecek Borç";
      out.push({
        id: `account|${row.id}`,
        source: "account",
        accountId: row.accountId,
        entryId: row.id,
        direction: incoming ? "in" : "out",
        ...(avans ? { avans: true } : {}),
        person: row.name,
        label: `${what}${promise ? " (Ödeme Sözü)" : ""}`,
        dueDate,
        dueText: dayText(dueDate),
        amount,
        days,
        state: calendar.state,
        // 2.4.6 (2.4.5 gezinti B6): borç kaydının Açıklaması — aynı caride iki vadeli borç ayırt edilsin (pil kartı, zil, Vade Takip). Etiket (label)
        // değişmez (kâhin ve göç testleri onu okur); açıklama ayrı alan, ekranda etiketin yanında.
        note: String(row.note || "").trim(),
        // Bilgi (ekran): kaydın tarihi, tutarı, kendi vade ve beklenen ödeme tarihi; kısmen kapanmış mı.
        entryDate: row.date,
        entryAmount: roundMoney(Number(row.amount) || 0),
        entryDueDate: row.dueDate,
        expectedDate: row.expectedDate,
        partial: amount < roundMoney(Number(row.amount) || 0) - EPS,
        phone: row.phone || "",
        // Aynı adlı iki cari takvimde ve zilde Cari No ile ayrılır (taksit kalemindeki accountRef ile aynı alan; 2.4.3 keşif A21).
        accountRef: row.refNo || "",
        caseNo: "",
        caseKey: "",
        tab: "",
        kind: "date",
      });
    }
    return devirPartials(out);
  }
  // 2.5.3 G1 madde 3 (B 212 (3) (c), BM-P3A-4; yalnız görünüm): devirli dosyada K'de açık kalan FATURANIN yeni yıldaki kalemi (`devir-<yıl>-kalem-inv:<fatura>`) yalnız devredilen açığı taşır;
  // K'den önce kısmen ödenmiş faturanın kalemi bu yüzden '(kalan)' ekini (partial) almıyordu — devirsiz dosyada fatura kalemi belgenin tutarından az kaldığı için alır (routes/invoices.mjs
  // dueItems: open < payable). Belgenin özgün tutarı P4b'nin arşiv okumasından (lib/devir/open-items.mjs withOriginalPayables — yeni okuyucu YOK; arşiv yılı başına BİR salt okunur açılış,
  // o yılın bütün kalemleri tek sorguda; öğe başına okuma yok — ders 47). Devirsiz dosyada / devir fatura kalemi yoksa arşive hiç dokunulmaz. Tutar, gün, durum, etiket ve kimlik AYNEN;
  // yalnız 'partial' (takvim ve zil '(kalan)', Nakit Akış / Vade Takip adı ve ayrıntısı). Arşiv bulunamaz / açılamaz / belge yoksa bugünkü değer kalır.
  const DEVIR_INVOICE_KALEM = /^devir-\d{4}-kalem-inv:/;
  function devirPartials(out) {
    const kalemler = out.filter(item => !item.partial && DEVIR_INVOICE_KALEM.test(item.entryId));
    if (!kalemler.length) return out;
    const archives = archiveYearsOf(companies, companyId);
    if (!archives.length) return out;
    const payableOf = new Map(withOriginalPayables(kalemler.map(item => ({ id: item.entryId, devirKalemi: true, open: item.entryAmount, days: item.days })), archives).map(row => [row.id, row.payable]));
    return out.map(item => {
      const payable = payableOf.get(item.entryId);
      return payable !== undefined && item.amount < roundMoney(Number(payable) || 0) - EPS ? { ...item, partial: true } : item;
    });
  }
  // Takvim / zil ufku KALEMİN GÜNÜNE göre (K6.3 "ufuk geçmiş + 7 gün"; S67 = A "L söz 30.06 ufkun dışında → kalem yok (ufuk söz gününe göre)"): gecikmiş borcun gün
  // sayısı (days) vadeden ölçülür (S67), ufuk ise kalemin gösterildiği günden (söz varsa söz günü) — v2.4.9'da days söz gününden ölçüldüğü için ikisi aynıydı. Ç5-B tur 2b-2:
  // önceden süzgeç days'e bakıyordu; ileri tarihli sözü olan gecikmiş borç (ve S91 = A ile vadesiz borcun sözü) ufkun dışındayken de takvimde / zilde çıkıyordu (kâhin
  // c10 bg4, d10 l1).
  const windowGap = (day, date) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
  const dueItems = (day = today()) => openDueItems(day).filter(item => windowGap(day, item.dueDate) <= DUE_WINDOW.aheadDays);
  // Takvim önbelleğinin anahtarı (routes/dues.mjs): satır sayısı / son damga / tutar toplamı + tarihli satırların tarihleri (durağan sahte saatte de
  // yalnız tarih değişince ayırt eder) + carilerin silinmesi / adı + mahsup fişleri (Kalan'ı değiştirir).
  const dueFingerprint = () => {
    const row = store.get("SELECT COUNT(*) AS n, COALESCE(MAX(COALESCE(updated_at, created_at)), '') AS at, TOTAL(amount) AS total FROM account_entries");
    const dated = store.get("SELECT COALESCE(group_concat(id || '=' || kind || '=' || due_date || '/' || expected_date, ','), '') AS d FROM (SELECT id, kind, due_date, expected_date FROM account_entries WHERE source = '' AND (due_date <> '' OR expected_date <> '') ORDER BY rowid)").d;
    const people = store.get("SELECT COUNT(*) || '/' || COUNT(deleted_at) || '/' || COALESCE(MAX(updated_at), '') AS f FROM accounts").f;
    const offsets = hasOffsets() ? store.get("SELECT COUNT(*) || '/' || TOTAL(amount) AS f FROM invoice_offsets").f : "";
    // 2.4.6 madde 9 (DB1): iade geri ödemesi bağı fatura / borç açıklarını değiştirir; bağ değişince takvim önbelleği bayatlamasın (damga aynı kalsa da —
    // ör. durağan saatte aynı anda yazılan satırlar).
    const refunds = store.get("SELECT COALESCE(group_concat(id || '>' || refund_of, ','), '') AS r FROM (SELECT id, refund_of FROM account_entries WHERE refund_of <> '' ORDER BY rowid)").r;
    // 2.5.0 Ç5-B: kalemler TYK'dan — şüpheli kayıtlarının kuyruğu (M13) ve Kapatılacak Fatura bağları da tutarı değiştirir (kart / fatura / taksit izleri dues anahtarında).
    let doubtfulPrint = "";
    try {
      doubtfulPrint = store.get("SELECT (SELECT COUNT(*) || '/' || COALESCE(MAX(COALESCE(updated_at, created_at)), '') FROM doubtful_receivables) || '|' || (SELECT COUNT(*) || '/' || COALESCE(MAX(COALESCE(updated_at, created_at)), '') FROM doubtful_provisions) AS f").f;
    } catch {
      doubtfulPrint = "";
    }
    const linksPrint = store.get("SELECT COUNT(*) || '/' || COALESCE(group_concat(invoice_id, ''), '') AS f FROM (SELECT invoice_id FROM account_entries WHERE invoice_id <> '' ORDER BY rowid)").f;
    // 2.5.2 KİLİT PAKETİ TUR 3 (G1): Kalan Dönem Kilidi'ne de bağlıdır (S-T4-1-K = A) — kilit değişince takvim ve Anlık Durum yenilenir (lib/obligation-input.mjs lockPrintOf).
    return createHash("sha256").update([row.n, row.at, row.total, dated, people, offsets, refunds, doubtfulPrint, linksPrint, lockPrintOf(store)].join("|")).digest("base64url").slice(0, 22);
  };
  const fingerprint = () => {
    const row = store.get("SELECT (SELECT COUNT(*) || '/' || COALESCE(MAX(COALESCE(updated_at, created_at)), '') FROM account_entries) AS e, (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') || '/' || COUNT(deleted_at) FROM accounts) AS a");
    return `${row.e}|${row.a}`;
  };
  // Silinenler (routes/trash.mjs): silinen cariler ve cari hareketleri.
  const deletedList = () =>
    store.all("SELECT a.id, a.name, a.ref_no AS refNo, a.deleted_at AS deletedAt, a.deleted_by AS actorId, COALESCE(u.display_name, '') AS actorName FROM accounts a LEFT JOIN users u ON u.id = a.deleted_by WHERE a.deleted_at IS NOT NULL").map(item => ({
      id: `account:${item.id}`,
      kind: "account",
      title: item.name,
      detail: item.refNo ? `Cari No ${item.refNo}` : "",
      deletedAt: item.deletedAt,
      actorId: item.actorId,
      actorName: item.actorName,
      restorable: true,
      // 2.4.9 C1 TUR 1 (dar kontrol DÜŞÜK-3): hareketi olan cari silinmez. C1 TUR 2 (dar kontrol DÜŞÜK-2): eski sürümde (v2.4.7) hareketiyle silinmiş cari
      // Silinenler'de kalabilir; geri yüklenince hareketleri de döner ve Kasa değişir — not ikisini de söyler.
      note: "Cari listesine geri döner; varsa hareketleri de geri gelir ve Kasa yeniden hesaplanır.",
    }));
  function restoreDeleted(user, id) {
    const account = store.get("SELECT id, name FROM accounts WHERE id = ? AND deleted_at IS NOT NULL", id);
    if (!account) throw new HttpError(404, "Bu cari zaten geri yüklenmiş.");
    // v2.0.26 (A3): kapanmış dönemde hareketi olan cari geri yüklenmez (satırları kilitli mizana geri dönerdi).
    assertUnlocked(account.id, "geri yüklenemez");
    store.tx(() => {
      // Numara bu arada başka bir cariye verildiyse geri gelen cari sıradaki boş numarayı alır (iki carinin aynı numarası olmaz).
      const current = store.get("SELECT ref_no AS refNo FROM accounts WHERE id = ?", account.id)?.refNo || "";
      const refNo = freeRef(current) || nextRef();
      store.run("UPDATE accounts SET deleted_at = NULL, deleted_by = NULL, ref_no = ?, updated_by = ?, updated_at = ? WHERE id = ?", refNo, user.id, now(), account.id);
      audit(user, "account.restored", account.id, { name: account.name, refNo, renumbered: refNo !== current });
    });
    changed(user, { accountId: account.id });
    changed(user, { kind: "cash" });
    return `“${account.name}” carisi geri geldi.`;
  }
  // Silinenler'den dönen borç / alacağın tarihleri: yükteki değer gerçek gün ve kaydın tarihinden önce değilse (bozuk yükte boş döner).
  const restoredDue = payload => {
    if (!DUE_KINDS.has(payload.kind)) return ["", ""];
    const keep = value => (realDay(text(value)) && text(value) >= String(payload.date || "") ? text(value) : "");
    return [keep(payload.dueDate), keep(payload.expectedDate)];
  };
  // 2.4.6 madde 12: Silinenler'den dönen satırın Açılış Bakiyesi işareti — yükte isOpening varsa o (2.4.6+), yoksa (2.4.5 ve öncesinde silinen) 2.4.5'in
  // kuralı: açıklaması "Açılış bakiyesi" olan Borç / Alacak. Carinin bu arada başka açılış satırı olduysa işaretsiz döner (cari başına bir açılış).
  const restoredOpening = (payload, accountId) => {
    if (!DUE_KINDS.has(payload.kind)) return 0;
    const flagged = Object.hasOwn(payload, "isOpening") ? Number(payload.isOpening) === 1 || payload.isOpening === true : payload.note === OPENING_NOTE;
    return flagged && !openingEntryOf(accountId) ? 1 : 0;
  };
  // 2.5.0 Ç5-A tur 1e (KULLANICI S51 = A; BAŞ MİMAR B8; dar kontrol G-2): silinen satırın KG-16 "Açılış Olabilir" durumu (account_entries.opening_review, göç 48) silme yükünde
  // `openingReview` olarak taşınır; geri alma durumu lib/ledger-opening.mjs restoredOpeningReview'den yazar (silinmeden önceki durum; carinin başka açılışı yüzünden işaretsiz dönen
  // açılış aday; 2.4.x yükü açıklamasından) ve kapının kopyasını (opening_review_gate, göç 50) AYNI işlemde (INSERT'in hemen ardından). Sütun yoksa (eski şema) yük alanı yok.
  let reviewColumns = null;
  const hasReviewColumns = () => (reviewColumns ??= (() => {
    const names = new Set(store.all("PRAGMA table_info(account_entries)").map(column => column.name));
    return { review: names.has("opening_review"), gate: names.has("opening_review_gate") };
  })());
  const openingReviewOf = id => (hasReviewColumns().review ? { openingReview: String(store.get("SELECT opening_review AS r FROM account_entries WHERE id = ?", id)?.r || "") } : {});
  // 2.5.5: silinen satırın gider türü / Alacak Yaz nedeni ve ödemenin açık borca giden kısmı; eski sürümün yükünde alan yoksa '' ve −1 (bugünkü anlam).
  const restoredReason = payload => {
    const reason = String(payload.glReason || "");
    const open = Number(payload.expenseOpen ?? -1);
    if (payload.kind === "out" && Number.isInteger(open) && open >= 0) return [isExpenseCode(reason) ? reason : "other", open];
    return [payload.kind === "credit" && reason === "discount" ? reason : "", -1];
  };
  function restoreEntry(user, item, payload, { force = false, banking = null } = {}) {
    if (!KIND_TEXT[payload.kind]) throw new HttpError(409, "Hareketin bilgisi eksik; geri yüklenemez.");
    const account = store.get("SELECT id, deleted_at AS deletedAt FROM accounts WHERE id = ?", payload.accountId);
    if (!account) throw new HttpError(409, "Hareketin carisi artık yok; geri yüklenemez.");
    if (account.deletedAt) throw new HttpError(409, `“${payload.accountName}” carisi silinmiş. Önce cariyi geri yükleyin.`);
    // v2.0.26 (A7): kapanmış dönemdeki hareket geri yüklenmez; bütün kolonlar (yol, Kapatılacak Fatura bağı) taşınır, tutar
    // kuruşa yuvarlanır. Önceden kaynak boş, fatura bağı yok yazılıyor, tutar olduğu gibi alınıyordu.
    period?.restoreDate(payload.date, "Bu cari hareketi");
    // Silinenler'e yalnız elle girilen satır gider (stok, çek, fatura satırı kendi modülünden silinir).
    if (payload.source) throw new HttpError(409, "Bu hareket başka bir modülden (stok, çek/senet, fatura) geliyordu; o modülden yeniden girin.");
    const method = methodInput(payload.method);
    const amount = roundMoney(Number(payload.amount) || 0);
    if (!(amount > 0)) throw new HttpError(409, "Hareketin tutarı okunamadı; geri yüklenemez.");
    // Kapatılacak Fatura bağı: fatura hâlâ aynı carinin, kaydedilmiş, aynı yöndeki taksitsiz faturasıysa korunur; değilse bağsız döner.
    let invoiceId = "";
    if (payload.invoiceId) {
      try {
        invoiceId = invoiceLink(account.id, payload.kind, carriedInvoiceOf(store, account.id, payload.invoiceId));
      } catch {
        invoiceId = "";
      }
    }
    // 2.4.6 madde 9 (DB1): iade geri ödemesi bağı — iade hâlâ aynı carinin, cariye yazılmış, geri ödenmemiş kalanı tutarı karşılayan iadesiyse korunur; değilse
    // bağsız döner ve söylenir (Kapatılacak Fatura bağıyla aynı düzen).
    let refundOf = "";
    let refundDropped = "";
    let dropped = false;
    if (payload.refundOf) {
      try {
        refundOf = refundLink(account.id, payload.kind, payload.refundOf, { invoiceId });
      } catch (error) {
        refundOf = "";
        refundDropped = error?.message || "iade artık bu ödemeyle karşılanamıyor";
      }
    }
    // v2.1.0 (bank.post op 'restore'): para satırı silinmeden önceki işlem başlığıyla döner (olay yeniden etkin). GG2 (K13/7): banka hesabı
    // bağıyla döner (önceden bağ düşüyor, tutar hesaptan Hesabı Atanmamış'a geçiyordu); hesap silinmişse bağsız döner ve söylenir.
    const kept = ["in", "out"].includes(payload.kind) ? bank.keepRef(payload.finRef, { method, date: payload.date }) : { ref: "", dropped: "" };
    // Yargıç K2 (plan §3.8, §9.2/7, §3.9): banka bağlı satırda kaynak modül yetkisi + bank.move, pasif hesap 400, K7 son durumla.
    const k7 = banking?.restore(user, { refs: [kept.ref], date: payload.date, force, permission: payload.kind === "in" ? "accounts.collect" : "accounts.manage" }) || { capture() {}, guard: null, prime() {} };
    let cards = [];
    const result = bank.post({
      user,
      module: "account",
      op: "restore",
      prev: payload,
      guard: k7.guard,
      write: () => {
        k7.capture();
        if (!store.get("SELECT 1 AS found FROM account_entries WHERE id = ?", item.ref)) {
          if (payload.kind === "credit") plans()?.assertDiscountBack?.(user, account.id, item.ref, { amount, date: payload.date, cardLeft: payload.cardLeft });
          const isOpening = restoredOpening(payload, account.id);
          const [glReason, expenseOpenMinor] = restoredReason(payload);
          const sharesWere = expenseOpenMinor >= 0 ? expenses.sharesBefore(account.id) : null;
          // 2.5.5: karşılık ödemesinden önce, silinmeden önceki kimliği, tutarı ve yazım anıyla.
          if (expenseOpenMinor >= 0 && payload.expense?.id && Number(payload.expense.amount) > 0) {
            addEntry({ id: payload.expense.createdBy || user.id }, account.id, { id: payload.expense.id, kind: "credit", amount: roundMoney(Number(payload.expense.amount)), date: payload.date, note: payload.note || "", source: "expense", sourceId: item.ref, glReason, createdAt: payload.expense.createdAt });
          }
          openLinked(user, account.id, invoiceId);
          // Karar 15.10.2026: "Normal Cari Hesaba İşle" işareti silinmeden önceki hâliyle döner. 2.5.8 (S-258-11 = A): işaretsiz tahsilat silinmişken aynı gün şüpheliye alındıysa o tutardan da düşmez —
          // hiç silinmemiş olsaydı düşmezdi. Silindiği anda sonradan alınmış bir kayıttan düşüyorduysa yine düşer.
          const taken = payload.kind === "in" ? doubtful()?.takenAfter(account.id, payload.date, payload.createdAt || "") || "" : "";
          const doubtfulSkip = payload.kind !== "in" ? 0 : Number(payload.doubtfulSkip) || (taken && taken >= item.deleted_at ? SKIP_LATER : 0);
          store.run(
            "INSERT INTO account_entries (id, account_id, kind, amount, date, note, receipt_no, source, source_id, method, invoice_id, fin_ref, event_id, created_by, created_at, updated_by, updated_at, doubtful_skip, due_date, expected_date, is_opening, refund_of, gl_reason, expense_open_minor) VALUES (?, ?, ?, ?, ?, ?, ?, '', '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            item.ref, account.id, payload.kind, amount, payload.date, payload.note || "", payload.receiptNo || null, method, invoiceId, kept.ref,
            bank.eventFor("account_entries", { kind: payload.kind, source: "", date: payload.date, method, event_id: payload.eventId || "" }), payload.createdBy || user.id, payload.createdAt || now(), user.id, now(),
            doubtfulSkip,
            // 2.4.5 madde 6: Vade Tarihi / Beklenen Ödeme Tarihi silinmeden önceki hâliyle (2.4.4'te silinen satırın yükünde yok → boş).
            ...restoredDue(payload),
            isOpening,
            // 2.4.6 madde 9: iade geri ödemesi bağı (2.4.5'te silinen satırın yükünde yok → bağsız).
            refundOf,
            glReason, expenseOpenMinor,
          );
          if (expenseOpenMinor >= 0) expenses.resplit(user, account.id, sharesWere, { paymentId: item.ref, own: payload.expenseOrdered === true, restored: true, sign: -1 });
          // 2.5.8: tahsilat silinmişken alınan kayıtla birlikte normal borca sığmıyorsa aynı gün kuralı bu tahsilattan kalkar (şüpheliden düşer; geri yükleme reddedilmez).
          const room = doubtfulSkip === SKIP_LATER ? doubtful().headroom(account.id) : null;
          dropped = room?.openMinor > 0 && room.roomMinor < 0;
          if (dropped) store.run("UPDATE account_entries SET doubtful_skip = 0 WHERE id = ?", item.ref);
          // 2.5.0 Ç5-A tur 1e (S51 = A; B8): KG-16 durumu ve kapının kopyası aynı işlemde (para alanı değil; tutar / yön / tarih yukarıda).
          const review = restoredOpeningReview(payload, isOpening);
          const columns = hasReviewColumns();
          if (review && columns.review) store.run(`UPDATE account_entries SET opening_review = ?${columns.gate ? ", opening_review_gate = ?" : ""} WHERE id = ?`, ...(columns.gate ? [review, review] : [review]), item.ref);
        }
        if (payload.kind === "credit") {
          plans()?.assertDiscountHome?.(account.id, item.ref);
          plans()?.respreadRestored?.(user, account.id, item.ref, item.deleted_at || "");
        }
        // 2.5.7 (A28): silmenin küçülttüğü kart borçla birlikte döner.
        if (payload.kind === "debt" && plans()?.regrowForDebt) {
          // S-258-14 = A (ET-14), S-258-77: borçtan sonra yazılmış iadeler (silinmeden önce, silinmişken) kartı, borç hiç silinmemiş gibi yeniden keser (borcun kendi kartı olmasa da: iade o borçtan da düşebilirdi).
          const note = "Borç Yaz geri yüklendi";
          cards = plans().regrowForDebt(user, account.id, payload.cards, note, { exceptId: item.id, recut: () => returnRecut()?.recutLater(user, { accountId: account.id, since: payload.createdAt || item.deleted_at || "", away: item.deleted_at || "", note, entryId: item.ref, fromFirst: true }).cards });
        } else cards = returnRecut()?.settleAfter(user, account.id, payload.createdAt, `${KIND_TEXT[payload.kind]} geri yüklendi`, item.ref) || [];
        trash.markRestored(item.id, user);
        audit(user, "account.entry.restored", item.ref, { accountId: account.id, kind: payload.kind, amount, date: payload.date, method, invoiceId, droppedInvoice: payload.invoiceId && !invoiceId ? payload.invoiceId : "", refundOf, droppedRefund: payload.refundOf && !refundOf ? payload.refundOf : "", ...(dropped ? { ruleDropped: true } : {}) });
      },
    });
    k7.prime(result);
    changed(user, { accountId: account.id });
    changed(user, { kind: "cash" });
    for (const planId of cards) changed(user, { kind: "plans", planId });
    if (payload.invoiceId && !invoiceId) {
      // v2.0.26 (gözden geçirme G8): hangi fatura ve neden bağlanmadığı söylenir (önceki cümle yarım kalıyordu).
      const dropped = store.get("SELECT number, status, plan_id AS planId FROM invoices WHERE id = ?", payload.invoiceId);
      const devir = devirBondReason(store, payload.invoiceId, "artık bu hareketle kapatılamadığı için");
      const archived = !dropped && !devir ? archivedInvoiceOf(archiveYearsOf(companies, companyId), payload.invoiceId) : null;
      const number = dropped?.number || archived?.number;
      const why = devir ? devir : archived ? archived.why : !dropped ? "silindiği için" : dropped.status === "cancelled" ? "iptal edildiği için" : dropped.status !== "issued" ? "kaydedilmiş olmadığı için" : dropped.planId ? "taksitli olduğu (kendi taksit kartıyla kapandığı) için" : "artık bu hareketle kapatılamadığı için";
      return `Cari hareketi geri eklendi. Bağlı olduğu ${number ? `${number} faturası` : "fatura"} ${why} faturaya bağlanmadı; otomatik kapamaya girer.`;
    }
    if (refundDropped) return `Cari hareketi geri eklendi; iade bağı kurulamadı (${refundDropped.replace(/\.$/, "")}); bağsız olarak kapamaya girer.`;
    return `Cari hareketi geri eklendi; bakiye ve Kasa yeniden hesaplandı.${kept.dropped ? ` ${bank.droppedText(kept.dropped)}` : ""}`;
  }

  // 2.5.8: kabul edilen teklifin alıcısından yeni müşteri carisi (routes/offers.mjs; aday denetimi orada, aynı işlemde). Yetkili'nin caride kolonu yok, ek bilgi olarak yazılır.
  function createFromOffer(user, party, offerNo) {
    const input = accountInput({ ...party, type: "customer", fields: party.contact ? [{ label: "Yetkili", value: party.contact }] : [] }, user);
    const id = insertAccount(user, input);
    audit(user, "account.created", id, { name: input.name, type: input.type, from: "offer", offerNo });
    return id;
  }
  /** S-258-7 = A: taksit kartında yapılan indirimin cari satırı (Alacak Yaz; müşteride Neden İndirim). Çağıranın işleminde yazılır; payları routes/plans.mjs saklar. */
  const discountEntry = (user, account, { amount, planName, planId, writeOffOk = false }) => {
    const note = `${DISCOUNT_NOTE}: ${planName}`;
    const reason = account.type === "customer" ? "discount" : "";
    const entry = addEntry(user, account.id, { kind: "credit", amount, date: today(), note, ...(reason ? { glReason: reason } : {}) });
    assertCreditOverWriteOff(account.id, { writeOffOk });
    audit(user, "account.entry.credit", entry.id, { accountId: account.id, accountName: account.name, kind: "credit", amount, date: today(), note, planId, ...(reason ? { reason } : {}) });
    return entry;
  };
  return { discountEntry, exists, accountRow, createFromPlan, createFromOffer, matchPerson, planDuplicate, personIndex, personIndexFor, matchName, stockEntry, invoiceEntry, posEntry, doubtfulEntry, taxIdentity, fingerprint, deletedList, restoreDeleted, restoreEntry, detail, waFacts, cardFreeLines, list, groupSummary, allLedgers, assertUnlocked, invoiceLink, openLinked, dueItems, openDueItems, dueFingerprint };
}
