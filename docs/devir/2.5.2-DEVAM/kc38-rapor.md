# KC-38 — Cari kâhini bakımı 38 + Muhasebe kâhini bakımı 18 / K-D 6 — RAPOR TASLAĞI

(Taslak adım adım doldurulur; SON İLETİ bu dosyanın son hâlidir.)

## Durum
- Taban: `t252-kc38-taban` (be4da99a3). Yedek dalı: `claude/ajan-252-kc38`.
- Adım 0 (kural başına yorum): YAZILDI — muhasebe README "Kâhin bakımı 18 / K-D 6", cari KARARLAR.md "## 50.".
- Adım 1–2 (model + senaryolar): YAPILDI — muhasebe İ18-1 (a)(b)(c), İ18-5 (`kaynak`), İ18-6 (azaltan eş SUS); s179a/b yeni beklentiler; s184–s190 (12 senaryo); BakimB18 (3 birim);
  SSUR1 testi yeni beklenti. Cari Y38-1 / Y38-1 (b); d77 güncel; d83–d87. İlk koşuda elle ↔ model: muhasebe 10/12 (s186a/b — elle hesap İ15-6'yı unutmuştu, kuraldan yeniden yazıldı), cari 7/7.
- Adım 3 (mutantlar): muhasebe B160, B163–B172 (B161 kurulmadı); cari 452 / 453 / 454. Ön bakış: cari hepsi kırmızı.
- Zincir 1 BİTTİ (kanıt commit'li): uret_beklenen çıkış 0 + `--denetle` güncel; muhasebe öz test UTC 365/365 çıkış 0, İstanbul 365/365 çıkış 0; eski muhasebe modeli + yeni testler çıkış 1 (10/19, 9 kırmızı, nedenler okundu);
  eski cari modeli çıkış 1 (4/8: d77 / d83 / d84 / d85 kırmızı); G3 cari (117 senaryo) BEKLENMEYEN 0; G3 muhasebe BEKLENMEYEN 0. İlk deneme ölçüm kilidi açlığında DURDU, zincir 1 ikinci sürüm 2 saat sınırında eski-kırmızı adımında kesildi → zincir1b ile tamamlandı (BELİRSİZ parça yeniden koşuldu).
- Zincir 2 BİTTİ (kanıt commit'li): cari öz test UTC 17868/17868 çıkış 0, İstanbul 17868/17868 çıkış 0 (250 mutant satırı, hepsi YAKALANDI; 452 / 453 / 454 DEĞERLE, ilk yakalayan d77 / d83 / d85);
  muhasebe yeni mutantlar (441:453 = B158, B160, B163–B172; tam test takımı, failfast yok) UTC 12/12 öldü çıkış 0, İstanbul 12/12 öldü çıkış 0 — nedenler okundu (ders 38), her biri beklenen testte kırmızı.
  İlk başlatma yük 13,5 iken yapılmıştı (kural ihlali) — kendi süreçlerim durduruldu (çıkış 143, kanıt yok), `y()` yük < 4 bekleyecek biçimde düzeltildi, yeniden başlatıldı.
- SÜREN KOŞU: zincir 3 UTC-1 (/root/destek-ortam/kc38-a/arac/zincir3.sh UTC 0:30 30:60 60:90 90:120; günlük /root/destek-ortam/kc38-a/kanit/kc38-zincir3-utc-1.log) — muhasebe TAM mutasyon (453),
  30'luk parçalar (MUTASYON_HIZLI=1, PARALEL=3, her parça 1800 s), her parça bitince 'Kanıt:' commit. Sonra UTC kalan parçalar, sonra İstanbul (aynı anda değil). Kopmada yalnız eksik parça yeniden koşulur (betik var olan kanıtı atlar).

## Ön bulgular (adım 0)
- 1.1: muhasebe ve cari kâhininde değişen tek PARA kuralı (bağlı POS tahsilatının kilitli / devirli iadesi → ayrı borç kalemi). Bağsız / taksit kartlı kilitli tahsilat SUS'ta kalır (KS38-1).
- 1.2, 1.3, 1.4/2.2, 2.1 (azaltan eş dışı): muhasebe kâhininde ZATEN VAR (yeni senaryolarla tutulacak).
- 1.5: iki kâhinde de kapsam dışı (muhasebede cari silme yok; cari dilinde devir yok).
- 1.6: TEK OKUMA (Y25-3 + S-K4B3-2 B) — model değişmez, elle hesap KARARLAR §50.
- 1.7: dil eki §4 (e) — kayıt / stok kaynaklı POS; taksitli POS kapsam dışı.
- Keşif: devirli dosyada valörü K'de geçmiş POS tahsilatının iadesi bugünkü muhasebe modelinde ÇÖKÜYOR (KeyError) — İ18-1 (b) ile düzeltilecek.
