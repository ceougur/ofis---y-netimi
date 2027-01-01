# Dördüncü bağımsız kontrol dalgasının sonucu (01.01.2027)

Kapsam: S-258-76 … 97'nin düzeltmeleri ve yıl sonu devri; beş inceleme, 32 bulgu. Tam metinler `sonuc.json`.
Bakılan ağaç: y7-258 = 4f43716fd; önceki = 23d041078; eski = v2.5.7.
Sütunlar: **Y** = ana oturum kendi koşusunda da gördü (üç ağaçta; `kos.sh`). Karar: **düzelt** = bu turun ya da onaylı işin eksik yeri ·
**sor** = aynı aile iki düzeltme turunu doldurdu (DÖNGÜ FRENİ) ya da yeni bulgu; üç şıkla sorulur, yanıt beklenir · **sınır** = BİLİNEN SINIR.

| Bulgu | Konu | Sınıf | Uç | Y | Karar |
|---|---|---|---|---|---|
| yil-sonu 1 | 94: Devri Yenile oturumunda Ocak taslağı yazılıyor, Bitir kapanmıyor | ORTA | hayır | evet | düzelt |
| yil-sonu 2 | 2.5.7 ile devredip tekrarı elle yeniden kuran müşteride 2.5.8'den sonra her ay iki taslak | ORTA | hayır | evet | sor |
| yil-sonu 3 | 94: ön denetimin zam tarifi "ilk taslak" diyor, doğrusu son taslak | DÜŞÜK | hayır | evet | düzelt |
| yil-sonu 4 | 94: ön denetim, carisi silinmiş tekrarı durduruyor, söylemiyor | DÜŞÜK | evet | evet | düzelt |
| yil-sonu 5 | 96: arşiv dosyası yokken iade penceresinin araması "Eşleşen fatura yok" diyor | DÜŞÜK | evet | evet | düzelt |
| kart-uclari 1 | 81: kart açıldıktan sonra yeni fatura büyürse kart yine eski faturayı içine alıyor | ORTA | hayır | evet | düzelt |
| kart-uclari 2 | 87: borcu iki karta bölünmüş işte Mahsup Et sonraki karttan düşüyor (Gecikmiş 550, doğrusu 350) | ORTA | evet | evet | sor |
| kart-uclari 3 | 91: Silinenler'den geri yüklenen indirimde gün ve tutar denetlenmiyor (bakiye −200, −700) | ORTA | evet | evet | sor |
| kart-uclari 4 | 91: taksitli fatura "Açık" yapılınca indirimin korumaları kalkıyor (bakiye −700, −1.200, −8.000) | ORTA | evet | evet | sor |
| kart-uclari 5 | 91: indirimden sonra taksitler silinince fazla para alınabiliyor (−200) | ORTA | evet | evet | sor |
| kart-uclari 6 | 87: iki karta bölünmüş işte iadeden sonra silinen karttan tahsilat geri yüklenmiyor | ORTA | evet | evet | sor |
| kart-uclari 7 | 91: taksit kartı yetkisi olmayana indirim reddinde kartın kalanı ve günü yazılıyor | DÜŞÜK | evet | evet | düzelt (S-258-19 = A) |
| iade-sirasi 1 | 76 (7b3f3a5c9'un gerilemesi): iki karta bölünmüş işte kilit kalkınca kartlar iadeden fazla küçülüyor | YÜKSEK | hayır | evet | sor |
| iade-sirasi 2 | 76: kilitli yılda aynı para iki kartta Ödenen (600 / 150 ve 200 / 150; alınan 150; önceki sürümde de) | ORTA | evet | evet | sor |
| iade-sirasi 3 | 76: kilitliyken tahsilat silinip kilit kalkınca Gecikmiş 100 fazla (400, ikizi 300; 2.5.7'de 300) | ORTA | evet | evet | sor |
| iade-sirasi 4 | 77: POS İşlemleri › İptal Et'ten sonra iade yeniden paylaştırılmıyor | ORTA | evet | evet | düzelt |
| iade-sirasi 5 | 77: Yeni Borç kartı silinince / tutarı düzeltilince yeniden paylaştırılmıyor | ORTA | evet | evet | düzelt |
| iade-sirasi 6 | 77: Değersiz satırı silinince yeniden paylaştırılmıyor | ORTA | evet | evet | düzelt (Değersiz paketiyle aynı dosya) |
| iade-sirasi 7 | 76: açık yılda iki karta bölünmüş tek işte iade sonraki karttan düşüyor | ORTA | evet | evet | sor |
| iade-sirasi 8 | 76: kilit kalkınca alacaklı müşterinin kart Toplam / Ödenen'i büyük kalıyor (200 / 200, açık yılda 100 / 100; yalnız gösterim, 2.5.7'de de) | DÜŞÜK | evet | evet | sor |
| liste-ekran 1 | 85/4: aynı kişinin aynı sekmede iki satırı varsa Kayda Git açmıyor | ORTA | hayır | evet | DÜZELTİLDİ 6cf67d5a8 |
| liste-ekran 2 | 84: karta eklenen yurt dışı telefonda "(2)", "-12" numaraya katılıyor | YÜKSEK | evet | evet | sor |
| liste-ekran 3 | 84: Ekvador / Paraguay numarasında "+ 2 kişi" bir Türk cebine dönüyor | YÜKSEK | evet | evet | sor |
| liste-ekran 4 | 84: kısa yurt dışı numarada arkadaki oda sayısı / "· 12" katılıyor | ORTA | evet | evet | sor |
| liste-ekran 5 | 84: tanınmayan işaretle bölünmüş numaranın son öbeği atılıyor | ORTA | evet | evet | sor |
| liste-ekran 6 | 84: teklif kabulünde özel tireli telefon yanlış müşteriyi öneriyor | ORTA | evet | evet | sor |
| liste-ekran 7 | 85/4: sohbetteki kayıttan Kayda Git öbür sayfadaki kişiyi sormadan açıyor | ORTA | evet | evet | DÜZELTİLDİ 6cf67d5a8 |
| liste-ekran 8 | 85/4: Vade Takip satırından Kayda Git öbür kişiyi açıyor | ORTA | evet | evet | DÜZELTİLDİ 6cf67d5a8 |
| liste-ekran 9 | 88: Kayıt Notları / Görevler raporu, kartın aynı kişi saydığını "belli değil" yazıyor | DÜŞÜK | hayır | evet | DÜZELTİLDİ 6cf67d5a8 |
| kapora-form 1 | 92: "Kalanın Tamamını Öde" karşı yönün borcunu avans sanıyor | YÜKSEK | hayır | evet | DÜZELTİLDİ 6fd944bb9 |
| kapora-form 2 | 97: kaporası silinen / günü düzeltilen faturada sonraki ödeme avans sayılıyor | ORTA | evet | evet | sor |
| kapora-form 3 | 97: kapora silinip elle taksit eklenince fatura büyürse taksitler kartı aşıyor | ORTA | evet | evet | sor |

Yedinci tam testin kta2-d81 kırmızısı (kilitliyken yazılan iadede, kilit kalkınca kart 300 / Ödenen 0; beklenen 600 / 300) iade-sirasi 1 ile aynı ekin gerilemesidir;
beklenti değiştirilmedi.

İncelemelerin doğrulayamadığı ve ana oturumun bakacağı yerler: devri 2.5.7 ile yapılmış dosyada 81 (eski 100, yeni 600, kartta 21 Ocak Gecikmiş 0; Devri Yenile'den sonra 100) ·
Alacak Yaz ile alacaklı müşteride düğme (92; yeni ölçüm borç sırasından olduğu için düzelmesi beklenir, sınanacak) · cari görme yetkisi olmayan kullanıcıya dönen avans
tutarı (92) · sütuna göre sıralanmış uzun tabloda aynı numaralı ikinci kişi (85/4) · Son Aktarımlar › Geri Al ve Değersiz'in geri yüklenmesi (77) · iki yıl önceki arşiv
okunamazken yeni devir (94).
