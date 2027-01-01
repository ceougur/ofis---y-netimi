// Banka hesapları (v2.1.0 Aşama 3; docs/BANKA-MODULU-PLAN.md §3.5, §3.7/1, §3.8 "Açılış", §3.9 K7, §5.6, §7, §10.3, §10.4).
//
// Hesap kartı (bank_accounts): tür (Vadesiz, Ticari, Vadeli, Döviz, Kredi Hesabı, Kurumsal Kredi Kartı, Diğer), para birimi, IBAN (ISO 13616
// mod 97; silinmemiş hesaplar arasında tekil), Hesap Kodu (kullanıcının; tekil, verilmezse önerilir: ZIR-TL), alt hesap kodu (gl_sub; sistem
// verir, değişmez, silinen hesabınki yeniden kullanılmaz: 102.01, 102.02 … / 309.01 / 300.01). Tür ve para birimi yalnız hareketsiz hesapta
// değişir; 102 ailesinden kredi/karta geçilmez (alt hesap kodu değişmez).
//
// Açılış (§3.7/1, §10.3): açılış tarihi D'nin GÜN BAŞINDAKİ bakiye; Banka Fişi "opening": B 102.k / A 500 (KMH'de eksi açılış ters; kart borcu
// B 500 / A 309.k; kredi B 500 / A 300.k; döviz hesabında elle kurla TL karşılığı). Sıfır açılış satırsızdır. "Bakiye Doğrulandı" (K7):
// işaretlenene kadar eksi bakiye denetimi Kontrol Yok, sonra Banka Ayarları'ndaki (ya da hesap kartındaki) politika. Açılışı Düzelt = ters kayıt
// + yeni açılış (tek işlem); kilitli açılış düzeltilmez; yeni tarih hesabın ilk hareketinden sonra olamaz.
//
// Hesabı Atanmamış Eski Hareketler (102.00 / 108.00): hesap tanımlanmadan girilmiş havale/POS hareketleri. "Bu Hesaba Ata" (op 'assign')
// açık dönemdeki, hesabın açılışından sonraki havale satırını hesaba bağlar (olayı yoksa İşlem No'lu olay açar). Kurulum ve Aktarım
// Sihirbazı (§10.3): Devir Kapanışı (açılış gününden önceki 102.00/108.00 bakiyesi 500'e kapanır) + açılıştan sonraki eski havale satırlarını
// hesaba bağlama; tek dış işlem, istek kimlikli, GERİ ALINABİLİR. "Bankaya Geçmiş Say" / "Kart Borcuna Aktar": 108.00 bakiyesinin hesaba
// aktarımı (aynı geri alma yoluyla). Çalışmalar bank_jobs'ta ("setup" kaydı) ve işlem başlığında (legacy_assign) izlenir.
import { assertNotDevirRow, devirCarriedAccountRun, devirRunOf } from "../devir/kurallar.mjs";
import { randomUUID } from "node:crypto";
import { HttpError, limited, text } from "../http.mjs";
import { systemClock } from "../clock.mjs";
import { CURRENCY_DIGITS, minorText, mulRate, parseMinor, parseRate } from "../minor.mjs";
import { isValidIban, ibanText, normalizeIban } from "../tax-id.mjs";
import { CHART, UNASSIGNED_SUBS, moneyAccount } from "../general-ledger.mjs";
import { KIND_GL, accountSpan } from "./checks.mjs";
import { NON_MONEY_TYPES } from "./event-types.mjs";
import { MODULE_TABLES, MONEY_SOURCES } from "./money-lines.mjs";
import { coverBounds, isCovered } from "./opening-cover.mjs";
import { commissionTrial, dayAfterOf, devirPosTraceOf } from "./pos-commission.mjs";
import { createBankSettings } from "./settings.mjs";
import { assertLines, carryLines, openingLines, reclassLines } from "./voucher.mjs";
import { bankPassiveError, negativeConfirmed } from "./module-ref.mjs";
import { CHEQUE_SUB_NAMES, assertNoPendingCollections, chequeSubTrial } from "./collections.mjs";
import { mainOfSub } from "../cheque-gl.mjs";
import { canUser } from "../permissions.mjs";

// limit: hesabın limit alanı (plan §3.5 "KMH Limiti alanı" yalnız Vadesiz; §3.9 "KMH ya da kart limiti"; Kredi Hesabı'nda ekranın "Kredi Limiti" bilgi
// alanı — eksi bakiye denetimine girmez). Limit alanı olmayan türde 0'dan büyük limit 400 bank-limit (hakem K7).
export const ACCOUNT_KINDS = Object.freeze({
  demand: { label: "Vadesiz", forms: ["bank"], negativeOpening: true, limit: "KMH Limiti" },
  commercial: { label: "Ticari", forms: ["bank"] },
  time: { label: "Vadeli", forms: [] },
  fx: { label: "Döviz", forms: ["fx"] },
  loan: { label: "Kredi Hesabı", forms: [], limit: "Kredi Limiti" },
  card: { label: "Kredi Kartı", forms: ["card"], limit: "Kart Limiti" },
  other: { label: "Diğer", forms: ["bank"] },
});
/** ANLIK DURUM, Genel Bakış ve Birleşik Rapor'da aynı adlar (K10). */
export const K10_LABELS = Object.freeze({ realBank: "Gerçek Banka", posPending: "POS Bekleyen (Net)", posBlocked: "Blokeli POS", debt: "Kart ve Kredi Borcu", unassigned: "Hesabı Atanmamış Eski Hareketler" });
const POLICIES = ["warn", "block", "off"];
/** v2.2.0 (İz 2.2): hesabın kullanım işaretleri — gövde anahtarı → kolon. */
export const FLAG_COLUMNS = Object.freeze([
  ["useCard", "use_card"],
  ["useCheque", "use_cheque"],
  ["useNote", "use_note"],
  ["usePos", "use_pos"],
]);
const NOT_CONFIRMED = "Açılış bakiyesi doğrulanmadı; eksi bakiye denetimi kapalı.";
const BANK_FORM_KINDS = new Set(["demand", "commercial", "other"]);
const STATUSES = ["active", "passive"];
const SOURCE_TABLE = new Map(MONEY_SOURCES.map(source => [source.id, source.table]));
const CODE_RULE = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,29}$/u;
const ASCII = { Ç: "C", Ğ: "G", İ: "I", I: "I", Ö: "O", Ş: "S", Ü: "U" };
const fold = value => String(value || "").toLocaleUpperCase("tr-TR").replace(/[ÇĞİIÖŞÜ]/g, ch => ASCII[ch] || ch).replace(/[^A-Z0-9]/g, "");
const moneyText = minor => minorText(minor, "TRY");
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
const parseExtra = value => {
  try {
    return JSON.parse(value || "{}") || {};
  } catch {
    return {};
  }
};

/**
 * @param {{ store, bank, period, money, ledger: () => object, now? }} options  ledger: Ana Defter servisi (istek anında; Alt Hesap Mizanı)
 */
export function createBankAccounts({ store, bank, period, money, ledger, now = systemClock, fxEnabled = () => false, laterOk = () => false }) {
  const stamp = () => now().toISOString();
  const today = () => (period ? period.today() : now().toISOString().slice(0, 10));
  const lock = () => period?.lockedUntil?.() || "";
  const columnCache = new Map();
  const columnOf = (table, column) => {
    const key = `${table}.${column}`;
    if (!columnCache.has(key)) columnCache.set(key, store.all(`PRAGMA table_info(${table})`).some(item => item.name === column));
    return columnCache.get(key);
  };

  // ---------- Kartlar ----------
  const rowOf = (id, { deleted = false } = {}) => {
    const row = store.get("SELECT * FROM bank_accounts WHERE id = ?", String(id || ""));
    return row && (deleted || !row.deleted_at) ? row : null;
  };
  const mustRow = id => {
    const row = rowOf(id);
    if (!row) throw new HttpError(404, "Banka hesabı bulunamadı. Silinmiş ya da başka şirkete ait olabilir.", { code: "bank-account-missing" });
    return row;
  };
  const labelOf = row => `${row.bank_name} · ${row.name}`;
  const bankFormOk = row => Boolean(row) && !row.deleted_at && row.status === "active" && row.currency === "TRY" && BANK_FORM_KINDS.has(row.kind);
  /** Varsayılan hesabın / POS'un adı (Banka Ayarları'nda pasif seçim); silinmişse boş. */
  const defaultNameOf = (type, id) => {
    if (type === "pos") {
      const pos = store.get("SELECT code, name FROM pos_terminals WHERE id = ? AND deleted_at IS NULL", id);
      return pos ? `${pos.name} (${pos.code})` : "";
    }
    const row = rowOf(id);
    return row && !row.deleted_at ? `${labelOf(row)} (${row.code})` : "";
  };
  const settings = createBankSettings({ store, accountOk: id => bankFormOk(rowOf(id)), posOk: id => Boolean(store.get("SELECT 1 AS found FROM pos_terminals WHERE id = ? AND deleted_at IS NULL AND status = 'active'", id)), nameOf: defaultNameOf, laterOk });

  /** Etkin açılış: { eventId, no, date, amountMinor (hesabın para biriminde, işaretli), tryMinor (işaretli), direction, lines } ya da null. */
  function openingOf(id) {
    // Kısmi indeksten (idx_fin_events_opening): hesabın bütün olayları dolaşılmaz (1.000.000 harekette ~0,8 sn idi).
    const event = store.get("SELECT id, no, date, direction, amount_minor AS amountMinor, try_minor AS tryMinor FROM fin_events WHERE bank_ref = ? AND type = 'opening' AND +status = 'active' ORDER BY created_at DESC LIMIT 1", id);
    if (!event) return null;
    // GG2 (F3): tutar formdaki gibi işaretlenir. 102 ailesinde bakiye yönü (KMH'de eksi); kurumsal kart ve kredide açılıştaki BORÇ artıdır
    // (fişte 309/300 alacak, olay yönü "out"). Önceden kartta −5.000 dönüyordu: Hesap Detayı "Açılıştaki Borç −₺5.000", Açılışı Düzelt formu eksi
    // ön değerle açılıp "eksi olamaz" diyordu; değişiklik yokken de (−5.000 ≠ 5.000) ters kayıt + yeni açılış yazılıyordu.
    const kind = store.get("SELECT kind FROM bank_accounts WHERE id = ?", id)?.kind || "";
    const sign = KIND_GL[kind] && KIND_GL[kind] !== "102" ? 1 : event.direction === "out" ? -1 : 1;
    const lines = store.get("SELECT COUNT(*) AS n FROM bank_lines WHERE event_id = ?", event.id).n;
    return { eventId: event.id, no: event.no, date: event.date, amountMinor: sign * Number(event.amountMinor), tryMinor: sign * Number(event.tryMinor), direction: event.direction, lines: Number(lines) || 0 };
  }
  // Açılış zinciri (açılış fişleri ve ters kayıtları) hareket sayılmaz (lib/bank/checks.mjs accountSpan ile aynı tanım; burada yalnız düz biçim).
  const OPENING_CHAIN = "(e.type = 'opening' OR (e.type = 'reversal' AND EXISTS (SELECT 1 FROM fin_events o WHERE o.id = e.reversal_of AND o.type = 'opening')))";
  /** Hesaba bağlı hareketler (modül satırları + Banka Fişi satırları; açılış zinciri hariç): { count, first, last }. */
  function movementInfo(id) {
    return accountSpan(store, id);
  }
  /** Aynı tanımın düz (dizinsiz) biçimi: yalnız testlerin eşdeğerlik denetimi için (movementInfo ile her veride aynı sonucu verir). */
  function movementInfoPlain(id) {
    let count = 0;
    let first = "";
    let last = "";
    const take = row => {
      count += Number(row?.n) || 0;
      if (row?.first && (!first || row.first < first)) first = row.first;
      if (row?.last && (!last || row.last > last)) last = row.last;
    };
    for (const table of MODULE_TABLES) take(store.get(`SELECT COUNT(*) AS n, MIN(date) AS first, MAX(date) AS last FROM ${table} WHERE fin_ref = ? AND fin_ref <> ''`, id));
    take(store.get(`SELECT COUNT(*) AS n, MIN(e.date) AS first, MAX(e.date) AS last FROM bank_lines l CROSS JOIN fin_events e ON e.id = l.event_id WHERE l.ref = ? AND NOT ${OPENING_CHAIN}`, id));
    return { count, first, last };
  }
  // ---------- Devir Kapanışı sınırı ve kurulum kayıtları (GG2) ----------
  /**
   * Etkin en geç Devir Kapanışı günü (şirket bazında; '' = yok). Devir Kapanışı bir SINIRDIR: o günden önceki hesabı atanmamış eski hareketler
   * açılış bakiyelerinin içinde sayılıp 500'e kapanmıştır. Daha erken açılışlı bir hesabın sihirbazı onları yeniden kapatmaz, "Bu Hesaba Ata"
   * onları bağlamaz (bağlarsa aynı para hem kapanışta hem hesapta sayılırdı: 102.00 eksiye düşüyordu).
   */
  function carryBoundary() {
    return store.get("SELECT MAX(date) AS d FROM fin_events WHERE type = 'carry_close' AND +status = 'active'")?.d || "";
  }
  /** Hesabın etkin (geri alınmamış) en yeni kurulum kaydı: { ref, no } ya da null. */
  function activeSetupOf(id) {
    return store.get("SELECT j.ref, COALESCE(e.no, '') AS no FROM bank_jobs j LEFT JOIN fin_events e ON e.id = j.ref WHERE j.kind = 'setup' AND j.status = 'done' AND json_extract(j.payload_json, '$.accountId') = ? ORDER BY j.rowid DESC LIMIT 1", String(id || "")) || null;
  }
  /** Hesabın bekleyen planlı işlem sayısı (silinecek hesabın planı sahipsiz kalmasın; GG2 düşük bulgu). */
  const plannedCount = id => Number(store.get("SELECT COUNT(*) AS n FROM bank_plans WHERE status = 'planned' AND (bank_account_id = ? OR to_account_id = ?)", id, id)?.n) || 0;

  /**
   * Hesap bazında TL bakiyesi (tek kaynak, kuruş): id → kuruş. GG2 (1.000.000 hareket): her hesabın kendi saklanan toplamı (moneyLines refTotal;
   * hesabın indeksiyle, veri değişene kadar saklanır). Önceden bütün para satırları yol ve hesap bazında gruplanıyordu (Genel Bakış, rozet ve
   * Hesaplar istek başına ~4 sn; o sürede sunucu başka isteğe yanıt vermiyordu). Hesaba bağlı satırın yolu hesabın türüne uyar (kapı bank:ref);
   * bu yüzden hesabın toplamı = o hesabın yolundaki bakiye.
   */
  const balances = rows => {
    const out = new Map();
    for (const row of rows) out.set(row.id, money.refTotal({ ref: row.id }).cents);
    return out;
  };
  /** Döviz hesabının kendi para birimindeki bakiyesi (Banka Fişi satırları + 13b cari satırları; sent). */
  function fxBalanceOf(row, tlBalance) {
    if (row.currency === "TRY") return tlBalance;
    const lines = store.get("SELECT COALESCE(SUM(CASE side WHEN 'D' THEN fx_minor ELSE -fx_minor END), 0) AS n FROM bank_lines WHERE ref = ? AND role IN ('bank', 'card', 'loan')", row.id).n;
    const entries = store.get("SELECT COALESCE(SUM(CASE kind WHEN 'in' THEN fx_minor WHEN 'out' THEN -fx_minor ELSE 0 END), 0) AS n FROM account_entries WHERE fin_ref = ? AND fin_ref <> '' AND fx_currency <> ''", row.id).n;
    return Number(lines) + Number(entries);
  }
  /** v2.2.0 (İz 2.2–2.3): hesabın işaretleri, kartın bağlı bankası ve bankanın altındaki kartlar. rows: listedeki bütün satırlar (öneri ve kart listesi tek okumayla). */
  function linkView(row, { tl = null, rows = null } = {}) {
    const parent = row.parent_id ? (rows ? rows.find(item => item.id === row.parent_id) : null) || rowOf(row.parent_id, { deleted: true }) : null;
    const children = BANK_FORM_KINDS.has(row.kind) ? (rows ? rows.filter(item => item.parent_id === row.id && !item.deleted_at) : cardsOf(row.id)) : [];
    return {
      parentId: row.parent_id || "",
      parentLabel: parent ? labelOf(parent) : "",
      parentCode: parent?.code || "",
      parentActive: Boolean(parent && !parent.deleted_at && parent.status === "active"),
      cardLast4: row.card_last4 || "",
      useCard: Boolean(row.use_card),
      useCheque: Boolean(row.use_cheque),
      useNote: Boolean(row.use_note),
      usePos: Boolean(row.use_pos),
      cards: children.map(card => ({ id: card.id, code: card.code, name: card.name, label: labelOf(card), cardLast4: card.card_last4 || "", status: card.status, creditLimitMinor: Number(card.credit_limit_minor) || 0, debtMinor: -(tl?.has(card.id) ? tl.get(card.id) : money.refTotal({ ref: card.id }).cents), statementDay: card.statement_day, dueDay: card.due_day })),
      parentSuggestions: parentSuggestions(row, rows),
    };
  }
  function view(row, { tl = null, rows = null } = {}) {
    const confirmed = Boolean(row.balance_confirmed);
    // Hesabın toplamı (moneyLines refTotal; saklanır). Hesap listesinde hesapların toplamları bir kez okunur (tl).
    const balance = tl?.has(row.id) ? tl.get(row.id) : money.refTotal({ ref: row.id }).cents;
    const opening = openingOf(row.id);
    const moves = movementInfo(row.id);
    const policy = confirmed ? row.negative_policy || settings.read().negative.policy : "off";
    const locked = lock();
    return {
      id: row.id,
      code: row.code,
      gl: row.gl,
      glSub: row.gl_sub,
      kind: row.kind,
      kindLabel: ACCOUNT_KINDS[row.kind]?.label || row.kind,
      bankName: row.bank_name,
      name: row.name,
      label: labelOf(row),
      currency: row.currency,
      iban: row.iban,
      ibanText: row.iban ? ibanText(row.iban) : "",
      accountNo: row.account_no,
      branchName: row.branch_name,
      branchCode: row.branch_code,
      swift: row.swift,
      holder: row.holder,
      description: row.description,
      openingDate: row.opening_date,
      balanceConfirmed: confirmed,
      creditLimitMinor: Number(row.credit_limit_minor) || 0,
      negativePolicy: row.negative_policy,
      policy,
      policyNote: confirmed ? "" : NOT_CONFIRMED,
      statementDay: row.statement_day,
      dueDay: row.due_day,
      showOnInvoice: Boolean(row.show_on_invoice),
      status: row.status,
      position: row.position,
      // hasLines: sıfır açılış satırsızdır; satırsız açılışın yerine ilk açılışı girmek ters kayıt yazmaz (bank.cancel istemez; GG2 düşük bulgu).
      opening: opening ? { eventId: opening.eventId, no: opening.no, date: opening.date, amountMinor: opening.amountMinor, tryMinor: opening.tryMinor, direction: opening.direction, hasLines: opening.lines > 0 } : null,
      // Kurulum Sihirbazı kaydı (etkin): hesap silinmez, açılış tarihi değişmez (önce Kurulum Geçmişi → Geri Al).
      setupNo: activeSetupOf(row.id)?.no || "",
      // Açılış kilitli dönemde: Açılışı Düzelt ve (açılışlı) Sil ekranda pasif, nedeni yanında (sunucu yine 409 verir).
      openingLocked: Boolean(opening && locked && opening.date <= locked),
      lockedUntil: locked,
      balanceMinor: balance,
      fxBalanceMinor: fxBalanceOf(row, balance),
      movementCount: moves.count,
      firstMovementDate: moves.first,
      lastMovementDate: moves.last,
      deletable: moves.count === 0 && !activeSetupOf(row.id) && !plannedCount(row.id) && !cardsOf(row.id).length && !openChequeCount(row.id),
      plannedCount: plannedCount(row.id),
      openChequeCount: openChequeCount(row.id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      ...linkView(row, { tl, rows }),
    };
  }

  /**
   * Hesap Detayı'ndaki son hareketler (tek kaynaktan; açılış ve ters kayıtları dahil, en yenisi önce): işaretli tutar, açıklama ("ABC Ltd. ·
   * Tahsilat"), İşlem No. Başka hesabın satırı gelmez (ref süzgeci).
   */
  const RECENT_LABELS = { payment: ["Kayıt Tahsilatı", "Kayıt Tahsilatı"], manual: ["Kasadan Bankaya", "Bankadan Kasaya"], account: ["Tahsilat", "Ödeme"], bank: ["Banka Hareketi", "Banka Hareketi"], plan: ["Taksit Tahsilatı", "Taksit Ödemesi"] };
  // v2.1.0 Aşama 4 (1.000.000 hareket ölçümü): son hareketler hesabın bütün satırları okunmadan bulunur — işlem başlığı dizininden (hesap, tarih)
  // en yeni `limit` olayın tarihi, o tarih ve sonrasındaki olayların satırları tek kaynaktan; sıralama ve kesim önceki gibi (tarih, giriş zamanı).
  // Toplam satır sayısı moneyLines refTotal'ından (saklanır).
  const POSTED = `+status IN ('active', 'reversed') AND +try_minor > 0 AND +type NOT IN (${[...NON_MONEY_TYPES].map(type => `'${type}'`).join(", ")})`;
  function recentEvents(id, limit) {
    const boundary = store.get(
      `SELECT date FROM (SELECT * FROM (SELECT date, id FROM fin_events WHERE bank_ref = ?1 AND ${POSTED} ORDER BY date DESC, id DESC LIMIT ?2)
         UNION ALL SELECT * FROM (SELECT date, id FROM fin_events WHERE counter_ref = ?1 AND counter_ref <> '' AND ${POSTED} ORDER BY date DESC, id DESC LIMIT ?2)
         ORDER BY date DESC, id DESC LIMIT ?2) ORDER BY date LIMIT 1`,
      id, limit,
    );
    if (!boundary) return [];
    return store.all(`SELECT id FROM fin_events WHERE bank_ref = ?1 AND date >= ?2 AND ${POSTED} UNION SELECT id FROM fin_events WHERE counter_ref = ?1 AND counter_ref <> '' AND date >= ?2 AND ${POSTED}`, id, boundary.date).map(item => item.id);
  }
  // cards: false → Taksit Kartlarını Görme yetkisi yok, kartın adı yazılmaz.
  function recent(row, { limit = 20, cards = true } = {}) {
    const count = Math.max(1, limit);
    const events = recentEvents(row.id, count);
    const list = events.length ? money.lines({ ref: row.id, events }) : [];
    const shown = list.slice(-count).reverse();
    const ids = [...new Set(shown.map(line => line.event_id).filter(Boolean))];
    const numbers = new Map(ids.length ? store.all("SELECT id, no FROM fin_events WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)).map(item => [item.id, item.no]) : []);
    const items = shown.map(line => {
      const shaped = money.shape(line);
      const label = RECENT_LABELS[shaped.source]?.[line.kind === "in" ? 0 : 1] || "";
      const party = shaped.accountName || (cards && shaped.planName) || shaped.caseTitle || "";
      const description = label ? [party, label, shaped.description].filter(Boolean).join(" · ") : shaped.description || "";
      return { id: line.id, source: shaped.source, date: line.date, signedMinor: (line.kind === "in" ? 1 : -1) * Number(line.cents), description, eventId: line.event_id || "", eventNo: numbers.get(line.event_id) || "", internal: Boolean(Number(line.internal)) };
    });
    return { items, total: money.refTotal({ ref: row.id }).count };
  }

  // ---------- Kurulum Sihirbazı: ilk girişte bir kez (kişi ve şirket bazında) ----------
  // Sihirbazı kapatan kişide Banka penceresi yeniden açılınca kendiliğinden gelmez; Genel Bakış'ta "Kurulumu Tamamla" kalır. Ayar şirketin
  // veri tabanındadır: başka şirkette ve başka kişide sihirbaz yine ilk girişte gelir.
  const dismissKey = user => `bank.setup.dismissed.${user.id}`;
  const setupDismissed = user => Boolean(store.setting(dismissKey(user), ""));
  function dismissSetup(user) {
    if (!setupDismissed(user)) store.setSetting(dismissKey(user), stamp(), user.id);
    return { dismissed: true };
  }

  // ---------- Girdi ----------
  const requiredName = (value, label) => {
    const out = limited(value, 120, label);
    if (!out) throw new HttpError(400, `${label} gerekli.`, { code: "bank-name-required", field: label });
    return out;
  };
  function currencyOf(value) {
    const code = text(value, "TRY").toUpperCase() || "TRY";
    if (!Object.hasOwn(CURRENCY_DIGITS, code)) throw new HttpError(400, `Para birimi desteklenmiyor (${code.slice(0, 10)}). Desteklenenler: ${Object.keys(CURRENCY_DIGITS).join(", ")}.`, { code: "currency-unsupported", field: "currency" });
    return code;
  }
  /** Tür ve para birimi kuralı (§3.5): TL dışında 102 ailesi Döviz olur; Döviz türü TL olamaz; kredi, kart ve vadeli yalnız TL. */
  function kindCurrency(kindValue, currencyValue) {
    let kind = text(kindValue);
    if (!Object.hasOwn(ACCOUNT_KINDS, kind)) throw new HttpError(400, "Hesap türü Vadesiz, Ticari, Vadeli, Döviz, Kredi Hesabı, Kredi Kartı ya da Diğer olmalı.", { code: "bank-kind", field: "kind" });
    const currency = currencyOf(currencyValue);
    // GG2 (orta; kullanıcı kararı "Ertelenenler 2.1.0'da GÖRÜNMEZ"): döviz hesabı, kuru ve değerlemesiyle birlikte sonraki sürümde (Aşama 13).
    // Bu sürümde yalnız TL hesap açılır; döviz hesabı testlerde (config.fxEnabled) açılır.
    if (currency !== "TRY" && !fxEnabled()) throw new HttpError(400, "Döviz hesabı bu sürümde açılmaz; yalnız TL hesap açılır.", { code: "bank-currency-later", field: "currency" });
    if (currency !== "TRY" && BANK_FORM_KINDS.has(kind)) kind = "fx";
    if (kind === "fx" && currency === "TRY") throw new HttpError(400, "Döviz hesabının para birimi TL olamaz; TL hesap için Vadesiz ya da Ticari seçin.", { code: "bank-currency", field: "currency" });
    if (["loan", "card", "time"].includes(kind) && currency !== "TRY") throw new HttpError(400, `${ACCOUNT_KINDS[kind].label} yalnız TL olabilir.`, { code: "bank-currency", field: "currency" });
    return { kind, currency };
  }
  function ibanOf(value, exceptId = "") {
    const iban = normalizeIban(value);
    if (!iban) return "";
    if (!isValidIban(iban)) throw new HttpError(400, "IBAN geçersiz: TR ile başlayan 26 karakter olmalı ve denetim haneleri tutmalı.", { code: "iban-invalid", field: "iban" });
    const clash = store.get("SELECT code, bank_name AS bankName, name FROM bank_accounts WHERE iban = ? AND deleted_at IS NULL AND id <> ?", iban, exceptId);
    if (clash) throw new HttpError(409, `Bu IBAN başka bir hesapta kayıtlı (${clash.code} · ${clash.bankName} · ${clash.name}).`, { code: "bank-iban-exists", field: "iban" });
    return iban;
  }
  const codeTaken = (code, exceptId = "") => Boolean(store.get("SELECT 1 AS found FROM bank_accounts WHERE code = ? COLLATE NOCASE AND deleted_at IS NULL AND id <> ?", code, exceptId));
  function codeShape(value) {
    const code = limited(value, 30, "Hesap Kodu");
    if (!CODE_RULE.test(code)) throw new HttpError(400, "Hesap Kodu harf ya da rakamla başlamalı; en çok 30 karakter (harf, rakam, boşluk, nokta, tire).", { code: "bank-code", field: "code" });
    return code;
  }
  function codeOf(value, exceptId = "") {
    const code = codeShape(value);
    if (codeTaken(code, exceptId)) throw new HttpError(409, `${code} kodu başka bir hesapta kullanılıyor; Hesap Kodu tekil olmalı.`, { code: "bank-code-exists", field: "code" });
    return code;
  }
  /** Önerilen kod: bankanın ilk 3 harfi + para birimi/tür (ZIR-TL, GAR-KART, ZIR-USD); doluysa -2, -3 … */
  function suggestCode(bankName, kind, currency) {
    const base = `${fold(bankName).slice(0, 3) || "BNK"}-${kind === "card" ? "KART" : kind === "loan" ? "KREDI" : kind === "time" ? "VADELI" : currency === "TRY" ? "TL" : currency}`;
    if (!codeTaken(base)) return base;
    for (let n = 2; n < 1000; n += 1) if (!codeTaken(`${base}-${n}`)) return `${base}-${n}`;
    return `${base}-${randomUUID().slice(0, 6).toUpperCase()}`;
  }
  const dayOf = (value, label) => {
    if (value === undefined || value === null || value === "") return 0;
    const number = Number(value);
    if (!Number.isInteger(number) || number < 0 || number > 31) throw new HttpError(400, `${label} 1–31 arasında bir gün olmalı (boş: yok).`, { code: "bank-day", field: label });
    return number;
  };
  function policyOf(value) {
    const policy = text(value);
    if (policy && !POLICIES.includes(policy)) throw new HttpError(400, "Eksi bakiye denetimi Uyar, Engelle ya da Kontrol Yok olmalı (boş: Banka Ayarları'ndaki).", { code: "bank-negative-policy", field: "negativePolicy" });
    return policy;
  }
  // ---------- v2.2.0 İz 2: kullanım işaretleri, kartın bağlı bankası ve son 4 hanesi ----------
  /**
   * Kullanım işaretleri (2.2): Kredi Kartı Kullan (altına kurumsal kart eklenir), Çek Kullan (verilen çekin Çek Hesabı seçicisinde), Senet Kullan
   * (verilen senedin ödeme hesabı önerisinde), POS Kullan (altına POS tanımlanır; POS'un kendisi POS izinde). Yalnız havale alan hesap türünde
   * (Vadesiz, Ticari, Diğer — TL): vadeli, kredi, kart ve döviz hesabında işaret 400 bank-flag-kind. Eski hesaplarda hepsi kapalı (göç 21).
   */
  function flagsOf(body, kind, current = null) {
    const out = {};
    for (const [key, column] of FLAG_COLUMNS) {
      const value = body?.[key];
      if (value === undefined || value === null) {
        out[column] = current ? Number(current[column]) || 0 : 0;
        continue;
      }
      out[column] = value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;
    }
    const any = FLAG_COLUMNS.some(([, column]) => out[column]);
    if (any && !BANK_FORM_KINDS.has(kind)) {
      throw new HttpError(400, `${ACCOUNT_KINDS[kind]?.label || kind} hesapta Kredi Kartı / Çek / Senet / POS Kullan işareti olmaz; bu işaretler yalnız Vadesiz, Ticari ya da Diğer TL hesapta seçilir.`, { code: "bank-flag-kind", field: "flags" });
    }
    return out;
  }
  /** Kartın son 4 hanesi (2.3): '' ya da tam 4 rakam; yalnız Kurumsal Kredi Kartı'nda (kart numarasının tamamı saklanmaz, plan §9.2/10). */
  function last4Of(value, kind) {
    const raw = value === undefined || value === null ? "" : String(value).replace(/\s+/g, "");
    if (!raw) return "";
    if (kind !== "card") throw new HttpError(400, "Son 4 hane yalnız kredi kartında girilir.", { code: "bank-card-last4", field: "cardLast4" });
    if (!/^\d{4}$/.test(raw)) throw new HttpError(400, "Kartın son 4 hanesi 4 rakam olmalı (ör. 1234); kart numarasının tamamı yazılmaz.", { code: "bank-card-last4", field: "cardLast4" });
    return raw;
  }
  /**
   * Kartın bağlı olduğu banka hesabı (2.3): etkin, silinmemiş, TL Vadesiz/Ticari/Diğer. Yoksa 404; pasif, başka tür ya da kendisi 400. Kartın
   * banka adı bu hesaptan gelir ("Yapı Kredi · World"); hesabın "Kredi Kartı Kullan" işareti kart eklenince kendiliğinden açılır.
   */
  function parentOf(id, { except = "" } = {}) {
    const row = rowOf(id);
    if (!row) throw new HttpError(404, "Kartın bağlanacağı banka hesabı bulunamadı. Silinmiş ya da başka şirkete ait olabilir.", { code: "bank-account-missing", field: "parentId" });
    if (except && row.id === except) throw new HttpError(400, "Kart kendisine bağlanamaz; bir banka hesabı seçin.", { code: "bank-parent-invalid", field: "parentId" });
    if (row.status !== "active") throw new HttpError(400, `${labelOf(row)} pasif; kart etkin bir banka hesabının altına eklenir (önce Etkinleştir).`, { code: "bank-parent-invalid", field: "parentId", accountId: row.id });
    if (!bankFormOk(row)) throw new HttpError(400, `${labelOf(row)} ${ACCOUNT_KINDS[row.kind]?.label || row.kind} hesap; kredi kartı yalnız Vadesiz, Ticari ya da Diğer TL banka hesabının altına eklenir.`, { code: "bank-parent-invalid", field: "parentId", accountId: row.id });
    return row;
  }
  /** Banka hesabının altındaki (silinmemiş) kurumsal kartlar. */
  const cardsOf = id => store.all("SELECT * FROM bank_accounts WHERE parent_id = ? AND parent_id <> '' AND deleted_at IS NULL ORDER BY position, created_at", String(id || ""));
  /** Hesaba bağlı açık (ödenmemiş) verilen çek/senet sayısı (hesap silinmesin; 2.5). */
  const openChequeCount = id =>
    store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'cheques'") && columnOf("cheques", "bank_account_id")
      ? Number(store.get("SELECT COUNT(*) AS n FROM cheques WHERE bank_account_id = ? AND deleted_at IS NULL AND direction = 'out' AND status = 'pending'", String(id || "")).n) || 0
      : 0;
  /** Hesaba bağlı etkin POS sayısı (POS Kullan işareti kapatılmasın; POS izi pos_terminals'a yazar). */
  const posCount = id => Number(store.get("SELECT COUNT(*) AS n FROM pos_terminals WHERE bank_account_id = ? AND deleted_at IS NULL", String(id || ""))?.n) || 0;
  /**
   * Eski (bağsız) kart için öneri (2.3): aynı bankanın etkin havale hesapları — banka adı (Türkçe harfler sadeleştirilip) aynı ya da biri öbürüyle
   * başlıyor ("Garanti BBVA" ↔ "Garanti"). Kendiliğinden bağlanmaz; kullanıcı "Bağla" der (PUT parentId).
   */
  function parentSuggestions(row, rows = null) {
    if (row.kind !== "card" || row.parent_id) return [];
    const name = fold(row.bank_name);
    if (name.length < 3) return [];
    const list = rows || store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL ORDER BY position, created_at");
    return list
      .filter(item => item.id !== row.id && bankFormOk(item))
      .filter(item => {
        const other = fold(item.bank_name);
        return other.length >= 3 && (other === name || other.startsWith(name) || name.startsWith(other));
      })
      .map(item => ({ id: item.id, code: item.code, label: labelOf(item) }));
  }
  const limitOf = value => (value === undefined || value === null || value === "" ? 0 : parseMinor(value, { label: "Limit", allowZero: true }));
  /**
   * Hakem K7 (plan §3.5): limit yalnız limit alanı olan türde (ACCOUNT_KINDS[].limit: Vadesiz KMH, kart, kredi). Önceden API Ticari, Diğer, Vadeli ve
   * Döviz hesapta da KMH saklıyor, eksi bakiye denetimi (vouchers.mjs) onu sayıyordu.
   */
  function kindLimit(kind, minor) {
    if (minor > 0 && !ACCOUNT_KINDS[kind]?.limit) throw new HttpError(400, `${ACCOUNT_KINDS[kind]?.label || kind} hesapta limit (KMH) olmaz; KMH Limiti yalnız Vadesiz hesapta, kart limiti Kredi Kartı'nda girilir.`, { code: "bank-limit", field: "creditLimit" });
    return minor;
  }
  /** Bilgi alanları (kartın parası ve türü değil). */
  function infoOf(body, current = {}) {
    const pick = (key, column, max, label) => (body[key] === undefined ? current[column] ?? "" : limited(body[key], max, label));
    return {
      account_no: pick("accountNo", "account_no", 40, "Hesap No"),
      branch_name: pick("branchName", "branch_name", 120, "Şube"),
      branch_code: pick("branchCode", "branch_code", 20, "Şube Kodu"),
      swift: pick("swift", "swift", 20, "SWIFT"),
      holder: pick("holder", "holder", 120, "Hesap Sahibi"),
      description: pick("description", "description", 500, "Açıklama"),
      statement_day: body.statementDay === undefined ? current.statement_day ?? 0 : dayOf(body.statementDay, "Ekstre Kesim Günü"),
      due_day: body.dueDay === undefined ? current.due_day ?? 0 : dayOf(body.dueDay, "Son Ödeme Günü"),
      show_on_invoice: body.showOnInvoice === undefined ? current.show_on_invoice ?? 0 : body.showOnInvoice ? 1 : 0,
    };
  }

  // ---------- Açılış girdisi ----------
  /** { date, amount (hesabın para biriminde, işaretli), tryMinor (işaretli), rateE6, rateSource, confirmed } */
  function openingInput(input = {}, account, { confirmedDefault = false } = {}) {
    const body = input && typeof input === "object" ? input : {};
    const date = period ? period.movementDate(body, { field: "date", label: "Açılış Tarihi" }) : today();
    const raw = body.amount === undefined || body.amount === null || body.amount === "" ? "0" : body.amount;
    const amount = parseMinor(raw, { currency: account.currency, label: "Açılış Bakiyesi", allowZero: true, allowNegative: Boolean(ACCOUNT_KINDS[account.kind]?.negativeOpening) });
    let tryMinor = amount;
    let rateE6 = 1_000_000;
    let rateSource = "";
    if (account.currency !== "TRY" && amount) {
      rateE6 = parseRate(body.rate, { label: "Açılış Kuru" });
      tryMinor = mulRate(amount, rateE6, { from: account.currency, to: "TRY" });
      if (!tryMinor) throw new HttpError(400, "Açılışın TL karşılığı sıfır çıktı; kuru ya da tutarı denetleyin.", { code: "amount-range", field: "amount" });
      rateSource = "manual";
    }
    const confirmed = body.confirmed === undefined ? confirmedDefault : Boolean(body.confirmed);
    return { date, amount, tryMinor, rateE6, rateSource, confirmed };
  }
  const accountShape = row => ({ id: row.id, kind: row.kind, gl: row.gl, glSub: row.gl_sub, currency: row.currency });
  // Açılış fişi (bank.post'un write geri çağrısında).
  function writeOpening(row, opening) {
    const lines = openingLines(accountShape(row), { amount: opening.amount, tryMinor: opening.tryMinor, rateE6: opening.rateE6, rateSource: opening.rateSource });
    if (lines.length) assertLines(lines);
    return bank.voucher({ type: "opening", date: opening.date, bankRef: row.id, currency: row.currency, description: `Açılış Bakiyesi · ${labelOf(row)}` }, lines);
  }
  /** Yeni açılışın tarihi hesabın ilk hareketinden sonra olamaz (§3.8). Bankaya tahsile verilen evrak da hesabın hareketidir (para satırı
   * olmasa da; doğrulama T8/D5: tahsile verme hesabın açılışından önce olamaz). */
  function assertBeforeFirst(id, date) {
    const { first } = movementInfo(id);
    if (first && date > first) throw new HttpError(409, `Açılış tarihi hesabın ilk hareketinden (${first.split("-").reverse().join(".")}) sonra olamaz. Açılış, o günün başındaki bakiyedir.`, { code: "bank-opening-after-first", firstMovement: first });
    const given = store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'cheque_collections'") ? store.get("SELECT MIN(given_date) AS d FROM cheque_collections WHERE bank_account_id = ?", id)?.d || "" : "";
    if (given && date > given) throw new HttpError(409, `Açılış tarihi, bu hesaba tahsile verilen ilk evrakın veriliş tarihinden (${given.split("-").reverse().join(".")}) sonra olamaz.`, { code: "bank-opening-after-first", firstMovement: given });
  }

  // ---------- Hesap aç, düzelt, durum, sil ----------
  function create(user, body = {}, { requestId = "" } = {}) {
    // v2.2.0 (İz 2.3): kurumsal kart bankanın içinden açılır (parentId: kartın bağlı banka hesabı). Bankasız kart (2.1.0'ın API yolu) geriye
    // uyumlu kalır: para kuralı aynıdır (309.NN), ekran yalnız bankanın içinden açar (karar: raporda).
    const parentId = text(body.parentId);
    const parent = parentId ? parentOf(parentId) : null;
    if (parent && text(body.kind || "card") !== "card") throw new HttpError(400, "Banka hesabının altına yalnız kredi kartı eklenir.", { code: "bank-parent-kind", field: "kind" });
    const bankName = parent ? parent.bank_name : requiredName(body.bankName, "Banka Adı");
    const name = requiredName(body.name, parent ? "Kart Adı" : "Hesap Adı");
    const { kind, currency } = kindCurrency(body.kind || (parent ? "card" : "demand"), body.currency);
    const flags = flagsOf(body, kind);
    const cardLast4 = last4Of(body.cardLast4, kind);
    const iban = normalizeIban(body.iban);
    if (iban && !isValidIban(iban)) ibanOf(iban);
    const code = text(body.code);
    if (code) codeShape(code);
    const info = infoOf(body);
    const creditLimit = kindLimit(kind, limitOf(body.creditLimit));
    const negativePolicy = policyOf(body.negativePolicy);
    const id = `bacc-${randomUUID()}`;
    const draft = { id, kind, currency, gl: KIND_GL[kind], gl_sub: "" };
    const opening = openingInput(body.opening, draft);
    const result = bank.post({
      user, module: "bank", op: "create", requestId, scope: "bank.account.create", body,
      write: () => {
        // Tekillik denetimleri işlemin içinde (aynı anda iki istek; istek kimliğiyle yinelenen istek önce yanıtını alır).
        ibanOf(iban);
        const finalCode = code ? codeOf(code) : suggestCode(bankName, kind, currency);
        const gl = KIND_GL[kind];
        const used = store.all("SELECT gl_sub AS sub FROM bank_accounts WHERE gl = ?", gl).map(row => Number(String(row.sub).split(".")[1]) || 0);
        const glSub = `${gl}.${String(Math.max(0, ...used) + 1).padStart(2, "0")}`;
        const position = Number(store.get("SELECT COALESCE(MAX(position), 0) AS n FROM bank_accounts").n) + 1;
        // Bağlı banka işlemin içinde yeniden okunur (aynı anda silinen/pasife alınan hesaba kart eklenmesin).
        const linked = parent ? parentOf(parent.id) : null;
        store.run(
          `INSERT INTO bank_accounts (id, code, gl, gl_sub, kind, bank_name, name, currency, iban, account_no, branch_name, branch_code, swift, holder, description, opening_date,
             balance_confirmed, credit_limit_minor, negative_policy, statement_day, due_day, show_on_invoice, status, position, parent_id, card_last4, use_card, use_cheque, use_note, use_pos, created_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          id, finalCode, gl, glSub, kind, linked ? linked.bank_name : bankName, name, currency, iban, info.account_no, info.branch_name, info.branch_code, info.swift, info.holder, info.description, opening.date,
          opening.confirmed ? 1 : 0, creditLimit, negativePolicy, info.statement_day, info.due_day, info.show_on_invoice, position, linked?.id || "", cardLast4, flags.use_card, flags.use_cheque, flags.use_note, flags.use_pos, user.id, stamp(),
        );
        // Kart eklenen bankanın "Kredi Kartı Kullan" işareti kendiliğinden açılır (kart listesi hesabın altında görünsün).
        if (linked && !linked.use_card) store.run("UPDATE bank_accounts SET use_card = ?, updated_by = ?, updated_at = ? WHERE id = ?", 1, user.id, stamp(), linked.id);
        const row = rowOf(id);
        const event = writeOpening(row, opening);
        return { id, eventNo: event.no };
      },
      audit: { type: "bank.account.created", entityId: id, payload: { code: code || "(önerilen)", bankName: parent ? parent.bank_name : bankName, name, kind, currency, iban: iban ? `${iban.slice(0, 4)}…${iban.slice(-4)}` : "", ...(parent ? { parentId: parent.id, parentUseCard: { previous: Boolean(parent.use_card), next: true } } : {}), ...(cardLast4 ? { cardLast4 } : {}), flags: { useCard: Boolean(flags.use_card), useCheque: Boolean(flags.use_cheque), useNote: Boolean(flags.use_note), usePos: Boolean(flags.use_pos) }, opening: { date: opening.date, amountMinor: opening.amount, tryMinor: opening.tryMinor, confirmed: opening.confirmed } } },
    });
    if (result?.replayed) return { replayed: true, refId: result.refId, account: rowOf(result.refId) ? view(rowOf(result.refId)) : null };
    return view(rowOf(id));
  }

  function update(user, id, body = {}) {
    const row = mustRow(id);
    const next = { ...row };
    // v2.2.0 (İz 2.3): kartın bağlı bankası değişebilir (eski kartı bankasına bağlama önerisi; başka bankaya taşıma); '' bağı kaldırır.
    if (body.parentId !== undefined) {
      const wanted = text(body.parentId);
      if (wanted && row.kind !== "card") throw new HttpError(400, "Bağlı banka hesabı yalnız kredi kartında seçilir.", { code: "bank-parent-kind", field: "parentId" });
      if (wanted !== (row.parent_id || "")) {
        const parent = wanted ? parentOf(wanted, { except: row.id }) : null;
        next.parent_id = parent?.id || "";
        if (parent) next.bank_name = parent.bank_name;
      }
    }
    // Bağlı kartın banka adı bankasından gelir (başka bankaya taşımak için Bağlı Banka Hesabı değişir).
    const linkedParent = next.parent_id ? rowOf(next.parent_id) : null;
    if (body.bankName !== undefined) {
      const wantedName = requiredName(body.bankName, "Banka Adı");
      if (linkedParent && wantedName !== linkedParent.bank_name) throw new HttpError(400, `Kartın banka adı bağlı olduğu hesaptan gelir (${linkedParent.bank_name}); başka bankanın kartıysa Bağlı Banka Hesabı'nı değiştirin.`, { code: "bank-card-bank-name", field: "bankName" });
      next.bank_name = wantedName;
    }
    if (body.name !== undefined) next.name = requiredName(body.name, row.kind === "card" && next.parent_id ? "Kart Adı" : "Hesap Adı");
    if (body.cardLast4 !== undefined) next.card_last4 = last4Of(body.cardLast4, row.kind);
    if (body.code !== undefined) next.code = codeOf(body.code, row.id);
    if (body.iban !== undefined) next.iban = ibanOf(body.iban, row.id);
    Object.assign(next, infoOf(body, row));
    if (body.creditLimit !== undefined) next.credit_limit_minor = limitOf(body.creditLimit);
    if (body.negativePolicy !== undefined) next.negative_policy = policyOf(body.negativePolicy);
    if (body.balanceConfirmed !== undefined) next.balance_confirmed = body.balanceConfirmed ? 1 : 0;
    if (body.position !== undefined) {
      const position = Number(body.position);
      if (!Number.isInteger(position) || position < 0 || position > 100000) throw new HttpError(400, "Sıra 0 ya da artı tamsayı olmalı.", { code: "bank-position", field: "position" });
      next.position = position;
    }
    let reopen = null;
    if (body.kind !== undefined || body.currency !== undefined) {
      const { kind, currency } = kindCurrency(body.kind ?? (row.kind === "fx" ? "demand" : row.kind), body.currency ?? row.currency);
      if (kind !== row.kind || currency !== row.currency) {
        if (KIND_GL[kind] !== row.gl) throw new HttpError(409, `${ACCOUNT_KINDS[row.kind].label} hesap ${ACCOUNT_KINDS[kind].label} türüne çevrilemez (ana ve alt hesap kodu değişmez). Yeni hesap açın.`, { code: "bank-kind-family", field: "kind" });
        const opening = openingOf(row.id);
        if (movementInfo(row.id).count || opening?.lines) throw new HttpError(409, "Bu hesabın hareketi ya da açılış bakiyesi var; türü ve para birimi değiştirilemez. Yeni hesap açın.", { code: "bank-account-has-movements" });
        // v2.2.0 (§3.14): tahsildeki evrakın hesabı tahsile uygun kalmalı (tahsil o hesaba yazılır).
        assertNoPendingCollections(store, row.id, "türü ve para birimi değiştirilemez");
        next.kind = kind;
        next.currency = currency;
        // Hakem K7: limit alanı olmayan türe çevrilen hesabın limiti sıfırlanır (KMH'li Vadesiz → Ticari'de gizli KMH Engelle'yi atlatıyordu;
        // ekran Ticari'de limit göndermez). Tür yalnız hareketsiz ve açılışı sıfır hesapta değişir: bakiye 0, KMH'ye dayanan eksi yoktur.
        if (!ACCOUNT_KINDS[kind].limit && body.creditLimit === undefined) next.credit_limit_minor = 0;
        // Sıfır açılışın para birimi yenilenir (satırsız açılış iptal, yenisi yeni para biriminde).
        if (opening) reopen = opening;
      }
    }
    if (body.creditLimit !== undefined || next.kind !== row.kind) kindLimit(next.kind, Number(next.credit_limit_minor) || 0);
    // v2.2.0 (İz 2.2): kullanım işaretleri. Havale alan türden başka türe çevrilen (hareketsiz) hesabın işaretleri kalkar; altında kart varsa 409.
    const kindChanged = next.kind !== row.kind;
    if (kindChanged && !BANK_FORM_KINDS.has(next.kind)) {
      const cards = cardsOf(row.id).length;
      if (cards) throw new HttpError(409, `Bu hesabın altında ${cards} kredi kartı var; ${ACCOUNT_KINDS[next.kind].label} türüne çevrilemez. Önce kartları başka banka hesabına bağlayın.`, { code: "bank-account-has-cards", count: cards, field: "kind" });
      for (const [, column] of FLAG_COLUMNS) next[column] = 0;
    }
    if (FLAG_COLUMNS.some(([key]) => body[key] !== undefined)) Object.assign(next, flagsOf(body, next.kind, next));
    if (row.use_card && !next.use_card) {
      const cards = cardsOf(row.id).length;
      if (cards) throw new HttpError(409, `Bu hesabın altında ${cards} kredi kartı var; "Kredi Kartı Kullan" kapatılamaz. Önce kartları başka banka hesabına bağlayın ya da silin.`, { code: "bank-flag-in-use", count: cards, field: "useCard" });
    }
    if (row.use_pos && !next.use_pos) {
      const pos = posCount(row.id);
      if (pos) throw new HttpError(409, `Bu hesaba bağlı ${pos} POS var; "POS Kullan" kapatılamaz. Önce POS'ları başka hesaba bağlayın ya da silin.`, { code: "bank-flag-in-use", count: pos, field: "usePos" });
    }
    // Bağlı banka (taşımada yeni banka) "Kredi Kartı Kullan" kendiliğinden açılır; bankanın adı değişince altındaki kartların banka adı da değişir.
    const newParent = next.parent_id && next.parent_id !== row.parent_id ? rowOf(next.parent_id) : null;
    const cascade = BANK_FORM_KINDS.has(row.kind) && next.bank_name !== row.bank_name ? cardsOf(row.id) : [];
    const changed = Object.keys(next).filter(key => next[key] !== row[key]);
    if (!changed.length) return view(row);
    const previous = Object.fromEntries(changed.map(key => [key, row[key]]));
    bank.post({
      user, module: "bank", op: "update", prev: previous,
      write: () => {
        if (newParent) parentOf(newParent.id, { except: row.id });
        const columns = [...changed, "updated_by", "updated_at"];
        const values = [...changed.map(key => next[key]), user.id, stamp()];
        store.run(`UPDATE bank_accounts SET ${columns.map(key => `${key} = ?`).join(", ")} WHERE id = ?`, ...values, row.id);
        if (newParent && !newParent.use_card) store.run("UPDATE bank_accounts SET use_card = ?, updated_by = ?, updated_at = ? WHERE id = ?", 1, user.id, stamp(), newParent.id);
        for (const card of cascade) store.run("UPDATE bank_accounts SET bank_name = ?, updated_by = ?, updated_at = ? WHERE id = ?", next.bank_name, user.id, stamp(), card.id);
        if (reopen) {
          bank.cancelBare(reopen.eventId);
          writeOpening(rowOf(row.id), { date: reopen.date, amount: 0, tryMinor: 0, rateE6: 1_000_000, rateSource: "" });
        }
        return { id: row.id };
      },
      audit: { type: "bank.account.updated", entityId: row.id, payload: { previous, next: Object.fromEntries(changed.map(key => [key, next[key]])), ...(newParent && !newParent.use_card ? { parentUseCard: { id: newParent.id, previous: false, next: true } } : {}), ...(cascade.length ? { cardsRenamed: cascade.map(card => ({ id: card.id, previous: card.bank_name, next: next.bank_name })) } : {}) } },
    });
    return view(rowOf(row.id));
  }

  function setStatus(user, id, status) {
    const row = mustRow(id);
    if (!STATUSES.includes(status)) throw new HttpError(400, "Hesap durumu Etkin ya da Pasif olmalı.", { code: "bank-status", field: "status" });
    if (row.status === status) return view(row);
    // v2.2.0 (§3.14): tahsildeki evrakın hesabı pasife alınmaz (tahsil o hesaba yazılır; pasif hesaba hareket girilmez).
    if (status !== "active") assertNoPendingCollections(store, row.id, "pasife alınamaz");
    // Eleştirmen E-4 (plan §4.6): POS satışının bekleyen kalemleri valör günü satışın hesap kopyasına (pos_sales.bank_account_id) yazılır — o hesap
    // pasife alınırsa para pasif hesaba sessizce geçerdi. Önce POS → Bekleyenleri Yeni Hesaba Taşı.
    if (status !== "active") {
      const waiting = store.get("SELECT COUNT(DISTINCT s.id) AS n FROM pos_items i JOIN pos_sales s ON s.id = i.sale_id WHERE i.status = 'pending' AND s.bank_account_id = ?", row.id);
      if (Number(waiting?.n) > 0) throw new HttpError(409, `${row.bank_name} · ${row.name} hesabına geçecek bekleyen POS tutarı var (${waiting.n} işlem); pasife alınamaz. Önce Banka → POS'ta bu POS'un Düzenle'sinden Bağlı Banka Hesabı'nı değiştirin, sonra aynı satırda çıkan Bekleyenleri Yeni Hesaba Taşı'ya basın.`, { code: "bank-pos-pending" });
    }
    bank.post({
      user, module: "bank", op: "update", prev: { status: row.status },
      write: () => {
        store.run("UPDATE bank_accounts SET status = ?, updated_by = ?, updated_at = ? WHERE id = ?", status, user.id, stamp(), row.id);
        return { id: row.id };
      },
      audit: { type: status === "passive" ? "bank.account.passive" : "bank.account.active", entityId: row.id, payload: { previous: { status: row.status }, next: { status } } },
    });
    return view(rowOf(row.id));
  }

  /**
   * Hesap sil: yalnız hesaba bağlı hareketi olmayan hesap (açılış dışında). Açılışı varsa ters kaydedilir (sıfır açılış iptal); açılış kilitli
   * dönemdeyse 409. Silinen hesabın alt hesap kodu yeniden kullanılmaz; aynı ad, kod ve IBAN'la yeni hesap açılabilir.
   */
  function remove(user, id) {
    const row = mustRow(id);
    const moves = movementInfo(row.id);
    if (moves.count) throw new HttpError(409, `Bu hesaba bağlı ${moves.count} hareket var; hesap silinmez. Kullanılmayacaksa Pasife Alın.`, { code: "bank-account-has-movements", count: moves.count });
    assertNoPendingCollections(store, row.id, "silinemez", { returned: true });
    // GG2: kurulumlu hesap silinince Devir Kapanışı etkin kalıyordu (eski bakiye açılışı olmayan bir hesap adına kapalı); aynı adla yeniden açılıp
    // sihirbaz çalışınca aynı bakiye ikinci kez kapanıyordu. Önce kurulum geri alınır.
    const setupRun = activeSetupOf(row.id);
    if (setupRun) throw new HttpError(409, `Bu hesabın Kurulum Sihirbazı kaydı var${setupRun.no ? ` (${setupRun.no})` : ""}; hesap silinmez. Önce Hesabı Atanmamış Eski Hareketler → Kurulum Geçmişi'nden Geri Al'ın.`, { code: "bank-account-has-setup", eventNo: setupRun.no });
    const plans = plannedCount(row.id);
    if (plans) throw new HttpError(409, `Bu hesabın ${plans} planlı işlemi var; hesap silinmez. Önce Hareketler → Planlı İşlemler'den silin.`, { code: "bank-account-has-plans", count: plans });
    // v2.2.0 (İz 2.3, 2.5): altında kurumsal kart ya da ödenmemiş verilen çek/senet olan hesap silinmez (kart bağsız, çek hesapsız kalırdı).
    const cards = cardsOf(row.id).length;
    if (cards) throw new HttpError(409, `Bu hesabın altında ${cards} kredi kartı var; hesap silinmez. Önce kartları başka banka hesabına bağlayın ya da silin.`, { code: "bank-account-has-cards", count: cards });
    const cheques = openChequeCount(row.id);
    if (cheques) throw new HttpError(409, `Bu hesaptan verilmiş ${cheques} ödenmemiş çek/senet var; hesap silinmez. Kullanılmayacaksa Pasife Alın.`, { code: "bank-account-has-cheques", count: cheques });
    const opening = openingOf(row.id);
    // 2.5.2 D4a tur 1 — devirle gelen açılış (fin_events.devir_run) hesap silinerek ters kaydedilmez (lib/devir/kurallar.mjs).
    if (opening) assertNotDevirRow({ devirRun: devirRunOf(store, "fin_events", opening.eventId) }, { what: "Bu hesabın açılış bakiyesi", date: opening.date, action: "hesap silinemez" });
    if (opening) period?.assertOpen(opening.date, "Bu hesabın açılışı");
    let reversed = null;
    bank.post({
      user, module: "bank", op: "delete", prev: { id: row.id, code: row.code, opening },
      write: () => {
        if (opening) {
          const result = bank.reverse(opening.eventId, { date: opening.date, description: `Hesap Silindi · ${labelOf(row)}` });
          reversed = result.cancelled ? null : result.no;
        }
        store.run("UPDATE bank_accounts SET deleted_at = ?, deleted_by = ?, updated_by = ?, updated_at = ? WHERE id = ?", stamp(), user.id, user.id, stamp(), row.id);
        return { id: row.id };
      },
      audit: { type: "bank.account.deleted", entityId: row.id, payload: { code: row.code, label: labelOf(row) } },
    });
    return { deleted: true, reversed };
  }

  // ---------- Silinenler (2.5.8, S-258-34 = A): hesabın satırı yerinde durur, açılışı silmede ters kaydedilmiştir ----------
  const deletedList = () =>
    store.all("SELECT b.id, b.code, b.bank_name, b.name, b.deleted_at AS deletedAt, COALESCE(b.deleted_by, '') AS actorId, COALESCE(u.display_name, '') AS actorName FROM bank_accounts b LEFT JOIN users u ON u.id = b.deleted_by WHERE b.deleted_at IS NOT NULL").map(row => ({
      id: `bank-account:${row.id}`,
      kind: "bank-account",
      title: labelOf(row),
      detail: `Hesap Kodu ${row.code}`,
      deletedAt: row.deletedAt,
      actorId: row.actorId,
      actorName: row.actorName,
      restorable: true,
      note: "Banka hesaplarına geri döner; açılış bakiyesi aynı gün ve tutarla yeniden yazılır.",
    }));
  /** Hesap silinirken ters kaydedilen (sıfırsa iptal edilen) açılış: { date, lines } ya da null (hesap açılışsız silinmişti). */
  function deletedOpening(row) {
    const event = store.get(
      `SELECT o.id, o.date, o.status, o.updated_at AS at, COALESCE(r.description, '') AS why FROM fin_events o LEFT JOIN fin_events r ON r.id = o.reversed_by
       WHERE o.bank_ref = ? AND o.type = 'opening' ORDER BY o.created_at DESC, o.rowid DESC LIMIT 1`,
      row.id,
    );
    if (!event) return null;
    if (event.status === "reversed") return event.why.startsWith("Hesap Silindi") ? { date: event.date, lines: store.all("SELECT * FROM bank_lines WHERE event_id = ? ORDER BY seq", event.id) } : null;
    // Sıfır açılış ters kaydedilmez, silme işleminin içinde iptal edilir.
    return event.status === "cancelled" && Math.abs(Date.parse(event.at) - Date.parse(row.deleted_at)) < 60_000 ? { date: event.date, lines: [] } : null;
  }
  function restoreDeleted(user, id) {
    const row = rowOf(id, { deleted: true });
    if (!row?.deleted_at) throw new HttpError(404, "Bu banka hesabı zaten geri yüklenmiş.");
    const name = labelOf(row);
    const refuse = (why, code) => new HttpError(409, `${name} geri yüklenmedi: ${why}`, { code });
    const opening = deletedOpening(row);
    if (opening?.lines.length && !canUser(user, "bank.cancel")) throw new HttpError(403, "Açılış bakiyesi olan hesabı geri yüklemek için “Banka Hareketi Silme, İptal ve Ters Kayıt” yetkisi gerekir.", { code: "module-permission" });
    const iban = row.iban && store.get("SELECT bank_name, name FROM bank_accounts WHERE iban = ? AND deleted_at IS NULL", row.iban);
    if (iban) throw refuse(`IBAN'ı bu arada açılan ${labelOf(iban)} hesabında kayıtlı. O hesabın IBAN'ını düzeltip yeniden deneyin.`, "bank-iban-exists");
    if (codeTaken(row.code)) throw refuse(`${row.code} hesap kodu bu arada başka bir hesaba verilmiş. O hesabın kodunu değiştirip yeniden deneyin.`, "bank-code-exists");
    if (row.parent_id && !rowOf(row.parent_id)) throw refuse("bağlı olduğu banka hesabı silinmiş. Önce o hesabı geri yükleyin.", "bank-parent-missing");
    if (opening) period?.assertOpen(opening.date, "Bu hesabın açılışı");
    bank.post({
      user, module: "bank", op: "restore", prev: { id: row.id, code: row.code },
      write: () => {
        store.run("UPDATE bank_accounts SET deleted_at = NULL, deleted_by = NULL, updated_by = ?, updated_at = ? WHERE id = ?", user.id, stamp(), row.id);
        if (opening) {
          const lines = opening.lines.map(line => ({ role: line.role, gl: line.gl, sub: line.sub, ref: line.ref, side: line.side, tryMinor: line.try_minor, currency: line.currency, fxMinor: line.fx_minor, rateE6: line.rate_e6, rateSource: line.rate_source, memo: line.memo }));
          bank.voucher({ type: "opening", date: opening.date, bankRef: row.id, currency: row.currency, description: `Açılış Bakiyesi · ${name}` }, lines);
        }
        return { id: row.id };
      },
      audit: { type: "bank.account.restored", entityId: row.id, payload: { code: row.code, label: name } },
    });
    return opening ? `${name} hesabı geri geldi; açılış bakiyesi ${opening.date.split("-").reverse().join(".")} tarihiyle yeniden yazıldı.` : `${name} hesabı geri geldi. Açılış bakiyesi yoktu; gerekiyorsa hesabın kartından girin.`;
  }

  /** Açılış Bakiyesi Gir (açılışsız hesap) / Açılışı Düzelt (ters kayıt + yeni; bank.cancel gerekir — rota denetler). */
  function setOpening(user, id, body = {}) {
    const row = mustRow(id);
    const existing = openingOf(row.id);
    const opening = openingInput(body, row, { confirmedDefault: Boolean(row.balance_confirmed) });
    if (existing) {
      // 2.5.2 D4a tur 1 — devirle gelen açılış (K+1) Açılışı Düzelt ile değişmez; devirden SONRA açılan hesabın kendi açılışı (devir_run boş) düzeltilir.
      assertNotDevirRow({ devirRun: devirRunOf(store, "fin_events", existing.eventId) }, { what: "Bu hesabın açılış bakiyesi", date: existing.date, action: "düzeltilemez" });
      period?.assertOpen(existing.date, "Bu hesabın açılışı");
      // GG2: kurulumlu hesabın açılış TARİHİ değişirse Devir Kapanışı başka bir güne göre kalırdı (aralıktaki eski hareket hem kapanmış hem
      // bağlanabilir olurdu). Tutar aynı günde düzeltilir; tarih için önce kurulum geri alınır.
      const setupRun = opening.date !== existing.date ? activeSetupOf(row.id) : null;
      if (setupRun) throw new HttpError(409, `Bu hesabın Kurulum Sihirbazı kaydı var${setupRun.no ? ` (${setupRun.no})` : ""}; açılış tarihi değiştirilemez (tutar aynı günde düzeltilir). Tarihi değiştirmek için önce Kurulum Geçmişi'nden Geri Al'ın.`, { code: "bank-opening-setup", eventNo: setupRun.no, field: "date" });
      if (existing.date === opening.date && existing.amountMinor === opening.amount && existing.tryMinor === opening.tryMinor) {
        if (Boolean(row.balance_confirmed) !== opening.confirmed) update(user, row.id, { balanceConfirmed: opening.confirmed });
        return { account: view(rowOf(row.id)), reversed: null };
      }
    }
    // 2.5.2 D4a TUR 6: devirle gelmiş, K'de bakiyesi 0 olan hesabın (açılış fişi yok) yeni yılda açılışı yazılamaz — açılışı devrin 0 bakiyesidir (kurallar.mjs devirCarriedAccountRun).
    if (!existing) assertNotDevirRow({ devirRun: devirCarriedAccountRun(store, row) }, { what: "Bu hesabın açılış bakiyesi (yıl sonu devrinde 0,00 TL olarak devredildi)", date: row.opening_date, action: "girilemez" });
    // Yargıç B3 (plan §3.5 "Pasif hesap → 400"): Açılış Bakiyesi Gir / Açılışı Düzelt pasif hesabın bakiyesini değiştirir (yalnız "Bakiye
    // Doğrulandı" işareti — para değişmeden — yukarıda serbest).
    assertActive(row);
    assertBeforeFirst(row.id, opening.date);
    let reversed = null;
    bank.post({
      user, module: "bank", op: existing ? "update" : "create", prev: existing || undefined,
      // Hakem K8 (c): kredi hesabı (300) borç bakiyesine geçemez — Kredi Geri Ödemesi'nin kuralı (vouchers.mjs guardNegative) Açılışı Düzelt'te
      // atlatılıyordu: açılış borcu 5.000, 5.000 ödendi, açılış 3.000'e düzeltildi → 200, 300'de 2.000 ters bakiye. Yazımdan sonraki son durumla.
      guard: () => {
        if (row.kind !== "loan") return;
        const total = money.refTotal({ ref: row.id }).cents;
        if (total <= 0) return;
        throw new HttpError(409, `Açılış borcu ${moneyText(opening.tryMinor)} olamaz: ${labelOf(row)} kredisine açılıştan sonra ödenen anapara bu borcu ${moneyText(total)} aşar (kredi hesabı borç bakiyesine geçemez). Önce Kredi Geri Ödemesi'ni düzeltin ya da ters kaydedin.`, { code: "bank-loan-exceeds", accountId: row.id, leftMinor: 0, field: "amount" });
      },
      write: () => {
        if (existing) {
          bank.reverse(existing.eventId, { date: existing.date, description: `Açılışı Düzelt · ${existing.no}` });
          reversed = existing.no;
        }
        store.run("UPDATE bank_accounts SET opening_date = ?, balance_confirmed = ?, updated_by = ?, updated_at = ? WHERE id = ?", opening.date, opening.confirmed ? 1 : 0, user.id, stamp(), row.id);
        const event = writeOpening(rowOf(row.id), opening);
        return { id: event.id };
      },
      audit: { type: existing ? "bank.account.opening.corrected" : "bank.account.opening.entered", entityId: row.id, payload: { ...(existing ? { previous: { date: existing.date, amountMinor: existing.amountMinor, no: existing.no } } : {}), next: { date: opening.date, amountMinor: opening.amount, tryMinor: opening.tryMinor, confirmed: opening.confirmed } } },
    });
    return { account: view(rowOf(row.id)), reversed };
  }

  // ---------- Liste, özet, seçici ----------
  /**
   * v2.2.0 (İz 2.3): Hesaplar listesinde kurumsal kart bağlı olduğu bankanın HEMEN ALTINDA (depth 1); bağsız kartlar ve öbür hesaplar kendi
   * sıralarında (bağ yoksa sıra 2.1.0'dakiyle aynı).
   */
  function nestedOrder(rows) {
    const ids = new Set(rows.map(row => row.id));
    const childrenOf = new Map();
    for (const row of rows) {
      if (row.parent_id && ids.has(row.parent_id)) {
        if (!childrenOf.has(row.parent_id)) childrenOf.set(row.parent_id, []);
        childrenOf.get(row.parent_id).push(row);
      }
    }
    const out = [];
    for (const row of rows) {
      if (row.parent_id && ids.has(row.parent_id)) continue;
      out.push(row);
      for (const child of childrenOf.get(row.id) || []) out.push(child);
    }
    return out;
  }
  function list({ status = "" } = {}) {
    const rows = store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL ORDER BY position, created_at");
    const tl = balances(rows);
    const shown = nestedOrder(rows).filter(row => !status || status === "all" || row.status === status);
    const shownIds = new Set(shown.map(row => row.id));
    return { accounts: shown.map(row => ({ ...view(row, { tl, rows }), depth: row.parent_id && shownIds.has(row.parent_id) ? 1 : 0 })), totals: totalsOf(tl, rows) };
  }
  /**
   * Gerçek Banka (102.k), kart ve kredi borcu (309/300) ve Hesabı Atanmamış (102.00 / 108.00). Hesaplar kendi toplamlarından (tl), hesabı
   * atanmamış satırlar bağsız satırların kısmi indeksinden (moneyLines unassigned) okunur: bütün para satırları taranmaz (GG2).
   */
  function totalsOf(tl, rows = store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL")) {
    let realBank = 0;
    let cardDebt = 0;
    let loanDebt = 0;
    for (const row of rows) {
      const cents = tl.get(row.id) || 0;
      if (KIND_GL[row.kind] === "102") realBank += cents;
      else if (row.kind === "card") cardDebt -= cents;
      else if (row.kind === "loan") loanDebt -= cents;
    }
    // Hesabı Atanmamış bugüne kadarki satırlardır (bugünkü bakiye); eski sürümden kalan ileri tarihli satırlar ayrı (futureUnassigned).
    const loose = unassignedTotals();
    const unassignedBank = loose.bank;
    const unassignedCard = loose.card;
    const byCurrency = new Map();
    for (const row of rows) {
      if (KIND_GL[row.kind] !== "102") continue;
      const current = byCurrency.get(row.currency) || { currency: row.currency, fxMinor: 0, tryMinor: 0 };
      const cents = tl.get(row.id) || 0;
      current.tryMinor += cents;
      current.fxMinor += fxBalanceOf(row, cents);
      byCurrency.set(row.currency, current);
    }
    return { realBankMinor: realBank, unassignedBankMinor: unassignedBank, unassignedCardMinor: unassignedCard, futureUnassigned: futureUnassigned(), cardDebtMinor: cardDebt, loanDebtMinor: loanDebt, byCurrency: [...byCurrency.values()] };
  }
  function repairReport() {
    try {
      return JSON.parse(store.setting("meta.bank.repair", "") || "{}") || {};
    } catch {
      return {};
    }
  }
  /**
   * Hesabı Belirsiz Yeni Hareketler (rozet, Genel Bakış): açılış onarımının bulduğu eski sürüm satırlarından HÂLÂ hesaba bağlanmamış olanlar.
   * GG2 (düşük bulgu): önceden onarımın sayısı olduğu gibi okunuyordu; satırlar atandıktan sonra rozet sunucu yeniden açılana kadar düşmüyordu.
   */
  function newCount() {
    const report = repairReport();
    const total = Number(report.unassigned) || 0;
    const ids = Array.isArray(report.unassignedIds) ? report.unassignedIds : null;
    if (!ids) return total;
    const byTable = new Map();
    for (const key of ids) {
      const at = String(key).indexOf(":");
      const table = String(key).slice(0, at);
      if (!MODULE_TABLES.includes(table)) continue;
      if (!byTable.has(table)) byTable.set(table, []);
      byTable.get(table).push(String(key).slice(at + 1));
    }
    let open = 0;
    for (const [table, list] of byTable) open += Number(store.get(`SELECT COUNT(*) AS n FROM ${table} WHERE id IN (SELECT value FROM json_each(?)) AND fin_ref = ''`, JSON.stringify(list)).n) || 0;
    // Listenin sınırını aşan (çok eski veride) satırlar sayılı kalır.
    return open + Math.max(0, total - ids.length);
  }
  /**
   * Hesabı Atanmamış Eski Hareketler'in BUGÜNKÜ bakiyesi (kuruş, işaretli): { bank (102.00), card (108.00) } — yalnız bağsız satırlardan, bugüne
   * kadar (tek formül: Banka Genel Bakış, Hesaplar, Hesabı Atanmamış listesi, sihirbaz ön izlemesi; ANLIK DURUM, Nakit Akış ve Birleşik Rapor
   * summary() üzerinden). 2.1.0 temel sürüm: önceden eski sürümden kalan ileri tarihli satır da bugünkü bakiyeye giriyordu.
   */
  const unassignedTotals = () => money.unassigned({ until: today() });
  /** Eski sürümden kalan İLERİ TARİHLİ bağsız satırlar (ayrı bilgi; plan A13): { count, bankMinor, cardMinor, totalMinor, firstDate }. */
  function futureUnassigned() {
    const ahead = money.unassigned({ after: today() });
    return { count: ahead.count, bankMinor: ahead.bank, cardMinor: ahead.card, totalMinor: ahead.bank + ahead.card, firstDate: ahead.first };
  }
  /** Menü rozeti: yalnız sayılar (özetin bütün hesaplarını hesaplamaz; GG2 1.000.000 hareket ölçümü). */
  const badgeCount = () => newCount();
  function summary() {
    const rows = store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL");
    const totals = totalsOf(balances(rows), rows);
    const bankRows = rows.filter(row => KIND_GL[row.kind] === "102");
    const runs = store.get("SELECT COUNT(*) AS n FROM bank_jobs WHERE kind = 'setup' AND status = 'done'").n;
    const unassigned = totals.unassignedBankMinor + totals.unassignedCardMinor;
    return {
      labels: K10_LABELS,
      realBank: { minor: totals.realBankMinor, defined: bankRows.length > 0 },
      // 2.2.0 (K10, §4.7): POS Bekleyen (Net) ve Blokeli POS bekleyen valör kalemlerinden (lib/bank/pos.mjs).
      posPending: posService ? posService.pendingStats() : { netMinor: 0, blockedMinor: 0 },
      debt: { cardMinor: totals.cardDebtMinor, loanMinor: totals.loanDebtMinor, totalMinor: totals.cardDebtMinor + totals.loanDebtMinor },
      unassigned: { bankMinor: totals.unassignedBankMinor, cardMinor: totals.unassignedCardMinor, totalMinor: unassigned, newCount: newCount(), future: totals.futureUnassigned },
      byCurrency: totals.byCurrency,
      accounts: { count: rows.length, active: rows.filter(row => row.status === "active").length },
      setup: { needed: bankRows.length === 0 || (unassigned !== 0 && !runs), runs: Number(runs) || 0, suggestions: invoiceBankSuggestions(rows) },
      // Bu sürümde açık özellikler (GG2): döviz hesabı kapalı — ekranda Para Birimi ve Açılış Kuru görünmez.
      features: { fx: fxEnabled() },
    };
  }
  /** Fatura Ayarları'ndaki eski banka listesi (E2.16): henüz hesap olarak açılmamış IBAN'lar "Hesap Olarak Aç" önerisi. */
  function invoiceBankSuggestions(rows) {
    let banks = [];
    try {
      banks = JSON.parse(store.setting("invoice.settings", "{}") || "{}")?.seller?.banks || [];
    } catch {
      banks = [];
    }
    const have = new Set(rows.map(row => row.iban).filter(Boolean));
    return (Array.isArray(banks) ? banks : []).map(item => ({ bankName: String(item?.name || ""), iban: normalizeIban(item?.iban) })).filter(item => item.iban && !have.has(item.iban));
  }
  function choices() {
    const rows = store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL AND status = 'active' ORDER BY position, created_at");
    // v2.2.0 (İz 2.3): bağlı bankası ve son 4 hanesi kart seçicisinde ("Yapı Kredi · World (•••• 1234)"); işaretler Çek Hesabı ve senet önerisi için.
    const view = row => ({ id: row.id, code: row.code, label: labelOf(row), bankName: row.bank_name, name: row.name, kind: row.kind, kindLabel: ACCOUNT_KINDS[row.kind]?.label || row.kind, currency: row.currency, glSub: row.gl_sub, parentId: row.parent_id || "", cardLast4: row.card_last4 || "", useCard: Boolean(row.use_card), useCheque: Boolean(row.use_cheque), useNote: Boolean(row.use_note), usePos: Boolean(row.use_pos), openingDate: row.opening_date });
    const accounts = rows.map(view);
    // Pasife alınanlar yeni kayda önerilmez; düzeltme penceresi kaydın kendi hesabını gösterebilsin diye ayrı gelir (yoksa Kaydet kaydı başka hesaba geçiriyor ya da duruyordu).
    const passive = store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL AND status = 'passive' ORDER BY position, created_at").map(row => ({ ...view(row), passive: true }));
    const preferred = settings.read().account.defaultAccountId;
    const formOf = (filter, preferId = "") => {
      const ids = rows.filter(filter).map(row => row.id);
      const fallback = rows.find(row => filter(row) && row.kind === "demand")?.id || ids[0] || "";
      return { ids, single: ids.length === 1, required: ids.length > 0, defaultId: preferId && ids.includes(preferId) ? preferId : fallback };
    };
    const posChoices = posService ? posService.choices() : { pos: [], passive: [], form: { ids: [], single: false, required: false, defaultId: "" } };
    return {
      accounts,
      forms: {
        bank: formOf(bankFormOk, preferred),
        card: formOf(row => row.kind === "card"),
        fx: formOf(row => row.kind === "fx"),
        pos: posChoices.form,
        // v2.2.0 (İz 2.5, 2.6): verilen çekin Çek Hesabı (Çek Kullan işaretli) ve verilen senedin ödeme hesabı önerisi (Senet Kullan işaretli).
        cheque: formOf(row => bankFormOk(row) && Boolean(row.use_cheque)),
        note: formOf(row => bankFormOk(row) && Boolean(row.use_note)),
      },
      // 2.2.0: POS seçicisi (taksit oranları; bakiye dönmez).
      pos: posChoices.pos,
      passive: { accounts: passive, pos: posChoices.passive },
    };
  }
  // 2.2.0: POS servisi (routes/bank.mjs kurar): özetin POS Bekleyen'i ve seçicinin POS listesi.
  let posService = null;
  function usePos(service) {
    posService = service;
  }
  /**
   * v2.2.0 (İz 2.7): seçicilerdeki bakiye — her etkin hesabın SEÇİLEN TARİHTEKİ bakiyesi (kuruş; moneyLines tek kaynağı, K7'nin formülüyle):
   * atMinor (o gün sonuna kadar), totalMinor (ileri tarihliler dahil bütün hareketler), limitMinor (KMH / kart limiti), policy (Bakiye Doğrulandı
   * değilse 'off'; K7: Uyar/Engelle/Kontrol Yok), confirmed (Bakiye Doğrulandı; ekranın açıklaması için), guarded (eksi bakiye denetimine giren tür). Ekran "İşlemden Sonra"yı min(at, total) − tutar ile
   * bulur (sunucunun 409'uyla aynı formül). Yalnız Banka Görüntüleme yetkisine döner (rota denetler). Hesap başına saklanan toplam + (gerekirse)
   * o günden sonraki satırların toplamı: büyük veride de hesap başına iki indeksli sorgu.
   */
  const GUARDED_KINDS = new Set(["demand", "commercial", "other", "time", "card"]);
  // Takvimde olan gün (2026-13-45 gibi biçimi doğru ama olmayan gün de bugüne düşer; dize karşılaştırmasında "bütün hareketler" sayılıyordu).
  const realDay = value => {
    const at = isDate(value) ? new Date(`${value}T00:00:00Z`) : null;
    return Boolean(at) && !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === value;
  };
  function selectorBalances({ date = "" } = {}) {
    const day = realDay(date) ? date : today();
    const fallback = settings.read().negative?.policy || "warn";
    const out = {};
    for (const row of store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL AND status = 'active' ORDER BY position, created_at")) {
      const total = money.refTotal({ ref: row.id }).cents;
      const at = money.afterIsEmpty(row.id, day) ? total : total - money.refTotal({ ref: row.id, after: day }).cents;
      out[row.id] = { atMinor: at, totalMinor: total, limitMinor: Number(row.credit_limit_minor) || 0, policy: row.balance_confirmed ? row.negative_policy || fallback : "off", confirmed: Boolean(row.balance_confirmed), guarded: GUARDED_KINDS.has(row.kind) && row.currency === "TRY", currency: row.currency };
    }
    return { date: day, accounts: out };
  }

  // ---------- Hesabı Atanmamış Eski Hareketler ----------
  const tableOfLine = line => SOURCE_TABLE.get(Number(line.src));
  /** Hesabı atanmamış satırlar (tek kaynaktan; bağsız havale ve POS/kart). way: bank | card | "" (ikisi). */
  function legacyLines(way = "", { light = false, since = "", until = "" } = {}) {
    const ways = way === "bank" ? ["bank"] : way === "card" ? ["card"] : ["bank", "card"];
    return money.lines({ ways, unbound: true, light, since, until }).filter(line => !line.ref && Number(line.src) !== 9);
  }
  const dayText = iso => (iso ? iso.split("-").reverse().join(".") : "");
  const closedText = closed => `${dayText(closed)} tarihli Devir Kapanışı'yla kapandı (açılış bakiyelerinin içinde)`;
  // 2.1.0 temel sürüm (plan A13 / karar 42): eski sürümden kalan İLERİ TARİHLİ satır (v2.0.23'e kadar çek/senet bankaya ileri tarihle tahsil ya da
  // ödeme) bugün hesaba atanamaz — bağlanınca açılan işlem başlığı ileri tarihli olur ve mutabakat kapısı (yeni ileri tarih yasağı; GEVŞEMEZ)
  // işlemi haklı olarak geri alırdı (409 ledger-integrity; sihirbazın geçmiş satırları da aktarılamıyordu). Satır hiçbir işlemi kilitlemez:
  // listede "Tarihi Gelince Atanabilir" görünür, sihirbaz atlar ve söyler; tarihi gelince (bugün dahil) atanır.
  const futureText = date => `Tarihi gelmedi (${dayText(date)}); o gün hesaba atanabilir.`;
  const futureError = (lines, id = "") => {
    const first = lines.map(line => line.date).sort()[0];
    return new HttpError(409, lines.length > 1 ? `Seçilen hareketlerden ${lines.length} tanesinin tarihi gelmedi (ilk ${dayText(first)}); tarihi gelen gün hesaba atanabilir.` : `Bu hareketin tarihi gelmedi (${dayText(first)}); o gün hesaba atanabilir.`, { code: "bank-legacy-future", date: first, ...(id ? { id } : {}) });
  };
  function legacy({ way = "", limit = 1000, cards = true } = {}) {
    if (way && !["bank", "card"].includes(way)) throw new HttpError(400, "Yol Banka (bank) ya da POS / Kart (card) olmalı.", { code: "bank-legacy-way" });
    const max = Math.max(1, Math.min(10000, Number(limit) || 1000));
    const locked = lock();
    const closed = carryBoundary();
    const day = today();
    const lines = legacyLines(way).sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
    const ids = [...new Set(lines.map(line => line.event_id).filter(Boolean))];
    const numbers = new Map(ids.length ? store.all("SELECT id, no FROM fin_events WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)).map(row => [row.id, row.no]) : []);
    // 2.5.0 Ç7a tur 2b (S179 = A + BAŞ MİMAR KARARI 14.11 10:17 (2); opening-cover.mjs): "açılışta sayılmış" satır listede KALIR (counted; "Açılışta Sayıldı"), bakiyeye (totals) girmez.
    const cover = coverBounds(store);
    const rows = lines.slice(0, max).map(line => {
      const extra = parseExtra(line.extra);
      const isLocked = Boolean(locked) && line.date <= locked;
      const isClosed = Boolean(closed) && line.date < closed;
      const isFuture = line.date > day;
      // Atanamazlığın nedeni ekranda (pasif kutunun yanında): kilitli dönem, Devir Kapanışı'nda kapanmış, POS / kart, tarihi gelmemiş.
      const reason = line.way !== "bank" ? "POS / kart hareketi: Bankaya Geçmiş Say ya da Kart Borcuna Aktar ile aktarılır." : isFuture ? futureText(line.date) : isLocked ? "Kilitli dönemde; atanamaz." : isClosed ? `${closedText(closed)}; hesaba bağlanmaz.` : "";
      return {
        table: tableOfLine(line),
        id: line.id,
        date: line.date,
        kind: line.kind,
        amountMinor: Number(line.cents),
        method: line.method,
        way: line.way,
        partyId: line.party_id || "",
        partyName: extra.accountName || (cards && extra.planName) || extra.caseTitle || "",
        description: extra.description || extra.note || "",
        eventId: line.event_id || "",
        eventNo: numbers.get(line.event_id) || "",
        locked: isLocked,
        closed: isClosed,
        future: isFuture,
        assignable: line.way === "bank" && !isLocked && !isClosed && !isFuture,
        reason,
        counted: isCovered({ way: line.way === "bank" ? "bank" : "card", kind: line.kind, date: line.date }, cover),
      };
    });
    const totals = unassignedTotals();
    // Hesap bazında aktarılabilir POS / kart tutarı (bugüne kadar): Bankaya Geçmiş Say ve Kart Borcuna Aktar formu bununla dolar.
    const reclassable = {};
    if (totals.card) {
      for (const row of store.all("SELECT * FROM bank_accounts WHERE deleted_at IS NULL AND status = 'active' AND currency = 'TRY'")) {
        if (bankFormOk(row)) reclassable[row.id] = { mode: "bank", minor: reclassAvailable("bank", row, today()).available };
        else if (row.kind === "card") reclassable[row.id] = { mode: "card", minor: reclassAvailable("card", row, today()).available };
      }
    }
    // totals: bugüne kadarki bakiye (Banka Genel Bakış ile aynı formül); future: eski sürümden kalan ileri tarihli satırlar (listede, ayrı bilgi).
    return { rows, count: lines.length, lockedCount: lines.filter(line => locked && line.date <= locked).length, closedThrough: closed, totals: { bankMinor: totals.bank, cardMinor: totals.card }, future: futureUnassigned(), reclassable, newCount: newCount() };
  }
  /**
   * Yargıç B2 (plan §3.9 K7; emsal: Silinenler geri yüklemesinin K7'si, hakem K1): "Bu Hesaba Ata", Kurulum Sihirbazı'nın bağlaması ve Geri Al
   * hesabın bakiyesini değiştirir (eski ödeme bağlanınca azalır, eski tahsilatın bağı kalkınca azalır). Önceden K7'ye bakılmıyordu: Engelle'deki
   * hesap −1.000 / −1.500'e düşüyordu. Denetim modül satırlarınınkiyle aynı (Banka Fişi'nin guardNegative'i, yazımdan sonraki son durumla,
   * işlemin en erken satır gününde): Engelle → 409 cash-blocked, Uyar → 409 cash-negative + negativeOk / cashForce ile onay. K7 servisi Banka
   * Fişi servisiyle birlikte kurulur (routes/bank.mjs useNegative).
   */
  let k7 = null;
  function useNegative(negative) {
    k7 = negative || null;
  }
  function negativeFor(refs, force) {
    const settled = new Map();
    let before = null;
    let date = "";
    return {
      capture(day) {
        if (!k7 || !day) return;
        before = k7.balancesOf(refs.filter(Boolean));
        date = day;
      },
      guard: (_, ctx) => {
        if (k7 && before && date) k7.guardNegative(before, { date, force, ctx, settled });
      },
      prime(result) {
        k7?.primeTotals(settled, result);
      },
    };
  }
  const earliest = dates => dates.filter(Boolean).sort()[0] || "";
  /** Yargıç B2 (plan §3.5 "Pasif hesap → 400"): pasif hesabın bakiyesini değiştiren banka penceresi işlemi 400 bank-account-passive. */
  function assertActive(row) {
    if (row && !row.deleted_at && row.status !== "active") throw bankPassiveError(row);
  }
  /** Havale seçicisinde seçilebilen (eski havaleyi alabilen) hesap: etkin, TL, Vadesiz/Ticari/Diğer. */
  function bindable(id) {
    const row = rowOf(id);
    if (!row) throw new HttpError(404, "Banka hesabı bulunamadı.", { code: "bank-account-missing" });
    assertActive(row);
    if (!bankFormOk(row)) throw new HttpError(400, `${labelOf(row)}: eski havale hareketleri yalnız etkin TL Vadesiz, Ticari ya da Diğer hesaba bağlanır.`, { code: "bank-account-invalid", accountId: row.id });
    return row;
  }
  /** Bağlanacak satırın denetimi: tablo, var/görünür, yol havale, bağsız, açılıştan sonra, açık dönemde. Dönüş: tam satır. */
  function legacyRow(item, account) {
    const table = text(item?.table);
    if (!MODULE_TABLES.includes(table)) throw new HttpError(400, `Tanınmayan hareket tablosu (${table.slice(0, 30)}).`, { code: "bank-legacy-table" });
    const id = limited(item?.id, 120, "Hareket");
    const row = store.get(`SELECT * FROM ${table} WHERE id = ?`, id);
    const visible = row ? money.lines({ ids: { [table]: [id] }, light: true }) : [];
    if (!row || !visible.length) throw new HttpError(404, "Hareket bulunamadı (silinmiş ya da carisi/kartı silinmiş olabilir).", { code: "bank-legacy-missing", id });
    const line = visible[0];
    if (line.way !== "bank") throw new HttpError(400, "Yalnız havale/EFT hareketi banka hesabına bağlanır; POS ve kart hareketleri için Bankaya Geçmiş Say ya da Kart Borcuna Aktar.", { code: "bank-legacy-way", id });
    if (row.fin_ref) throw new HttpError(409, "Bu hareket zaten bir banka hesabına bağlı.", { code: "bank-already-assigned", id });
    if (line.date > today()) throw futureError([line], id);
    if (row.date < account.opening_date) throw new HttpError(409, `Hareket (${row.date.split("-").reverse().join(".")}) hesabın açılışından (${account.opening_date.split("-").reverse().join(".")}) önce; açılış bakiyesinin içindedir. Kurulum Sihirbazı'ndaki Devir Kapanışı'yla kapanır.`, { code: "bank-before-opening", id });
    const closed = carryBoundary();
    if (closed && row.date < closed) throw new HttpError(409, `Hareket (${dayText(row.date)}) ${closedText(closed)}; hesaba bağlanırsa iki kez sayılır. Gerekirse önce Kurulum Geçmişi'nden o kurulumu Geri Al'ın.`, { code: "bank-carry-closed", id, closedThrough: closed });
    period?.assertOpen(row.date, "Bu hareket");
    return { table, row };
  }
  /** Satırı hesaba bağlar ya da bağı kaldırır (ref ''); olayı yoksa İşlem No'lu olay açar. Kasa ↔ Banka ikizinin nakit bacağı aynı olayı taşır. */
  function bindRow(table, row, ref) {
    const eventId = bank.eventFor(table, row);
    store.run(`UPDATE ${table} SET fin_ref = ?, event_id = ? WHERE id = ?`, ref, eventId, row.id);
    if (table === "cash_entries" && row.transfer_id) {
      const twin = store.get("SELECT id, event_id AS eventId FROM cash_entries WHERE transfer_id = ? AND id <> ?", row.transfer_id, row.id);
      if (twin && !twin.eventId) store.run("UPDATE cash_entries SET event_id = ? WHERE id = ?", eventId, twin.id);
    }
    return eventId;
  }
  function assign(user, body = {}, { requestId = "" } = {}) {
    if (!Array.isArray(body.rows) || !body.rows.length || body.rows.length > 5000) throw new HttpError(400, "Bağlanacak hareketleri seçin (en çok 5.000).", { code: "bank-legacy-rows" });
    const account = bindable(body.accountId);
    const previous = [];
    const guard = negativeFor([account.id], negativeConfirmed(body));
    const result = bank.post({
      user, module: "bank", op: "assign", requestId, scope: "bank.legacy.assign", body, prev: previous,
      guard: guard.guard,
      write: () => {
        // Satır denetimleri işlemin içinde (istek kimliğiyle yinelenen istek önce yanıtını alır; aynı anda iki atama).
        const items = body.rows.map(item => legacyRow(item, account));
        guard.capture(earliest(items.map(item => item.row.date)));
        for (const item of items) {
          previous.push({ table: item.table, id: item.row.id, fin_ref: item.row.fin_ref, event_id: item.row.event_id });
          bindRow(item.table, store.get(`SELECT * FROM ${item.table} WHERE id = ?`, item.row.id), account.id);
        }
        return { id: account.id, assigned: items.length };
      },
      audit: { type: "bank.legacy.assigned", entityId: account.id, payload: { rows: body.rows.map(item => `${text(item?.table)}:${text(item?.id)}`), previous } },
    });
    guard.prime(result);
    if (result?.replayed) return { replayed: true, assigned: 0 };
    return { assigned: result.assigned, account: view(rowOf(account.id)) };
  }

  // ---------- Kurulum ve Aktarım Sihirbazı (§10.3) ----------
  // Devir Kapanışı zinciri (açılış gününde yazılmış Devir Kapanışı fişleri ve ters kayıtları): bir sonraki çalışmada "D'den önceki bakiye" bu
  // fişleri de sayar — aynı bakiye ikinci kez kapanmaz.
  function carryChainIds(date) {
    return new Set(store.all("SELECT e.id FROM fin_events e WHERE e.date = ? AND (e.type = 'carry_close' OR (e.type = 'reversal' AND EXISTS (SELECT 1 FROM fin_events o WHERE o.id = e.reversal_of AND o.type = 'carry_close')))", date).map(row => row.id));
  }
  /**
   * D'den önceki Hesabı Atanmamış bakiyeler (kuruş, işaretli): { bank (102.00), card (108.00), closedThrough }.
   * GG2: etkin en geç Devir Kapanışı günü C D'den SONRAYSA D'den önceki bakiye zaten kapanmıştır (C'den önceki her şey kapandı): 0. Önceden yalnız
   * aynı gündeki kapanış zinciri görülüyordu; daha erken açılışlı ikinci hesabın sihirbazı aynı bakiyeyi ikinci kez kapatıyordu.
   */
  function carryOf(date) {
    const closed = carryBoundary();
    if (closed && date < closed) return { bank: 0, card: 0, closedThrough: closed };
    const chain = carryChainIds(date);
    const out = { bank: 0, card: 0, closedThrough: closed };
    // Ç7a tur 2: Devir Kapanışı'nın tutarı D'den önceki BÜTÜN bağsız satırlardır (açılışta sayılmışlar dahil; kapanış maddesi defterde 519 / 519 netlenir, 2.4.9 kuralıyla
    // B 519 / A 102.00 — iki kuralda da tutarlı).
    for (const line of money.lines({ ways: ["bank", "card"], light: true, unbound: true, until: date })) {
      if (line.ref) continue;
      if (line.date < date || (Number(line.src) === 9 && line.date === date && chain.has(line.event_id))) out[line.way === "bank" ? "bank" : "card"] += (line.kind === "in" ? 1 : -1) * Number(line.cents);
    }
    return out;
  }
  function setupPlan(body = {}) {
    const account = bindable(body.accountId);
    const opening = openingOf(account.id);
    if (!opening) throw new HttpError(409, "Önce hesabın açılış bakiyesini girin (Açılış Bakiyesi Gir).", { code: "bank-opening-missing" });
    const date = opening.date;
    const carry = body.carryClose === false ? { bank: 0, card: 0 } : carryOf(date);
    const locked = lock();
    // Bağlanabilir eski satırlar: açılıştan ve etkin Devir Kapanışı gününden (şirket bazında) sonra.
    const from = carry.closedThrough && carry.closedThrough > date ? carry.closedThrough : date;
    const candidates = legacyLines("bank", { since: from });
    const day = today();
    let rows;
    if (body.assign === "none" || body.assign === false) rows = [];
    else if (Array.isArray(body.assign)) {
      const wanted = new Set(body.assign.map(item => `${text(item?.table)}:${text(item?.id)}`));
      rows = candidates.filter(line => wanted.has(`${tableOfLine(line)}:${line.id}`));
      if (rows.length !== wanted.size) throw new HttpError(400, "Seçilen hareketlerden bazıları bu hesaba bağlanamaz (açılıştan önce, POS/kart ya da zaten bağlı).", { code: "bank-legacy-rows" });
      // Açıkça seçilen ileri tarihli satır (tekli "Bu Hesaba Ata" ile aynı kural): 409, hiçbir şey yazılmaz.
      const ahead = rows.filter(line => line.date > day);
      if (ahead.length) throw futureError(ahead);
    } else rows = candidates;
    // "Tümü": eski sürümden kalan ileri tarihli satırlar atlanır (tarihi gelince atanır) ve ön izlemede/yanıtta söylenir.
    const future = rows.filter(line => line.date > day);
    rows = rows.filter(line => line.date <= day);
    const skipped = {
      locked: rows.filter(line => locked && line.date <= locked).length,
      future: future.length,
      futureMinor: future.reduce((sum, line) => sum + (line.kind === "in" ? 1 : -1) * Number(line.cents), 0),
      futureFirst: future.map(line => line.date).sort()[0] || "",
    };
    rows = rows.filter(line => !(locked && line.date <= locked));
    const net = rows.reduce((sum, line) => sum + (line.kind === "in" ? 1 : -1) * Number(line.cents), 0);
    // 2.5.0 Ç7a tur 2 (K-14, S179 = A): "sonra" kovası kurulumdan SONRAKİ sınırlarla — Devir Kapanışı yazılırsa D'den önceki hesapsız satırlar açılışta sayılır (kovadan çıkar;
    // tutarları defterde zaten 519); bağlanan satır kovadaysa kovadan çıkar. Önceden "bugünkü kova − Devir Kapanışı − bağlanan" idi (Devir Kapanışı defterde 519'u netlediği için).
    const now = coverBounds(store);
    const closes = Boolean(carry.bank || carry.card);
    const boundary = closes && date > now.carry ? date : now.carry;
    const after = closes ? Object.freeze({ bank: now.bank > boundary ? now.bank : boundary, card: now.card > boundary ? now.card : boundary, pos: boundary, carry: boundary }) : now;
    const unassigned = money.unassigned({ until: today(), bounds: after });
    const leaving = rows.filter(line => !isCovered({ way: "bank", kind: line.kind, date: line.date }, after)).reduce((sum, line) => sum + (line.kind === "in" ? 1 : -1) * Number(line.cents), 0);
    return {
      account,
      opening,
      date,
      carry,
      rows,
      skipped,
      preview: {
        accountId: account.id,
        date,
        carry: { bankMinor: carry.bank, cardMinor: carry.card },
        closedThrough: carry.closedThrough || "",
        assign: { rows: rows.map(line => ({ table: tableOfLine(line), id: line.id, date: line.date, kind: line.kind, amountMinor: Number(line.cents) })), count: rows.length, amountMinor: net },
        skipped,
        after: { unassignedBankMinor: unassigned.bank - leaving, unassignedCardMinor: unassigned.card, accountMinor: money.refTotal({ ref: account.id }).cents + net },
      },
    };
  }
  function setup(user, body = {}, { dryRun = false, requestId = "" } = {}) {
    if (dryRun) return setupPlan(body).preview;
    const target = bindable(body.accountId);
    const previous = [];
    const auditPayload = { previous };
    const guard = negativeFor([target.id], negativeConfirmed(body));
    const result = bank.post({
      user, module: "bank", op: "assign", requestId, scope: "bank.setup", body, prev: previous,
      guard: guard.guard,
      write: () => {
        // Plan işlemin içinde kurulur: istek kimliğiyle yinelenen istek önce yanıtını alır; aynı anda iki sihirbaz aynı bakiyeyi iki kez kapatamaz.
        const { account, date, carry, rows, skipped } = setupPlan(body);
        guard.capture(earliest(rows.map(line => line.date)));
        const later = skipped.future ? ` Tarihi gelmemiş ${skipped.future} havale hareketi (ilk ${dayText(skipped.futureFirst)}) var; tarihi gelince Hesabı Atanmamış Eski Hareketler'den atanır.` : "";
        if (!carry.bank && !carry.card && !rows.length) throw new HttpError(409, `Aktarılacak eski hareket yok: açılıştan önceki Hesabı Atanmamış bakiye sıfır ve açılıştan sonra bağlanacak havale hareketi yok.${later}`, { code: "bank-setup-empty", future: skipped.future, futureFirst: skipped.futureFirst });
        if (carry.bank || carry.card) period?.assertOpen(date, "Devir Kapanışı (açılış günü)");
        for (const line of rows) previous.push({ table: tableOfLine(line), id: line.id, fin_ref: "", event_id: line.event_id });
        Object.assign(auditPayload, { date, carry: { bankMinor: carry.bank, cardMinor: carry.card }, assigned: rows.length });
        const header = bank.voucher({ type: "legacy_assign", date, bankRef: account.id, origin: "wizard", description: `Kurulum ve Aktarım Sihirbazı · ${labelOf(account)}` }, []);
        let carryEvent = null;
        if (carry.bank || carry.card) {
          const lines = carryLines(carry);
          assertLines(lines);
          carryEvent = bank.voucher({ type: "carry_close", date, origin: "wizard", description: "Devir Kapanışı · Hesabı Atanmamış Eski Hareketler" }, lines);
        }
        const bound = [];
        for (const line of rows) {
          const table = tableOfLine(line);
          const row = store.get(`SELECT * FROM ${table} WHERE id = ?`, line.id);
          if (!row || row.fin_ref) continue;
          bindRow(table, row, account.id);
          bound.push({ table, id: row.id });
        }
        writeJob(user, header, { accountId: account.id, date, carry: { bankMinor: carry.bank, cardMinor: carry.card }, carryEventId: carryEvent?.id || "", rows: bound });
        return { id: header.id, no: header.no, assigned: bound.length, carryNo: carryEvent?.no || "", carry: { bankMinor: carry.bank, cardMinor: carry.card }, skipped: { future: skipped.future, futureMinor: skipped.futureMinor, futureFirst: skipped.futureFirst } };
      },
      audit: { type: "bank.setup", entityId: String(body.accountId || ""), payload: auditPayload },
    });
    guard.prime(result);
    if (result?.replayed) return { replayed: true, id: result.refId };
    return result;
  }
  function writeJob(user, header, payload) {
    store.run("INSERT INTO bank_jobs (id, kind, due_date, ref, payload_json, status, done_ref, created_by, created_at) VALUES (?, 'setup', ?, ?, ?, 'done', ?, ?, ?)", `job-${randomUUID()}`, payload.date, header.id, JSON.stringify(payload), header.no, user.id, stamp());
  }
  function runs() {
    return store
      .all("SELECT j.id AS jobId, j.ref, j.status, j.payload_json AS payload, j.created_by AS createdBy, j.created_at AS createdAt, e.no, e.date FROM bank_jobs j LEFT JOIN fin_events e ON e.id = j.ref WHERE j.kind = 'setup' ORDER BY j.created_at DESC")
      .map(row => {
        const payload = parseExtra(row.payload);
        const account = rowOf(payload.accountId, { deleted: true });
        return { id: row.ref, no: row.no || "", date: row.date || payload.date || "", accountId: payload.accountId || "", accountLabel: account ? labelOf(account) : "", status: row.status === "done" ? "active" : "undone", assigned: (payload.rows || []).length, carry: payload.carry || null, reclass: payload.reclass || null, createdBy: row.createdBy, createdAt: row.createdAt };
      });
  }
  /** Sihirbazı (ya da Bankaya Geçmiş Say / Kart Borcuna Aktar'ı) Geri Al: fişler ters kaydedilir, bağlar kaldırılır; tek işlem. */
  function undo(user, id, body = {}) {
    const job = store.get("SELECT rowid AS seq, * FROM bank_jobs WHERE kind = 'setup' AND ref = ?", String(id || ""));
    if (!job) throw new HttpError(404, "Kurulum kaydı bulunamadı.", { code: "bank-setup-missing" });
    if (job.status !== "done") throw new HttpError(409, "Bu kurulum zaten geri alınmış.", { code: "bank-setup-undone" });
    // GG2: kurulumlar sondan başa geri alınır. Sonraki bir kurulumun Devir Kapanışı bu kurulumdan SONRAKİ duruma göre hesaplandı (bu kurulumun
    // kapattığı ya da bağladığı satırları içermez); bu kurulum önce geri alınırsa o satırlar kapanmamış ve bağsız kalırdı (102.00/108.00 eski
    // tarihte açık, sınırın gerisinde bağlanamaz).
    const later = store
      .all("SELECT j.ref, j.payload_json AS payload, COALESCE(e.no, '') AS no FROM bank_jobs j LEFT JOIN fin_events e ON e.id = j.ref WHERE j.kind = 'setup' AND j.status = 'done' AND j.rowid > ? ORDER BY j.rowid", job.seq)
      .find(row => {
        const carryId = parseExtra(row.payload).carryEventId;
        return carryId && store.get("SELECT 1 AS found FROM fin_events WHERE id = ? AND status = 'active'", carryId);
      });
    if (later) throw new HttpError(409, `Bu kurulumdan sonra Devir Kapanışı yazan bir kurulum var${later.no ? ` (${later.no})` : ""}; kurulumlar sondan başa geri alınır. Önce onu geri alın.`, { code: "bank-setup-order", eventNo: later.no });
    const payload = parseExtra(job.payload_json);
    period?.assertOpen(payload.date, "Bu kurulum");
    // Yargıç B2: Geri Al hesabın bakiyesini değiştirir (bağlar kalkar, aktarım fişi ters kaydedilir): pasif hesapta 400, K7 (Engelle/Uyar).
    // Yalnız Devir Kapanışı'ndan oluşan kurulum hesaba dokunmaz.
    const touchesAccount = Boolean((payload.rows || []).length || payload.reclassEventId);
    if (touchesAccount) assertActive(rowOf(payload.accountId));
    const guard = negativeFor(touchesAccount ? [payload.accountId] : [], negativeConfirmed(body));
    const reversed = [];
    let unassigned = 0;
    let skipped = 0;
    const result = bank.post({
      user, module: "bank", op: "assign", prev: payload,
      guard: guard.guard,
      write: () => {
        if (touchesAccount) {
          const reclassDate = payload.reclassEventId ? store.get("SELECT date FROM fin_events WHERE id = ?", payload.reclassEventId)?.date || "" : "";
          const rowDates = (payload.rows || []).filter(item => MODULE_TABLES.includes(item.table)).map(item => store.get(`SELECT date FROM ${item.table} WHERE id = ?`, item.id)?.date || "");
          guard.capture(earliest([reclassDate, ...rowDates]));
        }
        for (const eventId of [payload.carryEventId, payload.reclassEventId].filter(Boolean)) {
          const event = store.get("SELECT status, date FROM fin_events WHERE id = ?", eventId);
          if (!event || event.status !== "active") continue;
          reversed.push(bank.reverse(eventId, { date: event.date, description: "Kurulum Geri Alındı" }).no);
        }
        for (const item of payload.rows || []) {
          if (!MODULE_TABLES.includes(item.table)) continue;
          const row = store.get(`SELECT * FROM ${item.table} WHERE id = ?`, item.id);
          if (!row || row.fin_ref !== payload.accountId) {
            skipped += 1;
            continue;
          }
          period?.assertOpen(row.date, "Bağlanan hareket");
          bindRow(item.table, row, "");
          unassigned += 1;
        }
        bank.cancelBare(job.ref);
        store.run("UPDATE bank_jobs SET status = 'undone', updated_by = ?, updated_at = ? WHERE id = ?", user.id, stamp(), job.id);
        return { id: job.ref };
      },
      audit: { type: "bank.setup.undone", entityId: job.ref, payload: { previous: payload } },
    });
    guard.prime(result);
    return { undone: true, unassigned, skipped, reversed };
  }

  /**
   * Hesabı atanmamış POS/kart bakiyesinin aktarımı (§10.3): mode "bank" = Bankaya Geçmiş Say (B 102.k / A 108.00; 108.00'ın artı bakiyesinden),
   * "card" = Kart Borcuna Aktar (B 108.00 / A 309.k; 108.00'ın eksi bakiyesinden). Geri alınabilir (Kurulum kaydı).
   */
  /**
   * Aktarılabilir tutar (kuruş): hedef hesabın açılışından (ve etkin Devir Kapanışı gününden) sonra, verilen tarihe kadar; tahsilat ('in')
   * Bankaya Geçmiş Say'ın, kartla ödeme ('out') Kart Borcuna Aktar'ın havuzu; etkin önceki aktarımlar düşer. Ekran (Hesabı Atanmamış Eski
   * Hareketler) aynı değeri hesap bazında gösterir ve formu onunla doldurur (GG2: önceden 108.00'ın bütün bakiyesi öneriliyordu).
   */
  function reclassAvailable(mode, account, date) {
    const closed = carryBoundary();
    let since = closed && closed > account.opening_date ? closed : account.opening_date;
    // 2.5.0 Ç7a tur 2 (K-14 / K-15, S179 = A; opening-cover.mjs): kurumsal kartlardan en geç açılanın açılışından önceki hesapsız kart ödemesi "açılışta sayılmış"tır (defterde
    // 519; kovada yok) — Kart Borcuna Aktar havuzuna girmez. Tek kartta sınır kartın kendi açılışıdır (değişmez).
    if (mode === "card") {
      const cover = coverBounds(store).card;
      if (cover > since) since = cover;
    }
    const side = mode === "bank" ? "in" : "out";
    const pool = legacyLines("card", { light: true, since, until: date }).filter(line => line.kind === side).reduce((sum, line) => sum + Number(line.cents), 0);
    const used = Number(store.get(
      `SELECT COALESCE(SUM(l.try_minor), 0) AS n FROM fin_events e JOIN bank_lines l ON l.event_id = e.id
       WHERE e.type = 'legacy_reclass' AND +e.status = 'active' AND l.role = 'pos' AND l.ref = '' AND l.side = ?`,
      mode === "bank" ? "C" : "D",
    ).n) || 0;
    return { since, available: Math.max(0, pool - used) };
  }
  function reclass(user, body = {}, { requestId = "" } = {}) {
    const mode = text(body.mode);
    if (!["bank", "card"].includes(mode)) throw new HttpError(400, "Aktarım Bankaya Geçmiş Say (bank) ya da Kart Borcuna Aktar (card) olmalı.", { code: "bank-legacy-mode", field: "mode" });
    const account = rowOf(body.accountId);
    if (!account) throw new HttpError(404, "Banka hesabı bulunamadı.", { code: "bank-account-missing" });
    assertActive(account);
    if (mode === "bank" ? !bankFormOk(account) : !(account.kind === "card" && account.status === "active")) throw new HttpError(400, mode === "bank" ? `${labelOf(account)}: POS bakiyesi yalnız etkin TL Vadesiz, Ticari ya da Diğer hesaba aktarılır.` : `${labelOf(account)} kredi kartı hesabı değil.`, { code: "bank-account-invalid" });
    const date = period ? period.movementDate(body, { label: "Tarih" }) : today();
    if (date < account.opening_date) throw new HttpError(409, `Tarih hesabın açılışından (${account.opening_date.split("-").reverse().join(".")}) önce olamaz.`, { code: "bank-before-opening" });
    const amount = parseMinor(body.amount, { label: "Tutar" });
    const lines = reclassLines(mode, accountShape(account), amount);
    assertLines(lines);
    const result = bank.post({
      user, module: "bank", op: "assign", requestId, scope: "bank.legacy.reclass", body, prev: { mode, accountId: account.id },
      write: () => {
        // Aktarılabilir tutar işlemin içinde okunur (aynı anda iki aktarım aynı bakiyeyi iki kez taşıyamaz). GG2 (plan §10.3 "D'den sonraki eski POS
        // ve kart satırları"): yalnız hedef hesabın açılışından (ve etkin Devir Kapanışı gününden) sonra, verilen tarihe kadar; tahsilat ('in')
        // Bankaya Geçmiş Say'ın, kartla ödeme ('out') Kart Borcuna Aktar'ın havuzu (önceden 108.00'ın bütün bakiyesi netlenip aktarılıyordu:
        // açılıştan önceki POS parası açılışın içinde iki kez sayılıyor, kart borcu bankaya mahsup ediliyordu). Önceki aktarımlar (etkin) havuzdan düşer.
        const { since, available } = reclassAvailable(mode, account, date);
        if (amount > available) throw new HttpError(409, `Hesabı Atanmamış POS / Kart hareketlerinden (108.00) bu hesabın açılışından (${dayText(since)}) sonra ${mode === "bank" ? "bankaya geçmemiş POS tahsilatı" : "kart borcuna aktarılmamış kartla ödeme"} ${moneyText(available)}; daha fazlası aktarılamaz. Açılıştan önceki hareketler Kurulum Sihirbazı'ndaki Devir Kapanışı'yla kapanır.`, { code: "bank-legacy-exceeds", availableMinor: available });
        const header = bank.voucher({ type: "legacy_assign", date, bankRef: account.id, origin: "wizard", description: `${mode === "bank" ? "Bankaya Geçmiş Say" : "Kart Borcuna Aktar"} · ${labelOf(account)}` }, []);
        const event = bank.voucher({ type: "legacy_reclass", date, bankRef: account.id, origin: "wizard", description: `${mode === "bank" ? "Bankaya Geçmiş Say" : "Kart Borcuna Aktar"} · Hesabı Atanmamış POS / Kart` }, lines);
        writeJob(user, header, { accountId: account.id, date, reclass: { mode, amountMinor: amount }, reclassEventId: event.id, rows: [] });
        return { id: header.id, no: event.no };
      },
      audit: { type: "bank.legacy.reclassed", entityId: account.id, payload: { mode, amountMinor: amount, date } },
    });
    if (result?.replayed) return { replayed: true, id: result.refId };
    return result;
  }

  // ---------- Alt Hesap Mizanı (rapor verisi) ----------
  /**
   * Alt Hesap Mizanı (102/108/300/309 alt hesapları ve alınan evrakın 101.01/101.02, 121.01/121.02 alt hesapları; dönem). GG2 (1.000.000 hareket): para satırları tek kaynaktan tek geçişte toplanır
   * (moneyLines periodGroups) — önceden bütün Ana Defter kuruluyordu (100.000 satırda ~1,7 sn, 1.000.000'da ~40 sn; o sürede sunucu başka isteğe
   * yanıt vermiyordu). Alt hesap, Ana Defter'in kuralıyla (moneyAccount: yol + bağ) bulunur; ana hesap yoldan (havale 102, POS 108, kurumsal kart
   * 309, kredi 300). Ana Defter ↔ tek kaynak eşitliğini kapı her yazımda ve Mutabakat Testi denetler.
   */
  const MAIN_OF_WAY = Object.freeze({ bank: "102", card: "108", ccard: "309", loan: "300" });
  function subTrialData({ from = "", to = "" } = {}) {
    if ((from && !isDate(from)) || (to && !isDate(to))) throw new HttpError(400, "Geçerli bir tarih aralığı seçin.", { code: "date-invalid" });
    const names = { ...UNASSIGNED_SUBS };
    const refs = { accounts: {}, pos: {} };
    for (const row of store.all("SELECT id, kind, gl, gl_sub AS sub, bank_name AS bankName, name FROM bank_accounts")) {
      names[row.sub] = `${row.bankName} · ${row.name}`;
      refs.accounts[row.id] = { kind: row.kind, gl: row.gl, glSub: row.sub };
    }
    for (const row of store.all("SELECT id, gl_sub AS sub, name FROM pos_terminals")) {
      names[row.sub] = row.name;
      refs.pos[row.id] = { glSub: row.sub };
    }
    const subs = new Map();
    const mainsOf = new Map();
    // Tüm zamanlar (ekranın açılışı): hesapların ve POS'ların saklanan toplamları + bağsız satırların yol toplamları (veri değişmedikçe yeniden
    // okunmaz). Dönem verilirse tek geçişte dönem toplamları.
    const WAY_OF_KIND = kind => (kind === "card" ? "ccard" : kind === "loan" ? "loan" : "bank");
    const groups = from || to
      ? money.periodGroups({ from, to })
      : [
        ...Object.entries(refs.accounts).map(([id, account]) => ({ way: WAY_OF_KIND(account.kind), ref: id, ...money.refTotal({ ref: id }) })),
        ...Object.keys(refs.pos).map(id => ({ way: "card", ref: id, ...money.refTotal({ ref: id }) })),
        ...Object.entries(money.unassignedWays()).map(([way, sums]) => ({ way, ref: "", ...sums })),
      ].filter(group => group.count === undefined || group.count > 0).map(group => ({ way: group.way, ref: group.ref, opening: 0, debit: group.debit, credit: group.credit }));
    // 2.5.0 Ç7a tur 2b (KG-6 = A; pos-commission.mjs): POS'un alt hesabı (108.POS) Ana Defter'in maddeleriyle — satış günü komisyon maddesi ve gün fişinin net 108 satırı.
    // KTA-X (S-D4A11-2 = A): yeni yılda K'de bankaya geçmemiş POS kaydının ≤K izi (modül satırı ve satış günü komisyonu) Ana Defter'deki gibi devrin gününde (K+1) — iz satırı oradan
    // kaldırılıp K+1'e konur (para satırları kaynağı lib/bank/money-lines.mjs aynen; düzeltme yalnız burada), komisyon commissionTrial'ın devir tabanıyla. Devirsiz dosyada taban yok.
    const devirBase = period?.devirBase?.() || "";
    const posDelta = new Map();
    const cellOf = posId => {
      if (!posDelta.has(posId)) posDelta.set(posId, { opening: 0, debit: 0, credit: 0 });
      return posDelta.get(posId);
    };
    const placeAt = (cell, date, debit, credit, sign) => {
      if (to && date > to) return;
      if (from && date < from) cell.opening += sign * (debit - credit);
      else {
        cell.debit += sign * debit;
        cell.credit += sign * credit;
      }
    };
    if (devirBase) {
      const trace = devirPosTraceOf(store, devirBase);
      const day = dayAfterOf(devirBase);
      for (const row of trace.rows) {
        if (!refs.pos[row.posId]) continue;
        const debit = row.minor > 0 ? row.minor : 0;
        const credit = row.minor < 0 ? -row.minor : 0;
        placeAt(cellOf(row.posId), row.date, debit, credit, -1);
        placeAt(cellOf(row.posId), day, debit, credit, 1);
      }
    }
    for (const [posId, delta] of commissionTrial(store, { from, to, devirBase })) {
      const cell = cellOf(posId);
      cell.opening += delta.opening;
      cell.debit += delta.debit;
      cell.credit += delta.credit;
    }
    for (const [posId, delta] of posDelta) {
      if (!refs.pos[posId]) continue;
      let group = groups.find(item => item.way === "card" && item.ref === posId);
      if (!group) groups.push((group = { way: "card", ref: posId, opening: 0, debit: 0, credit: 0 }));
      group.opening = Number(group.opening) + delta.opening;
      group.debit = Number(group.debit) + delta.debit;
      group.credit = Number(group.credit) + delta.credit;
    }
    for (const group of groups) {
      const main = MAIN_OF_WAY[group.way];
      if (!main) continue;
      const method = group.way === "bank" ? "bank" : group.way === "loan" ? "loan" : "card";
      const target = moneyAccount(method, group.ref || "", refs);
      if (!target.sub) continue;
      const row = subs.get(target.sub) || { sub: target.sub, account: target.account, opening: 0, debit: 0, credit: 0 };
      row.opening += Number(group.opening);
      row.debit += Number(group.debit);
      row.credit += Number(group.credit);
      subs.set(target.sub, row);
      mainsOf.set(main, (mainsOf.get(main) || 0) + Number(group.opening) + Number(group.debit) - Number(group.credit));
    }
    // Bankaya Tahsile Ver (plan §3.11 hesap planı "101.01 Portföydeki Çekler, 101.02 Tahsile Verilen Çekler", madde 6): alınan evrak varsa 101 ve
    // alt hesapları (Ana Defter'in kendi kuralıyla, yalnız alınan evrakın maddeleri). Doğrulama T4: önceden yalnız şirkette bir tahsil kaydı
    // varken görünüyordu; Ana Defter 101'de portföy dururken Alt Hesap Mizanı'nda 101.01 yoktu.
    // Doğrulama tur 2 G1 (plan §3.11 madde 5): Ana Defter KURULMADAN, SQL toplamıyla (lib/bank/collections.mjs chequeSubTrial; kurallar Ana Defter'in
    // 101 satırlarının aynısı, eşdeğerlik testi). Önceden her açılışta bütün alınan evrak için yevmiye kuruluyordu (15.000 evrakta ~0,7 sn).
    // 2.2.0 İz 4.2 (plan §3.11a): senet 121.01 / 121.02 (ana hesabı 121); çek 101.01 / 101.02.
    const documents = chequeSubTrial(store, { from, to });
    for (const [sub, sums] of documents) {
      const account = mainOfSub(sub);
      subs.set(sub, { sub, account, ...sums });
      mainsOf.set(account, (mainsOf.get(account) || 0) + sums.opening + sums.debit - sums.credit);
    }
    if (documents.size) Object.assign(names, CHEQUE_SUB_NAMES);
    const tl = value => Math.round(value) / 100;
    const rows = [...subs.values()]
      .sort((a, b) => a.sub.localeCompare(b.sub))
      .map(row => ({ sub: row.sub, account: row.account, name: names[row.sub] || "", opening: tl(row.opening), debit: tl(row.debit), credit: tl(row.credit), balance: tl(row.opening + row.debit - row.credit) }));
    const mains = ["101", "102", "108", "121", "300", "309"].map(account => {
      const balanceMinor = mainsOf.get(account) || 0;
      const subMinor = [...subs.values()].filter(row => row.account === account).reduce((sum, row) => sum + row.opening + row.debit - row.credit, 0);
      return { account, name: CHART[account] || "", balance: tl(balanceMinor), subTotal: tl(subMinor), ok: balanceMinor === subMinor };
    }).filter(item => item.balance || item.subTotal);
    return { rows, mains, from, to };
  }

  return { create, update, setStatus, remove, deletedList, restoreDeleted, setOpening, list, summary, choices, selectorBalances, cardsOf, legacy, assign, setup, runs, undo, reclass, useNegative, usePos, subTrialData, settings, view, recent, setupDismissed, dismissSetup, rowOf, openingOf, movementInfo, movementInfoPlain, newCount, badgeCount, carryBoundary };
}
