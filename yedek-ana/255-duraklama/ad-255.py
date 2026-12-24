import io
K='/root/destek-ortam/ana-yk/zemin-255/'
def oku(p): return open(K+p,encoding='utf-8').read()
def yaz(p,t): open(K+p,'w',encoding='utf-8',newline='').write(t)
def tek(t,a,b):
    assert t.count(a)==1,(t.count(a),a[:90]); return t.replace(a,b)

yaz('test/fixtures/hesap-adlari-255.mjs','''// 2.5.5 (S-MMI-3 = A, kullanıcı kararı 12.12.2026; bilerek): 600 ve 602 hesaplarının ADI değişti; kod, tutar ve yer aynı. Eski sürümün GERÇEK koduyla karşılaştıran testler eski yanıtı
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
''')

p='test/fixtures/c5a-acilis.mjs'; t=oku(p)
t=tek(t,'''const NAME_519 = "Eşleştirilecek Açılış Bakiyeleri";
''','''import { bugunkuAdlarla } from "./hesap-adlari-255.mjs";

const NAME_519 = "Eşleştirilecek Açılış Bakiyeleri";
''')
t=tek(t,'''→ 500 satırı 519 olur. */
export function trialAs250Defter(trial) {
  if (!trial?.accounts) return trial;
  const accounts = trial.accounts.map(row => (''','''→ 500 satırı 519 olur; 600 ve 602 bugünkü adıyla (hesap-adlari-255). */
export function trialAs250Defter(trial) {
  if (!trial?.accounts) return trial;
  const accounts = bugunkuAdlarla(trial.accounts).map(row => (''')
yaz(p,t)

p='test/fixtures/c6on-veri251.mjs'; t=oku(p)
t=tek(t,'''import { bootVersion, tagsAvailable } from "../guvenilirlik/surumler.mjs";
''','''import { bootVersion, tagsAvailable } from "../guvenilirlik/surumler.mjs";
import { bugunkuAdlarla } from "./hesap-adlari-255.mjs";
''')
t=tek(t,'''/** Durumun KOPYASINI verilen sürümle açar, okumaları yapar (her biri { status, data }), kapatır, kopyayı siler. */''','''/** Durumun KOPYASINI verilen sürümle açar, okumaları yapar (her biri { status, data }), kapatır, kopyayı siler. Eski sürümün yanıtında 600 / 602 bugünkü adıyla (hesap-adlari-255). */''')
t=tek(t,'''      out[ad] = { status: res.status, data: unwrap(res) };''','''      out[ad] = { status: res.status, data: surum === ESKI ? bugunkuAdlarla(unwrap(res)) : unwrap(res) };''')
yaz(p,t)

p='test/guvenilirlik/defter-olgulari.mjs'; t=oku(p)
t=tek(t,'''      500: ["Sermaye", "Açılış ve Devir Bakiyeleri"],
    };''','''      500: ["Sermaye", "Açılış ve Devir Bakiyeleri"],
      // 2.5.5 (S-MMI-3 = A, bilerek): 600 ve 602'nin adı değişti; kod ve tutarlar aynı.
      600: [DEGISEN_ADLAR[600].yeni, DEGISEN_ADLAR[600].eski],
      602: [DEGISEN_ADLAR[602].yeni, DEGISEN_ADLAR[602].eski],
    };''')
t=tek(t,'''  out = out.split("Yurt İçi Satışlar (Stok)").join("600-AD").split("Yurt İçi Satışlar").join("600-AD");
  out = out.split("Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)").join("602-AD").split("Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)").join("602-AD");
''','''  for (const [code, { eski, yeni }] of Object.entries(DEGISEN_ADLAR)) out = out.split(eski).join(`${code}-AD`).split(yeni).join(`${code}-AD`);
''')
yaz(p,t)
print(t[:t.index('export ')][:1800])
