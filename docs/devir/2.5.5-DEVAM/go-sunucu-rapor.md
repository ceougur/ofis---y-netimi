# go-sunucu — RAPOR TASLAĞI (2.5.5; Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride soru — SUNUCU)

SÜREN KOŞU (04:25 UTC, sırada): yeni2-ist, yeni2-utc (5 yeni test dosyası), dar1 (31 dosya), mutantlar (7). Sonuçları gelince aşağıya yazılır.

## 1. Değişen davranışlar (önce → sonra)
- Ödeme (Tedarikçi / Diğer): `expense` kutusuyla 12.000 TL ödeme, o günün sonunda 3.000 TL açık borç varken → önce 9.000 TL carinin bize borcu görünürdü; şimdi 3.000 borca, 9.000 gidere (Kira 770) yazılır, cari bakiyesi 0. Karşılık ayrı satır: "Gider Karşılığı · Kira".
- Düzelt: borca giden kısım sabit; 12.000 → 10.000 olunca karşılık 7.000, → 2.000 olunca karşılık silinir. Cari değişince yeni caride yeniden ölçülür. Sil / geri al çifti birlikte taşır (Silinenler'de tek öğe).
- Vade Takip, Nakit Akış, takvim, zil: Tedarikçi / Diğer carisine verilen karşılıksız ödemenin adı "Tahsil Edilecek Borç" → "Verilen Avans (Karşılığı Girilmedi)"; tutar, gün, durum aynı. `direction=avans` süzgeci (ekran, PDF, Excel).
- Karşılığını Yaz: aday listesi ve tek işlemde toplu yazma (1–500 ödeme).
- Alacak Yaz (Müşteri): neden İndirim → 611; boş → 770.90 (bugünkü).
- Değersiz Alacak'lı caride cariyi alacaklı yapan yeni Alacak Yaz: önce sessizce kaydedilirdi, şimdi 409 `credit-over-write-off` ile sorulur; `writeOffOk` ile kaydedilir.
- Gider Raporu: "Gider Ödemesi" sütunu (Belge'den sonra), "Maaş ve Personel" türü.
- Ödeme Hatırlatma ve toplu Cari Ekstresi iletisinin "Vadesi geçen" satırı: karşılığı girilmemiş ödeme sayılmaz. Cari kartının Gecikmiş Borç'u aynı.
- Mobil ödeme: `expense`, `expenseCode` kabul edilir; `expenseDefault` kapalı.
- Kilit izi tanımı 2.5.5: gider türü ve borca giden kısım kilitli dönemde izlenir.

## 2. Eski kodda kırmızı (t255-zemin, Europe/Istanbul)
`kirmizi-eski`: çıkış 1, 55 testin 40'ı başarısız; 40'ı da bu paketin 5 dosyasında. Nedenler okundu: 400 / 409 beklenirken 200, 404 `open-payable`, bakiye 11.000 ≠ 2.000, 5.000 ≠ −4.000, karşılık satırı yok. Geçen 15 test başka paketlerin göç 69 / Devri Yenile dosyaları.
İki test (8, 10) ve "işareti kaldırma" eski kodda TypeError ile kırmızı: karşılık satırı hiç olmadığından `[0].id` okunamıyor.

## 3. Alan dışı
- test/banka-210-rapor-bulgu.test.mjs: Gider Raporu sütunu kaydı. test/tyk-tur2b2-250.test.mjs ve test/e2e/senaryo-tyk-tur2a-250.mjs (E11): tedarikçi çeki avansının yeni adı. Üçü de §6'daki "beklentisi değişir" sınıfı.
