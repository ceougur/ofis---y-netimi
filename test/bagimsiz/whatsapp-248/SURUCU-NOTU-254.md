# Sürücü notu — 2.5.4 (ana oturum; kâhin DEĞİŞMEDİ)

`surucu.mjs` 2.5.4'te kâhinin girdisini programa daha doğru taşıyacak biçimde tamamlandı. Kâhinin modeli, senaryoları ve elle beklenenleri aynen durur (ders 40).

| Not | Ne değişti |
|---|---|
| S-42 | `vadeler[{vade, kalan, supheli?}]` artık programın kendi kayıtlarıyla kurulur (vadeli borç, gerekirse vadeli açık fatura, Şüpheli Alacaklar kaydı); sonra cari kartı okunur. Kart kâhinin girdisini vermiyorsa senaryo GEÇERSİZ yazılır, fark sayılmaz. Önceden kalemler taksit kartıyla kuruluyor, `supheli` işareti hiç taşınmıyordu (35 senaryo hiç karşılaştırılamamıştı) |
| S-42 (kalemsiz) | Kalem listesi veren senaryoda kalemsiz borçlu hatırlatmaya seçilmişse bakiyesi vadesi ileride borçtur (TEMEL-02 B) |
| S-109 | "Başarısızları Yeniden Dene"de başlatma anında elenen kişi, kâhinin "gönderim anında Atlandı" dediği kişiyle eşlenir |
| S-114 | Kişi başına Yine de Gönder ayrı gönderim açar; kâhinin tek "yeniden dene" olayı, son işi Başarısız olan her gönderimde ayrı ayrı basılır (S22-03) |
| çıkış | Sonuç yazıldıktan 5 saniye sonra süreç kapanır (kurulumu düşen senaryonun sunucusu koşuyu asılı bırakmasın) |

GEÇERSİZ kalması beklenenler: S17-01, S17-02, NB5-01, NB5-02, S29-03 (programda serbest alacak önce en eski kalemi kapatır; bu girdi kurulamaz), S30-02, S62-02 (senaryonun saati deneme süresinin dışında; silme talebi alınmaz).
Karşılaştırılamayan olaylar: `yeniden_baglan`, `baglanti_suresi_doldu` (SD1837-01…03, SD1915-01…05).
Bilinen sınıf (2.4.9'dan beri): `pencere_farkli_alici` — program sonucu belirsiz iletiyi günlük sınırda SAYAR, kâhin saymaz. Günlük sınır 1 olan S22-01, S23-01, S29-04'te bu yüzden sıra da değişir.

Açıklanan, program kusuru sayılmayan farklar (2.5.4 birleşik ağacı, 22.12.2026):

| Senaryo | Neden |
|---|---|
| S22-03 | Şüpheli kaydı açılmış kişi programda "Başarısızları Yeniden Dene"ye basıldığı anda elenir, işi Başarısız kalır ve nedeni ("Şüpheli Alacağı Var") yazılır; kâhin işi sıraya alıp gönderim anında Atlandı yazar. İki yolda da kişiye ileti gitmez |
| S23-03 | Kâhinin kendi notuna göre bu programda geçersiz: zincirdeki deneme beklerken asıl işte Yine de Gönder sunulmaz |
| S71-01 | Silme talebinden sonra program "yeniden denenecek başarısız ileti yok" der, "Telefon Yok" demez; ileti gitmez (eski programda da aynı) |
| SW21-04 | Günlük sayaç tam 24. saatte okunuyor; program 24 saat önceki anı saymaz |
| E2-03, E4-02, G3-04, G6-05, J10-03, S16-04 | Eski programda da aynı fark (önceki güncellemelerde açıklandı) |
