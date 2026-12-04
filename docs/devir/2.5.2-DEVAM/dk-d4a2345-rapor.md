# DK-D4a2345 — D4a TUR 2 + 3 + 4 + 5 birleşiminin TEK dar kontrol raporu (2.5.2)

Ajanın son iletisi (04.12.2026 ~06:05 UTC); ana oturum depoya AYNEN aldı (yalnız biçim). Ajanın betikleri ve ham çıktıları not defterinde `dk-d4a2345/`; ana oturumun
yeniden üretimi `k252-dkd4a2345/` (iş listesi D BM-DKD4A2345). Ajan raporu kanıt değildir (ders 16) — bulgular ana oturumca yeniden üretilmeden kesinleşmez.

**İncelenen fark:** `t252-d4a2345-oncesi` (ab4969c4c) → `t252-d4a2345-birlesim` (8da7b3abc), docs hariç. Yalnız hata arandı; düzeltme / commit / push yok.

**Sonuç özeti:** 1 YÜKSEK, 8 ORTA, 4 DÜŞÜK. Göç 58 / 59 ve devirsiz dosyalar temiz.

## BULGULAR

### B1 — YÜKSEK (hız): devir evrakına dokunan her yazım tam doğrulamaya düşüyor
- Yer: `server/lib/integrity.mjs:471` (chequeDriftOf): `owner.get(entry.id) || /^account:free-(?:in|out|bounce):(.+)$/.exec(entry.id)?.[1]`.
- `server/routes/ledger.mjs:337` bu birleşimle yeni defter satırı kimliği üretiyor: `account:devir-cheque:<evrak>`; düzenli ifade tanımıyor → devir evrakının açılışı
  sahipsiz, her devir evrakı kalıcı olarak "evrak bazında eski sapma" kümesinde (portföydeki: defter 0 / beklenen 800; tahsil edilmiş: defter −1.200 / beklenen 0).
- e6-evrak-kapi.mjs (UTC, İstanbul): evrak vade değiştirme ve evrak tahsil yazımları "full (evrak bazında eski sapma (çek/senet))"; sayaç 2.
- e7-tam-kapi.mjs (100 bin dosya): tam yol yazım başına doğrulama 7,8–8,2 sn (istek 8,0–8,3 sn); süzgeçli yol 4–10 ms (istek 133–158 ms).
- Yamalı kopya (`/^account:(?:free-(?:in|out|bounce)|devir-cheque):(.+)$/`): sayaç `{"temiz":5}` (e6-yama).
- Eski kodda yok (devir-cheque satırı yoktu). Bugün görünmüyor: tabandaki kırmızılar her yazımı zaten "taban sapması (all)" yoluyla tam doğrulamaya gönderiyor;
  TUR 6 o kırmızıları giderince açığa çıkar. En küçük düzeltme: tek satırlık düzenli ifade + kapı yolu testi.

### B2 — ORTA: Şirket Verisini Sıfırla'dan sonra hayalet KDV açılışı
- `server/app.mjs:1281–1288` MOVEMENT_TABLES'ta vat_openings (göç 58) ve archive_refs (göç 59) yok.
- e8-sifirla.mjs: "Tüm Hareketleri Sil" ve "Tümünü Sıfırla" kiplerinde vat_openings kaldı; Hesap Mizanı 2027: 191 1.000 Borç / 391 200 Alacak / 519 800 Alacak;
  Mutabakat yeşil (sessiz). Emsal: 2.5.0 Ç7b "SIFIRLA ↔ KDV MAHSUBU" (vat_offsets aynı nedenle eklenmişti).
- Ek (DÜŞÜK): sıfırlama kilidi siliyor, devir.years kalıyor; kilit devir tabanının altında kalıyor.

### B3 — ORTA: KDV Özeti 2027'de devreden KDV kayboluyor (S-D4A2-1 = A uygulanmamış)
- Devirli: Önceki Dönemden Devreden 0 / Sonraki Döneme 0. Devirsiz: 800 / 800 + "Mahsup Edilmemiş Ay: Aralık 2026".
- `server/lib/devir/preflight.mjs:318–329` 'aralik-mahsubu' yalnız uyarı; `server/routes/tax.mjs:193–199` devir-vat dönemi aydan önceyse aylara girmiyor.
- 191 1.000 / 391 200 yeni yılda duruyor, KDV Özeti görmüyor. Karar var (S-D4A2-1 = A); kodu planlanmış bir turdaysa bu o turun kabulü.

### B4 — ORTA: Alacak Yaşlandırma (borç-alacak seçeneği) yanlış dilim
- e9-yaslandirma.mjs: Uzman Müşteri devirli 1–30 gün 4.000 + 31–60 gün 1.000, Faturasız 5.000; devirsiz 31–60 gün 5.000, Faturasız 0. Sadece-bakiye seçeneğinde dilimler
  doğru, yalnız "Faturasız 5.000" etiketi farklı.
- Kök: `server/lib/receivable-aging.mjs:33–67` hareketleri en yeniden dağıtıyor (DESC); 01.01.2027 tarihli "borç toplamı" satırı açık kalemden önce paylanıyor — "orijinal vade"
  kabulü bozuluyor. Aile: brütlük (KG-17 / S-D4A2345-1); yaşlandırma kodu bu birleşimde değişmedi.
- Ajanın önerisi (karar yoksa KULLANICIYA SORULMALI): A — yaşlandırma devir toplam satırlarını açık kalemlerden sonra paylasın (orijinal vade korunur; öneri); B — ayrı "Devir" dilimi.

### B5 — ORTA: Açık Faturalar raporu devirli dosyada boş
- `server/routes/report-center.mjs:2581` yalnız invoices tablosunu okuyor. Devirli Açık Alacak 0 / Açık Borç 0; devirsiz 5.000 / 6.000 (iki seçenekte de).
- Aynı kök: Genel Bakış openSale / openPurchase / overdueSale 0; Şirketler Özeti "Açık Satış / Alış Faturası" 0 (`server/routes/companies.mjs:260`).

### B6 — ORTA: Alt Hesap Mizanı ↔ Hesap Mizanı devirli dosyada uyuşmuyor
- 2026: Alt Hesap Mizanı 101.01 2.000 borç; Hesap Mizanı 101 = 0. 2027: Alt Hesap Mizanı Devir 2.000; Hesap Mizanı Devir 0 / Borç 2.000.
- Kök: `lib/bank/collections.mjs` chequeSubTrial devir olayını bilmiyor (yol `report-center.mjs:1093` → `bank/accounts.mjs:1352`).

### B7 — ORTA (BULGU-1 ailesi): eski kilit iletisi çıkmaza gönderiyor
Kilit devir tabanının altına indirilemiyor (409 devir-base-lock); ileti "yönetici dönem kilidini açmalı" diyor.
1. Cari türü değişimi (`server/routes/accounts.mjs:955`; assertUnlocked assertTypeFree'den önce): B (kartlı, devir bakiyeli) ve K (kart 2026'da ödenmiş; yalnız Kayıt Tarihi
   01.09.2026) — ikisi de 409 period-locked. K'de assertTypeFree'yi öne almak yetmez; kilit denetimi devir tabanını bilmeli.
2. Evrak kartı coreNote (`server/routes/cheques.mjs:163–169`): Ocak'ta işlem görmüş devir evrakı DK-1 "…yönetici dönem kilidini açmalı"; `history.length>1` dalı devir dalından
   önce. lockNote devirden söz etmiyor (DÜŞÜK).

### B8 — ORTA: 2026 seçilince arşiv ipucu hiçbir raporda yok
- 13 raporun hiçbirinde ipucu yok; Hesap Mizanı 2026 0 / 0 ve "Mutabakat tutarlı". Plan §7.7 "2026 kayıtları arşivde — Arşivi Aç"; "Arşivi Aç" kodda yok.

### DÜŞÜK
- D1: devir satırları cari detayında editable: true (düzenle / sil görünüyor; tıklayınca açık iletili 409).
- D2: Genel Bakış kasa "Bu ay giriş" ipucu devirli 60.075, devirsiz 3.200 (`server/lib/bank/money-lines.mjs:611–626`, `client/assets/hof-overview.js:99`).
- D3: değişmez adlarında teknik dil ("Devirli = Devirsiz", "Tek Borç Sırasına Bağlı Olmayan Hesaplar").
- D4: yevmiyede devir satırlarının etiketi "Cari (borç yaz)".

## BAŞ MİMAR YORUMLARINA YANIT
- (a) Hız kabulündeki üç başarısızlık: Kural Değişikliği Farkı devirli dosyada yapı gereği çıkmaz; Şüpheli Alacak 2 ve Fatura ↔ Evrak 5 tur 5 koduyla giderilmiş görünüyor —
  koddan çıkarım, 100 bin devirli koşu yok → DOĞRULANMADI; +%7,5'in olası kaynakları (ölçülmedi): devirFile bağı, mahsup ve evrak sorguları, ledger:vouchers.
- (b) Kapının "full (taban sapması)" kök nedeni: familyOf `stock:opening` / `opening:519` / `gl:519`'u "all" ailesine eşliyor (`integrity-scope.mjs:98–130`, 520–523);
  tabanda kırmızıysa her yazım tam doğrulamaya düşer (önceden var; S-D4A4-1'e — TUR 6 — bağlı); B1 bu yolun arkasında gizli.
- (c) Göç ve devirsiz eşdeğerlik TEMİZ: 100 bin, iki şirketli, v2.5.1'in gerçek koduyla hazırlanmış dosya (kilit 30.06.2026 + üç yazım); eski (göç 54→57) ↔ yeni (57→59),
  424 yanıt × UTC / İstanbul; yalnız beklenen farklar (opening:519 parçalarında devirCheques 0 ve vat 0; kilit yanıtında devirBase ""; zaman damgaları; İşlem Geçmişi'nde bir
  giriş kaydı kayması). Mutabakat 89 / 90, kırmızı yok; Kural Değişikliği Farkı yok; doğrulama 11,6 ↔ 11,3 sn. Göç 57→59 IF NOT EXISTS; sema-kapisi-bs7 + devir-d4a2-goc 10 / 10;
  eski kopyada 38 testten 29'u beklenen nedenle kırmızı.
- (e) Brütlük ve açılış eşitliği: arşivdeki K günü kapanışı yeni yılın açılışına hesap hesap eşit (100 56.875, 101 2.000, 120 9.200, 191 1.000, 320 6.000 A, 391 200 A,
  519 50.000 A, 590 12.875 A; arşivde Mutabakat yeşil). Brüt: 120 Borç 17.200 / Alacak 10.000; 519 Borç 27.075 / Alacak 77.075; Cari Mizanı Uzman 10.000 / 5.000, Evrak
  1.200 / 2.000; yevmiyede Borç Toplamı ve Alacak Toplamı ayrı maddeler. Bilinen sınıf (BM-SORU-3): Devir sütunu 0. Cari Mizanı devirli 5 cari, devirsiz 4 (Kapalı Kart 0 / 0).
  2027 Gelir Tablosu açılıştan etkilenmiyor; Bilanço API'si 01.01.2027'de devirli 590 12.875, devirsizde "Kapanmamış Önceki Yıl" uyarısı.
- Doğru çalışanlar: devir satırı silme, evrak silme / tutar değiştirme, kart carisi / silme, kilit kaldırma (dört alanlı açık Türkçe ileti); kart kapatma devirli = devirsiz.

## DOĞRULANMADI
- (a)'nın üç başarısızlığı ve +%7,5'in kaynağı; `plan-transfer.mjs:262/461/657` ve `plans.mjs:875/884/2064`'teki eski kilit kalıbı (erişim olası görünmüyor);
  Bilanço 05.01.2027 farklarının E6 yazımlarından geldiği.

## DENENMEYEN
Göçün yarıda kesilmesi / disk dolu / kilitli dosya; eski ve yeni yedeğin geri yüklenmesi; iki kişi aynı anda; mobil özet; Tablodan Aktar; arşiv başvurusu (archive_refs
senaryoda boştu); Hesabı Atanmamış banka ve şüpheli alacak devri senaryoları (yalnız testlerin eski kod kırmızısı); ekran yürüyüşü; 100 bin devirli koşu; Bilanço ekranı.

## SONRAKİ SÜRÜME (20.11 kuralı)
D3, D4; Bilanço API'sinin devirli / devirsiz alan alan karşılaştırması.
