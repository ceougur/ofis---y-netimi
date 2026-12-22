// Ders 20: senaryo-210 'm15 arama kutuları aynı' kırmızısının ÖN KOŞULU (test dosyasına ve programa dokunmadan; node --import ile önce yüklenir).
// Yüklü makinede olan: pencere açılır, odak arama kutusuna gelir ve kutu 0,15 sn'de beyaza döner; testin "odağı bırak" komutu GEÇ ulaşır → kutu yeşile dönerken (0,15 sn)
// test 0,1 sn sonra rengi okur → geçişin ortası. Burada yalnız o komut 400 ms geciktirilir; geçiş hızı ve program DEĞİŞMEZ.
// (İlk zorlama — geçişi dört kat yavaşlatmak — koşulu garanti etmiyor: odak yeni gelmişken bırakılırsa tarayıcı geri dönüşü aynı oranda kısaltıyor.)
import { createRequire } from "node:module";
const { chromium } = createRequire(`${process.cwd()}/package.json`)("playwright");
const bekle = ms => new Promise(r => setTimeout(r, ms));
let kez = 0;
const acilis = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await acilis(...a);
  const yeni = b.newContext.bind(b);
  b.newContext = async (...x) => {
    const c = await yeni(...x);
    const sayfa = c.newPage.bind(c);
    c.newPage = async (...y) => {
      const p = await sayfa(...y);
      const calistir = p.evaluate.bind(p);
      p.evaluate = async (fn, ...rest) => {
        if (typeof fn === "function" && /document\.activeElement\?\.blur\(\)/.test(String(fn))) {
          kez += 1;
          await bekle(400);
        }
        return calistir(fn, ...rest);
      };
      return p;
    };
    return c;
  };
  return b;
};
process.on("exit", () => console.log(`[zorla] odağı bırakma komutu geciktirildi: ${kez} kez`));
