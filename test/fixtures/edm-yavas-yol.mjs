// CIK (2.5.2, CI #1166 Windows Node 22: "1 yerine 19 askı") — YAVAŞ EDM YOLU ön yüklemesi (node --import; yalnız test/edm-gercek-duzenek.test.mjs'in
// kuru koşusu). Programın EDM'ye giden e-SMM gönderimleri (SendSMM) ağa çıkmadan önce bekletilir: CI'deki yavaş makinenin zaman çizelgesi deseni
// (ilk gönderim çabuk, öbürleri ~3 sn+). Düzenek (tools/edm-gercek.mjs) yüklenirken globalThis.fetch'i yakalar; bu dosya ondan önce koşar.
//   EDM_YAVAS_MS=<ms>        gecikme
//   EDM_YAVAS_ILK=<n>        süreçteki ilk n SendSMM gecikmesiz
//   EDM_YAVAS_SON=<n>        n. SendSMM'den sonrakiler gecikmesiz (yalnız eşzamanlı kayıt adımı yavaşlasın; Tümünü Gönder sırayla gönderir)
const sayi = ad => Number(process.env[ad] || 0);
const gecikme = sayi("EDM_YAVAS_MS");
const ilk = sayi("EDM_YAVAS_ILK");
const son = sayi("EDM_YAVAS_SON") || Infinity;
let sira = 0;
if (gecikme > 0) {
  const asil = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    if (/SendSMMRequest/.test(String(init?.body || ""))) {
      sira += 1;
      if (sira > ilk && sira <= son) await new Promise(resolve => setTimeout(resolve, gecikme));
    }
    return asil(input, init);
  };
}
