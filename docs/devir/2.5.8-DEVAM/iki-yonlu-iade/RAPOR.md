# 2.5.8 / İKİ YÖNLÜ İADE (ET-63) raporu

Taban be60a8e70 · dal ajan-258-iki-yonlu-iade · yedek claude/ajan-258-iki-yonlu-iade · son ürün kodu e9c730ddc

## 1. SONUÇ
ET-63 DÜZELDİ, ama "bozulan 0" ölçüsü TAM SAĞLANMADI: 815 rastgele müşteriden 2'si sayaçta BOZULAN. Biri elle hesapta doğru çıktı; öbürü (t94#6, yalnız yıl kilidi / devir varken) gerçekten açık, bölüm 7'deki soru yanıtlanmadan birleştirmeyin. Üçüncü düzeltme turu açılmadı (görev kuralı).
Kusur tabanda aynen vardı (k5b / k5c, plandaki sayılar). Artık bir tarafın kendi iadesi yüzünden boşta kalan para, öbür tarafın iadesinin geri ödemesi sayılmıyor; yalnız iade olmasaydı da fazla kalacak para sayılıyor. 25.10.2026 kararının sırası (açık iade → kapatıcı iade → avans) değişmedi, "artan"ın ölçüsü daraldı. Kuyruk ve kapama defteri birlikte değişti. Göç yok.

## 2. Kabul tablosu (satışın açığı / alışın açığı; bakiye)
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| Satış 1.000, alış 800, ikisi ödendi, 300 ve 200 iade | 100 / 200; −100 | 0 / 0; −100 | 0 / 0; −100 |
| Aynısı, sonra 100 ödeme, 50 tahsilat | 150 / 200; −50 | 0 / 0; −50 | 0 / 0; −50 |
| k5c'nin yedi tutarı (m1–m7) | yedisinde ödenmiş fatura açık | 0 / 0 | 0 / 0 |
| Kısmi: 500 ve 400 ödendi, 300 ve 150 iade | 200 / 250 | 200 / 250 | 200 / 250 |
| Gerçek fazla: 1.300 tahsilat, 500 ödeme | 0 / 300 | 0 / 300 | 0 / 300 (karar durur) |
| Yalnız 50'si fazla: 1.050 tahsilat, 500 ödeme | alış 300 | 0 / 150 | 0 / 150 |
| Taksitli satış, alışın 600'ü ödendi | alış 200, kart 0 | 0, kart 0 | 0, kart 0 |
| Bir satışın iki kartı, 400 karttan | kartlar 300 | 300 | 300 |
Yıl sonu devri yapılmış ve yapılmamış dosyada aynı. Fatura listesi iki fatura için "Ödendi", takvim boş, Alacak Yaşlandırma'da satır yok.

## 3. Değişen dosyalar
- `server/lib/obligation-queue.mjs` implicitRefunds: `ownReturned`, `held`. `server/lib/invoice-settle.mjs` passes: aynı kural.
- Planın denemesinden ayrılan: borcu başka parayla kapanmış Mevcut Borç kartı olan caride kural 2.5.7'deki gibi kalır. Yoksa ödenmiş satışın kartında 50 Kalan görünüyordu (ilk iki biçimde çıktı, üçüncüsü eski davranışa dönüş).
- Yeni: `test/iki-yonlu-iade-258.test.mjs` (57), `test/fixtures/iki-yonlu-rastgele-258.mjs` (bağımsız model + tohumlu dizi).

## 4. Beklentisi değişen test
Yok.

## 5. Kanıt
- Yeni sınama: yeni kodda 57 / 57 (UTC ve Europe/Istanbul); dosyanın aynı hâli eski kodda 30 / 57 kırmızı ("satış 100, alış 200, beklenen 0, 0").
- Elle mutasyon 8 / 8 yakalandı. İlk turda iki mutant yaşadı (kart koşulu, kendi kartı); hücre eklendi. Üçüncü yaşayan satır etkisizdi, silindi.
- RASTGELE (eski ve yeni ağaç aynı diziyi yürütür; 815 müşteri, 12.621 okuma, 4.069'u iki yönde iadeli, 30.899 belge satırı): düzelen 1.208 + 5, sayaçta BOZULAN 5, uzaklaşan 1, yaklaşan 8, modelin iki okuması arasında 2. Tek yönlü / iadesiz caride değişen 0; bakiye farkı 0. Karışım: iki yönde faturadan ve stoktan iade, Borç Yaz, silme, geri yükleme, iade iptali, çek, cariden, karttan ve faturaya bağlı para, şüpheli / değersiz, aylık kilit, yıl kilidi, devir.
- **BOZULAN 5 + uzaklaşan 1 = İKİ MÜŞTERİ, bakın:**
  - t38#18 (3 okuma; iki kartlı satış): bakiye 600; yeni 550 + 50 alacak, eski 600. Ödemeden önce eski kod satışı 1.050 gösteriyordu (doğrusu 850, yeni 850). O gün gecikmiş taksit 300, ona fazla ödenmiş 200; 450 tahsilat önce 300'e, sonra 150'ye gider → 550 + 50. Model iadeyi ilk taksitten düşüyor, program iki karta bölüyor. Yeni sayı elle doğru.
  - t94#6 (2 + 1; yıl kilidi ya da devir varken): bakiye 200. Son adımda yeni kod satışta 100 açık, eski kod ve model 200. Bir adım önce eski 250 + ödenmiş alışta 50, yeni 100, model 200. Kilit ve devir yokken yeni kod 200 = model. Takvim ve Gecikmiş her durumda 200. Neden (çıkarım, kodda adım adım izlenmedi): kapanmış yılın dağılımı sabit tutuluyor, kalan 100 iade alacağı olarak duruyor.
- Kart Kalan toplamı: 10 okumada eski modele uyuyor, yeni uymuyor; 4 müşteri: t38#18 (5 okuma, yukarıda) · t52#17 (3): "iade edilen mal hiç alınmamış" ikizi ESKİ kodda yeninin sayısını verdi (kart 125) · t35#2 (1): kilitsiz yeni kod 400 = model; yıl kilidi / devirde 350, çünkü geçen yıl alışla kapanan 50 kapalı kalır, eski kod aynı satışı 500 gösteriyordu (doğrusu 400) · t31#7 (1): satıştan kalan 600'ün 300'ü kartta, 300'ü faturada; sayacım yalnız kartı topluyor.
- Gecikmiş: 12 okumada yalnız eski modele uyuyor, 119'unda yalnız yeni. Okunan örneklerde fark o gün yazılan kaydın vadeli sayılmasından; on ikisi tek tek okunmadı.
- Karşılaştırılmayan 601 belge satırı: 597'si devirden sonra arşive giden kartlı satış (fatura ekranı yok; kart Kalan'ı okundu), 4'ü iki sürümün yanıtı ayrıldıktan sonrası: karttan tahsilat yenide "kart ödendi" diye reddediliyor, eski kod ödenmiş kartı 300 açık sayıp alıyordu.
- İki sürümde de modelden farklı 235 satır: çoğu kartlı satış; değişmedi, kovalanmadı.
- Komşular (UTC): 138 dosya, 3.060 sınama, 3.059 yeşil. Kırmızı 1: `obligation-input-250` ("OZ 001 Stok Taksit"); taban kopyasında da aynı iletiyle kırmızı.
- Komşular Europe/Istanbul: 18 dosya, 1.148 sınama, hepsi yeşil (iade, geri yükleme, kart, mahsup, devir, mutabakat, ikiz, değersiz).
- Cari kâhini (`test/bagimsiz/cari/kos.mjs`): taban 57.329 / 57.834, 505 fark; yeni kodda senaryo ve fark satırları tabanla birebir aynı (767 satır, aynı özet). Yeni ağaçta mutasyon taraması yarıda kesildi (görevde koşulmaz), o koşunun çıkış kodu yok. Kâhinde ET-63 durumu yok: eklenmeli.

## 6. DENENMEYEN / BİLİNEN SINIRLAR
- DENENMEYEN: tam `npm test`, e2e, ekran görüntüsü (istemci değişmedi), büyük veride süre (iki yönde iadesi olmayan caride ek iş yok; olanda ek sorgu ya da geçiş yok), ikinci devir, muhasebe kâhini, mobil; Windows.
- ŞÜPHELİ / DEĞERSİZ: tek yönlü ya da iadesiz caride 464 satırın hiçbiri değişmedi. İKİ yönde iadesi olan şüphelili caride ise satır değişir (305 satırın 49'u): görev metnindeki "hiçbir satır değişmez" bunu da kapsıyorsa kod ona uymuyor. Ayırmadım: müşteri şüpheliye alınınca ödenmiş faturası yeniden açılırdı.
- Borcu başka parayla kapanmış Mevcut Borç kartı olan iki yönlü caride eski görünüm sürer.
- Vadesi ileride olan alış: satıştan boşta kalan para daha eski olduğu için ödeme önce onu karşılar; alışta 100 açık kalabilir (bakiye −100 ile aynı; S98 = A).

## 7. Yeni bulgular
SORU (uç durum): Müşteriyle iki yönde alışveriş ve iki yönde iade var, 2026 kilitlendi ya da devredildi, 2027'de bir iade daha yazıldı. Müşterinin borcu 200; takvim 200 diyor, ama satış faturası 100 açık görünüyor (815 rastgele müşteride 1).
- A) Düzeltme böyle girsin, bu durum BİLİNEN SINIR olsun (ÖNERİ: bakiye, takvim ve Gecikmiş doğru; eski kod bu müşteride ödenmiş alışı da açık gösteriyordu).
- B) Kapanmış yıl için ayrı kural yazılsın (yeni tur; kapanmış yılın sayılarına dokunma tehlikesi var).
- C) Uç durum, ET-63 hiç girmesin, 2.5.7'deki gibi kalsın.
Gözlem: `obligation-input-250` tabanda da kırmızı, dokunulmadı.

## 8. Kılavuz ve sürüm notu
Ekranda değişen söz yok. Not: "Hem alıp hem sattığınız müşteride iki tarafta da iade varsa ödenmiş faturalar 'Ödendi' kalır."
