<!-- dk-tablo-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T09:52:11 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 1 ORTA (O1). YÜKSEK yok.** Ölçülen toplamların hepsi doğru; yanlış olan, satırın yazdığı yıl.

**O1 (ORTA, B1'e aykırı): devredilmiş dosyada "Önceki Yıl Kârı — Dağıtılmamış (2026)" satırı başka yılların kârını da 2026 diye yazıyor.**
- **İlk devirde, 2.5.4'ün gerçek koduyla devredilen dosyada da:** 01.03.2025 kasa açılışı 50.000, Açılış Eşleştirme 500 = 40.000 / 590 = 10.000; 2025 girişi 700; 2026 girişi 5.000; 31.12.2026 devri.
  - Devirden önce doğru: "(2025)" 10.000, dönem 5.000.
  - 01.01.2027'de "(2025)" 0,00 ve "(2026)" **15.000**; beklenen iki satır, 10.000 + 5.000.
- **İkinci devirde (kârlı her dosya):** 2026 kârı 5.000, 2027 kârı 1.000 → 31.01.2028'de "(2027)" **6.000**. 2026 zararı 3.000 + 2027 kârı 3.000 → "(2027)" hem kâr 3.000 hem zarar −3.000.
- **Eski kod:** aynı tutar yıl yazmadan "Dönem Net Kârı" satırındaydı; yanlış yıl bu farkla geldi.
- **Yer:** `server/lib/financial-statements.mjs:994-1007` (`priorResultsOf`), devir açılış satırının tamamını "fişin yılı − 1" sayıyor.
- **Öneri:** yıllara dağılım devredilen yılın arşivinden aynı işlevle okunsun, kalan K yılının olsun; arşiv okunamazsa ad "2026 ve Öncesi" yazsın. Ayrı işteki 570 / 580 aktarımı 2.5.4 ile devredilmiş dosyayı düzeltmez.
- **Testler görmedi:** 590'ında birden çok yılın payı olan devirli dosya ve ikinci devir sınanmıyor.

**İddialar**
- **B1:** çürütüldü (yalnız O1). Kâr, zarar, sıfır, net 0, kilit, Yenile, Geri Al, iki şirket ve ters kayıt tuttu.
- **B2:** tuttu. 58 Bilanço'da yer değişimi dışında 0 fark; devir ön izlemesi yalnız ms sürelerinde farklı; 6 Devir Raporu aynı. Veri tabanı dosyası bayt bayt karşılaştırılmadı.
- **B3:** tuttu. 72 "Büyük Defter" düğmesinin hepsinde defter bakiyesi = satır.
- **B4, B5:** tuttu.
- **B6:** tuttu; başka şirketin fişinde de satır çıkmıyor.
- **B7:** tuttu. Verisi olan 44 raporda eksik yok, sayfa en çok 1 artıyor.
- **B8:** tuttu. 66 rapor × 3 genişlikte binme yok (eskide 9 hücrede vardı). 390 px'te 4 banka raporu artık kendi kutusunda kayıyor; bölme genişliğinin düzelmesine bağlıyorum, nedeni ayrıca doğrulanmadı.
- **B9, B10, B11:** tuttu. Yarım Kasa formu korundu ve kaydedildi.
- **B12:** uygun; ancak `donemKaleminde` yanlış yılı / kalemi kendisi göstermez, onu öbür testler tutar, onlar da O1'i görmez.

**Karar çelişkisi:** O1 dışında yok. DEVIR-PLANI §11 karar 1 "570 / 580 aktarımını program yapmaz" diyor, sonraki S-1 = A devre veriyor; ayrı işte S-1 esas alınmalı.
**KULLANICIYA SORULMALI:** yok.
**SONRAKİ SÜRÜME (eskide de aynı):** Kayda Git'e çift tıklayınca Kasa açılıp kapanıyor · sonradan ters kaydedilen düzeltme fişi, önceki günün tablosunda hâlâ "Ters Kaydedin" diyor.
**DOĞRULANMADI:** yok.
**DENENMEYEN:** kural farkı fişinin ekran olayı (kod okundu) · çok fişli B4 (kendi betiğimle) · Kasa'nın devir ekranı ve Anlık Durum'dan açılışı · açık ekranda yetki kalkması · çekli / stoklu dosyanın devri · verisi olmayan raporların PDF'i · Windows · hız.

**Rapor:** `docs/devir/2.5.5-DEVAM/dk-tablo-2-rapor.md`; yedek dalı `claude/ajan-255-dk-tablo-2`, uç `8d34191d3` (ls-remote ile okundu). Betikler `/root/destek-ortam/dk-tablo-2/is/`, çıktılar `/root/destek-ortam/dk-tablo-2/cikti/`; koşular çıkış 0, süren iş yok.
