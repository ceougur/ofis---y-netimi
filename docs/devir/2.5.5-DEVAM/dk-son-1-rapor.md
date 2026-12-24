YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK (Y1), 1 ORTA (O1). (Taslak: P2 ve F1'in son koşuları sırada.)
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
Kök: server/lib/bank/doubtful.mjs linkedShares › cutOf, `normal = held.owed − açık şüpheli` → normal borç tahsilatın GÜNÜNDEKİ kesitten ölçülüyor. Kabul kapısı (server/routes/accounts.mjs assertNormalRoom) BUGÜNKÜ borçtan ölçüyor; 2.5.4 kaydı o ölçüyle kabul etmişti.
En küçük öneri: şüpheliden düşecek eksik tutar, kural onu gerektirdiği anda (kayıt / düzeltme / fatura küçültme) satıra yazılsın; yazılı olmayan satır 2.5.4'teki gibi okunsun. Ayırma her okumada yeniden hesaplandığı sürece sonraki bir borç ya da geriye tarihli kayıt eski tahsilatın payını değiştirir.
Betik: b/f1hedef.mjs (f1h.log; birlesim-2 için f1h-eski.log), b/f1b.mjs.

## O1 — ORTA (P3'e aykırı): 'Taksit Kartı Yeni Yıldaki Hâliyle Kaldı' cümlesi, taksitlerine dokunulmamış kartta da "taksitlerini yeni yılda değiştirdiğiniz için" diyor
Adımlar: 02.12 taksitli fatura 600 (2 taksit); 03.01 iade 200; 05.01 devir; 08.01 iade iptal; 09.01 kartta yalnız Sıra No değişir (K3) ya da kart kapatılır (K2); düzeltmesiz Devri Yenile.
- Çıktı: “Cari K2” (Cari K2), “Yeni Ad” (Cari K3): taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı. İkisinde de taksit değiştirilmedi. Kart 400'de kalır (devredilmemiş ikiz 600), Açık Faturalar'da 200'lük satır durur. "Eksikse taksit ekleyin" adımı kapalı karta da veriliyor.
- Önceki kod (birlesim-2) bu cümleyi hiç yazmıyordu; cümle bu turda geldi.
Yer: server/lib/devir/renew.mjs CARD_TEXT ve grownCards; server/lib/devir/iletiler.mjs 'kart-yeni-yilda-kaldi'.
En küçük öneri: ref_no CARD_TEXT'e girsin (tutarı etkilemez; Kayıt Tarihi girmez); kapatılmış kart kendi nedeniyle söylensin ("kartı yeni yılda kapattığınız için").
Betik: KART=1 b/p.mjs (p-kart.log).
