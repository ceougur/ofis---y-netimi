# go-sunucu — RAPOR TASLAĞI (2.5.5; Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride soru — SUNUCU)

ANA YANIT HAZIR: 3288369f1 (04:57 UTC) — SIRA adımları 1–6 bitti. Adım 7 (devir bilgi satırı) `para-1` birleşmediği için BAŞLAMADI.

SÜREN KOŞU: dar2 (20 komşu dosyası, UTC).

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

## 3. Yeni kodda yeşil
| Koşu | TZ | Sonuç |
|---|---|---|
| yeni2-utc: 5 yeni dosya | UTC | çıkış 0, 41/41 |
| yeni3-ist: 5 yeni dosya + odeme-hatirlatma-254, supheli-degersiz-m2t5-251, tyk-fark-v249-250 | Europe/Istanbul | çıkış 0, 65/65 |
| dar1: 31 komşu dosyası | Europe/Istanbul | çıkış 1, 472/475; 3 kırmızı bilerek değişen beklenti, güncellendi, yeni3-ist'te yeşil |

İlk koşular kırmızıydı, nedenleri testin kendisiydi: yeni1 37/40 (null prototip karşılaştırması 2, boş aday listesi 1), yeni2-ist 40/41 (mobil testte istek kimliği yoktu). Ürün kodu bu düzeltmelerde değişmedi.

## 4. Mutantlar (ayrı kopya; 38 test; 7/7 yakalandı)
| Mutant | Kırılan test |
|---|---|
| M1 açık borç ölçümünde gün süzgeci yok | 3 |
| M2 düzeltmede A sabit kalmaz, yeniden ölçülür | 6 ve 9, 13, 16, dokunmadan kaydet |
| M3 çift borç sırasından çıkarılmaz | 4, 5, 20 |
| M4 karşılık hep 770.90 | 1, 2, mobil |
| M5 şüpheli süzgecinde 'expense' yok | 19 |
| M6 Alacak Yaşlandırma çifti tanımaz | 20 |
| M7 toplu yazmada var olan karşılık eklenmez | 12 |

## 5. Bilerek değişen beklentiler
- Kilit izi sürümü "2.5.2" → "2.5.5": c7b-goc52-kilit-izi-250, c7b-kilit-izi-250.
- Avans adı (S-PG-6): tyk-tur2b2-250, e2e/senaryo-tyk-tur2a-250 (E11; KOŞULMADI), tyk-fark-v249 beklenen-farklar.json'da T8 / U08 / U09'un 6 satırı (yalnız ad; tutar, gün, durum aynı).
- Gider Raporu sütunu: banka-210-rapor-bulgu.
- İş emrinin §6 listesinde YOKTU: supheli-degersiz-m2t5-251 (yeni Alacak Yaz artık önce sorulur, S-MMI-7) ve odeme-hatirlatma-254 (okunamayan gecikmiş sınaması artık `reminder*` alanlarını da siler).
- Müşteri, stok iadesi ve Borç Yaz bekleyen testler değişmedi.

## 6. Komşu listesi (ana oturum için; `git grep -lE <desen> -- 'test/*.test.mjs'`, test / e2e sayısı)
defter 212 / 45 · kilit izi 18 / 0 · doubtful 77 / 9 · Vade Takip, takvim, Nakit Akış 79 / 22 · Alacak Yaşlandırma 42 / 3 · Gider Raporu 4 / 0 · whatsapp 124 / 17 · mobil yazma 21 / 5 · kapı 81 / 12 · Silinenler 87 / 3. Bütün mutabakat, güvenilirlik ve geri yükleme testleri de komşudur.

## 7. Alan dışı
- test/banka-210-rapor-bulgu.test.mjs: Gider Raporu sütunu kaydı. test/tyk-tur2b2-250.test.mjs ve test/e2e/senaryo-tyk-tur2a-250.mjs (E11): tedarikçi çeki avansının yeni adı. Üçü de §6'daki "beklentisi değişir" sınıfı.
