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

// now: iş saati (config.now; lib/clock.mjs). Verilmezse gerçek saat.
export function createPeriod({ store, now = systemClock }) {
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
    if (lock && date && date <= lock) throw new HttpError(409, `${what} ${dayText(date)} tarihli; ${dayText(lock)} ve öncesi kapatılmış (kilitli) dönemdir. Değişiklik için yönetici dönem kilidini açmalı.`, { code: "period-locked", lockedUntil: lock });
  }
  /**
   * 2.5.0 Ç5-A tur 2 — S160 = A (kullanıcı 13.11.2026): kilitli dönemdeki bir TAHSİLATIN fatura bağını düşürecek işlem (fatura iptali / silinmesi) reddedilir; ileti kilitli
   * tahsilatın tarihini söyler. `date`: faturaya bağlı en eski tahsilatın tarihi (yoksa boş). Kural carinin şüpheli durumuna bağlı DEĞİLDİR (karar metni).
   */
  function assertBondOpen(date, what = "Bu işlem") {
    const base = devirBase();
    if (base && date && date <= base) throw devirClosedError(date, base, `${what} faturaya bağlı bir tahsilatın bağını düşürür; o tahsilat`);
    const lock = lockedUntil();
    if (lock && date && date <= lock) throw new HttpError(409, `${what} faturaya bağlı ${dayText(date)} tarihli tahsilatın fatura bağını düşürür; ${dayText(lock)} ve öncesi kapatılmış (kilitli) dönemdir. Değişiklik için yönetici dönem kilidini açmalı.`, { code: "period-locked-bond", lockedUntil: lock, date });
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
  return { today, lockedUntil, devirBase, assertOpen, assertBondOpen, restoreDate, movementDate, dueDate, checkLock, setLock };
}
