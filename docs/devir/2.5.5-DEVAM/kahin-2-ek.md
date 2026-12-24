# CARİ KÂHİNİ — KÜÇÜK EK (bakım 51; kb-2 bittikten sonra, temiz bağlamlı yeni ajanla) — KARAR GİRDİSİ

> Ana oturum, 24.12.2026 16:52 UTC. Bu dosyaya program dosya / alan adı, kod davranışı ve sınama sayısı YAZILMAZ (ders 5). OKUMA KURALI ikinci bakımın girdisindekiyle aynı: kural, kullanıcının seçtiği şıkkın kendi cümlesidir; beklenenler senaryo koşulmadan ELLE hesaplanır; iki okuma çıkarsa KODLAMA, SUS.

## 1. Dönem Kilidi yürürlükteyken faturanın kalanından fazla tahsilat (S-255-33 = A)
OLAY (kullanıcıya gösterilen): müşterinin iki faturası var, 1.000 ve 500 TL; ilkinden 400 TL iade edildi (kalan 600); 1.100 TL'nin hepsi davalık. 31 Aralık kilitli. 6 Ocak'ta ilk faturaya 800 yazılmak isteniyor.
YANIT (kullanıcı 24.12.2026 16:15 UTC, AYNEN: "Önerini uygula"; gösterilen öneri, AYNEN): "A (önerim): Fazlasını almasın. 2.5.5 de 2.5.4 gibi "Tutarı 600'e indirin" desin; 600'ü faturaya, 200'ü fatura seçmeden girersiniz."
KÂHİNE DÜŞEN: S-255-7 = A DARALDI. İlk bakımın §1.2'sindeki "dönem kilitli de olsa kilitsiz de olsa aynı" yalnız tahsilat kilitten ÖNCE yazılmışsa geçerlidir (kayıt sonradan kilitlenince bozulmaz). Kilit yürürlükteyken yazılan (ya da o sırada bir faturaya BAĞLANAN) tahsilatta faturanın AÇIĞINI aşan kısım, faturanın tutarını aşan kısım gibi davranır: S181 = B ve S155 = A aynen (normal borç yetiyorsa alınır ve ondan düşer, yetmiyorsa kayıt ALINMAZ).
"Yürürlükte": tahsilatın YAZILDIĞI anda konmuş olan kilidin günü, faturanın gününe eşit ya da sonra. Yıl sonu devrinin koyduğu kilit de sayılır.
Kilitten ÖNCE yazılmış bağlı tahsilat sonradan düzeltilirse: aşan kısım BÜYÜTÜLEMEZ (ret); tutar küçültülürse, günü ya da açıklaması değişirse alınır ve kayıt kilitten önce yazılmış gibi okunmayı sürdürür ((b2)). Silinip geri yüklenirse sayılar aynı döner.

Kurgular (ilk bakımın §1.2'sindeki harflerle; ayrı cari; kilitsiz eşleri DEĞİŞMEZ):
- (a) → 800 ALINMAZ; hiçbir sayı değişmez (bakiye 1.100, şüpheli 1.100). (b) kilit tahsilattan SONRA konur: DEĞİŞMEZ (bakiye 300, şüpheli 300). (c) 300: DEĞİŞMEZ (faturanın açığını aşmıyor).
- (d) → 800 ALINMAZ (bakiye 1.100, şüpheli 500). (f) → (d) alınmadığı için kilit kalkınca sayı değişmez; aynı 800 kilit kalktıktan sonra yazılırsa kilitsiz eşi gibi.
- YENİ (a2): (a)'nın kurgusu, aynı gün 600 faturaya bağlı + 200 bağsız → bakiye 300, şüpheli 300.
- YENİ (a3): (a)'nın kurgusu + şüpheliden sonra 10.12'de 500 elle borç (normal borç); kilit; 05.01'de A'ya bağlı 800 → alınır: şüpheliden 600, normal borçtan 200 düşer (bakiye 800, şüpheli 500).
- YENİ (b2): (b)'nin kurgusu; kilitten SONRA tahsilatın tutarı 900'e çıkarılmak istenir → ALINMAZ, sayılar (b)'deki gibi; 700'e indirilir → alınır (bakiye 400, şüpheli 400).
SUS (sürüyor): kilit + normal borcu da olan müşteride kilitten ÖNCE yazılmış, faturanın açığını aşan bağlı tahsilat · Şüpheliden Çıkar ya da Değersiz'den sonra girilen geriye tarihli bağlı tahsilat · tahsilattan sonra iki ayrı ayın kilitlenmesi.
Oku: bakiye, şüpheli tutarı, fatura fatura açık, işlem reddi.

## 2. İkinci bakımın sorusuna ve maddelerine yanıtlar
(1) KULLANICIYA SORULMALI (kart geri yükleme, arada para alınmışsa): sorulmaz, eski kural sürer (Mevcut Borç kartının geri yüklenmesi, sürüm 2.0.13'ten beri; S-C5C-4 = A yalnız sınırın ölçüsünü değiştirdi) → (B): taksitlendirilebilecek borç kartın kalanından azsa kart geri YÜKLENMEZ; kart 300, faturada 200 açık, bakiye 500. Arada para alınmadıysa geri gelir. SUS kalkar.
(2) BAŞ MİMAR KARARI GEREKİYOR 1 (A2, "vadesi en geç olan ÖDENMİŞ taksit"): ilk okuma, üstünde ödeme olan taksit → 0 / 300 / 200. (3) Madde 2 (C4 (a), kart Toplam'ı): SUS kalır (S239 = A ile KS38-3 = A ayrışıyor; toplam borç, Kalan ve gecikmiş iki okumada aynı).
(4) Madde 3 (C3 ↔ S254 = C): doğru okunmuş, eski karar geçer; yalnız bakiye, SUS kalır. (5) Madde 4 (C2 (e), (g)): doğru; Borçta Kalsın ile kapatılmış kartın borcu yeni kartla değil Yeniden Aç ile taksitlendirilir. (6) Madde 5 (d30 QS): doğru, RET; sınır hiçbir zaman carinin net borcunu aşmaz.
(7) Madde 6 (A1 (h)): doğru; açıklar A 300, C 400. (8) Madde 7 (A1'in sınırı): doğru, ama yalnız KİLİT YOKKEN ya da kayıt kilitten ÖNCE yazılmışken (§1).

## 3. Değişmeyen (yeniden yorumlanmaz)
S-T4-1-K = A, S168 = B, S25 (b), S56 = A, S193 = C; ikinci bakımın bütün maddeleri.
