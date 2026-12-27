# Büyük yük testi, v2.5.6 kodu (27.12.2026)

- Koşu 1: 52097907989, commit a2e879c18 (`[olcek satir=1000000 kullanici=30 sure=1200]`): üretim iki parça ve tek kullanıcı + devir yeşil; yük işi test aracının hatasıyla başlamadan durdu.
- Koşu 2: 52162455939, commit 6d3227d71 (aynı etiket + `veri=52097907989`): tek kullanıcı + devir ikinci kez, 30 kullanıcı; özet ve hüküm yeşil.
- Komutlar `.github/workflows/olcek.yml`'de (`node tools/kanit.mjs kos …`). Dosyalar iş günlüğünün sonuç satırlarıdır; tam günlük GitHub'da 90 gün durur.
- `uretim-1.txt`, `uretim-2.txt`: programın API'sinden veri üretimi · `tek-kullanici-1.txt`, `-2.txt`: iki ayrı koşu · `yuk-30-kisi-1000000-satir.txt`: 30 kullanıcı · `ozet-tablo.md`: ikinci koşunun tablosu.
- Koşu 3: 52169122053, commit 425193090 (`[olcek satir=100000 kullanici=30 sure=1200]`): karşılaştırma; üretim 11 / 11, tek kullanıcı + devir 19 / 19, 30 kullanıcı 59 / 59. Dosyalar `*-100000*`.
- Koşu 4: 52175763488, commit 7df443da6 (`[olcek satir=100000 kullanici=10 sure=1200 veri=52169122053]`): aynı veriyle 10 kişi, 59 / 59. Dosyalar `*10-kisi*`.
