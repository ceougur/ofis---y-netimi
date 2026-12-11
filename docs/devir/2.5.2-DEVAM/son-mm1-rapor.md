# son-mm1 — rapor (TASLAK)

SÜREN KOŞU: İŞ 5 komşu listeleri (Yenile 26 dosya, ileti 27 dosya) son kodda iki TZ — arka planda; sonra güncellenen dört testin eski kod kırmızısı, e2e d5t2/d5t3, İŞ 6 mutasyon. İŞ 1–4 + İŞ 5 (1) commit'li.

- İŞ 0: taban yeniden üretimi + ölçümü iki TZ — `docs/devir/2.5.2-DEVAM/son-mm1-tasarim.md`, kanıt `docs/kanit/2026-12-11/son-mm1-taban-*`.
- İŞ 1 KOD, İŞ 2 İLETİ, İŞ 3 EKRAN commit'li (ekran görüntüleri docs/kanit/2026-12-11/son-mm1-ekran/).
- İŞ 4: yeni testler yeni kodda iki TZ 16/16 GEÇTİ; eski kodda (t252-b2) iki TZ 3/16 geçti 13 başarısız (beklenen nedenlerle); e2e yeni kodda iki TZ 25/25.
- İŞ 4 e2e eski kodda iki TZ: çıkış 1, 'durdu' kartı yok (waitForSelector 180 sn) — ekran görüntüsü son-mm1-ekran/eski-*-hata.png (eski 'stopped' kartı, başlık 2 / metin 1 neden).
- İŞ 5 (1): ilk koşu (UTC) 11 kırmızı = beklenen davranış değişikliği (d4c2-yenile 5, d4c4-cakisma 1, d4c4-neden 3, ktapos2 1 + d4c2-yenile'nin açık kalan oturumu yüzünden asılı kalma); dört test + d5t2-yenile e2e güncellendi; dört test UTC 59/59.
