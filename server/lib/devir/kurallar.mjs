// 2.5.2 D4a tur 1 — DEVİRLİ DOSYANIN KURALLARI (yeni yıl dosyasında programın uyduğu kurallar; tek borç sırası / defter rotası / şüpheli defter türetmesi DIŞINDAKİ kısım).
// Tasarım: docs/devir/2.5.2-DEVAM/d4a1-tasarim.md §2–§3; docs/devir/D3-D4-TASARIM.md §4.4 madde 1 ve 3. Ölçüt: DEVİRLİ = DEVİRSİZ.
//   (1) DEVİR TABANI: devir.years ayarındaki en büyük kesim tarihi (D4b yazar). Bu tarih ve öncesine HİÇBİR yazım yok — dönem kilidi kaldırılsa da (plan §7.5); Silinenler'den geri alma da.
//       Okuyucu TEK yer: lib/period.mjs (assertOpen / movementDate / restoreDate / assertBondOpen) + kilidi doğrudan okuyan fiş yazıcısı (lib/ledger-vouchers.mjs).
//   (2) DEVİR SATIRI KORUMASI: devrin yazdığı açılış satırı (devir_run dolu — göç 56) normal ekranlardan düzenlenemez / silinemez; yalnız Devri Yenile / Devri Geri Al (G7).
// Ret iletileri DEVİR NEDEN DURDU düzeninde (kullanıcı 27.11.2026 11:39 UTC): iletiler.mjs devirIletisi — ne oldu / neden / ne yapmalı / nereye; iç kod yalnız makine alanında.
import { HttpError } from "../http.mjs";
import { devirYearsOfSetting, DEVIR_YEARS_KEY } from "./archives.mjs";
import { DEVIR_TARGETS, dayText, devirIletisi, tlText } from "./iletiler.mjs";

export const DEVIR_CLOSED_CODE = "devir-closed";
export const DEVIR_ROW_CODE = "devir-row";
export { DEVIR_YEARS_KEY };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const nextDay = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

/** Devir tabanı: ayar metninden (store.setting(DEVIR_YEARS_KEY)) en büyük geçerli kesim tarihi; devir yoksa "". */
export function devirBaseOf(raw) {
  let base = "";
  for (const row of devirYearsOfSetting(raw)) if (ISO.test(row.cutoff) && row.cutoff > base) base = row.cutoff;
  return base;
}

/**
 * 2.5.3 P3b (B 219 / B 230 — MM-2 / UX-9; ÖNERİ uygulandı): devredilmiş yılı düzeltmenin iki yolu, HER kilit reddinde AYNI sırayla — önce Devri Yenile (geç gelen belge), sonra
 * Devri Geri Al (devrin kendisinde yapısal hata). Önceden devredilmiş güne kayıt reddi yalnız Devri Yenile'yi, kilidi kaldırma reddi (routes/ledger.mjs devirLockBlock) yalnız Devri Geri
 * Al'ı öneriyordu. Tek tanım: iki ret iletisi bunu okur (kural değişmedi; yalnız ileti).
 */
export const devirDuzeltmeAdimlari = year => [
  `${year} yılına ait geç gelen bir belge girilecekse yönetici Yıl Sonu Devri'nden Devri Yenile ile devri yeniden yapmalı`,
  `Devrin kendisinde yapısal bir hata varsa yönetici Yıl Sonu Devri'nden Devri Geri Al'ı kullanmalı`,
];

/** Tabanın Türkçe iletisi (devirIletisi alanları). what: "Hareket", "Bu fatura" … (cümle başı). */
export function devirClosedIletisi({ date, base, what = "Bu kayıt" }) {
  const year = base.slice(0, 4);
  return devirIletisi({
    kod: DEVIR_CLOSED_CODE,
    seviye: "durdurur",
    baslik: "Devredilmiş Yıl Değiştirilemez",
    neOldu: `${what} ${dayText(date)} tarihli; bu şirketin ${year} yılı ${dayText(base)} tarihinde yıl sonu devriyle arşive ayrıldı`,
    neden: `${dayText(base)} ve öncesinin kayıtları arşivdedir ve değiştirilemez; yeni yılın açılış bakiyeleri bu kayıtlardan hesaplandı (dönem kilidi açılsa da bu kural sürer)`,
    // 2.5.3 P345b (BAŞ MİMAR KARARI — dk-p345 ORTA-2'nin komşusu): 1. adım NÖTR, Dönem Kilidi iletisiyle aynı cümle; değiştirme / iptal / aktarım yolunda 'Kaydı … girin' yanlış yöne gönderiyordu. Kural AYNEN.
    neYapmali: [`Yeni bir kayıt giriyorsanız tarihini ${dayText(nextDay(base))} ya da sonraki bir gün seçin`, ...devirDuzeltmeAdimlari(year)],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  });
}

/** Taban reddi (409 devir-closed): HttpError iletisi Türkçe cümle; dört alan gövdede (ileti). */
export function devirClosedError(date, base, what = "Bu kayıt") {
  const ileti = devirClosedIletisi({ date, base, what });
  return new HttpError(409, ileti.metin, { code: DEVIR_CLOSED_CODE, devirBase: base, ileti });
}

/** Devir satırı iletisi. what: "Bu cari hareketi", "Bu kasa hareketi" … date / amountMinor isteğe bağlı. */
// 2.5.3 P3b (B 208): rol "pos" — satır açılış değil, K'de bankaya geçmemiş POS kaydının devirle yeni yılda bırakılan İZİ (göç 67 devir_role 'pos'; lib/devir/apply.mjs keepPosTrace).
// Önceden bu iz için de 'devir açılış satırıdır' yazıyordu. Kural ve kod (409 devir-row) aynen; yalnız ne oldu / neden cümlesi.
export function devirRowIletisi({ what = "Bu kayıt", date = "", amountMinor = null, action = "değiştirilemez", rol = "" } = {}) {
  const amount = amountMinor === null || amountMinor === undefined ? "" : ` (${tlText(amountMinor)})`;
  const iz = rol === "pos";
  return devirIletisi({
    kod: DEVIR_ROW_CODE,
    seviye: "durdurur",
    baslik: iz ? "Devirle Taşınan POS İzi" : "Devir Açılış Satırı",
    neOldu: iz
      ? `${what}${date ? ` ${dayText(date)} tarihli` : ""}${amount} açılış satırı değil; kesim gününde bankaya geçmemiş bir POS kaydının yıl sonu devriyle yeni yılda bırakılan izidir; ${action}`
      : `${what}${date ? ` ${dayText(date)} tarihli` : ""} devir açılış satırıdır${amount}; ${action}`,
    neden: iz
      ? "İz, bekleyen POS tutarının yeni yılda bankaya aktarılabilmesi için tutulur; miktarı ve tutarı devrin açılışında sayıldı, elle değiştirilirse yeni yılın açılışı arşivle tutmaz"
      : "Devir açılış satırları yıl sonu devrinin arşivdeki kayıtlardan hesapladığı bakiyelerdir; elle değiştirilirse yeni yılın açılışı arşivle tutmaz",
    neYapmali: ["Açılış tutarı yanlışsa eski yılın kaydını düzeltmek için yönetici Yıl Sonu Devri'nden Devri Yenile'yi kullanmalı", "Yeni yılda bir fark kapatılacaksa ayrı bir düzeltme hareketi girin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  });
}

/** Devir satırı reddi (409 devir-row). row: devir_run / devirRun alanı olan satır; boşsa (devir satırı değil) bir şey yapmaz. */
export function assertNotDevirRow(row, options = {}) {
  const run = String(row?.devirRun ?? row?.devir_run ?? "");
  if (!run) return;
  const ileti = devirRowIletisi(options);
  throw new HttpError(409, ileti.metin, { code: DEVIR_ROW_CODE, devirRun: run, ileti });
}

/**
 * 2.5.2 D4a TUR 6 (İş 6'da bulundu — devir test yardımcısı programın kendi devrine geçince): K'de bakiyesi 0 olan banka hesabına devir açılış FİŞİ yazmaz (yalnız açılış günü K+1;
 * apply.mjs "bakiye 0 da olsa"), bu yüzden fiş üstündeki devir satırı koruması (devir_run) o hesapta çalışmıyordu — yeni yılda "Açılış Bakiyesi Gir" K+1 gününe arşivde olmayan bir
 * açılış yazabiliyordu (yeni yılın açılışı ≠ arşivin kapanışı 0). Hesap devirle geldiyse (açılış günü tabanın ertesi günü VE hesap devirden ÖNCE açılmış) devrin çalışma kimliği döner,
 * değilse "" (devirden SONRA açılan hesabın kendi açılışı serbest).
 */
export function devirCarriedAccountRun(store, row) {
  const years = devirYearsOfSetting(store.setting(DEVIR_YEARS_KEY, ""));
  if (!years.length || !row?.opening_date) return "";
  const base = devirBaseOf(store.setting(DEVIR_YEARS_KEY, ""));
  const entry = years.find(item => item.cutoff === base);
  if (!entry || row.opening_date !== nextDay(base)) return "";
  return String(row.created_at || "") <= String(entry.at || "") ? String(entry.runId || "devir") : "";
}

/** Satırın devir satırı olup olmadığı (tablo + kimlik; tek sorgu). Göç 56 öncesi dosyada (sütun yok) her zaman "". */
/** 2.5.3 P3b (B 208): satırın devir rolü (göç 62 / 67 devir_role; 'pos' = bekleyen POS izi). Sütun yoksa (eski dosya) "". */
export function devirRoleOf(store, table, id) {
  if (!id) return "";
  try {
    return String(store.get(`SELECT devir_role AS r FROM ${table} WHERE id = ?`, id)?.r || "");
  } catch {
    return "";
  }
}

export function devirRunOf(store, table, id) {
  if (!id) return "";
  try {
    return String(store.get(`SELECT devir_run AS r FROM ${table} WHERE id = ?`, id)?.r || "");
  } catch {
    return "";
  }
}
