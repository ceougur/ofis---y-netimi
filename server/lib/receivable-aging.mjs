// Alacak yaşlandırmanın cari bakiyesiyle uzlaşması (2.4.3, uzman mali müşavir MM5; kullanıcı kararı 18.10.2026).
//
// Sorun: Alacak Yaşlandırma yalnız kalemleri (açık taksit, açık vadeli satış faturası, portföydeki alınan evrak) topluyordu; faturasız cari borcu (devir /
// açılış, Borç Yaz, karşılıksız çekten doğan borç, veresiye stok satışı) hiçbir dilime girmiyordu (denetçi: rapor 840, gerçek açık alacak 7.840).
// Kural (yaygın muhasebe programlarının cari yaşlandırması — FIFO kapama):
//   - Her borçlu carinin bakiyesi (cari kartı; borç artı) yaşlandırılır. Kalemleri (taksit + fatura) bakiyeden düşülür.
//   - Kalan ARTI ise "Faturasız" kalemdir: carinin faturasız borç hareketlerine (fatura dışı borç / ödeme satırları) EN YENİSİNDEN geriye dağıtılır
//     (FIFO: tahsilatlar en eski borcu kapatır, açık kalan en yenilerdir) ve her parça kendi hareket tarihiyle yaşlanır.
//   - Kalan EKSİ ise (kaleme bağlanmamış tahsilat / alacak): kalemler EN ESKİSİNDEN düşülür; bakiye sıfır ya da alacaklıysa carinin kalemi kalmaz.
//   Sonuç: her carinin dilimlerinin toplamı = borç bakiyesi; raporun cari toplamı = borçlu carilerin bakiyeleri toplamı. Portföydeki alınan evrak cari
//   bakiyesinde değildir (alınınca cari alacaklanır); ayrı kalem olarak yaşlanır. Carisiz taksit kartları da bakiyeye bağlı değildir.
import { createObligationInput } from "./obligation-input.mjs";
import { buildObligations, devirSideOf } from "./obligation-queue.mjs";
import { MOVEMENT_DAY_GLOB, doubtfulPieceOf, isItemPiece } from "./devir/doubtful-piece.mjs";
import { historyAccounts, historyMovements, readHistory, sourceOf } from "./devir/history.mjs";

const cents = value => Math.round((Number(value) || 0) * 100);
const columnOf = (store, table, column) => store.all(`PRAGMA table_info(${table})`).some(row => row.name === column);
// 2.5.3 P4a: devrin şüpheli satırının KALEM payı (fatura / taksit; kimlik eki — lib/devir/doubtful-piece.mjs).
const isKalemPiece = id => isItemPiece(doubtfulPieceOf(id));
// 2.5.3 P345e (ikinci devir — S-P345D-1 = A "ikinci devir yılın kendi ekranlarını izler"): önceki devrin KALEM payının yıl içinde şüpheliden düşen (şüphesiz) kalanını sonraki devir cari
// satırı kalemi olarak yazar — `devir-<yıl>-kalem-line:<parçanın kimliği>` (lib/devir/plan.mjs accountRows; açıklaması "Devir: Borç Yaz (<gün>)"). O pay önceki yılın ekranında parçanın
// içinde KALEM payıydı; devirsizde faturanın / taksitin kalemi — 'Faturasız' sütununa GİRMEZ, kalemin VADESİYLE yaşlanır (parça gibi). Önceden faturasız hareket sayılıp açıklamadaki günle
// yaşlanıyordu (iki kez devredilmiş dosyada 2028 'Faturasız Alacak' 400 — matris M43 / M45). `f` / eksiz parçanın kalanı AYNEN faturasız.
const KALEM_REST = /^devir-\d{4}-kalem-line:(?=devir-)/;
const isKalemPieceRest = id => KALEM_REST.test(id) && isKalemPiece(id.replace(KALEM_REST, ""));
// 2.5.4 D1 tur 2 (sınıf listesi, test/d1-supheli-sinif-254; devirli = devirsiz): devreden FATURA kalemi faturadır — devirsiz dosyada fatura satırı gibi hiçbir durumda faturasız hareket sayılmaz. Açık
// kalem zaten çağıranın kalemlerindedir (skip); yeni yılda KAPANMIŞ kalem ise hareket sayılıyor, carinin kalan faturasız borcu kapanmış faturanın vadesiyle yaşlanıyordu.
const DEVIR_INVOICE_ITEM = /^devir-\d{4}-kalem-inv:/;

/**
 * 2.5.3 P4a (B 235 — S-BRLD-1 = A): borçlu (bakiyesi artı) carilerin AÇIK alıştan iade belgelerinin cari satırları → açık tutar (kuruş). Açık kısım programın tek borç sırasından (cari kartı,
 * Açık Faturalar ile aynı kaynak — lib/obligation-input.mjs + lib/obligation-queue.mjs, carinin kendi girdisi); yalnız bu carilerde kurulur (ders 47: iade belgesi olmayan / alacaklı caride
 * hiç okuma yok). Dönüş: Map(satır kimliği → kuruş) — açık kısmı 0 olan iade listede YOK.
 */
function openPurchaseReturns(store, accounts, day) {
  const out = new Map();
  if (!store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'invoices'")) return out;
  if (!store.get("SELECT 1 AS found FROM invoices WHERE kind = 'purchase_return' AND status = 'issued' LIMIT 1")) return out;
  const debtors = new Set(accounts.filter(account => cents(account.balance) > 0).map(account => account.id));
  if (!debtors.size) return out;
  const byAccount = new Map();
  for (const row of store.all("SELECT e.id, e.account_id AS accountId, e.source_id AS invoiceId FROM account_entries e JOIN invoices i ON i.id = e.source_id AND i.kind = 'purchase_return' AND i.status = 'issued' WHERE e.source = 'invoice' AND e.kind = 'debt'")) {
    if (!debtors.has(row.accountId)) continue;
    if (!byAccount.has(row.accountId)) byAccount.set(row.accountId, []);
    byAccount.get(row.accountId).push(row);
  }
  if (!byAccount.size) return out;
  const input = createObligationInput({ store });
  for (const [accountId, rows] of byAccount) {
    const states = buildObligations(input.accountInput(accountId, day)).invoices;
    for (const row of rows) {
      const open = cents(states.get(row.invoiceId)?.open);
      if (open > 0) out.set(row.id, open);
    }
  }
  return out;
}

/**
 * 2.5.8 ET-57 (S-258-14 = A): Mahsup Et'in kilitli döneme sığmayan AÇIK kısmı mahsup gününün faturasız hareketidir (kaynak: tek borç sırası, origin 'offset'; cari satırı yoktur). Yalnız mahsubu ve
 * faturasız kalanı olan caride okunur; yıl devrinden sonra mahsup kaydı devrin geçmişindedir. skip: kalanı çağıranda kendi kalemi olan kesimler.
 */
function offsetCutsOf(store, queueOf, withHistory, skip) {
  if (!store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'invoice_offsets'")) return () => [];
  const owners = new Set(store.all("SELECT DISTINCT account_id AS id FROM invoice_offsets").map(row => row.id));
  const hasOffset = accountId => owners.has(accountId) || (withHistory.has(accountId) && readHistory(store, accountId, { tolerant: true })?.offsets.length > 0);
  return accountId => (hasOffset(accountId) ? queueOf(accountId).items : [])
    .filter(item => item.origin === "offset" && item.side === "receivable" && item.remaining > 0.005 && !skip?.has(item.lineId))
    .map(item => ({ id: item.lineId, accountId, date: item.date, amount: item.remaining }));
}

/**
 * 2.5.8 (S-258-50 = A): düştüğü borcu saklı Değersiz Alacak satırı, tutarını o borcun hareketinden düşer (kaynak: tek borç sırası); kalan yine en yeni hareketten geriye dağılır. Önceden değersiz
 * yazılan yeni borç açık görünüyor, eski borç değersiz kadar az yaşlanıyordu. Yalnız böyle satırı ve faturasız kalanı olan caride okunur; yıl devrinden sonra satır devrin geçmişindedir.
 */
function withoutWriteOffs(store, queueOf, withHistory) {
  const own = new Map();
  if (columnOf(store, "account_entries", "debt_detail")) {
    for (const row of store.all("SELECT id, account_id AS accountId FROM account_entries WHERE source = 'doubtful' AND debt_detail <> ''")) own.set(row.accountId, [...(own.get(row.accountId) || []), row.id]);
  }
  return (accountId, moves) => {
    const past = withHistory.has(accountId) ? readHistory(store, accountId, { tolerant: true })?.writeOffs.keys() : null;
    const lines = new Set([...(own.get(accountId) || []), ...(past || [])]);
    if (!lines.size) return moves;
    // Satır ya da borcu eski yıldaysa kapanışı geçmişiyle kurulan sıradadır (devredilmemiş dosyadaki gibi); kısa sırada yalnız devreden açık kalem vardır.
    const { closuresOf } = queueOf(accountId, { history: past ? "all" : "needed" });
    const written = move => closuresOf(`line:${move.id}`).reduce((sum, closure) => sum + (lines.has(closure.lineId) ? closure.minor : 0), 0);
    return moves.map(move => ({ ...move, amount: (cents(move.amount) - written(move)) / 100 })).filter(move => move.amount > 0);
  };
}

/**
 * accounts: [{ id, name, balance }] (silinmemiş cariler; balance cari kartı bakiyesi, borç artı). items: [{ accountId, date, amount, … }] carinin
 * kalemleri (açık taksit, açık satış faturası; tutar TL). Dönüş: { items: düşülmüş kalemler (tutarı 0'a inen çıkar), unbilled: [{ accountId, name, date,
 * amount }] }. day: bugün (dağıtılacak hareket bulunamazsa faturasız kalemin tarihi). skip (2.4.6 madde 11; isteğe bağlı): kalanı kendi kalemi olan cari
 * hareketleri (Nakit Akış Projeksiyonu'nda vadeli borç kaydı) — faturasız kalemin tarih dayanağı olmaz; verilmezse davranış aynı (Alacak Yaşlandırma).
 * doubtfulInBalance (2.5.3 P4a; varsayılan true — Alacak Yaşlandırma cari kartı bakiyesini verir, şüpheli pay içinde): devrin kalemlere bölünmüş şüpheli satırının KALEM payı (kimlik eki —
 * lib/devir/doubtful-piece.mjs) kalem olarak döner (devirsizde o pay faturanın / taksitin kaleminde — 'Faturasız' sütununa GİRMEZ; B 228). false (Nakit Akış
 * Projeksiyonu bakiyeden açık şüpheliyi düşer): parça bugünkü gibi faturasız hareket (yalnız gün dayanağı).
 */
export function reconcileReceivables(store, { accounts = [], items: given = [], day = "", skip = null, doubtfulInBalance = true } = {}) {
  const byAccount = new Map();
  const items = given.slice();
  // 2.5.3 P4a: kalem payı parçaları (yalnız doubtfulInBalance; carisi listede olan) — aşağıdaki hareket okumasında doldurulur, kalemlerle birlikte uzlaştırılır.
  const names = doubtfulInBalance ? new Map(accounts.map(account => [account.id, account.name])) : null;
  const pieceItems = [];
  for (const item of items) {
    if (!item.accountId) continue;
    if (!byAccount.has(item.accountId)) byAccount.set(item.accountId, []);
    byAccount.get(item.accountId).push(item);
  }
  // Faturasız borç hareketleri (tarih yeniden eskiye): fatura satırı faturanın kalemidir; taksit kartının borcu taksit kalemlerindedir (cari satırı değil).
  const moves = new Map();
  // 2.5.5: devrin geçmişi olan caride hareketler devir satırlarından değil geçmişin asıl hareketlerinden (devredilmemiş dosyadaki gün ve tutar) + yeni yılın satırlarından; şüpheli pay kalemindedir.
  // Geçmiş yalnız faturasız kalanı olan caride okunur (movesOf). Fatura kalemi bugünkü yoldan.
  const withHistory = historyAccounts(store);
  const skipped = withHistory.size && skip ? new Set([...skip].map(sourceOf)) : null;
  // Carinin tek borç sırası: yalnız mahsubu ya da geçmişinde alıştan iadesi olan ve faturasız kalanı bulunan caride kurulur.
  let input = null;
  const queueOf = (accountId, options) => buildObligations((input ||= createObligationInput({ store })).accountInput(accountId, day, null, options));
  const cutsOf = offsetCutsOf(store, queueOf, withHistory, skip);
  const stillOpen = withoutWriteOffs(store, queueOf, withHistory);
  const returnsOf = accountId => new Map([...(devirSideOf(queueOf(accountId)) || [])].filter(([, state]) => state.side === "receivable").map(([id, state]) => [sourceOf(id), state.remaining]));
  const movesOf = accountId => {
    const own = [...(moves.get(accountId) || [])];
    // Kesim kendi gününün sırasına girer; devrin vadesiz özet satırları yine en sonda (aşağıdaki sorgunun sırası).
    for (const cut of cutsOf(accountId)) {
      const index = own.findIndex(row => row.date < cut.date || (row.devirRun && !row.dueDate));
      own.splice(index < 0 ? own.length : index, 0, cut);
    }
    return stillOpen(accountId, withHistory.has(accountId) ? [...own, ...(historyMovements(store, accountId, () => returnsOf(accountId)) || []).filter(row => !skipped?.has(row.id))].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0)) : own);
  };
  const hasEntries = Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'account_entries'"));
  if (hasEntries) {
    // 2.5.2 D4a tur 1 — uzmanın ilk kabul testi ("Yaşlandırma raporu da faturanın orijinal vadesini göstermeli"; DEVİRLİ = DEVİRSİZ): yıl sonu devrinin açık kalemi (devir_run dolu,
    // K+1 tarihli) kendi ASIL vadesiyle (due_date; vadesizde belge günü — plan) yaşlanır, devrin K+1 günüyle değil. Devirsiz satırlar bugünkü gibi (hareket tarihi).
    // 2.5.2 D4a TUR 11 (DK B4 — BM-D4A9-5 (2)): devrin VADESİZ satırları (Borç Toplamı / Alacak Toplamı / Devir Bakiyesi; devir_run dolu, due_date boş) yıl içinde KAPANMIŞ
    // hareketlerin özetidir — kalan önce gerçek hareketlere ve açık kalemlere (asıl vadeleriyle), EN SON bunlara dağıtılır (önceden K+1 tarihleriyle en yeni sayılıp kalanı
    // açık kalemden önce üstleniyor, 1–30 güne düşüyordu). Devirsiz dosyada ilk sıra anahtarı her satırda 0 → sıra ve çıktı aynı.
    const hasDevir = columnOf(store, "account_entries", "devir_run");
    // 2.5.2 D4a TUR 14 — İş S (S-D4A11-3 = A, kullanıcı 04.12.2026: "devirli dosya devirsiz gibi gösterir"): devrin cari satırı kalemi (`devir-<yıl>-kalem-line:<satır>` — Borç Yaz /
    // Alacak Yaz / Cari Kalemi; faturasız) ASIL HAREKET GÜNÜYLE yaşlanır (devirsiz dosya faturasız hareketi vadesinden değil hareket gününden yaşlandırır — örnek 28.12.2026 Borç Yaz,
    // vade 10.02.2027: devirsizde '1–30 Gün'; önceden devirlide vadeden 'Vadesi Gelmemiş'). Asıl gün kalemin açıklamasının sonundaki "(gg.aa.yyyy)" (lib/devir/plan.mjs itemText —
    // devir satırı düzenlenemez: assertNotDevirRow); göç gerekmez. Fatura kalemi (`kalem-inv:`) faturanın kalemi gibi asıl vadesiyle (D4a tur 1 / D4c TUR 3 kuralı AYNEN).
    // Dosyada devir satırı yoksa (devirsiz) ek sıra anahtarı hiç eklenmez — sorgu bugünkünün aynısı (İş 7 ölçümü: devirsiz 100 bin dosyada Alacak Yaşlandırma ~%4 yavaşlıyordu;
    // yoklama kısmi dizinle (idx_account_entries_devir_run) tek satır). D4a TUR 14 (hız, ders 47 / 53): devir satırı yoksa tarih ifadesi düz `date` — CASE her satırda zaten
    // `date`'e düşüyordu (devir_run boş); sonuç ve sıra AYNEN, devirsiz dosya satır başına ifade hesaplamaz.
    const hasDevirRows = hasDevir && Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE devir_run <> '' LIMIT 1"));
    // 2.5.4 D1 tur 2: şüpheliye alınmış faturasız borcun payı da (`…-supheli-…f`) aynı kuralla — Vade Tarihi borcun kendi vadesidir, asıl hareket günü açıklamadadır (doubtful-piece.mjs). Açıklamasında
    // gün yoksa (tek parça, vadesiz borç; önceki sürümlerin satırı) Vade Tarihi hareket günüdür.
    const devir = hasDevirRows
      ? `CASE WHEN devir_run <> '' AND ((id LIKE 'devir-____-kalem-line:%' AND note GLOB '*([0-3][0-9].[01][0-9].[12][0-9][0-9][0-9])') OR (id LIKE 'devir-____-supheli-%f' AND note GLOB '${MOVEMENT_DAY_GLOB}')) THEN substr(note, -5, 4) || '-' || substr(note, -8, 2) || '-' || substr(note, -11, 2) WHEN devir_run <> '' AND due_date <> '' THEN due_date ELSE date END`
      : "date";
    // KTA-X: bekleyen POS kaydının ≤K izi (devir_role 'pos') devrin özet satırı DEĞİL — asıl gününde sıralanır (devirsizdeki gibi; bakiye dağıtımında yalnız gün taşır).
    const summaryLast = hasDevirRows ? `CASE WHEN devir_run <> '' AND due_date = ''${columnOf(store, "account_entries", "devir_role") ? " AND devir_role <> 'pos'" : ""} THEN 1 ELSE 0 END, ` : "";
    // 2.5.3 P4a (B 235 — S-BRLD-1 = A, KULLANICI 11.12.2026 19:56 UTC F-4 = A: "belge günü esas"): AÇIK ALIŞTAN İADE belgesinin cari satırı (tedarikçinin borcu; fatura satırı) faturasız
    // hareket gibi BELGE GÜNÜYLE yaşlanır — tutarı belgenin tek borç sırasındaki AÇIK kısmı (openPurchaseReturns; asıl faturaya netleşmiş / kapanmış iade hareket sayılmaz, bugünkü gibi).
    // Devirsiz dosyada açık iade artık rapor gününe ('Vadesi Gelmemiş') ya da başka bir hareketin gününe düşmez; devirli dosyanın iade kalemiyle (`kalem-line`, asıl gün açıklamada) aynı
    // dilim. Satış faturası, satıştan iade (alacak satırı), ödeme / tahsilat okuması DEĞİŞMEZ. Borçlu caride açık alıştan iade yoksa sorgu bugünküyle aynı.
    const returnOpen = openPurchaseReturns(store, accounts, day);
    const purchaseReturns = returnOpen.size ? " OR id IN (SELECT value FROM json_each(?))" : "";
    // 2.5.5 (S-PG-1; BM-PG-9): gider karşılığı yalnız KENDİ ödemesini kapatır → ödeme karşılığı kadar küçük hareket sayılır (tamamı kapandıysa hareket değildir). Karşılık yoksa ek iş yok.
    const paired = new Map(store.all("SELECT source_id AS id, SUM(CAST(ROUND(amount * 100) AS INTEGER)) AS minor FROM account_entries WHERE source = 'expense' GROUP BY source_id").map(row => [row.id, Number(row.minor) || 0]));
    for (const row of store.all(`SELECT id, account_id AS accountId, ${devir} AS date, amount${hasDevirRows ? ", due_date AS dueDate, devir_run AS devirRun, note" : ""} FROM account_entries WHERE kind IN ('debt', 'out') AND (source <> 'invoice'${purchaseReturns}) AND amount > 0 ORDER BY ${summaryLast}${devir} DESC, created_at DESC, rowid DESC`, ...(returnOpen.size ? [JSON.stringify([...returnOpen.keys()])] : []))) {
      if (skip?.has(row.id) || (hasDevirRows && DEVIR_INVOICE_ITEM.test(row.id))) continue;
      if (row.devirRun && withHistory.has(row.accountId)) continue;
      if (returnOpen.has(row.id)) row.amount = returnOpen.get(row.id) / 100;
      if (paired.has(row.id)) {
        const left = cents(row.amount) - paired.get(row.id);
        if (left <= 0) continue;
        row.amount = left / 100;
      }
      const rest = names && hasDevirRows && isKalemPieceRest(row.id);
      if (names && hasDevirRows && (rest || isKalemPiece(row.id))) {
        // Kalem payı parçasının kalanı (isKalemPieceRest) parçanın vadesiyle (due_date — kalemin asıl vadesi) yaşlanır; parçanın kendisi AYNEN (tarih ifadesi zaten due_date).
        const date = rest ? row.dueDate || row.date : row.date;
        if (names.has(row.accountId)) pieceItems.push({ accountId: row.accountId, key: row.accountId, name: names.get(row.accountId), date, amount: row.amount, doubtfulPiece: true, lineId: row.id });
        continue;
      }
      if (!moves.has(row.accountId)) moves.set(row.accountId, []);
      moves.get(row.accountId).push(row);
    }
  }
  // 2.5.3 P345d (dar kontrol dk-p345c YÜKSEK-2 (b); F-4 = A "devirli = devirsiz"): parça kalemi veri tabanı tutarıyla değil TEK BORÇ SIRASINDAKİ açık kalanıyla girer (kalan 0 ise kalem yok) —
  // önceden tahsilatın kapattığı parça tam tutarıyla sayılıyor, fazlası "en eski kalemden" düşülüyordu (X2: 2. taksite bağlı 500 en eski parçadan düşüyordu). Fatura
  // ve taksit kartının payı sırada kendi kaleminin içindedir (2.5.4): satırının kalanı yoktur, burada düşer. Sıra yalnız parçası olan carilerde kurulur (ders 47; devirsiz dosyada parça yok).
  if (pieceItems.length) {
    const input = createObligationInput({ store });
    const views = new Map();
    for (const accountId of new Set(pieceItems.map(item => item.accountId))) {
      for (const view of buildObligations(input.accountInput(accountId, day)).items) if (view.lineId) views.set(view.lineId, view);
    }
    for (let index = pieceItems.length - 1; index >= 0; index -= 1) {
      const view = views.get(pieceItems[index].lineId);
      if (!view || !(view.remaining > 0.005)) pieceItems.splice(index, 1);
      else pieceItems[index].amount = view.remaining;
    }
  }
  for (const item of pieceItems) {
    items.push(item);
    if (!byAccount.has(item.accountId)) byAccount.set(item.accountId, []);
    byAccount.get(item.accountId).push(item);
  }
  const kept = new Map(items.map(item => [item, cents(item.amount)]));
  const unbilled = [];
  for (const account of accounts) {
    const own = byAccount.get(account.id) || [];
    const balance = Math.max(0, cents(account.balance));
    let rest = balance - own.reduce((sum, item) => sum + kept.get(item), 0);
    if (rest < 0) {
      // Kaleme bağlanmamış alacak (tahsilat): en eski kalemden düşer.
      for (const item of own.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
        if (rest >= 0) break;
        const take = Math.min(kept.get(item), -rest);
        kept.set(item, kept.get(item) - take);
        rest += take;
      }
      continue;
    }
    if (rest === 0) continue;
    const hareketler = movesOf(account.id);
    for (const move of hareketler) {
      if (rest <= 0) break;
      const part = Math.min(cents(move.amount), rest);
      unbilled.push({ accountId: account.id, name: account.name, date: move.date, amount: part / 100 });
      rest -= part;
    }
    // Dağıtılacak faturasız hareket kalmadıysa (ör. taksit/fatura kalemi tahsilatla kapanmış ama cari satırı eksi değil): carinin en eski hareket günü.
    if (rest > 0) {
      const oldest = hareketler.at(-1)?.date || own.map(item => item.date).sort()[0] || day;
      unbilled.push({ accountId: account.id, name: account.name, date: oldest, amount: rest / 100 });
    }
  }
  return { items: items.filter(item => !item.accountId || kept.get(item) > 0).map(item => (item.accountId && kept.get(item) !== cents(item.amount) ? { ...item, amount: kept.get(item) / 100, partial: true } : item)), unbilled };
}
