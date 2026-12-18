# P1d raporu (2.5.3; ajan p1d; PARA ÇEKİRDEĞİ) — TASLAK

ANA YANIT HAZIR: 0b5a7c31e (05:00 UTC 18.12.2026) — düzeltme + 5 hücre; taban t253-p1d-taban'da 5/5 kırmızı (beklenen nedenle), P1c tabanında k40 hücreleri (D1, D2) yeşil; yeni kodda yeni 5 + P1c'nin 9 + 2 hücresi UTC 16/16, İstanbul 16/16.

SÜREN KOŞU: p1d-komsu-UTC ve p1d-komsu-Europe-Istanbul (101 dosya: P1c listesi 73 + ek 28), başladı 05:1x UTC, kanıt docs/kanit/2026-12-18/p1d-komsu-*.

## 1. Değişen gözlenebilir davranış (önce → sonra)
Kurgu: cari, 01.12.2026 fatura 900 (3 adet), Mevcut Borç kartı 900 (3 × 300; vade 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12.2026, 10.01.2027 tek adet iade (300).
- Dönem Kilidi kaldırılınca (ya da faturanın gününden geriye — 30.11 — alınınca) kart penceresi / cari kartı: kart 900 → 600 (iki sürümde de); P1c (önce) kartı SONDAN kesiyordu (kalan 01.02 + 01.03) → 15.03'te cari **gecikmiş 600**; şimdi kart iadenin yazıldığı andaki KAYDINDAN (kilit yokken o anda kesilecek taksit — vadesi en önce gelen açık taksit) kesilir → **gecikmiş 300** (P1c tabanı ve kâhin 300).
- Kilit yeniden aynı / ileri güne (31.12) alınınca: P1c'de kart 600'de kalıyordu → şimdi **ilk kilitteki hâline** döner: Toplam 900, Ödenen / Kalan / İade ile Kapanan ve taksit satırları (sıra, vade, tutar) ilk kilitteki gibi (d71 IK: k1 900 / k2 600 / k3 900, Ödenen 300, Kalan 300).
- Kilit 31.12 → 30.11 (kart 600) → kaldır: kart **ikinci kez kesilmez** (600 kalır); → 31.12: 900; → kaldır: yeniden 600 (aynı kayıtla).
- 'Fazlasını Avans Yaz'lı 700'lü kartta (k43-04 kurgusu) kilit kalkar (600) → yeniden 31.12: Toplam 900, Kalan 0, Ödenen 700 — kilitteki görünümün aynısı; bakiye −100, kasa değişmez.
- DEĞİŞMEYEN: kasa, cari bakiyesi, muhasebe fişi; kilit hâlâ faturayı kapsıyorsa (k40-16 / k40-17) hiçbir şey; faturanın kendi kartı (heldCutItems yolu); kayıtsız eski iade (P1c'deki gibi sondan).

## 2. Değişen dosyalar
- server/routes/plans.mjs — shrinkTail: `list` seçeneği (önce kayıttaki taksitler, artan sondan; list yoksa AYNEN).
- server/routes/invoices.mjs — retarget: `keptCoverItems` (kaydın taksit dağılımı, plans.cutTargets); relockCovers: kayıtla kesme, `keptCut`, yeniden kapsamada geri büyütme; keptCovers silinmez.
- test/p1d-kilit-kalkar-kayit-253.test.mjs (yeni, 5 hücre).
