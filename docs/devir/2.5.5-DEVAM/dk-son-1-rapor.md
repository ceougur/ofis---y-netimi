YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK (Y1), 1 ORTA (O1). 
İncelenen: t255-birlesim-2 (89abbb2ad) .. t255-birlesim-3 (7e184a2b3); karşılaştırma v2.5.4'ün gerçek kodu (71977e9ca). Betikler ve kütükler /root/destek-ortam/dk-son-1/b ve /root/destek-ortam/dk-son-1.

## Y1 — YÜKSEK (F1'e ve S-255-29 = A'ya aykırı): 2.5.4'te kabul edilmiş bağlı tahsilat bu kodla açılınca şüpheli alacağı düşürüyor; Değersiz yazılmışsa Mutabakat Testi kırmızı
Adımlar (v2.5.4 ile yazılır, dosya bu kodla açılır):
1. 01.10 fatura 600, 02.10 fatura 500; 06.10 1.100 Şüpheliye Al; 20.10 normal borç 400.
2. 20.10'da, 10.10 tarihiyle ilk faturaya bağlı 800 tahsilat (2.5.4 kabul eder: fazla 200, şüpheli dışı borç 400).
| | bakiye | şüpheli (128) | normal (120) |
|---|---|---|---|
| v2.5.4 ve t255-birlesim-2 | 700 | 500 | 200 |
| t255-birlesim-3 | 700 | **300** | 400 |
- Aynı düzende 20.10 tarihli 500 Değersiz: v2.5.4 ve birlesim-2'de Mutabakat temiz; birlesim-3'te KIRMIZI ("Değersiz Alacak satırı …: kaydın kalanını 200,00 TL aşıyor").
- İkinci yol, tahsilat günü gününe yazılmışken: sonradan geriye tarihli Şüpheliye Al. f1b tohum 5, cari 21: 13.10 bağlı 233,33; 21.10'da 10.10 tarihli 500 şüpheli → 2.5.4 500, yeni 366,67.
- Yalnız eski dosyada değil: aynı istekler iki sunucuya yan yana verildiğinde de bu kod aynı sapmayı yazar (f1b tohum 1, 4, 5).
- Aynı kök yeni kayıtta RET de üretiyor: 01.10 borç 500; 11.10 500 şüpheli; 12.10 fatura 300; 24.10 250 Değersiz; 25.10 bağsız 550 tahsilat ve 700 yeni borç; 26.10'da, 22.10 tarihiyle faturaya bağlı 600. v2.5.4: 200, bakiye 100, Mutabakat temiz. Yeni: 409 ledger-integrity, "kayıt defterler arasında sapma oluşturacaktı … yöneticinize bildirin" (b/f3.mjs, f3b.log).
Kök: server/lib/bank/doubtful.mjs linkedShares › cutOf, `normal = held.owed − açık şüpheli` → normal borç tahsilatın GÜNÜNDEKİ kesitten ölçülüyor. Kabul kapısı (server/routes/accounts.mjs assertNormalRoom) BUGÜNKÜ borçtan ölçüyor; 2.5.4 kaydı o ölçüyle kabul etmişti.
En küçük öneri: şüpheliden düşecek eksik tutar, kural onu gerektirdiği anda (kayıt / düzeltme / fatura küçültme) satıra yazılsın; yazılı olmayan satır 2.5.4'teki gibi okunsun. Ayırma her okumada yeniden hesaplandığı sürece sonraki bir borç ya da geriye tarihli kayıt eski tahsilatın payını değiştirir.
KARAR ÇELİŞKİSİ: S155 = A (docs/2.5.0-IS-LISTESI.md:510), AYNEN: "TOPLAM ölçü kalsın — tek kural, bütün kayıt türlerinde (tahsilat, çek, alacak, iade, silme, geri yükleme) aynı". Reddedilen B seçeneği TARİH ölçüsüydü; yeni kod tahsilatın payını o tarihin borcuyla ölçüyor.
Betik: b/f1hedef.mjs (f1h.log; birlesim-2 için f1h-eski.log), b/f1b.mjs.

## O1 — ORTA (P3'e aykırı): 'Taksit Kartı Yeni Yıldaki Hâliyle Kaldı' cümlesi, taksitlerine dokunulmamış kartta da "taksitlerini yeni yılda değiştirdiğiniz için" diyor
Adımlar: 02.12 taksitli fatura 600 (2 taksit); 03.01 iade 200; 05.01 devir; 08.01 iade iptal; 09.01 kartta yalnız Sıra No değişir (K3) ya da kart kapatılır (K2); düzeltmesiz Devri Yenile.
- Çıktı: “Cari K2” (Cari K2), “Yeni Ad” (Cari K3): taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı. İkisinde de taksit değiştirilmedi. Kart 400'de kalır (devredilmemiş ikiz 600), Açık Faturalar'da 200'lük satır durur. "Eksikse taksit ekleyin" adımı kapalı karta da veriliyor.
- Önceki kod (birlesim-2) bu cümleyi hiç yazmıyordu; cümle bu turda geldi.
Yer: server/lib/devir/renew.mjs CARD_TEXT ve grownCards; server/lib/devir/iletiler.mjs 'kart-yeni-yilda-kaldi'.
En küçük öneri: ref_no CARD_TEXT'e girsin (tutarı etkilemez; Kayıt Tarihi girmez); kapatılmış kart kendi nedeniyle söylensin ("kartı yeni yılda kapattığınız için").
Betik: KART=1 b/p.mjs (p-kart.log).

## İddialar
- G1: ÇÜRÜTÜLEMEDİ. Tarayıcıda rakam rakam yazım, sonraki tarihli borç, 4 sn geciken / düşen / geç gelen yanıt, hep işaretli cari, Düzelt'te tutar / kutu / belge: cümle ile yazılan satırlar aynı, dokunmadan kaydet satırı değiştirmedi (g.log, ekran/).
- G2: ÇÜRÜTÜLEMEDİ. Araya giren kullanıcı, düşen yanıt + değişen seçim, çift basış, tek ödemelik pencere, silinen ödeme: çift karşılık yok, seçim ve tür durdu (g.log, g2.log). Bankasız muhasebe: karşılık yazar, işareti kaldırır (200); tutar / tarih / yol 403 (g2b.log).
- P1: ÇÜRÜTÜLEMEDİ. Üç Yenile (üçüncüsü kayıt defteri kaybından sonra): kararla dönen kartlar dışında (A6, K1, K4, K5, K6) ekran, liste ve dört raporda fark yok.
- P2: ÇÜRÜTÜLEMEDİ. 2.5.4 ile devredilmiş 24 hücrede 19 iade kaydı düzeldi; hiçbir hücre ikizden uzaklaşmadı. E3 (ilk iade iptal) yalnız yaklaşıyor: gecikmiş 400 ikizle aynı, taksitlere dağılım değil; E4 (vadesi değişen taksit) olduğu gibi kalıyor (karar).
- P3: ÇÜRÜDÜ (O1). Adı, notu, telefonu değişen kart döndü; vadesi değişen kaldı. 'İki yerde' durması yalnız koddan okundu (renew.mjs:723-731), koşulmadı.
- F1: ÇÜRÜDÜ (Y1).
- F2: Reddedilip artık kabul edilen 14 istekte 120 eksiye düşmedi, Mutabakat temiz; geriye tarihli bağlı tahsilatta Y1'in ret yolu istisna. Ret iletisinin önerdiği tutar denenen 5 durumda kabul edildi.
- T1: `bagli-fazla-tahsilat-255` Y1'i geçiriyor: her hücrede normal borç tahsilatın gününde de var; Y1'in iki yolu 2.5.4 verisiyle hücre olmalı. `devir-goz-255` G3B cümleyi yalnız taksiti gerçekten değişen kartta sınıyor; nedeni hep aynı yazan kod geçiyor (O1); telefonu ve grubu CARD_TEXT'ten çıkaran kod da geçer (G13 yalnız ad ve not). İki gider testinde koddan okuyarak boşluk bulmadım; mutasyon koşmadım.

## Hacim
F1 / F2: yan yana iki sunucu, 9 tohum (1-6, 11-13), 2.605 istek; 2.5.4'ün kabul edip yeninin reddettiği istek üreteçte 0, hedefli denemede 1 (Y1, f3b.log). P: 6 koşu, hücre başına ikiz + devirli (+ 2.5.4 ile devredilmiş).

## Karar çelişkisi
Y1 ↔ S155 = A ve S-255-29 = A (yukarıda). S181 = B'nin tahsilat kısmı kullanıcının 24.12 kararıyla değişti. Öbür iddialarda aykırı karar bulmadım; arama S numaralarıyla yapıldı, belgeler baştan sona okunmadı.

## KULLANICIYA SORULMALI
Yok. S-255-29 = A ve "önceden kabul edilen hiçbir kayıt değişmez" Y1'in yanıtını veriyor.

## SONRAKİ SÜRÜME
- 'Kart yeni yıldaki hâliyle kaldı' uyarısı yalnız ilk Yenile'de çıkıyor; ikincisinde kart hâlâ eksikken söylenmiyor.
- Toplu pencerede ret sonrası liste yenilemesi de düşerse seçim kaybolur (hof-accounts.js load › catch; koddan okundu, koşulmadı).

## DENENMEYEN
Ana şirketin (001) devri; Yenile oturumunda düzeltme yapılan hâller; bağlı fazlalı müşterinin devri ve Yenile'si; 390 piksel; Windows; süre ölçümü; ürün fiyatı, stok ve görüşme notu (dk-son-2'nin işi).
