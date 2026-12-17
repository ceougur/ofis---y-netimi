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
const cents = value => Math.round((Number(value) || 0) * 100);
const columnOf = (store, table, column) => store.all(`PRAGMA table_info(${table})`).some(row => row.name === column);

/**
 * accounts: [{ id, name, balance }] (silinmemiş cariler; balance cari kartı bakiyesi, borç artı). items: [{ accountId, date, amount, … }] carinin
 * kalemleri (açık taksit, açık satış faturası; tutar TL). Dönüş: { items: düşülmüş kalemler (tutarı 0'a inen çıkar), unbilled: [{ accountId, name, date,
 * amount }] }. day: bugün (dağıtılacak hareket bulunamazsa faturasız kalemin tarihi). skip (2.4.6 madde 11; isteğe bağlı): kalanı kendi kalemi olan cari
 * hareketleri (Nakit Akış Projeksiyonu'nda vadeli borç kaydı) — faturasız kalemin tarih dayanağı olmaz; verilmezse davranış aynı (Alacak Yaşlandırma).
 */
export function reconcileReceivables(store, { accounts = [], items = [], day = "", skip = null } = {}) {
  const byAccount = new Map();
  for (const item of items) {
    if (!item.accountId) continue;
    if (!byAccount.has(item.accountId)) byAccount.set(item.accountId, []);
    byAccount.get(item.accountId).push(item);
  }
  const kept = new Map(items.map(item => [item, cents(item.amount)]));
  // Faturasız borç hareketleri (tarih yeniden eskiye): fatura satırı faturanın kalemidir; taksit kartının borcu taksit kalemlerindedir (cari satırı değil).
  const moves = new Map();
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
    const devir = hasDevirRows
      ? "CASE WHEN devir_run <> '' AND id LIKE 'devir-____-kalem-line:%' AND note GLOB '*([0-3][0-9].[01][0-9].[12][0-9][0-9][0-9])' THEN substr(note, -5, 4) || '-' || substr(note, -8, 2) || '-' || substr(note, -11, 2) WHEN devir_run <> '' AND due_date <> '' THEN due_date ELSE date END"
      : "date";
    // KTA-X: bekleyen POS kaydının ≤K izi (devir_role 'pos') devrin özet satırı DEĞİL — asıl gününde sıralanır (devirsizdeki gibi; bakiye dağıtımında yalnız gün taşır).
    const summaryLast = hasDevirRows ? `CASE WHEN devir_run <> '' AND due_date = ''${columnOf(store, "account_entries", "devir_role") ? " AND devir_role <> 'pos'" : ""} THEN 1 ELSE 0 END, ` : "";
    for (const row of store.all(`SELECT id, account_id AS accountId, ${devir} AS date, amount FROM account_entries WHERE kind IN ('debt', 'out') AND source <> 'invoice' AND amount > 0 ORDER BY ${summaryLast}${devir} DESC, created_at DESC, rowid DESC`)) {
      if (skip?.has(row.id)) continue;
      if (!moves.has(row.accountId)) moves.set(row.accountId, []);
      moves.get(row.accountId).push(row);
    }
  }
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
    for (const move of moves.get(account.id) || []) {
      if (rest <= 0) break;
      const part = Math.min(cents(move.amount), rest);
      unbilled.push({ accountId: account.id, name: account.name, date: move.date, amount: part / 100 });
      rest -= part;
    }
    // Dağıtılacak faturasız hareket kalmadıysa (ör. taksit/fatura kalemi tahsilatla kapanmış ama cari satırı eksi değil): carinin en eski hareket günü.
    if (rest > 0) {
      const oldest = (moves.get(account.id) || []).at(-1)?.date || own.map(item => item.date).sort()[0] || day;
      unbilled.push({ accountId: account.id, name: account.name, date: oldest, amount: rest / 100 });
    }
  }
  return { items: items.filter(item => !item.accountId || kept.get(item) > 0).map(item => (item.accountId && kept.get(item) !== cents(item.amount) ? { ...item, amount: kept.get(item) / 100, partial: true } : item)), unbilled };
}
