// Ekran gezintisinin tarayıcı motoru (2.5.8 Z-4; 2.5.7'de yapılmayan "Firefox ve Safari motoru" testi). E2E_MOTOR = chromium (varsayılan) | firefox | webkit.
// WebKit, Safari'nin motorudur; iPhone'un kendisi değildir. Seçim sessizce yok sayılmasın diye açılan motorun adı istenenle karşılaştırılır ve yazılır.
import { chromium, firefox, webkit } from "playwright";

const MOTORLAR = { chromium, firefox, webkit };
export const motorAdi = process.env.E2E_MOTOR || "chromium";
if (!MOTORLAR[motorAdi]) throw new Error(`E2E_MOTOR tanınmadı: ${motorAdi} (chromium, firefox ya da webkit)`);

// Firefox: sunucunun "cross-origin-opener-policy" başlığı yeni oturumun ilk sayfasını ayrı sürece taşır; Playwright o geçişte sayfanın izini ara sıra kaybeder: sayfa açılır, sunucu bütün dosyaları
// yanıtlar ama page.goto hiç bitmez. 31.12.2026'da 40'ar açılışla sayıldı: başlık varken 15 takılma, başlık yokken 0, bu ayar kapalıyken 0. Programın başlığı değişmez, yalnız denemede açılan Firefox'un ayarı.
const MOTOR_AYARI = { firefox: { firefoxUserPrefs: { "browser.tabs.remote.useCrossOriginOpenerPolicy": false } } };

export async function tarayiciAc(secenek = {}) {
  const browser = await MOTORLAR[motorAdi].launch({ ...MOTOR_AYARI[motorAdi], ...secenek });
  const acilan = browser.browserType().name();
  if (acilan !== motorAdi) throw new Error(`Açılan tarayıcı ${acilan}, istenen ${motorAdi}`);
  console.log(`Tarayıcı motoru: ${acilan} ${browser.version()}`);
  return browser;
}

/** Firefox, sayfadan ayrılırken açık olan canlı bağlantıyı (/api/events) kesince bunu kendi günlüğüne "hata" diye yazar; program hatası değildir, kullanıcı görmez. Yalnız Firefox'ta ve yalnız bu ileti. */
export const ayrilirkenKesildi = metin => motorAdi === "firefox" && /The connection to https?:\/\/\S+\/api\/events\S* was interrupted while the page was loading/.test(metin);

/** Dosya seçilmiş sayfanın ilk yenilenişi. Playwright'ın WebKit derlemesi (26.0) burada çöküyor: Linux'ta ve Mac'te aynı, motorun kendi iç denetimi patlıyor; programsız yalın sayfada yok, araya boş sayfa girince yok.
 *  Gerçek Safari 27.2'de Excel yüklü ekran 20 kez yenilendi, 20'si açıldı (31.12.2026) → kullanıcıyı etkilemez. Yalnız o motorda araya boş sayfa girer; öbür motorlarda gerçek yenilemedir. */
export async function dosyadanSonraYenile(page) {
  if (motorAdi !== "webkit") return page.reload();
  const adres = page.url();
  await page.goto("about:blank");
  return page.goto(adres);
}
