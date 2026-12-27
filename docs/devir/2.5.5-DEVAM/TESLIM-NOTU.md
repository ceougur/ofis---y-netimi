# DestekOfis 2.5.5 — Teslim notu

26.12.2026. Ana dal: 829b13f76. Bu dosya arşiv içindir; GitHub yayınına YÜKLENMEZ.

## DENENEN (son aday)

- Bütün birim ve API testleri, son kodda iki kez: UTC ile 9.383 / 9.383, İstanbul saatiyle 9.383 / 9.383; atlanan yok. (Bundan sonra programda yalnız üç raporun alt satırının görünümü değişti: aşağıda, ekran adımları.)
- GitHub'da Linux ve Windows, Node 22 ve 24: her birinde 9.389 / 9.389 test, atlanan yok (CI #1211 ve #1212). Uzun Doğrulama #7696: 27 işin 27'si yeşil. Ana dalın koşusu #1213 (birleşim 829b13f76) da bütün işleriyle yeşil. Windows kurulumu üç koşu, üçü de yeşil (#106, #107, ana dalda #108).
  Uzun Doğrulama'nın önceki koşularında üç rastgele dizi (tohum 3, 4 ve 5) kırmızı çıktı. Nedeni programda değil, sonucu denetleyen test modelindeydi: birden çok taksit kartı olan müşteride iptal ve iadenin ölçüsünü eksik biliyordu.
  Model düzeltildi, kalıcı testi eklendi; program kodu değişmedi ve bütün GitHub testleri baştan koşuldu. Bağımsız kontrol programda hata bulmadı; test modelinde üç dar eksik kaldığını buldu (birden çok taksit kartı olan müşteride: kartına fazla ödeme yapılmışsa iptalde ve iadede fazladan alarm; parası çok olan müşteride kartların küçülme sırası her zaman denetlenmiyor).
  Aynı program kodu, sıraya karşı daha sıkı olan önceki kuralla da koştu: tek kırmızı elle hesaplandı, program doğruydu. İptal ayrıca aşağıdaki ikiz karşılaştırmasıyla ölçüldü; modelin eksikleri 2.5.6'da kapanır (2.5.6 listesi B26).
- İkiz karşılaştırması (aynı adımlar, birinde fatura hiç kesilmemiş): 672 rastgele dizide açıklanamayan fark 0. Kapsamı fatura iptalidir; iade bu denemede yoktur (2.5.6'da genişler).
- Ekran senaryoları bu makinede, müşterilerin bugünkü tarayıcı kuşağıyla (Chromium 158): GitHub'ın 172 adımının hepsi, 11.081 denetim. 168 adım ilk koşuda yeşil. Kalan dördünün üçü eski kurala göre yazılmış testti;
  biri gerçek görünüm hatası buldu (Büyük Defter'in alt satırında "Dönem Toplamı" kesik okunuyordu; sayılar doğruydu). Dördü de düzeltildi, yeniden koşuldu, yeşil. GitHub'ın listesinde olmayan 24 senaryo: 21'i yeşil;
  üçü eski kurala ya da eski rapor listesine göre yazılmıştı, düzeltildi, yeşil (55 / 55, 67 / 67, 27 / 27).
- Dokunmadan kaydet: bütün düzenleme pencereleri dolu kayıtla açılıp hiçbir şey değiştirilmeden kaydedildi, veri tabanında hiçbir bilgi değişmedi (son kodda: fatura 523, para 1.257, genel 366 denetim).
- Programı görmeden yazılmış hesap modelleri: cari 43.055 / 43.055 (412 satır önceden yazılı bilinen sınır); muhasebe 335 senaryo, açıklanmamış fark 0. Son programla yinelenen cari koşusu 38.446 + 4.609.
- Yıl sonu devri ve yedek, tek akışta: devir → yedek → çalış → geri yükle → bütün ekran, rapor ve tablolar yedek anındakiyle aynı → aynı işi yeniden yap → Devri Yenile. Küçük dosyada ikinci yıl devri ve ikinci geri yükleme
  dahil 28 / 28; 1.487 carili büyük dosyada, devirden önce Ocak'ta da çalışılmış hâliyle 22 / 22. Devir öncesi = sonrası: bakiye ve Gecikmiş 1.484 / 1.484 caride aynı. Devir öncesi yedek reddedilir ve nedenini yazar.
- 2.5.4, 2.5.3 ve 2.5.1'in kendi programıyla üretilmiş 14 aylık veri 2.5.5 ile açıldı ve devredildi: her birinde 3.684 bakiye karşılaştırması (devredilmiş = devredilmemiş), açıklanamayan fark 0.
- Gider Ödemesi: bağımsız modelle iki saat diliminde aynı; 2.376 rastgele karşılaştırmada düzelen 138, bozulan 0; devredilmiş dosya = devredilmemiş dosya (183 cari).
- Hız: 100.000 hareketli dosyada 2.5.4 ile yan yana, ikinci tur ters sırayla: günlük ekran ve raporlarda fark edilir yavaşlama yok. Yıl sonu devri ve Devri Yenile yaklaşık 15 saniye uzadı (yılda bir; bilinen sınır).
- 20 kişi aynı anda (100.000 hareketli dosya, iki şirket; 25.12.2026): kişi başına 20–40 saniyede bir iş, herkesin önünde açık pencere, biri kayıt girince öbürlerininki yenilenir. Kaydet çoğu zaman 0,1 saniyenin altında, Cari penceresi 0,2, rapor 0,5 saniye; ara sıra 1–2 saniye. Para toplamları doğru.
  2.5.4 ile dört ayrı düzende yan yana: fark edilir yavaşlama yok. Süreler ana makinenin yanıtıdır; ofis ağı ve ekranın çizilmesi ölçülmedi. 100.000 hareketli dosyada en ağır raporlar: Defter Mutabakatı yaklaşık 7, Bilanço ilk açılışta 3 saniye; öbürleri 3 saniyenin altında.
- Günlük işin TAMAMI altı bağımsız gözle (mali müşavir, ekran ve on başlık) yürüdü; bulguları kapatıldı, son düzeltmelerin bağımsız kontrolünde YÜKSEK / ORTA program hatası kalmadı. Alt satır görünümünün kontrolü: temiz (Büyük Defter, Bilanço, Gelir Tablosu; telefon, küçük ekran, %125 ve %150 ölçek).
- İşleyiş süzgeci: 2.5.4 ile 2.5.5'te aynı günlük adımlar yan yana; farkların hepsi karar numarasıyla açıklandı.
- Arıza: gerçekten dolu diskte ve başka programın kilitlediği dosyada tahsilat, yedek, devir ve Devri Yenile denendi; disk devrin 14 ayrı anında doldu. Hiçbirinde veri değişmedi, yarım ya da çift kayıt olmadı; yer açılınca aynı iş geçti. Yarıda kesilme testleri tam testin içinde, yeşil.
- Ekrandan günlük iş akışı (13 adım, Excel yüklemeden Devri Yenile'ye), sayılar elle hesaplı: 46 / 46; 2.5.4'ün aynı yürüyüşüyle bütün sayılar aynı. 2.5.5'in yenilikleri de tek akışta yürüdü: aynı kira üç ay üç yolla (kutu baştan, sonradan Düzelt, Karşılığını Yaz) aynı sonucu verdi; fatura iptali, Gelir Tablosu, Bilanço, Büyük Defter, KDV Özeti, devir ve Ocak kirası elle hesapla aynı.
- Kılavuz: ekrandaki adlarla 795 / 795; PDF 39 / 39.
- Ayrı güvenlik işi 25.12.2026'da canlıya alındı ve canlıda denendi; bu sürüm onun program parçasını taşır.

## DENENMEYEN

- Büyük ölçek: 30 eşzamanlı kullanıcı, 1.000.000 satır (hazır; yayından sonra GitHub'da koşulur, kullanıcı kararı 25.12.2026). 20 kişi çalışırken muhasebe raporları; herkesin aynı anda aynı işi yapması.
- Gerçek WhatsApp gönderimi ve canlı e-Belge servisi (gönderim, iptal).
- İkinci yıl devrinden SONRA yedek / geri yükleme büyük dosyada (küçük dosyada temiz); üçüncü ve sonraki devirler.
- Koyu görünüm; Firefox ve Safari; ekran okuyucu; gerçek telefon (telefon ekranı ölçüsü tarayıcıda denendi).
- Dakikalarca süren gerçek kilit beklemesi (yalnız kurularak denendi).

## BİLİNEN SINIRLAR

Tam liste: `docs/2.5.5-DEGISIKLIKLER.md` → Teslim notu. Öne çıkanlar:
1. 31 Aralık Dönem Kilidi'ni yeni yılın alışlarını girmeden koyun; girdiyseniz kilitsiz devredin (ürünlerin Alış Fiyatı; 2.5.4'te de böyle; 2.5.6'nın ilk işlerinden).
2. İkinci yıl devri iki durumda durur, dosya değişmez (2.5.4'te de böyle; en erken Ocak 2028, 2.5.6'da düzelir — kullanıcı kararı S-255-44 = A). 2025 ve 2026'yı ardı ardına değil, doğrudan 31.12.2026'yı devredin.
3. "Sadece Bakiyeyi Aktar" ile devredilmiş dosyada geçen yıldan kalan iade borcu, Gider Ödemesi'nde alınmış para sayılır.
4. Gelir Tablosu ve Bilanço yasal mali tablo değildir; amortisman, reeskont ve vergi karşılığı hesaplanmaz.

5. Disk doluyken elle yedek alınırsa iletinin sonunda İngilizce bir ek görünür; dolu diskte kayıt reddedilirse cümle nedeni söylemez (2.5.4'te de böyle). Veri etkilenmez; yer açıp yineleyin.
6. Taksit kartı ve iade (hepsinde bakiye doğru; 2.5.4'te de bu müşterilerin kart toplamı yanlıştı; 2.5.6 listesi §1.7 ve §2.5):
   - Taksitli faturadan iade alınınca, başka bir faturaya açılmış taksit kartı olan müşteride Gecikmiş iade kadar fazla çıkabilir (örnek: 750 yerine 850; 2.5.4'te aynı). Bir faturanın iki karta bölündüğü müşteride de benzeri olur.
   - Aynı müşteride bir de Alacak Yaz varsa ikinci kartın Kalan'ı eksik yazar (500 yerine 400), aradaki 100 o kartın faturasında açık durur: 400 + 400 + 100 = borç 900. 2.5.4 aynı müşteride 500 + 500 + 100 = 1.100 gösteriyordu.
   - Karta Alacak Yaz yapıldıktan SONRA iade gelirse kart iadeden fazla küçülür, fark faturanın kendisinde açık durur (borç 400 = kart 300 + fatura 100). Toplam doğrudur. 2.5.4'te kart 400 yazıyordu, ama faturadaki 100 de ayrıca açık göründüğünden toplam 500 çıkıyordu.
   - Önceden ödenmiş taksitli faturanın iadesinden sonra ikinci kartın Kalan'ı 0 yazabilir (borç 300 iken; 2.5.4'te 100, o da yanlış); Gecikmiş doğrudur.

## GÜNCELLEYİNCE DEĞİŞEBİLECEK SAYILAR

- Güncelleme veri dosyasına yalnız yeni alanlar ekler, önce tam yedek alır; tutarlar, bakiyeler ve taksitler değişmez.
- İptal edilen fatura artık iptal gününde ters kayıt bırakır; yalnız bundan sonraki iptaller için geçerlidir. İptal edilmiş belge silinmez, "İptal Edildi" olarak kalır (S-255-3 = A).
