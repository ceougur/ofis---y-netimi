# DestekOfis 2.5.6 — Teslim notu

27.12.2026. Ana dal: bdec840ff. Bu dosya arşiv içindir; GitHub yayınına YÜKLENMEZ.

2.5.6 yalnız ana ekranı yeniler. Kaydı tutan ve hesabı yapan sunucu kodu 2.5.5 ile satırı satırına aynıdır (`server/`, `bulut/`, kurulum betikleri: değişen dosya 0).

## DENENEN

- GitHub, ana dalın son kodu: Linux ve Windows, Node 22 ve 24, her birinde 9.394 / 9.394 test, atlanan 0; ekran testleri, bağımsız hesap modelleri ve mutasyon işi yeşil (CI #1225). Windows kurulumu üç koşu, üçü de yeşil (#117, #118, ana dalda #119).
  Aynı kodda birleşimden önce CI #1223 ve #1224 ile Uzun Doğrulama #7857: 27 işin 27'si yeşil. En uzun iş 181 dakika.
  Önceki dört turda birer iş kırmızı çıktı; dördünün de nedeni bulundu, hepsi testin kendisindeydi (özet satırının biçimi, sahte sunucunun kısa süresi, gece saatinde yanlış kurulan saat, yıl sonuna düşen tarih). Program değişmedi, her seferinde bütün testler baştan koşuldu.
- Eski ekran (2.5.5) ile yeni ekranın sayımı: 57 durum, 2.267 düğme ve kutu, 487 modül ekranı, 1.239 tıklama. Kaybolan 0, farklı açılan 0. Yeri değişen 40; bilerek değişen yazı ve görünüşler adlarıyla listelendi.
- İki göz: birbirini görmeyen iki inceleme, aynı verilerle eski ve yeni ekranı yan yana açtı (1.729 satır döküm; 53 günlük iş, 267 düğme). Kaybolan düğme, sekme, pencere yok; veri farkı 0. Buldukları beş görünüş kusuru düzeltildi. Ardından iki bağımsız kontrol: YÜKSEK / ORTA bulgu yok.
- Aynı iş iki ekrandan: 14 senaryo (kişi, cari, fatura, taksit, tahsilat, kasa, banka, çek, stok, belge, not, görev, WhatsApp, rapor, devir) bir 2.5.5'in, bir yeni ekranın düğmeleriyle yürüdü; oluşan bütün veri dosyaları satır satır karşılaştırıldı: 5.052 tablo, 8.709 satır, program farkı 0.
- Güncelleme: 2.5.5'in ürettiği iki ofisin verisi 2.5.6 ile açıldı; bütün tablolar ve dosyalar aynı (yalnız giriş izi eklendi, 2.5.5'te de eklenir).
- Ekran geçişi kare kare ölçüldü (yenileme, giriş, yönetimden dönüş, güncelleme sonrası): eski ekran hiçbir karede görünmüyor.
- Arama ve tarih kutuları insan hızında, duraklayarak yazılarak: harf kaybı 0, imleç kaçması 0. Kesik görünen ipucu yazıları düzeltildi.
- Dokunmadan kaydet: bütün düzenleme pencereleri değiştirilmeden kaydedildi, veri tabanında hiçbir bilgi değişmedi (GitHub'ın kalıcı adımı).
- İkiz karşılaştırması (aynı adımlar, birinde fatura hiç kesilmemiş): 1.978 rastgele dizide taksit kartlarının toplamı hiçbir zaman bakiyeyi aşmadı; iki dizide fark var, ikisi de aşağıdaki 1. sınırdır.
- İmzalı paket: denetimleri `denetim/` klasöründedir (içerik ana dalla bayt bayt aynı; eski sürümlerin gerçek güncelleyicisi görüyor, bozulmuşunu reddediyor).

## DENENMEYEN

- Büyük ölçek: 30 eşzamanlı kullanıcı, 1.000.000 satır (30 Aralık'ta GitHub'da).
- Bütün testler 31 Aralık tarihiyle de koşuldu: 9.394'ün 12'si düştü; 11'i denemenin yönteminden, 1'i takvime bağlı bir testten (düzeltmesi hazır), programdan kaynaklanan yok. EKRAN testleri 28–31 Aralık tarihiyle koşulmadı.
- İkiz karşılaştırması yalnız fatura iptalini kapsar; tahsilat silme, iade iptali, çek / senet geri alma ve devredilmiş dosya 2.5.7'de.
- Gerçek telefon, dokunmatik ekran, gerçek Windows ekran büyütmesi (ölçüleri tarayıcıda denendi), Firefox ve Safari.
- Gerçek WhatsApp gönderimi, canlı e-Belge servisi, yazıcı (bu sürümde değişmediler).

## BİLİNEN SINIRLAR

1. Stoktan taksitli satış geriye tarihli girilmişse (vadesi, daha önce girilmiş ve ödenmiş faturadan eski) o fatura iptal edilince taksit kartı 0'a iner, borç vadesiz açık borç olarak kalır; bakiye doğrudur, Gecikmiş 0 görünür. 2.5.5'te de böyledir; 2.5.7 başlarken karar sorulacak.
2. Güncelleme sırasında açık kalan sayfa, Yenile'ye basılana kadar eski ekranı gösterir.
3. Küçük ekranda uzun sayfa adı ve çok sekme varken tablo araması simgeye iner; basınca ya da Ctrl+Shift+F ile açılır. Boş (serbest) sayfada 1366 × 768 ve altında sayfa biraz kayar.
4. 2.5.5'in yıl sonu devri ve Dönem Kilidi sınırları aynen geçerlidir (docs/2.5.5-DEGISIKLIKLER.md).

## GÜNCELLEYİNCE DEĞİŞEN SAYI

Yok. Bakiyeler, taksitler ve raporlar 2.5.5'teki gibidir.
