# Dar kontrol 2 — çürütme (ekran): E-1

HÜKÜM: E-1 DOĞRULANDI (ORTA; 2.5.4'e göre gerileme DEĞİL).

Koşu: `node /root/destek-ortam/dk-inceleme-2/curut-ekran/betik/e1.mjs <kök> <ad> <çıktı>` (kendi betiğim, tarayıcıdan; çıkış yeni 0 / önceki 0 / v2.5.4 0) ve `e1-yetki.mjs` (yeni, çıkış 0).
Veri: 12.12.2026 satış 700, 15.12 nakit tahsilat 700; 900'lük açık faturası olan cari; faturasız cari; devir; bugün 05.01.2027.

| Kart cümlesi (devirden sonra, faturası ödenmiş cari) | Yönetici, Muhasebe | Avukat |
|---|---|---|
| yeni 1cb3008b8 | "Bu yıl faturası yok. Geçen yıldan faturası varsa arşivdedir." | "Bu carinin faturası yok." |
| önceki 8499a3f30 | "Bu carinin faturası yok." | "Bu carinin faturası yok." |
| v2.5.4 | "Bu carinin faturası yok." | "Bu carinin faturası yok." |

- Neden kanıtı: Avukatta `/api/workspace/ledger/lock` 403 döner (server/routes/ledger.mjs:844), client/assets/hof-devir.js:470 hatayı boş değere çevirir. Avukata Finans Raporları yetkisi verilince (lock 200) doğru cümle gelir.
- Açık faturası devreden caride Avukat da doğru cümleyi görür (yeni kod). Hiç faturası olmayan caride Avukat "Bu carinin faturası yok." görür; bu doğrudur.
- Şart 3, hepsi olağan: devredilmiş dosya; faturayı gören ama Finans Raporları yetkisi olmayan kullanıcı (Avukat varsayılanı); geçen yılki faturası kapanmış ve bu yıl faturası olmayan cari.
- Kaybolan veri / para yok: Avukat arşivi (`/?arsiv=2026`) açınca aynı kartta faturayı "Ödendi 700,00" görür. Aynı kartın üstündeki "Silinemez: … 2026 yılında kaydı var … arşive taşındığı" satırı da yol gösterir.
- Yazılı karar: baktığım belgelerde Avukat'ı bu cümlenin dışında bırakan karar bulunmadı.
- SONRAKİ SÜRÜME (aynı kök, üç kodda da var): Avukat karttaki "… hareketleri 2026 arşivinde … Arşivi Aç" notunu da görmez.

DENENMEYEN: özel rol; taksitlendirilmiş ya da şüpheliye alınmış fatura; Avukatın arşive şirket seçiciden (tıklayarak) geçişi — arşiv adresle açıldı.
