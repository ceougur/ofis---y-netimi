// CIK (2.5.2) zorla üretim ön yüklemesi (node --import). Ürüne ve depoya GİRMEZ; yalnız Linux'ta yavaş makine / yavaş EDM benzetimi.
//   BENZET_SMM_GECIKME_MS=<ms>  e-SMM SendSMM isteği (program → sahte EDM) ağa çıkmadan önce bu kadar bekletilir (EDM'ye giden yolda gecikme)
//   BENZET_SMM_ILK_HARIC=<n>    süreçteki ilk n SendSMM gecikmesiz (CI desenindeki "A01 geçti" — açık bağlantıyı yeniden kullanan ilk gönderim benzetimi)
//   BENZET_BLOK_MS=<ms> BENZET_BLOK_ARALIK_MS=<ms>  olay döngüsü her aralıkta bu kadar eşzamanlı meşgul (CPU / GC duraklaması benzetimi)
//   BENZET_TEK_DURAK_MS=<ms> BENZET_TEK_DURAK_SMM=<k>  k. SendSMM'den hemen sonra TEK seferlik eşzamanlı duraklama
// Araç (tools/edm-gercek.mjs) yüklenirken globalThis.fetch'i "nativeFetch" diye yakalar; bu ön yükleme ondan önce koşar.
const num = name => Number(process.env[name] || 0);
const gecikme = num("BENZET_SMM_GECIKME_MS");
const haric = num("BENZET_SMM_ILK_HARIC");
const tekDurak = num("BENZET_TEK_DURAK_MS");
const tekK = num("BENZET_TEK_DURAK_SMM");
const mesgul = ms => {
  const until = performance.now() + ms;
  while (performance.now() < until);
};
let smm = 0;
if (gecikme || tekDurak) {
  const asil = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    if (/SendSMMRequest/.test(String(init?.body || ""))) {
      smm += 1;
      if (tekDurak && smm === tekK) setImmediate(() => mesgul(tekDurak));
      if (gecikme && smm > haric) await new Promise(resolve => setTimeout(resolve, gecikme));
    }
    return asil(input, init);
  };
}
const blok = num("BENZET_BLOK_MS");
const aralik = num("BENZET_BLOK_ARALIK_MS");
if (blok && aralik) setInterval(() => mesgul(blok), aralik).unref();
