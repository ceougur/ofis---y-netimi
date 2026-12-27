# Büyük yük testi — özet

## Veri üretimi (programın API'sinden)

Para satırı: 001 1.000.172, 002 120.263

| Parça | Yazım (001 / 002) | Üretim | Toplam | Açılış | En çok bellek | 001 satır |
|---|---|---|---|---|---|---|
| 1 | 454.437 / 71.720 | 268 dk | 270 dk | 1.395 ms | 1.453 MB | 759.280 |
| 2 | 144.054 / 0 | 211 dk | 213 dk | 64,2 sn | 3.307 MB | 1.000.172 |

## Tek kullanıcı

Veri 3.140 MB · makine {"yuk":"1.24 0.61 0.24 1/278 3197","bosBellekGB":14.4,"bosDiskGB":112.4}

| Ölçüm | Süre | Bütçe | En çok donma | En çok bellek | Satır |
|---|---|---|---|---|---|
| Programın açılışı | 94,2 sn | yok | — | 3.782 MB |  |
| Cari Listesi (ilk sayfa) | 4.161 ms | yok | 4.169 ms | 3.786 MB |  |
| Cari Listesi (ikinci açılış) | 1.231 ms | yok | 1.235 ms | 3.794 MB |  |
| Cari arama | 129 ms | 1.000 ms | 130 ms | 3.794 MB |  |
| Banka Hareketleri (ilk sayfa) | 96 ms | 1.000 ms | 96 ms | 3.794 MB |  |
| Banka Hareketleri (ana hesap) | 373 ms | 1.000 ms | 373 ms | 3.794 MB |  |
| Banka Hareketleri'nde arama | 638 ms | 1.000 ms | 638 ms | 3.794 MB |  |
| Kasa (bu yıl) | 19 sn | yok | 16,6 sn | 5.003 MB |  |
| Gelir Tablosu | 11,8 sn | yok | 16 ms | 5.011 MB |  |
| Bilanço | 22 sn | yok | 150 ms | 5.011 MB |  |
| Büyük Defter (100 Kasa, bu yıl) | 12,2 sn | yok | 1.305 ms | 5.111 MB |  |
| Banka Bakiye Raporu | 3.815 ms | yok | 12 ms | 5.111 MB |  |
| Rapor: Cari Mizanı · bugün | 10,7 sn | yok | 10,8 sn | 5.111 MB | 10.014 |
| Rapor: Cari Mizanı · bu ay | 11,4 sn | yok | 11,4 sn | 5.111 MB | 10.014 |
| Rapor: Cari Mizanı · bu yıl | 12,1 sn | yok | 12,1 sn | 5.111 MB | 10.014 |
| Rapor: Mizan (hesaplar) · bugün | 20,8 sn | yok | 20,7 sn | 5.111 MB | 33 |
| Rapor: Mizan (hesaplar) · bu ay | 18,1 sn | yok | 18,1 sn | 5.111 MB | 33 |
| Rapor: Mizan (hesaplar) · bu yıl | 19,1 sn | yok | 19,1 sn | 5.111 MB | 33 |
| Rapor: Yevmiye · bugün | 13,7 sn | yok | 13,7 sn | 5.111 MB | 0 |
| Rapor: Yevmiye · bu ay | 14,2 sn | yok | 14,2 sn | 5.111 MB | 105.519 |
| Rapor: Yevmiye · bu yıl | 21,1 sn | yok | 21,1 sn | 5.111 MB | 2.238.885 |
| Rapor: Defter Mutabakatı · bugün | 70,6 sn | yok | 70,6 sn | 5.111 MB | 190 |
| Rapor: Defter Mutabakatı · bu ay | 65,9 sn | yok | 65,9 sn | 5.111 MB | 190 |
| Rapor: Defter Mutabakatı · bu yıl | 68,4 sn | yok | 68,5 sn | 5.111 MB | 190 |
| Rapor: Kasa Hareketleri · bugün | 14,2 sn | yok | 14,2 sn | 5.111 MB | 1 |
| Rapor: Kasa Hareketleri · bu ay | 15,9 sn | yok | 15,9 sn | 5.111 MB | 22.312 |
| Rapor: Kasa Hareketleri · bu yıl | 21,3 sn | yok | 21,3 sn | 5.111 MB | 457.663 |
| Rapor: Banka Hareketleri raporu · bugün | 5.471 ms | yok | 12 ms | 5.111 MB | 102 |
| Rapor: Banka Hareketleri raporu · bu ay | 6.801 ms | yok | 283 ms | 5.111 MB | 20.013 |
| Rapor: Banka Hareketleri raporu · bu yıl | 18,2 sn | yok | 21 ms | 5.111 MB | 429.812 |
| Rapor: Bilanço (dönemle) · bugün | 6 ms | yok | 15 ms | 5.111 MB | 154 |
| Rapor: Bilanço (dönemle) · bu ay | 5 ms | yok | 11 ms | 5.111 MB | 154 |
| Rapor: Bilanço (dönemle) · bu yıl | 7 ms | yok | 13 ms | 5.111 MB | 154 |
| Rapor çıktısı: Kasa Hareketleri · bu ay · pdf | 16,3 sn | yok | 16,3 sn | 5.111 MB |  |
| Rapor çıktısı: Kasa Hareketleri · bu ay · xlsx | 15,3 sn | yok | 15,3 sn | 5.111 MB |  |
| Ekran: giriş | 1.128 ms | yok | 25 sn | 5.111 MB |  |
| Ekran: Cari Listesi açılışı | 1.975 ms | yok | 4.138 ms | 5.111 MB |  |
| Ekran: Cari araması | 1.620 ms | yok | 1.304 ms | 5.111 MB |  |
| Ekran: Banka Hareketleri açılışı | 4.233 ms | yok | 4.121 ms | 5.111 MB |  |
| Yazım: cari tahsilat (nakit) | 667 ms | 1.000 ms | 666 ms | 5.111 MB |  |
| Yazım: cari tahsilat (havale) | 179 ms | 1.000 ms | 179 ms | 5.111 MB |  |
| Yazım: cari ödeme (nakit) | 1.827 ms | 1.000 ms | 1.828 ms | 5.111 MB |  |
| Yazım: Banka Fişi (masraf) | 70 ms | 1.000 ms | 71 ms | 5.111 MB |  |
| Yazım: Banka Fişi (masraf), ana hesap (en kalabalık hesap) | 212 ms | 1.000 ms | 213 ms | 5.111 MB |  |
| Yazım: bankalar arası transfer | 104 ms | 1.000 ms | 103 ms | 5.111 MB |  |
| Yazım: satış faturası (peşin) | 128 ms | 1.000 ms | 129 ms | 5.111 MB |  |
| Elle yedek (Tüm Şirketler) | 17 sn | yok | 17 sn | 5.111 MB |  |
| Mutabakat Testi (001) | 54,1 sn | yok | 54,1 sn | 5.111 MB |  |
| Mutabakat Testi (002) | 14,9 sn | yok | 14,9 sn | 5.111 MB |  |
| Programın açılışı (5 Ocak, devirden önce) | 91,6 sn | yok | — | 3.777 MB |  |
| Devir hazırlığı: 1 taslak fatura silme (002) | 246 ms | yok | 247 ms | 3.841 MB |  |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (002) | 20,5 sn | yok | 3.909 ms | 3.893 MB |  |
| Devir ön denetimi (002) | 6.584 ms | 600 sn | 17 ms | 4.161 MB |  |
| Devir (002) | 52,4 sn | 600 sn | 2.347 ms | 4.465 MB |  |
| Devir hazırlığı: 1 taslak fatura silme (001) | 173 ms | yok | 179 ms | 4.465 MB |  |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (001) | 167,7 sn | yok | 26,5 sn | 4.465 MB |  |
| Devir ön denetimi (001) | 57,1 sn | 600 sn | 90 ms | 7.215 MB |  |
| Devir (001) | 583,4 sn | 600 sn | 15,3 sn | 7.281 MB |  |
| Programın açılışı (devirden sonra) | 31,2 sn | yok | — | 473 MB |  |
| Mutabakat Testi (002, devirden sonra) | 153 ms | yok | 154 ms | 552 MB |  |
| Mutabakat Testi (001, devirden sonra) | 817 ms | yok | 817 ms | 631 MB |  |

Ölçülemeyen satır: 0 / 61


## Yük

### 30 kullanıcı, 1200 sn, 3 pencere, yedekleme sırasında

İstek 3.135 (1,2 / sn) · başarılı yazım 204 · 5xx 0 · kopan 0 (boşta kapanan bağlantıda yinelenen 46) · beklenen 409 {} · olay döngüsü en çok 25,1 sn · en çok bellek 5.814 MB

Bütün aşamalar birlikte (hızı aşamalardan okuyun):

| İşlem | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Açılış: vadeler | 30 | 569 ms | 1.188 ms | 8.152 ms |
| Banka penceresi: özet | 35 | 14,2 sn | 408,5 sn | 417,7 sn |
| Banka penceresi: hesaplar | 35 | 26,4 sn | 405,2 sn | 413,1 sn |
| Banka penceresi: ödeme planları | 35 | 41,1 sn | 320,9 sn | 337,6 sn |
| Banka penceresi: son hareketler | 35 | 125,5 sn | 341,4 sn | 374,8 sn |
| Banka Hareketleri | 35 | 2.258 ms | 32,7 sn | 38,8 sn |
| Banka Hareketleri: fiş bilgisi | 35 | 1.497 ms | 134,2 sn | 340,9 sn |
| Banka Hareketleri: POS | 35 | 1.497 ms | 339,4 sn | 341,5 sn |
| Cari penceresi | 90 | 15,1 sn | 200,1 sn | 410,5 sn |
| Stok uyarıları | 90 | 24 sn | 360,3 sn | 409,6 sn |
| Cari arama | 90 | 6.830 ms | 53,6 sn | 229,6 sn |
| Banka Hareketleri (hesap süzgeci) | 10 | 6.350 ms | 48,6 sn | 48,6 sn |
| Cari kartı | 90 | 2.683 ms | 32,7 sn | 40,5 sn |
| Cari kartı: faturalar | 90 | 5.543 ms | 297,7 sn | 365,8 sn |
| Rapor açma | 8 | 22,9 sn | 90,1 sn | 90,1 sn |
| Dönem kilidi | 90 | 100,8 sn | 312,6 sn | 365,8 sn |
| Fatura formu: hesaplama | 22 | 483 ms | 9.659 ms | 12,3 sn |
| Form: açık faturalar | 56 | 1.137 ms | 17,6 sn | 41,4 sn |
| Form: banka hesapları | 69 | 2.267 ms | 54,6 sn | 371,6 sn |
| Cari tahsilat (nakit) | 90 | 1.634 ms | 45,7 sn | 410,7 sn |
| Arka plan: açık pencere | 1.143 | 22,9 sn | 129,6 sn | 489,8 sn |
| Kayıttan sonra kart | 41 | 21,8 sn | 63,2 sn | 69 sn |
| Banka Fişi (masraf) | 7 | 20,3 sn | 38,4 sn | 38,4 sn |
| Cari tahsilat (havale) | 88 | 1.539 ms | 45,5 sn | 426,9 sn |
| Satış faturası (peşin nakit) | 8 | 22,6 sn | 63,6 sn | 63,6 sn |
| Kayıttan sonra faturalar | 41 | 80,5 sn | 425,9 sn | 491,3 sn |
| Kayıttan sonra liste | 41 | 217,8 sn | 453,5 sn | 484,8 sn |
| Arka plan: vadeler | 483 | 21 sn | 227,9 sn | 490,9 sn |
| Kayıttan sonra hareketler | 13 | 10,8 sn | 35,4 sn | 35,4 sn |
| Kayıttan sonra banka hesapları | 13 | 15 sn | 369,6 sn | 369,6 sn |
| Kayıttan sonra banka özeti | 13 | 15,7 sn | 395,1 sn | 395,1 sn |
| Arka plan: ana sayfa özeti | 65 | 23,6 sn | 218 sn | 254,8 sn |
| Cari ödeme (nakit) | 5 | 4.289 ms | 393,9 sn | 393,9 sn |
| Rapor çıktısı (PDF) | 3 | 181,7 sn | 182,8 sn | 182,8 sn |
| Bankalar arası transfer | 6 | 19,7 sn | 40,5 sn | 40,5 sn |
| Rapor çıktısı (Excel) | 5 | 376,8 sn | 433,8 sn | 433,8 sn |
| Aynı anda rapor (kasa-hareketleri) | 30 | 156,4 sn | 312,5 sn | 314,5 sn |
| Aynı anda rapor (banka-bakiye) | 30 | 14,5 sn | 37,7 sn | 37,8 sn |
| Aynı anda rapor (mizan) | 30 | 129,7 sn | 257,8 sn | 259,6 sn |

#### ASIL SONUÇ — insan hızı (bir iş ~30 sn), tarayıcısız

1.249 sn · en çok donma 61,8 sn · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 791 · 63 iş, bir işte beklenen toplam: ortanca 461,3 sn, 95. yüzdelik 831,1 sn, en çok 959,4 sn; 1 saniyenin altında %0

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Banka Hareketlerine bakma | 8 | 0 | 45,8 sn | 580,9 sn | 580,9 sn |
| Cariye bakma | 7 | 0 | 118,7 sn | 329,1 sn | 329,1 sn |
| Cari tahsilat (nakit) | 12 | 0 | 521,2 sn | 873 sn | 873 sn |
| Banka Fişi (masraf) | 3 | 0 | 629,3 sn | 629,5 sn | 629,5 sn |
| Cari tahsilat (havale) | 13 | 0 | 543,1 sn | 959,4 sn | 959,4 sn |
| Satış faturası (peşin nakit) | 6 | 0 | 503,2 sn | 681,6 sn | 681,6 sn |
| Rapor | 6 | 0 | 229,2 sn | 461,3 sn | 461,3 sn |
| Cari ödeme (nakit) | 4 | 0 | 305,9 sn | 840,3 sn | 840,3 sn |
| Bankalar arası transfer | 4 | 0 | 502,2 sn | 689,7 sn | 689,7 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Banka penceresi: özet | 23 | 20 sn | 408,5 sn | 417,7 sn |
| Banka penceresi: hesaplar | 23 | 27,8 sn | 405,2 sn | 413,1 sn |
| Banka penceresi: ödeme planları | 23 | 63,6 sn | 320,9 sn | 337,6 sn |
| Banka penceresi: son hareketler | 23 | 206,7 sn | 341,4 sn | 374,8 sn |
| Banka Hareketleri | 23 | 2.797 ms | 32,7 sn | 38,8 sn |
| Banka Hareketleri: fiş bilgisi | 23 | 3.761 ms | 134,2 sn | 340,9 sn |
| Banka Hareketleri: POS | 23 | 3.761 ms | 339,4 sn | 341,5 sn |
| Cari penceresi | 57 | 12,7 sn | 406 sn | 410,5 sn |
| Stok uyarıları | 57 | 21 sn | 404,2 sn | 409,6 sn |
| Cari arama | 57 | 8.688 ms | 60,8 sn | 229,6 sn |
| Banka Hareketleri (hesap süzgeci) | 8 | 17,1 sn | 48,6 sn | 48,6 sn |
| Cari kartı | 57 | 4.845 ms | 37 sn | 40,5 sn |
| Cari kartı: faturalar | 57 | 8.077 ms | 312,6 sn | 365,8 sn |
| Rapor açma | 6 | 27,5 sn | 90,1 sn | 90,1 sn |
| Dönem kilidi | 57 | 99,5 sn | 351,5 sn | 365,8 sn |
| Fatura formu: hesaplama | 10 | 54 ms | 12,3 sn | 12,3 sn |
| Form: açık faturalar | 40 | 1.137 ms | 17,6 sn | 41,4 sn |
| Form: banka hesapları | 47 | 2.296 ms | 181,2 sn | 371,6 sn |
| Cari tahsilat (nakit) | 12 | 36,3 sn | 410,7 sn | 410,7 sn |
| Arka plan: açık pencere | 984 | 23,9 sn | 68,1 sn | 489,8 sn |
| Kayıttan sonra kart | 35 | 21,8 sn | 65 sn | 69 sn |
| Banka Fişi (masraf) | 3 | 36,7 sn | 38,4 sn | 38,4 sn |
| Cari tahsilat (havale) | 13 | 37,9 sn | 426,9 sn | 426,9 sn |
| Satış faturası (peşin nakit) | 6 | 22,6 sn | 63,6 sn | 63,6 sn |
| Kayıttan sonra faturalar | 35 | 221 sn | 467,9 sn | 491,3 sn |
| Kayıttan sonra liste | 35 | 300,6 sn | 477,9 sn | 484,8 sn |
| Arka plan: vadeler | 417 | 22,3 sn | 99,5 sn | 490,9 sn |
| Kayıttan sonra hareketler | 7 | 26,5 sn | 35,4 sn | 35,4 sn |
| Kayıttan sonra banka hesapları | 7 | 312,6 sn | 369,6 sn | 369,6 sn |
| Kayıttan sonra banka özeti | 7 | 314,1 sn | 395,1 sn | 395,1 sn |
| Arka plan: ana sayfa özeti | 57 | 24,4 sn | 74,4 sn | 218,9 sn |
| Cari ödeme (nakit) | 4 | 4.289 ms | 393,9 sn | 393,9 sn |
| Rapor çıktısı (PDF) | 2 | 181,7 sn | 182,8 sn | 182,8 sn |
| Bankalar arası transfer | 4 | 21,6 sn | 40,5 sn | 40,5 sn |
| Rapor çıktısı (Excel) | 4 | 376,8 sn | 433,8 sn | 433,8 sn |

#### Herkes aynı anda aynı iş

649 sn · en çok donma 302,5 sn · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 62 · 240 iş, bir işte beklenen toplam: ortanca 2.076 ms, 95. yüzdelik 234,3 sn, en çok 314,5 sn; 1 saniyenin altında %22,9

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Aynı anda tahsilat | 150 | 0 | 1.357 ms | 2.578 ms | 2.660 ms |
| Aynı anda rapor (kasa-hareketleri, bu ay) | 30 | 0 | 156,4 sn | 312,5 sn | 314,5 sn |
| Aynı anda rapor (banka-bakiye, bu ay) | 30 | 0 | 14,5 sn | 37,7 sn | 37,8 sn |
| Aynı anda rapor (mizan, bu ay) | 30 | 0 | 129,7 sn | 257,8 sn | 259,6 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari tahsilat (havale) | 75 | 1.343 ms | 2.578 ms | 2.641 ms |
| Cari tahsilat (nakit) | 75 | 1.428 ms | 2.599 ms | 2.660 ms |
| Aynı anda rapor (kasa-hareketleri) | 30 | 156,4 sn | 312,5 sn | 314,5 sn |
| Aynı anda rapor (banka-bakiye) | 30 | 14,5 sn | 37,7 sn | 37,8 sn |
| Aynı anda rapor (mizan) | 30 | 129,7 sn | 257,8 sn | 259,6 sn |

#### SINIR ÖLÇÜMÜ (bir iş ~5 sn; ofisin hızı DEĞİLDİR)

336 sn · en çok donma 30,1 sn · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 149 · 21 iş, bir işte beklenen toplam: ortanca 74,7 sn, 95. yüzdelik 326,3 sn, en çok 331,7 sn; 1 saniyenin altında %0

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Bankalar arası transfer | 2 | 0 | 29,3 sn | 111,9 sn | 111,9 sn |
| Banka Fişi (masraf) | 4 | 0 | 74,7 sn | 207,1 sn | 207,1 sn |
| Cari tahsilat (nakit) | 3 | 0 | 44,9 sn | 82,7 sn | 82,7 sn |
| Banka Hareketlerine bakma | 2 | 0 | 10,4 sn | 78,9 sn | 78,9 sn |
| Cari ödeme (nakit) | 1 | 0 | 11 sn | 11 sn | 11 sn |
| Rapor | 2 | 0 | 39,2 sn | 54,8 sn | 54,8 sn |
| Cariye bakma | 5 | 0 | 320,7 sn | 326,3 sn | 326,3 sn |
| Satış faturası (peşin nakit) | 2 | 0 | 17,1 sn | 331,7 sn | 331,7 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Banka penceresi: özet | 12 | 8.437 ms | 157,9 sn | 157,9 sn |
| Cari penceresi | 33 | 32,6 sn | 165,2 sn | 200,1 sn |
| Banka penceresi: hesaplar | 12 | 12,1 sn | 158,9 sn | 158,9 sn |
| Banka penceresi: ödeme planları | 12 | 12,1 sn | 160,1 sn | 160,1 sn |
| Banka penceresi: son hareketler | 12 | 78,3 sn | 261 sn | 261 sn |
| Banka Hareketleri | 12 | 663 ms | 12,2 sn | 12,2 sn |
| Banka Hareketleri: fiş bilgisi | 12 | 664 ms | 12,2 sn | 12,2 sn |
| Banka Hareketleri: POS | 12 | 664 ms | 12,2 sn | 12,2 sn |
| Stok uyarıları | 33 | 57,5 sn | 209,3 sn | 209,9 sn |
| Cari arama | 33 | 2.760 ms | 19,6 sn | 22,3 sn |
| Form: banka hesapları | 22 | 1.666 ms | 16,4 sn | 24,3 sn |
| Cari kartı | 33 | 905 ms | 20,4 sn | 22,4 sn |
| Bankalar arası transfer | 2 | 33 ms | 88 ms | 88 ms |
| Cari kartı: faturalar | 33 | 1.408 ms | 114,3 sn | 296,9 sn |
| Arka plan: açık pencere | 159 | 9.308 ms | 286,4 sn | 291,5 sn |
| Kayıttan sonra hareketler | 6 | 7.717 ms | 10,8 sn | 10,8 sn |
| Kayıttan sonra banka hesapları | 6 | 7.899 ms | 15,8 sn | 15,8 sn |
| Kayıttan sonra banka özeti | 6 | 8.578 ms | 15,9 sn | 15,9 sn |
| Arka plan: vadeler | 66 | 12,9 sn | 297,8 sn | 298,9 sn |
| Dönem kilidi | 33 | 182,2 sn | 286,3 sn | 296,9 sn |
| Form: açık faturalar | 16 | 922 ms | 2.365 ms | 2.365 ms |
| Banka Fişi (masraf) | 4 | 1.553 ms | 23,3 sn | 23,3 sn |
| Cari tahsilat (nakit) | 3 | 8.735 ms | 13,6 sn | 13,6 sn |
| Kayıttan sonra kart | 6 | 227 ms | 26,7 sn | 26,7 sn |
| Kayıttan sonra faturalar | 6 | 5.112 ms | 74,2 sn | 74,2 sn |
| Kayıttan sonra liste | 6 | 7.934 ms | 76,2 sn | 76,2 sn |
| Banka Hareketleri (hesap süzgeci) | 2 | 232 ms | 314 ms | 314 ms |
| Cari ödeme (nakit) | 1 | 1.582 ms | 1.582 ms | 1.582 ms |
| Rapor açma | 2 | 21 sn | 22,9 sn | 22,9 sn |
| Rapor çıktısı (PDF) | 1 | 18,2 sn | 18,2 sn | 18,2 sn |
| Fatura formu: hesaplama | 12 | 483 ms | 9.659 ms | 9.659 ms |
| Satış faturası (peşin nakit) | 2 | 681 ms | 28,1 sn | 28,1 sn |
| Rapor çıktısı (Excel) | 1 | 31,9 sn | 31,9 sn | 31,9 sn |
| Arka plan: ana sayfa özeti | 8 | 11,3 sn | 254,8 sn | 254,8 sn |

#### Gerçek ekranlar, 30 kişi durmuşken

377 sn · en çok donma 25,1 sn · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0

| Rapor · dönem | Açılış | Satır | En büyük yanıt | En uzun |
|---|---|---|---|---|
| banka-bakiye · bu ay · xlsx | 1 | — | 12 KB | 433,8 sn |
| banka-bakiye · bu ay | 1 | 102 | 17 KB | 27,5 sn |
| banka-hareket · bu yıl · xlsx | 1 | — | 18.334 KB | 31,9 sn |
| banka-hareket · bu yıl | 1 | 429.896 | 31 KB | 22,9 sn |
| banka-pos-hareketleri · bugün · pdf | 1 | — | 35 KB | 182,8 sn |
| banka-pos-hareketleri · bugün | 1 | 1 | 1 KB | 18,1 sn |
| cari-ekstre · bu yıl · pdf | 1 | — | 35 KB | 181,7 sn |
| cari-ekstre · bu yıl | 1 | 18 | 2 KB | 47,6 sn |
| cari-tahsilat · bugün · pdf | 1 | — | 46 KB | 18,2 sn |
| cari-tahsilat · bugün | 1 | 143 | 14 KB | 21 sn |
| hesap-mizani · bugün · xlsx | 1 | — | 6 KB | 377,8 sn |
| hesap-mizani · bugün | 1 | 33 | 4 KB | 15,6 sn |
| kasa-hareketleri · bu ay · xlsx | 1 | — | 798 KB | 376,8 sn |
| kasa-hareketleri · bu ay | 1 | 22.320 | 21 KB | 68,5 sn |
| kasa-hareketleri · bu yıl · xlsx | 1 | — | 16.002 KB | 40,9 sn |
| kasa-hareketleri · bu yıl | 1 | 457.676 | 25 KB | 90,1 sn |

| Ekran (gerçek Chromium) | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari: tuş → harf | 304 | 3 ms | 9 ms | 34 ms |
| Cari arama sonucu | 76 | 128 ms | 138 ms | 23,2 sn |
| Banka Hareketleri hesap süzgeci | 4 | 8.024 ms | 16,7 sn | 16,7 sn |
| Daha Fazla Göster | 4 | 7.130 ms | 10,5 sn | 10,5 sn |
| Masraf Kaydet → listede | 2 | 23,3 sn | 53,2 sn | 53,2 sn |
| Başkasının kaydı → açık listede | 2 | 69,8 sn | 122,2 sn | 122,2 sn |
| Raporlar penceresi açılışı | 5 | 21,1 sn | 29,1 sn | 29,1 sn |
| Banka Bakiye Raporu ön izleme | 5 | 14,4 sn | 24,7 sn | 24,7 sn |
| PDF | 5 | 9.773 ms | 19,2 sn | 19,2 sn |
| Excel | 5 | 16,6 sn | 21,4 sn | 21,4 sn |

- Yedek (otomatik (zamanlayıcı turu)): 16,3 sn; 001 - Şirket 1: integrity_check ok, 1.000.186 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 120.268 para satırı
- Yedek (elle (Şimdi Yedek Al — Tüm Şirketler)): 288,4 sn; 001 - Şirket 1: integrity_check ok, 1.000.205 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 120.271 para satırı

Doğruluk: 151 / 151 denetim geçti


Açık listede kayıt hâli: kendi [], başkası ["göründü","göründü"]
