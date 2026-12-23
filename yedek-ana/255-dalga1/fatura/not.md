# fatura — KABUL BETİKLERİ NOTU (bağımsız denetçi; 23.12.2026)

Betikler (kök `KOK`, ortak satırlar `kabul-ortak.mjs`), bugünkü program (taban-255), hepsinde `--bugun` çıkış 0, hata 0:
| Betik | Hücre | Tuttu (DEĞİŞMEZ) | Kırmızı (özellik yok) |
|---|---|---|---|
| kabul-iptal.mjs | 65 | 37 | 28 |
| kabul-kdv.mjs | 30 | 11 | 19 |
| kabul-degersiz.mjs | 37 | 9 | 28 |
| kabul-ekran.mjs | 20 | 7 | 13 |
Yeşil görülen: iş emrini yazanın atılacak prototipi (`proto-uygula.py` + göç 69; kopya silindi) üstünde kabul-iptal 59 / 65, kabul-kdv 18 / 30 tuttu; kalan kırmızılar prototipte YAZILMAMIŞ parçalar (Sil engeli, ret cümlesinin metni, KDV Özeti, stopaj raporu, etiket, gider türü).

## İŞ EMRİNDE BULUNANLAR (önerilen tek cümle)
1. EKSİK (sayı bozar) — F1 §3.2 YIL DENETİMİ yalnız "gün yıl sonuna çekildiyse" çalışır. 28.12 faturası, Aralık mahsubu 31.12.2026'da yapıldı, AYNI gün iptal: 200; 31.12'de 391 1.000 BORÇ, 360 1.000, fiş "Güncel Değil" (prototipte ölçüldü).
   ÖNERİ: "Denetim, ters kaydın günü `<yıl>-12-31` olduğunda çalışır; iptalin o gün mü yapıldığı, sonradan mı çekildiği fark etmez."
2. EKSİK (görünen yazı) — F1 §3.4 iptal edilmiş belgede Sil'i kapatır, ama hof-invoices.js:2686 `blocksHtml` yalnız `issued` belgede neden yazar → neden yalnız fare ipucunda kalır ("pasif düğmenin nedeni görünür yazı" ürün kararı). Ekran hücresi A5.
   ÖNERİ: "`blocksHtml` iptal edilmiş belgede de 'Sil kapalı: <deleteBlock>' satırını yazar (§3.13 ve §10'a eklenir)."
3. BELİRSİZ — F1 §3.4'ün ikinci cümlesi KDV'siz belgede yanlış ("Bu belge Şubat 2026 KDV'sine girdi"). ÖNERİ: "Belgenin KDV'si 0 ise cümle 'Bu belgenin ayı olan Şubat 2026'nın KDV mahsubu yapıldı; silinmez. İptal Et'i kullanın: …' diye başlar."
4. BELİRSİZ — F1 hücre 20 mahsupsuz ayı anlatır. Masrafın ayı mahsupluysa ters kayıt mahsup edilmiş Şubat'a yazılır: 28.02'de 191 20 ALACAK, azalış sonraki mahsupta düşer (ölçüldü; bugün de AYNI sayılar). ÖNERİ (§9'a): "KDV'li banka masrafı KDV'si mahsup edilmiş ayda ters kaydedilirse 191 o ayın sonunda masrafın KDV'si kadar alacak kalır, sonraki mahsup düşer."
5. BELİRSİZ — F2 §3.2 "pay 0'da 400, ileti = `why`": kuruşa yuvarlanınca 0 çıkan payda (0,01 TL gibi) dört nedenin hiçbiri uymaz, ileti boş kalır. ÖNERİ: "Pay yuvarlanınca 0 ise neden 'Bu tutarın KDV payı bir kuruşun altında.'"
6. BELİRSİZ — F2 §3.8: pay 0'a düşünce kutu pasifleşir; sonradan yükselince ne olacağı yazmıyor (Borç Yaz 2.000 + fatura 6.000'de önce 2.000, sonra 5.000 yazılırsa). ÖNERİ: "Pay yeniden artı olunca kutu açılır ama İŞARETSİZ gelir."
7. BELİRSİZ — F2 §3.7: Defter Türü seçilmemiş dosyada Serbest Meslek Makbuzu'ndan doğan alacak. EK-3 B2 "serbest meslek erbabında uygulanmaz" der; iş emri yalnız Defter Türü'ne bakar. ÖNERİ: "Alacağın belgesi Serbest Meslek Makbuzu ise de kutu kapalıdır, neden aynı."
ÇELİŞKİ (kararla): bulunmadı. EK-3 J(1) "kilitli aydaki fatura iptal edilir" sözü S-255-2 = A ile geçersiz; iş emri doğru tarafta.
Satır iddiaları ağaçta açıldı ve tuttu: INV 3840, 3865, 3893, 4543, 4564, 4573, 4915, 4937, 4954, 4965, 4968, 2062 (2061), 2079; vouchers 558; LED 293; GL 566; ISC 693; RC 2569; hof-invoices 1835; app 623. Küçük kayma: `reverseEffects` 3814 (3812 yazıyor), `runCancel` 3851. Öbür satırlar okunmadı.

## AYRIŞMA
Yok. Kararların iki örneği, yıl dönümü, tevkifat ve 780 iş emri açılmadan hesaplandı; öbür hücrelerin sayısı iş emri OKUNDUKTAN sonra karardan / EK-3'ten elle hesaplandı (dökümü betikte). İş emriyle ortak hücreler aynı sonucu verdi: F1 1–9, 11, 13, 15–24; F2 1–9, 11–14, 16, 17, 20 (F1 7, 17, 24 ve F2 10 benzer ama başka sayılarla). EK-3'ün eski metni iki yerde kararla geçersiz: A2 (iptal günü / 610), A3.4 (peşinin ters kaydı).

## KULLANICIYA SORULMALI
Yok. 1. madde S-255-1 = A'nın sözüyle kapanır. Öbür ay sonlarında (31.03 mahsup, aynı gün iptal) bugünkü "Güncel Değil → geri al, yeniden yap" yolu kalır; BİLİNEN SINIR yazılması yeter (bu durum ölçülmedi).

## DENENMEYEN
- kabul-degersiz'in ve kabul-ekran'ın yeni davranış hücreleri YEŞİL görülmedi (bu parçaların kodu yok); seçiciler görünen ada bağlı, kutunun etiketi iş emrindeki tam ad.
- Devri Yenile oturumunda iptal (iş emri 12), kilit açılınca mahsup cümlesine geçiş (10'un ikinci yarısı), mahsup edilmiş ayda Değersiz satırının silinmesi (F2 18), ikinci devir, arşivi okunamayan ve taksitli-devirli değersiz (F2 15, 16b), EDM / e-Arşiv yarıda kalan iptal (25), v2.5.3 / v2.5.4'ün gerçek koduyla üretilmiş dosya (14, 19; yerine iptal günü boşaltılarak denendi), POS / çekli peşin, ihracat (601), SMM, dövizli iptal, şüpheli caride İADE iptali (BİLİNEN SINIR), hız.
- Yalnız iş emrinden alınan adlar (kararda yazmıyor): "İptal Edilen Alış Faturası", `vatShare`, `vatShareMinor`, `vatShareWhy`, 400 kodu.
