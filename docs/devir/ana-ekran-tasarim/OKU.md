# Ana ekran için örnek tasarımlar (26.12.2026)

Yalnız ÖRNEK; programda kodu yok. İstek, ölçümler ve öneri: docs/devir/2.5.6-IS-LISTESI.md, F2. Seçim kullanıcıda.
Bütün isimler, telefonlar ve tutarlar uydurmadır.

- Resimler (.webp): `karsilastirma` (hepsi yan yana), `bugun` (yayındaki 2.5.5), `a-renkli-kutular`, `b-grafikli`, `c1-ana-sayfa`, `c2-calisma-tablosu`, `c3-ilk-acilis`, `d-genis-tablo`.
- `ortak.mjs` ortak parçalar (simge, renk, tablo, kayıt kartı, grafik); `a`, `b`, `c1`, `c2`, `c3`, `d` birer ekran; `veri.json` uydurma veri.
- `uret.mjs` resimleri üretir ve ilk satırın yerini, görünen satırı, kesik yazıyı ölçer: `node uret.mjs a,b 1920x1080 2`. Yazı tiplerini ve tarayıcı paketini programın bir kopyasından okur: baştaki `R` yolu o kopyaya çevrilir.
- `pafta.mjs` karşılaştırma resmi; `tuval.mjs` tasarım sayfaları; `kur.mjs.txt` bugünkü ekranın veri ve görüntüsü (programı açar; koşacaksanız adını `.mjs` yapın, `HUKUK_LICENSE_URL=http://127.0.0.1:9` ile).
