YÜKSEK / ORTA bulgu YOK (pay: G1–G3, cümle 3 ve 7). Bir DÜŞÜK (cümle eksik).

**Geri alma:** `git diff --quiet 8499a3f30 869a7c801 -- server/lib/expense-payment.mjs server/routes/tax.mjs` çıkış 0 (bayt bayt aynı). Daraltmaya dayanan istemci, test ya da belge cümlesi kalmamış (istemcide returnDue ve unsplitMinor kullanımı bu aralıkta değişmemiş).

**Hücreler** (kendi betiklerim: /root/destek-ortam/dk-inceleme-3/geri/g12.mjs, g3.mjs; gerçek program)
- G1 GEÇTİ (ekran): satır 360 uyarılı, Tümünü Seç seçmez (Toplam 0,00), Karşılığını Yaz "Karşılığı yazılacak ödemeyi seçin." der; gider 0, bakiye 360.
- G2 GEÇTİ (ekran): 700 satırında 360 uyarısı, Tümünü Seç yalnız ilgisiz 450'yi seçer; elle seçilince 700 gider yazılır, bakiye 0, Mizan 770 = 3.350, Mutabakat Testi yeşil. Tek ödemelik pencerede de işaretsiz gelir.
- G3 GEÇTİ (v2.5.4'ün gerçek koduyla devir): iki ödeme sırası (önce stopaj; önce KDV, stopaj parçalı), hiçbir borçlu ödemede soru yok; her adımda toplam = Mizan 360 = elle hesap. Zincirin sonunda Devri Yenile bitti, borcu olmayan stopaja 1 TL yeniden soruldu (409).
- Sayı: g12 12 / 12, g3 68 / 68, çıkış 0. g12'nin ilk koşusu 10 / 11 idi: betiğimdeki sorgu sırasızdı (250, 700 ↔ 700, 250); düzeltilip yeniden koşuldu.

**DÜŞÜK 1 — cümle 3 eksik** (docs/2.5.5-DEGISIKLIKLER.md:197-198). KAÇ ŞART: 3 (2.5.4 ile devir · Devri Yenile yapılmamış · yeni yılda stopajlı kira).
- Adım: devreden stopaj 2.000 ve KDV 1.200 ödenir; Ocak'ta 5.000 kira (stopaj 1.000) girilir.
- Beklenen KDV 0 / Stopaj 1.000. Görülen KDV 1.000 / Stopaj 0, "devreden 1.000 ayrılmadı"; borcu olmayan KDV'ye 1.000 ödeme de sorulmadan yazılır (200). Toplam ve Mizan 1.000 doğru.
- Satır dağılımı farktan önce de aynıydı (server/routes/tax.mjs:106-108 değişmedi); yalnız cümle bunu söylemiyor. Çıkış yolu çalışıyor: Devri Yenile sonrası KDV 0 / Stopaj 1.000.
- Yeni cümle: "2.5.4 ile devredilmiş ve Devri Yenile yapılmamış dosyada Vergi Ödemesi penceresi, geçen yılın vergisi ödendikten sonra da "türlere ayrılmadı" yazabilir, bu yılın stopajını KDV satırında gösterebilir ve borcu olmayan türe ödeme girerken sormayabilir; toplam doğrudur. Devri Yenile düzeltir."

**Cümleler:** 3 DOĞRU ama EKSİK (borçsuz stopaja 600 sorulmadı; Yenile sonrası KDV 600 / Stopaj −600, toplam 0). 7 DOĞRU (700 / 360; elle işaretleme çalışıyor).
**Karar çelişkisi:** yok (S-255-42 = A, S-PG-6 karşılanıyor; S-KD3-3 = a'dan sapma yalnız 2.5.4 devirli dosyada, sınır olarak yazılı).
**SONRAKİ SÜRÜME:** Devri Yenile yapılmadan ikinci kez devredilen 2.5.4 devirli dosyada tür dağılımı (DOĞRULANMADI, koddan kuşku).
**DENENMEYEN:** Vergi Ödemesi penceresi tarayıcıda açılmadı (sayılar API'den, cümle hof-tax.js:47'den okundu); bankadan ödeme; tevkifatlı alış; "Diğer Vergi"; mobil.
