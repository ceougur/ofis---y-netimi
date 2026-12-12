ANA YANIT HAZIR: fadae1282 (04:47 UTC) — çekirdek düzeltme + yeni test; eski kod kırmızısı ve mutantlar docs/kanit/2026-12-12/p4b-* (Kanıt commit'i)

# P4b raporu (2.5.3) — Devirli Açık Faturalar, Cari Listesi, Stok

SÜREN KOŞU: yok (değişen alanın mevcut testleri ve kaynak tarayıcılar sırada; yük düşünce)

## Madde tablosu (taslak)

| Madde | Durum |
|---|---|
| B 214 — Fatura Tutarı özgün tutar | YAPILDI (arşivden, yıl başına bir okuma) |
| B 208 — devir açılışı Dönem Başı sütununda | YAPILDI (Stok Hareket Özeti + Stok Değerleme ayrıntısı) |
| B 209 — yalnız iptalli cari silinmez | YAPILDI (arşiv salt okunur); test iletisi 'göç 63' → 'göç 67' |
| B 215 (D-1) — aynı anahtarlı iki iade | KODLANMADI — BAŞ MİMAR KARARI GEREKİYOR |
| B 227 (UX-6) — Cari Listesi Borç / Alacak | KODLANMADI — KULLANICIYA SORULMALI |
