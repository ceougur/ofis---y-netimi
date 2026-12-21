# 2.5.3 SON ADAY — Mali müşavir S + UI/UX incelemesi (TASLAK — sürüyor)

Taban: t253-son-aday (c0f543b20). Başlangıç 21.12.2026 19:04 UTC. Kodu görmeyen inceleme; program yalnız ekrandan ve kullanıcıya açık API'den (kara kutu) kullanıldı.

## SÜREN KOŞU
- 19:04 UTC — şirket 001 sıfırdan (veri A), sahte saat 05.01.2026 09:00 (+03). Kanıt: docs/devir/2.5.3-DEVAM/ms-ux-son-kanit/

## (1) KİLİTTEN SONRAKİ İADE VE TAKSİT — ara sonuç (19:31 UTC)

Veri B (şirket 001, sıfırdan, sunucu saati 20.01.2027 10:00 +03): yedi müşteri, faturalar 3 × 250 + %20 KDV = 900 TL (ya da 2 × 250 → 600), API ile girildi;
Dönem Kilidi 31.12.2026 EKRANDAN (Yönetim → Sistem); kilitten sonra iadeler 10.01.2027; sınır / avans adımları EKRANDAN (insan hızında yazım, Tab, düğme).
Betikler: ms-ux-son-kanit/betik/ (s1–s3 veri, u2 karttan tahsilat formu, u5 Kartı Kapat, kart.mjs kart okuma).

### KARAR ÖRNEKLERİ TABLOSU (bölüm 1)

| Karar | Örnek (benim verim) | Kararın sayısı | Ekranın sayısı | Aynı mı |
|---|---|---|---|---|
| KS41-1 = B | Kaya Mobilya: F 900 taksitli (15.12 / 15.01 / 15.02), 10.12 Borç Yaz 200, 15.12 karttan 300, kilit 31.12, 10.01 tam iade | bakiye −100; aşan kısım avans, iade belgesinde açık 0 | bakiye −100 (Alacaklı 100); İAD açık 0 / kapanan 900; kart 900 / Tahsil 300 / İade 600 / Kalan 0 | EVET |
| KS41-2 = B | Demir Yapı: F 900 açık + kapsayan Mevcut Borç kartı 900 (15.01 / 15.02 / 15.03), kilit, 10.01 iade 300, 20.01 karttan 700 | kart 900 / Kalan 600; 700 'Kalanı Aşan Tutar' reddi; bakiye 600 | kart Toplam 900 / İade ile Kapanan 300 / Kalan 600; 700 → 'Kalanı Aşan Tutar' penceresi ('görünen Kalan'ı 600,00 TL … fazlası 100,00 TL; yeni tahsilat yazılmaz'); bakiye 600 | EVET |
| KS42-2 = A + KS43-1 = A | Demir Yapı, aynı 700 → Fazlasını Avans Yaz | fazla 100 avans; iade belgesinde açık 0; bakiye −100; Tahsil Edilen 700 | Tahsil Edilen 700; Kalan 0; bakiye −100; İAD açık 0 | EVET |
| KS41-3 = A | Çelik Gıda (kilitsiz, 2027 faturası): F 900 taksitli, 06.01 karttan 300, Borç Yaz 1.000, 10.01 tam iade | kart 300 / 300 / 0; bakiye 700 | kart Toplam 300 / Tahsil 300 / Kalan 0; bakiye 700 | EVET |
| KS41-4 = A | Koç Ltd (kilitsiz): F 600 taksitli 2 × 300, karttan 700 + Fazlasını Avans Yaz | kalan kadarı kartı kapatır, artanı avans | kart 600 kapandı, 'Kalan · fazla ₺100,00', Tahsil 700, bakiye −100 | EVET |
| KS41-5 = A | Yıldız Otomotiv: Kartı Kapat → karta tahsilat | kapalı karta girilemez | ekranda + Tahsilat yok; API 409 'Bu taksit kartı kapatıldı (Kartı Kapat); kapalı karta tahsilat girilmez …' | EVET |
| KS42-1 = A | Arslan Tekstil: F 900 açık + kapsayan kart 900 (01.02 / 01.03 / 01.04), kilit, 05.01 kart seçilmeden 100, 10.01 iade 300, 20.01 karttan 550 | görünen Kalan 500; 550 RET; bakiye 500 | Kalan 500; 550 → 'Kalanı Aşan Tutar' (görünen Kalan 500, fazlası 50); bakiye 500 | EVET |
| KS42-3 = A | Yıldız Otomotiv: Kartı Kapat → Yeniden Aç → 300 | normal sınırla KABUL | 200 OK, kart Kalan 300 | EVET |
| KS42-4 = A | Şahin İnşaat: F 900 taksitli, kilit, 05.01 kart seçilmeden 300, 10.01 tam iade, sonra Kilidi Kaldır | kart iade kaydına göre küçülür: Toplam 0, 300 avans, bakiye −300 | kilit kaldırılınca kart Toplam 0; bakiye −300 (kilitliyken kart 900 / İade 900) | EVET |
| S-P1C-1 = B | kilit yeniden 31.12'ye konunca | kart ilk kilitteki hâline döner | Kaya 300 → 900 / İade 600; Demir 600 → 900; Şahin 0 → 900 / İade 900; bakiyeler AYNI | EVET |

Sessiz para hareketi: kilidi kaldırma ve yeniden koyma öncesi / sonrası yedi carinin bakiyesi birebir aynı (−100, −100, 700, 300, 300, −300, −100).
Yevmiye (10.01.2027, iade fişleri): 610 B 750 / 191 B 150 / 120 A 900 (kısmi: 250 / 50 / 300) — kural kitabı F-07 ile aynı, iade kendi gününde (kilitli döneme
yazılmıyor). Cari Mizanı 2027: devir 3.500 + borç 3.100 − alacak 5.900 = 700 = bakiyeler toplamı.


## (2) KDV VE DEVİR ÖN DENETİMİ — ara sonuç (19:50 UTC)

Veri D (yeni klasör, sunucu saati 05.01.2027 10:00 +03): 8 cari (iki 'Ahmet Yılmaz' dahil), banka hesabı (Kurulum Sihirbazı EKRANDAN: açılış 01.01.2026 50.000),
KDV %20 / %10 / %1 satış ve alış, taksitli satış (%1), POS tahsilatı 28.12.2026 (bankaya geçmemiş), şüpheli alacak (iki faturaya düşen 6.000, EKRANDAN),
alıştan iade 28.12.2026 (Aralık mahsubundan SONRA), uzman testi verisi (Beta Yapı). Betikler ms-ux-son-kanit/betik/d0–d3, sup, kdv1–3, dv1–dv5.

Kendi KDV çizelgem (önce yazıldı) ↔ ekran 'Sırayla Mahsup Et' onay tablosu — BİREBİR AYNI:

| Ay | 391 | 191 | Kullanılan devreden | Sonuç (benim) | Sonuç (ekran) |
|---|---|---|---|---|---|
| Mart 2026 | 500,00 | 2.000,00 | 0 | Devreden 1.500,00 | Devreden 1.500,00 |
| Haziran | 400,00 | 0 | 1.500,00 | Devreden 1.100,00 | aynı |
| Temmuz | 600,00 | 0 | 1.100,00 | Devreden 500,00 | aynı |
| Ağustos | 400,00 | 0 | 500,00 | Devreden 100,00 | aynı |
| Eylül | 60,00 | 0 | 100,00 | Devreden 40,00 | aynı |
| Kasım | 0 | 100,00 | 40,00 | Devreden 140,00 | aynı |
| Aralık | 1.666,67 | 1.000,00 | 140,00 | Ödenecek 526,67 | Ödenecek 526,67 |

Mahsuptan sonra 28.12 alıştan iade (net 1.000, KDV 200; kural kitabı F-08: 391 A) → KDV Mahsup Fişi listesinde Aralık 'Mahsuptan Sonra Değişti' + Geri Al
(B 241 düzelmiş görünüyor). Devir Ön Denetimi DURDU, tek neden, DÖRT ALAN TAM:
- Ne Oldu: 'Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 1.666,67 TL iken 1.866,67 TL oldu (200,00 TL arttı).'
- Neden Duruyor: 'Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz … Verileriniz değişmedi.'
- Ne Yapmalı: (1) kilit 30.11.2026'ya geri al, (2) KDV Mahsup Fişi listesinde Aralık Geri Al, (3) Aralık'ı yeniden mahsup et, (4) Yıl Sonu Devri'ne dön.
- Nereye: 'Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur' (UX-8 düzelmiş: Tüm Raporlar basamağı ve raporun tam adı var).
ADIMLAR EKRANDAN UYGULANDI: kilit 30.11 (EKRANDAN) → Geri Al (onay penceresi 'Mahsubu Geri Al') → Aralık yeniden: 391 1.866,67 / 191 1.000,00 / 190 140,00 /
360 726,67 (benim: 1.866,67 − 1.000 − 140 = 726,67 ✓) → kilit 31.12 → Yeniden Denetle: 'Devri durduran neden yok'. Kanıt: ekran/dv2-0.png, kdv-geri-dlg.png, kdv-yeni-sonra.png, dv3-0.png.
Not (DÜŞÜK): 4. adım 'Ön İzleme'yi yeniden başlatın' diyor; ekrandaki düğme 'Yeniden Denetle' (kılavuz da 'Yeniden Denetle' diyor).
Not (GÖRÜŞ): alıştan iadede KDV'nin 391'e (Hesaplanan) yazılması kural kitabı F-08 ile uyumlu; yaygın uygulamada 191'i azaltan kayıt da görülür — karar değil, bulgu değil.
DENENMEYEN (bu bölümde): mahsuptan sonra 191 AZALIŞI (kalemsiz iade KB2-4 999,99 → 833,33 + 166,66 dahil) — ekranda 'kalemsiz iade' yolunu bulamadım
(iade penceresi asıl faturanın satırlarından açılıyor); Ocak mahsubu (devirden önce); iki yıl önceki azalış; Devri Yenile'de Bitir durması (B 244).

## (3) BİR YIL + DEVİR — ara sonuç (19:55 UTC)

Devirden önce sunucu kapalıyken `cp -a veri/D veri/D-devirsiz` (ve D-bakiye). Yıl Sonu Devri EKRANDAN: Başlangıç (31.12.2026) → Ön Denetim (0 neden, 2 uyarı) →
Seçenekler (Borç ve Alacakları Aktar) → Ön İzleme (PDF + Excel indirildi) → Onay (şirket kodu kutusu '001' ile DOLU geliyor) → Devri Başlat → 'Devir Tamamlandı'
→ program kapatılıp açıldı (ekran 'bu kurulumda program kendiliğinden yeniden başlayamıyor' dedi).

UZMAN İLK KABUL TESTİ (AYNEN): Beta Yapı — 10.12.2026 fatura 10.000,00 (8.333,33 + %20), 20.12 tahsilat 4.000, 02.01.2027 banka tahsilatı 1.000, devir 05.01.2027.
Cari Mizanı Ocak 2027: Devir 6.000,00 / Alacak 1.000,00 / Bakiye 5.000,00 ✓; Açık Faturalar: Vade 10.12.2026 (asıl), Kalan 5.000,00, 26 gün ✓; Alacak Yaşlandırma
1–30 Gün 5.000,00 ✓ (devirsizle aynı). Cari Ekstre devirlide 'Devir — Borç Toplamı 4.000 / Alacak Toplamı 4.000 / Devir: FIS…006 6.000' + Ocak 1.000 → 5.000 B (UX-5 bilinen etiket).

AÇILIŞ = KAPANIŞ TABLOSU (benim çizelgem ↔ Devir Raporu Hesaplar bölümü; ekran = PDF = Excel aynı sayılar):

| Hesap | Benim kapanışım 31.12.2026 | Devir Raporu arşiv | Yeni yıl açılış | 
|---|---|---|---|
| 100 Kasa | 5.500 + 2.020 + 4.000 = 11.520,00 | 11.520,00 | 11.520,00 |
| 102.01 Banka | 50.000 − 12.000 + 1 = 38.001,00 | 38.001,00 | 38.001,00 |
| 108 POS (bankaya geçmemiş) | 2.020,00 | 2.020,00 | 2.020,00 |
| 120 Ahmet Yılmaz (No 4) / Beta / Epsilon / Deneme | 2.400 / 6.000 / 2.020 / −1 | aynı | aynı |
| 120 Ahmet Yılmaz (No 3) | 0 (açılmaz) | yok | yok |
| 128 Delta (şüpheli) | 6.000,00 | 6.000,00 | 6.000,00 |
| 320 Gama / Zeta | −4.800 / −1.100 | aynı | aynı |
| 360 Ödenecek KDV | −726,67 | −726,67 | −726,67 |
| 190 / 191 / 391 | 0 / 0 / 0 | listede yok (0) | — |
| 519 | −50.000,00 | −50.000,00 | −50.000,00 |
| 590 Dönem Net Kârı | satış 26.333,33 − gider 15.000 = 11.333,33 (A) | −11.333,33 | −11.333,33 |
| TOPLAM borç = alacak | 67.961,00 = 67.961,00 | 67.961,00 = 67.961,00 | aynı |

Gelir tablosu hesapları (600 −26.333,33, 770 15.000) Kapanış bölümünde 590'a kapanmış ✓ (dönem kârı 590'da kalıyor — kılavuz: 570'e aktarım mali müşavirin işi).

DEVİRLİ = DEVİRSİZ TABLOSU (aynı saat 05.01.2027 10:15, aynı istek; ham: devir/r-devirli.json, r-devirsiz.json, devirli-devirsiz-fark.txt):

| Rapor (Ocak 2027) | Sonuç |
|---|---|
| Cari Mizanı | AYNI (satırlar, TOPLAM, özet) |
| Alacak Yaşlandırma | AYNI (UX-7 düzelmiş: şüpheli 'Faturasız Alacak' sütununda değil) |
| Şüpheli Alacaklar / Taksit Kartları / Geciken Taksitler / Kasa Hareketleri / KDV Özeti Ocak | AYNI |
| Açık Faturalar ve Yaşlandırma | FARKLI — devirlide Delta'nın şüpheliye alınmış iki faturası (3.600 + 2.400) YOK; Açık Alacak 7.400,00 ↔ devirsiz 13.400,00 → BULGU ORTA-1 |
| Cari Listesi ve Bakiyeler | FARKLI — bakiyesi 0 olan 'Ahmet Yılmaz' (No 3) Borç / Alacak devirli 0 / 0 ↔ devirsiz 5.500 / 5.500 ('Borç ve Alacakları Aktar' seçiliyken); bakiye aynı → DÜŞÜK |
| Hesap Planı Mizanı | açılış fişi Ocak'ın Borç / Alacak sütununda (devirsizde Devir sütunu); bakiyeler aynı; 600 / 770 devirsizde açık (kapanış yok) — beklenen fark |
| Banka Bakiye | açılış devirlide 'Açılış ve Devir Düzeltmesi' sütununda, devirsizde 'Dönem Başı'; dönem sonu aynı (39.001) |
| Cari Ekstre (Beta) | devirli açılış satırlarıyla, devirsiz 'Dönem başı bakiye 6.000'; son bakiye aynı 5.000 |
| Yevmiye | devirlide 13 maddelik açılış (beklenen) |
