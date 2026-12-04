# D4a TUR 9 — rapor (devir yeri; efor high)

Taban `t252-d4a9-taban` = 634d859e5 (D4a TUR 8 ucu). Yedek dalı `claude/ajan-252-d4a9`. Tasarım notu `docs/devir/2.5.2-DEVAM/d4a9-tasarim.md`.

SÜREN KOŞU: (taslak — her bölüm yazıldıkça commit; bu satır son commit'te kaldırılır)

## 0. ÖZET
- İş 0 YAPILDI (tasarım §1–§4). İş 1 (KG-17 A) YAPILDI — yevmiye / Hesap Planı Mizanı; Cari Mizanı'nın Devir sütunu dosya sınırı dışında → BAŞ MİMAR KARARI GEREKİYOR (öneri yaması + testi kanıtta).
- İş 2 (BULGU-1) YAPILDI — dört yolun ölçümünde yalnız tür değiştirme kilit iletisini veriyordu; düzeltildi.
- İş 3 (S-SUR7-2 = A) tablo + bekçi test YAPILDI; defter yarısının kodu dosya sınırı yüzünden GİRMEDİ → BAŞ MİMAR KARARI GEREKİYOR (öneri yaması + testi kanıtta). YENİ BULGU (YÜKSEK önerisi, tabanda):
  K'den sonra yüklenen K öncesi Kayıt Tarihli ödenmiş Excel kartı devri durduruyor.
- İş 4 (KDV iletisi) YAPILDI. İş 5 (§18 küçük senaryo) YAPILDI — devirli = devirsiz, test olarak kilitlendi.
- İş 6 (v2.5.1 zinciri) ve İş 7 (X tasarımı): bkz. §11.

## 1. ÖNCE → SONRA DAVRANIŞLAR
| konu | önce (taban) | sonra |
|---|---|---|
| devirli yeni yıl yevmiyesi (cari devir maddeleri) | her devir satırı ayrı madde (Borç Toplamı, Alacak Toplamı, her açık kalem, şüpheli payı) — küçük senaryoda 15 madde | cari + kontrol hesabı başına TEK net madde "Cari (devir açılışı)" · "Devir Açılışı (Net)" — 5 madde |
| şüpheli devir açılışı | B 128 / A 120 + ayrıca şüpheli cari satırı B 120 / A 519 | B 128 / A 519 (120'den geçmez; net aynı) |
| 2027 Hesap Planı Mizanı 120 / 320 / 336 borç / alacak | 7.900 / 5.200 · 600 / 1.500 · 400 / 100 | 2.900 / 200 · 0 / 900 · 300 / 0 (bakiyeler aynı) |
| devirli carinin türünü değiştirme | 409 kilit iletisi ("… Gerekirse yönetici dönem kilidini açmalı.") — yönetici kilidi açamıyor (çıkmaz) | 409 "Devirli Carinin Türü Değiştirilemez" (devir iletisi) |
| KDV mahsubu yapılmamış ay iletisi — gidilecek yer | "Vergi › KDV Mahsup Fişi" (böyle menü yok) | "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" (aralik-mahsubu uyarısı ve 'degismez-vergi' adımı dahil) |
| uzun ay listesi (100 bin veride 49 ay) | 'ne oldu' bütün aylar (4.775 karakter); 'ne yapmalı' bütün aylar | ilk üç ay + "ve N ay daha (tam liste Devir Raporu'nun ayrıntısında)"; 'ne yapmalı' ilk ve son ay + sayı; Devir Raporu'nda "Ayrıntı:" satırı |
| devirsiz dosya | — | yevmiye / mizan / ekstre / Mutabakat bayt bayt aynı (§9) |
