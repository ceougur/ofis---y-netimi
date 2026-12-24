# DAR KONTROL tablo-2 (1a52d95f9..50c21c86e) — rapor
**YÜKSEK / ORTA bulgu VAR: 1 ORTA (O1). YÜKSEK yok.** Ölçülen hiçbir toplam yanlış değil; yanlış olan satırın yazdığı yıl.

## O1 (ORTA; B1'e aykırı) — devredilmiş dosyada "Önceki Yıl Kârı — Dağıtılmamış (2026)" satırı başka yılların kârını da 2026 diye yazar
Karar: "her geçmiş yıl ayrı satırda, satır adında yılı yazar"; S-DKDV-1 = B (eşleştirmenin 590'ı o yılın kârıdır).
- **Örnek 1 — İLK devirde, 2.5.4 ile devredilmiş dosyada da:** 01.03.2025 kasa açılışı 50.000; aynı gün Açılış Eşleştirme 500 = 40.000, 590 = 10.000; 2025 girişi 700; 2026 girişi 5.000; 31.12.2026 devri.
  Elle: 2025 eşleştirmesi 10.000, 2026 kârı 5.000. Devirden ÖNCE 31.12.2026 Bilanço'su doğru: "(2025)" 10.000, dönem 5.000.
  Devirden sonra 01.01.2027: "(2025)" Önceki 10.000 / Cari 0,00 ve "(2026)" Önceki 0,00 / Cari **15.000**; aynı tabloda 2026'nın dönem kârı 5.000 yazıyor.
  2.5.4'ün gerçek koduyla devredilen şirkette de "(2026)" 15.000; Devri Yenile'den (−500) sonra 14.500 (beklenen 10.000 + 4.500, iki satır).
- **Örnek 2 — ikinci devir (kârlı her dosya):** 2026 kârı 5.000, 2027 kârı 1.000, iki devir → 31.01.2028: "(2027)" **6.000**. 2026 zararı 3.000 + 2027 kârı 3.000 → "Önceki Yıl Kârı (2027) 3.000" ile "Önceki Yıl Zararı (2027) −3.000" birlikte.
  Sonraki devirdeki 570 / 580 aktarımı (ayrı iş) örnek 2'yi kapatır; örnek 1'i yalnız eşleştirmenin 590'ını da kendi yılına aktarırsa kapatır, 2.5.4 ile devredilmiş dosyayı kapatmaz.
- Eski kod (1a52d95f9): aynı dosyada tutar yıl yazmadan "Dönem Net Kârı" satırındaydı. Yanlış YIL bu farkla geldi; satır yerinin düzelmesi doğru.
- Yer: `server/lib/financial-statements.mjs:994-1007` (`priorResultsOf`): devrin Açılış Fişi'nin 590 / 591 satırı bütünüyle "fişin yılı − 1" sayılıyor.
- Öneri (en küçük): açılış satırının yıllara dağılımı devredilen yılın arşivinden aynı işlevle okunur, kalan K yılınındır. Arşiv okunamazsa ad kesin yıl yazmaz ("2026 ve Öncesi").
- Testler neden görmedi: `mali-tablo-devir-255` H1-3'te 2025'in kârı 570'ten geçer; 590'ında birden çok yılın payı olan devirli dosya ve ikinci devir sınanmıyor.

## İddialar
- B1 **ÇÜRÜTÜLDÜ (yalnız O1)**. Kalan hâller tuttu: devirsiz, bu kodla ve 2.5.4 ile devirli; kâr, zarar, sıfır; kârdan sonra zarar; 01.01, 02.01, yıl sonu; Yenile, Geri Al; iki şirket; 590 net 0 (kilitsiz ve kilitli); fişin tersi 20.01 iken 15.01 ve 31.01.
- B2 TUTTU: 58 Bilanço (47 + 11) eski kodla yan yana; iki satır arasındaki yer değişimi dışında 0 fark, Aktif = Pasif. Devir ön izlemesi yalnız işlem sürelerinde (ms) farklı; 6 şirketin Devir Raporu ve devri geri alınanın yanıtı aynı. Veri tabanı dosyası bayt bayt karşılaştırılmadı.
- B3 TUTTU: PDF ve Excel satırları ekranla aynı (3 şirket); 72 'Büyük Defter' düğmesinin hepsinde defter bakiyesi = satır.
- B4 TUTTU: kasa, stok, satış faturası, banka sınıfları; kilitli dosyada bütün nedenler eski kodla aynı. Birden çok etkin fişi kendi betiğimle denemedim (paketin testi deniyor; kod okundu).
- B5 TUTTU: seçici, Bilanço, Büyük Defter (ekran, PDF, Excel) "2025 Yılı Kârı / Zararı". Hesap Planı Mizanı yalnız ana hesap yazar, alt hesap satırı yoktur.
- B6 TUTTU: eşleştirme, ters kayıt, mahsup geri alma (aynı ekran / başka kullanıcı / hesap sürerken); ön izleme, görev, kullanıcı, cari notu ve başka şirketin fişinde çıkmıyor; açık Kasa / Cari / Fatura / Stok pencereleri istek atmadı; yarım yazılmış tarih durdu. Kural farkı fişinin ekran olayı denenmedi (yalnız kod okundu).
- B7 TUTTU: verisi olan 44 raporun PDF'inde etiket ve tutar eksiği yok (eskide 2 raporda etiket kesik); 1–60 satır × 2 düzen × 4 TOPLAM'da kayıp satır yok, sayfa en çok 1 artıyor.
- B8 TUTTU: 66 rapor × 3 genişlik, binme yok (eskide 9 hücrede vardı). Tek ya da 0 TOPLAM'lı 177 hücrenin 173'ü aynı; 390 px'te 4 banka raporu artık kendi kutusunda kayıyor (eskide yatay kayma yoktu) — bölme genişliği düzeldiği için sanıyorum, nedeni ayrıca doğrulanmadı.
- B9 TUTTU: 1366 / 1440'ta yatay kayma 0 (eskide 1366'da 63–159 px, 1440'ta 120 hesabında 88 px); 390'da seçici bölmede, pencere taşması 355 → 0 px.
- B10 TUTTU: doğru gün; menü ve argümansız açılış "Bu Ay"; yetkisizde düğme yok; alttaki yarım Kasa formu değerleriyle durdu ve kaydedildi. Devir ekranı ve Anlık Durum'dan açılış tıklanmadı.
- B11 TUTTU: 120 + cari → 100 / 102.01 / 391'de istek carisiz; hatırlanan hesapla açılış ve hızlı değişim doğru.
- B12 UYGUN, bir sınırla: `donemKaleminde` yanlış yıl ya da yanlış kalem (V.D / V.E) yazan kodu göstermez; onu `c6h-bilanco-uc` ve devir testi tutar, ikisi de O1'i görmez.

## Karar çelişkisi
O1 dışında yok. DEVIR-PLANI §11 karar 1 (20.10.2026) 570 / 580 aktarımını mali müşavire bırakır; sonraki S-1 = A aktarımı devre verir. Bu fark aktarıma dokunmuyor; ayrı işte sonraki karar esas alınmalı.
## KULLANICIYA SORULMALI
Yok (yıl ayrımı kararı zaten var).
## SONRAKİ SÜRÜME (eski kodda da aynı)
- 'Kayda Git'e çift tıklayınca ikinci tık pencerenin dışına düşüyor, Kasa açılıp kapanıyor.
- Düzeltme fişi sonraki tarihte ters kaydedilmişse, ters kayıttan önceki günün tablosu hâlâ "Ters Kaydedin" diyor.
## DOĞRULANMADI
Yok.
## DENENMEYEN
Kural farkı fişinin ekran olayı · B4'te çok fişli dosya (kendi betiğimle) · Kasa'nın devir ekranı ve Anlık Durum'dan açılışı · açık ekranda Kasa yetkisinin kalkması · çekli / stoklu dosyanın devri (devirli dosyalarım yalnız kasa + eşleştirme) · verisi olmayan raporların PDF'i · Windows · hız (ana oturumda).
## Betikler
`/root/destek-ortam/dk-tablo-2/is/` a, b, c, e, g, h `.mjs` + `kars.py`, `ekars.py`; çıktılar `../cikti/`. Koşular çıkış 0.
