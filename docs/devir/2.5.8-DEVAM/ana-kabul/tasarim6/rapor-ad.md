# S-258-106 = A: raporlarda ekranda görünen ad yazsın

Seçilen A: "Düzelsin; raporda ekranda görünen ad yazsın." Örnek: tablodaki "Ayşe Yılmz" programda "Ayşe Yılmaz" diye düzeltilmiş (`POST overrides`); Kayıt Notları ve Görevler raporu hâlâ "Ayşe Yılmz" yazıyor.
Yerler: `server/routes/report-center.mjs` `caseTitles` ve `server/lib/case-page.mjs` `ownCaseRows`, `onePerson`; düzeltmelerin saklandığı yer (`overrides`), ekranda uygulanışı; not sınamasındaki "ad programda düzeltilmişse ekrandaki ad sayılır" hücresi (`test/not-sayfasi-258.test.mjs`).

İSTENEN: kaydın adını / başlığını yazan BÜTÜN yerler (raporlar, Excel / PDF çıktıları, Görevlerim, bildirimler, zil, sohbet, arama, Vade Takip, telefon, WhatsApp kampanyası, yazdırma) ve her birinde düzeltilmiş ad mı ham ad mı yazıyor. Karar yalnız "raporda ekranda görünen ad" der; raporlar düzeltilir, öbür yerlerdeki ham ad varsa ayrıca listelenir (düzeltme
önerilmez, ana oturum bakar). En küçük değişiklik, çok kayıtlı dosyada (10.000 kayıt, 2.000 not) süre etkisi (ölçün: bugünkü rapor süresi + öneriyle beklenen), denenecek hücreler (silinmiş kayıt, aynı numara iki sayfada, adı boşaltılmış, sayfası silinmiş kayıt).
