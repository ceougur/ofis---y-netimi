# Ana ekran için örnek tasarımlar (26.12.2026)

Yalnız ÖRNEK; programda kodu yok. İstek, ölçümler ve öneri: docs/devir/2.5.6-IS-LISTESI.md, F2. Tasarım SEÇİLDİ (B · Renkli Kutularla, 26.12.2026); 2.5.6'nın P6 paketi (`../2.5.6-IS-LISTESI.md` F2), kodu yok. Geçiş planı: `GECIS-PLANI.md`.
Bütün isimler, telefonlar ve tutarlar uydurmadır.

- KULLANICININ İSTEDİĞİ HÂL: `e-b-renkli-kutularla.webp` (1920×1080), `e-b-renkli-kutularla-1536.webp` (dizüstü) ve `e-b-renkli-kutularla-1366.webp` (küçük ekran); kaynağı `e.mjs`.
- AYNI TASARIMDA KULLANICI MENÜSÜ AÇIK (kullanıcı görmek istedi, 26.12.2026): `g-kullanici-menusu.webp`; kaynağı `g.mjs`.
- AYNI TASARIMIN İLK AÇILIŞI (Excel yok, hiç kayıt yok, Başlarken adımları açık): `f-ilk-acilis.webp` ve `f-ilk-acilis-1366.webp`; kaynağı `f.mjs`.
- Öbür resimler (.webp): `bugun` (yayındaki 2.5.5), `bugun-kart-ozeti` (bugünkü kart, resim / not / telefon eklenmiş), `a-renkli-kutular`, `b-grafikli`, `c1-ana-sayfa`, `c1k-ana-sayfa-kart-acik`, `c2-calisma-tablosu`, `c3-ilk-acilis`, `d-genis-tablo`, `karsilastirma` (ilk hâllerin yan yana resmi).
- `ortak.mjs` ortak parçalar (simge, renk, tablo, kayıt kartı, grafik); `a`, `b`, `c1`, `c1k`, `c2`, `c3`, `d`, `e`, `f` birer ekran; `foto.mjs` karttaki örnek resimler (çizim); `veri.json` uydurma veri.
- `uret.mjs` resimleri üretir ve ilk satırın yerini, görünen satırı, kesik yazıyı ölçer: `node uret.mjs a,b 1920x1080 2`. Yazı tiplerini ve tarayıcı paketini programın bir kopyasından okur: baştaki `R` yolu o kopyaya çevrilir.
- `sinir.mjs` seçilen tasarımı 14 ekran boyunda ölçer (önce `uret.mjs e,f` koşar); logonun sekmeden ayrıldığını ve 14. kalemi (Haciz Uyarıları) de denetler. `envanter.mjs.txt` ve `envanter2.mjs.txt` bugünkü ana ekranın bütün düğmelerini sayar (programı açar; `kur.mjs.txt` gibi adı `.mjs` yapılıp koşulur).
- `pafta.mjs` karşılaştırma resmi; `tuval.mjs` tasarım sayfaları; `kur.mjs.txt` bugünkü ekranın veri ve görüntüsü (programı açar; koşacaksanız adını `.mjs` yapın, `HUKUK_LICENSE_URL=http://127.0.0.1:9` ile).
