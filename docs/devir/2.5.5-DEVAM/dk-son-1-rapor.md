YÜKSEK / ORTA bulgu VAR (taslak; koşular sürüyor)

## Y1 — YÜKSEK (F1'e aykırı): 2.5.4'te kabul edilmiş geriye tarihli bağlı tahsilat bu kodla açılınca şüpheli alacağı düşürüyor; Değersiz yazılmışsa Mutabakat Testi kırmızı
Adımlar (v2.5.4'ün gerçek kodu): 01.10 fatura 600, 02.10 fatura 500; 06.10 1.100 Şüpheliye Al; 20.10 normal borç 400; 20.10'da, 10.10 tarihiyle ilk faturaya bağlı 800 tahsilat (2.5.4 kabul eder: şüpheli dışı borç 400 ≥ 200).
- v2.5.4 ve t255-birlesim-2: bakiye 700, şüpheli 500, 120 = 200. t255-birlesim-3: bakiye 700, şüpheli **300**, 120 = 400.
- Aynı düzende 20.10 tarihli 500 Değersiz: v2.5.4 / birlesim-2 Mutabakat temiz; birlesim-3 KIRMIZI ("Değersiz Alacak satırı …: kaydın kalanını 200,00 TL aşıyor").
- S-255-29 = A'ya da aykırı: normal borç (400) fazlaya (200) yetiyor, davalık durmalıydı.
Yer: server/lib/bank/doubtful.mjs linkedShares.cutOf (`normal = held.owed − açık`): normal borç tahsilatın GÜNÜNDEKİ kesitten ölçülüyor; kabul kapısı (server/routes/accounts.mjs assertNormalRoom) BUGÜNKÜ borçtan ölçüyor.
Betik: /root/destek-ortam/dk-son-1/b/f1hedef.mjs (kütük f1h.log, f1h-eski.log).
SÜREN KOŞU: f1b tohum 2–5, devir (P1/P2), tarayıcı (G).
