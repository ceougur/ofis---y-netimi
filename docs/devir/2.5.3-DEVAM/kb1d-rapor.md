# Cari kâhini bakımı 44 (kb1d) — rapor TASLAĞI

ANA YANIT HAZIR: (öz test bitince yazılır)

SÜREN KOŞU: kb1d-oz-test-utc ve kb1d-oz-test-ist (başlangıç 16:06 UTC; ham çıktı /root/destek-ortam/kb1d/kanit/2026-12-12/kb1d-oz-test-*.log → docs/kanit/2026-12-12/)

## Sonuç (kısa)
- Girdinin iki kararı (KS43-1 = A, KS43-2 = A) tek okumayla kodlandı; KARARLAR §56 koddan önce ayrı commit'te (68e0e1ad6).
- 1.1: sınıftaki avanslı aşan tahsilatın kartında 'Tahsil Edilen' = karttan alınan paranın tamamı (700); S144 SUS'u bu sınıfta kalktı.
- 1.2: kayıt yazıldığı anda bir kez bölünür; sınıf bitince bölünme değişmez; KS43-2 tanımsızlığı kalktı.
- Yeni ayırt edici senaryo k44-01 (iade İPTALİ + başka açık borç): A → Kalan 300, gecikmiş 50; B (495) → Kalan 200, gecikmiş 150.
- Yeni kalan alt hâl: sınıfı bitmiş, yeniden açık kartın 'Tahsil Edilen'i → SUS + KULLANICIYA SORULMALI KS44-1 (uç).
- Eski kâhin kırmızısı 4/4 (iki TZ), yeni mutantlar 494–495 2/2 (iki TZ).

## Commit listesi (şimdiye kadar)
- 68e0e1ad6 KARARLAR §56 (koddan önce)
- 4f073362e model + senaryolar + araçlar
- 5b997d59f Kanıt: eski kâhin kırmızısı + yeni mutantlar
