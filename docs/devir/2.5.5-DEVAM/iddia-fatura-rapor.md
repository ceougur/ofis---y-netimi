# 2.5.5 iddia sınaması — "fatura"

Taban 8499a3f30. Kapsam: docs/2.5.5-DEGISIKLIKLER.md §4 (59–69), §5 (70–95), BİLİNEN SINIRLAR 167, 187, 191–193, 199–200, 209, 216–226, 231.
Sonuç: 59 iddia → 51 DOĞRU, 1 YANLIŞ, 5 YANILTICI, 2 DENENMEDİ. Para, KDV, defter ve devir sayılarında program hatası bulunmadı; bir program cümlesi ve dört belge yeri düzeltilmeli.
Kanıt: kendi betiklerim ve ham çıktıları `/root/destek-ortam/iddia-255/fatura/` (depoda değil). Sahte saat, programın kendi API'si + Playwright; karşılaştırma v2.5.4'ün gerçek koduyla.

## Bulgular
1. **YANLIŞ · BELGE · ORTA — satır 200.** "Devirden sonra iptal edilen Ocak iadesinin tutarı taksit kartına kendiliğinden dönmez; gerekirse Mahsup Et kullanın."
   900'lük 3 taksitli Aralık faturası → devir → 04.01 iade 300 (Kalan 600) → 05.01 iade iptali: Kalan 900. 13 düzende (peşin / kısmi / tam ödenmiş, Mevcut Borç kartı, iki iade, Alacak Yaz, ara tahsilat) tutar her seferinde
   döndü; 2.5.5 devri, 2.5.4 devri, iadesi 2.5.4'te yazılmış dosya ve "Sadece Bakiyeyi Aktar"da da (c3, c3-254, c4, c3-bakiye). Çıkış yolu da işlemez: "Taksitli fatura mahsup edilmez" (offset-planned, j1). Öneri: madde silinsin.
2. **YANILTICI · BELGE · ORTA — satır 221–222.** "Otomatik Dağıt'a basıp Toplam Tutar'a kalan borcu yazın." Kartta tahsilat varsa yanlış: Borç Yaz 600, kart 600, karttan 200 tahsil, borç 400'e iner; kalan borç 200.
   200 yazılınca kart Toplam 200 / Tahsil 200 / Kalan 0 (borç 200), geri büyütülemez (cover-grow). 400 yazılınca Kalan 200, doğru (d1, b3). 2.5.4'te aynı.
   Öneri: "Toplam Tutar'a, bu karttan tahsil ettikleriniz + kalan borcu yazın."
3. **YANILTICI · BELGE · ORTA — §4 satır 61–65.** (a) Fatura ayı Dönem Kilidi'ndeyse ertesi ay İptal Et reddedilir (period-locked), oysa pencere "05.12.2026 tarihiyle ters kayıt yazılır" der (h1, j1; 2.5.4'te de ret).
   (b) Yıl devredildiyse Aralık faturası Ocak'ta iptal edilemez (403 archive-read-only); yalnız Devri Yenile'den (i1'de yol baştan sona işledi). Belge iki koşulu da yazmaz. Öneri: bir cümle eklensin.
4. **YANILTICI · PROGRAM · DÜŞÜK — server/routes/invoices.mjs:4793.** Mahsup edilmiş Aralık faturasının kartı Ocak'ta "Sil kapalı: … İptal Et'i kullanın … ters kayıt iptal gününe yazılır" der. İptal Et aynı faturada durur
   (invoice-cancel-year-closed) ve günü 31.12 söyler (b2, h1). Öneri: yıl değiştiyse İptal Et'in cümlesi kullanılsın.
5. **YANILTICI · BELGE · DÜŞÜK — satır 191.** Taksitli faturanın yalnız carisi değişince de elle verilen vade ve not silinir (25.01 "söz" → 10.01); madde cariyi saymaz, onay penceresi de söylemez (b3, h1). 2.5.4'te aynı. Öneri: maddeye "ya da cari".

## İddia tablosu
| Yer | İddia | Hüküm | Kanıt |
|---|---|---|---|
| §4 | Ters kayıt iptal gününe; Şubat aynı, azalış Mart'ta | DOĞRU (kilitsiz) → bulgu 3 | b1: Şubat mizanı aynı, 05.03 fişi |
| §4 | Pencere günü söyler; KDV Özeti'nde "İptal Edilen Satış Faturası" (alışta "Alış") | DOĞRU | e1, b1 |
| §4 | Önceden mahsup edilmiş ay değişiyordu; eski iptallere kayıt yazılmaz | DOĞRU | c2: 2.5.4'te 391 0 → 200; güncelde aynı kaldı |
| §4 | Geçen yılın faturası 31 Aralık'a; mahsup varsa durur, iki yol da işler | DOĞRU (devirsiz) → bulgu 3 | b2: iptal + yeniden mahsup 200; iade yolu bakiyeyi düşürdü |
| §4 | Sil tamamen kaldırır, Silinenler'e gider; mahsuplu / iptalli silinmez; İptal Edilenler sekmesi | DOĞRU | b1, b2, h1 |
| §4 | Silinmeme nedeni kartta | YANILTICI → bulgu 4 | h1 |
| §4 | KDV İndirim Dönemi, Yevmiye ve Büyük Defter | DOĞRU | b1, b3 |
| §5 | Faturadan POS formu cari kartıyla aynı; 400 / 100 → "Müşterinin borcu ₺300,00 …" | DOĞRU | e1 (aynı POS alanları, komisyon ₺34,00) |
| §5 | İki kişi uyarısı; önceden siliyordu | DOĞRU | b2, e1; j1-254 |
| §5 | 900 → 960 = 300 · 300 · 360; not, grup, telefon; dokunulmamış kart eşit; küçültüp düzeltme | DOĞRU | a1, a2, e1 (500, 250, 700, 900, 960) |
| §5 | 900 + Alacak Yaz 100 → 800 (900); 700 + alış 110 → 590 (700); ayrı kutular | DOĞRU | a1, c2, g1 (26 olayda Kalan = satırlar) |
| §5 | Makbuz ve Taksit Ekstresi kendi adıyla, binme yok | DOĞRU | d1 PDF + görüntü |
| §5 | 600'lük kart, 300 ödenmiş, yeni 600 → 600'e kadar (önceden 300); ikinci kart açılmaz | DOĞRU | d1, d1-254, a2, c1 (devirli) |
| §5 | Kapatılan kart: Yeniden Aç + Otomatik Dağıt; geçen yılsa Devri Yenile | DOĞRU | a2, c1, i1 (yol sonuna kadar yürütüldü) |
| §5 | Kapalı kartta ✎ kendi vadesiyle | DOĞRU | e1: kutu 25.12.2026, kayıt aynı |
| §5 | Yanlış cari ve geri; vade tarihi izler; aynı gün iki fatura; Kasa'da alanın adı | DOĞRU | b2, e1, j1 (2.5.4: 500 / 200'e kayıyordu), b3 |
| §5 | İadenin yalnız açıklaması; miktar değişince yeniden hesap | DOĞRU | b2, b3 (iade formunda fiyat ve cari zaten kapalı, h1) |
| §5 | Mahsuplu faturada neden; taslak ödeme / vade; "2. evrakın (çek) vadesi yazılmadı"; 0,0745 | DOĞRU | b2, e1 (liste, kart, PDF, Excel) |
| 167 | Alış Fiyatı geri dönmez | DOĞRU | d1: 999'da kaldı (devirdeki etkisi denenmedi) |
| 187 | Aynı tutar iki kartta | DENENMEDİ | 7 düzende belirti üretilemedi |
| 191 | Taksit sayısı / vade / tarih → yeniden bölünür | DOĞRU, eksik → bulgu 5 | a2, g1 |
| 192 | Yanıt kopunca aynı uyarı | DOĞRU | j1 (e-Belge yarısı denenmedi) |
| 193 | Önceki sürümde kayan fatura / eski çek no | DENENMEDİ | — |
| 199 | Yeniden açılan fatura seçilemez, faturasız tahsilat yeter | DOĞRU | c1: bakiye 0 |
| 200 | Ocak iadesi iptali karta dönmez | YANLIŞ → bulgu 1 | c3, c4 |
| 209 | Gece yarısı | DOĞRU | e1: pencere 05.11, kart 06.11 |
| 216, 219, 223, 225, 226, 231 | Sınır ve çıkış yolu | DOĞRU | a2, d1, e1, i1 |
| 218 | Geçen yıl kapatılan kart; Devri Yenile | DOĞRU | c1, i1 |
| 221 | Borç Yaz azaltılınca çıkış yolu | YANILTICI → bulgu 2 | b3, d1 |

## Denenmeyenler
187'nin belirtisi · 192'nin e-Belge yarısı · 193 · 167'nin yıl sonu devrine etkisi · İptal Et / Sil'in dövizli ve e-Belgeli faturada hâli · telefon genişliği.
