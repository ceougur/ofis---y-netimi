# son-o1 — rapor taslağı (O-1; S-DKSON-1 = A)

SÜREN KOŞU: yok (bölüm bölüm doldurulur).

## Yapılanlar (sırayla)
- İş 0: tasarım notu + tabanda yeniden üretim (docs/devir/2.5.2-DEVAM/son-o1-tasarim.md; docs/kanit/2026-12-11/son-o1-is0/).
- İş 1 + 2 (tek commit, aynı dosya): server/lib/devir/preflight.mjs — kdvMahsupSonrasiAylar azalış kolu + kdvMahsupSonrasiIletisi azalış cümlesi.
- İş 3 (a)–(f2), (i), (j): test/devir-son-o1-kdv-azalis-252.test.mjs — yeni kodda iki TZ 10/10 GEÇTİ; tabanda (t252-b2, ayrı kopya) iki TZ 7 kırmızı / 3 yeşil.
  Tabanda kırmızı nedenleri (iletiden okundu): (a) 'durdurur []'; (b) ind-azalis null; (d)(e)(i) 'durdurmalı'; (f) uyarı listesinde onceki-yil-kdv-mahsup-sonrasi yok; (f2) 'durdurur []'.
  Tabanda yeşil (beklenen — gerileme bekçisi): (c) karşılanmış azalış, (c2) mahsupsuz ay varken, (j) devirden önce Ocak mahsubu.
  Kanıt: docs/kanit/2026-12-11/son-o1-test/ (son-o1-yeni-ana-*, son-o1-taban-ana-*).
