YÜKSEK / ORTA bulgu VAR (taslak; koşular sürüyor)

## Y1 — YÜKSEK (F1'e aykırı): 2.5.4'te kabul edilmiş geriye tarihli bağlı tahsilat bu kodla açılınca şüpheli alacağı düşürüyor; Değersiz yazılmışsa Mutabakat Testi kırmızı
Adımlar (v2.5.4'ün gerçek kodu): 01.10 fatura 600, 02.10 fatura 500; 06.10 1.100 Şüpheliye Al; 20.10 normal borç 400; 20.10'da, 10.10 tarihiyle ilk faturaya bağlı 800 tahsilat (2.5.4 kabul eder: şüpheli dışı borç 400 ≥ 200).
- v2.5.4 ve t255-birlesim-2: bakiye 700, şüpheli 500, 120 = 200. t255-birlesim-3: bakiye 700, şüpheli **300**, 120 = 400.
- Aynı düzende 20.10 tarihli 500 Değersiz: v2.5.4 / birlesim-2 Mutabakat temiz; birlesim-3 KIRMIZI ("Değersiz Alacak satırı …: kaydın kalanını 200,00 TL aşıyor").
- S-255-29 = A'ya da aykırı: normal borç (400) fazlaya (200) yetiyor, davalık durmalıydı.
Yer: server/lib/bank/doubtful.mjs linkedShares.cutOf (`normal = held.owed − açık`): normal borç tahsilatın GÜNÜNDEKİ kesitten ölçülüyor; kabul kapısı (server/routes/accounts.mjs assertNormalRoom) BUGÜNKÜ borçtan ölçüyor.
Betik: /root/destek-ortam/dk-son-1/b/f1hedef.mjs (kütük f1h.log, f1h-eski.log).
Rastgele üreteç de buldu: f1b tohum 1, 4, 5. İkinci yol (tohum 5): tahsilat geriye tarihli DEĞİL; eski tarihli tahsilattan sonra geriye tarihli Şüpheliye Al (13.10 bağlı 233,33; 21.10'da 10.10 tarihli 500 şüpheli) → 2.5.4 500, yeni 366,67.

## O1 — ORTA (P3'e aykırı): Devri Yenile'nin 'kart yeni yıldaki hâliyle kaldı' cümlesi taksitlere dokunulmamış kartta da "taksitlerini yeni yılda değiştirdiğiniz için" diyor
Taksitli fatura 600, iade 200 (03.01, devirden önce), devir 05.01, iade iptali 08.01; 09.01'de yalnız Kart No değişti (K3) ya da Kartı Kapat (K2) → düzeltmesiz Yenile iki kartı da adıyla sayıp 'taksitlerini değiştirdiğiniz için' yazar; kart 400'de kalır (ikiz 600).
Yer: server/lib/devir/renew.mjs CARD_TEXT / grownCards, server/lib/devir/iletiler.mjs 'kart-yeni-yilda-kaldi'. Betik b/p.mjs (KART=1), kütük p-kart.log.
SÜREN KOŞU: p tohum 2–4, tarayıcı g/g2 bitti (bulgu yok).
