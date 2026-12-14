ANA YANIT HAZIR: 5ab63fd00 (04:05 UTC) — düzeltme c90cc688b + kalıcı test a0199b791 + kanıt 5ab63fd00 (yedek dalı claude/ajan-253-p345c)

# P345c — dar kontrol dk-p345b'nin iki bulgusu (2.5.3) — RAPOR TASLAĞI

SÜREN KOŞU: değişen alanın testleri (175 dosya, 3 parça × UTC / Europe-Istanbul; /root/destek-ortam/p345c/kos-alan.sh; başlangıç 04:05 UTC; kanıt docs/kanit/2026-12-14/p345c-alan-*).

## Değişen gözlenebilir davranış (önce → sonra; yalnız DEVİRLİ dosya, rapor günü 05.01.2027)
- Madde 1 (ORTA-1): kart 3.000 (20.09 / 20.10 / 20.11), 25.09 tahsilat 500, 10.12 şüpheli 2.000.
  - Nakit Akış (gecikmiş): "A 20.11.2026 500 Cari · Tahsil Edilecek Borç" → "A kart 20.11.2026 500 Taksit · 3. taksit (kalan)" (devirsizle aynı).
  - Vade Takip / takvim: "20.11.2026 500 Tahsil Edilecek Borç" → "20.11.2026 500 3. taksit" (devirsizle aynı).
  - Tutar, gün, bakiye 2.500, Gecikmiş 500, Alacak Yaşlandırma, Mizan DEĞİŞMEDİ.
- Madde 2 (ÖNCE-1, S-DKP345B-1 = A): kart 2.000 (20.11.2026 / 20.01.2027), 1. taksit şüpheli 1.000; 04.01.2027 karta 400 taksit tahsilatı.
  - Alacak Yaşlandırma: VG 600 · 31–60 1.000 → VG 1.000 · 31–60 600 (Toplam 1.600 aynı; Şüpheli 600 aynı).
  - Cari kartı Gecikmiş: 400 → 0 (bakiye 1.600 aynı).
  - Nakit Akış: "C 20.11.2026 400 Tahsil Edilecek Borç" KALKTI; "C kart 20.01.2027 600 2. taksit (kalan)" → "C kart 20.01.2027 1.000 2. taksit".
  - Takvim: "20.11.2026 400 Tahsil Edilecek Borç" KALKTI.
  - Alacak Yaşlandırma özeti (dk betiği, bütün cariler): Vadesi Gelmemiş 2.600 → 3.000, 31–60 5.000 → 4.600, Toplam Gecikmiş 10.100 → 9.700 (= devirsiz).
  - Taksit Kartları (C satırı): Ödenen 1.400 → 1.000, Kalan 600 → 1.000, Sıradaki Vade "20.01.2027 · 600" → "20.01.2027 · 1.000" (400 kartın şüpheli parçasına yazıldı; devirsiz: Ödenen 400, Kalan 1.600 — Taksit Kartları devirli ≠ devirsiz önceden de böyleydi, aşağıda).
  - Mizan 120 / 128 / 129 DEĞİŞMEDİ (taksit tahsilatı defterde bağsız ayrılır — en eski açık şüpheli kayıttan; kuyruğun kapattığı kalemden bağımsız).
- DEVİRSİZ dosya: değişmedi (dk betiğinin bütün devirsiz satırları ve iç borç sırası önce = sonra; kalıcı testin devirsiz kâhin adımı eski ve yeni kodda yeşil).
