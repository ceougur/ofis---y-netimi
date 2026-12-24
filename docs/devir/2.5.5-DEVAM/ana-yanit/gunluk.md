<!-- gunluk ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T05:25:10 UTC) -->

# 2.5.5 `gunluk`: SIRA'daki on iş (G1–G10) bitti
Yedek dalı `claude/ajan-255-gunluk`, uç 741fdc255. Son kod **348032878**; sonrası yalnız rapor ve kanıt (`git diff` server/client/test boş). Çalışma dalına, master'a ve etiketlere gönderim yok.
Ayrıntı `docs/devir/2.5.5-DEVAM/gunluk-rapor.md`, ham çıktı `docs/kanit/2026-12-24/gunluk-*`.

**Bilinen tek kırmızı:** `senaryo-gunluk-255` 102/103, çıkış 1. Kalan satır G9-1'in üst açıklaması; `hof-accounts.js`'teki §13 yamanı bekliyor. Yamayı ayrı kopyada denedim, G9 31/0. Testi gevşetmedim.

## Commit'ler
G1 cb19dcd62 · G2 3bee3dc94 · G4 dbdd0cea5 (ek test 348032878) · G5 0c9351430 · G6 b2c302fb6 · G7 0e3226341 · G8 5ce6973c3 · G9 1132a6060 · G10 5ffc82e87 · G3 dd730c206

## Önce → sonra (tam tablo raporun §1'inde)
- **G1:** Faturadan tahsilatta POS, taksit ve provizyon kutuları var; müşterinin borcu açıktan azsa formda yazar.
- **G2:** Aynı faturayı düzenleyen ikinci kişi ilkinin kaydını ezmez: 409, yazdığı formda kalır.
- **G4:** Yanlış alış silinince Alış Fiyatı ve fiyat geçmişi geri döner.
- **G5:** Programın koyduğu vade fatura tarihini izler.
- **G6:** Çek kartında düzeltilen no, banka ve vade ekstrede de yenilenir.
- **G7:** İadenin yalnız açıklaması düzeltilince taksitlere dokunulmaz.
- **G8:** POS komisyonu (62,56) banka özetinde ayrıca Çıkış sayılmaz.
- **G9:** Tarih hesabın açılışından önceyse cümle hesabın yanında yazar.
- **G10:** Mahsup reddi açık cümleyle, birim fiyat dört haneli (₺0,0745), taslağın ödemesi görünür, iptal edilen iade sayılmaz, vadesiz evrak onaydan önce söylenir.
- **G3:** Taksitli fatura 900 → 960 olunca elle verilen vade ve açıklama durur, fark son taksite yazılır. Dokunulmamış kart yeniden kurulurken kart no, ad, not, telefon ve grup taşınır.

## Kanıt
- **Yeni test, yeni kod:** `gunluk-255.test.mjs` UTC ve İstanbul'da çıkış 0.
- **Yeni test, eski kod:** 37 testin 30'u kırmızı, 7'si yeşil; yeşiller eski kodda da doğru çalışan davranışlar. İki G4 hücresi eski kodda yalnız yeni modül olmadığı için kırmızı; öbür sekiz G4 hücresi davranış kanıtı.
- **Yeni ekran senaryosu, eski kod:** 40 kırmızı; yedi bölümün hepsinde kırmızı var.
- **Mutant:** 14'ü de yakalandı. İkisi ilk koşuda yaşadı, hücre eklendi. Bir mutant uygulanamadı.
- **Dar listeler:** 430/430 (son kod) · 265/265 (banka, POS, devir; G3'ten önce, yinelenmedi) · mutabakat ve güvenilirlik dosyaları 60/60.
- **`test:guvenilirlik`:** 1.000 işlem × iki taban, çıkış 0.
- **İş emrindeki öbür 16 ekran senaryosu:** hepsi çıkış 0 (`dokunmadan-para` 1.216, `dokunmadan-fatura` 523).
- **Telefon genişliği:** G1, G9 ve G10 66/0 (§13 yamalı kopyada); görüntülerin bir kısmına baktım.

## Ana oturumun yapacakları
1. §13 yaması (`hof-accounts.js`, tek satır).
2. CI listesine `test/e2e/senaryo-gunluk-255.mjs`; yamadan önce eklenirse bir satırı kırmızı kalır.
3. Raporun §6'sındaki KOMŞU LİSTESİ.

## Karar ve sapmalar
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok.
- **İŞ EMRİ EKSİK (madde 29):** Stok Durumu listesinin PDF'i ile fatura Excel'inin Kalemler sayfası sayılmamış; dokunmadım, birim fiyat ikisinde iki hane.
- **İş emrine ek (G4):** Aynı ürün iki kalemdeyse kart fiyatını yalnız son kalem yazar; aynı milisaniyede ikinci geçmiş satırı düşüyordu. Önceden yazılmış böyle belge BİLİNEN SINIR.
- **G4 bilinen sınır (1) daha dar:** Araya başka alış girmiş ve fiyat elle verilmişse kart fiyatı durur.
- **G10 taslak cümlesi:** Ciro edilecek evrak ve vadesiz evrak için iş emrinde olmayan iki kısa ek var.
- **SONRAKİ SÜRÜME:** Telefonda fatura kartının sağ üst toplamı ekrandan taşıyor; bu paketin değiştirmediği bölümde.

## Olay: /dev/null
Hata benim: 02:14:54'te kendi görüntümü `/dev/null`'a taşıdım, aygıt bütün makinede düz dosya oldu. Senin 02:30:49 onarımından sonra karakter aygıtı (1,3) olduğunu gördüm; betiklerimde aynı kalıp yok. **O 16 dakikada öbür ajanların koşuları etkilendi mi, denetlemedim.** Benim son kod koşularım onarımdan sonradır.

## DENENMEYEN
- Tam `npm test`, Windows, bütün e2e yığını, §6 komşuları, kâhin, gerçek veri.
- Hız: G1 ve G4'ün ek sorguları ölçülmedi.
- G3 yalnız API'den denendi, ekrandan denenmedi. G7'nin iade faturası da öyle; stok iadesi ekrandan denendi.
- Gelen belge ön izlemesindeki dört haneli fiyat ekranda görülmedi.

Kendi kopyalarımı (`eski`, `sinama`, `mutant`, `tmp`) kaldırdım. Arka planda işim yok.
