# DAR KONTROL P345c — RAPOR (TASLAK; bölüm bölüm yazılıyor)

SÜREN KOŞU: yok (senaryo-1 bitti; sıradaki: kilit / kayıt bağı, 2.5.2 dosyası, devir ön denetimi).

Fark: `git diff t253-p345b..t253-p345c -- . ':!docs' ':!test/bagimsiz'` (server/lib/obligation-queue.mjs + test/devir-p4a-yaslandirma-253.test.mjs). Kod t253-p345c = d9d8a93c7; eski t253-p345b = e2689048a (ayrı worktree /root/destek-ortam/dk-p345c/eski).

## BULGU YÜKSEK-1 (GERİLEME) — konu 2, madde (a)/(c): karta gelen taksit tahsilatı BAŞKA kalemin (faturanın) şüpheli parçasını kapatıyor

- Dosya:satır: server/lib/obligation-queue.mjs:257-282 (withDevir (2b) — kalem parçası karta YALNIZ VADEYLE eşleniyor; parçanın hangi kalemin — taksit mi fatura mı — payı olduğu okunmuyor) + :1129-1135 (bağsız tahsilat bütün devirParts'a).
- Veri (cari R9; betik docs/kanit/2026-12-17/dk-p345c/senaryo-1.mjs, çıktılar s1-{yeni,eski}-{utc,ist}.json): kart 2.000 (Kayıt 01.09.2026; 20.11.2026 / 20.01.2027, 1.000'er); satış faturası 1.000 (01.10, vade 20.11); K'den önce bağsız tahsilat 1.000 (01.12 — kartın 1. taksitini kapatır); şüpheli 1.000 (10.12 — faturada). Devir parçası: `:1k` 1.000, vade 20.11 (faturanın payı). K'den sonra karta taksit tahsilatı 400 (03.01.2027). Rapor günü 05.01.2027.
- Sonuç (iki TZ aynı):
  - Devirsiz (yeni = eski): Alacak Yaşlandırma VG 600 · 31–60 1.000 · Şüpheli 600 · Toplam 1.600; cari kartı Gecikmiş 400; Nakit Akış "fatura 2026-11-20 400 (kalan)" + "kart 2027-01-20 600 2. taksit (kalan)".
  - Devirli ESKİ (t253-p345b): devirsizle AYNI dilimler ve Gecikmiş 400 (yalnız kalemin kaynağı 'Tahsil Edilecek Borç' — önceden var olan 2-c sınıfı).
  - Devirli YENİ (t253-p345c): VG 1.000 · 31–60 600 · Şüpheli 600; cari kartı Gecikmiş 0; Nakit Akış yalnız "kart 2027-01-20 1.000 2. taksit"; takvimde gecikmiş 400 YOK. Bakiye 1.600 ve Mizan aynı.
- Kök neden: (2b) kartın K'de TUTULMAYAN taksit payını (burada K'de BAĞSIZ parayla kapanmış 1. taksit, 20.11) aynı vadeli herhangi bir `…:<n>k` parçasıyla eşliyor; parça kartın değil faturanın şüpheli payı. Yeni yılda karta gelen 400 bu parçayı (faturanın 128 payını) kapatıyor; devirsizde 400 kartın 2. taksitini kapatır. Önceki turun kodu tahsilatı hiç parçaya yazmadığı için bu veride devirli = devirsizdi → GERİLEME bu farkla geldi.
- Kullanıcıya etkisi: cari kartında Gecikmiş 0 (doğrusu 400), Alacak Yaşlandırma dilimleri yer değiştiriyor, gecikmiş 400 takvimden / Nakit Akış'tan / hatırlatmadan düşüyor. Toplam, bakiye, defter değişmiyor.
- En küçük düzeltme önerisi: parça ↔ kart eşlemesi vadeyle değil kalemin kimliğiyle (devir parçasının hangi taksitin payı olduğu devirde yazılı — parça kalemin kendi kimliğini / kart + taksit kimliğini taşısın ya da plan satırından okunsun); fatura payı parçası karta hiç eşlenmesin. Para çekirdeği → komşulara mutabakat / güvenilirlik (ders 60). Kural sorusu DEĞİL (karar metni 'devirli = devirsiz').
