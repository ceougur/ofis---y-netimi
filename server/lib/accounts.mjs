// Cari ve Stok (v2.0.6) — saf hesap motoru ve Excel başlık eşleme. Veritabanına dokunmaz; yollar (routes/accounts.mjs,
// routes/stock.mjs) ve testler doğrudan kullanır.
//
// Cari defteri (ledger)
//   Borç tarafı  : borç yazma (debt), cariye yapılan ödeme (out), taksit planının toplamı (mevcut borcu taksitlendiren
//                  kart hariç, v2.0.13), taksit iadesi; verilen ya da
//                  ciro edilen çek/senet ve karşılıksız çıkan alınan çek (v2.0.7, source = 'cheque').
//   Alacak tarafı: alacak yazma (credit), cariden tahsilat (in), taksit tahsilatı; kapatılan kartın ödenmeyen kısmı;
//                  alınan çek/senet (taksite sayılmadıysa).
//   Bakiye = Borç − Alacak. Artı: cari bize borçlu. Eksi: biz cariye borçluyuz. Satırlar tarih sırasıyla, yürüyen bakiyeyle.
//
// Stok
//   Mevcut = girişler − çıkışlar (hareketlerden hesaplanır; "kalan" saklanmaz, hareket silinince/düzeltilince doğru kalır).
//   Kritik: mevcut ≤ kritik seviye (kritik seviye > 0 ise). Değer = mevcut × son birim fiyat.
import { expenseLabel } from "./expense-pairs.mjs";
import { roundMoney } from "./money.mjs";
import { planInLabel } from "./plan-item-no.mjs";

const EPS = 0.005;
// 2.5.2 D4a TUR 2 (kart → net pay; tasarım d4a2 §1): devrin taksit kartına yazdığı açılış tahsilatı (plan_entries.id `devir-<yıl>-kart-<kart>`, opening 1; devir/apply.mjs HER kartta yazar —
// ödenen 0 da olsa iz). Kartın K'deki kalanı devrin cari satırında (net) olduğu için kart satırı ve bu açılış carinin bakiyesine girmez (genel defter de: routes/ledger.mjs).
const DEVIR_CARD_ENTRY = /^devir-\d{4}-kart-/;
export const isDevirCardEntry = entry => Boolean(entry?.opening) && DEVIR_CARD_ENTRY.test(String(entry?.id || ""));
// 2.5.2 D4a TUR 3: devir kartı devrin açılışından ÖNCE (K'de) kapanmış mı — kalanı devrin satırlarında (Borçta Kalsın: açık kalem; eski kural: düşülmüş); tek borç sırasının ön geçişi
// (lib/obligation-queue.mjs withDevir) kartın K'de açık taksit parçası olmadığını buradan okur. Kapanış günü accountLedger'ın 'plan-close' kuralıyla aynı.
export const devirClosedAtK = (plan, devirEntry) => Boolean(devirEntry) && plan?.status === "closed" && String(plan.closedAt || String(plan.updatedAt || "").slice(0, 10)) < String(devirEntry.date || "");

// 2.5.0 Ç7b tur 3b (karar (6) 2B-S5 / S10 = A "Borçta Kalsın", KG-23 = A, S205 = A, B-11 = A; docs/erp/C7B-FATURA-TASARIM.md §17) — KAPATILAN KARTIN KALANI, TEK YARDIMCI.
// Kartı Kapat yalnız ödeme planını bitirir; kalan carinin borcunda kalır (madde YOK), kapanış gününün ertesinden gecikmiş (vade = kapanış günü). Önceden kapatılmış kartlar (göç 53 '2.4.9') eski kuralda:
// kalan carinin borcundan düşülür (cari ekstresi "Kart kapatıldı · kalan düşüldü", defter B 689 / A CH). Bütün okuyucular (cari defteri, genel defter, Defter Mutabakatı / kapı, cari
// listesi, kilit izi / süzgeç, şüpheli ayırıcısı, kapanış günü kilidi, Tek Yükümlülük Kuyruğu'nun takvimi) yalnız bu işlevlerden okur (ders 10).
export const CLOSE_RULE_WAIVE = "2.4.9";
/** Kart kapalı VE kalanı düşülen (eski) kuralda mı. Alanı olmayan (seçilmemiş) kart Borçta Kalsın sayılır. */
export const waivesRemaining = plan => Boolean(plan) && plan.status === "closed" && plan.closeRule === CLOSE_RULE_WAIVE;
/** Kapalı kartın carinin borcundan düşülen kalanı (TL): eski kuralda max(0, tutar − net tahsilat), Borçta Kalsın'da 0. */
export const waivedOf = (plan, paid) => (waivesRemaining(plan) ? Math.max(0, roundMoney((Number(plan.total) || 0) - (Number(paid) || 0))) : 0);
/** SQL ikizi: `alias` kartı kapalı VE eski kuralda. column = false: sütun yok (göç 53 öncesi depo) — eski veri, her kapalı kart eski kural. */
export const waivesSql = (alias = "p", { column = true } = {}) => (column ? `(${alias}.status = 'closed' AND ${alias}.close_rule = '${CLOSE_RULE_WAIVE}')` : `${alias}.status = 'closed'`);
/** Kapanış günü (689'un ve S205'in günü): closed_at (2.0.13 öncesi kapatılmışta boş → son güncelleme günü), Kayıt Tarihi'nden önce değil. */
export const closeDaySql = (alias = "p") => `MAX(COALESCE(${alias}.closed_at, substr(${alias}.updated_at, 1, 10)), COALESCE(NULLIF(${alias}.registered_on, ''), substr(${alias}.created_at, 1, 10)))`;
/**
 * S205 = A: Borçta Kalsın ile kapatılmış kartın kaleminin VADESİ — kapanış günü (kuyruğun kuralı "vade < gün" → kapanışın ERTESİ gününden gecikmiş: kapanış 10.04 → 11.04'ten;
 * aynı kural "bugün açılan taksitsiz kart ertesi günden gecikir" — S1). Kapanıştan ÖNCE vadesi geçmiş kalem kendi vadesinde kalır (erken olan; gecikme yaşı küçülmez).
 */
export const keptDueOf = (dueDate, closeDay) => {
  if (!closeDay || !/^\d{4}-\d{2}-\d{2}$/.test(String(closeDay))) return dueDate;
  return String(dueDate ?? "") < closeDay ? dueDate : closeDay; // SQL MIN ile aynı (metin karşılaştırması)
};
/** Kart Borçta Kalsın ile kapatılmış mı (S205 vadesi bu kartlarda). */
export const keepsRemaining = plan => Boolean(plan) && plan.status === "closed" && plan.closeRule !== CLOSE_RULE_WAIVE;
/** keptDueOf'un SQL ikizi: Borçta Kalsın ile kapatılmış kartta MIN(vade, kapanış günü), öbür kartlarda vade. */
export const keptDueSql = (alias, due) => `CASE WHEN ${alias}.status = 'closed' AND ${alias}.close_rule <> '${CLOSE_RULE_WAIVE}' THEN MIN(${due}, ${closeDaySql(alias)}) ELSE ${due} END`;
/** JS kapanış günü (closeDaySql'in ikizi). */
export const closeDayOfPlan = plan => {
  const closed = plan?.closedAt || String(plan?.updatedAt || "").slice(0, 10);
  const opened = plan?.registeredOn || String(plan?.createdAt || "").slice(0, 10);
  return closed && closed > opened ? closed : opened;
};
// 2.5.0 Ç5-B: biçimleyici bir kez kurulur (Tek Yükümlülük Kuyruğu'nun artımlı önbelleği değişen carinin defterini — taksit kartı satırlarıyla — yeniden okur; tutar başına
// yeni Intl.NumberFormat kurulmaz — 2.4.9 whatsapp-elle-alici YAPI denetimi, tasarım notu §9 KÖR NOKTA).
const TL_FORMAT = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tlText = value => `${TL_FORMAT.format(value)} TL`;
// Dar kontrol 3 (2.4.3, B-3): programın açılış stoku hareketine yazdığı açıklamalar — göç v30 (lib/migrations.mjs) eski veride açılışı bunlardan tanır;
// stok hareketi kaydı/düzenlemesi aynı tanımı kullanır (aynılık test/gg243-dar3-stok.test.mjs).
export const STOCK_OPENING_NOTES = Object.freeze(["Açılış stoku", "Açılış stoku (Excel)"]);
export const roundQty = value => Math.round((Number(value) || 0) * 1000) / 1000;

// Kalıtımsız nesne (v2.0.22, gözden geçirme bulgusu 6): ACCOUNT_TYPES[girdi] denetiminde "constructor", "toString",
// "__proto__" gibi adlar tür sayılmasın (önceden Excel Tür eşlemesinde 500 veriyor, doğrudan API'de cariye yazılıyordu).
export const ACCOUNT_TYPES = Object.freeze(Object.assign(Object.create(null), { customer: "Müşteri", supplier: "Tedarikçi", other: "Diğer" }));
export const isAccountType = value => typeof value === "string" && Object.hasOwn(ACCOUNT_TYPES, value);
// Excel Tür Değerleri'nde "Varsayılan Tür" seçimi: değer tanınsa da "Tür kolonu yoksa" alanındaki tür yazılır.
export const TYPE_DEFAULT = "default";
export const ENTRY_KINDS = Object.freeze({
  debt: { label: "Borç", side: "debit", cash: "" },
  credit: { label: "Alacak", side: "credit", cash: "" },
  in: { label: "Tahsilat", side: "credit", cash: "in" },
  out: { label: "Ödeme", side: "debit", cash: "out" },
});

/**
 * Carinin defteri.
 * @param {Array<{ id, kind, amount, date, note, receiptNo?, source?, createdAt? }>} entries  cari hareketleri
 * @param {Array<{ id, name, refNo?, status, total, registeredOn?, createdAt?, totals: { paid }, entries: Array<{ id, kind, amount, date, note, receiptNo?, itemSeq?, createdAt? }> }>} plans
 */
export function accountLedger(entries = [], plans = []) {
  const lines = [];
  for (const entry of entries) {
    const meta = ENTRY_KINDS[entry.kind];
    if (!meta) continue;
    const amount = roundMoney(Number(entry.amount) || 0);
    // 2.2.0 (plan §4.3/2): POS komisyon kesintisi/iadesi (source 'bank') "pos-fee": yalnız bağlandığı komisyon faturasını kapatır, FIFO'ya girmez.
    // 2.3.0 İz 1: Değersiz Alacak satırı (source 'doubtful'; cari kartındaki Şüpheli Alacak işlemlerinden, oradan silinir).
    // 2.5.5 (S-PG-1): Gider Ödemesi'nin karşılığı (source 'expense', source_id = ödeme; ödemesinden düzeltilir / silinir) — borç sırasına çiftiyle birlikte girmez (lib/expense-pairs.mjs).
    const origin = entry.source === "stock" ? "stock" : entry.source === "cheque" ? "cheque" : entry.source === "invoice" ? "invoice" : entry.source === "bank" ? "pos-fee" : entry.source === "doubtful" ? "doubtful" : entry.source === "expense" ? "expense" : "account";
    lines.push({
      id: entry.id,
      origin,
      kind: entry.kind,
      date: entry.date,
      at: entry.createdAt || "",
      // Çek/senetten gelen satır (v2.0.7): alınan/ciro/karşılıksız açıklamada yazar; etiket evrak olduğunu söyler.
      // v2.0.15: faturadan gelen borç/alacak "Fatura" olarak görünür (açıklamada fatura türü ve numarası yazar).
      label: origin === "cheque" ? "Çek / Senet" : origin === "invoice" && !meta.cash ? "Fatura" : origin === "pos-fee" ? (entry.kind === "in" ? "POS Komisyon İadesi" : entry.method === "bank" ? "POS Komisyon Tahsili" : "POS Komisyon Kesintisi") : origin === "doubtful" ? "Değersiz Alacak" : origin === "expense" ? `Gider Karşılığı · ${expenseLabel(entry.glReason)}` : meta.label,
      sourceId: entry.sourceId || "",
      // v2.0.17: cari kartından girilen tahsilat/ödemenin "Kapatılacak Fatura" bağı (boş = otomatik, en eski açık fatura).
      invoiceId: entry.invoiceId || "",
      // Karar 15.10.2026 (plan §3.11b/2): tahsilat şüpheliden düşmedi ("Normal Cari Hesaba İşle" işareti, fatura peşini, Kapatılacak Fatura).
      doubtfulSkip: entry.doubtfulSkip === true,
      doubtfulNormal: entry.doubtfulNormal === true,
      // v2.0.13: tahsilat/ödemenin yolu (Nakit, Havale / EFT, Kredi Kartı); borç/alacakta boş.
      method: meta.cash ? entry.method || "cash" : "",
      note: entry.note || "",
      receiptNo: entry.receiptNo || null,
      // 2.4.5 KS7 (a): stoktan gelen satırın hareket nedeni (stock_moves.reason: '' alış / satış, 'return' satıştan iade, 'preturn' alıştan iade) —
      // faturasız stok iadesi fatura kapamasında bağsız ödemedir (lib/invoice-settle.mjs classifyLine).
      ...(origin === "stock" ? { stockReason: entry.stockReason || "" } : {}),
      // 2.4.6 madde 9 (DB1): cari kartından girilen geri ödemenin bağlandığı iade (account_entries.refund_of; iade faturası ya da faturasız stok iadesinin
      // hareketi) — fatura kapamasında iadenin alacağıyla kapanan yükümlülüktür (lib/invoice-settle.mjs). Yalnız elle Tahsilat / Ödeme satırında.
      ...(origin === "account" && meta.cash && entry.refundOf ? { refundOf: entry.refundOf } : {}),
      // 2.5.5 (S-PG-3, S-255-37 = A): Gider Ödemesi borç sırasında önce açık borçları kapatır, cariden alınmış parayı en son (lib/obligation-queue.mjs).
      ...(origin === "account" && entry.kind === "out" && Number(entry.expenseOpen ?? -1) >= 0 ? { debtFirst: true } : {}),
      // KTA-X (S-D4A11-2 = A; BM-D4A13-1 (1)): K'de bankaya geçmemiş POS kaydının yeni yılda kalan ≤K izi (devir_role 'pos' — lib/devir/apply.mjs keepPosTrace) carinin defterinde
      // tutarsız İZ: tahsilat K bakiyesinde, devrin cari açılışında (Cari Listesi toplamıyla AYNI kural — routes/accounts.mjs list). Devirsiz dosyada rol boş → AYNEN.
      ...(entry.devirRole === "pos" ? { posIz: amount, debit: 0, credit: 0 } : { debit: meta.side === "debit" ? amount : 0, credit: meta.side === "credit" ? amount : 0 }),
    });
  }
  let planTotal = 0;
  let planRemaining = 0;
  let overdue = 0;
  let overdueCount = 0;
  for (const plan of plans) {
    const total = roundMoney(Number(plan.total) || 0);
    const opened = plan.registeredOn || String(plan.createdAt || "").slice(0, 10);
    // v2.0.13: mevcut borcu taksitlendiren kart (veresiye satış, açılış ya da borç yaz zaten defterde) ikinci kez borç
    // yazmaz; satır iz olarak kalır (tutar 0), tahsilatları borçtan düşer.
    const covers = Boolean(plan.coversBalance);
    // 2.5.2 D4a TUR 2: devirle gelen kart (açılış izi var) — satırı tutarsız (iz), açılışı tutarsız; kart sonrası tahsilatlar AYNEN (devrin net satırından düşer).
    const devirEntry = (plan.entries || []).find(entry => isDevirCardEntry(entry) && entry.kind === "in");
    const devirCard = Boolean(devirEntry);
    // 2.5.2 D4a TUR 10 — İş 1 (S-SUR7-2 = A, BM-SORU-3 (1); S-SUR7-1 = A — modül = defter): yüklenen (Excel / tablo) kartın "Excel'de ödenmiş" kısmı (açılış satırı; devirle gelen değil)
    // cari defterde kartın KAYIT TARİHİ'nde — genel defter onu kartın Kayıt Tarihi'ndeki tek maddesinin içinde (T − P) tutar (S-KD-3 = B; lib/general-ledger.mjs). Tahsilat raporları için
    // yükleme günü `collectedOn`da (03.10.2026 kararı: Tahsilat raporlarında tarihi yükleme günüdür); plan_entries.date DEĞİŞMEZ. Mevcut Borcu Taksitlendir kartının açılışı genel defterde kendi
    // gününde ayrı maddedir → cari defterde de kendi gününde (değişmez).
    const excelCard = Boolean(plan.importId) && !plan.coversBalance;
    const excelOpening = entry => excelCard && entry.kind === "in" && Boolean(entry.opening) && !isDevirCardEntry(entry);
    // 7a (BM-D4A9-4 (3)): devir kartında kalan Excel açılışı K'den SONRA yüklenmiştir (≤K yüklenenler yeni yılda budanır) ve tutarı K'de ödenmiş sayılıp devrin net satırına girmiştir
    // (devir/plan-reader.mjs cardsAt excelIzMinor) — yeni yılda yalnız Tahsilat okumaları için İZ: cari defterde tutarsız (izCredit), tek borç sırasında devrin ödenmişine eklenir.
    const excelIz = devirCard ? roundMoney((plan.entries || []).filter(excelOpening).reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)) : 0;
    // KTA-X (S-D4A11-2 = A; BM-D4A13-1 (1)): devir kartında devrin açılışından ÖNCE tarihli, açılış olmayan satır yalnız K'de bankaya geçmemiş POS kaydının izi olabilir (≤K satırların kalanı
    // yeni yılda budanır — lib/devir/apply.mjs keepPosTrace); tutarı K'de ödenmiş sayılıp devrin net satırına girdi, kartın açılışı o kadar az yazıldı → carinin defterinde tutarsız İZ,
    // tek borç sırasında devrin ödenmişine eklenir (7a'daki Excel izi gibi). Devirsiz dosyada devir kartı yok → 0.
    const posIz = entry => devirCard && !entry.opening && String(entry.date || "") < String(devirEntry.date || "");
    const posIzPaid = devirCard ? roundMoney((plan.entries || []).filter(posIz).reduce((sum, entry) => sum + (entry.kind === "out" ? -1 : 1) * (Number(entry.amount) || 0), 0)) : 0;
    // coverTotal (v2.0.23): mevcut borcu taksitlendiren kartın kapsadığı tutar (fatura kapaması, lib/invoice-settle.mjs).
    // Birleşik listelerde kart taksitleriyle görünür: taksitlere bölünmemiş kısım ("Şimdilik yok", elle eksik taksit) kapsanmaz,
    // borcun o kısmı faturada görünmeye devam eder (2. gözden geçirme: taksitsiz kartta borç listelerden düşüyordu).
    const planned = Number(plan.planned ?? plan.totals?.planned);
    // v2.0.24: iadenin karttan düştüğü tutar kapsama geri eklenir (kapsam kartın açıldığı andaki borçtur; routes/plans.mjs returnCuts).
    const coverTotal = covers ? roundMoney(Math.min(total, Number.isFinite(planned) ? Math.max(0, planned) : total) + Math.max(0, Number(plan.returnCuts) || 0)) : 0;
    // 2.5.0 Ç5-B tur 2b-2 (S110 / S120 = A): coverGross = kartın açıldığı andaki tutarı (iade kesintileri geri eklenmiş; taksitlere bölünmemiş kısım dahil) — satışla
    // açılan kartın kendi satışını tanımak için; coverSource "transfer" = Excel / Tablodan Aktar kartı (kararlar bu kartlara uygulanmaz — kartın kaydı belli).
    // coverSale (Ç5-B kapanış düzeltmesi, ORTA-1): satışla açılan kartın satışı — stok hareketinin kimliği (kalıcı; routes/plans.mjs saleSources). Kart o satışı tutar
    // eşitliğine bakmadan tanır; boşsa (elle kart, izi olmayan eski kart) tanıma coverGross ile eskisi gibi (S133 = C). coverDebt (2.5.8): elle açılan kartın borcu, biliniyorsa.
    const coverGross = covers ? roundMoney(total + Math.max(0, Number(plan.returnCuts) || 0)) : 0;
    lines.push({ id: `plan:${plan.id}`, origin: "plan", planId: plan.id, kind: "plan", covers, coverTotal, coverGross, coverSource: covers && plan.importId ? "transfer" : "", coverSale: covers ? plan.saleMoveId || "" : "", ...(covers && plan.coverDebt !== undefined ? { coverDebt: plan.coverDebt } : {}), ...(covers && plan.coverBase ? { coverBase: plan.coverBase } : {}), date: opened, at: plan.createdAt || "", label: covers ? "Taksit Planı (mevcut borç)" : devirCard ? "Taksit Planı (devir)" : "Taksit Planı", note: `${plan.name}${plan.itemCount ? ` · ${plan.itemCount} taksit` : ""}${covers ? ` · ${tlText(total)} borç taksitlendirildi` : ""}`, debit: covers || devirCard ? 0 : total, credit: 0, ...(devirCard ? { devirCard: true, devirTotal: total, devirPaid: roundMoney((Number(devirEntry.amount) || 0) + excelIz + posIzPaid), devirShare: roundMoney((Number(plan.devirOpenMinor) || 0) / 100), devirDate: devirEntry.date, devirClosed: devirClosedAtK(plan, devirEntry) } : {}) });
    for (const entry of plan.entries || []) {
      const amount = roundMoney(Number(entry.amount) || 0);
      const incoming = entry.kind === "in";
      const devirOpening = devirCard && entry === devirEntry;
      // 2.5.2 D4a TUR 13 — O1 (S-DKA611-1 = A, BM-SORU-13): 2.5.0'dan önceki kuralla (2.4.9) kilitlenmiş dönemin iki yanına düşen kart (pinnedOld — Ana Defter'in AYNI kararı,
      // lib/ledger-opening.mjs oldRulePinnedPlans; kartı kuran yükleyici işaretler) "Excel'de ödenmiş" kısmı cari tarafta da yükleme gününde kalır (2.5.1'deki gibi; Ana Defter'le uyumlu).
      const excelPaid = excelOpening(entry) && opened < String(entry.date || "") && Number(plan.pinnedOld) !== 1;
      const iz = devirCard && excelOpening(entry);
      const traced = posIz(entry);
      lines.push({
        id: `plan-entry:${entry.id}`,
        origin: "plan",
        planId: plan.id,
        kind: incoming ? "plan-in" : "plan-out",
        opening: Boolean(entry.opening),
        // 2.5.0 Ç5-B tur 2a: "Hangi Taksite" bağı (plan_entries.item_id) — Tek Yükümlülük Kuyruğu'nda bağlı tahsilat önce o taksiti kapatır (karar (2); kartın kendi hesabı
        // lib/plans.mjs allocate ile aynı sıra).
        itemId: entry.itemId || "",
        // Çek/senetle alınan taksit (v2.0.7): rapor "çekle tahsilat" olarak ayırır (v2.0.9, cari bazında tahsilat).
        cheque: Boolean(entry.chequeId),
        date: excelPaid ? opened : entry.date,
        ...(excelPaid ? { collectedOn: entry.date } : {}),
        at: entry.createdAt || "",
        // Açılış (devir, v2.0.8): Excel'de programa girmeden önce ödenmiş kısım; alacak tarafına yazılır, Kasa'da yoktur.
        // Çekli ters kayıt (doğrulama T11): taksite sayılmış evrak karşılıksız döndü — iade değil, tahsilatın geri alınması.
        // 2.5.1 Mİ tur 2: metin SAKLANAN sırayla (itemSeq) — bu satırlar Tek Yükümlülük Kuyruğu'nun girdisidir (bayt bayt aynı); ekrana / ekstreye giden metin görünen
        // numarayla lib/plan-item-no.mjs numberedLines'tan (aynı kalıp, planInLabel).
        label: incoming ? planInLabel(entry.opening, entry.itemSeq) : entry.chequeId ? "Karşılıksız Çek / Senet (taksit)" : "Taksit İadesi",
        note: entry.note || "",
        receiptNo: entry.receiptNo || null,
        debit: incoming || traced ? 0 : amount,
        credit: incoming && !devirOpening && !iz && !traced ? amount : 0,
        ...(traced ? { posIz: amount } : {}),
        ...(devirOpening ? { devirOpening: true, devirAmount: amount } : {}),
        ...(iz ? { izCredit: amount } : {}),
      });
    }
    const paid = roundMoney(Number(plan.totals?.paid) || 0);
    if (plan.status === "closed") {
      // Kapatılan kartın ödenmeyen kısmı: ESKİ kuralda (göç 53 '2.4.9') artık istenmez — defterde alacak olarak düşülür (iz kalır). 2.5.0 Ç7b tur 3b (karar (6) "Borçta Kalsın"):
      // yeni kapatılan kartta düşülmez (waivedOf = 0) — kalan carinin borcunda kalır; kart toplamlarına (planTotal / planRemaining / eski anlamlı overdue) yine girmez (plan bitti).
      // 2.5.2 D4a TUR 2: K'de (devrin açılışından önce) kapanmış devir kartının düşülen kalanı devrin net satırında — ikinci kez düşülmez.
      const writeOff = devirCard && devirClosedAtK(plan, devirEntry) ? 0 : waivedOf(plan, paid);
      // 2.5.0 BİRLEŞİK TUR 5 (BT4 dar kontrol YB-1): satırın tarihi genel defterle AYNI kural (routes/ledger.mjs + lib/general-ledger.mjs "plan-close"): kapanış günü
      // (closed_at; 2.0.13 öncesi kapatılmışta closed_at boş → son güncelleme günü, FREEZE_CLOSE ilk güncellemede onu dondurur), Kayıt Tarihi'nden önce değil. Önceden
      // updated_at'ten okunuyordu: kapalı kartın notu / adı sonradan düzeltilince satır cari ekstresinde düzeltme gününe kayıyor, genel defter kapanış gününde kalıyordu.
      const closedOn = plan.closedAt || String(plan.updatedAt || "").slice(0, 10);
      if (writeOff > EPS) lines.push({ id: `plan-close:${plan.id}`, origin: "plan", planId: plan.id, kind: "plan-close", date: closedOn && closedOn > opened ? closedOn : opened, at: plan.updatedAt || "", label: "Kart kapatıldı", note: `${plan.name} · kalan düşüldü`, debit: 0, credit: writeOff });
    } else {
      planTotal = roundMoney(planTotal + total);
      planRemaining = roundMoney(planRemaining + Math.max(0, total - paid));
      overdue = roundMoney(overdue + (Number(plan.totals?.overdue) || 0));
      overdueCount += Number(plan.totals?.overdueCount) || 0;
    }
  }
  lines.sort((a, b) => (a.date === b.date ? (a.at < b.at ? -1 : a.at > b.at ? 1 : 0) : a.date < b.date ? -1 : 1));
  let balance = 0;
  let debit = 0;
  let credit = 0;
  let collected = 0;
  for (const line of lines) {
    debit = roundMoney(debit + line.debit);
    credit = roundMoney(credit + line.credit);
    balance = roundMoney(balance + line.debit - line.credit);
    line.balance = balance;
    if (line.kind === "in" || (line.kind === "plan-in" && !line.opening)) collected = roundMoney(collected + line.credit);
  }
  return { lines, totals: { debit, credit, balance, collected, planTotal, planRemaining, overdue, overdueCount } };
}

// Bakiye metni: "₺1.200,00 borçlu" gibi okunur ifade için yön.
export const balanceSide = balance => (balance > EPS ? "debtor" : balance < -EPS ? "creditor" : "zero");

/**
 * Stok seviyesi.
 * @param {{ minQty: number, unitPrice: number }} item
 * @param {Array<{ kind: "in"|"out", qty: number }>} moves
 */
export function stockLevel(item, moves = []) {
  let qtyIn = 0;
  let qtyOut = 0;
  for (const move of moves) {
    const qty = Number(move.qty) || 0;
    if (move.kind === "in") qtyIn += qty;
    else qtyOut += qty;
  }
  const qty = roundQty(qtyIn - qtyOut);
  // Hizmet kalemi (v2.0.7): miktar izlenmez; kritik/tükendi sayılmaz, stok değeri yoktur.
  if (item.kind === "service") return { qtyIn: roundQty(qtyIn), qtyOut: roundQty(qtyOut), qty, value: 0, state: "service", low: false };
  const min = Number(item.minQty) || 0;
  // v2.0.17 (müşteri): eksiye düşen ürün "kaça düştüğünü" gösterir — durum "negative", değer eksi miktar × son maliyet
  // (yaygın programlardaki gibi; sayım farkı ya da girilmemiş alış kadar eksi değer). 0 "Tükendi", eksi "Eksi Stok".
  const state = qty < 0 ? "negative" : qty <= 0 ? (min > 0 || qtyIn > 0 ? "out" : "empty") : min > 0 && qty <= min ? "low" : "ok";
  return { qtyIn: roundQty(qtyIn), qtyOut: roundQty(qtyOut), qty, value: roundMoney(qty * (Number(item.unitPrice) || 0)), state, negative: state === "negative", low: state === "low" || ((state === "out" || state === "negative") && min > 0) };
}

// Miktar hücresi: "12", "12,5", "1.250", "3 kg" → sayı; okunamazsa NaN.
export function parseQty(value) {
  if (typeof value === "number") return value;
  let text = String(value ?? "").trim().replace(/\s+/g, "");
  if (!text) return Number.NaN;
  text = text.replace(/[^\d.,-]/g, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) text = text.replace(/\./g, "").replace(",", ".");
  else text = text.replace(",", ".");
  const number = Number(text);
  return Number.isFinite(number) ? number : Number.NaN;
}

// ---------- Excel başlık eşleme ----------
const ASCII = { ı: "i", ş: "s", ğ: "g", ü: "u", ö: "o", ç: "c", â: "a", î: "i", û: "u" };
export const plainHeader = value =>
  String(value ?? "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFC")
    .replace(/i̇/g, "i")
    .replace(/[ışğüöçâîû]/g, char => ASCII[char] || char)
    .replace(/[^a-z0-9#@]+/g, " ")
    .trim();

// Cari kartı: bilinen alanlar rolle eşlenir; kalan her dolu başlık "ek alan" olur ve kartta aynı adla görünür
// ("Excel'de ne varsa kişi kartı ona göre açılır").
const ACCOUNT_ROLE_TESTS = [
  ["seq", t => /^(#|s n|sn|s no|sira|sira no|no|nr|numara|cari no|cari kodu|cari kod|musteri no|musteri kodu|kod|kayit no|uye no|ogrenci no)$/.test(t)],
  // v2.0.15: fatura kimliği. "Vergi No", "VKN", "TCKN", "T.C. Kimlik No", "Vergi/TC No"; "Vergi Dairesi" ayrı rol.
  ["taxOffice", t => /(^| )(vergi dairesi|vergi d|v d|vd)( |$)/.test(t)],
  ["taxNo", t => /(^| )(vkn|tckn|tc no|tc kimlik( no)?|t c kimlik( no)?|kimlik no|vergi no|vergi numarasi|vergi kimlik( no)?|vergi tc no|vergi kimlik numarasi)( |$)/.test(t)],
  ["district", t => /^(ilce|ilcesi|semt)$/.test(t)],
  ["city", t => /^(il|ili|sehir|sehri|il adi)$/.test(t)],
  ["phone", t => /(^| )(tel|telefon|telefonu|gsm|cep|cep tel|iletisim)( |$)/.test(t) && !/(2|ikinci|is tel|ev tel)/.test(t)],
  ["email", t => /(^| )(e ?posta|eposta|email|e mail|mail)( |$)/.test(t)],
  ["address", t => /(^| )(adres|adresi|ikamet|acik adres)( |$)/.test(t)],
  ["registered", t => (/(^| )(kayit|giris|kaydolma|uyelik|basvuru|sozlesme|acilis)( |$)/.test(t) && /tarih/.test(t)) || /^(kayit|kayit tarihi|giris tarihi)$/.test(t)],
  ["subgroup", t => /(^| )(alt|ara) ?(grup|grubu)( |$)|altgrup|(^| )(guzergah|guzergahi|blok|blogu|sube|subesi|sinif|sinifi|okul|okulu|daire)( |$)/.test(t)],
  // Grup: "Grup", "Kategori", "Plaka", "Site", "Bölge" gibi başlıklar; "Servis ücreti" gibi tutar başlıkları grup sayılmaz.
  ["group", t => (/(^| )(grup|grubu|kategori|kategorisi|bolge|bolgesi)( |$)/.test(t) || /^(plaka|plakasi|arac|arac plakasi|servis|servis plakasi|site|sitesi|site adi)$/.test(t)) && !/(ucret|tutar|bedel|fiyat|borc|bakiye)/.test(t)],
  ["balance", t => /(^| )(bakiye|acilis bakiyesi|devir|devreden|borc|borcu|kalan borc|alacak)( |$)/.test(t) && !/(taksit|tarih)/.test(t)],
  ["type", t => /^(tur|turu|tip|tipi|cari turu|cari tipi)$/.test(t)],
  ["note", t => /(^| )(not|notu|notlar|bilgi|bilgi notu|aciklama)( |$)/.test(t)],
  ["name", t => /(^| )adi? ?soyadi?( |$)|adisoyadi|(^| )(isim|ismi|ogrenci|ogrencinin adi|musteri|musteri adi|kisi|cari|cari adi|unvan|unvani|firma|firma adi|sakin|uye|hasta|danisan|abone|alici|kiraci|borclu|borclunun adi|muvekkil|ad)( |$)/.test(t) && !/(veli|anne|baba|avukat|vekil)/.test(t)],
];
export const ACCOUNT_ROLES = Object.freeze(["seq", "name", "phone", "email", "address", "city", "district", "taxNo", "taxOffice", "registered", "group", "subgroup", "balance", "type", "note", "extra"]);

// Stok kartı.
const STOCK_ROLE_TESTS = [
  ["code", t => /^(#|kod|kodu|urun kodu|stok kodu|malzeme kodu|barkod|sku|sira|sira no|no)$/.test(t)],
  ["unit", t => /^(birim|birimi|olcu|olcu birimi|br)$/.test(t)],
  ["min", t => /(kritik|minimum|min|asgari|alt limit|uyari)/.test(t)],
  // v2.0.13: satış fiyatı ayrı rol (alış/birim fiyat = maliyet); "satış fiyatı" başlığı birim fiyata düşmez.
  ["salePrice", t => /(satis fiyati|satis fiyat|satis|etiket fiyati|raf fiyati|perakende fiyat)/.test(t) && !/toplam/.test(t)],
  // 2.4.3 (H8): KDV oranı kolonu ("KDV", "KDV Oranı", "KDV %"); "KDV Dahil Fiyat" gibi fiyat kolonları buraya düşmez.
  ["vat", t => /(^| )(kdv|kdv orani|kdv oran|kdv yuzdesi|vat|vat rate)( |$)/.test(t) && !/(fiyat|tutar|toplam|dahil|haric|matrah)/.test(t)],
  ["price", t => /(fiyat|fiyati|birim fiyat|alis|alis fiyati|maliyet|tutar)/.test(t) && !/(toplam|satis)/.test(t)],
  ["qty", t => /(^| )(miktar|miktari|adet|adedi|stok|mevcut|kalan|sayi|sayisi|envanter)( |$)/.test(t) && !/(kod|kritik|min)/.test(t)],
  ["category", t => /(^| )(kategori|kategorisi|grup|grubu|cins|tur|turu|sinif|depo|raf)( |$)/.test(t)],
  ["note", t => /(^| )(not|notu|aciklama|bilgi)( |$)/.test(t)],
  ["name", t => /(^| )(urun|urun adi|urunun adi|malzeme|malzeme adi|stok adi|ad|adi|isim|cinsi|mal|mal adi|kalem)( |$)/.test(t)],
];
export const STOCK_ROLES = Object.freeze(["kind", "code", "name", "unit", "category", "qty", "price", "salePrice", "vat", "min", "note", "extra"]);

function mapWith(tests, headers) {
  const roles = {};
  const taken = new Set();
  headers.forEach((header, index) => {
    const key = plainHeader(header);
    if (!key) return;
    const role = tests.find(([name, test]) => !taken.has(name) && test(key))?.[0];
    if (role) {
      roles[index] = role;
      taken.add(role);
    } else roles[index] = "extra";
  });
  return roles;
}
export function mapAccountHeaders(headers) {
  const roles = mapWith(ACCOUNT_ROLE_TESTS, headers);
  // Ad kolonu bulunamadıysa kişi adı taşıyan ilk kolon (Veli, Yetkili…) ad sayılır; kullanıcı eşlemede değiştirebilir.
  if (!Object.values(roles).includes("name")) {
    const index = headers.findIndex(header => /(^| )(veli|veli adi|yetkili|sorumlu|sahibi|ilgili kisi)( |$)/.test(plainHeader(header)));
    if (index >= 0) roles[index] = "name";
  }
  // Yalnız alt grup kolonu bulunduysa (ör. tek "Okul" kolonu) o kolon grup sayılır.
  const values = Object.values(roles);
  if (values.includes("subgroup") && !values.includes("group")) roles[Object.keys(roles).find(key => roles[key] === "subgroup")] = "group";
  return roles;
}
export const mapStockHeaders = headers => mapWith(STOCK_ROLE_TESTS, headers);

// Cari türü hücresi: "Tedarikçi", "satıcı", "firma (tedarik)" → supplier; "müşteri", "alıcı" → customer.
// v2.0.22 (Excel denetimi bulgusu): "Müşteri/Tedarikçi" gibi iki türü birden yazan hücre önceden sessizce Tedarikçi
// oluyordu (ilk eşleşen). Artık iki tür birden ("ambiguous") ya da tanınmayan ("unknown") değer bir türe atanmaz:
// kullanıcı Kolonları Eşle ekranında değer başına seçer (typeMap); seçmezse varsayılan tür yazılır ve satır raporlanır.
const TYPE_PATTERNS = [
  ["supplier", /(tedarik|satici|toptanci|uretici|bayi)/],
  ["customer", /(musteri|alici|ogrenci|veli|uye|hasta|kiraci|sakin)/],
  ["other", /(diger|personel|ortak)/],
];
export const accountTypeKey = value => plainHeader(value).slice(0, 80);
export function classifyAccountType(value) {
  const t = plainHeader(value);
  if (!t) return { type: "", state: "empty" };
  const hits = TYPE_PATTERNS.filter(([, pattern]) => pattern.test(t)).map(([type]) => type);
  if (hits.length === 1) return { type: hits[0], state: "ok" };
  return { type: "", state: hits.length ? "ambiguous" : "unknown", candidates: hits };
}
export function parseAccountType(value) {
  const found = classifyAccountType(value);
  return found.state === "ok" ? found.type : "";
}
