# belge-taslak — rapor

Kod: 22b75f375 (birleşik ağaç; `git show` / `git diff t255-taban 22b75f375` ile okundu). Test ve sunucu KOŞULMADI, PDF üretilmedi, ekran açılmadı. "Test" sütunundaki dosyaların yalnız
metni okundu; yeşil oldukları bu işte görülmedi.
Üç taslak: `DEGISIKLIKLER-taslak.md`, `CHANGELOG-taslak.md` (1.216 karakter; 2.5.4 bloğu 1.250), `KILAVUZ-taslak.md` (28 HTML parçası, 7.329 karakter; açılan / kapanan etiketleri betikle denetlendi, bozuk yok).
Sayfa tahmini 34, en çok 35 (bugünkü PDF 33 sayfa: client/kilavuz PDF'inden sayıldı); tahmindir.

## DOĞRULAMA

| Ad ya da davranış | Kod | Test |
|---|---|---|
| Gider Ödemesi (Karşılığını da Yaz) · Gider Türü · Bu caride hep işaretli gelsin | client/assets/hof-accounts.js:1332, 1333, 1334; mobil client/mobil/yazma.js:140 | e2e/senaryo-gider-odemesi-255 (1, 5, 18) |
| Kutu yalnız borcu aşan ödemede; önce borç kapanır, kalanı gider | hof-accounts.js:1262 sonrası (expensePart) | gider-odemesi-255 (2, 3), gider-formu-255 |
| Bilgi satırları (net ödeme, KDV indirmez) | hof-accounts.js:1326, 1327 | aynı e2e (1, 2) |
| Müşteri carisinde kutu yok | hof-accounts.js:1351 | aynı e2e (19) |
| Gider Karşılığı · Kira; Ödemeyi Aç; ödemeyle birlikte silinir | server/lib/accounts.mjs:104; hof-accounts.js:556, 1976 | aynı e2e (1, 10) |
| Karşılığını Yaz (kart ve pencere), Yazılamayanlar, nedenler | hof-accounts.js:562, 1469, 1465; server/lib/expense-payment.mjs (blockOf) | aynı e2e (11, 14) |
| Seçilenlerin Karşılığını Yaz · Verilen Avanslar | client/assets/hof-overview.js:529 | aynı e2e (11, 12) |
| Verilen Avans (Karşılığı Girilmedi) · Karşılığı Girilmedi | expense-payment.mjs:15; client/assets/hof-alerts.js:585 | aynı e2e (13) |
| Maaş ve Personel · Finansman Gideri (…) | server/lib/expense-pairs.mjs:7; server/lib/invoice-math.mjs:85 | gider-turu-255 (23) |
| Gider Raporu (Türüne Göre), Gider Ödemesi sütunu | server/routes/report-center.mjs:2597 | gider-odemesi-255 (21) |
| Neden: Diğer, İndirim / İskonto | hof-accounts.js:1576 | alacak-nedeni-255 (22) |
| Değersiz Alacak Var, Yine de Kaydet | hof-accounts.js:1677; server/routes/accounts.mjs:1277 | alacak-nedeni-255 (25 / 26) |
| Borç Yaz / Alacak Yaz "faturasız düzeltme" | hof-accounts.js:60 | gider-formu-255 |
| Çek / Senet'e tarih ve açıklama geçer; "önce Alacak Yaz" | client/assets/hof-cheques.js:232, 269, 286 | e2e/senaryo-alacak-nedeni-255 (20) |
| "Bu yıl faturası yok…" · addan kayda gitme | hof-accounts.js:652, 588 | aynı e2e (24, 25) |
| Mali Tablolar · Gelir Tablosu · Bilanço · Önceki Dönem · Durum / Kesin Değil | server/routes/reports-mali.mjs:115, 116, 176, 167, 57, 63; report-center.mjs:565 | mali-tablo-rapor-255 |
| Gelir Tablosu tek yıl; dönem düğmeleri; Bilanço tek tarih | client/assets/hof-report-center.js:596, 46, 54 | mali-tablo-rapor-255 (M12) |
| Defter Türü sorusu | hof-report-center.js:697; ayar hof-invoices.js:3580 | mali-tablo-rapor-255 (M16) |
| "Kayıtlar değişti…" · Kayda Git / Büyük Defter düğmesi | hof-report-center.js:651, 505 | e2e/senaryo-mali-tablo-255 (okunmadı) |
| Büyük Defter; cari yalnız cari hesaplarında | server/routes/reports-defter.mjs:99–135 | buyuk-defter-255 (B1, B8, B14) |
| Yevmiye'de Hesap süzgeci (Tüm Hesaplar) | hof-report-center.js:122, 128; report-center.mjs:845 | yevmiye-hesap-suzgeci-255 |
| Yön başına TOPLAM | report-center.mjs:214, 230, 2906 | rapor-toplam-255 |
| İptalde ters kayıt, pencerede günü; geçen yılın faturası 31 Aralık'a | server/routes/invoices.mjs:1582, 4002; server/lib/general-ledger.mjs:762 | iptal-ters-kayit-255 (3–5, 8, 11) |
| Aralık mahsubu yapılmışsa ret ve yol | invoices.mjs:4014 | iptal-ters-kayit-255 (9, 10) |
| Sil'in kapandığı durumlar (mahsup edilmiş ay; iptali deftere yazılmış) | invoices.mjs:4738, 4751, 4763; hof-invoices.js:2746; sekme :241 | iptal-ters-kayit-255 (21, 22) |
| KDV Özeti'nde "İptal Edilen Satış Faturası" | report-center.mjs:2255 | iptal-ters-kayit-255 (3–5) |
| "KDV İndirim Dönemi: …" yazısı | reports-defter.mjs:163 | kdv-donem-etiketi-255 |
| Eski iptallere geriye dönük kayıt yok | general-ledger.mjs (cancelDate koşulu) | iptal-ters-kayit-255 (14) |
| Faturadan POS, taksit sayısı | hof-invoices.js:2959 sonrası; hof-accounts.js:1599 | gunluk-255 (G1-1, G1-2) |
| "Müşterinin borcu …" satırı | hof-invoices.js:2942; invoices.mjs:1517 | gunluk-255 (G1-6…8), e2e/senaryo-gunluk-255 |
| "Bu fatura siz bakarken değişti" | invoices.mjs:646 | gunluk-255 (G2) |
| Elle verilen vade / not kalır, fark son taksite (960 → 300 · 300 · 360) | invoices.mjs:3528, 3552 | gunluk-255 (G3-1, G3-2) |
| Silinen taksitler geri gelir | invoices.mjs:3552 (tailCuts) | gunluk-255 (G3-6) |
| Vade ve İlk Vade fatura tarihini izler | hof-invoices.js:658 | e2e/senaryo-gunluk-255 (G5) |
| Aynı gün iki fatura: ödeme yerinde | invoices.mjs (writeIssued, first) | fatura-duzenle-sira-255 (0a, 0b) |
| İadenin yalnız açıklaması | invoices.mjs:1242 | gunluk-255 (G7) |
| Mahsup edilmiş faturanın reddi | invoices.mjs:1288 | gunluk-255 (G10-1) |
| Taslakta ödeme · vadesiz evrak · 0,0745 | hof-invoices.js:1418, 2587; hof-stock.js:13 | gunluk-255 (G10-2), e2e/senaryo-gunluk-255 (G10) |
| Çekin düzeltilen numarası | server/routes/cheques.mjs:309 | gunluk-255 (G6) |
| Hesabın açılışından önceki tarih | client/assets/hof-bank.js:3171, 2944 | e2e/senaryo-gunluk-255 (G9) |
| Banka özetinde POS komisyonu | server/lib/bank/money-lines.mjs:706 | gunluk-255 (G8) |
| Hatırlatma ve ekstre iletisi | server/lib/whatsapp/queue.mjs:160; server/routes/whatsapp.mjs:146 | avans-hatirlatma-255 |
| Hazır WhatsApp metinleri; "(0)" | client/assets/hof-whatsapp.js:27; server/lib/whatsapp/alici.mjs:10 | kucuk-255 (W1, W2, W4, E5) |
| Devirli = devredilmemiş borç sırası; örnek (üçüncü taksit) | server/lib/devir/history.mjs | devir-gecmis-255 (P01), devir-gecmis-rastgele-255 |
| 31.12'de fiyatı olmayan ürün | server/lib/devir/plan-reader.mjs:168 | devir-d4b1-uygula (okunmadı) |
| Karşılığı Girilmemiş Ödeme; devir durmaz | server/lib/devir/preflight.mjs:551 | devir-karsiliksiz-255 |
| Zorunlu yedek alınamazsa neden | server/lib/devir/iletiler.mjs:291, 988 | zorunlu-yedek-255 |
| Devri Yenile 2.5.3 ve sonrası; öncesi durur | server/routes/devir.mjs:1295; iletiler.mjs:979 | devir-yenile-surum-255; 2.5.3 ile koşan test görülmedi |
| Devri Yenile gereksiz durmaz, kaydı adıyla yazar | iletiler.mjs:1074 ve kayitAdi | devir-goz-255 (G3, G3B), devir-yenile-cumle-255 |
| Bilanço'da geçen yılın kârı ayrı | server/lib/financial-statements.mjs | mali-tablo-devir-255 (H1-1) |
| Görüşme notu | client/assets/hof-boot.js:162, 174 | e2e/senaryo-kucuk-255 (E10, F5) |
| Görev listesi, Kayda Git; sütun; belge adı; Kayıt Adı | hof-workspace.js:868; server/routes/trash.mjs:267; hof-documents.js:280; hof-table.js:293 | kucuk-255 (E1, E2), e2e/senaryo-kucuk-255 (E13–E15, F4) |
| Entegratör Ayarları → Görünüm → Önizle | hof-invoices.js:3883, 3865, 3783 | hof-xslt-255 |
| Kayıtlı değer okunmadan Kaydet kapalı | client/admin.html:144, 171; admin.js:1046 | e2e/senaryo-kucuk-255 (E11) |
| Şirket Yetkisi Yok | hof-boot.js:360; mobil app.js:47 | kucuk-255 (E12) |
| POS Geçişini Onaylama | server/lib/permissions.mjs:182; hof-bank-pos.js:602 | kucuk-255 (F1) |
| Silinen fatura geri yüklenince "İptal Edildi" | hof-invoices.js:3212; invoices.mjs:4735 | iptal-ters-kayit-255 (21) |
| Güncellemede yeni alanlar, önce yedek, sayılar aynı | server/lib/migrations.mjs (göç 69) | goc69-255 |

Koddan değil belgeden alınanlar (kodda ya da testte ayrıca doğrulanmadı): BİLİNEN SINIRLAR'daki şüpheli müşteride iade iptali, ara tarihli mizan ve Satış Faturaları ayrışması (fatura-1 iş emri §9);
Ocak iadesinin karta dönmemesi (para-1 iş emri §9); büyük dosyada devir süresi (D BM-255-OLCUM-2: 77 → 92 sn); mali tabloların büyük dosyada süresi (tablo-m iş emri §9); satıcı bilgisi (S-255-13).

## BULUNAMADI

- "Görüşme Notu" adıyla bir başlık yok: kutunun içinde "Bu oturum için görüşme notu...", düğmede "Notu Kaydet" yazar. Metinde "Görüşme notu" ve düğmenin adı kullanıldı.
- "KDV Payını İndirilecek KDV'ye Al" (Değersiz Alacak) kodda yok: `fatura-2` birleşmedi.
- İki kapsam adı ekranda böyle geçmiyor: "Değersiz Alacak'lı caride uyarı" → pencerenin adı "Değersiz Alacak Var"; "Hesap süzgeci" → kutunun adı "Hesap".

## İŞ LİSTESİ / GÖREV METNİ İLE KODUN AYRIŞTIĞI YERLER

1. **Alış Fiyatı:** karar "fiyatın geri dönmesi çıktı", ama 22b75f375 hâlâ geri alıyor (invoices.mjs `dropPrice`, stock-price.mjs; alis-fiyati-255 ve gunluk-255 G4 bunu bekliyor). Metin karara göre
   yazıldı (BİLİNEN SINIR + kılavuz 11 ve 17. bölüm). Çıkarma birleşmezse bu üç yer ve sürüm notunun "Önemli" satırı yanlış olur. BU TEK YERDE kod değil karar yazıldı.
2. **Kartın Kalan'ı** görev metninde kapsamda; kodda yok (`para-3`te, birleşmedi). Taslaklara yazılmadı, aşağıdaki listede.
3. **Gelir Tablosu, Bilanço'da hesap süzgeci yok:** süzgeç yalnız Büyük Defter ve Yevmiye Defteri'nde. Mali tablolarda hesap satırının Büyük Defter düğmesi var.
4. **Çok satırlı TOPLAM:** iş listesi "üç rapor" diyor (`tablo-m`); metinde "çek / senet ve stok hareketi raporları" yazıldı.
5. **Devri Yenile:** kapı şema sınırına bakıyor (68; açıklamasında "2.5.3 ve sonrası"). Gerçek kodla sınanan sürüm 2.5.4; 2.5.3 için test görmedim. Metin 2.5.3'ü de sayıyor.

## SON KODA BAĞLI (metne girmedi ya da şimdilik eski hâliyle duruyor)

| Bekleyen | Son koddan sonra yapılacak |
|---|---|
| Değersiz Alacak'ta KDV payı (`fatura-2`) | Belgeye madde; kılavuz satır 253'teki "Değersiz alacağın KDV payını mali müşaviriniz elle kaydeder." cümlesi KALKAR, yerine kutunun kullanımı gelir; müşavir listesine satır |
| Kartın Kalan'ı, yeni kart sınırı, geçen yılın çeki, Mahsup Et'te devir satırı (`para-3`) | Belgeye madde; kılavuz 10. bölüme bir cümle; birleşmezse 2.5.4'ün "Kalan, Alacak Yaz'ı düşmez" sınırı BİLİNEN SINIRLAR'a eklenir |
| İkinci yıl devri: bankadaki çek, bekleyen POS, faturanın numarası, geçen yılın kârı (`para-2`) | Belgede 8. konuya madde; birleşmezse 2.5.4'ün ikinci devir sınırları sürer |
| Şüpheli müşteride faturayı aşan tahsilat (fren sorusu bekliyor) | Yanıta göre 2. ya da 5. konuya madde; değişmezse 2.5.4'ün "tahsilatı ikiye bölün" sınırı BİLİNEN SINIRLAR'a eklenir |
| Alış Fiyatı'nın çıkarılması | Yukarıdaki 1. ayrışma; birleşince üç metin olduğu gibi kalır |
| Son bağımsız gözün düzeltmeleri (iptal penceresinin günü, kilitli ayda cari türü, Yevmiye PDF'i) | Metin değişmez; İptal Et penceresi ekranda bir kez okunur |
| 2.5.4'ün "düzelenler" listesi | Devri Yenile'yi iki kez yapma ve Dönem Kilidi varken iki kart sınırlarının kalkıp kalkmadığı doğrulanmadı; "2.5.4'ten süren" cümlesi onları kapsıyor |

## DENENMEYEN

Ekran görüntüsü, PDF ve sayfa sayısı, testlerin koşulması, mobil ekran. e2e/senaryo-mali-tablo-255 ile devir-d4b1-uygula okunmadı.
