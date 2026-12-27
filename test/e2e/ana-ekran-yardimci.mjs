// 2.5.6 yeni ana ekran — yeri değişen düğmelere ulaşan ortak adımlar (ekran testleri için).
// Her adım kullanıcının yaptığı gerçek tıklamadır: kapalı kutu önce kendi düğmesinden açılır, içindeki düğme görünür olunca basılır.
// Açılmayan kutu, bulunmayan ya da görünmeyen düğme olduğu gibi hata verir; yeniden deneme, zorla tıklama ve "varsa" yolu yoktur.
export const SAYFA_DUGMESI = "#hof-pages .hof-pages-open"; // tablonun başındaki sayfa düğmesi (yazısı Sayfa Başlığı)
export const SAYFA_KUTUSU = "#hof-pages .hof-pages-box";
export const KULLANICI_DUGMESI = "#hof-sidecard .hof-user-toggle"; // sol menünün altındaki düğme (baş harfler + rol)
export const RAPOR_AL = ".topbar [data-pulse='report']"; // 2.5.6 K12: Rapor Al ve Kutuları Küçült üst satırda
export const KUTULARI_KUCULT = ".topbar [data-pulse='toggle']";

const acikMi = (page, dugme) => page.getAttribute(dugme, "aria-expanded").then(value => value === "true");

/** 2.5.6 K2: sayfalar, + Sayfa ve Başlıkları Düzenle, sayfa düğmesinin açılır kutusunda. Kutu açıksa dokunmaz. */
export async function sayfaKutusunuAc(page, { timeout = 10000 } = {}) {
  await page.waitForSelector(SAYFA_DUGMESI, { timeout });
  if (!(await acikMi(page, SAYFA_DUGMESI))) await page.click(SAYFA_DUGMESI, { timeout });
  await page.waitForSelector(`${SAYFA_KUTUSU}:not([hidden])`, { timeout });
}

/** 2.5.6 K2: kutuyu açar, içindeki düğmeye basar (ör. "[data-add]", ".hof-page.is-current [data-rename]"). */
export async function sayfaKutusunda(page, secici, { timeout = 10000 } = {}) {
  await sayfaKutusunuAc(page, { timeout });
  await page.click(`${SAYFA_KUTUSU} ${secici}`, { timeout });
}

/** 2.5.6 K4: Sayfa Başlığı, Sekmeler Başlığı, Tablo Başlığı ve Tablo Açıklaması kutudaki "Başlıkları Düzenle"den açılır; düzenleyici aynı (.hof-label-editor). */
export async function baslikDuzenleyicisiniAc(page, yuva, { timeout = 10000 } = {}) {
  await sayfaKutusunda(page, `[data-title-slot="${yuva}"]`, { timeout });
  await page.waitForSelector(".hof-label-editor input", { timeout });
}

/** 2.5.6 K3: Profil, Parola, Yönetim, Başlarken ve Çıkış kullanıcı düğmesinin açılır menüsünde. Menü açıksa dokunmaz. */
export async function kullaniciMenusunuAc(page, { timeout = 10000 } = {}) {
  await page.waitForSelector(KULLANICI_DUGMESI, { timeout });
  if (!(await acikMi(page, KULLANICI_DUGMESI))) await page.click(KULLANICI_DUGMESI, { timeout });
  await page.waitForSelector("#hof-sidecard .hof-user-menu", { timeout });
}

/** 2.5.6 K3: menüyü açar ve kaleme basar ("profile", "password", "gettingStarted", "logout"). */
export async function kullaniciMenusunde(page, eylem, { timeout = 10000 } = {}) {
  await kullaniciMenusunuAc(page, { timeout });
  await page.click(`#hof-sidecard .hof-user-menu [data-action="${eylem}"]`, { timeout });
}

/** Sayfa kutusunu kullanıcının yaptığı gibi düğmesinden kapatır (açık + Sayfa menüsü de kapanır). Kutu kapalıysa dokunmaz. */
export async function sayfaKutusunuKapat(page, { timeout = 10000 } = {}) {
  if (await acikMi(page, SAYFA_DUGMESI)) await page.click(SAYFA_DUGMESI, { timeout });
  await page.waitForSelector(SAYFA_KUTUSU, { state: "hidden", timeout });
}
