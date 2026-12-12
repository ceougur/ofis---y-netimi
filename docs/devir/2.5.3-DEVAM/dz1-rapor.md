# DZ1 — 2.5.3 Dalga 0 TEK DÜZELTME TURU (P3a alanı) — RAPOR (TASLAK)

ANA YANIT HAZIR: bb61ce118 (06:09 UTC) — kod: 60392b2b9 (M1–M4 düzeltme + testler), bb61ce118 (testte M2 iddiası ayrı); eski kod kırmızısı ve yeni kod yeşili (iki TZ) docs/kanit/2026-12-12/dz1-*.

SÜREN KOŞU: ikinci parti (kos-2.sh — saklı rapor betiği SONRA, Geri Al betiği ÖNCE / SONRA iki TZ, eşdeğerlik, birim + e2e yeni / eski iki TZ); başlangıç yük 4'ün altına inince; kanıt docs/kanit/2026-12-12/dz1-*2-* ve dz1-ham-*.

## İlk parti sonuçları (kanit.mjs kos; ham çıktı docs/kanit/2026-12-12/)
- dz1-eski-birim-UTC / -Europe-Istanbul (t253-d3b + yalnız yeni test dosyası ve fikstür): 0/5 geçti, 5 başarısız — nedenler: saklı raporda 'Stok · stock-…' (M4), readableStoredReport yok (M2), yeni raporda kodsuz ürün 'Stok · stock-…' (M4), ön bilgide 'alan' undefined (M3), D5.geriAlYedekMetni yok (M3).
- dz1-e2e-yeni-UTC / -Europe-Istanbul: 29/29 GEÇTİ.
- dz1-e2e-eski-UTC / -Europe-Istanbul (DEPO=t253-d3b, aynı gecikme): 27/29 — kırmızı NEDENLERİ: "'Denetim Tamam' görünürken eski 'Devir Denetimi Tutmadı' nedeni hiç görünmez (Denetim Tamam çizimi 2, eski nedenle birlikte 1 …)" (M1) ve "Geri Al: yedeği alan kişi görünür (“… — Devir Öncesi Yedek (2026)” = “… · ?”)" (M3).
- dz1-sakli-rapor-once-UTC (girdi §4 betiği; eski kök 2.5.2 = t253-taban, yeni kök t253-d3b): saklı raporda 32 iç tablo adı, PDF'te 'account_entries' var (çıkış 0) — ana oturumun yeniden üretimiyle aynı.
- Not: ilk parti başlarken yük 7,2 / 4 çekirdekti (kural: tek seferlik bekle — beklenmeden başlatıldı; e2e kırmızısı gecikmeyle ZORLA üretildiğinden sonuç yükten bağımsız; ikinci parti yük inince).
