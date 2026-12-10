# KC-38 — Cari kâhini bakımı 38 + Muhasebe kâhini bakımı 18 / K-D 6 — RAPOR TASLAĞI

(Taslak adım adım doldurulur; SON İLETİ bu dosyanın son hâlidir.)

## Durum
- Taban: `t252-kc38-taban` (be4da99a3). Yedek dalı: `claude/ajan-252-kc38`.
- Adım 0 (kural başına yorum): YAZILDI — muhasebe README "Kâhin bakımı 18 / K-D 6", cari KARARLAR.md "## 50.".
- Adım 1–2 (model + senaryolar): YAPILDI — muhasebe İ18-1 (a)(b)(c), İ18-5 (`kaynak`), İ18-6 (azaltan eş SUS); s179a/b yeni beklentiler; s184–s190 (12 senaryo); BakimB18 (3 birim);
  SSUR1 testi yeni beklenti. Cari Y38-1 / Y38-1 (b); d77 güncel; d83–d87. İlk koşuda elle ↔ model: muhasebe 10/12 (s186a/b — elle hesap İ15-6'yı unutmuştu, kuraldan yeniden yazıldı), cari 7/7.
- Adım 3 (mutantlar): muhasebe B160, B163–B172 (B161 kurulmadı); cari 452 / 453 / 454. Ön bakış: cari hepsi kırmızı.
- SÜREN KOŞU: uret_beklenen (muhasebe beklenen dosyaları) — 10.12.

## Ön bulgular (adım 0)
- 1.1: muhasebe ve cari kâhininde değişen tek PARA kuralı (bağlı POS tahsilatının kilitli / devirli iadesi → ayrı borç kalemi). Bağsız / taksit kartlı kilitli tahsilat SUS'ta kalır (KS38-1).
- 1.2, 1.3, 1.4/2.2, 2.1 (azaltan eş dışı): muhasebe kâhininde ZATEN VAR (yeni senaryolarla tutulacak).
- 1.5: iki kâhinde de kapsam dışı (muhasebede cari silme yok; cari dilinde devir yok).
- 1.6: TEK OKUMA (Y25-3 + S-K4B3-2 B) — model değişmez, elle hesap KARARLAR §50.
- 1.7: dil eki §4 (e) — kayıt / stok kaynaklı POS; taksitli POS kapsam dışı.
- Keşif: devirli dosyada valörü K'de geçmiş POS tahsilatının iadesi bugünkü muhasebe modelinde ÇÖKÜYOR (KeyError) — İ18-1 (b) ile düzeltilecek.
