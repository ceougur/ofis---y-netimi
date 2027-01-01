// 2.5.1 D3 — devir planının OKUYUCUSU (docs/devir/D3-D4-TASARIM.md §3.2). Şirket dosyasından devir planının olgularını (plan.mjs buildDevirPlan girdisi) TEK okuma işleminde
// (çağıran BEGIN açar: WAL anlık görüntüsü) toplu SQL ile okur; cari / öğe başına ağır okuma yok (ders 47). HİÇBİR ŞEY YAZMAZ.
//
// Tek kaynaklar OKUNUR, DEĞİŞTİRİLMEZ: karma yevmiye (routes/ledger.mjs build / book), tek borç sırası (lib/obligation-queue.mjs buildObligations + lib/obligation-input.mjs
// girdi kurucusu), şüpheli ayırıcısı (lib/doubtful-gl.mjs allocateDoubtful + lib/bank/doubtful.mjs yükleyicileri), stok değerlemesi (lib/stock-valuation.mjs), mali tablo
// hesabının kapanış günü (lib/financial-statements.mjs closingDayOf), Kural Farkı planı (lib/ledger-opening.mjs). Hiçbir işlevin davranışı değişmedi; dışa açılan işlev yok.
import { vatPeriodMap } from "../invoice-cancel.mjs";
import { createHash } from "node:crypto";
import { buildObligations, devirLooseOf, openCardPieces } from "../obligation-queue.mjs";
import { createObligationInput } from "../obligation-input.mjs";
import { allocateDoubtful } from "../doubtful-gl.mjs";
import { doubtfulCredits, doubtfulRows } from "../bank/doubtful.mjs";
import { createStockValuation, loadValuationInput } from "../stock-valuation.mjs";
import { closingDayOf, priorResultsOf } from "../financial-statements.mjs";
import { bookTypeOf } from "../book-type.mjs";
import { LEDGER_RULE_VERSION, localDayOf, reconcile, trialBalance } from "../general-ledger.mjs";
import { taxSharesOfEntries } from "../tax-shares.mjs";
import { vatCarryAt, vatCarryWalk, vatOffsetCarries, vatOpeningResidue, vatPendingCarry } from "../vat-carry.mjs";
import { CLOSE_RULE_WAIVE, closeDaySql } from "../accounts.mjs";
import { postedRuleDiffCorrections, ruleDiffCorrectionPlan, ruleDiffCorrectionYear } from "../ledger-opening.mjs";
import { INVOICE_KINDS } from "../invoice-math.mjs";
import { voucherNoText } from "../ledger-vouchers.mjs";
import { createExpensePayment, isAdvanceItem } from "../expense-payment.mjs";
import { correctedThrough, createLockGuide } from "../lock-guide.mjs";
import { doubtfulPieceOf, movementDayOf } from "./doubtful-piece.mjs";
import { historyRows } from "./history.mjs";
import { kalemKunyesi } from "./open-items.mjs";
import { dayAfter } from "./plan.mjs";
import { DEVIR_YEARS_KEY, devirYearsOfSetting } from "./archives.mjs";
import { kdvMahsupSonrasiAylar, tersKayitKSonrasiOlgusu } from "./preflight.mjs";
import { cutPricesOf } from "../stock-price.mjs";

/**
 * Şemadaki HER tablonun devirdeki sınıfı (tasarım §2; BAŞ MİMAR KARARI 27.11 (4): adı planda geçmeyen beş defter tablosu dahil). D dokunulmaz · O ortak katman · B ≤K budanır,
 * yeni yılda açılış · A açık olan kalır, kapanmış ≤K budanır. Şemada olup burada olmayan tablo planda "siniflandirilmamis-tablo" sorunudur (plan §8.16; test kırılır).
 * date: B / A tablosunun kesim ölçütü (satırın tarihi; YYYY-MM-DD ya da ISO anı) — yalnız sayım (ön izleme); budamanın kendisi D4'te.
 */
// 2.5.2 D4a tur 2 (görev 8, ölçüm olc-planimp): içe aktarma kaydının günü programın YEREL günüdür (created_at UTC damgası; 01.01 00:30 İstanbul = 31.12 21:30 UTC). Önceden UTC günüyle
// (substr) sınıflanıyordu: yeni yılın ilk saatlerindeki yükleme arşiv yılına sayılıyor, yeni yıl dosyasından budanıyordu (kartın Kayıt Tarihi yeni yıldayken Geri Al kaydı kayboluyordu).
// SQLite 'localtime' sürecin saat dilimiyle (programın günü — lib/clock.mjs today — aynı süreç). Uygulayıcı (apply.mjs) aynı ifadeyi kullanır.
export const PLAN_IMPORT_DAY = "date(created_at, 'localtime')";
/**
 * 2.5.2 D4a TUR 10 — İş 1 / 7a (BM-D4A9-4 (3); S-KD-3 = B, S-SUR7-2 = A): K'den SONRA yüklenmiş (açılış satırının günü > K), kartın Kayıt Tarihi K ve öncesinde olan yüklenen kartın (Excel /
 * tablo; Mevcut Borcu Taksitlendir değil) "Excel'de ödenmiş" açılış satırı. Genel defter ve cari defter bu tutarı kartın Kayıt Tarihi'nde sayar → devrin tarih bölmesi onu K'de ödenmiş sayar:
 * arşivde KALIR (K bakiyesi), yeni yılda yükleme günlü İZ olarak kalır (Tahsilat okumaları; lib/accounts.mjs izCredit), tutarı devrin kart açılışına girmez (çift sayılmasın).
 * `e`: plan_entries takma adı; `k`: K'nin SQL yer tutucusu. Devirsiz / bu satırı olmayan dosyada boş küme.
 */
export const excelLateSql = (e, k = "?") =>
  `(${e}.opening = 1 AND ${e}.kind = 'in' AND COALESCE(${e}.devir_run, '') = '' AND ${e}.date > ${k} AND ${e}.plan_id IN (SELECT x.id FROM plans x WHERE COALESCE(x.import_id, '') <> '' AND COALESCE(x.covers_balance, 0) = 0 AND COALESCE(NULLIF(x.registered_on, ''), substr(x.created_at, 1, 10)) <= ${k}))`;
/** 2.5.5 (göç 69): devrin borç sırası geçmişinin günü = devredilen yıldan sonraki ilk gün (öbür devir satırları gibi K+1) → sonraki devirde ≤K budanır, arşivde kalır. */
export const DEVIR_HISTORY_DAY = "((CAST(year AS INTEGER) + 1) || '-01-01')";
export const DEVIR_TABLE_CLASSES = Object.freeze({
  users: { sinif: "O" }, roles: { sinif: "O" }, sessions: { sinif: "O" }, mobile_access: { sinif: "O" }, mobile_codes: { sinif: "O" }, mobile_devices: { sinif: "O" }, mobile_sessions: { sinif: "O" },
  settings: { sinif: "D" }, records: { sinif: "D" }, overrides: { sinif: "D" }, deleted_records: { sinif: "D" }, notes: { sinif: "D" }, phones: { sinif: "D" }, liens: { sinif: "D" },
  tasks: { sinif: "D" }, messages: { sinif: "D" }, case_notes: { sinif: "D" }, source_snapshots: { sinif: "D" }, case_documents: { sinif: "D" },
  chat_conversations: { sinif: "D" }, chat_members: { sinif: "D" }, chat_messages: { sinif: "D" }, dataset_rows: { sinif: "D" }, dataset_imports: { sinif: "D" },
  free_sheets: { sinif: "D" }, free_rows: { sinif: "D" }, free_cells: { sinif: "D" }, free_history: { sinif: "D" }, plan_groups: { sinif: "D" }, accounts: { sinif: "D" }, stock_items: { sinif: "D" },
  audit_events: { sinif: "D" }, error_log: { sinif: "D" }, integrity_log: { sinif: "D" }, edoc_usage: { sinif: "D" }, edoc_usage_meta: { sinif: "D" }, einvoice_inbox: { sinif: "D" }, invoice_repeats: { sinif: "D" },
  // 2.5.8 (göç 71): teklif ve sipariş iki dosyada da kendi numarasıyla durur; siparişin kalanı arşivdeki faturalardan okunur (lib/order-remaining.mjs).
  trade_docs: { sinif: "D" }, trade_doc_lines: { sinif: "D" },
  message_sends: { sinif: "D" }, wa_batches: { sinif: "D" }, wa_jobs: { sinif: "D" }, wa_job_pdfs: { sinif: "D" },
  maliyet_sekmeler: { sinif: "D" }, maliyet_kartlar: { sinif: "D" }, maliyet_satirlar: { sinif: "D" }, maliyet_adimlar: { sinif: "D" }, maliyet_hucreler: { sinif: "D" }, maliyet_basliklar: { sinif: "D" },
  staff_members: { sinif: "D" }, pos_terminals: { sinif: "D" }, pos_rates: { sinif: "D" }, fx_rates: { sinif: "D" }, bank_holidays: { sinif: "D" }, bank_accounts: { sinif: "D" },
  bank_statements: { sinif: "D" }, bank_statement_lines: { sinif: "D" }, bank_matches: { sinif: "D" }, request_keys: { sinif: "D" }, backup_meta: { sinif: "D" }, edoc_usage_defter: { sinif: "D" },
  payments: { sinif: "B", date: "date" }, cash_entries: { sinif: "B", date: "date" }, account_entries: { sinif: "B", date: "date" }, stock_moves: { sinif: "B", date: "date" },
  plan_entries: { sinif: "B", date: "date" }, plan_imports: { sinif: "B", date: PLAN_IMPORT_DAY }, fin_events: { sinif: "B", date: "date" },
  bank_lines: { sinif: "B", date: "(SELECT e.date FROM fin_events e WHERE e.id = t.event_id)" }, vat_offsets: { sinif: "B", date: "date" }, invoice_offsets: { sinif: "B", date: "date" },
  invoices: { sinif: "B", date: "issue_date" }, invoice_lines: { sinif: "B", date: "(SELECT i.issue_date FROM invoices i WHERE i.id = t.invoice_id)" },
  // BAŞ MİMAR KARARI 27.11 (4) (B-2; C2 §11, C3 §11 önerisi): saklanan fiş ve donmuş defter ≤K budanır, yeni yılda açılış fişi / kapsam K.
  ledger_vouchers: { sinif: "B", date: "date" }, ledger_voucher_lines: { sinif: "B", date: "(SELECT v.date FROM ledger_vouchers v WHERE v.id = t.voucher_id)" },
  // 2.5.2 D4a tur 2 (göç 58 / 59; BM-D4A1-1 = A): KDV açılışının dönem boyutu ≤K budanır (yeni yılda yeniden açılış); arşiv başvurusu dokunulmaz.
  vat_openings: { sinif: "B", date: "date" }, archive_refs: { sinif: "D" },
  // 2.5.2 D4a TUR 6 (göç 60): kayıt tahsilatı alt defterinin devir açılışı ≤K budanır (yeni yılda yeniden açılış).
  payment_openings: { sinif: "B", date: "date" },
  // 2.5.2 D4a TUR 6 (göç 63): KDV Özeti detayının devir açılışı (date = KDV günü; yalnız devir yazar).
  vat_invoice_openings: { sinif: "B", date: "date" },
  // 2.5.2 D4a TUR 6 (göç 61; S-D4B1-1): ürün kartı fiyat geçmişi para değildir, dokunulmaz (iki dosyada aynen; sonraki devir yalnız kendi K'sinden sonraki değişikliği okur).
  stock_price_history: { sinif: "D" },
  // 2.5.5 (göç 69): devrin borç sırası geçmişi (cari başına yıl satırı; yalnız devir yazar) eski yılın kaydıdır — sıradan devirde yeni yıla taşınmaz.
  devir_history: { sinif: "B", date: DEVIR_HISTORY_DAY },
  ledger_snapshots: { sinif: "B", date: "date" }, ledger_snapshot_runs: { sinif: "B", date: "through" }, ledger_valuation_cards: { sinif: "B", date: "(SELECT r.through FROM ledger_snapshot_runs r WHERE r.no = t.run)" },
  pos_sales: { sinif: "A", date: "date" }, pos_items: { sinif: "A", date: "value_date" }, bank_plans: { sinif: "A", date: "planned_date" }, bank_jobs: { sinif: "A", date: "due_date" },
  trash: { sinif: "A", date: "substr(deleted_at, 1, 10)" }, cheques: { sinif: "A", date: "issue_date" }, cheque_events: { sinif: "A", date: "date" }, cheque_collections: { sinif: "A", date: "given_date" },
  doubtful_receivables: { sinif: "A", date: "date" }, doubtful_provisions: { sinif: "A", date: "date" }, plans: { sinif: "A", date: "registered_on" }, plan_items: { sinif: "A", date: "due_date" },
});

const has = (store, table) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
const columns = (store, table) => new Set(store.all(`PRAGMA table_info(${table})`).map(row => row.name));

// 2.5.2 KTA-X (S-D4A11-2 = A — kullanıcı 04.12.2026 17:14 UTC; BM-D4A13-1 (1)): K'de bankaya geçmemiş POS kaydı devri DURDURMAZ. Kaydın ≤K modül satırı (cari tahsilatı / fatura peşini —
// account_entries; taksit kartı tahsilatı — plan_entries) ve işlem başlığı yeni yılda İZ olarak kalır (devir_run; cari satırında devir_role = 'pos'): POS kaydı, Asıl POS İşlemi ve yeni yıldaki
// banka aktarımı ona bağlı. Defterde iz satırı K+1'de B 108.POS brüt / A 519 açılışıdır; ≤K'de yazılmış satış günü komisyonu K+1'de ters satırla (B 519 / A 108.POS; ödeme kuruluşunda 0) —
// routes/ledger.mjs rows(). Cari okuyucuları izi 0 sayar (bakiye carinin devir açılışında).
// Desteklenmeyen alt durumlar (yeni yılda bu sürümde doğru açılamaz — ön izleme ve takas DURDURUR, ileti 'pos-bekleyen-kismi'): Onarım Bekliyor kaydı, Banka Fişi'nden POS satırı,
// asıl işlemi bulunamayan kayıt, iadesi olan kısmi kayıt.
// KTA-POS2 (S-KTAPOS-2 = A; göç 67): kayıt (dosya) tahsilatı (payments) ve stok satışı (stock_moves) artık DURDURMAZ — iz devir_run + devir_role 'pos' (apply.mjs keepPosTrace);
// stok ve kayıt okuyucuları izi süzer, para okuyucuları POS kaydının karşılığı olarak okur (okuyucu tablosu: docs/devir/2.5.2-DEVAM/ktapos2-tasarim.md).
// KTA-POS (S-KTAX-1 = A): fatura peşini (iz yeni yıl kopyasında cari tahsilatı izine çevrilir — apply.mjs keepPosTrace) ve kısmi aktarım (yalnız bekleyen taksitler taşınır —
// apply.mjs carryPartialPos) artık DURDURMAZ.
// Kâhin / tasarım: docs/devir/2.5.2-DEVAM/kta-x-istem.txt. Bekleyen kümesi apply.mjs pruneNewYear'ın 'done' tanımının tümleyeni (AYNI koşul).
const POS_CARRY_SIGMA = "(CASE WHEN i.role = 'refund' THEN -1 ELSE 1 END) * (i.commission_minor + CASE WHEN s.tax_mode = 'excluded' THEN i.tax_minor ELSE 0 END + i.fee_minor)";
// lib/bank/pos-commission.mjs SCOPE ile AYNI (satış günü komisyonu yazılan kalemler; ödeme kuruluşu — tax_kind 'vat' — dışarıda).
const POS_CARRY_SCOPE = "s.status NOT IN ('void', 'repair') AND s.tax_kind <> 'vat' AND i.status IN ('pending', 'settled') AND i.role IN ('sale', 'refund')";
// KTA-POS: kaydın yeni yıla taşınan taksiti — K ve öncesinde bankaya geçmemiş (bekleyen ya da K'den sonra geçmiş). ?2 = K.
export const POS_CARRY_PART = "NOT (i.status = 'settled' AND i.settled_on <> '' AND i.settled_on <= ?2)";
export const POS_CARRY_SALES_SQL = "SELECT s.id, s.event_id AS eventId, s.pos_id AS posId, s.kind, s.src, s.status, s.date, s.gross_minor AS gross FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1))";
/**
 * K'de bankaya geçmemiş POS kayıtlarının yeni yıla taşınması (KTA-X). store: canlı (budamadan önce) ya da yeni yıl kopyası (budamadan sonra — aynı küme kalır). Dönüş:
 * { satislar: [{ id, eventId, posId, kind, date, grossMinor, sigmaMinor, satirlar: [{ tablo, id }] }], posBazinda: { posId: { brutMinor, komisyonMinor, netMinor, adet } },
 *   desteklenmeyen: [{ posId, satis, tarih, tutarMinor, neden }] } — neden: 'onarim' | 'banka-fisi' | 'kaynaksiz' (KTA-POS2: 'kayit-tahsilati' / 'stok-satisi' / 'kismi-iade' artık üretilmez).
 * Kısmi kayıtta (taksitlerinden biri K ve öncesinde bankaya geçmiş) grossMinor / signedMinor / sigmaMinor yalnız taşınan taksitlerden; kismi: true, kayitBrutMinor kaydın bütünü.
 */
export function posCarryOf(store, K) {
  const out = { satislar: [], posBazinda: {}, desteklenmeyen: [] };
  if (!K || !has(store, "pos_sales") || !has(store, "pos_items")) return out;
  const sales = store.all(POS_CARRY_SALES_SQL, K);
  if (!sales.length) return out;
  const tables = ["account_entries", "plan_entries", "payments", "stock_moves"].filter(table => has(store, table) && columns(store, table).has("event_id"));
  const bankLines = has(store, "bank_lines");
  for (const sale of sales) {
    const why = [];
    const rows = [];
    let signed = 0;
    for (const table of tables) {
      const source = table === "account_entries" ? "source" : "''";
      for (const row of store.all(`SELECT id, ${table === "stock_moves" ? "CASE kind WHEN 'in' THEN 'out' ELSE 'in' END" : table === "payments" ? "'in'" : "kind"} AS kind, amount, ${source} AS source FROM ${table} WHERE event_id = ? AND event_id <> ''`, sale.eventId)) {
        // KTA-POS2 (S-KTAPOS-2 = A): kayıt (dosya) tahsilatı (payments) ve stok satışı (stock_moves) da taşınır — iz göç 67'nin rolüyle (devir_role 'pos'; apply.mjs keepPosTrace),
        // stok / kayıt okuyucuları izi süzer. 'kayit-tahsilati' / 'stok-satisi' nedenleri kalktı (iletiler sözlükte durur — eski önizleme sonucu okunur cümle verir).
        rows.push({ tablo: table, id: row.id });
        signed += (row.kind === "out" ? -1 : 1) * Math.round(Math.abs(Number(row.amount) || 0) * 100);
      }
    }
    if (bankLines && Number(store.get("SELECT COUNT(*) AS n FROM bank_lines WHERE event_id = ?", sale.eventId).n)) why.push("banka-fisi");
    if (sale.status === "repair") why.push("onarim");
    // KTA-POS (S-KTAX-1 = A) — kısmi aktarım: K ve öncesinde bankaya geçmiş taksitler eski yılda kalır; yeni yıla yalnız bekleyen taksitler (brüt, komisyon, valör AYNEN) taşınır
    // (apply.mjs carryPartialPos). Kaydın tutarı ve ≤K komisyonu yalnız bu taksitlerden (POS_CARRY_PART). (KTA-POS2: iadesi olan kısmi kayıt da — aşağıda.)
    const settledK = Number(store.get(`SELECT COUNT(*) AS n FROM pos_items i WHERE i.sale_id = ? AND NOT ${POS_CARRY_PART}`, sale.id, K).n) || 0;
    // KTA-POS2 ((2b) — S-KTAPOS-1 = B ile aynı turda): iadesi olan kısmi kayıt ve kısmi iade kaydı da taşınır (apply.mjs carryPartialPos — kalemler yeniden dağıtılmaz; asıl satışın
    // bütünü ve eski yılda kalan iade parçaları devir_base'e). 'kismi-iade' nedeni artık üretilmez (iletiler sözlükte durur).
    if (sale.status === "active" && sale.src !== "cancel" && !rows.length) why.push("kaynaksiz");
    const sigma = Number(store.get(`SELECT COALESCE(SUM(${POS_CARRY_SIGMA}), 0) AS n FROM pos_items i JOIN pos_sales s ON s.id = i.sale_id WHERE s.id = ? AND ${POS_CARRY_SCOPE} AND ${POS_CARRY_PART}`, sale.id, K).n) || 0;
    const gross = settledK ? Number(store.get(`SELECT COALESCE(SUM(i.gross_minor), 0) AS n FROM pos_items i WHERE i.sale_id = ? AND i.status <> 'void' AND ${POS_CARRY_PART}`, sale.id, K).n) || 0 : Number(sale.gross) || 0;
    if (settledK) signed = (signed < 0 ? -1 : 1) * gross;
    // KTA-POS (5, 6): kaydın taşınan taksitlerinin ilk / son valörü — Devir Raporu'nun bekleyen POS bölümü ve dürüst ileti (aşağıda) aynı sorgudan.
    const valors = store.get(`SELECT MIN(i.value_date) AS ilk, MAX(i.value_date) AS son FROM pos_items i WHERE i.sale_id = ? AND i.status <> 'void' AND ${POS_CARRY_PART}`, sale.id, K) || {};
    const item = { id: sale.id, eventId: sale.eventId, posId: sale.posId, kind: sale.kind, date: sale.date, grossMinor: gross, sigmaMinor: sigma, signedMinor: signed, valorIlk: String(valors.ilk || ""), valorSon: String(valors.son || ""), satirlar: rows, ...(settledK ? { kismi: true, kayitBrutMinor: Number(sale.gross) || 0 } : {}) };
    out.satislar.push(item);
    const pos = (out.posBazinda[sale.posId] ||= { brutMinor: 0, komisyonMinor: 0, netMinor: 0, adet: 0 });
    pos.brutMinor += signed;
    pos.komisyonMinor += sigma;
    pos.netMinor += signed - sigma;
    pos.adet += 1;
    // KTA-POS (5): dürüst ileti — kaydın taşınan taksitlerinin en geç valörü. Valörü K ve öncesindeyse bankaya geçişi işlenince geçiş günü valör olur (lib/bank/pos.mjs settleDateOf;
    // dönem kilidi yoksa) ve kayıt bekleyen kümeden çıkar; valörü K'den sonraysa beklemek kümeyi DEĞİŞTİRMEZ (küme K gününün durumuna göre).
    const valor = item.valorSon;
    for (const neden of new Set(why)) out.desteklenmeyen.push({ posId: sale.posId, satis: sale.id, tarih: sale.date, tutarMinor: Number(sale.gross) || 0, neden, valor });
  }
  return out;
}

/**
 * 2.5.2 D4a TUR 6 (S-D4B1-1 = A — faturasız girişli ürünün K değeri K'deki kart fiyatıyla; devir K gününün değerini dondurur): değerleme girdisindeki ürün kartlarının birim fiyatı
 * K günü SONUNDAKİ fiyata çekilir (stock-price.mjs cutPricesOf; değişiklik yoksa bugünkü kart fiyatı AYNEN). Yalnız devir
 * planının değerlemesi (arşivin kapanışı, yeni yılın açılışı) bunu okur; canlı dosyanın raporları DEĞİŞMEZ. Dönüş: girdinin kendisi (geçmiş yoksa) ya da kartları değişmiş kopyası.
 * Arşiv kopyası da aynı fiyatı alır (apply.mjs prepareArchive — arşivin dondurulan kartları K günü).
 */
export function cardPricesAtCut(store, input, K) {
  const prices = cutPricesOf(store, K);
  if (!prices.size) return input;
  return { ...input, items: input.items.map(item => (prices.has(item.id) ? { ...item, unitPriceE4: Math.round(prices.get(item.id) * 10000) } : item)) };
}
const minor = value => Math.round((Number(value) || 0) * 100);
const ms = start => Math.round((performance.now() - start) * 10) / 10;

// Veri damgasına giren denetim izi türleri (D3 tur 4): YALNIZ verinin değişimini yazan iz (kayıt düzenleme / silme satır sayısını değiştirmez — izi değiştirir). Giriş (auth.*), lisans,
// kullanıcı / rol, rapor / özet görüntüleme, WhatsApp gönderimi, mobil ve benzeri izler damgayı DEĞİŞTİRMEZ — yoksa ön izlemeden sonra bir kullanıcının girişi devri "kayıt girildi" diye durdururdu.
// D3 tur 5 (tur 4 DOĞRULANMADI-4; BM-T4-2 KABUL — "liste bu turda sınanır"): kaynak tarayan kalıcı test (test/devir-d3-damga-kaynak.test.mjs) programdaki HER iz türünü bu iki listeden
// biriyle sınıflandırır — yeni bir iz türü (yeni para yazıcısı) listeye girmeden eklenirse test kırılır. Eklenen: kayıt tahsilatı (payments — para tablosu; düzeltmesi satır sayısını
// değiştirmez) ve kayıt eşleştirmesinin tahsilat taşıması (payments.case_key).
export const DATA_AUDIT_TYPES = Object.freeze(["invoice.%", "account.%", "plan.%", "cheque.%", "cash.%", "bank.%", "stock.%", "doubtful.%", "tax.%", "ledger.%", "accounting.%", "company.%", "import.%", "settings.%", "staff.%", "case.payment.%", "dataset.bonds.moved"]);
// D3 tur 5: VERİ ad alanında olup veriyi DEĞİŞTİRMEYEN iz türleri — görüntüleme / dışa aktarma (fatura PDF'i, ekstre, liste Excel'i), entegratör bağlantı denemesi, ekran durumu, şirket
// SEÇİMİ / erişim / öbür şirketin açılıp silinmesi (kayıt defteri; bu dosyanın verisi değil), içe aktarmanın ön okuması. Tur 4'te "invoice.%" / "account.%" / "company.%" önekleri bunları da
// sayıyordu: ön izlemeden sonra bir fatura PDF'ini açmak ya da cari ekstresini indirmek devri "veri değişti" diye yanlış durdururdu (eski kodda kırmızı: test/devir-d3-damga.test.mjs).
export const NON_DATA_AUDIT_TYPES = Object.freeze(["%.exported", "invoice.pdf", "invoice.pdf.bulk", "invoice.ubl.bulk", "invoice.integrator.tested", "invoice.restore-notice.dismissed", "invoice.repeat-notice.dismissed", "import.sheet.read", "company.selected", "company.access", "company.created", "company.deleted", "settings.client.updated", "settings.office.updated"]);
const DATA_AUDIT_SQL = `SELECT COUNT(*) AS n, COALESCE(MAX(rowid), 0) AS m FROM audit_events WHERE (${DATA_AUDIT_TYPES.map(() => "type LIKE ?").join(" OR ")}) AND NOT (${NON_DATA_AUDIT_TYPES.map(() => "type LIKE ?").join(" OR ")})`;
/** Veri damgasının satır sayısı / en büyük rowid'iyle saydığı tablolar (yeni kayıt ve silme; düzeltmeyi iz türü karşılar). */
export const DEVIR_DAMGA_TABLES = Object.freeze(["account_entries", "cash_entries", "stock_moves", "plan_entries", "plans", "plan_items", "invoices", "invoice_lines", "cheques", "cheque_events", "fin_events", "bank_lines", "vat_offsets", "invoice_offsets", "payments", "doubtful_receivables", "doubtful_provisions", "ledger_vouchers", "accounts", "stock_items", "bank_jobs", "pos_items"]);

/**
 * Veri damgası (tasarım §3.9): okuma anındaki veri — para tablolarının satır sayısı / en büyük rowid'i, verinin değişimini yazan denetim izinin sayısı / son satırı ve dönem kilidi.
 * Ön izlemeden sonra girilen, düzenlenen ya da silinen kayıt damgayı değiştirir; giriş, görüntüleme ve dışa aktarma değiştirmez.
 */
export function devirVeriSurumu(store) {
  const parts = [];
  for (const table of DEVIR_DAMGA_TABLES) {
    if (!has(store, table)) continue;
    const row = store.get(`SELECT COUNT(*) AS n, COALESCE(MAX(rowid), 0) AS m FROM ${table}`);
    parts.push(`${table}:${row.n}:${row.m}`);
  }
  if (has(store, "audit_events")) {
    const row = store.get(DATA_AUDIT_SQL, ...DATA_AUDIT_TYPES, ...NON_DATA_AUDIT_TYPES);
    parts.push(`iz:${row.n}:${row.m}`);
  }
  parts.push(`lock:${store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || ""}`);
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 24);
}
const dataVersionOf = devirVeriSurumu;

/**
 * Ön izlemeden sonra veri değişti mi? (uzman görüşü (2) → BAŞ MİMAR KARARI 27.11 — SORULABİLEN tek işlev; kullanımı devri UYGULAYAN pakette: değiştiyse devir iletiler.mjs
 * onIzlemeBayatIletisi ile DURUR). onIzleme: ön izleme sonucunun planı ya da veri damgası (plan.meta.veriSurumu). Dönüş: { degisti, onceki, simdiki }.
 */
export function onIzlemedenSonraDegisti(store, onIzleme) {
  const before = typeof onIzleme === "string" ? onIzleme : onIzleme?.meta?.veriSurumu || onIzleme?.plan?.meta?.veriSurumu || "";
  const now = devirVeriSurumu(store);
  return { degisti: !before || before !== now, onceki: before, simdiki: now };
}

/** Tablo bazında sayım (ön izlemenin "Taşınacak Hareket" satırı; tasarım §3.3): B / A tablolarında ≤K ve >K, öbürlerinde toplam. Ortak katman (O) sayılmaz — 001'de de (madde 42). */
function tableCounts(store, K) {
  const out = [];
  const problems = [];
  const tables = store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map(row => row.name);
  for (const table of tables) {
    const spec = DEVIR_TABLE_CLASSES[table];
    if (!spec) {
      // Geçici göç tabloları (ör. integrity_log_v20) yeniden adlandırılmadan kalmışsa da görünür olsun.
      problems.push({ kod: "siniflandirilmamis-tablo", tablo: table });
      continue;
    }
    if (spec.sinif === "O") continue;
    const total = Number(store.get(`SELECT COUNT(*) AS n FROM ${table}`).n) || 0;
    if (spec.sinif === "D" || !spec.date) {
      out.push({ table, sinif: spec.sinif, toplam: total, kOncesi: 0, kSonrasi: total });
      continue;
    }
    const row = store.get(`SELECT COALESCE(SUM(CASE WHEN COALESCE(d, '') <= ?1 THEN 1 ELSE 0 END), 0) AS le, COALESCE(SUM(CASE WHEN COALESCE(d, '') > ?1 THEN 1 ELSE 0 END), 0) AS gt FROM (SELECT ${spec.date} AS d FROM ${table} t)`, K);
    out.push({ table, sinif: spec.sinif, toplam: total, kOncesi: Number(row.le) || 0, kSonrasi: Number(row.gt) || 0 });
  }
  return { counts: out, problems };
}

/** Şüpheli kayıtların K'deki durumu: yükleyiciler aynen, ≤K kayıt / karşılık / alacak satırlarıyla ayırıcı (lib/doubtful-gl.mjs allocateDoubtful) — K sonrası tahsilat 128'i düşürmesin. */
export function doubtfulAt(store, K) {
  const rows = doubtfulRows(store);
  if (!rows.records.length) return { list: [], byParty: new Map(), rows, parties: new Set() };
  const records = rows.records
    .filter(record => record.date <= K)
    .map(record => (record.status === "released" && (!record.closedDate || record.closedDate > K) ? { ...record, status: "open", closedDate: "", closeEventId: "" } : record));
  const provisions = rows.provisions.filter(item => item.date <= K);
  const credits = doubtfulCredits(store, new Set(records.map(record => record.party))).filter(credit => credit.date <= K);
  const { state } = allocateDoubtful({ records, provisions, credits, linked: rows.linked || null, writeOrder: rows.writeOrder || null });
  const list = [];
  const byParty = new Map();
  for (const record of records) {
    const s = state.get(record.id);
    if (!s) continue;
    const item = { id: record.id, party: record.party, date: record.date, remainingMinor: Number(s.remaining) || 0, provisionMinor: Number(s.provision) || 0 };
    list.push(item);
    if (item.remainingMinor > 0) {
      if (!byParty.has(record.party)) byParty.set(record.party, []);
      byParty.get(record.party).push({ id: record.id, date: record.date, remainingMinor: item.remainingMinor });
    }
  }
  return { list, byParty, rows, parties: new Set(rows.records.map(record => record.party)) };
}

/**
 * Evrakın K'deki durumu: K ve öncesindeki son olayın varış durumu + bankaya tahsile verilmişlik (cheque_collections).
 * Sıra tarih, yazım anı (apply.mjs ile aynı); S-258-95 = A: önceki devrin satırı gününün ilk olayıdır (devir yapılmadan 1 Ocak tarihiyle işlenmiş çek ondan sonra gelir).
 */
function chequesAt(store, K) {
  if (!has(store, "cheques") || !has(store, "cheque_events")) return [];
  const collections = has(store, "cheque_collections");
  const rows = store.all(
    `SELECT c.id, c.direction, c.instrument, c.amount, c.account_id AS party, c.serial_no AS serial, c.due_date AS due,
            (SELECT e.to_status FROM cheque_events e WHERE e.cheque_id = c.id AND e.date <= ?1 ORDER BY e.date DESC, e.kind = 'devir', e.created_at DESC, e.rowid DESC LIMIT 1) AS stateK,
            ${collections ? "(SELECT COUNT(*) FROM cheque_collections k WHERE k.cheque_id = c.id AND k.given_date <= ?1 AND (k.closed_date = '' OR k.closed_date > ?1))" : "0"} AS inBank,
            ${collections ? "(SELECT k.id FROM cheque_collections k WHERE k.cheque_id = c.id AND k.given_date <= ?1 AND (k.closed_date = '' OR k.closed_date > ?1) ORDER BY k.given_date DESC, k.rowid DESC LIMIT 1)" : "''"} AS collectionId
     FROM cheques c WHERE c.deleted_at IS NULL ORDER BY c.id`,
    K,
  );
  // 2.5.2 D4a TUR 7 (İş 3; BM-D4A6-1 (1) — evrak künyesinin VERİSİ; d4a7-tasarim.md §0 (d)): K'de bankada tahsildeki evrağın açık tahsil kaydının başlığı (Bankaya Tahsile Ver — fin_events; numarası
  // BNK-<yıl>-…) ve verilme günü. Yeni yıl kopyasında ≤K başlık budandığı için numara canlıdan (devirsiz) okunur; devir arşiv başvurusuna bunu yazar (apply.mjs 6b). Tek toplu sorgu (ders 47).
  const collectionIds = rows.map(row => row.collectionId).filter(Boolean);
  const slips = new Map();
  if (collectionIds.length && has(store, "fin_events")) {
    for (const row of store.all("SELECT k.id, k.given_date AS givenDate, COALESCE(e.no, '') AS no FROM json_each(?) j CROSS JOIN cheque_collections k ON k.id = j.value LEFT JOIN fin_events e ON e.id = k.event_id", JSON.stringify(collectionIds))) {
      slips.set(row.id, { kayit: row.id, no: row.no || "", tarih: row.givenDate || "" });
    }
  }
  const out = [];
  for (const row of rows) {
    if (!row.stateK) continue; // K'den sonra alınmış / verilmiş evrak
    // Önceki devrin olayı bankadaki evrakta "bank" yazar; evrakın kendi durumu portföydür, bankada oluşunu yalnız açık tahsil kaydı söyler.
    let state = row.stateK === "bank" ? "portfolio" : row.stateK;
    if (state === "portfolio" && Number(row.inBank) > 0) state = "bank";
    const open = ["portfolio", "bank", "endorsed", "bounced", "pending"].includes(state);
    if (!open) continue;
    out.push({ id: row.id, direction: row.direction, instrument: row.instrument, amountMinor: minor(row.amount), party: row.party || "", serial: row.serial || "", due: row.due || "", stateK: state, ...(state === "bank" && slips.has(row.collectionId) ? { collection: slips.get(row.collectionId) } : {}) });
  }
  return out;
}

/**
 * D3 tur 4 — uzman görüşü (4) → BAŞ MİMAR KARARI 27.11: stokta ÜRÜN ÜRÜN değişmez. Ürün başına K miktarı DEĞERLEMEDEN BAĞIMSIZ (tek toplu SQL — stok hareketlerinin işaretli toplamı; ders 47):
 * planın açılış miktarı (değerlemeden) bununla ürün ürün karşılaştırılır (plan.mjs değişmez "stok-urun"). Dönüş: Map(ürün → binde bir miktar, tamsayı).
 */
function stockQtyAt(store, K) {
  if (!has(store, "stock_moves")) return new Map();
  // KTA-POS2 (göç 67): önceki devrin bekleyen POS izi (stok satışı, devir_role 'pos') miktar değil — K miktarı açılışta zaten var.
  const trace = columns(store, "stock_moves").has("devir_role") ? " AND devir_role = ''" : "";
  return new Map(store.all(`SELECT item_id AS id, SUM(CASE WHEN kind = 'out' THEN -qty ELSE qty END) AS q FROM stock_moves WHERE date <= ?${trace} GROUP BY item_id`, K).map(row => [row.id, Math.round((Number(row.q) || 0) * 1000)]));
}

/**
 * 2.5.4 (BM-254-IKI-KART; S-KD3-3 = a: devirli = devirsiz): kart başına, borç sırasının K'de kartta açık bıraktığı pay (kuruş) — taksitler, taksitlere bölünmemiş kalan ve karttan geri ödenen para;
 * şüpheliye alınmış kısım HARİÇ (devirde kendi satırındadır). Kartların borcu devirde tek net satırdır; hangi kartın ne kadar taşıdığı yeni yılda yalnız bu paydan bilinir
 * (lib/obligation-queue.mjs withDevir).
 */
function addCardShares(shares, items) {
  for (const item of items) {
    if (!item.planId || item.side !== "receivable") continue;
    shares.set(item.planId, (shares.get(item.planId) || 0) + Math.max(0, minor(item.remaining) - minor(item.doubtful)));
  }
}
/**
 * 2.5.4 (BM-254-IKI-KART; S-KD3-3 = a) — birden çok taksit kartı olan carinin kartlarına: açık parçaları (pieces — yeni yılın kuracağıyla aynı işlev) ve bağsız paranın o kartta kapattığı, kartlar arasında
 * YER DEĞİŞTİREBİLEN kısım. Devirsiz dosyada para, alındığı gün açık olan kartlara bugünkü vade sırasıyla gider: kart sonradan yeniden dağıtılınca ya da kapatılınca öbür karta geçebilir; alındığı gün başka
 * kart yoksa o kartındır. gevsekMinor: öbür kartlardan en az biri, araMinor: hepsi açıkken alınan (üç ve daha çok kartta ayrışır). Şüpheli pay ve kart açılmadan önce alınmış para (avans: kartları
 * doğarken açılış sırasıyla kapatır) yer değiştirmez.
 */
function addCardFreedom({ lines, cardById, schedules, result }) {
  const own = lines.filter(line => line.origin === "plan" && line.kind === "plan" && cardById.has(line.planId)).map(line => ({ line, card: cardById.get(line.planId) }));
  if (own.length < 2) return;
  for (const row of own) {
    row.schedule = schedules?.get(row.card.id) || [];
    row.pieces = row.card.closedAtK ? [] : openCardPieces({ planId: row.card.id, date: row.line.date, at: row.line.at, total: row.card.totalMinor, paid: row.card.paidMinor }, row.schedule);
  }
  const open = own.filter(row => row.pieces.length);
  if (open.length < 2) return;
  const before = devirLooseOf(result);
  for (const { line, card, schedule, pieces } of open) {
    const others = open.filter(row => row.card !== card).map(row => row.line);
    const days = others.map(other => other.date).sort();
    let gevsekMinor = 0;
    let araMinor = 0;
    for (const itemId of [...schedule.map(item => item.id), "rest"]) {
      for (const { born, mode, minor: taken } of result.closuresOf(`plan:${card.id}:${itemId}`)) {
        if (born < line.date || (mode !== "auto" && mode !== "locked")) continue;
        if (born >= days[0]) gevsekMinor += taken;
        if (born >= days[days.length - 1]) araMinor += taken;
      }
    }
    // Önceki devirden gelen kartta o devrin parası (payın boş kısmı) yalnız o devrin kartları arasında yer değiştirir.
    const old = line.devirCard ? Math.max(0, before?.get(card.id) || 0) : 0;
    if (others.some(other => other.devirCard)) gevsekMinor += old;
    if (others.every(other => other.devirCard)) araMinor += old;
    Object.assign(card, { pieces, gevsekMinor, araMinor });
  }
}
/**
 * Taksit kartları (K'de var olan): ≤K net tahsilat (kart başına; tek toplu sorgu), K'de kapalı mı, kapanış kuralı.
 * D3 tur 6 (dar kontrol D3 tur 1–5 ORTA-1; BAŞ MİMAR KARARI 27.11 23:01): kapanış günü programın TANIMIYLA (lib/accounts.mjs closeDaySql — cari ekstresi, genel defter 689, kilit,
 * mutabakat aynı ifade): closed_at; 2.0.13 öncesi kapatılmışta closed_at boş → son güncelleme günü; Kayıt Tarihi'nden önce değil. Önceden yalnız closed_at okunuyordu: eski sürümde
 * kapatılmış kart K'de AÇIK sayılıyor, yeni yılda kalanıyla açılacaktı (devirli ≠ devirsiz); carisizse kalanı 127'ye karşılık yazılıp sebepsiz modül farkı durdurması doğuyordu.
 */
function cardsAt(store, K) {
  if (!has(store, "plans")) return [];
  const cols = columns(store, "plans");
  const closeRule = cols.has("close_rule") ? "p.close_rule" : `'${CLOSE_RULE_WAIVE}'`;
  const opened = cols.has("registered_on") ? "COALESCE(NULLIF(p.registered_on, ''), substr(p.created_at, 1, 10))" : "substr(p.created_at, 1, 10)";
  // Sütunu eksik depo (2.0.13 öncesi şema; göçten geçmiş dosyada olmaz): aynı tanımın yedek kolu.
  const closedAt = cols.has("closed_at") && cols.has("registered_on") ? closeDaySql("p") : `MAX(${cols.has("closed_at") ? "COALESCE(p.closed_at, substr(p.updated_at, 1, 10))" : "substr(p.updated_at, 1, 10)"}, ${opened})`;
  const paid = has(store, "plan_entries") ? "COALESCE((SELECT SUM(CAST(ROUND((CASE WHEN e.kind = 'in' THEN e.amount ELSE -e.amount END) * 100) AS INTEGER)) FROM plan_entries e WHERE e.plan_id = p.id AND e.date <= ?1), 0)" : "0";
  // 7a: K'den sonra yüklenmiş, Kayıt Tarihi ≤K kartın Excel açılışı K'de ödenmiştir (excelLateSql).
  const lateExcel = has(store, "plan_entries") && cols.has("import_id") && columns(store, "plan_entries").has("devir_run") ? `COALESCE((SELECT SUM(CAST(ROUND(e.amount * 100) AS INTEGER)) FROM plan_entries e WHERE e.plan_id = p.id AND ${excelLateSql("e", "?1")}), 0)` : "0";
  return store
    .all(
      `SELECT p.id, COALESCE(p.account_id, '') AS party, p.total, p.status, ${closeRule} AS closeRule, ${closedAt} AS closedAt, ${opened} AS opened,
              ${cols.has("covers_balance") ? "p.covers_balance" : "0"} AS coversBalance, ${cols.has("invoice_id") ? "p.invoice_id" : "''"} AS invoiceId, ${paid} AS paidMinor, ${lateExcel} AS lateExcelMinor
       FROM plans p WHERE p.deleted_at IS NULL ORDER BY p.id`,
      K,
    )
    .filter(row => row.opened <= K)
    .map(row => ({
      id: row.id,
      party: row.party,
      totalMinor: minor(row.total),
      paidMinor: (Number(row.paidMinor) || 0) + (Number(row.lateExcelMinor) || 0),
      ...(Number(row.lateExcelMinor) ? { excelIzMinor: Number(row.lateExcelMinor) } : {}),
      closedAtK: row.status === "closed" && Boolean(row.closedAt) && String(row.closedAt).slice(0, 10) <= K,
      closeRule: row.closeRule === CLOSE_RULE_WAIVE ? "waive" : "keep",
      coversBalance: Number(row.coversBalance) === 1,
      invoiceId: row.invoiceId || "",
    }));
}

/**
 * K sonrası satırların ≤K faturaya bağları (tasarım §3.5 madde 7): açık fatura → devir kalemi, kapanmış → arşiv başvurusu (plan.mjs ayırır).
 * İkinci devirde ≤K fatura önceki devrin kalemi de olabilir (belgesi o yılın arşivindedir): künyesi kalemin kimliğinden ve açıklamasından (arsiv).
 * keptCheques: yeni yılda KALAN ≤K evrak (K'de açık — chequesAt); evrağın fatura bağı (cheques.invoice_id) yalnız onlarda ve K'den sonra alınan / verilen evrakta yazılır (budanan evrakta değil).
 */
export function linksAfter(store, K, keptCheques = new Set()) {
  const out = [];
  if (!has(store, "invoices")) return out;
  const kalemler = columns(store, "account_entries").has("devir_run") ? "FROM account_entries WHERE date <= ?1 AND devir_run <> '' AND id GLOB 'devir-[0-9][0-9][0-9][0-9]-kalem-inv:*'" : "";
  const kunyeler = new Map(kalemler ? store.all(`SELECT id, note ${kalemler}`, K).map(row => [row.id, kalemKunyesi(row.id, row.note)]) : []);
  const add = (table, rowId, field, date, invoiceId) => out.push({ table, rowId, field, date, invoiceId, ...(kunyeler.has(invoiceId) ? { arsiv: kunyeler.get(invoiceId) } : {}) });
  const before = `SELECT id FROM invoices WHERE issue_date <= ?1${kunyeler.size ? ` UNION ALL SELECT id ${kalemler}` : ""}`;
  if (has(store, "account_entries")) {
    const cols = columns(store, "account_entries");
    if (cols.has("invoice_id")) for (const row of store.all(`SELECT id, date, invoice_id AS inv FROM account_entries WHERE date > ?1 AND invoice_id <> '' AND invoice_id IN (${before})`, K)) add("account_entries", row.id, "invoice_id", row.date, row.inv);
    if (cols.has("refund_of")) for (const row of store.all(`SELECT id, date, refund_of AS inv FROM account_entries WHERE date > ?1 AND refund_of <> '' AND refund_of IN (${before})`, K)) add("account_entries", row.id, "refund_of", row.date, row.inv);
  }
  if (has(store, "invoice_offsets")) {
    for (const row of store.all(`SELECT id, date, invoice_id AS inv FROM invoice_offsets WHERE date > ?1 AND invoice_id IN (${before})`, K)) add("invoice_offsets", row.id, "invoice_id", row.date, row.inv);
    // D3 tur 2 (gerçek bağ, tek borç sırası 0. adım — Mahsup Et iki belgeyi birlikte kapatır): mahsubun KARŞI faturası da ≤K olabilir (belge >K, karşı belge ≤K; ya da iki belge ≤K).
    for (const row of store.all(`SELECT id, date, counter_id AS inv FROM invoice_offsets WHERE date > ?1 AND counter_type = 'invoice' AND counter_id IN (${before})`, K)) add("invoice_offsets", row.id, "counter_id", row.date, row.inv);
    // D3 tur 4 (S-T2-1 = B): mahsubun karşı belgesi ≤K Alacak Yaz / Borç Yaz SATIRI da olabilir (counter_type 'entry') — bağ o satırın devir kalemine yönelir.
    if (has(store, "account_entries")) for (const row of store.all("SELECT id, date, counter_id AS entry FROM invoice_offsets WHERE date > ?1 AND counter_type = 'entry' AND counter_id IN (SELECT id FROM account_entries WHERE date <= ?1)", K)) {
      if (kunyeler.has(row.entry)) add("invoice_offsets", row.id, "counter_id", row.date, row.entry);
      else out.push({ table: "invoice_offsets", rowId: row.id, field: "counter_id", date: row.date, invoiceId: "", entryId: row.entry });
    }
  }
  // D3 tur 2 (tasarım §3.5 madde 7 "iade bağı", G14 (1); tek borç sırası karar (2) "iade → asıl fatura"): K'den SONRA kesilmiş iade faturasının ≤K asıl faturası.
  if (columns(store, "invoices").has("original_id")) for (const row of store.all(`SELECT id, issue_date AS date, original_id AS inv FROM invoices WHERE issue_date > ?1 AND original_id <> '' AND original_id IN (${before})`, K)) add("invoices", row.id, "original_id", row.date, row.inv);
  if (has(store, "cheque_events") && columns(store, "cheque_events").has("invoice_id")) for (const row of store.all(`SELECT id, date, invoice_id AS inv FROM cheque_events WHERE date > ?1 AND invoice_id <> '' AND invoice_id IN (${before})`, K)) add("cheque_events", row.id, "invoice_id", row.date, row.inv);
  if (has(store, "fin_events")) for (const row of store.all(`SELECT id, date, invoice_id AS inv FROM fin_events WHERE date > ?1 AND invoice_id <> '' AND invoice_id IN (${before})`, K)) add("fin_events", row.id, "invoice_id", row.date, row.inv);
  // 2.5.2 D4a TUR 5 (İş 3; BM-D4A4-1 (1)): faturayla kaydedilen evrağın fatura bağı (cheques.invoice_id — evrak faturanın parçası). Fatura açık kalem olarak devredildiyse bağ devir kalemine,
  // ≤K kapanmışsa '' + arşiv başvurusu (plan.mjs / apply.mjs 9, 9b). Evrağın "faturaya bağlı" kilidi yeni yılda AYNEN (routes/cheques.mjs — arşiv başvurusundan okunur).
  if (has(store, "cheques") && columns(store, "cheques").has("invoice_id")) {
    for (const row of store.all(`SELECT id, issue_date AS date, invoice_id AS inv FROM cheques WHERE deleted_at IS NULL AND invoice_id <> '' AND invoice_id IN (${before})`, K)) {
      if (row.date > K || keptCheques.has(row.id)) add("cheques", row.id, "invoice_id", row.date, row.inv);
    }
  }
  if (has(store, "plans") && columns(store, "plans").has("invoice_id")) for (const row of store.all(`SELECT id, COALESCE(NULLIF(registered_on, ''), substr(created_at, 1, 10)) AS date, invoice_id AS inv FROM plans WHERE deleted_at IS NULL AND invoice_id <> '' AND invoice_id IN (${before})`, K)) add("plans", row.id, "invoice_id", row.date, row.inv);
  return out;
}

/**
 * 2.5.2 D4a TUR 7 (İş 1 (f); d4a7-tasarim.md §0 (c); d4c-yenile-tasarim.md §0 / §1 adım 7) — DEVRİ YENİLE'NİN İKİ DOSYALI OKUYUCU ARAYÜZÜ (yalnız okuyucu; Yenile D4c TUR 2).
 * Devirden sonra ≤K veri arşiv dosyasında, K sonrası kullanıcı kayıtları yeni yıl dosyasındadır; yeni yıldaki bağ ≤K faturaya değil devrin yazdığı hedefe yönelir: açık kalmış faturada devir
 * kalemi (`devir-<yıl>-kalem-inv:<fatura>` / Borç–Alacak Yaz satırında `…-kalem-line:<satır>`), K'de kapanmış faturada '' + arşiv başvurusu (archive_refs.archive_id = eski hedef — apply.mjs 9b).
 * Bu işlev o iki biçimi ≤K belgenin kimliğine geri çevirir ve `linksAfter(devirsiz canlı, K, keptCheques)` ile AYNI satırları ({ table, rowId, field, date, invoiceId [, entryId] }) döndürür
 * (eşdeğerlik testi devir-d4a7-yenile-okuyucu). archive / newYear: { get, all } (salt okunur). Devrin kendi satırları (devir_run dolu) okunmaz.
 */
export function linksAfterTwoFiles({ archive, newYear, K }) {
  const out = [];
  if (!has(archive, "invoices")) return out;
  const oldInvoices = new Set(archive.all("SELECT id FROM invoices WHERE issue_date <= ?", K).map(row => row.id));
  const oldEntries = has(archive, "account_entries") ? new Set(archive.all("SELECT id FROM account_entries WHERE date <= ?", K).map(row => row.id)) : new Set();
  const refs = new Map(has(newYear, "archive_refs") ? newYear.all("SELECT src_table AS t, src_id AS id, field, archive_id AS target FROM archive_refs").map(row => [`${row.t}|${row.id}|${row.field}`, row.target || ""]) : []);
  const KALEM = /^devir-\d{4}-kalem-(inv|line):(.+)$/;
  // Yeni yıldaki değer → ≤K hedef: { kind: "inv" | "line", id } ya da null.
  const targetOf = (table, rowId, field, value) => {
    const match = KALEM.exec(String(value || ""));
    if (match) return { kind: match[1], id: match[2] };
    if (value === "" || value == null) {
      const old = refs.get(`${table}|${rowId}|${field}`);
      return old ? { kind: oldInvoices.has(old) ? "inv" : oldEntries.has(old) ? "line" : "", id: old } : null;
    }
    return oldInvoices.has(value) ? { kind: "inv", id: value } : null;
  };
  const own = (table, extra = "") => (columns(newYear, table).has("devir_run") ? `devir_run = ''${extra ? ` AND ${extra}` : ""}` : extra || "1 = 1");
  const take = (table, field, dateSql, where, { entryAllowed = false } = {}) => {
    if (!has(newYear, table) || !columns(newYear, table).has(field)) return;
    for (const row of newYear.all(`SELECT id, ${dateSql} AS date, ${field} AS value FROM ${table} WHERE ${own(table, where)}`, K)) {
      const target = targetOf(table, row.id, field, row.value);
      if (!target) continue;
      if (target.kind === "inv" && oldInvoices.has(target.id)) out.push({ table, rowId: row.id, field, date: row.date, invoiceId: target.id });
      else if (entryAllowed && target.kind === "line" && oldEntries.has(target.id)) out.push({ table, rowId: row.id, field, date: row.date, invoiceId: "", entryId: target.id });
    }
  };
  take("account_entries", "invoice_id", "date", "date > ?1");
  take("account_entries", "refund_of", "date", "date > ?1");
  take("invoice_offsets", "invoice_id", "date", "date > ?1");
  // Mahsubun karşı belgesi: fatura (counter_type 'invoice') ya da ≤K Borç / Alacak Yaz satırı (counter_type 'entry' — linksAfter'daki gibi invoiceId '' + entryId).
  take("invoice_offsets", "counter_id", "date", "date > ?1 AND counter_type = 'invoice'");
  take("invoice_offsets", "counter_id", "date", "date > ?1 AND counter_type = 'entry'", { entryAllowed: true });
  take("invoices", "original_id", "issue_date", "issue_date > ?1");
  take("cheque_events", "invoice_id", "date", "date > ?1");
  take("fin_events", "invoice_id", "date", "date > ?1");
  // Evrak (cheques.invoice_id): yeni yılda kalan evrak ya K'de açıktı ya K'den sonra alındı / verildi — linksAfter'ın iki koşulunun birleşimi; silinmiş evrak okunmaz.
  take("cheques", "invoice_id", "issue_date", "deleted_at IS NULL AND ?1 = ?1");
  take("plans", "invoice_id", "COALESCE(NULLIF(registered_on, ''), substr(created_at, 1, 10))", "deleted_at IS NULL AND ?1 = ?1");
  return out;
}

// ---------- D3 tur 4 — S-T2-1 = B: K'den SONRA yapılan Mahsup Et'in ≤K belgesi K kuyruğunda o mahsuba AYRILIR ----------
// KULLANICI 27.11.2026 14:18 UTC (AYNEN: "önerilerini uygula açık sorulara") — S-T2-1 = B: "devirde, yeni yılda (K'den sonra) yapılan 'Mahsup Et'in karşı belgesi eski yıldaki (K ve öncesi)
// bir alış faturasıysa devir planı o eski belgeyi K kuyruğunda o mahsuba AYIRIR — DEVİRLİ = DEVİRSİZ"; satış yönü, kısmi mahsup ve mahsubun sonradan silinmesi aynı kural.
// Bugünkü program Mahsup Et'i tarihten bağımsız, tek borç sırasının 0. adımında (her şeyden önce) uygular (lib/obligation-queue.mjs "0: Mahsup Et"). Devirsiz eşi bu yüzden:
//   (1) ayrılan tutar = devirsiz tek borç sırasının (carinin BÜTÜN satırları — programın bugünkü kuyruğu, aynı işlev) o mahsuba verdiği pay (ana faturanın kapatanlarından; kilitli dönem
//       sınırı ve sıra kuyruğun kendisinden — elle formül YOK);
//   (2) K kuyruğunda ≤K belge 0. adımdaki gibi bu pay kadar ÖNCEDEN azaltılır (başka kalemi netleyemez);
//   (3) mahsubun öbür belgesi K'den sonraysa pay yeni yıla o ≤K belgenin AÇIK KALEMİ olarak devreder ("yeni-yila-ayrildi"; yeni yılda mahsup o devir kalemine yönelir — D4a şartı);
//       iki belge de ≤K ise mahsup K'de uygulanmış sayılır ("k-de-kapandi"; yeni yılda yeniden uygulanmaz — D4a şartı).
// Ağır okuma yok (ders 47): devirsiz kuyruk YALNIZ böyle mahsubu olan carilerde kurulur. Silinmiş mahsup tabloda yoktur → hiçbir şey ayrılmaz.
// Önceki devrin fatura kalemi kuyrukta faturadır (anahtar `inv:<satır kimliği>`; lib/obligation-queue.mjs DEVIR_INVOICE_ITEM), mahsupta karşı taraf "entry" yazılmış olsa da.
const DEVIR_INVOICE_ITEM = /^devir-\d{4}-kalem-inv:/;
const entryKeyOf = id => `${DEVIR_INVOICE_ITEM.test(id) ? "inv" : "line"}:${id}`;
const docKeyOf = line => (line.origin === "invoice" && line.kind !== "in" && line.kind !== "out" ? `inv:${line.sourceId}` : line.origin === "account" && (line.kind === "debt" || line.kind === "credit") ? entryKeyOf(line.id) : "");
const counterKeyOf = offset => (offset.counterType === "invoice" ? `inv:${offset.counterId}` : entryKeyOf(offset.counterId));
const lineMinor = line => Math.round(((Number(line.debit) || 0) || (Number(line.credit) || 0)) * 100);

// 2.5.4 D1b — S-DKKS413-1 = A (kullanıcı 22.12.2026, AYNEN: "ÖNERİNİ UYGULA"; süren ilke S-KD3-3 = a: devirli = devirsiz): devirden ÖNCE, kilit YOKKEN yazılmış K sonrası satıştan iade de aynı yoldan
// ayrılır. Böyle iade asıl faturasının taksit kartını yazıldığı anda küçültür; K kuyruğu iadeyi görmezse bağsız para faturanın o kısmını kapatır, iadenin artanı yeni yılda başka borca giderdi (Gecikmiş 700
// ↔ devirsiz 1.000). Pay iadenin tutarı değil, faturadan KAPATTIĞI kısımdır (tek borç sırasının `returnShares`'i). Kilit varken yazılmış iade kartı küçültmez, kendi kesim kaydından yürür (KS41-2 = B) →
// ayrılmaz. `rows`'a girmez: o liste planın ve Devir Raporu'nun MAHSUP ayırmalarıdır; iadeyi yeni yıl dosyası kendi kaydından bilir.
const lateReturnsOf = (invoices, docs, lines, K) => {
  const returns = invoices.filter(row => row.kind === "sale_return" && !Number(row.lockMark) && docs.has(`inv:${row.originalId}`));
  if (!returns.length) return returns;
  const late = new Set(lines.filter(line => line.date > K).map(docKeyOf));
  return returns.filter(row => late.has(`inv:${row.id}`));
};

/** Carinin devirsiz tek borç sırasının girdisi (bütün satırları; programın bugünkü kuyruğu). */
const liveInput = ({ party, lines, tables, extras, input, today }) => input.withExtras(input.batchSettleInput(party, lines, tables, today), extras, party);

/** Bir carinin K sonrası mahsuplarının ve iadelerinin ≤K belgelere ayırımı. Dönüş: { lines (K kuyruğunun girdisi — ≤K satırlar, ayrılan pay düşülmüş), reserved: Map(kalem anahtarı → kuruş), docs, rows }. */
export function offsetReservations({ party, lines, own, tables, extras, input, K, today, queue = buildObligations }) {
  const docs = new Map();
  for (const line of own) {
    const key = docKeyOf(line);
    if (key) docs.set(key, line);
  }
  const later = (tables.offsetsOf?.get(party) || []).filter(offset => offset.date > K && (docs.has(`inv:${offset.invoiceId}`) || docs.has(counterKeyOf(offset))));
  const returns = lateReturnsOf(tables.invoicesOf?.get(party) || [], docs, lines, K);
  if (!later.length && !returns.length) return { lines: own, reserved: new Map(), docs, rows: [] };
  const full = queue(liveInput({ party, lines, tables, extras, input, today }));
  const cut = new Map();
  const reserved = new Map();
  const rows = [];
  const add = (map, key, minorValue) => map.set(key, (map.get(key) || 0) + minorValue);
  // 2.5.2 KİLİT TUR 4b-3 — BM 1 / S-K4B2-4 = A (kullanıcı 05.12.2026 03:35 UTC, AYNEN: "önerini uygula" — "S-KS35-6 = A devirli dosyada da geçerli: ≤K belgenin K'deki netleşmesi yerinde kalır;
  // S-T2-1 = B'nin örneği 01.01 = 250 olur (01.02 = 550 aynı)"): ayrılan pay her ≤K belgenin KENDİ kapanışından, NET görünümden (tek borç sırasının `offsetShares`'i). Önceden mahsubun GİRİLDİĞİ
  // faturanın fatura durumu kapatanından okunuyordu: KİLİT 4b-2'nin tek taraflı kuralında (S-K3-1 / S-KS35-6 = A) kilitli ≤K taraf yalnız K anındaki açığını alır (NET görünümde netleşme
  // dahil) — kilitsiz taraf tamamını; o okuma ≤K belgeyi K'de netleşmiş kısmıyla da mahsuba ayırıyordu (devirli S1 400 ↔ devirsiz 250). Payı 0 olan ≤K belge (K'de kapanmış) ayrılmaz: bağ arşiv
  // başvurusu olur, yeni yılda mahsup tek taraflı kuralla uygulanır (lib/obligation-queue.mjs 0. adım — devir kalemi / arşiv tarafı). İki belgesi ≤K mahsupta (S-K4B2-2 = A) iki pay eşittir.
  const shares = full.offsetShares || new Map();
  for (const offset of later) {
    const sides = [`inv:${offset.invoiceId}`, counterKeyOf(offset)];
    const old = sides.filter(key => docs.has(key));
    const own = shares.get(String(offset.id)) || new Map();
    const takeOf = key => Math.max(0, Math.round(own.get(key) || 0));
    const take = Math.max(0, ...old.map(takeOf));
    if (!(take > 0)) continue;
    for (const key of old) if (takeOf(key) > 0) add(cut, key, takeOf(key));
    const kind = old.length === 2 ? "k-de-kapandi" : "yeni-yila-ayrildi";
    if (kind === "yeni-yila-ayrildi") add(reserved, old[0], take);
    rows.push({ mahsup: offset.id, tarih: offset.date, belgeler: old, karsi: sides.find(key => !docs.has(key)) || "", tutarMinor: take, tur: kind });
  }
  for (const { id, originalId } of returns) {
    const key = `inv:${originalId}`;
    const take = Math.round(full.returnShares?.get(id)?.get(key) || 0);
    if (!(take > 0)) continue;
    add(cut, key, take);
    add(reserved, key, take);
  }
  if (!cut.size) return { lines: own, reserved, docs, rows };
  const shrunk = own.map(line => {
    const less = cut.get(docKeyOf(line));
    if (!less) return line;
    const left = Math.max(0, lineMinor(line) - less) / 100;
    return Number(line.debit) > 0 ? { ...line, debit: left } : { ...line, credit: left };
  });
  return { lines: shrunk, reserved, docs, rows };
}

/** Ayrılan payı K kuyruğunun kalemlerine geri ekler (belgenin açık kalemi; yoksa belgenin kendi verisinden kurulur — vade: faturanın vadesi / satırın Vade Tarihi, yoksa belge günü);
 *  şüpheli kayıtların ayrılan paya düşen kısmı da kalemindedir (doubtfulOnReserved). */
export function withReserved(items, { reserved, docs, lines }, queued) {
  if (!reserved.size) return items;
  const out = items.map(item => (reserved.has(item.key) ? { ...item, remaining: Math.round(item.remaining * 100 + reserved.get(item.key)) / 100 } : item));
  const present = new Set(items.map(item => item.key));
  const order = [...lines].sort((a, b) => (a.date === b.date ? String(a.at || "").localeCompare(String(b.at || "")) : a.date < b.date ? -1 : 1)).map(line => line.id);
  for (const [key, minorValue] of reserved) {
    if (present.has(key)) continue;
    const line = docs.get(key);
    const invoice = key.startsWith("inv:") ? (queued.invoices || []).find(row => row.id === line.sourceId) : null;
    out.push({
      key,
      kind: invoice ? "invoice" : "entry",
      side: Number(line.debit) > 0 ? "receivable" : "payable",
      lineId: line.id,
      invoiceId: invoice ? line.sourceId : "",
      planId: "",
      itemId: "",
      seq: 0,
      origin: line.origin,
      lineKind: line.kind,
      date: line.date,
      vade: (invoice ? invoice.dueDate : queued.dueDates?.get(line.id)) || line.date,
      at: line.at || "",
      rank: Math.max(0, order.indexOf(line.id)),
      sub: 0,
      amount: lineMinor(line) / 100,
      remaining: minorValue / 100,
      promise: queued.promises?.get(line.id) || "",
      due: true,
      doubtful: 0,
    });
  }
  return doubtfulOnReserved(out, reserved, queued.doubtfulRecords || []);
}
// 2.5.4 D1: K kuyruğu ayrılan payı görmediğinden şüpheli kaydın o faturaya düşen kısmı yersiz kalır, devir onu "faturasız" yazardı. Devirsizde kayıt o faturanın açığını tutar → artan, ayrılan
// payın kaleminde (alacak yönü; pay ve kalemin şüpheli olmayan kalanı kadar). Kuyruğun kendi dağıttığı şüpheli DEĞİŞMEZ.
function doubtfulOnReserved(items, reserved, records) {
  const minorOf = value => Math.round((Number(value) || 0) * 100);
  let rest = records.reduce((sum, row) => sum + Math.max(0, Number(row.remainingMinor) || 0), 0) - items.reduce((sum, item) => sum + minorOf(item.doubtful), 0);
  if (!(rest > 0)) return items;
  return items.map(item => {
    const take = item.side === "receivable" && reserved.has(item.key) ? Math.min(rest, reserved.get(item.key), minorOf(item.remaining) - minorOf(item.doubtful)) : 0;
    if (!(take > 0)) return item;
    rest -= take;
    return { ...item, doubtful: (minorOf(item.doubtful) + take) / 100 };
  });
}

// ---------- 2.5.4 D1 tur 2 — şüpheli faturaya devirden ÖNCE bağlanmış yeni yıl tahsilatı ----------
// Bağlı tahsilat faturayı her şeyden önce kapatır: devirsiz dosyada o faturayı önceden kapatmış bağsız para yerini ona bırakıp başka borca kayar. Devirli dosyada eski yılın kapanışları
// donmuştur; faturaya K'deki açığından fazlası bağlıysa fazlası başka borca akar, şüpheli ayırıcısı (lib/doubtful-gl.mjs) ise 128'den yalnız faturanın payını düşer → 128 / 120 devirsizden
// ayrılır, devir (ve Devri Yenile) hesap tutarsızlığı diye dururdu. Ölçü ayırıcının kendisidir: tahsilatın devirsiz dosyada 128'den düşürdüğü tutar faturanın devreden açığına SIĞMIYORSA ve
// bağ olmasa da AYNI tutar düşecekse (kayıt faturadan taşıyor; bağsız tahsilat en eski kayıttan düşer) bağ arşiv başvurusuna döner — 31.12'de kapanmış faturaya bağlı tahsilat gibi. Öbür bağlar
// (sığan tutar, faturanın içinde biten kayıt, faturayı gerçekten aşan ödeme) kaleme bağlı kalır. Şüpheli kaydın 31.12'den önce ya da yeni yılda olması fark etmez.
/** Carinin devirsiz dosyadaki şüpheli ayırması (K sonrası dahil): (tahsilat satırı, bağı yok sayılanlar) → 128'den düşen kuruş. */
function doubtfulTakes(store, rows, party) {
  const records = rows.records.filter(record => record.party === party);
  const credits = doubtfulCredits(store, new Set([party]));
  return (lineId, unlinked) => {
    const skip = new Set([...unlinked].map(id => `account:${id}`));
    const linked = rows.linked ? (credit, view) => (skip.has(credit.key) ? null : rows.linked(credit, view)) : null;
    const { allocations } = allocateDoubtful({ records, credits, linked });
    return (allocations.get(`account:${lineId}`)?.records || []).reduce((sum, item) => sum + item.minor, 0);
  };
}
/** Bir carinin böyle bağlarının tahsilat satırları. targets: ≤K faturalar içinde K sonrası bağı olanlar; live: () → devirsiz tek borç sırası, takes: doubtfulTakes (yalnız gerekince — ders 47). */
export function looseReceiptsOf({ items, targets, K, live, takes }) {
  const loose = new Set();
  for (const item of items) {
    if (item.side !== "receivable" || item.planId || !item.key.startsWith("inv:") || !targets.has(item.key.slice(4)) || !(minor(item.remaining) > 0)) continue;
    const receipts = new Map();
    let room = minor(item.remaining);
    for (const { lineId, kind, date, mode, minor: taken } of live().closuresOf(item.key)) {
      if (date <= K) continue;
      if (mode === "linked" && kind === "payment") receipts.set(lineId, (receipts.get(lineId) || 0) + taken);
      else if (mode === "linked" || mode === "offset") room = Math.max(0, room - taken); // iade ve mahsup kendi payını devreden açıktan alır (offsetReservations)
    }
    for (const [lineId, taken] of receipts) {
      const share = taken > room ? takes(lineId, loose) : 0;
      if (share > room && takes(lineId, [...loose, lineId]) === share) loose.add(lineId);
      else room = Math.max(0, room - taken);
    }
  }
  return [...loose];
}
/**
 * Tahsilat satırlarının fatura bağını taşıyan kayıtlar — `tablo|kimlik|alan`: cari satırının kendisi, çek / senette evrakın olayı. Öbür iki yerde bağ olamaz: tahsilatın banka işlemi bağ taşımaz
 * (event-copy.mjs), faturayla kaydedilen evrak faturanın gününü taşır (devir gününden önce).
 */
function linkRowsOf(store, lineIds) {
  if (!lineIds.length) return new Set();
  const out = new Set();
  for (const row of store.all("SELECT * FROM account_entries WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(lineIds))) {
    out.add(`account_entries|${row.id}|invoice_id`);
    if (row.source !== "cheque" || !row.source_id) continue;
    for (const event of store.all("SELECT id FROM cheque_events WHERE cheque_id = ?", row.source_id)) out.add(`cheque_events|${event.id}|invoice_id`);
  }
  return out;
}

/**
 * Karşılığı girilmemiş ödemeler (S-PG-9 = B; ön denetimin bilgi satırı): devir gününde açık kalan avans kalemleri — Vade Takip'in etiketiyle AYNI tanım (lib/expense-payment.mjs isAdvanceItem),
 * devrin kendi kuyruğundan. Silinmiş cari sayılmaz (kullanıcı onda işlem yapamaz). Dönüş: { adet, toplamMinor, cariler (büyükten küçüğe ad), tek, evrak, elle, kilitli }.
 */
function unmatchedPayments({ store, parties, obligations }) {
  const found = [];
  for (const party of parties) {
    if (party.deleted) continue;
    for (const item of obligations.get(party.id) || []) if (isAdvanceItem(item, { type: party.type }) && minor(item.remaining) > 0) found.push({ party, item });
  }
  if (!found.length) return { adet: 0 };
  const refunds = createExpensePayment({ store }).posRefundIds(found.filter(row => row.item.origin === "account").map(row => row.item.lineId));
  const rows = found.filter(row => !refunds.has(row.item.lineId));
  const lock = store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
  const sums = new Map();
  for (const { party, item } of rows) sums.set(party, (sums.get(party) || 0) + minor(item.remaining));
  const [first] = rows;
  return {
    adet: rows.length,
    toplamMinor: [...sums.values()].reduce((sum, value) => sum + value, 0),
    cariler: [...sums].sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name, "tr")).map(([party]) => party.name),
    tek: rows.length === 1 ? { ad: first.party.name, tarih: first.item.date, tutarMinor: minor(first.item.amount), acikMinor: minor(first.item.remaining) } : null,
    evrak: rows.some(row => row.item.origin === "cheque"),
    elle: rows.some(row => row.item.origin !== "cheque"),
    kilitli: rows.some(row => lock && row.item.date <= lock),
  };
}

/** Ön denetimin olguları (preflight.mjs; plan §5 + G4 + S-2 / S-3) — yalnız sayım ve küçük örnek listeleri. */
function preflightFacts({ store, ledger, live, K, today, accountList, names = new Map(), archives = [] }) {
  const facts = {};
  // D3 tur 4 — AYNI YIL İKİNCİ KEZ DEVREDİLEMEZ (BAŞ MİMAR KARARI 27.11): çalışma dosyasının devir yılları (devir.years — D4 yazar) ve şirketin arşiv kaydı (sirketler.json archives —
  // routes/devir.mjs işe koyar; yalnız BU şirketin kayıtları, dosyanın diskte olup olmadığıyla). Okunamayan ayar devir yok sayılır; kayıt yine denetler.
  facts.devirYillari = {
    dosya: devirYearsOfSetting(store.get("SELECT value FROM settings WHERE key = ?", DEVIR_YEARS_KEY)?.value || "").map(row => ({ yil: row.year, kesim: row.cutoff, tarih: row.at })),
    kayit: (archives || []).filter(row => /^\d{4}$/.test(String(row?.yil || ""))).map(row => ({ yil: String(row.yil), kesim: String(row.kesim || ""), tarih: String(row.tarih || ""), dosyaVar: row.dosyaVar !== false })),
  };
  const sample = (sql, ...args) => store.all(`${sql} LIMIT 20`, ...args);
  if (has(store, "invoices")) {
    const cols = columns(store, "invoices");
    const one = (where, ...args) => ({ adet: Number(store.get(`SELECT COUNT(*) AS n FROM invoices WHERE ${where}`, ...args).n) || 0, ornek: sample(`SELECT id, number, kind, issue_date AS date, COALESCE((SELECT a.name FROM accounts a WHERE a.id = invoices.account_id), '') AS cari, CAST(ROUND(try_payable * 100) AS INTEGER) AS tutarMinor FROM invoices WHERE ${where} ORDER BY issue_date, rowid`, ...args) });
    if (cols.has("e_status")) {
      // D3 tur 2 (gerçek veri tabanından; tur 1 yalnız e_status 'waiting' / 'processing' sayıyordu): Gönderilecekler'in tanımı programınkiyle AYNI (routes/invoices.mjs unsentSql:
      // 'waiting' YA DA numara almış, gönderilebilir türde, kâğıt olmayan ve gönderilmemiş / hata almış belge); "Sonucu Belirsiz" programınki gibi (uncertainSend: e_status 'none' iken
      // entegratör izi var — istek gitti, yanıt gelmedi) + İşleniyor ('processing'). Belirsiz olan bekleyen sayılmaz (iki kez durdurmaz). Canlı ortamda test serili gönderilmemiş
      // belgenin Gönderilecekler'den düşülmesi (unsentSql'in canlı kolu) burada YOK — raporda DENENMEYEN.
      const sendKinds = Object.entries(INVOICE_KINDS).filter(([, value]) => value.send).map(([key]) => `'${key}'`).join(", ");
      const adapter = cols.has("e_adapter") ? "COALESCE(e_adapter, '') <> ''" : "0";
      const uncertain = `(COALESCE(e_status, '') IN ('', 'none') AND ${adapter})`;
      const unsent = `(e_status = 'waiting' OR (COALESCE(e_status, '') IN ('', 'none', 'error') AND COALESCE(profile, '') <> 'KAGIT' AND COALESCE(number, '') <> '' AND kind IN (${sendKinds})))`;
      facts.eBelgeBekleyen = one(`status = 'issued' AND ${unsent} AND NOT ${uncertain} AND issue_date <= ?`, K);
      facts.eBelgeListedenSilinen = one("status = 'issued' AND e_status = 'withdrawn' AND issue_date <= ?", K);
      facts.eBelgeBelirsiz = one(`status = 'issued' AND (e_status = 'processing' OR ${uncertain}) AND issue_date <= ?`, K);
    }
    facts.taslakFatura = one("status = 'draft' AND issue_date <= ?", K);
  }
  // D3 tur 4 (karşılaştırma §9 "ne oldu"): adet + en eski işin tarihi (kullanıcı hangi işi arayacağını bilsin).
  const jobs = has(store, "bank_jobs") ? store.get("SELECT COUNT(*) AS n, COALESCE(MIN(due_date), '') AS first FROM bank_jobs WHERE status = 'pending'") : null;
  facts.bankaIsi = jobs ? { adet: Number(jobs.n) || 0, enEski: jobs.first || "" } : { adet: 0 };
  const draftMonth = store.get("SELECT value FROM settings WHERE key = 'bank.pos.draftMonth'")?.value || "";
  facts.posGunSonu = { ay: draftMonth };
  facts.posBekleyen = has(store, "pos_items") ? { adet: Number(store.get("SELECT COUNT(*) AS n FROM pos_items WHERE status = 'pending' AND value_date > ?", K).n) || 0 } : { adet: 0 };
  // Defter Mutabakatı (Ana Defter ↔ alt defterler; routes/ledger.mjs check() ile aynı tanım — canlı türetme + beklenenler).
  const rec = reconcile(trialBalance(live), ledger.expected(accountList));
  facts.defterMutabakati = { ok: rec.ok, dengeli: rec.balanced, farklar: rec.checks.filter(check => !check.ok).map(check => ({ hesap: check.code, defter: check.ledger, altDefter: check.subledger, fark: check.difference })) };
  // KG-16 "Açılış Olabilir" onay bekleyen kayıtlar (≤K; S-2).
  if (has(store, "account_entries") && columns(store, "account_entries").has("opening_review")) {
    const where = "e.opening_review = 'candidate' AND e.date <= ? AND a.deleted_at IS NULL";
    facts.acilisOlabilir = { adet: Number(store.get(`SELECT COUNT(*) AS n FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE ${where}`, K).n) || 0 };
  } else facts.acilisOlabilir = { adet: 0 };
  // Kural Değişikliği Farkı (KG-15; S-3): Yönetim → Kural Farkı Düzeltme ekranının planıyla AYNI tanım (fişle düzeltilebilen satırlar + alt defter hesabı farkları).
  const snapshots = ledger.snapshots;
  const cover = snapshots?.coverage?.() || "";
  const pending = snapshots?.state?.().pending || null;
  if (cover && !pending) {
    const diff = snapshots.ruleDiff({ live, detail: true });
    const lock = store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
    const posted = postedRuleDiffCorrections(store);
    const subledger = new Set(Object.keys(ledger.expected([], [], { every: true })));
    const plan = ruleDiffCorrectionPlan({ diff, subledger, year: ruleDiffCorrectionYear({ lock, cover, today }), postedByYear: posted.byYear });
    // D3 tur 3 — S-KD-1 (kullanıcı 27.11 = A): alt defter farkı TOPLAMDAN değil cari / alt hesap başına (ruleDiffCorrectionPlan excluded: hesap|alt hesap|cari, sıfır olmayan); satırları
    // iletiye (cari adı, hesap, yönlü tutar). S-KD-2 (= A): fiş tarihi (kilit + 1) K'den sonraysa ve düzeltilecek fark K ve öncesindeki maddelerdeyse fiş eski yılda yazılmalı — eski
    // yılın fişi (kilit K'den önceki güne alınınca: K'den önceki maddeler, yıl = K yılı, yeni yıldaki fişler ters kaydedilecek sayılır) ve dönem sonucuna etkisi; yeni yılda yazılmış fişler.
    const fisTarihi = dayAfter(lock || cover);
    const kOncesiFark = plan.sources.some(source => !source.excluded && source.date <= K);
    const newYearVouchers = kOncesiFark ? posted.active.filter(voucher => voucher.date > K) : [];
    let eskiYil = null;
    if (kOncesiFark && (fisTarihi > K || newYearVouchers.length)) {
      const year = Number(K.slice(0, 4));
      const kept = new Map([...posted.byYear].filter(([postYear]) => Number(postYear) <= year));
      const before = ruleDiffCorrectionPlan({ diff: { ...diff, entries: (diff.entries || []).filter(entry => entry.date < K) }, subledger, year, postedByYear: kept });
      eskiYil = {
        fisTarihi: K,
        tutarMinor: before.lines.reduce((sum, line) => sum + line.debit, 0),
        // Dönem sonucuna etkisi: fişin 6 / 7 sınıfı satırları (gider borcu kârı azaltır) — artı: kâr artar.
        karEtkisiMinor: -before.lines.filter(line => line.account[0] === "6" || line.account[0] === "7").reduce((sum, line) => sum + line.debit - line.credit, 0),
        satirlar: before.lines.map(line => ({ hesap: line.account, alt: line.sub || "", borc: line.debit, alacak: line.credit })),
      };
    }
    const voucherTotal = id => Number(store.get("SELECT COALESCE(SUM(debit_minor), 0) AS n FROM ledger_voucher_lines WHERE voucher_id = ?", id)?.n) || 0;
    facts.kuralFarki = {
      satir: plan.lines.length,
      altDefter: plan.excluded.length,
      tutarMinor: plan.lines.reduce((sum, line) => sum + line.debit, 0),
      dondurmaSuruyor: false,
      kilit: lock,
      kapsam: cover,
      fisTarihi,
      kaynakSayisi: plan.sources.length,
      kOncesiFark,
      fisSatirlari: plan.lines.map(line => ({ hesap: line.account, alt: line.sub || "", borc: line.debit, alacak: line.credit })),
      altDefterSatirlari: plan.excluded.map(row => ({ hesap: row.account, alt: row.sub || "", cari: row.party || "", cariAd: row.party ? names.get(row.party) || "" : "", minor: row.minor })),
      eskiYil,
      yeniYilFisleri: newYearVouchers.map(voucher => ({ kimlik: voucher.id, no: voucherNoText(voucher.year, voucher.no), tarih: voucher.date, tutarMinor: voucherTotal(voucher.id) })),
      // 2.5.1 KİLİT PAKETİ (BM-T5-3; S-KD2-3 = A): etkin (ters kaydedilmemiş) düzeltme fişleri — fiş etkinken Dönem Kilidi açılamaz; alt defter iletisinin adımları buna göre (yalnız ileti metni).
      // 2.5.2 D4a TUR 7 (İş 1 (c) BM-K2-1): liste KOŞULSUZ — önceden yalnız alt defter farkı varken doluydu; saf S-KD-2'de (yalnız 'kural-farki-kilit') fiş yeni yıldayken ileti "kilidi geriye
      // alın" adımıyla başlıyor, sunucu reddediyordu. Hangi fişin adımı engellediğini ileti sunucunun kuralıyla seçer (preflight.mjs reverseFirst).
      etkinFisler: posted.active.map(voucher => ({ kimlik: voucher.id, no: voucherNoText(voucher.year, voucher.no), tarih: voucher.date })),
      // 2.5.2 D4c TUR 4 — İş 4 (K; S-DKK4A-1 = A, d4c3-rapor §10): kilidi K'den önceki güne almanın / kaldırmanın adımları Dönem Kilidi'nin KENDİ hesabından (lib/lock-guide.mjs —
      // PUT'un 409 iletisiyle aynı işlev, kilidin şimdiki yerinden). null: kilit yok, iniş değil ya da engelleyen etkin fiş yok (PUT kabul eder) — ön denetim bugünkü adımı yazar.
      kilitPlani: lock && correctedThrough(K) < lock ? createLockGuide({ store, previous: lock }).unlock(correctedThrough(K)) : null,
      kaldirPlani: lock ? createLockGuide({ store, previous: lock }).unlock("") : null,
    };
  } else facts.kuralFarki = { satir: 0, altDefter: 0, tutarMinor: 0, dondurmaSuruyor: Boolean(pending) };
  // Aralık KDV mahsubu (G4 UYARIR; tasarım §3.8 / B-11).
  const month = `${K.slice(0, 4)}-12`;
  // 2.5.2 D4a TUR 7 (İş 1 (d); d4a7-tasarim.md §0 (c)): K'den SONRA ters kaydedilmiş ≤K fiş (BM-D4B1 (1)) ÖN İZLEMEDE de DURDURUR — olgu önceden yalnız devri başlatan uçta (routes/devir.mjs)
  // okunuyordu; ön izleme "Devir Yapılabilir" deyip devir başlatılınca duruyordu (DEVİR NEDEN DURDU). Aynı salt okunur tek sorgu (preflight.mjs).
  facts.tersKayitKSonrasi = tersKayitKSonrasiOlgusu(store, K);
  facts.aralikMahsubu = { ay: month, yapildi: has(store, "vat_offsets") ? Boolean(store.get("SELECT 1 AS found FROM vat_offsets WHERE month = ? AND status = 'active'", month)) : false };
  // 2.5.2 D4a TUR 8 (İş 2 — S-D4A2-1 = A, kullanıcı 03.12.2026 06:35 UTC): K ve öncesinde dönemi kapanmış, KDV mahsubu yapılmamış aylar (ön denetim DURDURUR — preflight.mjs).
  const kdvTablo = {};
  facts.kdvMahsupsuz = kdvMahsupsuzAylar({ store, live, K, tablo: kdvTablo });
  if (!facts.aralikMahsubu.yapildi) facts.aralikMahsubu.bos = mahsubuBos(kdvTablo, live, month);
  // 2.5.2 KTA-2 (b) — S-DKD2-2 = A: mahsuptan sonra değişmiş aylar (preflight.mjs kdvMahsupSonrasiAylar; aynı ay tablosu).
  // 2.5.8 S-258-67 (6): devredeni Devri Yenile'de değişmiş, farkı hiçbir mahsupta kullanılmamış fiş de (yalnız devredilen yılın mahsupları; ölçü lib/vat-carry.mjs).
  const yilinMahsuplari = (kdvTablo.active || []).filter(row => row.month.slice(0, 4) === K.slice(0, 4) && monthEndOf(row.month) <= K);
  facts.kdvMahsupSonrasi = kdvMahsupSonrasiAylar({ months: kdvTablo.months, active: kdvTablo.active, K, lock: kdvTablo.lock, opening: kdvTablo.opening, carry: vatPendingCarry(vatOffsetCarries(yilinMahsuplari, live)) });
  // 2.5.3 P2 (KB2-5 = A, S-O1K-1 = A): Aralık mahsubunun ayrı satırla düştüğü önceki yıl payları — planın 191 dönem etiketi (plan.mjs vatCells) bu payları azalışın ayına yazar.
  facts.vatOffsetPrev = new Map();
  if (kdvTablo.months && kdvTablo.active?.length) {
    const walk = vatCarryWalk(month => kdvTablo.months.get(month)?.input || 0, kdvTablo.active);
    for (const item of kdvTablo.active) {
      const parts = walk.steps.get(item.month)?.prevTaken || [];
      if (parts.length && item.id) facts.vatOffsetPrev.set(`vat-offset:${item.id}`, parts);
    }
  }
  // ≤K içe aktarmalar (Geri Al'ı kapanacak) ve aktif tekrarlayan faturanın ≤K şablonu (G4 UYARIR).
  facts.iceAktarma = has(store, "plan_imports") ? { adet: Number(store.get(`SELECT COUNT(*) AS n FROM plan_imports WHERE ${PLAN_IMPORT_DAY} <= ? AND COALESCE(undone_at, '') = ''`, K).n) || 0 } : { adet: 0 };
  facts.gelenKutusu = has(store, "einvoice_inbox") && columns(store, "einvoice_inbox").has("state") ? { adet: Number(store.get("SELECT COUNT(*) AS n FROM einvoice_inbox WHERE state = 'new' AND issue_date <> '' AND issue_date <= ?", K).n) || 0 } : { adet: 0 };
  // ≤K e-Arşiv belgesi iptal süresi içinde (iletimden 8 gün; arşivde iptal YAPILAMAZ — plan §5 UYARIR).
  if (has(store, "invoices") && columns(store, "invoices").has("e_at")) {
    const since = new Date(`${today}T00:00:00Z`);
    since.setUTCDate(since.getUTCDate() - 8);
    facts.iptalSuresi = { adet: Number(store.get("SELECT COUNT(*) AS n FROM invoices WHERE status = 'issued' AND issue_date <= ? AND e_status IN ('sent', 'accepted') AND profile IN ('EARSIVFATURA', 'ESMM') AND e_at >= ?", K, since.toISOString().slice(0, 10)).n) || 0 };
  } else facts.iptalSuresi = { adet: 0 };
  // D3 tur 3 — S-C5C-9 = A (kullanıcı 27.11 12:01; ilke taslağı §8.1) + BAŞ MİMAR EKİ: devir uygulanınca durdurulacak toplu WhatsApp işleri (D4 yapar; burada YALNIZ sayım — kuyruk
  // tabloları okunur, değiştirilmez). İş: Sürüyor / Duraklatıldı toplu iş; kişi: lib/whatsapp/queue.mjs stopBatch'in durdurduğu durumlardaki iş (Bekliyor, Hazırlanıyor, Sınır Nedeniyle
  // Bekliyor, Duraklatıldı, Meta Bekletti). Şirket dosyası ayrı → öbür şirketin işi bu dosyada yok.
  if (has(store, "wa_batches") && has(store, "wa_jobs")) {
    const row = store.get(
      `SELECT COUNT(*) AS isler, COALESCE(SUM(CASE WHEN b.state = 'running' THEN 1 ELSE 0 END), 0) AS suren, COALESCE(SUM(CASE WHEN b.state = 'paused' THEN 1 ELSE 0 END), 0) AS duraklatilmis,
              COALESCE(SUM((SELECT COUNT(*) FROM wa_jobs j WHERE j.batch_id = b.id AND j.state IN ('pending', 'limited', 'preparing', 'paused', 'held'))), 0) AS kisi,
              COALESCE(SUM((SELECT COUNT(*) FROM wa_jobs j WHERE j.batch_id = b.id AND j.state = 'limited')), 0) AS sinirda
       FROM wa_batches b WHERE b.state IN ('running', 'paused')`,
    );
    facts.whatsapp = { isSayisi: Number(row.isler) || 0, suren: Number(row.suren) || 0, duraklatilmis: Number(row.duraklatilmis) || 0, kisiSayisi: Number(row.kisi) || 0, sinirda: Number(row.sinirda) || 0 };
  } else facts.whatsapp = { isSayisi: 0, suren: 0, duraklatilmis: 0, kisiSayisi: 0, sinirda: 0 };
  return facts;
}

/**
 * 2.5.2 D4a TUR 8 (İş 2 — S-D4A2-1 = A; d4a8-tasarim.md): K ve öncesinde dönemi kapanmış (ay sonu ≤ K), devir tabanından sonraki, KDV hareketi olan ve etkin (geri alınmamış) KDV
 * mahsubu OLMAYAN aylar. Ayın tutarları KDV Mahsup Fişi'nin kuralıyla (routes/tax.mjs figureTable + monthPosition — AYNI yevmiye, ikinci kural yok): Hesaplanan KDV = 391 (belgenin
 * ayı), İndirilecek KDV = 191 ("KDV İndirim Dönemi" belge ayından farklı alış faturasında dönem ayı), mahsup maddeleri hariç; devrin vergi açılışı kendi dönemine (dönemi açılış ayından
 * önce olan tutar kapanmış yıla aittir — sayılmaz). İndirilecek KDV, önceki mahsuplardan sonra girilen AZALTAN kayıtlarla (S4) mahsup ekranındaki gibi düşülür. Dönemi K'den sonra olan
 * belge (Aralık tarihli Ocak dönemli alış) durdurma nedeni DEĞİL — o ayın mahsubu yeni yılda yapılır. Dönüş: [{ ay, hesaplananMinor, indirilecekMinor, kilitli, sonrakiMahsuplar }] (ay sırası).
 * kilitli: ayın sonu Dönem Kilidi'nin içinde (mahsup fişi yazılamaz); sonrakiMahsuplar: bu aydan SONRAKİ etkin mahsupların ayları (sonraki ay mahsup edilmişken önceki ay mahsup edilemez).
 */
export function kdvMahsupsuzAylar({ store, live, K, tablo = null }) {
  if (!K || !Array.isArray(live)) return [];
  const base = devirYearsOfSetting(store.get("SELECT value FROM settings WHERE key = ?", DEVIR_YEARS_KEY)?.value || "").reduce((max, row) => (/^\d{4}-\d{2}-\d{2}$/.test(row.cutoff) && row.cutoff > max ? row.cutoff : max), "");
  const periods = has(store, "invoices") ? vatPeriodMap(store) : new Map();
  const months = new Map();
  for (const entry of live) {
    if (String(entry.id).startsWith("vat-offset")) continue;
    const month = String(entry.date).slice(0, 7);
    const devirVat = String(entry.id).startsWith("voucher-open:devir-vat:") ? String(entry.id).slice("voucher-open:devir-vat:".length).split(":").at(-1) : null;
    const period = devirVat !== null ? (devirVat === "-" ? "" : devirVat) : periods.get(entry.id) || month;
    for (const line of entry.lines || []) {
      if (line.account !== "391" && line.account !== "191") continue;
      if (devirVat !== null && (!period || period < month)) continue;
      const key = devirVat !== null ? period : line.account === "191" ? period : month;
      const row = months.get(key) || { out: 0, input: 0 };
      if (line.account === "391") row.out += (Number(line.credit) || 0) - (Number(line.debit) || 0);
      else row.input += (Number(line.debit) || 0) - (Number(line.credit) || 0);
      months.set(key, row);
    }
  }
  const active = has(store, "vat_offsets") ? store.all("SELECT month, in_minor AS inMinor FROM vat_offsets WHERE status = 'active' ORDER BY month") : [];
  const offsetMonths = new Set(active.map(row => row.month));
  const lock = store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
  // 2.5.3 P2b (S-P2-ESKI-B = A): 2.5.2 devrinin açılışındaki dönem etiketli 191 artığı yılın ilk mahsubunun taşıması (KDV Mahsup Fişi ile aynı işlev — lib/vat-carry.mjs).
  const opening = vatOpeningResidue(live);
  if (tablo) Object.assign(tablo, { months, lock, opening, active: has(store, "vat_offsets") ? store.all("SELECT id, month, out_minor AS outMinor, in_minor AS inMinor, carry_in_minor AS carryInMinor FROM vat_offsets WHERE status = 'active' ORDER BY month") : [] });
  // 2.5.3 P2 (KB2-1 = A, KB2-5 = A): taşıma KDV Mahsup Fişi'nin yürüyüşüyle (lib/vat-carry.mjs — yıl içinde S4, önceki yılın artığı yalnız Aralık'ta).
  const walk = vatCarryWalk(month => months.get(month)?.input || 0, active, { opening });
  const out = [];
  for (const [ay, own] of [...months].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (!/^\d{4}-\d{2}$/.test(ay)) continue;
    const end = monthEndOf(ay);
    if (end > K || (base && end <= base) || offsetMonths.has(ay) || (!own.out && !own.input)) continue;
    // S4 (routes/tax.mjs carriedBefore / monthPosition — aynı yürüyüş): aynı yılın önceki etkin mahsuplarının İ farkının AZALTAN kısmı (Aralık'ta önceki yılın artığı da) bu ayın İ'sinden düşer.
    const carried = walk.at(ay).carriedMinor;
    out.push({ ay, hesaplananMinor: own.out, indirilecekMinor: own.input + carried, kilitli: Boolean(lock) && end <= lock, sonrakiMahsuplar: active.filter(item => item.month > ay).map(item => item.month) });
  }
  return out;
}
/** Ayda mahsup edilecek tutar yok: KDV hareketi, önceki mahsuplardan taşınan azalış ve devreden KDV (190) sıfır — KDV Mahsup Fişi o ayı aynı ölçüyle reddeder (routes/tax.mjs preview). */
function mahsubuBos({ months, active, opening }, live, month) {
  const own = months.get(month) || { out: 0, input: 0 };
  if (own.out || own.input + vatCarryAt(ay => months.get(ay)?.input || 0, active, month, { opening }).carriedMinor) return false;
  const devreden = live.reduce((sum, entry) => (entry.date < `${month}-01` ? (entry.lines || []).reduce((acc, line) => (line.account === "190" ? acc + (Number(line.debit) || 0) - (Number(line.credit) || 0) : acc), sum) : sum), 0);
  return !(devreden > 0);
}
const monthEndOf = ym => {
  const at = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0));
  return at.toISOString().slice(0, 10);
};

/** 2.5.4 D1 tur 2: önceki devrin faturasız şüpheli payının asıl hareket günü (satırın açıklamasında; Vade Tarihi borcun kendi vadesidir) — ikinci devirde de Alacak Yaşlandırma günü. */
function withMovementDays(items, lines) {
  const wanted = new Set(items.filter(item => item.doubtful > 0 && doubtfulPieceOf(item.lineId)).map(item => item.lineId));
  if (!wanted.size) return items;
  const facts = new Map(lines.filter(line => wanted.has(line.id)).map(line => [line.id, { movementDay: movementDayOf(line.note), shareCard: line.sourceId || "" }]));
  return items.map(item => {
    const { movementDay, shareCard } = facts.get(item.lineId) || {};
    return movementDay || shareCard ? { ...item, ...(movementDay ? { movementDay } : {}), ...(shareCard ? { shareCard } : {}) } : item;
  });
}
const KALEM_LINE = /^devir-\d{4}-kalem-/;
/** Önceki devrin yazdığı açık kalemlerin açıklaması: Map(satır → açıklama); satırı olmayan (geçmişten yeniden açılmış) kalemde aynı biçimde geçmişten. */
function itemNotesOf(store, obligations) {
  const wanted = [];
  for (const [accountId, items] of obligations) for (const item of items) if (KALEM_LINE.test(item.lineId || "")) wanted.push({ id: item.lineId, accountId });
  if (!wanted.length) return new Map();
  const notes = new Map(store.all("SELECT id, note FROM account_entries WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(wanted.map(row => row.id))).map(row => [row.id, row.note || ""]));
  for (const [id, row] of historyRows(store, wanted.filter(row => !notes.has(row.id)))) notes.set(id, row.note);
  return notes;
}

/**
 * Devir planının olguları. ledger: routes/ledger.mjs servis nesnesi (iş parçacığında salt okunur bağlantıyla kurulmuş); accountList: cari listesi (beklenenler için; verilmezse ledger kendisi
 * okur). Çağıran tek okuma işlemi (BEGIN … COMMIT) içinde çağırır. Dönüş: buildDevirPlan girdisi + preflight + zamanlama (bileşen bileşen, ms).
 */
export function readDevirFacts({ store, ledger, K, today, company = null, accountList = null, archives = [] }) {
  const timings = {};
  let start = performance.now();
  const nextDay = dayAfter(K);
  const dataVersion = dataVersionOf(store);
  const parties = has(store, "accounts") ? store.all("SELECT id, name, type, deleted_at AS deletedAt FROM accounts ORDER BY id").map(row => ({ id: row.id, name: row.name || "", type: row.type || "customer", deleted: Boolean(row.deletedAt) })) : [];
  const invoiceDocs = new Map(has(store, "invoices") ? store.all("SELECT id, number, kind, issue_date AS date FROM invoices WHERE issue_date <= ? AND status = 'issued'", K).map(row => [row.id, { number: row.number || "", kind: row.kind, date: row.date }]) : []);
  const vatPeriods = has(store, "invoices") ? vatPeriodMap(store, K) : new Map();
  const vatOffsetMonths = new Map();
  if (has(store, "vat_offsets")) for (const row of store.all("SELECT id, month FROM vat_offsets WHERE date <= ?", K)) {
    vatOffsetMonths.set(`vat-offset:${row.id}`, row.month);
    vatOffsetMonths.set(`vat-offset-reverse:${row.id}`, row.month);
  }
  const bankAccounts = has(store, "bank_accounts") ? store.all("SELECT id, name, kind, gl, gl_sub AS sub FROM bank_accounts ORDER BY id").map(row => ({ id: row.id, name: row.name || "", kind: row.kind || "", gl: row.gl || "", sub: row.sub || "" })) : [];
  // D3 tur 2: POS'un alt hesabı (108.NN) banka hesabında değil POS tanımında (pos_terminals.gl_sub) — yoksa tanımlı POS'un bekleyen alacağı "hesabı atanmamış" sayılıyordu.
  const posTerminals = has(store, "pos_terminals") ? store.all("SELECT id, name, gl_sub AS sub FROM pos_terminals ORDER BY id").map(row => ({ id: row.id, name: row.name || "", sub: row.sub || "" })) : [];
  const cards = cardsAt(store, K);
  const cardById = new Map(cards.map(card => [card.id, card]));
  const cheques = chequesAt(store, K);
  // 2.5.8: Devir Raporu'nun "kaç teklif ve sipariş geçti" satırı; silinmişler sayılmaz.
  const tradeDocs = has(store, "trade_docs") ? Object.fromEntries(store.all("SELECT kind, COUNT(*) AS n FROM trade_docs WHERE deleted_at IS NULL GROUP BY kind").map(row => [row.kind, Number(row.n)])) : {};
  const repeats = has(store, "invoice_repeats")
    ? store.all("SELECT r.id, r.template_id AS templateId, r.next_date AS nextDate, COALESCE(i.number, '') AS templateNumber FROM invoice_repeats r LEFT JOIN invoices i ON i.id = r.template_id WHERE r.active = 1 AND (i.id IS NULL OR i.issue_date <= ?)", K)
    : [];
  const links = linksAfter(store, K, new Set(cheques.map(row => row.id)));
  const { counts, problems } = tableCounts(store, K);
  timings.okuma = ms(start);
  // ---- yevmiye: canlı türetme BİR kez; karma yevmiye (kilitli dönem donmuş) ≤K ----
  start = performance.now();
  const live = ledger.build();
  const entries = ledger.book({ to: K, live }).filter(entry => entry.date <= K);
  const closedOn = closingDayOf(store, K);
  timings.yevmiye = ms(start);
  // ---- şüpheli + tek borç sırası (K'de; yalnız ≤K satırlar) ----
  start = performance.now();
  const doubtful = doubtfulAt(store, K);
  const input = createObligationInput({ store });
  const ledgers = input.ledgerLines();
  const tables = input.settleTables();
  const extras = input.obligationExtras(null, doubtful.byParty);
  const obligations = new Map();
  const installments = new Map();
  const cardShares = new Map();
  const offsetRows = [];
  const linkTargets = new Set(links.map(link => link.invoiceId).filter(Boolean));
  const looseReceipts = [];
  for (const [id, lines] of ledgers) {
    const own = lines.filter(line => line.date <= K);
    if (!own.length) continue;
    // S-T2-1 = B (yukarıda offsetReservations): K sonrası mahsubun ≤K belgeden aldığı pay K kuyruğuna girmeden ayrılır.
    const reservation = offsetReservations({ party: id, lines, own, tables, extras, input, K, today });
    for (const row of reservation.rows) offsetRows.push({ cari: id, ...row });
    // Süzgeç geçmiş eklenmeden ÖNCE (2.5.5; lib/devir/history.mjs): ikinci devirde önceki yılın faturalarının bu dosyada satırı yoktur, sonra süzülseler kaybolurlardı.
    const settled = input.batchSettleInput(id, reservation.lines, tables, nextDay);
    const invoiceIds = new Set(own.filter(line => line.origin === "invoice").map(line => line.sourceId));
    settled.invoices = settled.invoices.filter(invoice => invoiceIds.has(invoice.id));
    settled.offsets = settled.offsets.filter(offset => offset.date <= K);
    const queued = input.withExtras(settled, extras, id);
    const result = buildObligations(queued);
    const items = withMovementDays(withReserved(result.items, reservation, queued), own);
    obligations.set(id, items);
    if (doubtful.parties.has(id)) {
      let live = null;
      let takes = null;
      const queueNow = () => (live ||= buildObligations(liveInput({ party: id, lines, tables, extras, input, today })));
      looseReceipts.push(...looseReceiptsOf({ items, targets: linkTargets, K, live: queueNow, takes: (...args) => (takes ||= doubtfulTakes(store, doubtful.rows, id))(...args) }));
    }
    addCardShares(cardShares, items);
    addCardFreedom({ lines: own, cardById, schedules: queued.schedules, result });
    for (const [planId, map] of result.installments) {
      const list = [];
      for (const [itemId, row] of map) if (itemId !== "rest" && itemId !== "back") list.push({ itemId, seq: row.seq || 0, vade: row.vade || "", remainingMinor: minor(row.remaining) });
      installments.set(planId, list.sort((a, b) => a.seq - b.seq || (a.itemId < b.itemId ? -1 : 1)));
    }
  }
  for (const card of cards) {
    card.installments = installments.get(card.id) || [];
    card.queueShareMinor = cardShares.get(card.id) || 0;
  }
  timings.tekBorcSirasi = ms(start);
  // ---- değerleme ----
  start = performance.now();
  const valuation = createStockValuation(cardPricesAtCut(store, loadValuationInput(store), K));
  valuation.at(K, { detail: true });
  const stockQtyK = stockQtyAt(store, K);
  timings.degerleme = ms(start);
  // ---- ön denetimin olguları (Defter Mutabakatı canlı türetmeyle) ----
  start = performance.now();
  const preflight = preflightFacts({ store, ledger, live, K, today, accountList, names: new Map(parties.map(row => [row.id, row.name])), archives });
  preflight.karsiligiGirilmemis = unmatchedPayments({ store, parties, obligations });
  timings.onDenetim = ms(start);
  return {
    K,
    today,
    company,
    bookType: bookTypeOf(store),
    dataVersion,
    ruleVersion: LEDGER_RULE_VERSION,
    entries,
    valuation,
    stockQtyK,
    closedOn,
    priorShares: priorResultsOf(store, K),
    parties,
    obligations,
    invoiceDocs,
    itemNotes: itemNotesOf(store, obligations),
    cards,
    cheques,
    bankAccounts,
    posTerminals,
    // KTA-X: K'de bankaya geçmemiş POS kayıtları — yeni yıla iz olarak taşınanlar ve desteklenmeyen alt durumlar (plan.mjs newYear.pos → preflight 'pos-bekleyen-kismi', apply.mjs).
    posDevir: posCarryOf(store, K),
    doubtful: doubtful.list,
    vatPeriods,
    vatOffsetMonths,
    // 2.5.3 P2 (KB2-5 = A): Aralık mahsubunun ayrı satırla düştüğü önceki yıl payları (fişin defter maddesi → [{ period, minor }]; plan.mjs vatCells).
    vatOffsetPrev: preflight.vatOffsetPrev || new Map(),
    // 360 bakiyesinin K'deki türleri (KDV / stopaj / diğer): yeni yılın Vergi Ödemesi penceresi geçen yılın borcunu türüyle gösterir.
    taxShares: taxSharesOfEntries(store, entries),
    repeats,
    tradeDocs,
    links,
    looseLinks: linkRowsOf(store, looseReceipts),
    offsetReservations: offsetRows,
    counts,
    readProblems: problems,
    preflight,
    timings,
  };
}
