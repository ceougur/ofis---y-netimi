// Ekran gezintisinin tarayıcı motoru (2.5.8 Z-4; 2.5.7'de yapılmayan "Firefox ve Safari motoru" testi). E2E_MOTOR = chromium (varsayılan) | firefox | webkit.
// WebKit, Safari'nin motorudur; iPhone'un kendisi değildir. Seçim sessizce yok sayılmasın diye açılan motorun adı istenenle karşılaştırılır ve yazılır.
import { chromium, firefox, webkit } from "playwright";

const MOTORLAR = { chromium, firefox, webkit };
export const motorAdi = process.env.E2E_MOTOR || "chromium";
if (!MOTORLAR[motorAdi]) throw new Error(`E2E_MOTOR tanınmadı: ${motorAdi} (chromium, firefox ya da webkit)`);

export async function tarayiciAc(secenek = {}) {
  const browser = await MOTORLAR[motorAdi].launch(secenek);
  const acilan = browser.browserType().name();
  if (acilan !== motorAdi) throw new Error(`Açılan tarayıcı ${acilan}, istenen ${motorAdi}`);
  console.log(`Tarayıcı motoru: ${acilan} ${browser.version()}`);
  return browser;
}

/** Firefox, sayfadan ayrılırken açık olan canlı bağlantıyı (/api/events) kesince bunu kendi günlüğüne "hata" diye yazar; program hatası değildir, kullanıcı görmez. Yalnız Firefox'ta ve yalnız bu ileti. */
export const ayrilirkenKesildi = metin => motorAdi === "firefox" && /The connection to https?:\/\/\S+\/api\/events\S* was interrupted while the page was loading/.test(metin);
