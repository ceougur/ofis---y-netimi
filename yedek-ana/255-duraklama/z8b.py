Y='/root/destek-ortam/ana-yk/z8-yedek/'
p=Y+'server/lib/devir/iletiler.mjs'; t=open(p,encoding='utf-8',newline='').read()
def bir(a,b):
    global t
    n=t.count(a); assert n==1,(n,a[:100]); t=t.replace(a,b)
bir('''const DEVIR_UYGULAMA_NEDENLERI = Object.freeze({
''','''// Devrin, Geri Al'ın ve Yenile'nin ZORUNLU yedeği alınamadı: adım, yedeği yazanın nedenine göre (devir-backups.mjs writeFailure); neden bilinmiyorsa iki sık neden birlikte.
const zorunluYedekAdimi = why => {
  if (/yer kalmadı/.test(why)) return "Yedeklerin bulunduğu diskte yer açın";
  if (/çok uzun/.test(why)) return "Şirketin adı çok uzunsa Yönetim › Şirketler'den kısaltın; programın yedek klasörüne yazabildiğini denetleyin";
  return "Yedeklerin bulunduğu diskte yer açın ve dosyaları kullanan başka program (virüs tarayıcısı, eşitleme) varsa kapatın";
};
const DEVIR_UYGULAMA_NEDENLERI = Object.freeze({
''')
bir('''  "disk-dolu": ({ gerekBayt = 0, bosBayt = null } = {}) => ({
    baslik: "Diskte Yer Yok",
    neOldu: gerekBayt
      ? `Devir için diskte''','''  // 2.5.5 (DEVİR NEDEN DURDU): zorunlu yedek yazılamadı — önceden 'beklenmeyen bir sorun' deniyordu. neden: yedeği yazanın kısa Türkçe nedeni.
  "yedek-alinamadi": ({ neden: why = "" } = {}) => ({
    baslik: "Devir Öncesi Yedek Alınamadı",
    neOldu: `Devirden önce alınması zorunlu “Devir Öncesi” yedeği alınamadı${why ? ` (${why})` : ""}`,
    neden: "Devri Geri Al şirketi bu yedeğe döndürür; o olmadan devir yapılmaz",
    neYapmali: [zorunluYedekAdimi(why), "Yıl Sonu Devri'nden devri yeniden başlatın"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "disk-dolu": ({ gerekBayt = 0, bosBayt = null } = {}) => ({
    baslik: "Diskte Yer Yok",
    neOldu: gerekBayt
      ? `Devir için diskte''')
bir('''    neYapmali: ["Yedeklerin bulunduğu diskte yer açın ve dosyaları kullanan başka program (virüs tarayıcısı, eşitleme) varsa kapatın", "Devri geri almayı yeniden başlatın"],
''','''    neYapmali: [zorunluYedekAdimi(why), "Devri geri almayı yeniden başlatın"],
''')
bir('''  // 2.5.5 (DEVİR NEDEN DURDU): düzeltme oturumu başlarken yer yetmedi''','''  // 2.5.5 (DEVİR NEDEN DURDU): zorunlu yedek yazılamadı (disk dolu, dosya kullanılıyor, klasöre yazılamıyor) — önceden 'Beklenmeyen Hata' deniyordu.
  "yedek-alinamadi": ({ neden: why = "" } = {}) => ({
    baslik: "Devri Yenile Öncesi Yedek Alınamadı",
    neOldu: `Devri yenilemeden önce alınması zorunlu “Devri Yenile Öncesi” yedeği alınamadı${why ? ` (${why})` : ""}`,
    neden: "Yenileme arşivi ve yeni yılı yeniden üretir; bu yedek olmadan önceki hâle dönülemez, bu yüzden başlatılmadı",
    neYapmali: [zorunluYedekAdimi(why), "Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Şirketin verisi ve arşivi değişmedi",
  }),
  // 2.5.5 (DEVİR NEDEN DURDU): düzeltme oturumu başlarken yer yetmedi''')
open(p,'w',encoding='utf-8',newline='').write(t); print('iletiler tamam')
