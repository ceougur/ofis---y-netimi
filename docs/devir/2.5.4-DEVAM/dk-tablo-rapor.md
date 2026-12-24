GERİLEME / KARARA AYKIRI bulgu VAR (1 YÜKSEK, 1 ORTA)

# 2.5.4 `tablo` dar kontrol raporu
Program t254-dalga1 (112c03d62), eski kod `/root/destek-ortam/ana-yk/son3`. Betikler ve ham çıktı `/root/destek-ortam/dk-tablo/`.

## Bulgular

### B1 — YÜKSEK — boşluktan sonraki "00" ülke kodu sanılıyor; WhatsApp uydurma numaraya açılıyor
Karar K6, AYNEN: "`+` ya da `00` ile başlayan ve 90 olmayan numara ülke koduyla, olduğu gibi açılır; Türk numaralarının bütün yazılışları bugünkü sonuçla birebir."

Yeniden üretim (gerçek sayfa, `ekran/ekran.mjs`, çıktı `ekran/log.txt`): tablo yüklenir, kayıt seçilir, karttaki WhatsApp düğmesine basılır; `window.open` adresi okunur.

| Hücre | 2.5.3 | 2.5.4 |
|---|---|---|
| TELEFON `0212 555 00 12 - 0532 111 22 33` | wa.me/905321112233 | wa.me/1205321112233 |
| Aynı yazı cari kartının telefonunda (karttaki WhatsApp bağı) | 905321112233 | 1205321112233 |
| IBAN `TR12 0020 5000 0012 3456 7800 01`, TELEFON `0532 444 55 66` | wa.me/905324445566 | wa.me/20500000123456 |
| Tesisat no `0012345678`, TELEFON `0532 777 88 99` | wa.me/905327778899 | wa.me/12345678 |

- Telefon penceresi de `+20500000123456` için "Ara" ve "WhatsApp" düğmesi çıkarıyor (`ekran/yeni-telefon.png`). Resim penceresi aynı okuyucuyu kullandığından aynı sonucu veriyor (sayfada değil, işlevde ölçüldü). `hof-plans.js:469` ve `hof-invoices.js:2767` de aynı işlevi çağırıyor (ekrandan denenmedi).
- `444 00 12 - 0532 …` ve `0212 555 00 12-0532 …` de böyle. Sunucu kuralı (`waNumber`) ilk iki satırdaki hatayı yapmıyor.
- Yer: `client/assets/hof-workspace.js:45` (`foreignPhone` önek araması) ve `:58` (bölme koşulu). Öneki arayan düzenli ifade "00"dan önce yalnız bitişik rakamı ve `, . :` ardını dışlıyor. Numara sekiz haneye varmadan gelen tire ya da tam numara da bölmüyor.
- Ölçü: 64.000 yazı, tohum 25401. Doğru cevabı yazıyı kuran Python betiği biliyor. IBAN ve sıfırlı kod dahil, yabancı numara içermeyen 27.920 tek satırlık yazının 4.673'ünde kart eskiden farklı.
- En küçük düzeltme: "00"dan önce aynı satırda rakam + boşluk / tire / nokta / parantez varsa önek sayılmasın (`text.slice(from, …)` üzerinde, `notCountryCode` gibi); boşluklu tire ayrı tutulsun. Kopyada denendi: sıfırlı kodlar dışındaki 50.061 yazıda yanlış sayısı 3.476'dan 614'e, yalnız Türk numarası / IBAN / gürültü yazılarında eskiden fark 2.154'ten 2'ye iniyor. Bedeli: 162 yazıda bugün bulunan yurt dışı numara bulunmuyor.
- Bu düzeltme son satırı (bitişik `0012345678`) KAPATMAZ: yazılı kurala uyuyor, kural eksik (bkz. KULLANICIYA SORULMALI).

### B2 — ORTA — Excel'de kişi adları "KAYIT ADI" sütunundaysa cari formuna dosya numarası geliyor
Karar K5 (c), AYNEN: "Excel'de birebir 'Kayıt Adı' başlığı ad sayılır, başka yazımlar bugünkü gibi sıradan sütundur".

- Üretim: DOSYA NO, KAYIT ADI (Ahmet Yılmaz…), TELEFON, TUTAR tablosu; hiçbir ad yazılmadan kayıt seçilir, Tahsilat → Yeni Cari.
- Ad Soyad / Unvan: eski `Ahmet Yılmaz`, yeni `2026/1` (`ekran/yeni-cari.png`). Üç kayıtta üçü de. Fark edilmeden kaydedilirse cari yanlış adla açılır.
- Tek sekmeli dosyada çözümlemenin kişi sütunu KAYIT ADI, iki sekmelide öbür sekmenin MÜVEKKİL'i; ikisinde de forma dosya no geldi.
- Yer: `client/assets/hof-plans.js:157` ve `:160` (harf büyüklüğüne bakmadan eler); `client/assets/hof-insight.js:263` (`person !== columns.name`).
- En küçük düzeltme: yalnız birebir 'Kayıt Adı' elensin. Hücre 22 ile çakışma: kutu KAYIT ADI sütununa yazdıysa ad cariye dolar; iki seçenek de denenmedi; hangisinin geçerli olduğu baş mimar kararıdır.

## Baş mimar yorumları
1. Sırayı yalnız sütun ekleme yetkisi olan değiştirir — UYGUN: personel doğrudan istekte 403 (liste ve `null`), ikinci yönetici 409.
2. En çok iki boşluk ya da '(' — UYGUN; B1 bundan bağımsız.
3. Boşluklu tire yeni numara başlatır — EKSİK: yalnız sekiz haneden sonra bölüyor (B1).
4. '⚠ İşaretlenen hatalar'da sütun çubuğu yok — kodda öyle (`hof-colops.js` `allowed`); ekranda denenmedi.
5. Kişi yalnız kaynak satırlardan (K8) — UYGUN: 64 / 64 tabloda yeni kişi = eski motorun yalnız kaynak satırlarla seçtiği. Sonucu: elle kayıtlı eski kurulumda güncelleme kişiyi değiştirebilir (tam dolu kayıtlı 22 tablonun 2'sinde).
6. Numara istisnaları — EKSİK: "rakam ve boşluktan sonra gelen 00" istisnası yok (B1). Öbür tek numaralı yazılışlar doğru: tek numara / sabit hat / gürültü içeren 21953 yazıda yanlış: kart 0, resim penceresi 0, elle yazılan kutu 0, sunucu 0.

## Temiz çıkan bölümler
- (a) DEĞİŞMEZLİK: eski programın gerçek koduyla üretilmiş 64 veri klasörü, iki programda aynı kopya; görünüm, çözümleme, zil, Vade Takip, cari, taksit, Silinenler, Excel, bütün raporlar. Elle kaydı olmayan 21 tabloda fark YOK (süre ölçümü ve aynı saniyeli işlem geçmişi satırlarının sırası dışında; küme aynı). Tam dolu kayıtlı 22 tabloda yalnız kişi (2 tablo, K8) ve eklenen boş sütunun doluluk yüzdesi (3 tablo, %10 → %11). Eksik kayıtlı 21 tabloda sıra Excel'inkine döndü, kişi K8'e göre değişti (biri zil ve Vade Takip adına yansıdı).
- (b) Yeniden yükleme (yeni, eksik, geri gelen, yeri değişen sütun), sekme silme / geri gelme / ad değişimi, + Ekle, × Sil ve Silinenler'den dönüş, Veriyi Kaldır, ikinci şirket, 002'de yedek → geri yükle, devir sonrası yıl, arşiv yılı (sıra ve ad duruyor, yazım 403), Sheets'te KAYIT ADI'nın gelip gitmesi. Sütun kümesi değişen dosya no'suz tabloda ad, öbür düzeltmeler gibi kayboluyor; eskide de aynı ve onay isteniyor.
- (c) Eşzamanlı iki sıralama 200 + 409; öbürü sütun ekleyince / yeniden yükleyince 409 ve açık ileti; eksik, yinelenen, fazla liste 409.
- (d) Boşluk → ad yok; 80 olur, 81 → 400; `=…` Excel'de metin; satır sonu boşluk olur; ad silinince alan boş. Ad Notlar raporunda, Tablo Verisi'nde ve Silinenler'de görünüyor; çözümleme birincil sütunları değişmiyor.
- (f) 20.000 satır, 20 sütun (tek geçiş, yük 7): ilk yükleme 1,4 → 1,5 sn; yeniden yükleme 1,2 → 1,0 sn; kart açılışı 64–173 → 51–207 ms; sıralama penceresi 0,1 sn; kaydedip ekrana yansıma 1,4 sn. Fark edilir yavaşlama yok.

## KULLANICIYA SORULMALI
1. "00" ile başlayan bitişik kodlar (tesisat, abone, poliçe no: `0012345678`) yazılı kurala göre telefon sayılıyor ve kartta telefondan önceyse WhatsApp onu açıyor. Öneri: `00`'lı numara yalnız telefon sütunundan okunsun ya da Türk cebi varsa o öne geçsin.
2. KAYIT ADI sütunu olan eski tabloda, kimse ad yazmadan rapor başlığı değişiyor: Notlar'da `2026/11 · Osman Taş` → `Köşe Daire`. Madde 8 ve 12 böyle istiyor, K5 (c) "bugünkü gibi sıradan sütun" diyor. Öneri: bugünkü kod kalsın, sürüm notuna yazılsın.

## SONRAKİ SÜRÜME
- `+5xx …` numarasından sonra tire / boşlukla saat ya da tutar gelirse katılıyor (`+5003946409-28.09.2026` → `50039464092809`); seyrek.
- `+49 (0) 1512 …` parantezli sıfır numarada kalıyor (sunucuda eskiden de öyle; kart eskiden de yanlıştı).
- Doğrudan istekle "kayıt adı" alanı yazılırsa ikinci sütun açılıyor; ekrandan yolu bulunmadı.
- Eklenen boş sütunda doluluk yüzdesi 1 puan oynuyor.

## DOĞRULANMADI
- Yok.

## DENENMEYEN
- Sıralama penceresinin klavyesi ve canlı yenileme (ana oturumun ekran senaryosunda), '⚠ İşaretlenen hatalar' sekmesi, ad ile ekran araması / süzgeç / toplu işlem, HTML içeren adın ekranda çizimi, taksit kartı ve fatura WhatsApp düğmeleri, 001'in yedekten geri yüklenmesi (yeniden açılış ister), Windows.
