# DAR KONTROL P2c — RAPOR (TASLAK; t253-p2b..t253-p2c, 81a708429)

SÜREN KOŞU: yok (taslak bölüm bölüm yazılıyor).

## Bulgular (ilk yazım)

### Y-1c (YÜKSEK, GERİLEME — P2c ile geldi) — 2.5.3'ün KENDİ devrinde önceki yılın mahsupsuz aylarının sırası açılış artığı doğuruyor: devirli ≠ devirsiz
- Madde: NE ARA (c), (b); BAŞ MİMAR YORUMU (P2c-a). Dosya: `server/lib/vat-carry.mjs` `vatOpeningResidue` (P2c'nin eşleştirme döngüsü: artı hücre yalnız ÖNCEKİ eksiyi karşılar; karşılanmamış önceki yıl artısı atılır, önceki yıl eksisi `waiting`de kalır → artık).
- Betik `docs/kanit/2026-12-13/dk-p2c/uret-c.mjs` KIP=C1, çıktı `uret-c-cikti-istanbul.txt`: 2.5.3 kodu (yeni = t253-p2c, eski = t253-p2b) API'den; güncellenmiş 2.4.x dosyası (kural geçiş günü 31.12.2025 — alıştan iade eski yönde A 191), 05.11.2025 alış 100 (+20), 05.12.2025 iadesi (191 −20), 2025'te mahsup yok; Kasım / Aralık 2026 mahsuplu; 2.5.3'ün kendi devri (K 31.12.2026). Açılış: 191 @ 2025-11 +20, @ 2025-12 −20 (iki kodda aynı).
  - YENİ: Ocak 2027 ön izleme İ −20 (taşınan −20), ödenecek 60; KDV Özeti 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2025) 20,00 TL', Ödenecek 60,00; mahsup fişi 60; mizan 191 +20 / 360 −360.
  - ESKİ (t253-p2b): ön izleme İ 0, ödenecek 40; fiş 40; mizan 191 0 / 360 −340.
  - DEVİRSİZ EŞ (aynı veri, devir yok, yeni kod): Ocak fişi 40; mizan 191 0 / 360 −340.
- Kök neden: P2c ölçüsü önceki yıllarda yalnız "eksi önce, artı sonra" sırasını (S4 çifti) tanıyor; mahsupsuz ayların hücreleri her işarette olabilir — artı (alış) önce, eksi (eski yönlü alıştan iade) sonra gelince artı atılıyor, eksi artık sayılıyor. P2b'de bütün hücreler netleştiği için C1'de artık 0 idi. 2.5.3 devrinde açılışta artık doğmaması gerekirken (görev metni (c)) doğuyor.
- Etki: yeni yılın ilk mahsubu önceki yılın mahsupsuz iadesini (S-D4A8-2 = B'ye göre yeni yılda mahsup edilmeyen bilinen fark) sessizce düşüyor → mahsup fişi / KDV beyanı 20 TL fazla ödenecek, 360 20 TL fazla, 191 +20 açık kalıyor; uyarı yok (fiş 'Etkin').
