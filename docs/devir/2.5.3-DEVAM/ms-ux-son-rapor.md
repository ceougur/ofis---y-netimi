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

