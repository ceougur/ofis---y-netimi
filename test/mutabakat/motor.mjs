// Mutabakat motoru: dört çekirdek (v2.0.13: Kasa, Stok, Cari, Taksit) + Fatura ve Çek/Senet (v2.0.15).
//
// v2.0.15 fatura ekseni (bağımsız fatura hesabı: fatura-model.mjs, programın invoice-math.mjs'ini kullanmaz):
//   · Satış / SMM / alış / satıştan ve alıştan iade; KDV dahil-hariç, satır ve genel iskonto, tevkifat, stopaj, döviz.
//   · Karışık ödeme: peşin (Nakit/Banka/Kart, iki yol), çek/senet (alınan, verilen), portföyden ciro, taksit kartı,
//     vadeli açık hesap — hepsi tek işlemde; cari ↔ Kasa ↔ stok ↔ çek ↔ taksit kartı çapraz denetlenir.
//   · İptal: bütün etkiler birebir geri; iadesi olan, tahsilatlı kartı olan, çeki hareket görmüş fatura iptal edilemez.
//   · Kasıtlı yarıda kalan işlem (ACID): 3. kalemde stok yetmez, Kasa çıkışı engellenir, çek seri numarası mükerrer
//     (stok/cari/Kasa satırları yazıldıktan sonra) → tamamı geri alınmalı; her tablo modelle aynı kalmalı (yetim yok).
//   · Saha hataları: ileri/geçersiz/boş tarih, vadesi fatura tarihinden önce taksit/açık hesap/çek, ödeme aşımı, iade
//     aşımı, asıl faturadan önce iade, kronoloji (seride eski tarih), mükerrer tedarikçi no, alışta taksit, iadede çek,
//     portföyde olmayan çeki ciro, ikinci iptal, kalemsiz fatura, geçersiz KDV; kapalı döneme fatura/iade/iptal.
//   · Faturadan gelen stok hareketi ve cari satırı kendi ekranından silinemez/düzeltilemez (invoice-linked).
//   · Sonda: kendi serilerimizde numara 1'den boşluksuz ve tarih sırasıyla uyumlu; ETTN tekil; mükerrer belge yok.
//   · Raporlar: Satış/Alış/İade Faturaları (sayı, matrah, KDV, ödenecek) ve KDV Özeti (391/191) = model.
//
// Programı gerçek HTTP API'si üzerinden (arayüzün kullandığı uçlar) rastgele ama tekrarlanabilir işlemlerle sürer ve
// yanında programdan HİÇ okumadan kendi defterini tutar (bağımsız model). Model tutarları kuruş, miktarları binde bir,
// birim fiyatları on binde bir TAMSAYI olarak tutar; satır tutarını BigInt ile tam yuvarlar (yarım kuruş sıfırdan uzağa).
//
// Senaryo ekseni:
//   · Kronoloji: işlemler 120 gün önceden bugüne sıralı ilerleyen bir zaman çizelgesinde tarihlenir (geri gitmez).
//   · Dönem kilidi: çizelgenin %35'inde ve %70'inde yönetici geçmiş dönemi kilitler; kilit altındaki hareket eklenemez,
//     düzeltilemez, silinemez (409 period-locked) — motor bunu bilinçli olarak dener.
//   · Hatalı tarih: boş, null, "2026-13-40", "31.12.2026", "2026-02-30", "abc", ileri tarih; vadesi işlem tarihinden
//     önce olan taksit/satış — hepsi 400 ile reddedilmeli ve hiçbir iz bırakmamalı.
//   · Eksiye düşürme: Nakit, Banka ve Kredi Kartı yol başına ayarla (Kontrol Yok / Uyar / Engelle): Uyar'da onaysız 409
//     cash-negative, Engelle'de onaylı da 409 cash-blocked (koşu ortasında ayar değişir), stok eksiye onaysız
//     ret; taksit kartında tahsil edilenden fazla iade 400 (refund-exceeds).
//   · Eşzamanlılık: aynı ürün ve carilere aynı anda istek yağmuru.
//
// Her işlemden sonra (verifyEvery):
//   · Kasa ve Banka (nakit / havale / kredi kartı) = model
//   · her carinin bakiyesi, her ürünün miktarı, her taksit kartının tutarı ve net tahsilatı = model
//   · işlem zinciri: Kasa'daki satırlar kaynağına göre (elle, cari, stok, taksit) sayı ve tutar olarak = model
//     (satış Kasa'ya düştü mü, tahsilat Kasa'ya düştü mü; havada asılı ya da eksik kalan halka yok)
//   · programın mutabakat kapısı: çift yönlü denge, ana defter ↔ alt defterler (toplam ve cari bazında), tarih denetimleri
//   · ana defter kasa ve cari hesapları = model
// v2.1.0 banka ekseni (Aşama 3–4): iki vadesiz banka hesabı (açılış çizelgenin ilk günü) ve Banka Fişleri — Banka Masrafı (BSMV
//   Dahil / Hariç / Yok), Faiz Geliri (stopaj oranı ya da tutarı), Faiz Gideri (BSMV/KKDF), Diğer Gelir / Gider; Ters Kaydet (kilitli
//   günün fişi bugünün tarihiyle ters kaydedilir), Düzelt (ters + yeni fiş tek işlemde), Benzer İşlem (onaysız 409 bank-similar, "Yine
//   de Kaydet" ile ikinci kayıt), kilitli/ileri/boş tarih, sıfır/eksi/bozuk tutar, açılıştan önce tarih, ters kaydı ters kaydetme. Model
//   her fişin banka etkisini kendi hesaplar (BSMV ve stopaj tam sayı yarım-yukarı); Kasa/banka toplamı, 102 ve Banka ve POS Hareketleri
//   bu satırlarla karşılaştırılır.
// v2.1.0 Aşama 9: Bankalar Arası Transfer (iki hesap arasında; %40 ücretli — BSMV Dahil / Hariç / Yok, model ücreti kendi hesaplar) ve Ters
//   Kaydet'i; saha hataları (aynı hesap 400, ileri tarih, kilitli gün, 3 ondalık, tanınmayan kanal); K7 (gönderen eksiye düşerse onaysız 409
//   cash-negative, "Yine de Kaydet" geçer; ters kaydı alıcıyı eksiye düşürürse aynı). Model iki bacağı ayrı hesaplarda tutar (gönderen −tutar
//   −ücret, alıcı +tutar); 102 toplamı ücret kadar düşer.
// 2.2.0 POS ekseni (plan Aşama 10–11; yalnız banka ekseniyle): Ziraat'e bağlı bir POS ("Aynı Gün" valör, Tek Çekim %2,5, 3 Taksit %3,5, BSMV
//   Dahil, İadede Komisyon: İade Edilmez). İşlemler: POS tahsilatı (cari, Tek Çekim ya da 3 taksit), cari POS İadesi (asıl satışa bağlı, kısmi),
//   POS tahsilatını silme (valörden önce void; bankaya geçmişse gün fişi ters kaydedilir — kilitli/eşleşmiş değilse; iadesi varsa 409). Model
//   komisyonu ve kalemleri planın formülüyle kendi hesaplar (kom = round(brüt × oran / 10^6); taksitte brüt eşit, artık son kaleme; komisyon brüt
//   ağırlıklı aşağı, artık son kaleme; iade bekleyen kalemlere sondan başa, artanı iade valörüne). Valör GÜNÜ programın iş günü takviminden okunur
//   (takvim ayrı test edilir); valörü bugüne kadar gelen kalemin gün fişi aynı işlemde yazılır: 108.T −brüt (dış payı komisyon), Ziraat +net.
// Belirli aralıklarla ve sonda: raporlar (Kasa Hareketleri, Stok Hareketleri, Cari Listesi, Taksit Kartları, Hesap Planı
// Mizanı, Yevmiye) veri varken boş dönmemeli, tutarları modelle aynı olmalı; veri olmayan aralıkta gerçekten boş dönmeli.

import { modelInvoice } from "./fatura-model.mjs";

const MONEY = ["cash", "bank", "card"];

// ---------- Tekrarlanabilir rastgelelik ----------
export function rng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return { next, int: (a, b) => a + Math.floor(next() * (b - a + 1)), pick: list => list[Math.floor(next() * list.length)], chance: p => next() < p };
}

// ---------- Tam sayı aritmetiği ve tarih ----------
const halfAway = (num, den) => {
  const n = BigInt(num), d = BigInt(den);
  const sign = n < 0n ? -1n : 1n;
  const a = n < 0n ? -n : n;
  return Number(sign * ((2n * a + d) / (2n * d)));
};
export const lineCents = (qtyMilli, price4) => halfAway(BigInt(qtyMilli) * BigInt(price4), 100000n);
const tl = cents => `${cents < 0 ? "-" : ""}${Math.floor(Math.abs(cents) / 100)},${String(Math.abs(cents) % 100).padStart(2, "0")}`;
const qtyText = milli => `${Math.floor(milli / 1000)}${milli % 1000 ? `,${String(milli % 1000).padStart(3, "0").replace(/0+$/, "")}` : ""}`;
const priceText = p4 => `${Math.floor(p4 / 10000)},${String(p4 % 10000).padStart(4, "0")}`;
const centsOf = value => Math.round(Number(value) * 100);
const centsOfText = text => {
  // Eksi tutar raporda "−" (U+2212) ile yazılır (v2.1.0 Aşama 14: banka raporlarında eksi bakiye ve ters kaydedilmiş masraf).
  const t = String(text || "").replace(/−/g, "-").replace(/[^\d,-]/g, "");
  return t ? Math.round(Number(t.replace(",", ".")) * 100) : 0;
};
export const addDays = (iso, days) => {
  const [y, m, d] = iso.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + days));
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}-${String(x.getUTCDate()).padStart(2, "0")}`;
};

// bank: banka ekseni (v2.1.0; banka hesabı ve Banka Fişi). Banka modülü olmayan eski sürüme karşı koşan testler (altın test: v2.0.26)
// false verir; o zaman rastgele sıra da eski motorla birebir aynıdır.
// Motorun sahte saati (ders 13; CI 565: tohum 2 23:59:56'da başlayıp gece yarısını geçti). Motor "bugün"ü (T) başta bir kez okur;
// sunucunun günü koşu sırasında değişirse program (doğru olarak) yeni günle yazar, model eski günde kalır → sahte uyuşmazlık. Sunucuyu
// bu saatle başlatın: yerel bugün 06:00'dan akar (en uzun koşu 6 sa iş sınırına sığar, gece yarısına ulaşmaz).
export const motorNow = (base = new Date()) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), 6, 0, 0, 0).getTime();

// 2.5.3 P1 — B 269 (S-UD4932-2 = A — KULLANICI 11.12.2026 21:03 UTC, AYNEN: "önerini uygula ve 2.5.3 iş planına da yaz"; kural karar metinlerinden — BM-SORU-39, BM-UD4586E-K8,
// S-KS35-2 = A "kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını da küçültmez; iade L itibarıyla açık kısmı en eski taksitten kapatır"; programın kodundan
// formül kopyalanmadı — ders 5 / 32): K8'in sınırı kartın KENDİ kalanıdır — kilit varken yazılmış (lockKept) iadenin kartta tuttuğu pay kartın taksitlerini kapatır, kart küçülmediği için
// kart Toplam'ında durur; tahsilat sınırı = Toplam − tutulan iade payı (iadenin parası geri verilen kısmı borcu düşürmez) − ödenen. Kilit motor koşusunda yalnız ileri alınır → pay koşu
// boyunca yürürlükte. invoices: motorun fatura modeli (Map ya da dizi).
export function k8Left(plan, invoices) {
  const paid = Math.max(0, plan.paid || 0);
  if (!plan.invoiceId) return Math.max(0, plan.total - paid);
  let kept = 0;
  for (const x of invoices instanceof Map ? invoices.values() : invoices || []) {
    if (x.kind !== "sale_return" || x.status !== "issued" || x.originalId !== plan.invoiceId || !x.lockKept) continue;
    kept += Math.max(0, x.tryPayable - (x.cashRows || []).filter(row => row.kind === "out").reduce((sum, row) => sum + row.amount, 0));
  }
  return Math.max(0, plan.total - paid - kept);
}

// 2.5.3 — KS41-2 = B / KS42-1 = A (KULLANICI KARARLARI 12.12.2026 07:57 / 10:43 UTC; soru metni: "faturanın tamamını İÇİNE ALAN Mevcut Borç kartı + kilit varken iade … sınır görünen Kalan"):
// sınıf, iadesi yazılan faturayı içine alan karttır; sınıf dışındaki kartta sınır kartın KENDİ kalanıdır (S118 = B). Model tek borç sırasını kurmaz → açık bırakılmış bir faturanın kart
// açılırken hâlâ açık olup olmadığını (bağsız tahsilat önceden kapatmış olabilir) bilemez. Bu işlev yalnız ADAYI söyler: modelin kendi kayıtlarından KESİN dışarıda olanlar elenir — faturanın
// tamamı kesilirken ödenmiş (rest 0), faturanın kendi kartı var, fatura karttan sonraki günün, iade kart açılmadan önce yazılmış (kart zaten iadeden kalan borcu taksitlendirdi).
// (Uzun Doğrulama #6003 tohum 2 işlem 3223 ve tohum 3 işlem 2749: sınıf bunları içeride sayıyordu — model yanlıştı, program doğru.)
export function heldCoverCandidate(plan, invoices) {
  if (!plan.covers || plan.invoiceId) return false;
  const all = [...(invoices instanceof Map ? invoices.values() : invoices || [])];
  return all.some(x => {
    if (x.kind !== "sale_return" || x.status !== "issued" || !x.lockKept || !((x.planSeqAt ?? Infinity) >= plan.order)) return false;
    const original = all.find(row => row.id === x.originalId);
    return Boolean(original && original.accountId === plan.accountId && original.status === "issued" && !original.planId && original.rest > 0 && original.date <= plan.registeredOn);
  });
}
// Adayda sınır, tahsilat formunun kullanıcıya gösterdiği sınırdır (kart penceresi collectLeft — 2.5.4 d4'ten beri kartın üst düzeyinde; 2.5.3 kodunda totals'ta — roomOfWindow ikisini de okur): denetlenen kural "formun sınırı = sunucunun ret sınırı" ve "sınır ya kartın kendi kalanı
// (own — modelin sayısı) ya da daha küçükse kartın görünen Kalan'ı". Alan yoksa (eski sürüm kodu) kartın kendi kalanı. Tutarlar kuruş; dönüş { left, shown, problem }.
export const roomOfWindow = plan => (plan?.totals ? { queueRemaining: plan.totals.queueRemaining, collectLeft: plan.collectLeft ?? plan.totals.collectLeft } : undefined);
export function heldCoverRoom(own, totals) {
  const minor = value => Math.round(Number(value) * 100);
  if (totals?.collectLeft === undefined || totals?.collectLeft === null) return { left: own, shown: false, problem: "" };
  const room = minor(totals.collectLeft);
  const shown = totals.queueRemaining === undefined || totals.queueRemaining === null ? own : Math.min(own, minor(totals.queueRemaining));
  return { left: room, shown: room !== own, problem: room === own || room === shown ? "" : `formun tahsilat sınırı ${room / 100}; kartın kendi kalanı ${own / 100}, görünen Kalan ${shown / 100}` };
}

/**
 * Bağımsız model (docs/2.3.0-SUPHELI-KABUL.md §1 K1–K7; programın kodu okunmadı): cari başına olaylar tarih sırasıyla (aynı günde al → karşılık
 * → alacak satırı → çıkar). al: kalan = tutar · karşılık: karşılık += tutar · alacak satırı: önce en eski açık kayıttan düşer, artan cariye; düşümden
 * sonra karşılık > kalan ise aşan kısım 644 (konusu kalmayan) · Değersiz Alacak (hedefli): kendi kaydından düşer, borcu önce karşılıktan (129),
 * kalanı 659 · çıkar: kalan 120'ye döner, karşılık 644'e. Dönüş: { open (128), provision (129 eksi), groundless (644), expense (654), loss (659),
 * records: Map(id → { remaining, provision, closed }), collected: Map(alacak satırı → kayıtlardan düştüğü tutar) }.
 */
export function doubtfulModelOf(allEvents, parties) {
  // Aynı gün: al → karşılık → değersiz (hedefli) → tahsilat → çıkar (kâhin dili §4.15; programla aynı — 15.10.2026).
  const ORDER = { take: 0, provision: 1, writeoff: 2, credit: 3, release: 4 };
  const orderOf = e => (e.kind === "credit" && e.target ? ORDER.writeoff : ORDER[e.kind]);
  const state = new Map();
  const out = { open: 0, provision: 0, groundless: 0, expense: 0, loss: 0, records: state, writeOffOverflow: 0, collected: new Map() };
  for (const party of parties) {
    const events = allEvents.filter(e => e.party === party.id).sort((a, b) => (a.date === b.date ? orderOf(a) - orderOf(b) || a.seq - b.seq : a.date < b.date ? -1 : 1));
    const open = [];
    for (const e of events) {
      if (e.kind === "take") {
        state.set(e.id, { remaining: e.cents, provision: 0, closed: false, party: party.id });
        open.push(e.id);
      } else if (e.kind === "provision") {
        // K6 EKİ (docs/2.3.0-SUPHELI-KABUL.md §1 K6; plan §3.11b/3 "karşılık ≤ kalan; ayrılırken de, sonradan da"): kalanı aşan kısım karşılık günü 644'e çözülür. Kayıt silinince
        // tahsilatı öbür kayda kayar; o kaydın kalanı, sonradan ayrılmış karşılığından küçük kalabilir (Uzun Doğrulama 2.5.5, tohum 5 işlem 4142).
        const s = state.get(e.recordId);
        if (s && !s.released) {
          s.provision += e.cents; out.expense += e.cents;
          if (s.provision > s.remaining) { out.groundless += s.provision - s.remaining; s.provision = s.remaining; }
        }
      } else if (e.kind === "release") {
        const s = state.get(e.recordId);
        // releasedCents: çıkarma anındaki kalan = programın "Şüpheliden Çıkar" başlığı (silme benzetiminde karşılaştırılır).
        // Ürünle aynı (doubtful-gl release): tahsilatla kapanmış kayıtta da çıkar işlenir → çıkarılan 0, çıkarma günü düşen tahsilat toleransa girer.
        if (s && !s.released) {
          s.released = true;
          s.releasedCents = s.remaining;
          s.collectedOnCloseDay = s.lastCreditDate === e.date ? (s.collectedSameDay || 0) : 0;
          if (!s.closed) { s.remaining = 0; out.groundless += s.provision; s.provision = 0; s.closed = true; open.splice(open.indexOf(e.recordId), 1); }
        }
      } else if (e.target) {
        const s = state.get(e.target);
        if (s && !s.closed && s.remaining > 0) {
          const part = Math.min(e.cents, s.remaining);
          const used = Math.min(part, s.provision);
          s.remaining -= part; s.provision -= used; out.loss += part - used;
          if (e.cents > part) out.writeOffOverflow += e.cents - part;
          if (s.remaining === 0) { s.closed = true; open.splice(open.indexOf(e.target), 1); }
        } else { out.loss += e.cents; out.writeOffOverflow += e.cents; }
      } else {
        let left = e.cents;
        for (const id of [...open]) {
          if (left <= 0) break;
          const s = state.get(id);
          const part = Math.min(left, s.remaining);
          s.remaining -= part; left -= part;
          s.collectedSameDay = s.lastCreditDate === e.date ? (s.collectedSameDay || 0) + part : part;
          s.lastCreditDate = e.date;
          if (s.provision > s.remaining) { out.groundless += s.provision - s.remaining; s.provision = s.remaining; }
          if (s.remaining === 0) { s.closed = true; open.splice(open.indexOf(id), 1); }
        }
        out.collected.set(e, e.cents - left);
      }
    }
  }
  for (const s of state.values()) { out.open += s.remaining; out.provision += s.provision; }
  return out;
}
/**
 * İade / iptal sonrası Mevcut Borç kartlarının küçülmesi (karar metinlerinden): kartların taşıdığı borç carinin borcundan büyük kalmaz; fazlası en yeni karttan başlayarak düşer.
 * 2.5.5 (S-C5C-4 = A), 2.5.7 (S-256-10 = A; ikiz ilkesi): kartın ölçüsü en çok kapanmamış kısmıdır (kart seçilmeden alınan paranın ya da Alacak Yaz'ın kapattığı taksit açık sayılmaz), tek kartta da.
 * cards: [[id, { total, paid, order }]] · closed: Map(id → kartın kapanmış kısmı: gösterilen Toplam − Kalan) · balance: carinin bakiyesi (kuruş) · limit: iadenin tutarı, kesinti onu aşmaz.
 * Dönüş: Map(kart → kesilecek tutar).
 */
export function coverCuts(cards, closed, balance, limit = Infinity) {
  const own = p => Math.max(0, p.total - Math.max(0, p.paid));
  const left = new Map(cards.map(([id, p]) => [p, Math.min(own(p), Math.max(0, p.total - Math.min(p.total, closed?.get(id) ?? 0)))]));
  const cuts = new Map();
  let excess = Math.min(limit, [...left.values()].reduce((sum, n) => sum + n, 0) - Math.max(0, balance));
  for (const p of [...left.keys()].sort((a, b) => b.order - a.order)) {
    if (excess <= 0) break;
    const cut = Math.min(excess, left.get(p));
    if (cut > 0) cuts.set(p, cut);
    excess -= cut;
  }
  return cuts;
}
/**
 * İptalde, birden çok açık Mevcut Borç kartı kalmışsa: kartın ölçüsü (tahsil edilmemiş kısım, S-C5C-4 = A) iptalden sonra ama kartlar küçülmeden ÖNCEKİ hâldir ve dışarıdan okunamaz; küçülmeden
 * sonra okunan "Tahsil Edilen", kesilen borç kart dışında para çektiği için başkadır (Uzun Doğrulama 2.5.5, tohum 3 işlem 2908). Kuruşu kuruşuna tutmayan sonuç ancak karardan çıkan şartların
 * HEPSİNİ sağlıyorsa benimsenir: (1) kart büyümez, kendi tahsilatının altına inmez; (2) kesilen varsa kartların toplamı = borç + kartlara sayılan tahsilat, bu tahsilat kartların kendi
 * tahsilatından ve küçülmeden sonra gösterilen Tahsil Edilen'den (shown) az, carinin parasından (cash) çok olamaz; (3) en yeni karttan başlanır: kesilen en eski karttan yeni kartlarda yalnız tahsilat kalır;
 * küçülmeden sonra gösterilenden fazlası ise ancak kesilen borcun (ve gone'un) kaydırdığı para olabilir: borç sırası en çok o kadar kayar, her taksitin kapanan kısmı en çok o kadar değişir (2.5.7
 * B26: carinin BÜTÜN parasıyla sınırlı kural, parası çok olan caride en ESKİ karttan kesen programı geçiriyordu; items: kartın taksit sayısı, verilmezse 1).
 * Hiç kesilmediyse ölçü gösterilen Tahsil Edilen'dir: fazlalık ondan çok olamaz; aynı iptalde kapanan kartın kart dışına çıkan borcu (gone) kadar kayma payı vardır. Carinin parası yoksa (cash = kartların kendi tahsilatı) tek sonuç vardır. rows: [{ order, paid, was: önceki toplam, now: programın toplamı, shown }] · balance, cash, gone: kuruş.
 */
export function coverSettled(rows, balance, cash, gone = 0) {
  const sum = (list, of) => list.reduce((total, row) => total + of(row), 0);
  const own = row => Math.min(row.was, Math.max(0, row.paid));
  if (rows.some(row => row.now > row.was || row.now < own(row))) return false;
  const counted = sum(rows, row => row.now) - Math.max(0, balance);
  const cut = rows.filter(row => row.now < row.was);
  const shown = sum(rows, row => Math.max(own(row), Math.min(row.now, row.shown || 0)));
  if (!cut.length) return counted <= Math.min(cash, shown + gone);
  if (counted > cash || counted < shown) return false;
  const oldest = Math.min(...cut.map(row => row.order));
  const newer = rows.filter(row => row.order > oldest);
  if (sum(newer, row => row.now) > cash) return false;
  const slide = sum(cut, row => row.was - row.now) + gone;
  return newer.every(row => row.now - Math.max(own(row), Math.min(row.now, row.shown || 0)) <= slide * Math.max(1, row.items || 1));
}
/**
 * 2.5.7 (S-256-7 = A, S7): azalan / silinen Borç Yaz'dan sonra, carinin başka kartı da varken programın kart tutarları ancak karardan çıkan şartların HEPSİNİ sağlıyorsa benimsenir:
 * (1) kart büyümez, kendi tahsilatının altına inmez; (2) kesilenlerin toplamı azalan borcu aşmaz; (3) borçtan ÖNCE açılmış kart (held: false) o borcu taşımaz, zorunlu kesintiden fazla kesilmez;
 * (4) kesinti zorunlu olandan (model; ölçüsü borç azalmadan önceki Tahsil Edilen) ancak borç azalınca kartlara kayan para (moved) kadar az olabilir ve o zaman kartların Kalan'ı bakiyeye sığmış olmalıdır; (5) gereksiz kesinti yok: kesilen varsa kartların toplam Kalan'ı carinin bakiyesinden ancak en eski kesilen karttan SONRA yazılmış borçlar (later) kadar
 * küçük olabilir — öyle borç yoksa toplam, bakiyeye kuruşu kuruşuna eşittir.
 * rows: [{ was, model, now, paid, held }] · left: programın bütün kartlarının Kalan toplamı · kuruş.
 */
export function debtCutSettled(rows, { decrease, balance, left, later, moved = 0 }) {
  const cut = rows.reduce((sum, row) => sum + row.was - row.now, 0);
  if (rows.some(row => row.now > row.was || row.now < Math.min(row.was, Math.max(0, row.paid)))) return false;
  const short = rows.reduce((sum, row) => sum + row.was - row.model, 0) - cut;
  if (cut > decrease || (short > 0 && (short > moved || left > Math.max(0, balance)))) return false;
  if (rows.some(row => !row.held && row.now < row.model)) return false;
  return cut === 0 || Math.max(0, balance) - left <= later;
}
/**
 * Borç Yaz azalınca, o borçtan sonra açılmış kartın en çok kaç olabileceği (kuruş): kapanmış kısmı (paid: modelin ve programın okuduğu en büyük Tahsil Edilen) ya da kart açılırken var olan borç (open: alınmış para düşülmüş
 * bakiye). S101 = A: azalan borcu kapatmış para, kartın yerine geçen öbür borca kayar ve kartın o kadarı ödenmiş sayılır (tohum 1 işlem 1609, 31.12.2026: 50.284'lük borç silindi, 3.796,29'luk kart tamamen
 * ödenmiş kaldı). Kayan para azalıştan (decrease), kart açılmadan alınmış paradan (money) ve kartın o anki Tahsil Edilen'inden (covered) büyük olamaz; kart da açılırken yazılı borçların toplamını (debts) aşamaz.
 */
export function debtCutCeiling({ paid, open, decrease, debts, money, covered }) {
  const shifted = Math.max(0, Math.min(decrease, money, covered));
  return Math.max(0, paid, open, Math.min(debts, Math.max(0, open) + shifted));
}
/**
 * 2.5.7 E1: programın sayısı modelinkinden ancak kart seçmeden alınmış para (loose) kadar ayrılabilir. O para yoksa karşılaştırma birebirdir; varsa hiçbir kartın farkı onu aşmaz ve farkların
 * toplamı 0 ile o para arasındadır (para karttan kart dışına kayar: program en çok o kadar az keser).
 * rows: [{ now: programın toplamı, model: modelin toplamı }] · loose: kuruş.
 */
export function coverGapWithin(rows, loose) {
  const gaps = rows.map(row => row.now - row.model);
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  return gaps.every(gap => Math.abs(gap) <= loose) && total >= 0 && total <= loose;
}
/**
 * 2.5.7 B26: iade kartın borcunu kapatınca karttaki para karttan çıkar; programın ölçüsü (iadeden sonra, küçülmeden önce) iadeden ÖNCE okunandan küçüktür ve program modelden ÇOK keser. Bu ancak
 * iadenin kendisinin para kaydırdığı kesinse kabul edilir: gösterilen Tahsil Edilen, küçülmenin kaydırabileceğinden çok azalmıştır (coverSettled'daki sınır). rows: [{ was, now, before: iadeden önce
 * gösterilen, shown: sonra gösterilen, items }].
 */
export function returnMovedMoney(rows) {
  const slide = rows.reduce((sum, row) => sum + Math.max(0, row.was - row.now), 0);
  return rows.some(row => (row.before ?? 0) - (row.shown ?? 0) > slide * Math.max(1, row.items || 1));
}
/**
 * Kartlara sayılabilecek para (kuruş). loose — kart seçmeden alınan ya da karttan çıkabilen: tahsilat ve çek, faturayla peşin alınan (iadesi faturayı aşınca avansa döner), borcu bitmiş kartın tahsilatı
 * (fazlası avanstır; iptalle kapanan ya da borcu iptal edilen kartınki de öbür kartlara sayılır). cash — üst sınır: buna açık kartların kendi tahsilatı eklenir; borcu bitmiş açık kartın parası hem kendi
 * tutarında durur hem öbür karta sayılabilir, iki kez sayılır (2.5.7 B26: fazlası ve kapanan kartın parası sayılmıyordu, doğru programa kırmızı deniyordu). M: motorun modeli · closed: kapalı kartlar da.
 */
export function coverMoney(M, accountId, { closed = false } = {}) {
  let loose = 0;
  let kept = 0;
  for (const e of M.entries) if (e.accountId === accountId && e.kind === "in") loose += e.amount;
  for (const c of M.cheques.values()) if (c.accountId === accountId && c.direction === "in") loose += c.amount;
  for (const inv of M.invoices.values()) if (inv.accountId === accountId && inv.status === "issued") for (const row of inv.cashRows || []) if (row.kind === "in") loose += row.amount;
  for (const p of M.plans.values()) {
    if (p.accountId !== accountId) continue;
    const paid = Math.max(0, p.paid);
    if (paid >= p.total) loose += paid;
    if (p.covers && !p.invoiceId && (p.status === "active" || (closed && p.status === "closed"))) kept += Math.min(p.total, paid);
  }
  return { loose, cash: loose + kept };
}

// pos (2.2.0): POS ekseni isteğe bağlı (varsayılan kapalı) — açılınca motor bir POS tanımlar; o andan sonra kartla tahsilatlar POS'a gider ve
// rastgele sıra değişir. Kapalıyken işlem sırası ve sonuçları 2.1.0 motoruyla aynı (mevcut tohumlu testler: mutabakat-cekirdek, hiz-esdegerlik…).
// Uzun koşu (npm run test:mutabakat, kos.mjs) POS'u açar.
// tahsileVer (2.2.0, plan §3.14): Bankaya Tahsile Ver / Bankadan Geri Al işlemleri (yalnız banka ekseniyle). false: torbada yoklar; motorun
// rastgele sırası 2.1.0'dakiyle aynı kalır (o sıranın verisine bağlı elle adımları olan testler için).
// k8 (2.3.0 İz 3.1, plan §3.10/3 ve §11.4 — bilinçli değişiklik): taksit-tahsil dalı kalan 0 olan karta tahsilatta 409 plan-paid, kalanı aşan tutarda
// 409 plan-overpay bekler; yarı olasılıkla (mevcut `force` çekimi; ek rastgele çekim yok) yönetici overpay:true gönderir → avans (program: kartta
// "extra", caride alacak; modelde p.paid ve cari). k8:false → 2.2.0 motoru: K8'siz eski sürüm kodunu süren testler (banka-210-altin v2.0.26).
// supheli (2.3.0 İz 1, plan §3.11b): Şüpheli Ticari Alacaklar işlemleri (yalnız banka ekseniyle; false: torbada yoklar, motorun rastgele sırası
// 2.2.0'dakiyle aynı). İşlemler yalnız motorun bu iş için açtığı iki müşteride koşar (accounts/customers havuzunda değildir: öbür işlemlerin
// rastgele seçimleri değişmez); model 128/129/644/654'ü plandan yazılmış kendi ayırma kuralıyla (doubtfulModel) hesaplar.
// iadeYollari (2.5.7): bir kısmı peşin kalanı taksitli satış, taksitli satış faturasının ve veresiye stok satışının parasının geri verilmesi, stok kartından alıştan iade. Varsayılan kapalı: tohumlu
// testlerin işlem sırası aynı kalır; uzun koşu (kos.mjs) ve test/mutabakat-iade-yollari-257 açar.
export async function runReconciliation({ client, seed = 1, operations = 500, verifyEvery = 1, verifyFrom = 1, stopAt = operations, reportEvery = 50, burst = 40, span = 120, bank = true, pos = false, tahsileVer = true, k8 = true, borcKarti = true, supheli = true, iadeYollari = false, sigmaOf = null, log = () => {} }) {
  const R = rng(seed);
  const api = async (method, url, body) => {
    const response = await (method === "GET" ? client.get(url) : method === "DELETE" ? client.del(url) : method === "PUT" ? client.put(url, body) : client.post(url, body));
    const data = response.data?.data ?? response.data;
    return { status: response.status, data, code: response.data?.code || data?.code || "", text: JSON.stringify(response.data || "").slice(0, 400), full: JSON.stringify(response.data || "") };
  };
  const T = (await api("GET", "/api/workspace/ledger/lock")).data.today;
  const D0 = addDays(T, -span);
  let cur = D0;
  let lock = "";
  const open = date => !lock || date > lock;

  // ---------- Bağımsız model ----------
  // deleted: Silinenler'deki cari hareketleri (Yargıç K2: geri yükleme K7'den ve dönem kilidinden geçer).
  const M = { kasa: { cash: 0, bank: 0, card: 0 }, cari: new Map(), stok: new Map(), plans: new Map(), cash: [], entries: [], moves: [], planEntries: [], invoices: new Map(), drafts: new Map(), cheques: new Map(), invCash: [], chqCash: [], bankLines: [], deleted: [], payments: [], posLines: [], posSales: [], pendingS206: [] };
  const report = { seed, operations: 0, byKind: {}, rejectedAsExpected: 0, rejections: {}, mismatches: [], checks: 0, reportChecks: 0, integrityMs: [], timeline: { from: D0, to: T }, locks: [], heldCover: { candidates: 0, shown: 0 }, coverCancel: { cut: 0, adopted: 0 }, coverReturn: { cut: 0, adopted: 0 }, coverDebt: { cut: 0, adopted: 0, single: 0, restored: 0, partial: 0 }, iadeYollari: {}, yilDonumu: { kronolojiOncekiYilRet: 0, kronolojiOncekiYilKabul: 0 } };
  const count = kind => (report.byKind[kind] = (report.byKind[kind] || 0) + 1);
  const accepted = way => (report.iadeYollari[way] = (report.iadeYollari[way] || 0) + 1); // yalnız programın kabul ettikleri
  const accounts = [];
  const items = [];
  let planSeq = 0;
  const cariAdd = (id, cents) => M.cari.set(id, (M.cari.get(id) || 0) + cents);
  const planLeft = p => Math.max(0, p.total - Math.max(0, p.paid));
  // 2.5.0 Ç5-B kapanış düzeltmesi (S129 = A): programın kart yanıtında totals.paid GÖSTERİLEN (tek kuyruk) sayıdır; kartın KENDİ tahsilatı totals.ownPaid — model kart
  // tahsilatlarını sayar, onunla karşılaştırılır (eski sürüm kodunu süren koşularda alan yoktur: totals.paid zaten kartın kendi hesabıdır).
  const ownPaidOf = p => p.totals.ownPaid ?? p.totals.paid;
  // v2.0.24: taksitli faturanın kendi kartı faturanın açığını izler (iade, iade iptali, kart tahsilatı/iadesi/silmesi sonrası).
  // Bağımsız hesap (v2.1.0, Canlı Hata 2): hedef = max(0, taksite kalan − kartın net tahsilatı − iadeler + geri ödenen) —
  // geri ödeme önce iadenin faturayı aşıp avansa dönen kısmından düşülür (2.0.24–2.0.26 kodu ve bu model açığı 0'da kırpıp
  // geri ödemeyi sonra ekliyordu: peşinli kartta tam iade + peşin geri ödemesi kartı yeniden büyütüyordu). Toplam yalnız
  // (hedef − kalan) farkı kadar değişir: büyürken taksite kalanı aşmaz, küçülürken ödenmemiş kalan kadar küçülür.
  const ownTarget = (inv, paid) => {
    // 2.5.2 KİLİT TUR 4b-4 (S-KS35-2 = A + S-K4B3-2 = B — yukarıda applyInvoice'ta AYNEN): kilit varken yazılmış, kilitli dönemdeki faturaya bağlı iade kartı KÜÇÜLTMEZ → hedefe girmez.
    const rets = [...M.invoices.values()].filter(x => x.kind === "sale_return" && x.status === "issued" && x.originalId === inv.id && !x.lockKept);
    const returns = rets.reduce((sum, x) => sum + x.tryPayable, 0);
    // Parası geri verilen iade borcu düşürmez (geri ödeme satırı yeniden borçlandırır).
    const refunds = rets.reduce((sum, x) => sum + x.cashRows.filter(row => row.kind === "out").reduce((t, row) => t + row.amount, 0), 0);
    return { target: Math.max(0, inv.rest - Math.max(0, paid) - returns + refunds), refunds };
  };
  // 2.5.0 S234 = A (docs/erp/C7B-FATURA-TASARIM.md §18.2): karar (4) Borçta Kalsın ile kapatılmış karta da — motorun bütün kapalı kartları güncel kodla (Borçta Kalsın) kapatılır;
  // kapalı kendi kart da faturanın açığını izler (iade küçültür, iade iptali büyütür).
  function syncOwn(p) {
    if (!p || !p.invoiceId || (p.status !== "active" && p.status !== "closed")) return;
    const inv = M.invoices.get(p.invoiceId);
    if (!inv || inv.status !== "issued") return;
    const open = ownTarget(inv, p.paid).target;
    const left = planLeft(p);
    if (left === open) return;
    // R5 (2.1.0): fazla tahsilatlı kartta büyüme imzalı kalandan (toplam − ödenen, eksi olabilir) hesaplanır.
    const signed = Math.min(left, p.total - Math.max(0, p.paid));
    p.total = open > left ? Math.max(p.total, Math.min(inv.rest, p.total + open - signed)) : p.total - (left - open);
  }
  // 2.5.5 (S-C5C-4 = A, SK-57 / SK-58 / SK-59 = A): taksitlendirilebilecek borç = modelin bakiyesi − carinin BÜTÜN kartlarının (Mevcut Borç, Yeni Borç, taksitli fatura) GÖSTERİLEN Kalan'ı. Model paranın
  // taksitlere dağılımını (tek borç sırası) kurmaz: Kalan programın cari kartından okunur (dağılımın kendisi test/kart-kalan-sinir-255 ve cari kâhininde sınanır); bakiye modelindir.
  const shownPlans = async accountId => new Map((await api("GET", `/api/workspace/accounts/${accountId}`)).data.plans.map(row => [row.id, { total: centsOf(row.totals.total), paid: centsOf(row.totals.paid), left: centsOf(row.totals.remaining), items: row.itemCount }]));
  const closedOf = shown => new Map([...shown].map(([id, row]) => [id, row.total - row.left]));
  const uncovered = async accountId => Math.max(0, (M.cari.get(accountId) || 0) - [...(await shownPlans(accountId)).values()].reduce((sum, row) => sum + row.left, 0));
  // Kasa'ya etkiler (tarihli): nakit eksi korumasının modeli ve işlem zinciri denetimi bunlardan hesaplanır.
  function cashEffects() {
    const out = [];
    // v2.1.0 Aşama 14: internal — iç hareket (Kasa ↔ Banka ikizi, bankalar arası transfer ve ters kaydı); feePart — iç hareketin dış payı (gönderen
    // bacağındaki transfer ücreti; satırın yönünde). Banka ve POS Hareketleri bunları Dönem Giriş/Çıkış'a değil Transfer Giriş/Çıkış'a yazar.
    // K2: bankId (bağlı hesap) her satırda taşınır; kurumsal karta bağlı kart satırı (isCardRow) 309'dur, POS/Kasa görünümlerinde yoktur.
    for (const e of M.cash) out.push({ source: "manual", date: e.date, method: e.method, cents: e.kind === "in" ? e.amount : -e.amount, internal: Boolean(e.transferId) });
    for (const e of M.entries) if (e.kind === "in" || e.kind === "out") out.push({ source: "account", date: e.date, method: e.method, cents: e.kind === "in" ? e.amount : -e.amount, bankId: e.bankId || "", posId: e.pos ? e.bankId : "" });
    for (const m of M.moves) if (m.pay === "cash" && m.amount > 0) out.push({ source: "stock", date: m.date, method: m.method, cents: m.kind === "out" ? m.amount : -m.amount, bankId: m.bankId || "" });
    for (const e of M.planEntries) out.push({ source: "plan", date: e.date, method: e.method, cents: e.kind === "in" ? e.amount : -e.amount, bankId: e.bankId || "" });
    for (const e of M.invCash) out.push({ source: "invoice", date: e.date, method: e.method, cents: e.kind === "in" ? e.amount : -e.amount, bankId: e.bankId || "" });
    for (const e of M.chqCash) out.push({ source: "cheque", date: e.date, method: e.method, cents: e.kind === "in" ? e.amount : -e.amount, bankId: e.bankId || "" });
    // 2.1.0 (plan testleri): kayıt (detay kartı) tahsilatı — nakit, havale (hesaba bağlı ya da değil) ya da POS.
    for (const e of M.payments) out.push({ source: "payment", date: e.date, method: e.method, cents: e.amount, bankId: e.bankId || "" });
    // v2.1.0: Banka Fişi para satırları (açılış, fiş, ters kayıt) — her biri tek banka satırı.
    // GG2: açılış (ve Devir Kapanışı, eski bakiye aktarımı) para hareketi değildir — raporda satır olarak görünür, dönem giriş/çıkışına
    // girmez ("Açılış ve Devir Düzeltmeleri"); bakiyeye girer.
    for (const e of M.bankLines) out.push({ source: "bankLine", date: e.date, method: "bank", cents: e.cents, adjust: e.type === "opening", internal: Boolean(e.transfer), feePart: e.feePart || 0, bankId: e.bankId, feeTotal: e.feeTotal || 0 });
    // 2.2.0: POS gün sonu fişinin (ve ters kaydının) POS satırı (108.T; iç hareket, dış payı komisyon).
    for (const e of M.posLines) out.push({ source: "bankLine", date: e.date, method: "card", cents: e.cents, internal: true, feePart: e.feePart || 0, posId: e.posId });
    return out;
  }
  const balAt = (method, date) => cashEffects().filter(x => x.method === method && (!date || x.date <= date)).reduce((s, x) => s + x.cents, 0);
  // Eksi bakiye denetimi (yol başına: off / warn / block). Program: min(o tarihteki bakiye, son bakiye) − çıkış < 0 ise
  // warn'da onaysız 409 cash-negative, block'ta onaylı da 409 cash-blocked. Koşunun ortasında politika değişir.
  // v2.0.17: Banka modülü gelene kadar banka/POS denetimi kapalı; sunucu bank/card ayarını okumaz (her zaman off).
  const policy = { cash: "warn", bank: "off", card: "off" };
  const applyPolicy = next => Object.assign(policy, { cash: next.cash ?? policy.cash, bank: "off", card: "off" });
  const METHOD_ORDER = ["cash", "bank", "card"];
  const blocks = (outCents, date, method) => outCents > 0 && policy[method] !== "off" && Math.min(balAt(method, date), balAt(method, "")) - outCents < 0;
  // outs: [[yol, çıkış kuruşu, tarih]]; sunucunun sırasıyla (nakit, banka, kart) denetlenir. Ret beklenirse true.
  function negative(r, outs, force, kind) {
    for (const method of METHOD_ORDER) {
      for (const [m, out, date] of outs) {
        if (m !== method || !blocks(out, date, m)) continue;
        if (policy[m] === "block") return expectReject(r, "cash-blocked", kind), true;
        if (!force) return expectReject(r, "cash-negative", kind), true;
      }
    }
    return false;
  }
  // Düzeltme/silme: her yolun bakiyeye etkisi (giriş +, çıkış −) önce/sonra; azalan yollar çıkış sayılır.
  const changeOuts = (before, after, date) => METHOD_ORDER.map(m => [m, (before.method === m ? before.cents : 0) - (after?.method === m ? after.cents : 0), date]).filter(([, out]) => out > 0);

  // ---------- Kurulum: cariler ve ürünler ----------
  for (let i = 0; i < 12; i++) {
    const type = i < 8 ? "customer" : i < 11 ? "supplier" : "other";
    // İki müşteri aynı adla: eşleşme addan değil kimlikten yapılmalı.
    const name = i === 1 || i === 2 ? `Aynı Ad Müşteri T${seed}` : `${type === "customer" ? "Müşteri" : type === "supplier" ? "Tedarikçi" : "Personel"} ${i + 1} T${seed}`;
    const r = await api("POST", "/api/workspace/accounts", { name, type, phone: `0532 ${String(seed % 1000).padStart(3, "0")} 00 ${String(10 + i)}`, registeredOn: D0 });
    if (r.status !== 200) throw new Error(`cari açılamadı: ${r.status} ${r.text}`);
    accounts.push({ id: r.data.id, type, name });
    M.cari.set(r.data.id, 0);
  }
  for (let i = 0; i < 10; i++) {
    const kg = i % 3 === 0;
    const cost4 = R.int(1_0000, 900_0000);
    const r = await api("POST", "/api/workspace/stock", { name: `Ürün ${i + 1} T${seed}`, unit: kg ? "Kg" : "Adet", unitPrice: priceText(cost4), salePrice: priceText(Math.round(cost4 * 1.3)) });
    if (r.status !== 200) throw new Error(`ürün açılamadı: ${r.status} ${r.text}`);
    items.push({ id: r.data.id, kg, cost4, sale4: Math.round(cost4 * 1.3) });
    M.stok.set(r.data.id, 0);
  }
  const customers = accounts.filter(a => a.type === "customer");
  const suppliers = accounts.filter(a => a.type === "supplier");
  // 2.3.0 İz 1 (plan §3.11b): şüpheli alacak işlemlerinin iki müşterisi (accounts havuzunda değil). Model olay listesi D.events: { kind: take |
  // provision | credit | release, date, cents, id, recordId, target }; durum her doğrulamada plandan yazılmış kuralla sıfırdan kurulur (doubtfulModel).
  const doubtfulCustomers = [];
  const D = { events: [], records: new Map(), seq: 0 };
  const doubtfulOn = bank && supheli;
  if (doubtfulOn) {
    for (const name of ["Şüpheli Müşteri A", "Şüpheli Müşteri B"]) {
      const r = await api("POST", "/api/workspace/accounts", { name: `${name} T${seed}`, type: "customer", registeredOn: D0 });
      if (r.status !== 200) throw new Error(`şüpheli müşterisi açılamadı: ${r.status} ${r.text}`);
      doubtfulCustomers.push({ id: r.data.id, name });
      M.cari.set(r.data.id, 0);
    }
  }
  // Bağımsız model: doubtfulModelOf (yukarıda, saf işlev).
  // Teşhis (15.10.2026, Uzun Doğrulama #199 sınıfı): kapı (ledger-integrity) beklenmeyen ret verirse carinin şüpheli kayıtları + kapı örnekleri tam yazılır.
  async function doubtfulDiag(kind, party, r) {
    if (r.status !== 409 || r.code !== "ledger-integrity") return;
    const list = await api("GET", `/api/workspace/accounts/${party}/doubtful`);
    const failures = (() => { try { return JSON.parse(r.full).failures; } catch { return r.full; } })();
    const mine = D.events.filter(e => e.party === party).map(e => ({ kind: e.kind, date: e.date, cents: e.cents, id: e.id || e.recordId || e.target || "", seq: e.seq }));
    throw Object.assign(new Error(`${kind}: beklenmeyen kapı reddi ${JSON.stringify(failures)}\n  program kayıtları: ${JSON.stringify(list.data)}\n  model olayları: ${JSON.stringify(mine)}`), { unexpected: true });
  }
  const doubtfulModel = (events = D.events) => doubtfulModelOf(events, doubtfulCustomers);
  const doubtfulOpenOf = party => [...doubtfulModel().records.values()].filter(s => s.party === party).reduce((sum, s) => sum + s.remaining, 0);
  const doubtfulRoom = party => (M.cari.get(party) || 0) - doubtfulOpenOf(party);
  /**
   * S263 = C (2.5.0 UD turu 3; kullanıcı kararı — 'ÖNERİYİ UYGULA' kuralıyla öneri uygulandı; BİLİNEN SINIR, 2.4.9'dan beri böyle, veri bozulmuyor): aynı gün önce Şüpheliden Çıkar,
   * sonra yeni Şüpheliye Al, sonra bağsız tahsilat. Plan K3 aynı gün sırası (al → karşılık → değersiz → alacak satırı → çıkar) tahsilatı, yazım sırasında daha önce çıkarılmış eski
   * kayda düşürür (çıkarma günün SONUNDA işlenir); yeni kaydın kalanı borç bakiyesini aşar ve kapı (doubtful:balance, 120 = kart − açık şüpheli ≥ 0) tahsilatı reddeder. Motor bu
   * reddi YALNIZ bu sınıfta beklenen ret sayar: (1) carinin bugün çıkarılmış kaydı VE bugün alınmış kaydı var, (2) modelin K3 sırasıyla tahsilat çıkarılan kayda düşüyor (çıkarılan
   * tutar azalıyor). Sınıfta program kabul de edebilir (yeni kaydın kalanı borç bakiyesine sığıyorsa — tohum 2 işlem 4790): o zaman yol eskisi gibi (mustOk + model). İlk sürümdeki
   * "(3) modelde 120 < 0" koşulu kapının kararını her durumda öngörmedi (tohum 2'de model 120 < 0 dedi, program kabul etti) → kaldırıldı; ret kabulü sınıfla sınırlı kalır.
   * Öbür her ret eskisi gibi uyuşmazlıktır.
   */
  const sameDayReleaseReject = (party, amount, day) => {
    if (!D.events.some(e => e.party === party && e.kind === "take" && e.date === day)) return false;
    const released = [...D.records.values()].filter(x => x.party === party && x.closedDate === day);
    if (!released.length) return false;
    const before = doubtfulModel();
    const after = doubtfulModel([...D.events, { kind: "credit", party, date: day, cents: amount, seq: Number.MAX_SAFE_INTEGER }]);
    return released.some(x => (after.records.get(x.id)?.releasedCents ?? 0) < (before.records.get(x.id)?.releasedCents ?? 0));
  };
  // v2.1.0: iki vadesiz banka hesabı, açılış çizelgenin ilk günü (Bakiye Doğrulandı). Açılış 102.k borç / 500 alacak; banka etkisi modelde.
  const banks = [];
  for (const bankName of bank ? ["Ziraat Bankası", "Garanti BBVA"] : []) {
    const opening = R.int(20_000, 80_000) * 100 + R.int(0, 99);
    const r = await api("POST", "/api/workspace/bank/accounts", { bankName, name: `Ana TL Hesabı T${seed}`, kind: "demand", currency: "TRY", opening: { date: D0, amount: tl(opening), confirmed: true } });
    if (r.status !== 200) throw new Error(`banka hesabı açılamadı: ${r.status} ${r.text}`);
    banks.push({ id: r.data.id, name: bankName, glSub: r.data.glSub });
    M.kasa.bank += opening;
    if (!r.data.opening?.eventId || r.data.opening.date !== D0) throw new Error(`banka hesabının açılışı yazılmadı: ${r.text}`);
    M.bankLines.push({ id: r.data.opening.eventId, bankId: r.data.id, type: "opening", date: D0, cents: opening, status: "active" });
  }
  // K2 (2.1.0; plan §3.5, §3.7 #3 #5, §3.9): bir kurumsal kredi kartı (açılış 0, Bakiye Doğrulandı, limit 250.000 TL). Kurumsal kartla ödeme
  // (cari ödeme, alış faturası peşini, stok alımı) ve alıştan iadenin karta dönüşü %60 karta bağlanır (bindBank, corporate) → 309.NN; kalan
  // eski sürüm gibi hesapsız (bankPickLegacy) → 108.00. Kartın bakiyesi = Σ bağlı satır (çıkış −, giriş +); K7: min(gün, son) + limit < 0 → 409.
  // Model: M.kasa.card BÜTÜN kart yolu satırlarını (POS + bağsız + karta bağlı) izler; 108 = M.kasa.card − kart bağlı satırlar, 309 = kart bağlı.
  const cards = [];
  if (bank) {
    const limit = 25_000_000;
    const r = await api("POST", "/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: `Kurumsal Kart T${seed}`, kind: "card", currency: "TRY", creditLimit: tl(limit), opening: { date: D0, amount: "0", confirmed: true } });
    if (r.status !== 200) throw new Error(`kurumsal kart açılamadı: ${r.status} ${r.text}`);
    cards.push({ id: r.data.id, name: "Kurumsal Kart", glSub: r.data.glSub, limit });
  }
  const cardIds = new Set(cards.map(card => card.id));
  // 2.2.0 POS: Ziraat'e bağlı tek POS (Aynı Gün valör; oranlar çizelgenin ilk gününden geçerli).
  let posTerminal = null;
  const POS_RATE = { 1: 25_000, 3: 35_000 };
  if (bank && pos && banks.length) {
    // İz 3.1: POS yalnız "POS Kullan" işaretli hesaba bağlanır.
    const flag = await api("PUT", `/api/workspace/bank/accounts/${banks[0].id}`, { usePos: true });
    if (flag.status !== 200) throw new Error(`POS Kullan işaretlenemedi: ${flag.status} ${flag.text}`);
    const r = await api("POST", "/api/workspace/bank/pos", { name: `Motor POS T${seed}`, bankAccountId: banks[0].id, providerKind: "bank", tax: "bsmv_incl", valorRule: "same_day", valorDays: 0, installmentPayout: "monthly", refundCommission: "none", provisionDays: 0, validFrom: D0, rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] });
    if (r.status !== 200) throw new Error(`POS açılamadı: ${r.status} ${r.text}`);
    posTerminal = { id: r.data.pos.id, bankId: banks[0].id, glSub: r.data.pos.glSub };
  }
  const isCardRow = x => x.method === "card" && cardIds.has(x.bankId || "");

  // ---------- Doğrulama ----------
  async function verify(where) {
    report.checks += 1;
    const problems = [];
    // v2.0.17: Kasa penceresi yalnız nakit; model bütün yolları izler → "all".
    const cash = (await api("GET", "/api/workspace/cash?method=all")).data;
    // K2: Kasa/Banka özetinin "card" yolu POS + hesabı atanmamış karttır (108); kurumsal karta bağlı ödeme borçtur (309), orada yoktur.
    const kasaOf = m => (m === "card" ? M.kasa.card - ccardNet() : M.kasa[m]);
    for (const m of MONEY) if (centsOf(cash.byMethod[m] || 0) !== kasaOf(m)) problems.push(`Kasa ${m}: program ${cash.byMethod[m]} · model ${tl(kasaOf(m))}`);
    // İşlem zinciri: Kasa satırları kaynağına göre sayı ve tutar (satış → Kasa, tahsilat → Kasa, taksit → Kasa).
    const want = new Map();
    for (const x of cashEffects()) {
      const k = want.get(x.source) || { n: 0, cents: 0 };
      k.n += 1; k.cents += x.cents;
      want.set(x.source, k);
    }
    const got = new Map();
    for (const e of cash.entries) {
      const k = got.get(e.source) || { n: 0, cents: 0 };
      k.n += 1; k.cents += e.kind === "in" ? centsOf(e.amount) : -centsOf(e.amount);
      got.set(e.source, k);
    }
    for (const source of ["manual", "account", "stock", "plan", "invoice", "cheque", "bankLine", "payment"]) {
      const a = got.get(source) || { n: 0, cents: 0 }, b = want.get(source) || { n: 0, cents: 0 };
      if (a.n !== b.n || a.cents !== b.cents) problems.push(`İşlem zinciri Kasa/${source}: program ${a.n} satır ${tl(a.cents)} · model ${b.n} satır ${tl(b.cents)}`);
    }
    const list = (await api("GET", "/api/workspace/accounts?status=all&limit=500")).data.accounts;
    for (const a of list) if (M.cari.has(a.id) && centsOf(a.balance) !== M.cari.get(a.id)) problems.push(`Cari ${a.name} (${a.refNo}): program ${a.balance} · model ${tl(M.cari.get(a.id))}`);
    // 2.5.0 Ç5-B kapanış düzeltmesi (dar kontrol DÜŞÜK-3 + ORTA-2; kullanıcının koşulu "kalemler toplamı = cari bakiyesi HER durumda tutar"): tek yükümlülük kuyruğunun
    // açık kalemlerinin toplamı (alacak − borç yönü) bu modelin BAĞIMSIZ cari bakiyesine eşit. Model kuyruğu kurmaz; bakiyeyi kendi satırlarından toplar — iki görünümü
    // birden bozan hata (ör. yakınsamayan ön ödeme ölçümü: kalemler bakiyeden 20 fazla) burada görünür. sigmaOf: koşucunun verdiği okuma (test/mutabakat/sigma.mjs —
    // programın kuyruğundan cari → kuruş); verilmediyse denetim yapılmaz (HTTP'den okunamaz: karşı yönlü avans kalemleri ekranlarda kalem değildir).
    if (sigmaOf) {
      const sigma = await sigmaOf();
      for (const a of list) {
        if (!M.cari.has(a.id) || !sigma.has(a.id)) continue;
        if (sigma.get(a.id) !== M.cari.get(a.id)) problems.push(`Cari ${a.name} (${a.refNo}): açık kalemlerin toplamı ${tl(sigma.get(a.id))} ≠ bakiye (model) ${tl(M.cari.get(a.id))} — kalemler toplamı = cari bakiyesi`);
      }
    }
    const stock = (await api("GET", "/api/workspace/stock")).data.items;
    for (const s of stock) if (M.stok.has(s.id) && Math.round(s.qty * 1000) !== M.stok.get(s.id)) problems.push(`Stok ${s.name}: program ${s.qty} · model ${qtyText(M.stok.get(s.id))}`);
    const plans = (await api("GET", "/api/workspace/plans?status=all")).data.plans || [];
    // S206 = A (applyCancel): bekleyen iptal adayları — programın kapattığı aday kart benimsenir, sonra modelin kırpması.
    if (M.pendingS206.length) {
      const byId = new Map(plans.map(p => [p.id, p]));
      for (const pending of M.pendingS206.splice(0)) {
        let gone = 0;
        for (const [id, m] of pending.cards) {
          const got = byId.get(id);
          if (got && m.status === "active" && got.status === "closed" && centsOf(got.totals.total) === centsOf(ownPaidOf(got)) && centsOf(ownPaidOf(got)) === m.paid) {
            m.status = "closed";
            gone += m.total - centsOf(got.totals.total);
            m.total = centsOf(got.totals.total);
          }
        }
        await settleCovers(pending.accountId, pending.many, gone);
      }
    }
    const seen = new Set();
    for (const p of plans) {
      const m = M.plans.get(p.id);
      if (!m) continue;
      seen.add(p.id);
      // v2.0.24: iade, asıl faturayı kapsayan Mevcut Borç kartını faturadaki payı kadar küçültür; model kapsamı (FIFO) tutmaz.
      // Bu kartta program değeri [model − bu karttaki iadeler, model] aralığında ve ödenenin altında değilse benimsenir.
      if ((m.slack || m.over) && centsOf(ownPaidOf(p)) === m.paid) {
        const got = centsOf(p.totals.total);
        if (got <= m.total + (m.over || 0) && got >= m.total - (m.slack || 0) && got >= Math.max(0, m.paid)) {
          // Benimsenen fark en son iadeye yazılır (iade iptalinde geri büyüyecek tutar; programın coverCuts'ı gibi): program daha
          // çok kestiyse kesinti artar, modelin kestiğini program kesmediyse azalır.
          const cuts = m.slackBy?.coverCuts;
          if (cuts && got !== m.total) {
            const next = Math.max(0, (cuts.get(m) || 0) + m.total - got);
            if (next) cuts.set(m, next);
            else cuts.delete(m);
          }
          if (got < m.total) m.slack -= m.total - got;
          else m.over -= got - m.total;
          m.total = got;
        }
      }
      if (centsOf(p.totals.total) !== m.total || centsOf(ownPaidOf(p)) !== m.paid) {
        // Teşhis için kartın taksitleri ve tahsilatları da yazılır (hangi satırın saptığı görünsün).
        const d = (await api("GET", `/api/workspace/plans/${p.id}`)).data || {};
        const items = (d.items || d.ledger?.items || []).map(i => `${i.dueDate}:${i.amount}/${i.paid ?? i.paidAmount ?? "-"}`).join(" ");
        const ents = (d.entries || []).map(e => `${e.date}:${e.amount}`).join(" ");
        const invId = d.invoiceId || m.invoiceId;
        const inv = invId ? (await api("GET", `/api/workspace/invoices/${invId}`)).data : null;
        if (inv) problems.push(`  fatura ${inv.number} ${inv.issueDate}: ödenecek ${inv.payable} açık ${inv.open} ödenen ${inv.paid} · kapatanlar ${(inv.closers || []).map(c => `${c.date}:${c.amount}:${c.mode}:${c.label}`).join(" | ")}`);
        problems.push(`Taksit kartı ${p.name} (${p.id}, fatura ${d.invoiceId || d.invoice?.number || "-"}, durum ${p.status}): program ${p.totals.total}/${ownPaidOf(p)} · model ${tl(m.total)}/${tl(m.paid)} · taksitler [${items}] · tahsilatlar [${ents}]`);
      }
      if ((p.status === "closed") !== (m.status === "closed")) problems.push(`Taksit kartı ${p.name}: durum ${p.status} · model ${m.status}`);
      // Yukarı yönlü pay (over) yalnız iadenin ardından programın ilk gözlemine kadar geçerli; gözlendikten sonra kalkar.
      m.over = 0;
    }
    for (const [id, p] of M.plans) if (!seen.has(id)) problems.push(`Taksit kartı ${id}: programda yok (model ${tl(p.total)})`);
    // v2.0.24 değişmezi: taksitli faturanın açığı = kendi kartının kalanı (program içi; iade/iptal/düzenleme sonrası).
    for (const p of plans) {
      const m = M.plans.get(p.id);
      if (!m?.invoiceId || p.status === "closed") continue;
      const inv = (await api("GET", `/api/workspace/invoices/${m.invoiceId}`)).data;
      if (!inv || inv.status !== "issued") continue;
      const left = Math.max(0, centsOf(p.totals.total) - Math.max(0, centsOf(ownPaidOf(p))));
      // Parası geri verilen iade borcu düşürmez: kartın kalanı = max(0, imzalı açık), imzalı açık = taksite kalan − kart tahsilatı − iadelerin
      // mahsup edilen kısmı (iade − geri ödenen; Canlı Hata 2: geri ödeme önce avansa dönen iadeden düşülür), taksite kalanı aşmadan. K1 (2.1.0;
      // kâhin + hakem IADE-KAPAMA): faturanın açığı AYNI formüldür (geri ödenen iade faturaya mahsup edilmez) → açık = kartın kalanı = hedef.
      // Önceki denetim "açık + geri ödenen = hedef" programın aynı alacağı iki kez kullanan hatasını taşıyordu (ders 5).
      const mi = M.invoices.get(m.invoiceId);
      if (!mi) continue;
      const { target, refunds } = ownTarget(mi, centsOf(ownPaidOf(p)));
      const want = Math.min(target, Math.max(0, mi.rest - Math.max(0, centsOf(ownPaidOf(p)))));
      // 2.5.0 Ç5-B tur 2b-2 — S99 = A (KULLANICI KARARI 10.11 13:27, AYNEN: "FATURA DURUMU da TEK kuyruktan: bağsız avans vade sırasıyla taksitli faturanın taksitlerini de
      // kapatır … 'Taksitli faturanın açığı = kartının kalanı' kuralı KUYRUK kalanıyla sürer (2.4.9'daki 'bağsız para taksitli faturanın kartına harcanmaz' kuralı bu kararla
      // DEĞİŞTİ) … mutabakat modeli bu kararla güncellenir"): faturanın açığı artık kartın KENDİ kalanına (bu modelin hedefi) EŞİT olmak zorunda değil — carinin bağsız parası
      // (tahsilat, çek, faturasız stok iadesi, kart fazlası) taksitleri vade sırasıyla kapatınca açık hedeften KÜÇÜKTÜR. Model tek yükümlülük kuyruğunu kurmaz; denetim üst sınırdır
      // (açık hedefi aşamaz — kuyruk kartın kendi kalanından fazlasını açık tutamaz). Kartın kendi kalanı = hedef denetimi (aşağıda) ve S118 = B (kart tahsilatı sınırı kartın
      // kendi kalanından) AYNEN. Tek kuyruğun sayısı (eşitlik) cari kâhininde (test/bagimsiz/cari — S99 = A, Y6-3) ve test/tyk-tur2b2-250.test.mjs'te.
      if (centsOf(inv.open) - want > 1) problems.push(`Taksitli fatura ${inv.number}: açık ${inv.open} > imzalı açık hedefi ${tl(want)} (geri ödenen ${tl(refunds)}) · kapatanlar ${(inv.closers || []).map(c => `${c.date}:${c.amount}:${c.label}`).join(" | ")}`);
      // 2.5.0 Ç5-B kapanış düzeltmesi (dar kontrol DÜŞÜK-3): üst sınır tek başına dişsizdi — fatura durumunda taksiti hep kapalı sayan hata (açık olması gerekenden KÜÇÜK)
      // yakalanmıyordu (mutant kanıtı docs/kanit/2026-11-12/c5bkd-motor). ALT SINIR: fatura durumunda kapanmış görünen her kuruşun bir KAPATANI vardır — açık + kapatanların
      // toplamı ödenecekten küçük olamaz. (Dar kontrolün önerdiği "açık ≥ kartın kuyruk kalanı" 500 işlemde tutuyor, 5.000 işlemlik koşuda ise kart fazlası birden çok
      // kartlı caride iki görünümde farklı dağıldığı için düzeltmeden ÖNCEKİ kodda da uyarı veriyor — ayrı bulgu, teslim raporunda; o yüzden burada kullanılmadı.)
      {
        const closedMinor = (inv.closers || []).reduce((sum, c) => sum + centsOf(c.amount), 0);
        // 2.5.8 (S-258-14 = A): Alacak Yaz taksitli faturanın gösterilen açığından da düşer; payı Kapatanlar'da değil ayrı alandadır (noted) ve müşteriye yazılmış alacağı aşamaz.
        const notedMinor = centsOf(inv.noted || 0);
        const credits = M.entries.reduce((sum, e) => (e.accountId === inv.accountId && e.kind === "credit" ? sum + e.amount : sum), 0);
        if (notedMinor > credits + 1) problems.push(`Taksitli fatura ${inv.number}: Alacak Yaz'la kapanan ${inv.noted} > müşteriye yazılmış alacak ${tl(credits)}`);
        if (centsOf(inv.open) + closedMinor + notedMinor < centsOf(inv.tryPayable) - 1) problems.push(`Taksitli fatura ${inv.number}: açık ${inv.open} + kapatanlar ${tl(closedMinor)} + Alacak Yaz ${tl(notedMinor)} < ödenecek ${inv.tryPayable} (alt sınır: kapanan her kuruşun kapatanı olmalı) · kapatanlar ${(inv.closers || []).map(c => `${c.date}:${c.amount}:${c.label}`).join(" | ")}`);
      }
      if (Math.abs(want - left) > 1) problems.push(`Taksitli fatura ${inv.number}: açık ${inv.open} (geri ödenen ${tl(refunds)}) ≠ kartın kalanı ${tl(left)} · kapatanlar ${(inv.closers || []).map(c => `${c.date}:${c.amount}:${c.label}`).join(" | ")}`);
    }
    // Fatura: her belge programda ve modelde aynı durumda, aynı TL ödenecekle; programda olup modelde olmayan (yetim) belge yok.
    const invs = (await api("GET", "/api/workspace/invoices?tab=all&limit=5000")).data.invoices || [];
    const invSeen = new Set();
    for (const x of invs) {
      const m = M.invoices.get(x.id) || (M.drafts.has(x.id) ? { status: "draft", tryPayable: M.drafts.get(x.id).calc.tryPayable } : null);
      if (!m) { problems.push(`Fatura ${x.number || x.id} (${x.kind}, ${x.status}): programda var, modelde yok (yetim kayıt)`); continue; }
      invSeen.add(x.id);
      if (x.status !== m.status) problems.push(`Fatura ${x.number}: durum ${x.status} · model ${m.status}`);
      if (centsOf(x.tryPayable) !== m.tryPayable) problems.push(`Fatura ${x.number}: ödenecek ${x.tryPayable} · model ${tl(m.tryPayable)}`);
    }
    for (const [id, m] of [...M.invoices, ...M.drafts]) if (!invSeen.has(id)) problems.push(`Fatura ${m.number || id}: modelde var, programda yok`);
    // Çek/senet: her evrak aynı durumda ve tutarda; iptal edilen faturanın evrakı listede yok.
    const chs = (await api("GET", "/api/workspace/cheques?limit=5000")).data.cheques || [];
    const chSeen = new Set();
    for (const c of chs) {
      const m = M.cheques.get(c.id);
      if (!m) { problems.push(`Çek/senet ${c.serialNo || c.id} (${c.status}): programda var, modelde yok`); continue; }
      chSeen.add(c.id);
      if (c.status !== m.status || centsOf(c.amount) !== m.amount) problems.push(`Çek/senet ${c.serialNo}: ${c.status} ${c.amount} · model ${m.status} ${tl(m.amount)}`);
    }
    for (const [id, m] of M.cheques) if (!chSeen.has(id)) problems.push(`Çek/senet ${m.serialNo}: modelde var, programda yok`);
    // v2.1.0: her banka hesabının bakiyesi = modeldeki banka satırlarının toplamı (açılış + fişler + ters kayıtlar).
    const bankList = bank ? (await api("GET", "/api/workspace/bank/accounts?status=all")).data.accounts || [] : [];
    for (const b of banks) {
      const got = bankList.find(x => x.id === b.id);
      const want = bankNet(b.id);
      if (!got || Number(got.balanceMinor) !== want) problems.push(`Banka hesabı ${b.name}: program ${got ? tl(Number(got.balanceMinor)) : "yok"} · model ${tl(want)}`);
    }
    // K2: kurumsal kartın bakiyesi = karta bağlı satırlar (ödeme −, alıştan iade +).
    for (const c of cards) {
      const got = bankList.find(x => x.id === c.id);
      const want = bankNet(c.id);
      if (!got || Number(got.balanceMinor) !== want) problems.push(`Kurumsal kart ${c.name}: program ${got ? tl(Number(got.balanceMinor)) : "yok"} · model ${tl(want)}`);
    }
    const integrity = (await api("GET", "/api/workspace/ledger/integrity")).data;
    report.integrityMs.push(integrity.durationMs);
    if (!integrity.ok) problems.push(`Mutabakat kapısı: ${integrity.failures.map(f => `${f.name}${f.difference ? ` (${f.difference})` : ""}${f.sample?.length ? ` [${f.sample.join("; ")}]` : ""}`).join(" | ")}`);
    const ledger = (await api("GET", "/api/workspace/ledger")).data;
    if (!ledger.trial.balanced || ledger.trial.totals.difference !== 0) problems.push(`Mizan dengesiz: borç ${ledger.trial.totals.debit} alacak ${ledger.trial.totals.credit}`);
    const gl = code => centsOf(ledger.trial.accounts.find(a => a.code === code)?.balance || 0);
    if (gl("100") !== M.kasa.cash || gl("102") !== M.kasa.bank || gl("108") !== M.kasa.card - ccardNet() - posPendingFee()) problems.push(`Ana defter kasa hesapları ≠ model: 100 ${gl("100") / 100}, 102 ${gl("102") / 100}, 108 ${gl("108") / 100} (model 108 ${tl(M.kasa.card - ccardNet() - posPendingFee())})`);
    if (gl("309") !== ccardNet()) problems.push(`Ana defter 309 (Kurumsal Kredi Kartları) ${gl("309") / 100} · model ${tl(ccardNet())}`);
    // Bankaya Tahsile Ver (plan §3.14): 101.02 (Alt Hesap Mizanı) = modelde tahsildeki evrak; 101.01 = portföy − tahsildeki; 101 toplamı aynı.
    // Doğrulama T4: Alt Hesap Mizanı'nda 101.01 hiç tahsile verilmemiş şirkette de görünür (önceden yalnız tahsil kaydı varken denetleniyordu).
    // 2.2.0 İz 4.2 (plan §3.11a; kâhin = modeldeki evrakın türü, programın hesap eşlemesi okunmaz): alınan çek 101 (101.01 / 101.02), alınan senet
    // 121 (121.01 / 121.02); verilen çek 103, verilen senet 321. Eski sürüm koşusunda (bank kapalı: v2.0.26 kodu) çek ve senet birlikte 101/103'tür,
    // bu yüzden denetim yalnız banka ekseni açıkken (güncel kod).
    if (bank) {
      const subs = Object.fromEntries(((await api("GET", "/api/workspace/bank/sub-trial")).data?.rows || []).map(row => [row.sub, centsOf(row.balance)]));
      const kindOf = c => (c.instrument === "note" ? "note" : "cheque");
      for (const [kind, main, given] of [["cheque", "101", "103"], ["note", "121", "321"]]) {
        const portfolio = [...M.cheques.values()].filter(c => c.direction === "in" && c.status === "portfolio" && kindOf(c) === kind);
        const atBank = portfolio.filter(c => c.deposit).reduce((s, c) => s + c.amount, 0);
        const inPortfolio = portfolio.filter(c => !c.deposit).reduce((s, c) => s + c.amount, 0);
        if ((subs[`${main}.02`] || 0) !== atBank || (subs[`${main}.01`] || 0) !== inPortfolio || gl(main) !== atBank + inPortfolio) problems.push(`Alt Hesap Mizanı ${main}.01 ${(subs[`${main}.01`] || 0) / 100} / ${main}.02 ${(subs[`${main}.02`] || 0) / 100} / ${main} ${gl(main) / 100} · model portföy ${tl(inPortfolio)}, tahsilde ${tl(atBank)} (${kind === "note" ? "senet" : "çek"})`);
        const owed = [...M.cheques.values()].filter(c => c.direction === "out" && c.status === "pending" && kindOf(c) === kind).reduce((s, c) => s + c.amount, 0);
        if (gl(given) !== -owed) problems.push(`Ana defter ${given} ${gl(given) / 100} · model ödenecek ${kind === "note" ? "senet" : "çek"} ${tl(-owed)}`);
      }
    }
    const byType = t => accounts.filter(a => a.type === t).reduce((s, a) => s + (M.cari.get(a.id) || 0), 0);
    // 2.3.0 İz 1 (plan §3.11b/4): 120 = müşteri bakiyeleri − açık şüpheli (128); 128 = Σ kalan; 129 = −Σ karşılık; 654 = Σ ayrılan; 644 = Σ çözülen.
    const dm = doubtfulOn ? doubtfulModel() : null;
    const dc = doubtfulCustomers.reduce((s, a) => s + (M.cari.get(a.id) || 0), 0) - (dm ? dm.open : 0);
    // 2.5.0 Ç7b — BEKLENTİ BİLEREK DEĞİŞTİ (KG-3 = A, kullanıcı 05.11 17:16 (3): kayıt (dosya) tahsilatı gelir değil → 336.90 "Sınıflandırılmamış Tahsilatlar"): Ana Defter'in 336'sı =
    // "Diğer" carilerin bakiyesi − modeldeki kayıt tahsilatları (336.90'ın alacağı; cari değil). Eski sürüm kodunu süren koşu (bank: false — v2.0.26) eski kuralla (602).
    const collected = bank ? M.payments.reduce((t, e) => t + e.amount, 0) : 0;
    if (gl("120") !== byType("customer") + dc || gl("320") !== byType("supplier") || gl("336") !== byType("other") - collected) problems.push(`Ana defter cari hesapları ≠ model: 120 ${gl("120") / 100}/${(byType("customer") + dc) / 100}, 320 ${gl("320") / 100}/${byType("supplier") / 100}, 336 ${gl("336") / 100}/${(byType("other") - collected) / 100}`);
    if (dm) {
      for (const [code, want] of [["128", dm.open], ["129", -dm.provision], ["654", dm.expense], ["644", -dm.groundless]]) if (gl(code) !== want) problems.push(`Ana defter ${code} ${gl(code) / 100} · model ${tl(want)} (şüpheli alacak)`);
      const list2 = (await api("GET", "/api/workspace/doubtful?status=all")).data;
      const got = (list2?.rows || []).reduce((s, row) => s + row.remainingMinor, 0);
      if (got !== dm.open) problems.push(`Şüpheli Alacaklar raporu kalan toplamı ${tl(got)} · model ${tl(dm.open)}`);
    }
    if (problems.length) report.mismatches.push({ at: where, problems });
    return problems;
  }
  // Raporlar: veri varken boş dönmesin, tutarlar modelle aynı olsun; veri olmayan aralık gerçekten boş dönsün.
  async function verifyReports(where) {
    report.reportChecks += 1;
    const problems = [];
    const rc = async (id, from, to, extra = "") => {
      const r = await api("GET", `/api/workspace/report-center/${id}?from=${from}&to=${to}${extra}`);
      if (r.status !== 200) problems.push(`Rapor ${id} (${from}–${to}) açılamadı: ${r.status} ${r.text}`);
      return r.status === 200 ? r.data : { rows: [], total: 0, summary: [] };
    };
    const sum = (rep, label) => centsOfText(rep.summary.find(([k]) => k === label)?.[1]);
    const ranges = [[D0, T], [D0, cur], [lock ? addDays(lock, 1) : addDays(D0, 30), T], [addDays(D0, -400), addDays(D0, -1)]].filter(([a, b]) => a <= b);
    for (const [from, to] of ranges) {
      // v2.0.17: Kasa Hareketleri yalnız nakit; havale/EFT + POS/kredi kartı "Banka ve POS Hareketleri" raporunda.
      const inRangeEffects = cashEffects().filter(x => x.date >= from && x.date <= to);
      // K2: kurumsal karta bağlı ödeme varlık değildir (309, borç): Banka ve POS Hareketleri'nde yoktur.
      for (const [id, label, pick] of [["kasa-hareketleri", "Kasa Hareketleri", x => x.method === "cash"], ["banka-pos-hareketleri", "Banka ve POS Hareketleri", x => x.method !== "cash" && !isCardRow(x)]]) {
        const effects = inRangeEffects.filter(pick);
        const rep = await rc(id, from, to);
        const rows = rep.total - 1; // ilk satır devir
        if (rows !== effects.length) problems.push(`${label} ${from}–${to}: rapor ${rows} satır · model ${effects.length}${effects.length && !rows ? " (VERİ VARKEN BOŞ)" : ""}`);
        const moving = effects.filter(x => !x.adjust);
        // Kasa görünümü bugünkü tanımla (transferin nakit bacağı giriş/çıkıştır); Banka ve POS Hareketleri iç hareketi Transfer satırına ayırır (§3.4).
        const split = id === "banka-pos-hareketleri";
        const part = (x, dir) => (split && x.internal ? ((dir > 0 ? x.cents > 0 : x.cents < 0) ? x.feePart || 0 : 0) : (dir > 0 ? Math.max(x.cents, 0) : Math.max(-x.cents, 0)));
        const inCents = moving.reduce((s, x) => s + part(x, 1), 0), outCents = moving.reduce((s, x) => s + part(x, -1), 0);
        if (sum(rep, "Dönem Giriş") !== inCents || sum(rep, "Dönem Çıkış") !== outCents) problems.push(`${label} ${from}–${to}: giriş/çıkış ${tl(sum(rep, "Dönem Giriş"))}/${tl(sum(rep, "Dönem Çıkış"))} · model ${tl(inCents)}/${tl(outCents)}`);
        if (split) {
          const inner = moving.filter(x => x.internal);
          const trIn = inner.filter(x => x.cents > 0).reduce((s, x) => s + x.cents - (x.feePart || 0), 0), trOut = inner.filter(x => x.cents < 0).reduce((s, x) => s - x.cents - (x.feePart || 0), 0);
          const shown = rep.summary.some(([k]) => k === "Transfer Giriş");
          if (shown !== inner.length > 0 || (shown && (sum(rep, "Transfer Giriş") !== trIn || sum(rep, "Transfer Çıkış") !== trOut))) problems.push(`${label} ${from}–${to}: transfer ${shown ? `${tl(sum(rep, "Transfer Giriş"))}/${tl(sum(rep, "Transfer Çıkış"))}` : "yok"} · model ${inner.length ? `${tl(trIn)}/${tl(trOut)}` : "yok"}`);
        }
        const adjustCents = effects.filter(x => x.adjust).reduce((s, x) => s + x.cents, 0);
        if (sum(rep, "Açılış ve Devir Düzeltmeleri") !== adjustCents) problems.push(`${label} ${from}–${to}: açılış ve devir düzeltmeleri ${tl(sum(rep, "Açılış ve Devir Düzeltmeleri"))} · model ${tl(adjustCents)}`);
      }
      // v2.1.0 Aşama 14: Banka raporları (Banka Bakiye, Banka Hareket, Banka Masraf, Alt Hesap Mizanı) bağımsız modelle: hesap bazında dönem başı,
      // dış giriş/çıkış, transfer, dönem sonu; masraf toplamı (fiş + transfer ücreti, ters kayıt eksi); alt hesaplar ve 102.00 / 108.00.
      if (banks.length) {
        const bound = bankId => [...M.bankLines.map(x => ({ date: x.date, cents: x.cents, adjust: x.type === "opening", internal: Boolean(x.transfer), feePart: x.feePart || 0, bankId: x.bankId })), ...boundRows().map(x => ({ ...x, adjust: false, internal: false, feePart: 0 }))].filter(x => x.bankId === bankId);
        const flowOf = list => {
          const inRange = list.filter(x => x.date >= from && x.date <= to && !x.adjust);
          const ext = dir => inRange.reduce((t, x) => t + (x.internal ? ((dir > 0 ? x.cents > 0 : x.cents < 0) ? x.feePart : 0) : dir > 0 ? Math.max(x.cents, 0) : Math.max(-x.cents, 0)), 0);
          const trn = dir => inRange.filter(x => x.internal && (dir > 0 ? x.cents > 0 : x.cents < 0)).reduce((t, x) => t + Math.abs(x.cents) - x.feePart, 0);
          return { opening: list.filter(x => x.date < from).reduce((t, x) => t + x.cents, 0), in: ext(1), out: ext(-1), trIn: trn(1), trOut: trn(-1), closing: list.filter(x => x.date <= to).reduce((t, x) => t + x.cents, 0) };
        };
        const q = `&bankGroup=real`;
        const bakiye = await rc("banka-bakiye", from, to, q);
        let real = 0;
        for (const b of banks) {
          const f = flowOf(bound(b.id));
          real += f.closing;
          const row = bakiye.rows.find(r => r[3] === b.glSub);
          const cell = header => centsOfText(row?.[bakiye.headers.indexOf(header)]);
          if (!row || cell("Dönem Başı") !== f.opening || cell("Giriş") !== f.in || cell("Çıkış") !== f.out || cell("Transfer Giriş") !== f.trIn || cell("Transfer Çıkış") !== f.trOut || cell("Dönem Sonu") !== f.closing) problems.push(`Banka Bakiye ${b.glSub} ${from}–${to}: ${row ? row.slice(4).join(" / ") : "satır yok"} · model ${[f.opening, f.in, f.out, f.trIn, f.trOut, "?", f.closing].map(v => (typeof v === "number" ? tl(v) : v)).join(" / ")}`);
        }
        if (sum(bakiye, "Gerçek Banka") !== real) problems.push(`Banka Bakiye ${from}–${to}: Gerçek Banka ${tl(sum(bakiye, "Gerçek Banka"))} · model ${tl(real)}`);
        const hareket = await rc("banka-hareket", from, to);
        const all = flowOf(banks.flatMap(b => bound(b.id)));
        if (sum(hareket, "Giriş") !== all.in || sum(hareket, "Çıkış") !== all.out || sum(hareket, "Transfer Giriş") !== all.trIn || sum(hareket, "Transfer Çıkış") !== all.trOut || sum(hareket, "Dönem Sonu") !== all.closing) problems.push(`Banka Hareket ${from}–${to}: ${["Giriş", "Çıkış", "Transfer Giriş", "Transfer Çıkış", "Dönem Sonu"].map(k => tl(sum(hareket, k))).join("/")} · model ${[all.in, all.out, all.trIn, all.trOut, all.closing].map(tl).join("/")}`);
        const masraf = await rc("banka-masraf", from, to);
        // 2.2.0 (doğrulama senet-bozma-1 T1-F3): rapor POS komisyonlarını da gösterir (c9d091f); model önceden yalnız Banka Fişi masraflarını
        // topluyordu → POS ekseni açık her koşu ilk rapor denetiminde (işlem 50) duruyordu.
        const fees = M.bankLines.filter(x => x.date >= from && x.date <= to && x.feeTotal).reduce((t, x) => t + x.feeTotal, 0)
          + M.posLines.filter(x => x.date >= from && x.date <= to).reduce((t, x) => t + (x.fee || 0), 0);
        if (sum(masraf, "Toplam") !== fees) problems.push(`Banka Masraf ${from}–${to}: ${tl(sum(masraf, "Toplam"))} · model ${tl(fees)}`);
        const mizan = await rc("alt-hesap-mizani", from, to);
        const subOf = code => { const row = mizan.rows.find(r => r[0] === code); return row ? centsOfText(row[6]) * (row[7] === "Alacak" ? -1 : 1) : 0; };
        for (const b of banks) if (subOf(b.glSub) !== flowOf(bound(b.id)).closing) problems.push(`Alt Hesap Mizanı ${b.glSub} ${from}–${to}: ${tl(subOf(b.glSub))} · model ${tl(flowOf(bound(b.id)).closing)}`);
        // K2: 108.00 yalnız POS ve hesabı atanmamış kart; kurumsal karta bağlı satırlar kartın alt hesabında (309.NN).
        const way = method => cashEffects().filter(x => x.method === method && !isCardRow(x) && !x.posId && x.date <= to).reduce((t, x) => t + x.cents, 0);
        const loose = way("bank") - banks.reduce((t, b) => t + flowOf(bound(b.id)).closing, 0);
        if (subOf("102.00") !== loose || subOf("108.00") !== way("card")) problems.push(`Alt Hesap Mizanı 102.00 / 108.00 ${from}–${to}: ${tl(subOf("102.00"))} / ${tl(subOf("108.00"))} · model ${tl(loose)} / ${tl(way("card"))}`);
        for (const c of cards) if (subOf(c.glSub) !== bankNet(c.id, to)) problems.push(`Alt Hesap Mizanı ${c.glSub} (kurumsal kart) ${from}–${to}: ${tl(subOf(c.glSub))} · model ${tl(bankNet(c.id, to))}`);
      }
      const moves = M.moves.filter(m => m.date >= from && m.date <= to);
      const stok = await rc("stok-hareketleri", from, to);
      if (stok.total !== moves.length) problems.push(`Stok Hareketleri ${from}–${to}: rapor ${stok.total} · model ${moves.length}${moves.length && !stok.total ? " (VERİ VARKEN BOŞ)" : ""}`);
      const stockIn = moves.filter(m => m.kind === "in").reduce((s, m) => s + m.stored, 0), stockOut = moves.filter(m => m.kind === "out").reduce((s, m) => s + m.stored, 0);
      if (sum(stok, "Giriş Tutarı") !== stockIn || sum(stok, "Çıkış Tutarı") !== stockOut) problems.push(`Stok Hareketleri ${from}–${to}: tutar ${tl(sum(stok, "Giriş Tutarı"))}/${tl(sum(stok, "Çıkış Tutarı"))} · model ${tl(stockIn)}/${tl(stockOut)}`);
      // Fatura raporları: kesilen belge sayısı, matrah, KDV, ödenecek = model (iptal ve taslak hariç); KDV Özeti 391/191.
      const inRange = kinds => issuedInvoices(x => kinds.includes(x.kind) && x.date >= from && x.date <= to);
      for (const [id, kinds, label] of [["fatura-satis", ["sale", "smm"], "Satış"], ["fatura-alis", ["purchase"], "Alış"], ["fatura-iade", ["sale_return", "purchase_return"], "İade"]]) {
        const want = inRange(kinds);
        const rep = await rc(id, from, to);
        const n = Number(rep.summary.find(([k]) => k === `${label} Faturası`)?.[1] || 0);
        const sumOf = key => want.reduce((t, x) => t + x[key], 0);
        if (rep.total !== want.length || n !== want.length) problems.push(`${id} ${from}–${to}: rapor ${rep.total} satır · model ${want.length}${want.length && !rep.total ? " (VERİ VARKEN BOŞ)" : ""}`);
        else if (sum(rep, "Matrah") !== sumOf("tryNet") || sum(rep, "KDV") !== sumOf("tryVat") || sum(rep, "Ödenecek") !== sumOf("tryPayable")) problems.push(`${id} ${from}–${to}: matrah/KDV/ödenecek ${tl(sum(rep, "Matrah"))}/${tl(sum(rep, "KDV"))}/${tl(sum(rep, "Ödenecek"))} · model ${tl(sumOf("tryNet"))}/${tl(sumOf("tryVat"))}/${tl(sumOf("tryPayable"))}`);
      }
      const kdv = await rc("kdv-ozeti", from, to);
      // 2.5.5 S-MMI-1 = A — BEKLENTİ BİLEREK DEĞİŞTİ: iptal edilen belge kendi gününde kalır, iptal gününde eksi ikinci kez sayılır (önceden iki yerde de yoktu). Fatura raporları AYNEN.
      const kdvOf = (kinds, of) => [...M.invoices.values()].filter(x => kinds.includes(x.kind) && (x.status === "issued" || x.cancelDate)).reduce((t, x) => t + (x.date >= from && x.date <= to ? of(x) : 0) - (x.cancelDate >= from && x.cancelDate <= to ? of(x) : 0), 0);
      const out391 = kdvOf(["sale", "smm"], x => x.tryVat - x.tryWithheld) - kdvOf(["sale_return"], x => x.tryVat - x.tryWithheld);
      const in191 = kdvOf(["purchase"], x => x.tryVat) - kdvOf(["purchase_return"], x => x.tryVat);
      if (centsOfText(kdv.summary.find(([k]) => k.startsWith("Hesaplanan"))?.[1]) !== out391) problems.push(`KDV Özeti ${from}–${to}: hesaplanan ${kdv.summary.find(([k]) => k.startsWith("Hesaplanan"))?.[1]} · model ${tl(out391)}`);
      if (centsOfText(kdv.summary.find(([k]) => k.startsWith("İndirilecek"))?.[1]) !== in191) problems.push(`KDV Özeti ${from}–${to}: indirilecek ${kdv.summary.find(([k]) => k.startsWith("İndirilecek"))?.[1]} · model ${tl(in191)}`);
    }
    const cari = await rc("cari-listesi", "", "");
    if (cari.total < accounts.length) problems.push(`Cari Listesi: ${cari.total} satır · en az ${accounts.length} cari olmalı${!cari.total ? " (VERİ VARKEN BOŞ)" : ""}`);
    const kartlar = await rc("taksit-kartlari", "", "", "&planStatus=all");
    if (kartlar.total !== M.plans.size) problems.push(`Taksit Kartları (Tüm Kartlar): ${kartlar.total} satır · model ${M.plans.size}${M.plans.size && !kartlar.total ? " (VERİ VARKEN BOŞ)" : ""}`);
    const planTotal = [...M.plans.values()].reduce((s, p) => s + p.total, 0), planPaid = [...M.plans.values()].reduce((s, p) => s + p.paid, 0);
    // 2.5.0 Ç5-B kapanış düzeltmesi (S129 = A): raporun "Ödenen"i artık GÖSTERİLEN sayıdır (tek kuyruk — kart seçilmeden alınan tahsilatın kapattığı pay dahil); model tek
    // kuyruğu kurmaz. Zincir iki halkayla korunur: (1) Taksitler listesinin kartın KENDİ hesabı (totals.ownPaid) = model (kart tahsilatları); (2) rapor = ekran (raporun
    // Ödenen'i = listenin gösterilen toplamı). Eski sürüm kodunda ownPaid yoktur: totals.paid kartın kendi hesabıdır, iki halka aynı sayıya iner (eski denetim).
    const liste = (await api("GET", "/api/workspace/plans?status=all")).data?.plans || [];
    const ownPaid = liste.reduce((s, p) => s + centsOf(ownPaidOf(p)), 0), shownPaid = liste.reduce((s, p) => s + centsOf(p.totals.paid), 0);
    if (sum(kartlar, "Toplam") !== planTotal || ownPaid !== planPaid) problems.push(`Taksit Kartları: toplam ${tl(sum(kartlar, "Toplam"))} · kartların kendi tahsilatı ${tl(ownPaid)} · model ${tl(planTotal)}/${tl(planPaid)}`);
    if (sum(kartlar, "Ödenen") !== shownPaid) problems.push(`Taksit Kartları: raporun ödeneni ${tl(sum(kartlar, "Ödenen"))} · Taksitler listesinin ödeneni ${tl(shownPaid)} (rapor ≠ ekran)`);
    const mizan = await rc("hesap-mizani", D0, T);
    if (!mizan.total) problems.push("Hesap Planı Mizanı: veri varken boş");
    // 2.1.0 (plan testleri): Hesap Planı Mizanı raporu hesap hesap (yalnız "boş değil" değil): 100/102/108 ve cari hesapları modelle; Fark 0.
    const signedRow = code => {
      const row = mizan.rows.find(cells => cells[0] === code);
      if (!row) return 0;
      const value = centsOfText(row[5]);
      return row[6] === "Alacak" ? -value : value;
    };
    const byTypeR = t => accounts.filter(a => a.type === t).reduce((s, a) => s + (M.cari.get(a.id) || 0), 0);
    // 2.5.0 Ç7b — BEKLENTİ BİLEREK DEĞİŞTİ (KG-3 = A; yukarıdaki Ana Defter denetimiyle aynı): mizanın 336'sı = "Diğer" cariler − kayıt tahsilatları (336.90; cari değil).
    // 2.3.0 İz 1: 120 = müşteri bakiyeleri (şüpheli müşterileri dahil) − açık şüpheli (128).
    const dcR = doubtfulCustomers.reduce((s, a) => s + (M.cari.get(a.id) || 0), 0) - (doubtfulOn ? doubtfulModel().open : 0);
    for (const [code, want] of [["100", M.kasa.cash], ["102", M.kasa.bank], ["108", M.kasa.card - ccardNet() - posPendingFee()], ["309", ccardNet()], ["120", byTypeR("customer") + dcR], ["320", byTypeR("supplier")], ["336", byTypeR("other") - (bank ? M.payments.reduce((t, e) => t + e.amount, 0) : 0)]]) {
      if (signedRow(code) !== want) problems.push(`Hesap Planı Mizanı raporu ${code}: ${tl(signedRow(code))} · model ${tl(want)}`);
    }
    if (sum(mizan, "Fark") !== 0) problems.push(`Hesap Planı Mizanı raporu: Fark ${tl(sum(mizan, "Fark"))}`);
    // Cari Listesi ve Bakiyeler: her carinin bakiyesi ve yönü modelle (yalnız satır sayısı değil).
    for (const a of accounts) {
      const row = cari.rows.find(cells => cells.includes(a.name) && (a.name.startsWith("Aynı Ad") ? false : true));
      if (!row) continue;
      const bal = centsOfText(row[cari.headers.indexOf("Bakiye")]);
      const side = row[cari.headers.indexOf("Durum")];
      const want = M.cari.get(a.id) || 0;
      const signed = side === "Alacaklı" ? -bal : bal;
      if (signed !== want) problems.push(`Cari Listesi ${a.name}: ${tl(signed)} · model ${tl(want)}`);
    }
    const yevmiye = await rc("yevmiye", D0, T);
    if (!yevmiye.total) problems.push("Yevmiye Defteri: veri varken boş");
    if (problems.length) report.mismatches.push({ at: where, problems });
    return problems;
  }

  // ---------- İşlemler ----------
  const methodPick = () => R.pick(["cash", "cash", "bank", "card"]);
  const moneyCents = (a, b) => R.int(a, b) * 100 + (R.chance(0.7) ? R.int(0, 99) : 0);
  const pickOpen = list => R.pick(list.filter(x => open(x.date)));
  function mustOk(r, kind) {
    if (r.status !== 200) throw Object.assign(new Error(`${kind}: beklenmeyen ret ${r.status} ${r.text}`), { unexpected: true });
  }
  function expectReject(r, codes, kind) {
    if (r.status === 200) throw Object.assign(new Error(`${kind}: reddedilmesi gerekirken kaydedildi (${[].concat(codes || "stok eksiye").join("/")})`), { unexpected: true });
    const list = [].concat(codes || []);
    if (list.length && !list.some(code => r.code === code || r.text.includes(code))) throw Object.assign(new Error(`${kind}: yanlış ret ${r.status} ${r.text}`), { unexpected: true });
    report.rejectedAsExpected += 1;
    const key = list[0] || String(r.status);
    report.rejections[key] = (report.rejections[key] || 0) + 1;
  }

  // Taksitlendirilmiş borç iadeden (alacaktan) sonra borçtan büyük kalmaz: en yeni karttan başlayarak kırpılır.
  // Dönüş: kart → kesilen tutar (iade faturası bunu saklar; iade iptal edilince kart aynı tutarda geri büyür — programın
  // payment_json.coverCuts kuralı, 2.0.24 G3).
  // 2.5.0 S234 = A: iade / stok iadesi yolunda Borçta Kalsın ile kapatılmış kart da kırpılır; İPTAL yolu (closed: false) kapalı kartı bugünkü gibi atlar (S226 = C).
  // 2.5.7 (S-256-10 = A): kartın ölçüsü gösterilen Kalan'ıdır, tek kartta da; stok iadesinde kesinti iadenin tutarını (limit) aşmaz.
  // before: ölçünün iadeden ÖNCE okunmuş hâli (stok iadesi). Kart küçülünce kesilen borç kart dışı kalır ve kart seçilmeden alınan parayı kendine çeker; ölçü iadeden SONRA okunursa kartın
  // tahsil edilmiş kısmı eksik görünür ve model kartı fazla keser (Uzun Doğrulama 2.5.5, tohum 4 işlem 2304).
  async function trimCovers(accountId, { closed = true, before = null, limit = Infinity, only = () => true } = {}) {
    const cards = [...M.plans.entries()].filter(([, p]) => p.accountId === accountId && only(p) && p.covers && !p.invoiceId && (p.status === "active" || (closed && p.status === "closed")));
    const shown = cards.length ? before || await shownPlans(accountId) : new Map();
    const cuts = coverCuts(cards, closedOf(shown), M.cari.get(accountId), limit);
    for (const [p, cut] of cuts) p.total -= cut;
    return cuts;
  }
  // Modelin küçülttüğü kartları programın sayısıyla karşılaştırır; tutmayan sonuç karardan çıkan şartların hepsini (coverSettled) ve E1'i sağlıyorsa benimsenir, tally'de "ölçülemedi" diye SAYILIR.
  // before (yalnız iade): iadeden önce okunan kartlar; iadenin kaydırdığı parayla küçülen ölçü sonradan okunanla yeniden hesaplanır.
  async function compareCovers(accountId, cards, was, money, tally, { gone = 0, before = null } = {}) {
    const shown = await shownPlans(accountId);
    const rows = cards.map(([id, p]) => ({ id, p, order: p.order, paid: p.paid, was: was.get(p), now: shown.get(id)?.total ?? p.total, shown: shown.get(id)?.paid, items: shown.get(id)?.items, before: before?.get(id)?.paid, model: p.total }));
    if (rows.some(row => row.now < row.was || row.model < row.was)) tally.cut += 1;
    if (rows.every(row => row.now === row.model)) return;
    const balance = M.cari.get(accountId);
    const measuredAfter = () => {
      const again = rows.map(row => [row.id, { total: row.was, paid: row.paid, order: row.order, row }]);
      const cuts = coverCuts(again, closedOf(shown), balance);
      return again.every(([, card]) => card.total - (cuts.get(card) || 0) === card.row.now);
    };
    const settled = (coverGapWithin(rows, money.loose) && coverSettled(rows, balance, money.cash, gone)) || (before && returnMovedMoney(rows) && measuredAfter());
    if (!settled) return;
    tally.adopted += 1;
    for (const row of rows) row.p.total = row.now;
  }
  const openCovers = accountId => [...M.plans.values()].filter(p => p.accountId === accountId && p.covers && !p.invoiceId && p.status === "active").length;
  // İptalden sonraki küçülme (S206 = A: kalanı 0'a inen kart kapanır). Tek kartta karşılaştırma kuruşu kuruşuna; birden çok kartta tutmayan sonuç coverSettled'dan ve E1'den geçerse benimsenir ve SAYILIR
  // (report.coverCancel: kesilen, benimsenen — ders 62). many: iptalden önce birden çok açık kart vardı; kalanı küçülmeyle 0'a inip kapanan aday kart S206 kapanışından ayırt edilemez, o yüzden
  // geriye tek kart kalsa da ölçü çok kartlı olabilir.
  async function settleCovers(accountId, many, gone = 0) {
    const cards = [...M.plans.entries()].filter(([, p]) => p.accountId === accountId && p.covers && !p.invoiceId && p.status === "active");
    const was = new Map(cards.map(([, p]) => [p, p.total]));
    const money = coverMoney(M, accountId);
    await trimCovers(accountId, { closed: false });
    if (many && cards.length) await compareCovers(accountId, cards, was, money, report.coverCancel, { gone });
    for (const [p, total] of was) if (p.total < total && planLeft(p) === 0) p.status = "closed";
  }

  // Stok iadesinden sonraki küçülme. Ölçü iadeden ÖNCE okunur; iade bir borcu kapatınca oradaki para öbür karta kayabilir ve program kaymış hâli ölçer (2.5.7 B26 üçüncü eksik: A kartı 400,
  // B kartı 200, cariye ödeme 600, A'ya tahsilat 1.000, iade 700 → para B'yi de kapatır, B kesilmez; model B'yi 0 sanır. Ters yönü: iade kartın borcunu kapatır, oradaki para karttan çıkar, program
  // daha çok keser). Kaymanın yeri dışarıdan okunamaz → birden çok kartta tutmayan sonuç ölçülemedi diye SAYILIR (report.coverReturn; ders 62). Tek kartta ve kart seçmeden alınmış para yokken birebir.
  async function settleReturn(accountId, before, limit) {
    const cards = [...M.plans.entries()].filter(([, p]) => p.accountId === accountId && p.covers && !p.invoiceId && (p.status === "active" || p.status === "closed"));
    const was = new Map(cards.map(([, p]) => [p, p.total]));
    const money = coverMoney(M, accountId, { closed: true });
    await trimCovers(accountId, { before, limit });
    if (cards.length > 1) await compareCovers(accountId, cards, was, money, report.coverReturn, { before });
  }

  // 2.5.7 (S-256-7 = A, KULLANICI: "Taksitlendirilmiş Borç Yaz azaltılınca kart da küçülür; silinince de aynı yolla"; okunuşu S7: kart yalnız kalan borçtan büyük kaldığı kadar küçülür — 600 + 400 borç,
  // kart 500: 400 silinince 500 kalır · 900 → 600 olunca 600 · 800 + 100'den 800 silinince 100). Tek kartta ve carinin başka kartı yokken sayı modelden, kuruşu kuruşuna. Başka kart varsa "kalan borç"
  // öbür kartların borcu dışında kalandır ve paranın hangi borca gittiğine bağlıdır (dağılımın kendisi cari kâhininde); programın sayısı ancak debtCutSettled'ın BÜTÜN şartlarını sağlıyorsa benimsenir ve
  // SAYILIR (report.coverDebt.adopted, ders 62). gone: borç cariden tümüyle kalktı (silindi, Alacak'a çevrildi) → kalanı 0 olan kart kapanır.
  // Borç kartın içinde mi (kart açılırken var olan borçları alır): borç karttan önce yazılmış VE karttan geç tarihli değilse "evet", ikisi de değilse "hayir" (kart o borç yüzünden küçülmez; tohum 6 işlem 379),
  // yazım sırası ile tarih çelişiyorsa (geriye tarihli borç, ileri tarihli borç) dağılıma bağlıdır: "belki" → programın sayısı yalnız sınırlar içinde benimsenir. madeAt: işlem sırası (ana döngü yazar).
  const holds = (e, p) => {
    const [written, dated] = [(e.madeAt ?? 0) <= (p.madeAt ?? 0), e.date <= p.registeredOn];
    return written && dated ? "evet" : written || dated ? "belki" : "hayir";
  };
  // borcKarti: false → 2.5.7 öncesinin gerçek kodunu süren koşu (altın test): azalan borç kartı değiştirmez.
  const debtCovers = async e => (borcKarti && e.kind === "debt" && [...M.plans.values()].some(p => p.accountId === e.accountId && p.covers && !p.invoiceId && ["active", "closed"].includes(p.status)) ? cardView(e.accountId) : null);
  // Cari kartı: kartların gösterilen sayıları + her kartın defterdeki satırından ÖNCEKİ bakiye (atOpen: kart açılırken var olan borç, alınmış para düşülmüş), o güne kadar yazılmış borçların toplamı (debts)
  // ve alınmış para (money: tahsilat, alınan evrak).
  async function cardView(accountId) {
    const { plans, ledger } = (await api("GET", `/api/workspace/accounts/${accountId}`)).data;
    const view = new Map(plans.map(row => [row.id, { total: centsOf(row.totals.total), paid: centsOf(row.totals.paid), left: centsOf(row.totals.remaining), items: row.itemCount, status: row.status }]));
    let [balance, debts, money] = [0, 0, 0];
    ledger.forEach((line, at) => {
      const row = line.kind === "plan" && view.get(line.planId);
      if (row) Object.assign(row, { at, atOpen: balance, debts, money });
      balance += centsOf(line.debit || 0) - centsOf(line.credit || 0);
      if (line.kind === "debt") debts += centsOf(line.debit || 0);
      if (line.kind === "in" || (line.kind === "credit" && line.origin === "cheque")) money += centsOf(line.credit || 0);
    });
    return Object.assign(view, { ledger });
  }
  async function settleDebt(e, before, decrease, gone) {
    const accountId = e.accountId;
    if (!before || !(decrease > 0)) return null;
    const cards = [...M.plans.entries()].filter(([, p]) => p.accountId === accountId && p.covers && !p.invoiceId && (p.status === "active" || p.status === "closed"));
    const was = new Map(cards.map(([, p]) => [p, p.total]));
    await trimCovers(accountId, { before, limit: decrease, only: p => holds(e, p) === "evet" });
    const shown = await cardView(accountId);
    const { ledger } = shown;
    const rows = cards.map(([id, p]) => ({ p, was: was.get(p), model: p.total, now: shown.get(id)?.total ?? p.total, paid: p.paid, held: holds(e, p) !== "hayir", at: shown.get(id)?.at ?? -1 }));
    // Kart, açılırken var olan borçtan (azalmış hâliyle) büyük kalmaz: tohum 9 işlem 1229'da kart 4.195,03 = 10.09'daki bakiye. Yalnız AÇIK taksit kesilir (S-256-7): önceden kapanmış kısım durur (tohum 6 işlem 2735: 220,58). Silmeden önce de sığmıyorsa (geriye tarihli tahsilat, iade) ölçülmez.
    for (const [id, p] of cards) {
      const [then, now] = [before.get(id), shown.get(id)];
      if (holds(e, p) !== "evet" || then?.atOpen === undefined || now?.atOpen === undefined || was.get(p) > then.atOpen) continue;
      const most = debtCutCeiling({ paid: Math.max(p.paid, then.paid), open: now.atOpen, decrease, debts: now.debts, money: now.money, covered: now.paid });
      if (now.total > most) throw Object.assign(new Error(`borç azalınca kart küçülmedi: kart ${tl(now.total)}, en çok ${tl(most)} olabilirdi (açıldığı gündeki borç ya da kapanmış kısmı; ${id})`), { unexpected: true });
    }
    const exact = rows.every(row => row.now === row.model);
    if (rows.some(row => row.now < row.was || row.model < row.was)) report.coverDebt[cards.length > 1 || !exact ? "cut" : "single"] += 1;
    if (!exact) {
      const oldest = Math.min(...rows.filter(row => row.now < row.was).map(row => row.at));
      const later = ledger.slice(Math.max(0, oldest)).reduce((sum, line) => sum + (line.kind === "debt" || line.kind === "out" ? centsOf(line.debit || 0) : 0), 0);
      const moved = cards.reduce((sum, [id]) => sum + Math.max(0, (shown.get(id)?.paid ?? 0) - (before.get(id)?.paid ?? 0)), 0);
      if (debtCutSettled(rows, { decrease, moved, balance: M.cari.get(accountId), left: [...shown.values()].reduce((sum, row) => sum + row.left, 0), later })) {
        report.coverDebt.adopted += 1;
        for (const row of rows) row.p.total = row.now;
      }
    }
    // Kesinti gerekirken hiç yapılmaması modelin tek kartlık ölçüsünden kaçar (2.5.6'nın davranışı): silmeden önce bakiyeye sığan kartlar sonra sığmıyorsa borcu taşıyan kartın kesilecek payı kalmamış olmalı.
    const total = list => [...list].reduce((sum, row) => sum + row.left, 0);
    const over = total(shown.values()) - Math.max(0, M.cari.get(accountId));
    const spare = cards.reduce((sum, [id, p]) => sum + (holds(e, p) === "evet" ? Math.min(shown.get(id)?.left ?? 0, Math.max(0, p.total - Math.max(0, p.paid))) : 0), 0);
    const spent = rows.reduce((sum, row) => sum + row.was - row.now, 0);
    if (over > 0 && spare > 0 && spent < decrease && total(before.values()) <= M.cari.get(accountId) + decrease) throw Object.assign(new Error(`borç azalınca kart küçülmedi: kartların Kalan'ı bakiyeyi ${tl(over)} aşıyor (${accountId})`), { unexpected: true });
    const cuts = new Map();
    for (const [id, p] of cards) {
      // Kapanış programın "closed" demesinden değil, şartından: borç kalktı, kartın kendi hesabında kalan 0 (toplam − kendi tahsilatı; fatura iptalindeki ölçünün aynısı, settleCovers) ve kart o borçtan sonra açılmış. Borcu taşımayan kart kapanmaz; taşıyıp taşımadığı dağılıma bağlıysa program okunur.
      const zero = gone && p.status === "active" && planLeft(p) === 0 && holds(e, p) !== "hayir";
      const closed = zero && (p.total < was.get(p) || shown.get(id)?.status === "closed");
      if (closed) p.status = "closed";
      if (p.total < was.get(p) || closed) cuts.set(p, { cut: was.get(p) - p.total, closed });
    }
    return cuts;
  }
  // Silinen Borç Yaz Silinenler'den dönünce silmenin kestiği pay karta döner, silmenin kapattığı kart yeniden açılır (hiç silinmemiş gibi); arada borç başka karta alınmışsa kartların Kalan'ı carinin
  // borcunu aşmasın diye fazlası bu karttan düşer. Tam dönmeyen kart ancak bu nedenle eksik kalabilir: dönen pay 0 ile kesilen arasındadır ve kartların Kalan'ı bakiyeyi doldurmuştur (yoksa uyuşmazlıktır).
  async function regrowDebt(accountId, cuts) {
    const shown = await shownPlans(accountId);
    const full = [...shown.values()].reduce((sum, row) => sum + row.left, 0) >= Math.max(0, M.cari.get(accountId) || 0);
    for (const [p, { cut, closed }] of cuts || []) {
      const id = [...M.plans.entries()].find(([, plan]) => plan === p)?.[0];
      if (!id || !["active", "closed"].includes(p.status)) continue;
      if (closed && p.status === "closed") p.status = "active";
      const now = shown.get(id)?.total;
      report.coverDebt.restored += 1;
      if (full && now >= p.total && now < p.total + cut) { p.total = now; report.coverDebt.partial += 1; } else p.total += cut;
    }
  }

  // ---------- Fatura (v2.0.15): bağımsız model ----------
  // Her fatura modelde: tür, cari, tarih, kalemler (kuruş), TL ödenecek, cariye/Kasa'ya/stoğa/çeke/taksite etkileri.
  // İptalde bu etkiler birebir geri alınır; iade faturası asıl faturanın kalan miktarından kesilir.
  const WITHHOLD = { 612: [9, 10], 624: [2, 10], 616: [5, 10], 603: [7, 10] };
  const EXPENSE_GL = { rent: "770", utilities: "770", marketing: "760", asset: "255", other: "770", freight: "760" };
  const INFLOW = new Set(["sale", "smm", "purchase_return"]);
  const PARTY_SIGN = { sale: 1, smm: 1, purchase_return: 1, purchase: -1, sale_return: -1 };
  const counters = { purchase: 0, serial: 0, ret: 0 };
  // Sıra-tarih kuralı (kronoloji) seri + YIL içindedir: numara her yıl 1'den başlar ve program son belgeyi aynı serinin aynı yılında arar
  // (önceden yazılı kural docs/FATURA-QA-RAPORU.md N5 "Geçen yıl: kesilir (ayrı yıl serisi) — kronoloji yıl içinde"; program lastIssued
  // `WHERE series = ? AND year = ?`, yıl = belge tarihinin yılı). 2.4.8 MZ: anahtar önceden yalnız seriydi — zaman çizelgesi 1 Ocak'ı kesince
  // motor geçen yıl tarihli belgeye yanlış "chronology" bekliyordu (ürün doğru; test/mutabakat-yil-donumu.test.mjs).
  const lastSeries = new Map(); // "seri|yıl" → o yılın serisindeki en geç belge tarihi
  const seriesKey = (series, day) => `${series}|${day.slice(0, 4)}`;
  const lastOf = (series, day) => lastSeries.get(seriesKey(series, day)) || "";
  const latestOf = series => [...lastSeries].filter(([key]) => key.split("|")[0] === series).reduce((max, [, date]) => (date > max ? date : max), "");
  const seriesOf = (kind, numbered) => (kind === "smm" ? "smm" : kind === "sale_return" ? (numbered ? "" : "internal") : kind === "purchase" ? "" : "paper");
  const issuedInvoices = (filter = () => true) => [...M.invoices.values()].filter(x => x.status === "issued" && filter(x));
  const linePayload = l => ({ itemId: l.itemId || "", name: l.name, qty: l.qty / 1000, unitPrice: l.price4 / 10000, discountRate: l.disc, vatRate: l.vat, withholdingCode: l.whCode || "", expenseCode: l.expenseCode || "" });
  const rateText = rate6 => rate6 / 1e6;
  function saleLines(n, { services = true } = {}) {
    const used = new Set();
    const out = [];
    for (let k = 0; k < n; k++) {
      if (services && R.chance(0.3)) {
        const vat = R.pick([0, 1, 10, 20, 20, 20]);
        const whCode = vat && R.chance(0.3) ? R.pick(Object.keys(WITHHOLD)) : "";
        out.push({ name: `Hizmet ${R.int(1, 40)}`, qty: R.pick([1000, 1000, 2000, 1500, 250]), price4: R.int(50_0000, 4000_0000), disc: R.pick([0, 0, 0, 5, 12]), vat, whCode, wh: whCode ? WITHHOLD[whCode] : null, account: "600", goods: false });
        continue;
      }
      const it = R.pick(items.filter(x => !used.has(x.id)));
      if (!it) break;
      used.add(it.id);
      out.push({ itemId: it.id, name: "", qty: it.kg ? R.int(100, 8000) : R.int(1, 6) * 1000, price4: it.sale4 + R.int(0, 999), disc: R.pick([0, 0, 0, 3, 10]), vat: R.pick([1, 10, 20, 20]), whCode: "", wh: null, account: "600", goods: true });
    }
    return out;
  }
  function purchaseLines(n) {
    const used = new Set();
    const out = [];
    for (let k = 0; k < n; k++) {
      if (R.chance(0.3)) {
        const expenseCode = R.pick(Object.keys(EXPENSE_GL));
        out.push({ name: `Gider ${expenseCode}`, expenseCode, qty: 1000, price4: R.int(20_0000, 9000_0000), disc: 0, vat: R.pick([0, 10, 20, 20]), whCode: "", wh: null, account: EXPENSE_GL[expenseCode], goods: false });
        continue;
      }
      const it = R.pick(items.filter(x => !used.has(x.id)));
      if (!it) break;
      used.add(it.id);
      out.push({ itemId: it.id, name: "", qty: it.kg ? R.int(500, 60000) : R.int(1, 40) * 1000, price4: Math.max(1, it.cost4 + R.int(-300, 300)), disc: R.pick([0, 0, 5]), vat: R.pick([1, 10, 20, 20]), whCode: "", wh: null, account: "153", goods: true });
    }
    return out;
  }
  const docOpts = () => ({ incl: R.chance(0.3), disc: R.chance(0.2) ? R.pick([2, 5, 10]) : 0, stop: 0, rate6: R.chance(0.12) ? R.pick([34_251_200, 36_100_000, 1_250_000]) : 1_000_000 });
  const currencyOf = rate6 => (rate6 === 1_000_000 ? "TRY" : rate6 === 34_251_200 ? "USD" : rate6 === 36_100_000 ? "EUR" : "GBP");
  // Ödeme planı (TL kuruş): peşin (Kasa), çek/senet, ciro, kalan (açık / taksit / iade mahsubu).
  function paymentFor(kind, P, day, accountId) {
    const pay = { cash: [], cheques: [], endorse: [], rest: "open", installments: null, dueDate: "" };
    let left = P;
    const take = max => Math.max(0, Math.min(left, max));
    const mode = R.pick(kind === "sale" || kind === "smm" ? ["cash", "open", "inst", "mix", "mix", "cheque"] : kind === "purchase" ? ["cash", "open", "mix", "cheque", "endorse"] : ["cash", "open", "mix"]);
    if (mode === "cash" || mode === "mix") {
      const methods = [...METHOD_ORDER].sort(() => R.next() - 0.5).slice(0, R.int(1, 2));
      for (const method of methods) {
        const amount = mode === "cash" && method === methods.at(-1) ? left : take(R.int(1, Math.max(1, Math.floor(left / 2))));
        // 2.1.0: havale peşini %60 bir banka hesabına bağlı (fatura peşini; satış/alış/iade).
        // K2: alış tarafında (alış faturası, alıştan iade) kart yolu kurumsal kart → %60 karta bağlı.
        if (amount > 0) { pay.cash.push({ amount, method, bankId: bindBank(method, kind === "purchase" || kind === "purchase_return")?.id || "" }); left -= amount; }
      }
    }
    if ((mode === "cheque" || (mode === "mix" && R.chance(0.6))) && ["sale", "smm", "purchase"].includes(kind) && left > 0) {
      const n = R.int(1, 2);
      for (let k = 0; k < n && left > 0; k++) {
        const amount = mode === "cheque" && k === n - 1 ? left : take(R.int(1, Math.max(1, Math.floor(left / 2))));
        if (amount <= 0) continue;
        counters.serial += 1;
        pay.cheques.push({ instrument: R.chance(0.7) ? "cheque" : "note", amount, dueDate: addDays(day, R.int(0, 90)), serialNo: `S${seed}-${counters.serial}`, bank: R.pick(["Ziraat", "Garanti", "İş Bankası"]) });
        left -= amount;
      }
    }
    if ((mode === "endorse" || (mode === "mix" && kind === "purchase")) && kind === "purchase") {
      // Bankada tahsildeki evrak ciro edilmez (seçicide yok; plan §3.14).
      for (const c of [...M.cheques.values()].filter(c => c.direction === "in" && c.status === "portfolio" && !c.deposit && c.accountId !== accountId && c.date <= day)) {
        if (c.amount <= left && R.chance(0.6)) { pay.endorse.push(c.id); left -= c.amount; }
        if (pay.endorse.length >= 2) break;
      }
    }
    if (left > 0) {
      if ((kind === "sale" || kind === "smm") && (mode === "inst" || (mode === "mix" && R.chance(0.5)))) pay.installments = { count: R.int(1, 6), firstDue: addDays(day, R.int(0, 40)) };
      else if (R.chance(0.5)) pay.dueDate = addDays(day, R.int(0, 60));
    }
    pay.rest = pay.installments ? "installments" : "open";
    pay.left = left;
    return pay;
  }
  const paymentPayload = pay => ({
    cash: pay.cash.map(c => ({ amount: c.amount / 100, method: c.method, ...(c.bankId ? { bankAccountId: c.bankId } : {}) })),
    cheques: pay.cheques.map(c => ({ instrument: c.instrument, amount: c.amount / 100, dueDate: c.dueDate, serialNo: c.serialNo, bank: c.bank })),
    endorse: pay.endorse,
    rest: pay.rest,
    ...(pay.installments ? { installments: pay.installments } : {}),
    ...(pay.dueDate ? { dueDate: pay.dueDate } : {}),
  });
  // Fatura kesmenin beklenen retleri (programın işlem sırasıyla): dönem kilidi, kronoloji, mükerrer no, stok eksiye
  // (kalem sırası), Kasa eksiye (çıkışlar). null: kabul edilmeli.
  function invoiceRejection({ kind, day, lines, pay, force, cashForce, number, accountId, series, bankBlocked = false }) {
    if (!open(day)) return ["period-locked"];
    if (series && lastOf(series, day) > day) return ["chronology"];
    if (number && issuedInvoices(x => x.kind === kind && x.accountId === accountId && x.number === number).length) return ["invoice-duplicate"];
    if (["sale", "purchase_return"].includes(kind) && !force) {
      const need = new Map();
      for (const l of lines.filter(l => l.goods)) {
        need.set(l.itemId, (need.get(l.itemId) || 0) + l.qty);
        if (M.stok.get(l.itemId) - need.get(l.itemId) < 0) return ["stock-negative"];
      }
    }
    if (!INFLOW.has(kind)) {
      const codes = new Set();
      for (const c of pay.cash) if (blocks(c.amount, day, c.method)) { if (policy[c.method] === "block") codes.add("cash-blocked"); else if (!cashForce) codes.add("cash-negative"); }
      // 2.1.0: hesaba bağlı peşin ödeme / iade geri ödemesi hesabı eksiye düşürüyorsa (K7) — Kasa sorusuyla birlikteyse ikisinden biri.
      if (bankBlocked) codes.add("cash-negative");
      if (codes.size) return [...codes];
    }
    return null;
  }
  // Kesilen faturanın etkilerini modele yazar (program yanıtındaki kalem, çek ve kart kimlikleriyle).
  async function applyInvoice({ kind, day, accountId, lines, calc, pay, data, opts, number, series, originalId = "" }) {
    const inv = { id: data.id, kind, accountId, date: day, number: data.number || number || "", series, tryNet: calc.tryNet, tryVat: calc.tryVat, tryWithheld: calc.tryWithheld, tryPayable: calc.tryPayable, status: "issued", lines: [], opts, cariFx: [], cashRows: [], moves: [], chequesCreated: [], endorsed: [], planId: "", rest: pay.left, originalId, returned: new Map() };
    // 2.5.2 KİLİT TUR 4b-4 — MODEL KURALI (yalnız karar metinlerinden; programın kodundan formül / koşul kopyalanmadı — ders 5, 40):
    //   S-KS35-2 = A (KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA"): "kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını da küçültmez; iade L
    //     itibarıyla açık kısmı en eski taksitten kapatır — ÖRNEK kart 900, taksit 3 300 açık vade 01.04, bakiye 300".
    //   S-K4B3-2 = B (KULLANICI 05.12.2026 07:14 UTC, AYNEN: "önerini uygula"): "'kilitten sonraki iade kilitli faturanın kartını küçültmez' kuralı YALNIZ iade kilit VARKEN yazıldıysa uygulanır;
    //     kilitsizken yazılan iade (sonradan kilit konsa da) eskisi gibi kartı küçültür".
    // Ölçü yazım ANINDA: o anki dönem kilidi dolu ve asıl fatura ≤ kilit (iadenin kendisi kilitten sonra — kilitli güne iade zaten 409 period-locked). Motor kilidi yalnız İLERİ alır, koşu
    // ortasında kaldırmaz (koşu sonundaki temizlik hariç) → işaret koşu boyunca değişmez. Kural yalnız faturanın KENDİ kartının hedefinde (ownTarget); kapsayan kart modeli (slack) AYNEN.
    if (kind === "sale_return" && originalId) inv.lockKept = Boolean(lock && (M.invoices.get(originalId)?.date || "") <= lock);
    const fx = (acc, cents) => { if (!cents) return; cariAdd(acc, cents); inv.cariFx.push([acc, cents]); };
    fx(accountId, PARTY_SIGN[kind] * calc.tryPayable);
    const into = INFLOW.has(kind);
    for (const c of pay.cash) {
      fx(accountId, into ? -c.amount : c.amount);
      M.kasa[c.method] += into ? c.amount : -c.amount;
      const row = { invoiceId: inv.id, kind: into ? "in" : "out", amount: c.amount, method: c.method, date: day, bankId: c.bankId || "" };
      M.invCash.push(row);
      inv.cashRows.push(row);
    }
    const serverCheques = data.cheques || [];
    for (const c of pay.cheques) {
      const sc = serverCheques.find(x => x.serialNo === c.serialNo && !x.endorsed);
      if (!sc) throw Object.assign(new Error(`fatura ${inv.number}: ${c.serialNo} çeki faturada görünmüyor (zincir koptu)`), { unexpected: true });
      const direction = kind === "purchase" ? "out" : "in";
      M.cheques.set(sc.id, { id: sc.id, direction, status: direction === "in" ? "portfolio" : "pending", amount: c.amount, accountId, date: day, invoiceId: inv.id, serialNo: c.serialNo, bank: c.bank, instrument: c.instrument, events: 1 });
      fx(accountId, direction === "in" ? -c.amount : c.amount);
      inv.chequesCreated.push(sc.id);
    }
    for (const id of pay.endorse) {
      const c = M.cheques.get(id);
      c.status = "endorsed";
      c.events += 1;
      c.endorseTo = accountId;
      fx(accountId, c.amount);
      inv.endorsed.push(id);
    }
    (data.lines || []).forEach((sl, index) => {
      const l = lines[index];
      const cl = calc.lines[index];
      inv.lines.push({ ...l, lineId: sl.id, tryNet: cl.tryNet });
      if (l.goods && l.itemId && (kind !== "smm")) {
        const dir = kind === "sale" || kind === "purchase_return" ? "out" : "in";
        M.stok.set(l.itemId, M.stok.get(l.itemId) + (dir === "in" ? l.qty : -l.qty));
        const move = { id: sl.moveId, itemId: l.itemId, kind: dir, qty: l.qty, price4: l.price4, pay: "none", method: "cash", accountId: "", amount: 0, stored: cl.tryNet, date: day, invoiceId: inv.id };
        M.moves.push(move);
        inv.moves.push(move);
        if (!sl.moveId) throw Object.assign(new Error(`fatura ${inv.number}: stoklu kalemin stok hareketi yok (zincir koptu)`), { unexpected: true });
      }
    });
    if (pay.installments) {
      if (!data.plan?.id) throw Object.assign(new Error(`fatura ${inv.number}: taksitli satışın taksit kartı açılmadı (zincir koptu)`), { unexpected: true });
      inv.planId = data.plan.id;
      M.plans.set(data.plan.id, { accountId, total: pay.left, paid: 0, covers: true, status: "active", order: ++planSeq, registeredOn: day, invoiceId: inv.id });
    }
    if (kind === "sale_return") {
      // v2.0.24: iade önce asıl faturanın kendi kartını küçültür (kartın kalanı = faturanın açığı); sonra genel kırpma.
      const own = originalId && M.invoices.get(originalId)?.planId ? M.plans.get(M.invoices.get(originalId).planId) : null;
      // İade modele aşağıda (M.invoices.set) yazılır; kendi kartı o zaman eşitlenir.
      for (const pl of M.plans.values()) if (pl !== own && pl.accountId === accountId && pl.covers && !pl.invoiceId && (pl.status === "active" || pl.status === "closed")) {
        pl.slack = (pl.slack || 0) + calc.tryPayable;
        pl.slackBy = inv;
      }
      inv.coverCuts = await trimCovers(accountId);
      // Model kapsamı (FIFO) tutmaz: genel kırpmayı en yeni karttan yapar; program önce iadenin asıl faturasını kapsayan kartı küçültür.
      // Modelin kestiği kartı program kesmemiş olabilir → o kartta program değeri model + bu kesinti kadar yukarıda olabilir (over).
      for (const [pl, cut] of inv.coverCuts) pl.over = (pl.over || 0) + cut;
    }
    if (series && day > lastOf(series, day)) lastSeries.set(seriesKey(series, day), day);
    // 2.5.0 UD (S206): faturadan SONRA açılan Mevcut Borç kartları onu içine almış olabilir (kart yalnız kendisinden önce doğmuş borcu tüketir) — iptalde aday.
    inv.planSeqAt = planSeq;
    M.invoices.set(inv.id, inv);
    if (kind === "sale_return" && originalId) syncOwn(M.plans.get(M.invoices.get(originalId)?.planId));
    return inv;
  }
  // Kesme isteği + beklenti + modele yazma. Dönüş: kesilen faturanın modeli ya da null (beklenen ret).
  async function issueInvoice({ kind, day, accountId, lines, opts, pay, force = R.chance(0.5), cashForce = R.chance(0.5), number = "", originalId = "", stop = 0, label, extra = {} }) {
    const calc = modelInvoice(lines, { ...opts, stop });
    const series = seriesOf(kind, Boolean(number));
    // K7: alış peşini ve iade geri ödemesi (bankadan çıkış) bağlı hesabı eksiye düşürecekse; %60 "Yine de Kaydet".
    const kk = k7(INFLOW.has(kind) ? [] : pay.cash.filter(c => c.bankId).map(c => ({ bankId: c.bankId, cents: -c.amount, date: day })), day);
    const body = { kind, accountId, issueDate: day, issueTime: `${String(R.int(8, 19)).padStart(2, "0")}:${String(R.int(0, 59)).padStart(2, "0")}`, currency: currencyOf(opts.rate6), rate: rateText(opts.rate6), pricesIncludeVat: opts.incl, discountRate: opts.disc, stoppageRate: stop, number, originalId, note: `Motor ${label}`, lines: lines.map(l => (l.originLineId ? { originLineId: l.originLineId, qty: l.qty / 1000 } : linePayload(l))), payment: paymentPayload(pay), force, cashForce, ...(kk.negativeOk ? { negativeOk: true } : {}), ...extra };
    const r = await api("POST", "/api/workspace/invoices", body);
    // Hakem K5 (plan §3.9, §7): gövdede negativeOk yokken "Yine de Kaydet" (cashForce) banka/kart eksisinin de onayıdır.
    const want = invoiceRejection({ kind, day, lines, pay, force, cashForce, number, accountId, series, bankBlocked: kk.negative && !(kk.negativeOk || cashForce) });
    if (want) return expectReject(r, want, label), null;
    mustOk(r, label);
    if (centsOf(r.data.tryPayable) !== calc.tryPayable) throw Object.assign(new Error(`${label} ${r.data.number}: program ödenecek ${r.data.tryPayable} · model ${tl(calc.tryPayable)} (KDV ${tl(calc.tryVat)}, tevkifat ${tl(calc.tryWithheld)})`), { unexpected: true });
    return applyInvoice({ kind, day, accountId, lines, calc, pay, data: r.data, opts, number, series, originalId });
  }
  // İptal: beklenen ret sırası programdaki gibi (kilit, iade, kart tahsilatı, çek hareketi, Kasa eksiye, stok eksiye).
  function cancelRejection(inv, { force, cashForce, bankBlocked = false }) {
    if (inv.status === "cancelled") return ["invoice-cancelled"];
    if (!open(inv.date)) return ["period-locked"];
    if (issuedInvoices(x => x.originalId === inv.id).length) return ["invoice-has-returns"];
    // 2.5.0 Ç7b tur 3 — S15 = A: kendi kartında tahsilatı olan faturanın İptal Et'i KABUL (kart kapanır, tahsilat avans); yalnız Kartı Kapat'la önceden kapatılmış tahsilatlı kart 409.
    if (inv.planId && M.plans.get(inv.planId)?.status === "closed" && M.planEntries.some(e => e.planId === inv.planId)) return ["plan-has-payments"];
    for (const id of inv.endorsed) if (M.cheques.get(id).status !== "endorsed") return ["cheque-moved"];
    // Bankaya Tahsile Ver (plan §3.14): faturanın evrakı bankada tahsildeyse iptal 409 cheque-deposited (evrak sırası programınki; ikisi
    // birlikteyse ikisinden biri).
    const deposited = inv.chequesCreated.some(id => M.cheques.get(id).deposit && M.cheques.get(id).status === "portfolio");
    const moved = inv.chequesCreated.some(id => M.cheques.get(id).events > 1);
    if (deposited || moved) return [...(deposited ? ["cheque-deposited"] : []), ...(moved ? ["cheque-moved"] : [])];
    const codes = new Set();
    for (const row of inv.cashRows.filter(x => x.kind === "in")) if (blocks(row.amount, row.date, row.method)) { if (policy[row.method] === "block") codes.add("cash-blocked"); else if (!cashForce) codes.add("cash-negative"); }
    if (codes.size) return bankBlocked ? [...codes, "cash-negative"] : [...codes];
    if (!force) {
      for (const m of inv.moves.filter(x => x.kind === "in")) {
        const after = M.stok.get(m.itemId) - inv.moves.filter(x => x.itemId === m.itemId).reduce((s, x) => s + (x.kind === "in" ? x.qty : -x.qty), 0);
        // K7 (yazımdan sonra) ile stok eksiye düşmesi birlikteyse programın sırası belirler: ikisinden biri.
        if (after < 0) return bankBlocked ? ["stock-negative", "cash-negative"] : ["stock-negative"];
      }
    }
    // 2.1.0: hesaba bağlı peşin tahsilatın iptali hesaptan para çıkarır (K7; ekranda "Yine de İptal Et").
    if (bankBlocked) return ["cash-negative"];
    return null;
  }
  async function applyCancel(inv, answer = null) {
    for (const [acc, cents] of inv.cariFx) cariAdd(acc, -cents);
    for (const row of inv.cashRows) { M.kasa[row.method] -= row.kind === "in" ? row.amount : -row.amount; M.invCash.splice(M.invCash.indexOf(row), 1); }
    for (const m of inv.moves) { M.stok.set(m.itemId, M.stok.get(m.itemId) - (m.kind === "in" ? m.qty : -m.qty)); M.moves.splice(M.moves.indexOf(m), 1); }
    for (const id of inv.chequesCreated) M.cheques.delete(id);
    for (const id of inv.endorsed) { const c = M.cheques.get(id); c.status = "portfolio"; c.events -= 1; c.endorseTo = ""; }
    // 2.5.0 Ç7b tur 3 — S15 = A: tahsilatlı kendi kart faturadan ayrılır, tutarı 0'a iner (tahsilatları avans) ve kapanır; tahsilatsız kart kalkar (EK-2B 35).
    if (inv.planId) {
      const own = M.plans.get(inv.planId);
      if (own && M.planEntries.some(e => e.planId === inv.planId)) {
        own.total = 0;
        own.status = "closed";
        own.invoiceId = "";
      } else M.plans.delete(inv.planId);
    }
    // 2.5.0 Ç7b tur 3 — S206 = A / S211 = A (+ karar (4)): carinin borcundan büyük kalan Mevcut Borç kartları küçülür (trimCovers); kalanı 0'a inen kapanır.
    // 2.5.0 UD düzeltmesi (mutabakat tohum 8 işlem 3332, uzun tohum 11 işlem 6089 — "durum closed · model active"): S206 = A'nın İLK yarısı ("faturayı İÇİNE ALMIŞ Mevcut Borç
    // kartı KAPANIR; kart tutarı = net tahsilat; bakiye değişmez") modelde yoktu. Model kartın hangi borcu tükettiğini (S110 / S120 kapsam seçimi) kurmaz; faturadan SONRA açılan
    // açık Mevcut Borç kartları ADAY olarak bekletilir, bir sonraki doğrulamada programın kapattığı aday (durum kapalı, tutar = kendi tahsilatı = modelin tahsilatı) benimsenir,
    // ardından kırpma (ikinci yarı — trimCovers) yapılır (programın sırası: önce kapanış, sonra kırpma). Aday olmayan kartta kapanış yine uyuşmazlıktır.
    if (inv.kind === "sale" || inv.kind === "smm") {
      const candidates = [...M.plans.entries()].filter(([, p]) => p.accountId === inv.accountId && p.covers && !p.invoiceId && p.status === "active" && p.order > (inv.planSeqAt ?? Infinity));
      const many = openCovers(inv.accountId) > 1;
      if (candidates.length) M.pendingS206.push({ accountId: inv.accountId, cards: candidates, many });
      else await settleCovers(inv.accountId, many);
    }
    // İade iptali: iadenin küçülttüğü Mevcut Borç kartları aynı tutarda geri büyür (silinmiş kart değişmez; 2.5.0 S234 = A: Borçta Kalsın ile kapatılmış kart da büyür —
    // motorun kapalı kartları güncel kodla kapatılır; iptalle kapanmış kartın kalanı 0, kesimi de yok).
    // Not (2.1.0 dilim 4): model bunu önceden yapmıyordu; banka işlemleri rastgele sırayı değiştirince tohum 2'de ortaya çıktı.
    if (inv.kind === "sale_return" && inv.coverCuts) {
      const live = new Set(M.plans.values());
      for (const [pl, cut] of inv.coverCuts) if (live.has(pl)) pl.total += cut;
    }
    if (inv.kind === "sale_return" && inv.originalId) {
      const orig = M.invoices.get(inv.originalId);
      for (const l of inv.lines) orig.returned.set(l.originLineId, (orig.returned.get(l.originLineId) || 0) - l.qty);
    }
    inv.status = "cancelled";
    // Ters kaydın günü: bugün; geçen yılın belgesinde o yılın 31 Aralık'ı (S-255-1 = A). 2.5.4 ve öncesinin kodu (motor onları da sürer) ters kayıt yazmaz: iki yerde de yok.
    if (answer && "cancelEntryNotice" in answer) inv.cancelDate = [T > inv.date ? T : inv.date, `${inv.date.slice(0, 4)}-12-31`].sort()[0];
    if (inv.kind === "sale_return" && inv.originalId) syncOwn(M.plans.get(M.invoices.get(inv.originalId)?.planId));
  }
  // İade kalemleri: asıl faturanın iade edilebilir kalanından.
  function returnLines(orig, { exceed = false } = {}) {
    const out = [];
    for (const l of orig.lines.filter(l => l.goods || orig.kind === "sale")) {
      const left = l.qty - (orig.returned.get(l.lineId) || 0);
      if (left <= 0 || (!exceed && R.chance(0.35) && out.length)) continue;
      const qty = exceed ? left + 1000 : Math.max(1, Math.min(left, l.qty >= 2000 ? R.int(1, Math.floor(left / 1000) || 1) * 1000 : left));
      out.push({ ...l, originLineId: l.lineId, qty: Math.min(qty, exceed ? qty : left), account: orig.kind === "sale" ? "610" : l.account });
      if (exceed) break;
    }
    return out;
  }
  // ---------- v2.1.0 Banka Fişi: tam tanımlı gövde (sunucunun form ön değerlerine dayanmaz) + bağımsız banka etkisi ----------
  // Banka etkisi kuruş, giriş artı: masrafta BSMV Hariç ise tutar + yarım-yukarı BSMV, Dahil ise tutar; faiz gelirinde brüt − stopaj
  // (oranla yarım-yukarı ya da elle tutar); faiz giderinde tutar + BSMV/KKDF; diğer gelir/giderde tutar.
  let feeKeys = ["diger"];
  let incomeGl = ["649"];
  let expenseGl = ["659"];
  const BANK_TYPES = ["fee", "fee", "interest_in", "interest_out", "other_in", "other_out"];
  function voucherBody(type, b, amount, date) {
    const body = { type, accountId: b.id, date, amount: tl(amount), description: `Banka ${type} T${seed}` };
    let cents;
    if (type === "fee") {
      body.tax = R.pick(["bsmv_incl", "bsmv_incl", "bsmv_excl", "none"]);
      body.feeType = R.pick(feeKeys);
      if (body.tax !== "none") body.taxRate = R.pick(["5", "5", "10"]);
      const ppm = body.tax === "none" ? 0 : Number(body.taxRate) * 10_000;
      cents = -(body.tax === "bsmv_excl" ? amount + halfAway(amount * ppm, 1_000_000) : amount);
    } else if (type === "interest_in") {
      if (R.chance(0.25)) {
        const stoppage = R.int(0, amount - 1);
        body.stoppageAmount = tl(stoppage);
        cents = amount - stoppage;
      } else {
        body.stoppageRate = R.pick(["15", "15", "17,5", "0"]);
        cents = amount - halfAway(amount * Math.round(Number(body.stoppageRate.replace(",", ".")) * 10_000), 1_000_000);
      }
    } else if (type === "interest_out") {
      const tax = R.chance(0.4) ? R.int(1, Math.max(1, Math.floor(amount / 10))) : 0;
      body.taxAmount = tl(tax);
      cents = -(amount + tax);
    } else {
      body.gl = R.pick(type === "other_in" ? incomeGl : expenseGl);
      cents = type === "other_in" ? amount : -amount;
    }
    return { body, cents };
  }
  /** İşlem Kartı'ndaki banka satırlarının net etkisi (borç +, alacak −). */
  const bankSigned = card => (card?.lines || []).filter(line => line.role === "bank").reduce((t, line) => t + (line.side === "D" ? 1 : -1) * Number(line.tryMinor), 0);
  function bankAdd(row) {
    M.kasa.bank += row.cents;
    M.bankLines.push(row);
  }
  /**
   * K7 (GG2): Banka Fişi'nde eksi bakiye — hesap bazında, yazımdan sonraki son durum. Motorun hesapları "Bakiye Doğrulandı" açılır (politika
   * varsayılan Uyar, limit yok): işlem hesabı azaltıyor ve min(işlem günündeki, bütün hareketlerle) bakiye eksiye düşüyorsa 409 cash-negative;
   * "Yine de Kaydet" (negativeOk) geçer. changes: [{ bankId, cents, date }] (bu işlemin yazacağı banka satırları); date: yeni fişin tarihi.
   */
  // 2.1.0 Aşama 7–8: modül formundan hesaba bağlanan havale satırları (cari tahsilat/ödeme, taksit tahsilatı, çek tahsili; bankId) da hesabın
  // bakiyesidir. Bağsız (bankId '') havale yalnız 102'nin toplamında (Hesabı Atanmamış).
  const signedOf = e => (e.kind === "in" ? e.amount : -e.amount);
  // 2.1.0 (plan testleri — eksiklerin tamamlanması): fatura peşini (satış/alış/iade), stok peşini (satış, alım, müşteri iadesi), kayıt tahsilatı ve
  // verilen çek ödemesi de hesaba bağlanır (önceden bu dört yol yalnız hesapsız yazılıyordu).
  const boundRows = () => [
    ...M.entries.filter(e => e.bankId && (e.kind === "in" || e.kind === "out")),
    ...M.planEntries.filter(e => e.bankId),
    ...M.chqCash.filter(e => e.bankId),
    ...M.invCash.filter(e => e.bankId),
    ...M.payments.filter(e => e.bankId).map(e => ({ ...e, kind: "in" })),
    ...M.moves.filter(m => m.bankId && m.pay === "cash" && m.amount > 0).map(m => ({ bankId: m.bankId, date: m.date, kind: m.kind === "out" ? "in" : "out", amount: m.amount })),
  ].map(e => ({ bankId: e.bankId, date: e.date, cents: signedOf(e) }));
  const bankNet = (bankId, until = "") => [...M.bankLines, ...boundRows()].filter(x => x.bankId === bankId && (!until || x.date <= until)).reduce((t, x) => t + x.cents, 0);
  /** K2: kurumsal kartlara bağlı satırların toplamı (309; ödeme −, iade +). */
  const ccardNet = (until = "") => cards.reduce((t, c) => t + bankNet(c.id, until), 0);
  // 2.5.0 Ç7a tur 2b — BEKLENTİ BİLEREK DEĞİŞTİ (KG-6 = A, kullanıcı 05.11 17:16 (5): POS komisyonu satış (çekim) günü, valörde net): Ana Defter'in 108'i = bankaya geçmemiş NET
  // alacak — bekleyen (gün fişi yazılmamış) satış kalemlerinin komisyonu satış gününde 653'e alındığı için 108'den düşer. Motorun POS'u BSMV Dahil, İade Edilmez (iade kaleminde
  // komisyon iadesi yok). Kasa / Banka özetinin "card" yolu (kasaOf) DEĞİŞMEZ — o alt defterin kendi bakiyesi (brüt).
  const posPendingFee = () => M.posSales.reduce((t, sale) => t + sale.items.filter(item => !item.settled).reduce((u, item) => u + item.commission, 0), 0);
  /**
   * Modül havalesine hesap seçimi (%60; kalan eski sürüm gibi hesapsız — bankPickLegacy). K2: corporate (kart yolu kurumsal kartla ödeme ya da
   * kurumsal karta iade: cari ödeme, alış tarafı fatura peşini, stok alımı) ise kart yolu da %60 kurumsal karta bağlanır; satış/tahsilat tarafında
   * kart POS'tur (2.2.0), bağlanmaz. Kart yokken (bank=false) rastgele sayı tüketilmez (altın test sırası değişmez).
   */
  const bindBank = (method, corporate = false) => (method === "bank" && banks.length && R.chance(0.6) ? R.pick(banks) : method === "card" && corporate && cards.length && R.chance(0.6) ? R.pick(cards) : null);
  /** K7 limiti: kurumsal kartta kart limiti (102 hesaplarında KMH yok). */
  const limitOf = bankId => cards.find(c => c.id === bankId)?.limit || 0;
  /** İstek gövdesine hesap alanı (bağlıysa) ve K7 onayı. */
  const boundBody = (b, negativeOk = false) => (b ? { bankAccountId: b.id || b, similarOk: true, ...(negativeOk ? { negativeOk: true } : {}) } : negativeOk ? { negativeOk: true } : {});
  function bankGoesNegative(changes, date) {
    const delta = new Map();
    for (const c of changes) delta.set(c.bankId, (delta.get(c.bankId) || 0) + c.cents);
    for (const [bankId, change] of delta) {
      if (change >= 0) continue;
      const mine = changes.filter(c => c.bankId === bankId);
      const total = bankNet(bankId) + change;
      const atDay = bankNet(bankId, date) + mine.filter(c => c.date <= date).reduce((t, c) => t + c.cents, 0);
      if (Math.min(total, atDay) + limitOf(bankId) < 0) return true;
    }
    return false;
  }
  /**
   * K7 (plan §3.9) bağlı satırın yazımı, düzeltmesi ve silmesinde: hesabı azaltan değişiklik son durumda ya da işlem gününde eksiye düşürüyorsa
   * onaysız 409 cash-negative; %60 "Yine de Kaydet" (negativeOk). changes: [{ bankId, cents, date }]. Dönüş: { negative, negativeOk }.
   */
  function k7(changes, date) {
    const negative = changes.some(c => c.bankId && c.cents) && bankGoesNegative(changes.filter(c => c.bankId && c.cents), date);
    return { negative, negativeOk: negative && R.chance(0.6) };
  }
  /** Ters kaydın tarihi: kilitli günün fişi bugünün tarihiyle, açık günün fişi kendi tarihiyle ters kaydedilir. */
  const reversalDate = e => (lock && e.date <= lock ? T : e.date);
  function rejectedWith(r, status, kind) {
    if (r.status !== status) throw Object.assign(new Error(`${kind}: ${status} beklenirken ${r.status} ${r.text}`), { unexpected: true });
    expectReject(r, [], kind);
  }

  // ---------- POS modeli (2.2.0; plan §4.2–§4.6) ----------
  /** Satışın kalemleri: komisyon round(brüt × oran / 10^6); brüt eşit, artık son; komisyon brüt ağırlıklı aşağı, artık son. */
  function posModel(gross, installments) {
    const commission = halfAway(BigInt(gross) * BigInt(POS_RATE[installments]), 1_000_000n);
    const base = Math.floor(gross / installments);
    const parts = Array.from({ length: installments }, (_, i) => (i === installments - 1 ? gross - base * (installments - 1) : base));
    const shares = parts.map(g => Number((BigInt(commission) * BigInt(g)) / BigInt(gross)));
    shares[shares.length - 1] += commission - shares.reduce((a, b) => a + b, 0);
    return { commission, items: parts.map((g, i) => ({ seq: i + 1, gross: g, commission: shares[i] })) };
  }
  // Gün fişi: valör bugüne kadar geldiyse (kilitli günse kilit + 1) yazılır; aksi hâlde kalem bekler.
  const posSettleDate = valueDate => (valueDate > T ? null : lock && valueDate <= lock ? (addDays(lock, 1) <= T ? addDays(lock, 1) : null) : valueDate);
  function posVoucher(date, { gross, commission, sign }) {
    // sign −1: satış kalemi (108 −brüt, Ziraat +net); +1: iade kalemi (108 +brüt, Ziraat −brüt; İade Edilmez) ya da ters kayıt (commission ile).
    const net = gross - commission;
    // fee: Banka Masraf Raporu'nun POS komisyonu satırı (plan §8 "hesap 770/653"; gider türü POS Komisyonu → 653): satışta +komisyon, ters
    // kayıtta −komisyon, İade Edilmez iadede 0.
    M.posLines.push({ date, cents: sign * gross, feePart: commission, fee: -sign * commission, posId: posTerminal.id });
    bankAdd({ id: `pos-${M.posLines.length}`, bankId: posTerminal.bankId, type: "pos", date, cents: -sign * net, transfer: true, feePart: 0, status: "active" });
    M.kasa.card += sign * gross;
  }
  async function posSaleOf(entryId) {
    const r = await api("GET", `/api/workspace/bank/pos/sales?row=${encodeURIComponent(`account_entries:${entryId}`)}`);
    if (r.status !== 200) throw Object.assign(new Error(`POS işlemi okunamadı: ${r.status} ${r.text}`), { unexpected: true });
    return (r.data.sales || []).find(item => item.status === "active") || null;
  }
  const posMismatch = text => Object.assign(new Error(`POS model ≠ program: ${text}`), { unexpected: true });

  async function op(kind) {
    count(kind);
    const acc = R.pick(accounts);
    const cust = R.pick(customers);
    const item = R.pick(items);
    const day = cur;
    switch (kind) {
      case "kasa": {
        const amount = moneyCents(1, 40000);
        const force = R.chance(0.5);
        // v2.0.17: Kasa ↔ Banka transferi (%30): nakit tarafı + banka tarafı tek işlemde, aynı transferId.
        if (R.chance(0.3)) {
          const direction = R.chance(0.5) ? "to-cash" : "to-bank";
          const r = await api("POST", "/api/workspace/cash/transfer", { direction, amount: tl(amount), date: day, description: `Transfer ${direction}`, cashForce: force });
          if (direction === "to-bank" && negative(r, [["cash", amount, day]], force, kind)) return;
          mustOk(r, kind);
          const cashKind = direction === "to-cash" ? "in" : "out";
          M.kasa.cash += cashKind === "in" ? amount : -amount;
          M.kasa.bank += cashKind === "in" ? -amount : amount;
          const cashRow = { id: r.data.id, kind: cashKind, amount, method: "cash", date: day, transferId: r.data.transferId };
          const bankRow = { id: r.data.bankId, kind: cashKind === "in" ? "out" : "in", amount, method: "bank", date: day, transferId: r.data.transferId };
          cashRow.twin = bankRow;
          bankRow.twin = cashRow;
          M.cash.push(cashRow, bankRow);
          return;
        }
        // v2.0.17: Kasa'ya yalnız nakit girilir; nakit dışı yol 400 cash-method.
        const k = R.chance(0.55) ? "in" : "out";
        if (R.chance(0.15)) {
          const r = await api("POST", "/api/workspace/cash", { kind: k, amount: tl(amount), method: R.pick(["bank", "card"]), description: `Kasa ${k}`, date: day, cashForce: force });
          return void expectReject(r, "cash-method", kind);
        }
        const method = "cash";
        const r = await api("POST", "/api/workspace/cash", { kind: k, amount: tl(amount), method, description: `Kasa ${k}`, date: day, cashForce: force });
        if (k === "out" && negative(r, [[method, amount, day]], force, kind)) return;
        mustOk(r, kind);
        M.kasa[method] += k === "in" ? amount : -amount;
        M.cash.push({ id: r.data.id, kind: k, amount, method, date: day });
        return;
      }
      case "kasa-duzelt": {
        const e = pickOpen(M.cash);
        if (!e) return;
        const amount = moneyCents(1, 40000);
        // v2.0.17: yol değiştirilmez (gönderilse de sunucu eskisini korur); transferde iki taraf birlikte güncellenir.
        const method = e.method;
        const eff = x => ({ method: x.method, cents: x.kind === "in" ? x.amount : -x.amount });
        const force = R.chance(0.5);
        const r = await api("PUT", `/api/workspace/cash/${e.id}`, { kind: e.kind, amount: tl(amount), method: methodPick(), description: "Düzeltildi", date: e.date, cashForce: force });
        const outs = changeOuts(eff(e), eff({ ...e, amount, method }), e.date);
        if (e.twin) outs.push(...changeOuts(eff(e.twin), eff({ ...e.twin, amount }), e.date));
        if (negative(r, outs, force, kind)) return;
        mustOk(r, kind);
        M.kasa[e.method] -= e.kind === "in" ? e.amount : -e.amount;
        M.kasa[method] += e.kind === "in" ? amount : -amount;
        Object.assign(e, { amount, method });
        if (e.twin) {
          M.kasa[e.twin.method] -= e.twin.kind === "in" ? e.twin.amount : -e.twin.amount;
          M.kasa[e.twin.method] += e.twin.kind === "in" ? amount : -amount;
          e.twin.amount = amount;
        }
        return;
      }
      case "kasa-sil": {
        const e = pickOpen(M.cash);
        if (!e) return;
        const force = R.chance(0.5);
        const r = await api("DELETE", `/api/workspace/cash/${e.id}${force ? "?cashForce=1" : ""}`);
        const outs = e.kind === "in" ? [[e.method, e.amount, e.date]] : [];
        if (e.twin && e.twin.kind === "in") outs.push([e.twin.method, e.twin.amount, e.twin.date]);
        if (outs.length && negative(r, outs, force, kind)) return;
        mustOk(r, kind);
        M.kasa[e.method] -= e.kind === "in" ? e.amount : -e.amount;
        M.cash.splice(M.cash.indexOf(e), 1);
        if (e.twin) {
          // Transferin öbür yarısı da silindi.
          M.kasa[e.twin.method] -= e.twin.kind === "in" ? e.twin.amount : -e.twin.amount;
          M.cash.splice(M.cash.indexOf(e.twin), 1);
        }
        return;
      }
      case "cari": {
        const k = R.pick(["debt", "credit", "in", "out"]);
        const method = methodPick();
        const amount = moneyCents(1, 60000);
        const force = R.chance(0.5);
        // Aşama 7–8: havale tahsilat/ödemesi %60 bir banka hesabına bağlanır; K7: bağlı ödeme hesabı eksiye düşürecekse onaysız 409 cash-negative
        // (+ accountId). Hakem K5 (plan §3.9): onay cashForce (gövdede %50) ya da eşanlamlı negativeOk. K2: kart yolunda ödeme kurumsal karta.
        const b = k === "in" || k === "out" ? bindBank(method, k === "out") : null;
        const negativeOk = Boolean(b) && k === "out" && bankGoesNegative([{ bankId: b.id, cents: -amount, date: day }], day) && R.chance(0.6);
        const bound = b ? { bankAccountId: b.id, similarOk: true, ...(negativeOk ? { negativeOk: true } : {}) } : {};
        const r = await api("POST", `/api/workspace/accounts/${acc.id}/entries`, { kind: k, amount: tl(amount), method, note: `Cari ${k}`, date: day, cashForce: force, ...bound });
        if (b && k === "out" && !negativeOk && !force && bankGoesNegative([{ bankId: b.id, cents: -amount, date: day }], day)) return void expectReject(r, "cash-negative", kind);
        if (k === "out" && negative(r, [[method, amount, day]], force, kind)) return;
        mustOk(r, kind);
        cariAdd(acc.id, k === "debt" || k === "out" ? amount : -amount);
        if (k === "in") M.kasa[method] += amount;
        if (k === "out") M.kasa[method] -= amount;
        M.entries.push({ id: r.data.entryId, accountId: acc.id, kind: k, amount, method, date: day, bankId: b?.id || "" });
        return;
      }
      case "cari-duzelt": {
        const e = pickOpen(M.entries.filter(x => !x.pos && !x.doubtful));
        if (!e) return;
        const amount = moneyCents(1, 60000);
        const method = methodPick();
        const flip = (e.kind === "debt" || e.kind === "credit") && R.chance(0.3) ? (e.kind === "debt" ? "credit" : "debt") : e.kind;
        // Aşama 7–8: hesap verilmeden düzeltilen bağlı havale bağını korur (yol havale kaldıkça); başka yola geçen satırın bağı kalkar.
        // K2: kurumsal karta bağlı kart ödemesi de (yol kart kaldıkça) bağını korur.
        const next = { ...e, kind: flip, amount, method, bankId: e.bankId && method === e.method ? e.bankId : "" };
        const eff = x => ({ method: x.kind === "in" || x.kind === "out" ? x.method : "", cents: x.kind === "in" ? x.amount : -x.amount });
        const force = R.chance(0.5);
        const covers = await debtCovers(e);
        const r = await api("PUT", `/api/workspace/accounts/${e.accountId}/entries/${e.id}`, { kind: flip, amount: tl(amount), method, note: "Düzeltildi", date: e.date, cashForce: force, ...(e.bankId ? { negativeOk: true } : {}) });
        if (negative(r, changeOuts(eff(e), eff(next), e.date), force, kind)) return;
        mustOk(r, kind);
        const sign = x => (x.kind === "debt" || x.kind === "out" ? x.amount : -x.amount);
        cariAdd(e.accountId, sign(next) - sign(e));
        await settleDebt(e, covers, e.amount - (flip === "debt" ? amount : 0), flip !== "debt");
        if (e.kind === "in" || e.kind === "out") { M.kasa[e.method] -= e.kind === "in" ? e.amount : -e.amount; M.kasa[method] += e.kind === "in" ? amount : -amount; }
        Object.assign(e, next);
        return;
      }
      case "cari-sil": {
        const e = pickOpen(M.entries.filter(x => !x.pos && !x.doubtful));
        if (!e) return;
        const force = R.chance(0.5);
        const query = [force ? "cashForce=1" : "", e.bankId ? "negativeOk=1" : ""].filter(Boolean).join("&");
        const covers = await debtCovers(e);
        const r = await api("DELETE", `/api/workspace/accounts/${e.accountId}/entries/${e.id}${query ? `?${query}` : ""}`);
        if (e.kind === "in" && negative(r, [[e.method, e.amount, e.date]], force, kind)) return;
        mustOk(r, kind);
        cariAdd(e.accountId, e.kind === "debt" || e.kind === "out" ? -e.amount : e.amount);
        e.coverCuts = await settleDebt(e, covers, e.amount, true);
        if (e.kind === "in") M.kasa[e.method] -= e.amount;
        if (e.kind === "out") M.kasa[e.method] += e.amount;
        M.entries.splice(M.entries.indexOf(e), 1);
        M.deleted.push(e);
        return;
      }
      case "geri-yukle": {
        // Yargıç K2 (plan §3.8, §3.9): Silinenler'den cari hareketini geri yükle. Kilitli dönem 409; hesaba bağlı ödeme hesabı eksiye
        // düşürecekse onaysız 409 cash-negative, %60 "Yine de Geri Yükle" (negativeOk). Nakit tarafında geri yükleme bugünkü gibi sorulmaz.
        const e = R.pick(M.deleted);
        if (!e) return;
        const list = (await api("GET", "/api/admin/trash")).data || [];
        const item = (Array.isArray(list) ? list : []).find(x => x.kind === "account-entry" && x.ref === e.id && x.restorable);
        if (!item) throw Object.assign(new Error(`${kind}: silinen hareket Silinenler'de yok (${e.id})`), { unexpected: true });
        const change = e.bankId && (e.kind === "in" || e.kind === "out") ? [{ bankId: e.bankId, cents: e.kind === "in" ? e.amount : -e.amount, date: e.date }] : [];
        const goesNegative = change.length && change[0].cents < 0 && bankGoesNegative(change, e.date);
        const negativeOk = goesNegative && R.chance(0.6);
        const r = await api("POST", "/api/admin/trash/restore", { id: item.id, ...(negativeOk ? { negativeOk: true } : {}) });
        if (!open(e.date)) return expectReject(r, "period-locked", kind);
        if (goesNegative && !negativeOk) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        cariAdd(e.accountId, e.kind === "debt" || e.kind === "out" ? e.amount : -e.amount);
        if (e.coverCuts?.size) await regrowDebt(e.accountId, e.coverCuts);
        e.coverCuts = null;
        if (e.kind === "in") M.kasa[e.method] += e.amount;
        if (e.kind === "out") M.kasa[e.method] -= e.amount;
        M.deleted.splice(M.deleted.indexOf(e), 1);
        M.entries.push(e);
        return;
      }
      case "alim": {
        const qty = item.kg ? R.int(500, 90000) : R.int(1, 60) * 1000;
        const price4 = Math.max(1, item.cost4 + R.int(-300, 300));
        const pay = R.pick(["none", "cash", "account", "account"]);
        const method = methodPick();
        const sup = R.pick(suppliers);
        const amount = lineCents(qty, price4);
        const force = R.chance(0.5);
        // Peşin alım havale %60 bir hesaba bağlı (bankadan çıkış); K7.
        const b = pay === "cash" && amount > 0 ? bindBank(method, true) : null;
        const kk = k7(b ? [{ bankId: b.id, cents: -amount, date: day }] : [], day);
        const r = await api("POST", `/api/workspace/stock/${item.id}/moves`, { kind: "in", qty: qtyText(qty), unitPrice: priceText(price4), pay, method, accountId: pay === "account" ? sup.id : "", date: day, cashForce: force, ...boundBody(b, kk.negativeOk) });
        if (pay !== "none" && amount === 0) return expectReject(r, null, kind);
        if (pay === "cash" && negative(r, [[method, amount, day]], force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        M.stok.set(item.id, M.stok.get(item.id) + qty);
        if (pay === "cash") M.kasa[method] -= amount;
        if (pay === "account") cariAdd(sup.id, -amount);
        M.moves.push({ id: r.data.moveId, itemId: item.id, kind: "in", qty, price4, pay, method: pay === "cash" ? method : "cash", accountId: pay === "account" ? sup.id : "", amount: pay === "none" ? 0 : amount, stored: amount, date: day, bankId: b?.id || "" });
        return;
      }
      case "satis": {
        const qty = item.kg ? R.int(100, 12000) : R.int(1, 12) * 1000;
        const price4 = item.sale4 + R.int(0, 99);
        const pay = R.pick(["cash", "cash", "card", "bank", "account", "none"]);
        const method = pay === "card" ? "card" : pay === "bank" ? "bank" : "cash";
        const amount = lineCents(qty, price4);
        const force = R.chance(0.6);
        // Vade satış tarihinden sonra (0–45 gün); ileri tarihli vade serbesttir.
        const plan = pay === "account" && R.chance(0.3) ? { count: R.int(2, 6), firstDue: addDays(day, R.int(0, 45)) } : null;
        // Peşin satış havale %60 bir hesaba bağlı (bankaya giriş).
        const b = pay === "bank" && amount > 0 ? bindBank("bank") : null;
        const r = await api("POST", `/api/workspace/stock/${item.id}/moves`, { kind: "out", qty: qtyText(qty), unitPrice: priceText(price4), pay: pay === "card" || pay === "bank" ? "cash" : pay, method, accountId: pay === "account" ? cust.id : "", date: day, force, ...(plan ? { installments: plan } : {}), ...boundBody(b) });
        if (!force && M.stok.get(item.id) - qty < 0) return expectReject(r, null, kind);
        mustOk(r, kind);
        M.stok.set(item.id, M.stok.get(item.id) - qty);
        if (pay === "account") cariAdd(cust.id, amount);
        else if (pay !== "none") M.kasa[method] += amount;
        M.moves.push({ id: r.data.moveId, itemId: item.id, kind: "out", qty, price4, pay: pay === "card" || pay === "bank" ? "cash" : pay, method, accountId: pay === "account" ? cust.id : "", amount: pay === "none" ? 0 : amount, stored: amount, date: day, bankId: b?.id || "" });
        if (plan) {
          const plans = (await api("GET", `/api/workspace/accounts/${cust.id}`)).data.plans;
          const created = plans.find(p => !M.plans.has(p.id));
          if (created) M.plans.set(created.id, { accountId: cust.id, total: amount, paid: 0, covers: true, status: "active", order: ++planSeq, registeredOn: D0 });
          else throw Object.assign(new Error("satışı taksitlendir: kart açılmadı (zincir koptu)"), { unexpected: true });
        }
        return;
      }
      case "iade": {
        const src = R.pick(M.moves.filter(m => m.kind === "out" && m.pay !== "none" && m.reason !== "preturn"));
        if (!src) return;
        const qty = Math.min(src.qty, src.qty > 1000 ? R.int(1, Math.floor(src.qty / 1000)) * 1000 : src.qty);
        const pay = src.pay === "account" ? "account" : "cash";
        const method = src.method;
        const amount = lineCents(qty, src.price4);
        const force = R.chance(0.5);
        // Müşteriye havaleyle iade: satışın hesabından (bağlıysa) ya da %60 bir hesaptan; K7 (bankadan çıkış).
        const b = pay === "cash" && amount > 0 && method === "bank" ? (src.bankId ? banks.find(x => x.id === src.bankId) : bindBank("bank")) : null;
        const kk = k7(b ? [{ bankId: b.id, cents: -amount, date: day }] : [], day);
        const before = pay === "account" ? await shownPlans(src.accountId) : null;
        const r = await api("POST", `/api/workspace/stock/${src.itemId}/moves`, { kind: "in", reason: "return", qty: qtyText(qty), unitPrice: priceText(src.price4), pay, method, accountId: src.accountId, date: day, cashForce: force, ...boundBody(b, kk.negativeOk) });
        if (amount === 0) return expectReject(r, null, kind);
        if (pay === "cash" && negative(r, [[method, amount, day]], force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        M.stok.set(src.itemId, M.stok.get(src.itemId) + qty);
        if (pay === "cash") M.kasa[method] -= amount;
        else {
          cariAdd(src.accountId, -amount);
          await settleReturn(src.accountId, before, amount);
        }
        M.moves.push({ id: r.data.moveId, itemId: src.itemId, kind: "in", qty, price4: src.price4, pay, method, accountId: src.accountId, amount, stored: amount, reason: "return", date: day, bankId: b?.id || "" });
        return;
      }
      case "stok-nakit-iade": {
        // Veresiye (açık hesap ya da taksitli) stok satışının iadesi, parası Kasa'dan / bankadan geri verilerek: carinin borcu ve kartları değişmez.
        const src = R.pick(M.moves.filter(m => m.kind === "out" && m.pay === "account" && m.reason !== "preturn" && !m.invoiceId));
        if (!src) return;
        const qty = Math.min(src.qty, src.qty > 1000 ? R.int(1, Math.floor(src.qty / 1000)) * 1000 : src.qty);
        const method = R.pick(["cash", "bank"]), amount = lineCents(qty, src.price4), force = R.chance(0.5);
        const b = method === "bank" && amount > 0 ? bindBank("bank") : null;
        const kk = k7(b ? [{ bankId: b.id, cents: -amount, date: day }] : [], day);
        const r = await api("POST", `/api/workspace/stock/${src.itemId}/moves`, { kind: "in", reason: "return", qty: qtyText(qty), unitPrice: priceText(src.price4), pay: "cash", method, accountId: "", date: day, cashForce: force, ...boundBody(b, kk.negativeOk) });
        if (amount === 0) return expectReject(r, null, kind);
        if (negative(r, [[method, amount, day]], force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        accepted(kind);
        M.stok.set(src.itemId, M.stok.get(src.itemId) + qty);
        M.kasa[method] -= amount;
        M.moves.push({ id: r.data.moveId, itemId: src.itemId, kind: "in", qty, price4: src.price4, pay: "cash", method, accountId: "", amount, stored: amount, reason: "return", date: day, bankId: b?.id || "" });
        return;
      }
      case "stok-alis-iade": {
        // Stok kartından alıştan iade: açık hesapta tedarikçiye borcumuz azalır, peşinde para Kasa'ya / bankaya girer (kart yolu yok). Stoktan çoğu ancak onayla.
        const src = R.pick(M.moves.filter(m => m.kind === "in" && m.pay !== "none" && m.reason !== "return" && !m.invoiceId));
        if (!src) return;
        const qty = Math.min(src.qty, src.qty > 1000 ? R.int(1, Math.floor(src.qty / 1000)) * 1000 : src.qty);
        const pay = src.accountId && R.chance(0.7) ? "account" : "cash";
        const method = pay === "cash" ? R.pick(["cash", "bank"]) : "cash", amount = lineCents(qty, src.price4), force = R.chance(0.6);
        const b = pay === "cash" && method === "bank" && amount > 0 ? bindBank("bank") : null;
        const r = await api("POST", `/api/workspace/stock/${src.itemId}/moves`, { kind: "out", reason: "preturn", qty: qtyText(qty), unitPrice: priceText(src.price4), pay, method, accountId: pay === "account" ? src.accountId : "", date: day, force, ...boundBody(b) });
        if (amount === 0) return expectReject(r, null, kind);
        if (!force && M.stok.get(src.itemId) - qty < 0) return expectReject(r, null, kind);
        mustOk(r, kind);
        accepted(`${kind}/${pay}`);
        M.stok.set(src.itemId, M.stok.get(src.itemId) - qty);
        if (pay === "account") cariAdd(src.accountId, amount);
        else M.kasa[method] += amount;
        M.moves.push({ id: r.data.moveId, itemId: src.itemId, kind: "out", qty, price4: src.price4, pay, method, accountId: pay === "account" ? src.accountId : "", amount, stored: amount, reason: "preturn", date: day, bankId: b?.id || "" });
        return;
      }
      case "hareket-sil": {
        const m = pickOpen(M.moves.filter(x => !x.invoiceId && !(x.accountId && [...M.plans.values()].some(p => p.accountId === x.accountId && p.covers))));
        if (!m) return;
        const force = R.chance(0.5);
        const qtyAfter = M.stok.get(m.itemId) + (m.kind === "in" ? -m.qty : m.qty);
        const cashOut = m.pay === "cash" && m.kind === "out" ? m.amount : 0;
        // Bağlı peşin satışın silinmesi hesaptan para çıkarır (K7); bağlı alımın silinmesi hesaba geri koyar.
        const kk = k7(m.bankId && cashOut ? [{ bankId: m.bankId, cents: -cashOut, date: m.date }] : [], m.date);
        const query = [force ? "cashForce=1" : "", kk.negativeOk ? "negativeOk=1" : ""].filter(Boolean).join("&");
        const r = await api("DELETE", `/api/workspace/stock/${m.itemId}/moves/${m.id}${query ? `?${query}` : ""}`);
        if (cashOut && negative(r, [[m.method, cashOut, m.date]], force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        M.stok.set(m.itemId, qtyAfter);
        if (m.pay === "cash") M.kasa[m.method] += m.kind === "out" ? -m.amount : m.amount;
        if (m.pay === "account") cariAdd(m.accountId, m.kind === "out" ? -m.amount : m.amount);
        M.moves.splice(M.moves.indexOf(m), 1);
        return;
      }
      case "hareket-duzelt": {
        const m = pickOpen(M.moves.filter(x => x.pay !== "none" && !(x.accountId && [...M.plans.values()].some(p => p.accountId === x.accountId && p.covers))));
        if (!m) return;
        const qty = m.qty + (m.kind === "in" ? R.int(0, 3) * 1000 : -Math.min(m.qty - 1, R.int(0, 2) * 1000));
        const price4 = Math.max(1, m.price4 + R.int(-50, 50));
        const amount = lineCents(qty, price4);
        const qtyAfter = M.stok.get(m.itemId) + (m.kind === "in" ? qty - m.qty : m.qty - qty);
        const eff = (x, a) => ({ method: x.pay === "cash" ? x.method : "", cents: x.kind === "out" ? a : -a });
        const force = R.chance(0.5);
        // Bağlı peşin satırın tutarı değişir: hesap bazında etki farkı (K7; satış azalırsa ya da alım büyürse hesaptan çıkış).
        const signedMove = a => (m.kind === "out" ? a : -a);
        const kk = k7(m.bankId && m.pay === "cash" ? [{ bankId: m.bankId, cents: signedMove(amount) - signedMove(m.amount), date: m.date }] : [], m.date);
        const r = await api("PUT", `/api/workspace/stock/${m.itemId}/moves/${m.id}`, { qty: qtyText(qty), unitPrice: priceText(price4), force: true, cashForce: force, ...(kk.negativeOk ? { negativeOk: true } : {}) });
        if (amount === 0) return expectReject(r, null, kind);
        if (negative(r, changeOuts(eff(m, m.amount), eff(m, amount), m.date), force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        M.stok.set(m.itemId, qtyAfter);
        if (m.pay === "cash") M.kasa[m.method] += m.kind === "out" ? amount - m.amount : m.amount - amount;
        if (m.pay === "account") cariAdd(m.accountId, m.kind === "out" ? amount - m.amount : m.amount - amount);
        Object.assign(m, { qty, price4, amount, stored: amount });
        return;
      }
      case "kart": {
        // Yeni borç kartı ya da mevcut borcu taksitlendiren kart. Kayıt Tarihi bugünkü çizelge günü; ilk vade ondan sonra.
        const covers = R.chance(0.5);
        const free = await uncovered(cust.id);
        const firstDue = addDays(day, R.int(0, 40));
        if (covers && free <= 0) {
          const r = await api("POST", "/api/workspace/plans", { name: cust.name, accountId: cust.id, total: "100", count: 2, firstDue, registeredOn: day, coversBalance: true });
          return expectReject(r, null, kind);
        }
        const total = covers ? Math.max(1, Math.min(free, moneyCents(1, 20000))) : moneyCents(100, 30000);
        const r = await api("POST", "/api/workspace/plans", { name: cust.name, accountId: cust.id, total: tl(total), count: R.int(1, 8), firstDue, registeredOn: day, coversBalance: covers });
        mustOk(r, kind);
        M.plans.set(r.data.id, { accountId: cust.id, total, paid: 0, covers, status: "active", order: ++planSeq, registeredOn: day });
        if (!covers) cariAdd(cust.id, total);
        return;
      }
      case "taksit-tahsil": {
        const [id, p] = R.pick([...M.plans.entries()].filter(([, x]) => x.status === "active")) || [];
        if (!id) return;
        const refund = R.chance(0.15);
        const method = methodPick();
        const force = R.chance(0.5);
        if (refund) {
          // İade tahsil edilen net tutarı aşamaz (bilinçli olarak bazen aşılır → 400 refund-exceeds).
          const over = R.chance(0.3);
          const amount = over ? p.paid + moneyCents(1, 500) : Math.max(1, Math.min(p.paid, moneyCents(1, 5000)));
          const r = await api("POST", `/api/workspace/plans/${id}/entries`, { kind: "out", amount: tl(amount), method, date: day, cashForce: force });
          if (amount > p.paid) return expectReject(r, "refund-exceeds", kind);
          if (negative(r, [[method, amount, day]], force, kind)) return;
          mustOk(r, kind);
          p.paid -= amount;
          syncOwn(p);
          cariAdd(p.accountId, amount);
          M.kasa[method] -= amount;
          M.planEntries.push({ id: r.data.entryId, planId: id, kind: "out", amount, method, date: day });
          return;
        }
        // K8 (2.3.0; plan §3.10/3): kalan 0 → plan-paid; tutar > kalan → plan-overpay; `force` ise yönetici "Fazlasını Avans Yaz" (overpay:true) → 200,
        // fazlası avans. k8:false: 2.2.0 motoru (kalan 0'da rastgele tutar, aşan tutar kalana kırpılır; eski sürüm kodu 200 döner).
        // 2.5.3 P1 — B 269: kilitli hâlde kartın KENDİ kalanı (k8Left — tutulan iade payı düşülür).
        // 2.5.3 (Uzun Doğrulama #5899 tohum 1; yalnız karar metninden — ders 40): KS41-2 = B ve KS42-1 = A (KULLANICI KARARLARI 12.12.2026 07:57 / 10:43 UTC) — kilit varken iadesi yazılmış
        // faturayı içine alan Mevcut Borç kartında tahsilat sınırı kartın GÖRÜNEN Kalan'ıdır (kart seçilmeden alınan paranın karta düşen payı da düşer). Sınıfın adayı modelin KENDİ kayıtlarından
        // (heldCoverCandidate — kesin dışarıda olanlar elenmiş); adayda sınır kart penceresinden okunur ve kararların izin verdiği iki sayıdan biri olmalıdır (heldCoverRoom). Aday olmayan
        // kartta sınır modelin kendi sayısı.
        const own = k8 ? k8Left(p, M.invoices) : planLeft(p);
        let left = own;
        if (k8 && heldCoverCandidate(p, M.invoices)) {
          const room = heldCoverRoom(own, roomOfWindow((await api("GET", `/api/workspace/plans/${id}`)).data));
          if (room.problem) throw Object.assign(new Error(`${kind}: Mevcut Borç kartı ${id}: ${room.problem}`), { unexpected: true });
          left = room.left;
          report.heldCover.candidates += 1;
          if (room.shown) report.heldCover.shown += 1;
        }
        let amount;
        let over = false;
        if (!k8) amount = Math.max(1, Math.min(left || moneyCents(1, 2000), moneyCents(1, 12000)));
        else if (left <= 0) {
          amount = moneyCents(1, 2000);
          over = true;
        } else {
          amount = moneyCents(1, 12000);
          over = amount > left;
        }
        const b = bindBank(method);
        const r = await api("POST", `/api/workspace/plans/${id}/entries`, { kind: "in", amount: tl(amount), method, date: day, ...(over && force ? { overpay: true } : {}), ...(b ? { bankAccountId: b.id, similarOk: true } : {}) });
        if (over && !force) return expectReject(r, left <= 0 ? "plan-paid" : "plan-overpay", kind);
        mustOk(r, kind);
        p.paid += amount;
        syncOwn(p);
        cariAdd(p.accountId, -amount);
        M.kasa[method] += amount;
        M.planEntries.push({ id: r.data.entryId, planId: id, kind: "in", amount, method, date: day, bankId: b?.id || "" });
        return;
      }
      case "taksit-sil": {
        const e = pickOpen(M.planEntries.filter(x => M.plans.get(x.planId)?.status === "active"));
        if (!e) return;
        const p = M.plans.get(e.planId);
        const force = R.chance(0.5);
        const query = [force ? "cashForce=1" : "", e.bankId ? "negativeOk=1" : ""].filter(Boolean).join("&");
        const r = await api("DELETE", `/api/workspace/plans/${e.planId}/entries/${e.id}${query ? `?${query}` : ""}`);
        if (e.kind === "in" && p.paid - e.amount < 0) return expectReject(r, "refund-exceeds", kind);
        if (e.kind === "in" && negative(r, [[e.method, e.amount, e.date]], force, kind)) return;
        mustOk(r, kind);
        p.paid += e.kind === "in" ? -e.amount : e.amount;
        syncOwn(p);
        cariAdd(p.accountId, e.kind === "in" ? e.amount : -e.amount);
        M.kasa[e.method] += e.kind === "in" ? -e.amount : e.amount;
        M.planEntries.splice(M.planEntries.indexOf(e), 1);
        return;
      }
      case "kart-sil": {
        // Yargıç K1 (plan §3.8 "Taksit kartı"): banka hesabına bağlı tahsilatı olan kart silinmez (409 plan-bank-linked; kart ve hesap
        // yerinde). Öbür kart silinir: borcu (yeni borç kartıysa) ve hareketleri cariden ve Kasa'dan düşer. Nakit tahsilatlı kart burada
        // seçilmez (Kasa eksi denetimi toplam etkiyle yapılır; model satır satır sorar).
        const [id, p] = R.pick([...M.plans.entries()].filter(([pid, x]) => x.status === "active" && !x.invoiceId && !M.planEntries.some(e => e.planId === pid && e.method === "cash"))) || [];
        if (!id) return;
        const rows = M.planEntries.filter(e => e.planId === id);
        const r = await api("DELETE", `/api/workspace/plans/${id}?cashForce=1`);
        if ((!p.covers && !open(p.registeredOn)) || rows.some(e => !open(e.date))) return expectReject(r, "period-locked", kind);
        if (rows.some(e => e.bankId)) return expectReject(r, "plan-bank-linked", kind);
        mustOk(r, kind);
        if (!p.covers) cariAdd(p.accountId, -p.total);
        for (const e of rows) {
          cariAdd(p.accountId, e.kind === "in" ? e.amount : -e.amount);
          M.kasa[e.method] += e.kind === "in" ? -e.amount : e.amount;
          M.planEntries.splice(M.planEntries.indexOf(e), 1);
        }
        M.plans.delete(id);
        return;
      }
      case "kart-kapat": {
        const [id, p] = R.pick([...M.plans.entries()].filter(([, x]) => x.status === "active")) || [];
        if (!id) return;
        const r = await api("PUT", `/api/workspace/plans/${id}`, { status: "closed" });
        mustOk(r, kind);
        p.status = "closed";
        // 2.5.0 Ç7b tur 3b (karar (6) "Borçta Kalsın", KG-23 = A "Alacak CH'de kalır (madde yok)"): kalan carinin borcunda kalır — cari DEĞİŞMEZ (önceden −(tutar − ödenen)).
        return;
      }
      case "tarih-hatasi": {
        // Boş, null, geçersiz biçim, var olmayan gün, ileri tarih: dört çekirdeğin hepsinde 400, hiçbir iz yok.
        const bad = R.pick([null, "", "   ", "2026-13-40", "31.12.2026", "2026-02-30", "abc", addDays(T, R.int(1, 400))]);
        const want = bad === null || String(bad).trim() === "" ? "date-missing" : bad === "2026-13-40" || bad === "2026-02-30" || !/^\d{4}-\d{2}-\d{2}$/.test(bad) ? "date-invalid" : "date-future";
        const target = R.pick(["kasa", "cari", "stok", "taksit"]);
        let r;
        if (target === "kasa") r = await api("POST", "/api/workspace/cash", { kind: "in", amount: "10", method: "cash", description: "Tarih denemesi", date: bad });
        if (target === "cari") r = await api("POST", `/api/workspace/accounts/${acc.id}/entries`, { kind: "debt", amount: "10", date: bad });
        if (target === "stok") r = await api("POST", `/api/workspace/stock/${item.id}/moves`, { kind: "in", qty: "1", unitPrice: "1", pay: "none", date: bad });
        if (target === "taksit") {
          const [id] = R.pick([...M.plans.entries()]) || [];
          if (!id) return;
          r = await api("POST", `/api/workspace/plans/${id}/entries`, { kind: "in", amount: "10", method: "bank", date: bad });
        }
        return expectReject(r, want, `${kind}/${target}`);
      }
      case "vade-hatasi": {
        // Vade işlem/satış tarihinden önce olamaz; kart Kayıt Tarihi ileri olamaz.
        const which = R.pick(["kart", "satis", "taksit-ekle", "kart-ileri"]);
        if (which === "kart") return expectReject(await api("POST", "/api/workspace/plans", { name: cust.name, accountId: cust.id, total: "500", count: 3, registeredOn: day, firstDue: addDays(day, -R.int(1, 60)) }), "due-before-start", `${kind}/${which}`);
        if (which === "kart-ileri") return expectReject(await api("POST", "/api/workspace/plans", { name: cust.name, accountId: cust.id, total: "500", count: 3, registeredOn: addDays(T, R.int(1, 30)), firstDue: addDays(T, 40) }), "date-future", `${kind}/${which}`);
        if (which === "satis") return expectReject(await api("POST", `/api/workspace/stock/${item.id}/moves`, { kind: "out", qty: "1", unitPrice: priceText(item.sale4), pay: "account", accountId: cust.id, date: day, force: true, installments: { count: 2, firstDue: addDays(day, -R.int(1, 30)) } }), "due-before-start", `${kind}/${which}`);
        const [id, p] = R.pick([...M.plans.entries()]) || [];
        if (!id) return;
        return expectReject(await api("POST", `/api/workspace/plans/${id}/items`, { dueDate: addDays(p.registeredOn, -R.int(1, 20)), amount: "1" }), "due-before-start", `${kind}/${which}`);
      }
      case "kilit-ihlali": {
        if (!lock) return;
        // Kapanmış döneme ekleme, oradaki hareketi düzeltme ya da silme, oraya kart açma: 409 period-locked.
        const which = R.pick(["ekle-kasa", "ekle-cari", "ekle-stok", "duzelt-kasa", "sil-cari", "sil-stok", "sil-taksit", "kart", "fatura-kes", "fatura-iptal", "fatura-iade"]);
        const back = addDays(lock, -R.int(0, 10));
        const past = back < D0 ? D0 : back;
        const locked = list => R.pick(list.filter(x => !open(x.date)));
        let r = null;
        if (which === "ekle-kasa") r = await api("POST", "/api/workspace/cash", { kind: "in", amount: "10", method: "cash", description: "Kapalı dönem", date: past });
        if (which === "ekle-cari") r = await api("POST", `/api/workspace/accounts/${acc.id}/entries`, { kind: "debt", amount: "10", date: past });
        if (which === "ekle-stok") r = await api("POST", `/api/workspace/stock/${item.id}/moves`, { kind: "in", qty: "1", unitPrice: "1", pay: "none", date: past });
        if (which === "kart") r = await api("POST", "/api/workspace/plans", { name: cust.name, accountId: cust.id, total: "300", count: 1, registeredOn: past, firstDue: T });
        if (which === "duzelt-kasa") { const e = locked(M.cash); if (!e) return; r = await api("PUT", `/api/workspace/cash/${e.id}`, { kind: e.kind, amount: tl(e.amount + 100), method: e.method, description: "Kapalı dönem düzeltme", date: e.date, cashForce: true }); }
        if (which === "sil-cari") { const e = locked(M.entries.filter(x => !x.pos)); if (!e) return; r = await api("DELETE", `/api/workspace/accounts/${e.accountId}/entries/${e.id}?cashForce=1`); }
        if (which === "sil-stok") { const m = locked(M.moves.filter(x => !x.invoiceId)); if (!m) return; r = await api("DELETE", `/api/workspace/stock/${m.itemId}/moves/${m.id}?cashForce=1`); }
        if (which === "sil-taksit") { const e = locked(M.planEntries); if (!e) return; r = await api("DELETE", `/api/workspace/plans/${e.planId}/entries/${e.id}?cashForce=1`); }
        if (which === "fatura-kes") {
          const lines = saleLines(1);
          if (!lines.length) return;
          r = await api("POST", "/api/workspace/invoices", { kind: "sale", accountId: cust.id, issueDate: past, lines: lines.map(linePayload), payment: { rest: "open" }, force: true });
        }
        if (which === "fatura-iptal") { const inv = R.pick(issuedInvoices(x => !open(x.date))); if (!inv) return; r = await api("POST", `/api/workspace/invoices/${inv.id}/cancel`, { force: true, cashForce: true }); }
        if (which === "fatura-iade") {
          // Asıl fatura kapalı dönemden önce de olsa iade faturası kapalı döneme tarihlenemez.
          const orig = R.pick(issuedInvoices(x => x.kind === "sale" && x.date <= past && x.lines.some(l => l.qty - (x.returned.get(l.lineId) || 0) > 0)));
          if (!orig) return;
          r = await api("POST", "/api/workspace/invoices", { kind: "sale_return", originalId: orig.id, issueDate: past, lines: returnLines(orig).slice(0, 1).map(l => ({ originLineId: l.originLineId, qty: l.qty / 1000 })), payment: {} });
        }
        return expectReject(r, "period-locked", `${kind}/${which}`);
      }
      // ---------- Fatura ----------
      case "fatura-satis": {
        // Stoktan / hizmet satışı ya da SMM; peşin (Kasa), çek/senet, taksit, açık hesap karışık.
        const smm = R.chance(0.15);
        const lines = smm ? saleLines(R.int(1, 2), { services: true }).filter(l => !l.goods) : saleLines(R.int(1, 3));
        if (!lines.length) return;
        const opts = smm ? { incl: false, disc: 0, stop: 0, rate6: 1_000_000 } : docOpts();
        const stop = smm ? R.pick([0, 20]) : 0;
        const calc = modelInvoice(lines, { ...opts, stop });
        if (calc.tryPayable <= 0) return;
        const pay = paymentFor(smm ? "smm" : "sale", calc.tryPayable, day, cust.id);
        await issueInvoice({ kind: smm ? "smm" : "sale", day, accountId: cust.id, lines, opts, pay, stop, label: kind });
        return;
      }
      case "fatura-alis": {
        const sup = R.pick(suppliers);
        const lines = purchaseLines(R.int(1, 3));
        if (!lines.length) return;
        const opts = docOpts();
        const calc = modelInvoice(lines, opts);
        const pay = paymentFor("purchase", calc.tryPayable, day, sup.id);
        // Tedarikçinin fatura numarası: başka tedarikçinin numarası serbest; iptal edilmiş faturanın numarası yeniden kullanılabilir.
        let number;
        const reuseOther = issuedInvoices(x => x.kind === "purchase" && x.accountId !== sup.id && !issuedInvoices(y => y.kind === "purchase" && y.accountId === sup.id && y.number === x.number).length);
        const reuseCancelled = [...M.invoices.values()].filter(x => x.kind === "purchase" && x.status === "cancelled" && x.accountId === sup.id && !issuedInvoices(y => y.kind === "purchase" && y.accountId === sup.id && y.number === x.number).length);
        if (reuseCancelled.length && R.chance(0.3)) number = R.pick(reuseCancelled).number;
        else if (reuseOther.length && R.chance(0.15)) number = R.pick(reuseOther).number;
        else number = `A${seed}-${++counters.purchase}`;
        await issueInvoice({ kind: "purchase", day, accountId: sup.id, lines, opts, pay, number, label: kind });
        return;
      }
      case "fatura-iade": {
        // Satıştan iade (müşterinin numarasıyla ya da iç seri) / Alıştan iade; kalan miktar kadar, kısmi.
        const orig = R.pick(issuedInvoices(x => (x.kind === "sale" || x.kind === "purchase") && x.lines.some(l => (l.goods || x.kind === "sale") && l.qty - (x.returned.get(l.lineId) || 0) > 0)));
        if (!orig) return;
        const lines = returnLines(orig);
        if (!lines.length) return;
        const rk = orig.kind === "sale" ? "sale_return" : "purchase_return";
        const calc = modelInvoice(lines, orig.opts);
        const pay = paymentFor(rk, calc.tryPayable, day, orig.accountId);
        const number = rk === "sale_return" && R.chance(0.5) ? `IAD${seed}-${++counters.ret}` : "";
        const inv = await issueInvoice({ kind: rk, day, accountId: orig.accountId, lines, opts: orig.opts, pay, number, originalId: orig.id, label: kind });
        if (inv) for (const l of lines) orig.returned.set(l.originLineId, (orig.returned.get(l.originLineId) || 0) + l.qty);
        return;
      }
      case "fatura-pesin-taksit": {
        // Bir kısmı peşin, kalanı taksitli satış faturası.
        const lines = saleLines(R.int(1, 3));
        if (!lines.length) return;
        const opts = docOpts();
        const P = modelInvoice(lines, opts).tryPayable;
        if (P < 2) return;
        const amount = R.int(1, P - 1), method = R.pick(METHOD_ORDER);
        const pay = { cash: [{ amount, method, bankId: bindBank(method, false)?.id || "" }], cheques: [], endorse: [], rest: "installments", installments: { count: R.int(1, 6), firstDue: addDays(day, R.int(0, 40)) }, dueDate: "", left: P - amount };
        if (await issueInvoice({ kind: "sale", day, accountId: cust.id, lines, opts, pay, label: kind })) accepted(kind);
        return;
      }
      case "fatura-taksit-nakit-iade": {
        // Taksitli satış faturasının iadesi, parası (tamamı ya da bir kısmı) geri verilerek: geri verilen kadar carinin borcu azalmaz.
        const orig = R.pick(issuedInvoices(x => x.kind === "sale" && x.planId && x.lines.some(l => l.qty - (x.returned.get(l.lineId) || 0) > 0)));
        if (!orig) return;
        const lines = returnLines(orig);
        if (!lines.length) return;
        const P = modelInvoice(lines, orig.opts).tryPayable;
        if (P < 1) return;
        const amount = R.chance(0.5) ? P : R.int(1, P), method = R.pick(["cash", "bank"]);
        const pay = { cash: [{ amount, method, bankId: bindBank(method, false)?.id || "" }], cheques: [], endorse: [], rest: "open", installments: null, dueDate: "", left: P - amount };
        const inv = await issueInvoice({ kind: "sale_return", day, accountId: orig.accountId, lines, opts: orig.opts, pay, originalId: orig.id, label: kind });
        if (inv) accepted(kind);
        if (inv) for (const l of lines) orig.returned.set(l.originLineId, (orig.returned.get(l.originLineId) || 0) + l.qty);
        return;
      }
      case "fatura-iptal": {
        const inv = R.pick([...M.invoices.values()].filter(x => !(x.planId && M.plans.get(x.planId)?.status === "closed")));
        if (!inv) return;
        const force = R.chance(0.5), cashForce = R.chance(0.5);
        const kk = k7(inv.status === "issued" ? inv.cashRows.filter(row => row.bankId).map(row => ({ bankId: row.bankId, cents: row.kind === "in" ? -row.amount : row.amount, date: row.date })) : [], inv.date);
        const r = await api("POST", `/api/workspace/invoices/${inv.id}/cancel`, { reason: "Motor iptal", force, cashForce, ...(kk.negativeOk ? { negativeOk: true } : {}) });
        const want = cancelRejection(inv, { force, cashForce, bankBlocked: kk.negative && !(kk.negativeOk || cashForce) });
        if (want) return expectReject(r, want, `${kind}/${inv.kind}`);
        mustOk(r, kind);
        await applyCancel(inv, r.data);
        return;
      }
      case "fatura-taslak": {
        // Taslak deftere yazmaz; günü gelince kesilir ya da silinir.
        const draft = R.pick([...M.drafts.values()]);
        if (draft && R.chance(0.6)) {
          M.drafts.delete(draft.id);
          if (R.chance(0.3)) { mustOk(await api("DELETE", `/api/workspace/invoices/${draft.id}`), kind); return; }
          const pay = { cash: [], cheques: [], endorse: [], rest: "open", installments: null, dueDate: "", left: draft.calc.tryPayable };
          const force = R.chance(0.5);
          const r = await api("POST", `/api/workspace/invoices/${draft.id}/issue`, { issueDate: day, payment: { rest: "open" }, force });
          const want = invoiceRejection({ kind: "sale", day, lines: draft.lines, pay, force, cashForce: false, accountId: draft.accountId, series: "paper" });
          if (want) { M.drafts.set(draft.id, draft); return expectReject(r, want, `${kind}/kes`); }
          mustOk(r, kind);
          if (centsOf(r.data.tryPayable) !== draft.calc.tryPayable) throw Object.assign(new Error(`taslaktan kesilen ${r.data.number}: program ${r.data.tryPayable} · model ${tl(draft.calc.tryPayable)}`), { unexpected: true });
          await applyInvoice({ kind: "sale", day, accountId: draft.accountId, lines: draft.lines, calc: draft.calc, pay, data: r.data, opts: draft.opts, series: "paper" });
          return;
        }
        const lines = saleLines(R.int(1, 2));
        if (!lines.length) return;
        const opts = docOpts();
        const calc = modelInvoice(lines, opts);
        const r = await api("POST", "/api/workspace/invoices", { kind: "sale", status: "draft", accountId: cust.id, issueDate: day, currency: currencyOf(opts.rate6), rate: rateText(opts.rate6), pricesIncludeVat: opts.incl, discountRate: opts.disc, lines: lines.map(linePayload), payment: { rest: "open" } });
        mustOk(r, kind);
        M.drafts.set(r.data.id, { id: r.data.id, accountId: cust.id, lines, opts, calc });
        return;
      }
      case "cek-tahsil": {
        const c = R.pick([...M.cheques.values()].filter(x => x.direction === "in" && x.status === "portfolio"));
        if (!c) return;
        // Bankaya Tahsile Ver (plan §3.14): tahsildeki evrak yalnız kaydın hesabına havaleyle tahsil edilir (hesap ön seçili: gönderilmese de
        // o hesap); nakit 400 cheque-deposited-method.
        if (c.deposit && R.chance(0.15)) {
          const r = await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "collect", date: day, method: "cash" });
          return expectReject(r, "cheque-deposited-method", `${kind}/tahsilde-nakit`);
        }
        const method = c.deposit ? "bank" : R.pick(["bank", "bank", "cash"]);
        const b = c.deposit ? banks.find(x => x.id === c.deposit.bankId) : bindBank(method);
        const body = c.deposit ? (R.chance(0.5) ? { bankAccountId: b.id } : {}) : b ? { bankAccountId: b.id, similarOk: true } : {};
        const r = await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "collect", date: day, method, ...body, ...(c.deposit ? { similarOk: true } : {}) });
        mustOk(r, kind);
        c.status = "collected";
        c.events += 1;
        M.kasa[method] += c.amount;
        M.chqCash.push({ chequeId: c.id, kind: "in", amount: c.amount, method, date: day, bankId: b?.id || "" });
        return;
      }
      case "cek-ode": {
        const c = R.pick([...M.cheques.values()].filter(x => x.direction === "out" && x.status === "pending"));
        if (!c) return;
        const method = R.pick(["bank", "bank", "cash"]);
        const force = R.chance(0.5);
        // 2.1.0: verilen çek ödemesi havale %60 bir hesaba bağlı (bankadan çıkış; K7).
        const b = bindBank(method);
        const kk = k7(b ? [{ bankId: b.id, cents: -c.amount, date: day }] : [], day);
        const r = await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "pay", date: day, method, cashForce: force, ...boundBody(b, kk.negativeOk) });
        if (negative(r, [[method, c.amount, day]], force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        c.status = "paid";
        c.events += 1;
        M.kasa[method] -= c.amount;
        M.chqCash.push({ chequeId: c.id, kind: "out", amount: c.amount, method, date: day, bankId: b?.id || "" });
        return;
      }
      case "cek-geri-al": {
        // 2.1.0: son tahsil/ödeme işlemini geri al (Çek/Senet kartı → Geri Al). Bağlı tahsilin geri alınması hesaptan para çıkarır (K7);
        // kilitli dönemdeki işlem geri alınmaz (409). Faturayla gelen çekin yalnız tahsil/ödeme olayı (ilk olay değil) geri alınır.
        const row = R.pick(M.chqCash.filter(x => M.cheques.get(x.chequeId) && ["collected", "paid"].includes(M.cheques.get(x.chequeId).status)));
        if (!row) return;
        const c = M.cheques.get(row.chequeId);
        const kk = k7(row.bankId && row.kind === "in" ? [{ bankId: row.bankId, cents: -row.amount, date: row.date }] : [], row.date);
        const r = await api("POST", `/api/workspace/cheques/${c.id}/undo`, kk.negativeOk ? { negativeOk: true } : {});
        if (!open(row.date)) return expectReject(r, "period-locked", kind);
        if (kk.negative && !kk.negativeOk) return expectReject(r, "cash-negative", kind);
        if (r.status !== 200 && row.method === "cash" && row.kind === "in") return expectReject(r, ["cash-negative", "cash-blocked"], kind);
        mustOk(r, kind);
        c.status = c.direction === "in" ? "portfolio" : "pending";
        c.events -= 1;
        M.kasa[row.method] -= row.kind === "in" ? row.amount : -row.amount;
        M.chqCash.splice(M.chqCash.indexOf(row), 1);
        return;
      }
      case "pos-tahsil": {
        if (!posTerminal) return;
        const installments = R.pick([1, 1, 1, 3]);
        const amount = moneyCents(installments === 3 ? 30 : 10, 20000);
        const r = await api("POST", `/api/workspace/accounts/${cust.id}/entries`, { kind: "in", amount: tl(amount), method: "card", posId: posTerminal.id, installments, note: `POS T${seed}`, date: day, similarOk: true });
        mustOk(r, kind);
        cariAdd(cust.id, -amount);
        M.kasa.card += amount;
        const entry = { id: r.data.entryId, accountId: cust.id, kind: "in", amount, method: "card", date: day, bankId: posTerminal.id, pos: true };
        M.entries.push(entry);
        const sale = await posSaleOf(entry.id);
        const model = posModel(amount, installments);
        if (!sale || sale.grossMinor !== amount || sale.commissionMinor !== model.commission || sale.items.length !== installments) throw posMismatch(`satış ${tl(amount)} ${installments} taksit: program ${sale ? `${tl(sale.grossMinor)}/${tl(sale.commissionMinor)}/${sale.items.length}` : "yok"} · model ${tl(amount)}/${tl(model.commission)}/${installments}`);
        const items = model.items.map((item, i) => ({ ...item, valueDate: sale.items[i].valueDate, settled: false, refunded: 0 }));
        for (const item of items) {
          const at = sale.items.find(x => x.seq === item.seq);
          if (at.grossMinor !== item.gross || at.commissionMinor !== item.commission) throw posMismatch(`kalem ${item.seq}: program ${tl(at.grossMinor)}/${tl(at.commissionMinor)} · model ${tl(item.gross)}/${tl(item.commission)}`);
          if (at.valueDate < day) throw posMismatch(`kalem ${item.seq} valörü (${at.valueDate}) satıştan (${day}) önce`);
          const date = posSettleDate(item.valueDate);
          if (date) {
            posVoucher(date, { gross: item.gross, commission: item.commission, sign: -1 });
            item.settled = date;
          }
          if (Boolean(date) !== (at.status === "settled")) throw posMismatch(`kalem ${item.seq} (${item.valueDate}): program ${at.status} · model ${date ? "settled" : "pending"}`);
        }
        M.posSales.push({ entry, saleId: sale.id, gross: amount, refunded: 0, items });
        return;
      }
      case "pos-iade": {
        const sale = R.pick(M.posSales.filter(x => x.gross - x.refunded > 0 && x.entry.date <= day));
        if (!sale) return;
        const amount = R.int(1, sale.gross - sale.refunded);
        const r = await api("POST", `/api/workspace/accounts/${sale.entry.accountId}/entries`, { kind: "out", amount: tl(amount), method: "card", posId: posTerminal.id, posRefundOf: sale.saleId, note: `POS İadesi T${seed}`, date: day, similarOk: true });
        mustOk(r, kind);
        cariAdd(sale.entry.accountId, amount);
        M.kasa.card -= amount;
        const entry = { id: r.data.entryId, accountId: sale.entry.accountId, kind: "out", amount, method: "card", date: day, bankId: posTerminal.id, pos: true };
        M.entries.push(entry);
        // Dağıtım: bekleyen satış kalemlerine sondan başa (kalemin kalan brütü kadar), artanı iade valörüne.
        let left = amount;
        const parts = [];
        for (const item of [...sale.items].reverse()) {
          if (left <= 0 || item.settled) continue;
          const take = Math.min(left, item.gross - item.refunded);
          if (take <= 0) continue;
          parts.push({ seq: item.seq, gross: take, valueDate: item.valueDate });
          item.refunded += take;
          left -= take;
        }
        const r2 = await api("GET", `/api/workspace/bank/pos/sales?row=${encodeURIComponent(`account_entries:${entry.id}`)}`);
        const refund = (r2.data?.sales || [])[0];
        if (!refund || refund.kind !== "refund" || refund.origin?.id !== sale.saleId || refund.grossMinor !== amount) throw posMismatch(`iade ${tl(amount)}: program ${refund ? `${refund.kind} ${tl(refund.grossMinor)} asıl ${refund.origin?.id}` : "yok"}`);
        const programParts = refund.items.filter(x => x.seq > 0).map(x => [x.seq, x.grossMinor]).sort((a, b) => a[0] - b[0]);
        const modelParts = parts.map(x => [x.seq, x.gross]).sort((a, b) => a[0] - b[0]);
        if (JSON.stringify(programParts) !== JSON.stringify(modelParts)) throw posMismatch(`iade dağıtımı: program ${JSON.stringify(programParts)} · model ${JSON.stringify(modelParts)}`);
        const rest = refund.items.find(x => x.seq === 0);
        if (Boolean(rest) !== left > 0 || (rest && rest.grossMinor !== left)) throw posMismatch(`iade artanı: program ${rest ? tl(rest.grossMinor) : "yok"} · model ${tl(left)}`);
        if (rest) {
          const date = posSettleDate(rest.valueDate);
          if (date) posVoucher(date, { gross: left, commission: 0, sign: 1 });
          if (Boolean(date) !== (rest.status === "settled")) throw posMismatch(`iade kalemi (${rest.valueDate}): program ${rest.status} · model ${date ? "settled" : "pending"}`);
        }
        sale.refunded += amount;
        return;
      }
      case "pos-sil": {
        const sale = R.pick(M.posSales);
        if (!sale) return;
        const r = await api("DELETE", `/api/workspace/accounts/${sale.entry.accountId}/entries/${sale.entry.id}`);
        if (!open(sale.entry.date)) return expectReject(r, "period-locked", kind);
        if (sale.refunded > 0) return expectReject(r, "pos-has-refunds", kind);
        if (sale.items.some(item => item.settled && !open(item.settled))) return expectReject(r, "pos-settled", kind);
        mustOk(r, kind);
        // Bankaya geçmiş kalemlerin gün fişi kendi tarihiyle ters kaydedilir (108 +brüt, dış payı komisyon; Ziraat −net); satır silinir (void).
        for (const item of sale.items) if (item.settled) posVoucher(item.settled, { gross: item.gross, commission: item.commission, sign: 1, reversal: true });
        cariAdd(sale.entry.accountId, sale.gross);
        M.kasa.card -= sale.gross;
        M.entries.splice(M.entries.indexOf(sale.entry), 1);
        M.posSales.splice(M.posSales.indexOf(sale), 1);
        return;
      }
      case "cek-tahsile-ver": {
        // Bankaya Tahsile Ver (plan §3.14): portföydeki alınan çek/senet bir vadesiz hesaba; para hareketi yok (101.01 → 101.02). Kapalı dönemde
        // 409 period-locked. İz 2.6 (2.2.0): yalnız evrak türünün işareti ("Çek Kullan" / "Senet Kullan") olan hesaba. İşaret istekten hemen önce
        // açılır, sonra kapanır: verilen çek (alış faturası) tek "Çek Kullan" hesabına kendiliğinden bağlanmasın (modelin hesapsız ödemesi) ve
        // tahsildeki evrakın tahsil, geri alma ve karşılıksızı işareti kalkmış hesapta koşsun (yalnız YENİ tahsile verme işarete bağlıdır).
        // Hesapsız istek: iki hesap işaretliyken 400 bank-account-required; işaretsiz hesaba istek 400 bank-account-flag.
        const c = R.pick([...M.cheques.values()].filter(x => x.direction === "in" && x.status === "portfolio" && !x.deposit && x.date <= day));
        if (!c || !banks.length) return;
        const b = R.pick(banks);
        const omit = banks.length > 1 && R.chance(0.1);
        const flag = c.instrument === "note" ? "useNote" : "useCheque";
        const flagged = omit ? banks : [b];
        const setFlag = async value => {
          for (const x of flagged) {
            const f = await api("PUT", `/api/workspace/bank/accounts/${x.id}`, { [flag]: value });
            if (f.status !== 200) throw Object.assign(new Error(`${kind}: ${flag} ${value ? "işaretlenemedi" : "kaldırılamadı"} ${f.status} ${f.text}`), { unexpected: true });
          }
        };
        await setFlag(true);
        try {
          const other = banks.find(x => !flagged.includes(x));
          if (other) {
            const wrong = await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "bank-deposit", date: day, bankAccountId: other.id });
            expectReject(wrong, open(day) ? "bank-account-flag" : "period-locked", `${kind}/işaretsiz`);
          }
          const r = await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "bank-deposit", date: day, ...(omit ? {} : { bankAccountId: b.id }) });
          if (!open(day)) return expectReject(r, "period-locked", kind);
          if (omit) return expectReject(r, "bank-account-required", `${kind}/hesapsız`);
          mustOk(r, kind);
          if (!r.data?.id) throw Object.assign(new Error(`${kind}: yanıtta evrak yok ${r.text}`), { unexpected: true });
          c.deposit = { bankId: b.id, date: day };
          c.deposited = true;
          // İkinci kez: 409 cheque-deposited (hiçbir şey yazılmaz).
          if (R.chance(0.2)) expectReject(await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "bank-deposit", date: day, bankAccountId: b.id }), "cheque-deposited", `${kind}/iki-kez`);
          return;
        } finally {
          await setFlag(false);
        }
      }
      case "cek-bankadan-geri-al": {
        const c = R.pick([...M.cheques.values()].filter(x => x.direction === "in" && x.status === "portfolio" && x.deposit));
        if (!c) return;
        const r = await api("POST", `/api/workspace/cheques/${c.id}/actions`, { action: "bank-withdraw", date: day });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        mustOk(r, kind);
        c.deposit = null;
        return;
      }
      case "kayit-tahsil": {
        // 2.1.0: kayıt (detay kartı) tahsilatı — nakit, POS ya da havale (%60 bir hesaba bağlı). Cariye yazmaz.
        const method = R.pick(["cash", "bank", "bank", "card"]);
        const amount = moneyCents(1, 20000);
        const b = bindBank(method);
        const key = `KAYIT-${seed}-${R.int(1, 25)}`;
        const r = await api("POST", `/api/workspace/cases/${encodeURIComponent(key)}/payments`, { amount: tl(amount), date: day, method, caseTitle: `Kayıt ${key}`, note: `Motor T${seed}`, ...boundBody(b) });
        mustOk(r, kind);
        M.kasa[method] += amount;
        M.payments.push({ id: r.data.id, amount, method, date: day, bankId: b?.id || "" });
        return;
      }
      case "kayit-duzelt": {
        const e = pickOpen(M.payments);
        if (!e) return;
        const amount = moneyCents(1, 20000);
        const force = R.chance(0.5);
        // Yol ve hesap aynı; tutar değişir. Nakitte Kasa, bağlıda hesap bazında (K7) azalan etki sorulur.
        const kk = k7(e.bankId ? [{ bankId: e.bankId, cents: amount - e.amount, date: e.date }] : [], e.date);
        const r = await api("PUT", `/api/workspace/payments/${e.id}`, { amount: tl(amount), date: e.date, method: e.method, note: "Düzeltildi", cashForce: force, ...(e.bankId ? { bankAccountId: e.bankId } : {}), ...(kk.negativeOk ? { negativeOk: true } : {}) });
        if (e.method === "cash" && negative(r, changeOuts({ method: "cash", cents: e.amount }, { method: "cash", cents: amount }, e.date), force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        M.kasa[e.method] += amount - e.amount;
        e.amount = amount;
        return;
      }
      case "kayit-sil": {
        const e = pickOpen(M.payments);
        if (!e) return;
        const force = R.chance(0.5);
        const kk = k7(e.bankId ? [{ bankId: e.bankId, cents: -e.amount, date: e.date }] : [], e.date);
        const query = [force ? "cashForce=1" : "", kk.negativeOk ? "negativeOk=1" : ""].filter(Boolean).join("&");
        const r = await api("DELETE", `/api/workspace/payments/${e.id}${query ? `?${query}` : ""}`);
        if (e.method === "cash" && negative(r, [["cash", e.amount, e.date]], force, kind)) return;
        if (kk.negative && !(kk.negativeOk || force)) return expectReject(r, "cash-negative", kind);
        mustOk(r, kind);
        M.kasa[e.method] -= e.amount;
        M.payments.splice(M.payments.indexOf(e), 1);
        return;
      }
      case "fatura-acid": {
        // Kasıtlı yarıda kalan işlem: önce stok/cari/Kasa satırları yazılır, sonra bir adım düşer → tamamı geri alınmalı
        // (yetim kayıt yok; model değişmez, doğrulama bunu her tablo için ölçer).
        const which = R.pick(["stok", "kasa", "cek"]);
        if (which === "stok") {
          const lines = saleLines(3, { services: false });
          if (lines.length < 2) return;
          const last = lines.at(-1);
          last.qty = Math.max(1000, M.stok.get(last.itemId) + R.int(1, 5) * 1000);
          const opts = docOpts();
          const calc = modelInvoice(lines, opts);
          const pay = paymentFor("sale", calc.tryPayable, day, cust.id);
          return void (await issueInvoice({ kind: "sale", day, accountId: cust.id, lines, opts, pay, force: false, label: `${kind}/stok` }));
        }
        if (which === "kasa") {
          const method = R.pick(METHOD_ORDER.filter(m => policy[m] !== "off")) || "cash";
          const need = Math.max(0, Math.min(balAt(method, day), balAt(method, ""))) + R.int(1, 5000) * 100;
          const it = R.pick(items);
          const lines = [{ itemId: it.id, name: "", qty: 1000, price4: need * 100, disc: 0, vat: 20, whCode: "", wh: null, account: "153", goods: true }];
          const opts = { incl: false, disc: 0, stop: 0, rate6: 1_000_000 };
          const calc = modelInvoice(lines, opts);
          const pay = { cash: [{ amount: need, method }], cheques: [], endorse: [], rest: "open", installments: null, dueDate: "", left: calc.tryPayable - need };
          return void (await issueInvoice({ kind: "purchase", day, accountId: R.pick(suppliers).id, lines, opts, pay, cashForce: false, number: `A${seed}-${++counters.purchase}`, label: `${kind}/kasa` }));
        }
        // Çek: aynı seri/banka/türde ikinci evrak işlemin en sonunda (stok, cari, Kasa yazıldıktan sonra) reddedilir.
        const twin = R.pick([...M.cheques.values()].filter(c => c.direction === "in"));
        if (!twin || !open(day)) return;
        const lines = saleLines(2);
        if (!lines.length) return;
        const opts = docOpts();
        const calc = modelInvoice(lines, opts);
        const cashPart = Math.floor(calc.tryPayable / 3);
        const chequePart = Math.max(1, Math.floor(calc.tryPayable / 3));
        if (cashPart + chequePart > calc.tryPayable) return;
        const pay = { cash: cashPart ? [{ amount: cashPart, method: "cash" }] : [], cheques: [{ instrument: twin.instrument, amount: chequePart, dueDate: addDays(day, 30), serialNo: twin.serialNo, bank: twin.bank }], endorse: [], rest: "installments", installments: { count: 3, firstDue: addDays(day, 10) }, dueDate: "", left: calc.tryPayable - cashPart - chequePart };
        const body = { kind: "sale", accountId: cust.id, issueDate: day, currency: currencyOf(opts.rate6), rate: rateText(opts.rate6), pricesIncludeVat: opts.incl, discountRate: opts.disc, lines: lines.map(linePayload), payment: paymentPayload(pay), force: true };
        const r = await api("POST", "/api/workspace/invoices", body);
        const want = invoiceRejection({ kind: "sale", day, lines, pay, force: true, cashForce: true, accountId: cust.id, series: "paper" });
        return expectReject(r, want || ["cheque-duplicate"], `${kind}/cek`);
      }
      case "fatura-bagli": {
        // Faturadan gelen stok hareketi ve cari satırı kendi ekranından silinmez/düzeltilmez (409 invoice-linked).
        const inv = R.pick(issuedInvoices(x => x.moves.length));
        if (!inv) return;
        const m = R.pick(inv.moves);
        const codes = open(inv.date) ? ["invoice-linked"] : ["period-locked", "invoice-linked"];
        expectReject(await api("DELETE", `/api/workspace/stock/${m.itemId}/moves/${m.id}?cashForce=1`), codes, `${kind}/stok-sil`);
        expectReject(await api("PUT", `/api/workspace/stock/${m.itemId}/moves/${m.id}`, { qty: "1", unitPrice: "1", force: true, cashForce: true }), codes, `${kind}/stok-duzelt`);
        const acc = (await api("GET", `/api/workspace/accounts/${inv.accountId}`)).data;
        const e = (acc.entries || []).find(x => x.source === "invoice" && x.sourceId === inv.id);
        if (!e) throw Object.assign(new Error(`fatura ${inv.number}: cari kartında fatura satırı yok`), { unexpected: true });
        expectReject(await api("DELETE", `/api/workspace/accounts/${inv.accountId}/entries/${e.id}?cashForce=1`), codes, `${kind}/cari-sil`);
        return;
      }
      case "fatura-hatasi": {
        // Saha hataları: her biri reddedilmeli ve hiçbir iz bırakmamalı (doğrulama her tabloyu modelle karşılaştırır).
        const which = R.pick(["tarih-ileri", "tarih-gecersiz", "tarih-bos", "taksit-vade", "acik-vade", "cek-vade", "odeme-asim", "iade-asim", "iade-once", "iade-iptal", "kronoloji", "mukerrer", "taksit-alis", "cek-iade", "ciro-yanlis", "iptal-iki-kez", "kalem-yok", "kdv-yanlis"]);
        const lines = saleLines(1, { services: false });
        if (!lines.length) return;
        const base = { kind: "sale", accountId: cust.id, issueDate: day, lines: lines.map(linePayload), payment: { rest: "open" }, force: true };
        const P = modelInvoice(lines, {}).tryPayable;
        const post = (body, codes) => api("POST", "/api/workspace/invoices", { ...base, ...body }).then(r => expectReject(r, codes, `${kind}/${which}`));
        if (which === "tarih-ileri") return post({ issueDate: addDays(T, R.int(1, 60)) }, ["date-future"]);
        if (which === "tarih-gecersiz") return post({ issueDate: R.pick(["2026-02-30", "2026-13-01", "31.12.2026", "abc"]) }, ["issueDate"]);
        if (which === "tarih-bos") return post({ issueDate: R.pick(["", "   "]) }, ["issueDate"]);
        if (which === "taksit-vade") return post({ payment: { rest: "installments", installments: { count: 3, firstDue: addDays(day, -R.int(1, 30)) } } }, ["due-before-start"]);
        if (which === "acik-vade") return post({ payment: { rest: "open", dueDate: addDays(day, -R.int(1, 30)) } }, ["due-before-start"]);
        if (which === "cek-vade") return post({ payment: { cheques: [{ amount: 1, dueDate: addDays(day, -R.int(1, 30)), serialNo: `X${seed}-${++counters.serial}`, bank: "Ziraat" }], rest: "open" } }, ["cheque-due-before-issue"]);
        if (which === "odeme-asim") return post({ payment: { cash: [{ amount: (P + R.int(1, 50000)) / 100, method: "cash" }], rest: "open" } }, ["payment-exceeds"]);
        if (which === "kalem-yok") return post({ lines: [] }, ["lines"]);
        if (which === "kdv-yanlis") return post({ lines: [{ ...linePayload(lines[0]), vatRate: R.pick([8, 18, 5, -1]) }] }, ["vatRate"]);
        if (which === "taksit-alis") return post({ kind: "purchase", accountId: R.pick(suppliers).id, number: `HATA-${seed}-${R.int(1, 1e6)}`, payment: { rest: "installments", installments: { count: 2, firstDue: day } } }, ["payment.rest", "Taksitlendirme"]);
        if (which === "mukerrer") {
          const twin = R.pick(issuedInvoices(x => x.kind === "purchase"));
          if (!twin || !open(day)) return;
          return post({ kind: "purchase", accountId: twin.accountId, number: twin.number, lines: purchaseLines(1).map(linePayload), payment: { rest: "open" } }, ["invoice-duplicate"]);
        }
        if (which === "kronoloji") {
          const latest = latestOf("paper");
          if (!latest) return;
          const d = addDays(latest, -R.int(1, 10));
          if (!open(d) || d < D0) return;
          // d geçen yıla düştüyse program o yılın serisine bakar (N5): orada d'den geç belge varsa yine "chronology"; yoksa belge DOĞRU olarak
          // geçen yılın serisinden kesilir — saha hatası değildir, denenmez (2.4.8 MZ; ürün tarafı test/fatura-244-numara-tarih-onay.test.mjs "3 yıl
          // dönümü"). Sayaçlar yıl dönümü testinin ön koşul kanıtıdır (ders 20).
          if (d.slice(0, 4) !== latest.slice(0, 4)) {
            if (!(lastOf("paper", d) > d)) return void (report.yilDonumu.kronolojiOncekiYilKabul += 1);
            report.yilDonumu.kronolojiOncekiYilRet += 1;
          }
          return post({ issueDate: d }, ["chronology"]);
        }
        if (which === "iptal-iki-kez") {
          const inv = R.pick([...M.invoices.values()].filter(x => x.status === "cancelled"));
          if (!inv) return;
          return expectReject(await api("POST", `/api/workspace/invoices/${inv.id}/cancel`, { reason: "İkinci iptal", force: true, cashForce: true }), ["invoice-cancelled"], `${kind}/${which}`);
        }
        if (which === "ciro-yanlis") {
          const c = R.pick([...M.cheques.values()].filter(x => x.direction === "in" && x.status !== "portfolio"));
          if (!c) return;
          return post({ kind: "purchase", accountId: R.pick(suppliers).id, number: `HATA-${seed}-${R.int(1, 1e6)}`, lines: purchaseLines(1).map(l => linePayload({ ...l, price4: Math.max(l.price4, c.amount * 200) })), payment: { endorse: [c.id], rest: "open" } }, ["cheque-not-in-portfolio"]);
        }
        const orig = R.pick(issuedInvoices(x => x.kind === "sale" && x.lines.some(l => l.qty - (x.returned.get(l.lineId) || 0) > 0)));
        if (which === "iade-iptal") {
          const dead = R.pick([...M.invoices.values()].filter(x => x.kind === "sale" && x.status === "cancelled"));
          if (!dead) return;
          return post({ kind: "sale_return", originalId: dead.id, lines: dead.lines.slice(0, 1).map(l => ({ originLineId: l.lineId, qty: 0.001 })), payment: {} }, ["originalId"]);
        }
        if (!orig) return;
        if (which === "iade-asim") return post({ kind: "sale_return", originalId: orig.id, lines: returnLines(orig, { exceed: true }).map(l => ({ originLineId: l.originLineId, qty: l.qty / 1000 })), payment: {} }, ["return-exceeds"]);
        if (which === "iade-once") {
          if (orig.date <= D0) return;
          return post({ kind: "sale_return", originalId: orig.id, issueDate: addDays(orig.date, -R.int(1, 5)), lines: returnLines(orig).slice(0, 1).map(l => ({ originLineId: l.originLineId, qty: l.qty / 1000 })), payment: {} }, ["return-before-original"]);
        }
        if (which === "cek-iade") return post({ kind: "sale_return", originalId: orig.id, lines: returnLines(orig).slice(0, 1).map(l => ({ originLineId: l.originLineId, qty: l.qty / 1000 })), payment: { cheques: [{ amount: 1, dueDate: day, serialNo: "Z1", bank: "Ziraat" }] } }, ["payment.cheques", "çek/senet"]);
        return;
      }
      // ---------- v2.1.0 Banka Fişi (Aşama 4) ----------
      case "banka-fis": {
        const b = R.pick(banks);
        const type = R.pick(BANK_TYPES);
        const amount = moneyCents(1, 4000);
        const { body, cents } = voucherBody(type, b, amount, day);
        // Saha hataları (%25): kilitli gün, ileri/boş/bozuk tarih, açılıştan önce, sıfır/eksi/bozuk tutar, olmayan hesap, tanınmayan tür.
        if (R.chance(0.25)) {
          const which = R.pick(["kilit", "ileri", "bos", "bozuk", "acilis-once", "sifir", "eksi", "metin", "hesap", "tur"]);
          if (which === "kilit") {
            if (!lock) return;
            const back = Math.min(20, Math.round((Date.parse(lock) - Date.parse(D0)) / 864e5));
            return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, date: addDays(lock, -R.int(0, back)) }), "period-locked", kind);
          }
          if (which === "ileri") return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, date: addDays(T, R.int(1, 30)) }), "date-future", kind);
          if (which === "bos") return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, date: "" }), "date-missing", kind);
          if (which === "bozuk") return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, date: R.pick(["2026-13-40", "31.12.2026", "abc", "2026-02-30"]) }), "date-invalid", kind);
          if (which === "acilis-once") return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, date: addDays(D0, -R.int(1, 10)) }), ["bank-before-opening", "period-locked"], kind);
          if (which === "sifir" || which === "eksi" || which === "metin") return void rejectedWith(await api("POST", "/api/workspace/bank/vouchers", { ...body, amount: which === "sifir" ? "0" : which === "eksi" ? "-5,00" : "on bin" }), 400, kind);
          if (which === "hesap") return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, accountId: `yok-${R.int(1, 1e6)}` }), [], kind);
          return void rejectedWith(await api("POST", "/api/workspace/bank/vouchers", { ...body, type: R.pick(["transfer_x", "", "opening", "reversal"]) }), 400, kind);
        }
        // K7: eksiye düşürecek çıkış onaysız 409 cash-negative (hiçbir şey yazılmaz); "Yine de Kaydet" geçer.
        const negative = bankGoesNegative([{ bankId: b.id, cents, date: day }], day);
        const negativeOk = negative && R.chance(0.6);
        if (negative && !negativeOk) return void expectReject(await api("POST", "/api/workspace/bank/vouchers", { ...body, similarOk: true }), "cash-negative", kind);
        const r = await api("POST", "/api/workspace/bank/vouchers", { ...body, similarOk: true, ...(negativeOk ? { negativeOk: true } : {}) });
        mustOk(r, kind);
        if (bankSigned(r.data) !== cents) throw Object.assign(new Error(`${kind} ${type} ${body.tax || ""}: İşlem Kartı banka etkisi ${tl(bankSigned(r.data))} · model ${tl(cents)}`), { unexpected: true });
        if (r.data.date !== day) throw Object.assign(new Error(`${kind}: fiş tarihi ${r.data.date} · istenen ${day}`), { unexpected: true });
        bankAdd({ id: r.data.id, bankId: b.id, type, date: day, cents, status: "active", voucher: true, body, feeTotal: type === "fee" ? -cents : 0 });
        return;
      }
      case "banka-ters": {
        // Saha hatası (%20): ters kaydı, ters kaydedilmişi ya da açılışı ters kaydetme → 409, hiçbir iz yok.
        if (R.chance(0.2)) {
          const wrong = R.pick(M.bankLines.filter(x => x.type === "reversal" || x.status === "reversed" || x.type === "opening"));
          if (!wrong) return;
          const code = wrong.type === "reversal" ? "bank-reversal-of-reversal" : wrong.type === "opening" ? "bank-event-opening" : "bank-already-reversed";
          return void expectReject(await api("POST", `/api/workspace/bank/events/${encodeURIComponent(wrong.id)}/reverse`, {}), code, kind);
        }
        const e = R.pick(M.bankLines.filter(x => x.status === "active" && x.voucher));
        if (!e) return;
        // K7: gelir fişinin ters kaydı hesabı eksiye düşürebilir.
        const negative = bankGoesNegative([{ bankId: e.bankId, cents: -e.cents, date: reversalDate(e) }], reversalDate(e));
        const negativeOk = negative && R.chance(0.6);
        if (negative && !negativeOk) return void expectReject(await api("POST", `/api/workspace/bank/events/${encodeURIComponent(e.id)}/reverse`, { reason: `Motor T${seed}` }), "cash-negative", kind);
        const r = await api("POST", `/api/workspace/bank/events/${encodeURIComponent(e.id)}/reverse`, { reason: `Motor T${seed}`, ...(negativeOk ? { negativeOk: true } : {}) });
        mustOk(r, kind);
        const date = reversalDate(e);
        if (r.data.reversal?.date !== date || bankSigned(r.data.reversal) !== -e.cents) throw Object.assign(new Error(`${kind}: ters kayıt ${r.data.reversal?.date} ${tl(bankSigned(r.data.reversal))} · model ${date} ${tl(-e.cents)} (kilit ${lock || "yok"})`), { unexpected: true });
        e.status = "reversed";
        bankAdd({ id: r.data.reversal.id, bankId: e.bankId, type: "reversal", date, cents: -e.cents, status: "active", feeTotal: -(e.feeTotal || 0) });
        return;
      }
      case "banka-duzelt": {
        const e = R.pick(M.bankLines.filter(x => x.status === "active" && x.voucher));
        if (!e) return;
        const b = R.chance(0.3) ? R.pick(banks) : banks.find(x => x.id === e.bankId);
        const amount = moneyCents(1, 4000);
        const given = R.chance(0.3) ? cur : "";
        const { body, cents } = voucherBody(e.type, b, amount, given);
        if (!given) delete body.date;
        // Saha hatası (%15): yeni tarih kilitli güne → 409 period-locked; eski fiş etkin kalır.
        if (lock && R.chance(0.15)) return void expectReject(await api("POST", `/api/workspace/bank/events/${encodeURIComponent(e.id)}/correct`, { ...body, date: lock }), "period-locked", kind);
        // Saha hatası (%10): türü değiştirmek → 400 bank-correct-type.
        if (R.chance(0.1)) return void expectReject(await api("POST", `/api/workspace/bank/events/${encodeURIComponent(e.id)}/correct`, { ...body, type: e.type === "other_in" ? "other_out" : "other_in" }), "bank-correct-type", kind);
        const back = reversalDate(e);
        const date = given || back;
        // K7: ters kayıt + yeni fiş birlikte (iki hesap olabilir).
        const negative = bankGoesNegative([{ bankId: e.bankId, cents: -e.cents, date: back }, { bankId: b.id, cents, date }], date);
        const negativeOk = negative && R.chance(0.6);
        if (negative && !negativeOk) return void expectReject(await api("POST", `/api/workspace/bank/events/${encodeURIComponent(e.id)}/correct`, body), "cash-negative", kind);
        const r = await api("POST", `/api/workspace/bank/events/${encodeURIComponent(e.id)}/correct`, { ...body, ...(negativeOk ? { negativeOk: true } : {}) });
        mustOk(r, kind);
        if (r.data.reversal?.date !== back || bankSigned(r.data.reversal) !== -e.cents) throw Object.assign(new Error(`${kind}: ters kayıt ${r.data.reversal?.date} ${tl(bankSigned(r.data.reversal))} · model ${back} ${tl(-e.cents)}`), { unexpected: true });
        if (r.data.next?.date !== date || bankSigned(r.data.next) !== cents) throw Object.assign(new Error(`${kind} ${e.type} ${body.tax || ""}: yeni fiş ${r.data.next?.date} ${tl(bankSigned(r.data.next))} · model ${date} ${tl(cents)}`), { unexpected: true });
        e.status = "reversed";
        bankAdd({ id: r.data.reversal.id, bankId: e.bankId, type: "reversal", date: back, cents: -e.cents, status: "active", feeTotal: -(e.feeTotal || 0) });
        bankAdd({ id: r.data.next.id, bankId: b.id, type: e.type, date, cents, status: "active", voucher: true, body: { ...body, date }, feeTotal: e.type === "fee" ? -cents : 0 });
        return;
      }
      // ---------- v2.1.0 Aşama 9: Bankalar Arası Transfer ----------
      case "banka-transfer": {
        if (banks.length < 2) return;
        const from = R.pick(banks);
        const to = banks.find(x => x.id !== from.id);
        const amount = moneyCents(1, 4000);
        const body = { accountId: from.id, toAccountId: to.id, amount: tl(amount), date: day, similarOk: true, channel: R.pick(["", "eft", "fast", "havale", "virman"]), description: `Transfer T${seed}` };
        let fee = 0;
        if (R.chance(0.4)) {
          const feeIn = R.int(1, 2500);
          const feeTax = R.pick(["bsmv_incl", "bsmv_excl", "none"]);
          Object.assign(body, { feeAmount: tl(feeIn), feeTax, feeType: R.pick(["eft", "fast", "havale"]) });
          // Bağımsız ücret hesabı (BSMV %5, yarım-yukarı): Dahil → matrah = ücret / 1,05, Hariç → ücret + ücret × %5, Yok → ücret.
          fee = feeTax === "bsmv_excl" ? feeIn + halfAway(feeIn * 50_000, 1_000_000) : feeIn;
        }
        // Saha hataları (%20): aynı hesap, ileri tarih, kilitli gün, 3 ondalık tutar, tanınmayan kanal → hiçbir şey yazılmaz.
        if (R.chance(0.2)) {
          const which = R.pick(["ayni", "ileri", "kilit", "ondalik", "kanal"]);
          if (which === "ayni") return void expectReject(await api("POST", "/api/workspace/bank/transfers", { ...body, toAccountId: from.id }), "bank-account-invalid", kind);
          if (which === "ileri") return void expectReject(await api("POST", "/api/workspace/bank/transfers", { ...body, date: addDays(T, R.int(1, 30)) }), "date-future", kind);
          if (which === "kilit") {
            if (!lock) return;
            return void expectReject(await api("POST", "/api/workspace/bank/transfers", { ...body, date: lock }), "period-locked", kind);
          }
          if (which === "ondalik") return void expectReject(await api("POST", "/api/workspace/bank/transfers", { ...body, amount: "1,005" }), "amount-precision", kind);
          return void expectReject(await api("POST", "/api/workspace/bank/transfers", { ...body, channel: "telgraf" }), "bank-channel", kind);
        }
        const out = amount + fee;
        const negative = bankGoesNegative([{ bankId: from.id, cents: -out, date: day }], day);
        const negativeOk = negative && R.chance(0.6);
        if (negative && !negativeOk) return void expectReject(await api("POST", "/api/workspace/bank/transfers", body), "cash-negative", kind);
        const r = await api("POST", "/api/workspace/bank/transfers", { ...body, ...(negativeOk ? { negativeOk: true } : {}) });
        mustOk(r, kind);
        const leg = ref => (r.data.lines || []).filter(line => line.role === "bank" && line.ref === ref).reduce((t, line) => t + (line.side === "D" ? 1 : -1) * Number(line.tryMinor), 0);
        if (leg(from.id) !== -out || leg(to.id) !== amount || Number(r.data.transfer?.feeMinor) !== fee) throw Object.assign(new Error(`${kind}: gönderen ${tl(leg(from.id))} · model ${tl(-out)}; alıcı ${tl(leg(to.id))} · model ${tl(amount)}; ücret ${r.data.transfer?.feeMinor} · model ${fee}`), { unexpected: true });
        if (r.data.date !== day) throw Object.assign(new Error(`${kind}: transfer tarihi ${r.data.date} · istenen ${day}`), { unexpected: true });
        bankAdd({ id: r.data.id, bankId: from.id, type: "transfer", date: day, cents: -out, status: "active", transfer: true, feePart: fee, feeTotal: fee });
        bankAdd({ id: r.data.id, bankId: to.id, type: "transfer", date: day, cents: amount, status: "active", transfer: true });
        return;
      }
      case "banka-transfer-ters": {
        const first = R.pick(M.bankLines.filter(x => x.transfer && x.type === "transfer" && x.status === "active"));
        if (!first) return;
        const legs = M.bankLines.filter(x => x.id === first.id);
        const date = reversalDate(first);
        // K7: ters kayıt alıcıyı azaltır (ve gönderene ücret dahil iade eder).
        const changes = legs.map(x => ({ bankId: x.bankId, cents: -x.cents, date }));
        const negative = bankGoesNegative(changes, date);
        const negativeOk = negative && R.chance(0.6);
        if (negative && !negativeOk) return void expectReject(await api("POST", `/api/workspace/bank/events/${encodeURIComponent(first.id)}/reverse`, { reason: `Motor T${seed}` }), "cash-negative", kind);
        const r = await api("POST", `/api/workspace/bank/events/${encodeURIComponent(first.id)}/reverse`, { reason: `Motor T${seed}`, ...(negativeOk ? { negativeOk: true } : {}) });
        mustOk(r, kind);
        const rev = r.data.reversal;
        const leg = ref => (rev?.lines || []).filter(line => line.role === "bank" && line.ref === ref).reduce((t, line) => t + (line.side === "D" ? 1 : -1) * Number(line.tryMinor), 0);
        if (rev?.date !== date || legs.some(x => leg(x.bankId) !== -x.cents)) throw Object.assign(new Error(`${kind}: ters kayıt ${rev?.date} ${legs.map(x => tl(leg(x.bankId))).join("/")} · model ${date} ${legs.map(x => tl(-x.cents)).join("/")}`), { unexpected: true });
        for (const x of legs) {
          x.status = "reversed";
          bankAdd({ id: rev.id, bankId: x.bankId, type: "reversal", date, cents: -x.cents, status: "active", transfer: true, feePart: x.feePart || 0, feeTotal: -(x.feeTotal || 0) });
        }
        return;
      }
      case "banka-benzer": {
        // Aynı iş günü, aynı hesap, aynı tür ve tutar: onaysız 409 bank-similar (hiçbir şey yazılmaz); "Yine de Kaydet" ile ikinci kayıt.
        const e = R.pick(M.bankLines.filter(x => x.status === "active" && x.voucher && x.body && open(x.body.date)));
        if (!e) return;
        const r1 = await api("POST", "/api/workspace/bank/vouchers", e.body);
        expectReject(r1, "bank-similar", kind);
        if (R.chance(0.4)) return;
        // K7: ikinci kayıt hesabı eksiye düşürecekse "Yine de Kaydet" de seçilir (Benzer İşlem denetimi eksi bakiyeden önce gelir).
        const r2 = await api("POST", "/api/workspace/bank/vouchers", { ...e.body, similarOk: true, ...(bankGoesNegative([{ bankId: e.bankId, cents: e.cents, date: e.body.date }], e.body.date) ? { negativeOk: true } : {}) });
        mustOk(r2, kind);
        if (bankSigned(r2.data) !== e.cents) throw Object.assign(new Error(`${kind}: ikinci kayıt ${tl(bankSigned(r2.data))} · model ${tl(e.cents)}`), { unexpected: true });
        bankAdd({ id: r2.data.id, bankId: e.bankId, type: e.type, date: e.body.date, cents: e.cents, status: "active", voucher: true, body: e.body, feeTotal: e.type === "fee" ? -e.cents : 0 });
        return;
      }
      // ---------- 2.3.0 İz 1: Şüpheli Ticari Alacaklar (plan §3.11b; yalnız motorun kendi iki müşterisinde) ----------
      case "supheli-borc": {
        const c = R.pick(doubtfulCustomers);
        const amount = moneyCents(100, 20000);
        const r = await api("POST", `/api/workspace/accounts/${c.id}/entries`, { kind: "debt", amount: tl(amount), note: "Şüpheli borç", date: day });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        mustOk(r, kind);
        cariAdd(c.id, amount);
        M.entries.push({ id: r.data.entryId, accountId: c.id, kind: "debt", amount, method: "cash", date: day, bankId: "", doubtful: true });
        return;
      }
      case "supheli-tahsil": {
        // Nakit tahsilat: önce şüpheliden düşer (K3); artan 120'ye. Model olay listesine alacak satırı olarak girer.
        const c = R.pick(doubtfulCustomers);
        const balance = M.cari.get(c.id) || 0;
        if (balance <= 0) return;
        const amount = R.chance(0.25) ? balance + moneyCents(1, 500) : moneyCents(1, Math.max(1, Math.floor(balance / 100)));
        // Karar 15.10.2026 (plan §3.11b/2 (a)): %30 "Normal Cari Hesaba İşle" (doubtfulSkip) — satır 120'de kalır, modelde alacak satırı SAYILMAZ.
        // Tutar carinin şüpheli dışı borç bakiyesini (120 = kart − açık şüpheli) aşarsa 409 doubtful-normal-exceeds (hiçbir şey yazılmaz).
        const normal = R.chance(0.3);
        const r = await api("POST", `/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: tl(amount), method: "cash", note: normal ? "Şüpheli tahsilat (normal cari)" : "Şüpheli tahsilat", date: day, ...(normal ? { doubtfulSkip: true } : {}) });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        // Sınır yalnız AÇIK şüpheli kaydı (kalan > 0) varken: açık kayıt yoksa fazlası bugünkü gibi avans olur (plan §3.11b/2 (a) "Sınır").
        if (normal && doubtfulOpenOf(c.id) > 0 && amount > doubtfulRoom(c.id)) return expectReject(r, "doubtful-normal-exceeds", `${kind}/normal-aşım`);
        // S263 = C (BİLİNEN SINIR; program değişmez): aynı gün Şüpheliden Çıkar + yeni Şüpheliye Al, sonra tahsilat — K3 sırası tahsilatı çıkarılan kayda düşürüyor, kapı 409.
        if (!normal && r.status === 409 && r.code === "ledger-integrity" && String(r.full).includes("doubtful:balance") && sameDayReleaseReject(c.id, amount, day)) return expectReject(r, "ledger-integrity", `${kind}/S263-aynı-gün-çıkar-al`);
        await doubtfulDiag(kind, c.id, r);
        mustOk(r, kind);
        cariAdd(c.id, -amount);
        M.kasa.cash += amount;
        M.entries.push({ id: r.data.entryId, accountId: c.id, kind: "in", amount, method: "cash", date: day, bankId: "", doubtful: true });
        if (!normal) D.events.push({ kind: "credit", party: c.id, date: day, cents: amount, seq: ++D.seq });
        return;
      }
      case "supheli-al": {
        const c = R.pick(doubtfulCustomers);
        const room = doubtfulRoom(c.id);
        if (room <= 0) return;
        // %20: borç bakiyesini (− zaten şüphelideki) aşan tutar → 400 doubtful-exceeds-balance; hiçbir şey yazılmaz.
        const over = R.chance(0.2);
        // 2.4.8 (MZ yan bulgu): moneyCents(1, b) en çok b·100 + 99 kuruş verir → kalan < 1 TL (ya da kuruş kısmı küçük) iken tutar kalanı aşıyordu;
        // program doğru reddediyordu, motor başarı bekliyordu (tohum 12, işlem 1130). Kırpma rastgele çekimleri DEĞİŞTİRMEZ (moneyCents yine çağrılır).
        const amount = over ? room + moneyCents(1, 100) : R.chance(0.5) ? room : Math.min(room, moneyCents(1, Math.max(1, Math.floor(room / 100))));
        const reason = R.pick(["lawsuit", "enforcement", "other"]);
        const r = await api("POST", `/api/workspace/accounts/${c.id}/doubtful`, { amount: tl(amount), date: day, reason, note: `Şüpheli ${reason}` });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        if (over) return expectReject(r, "doubtful-exceeds-balance", `${kind}/aşım`);
        mustOk(r, kind);
        if (!r.data?.record?.id) throw Object.assign(new Error(`${kind}: yanıtta kayıt yok ${r.text}`), { unexpected: true });
        // S-258-11 = A (2.5.8, kullanıcı): aynı gün şüpheliye almadan ÖNCE girilmiş ödeme şüpheliden düşmez; o ana kadar başka bir şüpheli kayıttan düşmüş ödeme o kaydındır.
        const { collected } = doubtfulModel();
        D.events = D.events.filter(e => !(e.kind === "credit" && !e.target && e.party === c.id && e.date === day && !collected.get(e)));
        D.events.push({ kind: "take", party: c.id, date: day, cents: amount, id: r.data.record.id, seq: ++D.seq });
        D.records.set(r.data.record.id, { id: r.data.record.id, party: c.id, date: day, cents: amount, provisions: [], writeOffs: 0, closedDate: "" });
        return;
      }
      case "supheli-karsilik": {
        const dm = doubtfulModel();
        const rec = R.pick([...D.records.values()].filter(x => dm.records.get(x.id) && !dm.records.get(x.id).closed));
        if (!rec) return;
        const s = dm.records.get(rec.id);
        const room = s.remaining - s.provision;
        const over = R.chance(0.2) || room <= 0;
        // 2.4.8 (MZ yan bulgu): moneyCents(1, b) en çok b·100 + 99 kuruş verir → kalan < 1 TL (ya da kuruş kısmı küçük) iken tutar kalanı aşıyordu;
        // program doğru reddediyordu, motor başarı bekliyordu (tohum 12, işlem 1130). Kırpma rastgele çekimleri DEĞİŞTİRMEZ (moneyCents yine çağrılır).
        const amount = over ? room + moneyCents(1, 100) : R.chance(0.5) ? room : Math.min(room, moneyCents(1, Math.max(1, Math.floor(room / 100))));
        const r = await api("POST", `/api/workspace/accounts/${rec.party}/doubtful/${rec.id}/provision`, { amount: tl(amount), date: day, note: "Karşılık" });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        if (over) return expectReject(r, "doubtful-provision-exceeds", `${kind}/aşım`);
        mustOk(r, kind);
        const pid = r.data?.record?.provisions?.at(-1)?.id || "";
        D.events.push({ kind: "provision", party: rec.party, date: day, cents: amount, recordId: rec.id, seq: ++D.seq });
        rec.provisions.push({ id: pid, date: day, cents: amount });
        return;
      }
      case "supheli-degersiz": {
        const dm = doubtfulModel();
        const rec = R.pick([...D.records.values()].filter(x => dm.records.get(x.id) && !dm.records.get(x.id).closed));
        if (!rec) return;
        const s = dm.records.get(rec.id);
        const over = R.chance(0.15);
        // Kırpma karşılıktakiyle aynı (2.4.8 MZ): kalan 1 TL'nin altındayken 1 TL deneniyor, programın doğru reddi fark sayılıyordu (tohum 51 × 3.000, işlem 2314: kalan 0,58).
        const amount = over ? s.remaining + moneyCents(1, 100) : R.chance(0.5) ? s.remaining : Math.min(s.remaining, moneyCents(1, Math.max(1, Math.floor(s.remaining / 100))));
        const r = await api("POST", `/api/workspace/accounts/${rec.party}/doubtful/${rec.id}/write-off`, { amount: tl(amount), date: day, note: "Değersiz" });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        // S264 = A (UD turu 3) yalnız o günün BAĞLI (faturaya bağlı) payını sınıra geri sayar; motorun şüpheli müşterilerinin tahsilatı bağsızdır → sınır gün sonu kalanı (değişmedi).
        if (over) return expectReject(r, "doubtful-writeoff-exceeds", `${kind}/aşım`);
        mustOk(r, kind);
        cariAdd(rec.party, -amount);
        D.events.push({ kind: "credit", party: rec.party, date: day, cents: amount, target: rec.id, seq: ++D.seq });
        rec.writeOffs += 1;
        return;
      }
      case "supheli-cikar": {
        const dm = doubtfulModel();
        const closedOne = R.chance(0.15) ? R.pick([...D.records.values()].filter(x => dm.records.get(x.id)?.closed)) : null;
        const rec = closedOne || R.pick([...D.records.values()].filter(x => dm.records.get(x.id) && !dm.records.get(x.id).closed));
        if (!rec) return;
        const r = await api("POST", `/api/workspace/accounts/${rec.party}/doubtful/${rec.id}/release`, { date: day, note: "Çıkar" });
        if (!open(day)) return expectReject(r, "period-locked", kind);
        if (closedOne) return expectReject(r, "doubtful-closed", `${kind}/kapanmış`);
        mustOk(r, kind);
        D.events.push({ kind: "release", party: rec.party, date: day, recordId: rec.id, seq: ++D.seq });
        rec.closedDate = day;
        rec.closedCents = doubtfulModel().records.get(rec.id)?.releasedCents ?? 0;
        return;
      }
      case "supheli-sil": {
        // Sil (kayıt hatası): kayıt ve karşılıkları defterden düşer; değersiz satırı olan kayıt 409; kilitli günün kaydı 409. %30 hemen geri yükle.
        const rec = R.pick([...D.records.values()]);
        if (!rec) return;
        const r = await api("DELETE", `/api/workspace/accounts/${rec.party}/doubtful/${rec.id}`);
        await doubtfulDiag(kind, rec.party, r);
        const dates = [rec.date, rec.closedDate, ...rec.provisions.map(p => p.date)].filter(Boolean);
        if (dates.some(d => !open(d))) return expectReject(r, "period-locked", kind);
        if (rec.writeOffs > 0) return expectReject(r, "doubtful-has-writeoffs", `${kind}/değersizli`);
        const mine = e => e.id === rec.id || e.recordId === rec.id;
        // Silme çakışması (15.10.2026): silinen kaydın tahsilatları öbür kayıtlara kayar; daha önce çıkarılmış bir kaydın çıkarma tutarı değişir
        // ya da bir değersiz satırı kalana sığmaz hâle gelirse program 409 doubtful-delete-conflict (hiçbir şey yazılmaz).
        const sim = doubtfulModel(D.events.filter(e => !mine(e)));
        // Çıkarma başlığı toleransı (ürün doubtfulProblems close-amount): başlık ∈ [çıkarılan, çıkarılan + çıkarma günü düşen tahsilat].
        const headerOff = other => { const rel = sim.records.get(other.id); return !rel || other.closedCents < (rel.releasedCents ?? 0) || other.closedCents > (rel.releasedCents ?? 0) + (rel.collectedOnCloseDay || 0); };
        const offenders = [...D.records.values()].filter(other => other.id !== rec.id && other.closedDate && other.closedCents != null && headerOff(other));
        const conflict = sim.writeOffOverflow > 0 || offenders.length > 0;
        if (conflict) {
          // Teşhis: hangi koşul (değersiz taşması / çıkarma başlığı) ve program kayıtları — motor öngörüsü ürünle ayrışırsa nedeni görünsün.
          const detail = { writeOffOverflow: sim.writeOffOverflow, offenders: offenders.map(o => ({ id: o.id, closedDate: o.closedDate, closedCents: o.closedCents, sim: sim.records.get(o.id) })) };
          if (r.status === 200) {
            const list = await api("GET", `/api/workspace/accounts/${rec.party}/doubtful`);
            throw Object.assign(new Error(`${kind}/çakışma: reddedilmesi gerekirken kaydedildi (doubtful-delete-conflict)\n  benzetim: ${JSON.stringify(detail)}\n  program kayıtları (silme sonrası): ${JSON.stringify(list.data)}`), { unexpected: true });
          }
          return expectReject(r, "doubtful-delete-conflict", `${kind}/çakışma`);
        }
        mustOk(r, kind);
        const removed = D.events.filter(mine);
        D.events = D.events.filter(e => !mine(e));
        D.records.delete(rec.id);
        if (!R.chance(0.3)) return;
        const list = (await api("GET", "/api/admin/trash")).data || [];
        const item = (Array.isArray(list) ? list : []).find(x => x.kind === "doubtful" && x.ref === rec.id);
        if (!item) throw Object.assign(new Error(`${kind}: silinen şüpheli kaydı Silinenler'de yok (${rec.id})`), { unexpected: true });
        const r2 = await api("POST", "/api/admin/trash/restore", { id: item.id });
        // Geri yükleme: açık kayıt borç bakiyesini (− öbür açık şüpheli) aşıyorsa 409; çıkarılmış kayıt sınırsız. (Tarihler açık: yukarıda denendi.)
        // Ürün (headroom): geri yüklemeden SONRA 120 = kart − Σ açık kalan (geri yüklenen kaydın kalanı ayırmayla) < 0 ise 409 (tam tutar değil, kalan).
        const openAfter = [...doubtfulModel([...D.events, ...removed]).records.values()].filter(s => s.party === rec.party).reduce((sum, s) => sum + s.remaining, 0);
        if (!rec.closedDate && (M.cari.get(rec.party) || 0) - openAfter < 0) return expectReject(r2, "doubtful-exceeds-balance", `${kind}/geri-aşım`);
        mustOk(r2, `${kind}/geri`);
        D.events.push(...removed);
        D.records.set(rec.id, rec);
        return;
      }
      default:
        throw new Error(kind);
    }
  }

  // bank: false (altın test, v2.0.26'ya karşı): yalnız eski motorun işlemleri — rastgele sıra eski motorla birebir aynı kalır. 2.1.0'da eklenen
  // işlemler (yargıç: kart silme, geri yükleme; plan testleri: kayıt tahsilatı ve düzeltme/silmesi, çek işlemini geri alma) yalnız banka ekseniyle.
  const BANK_ERA = new Set(["kart-sil", "geri-yukle", "kayit-tahsil", "kayit-duzelt", "kayit-sil", "cek-geri-al", "cek-tahsile-ver", "cek-bankadan-geri-al"]);
  const IADE_YOLLARI = new Set(["fatura-pesin-taksit", "fatura-taksit-nakit-iade", "stok-nakit-iade", "stok-alis-iade"]);
  const WEIGHTS = [
    ["satis", 20], ["alim", 11], ["kasa", 9], ["cari", 11], ["taksit-tahsil", 11], ["kart", 6], ["iade", 5],
    ["kasa-duzelt", 3], ["kasa-sil", 2], ["cari-duzelt", 4], ["cari-sil", 2], ["hareket-duzelt", 3], ["hareket-sil", 2], ["taksit-sil", 3], ["kart-kapat", 2],
    // Yargıç ve Eleştirmen (2.1.0): taksit kartı silme (banka bağlıysa 409) ve Silinenler'den geri yükleme (K7, dönem kilidi).
    ["kart-sil", 2], ["geri-yukle", 2],
    // Saha hataları yüksek sıklıkta: her 100 işlemin ~17'si hatalı tarih, vade ya da kapalı dönem denemesi.
    ["tarih-hatasi", 8], ["vade-hatasi", 4], ["kilit-ihlali", 5],
    // Fatura (v2.0.15): kesme, iade, iptal, taslak, çek/senet; kasıtlı yarıda kalan işlemler ve saha hataları.
    ["fatura-satis", 14], ["fatura-alis", 9], ["fatura-iade", 6], ["fatura-iptal", 5], ["fatura-taslak", 3], ["cek-tahsil", 3], ["cek-ode", 3],
    ["fatura-acid", 4], ["fatura-hatasi", 9], ["fatura-bagli", 1],
    // 2.1.0 plan testleri: kayıt (detay kartı) tahsilatı ve düzeltme/silmesi; çek tahsil/ödemesini geri alma (bağlıda K7).
    ["kayit-tahsil", 4], ["kayit-duzelt", 2], ["kayit-sil", 2], ["cek-geri-al", 2],
    // Bankaya Tahsile Ver (plan §3.14): çek/senedi bankaya tahsile verme ve bankadan geri alma (tahsil cek-tahsil'de).
    ["cek-tahsile-ver", 3], ["cek-bankadan-geri-al", 1],
    // Banka Fişi (v2.1.0 Aşama 4): fiş (+ saha hataları), Ters Kaydet, Düzelt, Benzer İşlem.
    ["banka-fis", 7], ["banka-ters", 2], ["banka-duzelt", 2], ["banka-benzer", 1],
    // Bankalar Arası Transfer (v2.1.0 Aşama 9): transfer (+ saha hataları), Ters Kaydet.
    ["banka-transfer", 3], ["banka-transfer-ters", 1],
    // POS (2.2.0, Aşama 10–11): tahsilat (Tek Çekim / 3 taksit), POS İadesi (kısmi, asıl satışa bağlı), silme (void / gün fişi ters kaydı).
    ["pos-tahsil", 5], ["pos-iade", 2], ["pos-sil", 1],
    // Şüpheli Ticari Alacaklar (2.3.0 İz 1, plan §3.11b): borç, tahsilat (önce şüpheliden), al (+ aşım), karşılık (+ aşım), değersiz (+ aşım), çıkar, sil (+ geri yükle).
    ["supheli-borc", 3], ["supheli-tahsil", 3], ["supheli-al", 3], ["supheli-karsilik", 2], ["supheli-degersiz", 1], ["supheli-cikar", 1], ["supheli-sil", 1],
    // 2.5.7 (iadeYollari).
    ["fatura-pesin-taksit", 4], ["fatura-taksit-nakit-iade", 3], ["stok-nakit-iade", 3], ["stok-alis-iade", 4],
  ].filter(([k]) => (iadeYollari || !IADE_YOLLARI.has(k)) && (bank || !(k.startsWith("banka-") || BANK_ERA.has(k))) && (posTerminal || !k.startsWith("pos-")) && (tahsileVer || !["cek-tahsile-ver", "cek-bankadan-geri-al"].includes(k)) && (doubtfulOn || !k.startsWith("supheli-")));
  const bag = WEIGHTS.flatMap(([k, w]) => Array(w).fill(k));
  if (bank) {
    const meta = (await api("GET", "/api/workspace/bank/voucher-meta")).data || {};
    if (meta.feeTypes?.length) feeKeys = meta.feeTypes.map(x => x.key);
    if (meta.gl?.income?.length) incomeGl = meta.gl.income;
    if (meta.gl?.expense?.length) expenseGl = meta.gl.expense;
  }
  // Açılış (çizelgenin ilk günü): stok ve kasa dolsun.
  for (let i = 0; i < items.length; i++) await op("alim").catch(() => {});
  await op("kasa").catch(() => {});

  // Bölüm (kos.mjs --bolum): dizi baştan sona aynı yürür (doğrulama rastgele çekim yapmaz); yalnız verifyFrom … stopAt arası doğrulanır, stopAt'tan sonrası koşulmaz.
  for (let i = 0; i < Math.min(operations, stopAt); i++) {
    // Kronoloji: çizelge geçmişten bugüne sıralı ilerler (geri gitmez).
    const next = addDays(D0, Math.floor(((i + 1) * span) / operations));
    if (next > cur) cur = next > T ? T : next;
    // Dönem kilidi: %35 ve %70'te geçmiş dönemi kilitle (yönetici ay kapanışı).
    for (const [at, back] of [[0.35, 7], [0.7, 3]]) {
      if (i === Math.floor(operations * at)) {
        const until = addDays(cur, -back) < D0 ? D0 : addDays(cur, -back);
        const r = await api("PUT", "/api/admin/period-lock", { lockedUntil: until });
        if (r.status !== 200) report.mismatches.push({ at: `kilit ${until}`, problems: [`dönem kilidi konamadı: ${r.text}`] });
        else { lock = until; report.locks.push(until); }
      }
    }
    // Eksi bakiye denetimi: %50'de Banka Kontrol Yok + Kredi Kartı Engelle, %80'de Nakit Engelle (yönetici ayarı).
    for (const [at, next] of [[0.5, { cash: "warn", bank: "off", card: "block" }], [0.8, { cash: "block", bank: "warn", card: "warn" }]]) {
      if (i === Math.floor(operations * at)) {
        const r = await api("PUT", "/api/admin/negative-policy", next);
        if (r.status !== 200) report.mismatches.push({ at: `eksi bakiye ayarı`, problems: [`ayar kaydedilemedi: ${r.text}`] });
        else applyPolicy(next);
      }
    }
    const kind = R.pick(bag);
    report.operations += 1;
    try {
      await op(kind);
    } catch (error) {
      report.mismatches.push({ at: `işlem ${i + 1} (${kind}, ${cur})`, problems: [error.message] });
      log(`✗ işlem ${i + 1} ${kind}: ${error.message}`);
      if (!error.unexpected) throw error;
    }
    for (const row of [...M.entries, ...M.plans.values()]) row.madeAt ??= i + 1;
    if (i + 1 < verifyFrom) continue;
    if ((i + 1) % verifyEvery === 0) {
      const p = await verify(`işlem ${i + 1} (${kind}, ${cur})`);
      if (p.length) { log(`✗ işlem ${i + 1} ${kind}:\n  ${p.join("\n  ")}`); break; }
    }
    if (reportEvery && (i + 1) % reportEvery === 0) {
      const p = await verifyReports(`raporlar, işlem ${i + 1} (${cur})`);
      if (p.length) { log(`✗ raporlar işlem ${i + 1}:\n  ${p.join("\n  ")}`); break; }
    }
  }
  // Eşzamanlı istek yağmuru: aynı ürünlere ve carilere aynı anda satış, tahsilat, kasa (onaylı; sıra bağımsız).
  if (burst && stopAt >= operations && !report.mismatches.length) {
    // Yağmurdaki Kasa çıkışları onaylıdır; "Engelle" ayarında onaylı çıkış da reddedileceği için ayar Uyar'a alınır.
    const warnAll = { cash: "warn", bank: "warn", card: "warn" };
    if ((await api("PUT", "/api/admin/negative-policy", warnAll)).status === 200) applyPolicy(warnAll);
    const jobs = [];
    for (let i = 0; i < burst; i++) {
      const it = items[i % 3];
      const c = customers[i % 2];
      const amount = 1000 + i;
      if (i % 3 === 0) jobs.push(api("POST", `/api/workspace/stock/${it.id}/moves`, { kind: "out", qty: "1", unitPrice: priceText(it.sale4), pay: "account", accountId: c.id, date: T, force: true }).then(r => { mustOk(r, "eşzamanlı satış"); const a = lineCents(1000, it.sale4); M.stok.set(it.id, M.stok.get(it.id) - 1000); cariAdd(c.id, a); M.moves.push({ id: r.data.moveId, itemId: it.id, kind: "out", qty: 1000, price4: it.sale4, pay: "account", method: "cash", accountId: c.id, amount: a, stored: a, date: T }); }));
      else if (i % 3 === 1) jobs.push(api("POST", `/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: tl(amount), method: "bank", date: T }).then(r => { mustOk(r, "eşzamanlı tahsilat"); cariAdd(c.id, -amount); M.kasa.bank += amount; M.entries.push({ id: r.data.entryId, accountId: c.id, kind: "in", amount, method: "bank", date: T }); }));
      else jobs.push(api("POST", "/api/workspace/cash", { kind: "out", amount: tl(amount), method: "cash", description: "Eşzamanlı gider", date: T, cashForce: true }).then(r => { mustOk(r, "eşzamanlı kasa"); M.kasa.cash -= amount; M.cash.push({ id: r.data.id, kind: "out", amount, method: "cash", date: T }); }));
    }
    // Aynı anda fatura kesme: numara sırası boşluksuz ve tekil kalmalı (BEGIN IMMEDIATE sıraya sokar), stok/cari tutarlı.
    for (let i = 0; i < Math.min(12, Math.ceil(burst / 4)); i++) {
      const c = customers[i % 3];
      const lines = [{ itemId: items[i % 4].id, name: "", qty: 1000, price4: items[i % 4].sale4, disc: 0, vat: 20, whCode: "", wh: null, account: "600", goods: true }];
      const opts = { incl: false, disc: 0, stop: 0, rate6: 1_000_000 };
      const calc = modelInvoice(lines, opts);
      const pay = { cash: [{ amount: calc.tryPayable, method: "card" }], cheques: [], endorse: [], rest: "open", installments: null, dueDate: "", left: 0 };
      jobs.push(api("POST", "/api/workspace/invoices", { kind: "sale", accountId: c.id, issueDate: T, lines: lines.map(linePayload), payment: paymentPayload(pay), force: true }).then(async r => {
        mustOk(r, "eşzamanlı fatura");
        if (centsOf(r.data.tryPayable) !== calc.tryPayable) throw new Error(`eşzamanlı fatura ${r.data.number}: ${r.data.tryPayable} · model ${tl(calc.tryPayable)}`);
        await applyInvoice({ kind: "sale", day: T, accountId: c.id, lines, calc, pay, data: r.data, opts, series: "paper" });
      }));
    }
    const results = await Promise.allSettled(jobs);
    const failed = results.filter(r => r.status === "rejected");
    if (failed.length) report.mismatches.push({ at: "eşzamanlı", problems: failed.map(f => f.reason.message) });
    report.burst = { requests: burst, failed: failed.length };
    await verify("eşzamanlı istek yağmurundan sonra");
  }
  if (!report.mismatches.length) {
    await verify("son durum");
    await verifyReports("son durum raporları");
  }
  // Belge numaraları: kendi serilerimizde (kâğıt, SMM, iç iade) sıra 1'den boşluksuz ve tarih sırasıyla uyumlu (geri alınan
  // işlem numara yakmaz); ETTN her belgede tekil; aynı carinin aynı türde iki geçerli belgesi aynı numarayı taşımaz.
  if (!report.mismatches.length) {
    const problems = [];
    const all = (await api("GET", "/api/workspace/invoices?tab=all&limit=5000")).data.invoices || [];
    const bySeries = new Map();
    for (const x of all.filter(x => x.status !== "draft" && (["sale", "smm", "purchase_return"].includes(x.kind) || (x.kind === "sale_return" && M.invoices.get(x.id)?.series === "internal")))) {
      const key = x.number.slice(0, -9);
      if (!bySeries.has(key)) bySeries.set(key, []);
      bySeries.get(key).push(x);
    }
    for (const [key, list] of bySeries) {
      list.sort((a, b) => Number(a.number.slice(-9)) - Number(b.number.slice(-9)));
      list.forEach((x, i) => {
        if (Number(x.number.slice(-9)) !== i + 1) problems.push(`Seri ${key}: ${i + 1}. sırada ${x.number} (numara boşluğu ya da tekrar)`);
        if (i && list[i - 1].issueDate > x.issueDate) problems.push(`Seri ${key}: ${list[i - 1].number} (${list[i - 1].issueDate}) sonra ${x.number} (${x.issueDate}) — tarih sırası bozuk`);
      });
    }
    const ettn = new Map();
    for (const x of all.filter(x => x.ettn)) {
      if (ettn.has(x.ettn)) problems.push(`ETTN çakışması: ${ettn.get(x.ettn)} ve ${x.number}`);
      ettn.set(x.ettn, x.number);
    }
    const twins = new Map();
    for (const x of all.filter(x => x.status === "issued" && (x.kind === "purchase" || x.kind === "sale_return") && x.number)) {
      const key = `${x.accountId}|${x.kind}|${x.number}`;
      if (twins.has(key)) problems.push(`Mükerrer belge: ${x.number} (${x.kind}) aynı caride iki kez geçerli`);
      twins.set(key, x.id);
    }
    report.invoiceSeries = Object.fromEntries([...bySeries].map(([k, v]) => [k, v.length]));
    report.ettn = ettn.size;
    if (problems.length) report.mismatches.push({ at: "belge numaraları", problems });
  }
  const invList = [...M.invoices.values()];
  report.invoices = { kesilen: invList.filter(x => x.status === "issued").length, iptal: invList.filter(x => x.status === "cancelled").length, taslak: M.drafts.size, turler: invList.reduce((o, x) => ((o[x.kind] = (o[x.kind] || 0) + 1), o), {}), cek: M.cheques.size };
  report.model = { kasa: Object.fromEntries(MONEY.map(m => [m, tl(M.kasa[m])])), cariler: accounts.length, urunler: items.length, kartlar: M.plans.size, kasaHareketi: M.cash.length, bankaSatiri: M.bankLines.length, bankaTersKayit: M.bankLines.filter(x => x.type === "reversal").length, bankalarArasiTransfer: M.bankLines.filter(x => x.transfer && x.type === "transfer").length / 2, cariHareketi: M.entries.length, stokHareketi: M.moves.length, taksitHareketi: M.planEntries.length, hesabaBagliModulHavalesi: boundRows().filter(x => !cardIds.has(x.bankId)).length, kurumsalKartaBagli: boundRows().filter(x => cardIds.has(x.bankId)).length, kurumsalKartBakiyesi: tl(ccardNet()), supheliKayit: D.records.size, supheliAcik: doubtfulOn ? tl(doubtfulModel().open) : "-" };
  // Deney sonrası kilidi kaldır (aynı veritabanında başka koşu olabilir).
  if (lock) await api("PUT", "/api/admin/period-lock", { lockedUntil: "" });
  await api("PUT", "/api/admin/negative-policy", { cash: "warn", bank: "warn", card: "warn" });
  // Koşu boyunca sunucunun günü değiştiyse model ile program farklı "bugün"e bakmıştır: sonuç geçersiz, sessizce yeşil sayılmaz.
  const lastDay = (await api("GET", "/api/workspace/ledger/lock")).data?.today;
  if (lastDay && lastDay !== T) report.mismatches.push({ at: "koşu sonu", problems: [`sunucunun günü koşu sırasında değişti (${T} → ${lastDay}); sonuç geçersiz — sunucuyu motorNow() sahte saatiyle başlatın`] });
  return report;
}
