# 2.5.5 `gunluk` — günlük işin on bulgusu (G1–G10): rapor

ANA YANIT HAZIR: 348032878 (24.12.2026 02:45 UTC) — SIRA'nın onu da bitti: G1 · G2 · G4 · G5 · G6 · G7 · G8 · G9 · G10 · G3
SÜREN KOŞU: yok (hepsi bitti, 24.12.2026 05:24 UTC)

## 1 Değişen davranış (önce → sonra)
| İş | Ekran | Önce | Sonra |
|---|---|---|---|
| G1 | Fatura kartı › + Tahsilat Ekle | POS seçilince POS / taksit / provizyon kutusu yok | POS, POS Taksit Sayısı, Provizyon No, son 4 hane ve önizleme (1.840,00 → komisyon 62,56) |
| G1 | aynı form, üst açıklama | müşterinin borcu söylenmez | "Müşterinin borcu ₺300,00, ₺100,00'yi Mahsup Et ile bu faturadan düşebilirsiniz." |
| G2 | Fatura / taslak düzenleme, iki kişi | ikincinin formu birincinin düzeltmesini sessizce siler | 409 "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin."; yazılan formda durur |
| G4 | Alış iptal / silme, Stok › Giriş silme | Alış Fiyatı yanlış fiyatta kalır (Halı 971,00; stok değeri 20.391,00) | belge hiç yazılmamış gibi döner; yıl sonu devrinin açılış değeri de |
| G5 | Fatura formu, Vade ve İlk Vade | tarih ya da cari değişince ilk vade kalır (20.12.2026) | programın koyduğu vade tarihi izler (22.11.2026); elle yazılan durur |
| G6 | Çek kartı › Düzenle | ekstrede eski no / vade kalır | cari, taksit ve banka satırlarının yazısı yenilenir; ek ve kullanıcı notu durur |
| G7 | İadeyi Düzelt / iade faturası Düzenle, yalnız açıklama | taksitler yeniden bölünür (16.09 300 (300) · 16.10 150) | taksitler ve kesim kaydı aynen (16.09 300 (150) · 16.11 300) |
| G8 | Banka › Genel Bakış, Anlık Durum | POS geçişinde Çıkış 62,56, Transfer Çıkış −62,56 | Çıkış 0, Transfer Giriş 1.777,44, Transfer Çıkış 0 |
| G9 | Hesap / kart seçen formlar ve faturanın peşin satırı | açılıştan önceki tarihte de "… hesabına yazılır." | "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki tahsilat hesaba yazılmaz; …" (sonu sunucunun yapacağına göre) |
| G10 | Fatura Düzenle, mahsup edilmiş | "kayıt defterler arasında sapma oluşturacaktı … yöneticinize bildirin" | "Bu faturanın 338,80 TL'si mahsup edilmiş; tutarı 300,00 TL'ye düşürülemez. Önce …" |
| G10 | Birim Fiyat (fatura kartı, gelen belge, stok listesi / kartı, stok kartı PDF'i, stok Excel'i) | ₺0,07 | ₺0,0745 (tutarlar iki hane) |
| G10 | Taslak kartı | "Peşin ödeme yok." | "Taslakta girilen ödeme: Nakit 500,00 TL · 1 senet 700,00 TL (vade 10.01.2027). Kaydedilince işlenir."; Vade satırı var |
| G10 | Fatura kartı, İade düğmesi | iptal edilen de sayılır (2 iade) | 1 iade |
| G10 | Vadesiz çek / senet, Kaydet | önce onay sorusu, sonra ret | onaydan önce cümle, odak vade kutusunda; taslakta aranmaz |
| G3 | Taksitli faturanın tutarı 900 → 960, elle dokunulmuş kart | 320 × 3; vade ve açıklama gider | 300 · 300 (25.01, söz verdi) · 360; aynı kart |
| G3 | aynı, dokunulmamış kart | kart no, ad, not, telefon, grup gider | yeni kartta durur |

## 2 Değişen dosyalar
`server/routes/{invoices,stock,cheques}.mjs`, `server/lib/bank/money-lines.mjs`, yeni `server/lib/stock-price.mjs`, `client/assets/{hof-invoices,hof-bank,hof-stock}.js`, yeni `test/gunluk-255.test.mjs` ve
`test/e2e/senaryo-gunluk-255.mjs`, `test/e2e/senaryo-dokunmadan-{para,fatura}.mjs`, `test/bank-post-izinli.json`. Göç, yeni sütun, defter kuralı sürümü yok.

## 3 Madde tablosu
| Madde | Durum | Commit |
|---|---|---|
| 1–5 civarı (G1) | yapıldı | cb19dcd62 |
| G2 | yapıldı | 3bee3dc94 |
| G4 (–14) | yapıldı; ek aşağıda (§9.2) | dbdd0cea5, test 348032878 |
| G5 (15–17) | yapıldı | 0c9351430 |
| G6 (18–20) | yapıldı | b2c302fb6 |
| G7 (21–23) | yapıldı | 0e3226341 |
| G8 (24) | yapıldı | 5ce6973c3 |
| G9 (25–27) | yapıldı; üst açıklama §13 yamasını bekler | 1132a6060 |
| G10 (28–32) | yapıldı | 5ffc82e87 |
| G3 (33–34) | yapıldı | dd730c206 |

## 4 Eski kodda kırmızı, yeni kodda yeşil
- `test/gunluk-255.test.mjs`: yeni kod UTC ve Europe/Istanbul çıkış 0; eski kod (t255-taban) iki dilimde de 37 testte 30 kırmızı / 7 yeşil. Yeşil kalan 7: G1-1 gövdesi, G2-5/6, G7-5 × 2, G8-5, G3-4, G3-5'in değişmez
  hücresi — değişmez hücrelerdir.
  Okunan nedenler: G2 409 yerine 200; G4 971,00 / 512,50; G7 `2026-10-16 150 (150)`; G8 62,56 ve 28,00; G10-1 genel sapma iletisi; G10-2 0,07; G3 320 × 3 ve 173,25 × 4.
  Sınır: iki G4 hücresi eski kodda `stock-price.mjs` modülü olmadığı için kırmızıdır (rastgele dizi; "elle verilen fiyat durur") — davranış kanıtı öbür sekiz G4 hücresidir.
- `test/e2e/senaryo-gunluk-255.mjs` eski kodda 40 kırmızı / 32 yeşil, yedi bölümün yedisinde kırmızı var.

## 5 DERS 59 ve mutantlar (ayrı kopyada; 14 mutant, 14 yakalandı)
| Mutant | Yakalayan |
|---|---|
| G7 hep yeniden keser · kesim kaydı taşınmaz | G7-2/3 · G7-2/4, G7-6 |
| G3 fark ilk taksite · dokunulmamış kart da korunur · tarih değişince korunmaz · geçmiş vade denetimi yok | G3-2/3/5 · G3-1/4 · G3-5 · G3-5b |
| G8 ters kayıt dışarıda | G8-4 |
| G10 eşit tutar da ret | G10-1 |
| G4 satır düşürmemiş alış unutulur · Düzenle satırı sayılmaz · geçmişten eski belge | G4-3… · G4-3/6/14 · G4-17 |
| G4 elle değişmiş kart döner · başka alışın satırı sayılır | İLK KOŞUDA YAŞADI → yeni hücre `[G4]` eklendi, yakalandı |
Uygulanamayan: "aynı ürün iki kalemde fiyatı ilk kalem yazar" (desen iki yerde geçiyor) — DENENMEDİ.

## 6 KOMŞU LİSTESİ (`git grep` ile; koşmayı ana oturum yapar)
- Seçici / açılış cümlesi (G9): `hof-accounts`, `hof-plans`, `hof-stock`, `hof-cheques`, `hof-workspace` formları → `banka-220-bakiye`, `e2e/banka-210-ekran-aciklama-yetki`, `e2e/senaryo-{211,213}`, `e2e/ui-ux-217`.
- Fatura Düzenle, kendi kart, iade kesimi (G3, G7): `kilit4b2-iade-mahsup-252`, `kilit4b3-iade-kart-252`, `kilit4b3-devir-mahsup-252`, `ud4586b-iade-kart-252`, `ud4586c-devirli-iade-252`, `c7b-tur3b-borcta-kalsin-250`,
  `c7bfix-kart-kapat-kuyruk-250`, `d5-iade-son-taksit-254`, `d1b-ocak-iadesi-devir-254`, `s229-eski-surum-250`, `tyk-250`, `tyk-son-250`, `tyk-tur2b2-250`, `mi2-tek-numara-251`, `e2e/senaryo-{c7b-tur3-250,kilit4b3-252}`,
  `e2e/yuruyus-s229-250`; kâhin senaryoları d57, d58, d59, k40-*, k41-*.
- Alış Fiyatı ve fiyat geçmişi (G4): `devir-d3-*`, `devir-d4a*`, `devir-p345e-matris-253`, `p4b-devirli-raporlar-253`.
- Banka özet sütunları (G8): `raporlar-230-banka`, `defter-243-raporlar`. Bütün mutabakat ve güvenilirlik testleri (ders 60).

## 7 Ekran görüntüleri
`test/e2e/artifacts/senaryo-gunluk-255/` (depoya girmez). Masaüstünde G1, G9 (fatura peşin satırı, kart), G10 taslak; telefonda (390 × 844) G1, G9, G10 bakıldı: cümleler taşmıyor, komşu yazıyla aynı puntoda.
Telefonda G1 + G9 + G10 bölümleri 66 geçti / 0 kaldı (§13 yaması uygulanmış ayrı kopyada).

## 8 CI listesine eklenecek
`test/e2e/senaryo-gunluk-255.mjs` (tek başına ~4 dk). §13 yaması girmeden eklenirse G9'un tek satırı kırmızı kalır.

## 9 Kararlar ve sapmalar
1. KULLANICIYA SORULMALI: yok.
2. İŞ EMRİNE EK (G4): yeni alışta aynı ürün iki kalemdeyse kart fiyatını yalnız SON kalem yazar. Önce iki yazım aynı milisaniyeye düşünce tetikleyici ikinci geçmiş satırını düşürüyordu; sonuç fiyat aynıdır.
   Bu düzeltmeden önce yazılmış böyle belgede geri dönüş ara fiyatta kalabilir (BİLİNEN SINIR).
3. G1 cümlesi `money()` biçimiyle ("₺300,00"); iş emrinin örneğinde "300,00 TL" yazıyor. Taslak cümlesi (G10) iş emrindeki gibi "500,00 TL".
4. G10 taslak cümlesi: ciro edilecek portföy evrakı varsa "ciro edilecek 1 evrak" eklenir, vadesiz evrakta "(vadesi yazılmadı)" yazar; iş emri bu iki hâli söylemiyordu. Vade satırı taksitli taslakta yazılmaz.
5. G4 ile BİLİNEN SINIR (1) farkı: silinen alıştan sonra BAŞKA alış girilip fiyat elle silinen alışın fiyatına getirilmişse kart durur (iş emri sınırı daha geniş yazıyor); arada alış yoksa sınır aynen.
6. G7-1'in "bugün" sayısı iş emrinde 16.09 300 · 16.10 150 · 16.11 150; aynısı ölçüldü. İade faturasında (G7-2) 16.09 150 · 16.10 150 · 16.11 300.

## 10 BAŞ MİMAR KARARI GEREKİYOR / İŞ EMRİ EKSİK
- İŞ EMRİ EKSİK (madde 29): Stok Durumu listesinin PDF'i (`stock.mjs` `liste.pdf`) ve fatura Excel'inin Kalemler sayfası sayılmamış; ikisinde birim fiyat iki hane kaldı → ekran ₺0,0745, liste PDF'i 0,07 TL.

## 11 ALAN DIŞI
- `hof-accounts.js` `syncEntryHelp` §13 yaması ana oturumda. Ayrı kopyada uygulanıp denendi: G9 31 geçti / 0 kaldı; üst açıklama "… hiçbir kartın borcuna yazılmaz …" oluyor. Yamasız ağaçta G9 30 geçti / 1 kaldı (beklenen).

## 12 SONRAKİ SÜRÜME
- Telefonda fatura kartının sağ üstündeki toplam ekranın dışına taşıyor (bu paketten önce de var).

## 13 OLAY
- 02:14:54 UTC'de istenmeyen kendi ekran görüntümü `mv … /dev/null` ile attım; aygıtın yerine düz dosya geçti ve bütün makineyi etkiledi. Ana oturum 02:30:49'da onardı; 02:32'de aygıtın yeniden karakter aygıtı
  (1,3) olduğunu gördüm. Betiklerimde aynı kalıp yok. O arada başka ajanların koşularının etkilenip etkilenmediğini DENETLEMEDİM; benim koşularım için ana oturum "geçerli" dedi, son kodda yeniden koşuyorum.

## 14 KOŞULAR (ham sayı, gerçek çıkış kodu)
| Koşu | Commit | Sonuç |
|---|---|---|
| Dar liste d3 (fatura, kart, iade, evrak, stok, devir, kaynak tarayıcılar, yeni test) | 348032878 | çıkış 0 · 430/430 |
| Dar liste d2 (banka, POS, devir zinciri, kaynak tarayıcılar) | 5ffc82e87 (G3'ten önce) | çıkış 0 · 265/265 |
| `senaryo-dokunmadan-fatura` | 8c32a3ae0 | çıkış 0 · 523/523 |
| `senaryo-gunluk-255` | 69f55fecb | çıkış 1 · 102/103 — tek kırmızı G9-1 üst açıklaması (§11) |
| `senaryo-dokunmadan-para` | 69f55fecb | çıkış 0 · 1.216/1.216 |
| `senaryo-pos-220` · `-tahsile-ver-220` · `-pos-kart-249` | 69f55fecb | çıkış 0 · 113 · 140 · 383 |
| `senaryo-banka-210` · `-210b` · `-220` | 69f55fecb | çıkış 0 · 430 · 90 · 76 |
| `senaryo-banka-rapor-243` · `-ux18-244` · `-kayit-tahsilat-244` · `-pil-karti-245` | 8c32a3ae0 | çıkış 0 · 38 · 27 · 47 · 85 |
| `senaryo-izt-250` · `-izt2-250` · `-izt4-250` · `-g1-kart-253` | 8c32a3ae0 | çıkış 0 · 29 · 24 · 21 · 57 |
| d4: beş mutabakat + beş güvenilirlik test dosyası | 8c32a3ae0 | çıkış 0 · 60/60 |
| `npm run test:guvenilirlik` (tohum 1, 1.000 işlem × iki taban) | 8c32a3ae0 | çıkış 0 · 2/2 |
Son kod 348032878'dir; 69f55fecb ve 8c32a3ae0 yalnız bu raporu değiştirir. Ham çıktı: `docs/kanit/2026-12-24/gunluk-*`.

## 15 DENENMEYEN / DOĞRULANMADI
- Ana oturumun / CI'nin koşacakları: tam `npm test`, Windows, bütün e2e yığını, §6 komşu listesi, kâhin adımları, gerçek veri, hız ölçümü (G4 ve G1'in ek sorguları ölçülmedi).
- Dar liste d2 (banka / POS / devir zinciri) G3 commit'inden önce koşuldu, sonra yinelenmedi.
- "Aynı ürün iki kalemde fiyatı ilk kalem yazar" mutantı uygulanamadı.
- §13 yamalı hâl yalnız ayrı kopyada denendi; G3 ve G7 ekrandan değil API'den denendi (G7'nin stok iadesi `senaryo-dokunmadan-para` ile ekrandan).
- Gelen belge ön izlemesindeki dört haneli birim fiyat kodda değişti, ekranda DENENMEDİ.
