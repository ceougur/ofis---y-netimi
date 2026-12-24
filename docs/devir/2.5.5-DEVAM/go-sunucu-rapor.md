# go-sunucu — RAPOR TASLAĞI (2.5.5; Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride soru — SUNUCU)

ANA YANIT HAZIR: 3288369f1 (04:57 UTC) — SIRA adımları 1–6 bitti. Adım 7 (devir bilgi satırı) `para-1` birleşmediği için BAŞLAMADI.

Süren koşu yok.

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
| dar2: 20 komşu dosyası (şüpheli, borç sırası, defter, açılış, devir D3 / D4a) | UTC | çıkış 0, 243/243 |
| e2e senaryo-tyk-tur2a-250 | Europe/Istanbul | çıkış 0, 51/51 |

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
- Avans adı (S-PG-6): tyk-tur2b2-250, e2e/senaryo-tyk-tur2a-250 (E11; koşuldu), tyk-fark-v249 beklenen-farklar.json'da T8 / U08 / U09'un 6 satırı (yalnız ad; tutar, gün, durum aynı).
- Gider Raporu sütunu: banka-210-rapor-bulgu.
- İş emrinin §6 listesinde YOKTU: supheli-degersiz-m2t5-251 (yeni Alacak Yaz artık önce sorulur, S-MMI-7) ve odeme-hatirlatma-254 (okunamayan gecikmiş sınaması artık `reminder*` alanlarını da siler).
- Müşteri, stok iadesi ve Borç Yaz bekleyen testler değişmedi.

## 6. Komşu listesi (ana oturum için; `git grep -lE <desen> -- 'test/*.test.mjs'`, test / e2e sayısı)
defter 212 / 45 · kilit izi 18 / 0 · doubtful 77 / 9 · Vade Takip, takvim, Nakit Akış 79 / 22 · Alacak Yaşlandırma 42 / 3 · Gider Raporu 4 / 0 · whatsapp 124 / 17 · mobil yazma 21 / 5 · kapı 81 / 12 · Silinenler 87 / 3. Bütün mutabakat, güvenilirlik ve geri yükleme testleri de komşudur.

## 7. Alan dışı
- test/banka-210-rapor-bulgu.test.mjs: Gider Raporu sütunu kaydı. test/tyk-tur2b2-250.test.mjs ve test/e2e/senaryo-tyk-tur2a-250.mjs (E11): tedarikçi çeki avansının yeni adı. Üçü de §6'daki "beklentisi değişir" sınıfı.

## 8. Madde tablosu (iş emri §3)
| Madde | Durum | Test (hücre) |
|---|---|---|
| 3.1–3.2 kolonlar, çiftin sıradan çıkması | bitti | 1, 2, 4, 5 |
| 3.3–3.4 ölçüm, Kaydet | bitti | 1–4, 29, girdi, varsayılan, yineleme |
| 3.5 Düzelt | bitti | 6, 7, 9, 11, 14, 15, 16 |
| 3.6 Sil, geri al | bitti | 8, 9, 10, 23 |
| 3.7 adaylar, toplu yazma | bitti | 11, 12, 13, 16b, 17, 18 |
| 3.8 defter, kapı, kilit izi | bitti | 1, 2, 19, 22, 24, 30 |
| 3.9 okuyanlar | bitti | 20, 21, 28 |
| 3.10 hatırlatma, ekstre iletisi | bitti | 27, 27b, 27c, 28 |
| 3.11 Neden, Değersiz sorusu | bitti | 22–26 |
| 3.12 mobil | bitti | mobil ödeme |
| 3.13 devir bilgi satırı | BAŞLAMADI (`para-1` bekleniyor) | 31 yazılmadı |

DERS 59: her hücrenin ayırdığı yanlış yol test başlığında yazılıdır (ör. 2: bölmeyen kod 15.000; 3: bugünkü görüntüden ölçen 5.000; 25: kaydın tutarını yazan "500 TL").

## 9. Sorular ve notlar
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. İŞ EMRİ EKSİK: yok.
- Gider Raporu'nun Hesap sütununda Diğer Giderler "770" yazar (faturadaki gibi ana hesap); defterde karşılık 770.90'dadır.
- go-ekran'a: işaretli Ödeme'nin dokunmadan kaydı sunucuda sınandı; pencerenin `test/fixtures/duzenleme-para.mjs` satırı ekran paketinin işidir, eklenmedi.
- SONRAKİ SÜRÜME: yok.

## 10. Denenmeyen
- Hücre 31, devirli dosyada Gider Ödemesi çifti (adım 7).
- Hücre 30, v2.5.4 etiketi depoda olmadığından v2.5.3'ün gerçek koduyla üretilen veride koştu (iz tanımı ikisinde de 2.5.2).
- Hız (§11), tam `npm test`, e2e yığınının kalanı, mutabakat / güvenilirlik tohumları, kâhin, Windows: ana oturum / CI.
- Ekranda Gider Ödemesi kutusu: ekran go-ekran'da. PDF ve Excel'in avans süzgecinde yalnız 200 yanıtı denetlendi, içerik okunmadı.
- dar1 düzeltmeden sonra bütünüyle yinelenmedi; üç kırmızının dosyaları yeni3-ist'te yeşil.
