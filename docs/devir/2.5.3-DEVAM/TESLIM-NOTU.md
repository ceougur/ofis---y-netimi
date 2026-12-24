# DestekOfis 2.5.3 — Teslim notu

22.12.2026. Bu dosya arşiv içindir; GitHub yayınına YÜKLENMEZ.

## DENENEN (son aday)

- Bütün birim ve API testleri: 8.167 test, kırmızı 0 (UTC); değişen kodun komşuları 6.141 test (İstanbul saati).
- GitHub'da Linux ve Windows, Node 22 ve 24; ekran senaryoları; Windows kurulumu iki koşu: CI #1196 ve #1197 (ikisinde de bütün işler yeşil), Windows kurulum paketi #94 ve #95 yeşil.
- Uzun Doğrulama: rastgele sırayla 5.000'er işlemlik 10 koşu (biri ayrıca Windows'ta), tek sıralı 10.000 işlem, güvenilirlik koşuları: #6012, 27 işin 25'i yeşil; kırmızı iki satır aynı nedenden (kabul edilmiş 17 kayıt, yayımlanan 2.5.2 ile aynı).
- Programı görmeden yazılmış iki bağımsız hesap modeli: cari ve taksit 36.129 denetim, muhasebe defteri 187 denetim, iki saat diliminde fark 0.
- 2.5.1 ve 2.5.2'nin gerçek koduyla üretilmiş dosyalar 2.5.3'le açıldı, devredildi ve karşılaştırıldı (dört koşu).
- İadenin kartı küçültmesi (2.5.2'deki kural): 2.5.2'nin gerçek koduyla yan yana 160 rastgele dizi (91.750 sayı), Dönem Kilidi varken yazılıp kilidi sonra kalkan iadelerde de; ekrandan 2.5.2 ile
  satır satır aynı.
- Bağımsız kontrol (kodu ayrı gözle okuyan ve 2.5.2 ile yan yana koşan ajan): 16 cari × devirsiz / kilitli / devirli, 2.5.2 verisinin açılışı, düzenleme / silme / iptal / geri yükleme yolları; gerileme
  bulunmadı.
- Ekrandan günlük iş akışı: kart tahsilatı, taksit ekleme, iade, tahsilat silme, taksitlendirme, cari kartı, Taksitler listesi, Vade Takip; ekran görüntülerine bakıldı.
- Hız: 100.000 hareketli dosyada 2.5.2 ile önce / sonra; yavaşlama bulgusu yok (açılış 89 → 74 sn, Dönem Kilidi'ni ileri alma 50 → 5 sn).

## DENENMEYEN

- Çok kullanıcı ve büyük ölçek: 30 eşzamanlı kullanıcı, 1.000.000 satır (planlı ayrı test).
- İki sekmede ya da iki kullanıcıyla aynı anda devir ekranı; Denetle sürerken adım değiştirip dönmek; geri yüklenmiş şirkette saklı 2.5.2 raporu.
- Aynı dosyada üçüncü ve sonraki devirler; ikinci devirden sonra iki yıl önceki KDV azalışının ekrandan denenmesi.
- Canlı e-Fatura / e-Arşiv iptali ve Dönem Kilidi altındaki faturanın entegratörlü iptali; canlı WhatsApp gönderimi.
- Devirli dosyada hareketsiz carinin kart okuma süresi (ölçüm verisinde böyle cari yok).
- Güncellemede Silinenler'den geri yüklenen eski iadenin kestiği taksitin yeniden kurulması.
- Diğer Gelir / Diğer Gider formunda yalnız klavyeyle (Tab ve ok tuşları) dolaşma.
- Taksitli satış iadesinde karşılıksız çek, Dönem Kilidi'nin sonradan kalkması ve devirli dosya ekrandan yürünmedi (API'den ve rastgele koşularla denendi); alıştan iade ayrıca denenmedi
  (taksitli alış yok).
- Mali müşavir incelemesinde bakılmayanlar: karşılıksız / kısmi Değersiz Alacak, vergi tebliğlerinin resmî metinleriyle karşılaştırma.

## BİLİNEN SINIRLAR

Ayrıntı: `docs/2.5.3-DEGISIKLIKLER.md` → Teslim notu.
1. Banka → Diğer Gider ile girilmiş ESKİ giderler 653 hesabında görünebilir; mali müşavirle kontrol edilir.
2. Dönem Kilidi büyük dosyada (100.000 hareket) hâlâ 20–40 saniye sürer, bu sürede program öbür isteklere yanıt vermez. 30 saniyeyi aşarsa ekran "Sunucu zamanında yanıt vermedi." yazabilir; kilit yine de
   değişir, sayfayı yenileyip kilit tarihine bakılır.
3. Devirden önce Şüpheli Alacak'a alınmış faturalar devirli dosyanın Açık Faturalar'ında görünmez (bakiye doğru); 2.5.4'te düzeltilir.
4. Devri Yenile'nin düzeltme oturumunda taksitli satışa iade girilirse Bitir durur; Vazgeç → Devri Geri Al → iade → yeniden devret; 2.5.4'te düzeltilir.
5. Faturasız kira gibi − Ödeme ile girilen giderler zilde "Tahsilat alınmadı" diye görünür; Banka → Diğer Gider'den girilir.
6. Seyrek uç durumlar (ayrıntısı sürüm belgesinde): devirden önce Ocak tarihiyle yazılmış kısmi iade + karttan alınmamış ödeme + eski başka borç; kısmi iadede çıkan taksit;
kilit kaldırılmış ya da geriye alınmışken iadeli Mevcut Borç kartının küçük görünmesi (kilit yerine konunca düzelir).
7. 2.5.2'de de var: devir başlarken süren toplu WhatsApp gönderimi için ekran 'durdurulacak' yazıyor, program durdurmuyor; kalan kişilere devirden sonra da gider. 2.5.4'te durdurulur.
8. Çok büyük dosyada (100.000 hareket) yıl sonu devri yaklaşık 10 saniye daha uzun sürer (son ölçümde 58 → 69 sn); yılda bir yapılan iştir.
