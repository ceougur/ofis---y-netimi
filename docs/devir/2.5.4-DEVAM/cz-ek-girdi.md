# EK — GİRDİ (plan bölümü ve kullanıcı kararları AYNEN)

### B.5 EK'in içeriği — ana ekran ve menü (kullanıcının 22.12.2026 iletileri D BM-254-EK-5 / -6'da AYNEN)
- **EK-5 — iki kart kalkar, sayfa yukarı kayar.** Ölçüldü (program dosyasına dokunmayan prototip; ana yedek d3/254-kart; 1904 × 1040): kart şeridi 96 px + boşlukları = 128 px. Kalkınca Tahsilat Takvimi, Sayfalar ve
  tablo 128 px yukarı kaydı, sıra bozulmadı, sayfa hatası 0. ANLIK DURUM ile alttaki şerit birbirine yapışıyor → 18 px boşluk eklenir; net ~110 px (2,5 tablo satırı).
  BAĞLI YERLER: (a) takvim ve sayfa şeridi, kart şeridi yoksa başlığa tutunuyor (kodda var); (b) kayıt sayısı üç yerde daha yazıyor (sayfa düğmesi, tablonun altı, sol alttaki kaynak kutusu) → bilgi kaybı yok;
  (c) Veri Sağlığı PENCERESİ (uyarılar, Yok Say, Toplu Düzeltmeler, Akıllı Denetim) ana ekranda yalnız bu karttan açılıyor; öbür yol Ayarlar → Verimi Analiz Et → Raporu Gör, yalnız yöneticide → kart kalkarken yerine
  tablo başlığına, Dışa Aktar'ın yanına küçük düğme konur (BAŞ MİMAR KARARI; kullanıcıya gösterilir): uyarı varsa üstünde sayı, yoksa sade simge; yanındaki düğmelerle aynı boy (ders 57).
- **S-EK-KART (SORULACAK).** Tablosunda tutar ya da tarih kolonu olanda aynı şeritte iki kart daha var ('Tutar Toplamı', 'Son Ödeme Tarihi · 7 Gün İçinde'); kullanıcının tablosunda yoktu. Yalnız iki kart kalkarsa bu tablolarda şerit 96 px
  kalır ve kalan iki kart iki katına genişler (ölçüldü). A (öneri): onlar da tek ince satır olur (~44 px; tıklayınca bugünkü pencere). B: bugünkü kart olarak kalır. C: onlar da kalkar.
- **S-EK-SEKME (SORULACAK, baş mimar önerisi).** Tek sekmeli tabloda 'Sheet Sekmeleri / Kategoriler' kutusu da ~116 px kaplıyor. Tek sekmede görünmesinin nedeni '+ Sayfa' düğmesinin eskiden orada olmasıydı; düğme 2.0.17'de Sayfalar şeridine
  taşındı. A (öneri): tek sekmede gizlenir, ikinci sekme eklenince döner. B: kalır. (Serbest sayfada sekme menüsüne tek yol oysa gizlenmez — kodda denetlenir.)
- **EK-6 — 'Görev Ata' menüden kalkar, 'Görevler'in içine girer.** Koddan okundu: Görevler penceresinin altında yetkisi olana zaten 'Yeni Görev' düğmesi var ve menüdekiyle AYNI formu açıyor. Tasarım: düğme pencerenin üstüne alınır,
  adı '+ Görev Ata' olur; kaydedince Görevler listesine dönülür (bugün pencere kapanıyor, sonuç görülmüyor); seçili kayda bağlama kutusu ve kayıt kartındaki 'Görev' düğmesi aynen.
  BAĞLI YERLER: Hızlı Arama (Ctrl+K) 'Görev Ata'yı menü düğmesine tıklayarak açıyor → düğme kalkınca sessizce çalışmaz olurdu, arama formu doğrudan açacak; düğme adlarını değiştiren kalem penceresinden satır kalkar; yetki DEĞİŞMEZ
  (Görev Atama yetkisi: yönetici ve uzman rolü; yetkisi olmayan düğmeyi görmez); lisans salt okunurken düğme görünmez; rozet (açık görev sayısı) aynen.
- KABUL: tek kayıtlı / boş / tutarlı tablo; ANLIK DURUM açık, kapalı ve yok (personel); telefon genişliği; salt okunur lisans; veri sağlığında uyarı var / yok; görev atayan ve atayamayan kullanıcı; Hızlı Arama'dan 'görev ata'.
  TEST KOMŞULARI: test/e2e/run.mjs (kart sayısı ve üç tıklama, iki menü tıklaması), senaryo-210, senaryo-211 (menü listesi, Veri Sağlığı adımı, yazım gezintisi), docs/kilavuz/ekran-cek.mjs; kılavuz 3. ve 4. bölüm + menünün ve ana ekranın
  göründüğü görüntüler + PDF (ders 42).

## Kayıtlar

- BM-254-EK-5 (06:56 UTC 22.12.2026; KULLANICI, AYNEN: "5- bu program arayüzü ile alakalı; ekran fotoğrafında X işareti yaptığım 2 kolonu kaldırmamız mümkün mü? çok yer kaplıyor ve pek bir işe yaramıyor. bağlı olduğu başka yerleri bozmadan ve sayfa kaldırılan kolonlar kadar yukarı kaydırılabilirmi, baş mimar şapkanla bak."): işaretli iki kart 'Toplam …' ve 'Veri Sağlığı'. MÜMKÜN; prototipte ölçüldü (sayfa 128 px yukarı, hata 0). Veri Sağlığı penceresi kaybolmasın diye küçük düğme tablo başlığına taşınır. Tasarım, bağlı yerler ve iki soru (S-EK-KART, S-EK-SEKME): 2.5.4 planı B.5.

- BM-254-EK-5B (07:09 UTC 22.12.2026; ANA OTURUM; BAŞ MİMAR KARARI — kullanıcıya gösterildi, değiştirebilir): S-EK-KART = A — tutar / tarih kolonu olan tablolardaki iki kart da ('Tutar Toplamı', 'Son Ödeme Tarihi · 7 Gün İçinde') ince tek satıra iner, tıklayınca bugünkü pencere açılır. S-EK-SEKME (tek sekmede 'Sheet Sekmeleri / Kategoriler' kutusu) 2.5.4'ün soru iletisinde kalır.

- BM-254-EK-6 (06:56 UTC 22.12.2026; KULLANICI, AYNEN: "6-sol menüde görevler ve görev ata 2 ayrı sekme olarak gereksiz oluyor, bunu görevler sekmesiyle birleştirelim istiyorum."): menüde tek 'Görevler' kalır; atama aynı pencerede '+ Görev Ata' düğmesi. Aynı form orada zaten var ('Yeni Görev'). Yetki değişmez. Hızlı Arama'nın menü düğmesine bağlı olduğu görüldü, birlikte düzeltilir. Tasarım: 2.5.4 planı B.5.
