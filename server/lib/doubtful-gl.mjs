// Şüpheli Ticari Alacaklar — TEK KURAL (2.3.0 İz 1; docs/BANKA-MODULU-PLAN.md §3.11b; kabul: docs/2.3.0-SUPHELI-KABUL.md §1 K1–K7).
// Saf işlevler (veri tabanı yok): yevmiye (lib/general-ledger.mjs), Ana Defter'in beklenenleri (routes/ledger.mjs expected), cari kartı
// özeti, rapor verisi ve kapı (lib/bank/doubtful.mjs) hepsi buradaki ayırma kuralını kullanır; iki yükleyici (yevmiye satırları ↔ SQL
// satırları) aynı kuraldan geçer, kapı ikisini karşılaştırır.
//
// Hesaplar (Tekdüzen): 128 Şüpheli Ticari Alacaklar · 129 Şüpheli Ticari Alacaklar Karşılığı (−) · 644 Konusu Kalmayan Karşılıklar ·
// 654 Karşılık Giderleri · 659 Diğer Olağan Gider ve Zararlar.
//
// Kural (kuruş; cari başına, tarih sırasıyla; aynı günde sıra: al → karşılık → alacak satırı → çıkar):
//   al        : B 128 / A 120 (tutar); kayıt "kalan" = tutar
//   karşılık  : B 654 / A 129; kaydın karşılığı += tutar (yazımda ≤ kalan); türetmede de karşılık ≤ kalan: aşan kısım aynı gün B 129 / A 644
//               (geriye tarihli tahsilat kalanı karşılık tarihinden önce küçültmüşse; yargıç 2.3.0 #2)
//   alacak    : carinin kontrol hesabını alacaklandıran satır (tahsilat, alınan evrak, Alacak Yaz, iade/alış faturası, taksit tahsilatı,
//               kapatılan kartın vazgeçilen kalanı) kayıt tarihinden sonra geldiyse ÖNCE şüpheliden düşer: A 120 yerine A 128 (en eski
//               açık kayıttan başlayarak, kalan kadar; artan A 120). 644 kuralı: düşümden sonra karşılık > kalan ise aşan kısım aynı gün
//               B 129 / A 644. Değersiz Alacak satırı (source 'doubtful') HEDEFLİ: yalnız kendi kaydından düşer; borç tarafı önce 129
//               (karşılık kadar), kalanı 659; kalanı aşan kısım A 120 / B 659 (kayıt dışı kayıp; yazımda engellenir, eski veri için).
//   çıkar     : kapanış günü kalan B 120 / A 128; karşılık varsa B 129 / A 644 (konusu kalmadı); kayıt kapanır.
//   SEÇİM (ürün sahibi 15.10.2026; plan §3.11b/2): alacak satırı `skip` taşıyorsa ŞÜPHELİDEN DÜŞMEZ, A 120 kalır — "Normal Cari Hesaba İşle"
//               işaretli tahsilat (doubtful_skip) ve fatura peşini (source 'invoice'): doubtfulSkipOf. 2.5.0 Ç5-A tur 3c (S14, S25, S39, S168 = B):
//               kuyruğun BAĞI olan satır (Kapatılacak Fatura, faturaya bağlı evrak) faturanın kuyrukta şüpheli sayılan kısmı kadar 128'den, kalanı 120
//               (allocateDoubtful `linked`; önceden bağlı tahsilat her zaman 120, bağlı evrak her zaman en eski kayıttan 128). Taksit tahsilatı / kapatılan kartın kalanı `openedOn` (kartın açılış tarihi) taşır: kart kayıttan SONRA açıldıysa
//               (openedOn > kayıt tarihi) o kayıttan düşmez; önce ya da aynı gün açıldıysa düşer.
import { roundMoney } from "./money.mjs";

/**
 * Karar 15.10.2026 (plan §3.11b/2): tahsilat satırı "Normal Cariye İşlendi" mi? Kullanıcı işareti (doubtful_skip = 1, "Normal Cari Hesaba İşle"),
 * fatura peşini (source 'invoice') ya da Kapatılacak Fatura bağı (invoice_id). Yalnız tahsilat ('in') satırında anlamlı.
 * 2.5.0 Ç5-A tur 3c (S25 (c), S39, S168 = B; C5-ACILIS-TASARIM §19): DEFTERİN 120 / 128 ayrımı artık bunu DEĞİL doubtfulKeepOf'u okur — Kapatılacak Fatura bağlı satır ayırıcıya
 * girer, faturanın kuyrukta şüpheli sayılan kısmı önce 128'den düşer (allocateDoubtful `linked`). Bu işlev yalnız cari kartının "Normal Cariye İşlendi" etiketinin (routes/accounts.mjs
 * detail — bu turun dosya sınırı dışında; etiketin ayırıcıdan okunması BAŞ MİMAR KARARI bekliyor) bugünkü tanımı olarak kalır.
 */
export const doubtfulSkipOf = ({ kind, source = "", invoiceId = "", doubtfulSkip = 0 } = {}) =>
  kind === "in" && (doubtfulSkip === true || Number(doubtfulSkip) === 1 || source === "invoice" || Boolean(invoiceId));
/**
 * 2.5.0 Ç5-A tur 3c (§19.1): tahsilat satırı şüpheliden HİÇ düşmeyip tamamı 120'de kalır mı (defterin ayırıcısı)? "Normal Cari Hesaba İşle" işareti ya da fatura peşini (15.10.2026
 * kararı, değişmez). Kapatılacak Fatura bağı burada YOK: bağlı satırın payı ayırıcının `linked` kuralıyla. SQL ikizi: lib/bank/doubtful.mjs doubtfulCredits (e.doubtful_skip <> 1 AND e.source <> 'invoice').
 */
export const doubtfulKeepOf = ({ kind, source = "", doubtfulSkip = 0 } = {}) =>
  kind === "in" && (doubtfulSkip === true || Number(doubtfulSkip) === 1 || source === "invoice");
/**
 * 2.5.8 (S-258-11, S-258-59 = A): doubtful_skip = 2, programın işareti — ödeme, yazıldıktan SONRA aynı gün şüpheliye alınan kayıtlardan düşmez. Daha önce alınmış kayıttan bugünkü gibi düşer (Kapatılacak
 * Fatura bağlısında faturanın payı kadar), artanı normal caride kalır. Tutar saklanmaz, ayırıcı her okumada kayıtlardan bulur: kayıt silinince, geri yüklenince ya da ödeme düzeltilince sayı eskimez.
 */
export const SKIP_LATER = 2;

export const DOUBTFUL_GL = Object.freeze({ doubtful: "128", provision: "129", groundless: "644", expense: "654", loss: "659" });
// 2b: devir açılışının karşı hesabı ve sınıfı (lib/general-ledger.mjs OPENING_GL "519" / OPENING_CLASS 2 ile AYNI değer — o modül bu modülü içe aktarır; döngü kurulmasın diye sabit burada;
// test/devir-d4a5-supheli.test.mjs eşitliği denetler).
export const OPENING_GL = "519";
export const OPENING_CLASS = 2;
export const DOUBTFUL_CHART = Object.freeze({
  128: "Şüpheli Ticari Alacaklar",
  129: "Şüpheli Ticari Alacaklar Karşılığı (−)",
  644: "Konusu Kalmayan Karşılıklar",
  654: "Karşılık Giderleri",
});
// Kalıtımsız nesne (2.0.22 dersi): "constructor" gibi adlar neden sayılmasın.
export const DOUBTFUL_REASONS = Object.freeze(Object.assign(Object.create(null), { cheque: "Karşılıksız Çek", note: "Protestolu Senet", lawsuit: "Dava", enforcement: "İcra", other: "Diğer" }));
export const isDoubtfulReason = value => typeof value === "string" && Object.hasOwn(DOUBTFUL_REASONS, value);
export const DOUBTFUL_STATUS_LABELS = Object.freeze({ open: "Şüpheli Alacakta", collected: "Tahsil Edildi", writtenOff: "Değersiz Yazıldı", released: "Şüpheliden Çıkarıldı", cancelled: "İptal Edildi" });
/** Kaydın görünen durumu: kalan 0 ise nasıl kapandığı (çıkarıldı / değersiz yazıldı / tahsil edildi). */
export function doubtfulStatusOf(record, state) {
  if (record.status === "cancelled") return "cancelled";
  if (record.status === "released") return "released";
  if (!state || state.remaining > 0) return "open";
  return state.writtenOff > 0 ? "writtenOff" : "collected";
}
export const doubtfulStatusLabel = (record, state) => DOUBTFUL_STATUS_LABELS[doubtfulStatusOf(record, state)];

// Aynı gün sırası (kâhin dili §4.15, plan §3.11b K3): al → karşılık → DEĞERSİZ (hedefli satır) → alacak satırı → çıkar. Değersiz satırıyla tahsilat
// ayrı sınıftadır (15.10.2026, Uzun Doğrulama #199: aynı sınıfta anahtara — rastgele UUID; kapı 'account:<id>', yevmiye '<id>#<satır>' — göre
// sıralanınca sıra rastgele ve iki yükleyicide farklıydı; tahsilat önce gelince değersiz satırı kalanı aşıp kayıt dışına düşüyordu).
const ORDER = { take: 0, provision: 1, writeoff: 2, credit: 3, release: 4 };
/**
 * 2.5.2 D4a TUR 5 (İş 2 — 2b; D3-D4-TASARIM §2 / §3.5 (6) N-12 ve M13; d4a5-tasarim.md): DEVİRLE GELEN şüpheli kayıt (doubtful_receivables.devir_run dolu; kayıt yeni yıl dosyasında ≤K tarihiyle
 * kalır). Yeni yılda ≤K "Al" ve ≤K karşılık maddesi ÜRETİLMEZ; kayıt devrin gününde (devirDate = K+1) K'deki açık tutarıyla (devir_open_minor) ve karşılığıyla (devir_provision_minor) açılır.
 * Kaydın alanları iki yükleyicide aynı (lib/bank/doubtful.mjs doubtfulRows): devirDate, devirOpenMinor, devirProvisionMinor. devirDate boşsa kayıt devirsiz kuralla (değişmez).
 */
export const devirOpenOf = record => (record?.devirDate && Number.isFinite(Number(record.devirOpenMinor)) ? Math.max(0, Math.round(Number(record.devirOpenMinor))) : null);
const takeDateOf = record => (devirOpenOf(record) === null ? record.date : record.devirDate);
/** Devrin açılış satırı (cari / taksit — kimlik `devir-<yıl>-…`) şüpheliden düşen alacak DEĞİLDİR (K'deki bakiye; ≤K tahsilatı kaydın açık tutarında). SQL ikizi doubtfulCredits. */
export const DEVIR_CREDIT_REF = /^(account|plan-entry):devir-\d{4}-/;
export const isDevirCredit = credit => DEVIR_CREDIT_REF.test(String(credit?.ref ?? credit?.key ?? ""));
// 2.5.0 tek aday düzeltme turu B1 (ders 31; dar kontrol t3c7a): aynı gün AYNI sınıftaki alacak satırları YAZIM SIRASIYLA — satırın yazım anı (at: created_at; faturada kesilme anı)
// → kaynak tablonun rowid'i (seq) → anahtar (yalnız ikisi de eşitse; belirlenimci son anahtar). Önceden anahtara (rastgele UUID) göre sıralanıyordu: Ç5-A tur 3'ten beri bağlı satırın
// payı (`linked` — kesitin aynı gün kuralı `done`) o ana kadar işlenen alacaklara bağlı olduğundan 120 / 128 dağılımı, kuyruk, gecikmiş ve sonraki işlemin kabul / reddi kimliğe
// bağlıydı. İKİ yükleyici AYNI bilgiyi taşır: SQL yükleyicisi (lib/bank/doubtful.mjs doubtfulCredits) satırın at / seq kolonlarını okur; yevmiye yükleyicisi (applyDoubtfulToJournal)
// aynı SQL'den kurulan writeOrder(ref) ile (yalnız eşitlik çıkınca, tembel). Sıra kuyruğunkiyle (lib/obligation-queue.mjs: gün → sınıf → at → giriş sırası) aynı ölçü.
const LAST = "\uffff";
const by = (a, b) => {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.order !== b.order) return a.order - b.order;
  if (a.write && b.write) {
    const x = a.write();
    const y = b.write();
    if (x.at !== y.at) return x.at < y.at ? -1 : 1;
    if (x.seq !== y.seq) return x.seq < y.seq ? -1 : 1;
  }
  return a.tie < b.tie ? -1 : a.tie > b.tie ? 1 : 0;
};
const fresh = record => {
  // 2.5.2 D4a TUR 5 (İş 2 — 2b): devirle gelen kayıt yeni yılda K'deki açık tutarıyla (devir_open_minor) başlar; alınan tutar ile açık tutarın farkı ≤K'de düşen kısımdır.
  // 2.5.8 ET-01 (S-258-13 = A): o kısmın Değersiz payı yükleyiciden gelir (devirWrittenOffMinor — lib/bank/doubtful.mjs addPastWriteOffs); bilinmiyorsa hepsi tahsilat görünür (eskisi gibi).
  const open = devirOpenOf(record);
  const remaining = open === null ? record.amountMinor : open;
  const closed = Math.max(0, record.amountMinor - remaining);
  const writtenOff = open === null ? 0 : Number(record.devirWrittenOffMinor) || 0;
  return { taken: record.amountMinor, collected: closed - writtenOff, writtenOff, released: 0, remaining, provision: 0, provisionAdded: 0, provisionReleased: 0, provisionUsed: 0, lost: 0, closedOn: "", lastCreditDate: "", collectedSameDay: 0, collectedOnCloseDay: 0 };
};

/**
 * Ayırma kuralı.
 * @param {{ records: Array<{ id, party, date, amountMinor, status, closedDate }>, provisions: Array<{ id, recordId, date, amountMinor }>,
 *           credits: Array<{ key, ref?, party, date, minor, target?, skip?, early?, openedOn? }>, linked? }} input  credits: kontrol hesabını alacaklandıran satırlar
 *           (kuruş, artı); target: Değersiz Alacak satırının kaydı ('' = hedefsiz); skip: 120'de kalır (doubtfulSkipOf); openedOn: taksit
 *           kartının açılış tarihi (kayıttan sonra açılan karttan düşmez)
 *           early: SKIP_LATER işaretli ödeme — aynı gün ondan sonra alınan kayıttan düşmez
 * @returns {{ allocations: Map<string, { records: Array<{ recordId, minor }>, provisionUsed: number, lossMinor: number, outsideMinor?: number }>,
 *             extras: Array<{ kind: 'release644' | 'release' | 'release644close', recordId, party, date, minor, key? }>,
 *             state: Map<string, object>, kept: Map<string, number> }}  kept: early kuralının tuttuğu satırın normal caride kalan kuruşu
 */
// 2.5.0 Ç5-A tur 3c (S14, S25 (a)(b)(c), S39, S168 = B; C5-ACILIS-TASARIM §19.1): `linked(credit, view)` verilirse hedefsiz alacak satırı için çağrılır (lib/bank/doubtful.mjs linkedShares —
// kuyruğun BAĞI olan satır): null → bağsız, bugünkü kural (en eski açık kayıttan); dizi [{ recordId, minor }] → faturanın kuyrukta (satırdan önceki anda) şüpheli sayılan kısmı — 128 =
// min(tutar, Σ pay) o kayıtlardan (sırayla, kalan kadar), KALAN 120 (S25 (b) fazlası dahil; pay yoksa tamamı 120). view: { open: [{ id, date, remainingMinor }] (alınmış, kapanmamış, kalanı
// > 0; tarih sırası), done: Set (bu carinin şimdiye kadar işlenen alacaklarının ref'i) } — kuyruğun kesiti ayırıcının o anki durumuyla tutarlı kurulur.
export function allocateDoubtful({ records = [], provisions = [], credits = [], linked = null, writeOrder = null } = {}) {
  const state = new Map();
  const allocations = new Map();
  const kept = new Map();
  const extras = [];
  const byParty = new Map();
  for (const record of records) {
    if (record.status === "cancelled") continue;
    if (!byParty.has(record.party)) byParty.set(record.party, { records: [], provisions: [], credits: [], refs: new Set() });
    byParty.get(record.party).records.push(record);
    state.set(record.id, fresh(record));
  }
  const recordById = new Map(records.map(record => [record.id, record]));
  // B1: alacak satırının yazım sırası { at, seq } — satırın kendi alanlarından (SQL yükleyicisi) ya da writeOrder(ref)'ten (yevmiye yükleyicisi); bilinmeyen sona. Yalnız aynı gün
  // aynı sınıfta iki alacak karşılaşınca okunur (çağrı başına bir kez).
  const writeOf = credit => {
    let known = null;
    return () => {
      if (known) return known;
      const own = credit.at !== undefined || credit.seq !== undefined ? credit : writeOrder ? writeOrder(credit.ref ?? credit.key) || {} : {};
      known = { at: own.at ? String(own.at) : LAST, seq: Number.isFinite(Number(own.seq)) && own.seq !== "" && own.seq !== null ? Number(own.seq) : Infinity };
      return known;
    };
  };
  for (const item of provisions) {
    const record = recordById.get(item.recordId);
    if (!record || !byParty.has(record.party)) continue;
    // 2b: devir kaydının ≤K karşılık satırları yeni yılda sayılmaz (K'deki karşılık devrin gününde tek açılış — aşağıda).
    if (devirOpenOf(record) !== null && item.date < record.devirDate) continue;
    byParty.get(record.party).provisions.push({ ...item, party: record.party });
  }
  for (const record of records) {
    if (record.status === "cancelled" || devirOpenOf(record) === null || !byParty.has(record.party)) continue;
    const minor = Math.max(0, Math.round(Number(record.devirProvisionMinor) || 0));
    if (minor > 0) byParty.get(record.party).provisions.push({ id: `devir:${record.id}`, recordId: record.id, date: record.devirDate, amountMinor: minor, party: record.party, devir: true });
  }
  // skip'li satır (Normal Cari Hesaba İşle, fatura peşini) ayırmaya hiç girmez: A 120 kalır. refs: carinin ayırıcıya giren alacaklarının ref'i (kesitin aynı gün kuralı — linked).
  // 2b: devrin açılış satırları da girmez (isDevirCredit).
  for (const credit of credits) {
    if (!byParty.has(credit.party) || !(credit.minor > 0) || credit.skip || isDevirCredit(credit)) continue;
    byParty.get(credit.party).credits.push(credit);
    byParty.get(credit.party).refs.add(credit.ref ?? credit.key);
  }
  for (const [party, group] of byParty) {
    const events = [
      // Aynı tarihte AÇILIŞ sırası (rowid = seq): kimlik rastgele UUID olduğundan ona göre sıralamak sırayı rastgele yapıyordu
      // (kâhin sürüm 4 tohum 4, 15.10.2026: aynı gün iki kayıt, tahsilat yanlış kayıttan düştü). seq yoksa kimlik.
      ...group.records.map(record => ({ kind: "take", date: takeDateOf(record), order: ORDER.take, tie: record.seq ?? record.id, record })),
      ...group.provisions.map(item => ({ kind: "provision", date: item.date, order: ORDER.provision, tie: item.id, item })),
      ...group.credits.map(credit => ({ kind: "credit", date: credit.date, order: credit.target ? ORDER.writeoff : ORDER.credit, tie: credit.key, credit, write: writeOf(credit) })),
      ...group.records.filter(record => record.status === "released" && record.closedDate).map(record => ({ kind: "release", date: record.closedDate, order: ORDER.release, tie: record.id, record })),
    ].sort(by);
    // Açık (alınmış, kapanmamış) kayıtlar en eskiden yeniye; aynı tarihte açılış (rowid) sırası.
    const open = [];
    const done = new Set();
    for (const event of events) {
      if (event.kind === "take") {
        open.push(event.record);
        continue;
      }
      if (event.kind === "provision") {
        const s = state.get(event.item.recordId);
        if (!s || s.closedOn) continue;
        s.provision += event.item.amountMinor;
        s.provisionAdded += event.item.amountMinor;
        // K6 eki (yargıç 2.3.0 #2, 15.10.2026; kabul §1 K6): karşılık AYRILIRKEN de karşılık ≤ kalan — karşılık tarihinden önceye düşen
        // geriye tarihli tahsilat kalanı küçültmüşse aşan kısım aynı gün B 129 / A 644 (önceden 129 kalanı aşıyor, kayıt kapanınca 129'da
        // yetim karşılık kalıyordu). Anahtar karşılık kimliği (yevmiye maddesi doubtful-644:<kayıt>:provision:<karşılık>).
        if (s.provision > s.remaining) {
          const release = s.provision - s.remaining;
          s.provision -= release;
          s.provisionReleased += release;
          extras.push({ kind: "release644", recordId: event.item.recordId, party, date: event.date, minor: release, key: `provision:${event.item.id}` });
        }
        continue;
      }
      if (event.kind === "release") {
        const s = state.get(event.record.id);
        if (!s || s.closedOn) continue;
        if (s.remaining > 0) {
          extras.push({ kind: "release", recordId: event.record.id, party, date: event.date, minor: s.remaining });
          s.released = s.remaining;
          s.remaining = 0;
        }
        // Çıkarma gününde (K3: çıkarma günün sonunda) düşen alacaklar: başlık o günün yazım sırasına göre bunların bir kısmını içerebilir
        // (lib/bank/doubtful.mjs doubtfulProblems close-amount toleransı); önceki günlere düşen geriye tarihli alacak toleransta değildir.
        s.collectedOnCloseDay = s.lastCreditDate === event.date ? s.collectedSameDay : 0;
        if (s.provision > 0) {
          extras.push({ kind: "release644close", recordId: event.record.id, party, date: event.date, minor: s.provision });
          s.provisionReleased += s.provision;
          s.provision = 0;
        }
        s.closedOn = event.date;
        const at = open.indexOf(event.record);
        if (at >= 0) open.splice(at, 1);
        continue;
      }
      // alacak satırı
      const { credit } = event;
      let left = credit.minor;
      const hit = { records: [], provisionUsed: 0, lossMinor: 0 };
      if (credit.target) {
        const s = state.get(credit.target);
        if (s && !s.closedOn && s.remaining > 0) {
          const minor = Math.min(left, s.remaining);
          s.remaining -= minor;
          s.writtenOff += minor;
          left -= minor;
          const used = Math.min(minor, s.provision);
          s.provision -= used;
          s.provisionUsed += used;
          s.lost += minor - used;
          hit.records.push({ recordId: credit.target, minor });
          hit.provisionUsed = used;
        }
        hit.lossMinor = credit.minor - hit.provisionUsed;
        // Kaydın kalanını aşan kısım (K7 sonradan bozulmuş: değersiz satırından önceye düşen geriye tarihli tahsilat kalanı küçülttü) kayıt dışı
        // kayıptır (A 120 / B 659; 120 eksiye düşer) — yazımda kapı reddeder (doubtfulProblems; yargıç 2.3.0 #3).
        hit.outsideMinor = credit.minor - hit.records.reduce((sum, item) => sum + item.minor, 0);
      } else {
        const collect = (record, cap) => {
          const s = state.get(record.id);
          if (!s || s.remaining <= 0) return;
          const minor = Math.min(left, s.remaining, cap);
          if (!(minor > 0)) return;
          s.remaining -= minor;
          s.collected += minor;
          left -= minor;
          s.collectedSameDay = s.lastCreditDate === credit.date ? s.collectedSameDay + minor : minor;
          s.lastCreditDate = credit.date;
          hit.records.push({ recordId: record.id, minor });
          if (s.provision > s.remaining) {
            const release = s.provision - s.remaining;
            s.provision -= release;
            s.provisionReleased += release;
            extras.push({ kind: "release644", recordId: record.id, party, date: credit.date, minor: release, key: credit.key });
          }
        };
        const later = credit.early ? open.filter(record => record.date === credit.date && String(record.createdAt || "") >= event.write().at) : [];
        const reach = later.length ? open.filter(record => !later.includes(record)) : open;
        // Ç5-A tur 3c: kuyruğun bağı olan satır — faturanın o anki şüpheli payı kadar, payı tutan kayıtlardan; kalan 120 (yukarıdaki not).
        const shares = linked && !credit.openedOn
          ? linked(credit, { open: reach.filter(record => (state.get(record.id)?.remaining ?? 0) > 0).map(record => ({ id: record.id, date: record.date, remainingMinor: state.get(record.id).remaining })), done, known: group.refs })
          : null;
        if (shares) {
          const live = new Map(reach.map(record => [record.id, record]));
          for (const share of shares) {
            if (left <= 0) break;
            const record = live.get(share.recordId);
            if (record) collect(record, Math.max(0, Math.round(Number(share.minor) || 0)));
          }
        } else {
          for (const record of reach) {
            if (left <= 0) break;
            // Taksit kartı şüpheli kaydından SONRA açıldıysa o kayıttan düşmez (yeni satışın parası); önce ya da aynı gün açılan kart düşer.
            if (credit.openedOn && credit.openedOn > record.date) continue;
            collect(record, Infinity);
          }
        }
        if (left > 0 && later.some(record => (state.get(record.id)?.remaining ?? 0) > 0)) kept.set(credit.key, left);
      }
      done.add(credit.ref ?? credit.key);
      if (hit.records.length || credit.target) allocations.set(credit.key, hit);
      // Kalanı sıfırlanan kayıt açık listesinden düşer (sonraki alacaklar sonraki kayda).
      for (let k = open.length - 1; k >= 0; k -= 1) if ((state.get(open[k].id)?.remaining ?? 0) <= 0) open.splice(k, 1);
    }
  }
  return { allocations, extras, state, kept };
}

/** Kaydın görünümü için toplamlar (kuruş → TL de); state yoksa alınmış ama defterde olmayan (silinmiş cari) kayıt. */
export function doubtfulView(record, state) {
  const s = state || fresh(record);
  const status = doubtfulStatusOf(record, s);
  return {
    status: record.status,
    stateKey: status,
    statusLabel: DOUBTFUL_STATUS_LABELS[status],
    amountMinor: record.amountMinor,
    amount: roundMoney(record.amountMinor / 100),
    collectedMinor: s.collected,
    writtenOffMinor: s.writtenOff,
    releasedMinor: s.released,
    remainingMinor: s.remaining,
    provisionMinor: s.provision,
    provisionAddedMinor: s.provisionAdded,
    provisionReleasedMinor: s.provisionReleased,
    provisionUsedMinor: s.provisionUsed,
    lossMinor: s.lost,
    closedOn: s.closedOn || "",
  };
}

const CONTROL_OF = { customer: "120", supplier: "320", other: "336" };
export const doubtfulControl = accountType => CONTROL_OF[accountType] || CONTROL_OF.customer;

/**
 * Yevmiyeye uygular (lib/general-ledger.mjs journal; satırlar party taşır): kontrol hesabının alacak satırları 128'e bölünür, al / karşılık /
 * 644 / çıkar maddeleri eklenir. entries YERİNDE değişir. doubtful: { records: [{ id, party, control, date, amountMinor, status, closedDate,
 * reasonLabel, note, chequeSerialNo }], provisions: [{ id, recordId, date, amountMinor, note }] }. Dönüş: state.
 */
export function applyDoubtfulToJournal(entries, doubtful) {
  const records = (doubtful?.records || []).filter(record => record.status !== "cancelled");
  if (!records.length) return new Map();
  const controlOf = new Map(records.map(record => [record.party, record.control || "120"]));
  const credits = [];
  const lineRefs = new Map();
  for (const entry of entries) {
    entry.lines.forEach((line, index) => {
      if (!line.party || line.credit <= 0 || controlOf.get(line.party) !== line.account) return;
      const key = `${entry.id}#${index}`;
      credits.push({ key, ref: entry.id, party: line.party, date: entry.date, minor: line.credit, target: entry.doubtful?.record || "", skip: entry.doubtful?.skip === true, early: entry.doubtful?.early === true, openedOn: entry.doubtful?.openedOn || "" });
      lineRefs.set(key, { entry, line });
    });
  }
  // Ç5-A tur 3c: şüpheli ↔ kuyruk kuralının geri çağrısı yükleyiciden (lib/bank/doubtful.mjs doubtfulRows → linked; ikinci yükleyici doubtfulState aynısını verir).
  // B1: aynı gün aynı sınıftaki alacakların yazım sırası yükleyiciden (lib/bank/doubtful.mjs doubtfulRows → writeOrder; SQL yükleyicisinin kolonlarıyla aynı kaynak).
  const { allocations, extras, state } = allocateDoubtful({ records, provisions: doubtful?.provisions || [], credits, linked: typeof doubtful?.linked === "function" ? doubtful.linked : null, writeOrder: typeof doubtful?.writeOrder === "function" ? doubtful.writeOrder : null });
  for (const [key, hit] of allocations) {
    const ref = lineRefs.get(key);
    if (!ref) continue;
    const { entry, line } = ref;
    const moved = hit.records.reduce((sum, item) => sum + item.minor, 0);
    const at = entry.lines.indexOf(line);
    const inserted = hit.records.map(item => ({ account: DOUBTFUL_GL.doubtful, debit: 0, credit: item.minor, party: line.party, doubtful: item.recordId }));
    line.credit -= moved;
    entry.lines.splice(at + 1, 0, ...inserted);
    if (line.credit === 0) entry.lines.splice(at, 1);
    // Değersiz Alacak satırı (K7): borç tarafı 659 → karşılıktan karşılanan kısım 129. 2.5.5 (S-MMI-5): 659'daki borç KDV payı düşülmüş zarardır; karşılık ondan büyükse fazlası (yalnız payın
    // karşılığa giren kısmı) A 644 Konusu Kalmayan Karşılıklar — eksi borç yazılmaz.
    if (entry.doubtful?.writeOff && hit.provisionUsed > 0) {
      const loss = entry.lines.find(item => item.account === DOUBTFUL_GL.loss && item.debit > 0);
      if (loss) {
        const rest = loss.debit - hit.provisionUsed;
        loss.debit = Math.max(rest, 0);
        entry.lines.splice(entry.lines.indexOf(loss), loss.debit === 0 ? 1 : 0, { account: DOUBTFUL_GL.provision, debit: hit.provisionUsed, credit: 0 });
        if (rest < 0) entry.lines.push({ account: DOUBTFUL_GL.groundless, debit: 0, credit: -rest });
      }
    }
  }
  const label = record => [record.reasonLabel || "", record.chequeSerialNo ? `Evrak No ${record.chequeSerialNo}` : "", record.note || ""].filter(Boolean).join(" · ") || "Şüpheli alacak";
  // Yazım sırası (yevmiye journalOrder, MM8): kaydın rowid'i (seq); karşılıkların sırası yükleyicinin sırası (tarih, rowid).
  const seqOf = record => (Number.isFinite(record?.seq) ? { seq: record.seq } : {});
  for (const record of records) {
    const control = record.control || "120";
    const open = devirOpenOf(record);
    if (open === null) {
      entries.push({ ...seqOf(record), id: `doubtful-take:${record.id}`, date: record.date, source: "Şüpheli Alacağa Al", text: label(record), lines: [{ account: DOUBTFUL_GL.doubtful, debit: record.amountMinor, credit: 0, party: record.party }, { account: control, debit: 0, credit: record.amountMinor, party: record.party }] });
      continue;
    }
    // 2b: devir kaydı — K'deki açık tutar devrin gününde B 128 / A kontrol hesabı (açılış sınıfı). Karşısı devrin aynı gün yazdığı cari şüpheli satırı (B kontrol / A 519 — lib/devir/apply.mjs):
    // netinde B 128 / A 519 (N-12); carinin kartı = kontrol + 128 (devirsizle aynı).
    if (open > 0) entries.push({ ...seqOf(record), id: `doubtful-take:${record.id}`, date: record.devirDate, cls: OPENING_CLASS, source: "Şüpheli Alacak Devir Açılışı", text: label(record), lines: [{ account: DOUBTFUL_GL.doubtful, debit: open, credit: 0, party: record.party }, { account: control, debit: 0, credit: open, party: record.party }] });
  }
  const recordById = new Map(records.map(record => [record.id, record]));
  for (const record of records) {
    // 2b: devir kaydının K'deki karşılığı devrin gününde B 519 / A 129 (açılış sınıfı; lib/ledger-opening.mjs parçası 'doubtful').
    if (devirOpenOf(record) === null) continue;
    const minor = Math.max(0, Math.round(Number(record.devirProvisionMinor) || 0));
    if (minor > 0) entries.push({ ...seqOf(record), id: `doubtful-provision:devir:${record.id}`, date: record.devirDate, cls: OPENING_CLASS, source: "Karşılık Devir Açılışı", text: label(record), lines: [{ account: OPENING_GL, debit: minor, credit: 0 }, { account: DOUBTFUL_GL.provision, debit: 0, credit: minor }] });
  }
  for (const [index, item] of (doubtful?.provisions || []).entries()) {
    const record = recordById.get(item.recordId);
    if (!record || !(item.amountMinor > 0)) continue;
    if (devirOpenOf(record) !== null && item.date < record.devirDate) continue;
    entries.push({ seq: Number.isFinite(item.seq) ? item.seq : index, id: `doubtful-provision:${item.id}`, date: item.date, source: "Karşılık Ayır", text: item.note || label(record), lines: [{ account: DOUBTFUL_GL.expense, debit: item.amountMinor, credit: 0 }, { account: DOUBTFUL_GL.provision, debit: 0, credit: item.amountMinor }] });
  }
  for (const extra of extras) {
    const record = recordById.get(extra.recordId);
    if (!record || !(extra.minor > 0)) continue;
    if (extra.kind === "release") {
      entries.push({ ...seqOf(record), id: `doubtful-release:${record.id}`, date: extra.date, source: "Şüpheliden Çıkar", text: label(record), lines: [{ account: record.control || "120", debit: extra.minor, credit: 0, party: record.party }, { account: DOUBTFUL_GL.doubtful, debit: 0, credit: extra.minor, party: record.party }] });
    } else {
      const suffix = extra.kind === "release644close" ? "release" : extra.key;
      entries.push({ ...seqOf(record), id: `doubtful-644:${record.id}:${suffix}`, date: extra.date, source: "Konusu Kalmayan Karşılık", text: label(record), lines: [{ account: DOUBTFUL_GL.provision, debit: extra.minor, credit: 0 }, { account: DOUBTFUL_GL.groundless, debit: 0, credit: extra.minor }] });
    }
  }
  return state;
}
