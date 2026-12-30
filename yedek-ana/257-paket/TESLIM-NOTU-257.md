# DestekOfis 2.5.7 — Teslim notu

29.12.2026. Ana dal: `7b76df7892b74e67a5869261764bc8a734917180` (ağacı, testleri koşan son aday `a61d7d11d` ile aynı). Bu dosya arşiv içindir; GitHub yayınına YÜKLENMEZ.

2.5.7 taksit kartı, stok fiyatı ve yıl sonu devrindeki sayı hatalarını düzeltir; silinen ve değişen kayıtların izini ekranda gösterir. Ayrıntı: `belgeler/2.5.7-DEGISIKLIKLER.md`.

## DENENEN

- GitHub, ana testler: üç koşu yeşil (#1237 son aday, #1238 birleştirme isteği, #1239 ana dal). Ana dalın koşusunda 9.863 test dört ortamda (Linux ve Windows, Node 22 ve 24) ve 177 ekran senaryosunda 11.850 denetim geçti, atlanan yok. Windows kurulumu: son adayda iki kez, ana dalda bir kez yeşil.
- GitHub, Uzun Doğrulama: 31 işin 31'i yeşil, en uzunu 296 dakika. İçinde: 10 ayrı rastgele dizi × 5.000 işlem, 10.000 işlemlik tek dizi, süre sınırı için dört bölümde (hepsinde her işlemden sonra bütün sayılar bağımsız modelle karşılaştırılır), sıra ve yedek testleri 10.000 işlem × 5 dizi × iki başlangıç verisi, 1.000 dizilik ikiz karşılaştırması.
- Önceki turlarda çıkan kırmızılar: biri Windows'ta kaynak dosyayı okuyan iki sınamadaydı. Ötekiler denetim modelindeydi: azalan ya da silinen Borç Yaz'ın taksit kartını da küçülttüğünü bilmiyordu, sonra eklenen ölçüsü de önce fazla katıydı.
  Her fark müşterinin hareketlerinden elle hesaplandı; hepsinde programın sayısı doğruydu. Aynı dizilerin üçü 2.5.6'nın gerçek koduyla da koşuldu ve orada gerçek hatayı gösterdi (ör. borç azaldığı hâlde kart 18.379,66'da kalıyordu; doğrusu 4.195,03). 10.000 işlemlik dizi de iki kez fark yüzünden değil, 345 dakikalık süre sınırı yüzünden kesildi; bu yüzden bölündü. Program değişmedi, testler her seferinde baştan koşuldu.
- Yeni sınamalar 2.5.6'nın koduyla da koşuldu: 38 yeni dosyanın 35'i orada kırmızı (`docs/devir/2.5.7-DENETIM/eski-kod-kirmizi.txt`); kalan üçünden ikisi yalnız test düzeneğini, biri eskiden de doğru olan yolu sınar.
- GitHub listesinde olmayan ekran testleri burada koşuldu: 210–218 senaryoları, WhatsApp, raporlar, taslak, tablodan aktarma, iş akışı, tarih, yıl sonu devri ve 2.5.1 verisinden gelen üç devir senaryosu yeşil. Bir ekran denetiminde 407 satırın 1'i kırmızı: Değişiklik Geçmişi tek sayfaya sığınca soluk duran sayfa düğmeleri (kararınızla böyle kalır; 262 kayıtta altı sayfa ileri geri gezildi).
- Dokunmadan kaydet: bütün düzenleme pencereleri değiştirilmeden kaydedildi, 1.312 denetimin 1.312'si yeşil.
- Hız, 100.000 satırlık aynı veride 2.5.6 ile yan yana: saniye düzeyinde yavaşlama yok (Cari Listesi 0,70 → 0,89 sn, Borç Yaz silme 0,17 → 0,23 sn).
- İmzalı paket: denetimleri `denetim/` klasöründedir.

## DENENMEYEN

- Son hâlin ayrı gözle (ajanla) kontrolü ve mali müşavir gözüyle son inceleme yapılmadı (kullanıcı kararı, 28.12.2026).
- Devredilmemiş dosyada eski tabanla ekran karşılaştıran iki senaryo (senaryo-d5-devirsiz-dom-252, senaryo-d5t2-devirsiz) koşulmadı.
- Çok kişili ofiste hız bu sürümde değişmedi; 2.5.8'in ilk işi.
- Gerçek telefon, Firefox ve Safari, gerçek WhatsApp gönderimi, canlı e-Belge servisi, yazıcı.
- Bu bölümdeki eksik testler 2.5.8'de zorunludur (kullanıcı kararı, 29.12.2026).

## BİLİNEN SINIRLAR

1. İki taksit kartının da tutarının bir kısmı taksitlere bölünmemişse, bölünmemiş kısım ödenince kartların Kalan'ı düşmeyebilir; bakiye ve Gecikmiş Borç doğrudur (S-257-8, 2.5.8'de düzeltilir).
2. Aynı müşteride art arda birkaç borç silme ve borçtan büyük Alacak Yaz sonrasında bölünmemiş kartta küçük bir Kalan görünebilir; bakiye doğrudur (S-257-6a / 6b, kullanıcı kararı).
3. Alıştan iadesi olan müşteride Gider Ödemesi'nin yazdığı gider seyrek olarak yanlış olabilir (kullanıcı kararı, istisna).
4. Tamamı KDV paylı Değersiz yazılmış faturaya, müşterinin başka borcu varken iade girilirse KDV indirimi iki kez sayılabilir.
5. 31 Aralık'ta karşılıklı kapanmış fatura, devirden sonra Kapatılacak Fatura ve Mahsup Et listesinde seçilemez.
6. Eski sürümün fazla kestiği taksit kartı kendiliğinden düzelmez.

## GÜNCELLEYİNCE

Devri 2.5.5 ya da 2.5.6 ile yapan ofis Devri Yenile'yi bir kez çalıştırır. Başka yapılacak iş yoktur.
