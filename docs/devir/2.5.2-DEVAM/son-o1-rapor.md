# son-o1 — rapor taslağı (O-1; S-DKSON-1 = A)

SÜREN KOŞU: İş 4 etkilenen testler (45 dosya, 3 parça × 2 TZ; /root/destek-ortam/son-o1/is4-kos.sh) — kesilirse yalnız yarım parça yeniden koşulur.

## Yapılanlar (sırayla)
- İş 0: tasarım notu + tabanda yeniden üretim (docs/devir/2.5.2-DEVAM/son-o1-tasarim.md; docs/kanit/2026-12-11/son-o1-is0/).
- İş 1 + 2 (tek commit, aynı dosya): server/lib/devir/preflight.mjs — kdvMahsupSonrasiAylar azalış kolu + kdvMahsupSonrasiIletisi azalış cümlesi.
- İş 3 (a)–(f2), (i), (j): test/devir-son-o1-kdv-azalis-252.test.mjs — yeni kodda iki TZ 10/10 GEÇTİ; tabanda (t252-b2, ayrı kopya) iki TZ 7 kırmızı / 3 yeşil.
  Tabanda kırmızı nedenleri (iletiden okundu): (a) 'durdurur []'; (b) ind-azalis null; (d)(e)(i) 'durdurmalı'; (f) uyarı listesinde onceki-yil-kdv-mahsup-sonrasi yok; (f2) 'durdurur []'.
  Tabanda yeşil (beklenen — gerileme bekçisi): (c) karşılanmış azalış, (c2) mahsupsuz ay varken, (j) devirden önce Ocak mahsubu.
  Kanıt: docs/kanit/2026-12-11/son-o1-test/ (son-o1-yeni-ana-*, son-o1-taban-ana-*).
- İş 3 (g) 2.5.1 verisi: test/fixtures/son-o1-v251/ (uret.mjs.txt — v2.5.1 worktree'de koşuldu; 2.5.1'de mahsuplar Kasım 200 / Aralık 40, Aralık alışı mahsuptan sonra silindi; 2.5.1 açık alışı satırıyla kaldırır). 2.5.2 açınca ön izleme durur '60,00 TL azaldı'; adımlar → Aralık 100, devir; 191 0, Ocak 40, 360 −340.
- İş 3 (h) Devri Yenile: temiz veriyle devir + yeniden başlatma; Yenile oturumunda Aralık alışı iptal; Bitir'in nedenlerinde kdv-mahsup-sonrasi-degisti + '60,00 TL azaldı' (oturum açık / kapalı ve son adım iddia edilmez — son-mm1 alanı).
- Tam dosya (12 test): yeni kod iki TZ 12/12 GEÇTİ (son-o1-yeni-tum-*); taban iki TZ 9 kırmızı / 3 yeşil (son-o1-taban-tum-*). (g) tabanda 'durdurur []'; (h) tabanda Bitir 'done' (azalış yeni yıla geçti).
