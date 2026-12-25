# TASLAK (sürüyor) — dar kontrol, fark 400441c28..8499a3f30
## V (bitti): V1, V2, V3 hücreleri tuttu (devirli = devirsiz; Sadece Bakiyeyi Aktar, Ocak'ta ters çevrilen Aralık ödemesi, yeniden kesilen Aralık mahsubu, Kasa'dan Diğer Vergi dahil)
- BULGU V-1 (aday, ORTA/DÜŞÜK): 2.5.4 ile devredilmiş, Devri Yenile yapılmamış dosyada geçen yılın 1.000'i (200 stopaj + 800 KDV) Ocak'ta TAMAMEN ödendikten sonra
  Ocak mahsubu (400 KDV) kesilince pencere "Geçen yıldan devreden 400,00 TL türlere ayrılmadı" yazar (devreden kalmadı) ve 400'lük Muhtasar ödemesini sormadan alır.
  server/routes/tax.mjs:110 `out.unsplit = min(spread.left, out.total)`: left ödenen KDV'yi düşmez.
## Ç (API bitti): Ç1, Ç2, Ç3 tuttu; alış / ciro / taksitli / cari değişimi / kilit eski kodla aynı, mutabakat yeşil
- BULGU Ç-1 (ORTA): faturada karttan önce 100'lük no'suz senet varken, karttan sonra Düzenle ile AYNI tutarlı no'suz ikinci senet eklenince yeni senet eskinin anını alır:
  bakiye 700, kart Tahsil 0 / Kalan 800 (yayındaki 2.5.4: 100 / 700; 400441c28: 0 / 800). invoices.mjs `keepers.cheque` formda kimliğiyle duran satırı da eşliyor.
- Ç-2 (400441c28'de de var, 2.5.4'e göre gerileme): karttan önceki çekin tutarı Düzenle ile 120 → 300: bakiye 600, kart Kalan 780 (2.5.4: Tahsil 180 / Kalan 600).
## L (bitti): 13 adımda liste = kart = yeniden açılan program = Açık Faturalar
## N (ekran) — BULGU N-1 (YÜKSEK: veri; dar koşul): başkasının notu SESSİZCE siliniyor
Ayşe Notu Kaydet'e basar ve pencere açılmadan yazmayı sürdürür (" devamı") → "Bu Kaydın Notu Değişti" → İkisini Birlikte Kaydet (kayıtlı: "Temel +Veli yazısı\nTemel +Ayşe"; kutuya
birleşik metin KONMAZ, kutuda "Temel +Ayşe devamı" durur) → yeniden Notu Kaydet → soru YOK, kayıtlı not "Temel +Ayşe devamı": Veli'nin yazısı gitti. hof-boot.js fillNoteBox / known.
## S (ekran): S1 tuttu; 7 gecikme × 2 yazım hızında miktar / fiyat kaybı yok; listeden başka ürün seçimi doğru
