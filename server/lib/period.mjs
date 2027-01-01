// Hareket tarihi ve dönem kilidi (v2.0.13) — Kasa, Cari, Stok ve Taksit hareketlerinin tek tarih kuralı.
//
//   · Tarih alanı gönderilmişse boş, null ya da geçersiz olamaz ("2026-13-40", "31.12.2026", "abc" → 400).
//     Alan hiç gönderilmezse sunucu bugünü yazar (veritabanında tarihsiz hareket olmaz).
//   · İleri tarihli hareket girilemez: hareket gerçekleşmiş bir olaydır; gelecekteki ödeme/tahsilat taksit ya da
//     çek/senet vadesiyle planlanır.
//   · Dönem kilidi: yönetici bir tarih kilitler (ör. ay kapanışı 30.09.2026); o tarih ve öncesine hareket eklenemez,
//     o dönemdeki hareket düzeltilemez, silinemez, başka tarihe taşınamaz (409, code "period-locked").
// Mutabakat kapısı aynı kuralları veritabanı düzeyinde ikinci kez denetler (lib/integrity.mjs).
import { systemClock } from "./clock.mjs";
import { HttpError } from "./http.mjs";
import { DEVIR_YEARS_KEY, devirBaseOf, devirClosedError } from "./devir/kurallar.mjs";
import { DEVIR_TARGETS, devirIletisi } from "./devir/iletiler.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = value => {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};
const pad = value => String(value).padStart(2, "0");
const dayText = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
export const LOCK_KEY = "ledger.lockedUntil";
const shiftDay = (iso, days) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

// 2.5.3 P3b (B 219 / B 230 — MM-2 / UX-9; ÖNERİ uygulandı): Dönem Kilidi reddi (409 period-locked / period-locked-bond) de devrin ret iletileriyle AYNI dört alanlı düzende
// (DEVİR NEDEN DURDU — ne oldu / neden / ne yapmalı / nereye + güvence; tek kurucu devir/iletiler.mjs devirIletisi). Önceden kısa tek cümleydi ("… Değişiklik için yönetici dönem
// kilidini açmalı."); devirli dosyada kilit devir gününden ileri alınınca yeni yılın kilitli günleri de bu kısa biçimle reddediliyordu. KURAL DEĞİŞMEDİ: aynı koşul, aynı kod (409),
// aynı makine alanları (code, lockedUntil, date); yalnız ileti. Adım: yalnız bu tarihi açan en küçük geri alma (kilit = tarihin bir önceki günü) — devirli dosyada da tabanın altına inmez
// (tarih > taban, yoksa devir-closed önce gelir).
// 2.5.3 MS/UX (ORTA-2 — DEVİR NEDEN DURDU 'ne yapmalı' uygulanabilir olmalı): oturum: true ise (Devri Yenile düzeltme oturumunun örneği — app.mjs renewMode) adımlar ve gidilecek yer
// OTURUMUN kendi Dönem Kilidi'ni (üstteki şerit) gösterir; önceki adımlar Yönetim'deki kilidi (çalışma yılının kilidi — bakımda) ve K'den sonraki günü (Bitir'de 'K sonrası' reddi)
// öneriyordu. Kural, kod ve makine alanları AYNEN.
export function periodLockedIletisi({ date, lock, what = "Bu hareket", bond = false, oturum = false }) {
  return devirIletisi({
    kod: bond ? "period-locked-bond" : "period-locked",
    seviye: "durdurur",
    baslik: "Kilitli Dönem Değiştirilemez",
    neOldu: bond
      ? `${what} faturaya bağlı ${dayText(date)} tarihli tahsilatın fatura bağını ${bond === true ? "düşürür" : bond}; ${dayText(lock)} ve öncesi kapatılmış (kilitli) dönemdir`
      : `${what} ${dayText(date)} tarihli; ${dayText(lock)} ve öncesi kapatılmış (kilitli) dönemdir`,
    neden: bond
      ? "Kilitli dönemdeki tahsilatın fatura bağı değişirse o dönemin cari ve fatura kapanışları değişir; kilitli dönemin defteri ve raporları kilitlendiği hâliyle kalmalıdır"
      : "Kilitli dönemin kayıtları eklenemez, değiştirilemez, silinemez; o dönemin defteri ve raporları kilitlendiği hâliyle kalmalıdır",
    neYapmali: oturum
      ? [
          `Düzeltme oturumunun üstündeki şeritte Dönem Kilidi'ni seçin; Son Kapalı Gün (Dahil) alanına ${dayText(shiftDay(date, -1))} yazıp Kilitle'ye basın (kilit yalnız bu oturumda geriye alınır)`,
          // 2.5.5 E4: gün yazılmaz — bu işlev yalnız O ANKİ kilidi bilir; Bitir kilidi oturum açılırken okunan güne koyar (routes/devir.mjs restoreRenewLock).
          "Düzeltmeyi yapın ve Bitir'e basın; Bitir, kilidi oturumdan önceki gününe kendisi geri alır",
        ]
      : [
          // 2.5.3 P345b (dar kontrol dk-p345 ORTA-2; ÖNERİ uygulandı — baş mimar kararı): 1. adım NÖTR — assertOpen'ı çağıran yolun yeni kayıt mı var olan kaydı değiştirme mi
          // (iptal, aktarım, geri getirme, düzenleme, silme) olduğu bilinmez; önceki 'Kaydı … ya da sonraki bir tarihle girin' değiştirme yollarında yanlış yöne gönderiyordu. Kural, kod AYNEN.
          ...(bond ? [] : [`Yeni bir kayıt giriyorsanız tarihini ${dayText(shiftDay(lock, 1))} ya da sonraki bir gün seçin`]),
          `Kilitli dönemde değişiklik gerekiyorsa yönetici dönem kilidini açmalı: Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına ${dayText(shiftDay(date, -1))} yazıp Kilitle'yi seçmeli; değişiklikten sonra kilidi yeniden ${dayText(lock)} gününe almalı`,
        ],
    nereye: oturum ? DEVIR_TARGETS.oturumKilidi : DEVIR_TARGETS.donemKilidi,
    guvence: "Verileriniz değişmedi",
  });
}
/** Dönem Kilidi reddi (409): HttpError iletisi dört alanın birleşik cümlesi; alanlar gövdede (ileti). extra: makine alanları (code dışında). */
export function periodLockedError({ date, lock, what = "Bu hareket", bond = false, oturum = false, extra = {} }) {
  const ileti = periodLockedIletisi({ date, lock, what, bond, oturum });
  return new HttpError(409, ileti.metin, { code: ileti.kod, lockedUntil: lock, ...extra, ileti });
}

// now: iş saati (config.now; lib/clock.mjs). Verilmezse gerçek saat. oturum: Devri Yenile düzeltme oturumunun örneği (yalnız ret iletisinin adımları değişir).
export function createPeriod({ store, now = systemClock, oturum = false }) {
  const today = () => {
    const d = now();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const lockedUntil = () => {
    const value = String(store.setting(LOCK_KEY, "") || "");
    return isIsoDate(value) ? value : "";
  };
  /**
   * 2.5.2 D4a tur 1 — DEVİR TABANI (docs/devir/D3-D4-TASARIM.md §4.4 madde 1; lib/devir/kurallar.mjs): yıl sonu devriyle arşive ayrılmış son günün tarihi ("" = devir yok). Bu tarih
   * ve öncesine HİÇBİR yazım yok — dönem kilidinden BAĞIMSIZ (kilit kaldırılsa da; Şirket Verisini Sıfırla devir.* ayarlarını korur — B-6).
   */
  const devirBase = () => devirBaseOf(store.setting(DEVIR_YEARS_KEY, ""));
  /** Kilitli döneme dokunuyor mu? (hareketin eski ya da yeni tarihi) */
  function assertOpen(date, what = "Bu hareket") {
    const base = devirBase();
    if (base && date && date <= base) throw devirClosedError(date, base, what);
    const lock = lockedUntil();
    if (lock && date && date <= lock) throw periodLockedError({ date, lock, what, oturum });
  }
  /**
   * 2.5.0 Ç5-A tur 2 — S160 = A (kullanıcı 13.11.2026): kilitli dönemdeki bir TAHSİLATIN fatura bağını düşürecek işlem (fatura iptali / silinmesi) reddedilir; ileti kilitli
   * tahsilatın tarihini söyler. `date`: faturaya bağlı en eski tahsilatın tarihi (yoksa boş). Kural carinin şüpheli durumuna bağlı DEĞİLDİR (karar metni).
   */
  function assertBondOpen(date, what = "Bu işlem", act = "düşürür") {
    const base = devirBase();
    if (base && date && date <= base) throw devirClosedError(date, base, `${what} faturaya bağlı bir tahsilatın bağını ${act}; o tahsilat`);
    const lock = lockedUntil();
    if (lock && date && date <= lock) throw periodLockedError({ date, lock, what, bond: act, oturum, extra: { date } });
  }
  /**
   * Hareket tarihi. body[field] hiç yoksa bugün; varsa geçerli, ileri tarihli olmayan ve kilitli dönem dışında olmalı.
   * @param {object} body  istek gövdesi
   * @param {{ field?: string, label?: string, fallback?: string }} options  fallback: alan yoksa kullanılacak tarih
   */
  function movementDate(body, { field = "date", label = "Tarih", fallback = "" } = {}) {
    const present = body && Object.hasOwn(body, field) && body[field] !== undefined;
    const raw = present ? body[field] : fallback || today();
    if (raw === null || String(raw).trim() === "") throw new HttpError(400, `${label} boş olamaz; hareketin tarihini seçin.`, { code: "date-missing" });
    const date = String(raw).trim();
    if (!isIsoDate(date)) throw new HttpError(400, `${label} geçerli bir tarih değil (${date.slice(0, 20)}). Takvimden seçin.`, { code: "date-invalid" });
    if (date > today()) throw new HttpError(400, `İleri tarihli hareket girilemez (${dayText(date)}). Gelecekteki ödeme ya da tahsilatı taksit veya çek/senet vadesiyle planlayın.`, { code: "date-future" });
    assertOpen(date, "Hareket");
    return date;
  }
  /**
   * Silinenler'den geri yükleme (v2.0.26, gözden geçirme G5): hareket kendi tarihiyle döner. Kilitli dönemde (409 period-locked)
   * ya da ileri tarihli (400 date-future) olamaz. İleri tarihli satır yalnız eski sürümden kalabilir (bugün girilemez); geri yükleme
   * onu yeni kimlikle ya da yeniden başlatmadan sonra tabanda olmayan bir satır olarak yazardı (kapıda nedensiz 409).
   */
  function restoreDate(date, what = "Bu hareket") {
    assertOpen(date, what);
    if (date && date > today()) throw new HttpError(400, `${what} ${dayText(date)} tarihli (ileri tarih); ileri tarihli hareket geri yüklenmez. Tarihi gelince geri yükleyin ya da hareketi bugünün tarihiyle yeniden girin.`, { code: "date-future" });
  }
  /** Vade: işlem (kayıt/satış) tarihinden önce olamaz; geçerli takvim günü olmalı. */
  function dueDate(value, { from, label = "Vade" } = {}) {
    const date = String(value ?? "").trim();
    if (!isIsoDate(date)) throw new HttpError(400, `${label} geçerli bir tarih değil.`, { code: "date-invalid" });
    if (from && date < from) throw new HttpError(400, `${label} (${dayText(date)}) işlem tarihinden (${dayText(from)}) önce olamaz.`, { code: "due-before-start" });
    return date;
  }
  /**
   * Kilit tarihinin denetimi, YAZMADAN (boş = kilidi kaldır): geçersiz ya da gelecek tarih 400. setLock ve PUT period-lock aynı kural; uç bunu her şeyden önce çağırır
   * (2.5.0 Ç3 tur 2: reddedilecek istek süren dondurmayı durdurmaz, POS ön adımını çalıştırmaz).
   */
  function checkLock(value) {
    const date = String(value ?? "").trim();
    if (date && !isIsoDate(date)) throw new HttpError(400, "Kilit tarihi geçerli bir tarih olmalı.");
    if (date && date > today()) throw new HttpError(400, "Gelecekteki bir dönem kilitlenemez.");
    return date;
  }
  function setLock(value) {
    const date = checkLock(value);
    store.setSetting(LOCK_KEY, date);
    return date;
  }
  // oturum (2.5.4): bu örnek Devri Yenile düzeltme oturumu mu — kilit nedenini yazan ekranlar oturumun kendi Dönem Kilidi'ni gösterir.
  return { oturum: oturum === true, today, lockedUntil, devirBase, assertOpen, assertBondOpen, restoreDate, movementDate, dueDate, checkLock, setLock };
}
