// 2.5.5 (S-MMI-3 = A, kullanıcı kararı 12.12.2026; bilerek): 600 ve 602 hesaplarının ADI değişti; kod, tutar ve yer aynı. Eski sürümün GERÇEK koduyla karşılaştıran testler eski yanıtı
// bugünkü ada bu tablodan çevirir. Çevrilen yalnız bu iki satırdır (kod VE eski ad birlikte tutarsa): başka hesabın adı, ya da bu ikisinin üçüncü bir adı farklıysa karşılaştırma KIRMIZI kalır.
export const DEGISEN_ADLAR = Object.freeze({
  600: Object.freeze({ eski: "Yurt İçi Satışlar (Stok)", yeni: "Yurt İçi Satışlar" }),
  602: Object.freeze({ eski: "Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)", yeni: "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)" }),
});

/** Eski sürümün yanıtı (her derinlikte): { code, name } mizan satırı ve { hesap, ad } tablo satırı bugünkü adıyla döner; alan sırası ve öbür her şey aynı. */
export function bugunkuAdlarla(value) {
  if (Array.isArray(value)) return value.map(bugunkuAdlarla);
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) out[key] = bugunkuAdlarla(item);
  for (const [kod, ad] of [["code", "name"], ["hesap", "ad"]]) {
    const degisen = DEGISEN_ADLAR[String(out[kod])];
    if (degisen && out[ad] === degisen.eski) out[ad] = degisen.yeni;
  }
  return out;
}
