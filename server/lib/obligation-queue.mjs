// 2.5.0 Ç5-B — TEK YÜKÜMLÜLÜK KUYRUĞU (TYK; B1 "tek gecikmiş tanımı"). Saf işlev; veri tabanına dokunmaz. Tasarım: docs/erp/C5B-TYK-TASARIM.md, docs/erp/C5-ACILIS-TASARIM.md §2.10.
//
// Kurallar (yalnız kullanıcı kararlarından — iş listesi D; kaynak her maddenin yanında):
//   S1 = A ......... vadesiz kalemin vadesi belge / işlem günü; ertesi gün gecikmiş. M1f: gecikmiş ⇔ vade < bugün (vade günü gecikmiş değil), tatil kaydırması yok.
//   S2 = A ......... bağlamadan yapılan ödeme "vadesi en önce gelen" borcu kapatır: sıra vade ↑ → belge tarihi ↑ → kayıt anı ↑ → yazım sırası ↑ (ders 31).
//   S68 = A ........ bizim bağlamadan yaptığımız ödeme de aynı sırayla (iki yön).
//   karar (1) = A .. bağsız ödeme KENDİ tarihinde (o gün dahil) açık olan borçlara dağılır; aynı gün önce borç kalemleri; artanı avanstır, sonra doğan kaleme doğduğu gün;
//                    kapanmış kalem sonradan doğan kalem yüzünden yeniden açılmaz.
//   karar (2) = A .. bağ (peşin, Kapatılacak Fatura, çek / senet bağı, iade → asıl fatura, iade geri ödemesi, kart tahsilatı, Mahsup Et) hedefini HER DURUMDA kapatır; hedefi
//                    önceden kapatmış bağsız ödeme serbest kalır ve kendi tarihinde yeniden dağılır (bağlar zamandan bağımsız ÖNCE ayrılır).
//   karar (3) = A .. kilitli dönemde bağsız kapanmış kalem kilitten sonraki bağla yeniden açılmaz; bağın o kısmı bağsız gibi dağılır (kapatanlarda "kilit" notu).
//   S8 = A ......... evrakın kapattığı fatura karşılıksızla yeniden açılır, KENDİ vadesiyle (UX18 netleştirmesi aynen).
//   S11 / S18 / S19  evrak kilitli dönemde alındıysa ve karşılıksız kilitten sonra yazıldıysa (kilit = karşılıksızın YAZILDIĞI andaki kilit, bir kez): kapanış değişmez,
//                    karşılıksızın TAMAMI ayrı borç kalemi (vade = karşılıksız günü).
//   S50 = A, M1a ... kart seçilmeden alınan tahsilat taksit kartlarının taksitlerini de kapatır (tek kuyruk); K8-3: vadesi gelmemiş taksit de S2 sırasıyla.
//   M1e ............ taksit kartı alttaki kalemi TÜKETİR, kuyrukta yalnız taksitler; "Carinin Mevcut Borcu" kartı açıldığı an açık borçları S2 sırasıyla tüketir.
//   karar (5) = A .. "Bakiyeden Netleşsin": NET görünümde alış faturası / Alacak Yaz satış borcuna kendi tarihinde uygulanır (gecikmiş ≤ net borç); FATURA DURUMU ayrı
//                    görünüm — karşı yönlü iki fatura birbirini yalnız Mahsup Et ile kapatır.
//   M13, S3 ........ şüpheli kaydın kalanı açık borç kalemlerinden S2 sırasıyla şüpheli kuyruğuna alınır (gecikmişe girmez).
//
// İki görünüm, tek motor (aynı olay sırası, aynı bağ / kart / karşılıksız / kilit kuralı):
//   "net"  (G1, TYK): her cari satırı borç (+) ya da alacak (−) kalemidir; gelen kalem karşı taraftaki açık kalemleri kapatır (iki taraf birden açık değil).
//   "side" (G2, fatura durumu): classifyLine rolleri (lib/invoice-settle.mjs) — yalnız ödeme rolündeki satır aynı tarafın yükümlülüğünü kapatır.
// Yazma yolları (taksitli faturanın kendi kartının hedefi, iade → kapsayan kartın küçülmesi, açılış onarımı) lib/invoice-settle.mjs'i AYNEN kullanır (defter kuralı değişmez).
import { roundMoney } from "./money.mjs";
import { classifyLine, PAY_STATES } from "./invoice-settle.mjs";
import { chooseCover, debtIdOf, grownPart, ownSaleOf as ownSaleBy, withEditCuts } from "./cover-scope.mjs";
import { CLOSURE_KINDS, devirRowOf, hasOldNetting, translateDevir } from "./devir/history.mjs";
import { cardShareKey, doubtfulPieceOf, invoiceItemKey, invoiceShareKey, movementDayOf } from "./devir/doubtful-piece.mjs";

export { PAY_STATES };
// Kapatanlar listesinin yolu (fatura kartı "Bu Faturayı Kapatanlar").
export const CLOSER_MODES = Object.freeze({ linked: "Bağlı", auto: "Otomatik (vadesi en önce gelen)", offset: "Mahsup", locked: "Bağsız (kilitli dönemde kapanmıştı)" });

const cents = value => Math.round((Number(value) || 0) * 100);
// Borcun, kart açıldıktan sonra büyümüş açık kısmı (kuruş; S-258-113 = A): kartın payı olamaz. Borcun kart açılırkenki açığı, kartın ve sonraki kartların taksitlerine aldığı payı da taşır; karttan alınan para
// kartın payını kapatır. cards: carinin kartları (kimliği → kart).
const grownOn = (cards, card, debt) => {
  if (!(debt.amount > (card.base?.[debtIdOf(debt.key)]?.[0] ?? (card.base && !card.debt ? 0 : Infinity)))) return 0; // borcu belli kartın listesinde yalnız o borç vardır
  let left = debt.left;
  for (const other of cards.values()) if (other === card || String(other.at || "") > String(card.at || "")) for (const entry of other.consumedFrom || []) if (entry.target === debt) left += entry.take;
  for (const closure of debt.closures) if (!closure.reverse && closure.payer?.line?.planId === card.planId) left += closure.amount;
  return grownPart(card.base, debtIdOf(debt.key), debt.amount, left);
};
const RECEIVABLE = new Set(["sale", "smm"]);
const PAYABLE = new Set(["purchase"]);
const RETURNS = new Set(["sale_return", "purchase_return"]);
const STOCK_RETURNS = new Set(["return", "preturn"]);
// Birleşik tur 8 (S151 = B, S158 = A): kartın göstergesinde TAHSİLAT sayılmayan bağsız kapatıcılar — faturasız stok iadesi ve Değersiz Alacak satırı (yalnız gösterim).
const isReturnPayer = payer => Boolean(payer?.line) && ((payer.line.origin === "stock" && STOCK_RETURNS.has(payer.line.stockReason)) || payer.line.origin === "doubtful");
// Taksiti kapatanın türü (lib/devir/history.mjs CLOSURE_KINDS): iki yükümlülüğün netleşmesi (alış, Alacak Yaz) ne tahsilat ne iadedir. devirKapanis: devrin açılış ödemesinin türü yazılı parçası (withDevir).
const closureTypeOf = payer => payer?.devirKapanis || (payer?.due ? (isCreditNote(payer) ? "alacak" : "alis") : isReturnPayer(payer) ? "iade" : "tahsilat");
// Alacak Yaz (kind "credit") / Borç Yaz ("debt") satırı; devirle gelen kalemde kalemin türü (lib/devir/plan.mjs itemText "Devir: Alacak Yaz (…)"). Öbür yükümlülükler alıştır (fatura, alış kartı, faturasız alış).
export const isNoteLine = (line, kind) => line?.origin === "account" && line.kind === kind && (!DEVIR_ITEM_LINE.test(String(line.id)) || String(line.note || "").startsWith(kind === "credit" ? "Devir: Alacak Yaz (" : "Devir: Borç Yaz ("));
const isCreditNote = ({ line }) => isNoteLine(line, "credit");
const EPS = 0; // kuruşla çalışılır

/** Denetim izinden kilit geçmişi: [{ at, value }] (yazım sırasıyla). rows: audit_events (ledger.period.locked / unlocked) { at, payload }. */
export function lockHistory(rows = []) {
  const out = [];
  for (const row of rows) {
    let payload = row.payload;
    if (typeof payload === "string") {
      try {
        payload = JSON.parse(payload || "{}");
      } catch {
        payload = {};
      }
    }
    out.push({ at: String(row.at || ""), value: row.type === "ledger.period.unlocked" ? "" : String(payload?.lockedUntil || "") });
  }
  return out;
}
/** Verilen kayıt anındaki kilit günü (o andan önceki son kilit kaydı; yoksa ""). B12 (yazım anındaki kilit) — göç yerine iz okuması. Yalnız karşılıksız evrakta (S11 / S18 / S19)
 *  yazım anı esastır; bağlar (karar (3)) 2.5.1'den beri bondLockOf ile (bağın TARİHİ + GÜNCEL kilit). values: izde konmuş kilit günleri (artan, tekil); chain: KİLİT ZİNCİRİ
 *  (lockChainOf — bondLockOf okur). */
// 2.5.3 P1b (S-K32-TEYIT = A — bagLockOf): kilidin SON değişimi GERİ alma mı (bir önceki kilit günü doluydu ve yeni günden büyüktü). Kaldırma ("") ya da ileri alma değildir.
const rolledBackOf = values => {
  const last = String(values.at(-1) || "");
  const prev = String(values.at(-2) || "");
  return Boolean(last && prev && prev > last);
};
export function lockAtOf(history = []) {
  if (!history.length) return Object.assign(() => "", { active: false, values: [], chain: [] });
  return Object.assign(at => {
    const when = String(at || "");
    let value = "";
    for (const row of history) {
      if (row.at > when) break;
      value = row.value;
    }
    return value;
  }, { active: true, values: [...new Set(history.map(row => row.value).filter(Boolean))].sort(), chain: lockChainOf(history.map(row => row.value)), rolledBack: rolledBackOf(history.map(row => row.value)) });
}
/**
 * 2.5.2 KİLİT PAKETİ TUR 3 — SK-65 = A (YANITLANDI 28.11 06:13 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI (20:26 yetkisi, AYNEN: "bir süre ekran başında olmayacağım. sorularına baş mimar
 * önerilerini uygula"); öneri: "geri alınmış kilit dönemi açık sayılmıştır; sonradan konan kilit yalnız kendi gününü korur (S-T4-1-K = A'nın 'güncel kilit' ilkesi)"; örnek 31.12 → 30.06 → 10.01
 * → 408,00 / 1.117,40). KİLİT ZİNCİRİ: kilidin değişim sırasından kalan, hâlâ geçerli kilit günleri (artan). Kaldırma ("") zinciri boşaltır; yeni gün v zincirin sonundan v'ye EŞİT ya da BÜYÜK
 * günleri düşürür ve v'yi ekler — İLERİ alma (S-T4-1-K-İ = A) eski günleri korur, GERİ alma geri alınan günleri düşürür, aynı gün değişmez. Böylece geri alınmış / kaldırılmış kilidin günü
 * sonradan İLERİ konan kilitte "son kilit günü" sayılmaz. Tek kilitte ve yalnız İLERİ alınan kilitte zincir = izdeki bütün günler (tur 2 ile AYNI sonuç).
 * Not (rapor KULLANICIYA SORULMALI S-K3-2, uç durum): geri alma hedefinin ALTINDAKİ hiç geri alınmamış eski günler zincirde KALIR (ör. 31.03 → 31.12 → 30.06'da 31.03) — tur 2'nin bugünkü
 * davranışı; kararlar bu sırayı söylemiyor.
 */
export function lockChainOf(days = []) {
  const chain = [];
  for (const raw of days) {
    const day = String(raw || "");
    if (!day) {
      chain.length = 0;
      continue;
    }
    while (chain.length && chain[chain.length - 1] >= day) chain.pop();
    chain.push(day);
  }
  return chain;
}
/**
 * 2.5.1 KİLİT PAKETİ TUR 2 — S-T4-1-K = A (KULLANICI KARARIYLA ÖNERİ UYGULANDI 28.11 00:40 UTC — 27.11 20:26 yetkisi, AYNEN: "bir süre ekran başında olmayacağım. sorularına baş mimar
 * önerilerini uygula"; öneri: "bağ için tarih + güncel kilit — devir planı ≤K ayrımını tarihle yapıyor; 'Ocak tahsilatı girildikten sonra Aralık kilidi' sık durumunda bugün devirli ≠ devirsiz;
 * karşılıksız çek (S19) yazım anında kalır"). Karar (3)'ün (karar 28 = A, S-T4-1 = A) bağ için kilit sınırı: bağın YAZILDIĞI andaki kilit DEĞİL — bağın TARİHİNDEN önceki son kilit günü,
 * GÜNCEL kilitle sınırlı. Kural bağın tarihi > dönen gün ve hedef ≤ dönen gün iken uygulanır; ölçüm o günde yapılır.
 *   - kilit sonradan konmuş (bağ kilitten ÖNCE yazılmış, tarihi kilitten sonra) → kural (tarih + güncel kilit);
 *   - kilit kaldırılmış → "" (bağ önceliği, karar (2));
 *   - kilit geriye alınmış → güncel kilit (ör. 30.06): ölçüm o günde;
 *   - kilit İLERİ alınmış (bağın tarihi de artık kilitli): bağın tarihinden önceki son kilit günü (ör. 31.12) — kilitli dönemin kilit anındaki kapanışı ileri almayla değişmez (bugünkü
 *     davranış AYNEN; kararın sorusunda yoktu → rapor 'KULLANICIYA SORULMALI', öneri bu okuma; devirde K sonrası kilit devirli = devirsiz'i bozmasın diye).
 * Güncel kilit girdinin `lockNow`'undan (lib/obligation-input.mjs — ayarın kendisi; iz kaybında da), yoksa izin son değerinden. 2.5.2 KİLİT PAKETİ TUR 3 — SK-65 = A: kilit günleri izdeki
 * BÜTÜN günler DEĞİL, KİLİT ZİNCİRİ (lockChainOf; önceden izdeki bütün günler — geri alınmış 31.12, sonradan 10.01'e İLERİ konunca yeniden "son kilit günü" oluyordu: 280,00 / 1.245,40).
 * Güncel kilit zincirin sonu değilse (iz kaybı, izsiz ayar yazımı) aynı kuralla son adım sayılır — zincirin sonu her zaman güncel kilittir.
 */
export function bondLockOf(input = {}) {
  const lockAt = typeof input.lockAt === "function" ? input.lockAt : null;
  const now = input.lockNow !== undefined && input.lockNow !== null ? String(input.lockNow || "") : lockAt ? String(lockAt("\uffff") || "") : "";
  if (!now) return () => "";
  const chain = lockChainOf([...(lockAt?.chain || []), now]);
  return date => {
    const day = String(date || "");
    let best = "";
    for (const value of chain) {
      if (value >= day) break;
      best = value;
    }
    return best;
  };
}
/**
 * 2.5.3 P1b — S-K32-TEYIT = A (KULLANICI 12.12.2026 15:58 UTC, AYNEN: "hepsinde önerin"; s160: kilit 31.03 → 31.12 → 30.06'ya GERİ, bağın günü 15.05 → fatura açığı 408,00) + KB2-6 = B
 * ("GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi ve Mahsup Et yazılış kilidinde"): BAĞ (faturaya bağlı ödeme — sıra 3 — ve kart tahsilatının taksit bağı)
 * için kilit sınırı bondLockOf'un AYNISI, TEK fark: GÜNCEL kilit GERİ alınarak konmuşsa (izin son değişimi önceki günden geriye — lockAtOf rolledBack) ve bağın günü güncel kilidin içindeyse
 * (≤ güncel kilit) bağ güncel
 * kilitli dönemin İÇİNDEDİR — kilitten sonraki bağ sayılmaz ("" : karar (3) uygulanmaz, bağ önceliği). Kilit hiç geri alınmadıysa (yalnız İLERİ — S-T4-1-K-İ = A) bugünkü gibi (s160 geri
 * almasız 280,00). İade (sıra 4), Mahsup Et, POS iadesi ve karşılıksız evrak bondLockOf'la (değişmez).
 */
export function bagLockOf(input = {}) {
  const base = bondLockOf(input);
  const lockAt = typeof input.lockAt === "function" ? input.lockAt : null;
  const now = input.lockNow !== undefined && input.lockNow !== null ? String(input.lockNow || "") : lockAt ? String(lockAt("\uffff") || "") : "";
  if (!now || lockAt?.rolledBack !== true || String((lockAt.chain || []).at(-1) || "") !== now) return base;
  return date => (String(date || "") <= now ? "" : base(date));
}
/**
 * 2.5.2 KTA-2 (d81) — S-K4B3-2 = B (KULLANICI 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — "kural yalnız iade kilit VARKEN yazıldıysa uygulansın (kilitsizken yazılan iade eskisi gibi kartı
 * küçültür)"): iadenin asıl faturaya mahsubundaki (sıra 4) S-KLDK-2 = A kilit dalı YALNIZ kilit VARKEN yazılmış iadeye uygulanır. Önceden her iade kilide tabiydi ve dal yalnız GÜNCEL kilide
 * bakıyordu: kilitsizken yazılmış iade, kilit SONRADAN konunca kilit kuralına giriyordu (d81: SKF2 açık 0 / kart ödenen 0; 2.5.1'de ve kilitsiz eşinde SKF2 300 açık, kart 600 / 300 / 300).
 * YAZIM ANI ÖLÇÜSÜ TEK (kart tarafıyla — routes/invoices.mjs lockAwareOf / underLock — AYNI): satış iadesinde KİLİT TUR 4b-4'ün yazdığı işaret (payment_json.lockAwareReturn; girdi
 * `lockMark` 1 / 0 — lib/obligation-input.mjs); işaret yoksa (yalnız alış iadesi — işaretsiz satış iadesi aşağıda S-KTA2-1 = B) kilit geçmişinden (girdinin `lockAt` okuyucusu — lockAtOf) iadenin yazıldığı andaki kilit:
 * o gün dolu ve asıl fatura ≤ o gün → kilitli yazılmış. İşaretli / kilitli yazılmış iadede kural bugünkü gibi (bağın tarihi + GÜNCEL kilit zinciri — bondLockOf; kilit kalkınca düşer).
 * 2.5.2 BİRLEŞİK DÜZELTME TURU K — S-KTA2-1 = B (KULLANICI 10.12.2026 10:21 UTC, AYNEN: "önerini uygula"; BM-SORU-23 — "2.5.1'in (ve öncesinin) yazdığı, yazım anı işareti OLMAYAN
 * satış iadesi 2.5.1'deki gibi kalır — güncellemede açık fatura / Gecikmiş Borç / kart kalanı DEĞİŞMEZ … kilit kuralı (S-KLDK-2 = A) yalnız 2.5.2'nin yazdığı (işaretli) iadeye"):
 * işaretsiz SATIŞ iadesi kilit geçmişinden 'kilit varken yazıldı' diye OKUNMAZ — kural dışı (2.5.1'de bu dal yoktu). 2.5.2 her satış iadesine işareti yazdığı için (routes/invoices.mjs
 * retarget) işaretsiz satış iadesi yalnız 2.5.1 ve öncesinin kaydıdır (ya da onun Düzenle'si — işaret taşınmaz). Alış iadesi bu karara GİRMEZ (yazım anı işareti yok — BM-KTA2-R (8)):
 * işaretsiz alış iadesi kilit geçmişinden okunmaya devam eder (BİLİNEN SINIR).
 */
export function returnBondGate(note, at, lockAt) {
  const mark = note?.lockMark;
  if (mark === 1 || mark === true) return {};
  if (mark === 0 || mark === false) return { lockable: false };
  if (note?.kind === "sale_return") return { lockable: false };
  return { writeLock: String((typeof lockAt === "function" ? lockAt(String(note?.issuedAt || at || "")) : "") || "") };
}
const returnWrittenLocked = (link, target) => link.writeLock === undefined || Boolean(link.writeLock && target.date <= link.writeLock);
/**
 * 2.5.1 KİLİT PAKETİ TUR 2 — S-SUR-1 = B (KULLANICI KARARI 27.11 16:16 UTC, AYNEN: "önerilerini uygula açık sorulara" — "POS ile alınmış tahsilatın kısmi iadesi iade edilen tahsilatı azaltır,
 * tahsilatın kapattığı fatura o kadar yeniden açılır, kendi vadesiyle"). Banka › POS İşlemleri › İade'nin cari satırı (Ödeme, Kredi Kartı yolu, asıl POS satışına bağlı — lib/obligation-input.mjs
 * posRefundsOf: iade satırı → asıl tahsilat satırı) kuyrukta AYRI borç kalemi değildir: asıl tahsilatın tutarından düşülür (tahsilatın kapattığı fatura / taksit kendi vadesiyle yeniden açılır), iade
 * satırı o kadar küçülür (asıl tahsilatı aşan kısmı — olmamalı — ayrı kalem kalır). Önce ölçüldü (kilit2 rapor §3): POS İşlemleri yolu AYRI kalemdi (S-SUR-1'in A'sı), kartın kendi geri ödemesi B.
 * S-KD3-1 = a (27.11 22:43 UTC): asıl tahsilat kilitli dönemde (bondLockOf'un iade günündeki kilidi ve öncesinde), iade kilitten SONRA → AYRI kalem kalır (kilitli dönem değişmez).
 * Bakiye değişmez (iki satırın farkı aynı); hareketler (cari ekstresi, kasa / banka, defter) değişmez — yalnız tek borç sırasının girdisi. Dönüş: girdi (değişiklik yoksa AYNI nesne).
 */
export function withPosRefunds(input) {
  const pairs = input?.posRefunds;
  if (!pairs?.size) return input;
  const lines = input.lines || [];
  const byId = new Map(lines.map(line => [line.id, line]));
  const bondLock = bondLockOf(input);
  const used = new Map();
  const cut = new Map();
  for (const line of lines) {
    const originId = pairs.get(line.id);
    const origin = originId ? byId.get(originId) : null;
    if (!origin || !(cents(line.debit) > 0) || !(cents(origin.credit) > 0)) continue;
    const lock = bondLock(line.date);
    if (lock && origin.date <= lock) continue; // S-KD3-1 = a: kilitli dönemdeki tahsilatın kilitten sonraki iadesi ayrı kalem
    const take = Math.min(cents(line.debit), cents(origin.credit) - (used.get(originId) || 0));
    if (!(take > 0)) continue;
    used.set(originId, (used.get(originId) || 0) + take);
    cut.set(line.id, take);
  }
  if (!cut.size) return input;
  const next = lines.map(line => {
    if (cut.has(line.id)) return { ...line, debit: roundMoney((cents(line.debit) - cut.get(line.id)) / 100), posRefundNetted: roundMoney(cut.get(line.id) / 100) };
    if (used.has(line.id)) return { ...line, credit: roundMoney((cents(line.credit) - used.get(line.id)) / 100), posRefunded: roundMoney(used.get(line.id) / 100) };
    return line;
  });
  return { ...input, lines: next };
}

// 2.5.2 D4a TUR 3 (tasarım docs/devir/2.5.2-DEVAM/d4a3-tasarim.md §1; rapor d4a2 §15.1) — DEVİRLİ DOSYANIN TEK BORÇ SIRASI ÖN GEÇİŞİ. Devrin yazdığı satırlar (lib/devir/apply.mjs) cari
// defterinde doğru bakiyeyi verir; kuyruğun girdisi ise devirsiz dosyanın kalemlerini yeniden kurmalıdır (devirli = devirsiz):
//   (1) netleşme — Borç Toplamı / Alacak Toplamı / Devir Bakiyesi TEK net satır (K'de netleşmiş; plan `kuyrugaGirenMinor`);
//   (2) kart → net pay — devir kartı (açılış izi `devir-<yıl>-kart-`) ayrı kart: borcu kart tutarı, açılışı kart ödemesi; kartların K'deki kalan taksit parçaları (K'de ödenen en eski vadeden
//       düşülür; K'den önce kapanmış kartta 0) vade sırasıyla, net satırdan en GEÇ vadeden geriye — önce her kart kendi payı kadar (2.5.4) — tutulur (R = max(0, min(net, Σ kalan))); açılış = tutar − tutulan, net = net − R;
//   (3) BM-T2-1 = (b) — fatura kalemi (`devir-<yıl>-kalem-inv:<fatura>`) faturanın kendi kalemi gibi bağ / mahsup hedefi (anahtar `inv:<satır kimliği>`);
//   (4) BM-T4-1 — iki tarafı da ≤K belgeye yönelen K sonrası Mahsup Et ('k-de-kapandi': iki bağ değeri devir kalemi ya da '') yeniden uygulanmaz;
//   (0) 2.5.4 — şüpheliye alınmış pay kendi borcunda durur: fatura payı faturanın kaleminde (joinInvoiceShares), taksit kartının payı kartın taksitlerinde (foldCardShares).
// Devir izi olmayan girdi AYNEN (aynı nesne) döner — devirsiz dosyada kuyruk DEĞİŞMEZ. Saf; satırların kopyası (cari defteri / ekstre satırları değişmez).
const DEVIR_BASE_LINE = /^devir-(\d{4})-cari-.+-(borc-toplami|alacak-toplami|devir-bakiyesi)$/;
const DEVIR_ITEM_LINE = /^devir-\d{4}-kalem-/;
// 2.5.2 KTA-IADE (a): devir kalemlerinin FATURA DURUMU geçişindeki Kalan'ı (assemble) kuyruk sonucunun DIŞINDA tutulur — sonuca alan eklemek sıcak okuyucuların gizli sınıfını
// değiştirir (hız ölçümü: devirsiz Alacak Yaşlandırma / Açık Faturalar yavaşladı). Okuyucu: devirSideOf(sonuç) → Map(satır kimliği → { side, remaining, covered }) ya da null.
const DEVIR_SIDE = new WeakMap();
// 2.5.5: geçmişle okunan caride 31.12'ye kadar satış ↔ alış netleşmesi var mı (lib/devir/history.mjs hasOldNetting ölçer, writeHistory yazar); sonucun dışında.
const OLD_NETTING = new WeakSet();
export const nettedAt = result => OLD_NETTING.has(result);
export const devirSideOf = result => (result && DEVIR_SIDE.get(result)) || null;
// 2.5.4: devir kartlarının payının boş kısmı (keepOnCards loose) — sonraki devrin okuyucusu (lib/devir/plan-reader.mjs); sonucun dışında (aynı gerekçe).
const DEVIR_LOOSE = new WeakMap();
export const devirLooseOf = result => DEVIR_LOOSE.get(result) || null;
const DEVIR_INVOICE_ITEM = /^devir-\d{4}-kalem-inv:/;
// K'de "Borçta Kalsın" ile kapanmış kartın taksit kalanları devirde taksit başına açık kalemdir (plan sınıfı 'kart-kalani', kimlik `devir-<yıl>-kalem-plan:<kart>:<taksit | rest>`); devirsiz dosyada
// bu kalanlar kartın taksitlerinde durur (kapalı kart kuyruktan açık gibi gösterilir — S205). Ön geçiş kalemi karta geri taşır: kalem tutarsız, kartın açılışı o kadar az.
const DEVIR_CARD_ITEM = /^devir-\d{4}-kalem-plan:([^:]+):/;
// 2.5.3 P345c: devrin şüpheli açılış satırı (biçim: lib/devir/doubtful-piece.mjs — eksiz 2.5.2 satırı ya da parça).
const DEVIR_DOUBTFUL_LINE = /^devir-\d{4}-supheli-/;
// 2.5.4 D1 — S-MSUX-1 = A (S-KD3-3 = a: devirli = devirsiz): devir, şüpheliye alınmış faturayı iki satıra ayırır — kalem (şüpheli olmayan kalan; tamamı şüpheliyse 0,00 TL) ve şüpheli pay
// (ek `i.<fatura>`). Kuyruğa devirsizdeki gibi TEK fatura girer: pay kalemin borcuna eklenir, pay satırının borcu 0 olur; açık tutar, şüpheli pay ve bağlı tahsilat faturanın kendisinde hesaplanır.
// Kalem sıradaki yerini (gün, kayıt anı, yazım sırası; eşit vadede öncelik — devirLead) İLK PAYINDAN alır: şüpheli kuyruğu payları o sırayla tutar; kalemin kendi yeri kalsa aynı vadeli taksit
// faturanın önüne geçer, pay taksite düşer. Kalemi olmayan pay (faturası bilinmeyen) kendi başına kalır. lines: withDevir'in KOPYA satırları (yerinde değişir); defter / ekstre satırları değişmez.
const isInvoiceShare = line => cents(line.debit) > 0 && invoiceShareKey(line.id) !== "";
function joinInvoiceShares(lines) {
  const shares = lines.filter(isInvoiceShare);
  if (!shares.length) return lines;
  const itemOf = new Map(lines.filter(line => invoiceItemKey(line.id)).map(line => [invoiceItemKey(line.id), line]));
  const firstShare = new Map();
  for (const share of shares) {
    const item = itemOf.get(invoiceShareKey(share.id));
    if (!item) continue;
    if (!firstShare.has(item)) {
      firstShare.set(item, share);
      Object.assign(item, { at: share.at, devirLead: 1 });
    }
    if (share.date < item.date) item.date = share.date;
    item.debit = roundMoney((cents(item.debit) + cents(share.debit)) / 100);
    share.debit = 0;
  }
  const itemBefore = new Map([...firstShare].map(([item, share]) => [share, item]));
  return lines.filter(line => !firstShare.has(line)).flatMap(line => (itemBefore.has(line) ? [itemBefore.get(line), line] : [line]));
}
/**
 * Devir kartının açık taksit parçaları (kuruş), taksit sırasıyla: kartın kendi tahsilatı (paid) en eski VADEDEN düşülür; taksitlere bölünmemiş kısım kartın gününde tek parça (taksit kimliği '').
 * schedule: [{ id, seq, dueDate, amount }]. Yeni yılın ön geçişi (withDevir) ve devir planı (lib/devir/plan-reader.mjs) AYNI işlevi kullanır.
 */
export function openCardPieces({ planId, date, at = "", total, paid }, schedule = []) {
  const own = [];
  let room = total;
  const add = (itemId, vade, amount) => {
    room -= amount;
    if (amount > 0) own.push({ planId, itemId, vade, date, at: String(at || ""), sub: own.length, amount });
  };
  for (const row of [...schedule].sort((a, b) => (a.dueDate === b.dueDate ? (a.seq || 0) - (b.seq || 0) : a.dueDate < b.dueDate ? -1 : 1))) add(row.id || "", row.dueDate || date, Math.max(0, Math.min(cents(row.amount), room)));
  if (room > 0) add("", date, room);
  let closed = Math.min(total, paid);
  for (const piece of [...own].sort((a, b) => (a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1) : a.sub - b.sub))) {
    const cut = Math.min(piece.amount, closed);
    closed -= cut;
    piece.amount -= cut;
  }
  return own.filter(piece => piece.amount > 0);
}
const pieceOrder = (a, b) => (a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1) : a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.at !== b.at ? (a.at < b.at ? -1 : 1) : a.planId !== b.planId ? (a.planId < b.planId ? -1 : 1) : a.sub - b.sub);
/**
 * Devrin net satırının (kuruş) kartlarda TUTULAN kısmı — ödeme en eski vadeleri kapattığından kalan en geç vadelerdedir: parçalar en geç vadeden geriye, önce her kart EN ÇOK payı (limits: kart → kuruş)
 * kadar; paylar yetmezse artan net aynı sırayla. Parçaya kept yazılır. Dönüş: kept (kart → tutulan), loose (kart → payının boş kalan kısmı).
 */
export function keepOnCards(pieces, net, limits) {
  const kept = new Map();
  const loose = new Map(limits);
  for (const piece of pieces) piece.kept = 0;
  let keep = Math.max(0, Math.min(net, pieces.reduce((sum, piece) => sum + piece.amount, 0)));
  const hold = (piece, limit) => {
    const take = Math.min(piece.amount - piece.kept, keep, limit);
    if (!(take > 0)) return;
    keep -= take;
    piece.kept += take;
    loose.set(piece.planId, (loose.get(piece.planId) || 0) - take);
    kept.set(piece.planId, (kept.get(piece.planId) || 0) + take);
  };
  const latestFirst = [...pieces].sort(pieceOrder).reverse();
  for (const piece of latestFirst) hold(piece, loose.get(piece.planId) || 0);
  for (const piece of latestFirst) hold(piece, keep);
  return { kept, loose };
}
/**
 * 2.5.4 (BM-254-IK-KOK; S-KD3-3 = a: devirli = devirsiz): taksit kartının şüpheliye alınmış payı da öyle. Devir onu kartın payından ayırıp kendi satırına yazar (`t.<kalem>`); kuyruğa kartın KENDİ
 * taksitlerinde girer: satırın borcu 0 olur, kartın açılışı o kadar azalır (withDevir). Kapama sırası, şüpheli dağılımı (128 / 120), gecikmiş ve sonraki devir taksitin GÜNCEL tutarı ve vadesinden
 * hesaplanır. Yeri: önce kendi taksiti; artanı aynı kartın net satırda tutulmayan boş yeri, EN YENİDEN geriye (K'de bağsız parayla kapanmış yer en eskidir); taksiti silinmişse kart TAHMİN EDİLMEZ:
 * boş yer tek karttaysa orası, taksiti silinmiş payların toplamı kartların boş yerinin tamamıysa hepsi (BM-254-UC-DUZELTME (2)). Tamamı yerleşmeyen pay (kart küçültülmüş) ve kendisine mahsup yazılmış
 * pay carinin kalemi kalır.
 * Dönüş: kart → geri konan pay (kuruş). card.devirPlaces (taksit kimliği, bölünmemiş kalanda "" → payın satırı): eşit vadede taksitin sırası (s2).
 */
function foldCardShares({ lines, cardLines, pieces, schedules, offsets = [], dueDates = new Map() }) {
  const folded = new Map();
  let shares = lines.filter(line => cents(line.debit) > 0 && cardShareKey(line.id) !== "");
  if (shares.length && offsets.length) {
    const linked = new Set(offsets.flatMap(offset => [offset.invoiceId, offset.counterId]));
    shares = shares.filter(line => !linked.has(line.id));
  }
  if (!shares.length) return folded;
  const parts = shares.map(line => ({ line, item: cardShareKey(line.id), vade: dueDates.get(line.id) || line.date, left: cents(line.debit), rows: [] }));
  const sorted = [...pieces].sort(pieceOrder);
  const free = new Map(sorted.map(piece => [piece, piece.amount - (piece.kept || 0)]));
  const lay = (part, piece) => {
    const minor = Math.min(part.left, free.get(piece));
    if (!(minor > 0)) return;
    part.left -= minor;
    free.set(piece, free.get(piece) - minor);
    part.rows.push({ piece, minor });
  };
  for (const part of parts) for (const piece of sorted) if ((piece.itemId || piece.planId) === part.item) lay(part, piece);
  const cardOfItem = new Map();
  for (const card of cardLines) {
    cardOfItem.set(card.planId, card.planId);
    for (const row of schedules?.get(card.planId) || []) if (row.id) cardOfItem.set(String(row.id), card.planId);
  }
  const text = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  const newestFirst = [...sorted].reverse();
  const cardOf = part => cardOfItem.get(part.item) || part.line.sourceId || "";
  const rest = parts.filter(part => part.left > 0).sort((x, y) => text(y.vade, x.vade) || text(y.line.id, x.line.id));
  for (const part of rest) for (const piece of newestFirst) if (piece.planId === cardOf(part)) lay(part, piece);
  // Taksiti silinmiş paylar. Boş yer = payların toplamı ise her kartın boş yeri yalnız kendi payıdır (bağsız parayla kapanmış yer yok): hangi payın hangi karta yazıldığı hiçbir kalanı değiştirmez.
  const lost = rest.filter(part => !cardOf(part));
  const roomy = sorted.filter(piece => free.get(piece) > 0);
  const room = roomy.reduce((sum, piece) => sum + free.get(piece), 0);
  const oneCard = new Set(roomy.map(piece => piece.planId)).size === 1;
  if (oneCard || room === lost.reduce((sum, part) => sum + part.left, 0)) for (const part of lost) for (const piece of newestFirst) lay(part, piece);
  const cardById = new Map(cardLines.map(card => [card.planId, card]));
  for (const { line, left, rows } of parts) {
    if (left > 0) continue;
    line.debit = 0;
    for (const { piece, minor } of rows) {
      folded.set(piece.planId, (folded.get(piece.planId) || 0) + minor);
      const places = (cardById.get(piece.planId).devirPlaces ||= new Map());
      if (!places.has(piece.itemId)) places.set(piece.itemId, line.id);
    }
  }
  return folded;
}
// Kalemin açıklaması kendi belge günüyle biter: "Devir: <belge no / tür> (gg.aa.yyyy)" (lib/devir/plan.mjs itemText).
const DEVIR_ITEM_DAY = /\((\d{2})\.(\d{2})\.(\d{4})\)$/;
/**
 * 2.5.4 (BM-254-DK-UC-ONAY; S-KD3-3 = a: devirli = devirsiz): devirle gelen satırın KENDİ belge günü (line.devirDay) — eşit vadede sıranın ilk ölçüsü (s2). Satırın tarihi devrin günüdür; onunla dizilse
 * geçen yılın faturası, devirden sonra vadesi aynı güne getirilen kartın arkasına düşer ya da şüpheli payı yüzünden daha eski kartın önüne geçer.
 * Kalemde gün açıklamadadır; faturasız şüpheli payda hareket günü (doubtful-piece.mjs; yazılı değilse Vade Tarihi'dir); taksite geri konan payda kartın günü. Günü bilinmeyen pay (2.5.3'ün fatura / kart payı,
 * taksiti silinmiş pay) aynı vadede kendinden önce yazılmış payın gününü alır, o da yoksa vadesinde ilktir: devir payları devirsizin sırasıyla yazar, şüpheli kuyruğu önce onları tutar.
 * lines: payları kalemlerine konmuş KOPYA satırlar (yerinde değişir). dueDates: satırların Vade Tarihi (defter satırının kendisinde yoktur; kuyruk da buradan okur).
 * 2.5.5 (S-254-DK5 = A): taksite konamayan payın (devirden önce kapatılmış, sonradan küçültülmüş kart) günü şüpheli kayıtlar için KARTININ günüdür (holdDays) — boş gün 'her kayıttan eski' sayılıyor,
 * ilk kayıt yanlış borcu tutuyordu. Sırayı veren devirDay boş kalır.
 * Dönüş: sure — carinin günleri KESİN mi: borcu olan her satırın kendi günü, kart payının kartı yazılı ve carinin kartları arasında (bu sürümün devri). 2.5.3 ve öncesinin payı faturasını / kartını yazmaz:
 * hangi kaydın hangi borcu tuttuğu bilinmez. holdDays: satır → günü (yalnız devirDay'den ayrılanlar).
 */
function markOwnDays(lines, cardLines, dueDates = new Map()) {
  const cardDay = new Map(cardLines.flatMap(card => [...(card.devirPlaces?.values() || [])].map(lineId => [lineId, card.date])));
  const planDay = new Map(cardLines.map(card => [card.planId, card.date]));
  const lastShareDay = new Map();
  const holdDays = new Map();
  let sure = true;
  for (const line of lines) {
    const id = String(line.id);
    const share = DEVIR_DOUBTFUL_LINE.test(id);
    if (!share && !DEVIR_ITEM_LINE.test(id)) continue;
    const vade = dueDates.get(line.id) || line.date;
    let own = "";
    if (share) {
      own = (doubtfulPieceOf(id)?.tag === "f" ? movementDayOf(line.note) || vade : cardDay.get(id)) || "";
      line.devirDay = own || lastShareDay.get(vade) || "";
    } else {
      const [, day, month, year] = DEVIR_ITEM_DAY.exec(String(line.note || "")) || [];
      if (year) line.devirDay = own = `${year}-${month}-${day}`;
    }
    if (share || line.devirLead) lastShareDay.set(vade, line.devirDay || "");
    // Kart payında ölçüt kartının yazılı olmasıdır: taksitine konduğu için günü bulunan 2.5.3 payı da kesin değildir; kartı küçüldüğü için konamayan pay kesindir.
    if (cardShareKey(id) !== "") {
      if (!line.sourceId || (!own && !planDay.has(line.sourceId))) sure = false;
      else if (!own) holdDays.set(line, planDay.get(line.sourceId));
    } else if (!own && cents(line.debit) > 0) sure = false;
  }
  return { sure, holdDays };
}
/** Devrin tek açılış ödemesi → taksit ve tür başına satırlar (yalnız bellekte; toplamı açılışa eşit). closed: taksit → [kuruş × 5] (CLOSURE_KINDS). Silinmiş taksitin kapanışı ve artan bağsızdır.
 *  "rest": taksitlere bölünmemiş kalan — Mevcut Borç kartında o borç kartın dışında, carinin borcunda durur ("eksik"); hiçbir göstergede sayılmaz. */
function openingParts(opening, closed, itemIds) {
  let left = cents(opening.credit);
  const parts = [];
  for (const [itemId, kinds] of closed) {
    for (const [index, minor] of kinds.entries()) {
      const take = Math.min(minor, left);
      if (!(take > 0) || !(itemIds.has(itemId) || itemId === "rest")) continue;
      left -= take;
      parts.push({ ...opening, id: `${opening.id}:${parts.length + 1}`, itemId, credit: roundMoney(take / 100), devirKapanis: CLOSURE_KINDS[index] });
    }
  }
  return [{ ...opening, credit: roundMoney(left / 100) }, ...parts];
}
export function withDevir(input) {
  const lines = input?.lines || [];
  if (!lines.some(line => line.devirCard || line.devirOpening || String(line.id || "").startsWith("devir-"))) return input;
  const next = joinInvoiceShares(lines.map(line => ({ ...line })));
  // (1) Netleşme.
  const base = next.filter(line => DEVIR_BASE_LINE.test(String(line.id)));
  let net = base.reduce((sum, line) => sum + cents(line.debit) - cents(line.credit), 0);
  // (2) Kart → net pay: devir kartlarının K'de açık taksit parçaları.
  const cardLines = next.filter(line => line.origin === "plan" && line.kind === "plan" && line.devirCard);
  const openings = new Map(next.filter(line => line.devirOpening).map(line => [line.planId, line]));
  // 2.5.5: devir her taksitin K'deki kapanışını türüyle yazdıysa (lib/devir/history.mjs) kartın açık parçaları kendi kapanışlarıyla kurulur — en eski vadeden değil.
  const closedIn = planId => (input.devirClosures?.get(planId)?.size ? input.devirClosures.get(planId) : null);
  const pieces = cardLines.flatMap(card => {
    const total = cents(card.devirTotal);
    const closed = card.devirClosed ? null : closedIn(card.planId);
    const own = openCardPieces({ planId: card.planId, date: card.date, at: card.at, total, paid: card.devirClosed ? total : closed ? 0 : cents(card.devirPaid) }, input.schedules?.get(card.planId));
    if (!closed) return own;
    for (const piece of own) piece.amount = Math.max(0, piece.amount - (closed.get(piece.itemId || "rest") || []).reduce((sum, minor) => sum + minor, 0));
    return own.filter(piece => piece.amount > 0);
  });
  let devirLoose = null;
  if (cardLines.length) {
    const retained = new Map();
    const closedCards = new Set(cardLines.filter(card => card.devirClosed).map(card => card.planId));
    for (const item of next) {
      const owner = DEVIR_CARD_ITEM.exec(String(item.id))?.[1];
      if (!owner || !closedCards.has(owner) || !(cents(item.debit) > 0)) continue;
      retained.set(owner, (retained.get(owner) || 0) + cents(item.debit));
      item.debit = 0;
      item.credit = 0;
    }
    // 2.5.4 (BM-254-IKI-KART; S-KD3-3 = a): net tek satırdır, ödemenin hangi karta gittiğini söylemez — kartın devirde yazılmış payı (devirShare; lib/devir/plan.mjs cardLimits) onu sınırlar. 2.5.3 ve
    // öncesinin devrinde alanda kartın kendi kalanı yazılıdır: pay bağlamaz, dağılım o sürümdeki gibidir.
    const total = map => [...map.values()].reduce((sum, minor) => sum + minor, 0);
    const fold = () => foldCardShares({ lines: next, cardLines, pieces, schedules: input.schedules, offsets: input.offsets, dueDates: input.dueDates });
    // 2.5.4 (BM-254-KART-PAYI): kartını taşıyan şüpheli paylar (bu sürümün devri) netle TEK HAVUZDUR — kartın sınırı da payıyla birliktedir (cardLimits havuzu devirde doğrular): taksitler sonradan
    // yeniden dağıtılsa da kartların kalanı devirsizle aynı kurala göre bulunur. 2.5.3'ün payı kartını söylemez: önce net tutulur, pay kalan yere konur (kart tahmin edilmez).
    const shareLines = next.filter(line => cents(line.debit) > 0 && cardShareKey(line.id) !== "");
    const pooled = shareLines.length > 0 && shareLines.every(line => line.sourceId);
    const own = pooled ? fold() : new Map();
    const { kept, loose } = keepOnCards(pieces, Math.max(0, net) + total(own), new Map(cardLines.map(card => [card.planId, cents(card.devirShare) + (own.get(card.planId) || 0)])));
    for (const [planId, minor] of kept) retained.set(planId, (retained.get(planId) || 0) + minor);
    devirLoose = loose;
    const folded = pooled ? new Map() : fold();
    net -= total(kept) - total(own);
    for (const card of cardLines) {
      const total = cents(card.devirTotal);
      // Mevcut Borç kartı da devirde ayrı karttır: kapsadığı borç K'de tükenmiş (kalanı net satırda), kuyrukta tüketeceği ≤K borcu yoktur.
      Object.assign(card, { debit: roundMoney(total / 100), credit: 0, covers: false, coverTotal: 0, coverGross: 0, coverSource: "", coverSale: "" });
      const opening = openings.get(card.planId);
      if (opening) opening.credit = roundMoney((total - (retained.get(card.planId) || 0) - (folded.get(card.planId) || 0)) / 100);
      if (opening && closedIn(card.planId)) next.splice(next.indexOf(opening), 1, ...openingParts(opening, closedIn(card.planId), new Set((input.schedules?.get(card.planId) || []).map(row => row.id))));
    }
  }
  // 2.5.4 (S-254-IKI-SUPHELI = A): şüpheli kayıt devreden kalemi KENDİ belge günüyle arar (holdDoubtful) — yalnız carinin bütün günleri kesinse. Biri bile kesin değilse (2.5.3 ya da öncesinin payı) dağılım
  // 2.5.3'teki gibidir: pay kaydın gününde, kalem devrin gününde doğmuş. O sürümün devrettiği dosyada doğru sayı ve kilitli ay değişmez; Devri Yenile günleri yazar.
  // BİLİNEN SINIR: Mevcut Borç kartının günü Kayıt Tarihi'dir; kapsadığı borç ondan yeniyse kart o borcun gününde doğar (coverForcing), yeni yıl dosyasında bu gün yazılı değildir.
  const { sure, holdDays } = markOwnDays(next, cardLines, input.dueDates);
  if (sure) for (const line of next) if (line.devirDay !== undefined) line.devirHoldDay = holdDays.get(line) ?? line.devirDay;
  base.forEach((line, index) => {
    const amount = index === 0 ? net : 0;
    line.debit = amount > 0 ? roundMoney(amount / 100) : 0;
    line.credit = amount < 0 ? roundMoney(-amount / 100) : 0;
    // Net ALACAK: devrin net satırına yalnız alacak tarafındaki YÜKÜMLÜLÜK OLMAYAN kalemler girer (avans, fazla ödeme, açık iade — plan accountRows; yükümlülükler ayrı açık kalem) →
    // kuyrukta ödemedir (devirsiz dosyada K'de netleşmemiş avans; takvime / gecikmişe yükümlülük olarak girmez, sonra doğan borcu doğduğu gün kapatır — karar (1)).
    if (amount < 0) line.kind = "in";
  });
  // (3) BM-T2-1 = (b): fatura sınıfı devir kalemi bağ / mahsup hedefi.
  for (const line of next) if (DEVIR_INVOICE_ITEM.test(String(line.id))) line.devirKey = `inv:${line.id}`;
  // (4) BM-T4-1: iki tarafı da ≤K belgeye yönelen mahsup yeniden uygulanmaz.
  const oldSide = id => !id || DEVIR_ITEM_LINE.test(String(id));
  const offsets = (input.offsets || []).filter(offset => !(oldSide(offset.invoiceId) && oldSide(offset.counterId)));
  return { ...input, lines: next, offsets, ...(devirLoose ? { devirLoose } : {}) };
}

// S2 anahtarı: vade ↑ → belge tarihi ↑ → kayıt anı ↑ → yazım sırası ↑ → alt sıra (taksit no).
// 2.5.4 (S-KD3-3 = a: devirli = devirsiz): devirle gelen kalemin belge tarihi satırın tarihi değil KENDİ günüdür (item.day; markOwnDays) — devirden sonra vadesi değişen kart ya da fatura da devirsizdeki yerindedir.
// Aynı vadede AYNI günlü belgelerde: önce devrin şüpheliye alınmış payı (item.lead; S-BRLD-2 = A: şüphelinin tuttuğu kalem, tutmadığından önce gelir), aralarında payların SATIRININ yeri (devir onları devirsizin
// sırasıyla yazar): faturada kalemin kendi yeri, taksitte item.place. İki KART arasında ikisi de aranmaz: kart devirde kendi yerini korur (cardOrder). Devirsiz dosyada gün, öne alma ve yer yok — sıra DEĞİŞMEZ.
const byPlace = (a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.at !== b.at ? (a.at < b.at ? -1 : 1) : a.rank - b.rank);
const byVade = (a, b) => (a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1) : 0);
const byDay = (a, b) => ((a.day ?? a.date) !== (b.day ?? b.date) ? ((a.day ?? a.date) < (b.day ?? b.date) ? -1 : 1) : 0);
const s2 = (a, b) => byVade(a, b) || byDay(a, b) || (b.lead || 0) - (a.lead || 0) || byPlace(a.place || a, b.place || b) || byPlace(a, b) || a.sub - b.sub;
/**
 * 2.5.4 (BM-254-UC-DUZELTME (1); S-KD3-3 = a): AYNI GÜN açılmış iki kartın taksiti aynı vadeye gelince sıra kartların kendi sırasıdır, şüpheli payı olan öne GEÇMEZ. Önce gelen taksit kendinden sonrakinin
 * payının yerini de taşır (daha önce ise): kart olmayan aynı günlü kalemlere karşı "şüpheli pay önce" kuralı kartların kendi sırasıyla çelişmez.
 */
function cardOrder(installments) {
  let next = null;
  for (const inst of [...installments].sort((a, b) => byVade(a, b) || byPlace(a, b) || a.sub - b.sub).reverse()) {
    if (next?.lead && next.vade === inst.vade && next.date === inst.date && !(inst.lead && byPlace(inst.place, next.place) < 0)) Object.assign(inst, { lead: next.lead, place: next.place });
    next = inst;
  }
}
// Olay anahtarı: tarih → gün sınıfı (0 borç / yükümlülük, 2 ödeme / alacak ve Mevcut Borç kartı açılışı) → kayıt anı → yazım sırası → alt sıra.
const eventOrder = (a, b) =>
  a.date !== b.date ? (a.date < b.date ? -1 : 1)
  : a.cls !== b.cls ? a.cls - b.cls
  : a.at !== b.at ? (a.at < b.at ? -1 : 1)
  : a.rank !== b.rank ? a.rank - b.rank
  : a.sub - b.sub;

/**
 * Takvim / zil / Vade Takip kaleminin günü ve durumu (S67, S69 = A; BAŞ MİMAR Y3-1, Y3-2; K6.3).
 * vade geçmişse (vade < bugün): durum "overdue", gün sayısı min(söz, vade)'den; değilse K6.3 aynen (tarih = söz varsa söz, gün sayısı ondan).
 */
export function calendarState({ vade, promise = "", day }) {
  const gap = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
  const date = promise || vade;
  if (vade < day) {
    const from = promise && promise < vade ? promise : vade;
    return { date, days: gap(day, from), state: "overdue" };
  }
  const days = gap(day, date);
  return { date, days, state: days === 0 ? "today" : days < 0 ? "overdue" : "upcoming" };
}

// S-258-118 = A: fatura durumunda taksit indirimi kendi taksitlerini kapatır ki müşterinin parası oraya değil sonraki faturaya gitsin. Ama indirim ödeme değildir (S-258-14 = A): sıra bitince o
// kapanış kaldırılır, faturanın Ödenen'i ve Kapatanlar'ı değişmez, pay kendi alanında durur (noted).
function liftDiscounts(side, { discounts }) {
  for (const item of discounts ? side.items : []) {
    const own = item.closures.filter(row => !row.reverse && discounts.has(String(row.payer?.line?.id)));
    if (!own.length) continue;
    item.closures = item.closures.filter(row => !own.includes(row));
    item.left += own.reduce((sum, row) => sum + row.amount, 0);
  }
  return side;
}

/**
 * @param {object} input settleLedger girdisi + { schedules: Map<kartId, [{ id, seq, dueDate, amount }]>, dueDates: Map<satırId, gün>, promises: Map<satırId, gün>,
 *   doubtfulRecords: [{ date, remainingMinor }], lockAt: (an) → gün }
 * @returns {{ invoices, entries, items, installments, doubtful, overdue: (day) => object, cards }}
 */
export function buildObligations(given) {
  // 2.5.0 İzleyen tur 2 (S241 = A; §20.1): Düzenle azalışları faturaya gelen iade gibi (lib/cover-scope.mjs withEditCuts); yapay belgeler sonuçtan silinir.
  // 2.5.1 S-SUR-1 = B: POS İşlemleri iadesi asıl tahsilattan düşer (withPosRefunds).
  // 2.5.2 D4a TUR 3: devirli dosyanın ön geçişi (withDevir; devir izi yoksa girdi aynen).
  const input = withDevir(withPosRefunds(withEditCuts(given)));
  const pieces = implicitRefunds(input);
  const { side: shown, net } = bothQueues(input, pieces);
  const side = liftDiscounts(shown, input);
  const result = assemble(input, side, net);
  if (input.editCutIds) for (const id of input.editCutIds) result.invoices.delete(id);
  // 2.5.2 KİLİT TUR 4b-3 — BM 1 (S-K4B2-4 = A): Mahsup Et'in NET görünümde her kaleme yazdığı pay (mahsup kimliği → kalem anahtarı → kuruş). Devir planı okuyucusu (lib/devir/plan-reader.mjs
  // offsetReservations) ≤K belgeye ayıracağı payı belgenin KENDİ kapanışından okur — tek taraflı kilitli mahsupta iki taraf farklı tutar alır (kilitli taraf yalnız K anındaki açığını; NET
  // görünümde netleşme dahil). Yalnız okuyucu için: sayılmayan (enumerable değil) alan — kuyruğun üst düzey alan listesi DEĞİŞMEZ (supheli-kuyruk-defter-250 alan bekçisi).
  // Hız (ders 47 / 53): pay haritası YALNIZ okunduğunda (devir planı) bir kez kurulur — Açık Faturalar / cari kartı gibi okumalar her carinin kuyruğunda bu taramayı ödemez.
  // 2.5.4 D1b (S-DKKS413-1 = A): aynı okuyucu için iadenin asıl faturasından kapattığı pay (iade faturası kimliği → kalem anahtarı → kuruş); aynı düzen (sayılmaz, okununca kurulur).
  let shares = null;
  let returns = null;
  Object.defineProperty(result, "offsetShares", { get: () => (shares ||= closureShares(net, offsetIdOf)), enumerable: false, configurable: true });
  Object.defineProperty(result, "returnShares", { get: () => (returns ||= closureShares(net, returnIdOf)), enumerable: false, configurable: true });
  // 2.5.4 D1 tur 2: aynı okuyucu için bir kalemi kapatanlar (NET geçiş, kuyruğun işlediği sırayla; ters kayıt değil). born: kapatan paranın KENDİ günü (avansta kapanış gününden, date, öncedir).
  // 2.5.8 (S-258-111): reverse — alacak tarafındaki kalemin (alış belgesi) karşılandığı kalemler; Borç Yaz "alacak", satış / taksit "alis" türünde (karşı yönün belgesi).
  const closuresOf = (key, reverse = false) => (net.itemByKey.get(key)?.closures || []).filter(closure => Boolean(closure.reverse) === reverse).map(({ payer, amount, mode, date }) => ({ lineId: payer?.lineId || "", kind: payer?.kind || "", born: payer?.born || "", date: date || "", mode, minor: amount, type: reverse && isNoteLine(payer?.line, "debt") ? "alacak" : closureTypeOf(payer) }));
  Object.defineProperty(result, "closuresOf", { value: closuresOf, enumerable: false, configurable: true });
  // 2.5.5: bir ödeme satırının NET geçişte kapattığı kalemler (lib/expense-payment.mjs): [{ kind, born, minor }]; kind "payment" = cariden alınmış para.
  const spentOn = lineId => (net.itemByKey.get(`line:${lineId}`)?.closures || []).map(({ payer, amount }) => ({ kind: payer?.kind || "", born: payer?.born || "", minor: amount }));
  Object.defineProperty(result, "spentOn", { value: spentOn, enumerable: false, configurable: true });
  if (input.devirLoose) DEVIR_LOOSE.set(result, input.devirLoose);
  if (hasOldNetting(input, net)) OLD_NETTING.add(result);
  // 2.5.5: devrin geçmişiyle hesaplanan caride sonuç, okuyucuların bildiği devir kimlikleriyle.
  return translateDevir(result, input, net);
}

const offsetIdOf = ({ mode, payer }) => (mode === "offset" && String(payer?.key || "").startsWith("offset:") ? payer.key.slice(7) : "");
const returnIdOf = ({ mode, payer }) => (mode === "linked" && payer?.kind === "note" && payer.line?.origin === "invoice" ? payer.line.sourceId : "");
// Kapatan belgenin payları (NET geçiş): belge kimliği (idOf; '' = sayılmaz) → Map(kalem anahtarı → kuruş). Yalnız kalemin kendi kapanışları (ters kayıt değil).
function closureShares(state, idOf) {
  const out = new Map();
  for (const item of state.items) {
    for (const closure of item.closures) {
      const id = closure.reverse ? "" : idOf(closure);
      if (!id) continue;
      if (!out.has(id)) out.set(id, new Map());
      const map = out.get(id);
      map.set(item.key, (map.get(item.key) || 0) + closure.amount);
    }
  }
  return out;
}

// 2.4.6 K-b + KS8.1 (BAŞ MİMAR; lib/invoice-settle.mjs passes ile aynı iki aşama, fatura durumu kuralıyla ölçülür, iki görünüm de aynı parçaları kullanır): iadeye bağlanmamış para
// (cari kartı Tahsilat / Ödeme, çek / senet) (a) karşı tarafın AÇIK iadesini kendi tarafının yükümlülükleriyle TEK sırada kapatır; (b) yükümlülüklerden ARTANI, bir borcu kapatmış
// iadenin (en eski önce; üst sınır iadenin geri ödeme dışında kapattığı, taksitli faturaya mahsup hariç) geri ödemesidir. İkisi de açık bağ gibi iadenin geri ödemesi sayılır.
// Dönüş: ödeme satırı kimliği → [{ noteKey, amount (kuruş) }].
function implicitRefunds(input) {
  const out = new Map();
  const give = (lineId, noteKey, amount) => {
    if (!(amount > 0)) return;
    if (!out.has(lineId)) out.set(lineId, []);
    out.get(lineId).push({ noteKey, amount });
  };
  // 2.5.0 UD turu 3 (kâhin cari rastgele s1-28 / s1-4 / s1-6 / s1-7 / s1-12; v2.4.9 ve kâhin): ölçüm geçişleri para ↔ para eşleşmesi OLMADAN (pairMoney: false). Tur 2b-2'nin
  // S98 fatura durumu kuralı (queueOnce againstOf: karşı tarafın netleşmemiş bağsız parası gelen bağsız paranın karşısında kalemdir) bu geçişlerde de çalışıyordu: müşteriye Ödeme
  // müşterinin tahsilatıyla (avans ↔ avans) kapanıyor, `left` küçülüyor → KS8.1 (b)'nin "yükümlülüklerden ARTANI" eksik ölçülüyor, iadenin geri ödemesi eksik, artanı 'Tahsil
  // Edilecek Borç' avansı, açılması gereken borç kapalı kalıyordu (tedarikçide simetriği: KS9 geri tahsilatı). Kalemler toplamı = bakiye tutuyordu; dağılım yanlıştı. Son geçiş
  // (runQueue) DEĞİŞMEZ: geri ödeme orada bağ gibi önce yazılır, artan para S98 / S104'e kalır.
  const first = queueOnce(input, "side", null, { pairMoney: false });
  const noteKeyOf = item => (item.kind === "note" ? item.line.sourceId : item.line?.origin === "stock" ? item.line.sourceId || "" : "");
  const isNote = item => Boolean(noteKeyOf(item)) && !item.due;
  const openNotes = first.items.filter(item => isNote(item) && item.left > 0);
  // Bir tarafın iadelerinin geri ödeme dışında kapattığı: bağsız paranın iade yüzünden boşta kalan kısmı en çok budur. Borcu başka parayla kapanmış Mevcut Borç kartının taksitleri (tükettiği borcu
  // aşar) yalnız o kartın tahsilatını taşır; böyle caride kural 2.5.7'deki gibi kalır (0), yoksa ödenmiş satışın kartında Kalan görünür.
  const ownReturned = (state, side) => {
    const sumOf = (rows, field) => (rows || []).reduce((total, row) => total + row[field], 0);
    for (const card of state.cards.values()) if (card.kind === "cover" && sumOf(card.installments, "amount") > sumOf(card.consumedFrom, "take")) return 0;
    return sumOf(state.items.filter(item => item.side === side && isNote(item)).flatMap(item => item.closures.filter(c => c.reverse && c.payer?.due && c.payer.kind !== "pseudo")), "amount");
  };
  const hasMoney = sideName => first.items.some(item => isFreeMoney(item) && item.side === sideName);
  const pseudo = openNotes.filter(note => hasMoney(note.side === "r" ? "p" : "r")).map(note => ({ noteKey: noteKeyOf(note), side: note.side === "r" ? "p" : "r", amount: note.left, date: note.date, at: note.at, rank: note.rank }));
  const second = pseudo.length ? queueOnce(input, "side", null, { pseudo, pairMoney: false }) : first;
  for (const item of second.items) if (item.kind === "pseudo") for (const c of item.closures) if (!c.reverse && c.payer?.lineId) give(c.payer.lineId, item.noteKey, c.amount);
  for (const sideName of ["r", "p"]) {
    const otherSide = sideName === "r" ? "p" : "r";
    const notes = second.items.filter(item => isNote(item) && item.side === otherSide).map(item => ({ key: noteKeyOf(item), item, cap: item.closures.filter(c => c.reverse && c.payer?.due && !c.payer.ownCard && c.payer.kind !== "pseudo").reduce((sum, c) => sum + c.amount, 0) })).filter(note => note.cap > 0).sort((a, b) => eventOrder(a.item, b.item));
    if (!notes.length) continue;
    // 2.5.8 ET-63 (S-258-37 = A): bu tarafın KENDİ iadesi borcu kapattığı için boşta kalan para artan değildir — iade edilen malın bedelidir, karşı tarafın iadesinin geri ödemesi sayılmaz. Yalnız onu
    // aşan para sayılır (lib/invoice-settle.mjs passes ile aynı kural).
    let returned = ownReturned(second, sideName);
    // 2.5.5: ölçüm satırı (line.measure — arrive) iadeyi yalnız karşı tarafın o güne kadar alınmış ve boşta kalmış parası kadar geri öder: iadeden SONRA alınan para o satışın değildir. Fazlası
    // iadenin kapattığı borcu yeniden açardı, o borç "açık" değildir.
    const idle = second.items.filter(item => isFreeMoney(item) && item.side === otherSide && item.left > 0).sort(eventOrder).map(({ date, left }) => ({ date, left }));
    for (const money of second.items.filter(item => isFreeMoney(item) && item.side === sideName && item.left > 0).sort(eventOrder)) {
      const held = Math.min(money.left, returned);
      returned -= held;
      let rest = money.left - held;
      for (const note of notes) {
        if (!(rest > 0)) break;
        const own = money.line?.measure ? idle.reduce((sum, row) => sum + (row.date <= note.item.date ? row.left : 0), 0) : Infinity;
        const take = Math.min(rest, note.cap, own);
        if (!(take > 0)) continue;
        note.cap -= take;
        // Her ödemenin iadeye giden payı boştaki en eski paradan düşer: geri verilmiş para sonraki ölçüde yeniden borç sayılmaz.
        idle.reduce((need, row) => {
          const part = Math.min(need, row.left);
          row.left -= part;
          return need - part;
        }, take);
        rest -= take;
        give(money.lineId, note.key, take);
      }
    }
  }
  return out;
}

// Mevcut Borç kartının kapsamı (v2.0.23 kuralı AYNEN; invoice-settle.mjs coverPlans / known): kart, AÇILDIĞI ANA KADAR KAYDEDİLMİŞ satırlarla açık olan borcu tüketir —
// karttan sonra yazılan satır (geriye tarihli ödeme, kartın açıldığı anda portföyde olan evrakın sonraki karşılıksızı …) kartın neyi tükettiğini değiştirmez (UX18 T17 (i),
// T15). Bilinen satırlarla bir ön geçiş oynatılır; kartın o geçişte tükettiği kalemler (anahtar → tutar) asıl geçişte önce tüketilir. Bütün satırlar kartın anında
// biliniyorsa ön geçiş yapılmaz (asıl geçişle aynı sonuç).
// Ç5-B tur 2a (Y-1; beklenen v2.4.9'un gerçek kodu): Kayıt Tarihi tükettiği borcun gününden ÖNCE olan kart (stoktan veresiye satış → taksitlendir carinin Kayıt Tarihi'ni
// alır; Excel'den bakiyeli kart; elle geriye tarihli kart) Kayıt Tarihi'nde açık borç bulamıyor, taksitleri sıfıra kırpılıyordu. `late` kümesindeki kartlar (asıl geçişte
// kapasitesini Kayıt Tarihi'nde dolduramayan VE kartın anında bilinen, Kayıt Tarihi'nden sonra tarihli borç satırı olan — lateCovers) ön geçişte BİLİNEN SATIRLARIN SONUNDA
// açılır (kartın anındaki açık borç; v2.4.9'da kapsam bilinen satırların son durumuydu); asıl geçişte açılış günü (ve taksitlerinin doğduğu gün) Kayıt Tarihi ile tükettiği
// kalemlerin en geç doğduğu günün büyüğüdür — kart tükettiği borçtan önce açılamaz. Kayıt Tarihi'nde kapasitesini dolduran kartın davranışı değişmez. Kartlar kayıt anı
// sırasıyla: sonraki kartın ön geçişi öncekilerin kapsamını görür. Dönüş: kart kimliği → { entries: [{ key, take }], date } ya da null.
// Ç5-B tur 2b-2 (S110 = A, S120 = A): kartın anında açık borç kart tutarından fazlaysa hangi borcun tükeneceği artık KULLANICI KARARI (coverEvent: kart kendi borcunu taşır;
// elle kartta yalnız elle borçlar) — tur 2b-1'in "iki okuma farklı kalem seçiyorsa kart kaydırılmaz" (`ambiguous`) kolu KALKTI: ön geçiş kararın seçimini yapar, kart kayar.
const END_OF_STREAM = "￿";
const coverLines = input => (input.lines || []).filter(line => line.origin === "plan" && line.kind === "plan" && line.covers && line.planId && line.at).sort((a, b) => (String(a.at) === String(b.at) ? 0 : String(a.at) < String(b.at) ? -1 : 1));
const bornOf = input => {
  const issued = new Map((input.invoices || []).map(invoice => [invoice.id, invoice.issuedAt || ""]));
  return line => String((line.origin === "invoice" ? issued.get(line.sourceId) : "") || line.at || "");
};
// 2.5.0 İzleyen küçük tur (docs/erp/C7B-FATURA-TASARIM.md §19.2 — P-2 / BULGU-1; TEK KURAL kapama defteriyle): Mevcut Borç kartının kapsamı kartın AÇILDIĞI ANDAKİ tutarıdır — bugünkü tutar +
// o andan SONRA doğan iadelerin bu karttan kestiği tutar (iade belgesinin coverCuts'ı; lib/invoice-settle.mjs coverPlans'ın `coverTotal`'ı aynı kesintileri geri ekler). Dönüş: kesilmiş (issued) satıştan
// iadelerin kesinti listesi [{ id, original, born, cuts: Map(kart → kuruş) }] — girdi başına bir kez (WeakMap).
// §22: kayıt anı işlevi girdi başına bir kez (WeakMap; asıl geçişler aynı girdi nesnesini kullanır).
const bornMemo = new WeakMap();
const bornOnce = input => {
  if (!bornMemo.has(input)) bornMemo.set(input, bornOf(input));
  return bornMemo.get(input);
};
const cutsMemo = new WeakMap();
// 2.5.3 P1c — KS42-2 = A / KS43-2 = A: iade belgelerinin keptSplits kayıtları (her durumda — iptal edilmiş iade belgesinde de) → Map(`plan-entry:<hareket>` → karta bağlanan kuruş).
function splitsOf(invoices = []) {
  const out = new Map();
  for (const invoice of invoices) {
    if (!invoice.keptSplits || invoice.kind !== "sale_return") continue;
    let map = invoice.keptSplits;
    if (typeof map === "string") {
      try {
        map = JSON.parse(map);
      } catch {
        map = null;
      }
    }
    if (!map || typeof map !== "object") continue;
    for (const [entryId, bound] of Object.entries(map)) if (Number.isFinite(Number(bound))) out.set(`plan-entry:${entryId}`, cents(bound));
  }
  return out;
}
export function returnCutsOf(input) {
  if (cutsMemo.has(input)) return cutsMemo.get(input);
  const out = [];
  for (const invoice of input.invoices || []) {
    if (!invoice.coverCuts || invoice.kind !== "sale_return" || invoice.status !== "issued") continue;
    let cuts = null;
    try {
      cuts = typeof invoice.coverCuts === "string" ? JSON.parse(invoice.coverCuts) : invoice.coverCuts;
    } catch {
      cuts = null;
    }
    const map = new Map();
    for (const [planId, value] of Object.entries(cuts && typeof cuts === "object" ? cuts : {})) if (cents(value) > 0) map.set(planId, cents(value));
    if (map.size) out.push({ id: invoice.id, original: invoice.originalId || "", born: String(invoice.issuedAt || ""), cuts: map });
  }
  cutsMemo.set(input, out);
  return out;
}
// S-258-62 = A: iadelerin kartların ödenmiş kısmından kestiği tutar (iade belgesinin coverFreed'i; kart → kuruş).
function coverFreedOf(input) {
  const out = new Map();
  for (const invoice of input.invoices || []) {
    if (!invoice.coverFreed || invoice.kind !== "sale_return" || invoice.status !== "issued") continue;
    let freed = null;
    try {
      freed = typeof invoice.coverFreed === "string" ? JSON.parse(invoice.coverFreed) : invoice.coverFreed;
    } catch {
      freed = null;
    }
    for (const [planId, value] of Object.entries(freed && typeof freed === "object" ? freed : {})) if (cents(value) > 0) out.set(planId, (out.get(planId) || 0) + cents(value));
  }
  return out;
}
// Kartın `at` anından SONRA doğan iadelerin kestiği tutar (kart → kuruş): ön geçişte kartın o andaki kapasitesine eklenir (iade o anda yoktu).
export function coverCutsAfter(cutList, at) {
  const out = new Map();
  for (const row of cutList) if (row.born > at) for (const [planId, value] of row.cuts) out.set(planId, (out.get(planId) || 0) + value);
  return out;
}
// 2.5.7 (1.7): taksitli faturanın KENDİ kartının, `at` anından SONRA doğan iadelerce kesilmiş tutarı (iade belgesinin ownCutItems kaydı; kart → kuruş). Ön geçişte kart o andaki büyüklüğüyle durur — bugünkü
// (küçülmüş) tutarla okununca aradaki fark faturada açık borç görünüyor, Mevcut Borç kartına yazılıyordu. İadenin tamamı değil kartı gerçekten kesen kısmı: parası nakit geri verilen iade kartı kesmez.
const ownCutsMemo = new WeakMap();
function ownCutsOf(input) {
  if (ownCutsMemo.has(input)) return ownCutsMemo.get(input);
  const out = [];
  for (const invoice of input.invoices || []) {
    if (!invoice.ownCuts || invoice.kind !== "sale_return" || invoice.status !== "issued") continue;
    let cuts = null;
    try {
      cuts = typeof invoice.ownCuts === "string" ? JSON.parse(invoice.ownCuts) : invoice.ownCuts;
    } catch {
      cuts = null;
    }
    for (const [planId, list] of Object.entries(cuts && typeof cuts === "object" ? cuts : {})) {
      const cut = Array.isArray(list) ? list.reduce((sum, item) => sum + Math.max(0, cents(item?.take)), 0) : 0;
      if (cut > 0) out.push({ planId, cut, born: String(invoice.issuedAt || ""), noteId: invoice.id, list });
    }
  }
  ownCutsMemo.set(input, out);
  return out;
}
function invoicesAt(input, at) {
  const later = ownCutsOf(input).filter(row => row.born > at);
  if (!later.length) return input.invoices;
  const cuts = new Map();
  for (const { planId, cut } of later) cuts.set(planId, (cuts.get(planId) || 0) + cut);
  return input.invoices.map(invoice => (invoice.planTotal !== undefined && cuts.has(invoice.planId) ? { ...invoice, planTotal: (cents(invoice.planTotal) + cuts.get(invoice.planId)) / 100 } : invoice));
}
function coverForcing(given, mode, pieces, late = null) {
  const input = given.timedReturns || given.idlePairs ? { ...given, timedReturns: false, idlePairs: null } : given; // kartın açıldığı anın ölçümü bothQueues'a bağlı değildir
  const { lines = [], offsets = [] } = input;
  const covers = coverLines(input);
  if (!covers.length) return null;
  const born = bornOf(input);
  const cutList = returnCutsOf(input);
  const forced = new Map();
  for (const cover of covers) {
    const at = String(cover.at);
    const known = lines.filter(line => born(line) <= at);
    const shift = Boolean(late?.has(cover.planId));
    const then = offsets.filter(offset => String(offset.createdAt || offset.date || "") <= at); // Mahsup Et satır yazmaz: kartlardan önce kesilmiş alışla sonradan yapılan mahsup da kart açılırken yoktu
    if (known.length === lines.length && then.length === offsets.length && !shift) continue;
    const cutPass = cutList.length ? { extraCap: coverCutsAfter(cutList, at), cutList: cutList.filter(row => row.born <= at) } : {};
    const state = queueOnce({ ...input, invoices: invoicesAt(input, at), lines: known, offsets: then }, mode, null, { pieces, forced: forced.size ? forced : null, endCover: shift ? cover.planId : "", ...cutPass });
    const card = state.cards.get(cover.planId);
    const consumed = card?.consumedFrom || [];
    if (!shift && !consumed.length) continue;
    const date = consumed.reduce((max, entry) => (entry.target.born > max ? entry.target.born : max), String(cover.date || ""));
    forced.set(cover.planId, { entries: consumed.map(entry => ({ key: entry.target.key, take: entry.take })), date, rule: card?.rule || "s2", guess: Boolean(card?.guess), near: Boolean(card?.near), advanceKeys: (card?.advanceSet || []).map(target => target.key), whole: card?.wholeFrom || null, roomAt: card?.roomAt || null, openAt: card?.openAt || null });
  }
  return forced.size ? forced : null;
}
// Y-1: asıl geçişte Kayıt Tarihi'nde kapasitesini dolduramayan ve kartın anında bilinen, Kayıt Tarihi'nden sonra tarihli borç satırı olan Mevcut Borç kartları.
function lateCovers(input, state) {
  const born = bornOf(input);
  const out = new Set();
  for (const cover of coverLines(input)) {
    const card = state.cards.get(cover.planId);
    if (!card || card.kind !== "cover" || !(card.consumed < Math.min(card.coverTotal, card.capacity ?? 0))) continue;
    const at = String(cover.at);
    if ((input.lines || []).some(line => line.date > cover.date && line.origin !== "plan" && cents(line.debit) > 0 && born(line) <= at)) out.add(cover.planId);
  }
  return out;
}
// S101 = A (Ç5-B tur 2b-2): kartın avansla ödenmiş sayılan kısmı (advance) ve para dışı kapanmış eksiği (trim) kart tahsilatından ÖNCE yazılmalı — kart tahsilatı önce
// gerçekten açık taksite, kalmadıysa carinin avansına (kart fazlası). İlk geçiş yalnız ölçer (coverEvent card.wanted); ön ödemeli geçiş kararlı olana dek (en çok 12 — kart
// fazlası başka kartın tükettiği borcu kapatınca o kartın ölçüsü değişir; tohumlu rastgele 1.800 kuyrukta geçişlerin %90'ı 1, en çok 9: test/tyk-250 değişmez testi).
// Yalnız ön ödemesi olan ya da kırpılan VE kart tahsilatı olan kart (kırpma tahsilatsız kartta ilk geçişle aynı sonucu verir — davranış değişmez).
const prepaidOf = (state, previous = null) => {
  const out = new Map();
  for (const card of state.cards.values()) {
    if (card.kind !== "cover" || !card.wanted) continue;
    const { advance, trim, front = [], extra = 0, seeded = false } = card.wanted;
    // S-258-64 = A: karttan para alınmışsa taksitlere bölünmemiş kısım da ölçülür (1c: para o kısma, borcun kendi vadesiyle sıraya girerek yazılır).
    const whole = card.payments.length && !card.guess ? [...(card.wholeFrom || [])].map(([key, amount]) => ({ vade: state.itemByKey.get(key).vade, amount })).sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : 0)) : [];
    if (advance > 0 || whole.length || front.length || extra || seeded || (trim > 0 && (card.payments.length || previous?.has(card.planId)))) out.set(card.planId, { advance, trim, whole, front, extra, seeded });
  }
  return out.size ? out : null;
};
const samePre = (a, b) => a.advance === b?.advance && a.trim === b.trim && a.extra === b.extra && String(a.front) === String(b.front) && a.whole.length === b.whole.length && a.whole.every((part, index) => part.vade === b.whole[index].vade && part.amount === b.whole[index].amount);
const samePrepaid = (a, b) => (a?.size || 0) === (b?.size || 0) && [...(a || new Map())].every(([key, value]) => samePre(value, b?.get(key)));
// Ç5-B kapanış düzeltmesi (dar kontrol ORTA-2; kullanıcının koşulu "kalemler toplamı = cari bakiyesi HER durumda tutar"): ön ödemeli geçiş sayısının üst sınırı. Ölçüm her
// geçişte küçük adımlarla ilerleyebilir (kart fazlası başka borcu kapatır → o para kartın taşıdığı borca ulaşır → ölçüm büyür: geriye tarihli Alacak + kart tahsilatında geçiş
// başına 20 TL, 25 geçiş) — sabit 12 yetmiyordu: döngü yakınsamadan bitince kart tahsilatı var olmayan taksiti kapatmış kalıyor, kalemler toplamı bakiyeyi aşıyordu. Sınır
// carinin büyüklüğüne bağlı: toplam iş (geçiş × satır) sabit bütçede — küçük caride 400 geçişe kadar, çok satırlı caride en az 12 (ders 47: tek carinin kuyruğu saniyelere
// çıkmasın). Sınırda da yakınsamazsa son ölçüm GÜVENLİ KAPANIŞLA uygulanır (queueOnce settle; settleExcess) — toplam asla bakiyeyi aşmaz.
const PREPAID_MIN_PASSES = 12;
const PREPAID_MAX_PASSES = 400;
const PREPAID_WORK_BUDGET = 20_000; // geçiş × cari satırı
export const prepaidPassLimit = lineCount => Math.max(PREPAID_MIN_PASSES, Math.min(PREPAID_MAX_PASSES, Math.floor(PREPAID_WORK_BUDGET / Math.max(1, lineCount))));

// 2.5.4 D5 — S-KLDK-2 = A ("iadenin tutarı bağsız gibi en eski borca"), S-KD3-3 = a (devirli = devirsiz): kilit sınırlı geçiş, sınırsız geçişin KIRPMA ölçümünü devralmaz. Sınırsız geçişte kilitli satış
// iadesi Mevcut Borç kartının taşıdığı faturayı kapatır, kart o kadar KIRPILIR; sınırlı geçişte aynı iade bağsız paradır ve kart kırpılmaz. Devralınan kırpma, karttan 1 TL bile tahsil edilmişse kartın SON
// taksitini kapalı sayıyor, en eski taksit gecikmiş görünüyordu. Kırpma gerçekten varsa sınırlı geçişin kendi ölçümü onu bulur (aşağıdaki döngü). AVANS ölçümü korunur: boş başlatmak, sınırın (caps) ilk
// geçişte kalıcı olarak küçülmesine yol açar (sınır yalnız azalır).
const trimless = prepaid => {
  const out = new Map([...(prepaid || new Map())].filter(([, value]) => value.advance > 0 || value.whole.length).map(([planId, value]) => [planId, { ...value, trim: 0, front: [], extra: 0, seeded: false }]));
  return out.size ? out : null;
};

// Karar (3) ölçümü: hedefin kilit gününe kadar BAĞSIZ kapanmış kısmı (Otomatik / kilitli dönem kapanışları). 2.5.1 KİLİT PAKETİ (S-T4-1 = A, ödenecek yönü): NET görünümde kapanan
// her zaman borç (+) kalemidir — alacak yönlü hedef (alış faturası, alış kartı) bağsız Ödeme'yle kapanınca kapanış hedefte TERS kayıt olarak durur (freeClosures'a girmez). Önceden
// yalnız freeClosures okunuyordu: alış faturasının kilitli dönemdeki bağsız kapanışı 0 ölçülüyor, kilitten sonraki bağlı Ödeme kilitli kapanışı kaydırıyordu (fatura durumu doğruydu).
// Ters kayıtta yalnız ÖDEME kapanışı sayılır: iki yükümlülük kaleminin NET görünümdeki netleşmesi (karar (5) — alış faturası satış borcuna) ödeme değildir; Mahsup Et onu geçersiz kılar
// (karar (5) "karşı yönlü iki fatura birbirini yalnız Mahsup Et ile kapatır"; S-T2-1 = B — devir-d3-mahsup-borc B4: kilitli dönemde satışla netleşmiş alışa K sonrası Mahsup Et).
const freeClosedBy = (target, lock) => (target ? target.closures.filter(c => (c.mode === "auto" || c.mode === "locked") && c.date <= lock && (!c.reverse || !c.payer?.due)).reduce((sum, c) => sum + c.amount, 0) + undoneBy(target, row => row.date <= lock && row.by.born > lock) : 0);
// S-258-122: bağsız kayıt (para, iadenin artanı) kendi tarafının borcunu kapatırken o borcun karşı tarafla (alış, Alacak Yaz) netleşmesini çözer (payOwn). Çözülen tutar o kayıttan ÖNCE kapalıydı: kilit
// günündeki kapanışa ayrıca sayılır.
const undoneBy = (target, counts) => (target.undone || []).reduce((sum, row) => (counts(row) ? sum + row.amount : sum), 0);
// 2.5.2 KİLİT TUR 4b-2 — S-KS35-6 = A: Mahsup Et'in kilitli tarafının kilit anındaki kapanışı NET görünümde netleşmeyi de sayar (kararın örneği: alış satışla netleşmişti — "bağsız S1'in
// 150'sini kapatır"). Yalnız Mahsup Et'in tek taraflı kilit sınırında (lockLinks `netting`); öbür bağlarda ölçü AYNEN (yukarıdaki).
const lockClosedBy = (target, link) => (link.netting ? (target ? target.closures.filter(c => (c.mode === "auto" || c.mode === "locked") && c.date <= link.lock).reduce((sum, c) => sum + c.amount, 0) : 0) : freeClosedBy(target, link.lock) + paidBefore(target, link));
// S-258-114 = A: kilitten sonra, ama iade yazılmadan ÖNCE kaydedilmiş bağsız kapanış (para, Alacak Yaz, stoktan iade, başka iadenin artanı) taksiti o an kapatmıştır; iade işin Mevcut Borç kartlarında onu açıp öbür işe kaydırmaz (açık yılda iade kartı o anki
// açıktan keser — routes/plans.mjs cutOwnCover). Ölçü kayıt anıdır, tarih değil. before: iadenin kaydı, yalnız o kartların taksitlerinde (ownReturnLinks); faturanın kendi kartında ölçü kilit günüdür.
const paidBefore = (target, { lock, before = "" }) => (before && target ? target.closures.reduce((sum, { mode, reverse, date, payer, amount }) => ((mode === "auto" || mode === "locked") && !reverse && date > lock && payer?.recorded && payer.recorded < before ? sum + amount : sum), 0) + undoneBy(target, row => row.date > lock && row.payer.recorded && row.payer.recorded < before && row.by.recorded >= before) : 0);

// Bağsız para: cari kartının Tahsilat / Ödeme satırı, çek ya da senet.
const isFreeMoney = item => !item.due && !item.linkedOnly && item.kind === "payment" && (item.line?.origin === "account" || item.line?.origin === "cheque");
// İki tarafın boştaki tutarları (bağsız para, iadeden artan alacak) birbirini kapatmışsa: [{ keys: [kalem, kalem], amount (kuruş), date }].
const areIdle = (a, b) => !a.due && !b.due && a.side !== b.side;
const idlePairsOf = state => state.items.flatMap(item => item.closures.filter(c => !c.reverse && (c.mode === "auto" || c.mode === "locked") && c.payer && areIdle(item, c.payer)).map(({ payer, amount, date }) => ({ keys: [item.key, payer.key], amount, date })));
/**
 * Fatura durumu (side) ve net görünüm birlikte. S-258-122: iki tarafın boştaki parası birbirini (S98 = A) iadelerin KENDİ günündeki duruma göre kapatır. İade asıl faturasını kesildiği günden
 * küçültür; o faturanın parası baştan beri boşta görünüyor, karşı tarafa yapılan ödeme vadesi gelmemiş kendi faturasından önce onu kapatıyordu: erken ödenmiş alış faturası, müşteri mal iade
 * edince yeniden açılıyordu. Ölçüm geçişinde (timedReturns) iadenin kapattığı borç iade gününe dek açıktır. Orada eşleşen tutarlar iki görünümde de önce yazılır (idlePairs; S99 = A: aynı sayı),
 * her tarafın kendi borçlarına dağılımı değişmez.
 */
function bothQueues(input, pieces) {
  const first = { side: runQueue(input, "side", pieces), net: runQueue(input, "net", pieces) };
  const own = { side: idlePairsOf(first.side), net: idlePairsOf(first.net) };
  if (!(own.side.length || own.net.length) || !(input.invoices || []).some(invoice => RETURNS.has(invoice.kind))) return first;
  const idlePairs = idlePairsOf(runQueue({ ...input, timedReturns: true }, "side", pieces));
  const print = rows => rows.map(row => `${row.keys.join()}=${row.amount}`).sort().join("|");
  const again = mode => (print(idlePairs) === print(own[mode]) ? first[mode] : runQueue({ ...input, idlePairs }, mode, pieces));
  return { side: again("side"), net: again("net") };
}
function runQueue(input, mode, pieces) {
  let forced = coverForcing(input, mode, pieces);
  let state = queueOnce(input, mode, null, { pieces, forced });
  const late = lateCovers(input, state);
  if (late.size) {
    forced = coverForcing(input, mode, pieces, late);
    state = queueOnce(input, mode, null, { pieces, forced });
  }
  let prepaid = prepaidOf(state);
  let stable = !prepaid;
  let passes = 0;
  const limit = prepaidPassLimit((input.lines || []).length);
  for (; prepaid && passes < limit; passes += 1) {
    state = queueOnce(input, mode, null, { pieces, forced, prepaid });
    const next = prepaidOf(state, prepaid);
    if (samePrepaid(next, prepaid)) {
      stable = true;
      break;
    }
    prepaid = next;
  }
  // Yakınsamadı (sınır doldu): son ölçüm güvenli kapanışla uygulanır — kart tahsilatının var olmayan taksite yazdığı pay geri alınır, para carinin avansı olur.
  if (!stable) state = queueOnce(input, mode, null, { pieces, forced, prepaid, settle: true });
  const tagged = result => Object.assign(result, { prepaid, prepaidPasses: passes, prepaidStable: stable });
  // karar (3): kilit duyarlı bağlar varsa önce o bağlar SERBEST sayılarak oynatılır; hedefin kilit gününe kadar bağsız kapanmış kısmı ölçülür, ikinci geçişte bağ yalnız kalanı ayırır.
  if (state.lockLinks.length) {
    const shut = new Map(state.lockLinks.map(link => [link.id, null]));
    // S-258-76 = A: kartın bir kısmı taksitlere bölünmemişse kartın ön ödemesi kilit anındaki gibi, iade daha yokken ölçülür. İade serbestken bölünmemiş kısmı kapatıyor, o kısma sayılacak para taksitlere kayıyordu.
    if (state.ownCoverRest) {
      prepaid = null;
      for (let round = 0; round < limit; round += 1) {
        const next = prepaidOf(queueOnce(input, mode, shut, { pieces, forced, prepaid }), prepaid);
        if (samePrepaid(next, prepaid)) break;
        prepaid = next;
      }
    }
    const probe = queueOnce(input, mode, shut, { pieces, forced, prepaid });
    const caps = new Map();
    const fixedBy = new Map();
    for (const link of state.lockLinks) {
      const target = probe.itemByKey.get(link.targetKey);
      // Ç5-B tur 2b-2 (S99 = A): FATURA DURUMU (G2) da tek kuyruktan — taksitli faturanın kendi kartının taksitleri bağsız parayla da kapanır (assemble), karar (3)'ün koruduğu
      // "kilitli dönemde bağsız kapanmış" kısım G2'de de vardır: tur 2a'nın "side + ownCard" istisnası (G2'de bağsız kapanış sayılmıyordu; mutabakat yıl dönümü tohum 39 —
      // kart tahsilatı kilitle serbest kalınca fatura açık kalıyordu) KALKTI; o durumda fatura avansla kapanmış görünür. İki görünüm aynı ölçümü kullanır.
      const closedByL = lockClosedBy(target, link);
      caps.set(link.id, closedByL);
      // 2.5.1 KİLİT PAKETİ — S-T4-1 = A (kullanıcı 27.11 18:16 UTC; karar 28 = A'nın ÖLÇÜM ANI): sınır hedefin kilit anındaki GERÇEK durumundan — bağsız kapanış (yukarıda) + kilit
      // duyarlı OLMAYAN kapatıcıların (iade → asıl fatura, kilitten önce kurulmuş bağ, peşin, Mahsup Et) payı. Önceden ikincisi bağın kendi sırasındaki ANLIK kapanışlardan okunuyordu:
      // iade (sıra 4) bağdan (sıra 3) SONRA uygulandığı için sayılmıyor, bağ kilitli dönemde bağsız kapanmış kısmı kaydırıyordu (D3 tur 4 tohum 11: 128,00 → 408,00 / 1.117,40 yerine
      // 280,00 / 1.245,40). Ölçüm geçişinde kilit duyarlı bağlar 0 alır; geri kalan kapatıcılar sınırlı geçişte de aynıdır (bağ yalnız kilit anındaki AÇIK kısmı alır, onlara yer kalır).
      fixedBy.set(link.id, target ? target.closures.filter(c => !c.reverse && c.mode !== "auto" && c.mode !== "locked").reduce((sum, c) => sum + c.amount, 0) : 0);
    }
    caps.fixed = fixedBy;
    // 2.5.0 Uzun Doğrulama düzeltmesi (kullanıcının koşulu "kalemler toplamı = cari bakiyesi HER durumda tutar"; mutabakat tohum 2 / 3): sınırlı geçiş bağın serbest kalan
    // kısmını BAĞSIZ para yapar — bu para bir Mevcut Borç kartının taşıdığı borcu kart açılmadan kapatabilir (kilitli dönemde kapanmış kart taksitine sonradan alınan kart
    // tahsilatı → aynı gün açılan başka kartın borcu). Yukarıdaki S101 ölçümü sınırsız geçişlerde yapıldığı için bu kapanışı görmüyordu: kart hiçbir şey tüketmiyor, taksiti
    // kendi tahsilatıyla kapanmış kalıyor, kalemler bakiyeyi kart tutarı kadar aşıyordu. Ölçüm burada SINIRLI geçişlerle yakınsayana dek yinelenir (aynı sınır, aynı kural:
    // kartın taşıdığı borcun bağsız parayla kapanmış kısmı kartın avansla ödenmiş kısmıdır — S101 = A); sınırda yakınsamazsa güvenli kapanış (settleExcess). Kilit izi
    // olmayan ya da sınırlı geçişin ölçümü değiştirmediği caride sonuç önceki tek sınırlı geçişle AYNI (ilk ölçüm kararlı → döngü girmez). Sınırsız ölçüm zaten
    // yakınsamadıysa (güvenli kapanış yolu) önceki gibi tek sınırlı geçiş güvenli kapanışla.
    // İade işin kendi kartlarına yazılıyorsa (ownCoverRest) ölçüm zaten iade yokken yapıldı: kırpma yalnız kilitten önceki Mahsup Et gibi kapanışlarındır, devralınır. Baştan başlatılırsa iki kartlı işte
    // kart seçilmeden alınan para ilk geçişte öbür borca kayar, sınır kalıcı olarak küçülür, iade parası alınmış taksidi kapatırdı.
    let capped = state.ownCoverRest ? prepaid : trimless(prepaid);
    let cappedState = queueOnce(input, mode, caps, { pieces, forced, prepaid: capped });
    // Aynı tutarsızlığın kilit sınırı yüzü (mutabakat tohum 6): sınır (hedefin kilit gününe kadar BAĞSIZ kapanmış kısmı) bütün kilit bağları SERBEST sayılan ölçüm geçişinde
    // ölçülür; sınırlı geçişte o bağsız para başka kaleme gidebilir — taksit ne bağsız parayla ne bağıyla kapanır, taksitli faturanın açığı kartın kendi kalanını aşar. Karar (3)
    // "kilitli dönemde bağsız KAPANMIŞ hedef açılmaz": sınır, sınırlı geçişte hedefi kilit gününe kadar GERÇEKTEN kapatan bağsız paraya indirilir (yalnız azalır → sonlu;
    // bağ o kadar fazlasını kapatır). Sınırlı geçiş ölçümle uyuşuyorsa döngü girmez — sonuç önceki tek sınırlı geçişle AYNI. Tur sınırı (ders 47): her tur en az bir sınırı
    // küçültür; en çok PREPAID_MIN_PASSES tur (sınırda bitmezse kalan fark önceki davranış).
    for (let round = 0; round < Math.min(state.lockLinks.length, PREPAID_MIN_PASSES); round += 1) {
      let changed = false;
      for (const link of state.lockLinks) {
        const target = cappedState.itemByKey.get(link.targetKey);
        const actual = lockClosedBy(target, link);
        if (actual < caps.get(link.id)) {
          caps.set(link.id, actual);
          changed = true;
        }
      }
      if (!changed) break;
      cappedState = queueOnce(input, mode, caps, { pieces, forced, prepaid: capped });
    }
    if (!stable) return tagged(queueOnce(input, mode, caps, { pieces, forced, prepaid, settle: true }));
    let cappedStable = false;
    for (let round = 0; round < limit; round += 1) {
      const next = prepaidOf(cappedState, capped);
      if (samePrepaid(next, capped)) {
        cappedStable = true;
        break;
      }
      capped = next;
      passes += 1;
      cappedState = queueOnce(input, mode, caps, { pieces, forced, prepaid: capped });
    }
    prepaid = capped;
    stable = cappedStable;
    return tagged(stable ? cappedState : queueOnce(input, mode, caps, { pieces, forced, prepaid, settle: true }));
  }
  return tagged(state);
}
function queueOnce(input, mode, lockCaps, { pieces = null, pseudo = null, forced = null, endCover = "", prepaid = null, settle = false, extraCap = null, cutList: cutRows = null, pairMoney = true } = {}) {
  // §19.2: bu geçişin iade kesintileri (ön geçişte yalnız o anda bilinen iadeler; asıl geçişte hepsi).
  const cutList = cutRows || returnCutsOf(input);
  const { lines = [], invoices = [], links = new Map(), chequeEvents = new Map(), reversals = new Map(), offsets = [], schedules = new Map(), dueDates = new Map(), promises = new Map(), lockAt = () => "" } = input;
  // 2.5.1 S-T4-1-K = A (bondLockOf): bağın kilit sınırı bağın TARİHİNDEN ve GÜNCEL kilitten — önceden bağın kurulduğu ANDAKİ kilitten (O-1: düzeltmeyle kurulan bağda düzeltmenin anı;
  // linkTimes / linkMoments). Karşılıksız evrak (S11 / S18 / S19) yazım anında kalır (aşağıda lockAt(bounce.at)).
  const bondLock = bondLockOf(input);
  // 2.5.3 P1b (S-K32-TEYIT = A, KB2-6 = B): bağın (sıra 3 ve kart tahsilatı) kilit sınırı — geri alınmış kilidin içindeki bağ güncel kilitle (bagLockOf).
  const bagLock = bagLockOf(input);
  const byId = new Map(invoices.map(invoice => [invoice.id, invoice]));
  const planOwner = new Map(invoices.filter(invoice => invoice.planId).map(invoice => [invoice.planId, invoice.id]));
  // 2.5.3 P1c — KS42-2 = A / KS43-2 = A: 'Fazlasını Avans Yaz'lı Taksit Tahsilatının yazıldığı andaki bölünmesi (taksit hareketi → karta bağlanan kuruş; lib/obligation-input.mjs keptSplits).
  // Kart havuzu (1c) bu hareketin en çok o kadarını taksitlere bağlar, artanı kartın fazlası (carinin avansı) — iade iptal edilse ya da kilit kalksa da (KS43-2 = A). Alan yoksa boş (AYNEN).
  const splits = splitsOf(invoices);
  // 2.5.2 UD #4586 — BM-UD4586-DVR-1 = A (BAŞ MİMAR KARARI 11.12.2026 10:25 UTC; S-UD4586-1 = A, S-KS35-2 = A — devirli = devirsiz): iadeyi asıl faturasına bağlayan TEK çözümleme. Canlı asıl
  // fatura → `inv:<fatura>`; devirli dosyada (arşivdeki faturaya iade — lib/devir/archive-invoices.mjs archiveReturnLinksOf) bağ devrin biçimindedir: devir kalemi → kalemin anahtarı, '' →
  // anahtarsız; ikisinde de arşiv başvurusu (asıl fatura + günü) uzantının faturanın KENDİ kartını bulması ve "asıl fatura ≤ kilit" ölçüsü için taşınır.
  const archived = input.archiveReturns || null;
  const returnOriginalOf = noteId => {
    const original = byId.get(noteId)?.originalId || "";
    const archive = archived?.returns.get(noteId) || null;
    return { key: original ? `inv:${original}` : "", archive };
  };
  const sorted = [...lines].sort((a, b) => (a.date === b.date ? String(a.at || "").localeCompare(String(b.at || "")) : a.date < b.date ? -1 : 1));
  const rank = new Map(sorted.map((line, index) => [line.id, index]));
  const kindOf = line => (line.origin === "invoice" ? byId.get(line.sourceId)?.kind || "" : "");
  // Karşılıksız ↔ alış / ciro çifti (UX18; lib/invoice-settle.mjs ile aynı süzgeç) — S11 / S18 / S19 kilit istisnası hariç birlikte çıkar.
  const netted = new Set();
  const lineById = new Map(lines.map(line => [line.id, line]));
  for (const [bounceId, reversedId] of reversals) {
    const bounce = lineById.get(bounceId);
    const reversed = lineById.get(reversedId);
    if (!bounce || !reversed || chequeEvents.get(bounceId) !== "bounce") continue;
    if (byId.get(links.get(reversedId) || "")?.planId) continue;
    if ((cents(bounce.debit) > 0) !== (cents(reversed.credit) > 0)) continue;
    if ((cents(bounce.debit) || cents(bounce.credit)) !== (cents(reversed.debit) || cents(reversed.credit))) continue;
    const lock = lockAt(bounce.at);
    if (lock && reversed.date <= lock) continue; // S11 / S18 / S19: kapanış değişmez, karşılıksız ayrı borç
    netted.add(bounceId);
    netted.add(reversedId);
  }
  const items = [];
  const itemByKey = new Map();
  const add = item => {
    item.left = item.amount;
    item.closures = [];
    item.freeClosures = [];
    item.covered = new Map();
    item.sub = item.sub || 0;
    items.push(item);
    itemByKey.set(item.key, item);
    return item;
  };
  const roleOf = line => classifyLine(line, { invoiceKind: kindOf(line), chequeEvent: chequeEvents.get(line.id) || "" });
  const sideOfRole = role => (role.recvDue || role.recvPay ? "r" : "p");
  const cards = new Map();
  // Kart: yapı satırı (kartın borç satırı / taksitli fatura) türünü ve gününü verir; ödemeler sırada önce gelse de kart bir kez kurulur.
  const cardOf = (planId, kind, base = null) => {
    if (!cards.has(planId)) cards.set(planId, { planId, kind: kind || "separate", installments: [], payments: [], consumed: 0 });
    const card = cards.get(planId);
    if (kind && base) Object.assign(card, { kind, ...base });
    return card;
  };
  // Kartın taksitleri: tutar `cap`'i aşarsa son taksitlerden kırpılır (plans.mjs capToRemaining ile aynı yön); azsa kalan tek kalem (vade = kart günü).
  const addInstallments = (card, cap, { date, at, rankValue }) => {
    const list = [...(schedules.get(card.planId) || [])].sort((a, b) => (a.dueDate === b.dueDate ? (a.seq || 0) - (b.seq || 0) : a.dueDate < b.dueDate ? -1 : 1));
    let room = cap;
    let sub = 1;
    const placeOf = itemId => {
      const line = card.places ? lineById.get(card.places.get(itemId)) : null;
      return line ? { lead: 1, place: { date: line.date, at: String(line.at || ""), rank: rank.get(line.id) ?? 0 } } : {};
    };
    for (const row of list) {
      const amount = Math.max(0, Math.min(cents(row.amount), room));
      room -= amount;
      if (!(amount > 0)) continue;
      card.installments.push(add({ key: `plan:${card.planId}:${row.id}`, kind: "installment", planId: card.planId, itemId: row.id, seq: row.seq, sign: 1, side: "r", due: true, amount, amount0: amount, date, vade: row.dueDate || date, at, rank: rankValue, sub: sub++, cls: card.kind === "cover" ? 2 : 0, born: date, ...placeOf(row.id) }));
    }
    if (room > 0) card.installments.push(add({ key: `plan:${card.planId}:rest`, kind: "plan-rest", planId: card.planId, itemId: "", sign: 1, side: "r", due: true, amount: room, amount0: room, date, vade: date, at, rank: rankValue, sub: 0, cls: card.kind === "cover" ? 2 : 0, born: date, ...placeOf("") }));
    // 2.5.5 (karar (1) = A, EK-2B 23: "sonra doğan her borç kalemine doğduğu gün aynı sırayla"): kartın kalemleri birlikte doğar, bekleyen avans onlara S2 sırasıyla uygulanır — bölünmemiş kalanın vadesi
    // kartın günüdür (S91 = A), sıranın sonu değil başıdır.
    [...card.installments].sort(s2).forEach((inst, index) => { inst.sub = index + 1; });
  };
  // S101 = A: önceki geçişin ölçtüğü ön ödeme (advance — avansla ödenmiş sayılan) vadesi en önce gelen taksitten kapatılır (kapatan "Avansla kapandı"; S50 payı gibi
  // cari tahsilatıyla kapanan pay sayılır); para dışı kapanan eksik (trim) son taksitlerden kırpılır (EK-2B 32 — taksitler = tüketilen). S-258-9 = A: eksiğin Mahsup Et payı (front) önce, ilk açık taksitten.
  const prepay = (card, pre) => {
    let trim = pre.trim || 0;
    for (const [key, amount] of pre.front || []) {
      const inst = itemByKey.get(key);
      const cut = inst ? Math.min(inst.amount, trim, amount) : 0;
      if (!(cut > 0)) continue;
      inst.amount -= cut;
      inst.left -= cut;
      trim -= cut;
    }
    card.extra = pre.extra || 0;
    card.seeded = Boolean(pre.seeded);
    for (const inst of [...card.installments].sort(s2).reverse()) {
      if (!(trim > 0)) break;
      const cut = Math.min(inst.amount, trim);
      inst.amount -= cut;
      inst.left -= cut;
      trim -= cut;
    }
    let paid = pre.advance || 0;
    const payer = { key: `advance:${card.planId}`, kind: "advance", lineId: "", line: { id: `advance:${card.planId}`, date: card.date, label: "Avansla Kapandı", note: "", method: "" }, left: Infinity, closures: [], date: card.date };
    for (const inst of [...card.installments].sort(s2)) {
      if (!(paid > 0)) break;
      const take = Math.min(inst.left, paid);
      if (!(take > 0)) continue;
      inst.left -= take;
      const closure = { payer, amount: take, mode: "auto", date: card.date };
      inst.closures.push(closure);
      inst.freeClosures.push(closure);
      paid -= take;
    }
    card.advance = (pre.advance || 0) - paid;
    card.trimmed = (pre.trim || 0) - trim;
  };
  const linkList = []; // { from: item, to: () => targets[], order, mode, lockable }
  const noteItems = new Map();
  for (const line of sorted) {
    if (netted.has(line.id)) continue;
    const amount = cents(line.debit) || cents(line.credit);
    const sign = cents(line.debit) > 0 ? 1 : -1;
    const at = String(line.at || "");
    const r = rank.get(line.id) ?? 0;
    const base = { lineId: line.id, line, sign, date: line.date, at, rank: r, born: line.date };
    if (line.origin === "plan") {
      if (line.kind === "plan") {
        if (planOwner.has(line.planId)) continue; // faturanın kendi kartı: fatura satırında kurulur
        if (line.covers) {
          // Açılış günü: ön geçişte bilinen satırların sonu; asıl geçişte Kayıt Tarihi ile tükettiği kalemlerin en geç doğduğu günün büyüğü (coverForcing; Y-1).
          const shifted = forced?.get(line.planId)?.date || "";
          const opened = endCover === line.planId ? END_OF_STREAM : shifted > line.date ? shifted : line.date;
          const card = cardOf(line.planId, "cover", { date: opened, at, rank: r, coverTotal: cents(line.coverTotal), coverGross: cents(line.coverGross ?? line.coverTotal), source: line.coverSource || "", sale: line.coverSale || "", debt: line.coverDebt, base: line.coverBase || null });
          // Kapsam tutarı (coverTotal) kartın açıldığı andaki tutardır; kart sonradan küçültülmüşse (iade → coverState, Tutarı Düzenle) taksitleri bugünkü tutardır —
          // eksik kısım "kalan tek kalem" olarak geri EKLENMEZ (iade-210 K: kart 250, Vade Takip 250). 2.5.7 (2.5): iadenin bütün taksitlerini kaldırdığı kart da boştur — açıldığı günkü tutarına
          // dönerse faturanın öbür kartının borcunu alıp vadesi gelmeden gecikmiş sayıyordu.
          const scheduled = (schedules.get(line.planId) || []).reduce((sum, row) => sum + cents(row.amount), 0);
          addInstallments(card, Math.min(cents(line.coverTotal), scheduled), { date: opened, at, rankValue: r });
          card.capacity0 = card.installments.reduce((sum, inst) => sum + inst.amount, 0);
          // Ç5-B tur 2b-2 (S101 = A, genel mekanizma): kartın taşıdığı borcun bağsız PARAYLA kapanmış kısmı kartın ÖDENMİŞ kısmıdır — önceki geçişin ölçtüğü tutar
          // (prepaid) kart tahsilatından ÖNCE vadesi en önce gelen taksitten yazılır; para dışı kapanmış eksik (EK-2B 32) son taksitten kırpılır (runQueue).
          const pre = prepaid?.get(line.planId);
          if (pre) prepay(card, pre);
          continue;
        }
        // Ayrı kart (Yeni Borç / Excel / Tablodan Aktar): kartın borç satırı kartça tüketilir; kuyruğa taksitler girer.
        const card = cardOf(line.planId, "separate", { date: line.date, at, rank: r, ...(line.devirPlaces ? { places: line.devirPlaces } : {}) });
        card.consumed = amount;
        addInstallments(card, amount, { date: line.date, at, rankValue: r });
        continue;
      }
      if (!amount) continue;
      // Kart tahsilatı / taksit iadesi / Kartı Kapat kalanı: kartın bağı.
      cardOf(line.planId, null).payments.push({ line, amount: sign < 0 ? amount : -amount });
      continue;
    }
    if (!amount) continue;
    const role = roleOf(line);
    const due = role.recvDue || role.payDue;
    const kind = line.origin === "invoice" && line.kind !== "in" && line.kind !== "out" ? (RETURNS.has(kindOf(line)) ? "note" : "invoice") : line.origin === "account" && (line.kind === "debt" || line.kind === "credit") ? "entry" : line.origin === "cheque" && chequeEvents.get(line.id) === "bounce" ? "bounce" : line.origin === "stock" ? "stock" : due ? "due" : "payment";
    const vade = kind === "invoice" ? byId.get(line.sourceId)?.dueDate || line.date : kind === "entry" ? dueDates.get(line.id) || line.date : line.date;
    // recorded: borcun DOĞDUĞU an (v2.0.23; fatura için kaydedildiği an, öbürleri satırın kaydı) — Mevcut Borç kartı yalnız kendisinden önce doğmuş borcu tüketir.
    const recorded = String((kind === "invoice" ? byId.get(line.sourceId)?.issuedAt : "") || at || "");
    const item = add({ ...base, key: kind === "invoice" ? `inv:${line.sourceId}` : line.devirKey || `line:${line.id}`, kind, invoiceId: kind === "invoice" ? line.sourceId : "", role, side: sideOfRole(role), due, amount, vade, cls: due ? 0 : 2, promise: promises.get(line.id) || "", recorded, ...(sign > 0 && (line.devirLead || DEVIR_DOUBTFUL_LINE.test(String(line.id))) ? { lead: 1 } : {}), ...(line.devirDay !== undefined ? { day: line.devirDay } : {}), ...(line.devirHoldDay !== undefined ? { holdDay: line.devirHoldDay } : {}) });
    if (kind === "invoice") {
      const invoice = byId.get(line.sourceId);
      if (invoice?.planId) {
        // Taksitli fatura (M1e): kendi kartı faturanın kart kısmını tüketir; fatura kalemi peşin kısmıdır.
        const consumed = Math.min(cents(invoice.planTotal ?? 0), amount);
        item.amount -= consumed;
        item.left = item.amount;
        const card = cardOf(invoice.planId, "own", { date: line.date, at, rank: r, invoiceId: invoice.id });
        card.consumed = consumed;
        addInstallments(card, consumed, { date: line.date, at, rankValue: r });
        item.ownCard = true;
        for (const inst of card.installments) inst.ownCard = true;
      }
    }
    if (kind === "note") noteItems.set(line.sourceId, item);
    if (line.origin === "stock" && STOCK_RETURNS.has(line.stockReason) && line.sourceId) noteItems.set(line.sourceId, item);
    // Bağlar.
    if (line.origin === "pos-fee") {
      const owner = links.get(line.id) || "";
      item.linkedOnly = mode === "side";
      if (owner) linkList.push({ id: `pos:${line.id}`, from: item, targetKey: `inv:${owner}`, order: 5 });
      continue;
    }
    const documentRefund = line.origin === "invoice" && ((line.kind === "out" && kindOf(line) === "sale_return") || (line.kind === "in" && kindOf(line) === "purchase_return"));
    if (documentRefund) {
      linkList.push({ id: `ref:${line.id}`, from: item, noteKey: line.sourceId, order: 0 });
      continue;
    }
    if (line.origin === "account" && line.refundOf && (line.kind === "in" || line.kind === "out")) {
      linkList.push({ id: `ref:${line.id}`, from: item, noteKey: String(line.refundOf), order: 1, refundLeftRole: line.kind === "out" ? "payPay" : "recvPay", explicit: true });
      continue;
    }
    if (kind === "note") {
      const original = returnOriginalOf(line.sourceId);
      if (original.key || original.archive) linkList.push({ id: `ret:${line.id}`, from: item, targetKey: original.key, archive: original.archive, order: 4, lockable: true, ...returnBondGate(byId.get(line.sourceId), at, lockAt) });
      continue;
    }
    const linked = links.get(line.id) || "";
    if (linked && kind !== "invoice") {
      const target = byId.get(linked);
      if (target && RETURNS.has(target.kind)) {
        linkList.push({ id: `ref:${line.id}`, from: item, noteKey: linked, order: 1 });
      } else {
        // Faturanın kendi ödemesi (peşin, kendi evrakı, ciro) faturayla birlikte yazılır; Kapatılacak Fatura / evrak bağı sonradan da kurulabilir (karar (3) için kilit duyarlı).
        const own = line.origin === "invoice" && line.sourceId === linked;
        linkList.push({ id: `lnk:${line.id}`, from: item, targetKey: `inv:${linked}`, order: 3, lockable: !own });
      }
    }
  }
  if ([...cards.values()].some(card => card.places)) cardOrder([...cards.values()].flatMap(card => card.installments));
  // Kapama yardımcıları.
  const close = (target, payer, amount, mode_, date = payer?.date) => {
    if (!(amount > 0)) return;
    target.left -= amount;
    if (payer) payer.left -= amount;
    const closure = { payer, amount, mode: mode_, date };
    target.closures.push(closure);
    if (payer) payer.closures.push({ payer: target, amount, mode: mode_, date, reverse: true });
    if (mode_ === "auto" || mode_ === "locked") target.freeClosures.push(closure);
  };
  const lockLinks = [];
  const linkCap = (link, target, held = 0) => {
    if (!lockCaps || !lockCaps.has(link.id)) return Infinity;
    const closedByL = lockCaps.get(link.id);
    if (closedByL === null) return 0; // ölçüm geçişi: bağ serbest
    // S-T4-1 = A (runQueue): kilit anındaki açık kısım = tutar − kilit gününe kadar bağsız kapanan − kilit duyarlı olmayan kapatıcıların payı (ölçüm geçişinden) − bu geçişte kilit
    // duyarlı bağların zaten aldığı (sınırlar runQueue'nun ölçümünden: caps değeri bağsız kapanış, caps.fixed öbür kapatıcılar).
    // 2.5.2 KİLİT PAKETİ TUR 3 — 28 = A + S255 = A (kâhin d71 SK; rapor §1 satır 3): faturaya bağlı ödeme (sıra 3) yalnız faturanın GÖSTERİLEN açığına yazar (kartın tuttuğu `held` hariç —
    // invoiceLinks); kilit anındaki açık kısım da o kısımdan ölçülür. Önceden sınır faturanın TAMAMINDAN ölçülüyordu (900 − 300 = 600 ≥ bağ 300): kilitli dönemde bağsız tahsilatla kapanmış
    // gösterilen açık kilitten sonraki bağla yeniden açılıyor, bağsız para kartın taksitlerine kayıyordu. Kartın tutmadığı faturada (held 0) sınır AYNEN.
    return Math.max(0, target.amount - held - closedByL - (lockCaps.fixed?.get(link.id) || 0) - (target.lockTaken || 0));
  };
  // Kilit duyarlı bağın bu geçişte hedefe yazdığı (linkCap'in "zaten aldığı"; aynı hedefe birden çok bağ — aynı gün iki bağlı tahsilat, bağ + kart tahsilatı).
  const lockTook = (id, target, take) => {
    if (take > 0 && lockCaps?.has(id)) target.lockTaken = (target.lockTaken || 0) + take;
  };
  const noteLink = link => {
    const note = noteItems.get(link.noteKey);
    if (!note) return;
    close(note, link.from, Math.min(note.left, link.from.left, link.cap ?? Infinity), "linked");
    // Açık bağın (iadeye bağlı geri ödeme) iadeyi aşan kısmı avanstır (K-a): kalemin Kalan'ında yükümlülük sayılmaz.
    if (link.explicit) link.from.refundExcess = link.from.left;
  };
  // R: iadenin geri ödemeleri önce (belgenin kendi geri ödemesi, sonra cari kartından / evrakla bağlananlar; K1, DB1 K-a).
  for (const order of [0, 1]) for (const link of linkList) if (link.order === order) noteLink(link);
  for (const link of linkList) {
    if (link.order === 1 && link.refundLeftRole && link.from.left > 0 && mode === "side") {
      // K-a: iadenin kalanını aşan geri ödeme avanstır (bağsız ödeme gibi) — karşı tarafta.
      link.from.role = { recvDue: false, recvPay: link.refundLeftRole === "recvPay", payDue: false, payPay: link.refundLeftRole === "payPay" };
      link.from.side = sideOfRole(link.from.role);
      link.from.due = false;
      link.from.cls = 2;
    }
  }
  // 0: Mahsup Et — iki belgeyi birlikte kapatır.
  const applyOffset = offset => {
    const amount = cents(offset.amount);
    if (!(amount > 0)) return;
    const a = itemByKey.get(`inv:${offset.invoiceId}`);
    // 2.5.2 KTA-HAZIR — İş 9 (BM-D4C4-9 = A; d4c4-rapor §16 / §27): Mahsup Et satırı karşı belgeyi `counter_type = 'entry'` ile saklar (Mahsup penceresi devir kalemini
    // Borç Yaz / Alacak Yaz satırı olarak sunar); fatura sınıfı devir kalemi ise kuyrukta `inv:<satır kimliği>` anahtarıyla kurulur (withDevir (3), BM-T2-1 = (b)) — `line:` araması
    // onu bulamıyor, mahsup kuyrukta yok sayılıyordu (alış faturası açık kalıyordu; devirli ≠ devirsiz). Yalnız devir fatura kalemi kimliğinde ikinci arama; olağan satır AYNEN.
    const b = offset.counterType === "invoice" ? itemByKey.get(`inv:${offset.counterId}`) : itemByKey.get(`line:${offset.counterId}`) || (DEVIR_INVOICE_ITEM.test(String(offset.counterId)) ? itemByKey.get(`inv:${offset.counterId}`) : undefined);
    const lock = bondLock(offset.date);
    const payer = { key: `offset:${offset.id}`, lineId: `offset:${offset.id}`, line: { id: `offset:${offset.id}`, date: offset.date, label: offset.label || "Mahsup", note: offset.note || "", method: "" }, left: Infinity, closures: [], date: offset.date, at: String(offset.createdAt || offset.date || "") };
    // 2.5.2 KİLİT TUR 4b-3 — BM 1 / S-K4B2-4 = A (kullanıcı 05.12.2026 03:35 UTC, AYNEN: "önerini uygula" — "S-KS35-6 = A devirli dosyada da geçerli: ≤K belgenin K'deki netleşmesi yerinde
    // kalır"): DEVİRLİ dosyada yeni yıldaki Mahsup Et'in ≤K tarafı ya devir kalemidir (`devir-<yıl>-kalem-…` — devir planı ona yalnız ≤K belgenin KENDİ payını ayırdı, plan-reader
    // offsetReservations) ya da arşivdedir (bağ '' — K'de kapanmış belge; apply.mjs 9. adım). Devirsiz eşinde o taraf kilitli dönemdedir (devir kilidi K): kilitsiz taraf mahsubun TAMAMINI
    // alır, ≤K taraf yalnız K'deki açığını (devir kalemi = K'deki açık; arşivde 0), kesilen kısım ≤K tarafın yönünde BAĞSIZ PARA kalemidir (yukarıdaki tek taraflı kuralın aynısı — devirli =
    // devirsiz). İki tarafı da ≤K olan mahsup yeniden uygulanmaz (withDevir (4); S-K4B2-2 = A — iki belge K anındaki hâlinde). Devir izi olmayan dosyada bu dal hiç çalışmaz.
    const devirA = !a ? !offset.invoiceId : DEVIR_ITEM_LINE.test(String(a.lineId || ""));
    const devirB = !b ? !offset.counterId : DEVIR_ITEM_LINE.test(String(b.lineId || ""));
    if ((a && devirB && !devirA) || (b && devirA && !devirB)) {
      const [old, free] = devirA ? [a, b] : [b, a];
      const full = Math.min(amount, free.left);
      if (full > 0) close(free, payer, full, "offset");
      const take = old ? Math.min(full, Math.max(0, old.left)) : 0;
      if (take > 0) close(old, payer, take, "offset");
      const cut = full - Math.max(0, take);
      if (cut > 0) {
        const side = free.side === "r" ? "p" : "r";
        add({ key: `offset-cut:${offset.id}`, kind: "payment", lineId: `offset-cut:${offset.id}`, line: { id: `offset-cut:${offset.id}`, date: offset.date, label: offset.label || "Mahsup", note: offset.note || "", method: "", origin: "offset" }, sign: free.sign, side, due: false, role: { recvDue: false, recvPay: side === "r", payDue: false, payPay: side !== "r" }, amount: cut, date: offset.date, vade: offset.date, at: String(offset.createdAt || offset.date || ""), rank: sorted.length, cls: 2, born: offset.date, lockFreed: true, lockDay: lock, offsetCut: true });
      }
      return;
    }
    if (!a || !b) return;
    // 2.5.2 KİLİT TUR 4b-2 — S-K3-1 = A (kullanıcı 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — "kilitten sonraki Mahsup Et alış faturasını kapatır, satış tarafının kesilen kısmı
    // bağsız tahsilat gibi en eski açık alacağa") + S-KS35-6 = A (kullanıcı 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — "S-K3-1 = A alış yönünde de simetrik"): mahsubun YALNIZ BİR
    // tarafı kilitli dönemdeyse (tarihi ≤ L — bondLockOf, mahsubun günü) o taraf yalnız KİLİT ANINDAKİ açığını alır; kilitsiz taraf mahsubun tamamını alır; kesilen kısım kilitli tarafın
    // yönünde BAĞSIZ PARA gibi bir kalemdir (satış / Borç Yaz tarafında tahsilat, alış / Alacak Yaz tarafında ödeme; günü mahsubun günü) — en eski açık kaleme gider, yoksa avans.
    // Kilit anındaki kapanış NET görünümde netleşmeyi de sayar (KS35-6'nın örneği: alış satışla netleşmişti); fatura durumunda netleşme yoktur (karar (5)). Önceden yalnız `a`
    // (mahsubun girildiği fatura) ölçülüyordu — karşı belgenin sayfasından girilen mahsupta kural hiç çalışmıyordu — ve kesilen kısım İKİ belgeden birlikte kırpılıyordu.
    // İKİ taraf da kilitli dönemdeyse kararlar söylemiyor (S-T2-1 = B'nin B4 sırası): bugünkü kural AYNEN (yalnız `a`, kesilen kısım iki belgede).
    const lockedA = Boolean(lock) && a.date <= lock;
    const lockedB = Boolean(lock) && b.date <= lock;
    if (lockedA !== lockedB) {
      const [locked, free] = lockedA ? [a, b] : [b, a];
      const id = `off:${offset.id}`;
      const full = Math.min(amount, a.left, b.left);
      let take = full;
      if (lockCaps?.has(id)) take = Math.min(take, linkCap({ id }, locked));
      else if (!lockCaps) lockLinks.push({ id, targetKey: locked.key, lock, netting: true });
      if (full > 0) close(free, payer, full, "offset");
      if (take > 0) {
        close(locked, payer, take, "offset");
        lockTook(id, locked, take);
      }
      const cut = full - Math.max(0, take);
      // Kesilen kısım: kilitli tarafın KARŞI yönündeki bağsız para (kilitli taraf alacak → tahsilat; borç → ödeme). Kilitli dönemdeki netleşmeyi geri almaz (unnet — lockDay).
      if (cut > 0) {
        const receivable = locked.side === "r";
        add({ key: `offset-cut:${offset.id}`, kind: "payment", lineId: `offset-cut:${offset.id}`, line: { id: `offset-cut:${offset.id}`, date: offset.date, label: offset.label || "Mahsup", note: offset.note || "", method: "", origin: "offset" }, sign: locked.sign > 0 ? -1 : 1, side: locked.side, due: false, role: { recvDue: false, recvPay: receivable, payDue: false, payPay: !receivable }, amount: cut, date: offset.date, vade: offset.date, at: String(offset.createdAt || offset.date || ""), rank: sorted.length, cls: 2, born: offset.date, lockFreed: true, lockDay: lock, offsetCut: true });
      }
      return;
    }
    let take = Math.min(amount, a.left, b.left);
    if (lock && a.date <= lock && lockCaps?.has(`off:${offset.id}`)) take = Math.min(take, linkCap({ id: `off:${offset.id}` }, a));
    else if (lock && a.date <= lock && !lockCaps) lockLinks.push({ id: `off:${offset.id}`, targetKey: a.key, lock });
    if (take > 0) {
      for (const doc of [a, b]) markOnCard(doc, take);
      close(a, payer, take, "offset");
      close(b, payer, take, "offset");
      lockTook(`off:${offset.id}`, a, take);
    }
  };
  // 1: faturaya bağlı ödemeler; 1c kart tahsilatı (taksitli faturanın kart tahsilatı da faturaya bağlı ödemedir); en son iadelerin asıl faturaya mahsubu (K1: "iadeler bağlı
  // ödemelerden SONRA").
  // §19.2 (P-2 / BULGU-1): iadenin asıl faturaya mahsubu (sıra 4) faturanın Mevcut Borç kartlarınca TUTULAN kısmına dokunmaz — tutulan = kartın ön geçişteki kapsamı (forced; kartın açıldığı
  // andaki tutarla) − o faturanın iadelerinin o karttan kestiği tutar, kartın kapasitesiyle sınırlı. Yalnız iadesi o kartı kesmiş (kart, fatura) çiftlerinde; iadenin mahsup edilemeyen kalanı bağsız
  // alacaktır (carinin avansı — kapama defterinin 'excess'i). Kesintisiz girdide boş (davranış aynen).
  const holds = new Map();
  // 2.5.0 İzleyen tur 4 (docs/erp/C7B-FATURA-TASARIM.md §22 — S255 = A, kullanıcı 22.11.2026; kullanıcının 14.11 06:31 kuralıyla öneri uygulandı: "bağlı tahsilat önce faturanın GÖSTERİLEN açığını
  // (kartın almadığı kısım) kapatır; fazlası S230 = A'nın sözüyle 'carinin vadesi en önce gelen açık borcuna' (tek kuyruk) gider"): faturaya BAĞLI ödeme (sıra 3 — peşin, Kapatılacak Fatura,
  // faturanın Tahsilat Ekle'si, faturaya bağlı çek / senet / ciro) faturanın Mevcut Borç kartlarınca TUTULAN kısmına dokunmaz — tutulan = yukarıdaki ile AYNI ölçü (kartın ön geçişte tükettiği − o
  // faturanın iadelerinin o karttan kestiği, kapasiteyle sınırlı), kesinti olsun olmasın. Ön geçiş yoksa (bağ karttan önce yazılmış) boş: davranış AYNEN.
  const linkHolds = new Map();
  // S-258-9 = A, S-258-62 = A: Mahsup Et'in kart dışındaki açığı aşan payı faturanın kartındaki taksitleri kapatmıştır; o pay artık kartça tutulan kısım değildir. Sayılınca sonraki iadenin payı açıkta
  // kalıyor, müşterinin başka kartını kapatıyordu.
  const offsetOn = new Map();
  const markOnCard = (doc, take) => {
    const cut = cutList.reduce((sum, row) => (row.original === doc.invoiceId ? sum + [...row.cuts.values()].reduce((a, b) => a + b, 0) : sum), 0);
    const share = Math.min(linkHolds.get(doc.key) || 0, take - Math.max(0, doc.left - (linkHolds.get(doc.key) || 0) - cut));
    if (share > 0) offsetOn.set(doc.key, (offsetOn.get(doc.key) || 0) + share);
  };
  if (forced) {
    const cutBy = new Map();
    for (const row of cutList) for (const [planId, value] of row.cuts) cutBy.set(`${planId}|${row.original}`, (cutBy.get(`${planId}|${row.original}`) || 0) + value);
    for (const [planId, plan] of forced) {
      const card = cards.get(planId);
      if (!card || card.kind !== "cover") continue;
      const base = card.capacity0 ?? card.installments.reduce((sum, inst) => sum + inst.amount, 0);
      let room = Math.min(card.coverTotal, base + (extraCap?.get(planId) || 0));
      for (const entry of plan.entries || []) {
        if (!(room > 0)) break;
        const target = itemByKey.get(entry.key);
        const cut = target?.kind === "invoice" ? cutBy.get(`${planId}|${target.invoiceId}`) || 0 : 0;
        const use = Math.min(room, Math.max(0, entry.take - cut));
        if (cut > 0 && use > 0) holds.set(target.key, (holds.get(target.key) || 0) + use);
        if (target?.kind === "invoice" && use > 0) linkHolds.set(target.key, (linkHolds.get(target.key) || 0) + use);
        room -= use;
      }
    }
  }
  // §22: kartça tutulan faturada bağlı ödeme ile iadenin mahsubu YAZIM SIRASIYLA (kayıt anı — yazma yolları iadenin kart küçültmesini o anki kapama defterinden ölçer): iadeden SONRA yazılmış bağlı
  // ödeme iadeden sonra ayrılır (iade kart dışındaki açığı önce kapatmıştır — S239); öncekiler sıra 3'te. Kartça tutulmayan faturada K1 sırası AYNEN (bağlı ödemeler önce, iadeler sonra).
  // (Kayıt anı haritası yalnız kartça tutulan faturanın iadesi varken ve girdi başına bir kez kurulur — queueOnce bir carinin kuyruğunda birçok kez koşar; ders 47.)
  const firstReturn = new Map();
  const bornAt = linkHolds.size && linkList.some(link => link.order === 4 && linkHolds.has(link.targetKey)) ? bornOnce(input) : null;
  if (bornAt) {
    for (const link of linkList) {
      if (link.order !== 4 || !linkHolds.has(link.targetKey)) continue;
      const when = bornAt(link.from.line);
      if (!firstReturn.has(link.targetKey) || when < firstReturn.get(link.targetKey)) firstReturn.set(link.targetKey, when);
    }
  }
  const deferred = link => link.order === 3 && firstReturn.has(link.targetKey) && bornAt(link.from.line) > firstReturn.get(link.targetKey);
  // S-258-9 = A: aynı sıra Mahsup Et'te de. İadeden sonra yazılmış mahsup iadeden sonra ayrılır: iade kart dışındaki açığı kapatmıştır, mahsup faturanın kendi kartından düşer. Önce ayrılınca iadenin payı
  // açıkta kalıyor, müşterinin başka kartını kapatıyordu.
  const lateOffset = offset => [offset.invoiceId, offset.counterType === "invoice" ? offset.counterId : ""].some(id => firstReturn.has(`inv:${id}`) && String(offset.createdAt || offset.date || "") > firstReturn.get(`inv:${id}`));
  for (const offset of offsets) if (!lateOffset(offset)) applyOffset(offset);
  const capped = new Set();
  // S-258-62 = A: Mevcut Borç kartı açıldıktan sonra yazılmış, asıl faturası hiçbir kartta olmayan iade. Para, ödendiği gün sayıldığı borçta kalır; iadenin karşılıksız bıraktığı kısım iade günü serbest
  // kalır ve o gün açık olan, vadesi önce gelen borca geçer (returnLate). Karttaki faturanın iadesi yukarıdaki kesim kayıtlarıyla.
  const inCards = key => Boolean(forced) && [...forced.values()].some(plan => plan.entries.some(entry => entry.key === key) || plan.whole?.has(key));
  const isLateReturn = (link, target) => {
    const note = byId.get(link.from.line?.sourceId || "");
    if (note?.kind !== "sale_return" || note.coverCuts || note.ownCuts || note.heldCuts || note.keptCovers || target.kind !== "invoice" || byId.get(target.invoiceId)?.planId || inCards(target.key)) return false;
    return [...cards.values()].some(card => card.kind === "cover" && String(card.at || "") < String(link.from.recorded || ""));
  };
  // 2.5.2 UD #4586 (yukarıdaki sıra 4 dalı): kuralına giren iadenin faturanın KENDİ kartına uzantısı — açık taksitler S2 sırasıyla (vade ↑, en eski taksit); her taksit AYRI kilit
  // duyarlı bağ (1c'deki kart tahsilatının taksit bağı gibi): ilk geçişte kartın BÜTÜN taksitleri ölçüme yazılır, sınırlı geçişte bağ taksitin kilit anındaki açığını aşmaz (linkCap —
  // kilit anında bağsız tahsilatın kapattığı taksit yerinde kalır; S-T4-1 = A, S-KLDK-2 = A); sınırla kesilen pay bağsız dağılır (lockFreed). Artan bağsız (K1: en eski açık borç).
  // Faturanın kendi kartı yoksa (kapsayan Mevcut Borç kartı — S-KLDK-2 = A) uzantı YOK; carinin başka hiçbir kartına uzanmaz.
  // Faturanın KENDİ kartı: arşiv başvurusu varsa (devirli dosya) başvurudaki faturanın yeni yıla taşınan kartı (archive_refs plans / invoice_id — kapsayan Mevcut Borç kartının başvurusu
  // yoktur); yoksa canlı faturanın kartı (kind "own", aynı fatura). Bulunamazsa null.
  const ownCardOf = (link, target) => {
    if (link.archive) return cards.get(archived?.cards.get(link.archive.id) || "") || null;
    const card = target ? cards.get(byId.get(target.invoiceId)?.planId || "") : null;
    return card && card.kind === "own" && card.invoiceId === target.invoiceId ? card : null;
  };
  // S-258-76 = A: faturanın kendi kartı yoksa, o faturayı içine almış Mevcut Borç kartları. Kilit yokken iade onları keser (S-258-62 = A; routes/plans.mjs cutOwnCover), kilitten sonra gelen iade
  // aynı taksitleri kapatır. Kart başka borç da taşıyorsa iade taksitlerden en çok faturanın taksitlere bölünmüş payı kadar düşer (S-258-125 = A; coverShare). Kartın borcu belli değilse boş: iadenin artanı bağsız dağılır.
  const coverShare = new Map();
  const ownCoversOf = target => {
    const holders = [...(target ? forced || [] : [])].map(([planId, plan]) => ({ card: cards.get(planId), guess: plan.guess, parts: [...plan.entries.map(({ key, take }) => [key, take]), ...(plan.whole || [])] })).filter(({ card, parts }) => card?.kind === "cover" && parts.some(([key]) => key === target.key));
    if (holders.some(({ guess }) => guess)) return [];
    for (const { card, parts } of holders) {
      const id = `${card.planId}|${target.key}`;
      if (coverShare.has(id) || parts.every(([key]) => key === target.key)) continue;
      // Taksitlerin aldığı paylar sırayla; taksitleri aşanı bölünmemiş kısımdır. Paylar kartın açıldığı andadır: önceki iadelerin kestiği tutar toplama geri eklenir, faturanın kendi iadeleri kendi payından düşer.
      const cuts = returnCutsOf(input).filter(row => row.cuts.has(card.planId));
      let room = card.installments.reduce((sum, inst) => sum + inst.amount, 0) + cuts.reduce((sum, row) => sum + row.cuts.get(card.planId), 0);
      let share = 0;
      for (const { key, take } of forced.get(card.planId).entries) {
        const part = Math.min(take, room);
        room -= part;
        if (key === target.key) share += part;
      }
      coverShare.set(id, Math.max(0, share - cuts.reduce((sum, row) => (row.original === target.invoiceId ? sum + row.cuts.get(card.planId) : sum), 0)));
    }
    return holders.map(({ card }) => card);
  };
  const ownCardsOf = (link, target) => {
    const own = ownCardOf(link, target);
    return own ? [own] : ownCoversOf(target);
  };
  // Uzantı bağının sınırı: taksitin kilit anındaki açığı = tutar − kilit gününe kadar bağsız kapanan (ölçüm; S-T4-1 = A) − bu geçişte kilit duyarlı bağların aldığı. linkCap'in "kilit duyarlı
  // OLMAYAN kapatıcılar" payı (caps.fixed) burada DÜŞÜLMEZ: kart taksitini sıra 4'ten önce kapatan kilit duyarsız kapatıcılar (kilitten önceki kart tahsilatı) bu geçişte de taksitin
  // Kalan'ında zaten düşülüdür (free), sıra 4'ten sonra taksiti kapatan kilit duyarsız kapatıcı yoktur (geç sıra 3 / POS komisyonu faturaya, bağsız dağılım "auto"); ölçüm geçişindeki payı ise
  // kartın kilitten SONRAKİ tahsilat havuzunun (1c) ölçüme yazılmamış taksitlere geçici kapanışıdır — devirli dosyada kartın K'deki ödemesi (devir açılışı, K+1 günlü) böyledir: ölçümde
  // 01.03'ü "kapatıyor", sınırlı geçişte 01.02'yi; düşülseydi iade en eski açık taksit (01.03) yerine 01.04'ü kapatırdı (S-KS35-2 = A "en eski taksitten").
  const ownReturnCap = (id, inst) => {
    const closedByL = lockCaps.get(id);
    if (closedByL === null) return 0; // ölçüm geçişi: bağ serbest
    return Math.max(0, inst.amount - closedByL - (inst.lockTaken || 0));
  };
  let ownCoverRest = false; // iadenin kestiği kartlardan birinin bölünmemiş kısmı var (runQueue)
  const ownReturnLinks = (link, own, lock) => {
    const ordered = own.flatMap(card => card.installments).sort(s2);
    const covers = own.some(card => card.kind === "cover");
    if (covers) ownCoverRest = true;
    if (!lockCaps && !link.ownLockPushed) for (const inst of ordered) lockLinks.push({ id: `${link.id}:${inst.key}`, targetKey: inst.key, lock, before: covers ? link.from.recorded : "" });
    // 2.5.3 P1: kayıtlı iadenin kaydındaki taksiti kartta artık YOKSA (Otomatik Dağıt / taksit silme yeni taksitler yazdı) o kısım kaydı olmayan iade gibi en eski açıktan (heldMissing).
    let cap = link.heldDone ? link.heldMissing || 0 : Infinity;
    for (const inst of ordered) {
      if (!(link.from.left > 0) || !(cap > 0)) break;
      const share = `${inst.planId}|${link.targetKey}`;
      const free = Math.min(inst.left, link.from.left, cap, coverShare.get(share) ?? Infinity);
      if (!(free > 0)) continue;
      const id = `${link.id}:${inst.key}`;
      const take = lockCaps?.has(id) ? Math.min(free, ownReturnCap(id, inst)) : free;
      close(inst, link.from, take, "linked");
      lockTook(id, inst, take);
      cap -= take;
      if (coverShare.has(share)) coverShare.set(share, coverShare.get(share) - take);
      if (take < free) link.from.lockFreed = true;
    }
  };
  const invoiceLinks = (order, { late = false } = {}) => {
    for (const link of linkList) {
      if (link.order !== order) continue;
      if (order === 3 && deferred(link) !== late) continue;
      const target = link.targetKey ? itemByKey.get(link.targetKey) : null;
      // 2.5.2 UD #4586 (BM-UD4586-DVR-1 = A): asıl faturanın günü — arşiv başvurusunda faturanın kendi günü, yoksa hedefin günü (ölçü aynı: asıl fatura ≤ kilit).
      const originDay = link.archive?.date || target?.date || "";
      if (!target && order === 4 && link.archive) {
        // Devirli dosyada K'de kapanmış faturaya iade ('' + arşiv başvurusu): kapatılacak kalem YOK; yalnız uzantı (aynı kural ve ölçü — aşağıdaki sıra 4 dalı).
        const lock = link.lockable && returnWrittenLocked(link, { date: originDay }) ? bondLock(link.from.date) : "";
        if (lock && originDay <= lock && link.writeLock === undefined && (!link.heldDone || link.heldMissing > 0)) ownReturnLinks(link, ownCardsOf(link, null), lock);
        continue;
      }
      if (!target || target === link.from) continue;
      const lock = link.lockable && returnWrittenLocked(link, target) ? (order === 3 ? bagLock : bondLock)(link.from.date) : "";
      if (order === 4 && !(lock && target.date <= lock) && isLateReturn(link, target)) {
        link.from.returnTo = target;
        continue;
      }
      // §19.2 (sıra 4) / §22 (sıra 3): kartça tutulan kısım. Sıra 3 bağı tutulan yüzünden kesildiyse aynı faturada sıra 4 de onu korur (iade kartın kısmını kapatmasın — kart para dışı kırpılırdı).
      const held = order === 4 ? Math.max(0, Math.max(holds.get(target.key) || 0, capped.has(target.key) ? linkHolds.get(target.key) || 0 : 0) - (offsetOn.get(target.key) || 0)) : order === 3 ? linkHolds.get(target.key) || 0 : 0;
      const avail = Math.max(0, Math.min(target.left - held, link.from.left));
      // Tutulan kısım yüzünden mahsup edilemeyen pay faturayı AŞAN ödeme değildir (iadenin kendi açığı — carinin avansı; bağlı ödemede kuyrukta bağsız dağılan pay).
      const blocked = Math.min(target.left, link.from.left) - avail;
      if (order === 3 && blocked > 0) capped.add(target.key);
      let take = avail;
      if (lock && target.date <= lock) {
        // 2.5.2 KİLİT TUR 4b-2 — S-KLDK-2 = A (kullanıcı 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — "kilitten SONRA kilitli dönemdeki faturaya bağlı iade, kilitten sonra
        // bağlanan tahsilat gibi — S-T4-1 = A çizgisi: kilit anındaki kapanış yerinde kalır, iadenin tutarı bağsız gibi en eski borca"): iadenin asıl faturaya mahsubu (sıra 4) da kilit anındaki
        // açığı faturanın Mevcut Borç kartlarınca TUTULMAYAN kısmından ölçer (sıra 3 ile AYNI ölçü — linkHolds; kartın tuttuğu kısım kilit anında kartın kapanışıdır). Önceden sıra 4'te 0
        // geçiyordu: kilitli dönemde bağsız tahsilatla kapanmış gösterilen açığı iade yeniden kapatıyor, bağsız tahsilat kartın taksitine kayıyordu (SKF2 300 açık, kart ödenen 300).
        if (lockCaps?.has(link.id)) take = Math.min(take, linkCap(link, target, order === 3 ? held : linkHolds.get(target.key) || 0));
        else if (!lockCaps) lockLinks.push({ id: link.id, targetKey: target.key, lock });
      }
      close(target, link.from, take, "linked");
      lockTook(link.id, target, take);
      if (take < avail) link.from.lockFreed = true; // karar (3): kilitli dönemde bağsız kapanmış hedef açılmaz, bağın o kısmı bağsız dağılır
      // 2.5.2 UD #4586 — S-UD4586-1 = A (KULLANICI 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ...") + S-KS35-2 = A ("iade L itibarıyla açık kısmı en eski taksitten kapatır"): kuralına
      // giren iade (işaretli — returnBondGate işaret 1 → writeLock yok; asıl fatura ≤ L; güncel kilit zinciri — yukarıdaki `lock`) faturanın kalemi kapandıktan sonra faturanın KENDİ
      // kartının açık taksitlerini kapatır (ownReturnLinks). Kart küçülmediği için (routes/invoices.mjs ownTarget) iadenin kart kısmı kaleme sığmıyordu: müşterinin daha eski açık
      // borcu varsa önce o kapanıyor, faturada hayalet açık taksit kalıyordu (K2: gecikmiş 1.000 → 700; B2: 700 → 400).
      if (order === 4 && lock && originDay <= lock && link.writeLock === undefined && (!link.heldDone || link.heldMissing > 0)) ownReturnLinks(link, ownCardsOf(link, target), lock);
      // 2.5.1 KİLİT PAKETİ TUR 2 — BM (d) (karar 28 = A "program bunu KAYITTA yazar"): faturaya bağlı ödemenin (sıra 3) kilit sınırıyla KESİLEN kısmı hem ödeme satırında hem bağlanan
      // faturada izlenir (yalnız sınırlı geçişte — ölçüm geçişi bağı serbest bırakır; kesinti = alabileceği − aldığı).
      if (order === 3 && take < avail && lockCaps?.get(link.id) !== null && lockCaps?.has(link.id)) {
        const cutAmount = avail - take;
        link.from.lockCut = (link.from.lockCut || 0) + cutAmount;
        (target.lockCuts ||= []).push({ payer: link.from, amount: cutAmount });
        // 2.5.3 G1b — B1 (B 179; dk-g1 B1): kesintinin kilit günü ödeme kaleminde — fatura satırının notu faturanın KART payının o gün açık olup olmadığını okur (assemble).
        link.from.lockCutDay = lock;
      }
      // Faturaya bağlı ödemenin faturayı aşan kısmı (v2.1.0 "excess"; bağsız dağılır).
      if (link.from.left - Math.max(0, blocked) > 0) target.linkOverflow = (target.linkOverflow || 0) + link.from.left - Math.max(0, blocked);
    }
  };
  invoiceLinks(3);
  // K-b / KS8.1: bağsız paranın iadenin geri ödemesi sayılan parçaları (implicitRefunds) — açık bağdan ve faturaya bağdan SONRA, iadenin asıl faturaya mahsubundan ÖNCE.
  if (pieces?.size) {
    for (const item of items) {
      const list = item.lineId ? pieces.get(item.lineId) : null;
      if (!list) continue;
      for (const piece of list) noteLink({ from: item, noteKey: piece.noteKey, cap: piece.amount });
    }
  }
  // 2.5.3 P1 — S-DKUD4586E-1 öneri A (2.5.3 kuralı; KB-1 'SÜRÜCÜ İÇİN' / 1.1) + S-FARK251-1 = B: kuralına giren iadenin KESİM KAYDI (iade belgesinin ödeme alanı heldCutItems —
  // { [kart]: [{ id, take }] }; iade YAZILDIĞI ANDA routes/invoices.mjs captureHeld yazar, iptal / tahsilat silme / kilit değişimi DEĞİŞTİRMEZ). Dağıtım sırası: kayıtlı iadeler (kaydın
  // taksitlerine, yazım sırasıyla) → kartın kendi tahsilatları (1c) → kaydı olmayan iade (sıra 4 uzantısı, en eski açık). Kayıtlı iadenin kaydını aşan kısmı uzantıya GİRMEZ (tek kaynak, geri
  // düşme yok — artan faturaya / bağsız); YALNIZ kayıttaki taksit kartta artık yoksa (Otomatik Dağıt / taksit silme yeni taksit yazdı — heldMissing) o kısım kaydı olmayan iade gibi en eski açıktan. Kilit ölçüsü uzantıyla AYNI (bağ kimliği, ownReturnCap; ölçüm geçişinde kartın bütün taksitleri yazılır). Kural yalnız GÜNCEL kilitle (kilit kalkınca kart
  // kayıttan küçülür — routes/invoices.mjs relockOwnCards; uzantı ve bu geçiş yok).
  const heldOf = link => {
    if (link.order !== 4) return null;
    const raw = byId.get(link.from.line?.sourceId || "")?.heldCuts;
    if (!raw) return null;
    try {
      const value = typeof raw === "string" ? JSON.parse(raw) : raw;
      return value && typeof value === "object" ? value : null;
    } catch {
      return null;
    }
  };
  for (const link of linkList) {
    const held = heldOf(link);
    if (!held) continue;
    const target = link.targetKey ? itemByKey.get(link.targetKey) : null;
    if (!target && !link.archive) continue;
    if (target === link.from) continue;
    const originDay = link.archive?.date || target?.date || "";
    const lock = link.lockable && returnWrittenLocked(link, target || { date: originDay }) ? bondLock(link.from.date) : "";
    if (!(lock && originDay <= lock && link.writeLock === undefined)) continue;
    const card = ownCardOf(link, target);
    const list = card ? held[card.planId] : null;
    if (!Array.isArray(list)) continue;
    link.heldDone = true;
    if (!lockCaps) {
      for (const inst of [...card.installments].sort(s2)) lockLinks.push({ id: `${link.id}:${inst.key}`, targetKey: inst.key, lock });
      link.ownLockPushed = true;
    }
    const byItem = new Map(card.installments.filter(inst => inst.itemId).map(inst => [inst.itemId, inst]));
    link.heldMissing = 0;
    for (const row of list) {
      if (!(link.from.left > 0)) break;
      const inst = byItem.get(String(row?.id || ""));
      if (!inst) {
        link.heldMissing += cents(row?.take);
        continue;
      }
      const free = Math.min(inst.left, link.from.left, cents(row.take));
      if (!(free > 0)) continue;
      const id = `${link.id}:${inst.key}`;
      const take = lockCaps?.has(id) ? Math.min(free, ownReturnCap(id, inst)) : free;
      close(inst, link.from, take, "linked");
      lockTook(id, inst, take);
      if (take < free) link.from.lockFreed = true;
    }
  }
  // 1c: kart tahsilatı / iadesi / Kartı Kapat kalanı — kartın vadesi ilk gelen açık taksitinden (M1e); taksitli faturanın kartında fazla önce faturanın kendisine (kart
  // iadeyle küçülmüş olsa da kart tahsilatı faturaya bağlı ödemedir — v2.1.0 K1), kalan fazla kartın son ödeme gününde bağsız alacak.
  for (const card of cards.values()) {
    if (!card.payments.length) continue;
    const ordered = [...card.installments].sort(s2);
    // Ç5-B tur 2a (O-2 kök nedeni): "Hangi Taksite" bağı (plan_entries.item_id) karar (2) bağıdır — bağlı tahsilat önce KENDİ taksitini kapatır, artanı kartın öbür
    // tahsilatlarıyla vade sırasına girer (kartın kendi hesabı lib/plans.mjs allocate ile aynı sıra). Önceden kuyruk bağı yok sayıyordu: kart ekranı (GET) bağlı tahsilattan
    // sonra seçilen taksiti açık, ilk taksiti kapalı gösteriyordu (yazım yanıtı kartın kendi hesabıydı — O-2).
    const byItem = new Map(card.installments.map(inst => [inst.itemId || "rest", inst])); // "rest": yalnız devrin türü yazılı açılışı (openingParts)
    const targets = [];
    for (const p of card.payments) {
      const inst = p.amount > 0 && p.line.itemId ? byItem.get(p.line.itemId) : null;
      if (!inst) continue;
      const own = { key: `card:${card.planId}:${p.line.id}`, lineId: `card:${card.planId}`, line: { id: p.line.id, date: p.line.date, label: p.line.label || "Taksit Tahsilatı", note: p.line.note || "", method: p.line.method || "" }, left: p.amount, closures: [], date: p.line.date, ...(p.line.devirKapanis ? { devirKapanis: p.line.devirKapanis } : {}) };
      let take = Math.min(inst.left, p.amount);
      const lock = bagLock(p.line.date);
      const linkId = `card:${card.planId}:${inst.key}:${p.line.id}`;
      if (lock && inst.date <= lock) {
        if (lockCaps?.has(linkId)) take = Math.min(take, linkCap({ id: linkId }, inst));
        else if (!lockCaps) lockLinks.push({ id: linkId, targetKey: inst.key, lock });
      }
      close(inst, own, take, "linked");
      lockTook(linkId, inst, take);
      p.targeted = take;
      targets.push({ p, inst, own });
    }
    // Ç5-B tur 2a (komşu cheques-overview "karşılıksız çek taksiti yeniden açar"): kartın tahsilat havuzu eksiye düşerse (iade / karşılıksız çekin ters kaydı bağlı
    // tahsilattan çok) bağlı paylar EN YENİ taksitten geriye azalır — lib/plans.mjs allocate kural 3 ile aynı; kalan eksi Taksit İadesi kalemidir.
    const poolOf = payments => payments.reduce((sum, p) => sum + p.amount - (p.targeted || 0), 0);
    const takeBack = (pool, undoLock = false) => {
      if (!(pool < 0) || !targets.length) return pool;
      const pos = new Map(ordered.map((inst, index) => [inst, index]));
      const newestFirst = targets.map((t, index) => ({ ...t, index })).sort((a, b) => pos.get(b.inst) - pos.get(a.inst) || b.index - a.index);
      for (const t of newestFirst) {
        if (pool >= 0) break;
        const cut = Math.min(t.p.targeted, -pool);
        if (!(cut > 0)) continue;
        const forward = t.inst.closures.find(c => c.payer === t.own);
        const reverse = t.own.closures.find(c => c.payer === t.inst);
        forward.amount -= cut;
        reverse.amount -= cut;
        if (!(forward.amount > 0)) t.inst.closures.splice(t.inst.closures.indexOf(forward), 1);
        if (!(reverse.amount > 0)) t.own.closures.splice(t.own.closures.indexOf(reverse), 1);
        t.inst.left += cut;
        t.own.left += cut;
        t.p.targeted -= cut;
        pool += cut;
        if (undoLock && lockCaps?.has(`card:${card.planId}:${t.inst.key}:${t.p.line.id}`)) t.inst.lockTaken = Math.max(0, (t.inst.lockTaken || 0) - cut);
      }
      return pool;
    };
    // 2.5.3 P345e (S-DKP345B-1 = A, F-4 = A "devirli = devirsiz"; S-P345F-1 = A: yalnız şüpheli payı olan devir kartında): kartın açılışı K'de kapanmış payıdır, yeni yılın iadesi ya da karşılıksız
    // çeki ondan düşmez — havuz açılışsız ölçülür, eksisi yeni yılın bağlı tahsilatından geri alınır. Geri alınan payın kilit sınırına yazdığı da silinir (yoksa açılış o taksiti bayat sınırla keserdi).
    if (card.places) takeBack(poolOf(card.payments.filter(p => !p.line.devirOpening)), true);
    const net = takeBack(poolOf(card.payments));
    const last = card.payments.filter(p => p.amount > 0).at(-1)?.line || card.payments.at(-1).line;
    // Bağlı tahsilatın kilitle kesilen ya da taksitini aşan payı kartın öbür tahsilatlarına katılır. 2.5.1 S-T4-1-K = A: havuzun bağ günü havuzdaki en geç tahsilatın TARİHİ (önceden
    // en geç yazım / bağ anı).
    const lock = bagLock(card.payments.reduce((max, p) => {
      const when = p.targeted !== undefined ? String(p.line.date || "") : "";
      return when > max ? when : max;
    }, String(last.date || "")));
    // Bağlı tahsilat varken (karar (3) ölçümü): ölçüm geçişinde bağlı tahsilatın kilitle kesilen payı kartın öbür tahsilatlarına katılır — o pay da kilitli dönemde bağsız
    // kapanmış taksiti yeniden açmasın diye kartın kilitli dönemdeki BÜTÜN taksitleri ilk geçişte ölçüme yazılır (yalnız ulaşılanlar değil).
    if (lock && !lockCaps && card.payments.some(p => p.targeted !== undefined)) for (const inst of ordered) if (inst.date <= lock) lockLinks.push({ id: `card:${card.planId}:${inst.key}`, targetKey: inst.key, lock });
    // 2.5.3 P1c (KS42-2 = A / KS43-2 = A): bölünmesi kayıtlı hareketin karta bağlanmayan kısmı (yazıldığı anda avans) taksitlere girmez — doğrudan kartın fazlası.
    let splitOut = 0;
    if (splits.size && net > 0) {
      for (const p of card.payments) {
        const bound = p.amount > 0 ? splits.get(String(p.line.id || "")) : undefined;
        if (bound !== undefined) splitOut += Math.max(0, p.amount - (p.targeted || 0) - bound);
      }
      splitOut = Math.min(splitOut, net);
      if (splitOut > 0) card.splitOut = splitOut;
    }
    if (net > 0) {
      const payer = { key: `card:${card.planId}`, lineId: `card:${card.planId}`, line: { id: last.id, date: last.date, label: last.label || "Taksit Tahsilatı", note: last.note || "", method: last.method || "" }, left: net - splitOut, closures: [], date: last.date };
      // S-258-64 = A: taksitlere bölünmemiş kısım, borcun kendi vadesinde duran bir taksit gibi sıradadır. Payı burada ayrılır, alındığı gün o borcu kapatır (arrive).
      const whole = (prepaid?.get(card.planId)?.whole || []).map(part => ({ ...part }));
      const toWhole = vade => {
        while (whole.length && whole[0].vade <= vade && payer.left > 0) {
          const from = net - splitOut - payer.left;
          const take = Math.min(whole[0].amount, payer.left);
          payer.left -= take;
          whole[0].amount -= take;
          if (!(whole[0].amount > 0)) whole.shift();
          (card.wholePaid ||= []).push([from, from + take]);
        }
      };
      for (const inst of ordered) {
        toWhole(inst.vade);
        if (!(payer.left > 0)) break;
        let take = Math.min(inst.left, payer.left);
        const linkId = `card:${card.planId}:${inst.key}`;
        if (lock && inst.date <= lock) {
          if (lockCaps?.has(linkId)) take = Math.min(take, linkCap({ id: linkId }, inst));
          else if (!lockCaps && !lockLinks.some(link => link.id === linkId)) lockLinks.push({ id: linkId, targetKey: inst.key, lock });
        }
        close(inst, payer, take, "linked");
        lockTook(linkId, inst, take);
      }
      toWhole("\uffff");
      // Bölünmemiş kısma düşen pay, onu taşıyan tahsilatların günleriyle (önce alınan, önce vadesi gelen kısma).
      let paidFrom = 0;
      for (const p of card.wholePaid ? card.payments : []) {
        const free = p.amount > 0 ? Math.min(p.amount - (p.targeted || 0), splits.get(String(p.line.id || "")) ?? Infinity) : 0;
        if (!(free > 0)) continue;
        const amount = card.wholePaid.reduce((sum, [from, to]) => sum + Math.max(0, Math.min(to, paidFrom + free) - Math.max(from, paidFrom)), 0);
        paidFrom += free;
        const day = p.line.date > card.date ? p.line.date : card.date;
        if (amount > 0) add({ key: `card-whole:${card.planId}:${p.line.id}`, kind: "payment", fromCard: card.planId, recorded: String(p.line.at || ""), lineId: `card:${card.planId}`, line: { ...p.line, label: p.line.label || "Taksit Tahsilatı" }, sign: -1, side: "r", due: false, role: { recvDue: false, recvPay: true, payDue: false, payPay: false }, amount, date: day, vade: day, at: String(p.line.at || ""), rank: rank.get(p.line.id) ?? 0, cls: 2, born: day });
      }
      if (payer.left > 0 && card.kind === "own" && card.invoiceId) {
        const doc = itemByKey.get(`inv:${card.invoiceId}`);
        if (doc && doc.left > 0) close(doc, payer, Math.min(doc.left, payer.left), "linked");
        if (doc && payer.left > 0) doc.linkOverflow = (doc.linkOverflow || 0) + payer.left;
      }
      payer.left += splitOut;
      card.paidByCard = net - payer.left;
      if (payer.left > 0) add({ key: `card-excess:${card.planId}`, kind: "payment", fromCard: card.planId, recorded: String(last.at || ""), lineId: `plan-excess:${card.planId}`, line: { ...last, id: `plan-excess:${card.planId}`, label: "Taksit kartından artan ödeme" }, sign: -1, side: "r", due: false, role: { recvDue: false, recvPay: true, payDue: false, payPay: false }, amount: payer.left, date: last.date, vade: last.date, at: String(last.at || ""), rank: rank.get(last.id) ?? 0, cls: 2, born: last.date });
    } else if (net < 0) {
      // Ç5-B tur 2a (O-3; S1 "vadesiz kalemin vadesi işlem günü"): Taksit İadesi kaleminin günü son İADENİN günüdür (önceden son tahsilatın günüydü — kalem iadeden önce
      // gecikmiş görünebiliyordu).
      const back = card.payments.filter(p => p.amount < 0).at(-1)?.line || last;
      card.back = add({ key: `card-back:${card.planId}`, kind: "due", planId: card.planId, lineId: `plan-back:${card.planId}`, line: { ...back, id: `plan-back:${card.planId}`, label: "Taksit İadesi" }, sign: 1, side: "r", due: true, role: { recvDue: true, recvPay: false, payDue: false, payPay: false }, amount: -net, date: back.date, vade: back.date, at: String(back.at || ""), rank: rank.get(back.id) ?? 0, cls: 0, born: back.date });
      card.paidByCard = 0;
    }
  }
  invoiceLinks(4);
  // §22: kartça tutulan faturada iadeden SONRA yazılmış mahsuplar ve bağlı ödemeler.
  for (const offset of firstReturn.size ? offsets : []) if (lateOffset(offset)) applyOffset(offset);
  if (firstReturn.size) invoiceLinks(3, { late: true });
  // 1p: POS komisyonu yalnız bağlandığı komisyon faturasına.
  for (const link of linkList) {
    if (link.order !== 5) continue;
    const target = itemByKey.get(link.targetKey);
    if (target) close(target, link.from, Math.min(target.left, link.from.left), "linked");
  }
  // implicitRefunds 2. geçiş: karşı tarafın açık iadeleri bağsız paranın tarafında, kendi tarihleriyle yükümlülük gibi sıraya girer (yalnız bağsız para kapatır).
  if (pseudo) for (const row of pseudo) add({ key: `pseudo:${row.noteKey}`, kind: "pseudo", noteKey: row.noteKey, lineId: "", line: null, sign: row.side === "r" ? 1 : -1, side: row.side, due: true, role: {}, amount: row.amount, date: row.date, vade: row.date, at: row.at, rank: row.rank, cls: 0, born: row.date });
  // 2: bağsız dağılım — olay sırasıyla (karar (1)); kart açılışı (Mevcut Borç) o anda açık borçları S2 sırasıyla tüketir (M1e, K8-3).
  const events = [];
  // bothQueues'un ölçümü: iadenin kapattığı borç iade gününe dek ayrı kalemde açık durur (taksitli faturada iadenin kestiği taksitlerin vadesiyle).
  for (const [noteId, note] of input.timedReturns ? noteItems : []) {
    for (const { payer: home, amount } of note.closures.filter(c => c.reverse && c.mode === "linked" && c.payer?.due && c.payer.born < note.born)) {
      let rest = amount;
      const cuts = home.ownCard && home.kind === "invoice" ? ownCutsOf(input).filter(row => row.noteId === noteId).flatMap(row => row.list) : [];
      for (const [part, vade] of [...cuts.map(cut => [cents(cut?.take), cut?.dueDate]), [Infinity, home.vade]]) {
        const take = Math.min(rest, Math.max(0, part));
        if (!(take > 0)) continue;
        rest -= take;
        const { side, sign, role, date, at, rank: order, born, cls } = home;
        const item = add({ key: `returned:${noteId}:${events.length}`, kind: "returned", home, lineId: "", line: null, side, sign, role, due: true, amount: take, vade: vade || home.vade, date, at, rank: order, born, cls, sub: 1000 + events.length }); // aynı vadede önce faturanın kalan kısmı ödenir
        events.push({ type: "returned", item, date: note.born, at: note.at, sub: (note.sub || 0) - 1, cls: note.cls, rank: note.rank });
      }
    }
  }
  // S-258-7 = A: taksit indirimi aynı gün açılmış kartının açılışından SONRA gelir (kartın taksitlerinden düşer), aynı gün ondan önce alınmış paradan da sonra.
  const discountOf = item => (item.line?.origin === "account" ? input.discounts?.get(String(item.line.id)) : null) || null;
  for (const item of items) if (item.left > 0 && !(mode === "side" && item.linkedOnly)) events.push({ type: "item", item, date: item.born, at: item.at, sub: item.sub, ...(discountOf(item) ? { cls: 2, rank: Number.MAX_SAFE_INTEGER } : { cls: item.cls, rank: item.rank }) });
  // Kart açılışı gün içinde ÖDEME sınıfında, kayıt anıyla sıralanır (taksitleri hemen ardından, alt sıra 1…): aynı gün karttan ÖNCE yazılmış ödeme kartın tükettiği
  // borcu önce kapatır, sonra yazılan ödeme kartın taksitlerine düşer (v2.0.23 "kartın açıldığı ana kadar kaydedilmiş satırlar"; bulgu-223 3. tur).
  for (const card of cards.values()) if (card.kind === "cover") events.push({ type: "cover", card, date: card.date, cls: 2, at: card.at, rank: card.rank, sub: 0 });
  events.sort(eventOrder);
  const open = { netDebit: [], netCredit: [], rDue: [], rPay: [], pDue: [], pPay: [] };
  const listFor = (item, own) => {
    if (mode === "net") return own ? (item.sign > 0 ? open.netDebit : open.netCredit) : item.sign > 0 ? open.netCredit : open.netDebit;
    const s = item.side;
    if (own) return item.due ? open[`${s}Due`] : open[`${s}Pay`];
    return item.due ? open[`${s}Pay`] : open[`${s}Due`];
  };
  // Ç5-B tur 2b-2 — kartın taşıdığı borç (S110 = A, S120 = A; iş listesi D 11.11 03:15 / 06:35; tasarım §12): kartın açıldığı anda carinin açık borcu O (kartın
  // tüketebileceği kalemler + öbür kartların / taksitli faturaların açık taksitleri — "carinin açık borcu") kart tutarı T'den FAZLAYSA (1 kuruş da) kart KENDİ borcunu
  // taşır: satışla açılan kartta o satış (kartın anına kadar en son kaydedilen borç satırı, tutarı kartın açıldığı andaki tutara eşit stok satışı); elle kartta açık tutarı
  // T'ye eşit TEK elle borç (Borç Yaz / borçlu Açılış); öyle bir borç yoksa yalnız ELLE borçlar s2 sırasıyla (eskiden yeniye; vadesizde belge sırası — S125 = C) —
  // faturalar ve öbür kalemler kendi vadesiyle ayrı kalır. O ≤ T: eski kural (bütün açık borç s2 sırasıyla). Excel / Tablodan Aktar kartı kararların dışında (eski kural).
  // S123 / S124 = C (BİLİNEN SINIR): özel kural yok — elle borçların toplamı T'den azsa artan kapasite S101 / EK-2B 32 yoluyla; eşit birden çok elle borçta S120 kolu.
  const isElle = target => target.kind === "entry" && target.sign > 0 && target.line?.origin === "account";
  const DEBT_KINDS = new Set(["invoice", "entry", "stock", "bounce"]);
  // Ç5-B kapanış düzeltmesi (dar kontrol ORTA-1 — GERİLEME; S110 = A "stoktan satışta o satışı"; S133 = C): satışla açılan kartın KAYNAĞI kalıcı bilgidir — kartın
  // açılış kaydındaki satış kimliği (card.sale: stok hareketi; routes/plans.mjs saleSources — denetim izi). Kart o satışı HER KOŞULDA tanır: tutarı sonradan düzenlenmiş
  // (Tutarı Düzenle), iadeyle küçülmüş, araya başka borç yazılmış olsa da. Önceden tanıma "bugünkü tutar + iade kesintisi = satış tutarı" ya da "kayıt anı eşit" koşuluna
  // dayanıyordu: tutar düzenlenince ve gerçek (akan) saatte ikisi de tutmuyor, kart elle kola (S120) düşüp carinin elle borcunu içine alıyordu. Kaynağı bilinmeyen kart
  // (elle açılan; izi olmayan eski kart) aşağıdaki eski tanımada AYNEN kalır (S133 = C — BİLİNEN SINIR: elle kartın tutarı en son taksitsiz stok satışına eşitse sonuç
  // kayıt sırasına bağlı).
  // 2.5.0 İzleyen tur 2 (§20.2): kapsam seçimi TEK yardımcıda (lib/cover-scope.mjs chooseCover / ownSaleOf) — kapama defteri (lib/invoice-settle.mjs) aynı işlevi okur. Gövde buradan
  // AYNEN taşındı (satışın tanınması: v2.4.9 verisinde iade kesintisi kayıtlı değil — fikstür C; aynı kayıt anı da yeter).
  const coverGet = {
    left: target => target.left - (target.wholeHeld || 0), // 2.5.8: önceki kartın bölünmemiş kısmına ayrılmış pay hariç
    guessed: target => target.guessed,
    returned: target => target.returnedPart || 0,
    elle: isElle,
    stockSale: item => item.kind === "stock" && item.sign > 0 && !item.line?.stockReason,
    debt: item => item.sign > 0 && DEBT_KINDS.has(item.kind) && !item.ownCard,
    id: item => debtIdOf(item.key),
    sourceId: item => item.line?.sourceId,
    recorded: item => item.recorded,
    rank: item => item.rank,
    amount: item => item.amount,
  };
  const coverOf = card => ({ at: card.at, sale: card.sale || "", debt: card.debt, gross: card.coverGross, source: card.source || "" });
  const ownSaleOf = card => ownSaleBy(coverOf(card), items, coverGet);
  const moneyOn = debt => debt.closures.reduce((sum, c) => (!c.reverse && (c.mode === "auto" || c.mode === "locked") && c.payer?.kind === "payment" ? sum + c.amount : sum), 0);
  const coverEvent = (card, schedule) => {
    // Kartın taksitleri kuyrukta zaten (olay sırası); burada yalnız alttaki açık borçlar tüketilir.
    const pool = mode === "net" ? open.netDebit : open.rDue;
    pool.sort(s2);
    // Kartın tüketebileceği: kapsamı (kartın açıldığı andaki borç; iade kesintileri geri eklenmiş) ile kartın taksitlerinin (iade küçültmesi sonrası) küçüğü.
    const capacity = card.capacity0 ?? card.installments.reduce((sum, inst) => sum + inst.amount, 0);
    // §19.2: ön geçişte kartın o andaki tutarı = bugünkü taksitler + o andan sonra doğan iadelerin kesintisi (extraCap; asıl geçişte yok). Taksitler ve kırpma bugünkü kapasiteyle.
    const extra = extraCap?.get(card.planId) || 0;
    const cap = Math.min(card.coverTotal, capacity + extra);
    const overhang = Math.max(0, capacity - Math.min(card.coverTotal, capacity));
    // S101: önceki geçişin ölçtüğü ön ödeme ve kırpma bu geçişte kart tahsilatından ÖNCE yazıldı (prepay) — tüketilecek kısım ondan kalan.
    const preA = card.advance || 0;
    const preDebt = Math.max(0, (card.trimmed || 0) - overhang);
    let rest = cap - preA - preDebt;
    const consume = (target, limit) => {
      const take = Math.min(target.left, rest, limit);
      if (!(take > 0)) return;
      const beyond = () => Math.max(0, (target.wholeHeld || 0) - target.left);
      const before = beyond();
      target.left -= take;
      card.borrowed = (card.borrowed || 0) + beyond() - before; // 2.5.8: önce açılmış kartın bölünmemiş kısmına ayrılmış paydan alınan
      target.covered.set(card.planId, (target.covered.get(card.planId) || 0) + take);
      card.consumedFrom = card.consumedFrom || [];
      card.consumedFrom.push({ target, take });
      rest -= take;
    };
    // Karttan SONRA doğan borç (aynı gün sonra kesilen fatura, geriye tarihli borç) kapsanmaz — v2.0.23 kuralı (invoice-settle.mjs coverPlans / bornAt); kart kartı tüketmez.
    const eligible = target => target.kind !== "installment" && target.kind !== "plan-rest" && !(card.at && target.recorded && target.recorded > card.at);
    const candidates = pool.filter(eligible);
    // S-258-113 = A: karttan sonra büyüyen borcun artan kısmı kapsam kurulurken kenarda durur, sonunda borca döner.
    const grown = card.base && !card.debt ? candidates.map(target => [target, grownPart(card.base, debtIdOf(target.key), target.amount, target.left)]).filter(([, part]) => part > 0) : [];
    for (const [target, part] of grown) target.left -= part;
    if (card.coverGross > card.coverTotal) card.openCandidates = candidates;
    if (card.coverGross > card.coverTotal) card.openDebts = candidates.map(target => target.key); // taksitlere bölünmemiş kısım bu borçlarda durur (routes/plans.mjs trimCovers)
    const openDebt = candidates.reduce((sum, target) => sum + target.left, 0) + pool.filter(target => (target.kind === "installment" || target.kind === "plan-rest") && target.planId !== card.planId).reduce((sum, target) => sum + target.left, 0);
    // Kart açıldığında carinin bütün açık borcunu içine almışsa o borçların hepsi kartındır: stoktan iadenin küçülttüğü tutar ya da taksitlere bölünmüş kısım tek bir borca eşit düşse de
    // (toShrunkDebt, coverShares).
    const cutBack = [...(input.stockCuts?.values() || [])].reduce((sum, cuts) => sum + cents(cuts[card.planId] || 0), 0);
    if (cutBack > 0) card.stockCut = cutBack;
    if ((cutBack > 0 || card.coverGross > card.coverTotal) && !(openDebt > card.coverGross + cutBack)) card.openedOver = candidates;
    // Seçim (S110 / S120); advanceSet: S101'in "kartın taşıdığı borç" kümesi (kapanmışlar dahil).
    // S123 = C (BİLİNEN SINIR — kural yok): elle borçlar kartı doldurmuyorsa artan kapasite bu kartın ÖNCEKİ kuralıyla (öbür açık borçlar s2 sırasıyla) — kod
    // tabanın davranışını o kısımda sürdürür (ayrı kural yazılmadı; sayılar tur 2b-2 raporunda). Elle borcu hiç olmayan caride kart böylece boş kalmaz.
    // 2.5.8 (S-258-66 = A): kartın hangi borcun kartı olduğu, bölünmemiş kısmı dahil tutarıyla aranır. Belli değilse (birden çok borç açık, biri tek başına tutmuyor) seçim 2.5.7'deki gibi yalnız
    // taksitlerin toplamıyladır ve bölünmemiş kısım hiçbir borçta tutulmaz: sonraki kartların payı ve kartların Kalan toplamı kaymaz. O borçlara dokunan sonraki kart da belli sayılmaz.
    const full = cap + Math.max(0, card.coverGross - card.coverTotal);
    const choose = total => chooseCover({ card: coverOf(card), cap: total, full, openDebt, candidates, items, get: coverGet, room: cutBack });
    const byTotal = choose(full);
    const pick = byTotal.sure ? byTotal : choose(cap);
    const chosen = pick.chosen;
    let advanceSet = null;
    card.rule = pick.rule;
    if (pick.rule === "S110-satis") advanceSet = [pick.own];
    else if (pick.rule === "S110-elle") advanceSet = pick.elle;
    else if (pick.rule === "S120") {
      const debts = items.filter(item => item.sign > 0 && DEBT_KINDS.has(item.kind) && !item.ownCard && eligible(item));
      advanceSet = [...debts.filter(isElle), ...debts.filter(item => !isElle(item))];
    }
    // Kartın açıldığı anda bilinen satırlarla tükettiği kalemler (coverForcing; v2.0.23 "kartın açıldığı ana kadar kaydedilmiş satırlar"): yalnız onlar — sonradan
    // yazılan satırın açtığı kalem (ör. karşılıksızla yeniden açılan fatura) kartın kapsamına girmez.
    const forcedCard = forced?.get(card.planId) || null;
    const plan = forcedCard?.entries || null;
    // Borcu daha yazılmamış kart: kartın içine alabileceği bütün kalemlerin (cariye verilen para da) kart açıldığı andaki açığı (baseOf; kapanmış ya da öbür kartlardaki borç 0).
    card.openAt = forcedCard?.openAt || (card.debt === undefined && !card.base ? new Map(items.filter(item => item.sign > 0 && !item.ownCard && eligible(item)).map(item => [item.key, item.left])) : null);
    // Ön geçiş kartın anındaki seçimi yaptı (Y-1 / sonradan yazılan satır): seçim adı ve S101 kümesi oradan (bu geçişte kartın günü kaymış olabilir — açık borç farklı görünür).
    if (forcedCard?.rule) {
      card.rule = forcedCard.rule;
      advanceSet = forcedCard.rule === "s2" ? null : (forcedCard.advanceKeys || []).map(key => itemByKey.get(key)).filter(Boolean);
    }
    card.guess = forcedCard ? forcedCard.guess : !byTotal.sure;
    // Tutarı karta eşit tek borç var ama onu borcu belli olmayan bir kart da görmüş (routes/plans.mjs nameCoverDebts).
    card.near = forcedCard ? forcedCard.near : byTotal.rule === "S110-elle" && !byTotal.sure;
    if (card.guess) for (const target of candidates) target.guessed = true;
    card.advanceSet = advanceSet;
    // S-258-9 = A: kartın açılırken içine aldığı borçlardan (bölünmemiş kısmıyla) bugün eksilen tutar (borç → kuruş); missing: kartın bugünkü tutarına yetmeyen kısım (iadenin küçülttüğü kadarı düşülmüş).
    // Mahsup Et'in karttan düştüğü pay ikisini de aşmaz. Önceki kartların bölünmemiş kısmının durduğu pay (wholeMark) onlarındır.
    const roomOn = key => (itemByKey.has(key) ? Math.max(0, itemByKey.get(key).left - (itemByKey.get(key).wholeMark || 0) - (itemByKey.get(key).shifted || 0)) : Infinity);
    card.roomAt = new Map(candidates.map(target => [target.key, roomOn(target.key)]));
    const short = plan ? new Map(forcedCard.whole || []) : null;
    for (const entry of plan || []) short.set(entry.key, (short.get(entry.key) || 0) + entry.take);
    let missing = capacity + Math.max(0, card.coverGross - card.coverTotal);
    for (const [key, taken] of short || []) {
      const amount = Math.min(taken, forcedCard.roomAt?.get(key) ?? taken);
      const have = Math.min(amount, roomOn(key));
      short.set(key, amount - have);
      missing -= have + taken - amount;
    }
    if (plan) {
      for (const entry of plan) {
        if (!(rest > 0)) break;
        const target = itemByKey.get(entry.key);
        if (target && pool.includes(target)) consume(target, entry.take);
      }
    } else {
      // 2.5.8: önce açılmış kartın bölünmemiş kısmının durduğu borç o kartındır; bu kart yalnız ondan artanı alır. Kendi borcu silinen kartın parası böylece bağsız kalır, öbür karta sayılır.
      for (const target of chosen) {
        if (!(rest > 0)) break;
        consume(target, target.left - (target.wholeHeld || 0));
      }
    }
    // S101 = A (+ karar (e) 11.11 03:15 "kısmen avansla kapanmış borçta kartın o kadarı ödenmiş sayılır"): tüketilemeyen kısım kartın taşıdığı borcun bağsız PARAYLA
    // (tahsilat, alınan evrak, kart / bağ fazlası) kapanmış kısmından karşılanıyorsa kartın o kadarı ÖDENMİŞTİR (önceki kartların saydığı kısım düşülür); kalanı (para
    // dışı kapanış — iade, Alacak …) EK-2B 32 ile son taksitlerden kırpılır. Uygulama bir sonraki geçişte, kart tahsilatından önce (prepay; runQueue).
    // (Ön ödeme ölçümü olaylar bittikten sonra — measureAdvance: kartın günü borcun gününden önce olabilir, kapanış sonra gelir.)
    const leftover = rest;
    card.leftover = leftover;
    for (const { target } of card.consumedFrom || []) for (const row of target.pairs || []) row.card = true;
    if (cutBack > 0) card.spare = (card.openedOver || chosen).reduce((sum, target) => sum + Math.max(0, target.left - (target.wholeHeld || 0)), 0);
    // 2.5.7 (A28): taksitlere bölünmemiş kısmın durduğu borçlar — taksitlerin tükettiğinden artan, önceki kartların bölünmemiş kısmına ayrılmamış açık. Yalnız ölçü (routes/plans.mjs taken): kuyruk değişmez.
    let whole = Math.max(0, (card.coverGross || 0) - (card.coverTotal || 0));
    // Ön geçişin ölçtüğü paylar yalnız birden çok borçta ayırır; tek borçta kart açılmadan önce alınmış para o ölçüyü de küçültmüştür, bölünmemiş kısmın bütünü aranır.
    const wholeAt = !card.guess && forcedCard?.whole ? forcedCard.whole : null;
    const wholeShare = key => (wholeAt?.size > 1 ? wholeAt.get(key) ?? Infinity : Infinity);
    for (const target of whole > 0 ? (wholeAt ? candidates.filter(debt => wholeAt.has(debt.key)) : new Set([...chosen, ...candidates])) : []) {
      const take = Math.min(whole, wholeShare(target.key), Math.max(0, target.left - (target.wholeMark || 0)));
      if (!(take > 0)) continue;
      target.wholeMark = (target.wholeMark || 0) + take;
      if (!card.guess) target.wholeHeld = (target.wholeHeld || 0) + take;
      card.wholeTake = (card.wholeTake || 0) + take;
      (card.wholeFrom ||= new Map()).set(target.key, take);
      whole -= take;
    }
    if (card.spare) card.spare = Math.max(0, card.spare - (card.wholeTake || 0));
    // S-258-62 = A: kart tek borcun kartıysa ve o borcun bir kısmı kart açılmadan önce alınmış parayla kapanmışsa (para sonradan bu borca kaldı), o para kartın önce vadesi gelen kısmındadır: bölünmemiş kısım
    // borcun kendi vadesiyle sırada durur. Taksitlere düşen pay ön ödeme olur (olaylar bitince, aşağıda).
    const soleKeys = new Set([...(wholeAt || card.wholeFrom || new Map()).keys(), ...(card.consumedFrom || []).map(entry => entry.target.key)]);
    const sole = whole > 0 && !card.guess && soleKeys.size === 1 ? itemByKey.get([...soleKeys][0]) : null;
    if (sole) card.wholeShort = { debt: sole, amount: whole, money: moneyOn(sole) };
    // Kart açılırken borcun açık kısmından kart dışında kalan: kart açılmadan önce ödenmiş peşinat burada yoktur (soleOf).
    card.outside = new Map([...soleKeys].map(key => itemByKey.get(key)).filter(Boolean).map(debt => [debt.key, Math.max(0, debt.left - (debt.wholeHeld || 0))]));
    // İadeyle küçülmüş kartın borcunda iadenin payı: sonraki kart o payı açık borç sanıp seçmesin.
    if (!card.guess && cutBack > 0) {
      let gone = cutBack;
      for (const target of chosen) {
        const part = Math.min(gone, Math.max(0, target.left - (target.wholeHeld || 0) - (target.returnedPart || 0)));
        if (part > 0) target.returnedPart = (target.returnedPart || 0) + part;
        gone -= part;
      }
    }
    // Mahsup Et bu kartın ilk taksitinden düştüğü için almadığı pay: aynı borcun sonraki kartı onu taşır; ölçüsünde borç açığı sayılmaz.
    const only = !card.guess && short?.size === 1 ? [...short.keys()][0] : "";
    if (card.extra > 0 && itemByKey.has(only)) itemByKey.get(only).shifted = (itemByKey.get(only).shifted || 0) + card.extra;
    card.measure = { only, preA, overhang, preDebt, short, missing, wholeAt: forcedCard?.whole || null, set: advanceSet || items.filter(item => item.sign > 0 && DEBT_KINDS.has(item.kind) && !item.ownCard && eligible(item)) };
    card.consumed = cap - preA - preDebt - leftover;
    card.capacity = capacity; // lateCovers (Y-1): kırpmadan önceki taksit toplamı
    card.wanted = { advance: preA, trim: overhang + preDebt + leftover };
    for (const [target, part] of grown) target.left += part;
    for (let i = pool.length - 1; i >= 0; i -= 1) if (!(pool[i].left > 0)) pool.splice(i, 1);
    // Bu geçişte yazılmamış kısım (ön ödemesiz ilk geçiş ya da kararsız kalan): EK-2B 32 gibi son taksitlerden düşülür (taksitler = tüketilen; Σ kalem = bakiye).
    let excess = capacity - (card.trimmed || 0) - preA - card.consumed;
    for (const inst of [...card.installments].sort(s2).reverse()) {
      if (!(excess > 0)) break;
      const cut = Math.min(inst.left, excess);
      inst.left -= cut;
      inst.amount -= cut;
      excess -= cut;
    }
    if (excess > 0 && settle) settleExcess(card, excess, schedule);
  };
  // GÜVENLİ KAPANIŞ (Ç5-B kapanış düzeltmesi, ORTA-2; yalnız ön ödeme ölçümü sınırda yakınsamadıysa — runQueue): kırpılacak kısım açık taksitlerden karşılanamıyorsa o kadar
  // taksiti KART TAHSİLATI kapatmıştır — taşınmayan borcun taksiti. Tahsilatın o payı en son taksitten geri alınır (taksit o kadar kırpılır) ve para kartın fazlası olur:
  // carinin avansı — kendi gününde (kartın son tahsilat günü; geçmişte kaldıysa kartın açıldığı anda) bağsız ödeme gibi dağılır (S101 "kartın tahsilatı müşterinin avansına
  // eklenir; sonraki borç avanstan kapanır"). Böylece taksitler = taşınan borç + avansla ödenmiş kısım; kalemler toplamı = bakiye. Yakınsayan caride bu dal ÇALIŞMAZ (kırpma 0).
  const settleExcess = (card, excess, schedule) => {
    let freed = 0;
    for (const inst of [...card.installments].sort(s2).reverse()) {
      for (let i = inst.closures.length - 1; i >= 0 && excess > 0; i -= 1) {
        const closure = inst.closures[i];
        if (closure.reverse || closure.mode !== "linked" || closure.payer?.kind === "advance") continue;
        const amount = Math.min(closure.amount, excess);
        closure.amount -= amount;
        const back = (closure.payer?.closures || []).find(row => row.reverse && row.payer === inst);
        if (back) {
          back.amount -= amount;
          if (!(back.amount > 0)) closure.payer.closures.splice(closure.payer.closures.indexOf(back), 1);
        }
        if (!(closure.amount > 0)) inst.closures.splice(i, 1);
        inst.amount -= amount;
        excess -= amount;
        freed += amount;
      }
      if (!(excess > 0)) break;
    }
    if (!(freed > 0)) return;
    const last = card.payments.filter(p => p.amount > 0).at(-1)?.line || card.payments.at(-1)?.line;
    if (!last) return;
    const item = add({ key: `card-settle:${card.planId}`, kind: "payment", recorded: String(last.at || ""), lineId: `plan-settle:${card.planId}`, line: { ...last, id: `plan-settle:${card.planId}`, label: "Taksit kartından artan ödeme" }, sign: -1, side: "r", due: false, role: { recvDue: false, recvPay: true, payDue: false, payPay: false }, amount: freed, date: last.date, vade: last.date, at: String(last.at || ""), rank: rank.get(last.id) ?? 0, cls: 2, born: last.date });
    schedule(item);
  };
  // Ç5-B tur 2b-2 — NET görünümde (G1) karşı yönlü kalemler (iş listesi D 10.11 13:20 / 18:28; kâhin KARARLAR Y5-1, Y6-1, Y6-9 okumalarıyla aynı):
  //   S105 = A: gelen alacak yönlü YÜKÜMLÜLÜK kalemi (alış faturası, elle Alacak, alacaklı Açılış) önce açık ALIŞ İADESİ alacağını (stoktan Alış İadesi, faturalı Alış
  //            İadesi) kapatır, sonra öbür borç yönlü satırları (verilen avans dahil) tek vade sırasıyla (S98 / S104 — s2 aynen).
  //   S95 = A: bağsız ödeme (tahsilat, Ödeme, faturasız stok iadesi, kart / bağ fazlası) önce açık karşı satırları kapatır; artarsa ÖNCEKİ GÜNLERDE iki YÜKÜMLÜLÜK kalemi
  //            arasında yapılmış netleşmeyi geri alır — ödeme kendi tarafının kalemini kapatır, karşı kalem yeniden açılır.
  //   S97 = A: aynı gün önce o günün kalemleri netleşir, sonra ödemeler (eventOrder) — ödemenin KENDİ günündeki netleşme kesindir (geri alınmaz).
  //   S102 = A: birden çok önceki gün netleşmesinde en YENİ önce geri alınır (aynı günün netleşmesi kalır, önceki günün karşı kalemi açılır).
  //   S103 = A: verilen avansın kalemle kapanışı netleşme DEĞİLDİR (kesin) — geri alınan yalnız iki yükümlülük kaleminin netleşmesi.
  // FATURA DURUMU (G2) bu kurallardan etkilenmez (karşı yönlü iki fatura birbirini yalnız Mahsup Et ile kapatır — karar (5)).
  // Netleşme defteri: eşleşen iki kalem satırı birlikte taşır (pairs, yazılış sırasıyla); eşleşmesi olan kalemler vade sırasında durur (matched).
  const matched = { debit: [], credit: [] };
  const drop = (list, row) => {
    const at = list.indexOf(row);
    if (at >= 0) list.splice(at, 1);
  };
  const pair = (debit, credit, amount, date) => {
    const row = { debit, credit, amount, date, forward: debit.closures.at(-1), reverse: credit.closures.at(-1) };
    for (const [list, item] of [[matched.debit, debit], [matched.credit, credit]]) {
      if (!item.pairs?.length) {
        let low = 0;
        for (let high = list.length; low < high;) {
          const middle = (low + high) >> 1;
          if (s2(list[middle], item) < 0) low = middle + 1;
          else high = middle;
        }
        list.splice(low, 0, item);
      }
      (item.pairs ||= []).push(row);
    }
  };
  const unpair = (row, amount) => {
    row.amount -= amount;
    for (const [list, item, closure] of [[matched.debit, row.debit, row.forward], [matched.credit, row.credit, row.reverse]]) {
      closure.amount -= amount;
      if (closure.amount > 0) continue;
      for (const rows of [item.closures, item.freeClosures]) drop(rows, closure);
      drop(item.pairs, row);
      if (!item.pairs.length) drop(list, item);
    }
  };
  const isPurchaseReturn = target => target.sign > 0 && ((target.kind === "note" && kindOf(target.line) === "purchase_return") || (target.kind === "stock" && target.line?.stockReason === "preturn"));
  const freePayment = item => !item.due && !item.linkedOnly && (input.idlePairs || item.kind === "payment" || item.kind === "stock" || item.kind === "note");
  const reopen = (target, amount) => {
    target.left += amount;
    const list = listFor(target, true);
    if (!list.includes(target)) list.push(target);
  };
  // S95 = A, S102 = A: bağsız ödeme kendi tarafının borçlarını olağan sırasıyla kapatır; karşı tarafla netleşmiş tutar da, o gün netleşmiş olsa bile, sıradadır (S-258-133 = A; S97 ve S102'nin aynı gün istisnası kalktı). Borcun açık kısmı yetmezse netleşmesi geri alınır
  // (en yenisi önce); böylece açılan karşı kalemler ödeme bitince kalanlarla yeniden netleşir. Kart açılırken borçtan düşülmüş netleşme (kart kalanı
  // taşır) en son çözülür.
  const payOwn = (item, list, against) => {
    const [own, other] = item.sign < 0 ? ["debit", "credit"] : ["credit", "debit"];
    const whole = item.line?.origin === "doubtful" || item.line?.origin === "stock"; // kendi borcunu arayan satır: borç sıranın sonunda olabilir
    const freed = new Set();
    for (const late of [false, true]) {
      // 2.5.2 KİLİT TUR 4b-2 (S-KS35-6 = A): Mahsup Et'in kilitle kesilen kısmının kalemi kilitli dönemdeki (≤ L) netleşmeyi geri almaz — kilit anındaki kapanış yerinde kalır.
      const loose = row => !(item.offsetCut && row.date <= item.lockDay) && Boolean(row.card) === late;
      const lent = new Map();
      let need = whole ? Infinity : item.left;
      for (const debt of matched[own]) {
        if (!(need > 0)) break;
        const amount = debt.pairs.reduce((sum, row) => (loose(row) ? sum + row.amount : sum), 0);
        if (!(amount > 0)) continue;
        lent.set(debt, amount);
        need -= amount;
      }
      for (const [debt, amount] of lent) debt.left += amount;
      meet(item, [list], [...new Set([...against, ...lent.keys()])].filter(debt => debt.left > 0));
      for (const [debt, amount] of lent) {
        let undone = Math.max(0, amount - debt.left);
        debt.left -= amount - undone;
        for (const row of undone > 0 ? debt.pairs.filter(loose).reverse() : []) {
          const take = Math.min(undone, row.amount);
          if (!(take > 0)) break;
          undone -= take;
          unpair(row, take);
          (row.debit.undone ||= []).push({ date: row.date, payer: row.credit, amount: take, by: item });
          reopen(row[other], take);
          freed.add(row[other]);
        }
      }
      if (!(item.left > 0)) break;
    }
    for (const debt of [...freed].filter(debt => debt.left > 0).sort(byPlace)) {
      const { born } = debt;
      debt.born = item.born;
      if (debt.sign > 0 || input.idlePairs) ownMoneyFirst(debt);
      meet(debt, [listFor(debt, false)], [...listFor(debt, false)]);
      debt.born = born;
    }
    for (const side of [open.netDebit, open.netCredit]) for (let i = side.length - 1; i >= 0; i -= 1) if (!(side[i].left > 0)) side.splice(i, 1);
  };
  // Gelen borç önce kendi tarafının boştaki parasını alır (fatura listesindeki gibi; S99 = A): satışta her zaman (müşterinin avansı ile ona borcumuz birlikte açıkken — S109), alışta yalnız iadesi
  // olan iki yönlü caride (S105 = A: alışın kalanı verilen avans dahil tek vade sırasıyla kapanır).
  const ownMoneyFirst = debt => {
    const list = listFor(debt, false);
    meet(debt, [list], list.filter(other => !other.due && !other.offsetCut && other.side === debt.side));
  };
  // Ç5-B tur 2b-2 (S99 = A "fatura listesi, kart, Vade Takip, zil AYNI sayıyı gösterir" + S98 = A "avans da kalemdir, vade (= ödeme günü) sırasına girer"): fatura
  // durumunda (side) da karşı tarafın NETLEŞMEMİŞ bağsız parası (müşteriye yaptığımız Ödeme / tedarikçinin bize yaptığı ödeme — avans) gelen bağsız paranın karşısında
  // kendi günüyle kalemdir; belgeler arası netleşme yine yalnız Mahsup Et ile (karar (5), BAŞ MİMAR Y4-3 — karşı yönlü BELGE kalemleri burada eşleşmez). Önceden
  // müşteriye verilen avans fatura durumunda hiç kapanmıyor, sonraki tahsilat faturayı kapatıyordu (fatura 'Ödendi', Vade Takip / zil 100 açık — d25 R3).
  // Yalnız PARA ↔ PARA (cari kartı Tahsilat / Ödeme, alınan / verilen evrak): faturasız stok iadesinin açık kalanı karşı tarafın parasıyla K-b / KS8.1 yoluyla (implicitRefunds)
  // geri ödenir — o yol iadenin AÇIK notunu ilk fatura durumu geçişinden okur; burada kapatılırsa not açık görünmez, "artanı iadenin geri ödemesi" kuralı kaybolur (kâhin c12 B1).
  const againstOf = item => {
    const own = listFor(item, false);
    if (mode !== "side" || !pairMoney || !isFreeMoney(item)) return [own];
    return [own, open[`${item.side === "r" ? "p" : "r"}Pay`]];
  };
  // 2.5.5 (S-PG-3 "önce açık borç kapanır", S-255-37 = A "alınan para borç olarak kalır"): Gider Ödemesi'nin satırı (debtFirst) cariden alınmış parayı, açık borçlar (netleşmesi geri alınanlar dahil)
  // bittikten sonra kapatır. İşaretsiz ödemenin sırası değişmez: en eski kalem, alınan para dahil.
  // Ölçüm satırı (line.measure; yazılmaz — lib/expense-payment.mjs) netleşmeyi geri almaz: birbirini kapatmış iki eski kayıt "açık borç" değildir, açık borcu olmayan caride ölçü 0'dır.
  const moneyLast = item => Boolean(item.line?.debtFirst) && item.kind === "payment";
  const settleReturn = (item, debt) => {
    const day = item.born > debt.born ? item.born : debt.born;
    close(debt, item, Math.min(item.left, debt.left), "linked", day);
    const freed = [];
    for (const paid of [...debt.freeClosures].reverse()) {
      if (!(item.left > 0)) break;
      if (paid.payer?.kind !== "payment") continue;
      const take = Math.min(item.left, paid.amount);
      let back = take;
      for (const row of paid.payer.closures) if (row.reverse && row.payer === debt && back > 0) {
        const part = Math.min(row.amount, back);
        row.amount -= part;
        back -= part;
      }
      paid.amount -= take;
      debt.left += take;
      close(debt, item, take, "linked", day);
      freed.push([paid.payer, take]);
    }
    debt.closures = debt.closures.filter(row => row.amount > 0);
    debt.freeClosures = debt.freeClosures.filter(row => row.amount > 0);
    release(freed, day);
    if (item.left > 0) debt.linkOverflow = (debt.linkOverflow || 0) + item.left;
  };
  // Borcu iadeyle kalkan para o gün yeniden sıraya girer: [para kalemi, tutar]. kin: aynı işin açık kalanı; para önce onu kapatır, artanı o gün alınmış gibi dağılır (karşı tarafın boştaki parası dahil, vade sırasıyla; S98 = A).
  const release = (freed, day, kin = null) => {
    for (const [money, amount] of freed) {
      money.closures = money.closures.filter(row => row.amount > 0);
      money.freeClosures = money.freeClosures.filter(row => row.amount > 0);
      money.left += amount;
      const list = listFor(money, true);
      if (list.includes(money)) list.splice(list.indexOf(money), 1);
      const born = money.born;
      money.born = day;
      if (kin) meet(money, [listFor(money, false)], kin.filter(debt => debt.left > 0));
      if (money.left > 0) arrive(money);
      money.born = born;
    }
  };
  // bothQueues'un ölçümü: iade günü gelen borç kalkar.
  const endReturned = (debt, day) => {
    const { home } = debt;
    const freed = debt.closures.map(({ payer, amount }) => [payer, amount]);
    for (const [money] of freed) for (const row of money.closures) if (row.payer === debt) row.amount = 0;
    const list = listFor(debt, true);
    if (list.includes(debt)) list.splice(list.indexOf(debt), 1);
    Object.assign(debt, { closures: [], freeClosures: [], left: 0 });
    release(freed, day, items.filter(other => other.due && (other === home || other.home === home || (home.planId && other.planId === home.planId))));
  };
  const arrive = item => {
    if (item.returnTo) {
      settleReturn(item, item.returnTo);
      if (!(item.left > 0)) return;
    }
    // S-258-118 = A: fatura durumunda da kendi kartının taksitlerinden düşer (Alacak satırının orada karşısı ödemedir, taksit meet'e aday gelmez).
    const discount = mode === "side" ? discountOf(item) : null;
    if (discount) {
      closeDiscount(item, open.rDue, discount);
      if (!(item.left > 0)) return;
    }
    if (mode === "net" && item.due && (item.sign > 0 || input.idlePairs)) ownMoneyFirst(item);
    const lists = againstOf(item);
    const all = lists.length === 1 ? lists[0] : [...lists[0], ...lists[1].filter(isFreeMoney)];
    // 2.5.8 (S-258-10 = A): Mevcut Borç kartından alınan, taksitleri aşan para o kartta kalır: önce kartın bölünmemiş kısmının durduğu borcu kapatır, artanı sıradakine gider.
    if (item.fromCard) {
      const card = cards.get(item.fromCard);
      const done = card ? (card.wholeDone ||= new Map()) : null; // kartın bölünmemiş payı bir kez kapanır: artan para, aynı borçta duran başka kartın payına yazılmaz
      for (const [key, share] of card?.kind === "cover" && !card.guess ? card.wholeFrom || [] : []) {
        const debt = itemByKey.get(key);
        const take = debt && !(mode === "side" && debt.linkedOnly) ? Math.min(item.left, debt.left, share - (done.get(key) || 0)) : 0;
        if (!(take > 0)) continue;
        done.set(key, (done.get(key) || 0) + take);
        close(debt, item, take, item.lockFreed ? "locked" : "auto", item.born > debt.born ? item.born : debt.born);
        debt.wholeHeld = Math.max(0, (debt.wholeHeld || 0) - take);
        debt.wholeMark = Math.max(0, (debt.wholeMark || 0) - take);
      }
      // Bölünmemiş kısım o arada başka parayla kapandıysa kartın sıradaki taksiti.
      for (const inst of item.key.startsWith("card-whole:") ? [...card.installments].sort(s2) : []) close(inst, item, Math.min(item.left, inst.left), "linked", item.born > inst.born ? item.born : inst.born);
      if (!(item.left > 0)) return;
    }
    const money = moneyLast(item) ? all.filter(other => other.kind === "payment") : [];
    const first = money.length ? all.filter(other => other.kind !== "payment") : all;
    if (mode === "net" && matched[item.sign < 0 ? "debit" : "credit"].length && !item.line?.measure && freePayment(item)) payOwn(item, lists[0], [...first]);
    else meet(item, lists, first);
    if (money.length && item.left > 0 && !item.line?.keepMoney) meet(item, lists, money); // keepMoney: yalnız ölçümde (lib/expense-payment.mjs orderedShares)
    if (item.left > 0) listFor(item, true).push(item);
  };
  // 2.5.7 (S-256-10 = A, S151 = B): stoktan iade kartı küçülttüyse (stockCuts) o pay kartın bıraktığı borcu kapatır, kartın kalan taksitini ödemez. Borcun vadesi taksitten sonraysa vade sırası taksiti
  // kapatıyor, kart "Tamamlandı" görünürken borç kendi vadesiyle açık kalıyordu. Borç taksitten önce sıradaysa (vadesiz) sıra zaten borçtadır.
  const stockCutLeft = new Map(); // `iade|kart` → kalan pay (kuruş)
  const toShrunkDebt = (item, planId) => {
    const cut = item.line?.origin === "stock" ? input.stockCuts?.get(item.line.sourceId)?.[planId] : 0;
    if (!(cut > 0)) return;
    const key = `${item.line.sourceId}|${planId}`;
    let left = stockCutLeft.get(key) ?? cents(cut);
    const card = cards.get(planId);
    const own = [...new Set([...(card?.consumedFrom || []).map(row => row.target), ...[...(card?.measure?.set || []), ...(card?.openedOver || [])].sort(s2)])];
    // 2.5.8: başka kartın bölünmemiş kısmının durduğu pay (wholeHeld) o kartındır; iade onu kapatmaz. Borcun karttan sonra büyümüş kısmını kart bırakmadı: o en son (S-258-113 = A).
    for (const grown of card?.base ? [grownOn, () => 0] : [() => 0]) for (const debt of own) {
      const take = Math.min(item.left, left, debt.left - (debt.wholeHeld || 0) - grown(cards, card, debt));
      if (!(take > 0) || (mode === "side" && debt.linkedOnly)) continue;
      close(debt, item, take, item.lockFreed ? "locked" : "auto", item.born > debt.born ? item.born : debt.born);
      left -= take;
    }
    stockCutLeft.set(key, left);
  };
  // S-258-7 = A: indirim önce yazıldığı taksitlerden, artanı (taksit sonradan ödenmiş, silinmiş ya da yeniden dağıtılmışsa) aynı kartın sıradaki taksitinden düşer. Netleşme listesine yazılmaz:
  // sonradan gelen fazla para indirimi yerinden oynatmaz (unnet).
  const closeDiscount = (item, against, { planId, items: shares }) => {
    const own = against.filter(other => (other.kind === "installment" || other.kind === "plan-rest") && other.planId === planId).sort(s2);
    for (const limit of [other => cents(shares[other.itemId] || 0), () => Infinity]) {
      for (const other of own) {
        const take = Math.min(item.left, other.left, limit(other));
        if (take > 0) close(other, item, take, "auto", item.born > other.born ? item.born : other.born);
      }
    }
  };
  // S-258-50 = A: değersiz yazılan tutar kendi borcundan düşer: önce satırın sakladığı borç, o borç kalmadıysa (taksitler yeniden dağıtılmış) aynı faturanın ya da kartın öbür kalemi, kart da
  // kalmadıysa kartın bölüştürdüğü borç. Artanı (borç arada
  // ödenmiş) ve dökümü boş satır bugünkü gibi vadesi en önce gelene gider.
  const closeWriteOff = (item, against, debts) => {
    const open = [...against].sort(s2);
    for (const debt of debts) {
      let rest = debt.minor;
      for (const fits of DEBT_HOMES) for (const other of open) {
        const take = fits(other, debt) && !(mode === "side" && other.linkedOnly) ? Math.min(item.left, rest, other.left) : 0;
        if (!(take > 0)) continue;
        close(other, item, take, "auto", item.born > other.born ? item.born : other.born);
        other.closures.at(-1).own = true;
        rest -= take;
      }
    }
  };
  function meet(item, lists, against) {
    if (against.length) {
      const discount = mode === "net" ? discountOf(item) : null;
      if (discount) closeDiscount(item, against, discount);
      if (item.line?.origin === "doubtful") closeWriteOff(item, against, input.writeOffs?.get(String(item.line.id)) || []);
      if (mode === "net" && item.due && item.sign < 0) against.sort((a, b) => (isPurchaseReturn(a) === isPurchaseReturn(b) ? s2(a, b) : isPurchaseReturn(a) ? -1 : 1));
      else against.sort(s2);
      for (const other of against) {
        if (!(item.left > 0)) break;
        if (mode === "side" && other.linkedOnly) continue;
        if (input.idlePairs && areIdle(item, other) && isFreeMoney(item) && isFreeMoney(other)) continue; // eşleşmesi ölçüldü (bothQueues); iade ve stok alacağını fatura durumu karşı tarafla eşleştirmez, burada kendi gününde kapanır
        // Açık iade kalemini (implicitRefunds) yalnız bağsız para kapatır.
        if ((item.kind === "pseudo" && !(other.kind === "payment" && (other.line?.origin === "account" || other.line?.origin === "cheque"))) || (other.kind === "pseudo" && !(item.kind === "payment" && (item.line?.origin === "account" || item.line?.origin === "cheque")))) continue;
        // Sıradaki taksit başka kartın olsa da: iade kendi küçülttüğü kartın borcunu kapatır, aynı pay öbür kartta ikinci kez düşmez.
        // 2.5.8: sıradaki borç bir kartın bölünmemiş kısmıysa da aynı. Kart bütünüyle bittiyse kendi borcu bilinmez: karttan kesilen payın borçlara gitmeyen kısmı kartların dışında kalan borcu kapatır.
        if (item.line?.origin === "stock" && (other.kind === "installment" || other.wholeHeld > 0)) {
          const cuts = input.stockCuts?.get(item.line.sourceId) || {};
          for (const planId of Object.keys(cuts)) toShrunkDebt(item, planId);
          const isDebt = debt => debt.kind !== "installment" && debt.kind !== "plan-rest";
          let room = Object.values(cuts).reduce((sum, cut) => sum + cents(cut), 0) - item.closures.reduce((sum, row) => sum + (isDebt(row.payer) ? row.amount : 0), 0);
          for (const debt of room > 0 ? against : []) {
            const take = debt.sign > 0 && isDebt(debt) && !(mode === "side" && debt.linkedOnly) ? Math.min(item.left, room, debt.left - (debt.wholeHeld || 0)) : 0;
            if (!(take > 0)) continue;
            close(debt, item, take, item.lockFreed ? "locked" : "auto", item.born > debt.born ? item.born : debt.born);
            room -= take;
          }
        }
        const take = Math.min(item.left, other.left);
        if (!(take > 0)) continue;
        // Kapanan: fatura durumunda yükümlülük, net görünümde borç (+) kalemi; kapatan öbürü.
        const [target, payer] = mode === "side" ? (item.due ? [item, other] : [other, item]) : item.sign > 0 ? [item, other] : [other, item];
        const date = item.born > other.born ? item.born : other.born;
        close(target, payer, take, payer.lockFreed ? "locked" : "auto", date);
        if (mode === "net" && item.due && other.due) pair(target, payer, take, date);
      }
      for (const list of lists) for (let i = list.length - 1; i >= 0; i -= 1) if (!(list[i].left > 0)) list.splice(i, 1);
    }
  }
  for (const { keys, amount, date } of (pairMoney && input.idlePairs) || []) {
    const [target, payer] = keys.map(key => itemByKey.get(key));
    if (target && payer) close(target, payer, Math.min(amount, target.left, payer.left), "auto", date);
  }
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index];
    if (event.type === "returned") {
      endReturned(event.item, event.date);
      continue;
    }
    if (event.type !== "cover") {
      if (event.item.left > 0) arrive(event.item);
      continue;
    }
    // Güvenli kapanışın serbest bıraktığı para: günü henüz gelmediyse kalan olayların arasına sırasıyla girer; günü geçtiyse şimdi dağılır (kartın açıldığı an).
    coverEvent(event.card, item => {
      const own = { type: "item", item, date: item.born, cls: item.cls, at: item.at, rank: item.rank, sub: item.sub };
      if (eventOrder(own, event) <= 0) {
        item.born = event.date;
        arrive(item);
        return;
      }
      let at = index + 1;
      while (at < events.length && eventOrder(events[at], own) <= 0) at += 1;
      events.splice(at, 0, own);
    });
  }
  // Net görünümde iki yönün boştaki tutarı birlikte durmaz: eşleşmesi ölçülmüş geçişte kalanlar sonda netleşir.
  if (mode === "net" && input.idlePairs) for (const target of open.netDebit.filter(item => !item.due).sort(s2)) for (const payer of open.netCredit.filter(item => areIdle(item, target)).sort(s2)) {
    const take = Math.min(target.left, payer.left);
    if (take > 0) close(target, payer, take, "auto", target.born > payer.born ? target.born : payer.born);
  }
  // S101 ölçümü (olaylar bittikten sonra, kartlar kayıt anı sırasıyla): kartın tüketemediği kısım (leftover) kartın taşıdığı borcun bağsız PARAYLA kapanmış kısmından
  // karşılanıyorsa o kadarı avansla ödenmiş sayılır; önce bu geçişte zaten yazılmış ön ödeme (preA) kendi payını ayırır (aynı para iki kartta sayılmasın).
  const measured = [...cards.values()].filter(row => row.kind === "cover" && row.measure).sort((a, b) => (a.at === b.at ? a.rank - b.rank : a.at < b.at ? -1 : 1));
  for (const card of measured) {
    const { preA, overhang, preDebt, short, set } = card.measure;
    // S-258-9 = A: kartın kendi borcundan Mahsup Et'in düştüğü pay avansla ödenmiş değildir: müşterinin başka borcuna alınmış parayla karşılanmaz.
    const netted = [...(short || [])].reduce((sum, [key, amount]) => sum + Math.min(amount, (itemByKey.get(key)?.closures || []).reduce((part, c) => (c.mode === "offset" && !c.reverse && c.payer.at > String(card.at || "") ? part + c.amount : part), 0)), 0);
    const owed = Math.max(0, card.leftover - netted);
    let claim = preA + owed;
    if (!(claim > 0) && !card.wholeShort) continue;
    for (const target of set) {
      if (!(claim > 0)) break;
      const take = Math.min(moneyOn(target) - (target.advClaimed || 0), claim);
      if (!(take > 0)) continue;
      target.advClaimed = (target.advClaimed || 0) + take;
      claim -= take;
    }
    let advance = Math.max(0, owed - claim);
    if (card.wholeShort) {
      const { debt, amount, money } = card.wholeShort;
      const spare = Math.min(amount, Math.max(0, money - (debt.advClaimed || 0)));
      const early = card.installments.reduce((sum, inst) => sum + (inst.vade < debt.vade ? inst.amount0 ?? inst.amount : 0), 0);
      const extra = Math.max(0, Math.min(spare, early - preA - advance));
      debt.advClaimed = (debt.advClaimed || 0) + extra;
      advance += extra;
    }
    card.wanted = { advance: preA + advance, trim: overhang + preDebt + Math.max(0, card.leftover - advance) };
  }
  // S-258-9 = A (ET-17): kart açıldıktan sonra kartın borcuna yapılan Mahsup Et, tahsilat ve Alacak Yaz gibi kartın önce vadesi gelen açık kısmından düşer. Avansın, seçilen taksite alınan paranın ve
  // mahsuptan önce yazılmış kapanışların payı yerinde kalır; taksitlere bölünmemiş kısım borcun kendi vadesiyle sıradadır (payı borçta zaten eksik: taksitten düşen kadarı oraya geri döner — extra).
  const offsetUsed = new Map();
  // Bir borcun birden çok kartı tek kart gibidir: mahsupları ortak, sıraları tek liste.
  const groups = new Map();
  for (const card of measured) {
    const { overhang, short, missing, set, only } = card.measure;
    const { advance, trim } = card.wanted;
    const natural = Math.max(0, trim - overhang - (card.extra || 0));
    let room = short ? Math.max(0, missing - advance) : natural;
    if (!card.measure.wholeAt) room = Math.min(room, natural);
    const taken = []; // kapanışlar yazılış sırasıyla: { at, offset } Mahsup Et payı, { at, money } karttan alınan para, { at, inst, amount } taksitte yeri belli olan
    for (const target of short ? [...short.keys()].map(key => itemByKey.get(key)).filter(Boolean) : set) {
      let limit = short ? short.get(target.key) : Infinity;
      for (const closure of target.closures) {
        if (closure.mode !== "offset" || closure.reverse || !(closure.payer.at > String(card.at || ""))) continue;
        const offset = Math.min(closure.amount - (offsetUsed.get(closure) || 0), limit, room);
        if (!(offset > 0)) continue;
        offsetUsed.set(closure, (offsetUsed.get(closure) || 0) + offset);
        limit -= offset;
        room -= offset;
        taken.push({ at: closure.payer.at, offset });
      }
    }
    const key = only || card;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ card, natural, taken });
  }
  for (const group of groups.values()) {
    if (!group.some(({ card, taken }) => taken.length || card.extra)) continue;
    const taken = group.flatMap(row => row.taken);
    for (const { card } of group) {
      for (const p of card.payments) taken.push({ card, at: p.line.devirOpening ? "" : String(p.line.at || ""), money: p.amount - (p.targeted || 0) });
      for (const inst of card.installments) for (const c of inst.closures) {
        if (c.reverse || c.payer?.kind === "advance" || c.payer?.key === `card:${card.planId}`) continue;
        // Kilitli yılda kartı küçültmeyen iade taksitleri bağıyla kapatır; payı seçilmiş taksite alınan para değildir, kendi sırasındadır: ondan önce yazılmış Mahsup Et yerini önce alır.
        taken.push({ at: c.mode === "linked" && c.payer?.kind !== "note" ? "" : String(c.payer?.recorded || "\uffff"), inst, amount: c.amount });
      }
    }
    taken.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    // Karttan geri verilen para, kendisinden önce alınandan düşer.
    for (const { card } of group) {
      let back = 0;
      for (const row of [...taken].reverse()) {
        if (row.card !== card) continue;
        if (row.money < 0) back -= row.money;
        if (!(row.money > 0)) continue;
        const cut = Math.min(back, row.money);
        row.money -= cut;
        back -= cut;
      }
    }
    // Sıra: vade; aynı vadede bölünmemiş kısım önce (borç karttan önce doğmuştur — s2).
    const parts = [...group.flatMap(({ card }) => [...(card.measure.wholeAt || [])].map(([key, amount]) => ({ card, vade: itemByKey.get(key)?.vade || "", free: amount }))), ...group.flatMap(({ card }) => card.installments).sort(s2).map(inst => ({ card: cards.get(inst.planId), inst, vade: inst.vade, free: inst.amount0 ?? inst.amount }))].sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : 0));
    const fill = (amount, list, cut = null) => {
      for (const part of list) {
        const take = Math.min(part.free, amount);
        if (!(take > 0)) continue;
        part.free -= take;
        amount -= take;
        if (part.inst) cut?.set(part.inst, (cut.get(part.inst) || 0) + take);
      }
    };
    for (const { card } of group) fill(card.wanted.advance, parts.filter(part => part.inst && part.card === card));
    const cuts = new Map();
    const short = group.reduce((sum, row) => sum + row.natural, 0);
    // İki kartın ilk geçişinde eksik, tek kartta olduğu gibi son taksitlerden düşer: kart seçilmeden alınan para önce vadesi gelen taksitte yerini bulur, Mahsup Et'in yeri sonraki geçişte ölçülür.
    // Yoksa eksik kartların açılış sırasına göre düşer, para öbür borca kayardı.
    const first = group.length > 1 && short > 0 && !group.some(({ card }) => card.seeded);
    if (first) {
      for (const part of parts) part.free = part.inst ? part.inst.amount0 ?? part.inst.amount : 0;
      fill(short, [...parts].reverse(), cuts);
    }
    for (const row of first ? [] : taken) {
      if (row.offset) fill(row.offset, parts, cuts);
      else if (row.inst) fill(row.amount, parts.filter(part => part.inst === row.inst));
      else fill(row.money, parts.filter(part => part.card === row.card));
    }
    const cutOf = card => [...cuts].filter(([inst]) => inst.planId === card.planId);
    const total = list => list.reduce((sum, [, amount]) => sum + amount, 0);
    let slack = Math.max(0, short - total([...cuts]));
    for (const { card, natural } of group) {
      const front = cutOf(card);
      const cut = total(front);
      const more = Math.min(slack, Math.max(0, natural - cut));
      slack -= more;
      card.wanted = { advance: card.wanted.advance, trim: card.measure.overhang + cut + more, front: front.map(([inst, amount]) => [inst.key, amount]), extra: cut + more - natural, seeded: group.length > 1 || Boolean(card.seeded) };
    }
  }
  return { mode, items, itemByKey, cards, lockLinks, ownCoverRest };
}

// Değersiz satırının sakladığı borç (account_entries.debt_detail: { key, invoice, plan, minor }) bugünkü kalem mi (2.5.8), sırayla: borcun kendisi · aynı faturası ya da aynı kartı · kartın bölüştürdüğü
// borç (cover: lib/obligation-input.mjs withCoverDebts; kart silinmiş ya da küçülmüşse).
const lastOf = value => String(value || "").split(":").at(-1);
const DEBT_HOMES = [
  (item, debt) => item.key === debt.key,
  (item, debt) => Boolean((debt.plan && debt.plan === item.planId) || (debt.invoice && debt.invoice === lastOf(item.invoiceId || (String(item.key).startsWith("inv:") ? item.key : "")))),
  (item, debt) => Boolean(debt.cover) && (debt.cover === lastOf(item.invoiceId) || (/^(inv|line):/.test(item.key) && debt.cover === lastOf(item.key))),
];
// Şüpheli kaydın borcu kayıt alındıktan SONRA taksitlendirilmiş olabilir: o borcu bölüştüren Mevcut Borç kartının taksitleri de odur (S-258-112 = A).
const cardOfDebt = cards => (item, debt) => (cards.get(item.planId)?.consumedFrom || []).some(({ target }) => DEBT_HOMES[0](target, debt) || DEBT_HOMES[1](target, debt));

// M13 (S3): açık şüpheli kayıtların kalanı, kayıt gününe kadar doğmuş açık borç kalemlerinden S2 sırasıyla şüpheli kuyruğuna (yetmezse sonrakilerden). assemble ve doubtfulBefore'un TEK kuralı.
// Dönüş: held (kalem anahtarı → kuruş), amount (Σ), byRecord (kalem anahtarı → [{ recordId, minor }] — 2.5.0 Ç5-A tur 3c, K-1 (b); kayıt kimliği girdide `id` varsa).
// 2.5.4 (S-254-IKI-SUPHELI = A): devreden kalem kayda KENDİ belge günüyle girer (`holdDay`; yalnız carinin bütün günleri kesinse — withDevir), devrin günüyle değil. Yoksa iki şüpheli kaydı olan caride
// ilk kayıt, kendisinden sonra kesilmiş ve vadesi önce gelen faturayı da tutuyordu: Gecikmiş 1.500 yerine 0. Devirsiz dosyada `holdDay` yoktur, davranış aynıdır.
// pins (2.5.8; yalnız doubtfulHoldings): tamamı değersiz yazılmış kayıtların saklı borçları — yerinde durur, başka kayıt onu tutamaz. Borç artık yoksa (ödenmiş, iade edilmiş) yok sayılır.
// record.debts (S-258-112 = A; yalnız doubtfulHoldings): kaydın kendi borçları — kayıt önce onları tutar, artanı sıradan.
function holdDoubtful(net, doubtfulRecords = [], pins = []) {
  const held = new Map();
  const holdOwn = (debt, most, each = () => {}) => {
    let rest = Math.min(debt.minor, most);
    for (const fits of [...DEBT_HOMES, cardOfDebt(net.cards)]) for (const item of net.items) {
      if (!(rest > 0) || item.sign < 0 || !fits(item, debt)) continue;
      const take = Math.min(rest, item.left - (held.get(item.key) || 0));
      if (!(take > 0)) continue;
      held.set(item.key, (held.get(item.key) || 0) + take);
      rest -= take;
      each(item, take);
    }
  };
  for (const pin of pins) holdOwn(pin, pin.minor);
  const byRecord = new Map();
  let amount = 0;
  const openDebit = net.items.filter(item => item.sign > 0 && item.left > 0).sort(s2);
  const records = [...doubtfulRecords].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  const restOf = new Map(records.map(record => [record, Math.max(0, Math.round(Number(record.remainingMinor) || 0))]));
  for (const record of records) for (const debt of record.debts || []) holdOwn(debt, restOf.get(record), (item, take) => {
    restOf.set(record, restOf.get(record) - take);
    amount += take;
    if (!byRecord.has(item.key)) byRecord.set(item.key, []);
    byRecord.get(item.key).push({ recordId: record.id ?? "", minor: take, own: true });
  });
  for (const record of records) {
    let rest = restOf.get(record);
    for (const pass of [true, false]) {
      for (const item of openDebit) {
        if (!(rest > 0)) break;
        if (pass && (item.holdDay ?? item.born) > record.date) continue;
        const free = item.left - (held.get(item.key) || 0);
        const take = Math.min(free, rest);
        if (!(take > 0)) continue;
        held.set(item.key, (held.get(item.key) || 0) + take);
        rest -= take;
        amount += take;
        if (!byRecord.has(item.key)) byRecord.set(item.key, []);
        const list = byRecord.get(item.key);
        const last = list[list.length - 1];
        if (last && last.recordId === (record.id ?? "") && !last.own) last.minor += take;
        else list.push({ recordId: record.id ?? "", minor: take });
      }
    }
  }
  return { held, amount, byRecord };
}

/**
 * 2.5.5 (S-MMI-5 = A): carinin şüpheli kayıtlarının tuttuğu borçlar, kayıt kayıt — holdDoubtful'un dökümü (net görünüm; buildObligations ile aynı ön geçişler). Değersiz Alacak'ın KDV payı
 * okur (lib/bank/doubtful-vat.mjs). Dönüş: Map(kayıt kimliği → [{ key, lineId, invoiceId, planId, at: yazıldığı an, day: günü, minor, own }]), borçlar kapama sırasıyla (S2); kaydın kendi borçları (own) önce.
 */
export function doubtfulHoldings(given, pins = []) {
  const input = withDevir(withPosRefunds(withEditCuts(given)));
  const { net } = bothQueues(input, implicitRefunds(input));
  const { byRecord } = holdDoubtful(net, input.doubtfulRecords || [], pins);
  const out = new Map();
  for (const { key, lineId = "", invoiceId = "", planId = "", at = "", holdDay, born = "" } of net.items.filter(item => byRecord.has(item.key)).sort(s2)) {
    for (const { recordId, minor, own = false } of byRecord.get(key)) {
      if (!out.has(recordId)) out.set(recordId, []);
      out.get(recordId).push({ key, lineId, invoiceId, planId, at, day: holdDay ?? born, minor, own });
    }
  }
  for (const debts of out.values()) debts.sort((a, b) => b.own - a.own);
  return out;
}

/**
 * 2.5.0 Ç5-A tur 3c (BAŞ MİMAR KARARI K-1; C5-ACILIS-TASARIM §19): belirli bir ANA kadarki şüpheli dağılımı (M13), kalem başına kayıtlarıyla — defter (lib/doubtful-gl.mjs ayırıcı)
 * tahsilat tahsilat ilerleyerek okur. Kesit: girdinin satırlarından kuyruğun KENDİ olay anahtarıyla (tarih → gün sınıfı → kayıt anı → yazım sırası) `lineId` satırından ÖNCE gelenler; satırın
 * kendisi dahil değil. include(line) → true / false verirse o satır için anahtarın yerine geçer (ayırıcının aynı gün işlediği alacaklar; undefined → anahtar). Şüpheli kalanları girdinin
 * `doubtfulRecords`'undan ([{ id, date, remainingMinor }] — çağıran o anki durumu verir). Kuyruğun KAPAMA KURALI aynıdır (net görünüm; implicitRefunds + runQueue); buildObligations'ın
 * çıktısına dokunmaz. Dönüş: Map(kalem anahtarı — `inv:<fatura>`, `line:<satır>` … → { minor, records: [{ recordId, minor }] }); amount: satırın tutarı; lockCut: kilidin
 * faturaya yazdırmadığı ve bağsız para gibi sıradaki borca giden kısmı; owed: satırdan hemen önce carinin borcu.
 */
export function doubtfulBefore(given, { lineId, include = null } = {}) {
  const plain = withEditCuts(given); // S241 = A (§20.1): kuyrukla aynı girdi
  // 2.5.4 D1: devir ön geçişi de kuyrukla aynı — devreden fatura kalemi bağın aradığı anahtarla (`inv:`) kurulur, net satır ile kart taksitleri iki kez sayılmaz. Önceden yalnız devirde şüpheli
  // payı olan caride koşuyordu: yeni yılda şüpheliye alınan carinin eski yıl faturasına bağlı tahsilatı 128'den hiç düşmüyor, devir (ve Devri Yenile) hesap tutarsızlığı diye duruyordu.
  // Devirsiz dosyada girdi AYNEN (withDevir satırlara dokunmaz).
  const input = withDevir(plain);
  const lines = input.lines || [];
  const cut = lines.find(line => line.id === lineId);
  if (!cut) return new Map();
  const byId = new Map((input.invoices || []).map(invoice => [invoice.id, invoice]));
  const kindOf = line => (line.origin === "invoice" ? byId.get(line.sourceId)?.kind || "" : "");
  const chequeEvents = input.chequeEvents || new Map();
  // Gün sınıfı (queueOnce ile aynı: borç / yükümlülük 0, ödeme / alacak 2); kart satırları (taksitler 0, Mevcut Borç kartının açılışı ve kart tahsilatı 2).
  const clsOf = line => {
    if (line.origin === "plan") return line.kind === "plan" && !line.covers ? 0 : 2;
    const role = classifyLine(line, { invoiceKind: kindOf(line), chequeEvent: chequeEvents.get(line.id) || "" });
    return role.recvDue || role.payDue ? 0 : 2;
  };
  const sorted = [...lines].sort((a, b) => (a.date === b.date ? String(a.at || "").localeCompare(String(b.at || "")) : a.date < b.date ? -1 : 1));
  const rank = new Map(sorted.map((line, index) => [line.id, index]));
  const keyOf = line => ({ date: line.date, cls: clsOf(line), at: String(line.at || ""), rank: rank.get(line.id) ?? 0, sub: 0 });
  const edge = keyOf(cut);
  // 2.5.0 tek aday düzeltme turu S212 = A (05.11 (2) 24 = A + S192 = A): kesit satırı KUYRUĞA GİRER — bağı hedefini her durumda kapatır (bağlar kuyrukta bağsız ödemelerden önce
  // işlenir), hedefi önceden kapatmış bağsız ödeme serbest kalıp kendi tarihinde yeniden dağılır; satırın KENDİ ödemesi ise şüpheli dağılımına girmez (aşağıda kalemlerin kalanına geri
  // eklenir: "satırdan önceki an"). Önceden satır kesite hiç girmiyordu: bağsız ödemeyle kapanmış hedef faturanın şüpheli payı 0 sayılıyor, bağlı tahsilat 120'den düşüyordu.
  const kept = lines.filter(line => {
    if (line.id === lineId) return true;
    if (line.date !== cut.date) return line.date < cut.date;
    const forced = include ? include(line) : undefined;
    if (forced === true || forced === false) return forced;
    return eventOrder(keyOf(line), edge) < 0;
  });
  // 2.5.1 S-SUR-1 = B: kesitin kendi satırlarıyla (kesitten sonraki iade asıl tahsilatı azaltmaz).
  const part = withPosRefunds({ ...input, lines: kept });
  const { net } = bothQueues(part, implicitRefunds(part));
  // Satırın kapattığı tutarlar kalemlerin kalanına geri eklenir (yalnız şüpheli dağılımı için; kuyruğun çıktısı değişmez).
  const own = new Map();
  for (const item of net.items) {
    const paid = (item.closures || []).reduce((sum, closure) => (closure.payer?.lineId === lineId && !closure.reverse ? sum + closure.amount : sum), 0);
    if (paid > 0) own.set(item.key, paid);
  }
  const view = own.size ? { ...net, items: net.items.map(item => (own.has(item.key) ? { ...item, left: item.left + own.get(item.key) } : item)) } : net;
  const { held, byRecord } = holdDoubtful(view, input.doubtfulRecords || []);
  const out = new Map();
  for (const [key, minor] of held) out.set(key, { minor, records: byRecord.get(key) || [] });
  // Kilidin faturaya yazdırmadığı kısım (kuruş; S-255-7 = A). Faturanın açığını aşan kısım burada YOK: 2.5.4'teki gibi 120'de kalır, normal borç yetmiyorsa kayıt reddedilir (S181 = B).
  const mine = net.items.filter(item => item.lineId === lineId);
  const total = pick => mine.reduce((sum, item) => sum + (pick(item) || 0), 0);
  out.amount = total(item => item.amount);
  out.lockCut = total(item => item.lockCut);
  out.lockCutDay = mine.find(item => item.lockCut)?.lockCutDay || "";
  // Satırdan hemen önce carinin borcu (kuruş): kuyrukta kalanlar + satırın kendi tutarı.
  out.owed = net.items.reduce((sum, item) => sum + item.sign * item.left, 0) + out.amount;
  return out;
}

function assemble(input, side, net) {
  const { invoices = [], today = "", doubtfulRecords = [] } = input;
  const byId = new Map(invoices.map(invoice => [invoice.id, invoice]));
  const tl = minor => roundMoney(minor / 100);
  const closerOf = (closure, mode = closure.own ? "linked" : closure.mode) => {
    const line = closure.payer?.line || {};
    return { id: line.id || closure.payer?.lineId || "", date: line.date || closure.date || "", label: line.label || "", note: line.note || "", method: line.method || "", amount: tl(closure.amount), mode };
  };
  // Kapsanan (Mevcut Borç kartının tükettiği) kısmın ödenmeyen kalanı (K6.5 a): kartın taksitlerinden kapanan tutar tüketim sırasıyla kalemlere düşülür.
  const coveredLeftOf = state => {
    const out = new Map();
    for (const card of state.cards.values()) {
      if (card.kind !== "cover" || !card.consumedFrom) continue;
      // S101 = A: avansla ödenmiş sayılan kısım (card.advance) kartın tükettiği kalemleri ödemez (o borç zaten avansla kapanmıştı) — düşülür.
      let paid = card.installments.reduce((sum, inst) => sum + (inst.amount - inst.left), 0) - (card.advance || 0);
      const payers = card.installments.flatMap(inst => inst.closures.filter(closure => closure.payer?.kind !== "advance"));
      for (const { target, take } of card.consumedFrom) {
        const settled = Math.min(paid, take);
        paid -= settled;
        // Devirle taşınan kartın payı kartın kendi satırındadır; devir kaleminin satırı onu taşımaz.
        if (input.devir?.cards.has(card.planId) && devirRowOf(input, target)) continue;
        const row = out.get(target.key) || { left: 0, byCard: {}, closers: [] };
        row.left += take - settled;
        row.byCard[card.planId] = (row.byCard[card.planId] || 0) + (take - settled);
        let share = settled;
        for (const closure of payers) {
          if (!(share > 0)) break;
          const used = Math.min(share, closure.amount - (closure.usedForCover || 0));
          if (!(used > 0)) continue;
          closure.usedForCover = (closure.usedForCover || 0) + used;
          row.closers.push(closerOf({ ...closure, amount: used }, closure.mode === "auto" ? "auto" : "linked"));
          share -= used;
        }
        out.set(target.key, row);
      }
    }
    return out;
  };
  const sideCovered = coveredLeftOf(side);
  const netCovered = coveredLeftOf(net);
  // S-258-14 = A: Alacak Yaz (taksit indirimi dahil) faturanın ödemesi değildir (side) ama kartın Kalan'ından düşer (net). Taksitli faturanın gösterilen açığı kartıyla aynı olsun diye kapattığı
  // pay ayrı alandır (noted; routes/invoices.mjs shownState). Ölçü: aynı taksitlerin iki geçişteki kalanının farkı; alışın kapattığı pay girmez (onu Mahsup Et kapatır), toplam Alacak Yaz'ın
  // borç kapatan tutarını aşmaz. Faturanın kendi açığı, Kapatanlar ve yazma yolları AYNEN.
  const closedBy = (type, item) => item.closures.reduce((sum, c) => (!c.reverse && closureTypeOf(c.payer) === type ? sum + c.amount : sum), 0);
  const [sideNotes, netNotes] = [side, net].map(state => state.items.reduce((sum, item) => sum + closedBy("alacak", item), 0));
  let noteRoom = Math.max(0, netNotes - sideNotes);
  const takeNote = gap => {
    const noted = Math.max(0, Math.min(noteRoom, gap));
    noteRoom -= noted;
    return noted;
  };
  /**
   * Kalemler (kartın taksitleri ya da faturanın peşin kısmı) → Alacak Yaz'ın kapattığı pay, kalan ve kalanda vadesi geçmiş olan var mı (kuruş). O pay önce kapattığı taksitten düşülür; o taksiti fatura
   * durumunda para kapatmışsa (para bir sonrakine kayar) vadesi önce gelen açık taksitten.
   */
  const notedOf = items => {
    const inNet = item => net.itemByKey.get(item.key);
    const left = items.reduce((sum, item) => sum + item.left, 0);
    const noted = takeNote(left - items.reduce((sum, item) => sum + (inNet(item) ? inNet(item).left + closedBy("alis", inNet(item)) : item.left), 0));
    const open = [...items].sort((x, y) => (x.vade < y.vade ? -1 : Number(x.vade > y.vade))).map(item => ({ item, left: item.left }));
    let rest = noted;
    for (const cap of [item => (inNet(item) ? closedBy("alacak", inNet(item)) : 0), () => Infinity]) for (const row of open) {
      const take = Math.min(rest, row.left, cap(row.item));
      row.left -= take;
      rest -= take;
    }
    return { noted, open: left - noted, late: open.some(row => row.left > 0 && row.item.vade < today) };
  };
  // Kartın fatura açığı: faturası geçen yılda kalan kartta da aynı ölçü okunur (lib/devir/open-items.mjs carriedInvoices).
  const cardOpen = new Map();
  const openOf = card => {
    const share = notedOf(card.installments);
    cardOpen.set(card.planId, { open: tl(share.open), late: share.late });
    return share;
  };
  // Mevcut Borç kartının bir borçtan aldığı payın net kalanı: `borç|kart` → kuruş.
  const coverRest = new Map();
  for (const card of noteRoom > 0 ? net.cards.values() : []) {
    if (card.kind !== "cover" || !card.consumedFrom) continue;
    let paid = card.installments.reduce((sum, inst) => sum + inst.amount - inst.left - closedBy("alis", inst), 0) - (card.advance || 0);
    for (const { target, take } of card.consumedFrom) {
      const settled = Math.max(0, Math.min(paid, take));
      paid -= settled;
      const key = `${target.key}|${card.planId}`;
      coverRest.set(key, (coverRest.get(key) || 0) + take - settled);
    }
  }
  // ---- Fatura durumu (G2) ----
  const out = new Map();
  const notesOf = new Map(side.items.filter(item => item.kind === "note").map(item => [item.line.sourceId, item]));
  // 2.5.3 P1b — KS41-1 = B, KS42-2 = A (KULLANICI KARARLARI 12.12.2026 07:57 / 10:43 UTC; D BM-253-SORU-1 / -5): taksitli faturanın (faturanın KENDİ kartı var) iadesinde
  // kartın / faturanın açığını aşan kısım carinin AVANSIDIR — iade belgesinde açık 0 (kilitli ya da kilitsiz). Avans bağsız alacak olarak kuyrukta AYNEN kalır (bakiye, gecikmiş, K1
  // dağılımı değişmez); yalnız iade belgesinin "açık" gösterimi. Faturanın kendi kartı: devirli dosyada arşiv başvurusunun yeni yıla taşınan kartı, yoksa canlı faturanın "own" kartı
  // (sıra 4 ownCardOf ile aynı ölçü).
  const archived = input.archiveReturns || null;
  const ownCardReturn = invoice => {
    const archive = archived?.returns.get(invoice.id) || null;
    if (archive) return Boolean(side.cards.get(archived.cards.get(archive.id) || ""));
    const original = byId.get(invoice.originalId || "");
    const card = original?.planId ? side.cards.get(original.planId) : null;
    return Boolean(card && card.kind === "own" && card.invoiceId === original.id);
  };
  for (const invoice of invoices) {
    const payable = cents(invoice.payable);
    let row;
    if (RETURNS.has(invoice.kind)) {
      const note = notesOf.get(invoice.id);
      // Kendi kartlı (taksitli fatura) iadede artan carinin AVANSI, iade belgesi açık 0 — kilitli de kilitsiz de (2B-S3 = A, S-D82-1 = A, KS41-1 = B;
      // 2.5.3 BM-253-P1E-KAHIN: kilitsizi ayıran P1e satırı geri alındı).
      const left = note && !ownCardReturn(invoice) ? note.left : 0;
      const open = Math.max(0, Math.min(payable, left));
      // İade belgesinin kapatanları: geri ödemesi ve alacağın kapattığı (asıl fatura, en eski borç).
      row = { payable: tl(payable), paid: tl(payable - open), open: tl(open), closers: note ? note.closures.map(c => closerOf(c, c.mode)) : [] };
    } else {
      const doc = side.itemByKey.get(`inv:${invoice.id}`);
      if (!doc) {
        out.set(invoice.id, { payable: tl(payable), paid: 0, open: tl(invoice.status === "issued" ? payable : 0), excess: 0, covered: 0, coveredBy: {}, closers: [], _missing: true });
        continue;
      }
      const card = invoice.planId ? side.cards.get(invoice.planId) : null;
      const cov = sideCovered.get(doc.key);
      // FATURA DURUMU (G2) taksitli faturada — Ç5-B tur 2b-2, S99 = A (KULLANICI KARARI 10.11 13:27, AYNEN: "FATURA DURUMU da TEK kuyruktan: bağsız avans vade sırasıyla taksitli
      // faturanın taksitlerini de kapatır … fatura listesi, kart, Vade Takip ve zil AYNI sayıyı gösterir; Σ fatura açığı = cari bakiyesi. 'Taksitli faturanın açığı = kartının
      // kalanı' kuralı KUYRUK kalanıyla sürer (2.4.9'daki 'bağsız para taksitli faturanın kartına harcanmaz' kuralı bu kararla DEĞİŞTİ)"): açık = kendi kartının taksitlerinin
      // ve peşin kısmının KUYRUK kalanı — bağsız kapanış (Otomatik, kilitli dönem) dahil; kapatanlarda da görünür. Önceden yalnız BAĞLI ödeme sayılıyordu (v2.0.23 Bulgu 2).
      // Yazma yolları (kartın kendi hedefi ownTarget, iade küçültmesi) kartın KENDİ hesabıyla AYNEN (S118 = B: kart tahsilatı sınırı kartın kendi kalanından).
      const docLeft = doc.left;
      const instLeft = card ? card.installments.reduce((sum, inst) => sum + inst.left, 0) : 0;
      const open = Math.max(0, Math.min(payable, docLeft + (cov?.left || 0) + instLeft));
      const closers = [...doc.closures.filter(c => !c.reverse).map(c => closerOf(c)), ...(cov?.closers || []), ...(card ? card.installments.flatMap(inst => inst.closures.filter(c => !c.reverse).map(c => closerOf(c))) : [])];
      const excess = doc.linkOverflow || 0;
      const coveredBy = {};
      for (const [planId, value] of Object.entries(cov?.byCard || {})) if (value > 0) coveredBy[planId] = tl(value);
      row = { payable: tl(payable), paid: tl(payable - open), open: tl(open), excess: tl(excess), covered: tl(Math.min(open, cov?.left || 0)), coveredBy, closers, vade: doc.vade, overdueLeft: 0 };
      // Taksitli faturanın gecikmişi: vadesi geçmiş açık taksit (bugün vadeli değil) ya da açık peşin kısmı.
      if (card) row.overdueLeft = card.installments.filter(inst => inst.vade < today).reduce((sum, inst) => sum + inst.left, 0) + (doc.vade < today ? docLeft : 0);
      if (card) {
        const [plan, cash] = [openOf(card), notedOf([doc])];
        if (plan.noted + cash.noted > 0) row = { ...row, noted: tl(plan.noted + cash.noted), notedLate: plan.late || cash.late };
      } else if (noteRoom > 0) {
        const by = Object.entries(cov?.byCard || {}).map(([planId, value]) => [planId, takeNote(value - (coverRest.get(`${doc.key}|${planId}`) ?? value))]).filter(([, value]) => value > 0);
        if (by.length) row = { ...row, noted: tl(by.reduce((sum, [, value]) => sum + value, 0)), notedBy: Object.fromEntries(by.map(([planId, value]) => [planId, tl(value)])) };
      }
    }
    out.set(invoice.id, row);
  }
  for (const invoice of invoices) {
    let row = out.get(invoice.id);
    let state;
    if (invoice.status === "draft") state = "draft";
    else if (invoice.status === "cancelled") state = "cancelled";
    else if (RETURNS.has(invoice.kind)) state = "return";
    else if (row._missing) state = "open";
    else if (row.open <= 0.005) state = "paid";
    else if (invoice.planId) state = row.overdueLeft > 0 ? "overdue" : "installment";
    else if ((invoice.dueDate || row.vade || "") < today) state = "overdue"; // S1: vadesiz faturanın vadesi belge günü
    else state = row.paid > 0 ? "partial" : "open";
    const { _missing, overdueLeft, vade, ...clean } = row;
    out.set(invoice.id, { ...clean, state, label: PAY_STATES[state] });
  }
  // ---- Net kuyruk (G1) ----
  // M13: açık şüpheli kayıtların kalanı, kayıt gününe kadar doğmuş açık borç kalemlerinden S2 sırasıyla şüpheli kuyruğuna (yetmezse sonrakilerden) — holdDoubtful.
  const doubtful = { amount: 0, items: [] };
  const { held, amount: heldAmount, byRecord } = holdDoubtful(net, doubtfulRecords);
  doubtful.amount = heldAmount;
  const viewItems = [];
  for (const item of net.items) {
    if (item.kind === "pseudo") continue;
    // Şüpheli kuyruğundaki kısım (M13) kalemde görünür (2.4.5 KS7: şüpheliye alma kalemi kapatmaz), gecikmişe girmez (S3 / S7).
    const remaining = item.left;
    if (held.get(item.key)) doubtful.items.push({ key: item.key, kind: item.kind, lineId: item.lineId, invoiceId: item.invoiceId || "", planId: item.planId || "", itemId: item.itemId || "", vade: item.vade, amount: tl(held.get(item.key)) });
    if (!(remaining > 0)) continue;
    viewItems.push({ key: item.key, kind: item.kind, side: item.sign > 0 ? "receivable" : "payable", lineId: item.lineId || "", invoiceId: item.invoiceId || "", planId: item.planId || "", itemId: item.itemId || "", seq: item.seq || 0, origin: item.line?.origin || (item.planId ? "plan" : ""), lineKind: item.line?.kind || "", date: item.date, ...(item.day ? { day: item.day } : {}), vade: item.vade, at: item.at, rank: item.rank, sub: item.sub, amount: tl(item.amount), remaining: tl(remaining), promise: item.promise || "", due: Boolean(item.due), doubtful: tl(held.get(item.key) || 0) });
  }
  viewItems.sort(s2);
  const entries = new Map();
  for (const item of net.items) {
    if (!item.lineId || !item.due || item.kind === "invoice" || item.kind === "installment" || item.kind === "plan-rest" || item.kind === "pseudo") continue;
    const cov = netCovered.get(item.key);
    const sideName = item.sign > 0 ? "receivable" : "payable";
    // Kalan = yükümlülüğün açık kısmı (iadeye bağlı geri ödemenin iadeyi aşan avansı yükümlülük değildir — K-a).
    const left = Math.max(0, item.left - (item.refundExcess || 0));
    entries.set(item.lineId, { side: sideName, remaining: tl(left + (cov?.left || 0)), covered: tl(cov?.left || 0) });
  }
  const invoiceNet = new Map();
  for (const item of net.items) if (item.kind === "invoice") invoiceNet.set(item.invoiceId, { remaining: tl(item.left), doubtful: tl(held.get(item.key) || 0), covered: tl(netCovered.get(item.key)?.left || 0), vade: item.vade });
  // 2.5.3 P1b — KS41-2 = B / KS42-1 = A: sınıftaki Mevcut Borç kartları (iade belgesinin keptCovers alanı — routes/invoices.mjs retarget; işaretli iade + kilit hâlâ asıl faturayı kapsıyor:
  // asıl fatura günü ≤ iadenin günündeki güncel kilit — routes/invoices.mjs underLock ile aynı ölçü). Girdide alan yoksa boş (davranış AYNEN).
  const keptCoverPlans = new Set();
  const keptCoverOriginals = new Map(); // 2.5.3 P1c: kart → sınıfın asıl faturaları
  const classLock = bondLockOf(input);
  for (const invoice of invoices) {
    if (invoice.kind !== "sale_return" || invoice.status !== "issued" || !invoice.keptCovers || !(invoice.lockMark === 1 || invoice.lockMark === true)) continue;
    let list = invoice.keptCovers;
    if (typeof list === "string") {
      try {
        list = JSON.parse(list);
      } catch {
        list = [];
      }
    }
    const originalDay = side.itemByKey.get(`inv:${invoice.originalId || ""}`)?.date || "";
    const returnDay = notesOf.get(invoice.id)?.line?.date || "";
    const lock = returnDay ? classLock(returnDay) : "";
    // 2.5.3 P1c: kayıt { [kart]: iadenin o karttaki payı (TL) } (kilit kalkınca kart bu kadar küçülür — routes/invoices.mjs relockCovers); eski taslak biçimi (kart listesi) de okunur.
    const plans = Array.isArray(list) ? list : list && typeof list === "object" ? Object.keys(list) : null;
    if (!lock || !originalDay || originalDay > lock || !plans) continue;
    for (const planId of plans) {
      keptCoverPlans.add(String(planId));
      if (!keptCoverOriginals.has(String(planId))) keptCoverOriginals.set(String(planId), new Set());
      keptCoverOriginals.get(String(planId)).add(String(invoice.originalId || ""));
    }
  }
  // 2.5.5 (S-254-KART-KALAN = B, S-255-9 = A): kartın kırpılan payını (EK-2B 32 — paranın kapatmadığı eksik) bir Alacak Yaz ya da alış kapatmıştır: karttan SONRA, kartın gününe / öncesine yazılmış satır kart
  // açılmadan netleşir (S97 = A); Mahsup Et onu kartın taşıdığı borçla kapatır (karar (2)); sonraki bir bağ borcu tüketince önceki netleşme kartın payına kayar. Dönüş: kartın { alacak, alis }
  // payı (kuruş); bir kalem kartlara toplam tutarı kadar sayılır. YALNIZ GÖSTERİM — kapama sırası, taksitlerin kalanı, gecikmiş değişmez.
  const trimLeft = new Map();
  const trimShares = card => {
    const shares = { alacak: 0, alis: 0 };
    let cut = card.kind === "cover" ? card.installments.reduce((sum, inst) => sum + Math.max(0, (inst.amount0 ?? inst.amount) - inst.amount), 0) : 0;
    const count = (item, limit) => {
      const left = item ? trimLeft.get(item) ?? item.amount0 ?? item.amount : 0;
      const take = Math.min(cut, left, limit);
      if (!(take > 0)) return;
      trimLeft.set(item, left - take);
      shares[closureTypeOf(item)] += take;
      cut -= take;
    };
    if (!(cut > 0)) return shares;
    for (const item of net.items) if (item.sign < 0 && item.due && item.date <= card.date && item.recorded > card.at) count(item, Infinity);
    const closures = (cut > 0 ? card.measure?.set || [] : []).flatMap(debt => debt.closures.filter(c => !c.reverse).map(c => ({ ...c, debt })));
    for (const c of closures) if (c.mode === "offset") count(net.items.find(item => item !== c.debt && item.due && item.closures.some(other => other.payer === c.payer)), c.amount);
    for (const c of closures) if (c.payer?.due) count(c.payer, c.amount);
    return shares;
  };
  // 2.5.7 (A22, G1, S-256-10 = A) — kartın taksitlerinde görünmeyen kapanışlar; YALNIZ GÖSTERİM (kapama sırası, taksitlerin kalanı, gecikmiş değişmez), hep kartın içine aldığı borçların karttan SONRA
  // yazılmış kapanışlarından, bir kapanış bir kez sayılarak:
  //   (1) stoktan iadenin karttan düştüğü pay (stockCuts): kart zaten küçüldü. İade taksiti kapattıysa kartın açıkta bıraktığı borcu başka bir kayıt kapatmıştır: pay o kaydın adıyla (para → Tahsil
  //       Edilen, Alacak Yaz, alış) yazılır — kart 1.200, önceden 350 alınmış, iade 100 → 1.100 / 350 / 750 (iade önce yazılsa da aynı).
  //   (2) borca "Kapatılacak Fatura" ile bağlı tahsilatın kırptığı pay (EK-2B 32; prepay yalnız bağsız parayı sayar): Tahsil Edilen.
  //   (3) kartın taksitlere BÖLÜNMEMİŞ kısmı alttaki borçla kapanır: borcun kartlar dışında açık kalanı bölünmemiş kısımdan azsa aradaki pay kapanmıştır (kart 900, 300'ü bölünmemiş, 350 tahsilat →
  //       bu kısmın 300'ü). Dönüş: taksit satırı olmayan bu payın türleri (TL) ya da null (routes/plans.mjs shownTotals).
  const SHARE_FIELD = { tahsilat: "collected", iade: "returned", alacak: "nettedNote", alis: "nettedBuy" };
  const inCover = card => keptCoverPlans.has(card.planId);
  const shownExtra = new Map();
  const closureUsed = new Map();
  const debtsOfCard = card => card.measure?.set || [];
  const debtsUnder = card => {
    // Tutarı değil yalnız BÖLÜNMÜŞ kısmı tek bir borca eşit düşen kart (S110-elle seçimi) o borçtan ibaret değildir: bölünmemiş kısmı öbür borçlarda durur.
    const wide = card.rule === "S110-elle" && !debtsOfCard(card).some(debt => (debt.amount0 ?? debt.amount) >= card.coverGross) ? card.openCandidates || [] : [];
    return [...new Set([...debtsOfCard(card), ...(card.openedOver || []), ...wide])];
  };
  const unplannedOf = card => Math.max(0, (card.coverGross || 0) - (card.coverTotal || 0));
  const ownLeft = (card, debt) => Math.max(0, debt.left - grownOn(net.cards, card, debt));
  // Bölünmemiş kısmı olan birden çok kart aynı borcu gösteriyorsa borcun açığı bir kez sayılır: önce açılan karttan başlayarak her karta altındaki borçlardan düşen en büyük pay (kart → kuruş; tek kartta null).
  const openShares = (() => {
    const list = [...net.cards.values()].filter(card => card.kind === "cover" && unplannedOf(card) > 0).sort((a, b) => (a.at === b.at ? a.rank - b.rank : a.at < b.at ? -1 : 1));
    if (list.length < 2) return null;
    const free = new Map();
    const held = new Map(list.map(card => [card, new Map()]));
    const under = new Map(list.map(card => [card, debtsUnder(card)]));
    for (const [card, debts] of under) for (const debt of debts) free.set(debt, Math.max(free.get(debt) || 0, ownLeft(card, debt)));
    // Karta pay: borçta boş yer varsa oradan; yoksa o borcu tutan kart başka borcuna kaydırılabiliyorsa oradan.
    const reach = (card, want, seen) => {
      for (const debt of under.get(card)) {
        if (seen.has(debt)) continue;
        seen.add(debt);
        let take = Math.min(want, free.get(debt));
        if (take > 0) free.set(debt, free.get(debt) - take);
        else for (const other of list) {
          const has = other === card ? 0 : held.get(other).get(debt) || 0;
          take = has > 0 ? reach(other, Math.min(want, has), seen) : 0;
          if (take > 0) {
            held.get(other).set(debt, has - take);
            break;
          }
        }
        if (!(take > 0)) continue;
        held.get(card).set(debt, (held.get(card).get(debt) || 0) + take);
        return take;
      }
      return 0;
    };
    const shares = new Map();
    // Borcu belli kart önce kendi borcundan pay alır; kalanı öbürleriyle birlikte dağıtılır.
    for (const card of list) for (const debt of card.guess ? [] : under.get(card)) {
      const take = Math.min(card.wholeFrom?.get(debt.key) || 0, free.get(debt));
      if (!(take > 0)) continue;
      free.set(debt, free.get(debt) - take);
      held.get(card).set(debt, take);
      shares.set(card, (shares.get(card) || 0) + take);
    }
    for (const card of list) {
      let want = unplannedOf(card) - (shares.get(card) || 0);
      for (let take = -1; want > 0 && take !== 0; want -= take) take = reach(card, want, new Set());
      shares.set(card, unplannedOf(card) - want);
    }
    return shares;
  })();
  const coverShares = (card, map, cutRows, stockCuts) => {
    // Birden çok kartın bölünmemiş kısmı aynı borçları gösteriyorsa önce bu kartınkinin durduğu borç, en son başka kartınkinin durduğu borç: aynı ödeme öbür kartın payını tüketmesin.
    const heldBy = debt => (card.wholeFrom?.has(debt.key) ? 0 : debt.wholeMark > 0 ? 2 : 1);
    const debts = openShares || (card.wholeFrom && !card.guess) ? debtsUnder(card).sort((a, b) => heldBy(a) - heldBy(b)) : debtsUnder(card); // 2.5.8: kısmen bölünmüş tek kartta da kendi borcu önce
    const unplanned = unplannedOf(card);
    const cutsOf = stockCuts ? card.installments.flatMap(inst => inst.closures.filter(c => !c.reverse && c.payer?.line?.origin === "stock" && (stockCuts.get(c.payer.line.sourceId)?.[card.planId] || 0) > 0).map(c => ({ inst, c }))) : [];
    if (!(cutRows.size || (debts.length && (unplanned || cutsOf.length)))) return null;
    const shrunk = new Map();
    for (const [id, cuts] of stockCuts || []) if (cuts[card.planId] > 0) shrunk.set(id, cents(cuts[card.planId]));
    for (const { id, cuts } of returnCutsOf(input)) if (cuts.get(card.planId) > 0) shrunk.set(id, cuts.get(card.planId));
    for (const { c } of cutsOf) shrunk.set(c.payer.line.sourceId, Math.max(0, (shrunk.get(c.payer.line.sourceId) || 0) - c.amount));
    // Karttan önce yazılmış kapanış kartın dışındadır: kart açılırken borçtan düşülmüştü. Faturaya sonradan eklenen peşinat ise faturanın kendi kayıt anını taşır (Düzenle; G1) — önceki kapanışların kart
    // açılırken düşülmüş kısmı aşan payı karttan sonradır.
    const later = c => c.payer.line?.planId === card.planId || String(c.payer.recorded || "") > String(card.at || "");
    const closures = debts.flatMap(debt => debt.closures.filter(c => !c.reverse && c.payer && c.mode !== "offset").map(c => ({ c, debt, later: later(c) })));
    // Başka kartın taksitlerine alınmış pay bu kart açılırken kapanmış değildir.
    const elsewhere = debt => [...net.cards.values()].reduce((sum, other) => sum + (other === card ? 0 : (other.consumedFrom || []).reduce((part, entry) => part + (entry.target === debt ? entry.take : 0), 0)), 0);
    const known = Math.max(0, debts.reduce((sum, debt) => sum + Math.max(0, (debt.amount0 ?? debt.amount) - grownOn(net.cards, card, debt) - elsewhere(debt)), 0) - (card.coverGross || 0));
    let early = Math.max(0, closures.reduce((sum, row) => sum + (row.later ? 0 : row.c.amount), 0) - known);
    // S101'in saydığı avans (advClaimed) taksitlerde zaten Tahsil Edilen'dir.
    const claims = new Map(debts.map(debt => [debt, debt.advClaimed || 0]));
    const free = [];
    const claimed = [];
    for (const { c, debt, later: after } of closures) {
      let left = c.amount - (closureUsed.get(c) || 0);
      if ((c.mode === "auto" || c.mode === "locked") && c.payer.kind === "payment") {
        const skip = Math.min(claims.get(debt), left);
        claims.set(debt, claims.get(debt) - skip);
        left -= skip;
        if (skip > 0) claimed.push({ c, later: after, type: closureTypeOf(c.payer), left: skip });
      }
      if (!after) {
        left = Math.min(left, early);
        early -= left;
      }
      // Kartı küçültmüş iadenin o payı kartın tutarında zaten yoktur.
      const id = c.payer.line?.sourceId;
      const took = Math.min(left, shrunk.get(id) || 0);
      if (took > 0) shrunk.set(id, shrunk.get(id) - took);
      if (left > took) free.push({ c, later: after, type: c.payer.kind === "note" && c.payer.line?.origin === "invoice" ? "iade" : closureTypeOf(c.payer), left: left - took });
    }
    // want kadar payı türüne göre dağıtır: only — aranan kapanışlar; give(tür, kuruş).
    const spread = (want, only, give, rows = free) => {
      for (const row of rows) {
        if (!(want > 0)) break;
        const take = only(row) ? Math.min(row.left, want) : 0;
        if (!(take > 0)) continue;
        row.left -= take;
        closureUsed.set(row.c, (closureUsed.get(row.c) || 0) + take);
        want -= take;
        give(row.type, take);
      }
      return want;
    };
    const add = (row, field, amount) => (row[field] = tl(Math.round((row[field] || 0) * 100) + amount));
    const budget = new Map();
    for (const { inst, c } of cutsOf) {
      const id = c.payer.line.sourceId;
      const row = map.get(inst.itemId || "rest");
      const left = budget.get(id) ?? cents(stockCuts.get(id)[card.planId]);
      const share = Math.min(left, c.amount);
      spread(share, item => item.type !== "iade", (type, amount) => {
        budget.set(id, (budget.get(id) ?? left) - amount);
        add(row, "returned", -amount);
        add(row, SHARE_FIELD[type], amount);
      });
    }
    // Kartın kendi tahsilatından taksit kapatmayan kısım (borç karta alındıktan sonra azaldı): kırpılan pay o parayla ödenmiştir (S241 = A: kart penceresi kartın kendi hesabıyla aynı).
    let own = card.payments.reduce((sum, row) => sum + row.amount, 0) - card.installments.reduce((sum, inst) => sum + inst.closures.reduce((part, c) => part + (!c.reverse && c.payer?.line?.planId === card.planId ? c.amount : 0), 0), 0);
    for (const [key, cut] of cutRows) {
      const linked = spread(cut, item => item.c.mode === "linked" && item.type === "tahsilat", (type, amount) => add(map.get(key), SHARE_FIELD[type], amount));
      // Karttan ÖNCE yazılmış stoktan iade (avans) kartın borcunu açılırken kapatmıştır: kart küçülmez, o pay İade ile Kapanan'dır — taksitli faturadaki ve Yeni Borç kartındaki gibi.
      const rest = spread(linked, item => item.type === "iade" && !item.later, (type, amount) => add(map.get(key), SHARE_FIELD[type], amount));
      const paid = Math.min(rest, Math.max(0, own));
      if (paid > 0) add(map.get(key), "collected", paid);
      own -= paid;
      spread(rest - paid, () => true, (type, amount) => add(map.get(key), SHARE_FIELD[type], amount), claimed);
    }
    const extra = {};
    const open = openShares?.get(card) ?? debts.reduce((sum, debt) => sum + ownLeft(card, debt), 0);
    // Önce kartın kendi tahsilatı (kartın hesabında zaten sayılı): eski sürümün Alacak Yaz / alış kadar da kestiği kartta aynı pay ikinci kez düşmez.
    const unpaid = spread(Math.max(0, unplanned - open), row => row.c.payer.line?.planId === card.planId, (type, amount) => add(extra, SHARE_FIELD[type], amount));
    const bare = spread(unpaid, () => true, (type, amount) => add(extra, SHARE_FIELD[type], amount));
    // Altındaki borç kapalı (open) ama kapatan paranın avans payı sonraki karta sayılmış: borç kapalı olduğundan bu kartın payı da ödenmiştir.
    const moved = spread(bare, () => true, (type, amount) => add(extra, SHARE_FIELD[type], amount), claimed);
    // Bu kartın bölünmemiş kısmının durduğu borcu sonraki kartın taksitleri içine aldıysa onu kapatan para o kartın öbür borcunda görünür.
    if (moved > 0) {
      const far = [];
      for (const other of net.cards.values()) {
        if (other === card || other.kind !== "cover" || !(other.consumedFrom || []).some(entry => debts.includes(entry.target))) continue;
        for (const debt of debtsUnder(other)) if (!debts.includes(debt) && !far.includes(debt)) far.push(debt);
      }
      const rows = far.flatMap(debt => {
        let skip = debt.advClaimed || 0;
        return debt.closures.filter(c => !c.reverse && c.payer && c.mode !== "offset" && later(c)).map(c => {
          let left = c.amount - (closureUsed.get(c) || 0);
          const part = (c.mode === "auto" || c.mode === "locked") && c.payer.kind === "payment" ? Math.min(skip, left) : 0;
          skip -= part;
          left -= part;
          return { c, type: c.payer.kind === "note" && c.payer.line?.origin === "invoice" ? "iade" : closureTypeOf(c.payer), left };
        });
      });
      spread(moved, row => row.left > 0, (type, amount) => add(extra, SHARE_FIELD[type], amount), rows);
    }
    // Mahsup Et'in bölünmemiş kısma düşen payı (taksitlere düşeni trimShares sayar): karşı kaydın adıyla.
    let bareOffset = moved;
    for (const debt of bareOffset > 0 ? debts : []) for (const c of debt.closures) {
      if (c.mode !== "offset" || c.reverse || !(c.payer.at > String(card.at || ""))) continue;
      const item = net.items.find(row => row !== debt && row.due && row.closures.some(other => other.payer === c.payer));
      const left = item ? trimLeft.get(item) ?? item.amount0 ?? item.amount : 0;
      const take = Math.min(bareOffset, c.amount, left);
      if (!(take > 0)) continue;
      trimLeft.set(item, left - take);
      add(extra, SHARE_FIELD[closureTypeOf(item)], take);
      bareOffset -= take;
    }
    return Object.keys(extra).length ? extra : null;
  };
  const installments = new Map();
  // Kapora (S-258-51 ve 102 = A): faturanın kartında bölünmemiş kısmın düşen avansla kapanan payı, en çok faturada yazılı tutar (deductedBy) kadar. Kapora, kartın gününe kadar (o gün dahil) cariden
  // alınmış paradır; bugün bölünmemiş kısmı, bir taksiti ya da karttan sonra doğmuş bir borcu kapatıyor olabilir (karttan tahsilat önce bölünmemiş kısmı kapatır). Kapora silindiyse o kısmı sonradan
  // kapatan para kapora sayılmaz.
  const deductedBy = new Map(invoices.filter(invoice => invoice.planId && invoice.deducted > 0).map(invoice => [invoice.planId, invoice.deducted]));
  const advanceMoneyOf = card => {
    const reachable = item => item.planId === card.planId || item.date > card.date || (item.date === card.date && String(item.at || "") > String(card.at || ""));
    let money = 0;
    for (const item of net.items) {
      if (item.sign > 0 || item.due || item.fromCard === card.planId || closureTypeOf(item) !== "tahsilat" || String(item.line?.date || "") > card.date) continue;
      money += item.left;
      for (const c of item.closures) if (c.reverse && c.payer.line?.kind !== "out" && reachable(c.payer)) money += c.amount;
    }
    return money;
  };
  for (const card of net.cards.values()) {
    const map = new Map();
    const cutRows = new Map(); // taksitin kırpılmış, Alacak Yaz / alışın kapatmadığı payı (kuruş)
    const trimmed = trimShares(card);
    const loose = []; // sınıftaki kartın taksitleri: [satır, kart seçilmeden alınan paranın kapattığı pay (kuruş)]
    for (const inst of card.installments) {
      const byAccount = inst.closures.filter(c => !c.reverse && c.mode !== "linked").reduce((sum, c) => sum + c.amount, 0);
      // collected (Ç5-B kapanış düzeltmesi, S129 = A): taksitin TAHSİL EDİLEN kısmı — kart tahsilatı (bağlı) + kart seçilmeden gelen bağsız ödemenin payı (tahsilat, evrak,
      // faturasız stok iadesi, kart / bağ fazlası — S50) + avansla ödenmiş sayılan kısım (S101). İki YÜKÜMLÜLÜK kaleminin netleşmesi (elle Alacak, alış faturası — karar
      // (5) / S92) tahsilat değildir: sayılmaz (o caride kartın gösterimi bugünkü gibi kalır — kâhin C16.2 "karşı yönlü kalemli kartlı cari: tanım alanı dışı").
      // Birleşik tur 8 (S151 = B, S158 = A — KULLANICI KARARI 13.11 AYNEN: "taksit kartının 'Tahsil Edilen'i (ve taksit satırının 'Ödenen'i) FATURASIZ stok iadesini SAYMAZ:
      // iade tahsilat değildir … iade ayrı gösterilir"; "'iade tahsilat değildir' HER kartta geçerlidir … faturasız stok iadesi ve Değersiz yazma … SAYILMAZ"): iade / Değersiz
      // Alacak satırının kapattığı pay `collected`dan çıkar, `returned`de ayrı durur. YALNIZ GÖSTERİM — kapama sırası, kalan, gecikmiş, takvim kalemleri değişmez.
      // 2.5.3 P1b — KS41-2 = B / KS42-1 = A (S-KLDK-2 = A, S158 = A): SINIFTAKİ Mevcut Borç kartını (içine aldığı faturaya kilit VARKEN yazılmış, kilidin hâlâ kapsadığı iade —
      // keptCoverPlans) iade küçültmez; iadenin (fatura iade belgesi) kartın taksitini kapatan payı ve kartın iadeden sonra içine aldığı borçtan büyük kalan kırpılmış payı (kapatıcısız —
      // EK-2B 32) "Tahsil Edilen" değildir — İade ile Kapanan'da durur: kartın görünen Kalan'ı = taksitlerin kuyruk kalanı. YALNIZ GÖSTERİM; sınıf dışında AYNEN.
      const inClass = keptCoverPlans.has(card.planId);
      const returnPayer = inClass ? payer => isReturnPayer(payer) || (payer?.kind === "note" && payer.line?.origin === "invoice") : isReturnPayer;
      const typeOf = payer => payer?.devirKapanis || (payer?.due ? "" : returnPayer(payer) ? "iade" : "tahsilat");
      const collected = inst.closures.filter(c => !c.reverse && typeOf(c.payer) === "tahsilat").reduce((sum, c) => sum + c.amount, 0);
      let returned = inst.closures.filter(c => !c.reverse && typeOf(c.payer) === "iade").reduce((sum, c) => sum + c.amount, 0);
      if (inClass) returned += Math.max(0, (inst.amount0 ?? inst.amount) - inst.amount);
      // S-254-KART-KALAN = B, S-255-9 = A: Alacak Yaz (nettedNote) ve alış (nettedBuy) ile kapanan pay — ne tahsilat ne iade, kartın Kalan'ından düşer (routes/plans.mjs shownTotals).
      const netted = type => inst.closures.reduce((sum, c) => (!c.reverse && closureTypeOf(c.payer) === type ? sum + c.amount : sum), 0);
      let cut = inClass ? 0 : Math.max(0, (inst.amount0 ?? inst.amount) - inst.amount);
      const [nettedNote, nettedBuy] = ["alacak", "alis"].map(type => {
        const share = Math.min(cut, trimmed[type]);
        trimmed[type] -= share;
        cut -= share;
        return netted(type) + share;
      });
      if (cut > 0) cutRows.set(inst.itemId || "rest", cut);
      // 2.5.3 P1: taksiti kapatan satış iadelerinin payı (iade kimliği → TL) — iadenin YAZILDIĞI ANDAKİ kesim kaydı bundan okunur (routes/invoices.mjs captureHeld; yalnız iade varsa alan var).
      let byNote = null;
      let ownNote = null; // içinden: iadenin kendi işinin kartı olduğu için kapattığı (ownReturnLinks); kalanı bağsız dağılmıştır
      for (const c of inst.closures) {
        if (c.reverse || c.payer?.kind !== "note" || c.payer.line?.origin !== "invoice" || !(c.amount > 0)) continue;
        const id = String(c.payer.line.sourceId || "");
        (byNote ||= {})[id] = (byNote[id] || 0) + c.amount;
        if (c.mode === "linked") (ownNote ||= {})[id] = (ownNote[id] || 0) + c.amount;
      }
      for (const notes of [byNote, ownNote]) for (const id of Object.keys(notes || {})) notes[id] = tl(notes[id]);
      // S-258-7 = A: taksitten düşen indirimler (cari satırı → TL); nettedNote'un içindedir, ekranda kendi adıyla (İndirim).
      let discounts = null;
      for (const c of input.discounts ? inst.closures : []) if (!c.reverse && input.discounts.has(String(c.payer?.line?.id))) (discounts ||= {})[c.payer.line.id] = roundMoney((discounts[c.payer.line.id] || 0) + tl(c.amount));
      const reserved = inst.itemId ? 0 : Math.round((Number(deductedBy.get(card.planId)) || 0) * 100);
      const deducted = reserved > 0 ? Math.min(reserved, inst.amount - inst.left, advanceMoneyOf(card)) : 0;
      map.set(inst.itemId || "rest", { ...(reserved > 0 ? { reserved: tl(reserved) } : {}), ...(deducted > 0 ? { deducted: tl(deducted) } : {}), remaining: tl(inst.left), doubtful: tl(held.get(inst.key) || 0), paid: tl(inst.amount - inst.left), collected: tl(collected), returned: tl(returned), byAccount: tl(byAccount), amount: tl(inst.amount), vade: inst.vade, seq: inst.seq || 0, ...(byNote ? { byNote } : {}), ...(ownNote ? { ownNote } : {}), ...(discounts ? { discounts } : {}), ...(nettedNote > 0 ? { nettedNote: tl(nettedNote) } : {}), ...(nettedBuy > 0 ? { nettedBuy: tl(nettedBuy) } : {}) });
      if (inClass && inst.itemId) loose.push([map.get(inst.itemId), inst.closures.reduce((sum, c) => (!c.reverse && c.mode !== "linked" && typeOf(c.payer) === "tahsilat" ? sum + c.amount : sum), 0)]);
    }
    // Sınıftaki kartın (iade kilitli yılın satışına yazılmış; kart küçülmez) yalnız bölünmemiş kısmı burada okunur: taksitlerinin payı yukarıda, kapatan para aşağıda ayrılır.
    const extra = card.kind === "cover" && (!inCover(card) || unplannedOf(card) > 0) ? coverShares(card, map, cutRows, inCover(card) ? null : input.stockCuts) : null;
    if (extra) shownExtra.set(card.planId, extra);
    // Ç5-B tur 2a (O-3, S91 = A): kartın "Taksit İadesi" kalemi (iadeler tahsilatı aşınca; kartın borcudur) — takvim / zil / Vade Takip / nakit akışı kalemi (routes/plans.mjs).
    // 2.5.3 P1c — KS42-1 = A (S129 = A, S50; kâhin k43-01 N2 / k43-02 A2): sınıftaki kartın içine aldığı asıl faturayı DOĞRUDAN kapatan bağsız PARA (kart seçilmeden alınan tahsilat — kartın
    // taşıdığı borcun parayla kapanan kısmı, S101) kartın 'Tahsil Edilen'idir: kuyruk o kısmı kartın kapasitesinden kırptığında (EK-2B 32) yukarıda İade ile Kapanan'a sayılan tutarın o kadarı
    // taksitlerin sırasıyla (vadesi önce gelenden) tahsil edilene aktarılır. Kapama, kalan, gecikmiş DEĞİŞMEZ — YALNIZ GÖSTERİM; sınıf dışında AYNEN.
    if (keptCoverPlans.has(card.planId)) {
      // S-258-76 = A: iade kartın taksitlerini kuyrukta kart seçilmeden alınan paradan önce kapatır; satırlarda o para, alındığı günkü gibi, vadesi önce gelen taksitin Ödenen'inde kalır (S-258-62 = A:
      // "ödenen para önce vadesi gelenden düşsün"), iade sonrakilerde. Taksitlerin kalanı ve toplamlar değişmez — YALNIZ GÖSTERİM.
      let free = loose.reduce((sum, [, paid]) => sum + paid, 0);
      for (const [row, paid] of loose) {
        const take = Math.min(free, paid + Math.round(row.returned * 100));
        for (const [field, sign] of [["collected", 1], ["byAccount", 1], ["returned", -1]]) row[field] = tl(Math.round(row[field] * 100) + sign * (take - paid));
        free -= take;
      }
      let money = 0;
      for (const originalId of keptCoverOriginals.get(card.planId) || []) {
        const doc = net.itemByKey.get(`inv:${originalId}`);
        let paid = 0;
        for (const c of doc?.closures || []) if (!c.reverse && c.payer && !c.payer.due && c.payer.kind !== "note" && !isReturnPayer(c.payer)) paid += c.amount - (closureUsed.get(c) || 0); // bölünmemiş kısmı kapatan para bir kez sayılır
        money += Math.max(0, paid - (doc?.advClaimed || 0)); // kartın ön ödemesi sayılan para taksitlerinin Ödenen'inde zaten var
      }
      let move = Math.round(money);
      for (const row of map.values()) {
        if (!(move > 0)) break;
        const take = Math.min(move, Math.round((Number(row.returned) || 0) * 100));
        if (!(take > 0)) continue;
        row.returned = tl(Math.round(row.returned * 100) - take);
        row.collected = tl(Math.round(row.collected * 100) + take);
        move -= take;
      }
    }
    if (card.back) map.set("back", { remaining: tl(card.back.left), doubtful: tl(held.get(card.back.key) || 0), paid: tl(card.back.amount - card.back.left), byAccount: 0, amount: tl(card.back.amount), vade: card.back.vade, seq: 0 });
    installments.set(card.planId, map);
  }
  // gecikmiş(t) = Σ açık BORÇ kalemi, vade < t (EK-1 §1 adım 5, M1f). Net kuyrukta her CH hareketi kalemdir (EK-1 §1 madde 1): netleşmemiş borç yönlü bağsız ödeme
  // (müşteriye para iadesi T-09; tedarikçiye avans) da açık borç kalemidir — vadesi kendi günü (S1). Önceden (yalnız yükümlülük rolü) aynı gün elle Alacak satış borcuyla
  // netleşip müşteriye yapılan ödeme açıkta kalınca vadesi geçmiş borç gecikmişte görünmüyordu (cari kâhini c13).
  const overdue = (day = today) => {
    const list = viewItems.filter(item => item.side === "receivable" && item.vade < day && item.remaining - item.doubtful > 0.005);
    const amount = roundMoney(list.reduce((sum, item) => sum + item.remaining - item.doubtful, 0));
    return { amount, count: list.length, since: list.reduce((min, item) => (!min || item.vade < min ? item.vade : min), ""), items: list };
  };
  // Mevcut Borç kartlarının kapsamı (NET görünüm; tanı alanı — değişmez testleri S101 sınıfını bununla adlandırır): tükettiği ↔ tüketebileceği (kapsam ile taksitlerin küçüğü).
  // rule (tur 2b-2): kartın taşıdığı borcun seçimi — "s2" (açık borç ≤ kart tutarı: eski kural), "S110-satis" / "S110-elle" (kart kendi borcunu taşır), "S120" (yalnız elle
  // borçlar); advance: S101 — kartın avansla ödenmiş sayılan kısmı; trimmed: para dışı kapanmış eksik (EK-2B 32); debts: kartın taşıdığı borçların anahtarları (routes/plans.mjs trimCovers).
  // takes (2.5.7, A28): kartın içine aldığı borçların tutarları (borcun anahtarı → TL); whole: aynı borçlarda taksitlere bölünmemiş kısmın payı. stockCut / spare / opened: stoktan iadenin karttan düştüğü tutar, kart açılırken içine aldığı borçların bugünkü
  // karta sığmayan kısmı ve o borçların anahtarları (routes/plans.mjs shrinkForDebt) — yalnız iadenin küçülttüğü kartta. borrowed (2.5.8): takes'in, önce açılmış kartın bölünmemiş kısmına
  // ayrılmış borçtan alınan kısmı — o borç öbür kartındır, bu kartın yerine geçecek borç sayılmaz.
  const takesOf = card => {
    const out = {};
    for (const { target, take } of card.consumedFrom || []) out[target.key] = tl(Math.round((out[target.key] || 0) * 100) + take);
    return out;
  };
  // S-258-62 = A: kart tek borcun kartıysa o borç — vadesi ve kart açılırken açık olup karta alınmamış kısmı (routes/plans.mjs cutOwnCover: borcun açığının tamamı kartta mı).
  const soleOf = card => {
    const keys = new Set([...(card.consumedFrom || []).map(entry => entry.target.key), ...(card.wholeFrom?.keys() || [])]);
    const debt = keys.size === 1 && !card.guess ? net.itemByKey.get([...keys][0]) : null;
    if (!debt) return {};
    return { sole: { key: debt.key, vade: debt.vade, outside: tl(card.outside?.get(debt.key) || 0) } };
  };
  // S-258-113 = A: borcu daha yazılmamış kart açılırken carinin borçları → [tutar, o andaki açık] (kuruş; routes/plans.mjs nameCoverDebts kartın açılış izine yazar). O gün borç olup bugün olmayan kalemin
  // (tahsilatından önceki güne yazılmış taksit iadesi; sonraki tahsilat onu kapattı) tutarı o andaki açığıdır.
  const baseOf = card => {
    const base = {};
    for (const [key, left] of card.openAt || []) {
      const row = (base[debtIdOf(key)] ||= [0, 0]);
      row[0] += net.itemByKey.get(key)?.amount ?? left;
      row[1] += left;
    }
    return Object.keys(base).length ? { base } : {};
  };
  // Kart açıldıktan sonra büyüyen borçların artan tutarı (borcun kimliği → TL): borç geri azalınca önce o kısım gider (routes/plans.mjs beyondGrowth).
  let amounts = null;
  const grewOf = card => {
    if (!card.base) return {};
    if (!amounts) {
      amounts = new Map();
      for (const item of net.itemByKey.values()) if (item.sign > 0 && item.kind !== "installment" && item.kind !== "plan-rest") amounts.set(debtIdOf(item.key), (amounts.get(debtIdOf(item.key)) || 0) + item.amount);
    }
    const grew = Object.entries(card.base).map(([id, [was]]) => [id, tl(Math.max(0, (amounts.get(id) || 0) - was))]).filter(([, part]) => part > 0);
    return grew.length ? { grew: Object.fromEntries(grew) } : {};
  };
  const freedOf = planId => {
    const freed = coverFreedOf(input).get(planId) || 0;
    return freed > 0 ? { freed: tl(freed) } : {};
  };
  const coverage = new Map([...net.cards.values()].filter(card => card.kind === "cover").map(card => [card.planId, { ...soleOf(card), ...baseOf(card), ...grewOf(card), ...freedOf(card.planId), consumed: tl(card.consumed || 0), capacity: tl(Math.min(card.coverTotal || 0, card.capacity ?? 0)), paid: card.payments.some(p => p.amount > 0), rule: card.rule || "s2", advance: tl(card.advance || 0), takes: takesOf(card), ...(card.near ? { near: true } : {}), ...(card.borrowed ? { borrowed: tl(card.borrowed) } : {}), ...(card.wholeTake ? { whole: tl(card.wholeTake), wholeOn: Object.fromEntries([...card.wholeFrom].map(([key, value]) => [key, tl(value)])) } : {}), debts: [...new Set([...(card.consumedFrom || []).map(entry => entry.target.key), ...(card.wholeFrom?.keys() || [])])], ...(shownExtra.has(card.planId) ? { extra: shownExtra.get(card.planId) } : {}), ...(card.stockCut ? { stockCut: tl(card.stockCut), spare: tl(card.spare || 0), opened: (card.openedOver || []).map(target => target.key) } : {}), trimmed: tl(Math.max(0, (card.trimmed || 0) - ((card.capacity ?? 0) - Math.min(card.coverTotal || 0, card.capacity ?? 0)))) }]));
  // prepaidPasses (tanı; Ç5-B kapanış düzeltmesi): S101 ön ödeme ölçümünün geçiş sayısı (iki görünümün büyüğü) ve yakınsayıp yakınsamadığı (false → güvenli kapanış uygulandı).
  // 2.5.3 G1b — B1: faturanın kart payı (fatura durumu geçişindeki kendi kartının taksitleri + kapsanan kısım — G2 açığıyla AYNI parçalar) verilen günün sonunda açık mıydı?
  // Gün sonundaki kalan = bugünkü kalan + o günden SONRA tarihli kapanışlar (kuruş). Kart payı yoksa hep hayır.
  const cardOpenAt = (invoice, doc) => {
    const card = invoice?.planId ? side.cards.get(invoice.planId) : null;
    const cov = sideCovered.get(doc.key);
    if (!card && !cov) return () => false;
    const left = (card ? card.installments.reduce((sum, inst) => sum + inst.left, 0) : 0) + (cov?.left || 0);
    const closures = card ? card.installments.flatMap(inst => inst.closures.filter(c => !c.reverse)) : [];
    return day => {
      if (!day) return false;
      const later = closures.reduce((sum, c) => sum + ((c.date || "") > day ? c.amount : 0), 0) + (cov?.closers || []).reduce((sum, c) => sum + ((c.date || "") > day ? Math.round(Number(c.amount) * 100) : 0), 0);
      return left + later > 0.5;
    };
  };
  for (const [id, row] of out) {
    const doc = side.itemByKey.get(`inv:${id}`);
    // 2.5.1 KİLİT PAKETİ TUR 2 — BM (d): kilit sınırıyla kesilen bağlar fatura satırında (fatura durumu görünümü — kapatanlarla aynı kuyruk); ödeme satırının notu buradan türetilir
    // (routes/accounts.mjs). Kuyruğun üst düzey alanları DEĞİŞMEZ (supheli-kuyruk-defter-250 alan bekçisi).
    // 2.5.3 G1b — B1 (B 179, dk-g1 B1): `rest` — kesintinin kilit gününde faturanın KART payı (kendi kartının taksitleri + Mevcut Borç kartının kapsadığı kısım) hâlâ açıktı: faturanın
    // yalnız kart dışı kısmı kilitli dönemde kapanmıştı. Ölçü kilit günündeki durum (bugünkü kalan + kart payının kilit gününden SONRAKİ kapanışları) — kart sonradan tamamen ödense de
    // olgu değişmez (G1'de bugünkü açığa bakılıyordu: kart ödenince not 'fatura kilitli dönemde kapandı' cümlesine dönüyordu). Yalnız görünüm; tutarlar AYNEN.
    if (doc?.lockCuts?.length) {
      const openAt = cardOpenAt(byId.get(id), doc);
      row.lockCuts = doc.lockCuts.map(cut => ({ id: cut.payer?.lineId || cut.payer?.line?.id || "", date: cut.payer?.line?.date || cut.payer?.date || "", label: cut.payer?.line?.label || "", amount: tl(cut.amount), ...(openAt(cut.payer?.lockCutDay) ? { rest: true } : {}) }));
    }
  }
  // 2.5.3 P1c — KS43-1 = A / KS44-1 = A: yazıldığı anda bölünmüş 'Fazlasını Avans Yaz'lı tahsilatı olan kartlar (queueOnce card.splitOut) — kartın 'Tahsil Edilen'i karttan alınan paranın
  // TAMAMI, Kalan tek kuyruktan (routes/plans.mjs withQueue / shownTotalsOf). Alan YALNIZ böyle kart varsa çıktıya girer — kayıt yoksa kuyruğun çıktısı AYNEN (alan eklenmez).
  const avansSplit = new Set([...net.cards.values()].filter(card => card.splitOut > 0).map(card => card.planId));
  const result = { invoices: out, entries, items: viewItems, invoiceNet, installments, ...(avansSplit.size ? { avansSplit } : {}), doubtful: { amount: tl(doubtful.amount), items: doubtful.items }, overdue, coverage, prepaidPasses: { count: Math.max(side.prepaidPasses || 0, net.prepaidPasses || 0), stable: side.prepaidStable !== false && net.prepaidStable !== false } };
  // 2.5.2 KTA-IADE (a) — S-KTAH-1 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula" — "devirli = devirsiz: karşı yönlü iki belge birbirini yalnız Mahsup Et ile
  // kapatır"): DEVİR KALEMLERİNİN (`devir-<yıl>-kalem-…`) FATURA DURUMU geçişindeki ('side' — devirsiz faturanın açığını veren geçiş, yukarıdaki `out` ile aynı) Kalan'ı. Devirli Açık
  // Faturalar kalemin Kalan'ını buradan okur (lib/devir/open-items.mjs); `entries` (NET geçiş — karar (5): alış faturası satış borcuna uygulanır) okuyucuları için AYNEN kalır.
  // Kalan = kalemin geçişteki açığı + kapsayan Mevcut Borç kartının ödenmeyen payı (faturanın `open`'ı gibi; covered ayrıca). Sayılmayan alan: kuyruğun üst düzey alan listesi DEĞİŞMEZ
  // (supheli-kuyruk-defter-250 alan bekçisi). YALNIZ devir kalemi olan caride, hazır harita olarak ve sonucun DIŞINDA (DEVIR_SIDE; devirSideOf) kurulur: ilk biçim (her carinin
  // sonucuna 'side' geçişini kapanışla tutan tembel okuyucu) devirsiz 100 bin veride Açık Faturalar'ı ~%15 yavaşlattı (hız ölçümü, kanıt ktaiade-hiz).
  let devirSide = null;
  for (const item of side.items) {
    const lineId = input.devir ? devirRowOf(input, item) : item.lineId;
    if (typeof lineId !== "string" || !lineId.startsWith("devir-") || !DEVIR_ITEM_LINE.test(lineId)) continue;
    const cov = sideCovered.get(item.key);
    // Taksitli faturanın iadesinden artan carinin AVANSIDIR (yukarıdaki ownCardReturn): iade belgesinin devir kaleminde de açık 0.
    const doc = input.devir && item.kind === "note" && item.line?.origin === "invoice" ? byId.get(item.line.sourceId) : null;
    const advance = Boolean(doc && RETURNS.has(doc.kind) && ownCardReturn(doc));
    const left = advance ? 0 : Math.max(0, item.left - (item.refundExcess || 0));
    (devirSide ||= new Map()).set(lineId, { side: item.sign > 0 ? "receivable" : "payable", remaining: tl(left + (cov?.left || 0)), covered: tl(cov?.left || 0), ...(advance ? { advance } : {}) });
  }
  if (devirSide) DEVIR_SIDE.set(result, devirSide);
  for (const card of side.cards.values()) if (card.kind !== "cover" && !cardOpen.has(card.planId)) openOf(card);
  Object.defineProperty(result, "cardOpen", { value: cardOpen, enumerable: false, configurable: true }); // sayılmaz (heldOf gibi)
  // 2.5.8 S-258-57: açık şüpheli kayıtların bir borçta tuttuğu pay — cari kartındaki devir satırlarının Kalan'ı (devir/doubtful-piece.mjs shareRemaining); sayılmaz.
  Object.defineProperty(result, "heldOf", { value: key => byRecord.get(key) || [], enumerable: false, configurable: true });
  return result;
}
