# Büyük yük testi — özet

## Veri üretimi (programın API'sinden)

Para satırı: 001 100.339, 002 12.029

| Parça | Yazım (001 / 002) | Üretim | Toplam | Açılış | En çok bellek | 001 satır |
|---|---|---|---|---|---|---|
| 1 | 59.800 / 7.008 | 16 dk | 16 dk | 700 ms | 638 MB | 100.339 |

## Tek kullanıcı

Veri 322 MB · makine {"yuk":"0.92 0.50 0.21 1/309 3238","bosBellekGB":14.7,"bosDiskGB":118.8}

| Ölçüm | Süre | Bütçe | En çok donma | En çok bellek | Satır |
|---|---|---|---|---|---|
| Programın açılışı | 6.473 ms | yok | — | 791 MB |  |
| Cari Listesi (ilk sayfa) | 352 ms | yok | 351 ms | 816 MB |  |
| Cari Listesi (ikinci açılış) | 99 ms | yok | 101 ms | 816 MB |  |
| Cari arama | 25 ms | 1.000 ms | 26 ms | 816 MB |  |
| Banka Hareketleri (ilk sayfa) | 17 ms | 1.000 ms | 18 ms | 816 MB |  |
| Banka Hareketleri (ana hesap) | 43 ms | 1.000 ms | 43 ms | 816 MB |  |
| Banka Hareketleri'nde arama | 45 ms | 1.000 ms | 45 ms | 816 MB |  |
| Kasa (bu yıl) | 1.001 ms | yok | 891 ms | 907 MB |  |
| Gelir Tablosu | 1.254 ms | yok | 14 ms | 1.095 MB |  |
| Bilanço | 1.995 ms | yok | 10 ms | 1.096 MB |  |
| Büyük Defter (100 Kasa, bu yıl) | 1.214 ms | yok | 181 ms | 1.113 MB |  |
| Banka Bakiye Raporu | 349 ms | yok | 11 ms | 1.113 MB |  |
| Rapor: Cari Mizanı · bugün | 582 ms | yok | 588 ms | 1.113 MB | 2.014 |
| Rapor: Cari Mizanı · bu ay | 575 ms | yok | 585 ms | 1.113 MB | 2.014 |
| Rapor: Cari Mizanı · bu yıl | 585 ms | yok | 586 ms | 1.113 MB | 2.014 |
| Rapor: Mizan (hesaplar) · bugün | 1.195 ms | yok | 1.195 ms | 1.170 MB | 33 |
| Rapor: Mizan (hesaplar) · bu ay | 1.161 ms | yok | 1.166 ms | 1.291 MB | 33 |
| Rapor: Mizan (hesaplar) · bu yıl | 1.168 ms | yok | 1.168 ms | 1.417 MB | 33 |
| Rapor: Yevmiye · bugün | 813 ms | yok | 814 ms | 1.536 MB | 0 |
| Rapor: Yevmiye · bu ay | 872 ms | yok | 873 ms | 1.536 MB | 11.910 |
| Rapor: Yevmiye · bu yıl | 1.165 ms | yok | 1.172 ms | 1.536 MB | 226.423 |
| Rapor: Defter Mutabakatı · bugün | 4.076 ms | yok | 4.079 ms | 1.539 MB | 100 |
| Rapor: Defter Mutabakatı · bu ay | 4.119 ms | yok | 4.121 ms | 1.571 MB | 100 |
| Rapor: Defter Mutabakatı · bu yıl | 4.286 ms | yok | 4.287 ms | 1.585 MB | 100 |
| Rapor: Kasa Hareketleri · bugün | 661 ms | yok | 662 ms | 1.585 MB | 1 |
| Rapor: Kasa Hareketleri · bu ay | 699 ms | yok | 701 ms | 1.585 MB | 2.376 |
| Rapor: Kasa Hareketleri · bu yıl | 976 ms | yok | 980 ms | 1.585 MB | 46.034 |
| Rapor: Banka Hareketleri raporu · bugün | 396 ms | yok | 11 ms | 1.585 MB | 12 |
| Rapor: Banka Hareketleri raporu · bu ay | 431 ms | yok | 11 ms | 1.585 MB | 2.256 |
| Rapor: Banka Hareketleri raporu · bu yıl | 1.081 ms | yok | 11 ms | 1.585 MB | 42.945 |
| Rapor: Bilanço (dönemle) · bugün | 3 ms | yok | 10 ms | 1.585 MB | 64 |
| Rapor: Bilanço (dönemle) · bu ay | 3 ms | yok | 10 ms | 1.585 MB | 64 |
| Rapor: Bilanço (dönemle) · bu yıl | 3 ms | yok | 10 ms | 1.585 MB | 64 |
| Rapor çıktısı: Kasa Hareketleri · bu ay · pdf | 890 ms | yok | 890 ms | 1.585 MB |  |
| Rapor çıktısı: Kasa Hareketleri · bu ay · xlsx | 823 ms | yok | 824 ms | 1.585 MB |  |
| Ekran: giriş | 857 ms | yok | 1.493 ms | 1.585 MB |  |
| Ekran: Cari Listesi açılışı | 271 ms | yok | 125 ms | 1.585 MB |  |
| Ekran: Cari araması | 378 ms | yok | 102 ms | 1.585 MB |  |
| Ekran: Banka Hareketleri açılışı | 266 ms | yok | 89 ms | 1.585 MB |  |
| Yazım: cari tahsilat (nakit) | 59 ms | 1.000 ms | 63 ms | 1.585 MB |  |
| Yazım: cari tahsilat (havale) | 44 ms | 1.000 ms | 53 ms | 1.585 MB |  |
| Yazım: cari ödeme (nakit) | 108 ms | 1.000 ms | 116 ms | 1.585 MB |  |
| Yazım: Banka Fişi (masraf) | 31 ms | 1.000 ms | 34 ms | 1.585 MB |  |
| Yazım: Banka Fişi (masraf), ana hesap (en kalabalık hesap) | 33 ms | 1.000 ms | 39 ms | 1.585 MB |  |
| Yazım: bankalar arası transfer | 42 ms | 1.000 ms | 51 ms | 1.585 MB |  |
| Yazım: satış faturası (peşin) | 33 ms | 1.000 ms | 41 ms | 1.585 MB |  |
| Elle yedek (Tüm Şirketler) | 639 ms | yok | 647 ms | 1.585 MB |  |
| Mutabakat Testi (001) | 3.484 ms | yok | 3.490 ms | 1.585 MB |  |
| Mutabakat Testi (002) | 1.077 ms | yok | 1.082 ms | 1.585 MB |  |
| Programın açılışı (5 Ocak, devirden önce) | 6.452 ms | yok | — | 805 MB |  |
| Devir hazırlığı: 1 taslak fatura silme (002) | 9 ms | yok | 11 ms | 819 MB |  |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (002) | 1.249 ms | yok | 213 ms | 828 MB |  |
| Devir ön denetimi (002) | 1.016 ms | 600 sn | 13 ms | 940 MB |  |
| Devir (002) | 3.526 ms | 600 sn | 73 ms | 1.078 MB |  |
| Devir hazırlığı: 1 taslak fatura silme (001) | 15 ms | yok | 24 ms | 1.078 MB |  |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (001) | 11 sn | yok | 1.791 ms | 1.669 MB |  |
| Devir ön denetimi (001) | 4.551 ms | 600 sn | 15 ms | 1.783 MB |  |
| Devir (001) | 25,9 sn | 600 sn | 364 ms | 1.851 MB |  |
| Programın açılışı (devirden sonra) | 2.257 ms | yok | — | 286 MB |  |
| Mutabakat Testi (002, devirden sonra) | 32 ms | yok | 34 ms | 310 MB |  |
| Mutabakat Testi (001, devirden sonra) | 137 ms | yok | 147 ms | 317 MB |  |

Ölçülemeyen satır: 0 / 61


## Yük

### 30 kullanıcı, 1200 sn, 3 pencere, yedekleme sırasında

İstek 30.185 (16 / sn) · başarılı yazım 754 · 5xx 0 · kopan 0 (boşta kapanan bağlantıda yinelenen 9) · beklenen 409 {} · olay döngüsü en çok 1.197 ms · en çok bellek 2.367 MB

Bütün aşamalar birlikte (hızı aşamalardan okuyun):

| İşlem | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Açılış: vadeler | 30 | 68 ms | 74 ms | 611 ms |
| Cari penceresi | 603 | 4.251 ms | 7.821 ms | 36,4 sn |
| Stok uyarıları | 603 | 4.369 ms | 9.283 ms | 36,9 sn |
| Banka penceresi: özet | 286 | 4.389 ms | 7.964 ms | 37,1 sn |
| Banka penceresi: hesaplar | 286 | 4.444 ms | 8.273 ms | 37,2 sn |
| Banka penceresi: ödeme planları | 286 | 4.486 ms | 9.889 ms | 39,3 sn |
| Banka penceresi: son hareketler | 286 | 6.825 ms | 45,2 sn | 65,2 sn |
| Cari arama | 603 | 3.861 ms | 8.172 ms | 36,5 sn |
| Cari kartı | 603 | 2.505 ms | 5.123 ms | 8.290 ms |
| Cari kartı: faturalar | 603 | 2.919 ms | 6.466 ms | 40,7 sn |
| Dönem kilidi | 603 | 3.353 ms | 11,2 sn | 53,1 sn |
| Form: açık faturalar | 364 | 2.116 ms | 4.745 ms | 7.808 ms |
| Form: banka hesapları | 508 | 2.567 ms | 6.431 ms | 10,6 sn |
| Banka Hareketleri | 286 | 3.779 ms | 8.069 ms | 11,1 sn |
| Banka Hareketleri: fiş bilgisi | 286 | 3.779 ms | 8.069 ms | 11,1 sn |
| Banka Hareketleri: POS | 286 | 3.812 ms | 8.390 ms | 38 sn |
| Cari tahsilat (nakit) | 241 | 3.133 ms | 7.187 ms | 10,7 sn |
| Kayıttan sonra kart | 460 | 3.619 ms | 5.349 ms | 8.079 ms |
| Kayıttan sonra faturalar | 460 | 4.233 ms | 7.597 ms | 60,3 sn |
| Kayıttan sonra liste | 460 | 4.508 ms | 12,4 sn | 64,1 sn |
| Arka plan: açık pencere | 13.994 | 3.170 ms | 5.644 ms | 50,8 sn |
| Arka plan: vadeler | 6.031 | 3.264 ms | 5.658 ms | 61,4 sn |
| Cari ödeme (nakit) | 60 | 4.500 ms | 7.883 ms | 8.429 ms |
| Arka plan: ana sayfa özeti | 650 | 3.363 ms | 5.750 ms | 26,5 sn |
| Banka Fişi (masraf) | 80 | 2.667 ms | 5.102 ms | 7.416 ms |
| Kayıttan sonra hareketler | 144 | 3.630 ms | 5.623 ms | 8.134 ms |
| Kayıttan sonra banka hesapları | 144 | 4.458 ms | 7.193 ms | 9.669 ms |
| Kayıttan sonra banka özeti | 144 | 4.580 ms | 8.631 ms | 36,2 sn |
| Rapor açma | 49 | 5.168 ms | 9.672 ms | 11,5 sn |
| Fatura formu: hesaplama | 114 | 2.176 ms | 4.792 ms | 6.122 ms |
| Cari tahsilat (havale) | 197 | 2.463 ms | 7.357 ms | 9.828 ms |
| Bankalar arası transfer | 64 | 3.118 ms | 5.318 ms | 7.161 ms |
| Satış faturası (peşin nakit) | 112 | 4.614 ms | 8.265 ms | 10,2 sn |
| Banka Hareketleri (hesap süzgeci) | 128 | 4.788 ms | 8.203 ms | 10,9 sn |
| Rapor çıktısı (Excel) | 18 | 7.562 ms | 22,3 sn | 22,3 sn |
| Rapor çıktısı (PDF) | 23 | 9.371 ms | 17,2 sn | 32,2 sn |
| Aynı anda rapor (kasa-hareketleri) | 30 | 8.859 ms | 17,8 sn | 17,9 sn |
| Aynı anda rapor (banka-bakiye) | 30 | 2.097 ms | 4.630 ms | 4.634 ms |
| Aynı anda rapor (mizan) | 30 | 7.432 ms | 14,7 sn | 14,7 sn |

#### ASIL SONUÇ — insan hızı (bir iş ~30 sn), tarayıcısız

1.205 sn · en çok donma 8.066 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 25 · 661 iş, bir işte beklenen toplam: ortanca 19,5 sn, 95. yüzdelik 32,5 sn, en çok 59,6 sn; 1 saniyenin altında %1,1

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Cari tahsilat (nakit) | 130 | 0 | 22,9 sn | 35,6 sn | 50,7 sn |
| Cari ödeme (nakit) | 42 | 0 | 21,3 sn | 32,4 sn | 55,5 sn |
| Banka Fişi (masraf) | 63 | 0 | 21,7 sn | 32,4 sn | 42,3 sn |
| Cariye bakma | 89 | 0 | 12,8 sn | 32,3 sn | 43,5 sn |
| Cari tahsilat (havale) | 88 | 0 | 21,1 sn | 35,6 sn | 59,1 sn |
| Bankalar arası transfer | 50 | 0 | 22,9 sn | 47,5 sn | 54,1 sn |
| Satış faturası (peşin nakit) | 80 | 0 | 21,7 sn | 31,1 sn | 59,6 sn |
| Banka Hareketlerine bakma | 89 | 0 | 13,5 sn | 23,7 sn | 29,2 sn |
| Rapor | 30 | 0 | 14,6 sn | 24,2 sn | 25,6 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari penceresi | 437 | 3.979 ms | 7.259 ms | 36,4 sn |
| Stok uyarıları | 437 | 4.107 ms | 7.651 ms | 36,9 sn |
| Banka penceresi: özet | 206 | 4.126 ms | 7.050 ms | 37,1 sn |
| Banka penceresi: hesaplar | 206 | 4.272 ms | 7.791 ms | 37,2 sn |
| Banka penceresi: ödeme planları | 206 | 4.287 ms | 9.144 ms | 37,2 sn |
| Banka penceresi: son hareketler | 206 | 5.972 ms | 20,5 sn | 37,2 sn |
| Cari arama | 437 | 3.764 ms | 7.431 ms | 36,5 sn |
| Cari kartı | 437 | 2.293 ms | 4.557 ms | 8.290 ms |
| Cari kartı: faturalar | 437 | 2.674 ms | 5.523 ms | 36,9 sn |
| Dönem kilidi | 437 | 2.855 ms | 8.193 ms | 37 sn |
| Form: açık faturalar | 268 | 1.815 ms | 4.182 ms | 7.808 ms |
| Form: banka hesapları | 381 | 2.436 ms | 6.332 ms | 10,6 sn |
| Banka Hareketleri | 206 | 3.512 ms | 6.403 ms | 9.757 ms |
| Banka Hareketleri: fiş bilgisi | 206 | 3.512 ms | 6.403 ms | 9.758 ms |
| Banka Hareketleri: POS | 206 | 3.518 ms | 6.452 ms | 38 sn |
| Cari tahsilat (nakit) | 130 | 3.925 ms | 7.546 ms | 10,7 sn |
| Kayıttan sonra kart | 340 | 3.403 ms | 4.907 ms | 8.079 ms |
| Kayıttan sonra faturalar | 340 | 3.954 ms | 6.317 ms | 29,9 sn |
| Kayıttan sonra liste | 340 | 4.231 ms | 11,7 sn | 29,9 sn |
| Arka plan: açık pencere | 11.461 | 3.038 ms | 5.224 ms | 37,2 sn |
| Arka plan: vadeler | 4.932 | 3.132 ms | 5.165 ms | 30,5 sn |
| Cari ödeme (nakit) | 42 | 3.704 ms | 7.061 ms | 7.994 ms |
| Arka plan: ana sayfa özeti | 543 | 3.267 ms | 5.451 ms | 26,5 sn |
| Banka Fişi (masraf) | 63 | 2.402 ms | 4.663 ms | 5.889 ms |
| Kayıttan sonra hareketler | 113 | 3.428 ms | 5.001 ms | 8.134 ms |
| Kayıttan sonra banka hesapları | 113 | 4.405 ms | 6.010 ms | 8.649 ms |
| Kayıttan sonra banka özeti | 113 | 4.472 ms | 6.882 ms | 36,2 sn |
| Rapor açma | 38 | 5.014 ms | 9.672 ms | 11,5 sn |
| Fatura formu: hesaplama | 80 | 2.047 ms | 3.697 ms | 5.808 ms |
| Cari tahsilat (havale) | 88 | 3.907 ms | 6.765 ms | 8.460 ms |
| Bankalar arası transfer | 50 | 3.088 ms | 4.396 ms | 7.161 ms |
| Satış faturası (peşin nakit) | 80 | 4.323 ms | 7.310 ms | 7.650 ms |
| Banka Hareketleri (hesap süzgeci) | 89 | 4.347 ms | 6.907 ms | 8.474 ms |
| Rapor çıktısı (Excel) | 11 | 10,8 sn | 22,3 sn | 22,3 sn |
| Rapor çıktısı (PDF) | 19 | 10,2 sn | 17,2 sn | 17,2 sn |

#### Herkes aynı anda aynı iş

65 sn · en çok donma 14 sn · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0 · 240 iş, bir işte beklenen toplam: ortanca 573 ms, 95. yüzdelik 13,4 sn, en çok 17,9 sn; 1 saniyenin altında %66,7

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Aynı anda tahsilat | 150 | 0 | 377 ms | 706 ms | 750 ms |
| Aynı anda rapor (kasa-hareketleri, bu ay) | 30 | 0 | 8.859 ms | 17,8 sn | 17,9 sn |
| Aynı anda rapor (banka-bakiye, bu ay) | 30 | 0 | 2.097 ms | 4.630 ms | 4.634 ms |
| Aynı anda rapor (mizan, bu ay) | 30 | 0 | 7.432 ms | 14,7 sn | 14,7 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari tahsilat (havale) | 75 | 375 ms | 701 ms | 739 ms |
| Cari tahsilat (nakit) | 75 | 392 ms | 712 ms | 750 ms |
| Aynı anda rapor (kasa-hareketleri) | 30 | 8.859 ms | 17,8 sn | 17,9 sn |
| Aynı anda rapor (banka-bakiye) | 30 | 2.097 ms | 4.630 ms | 4.634 ms |
| Aynı anda rapor (mizan) | 30 | 7.432 ms | 14,7 sn | 14,7 sn |

#### SINIR ÖLÇÜMÜ (bir iş ~5 sn; ofisin hızı DEĞİLDİR)

307 sn · en çok donma 7.575 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 65 · 237 iş, bir işte beklenen toplam: ortanca 28,6 sn, 95. yüzdelik 71,7 sn, en çok 102,2 sn; 1 saniyenin altında %0,8

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Banka Hareketlerine bakma | 39 | 0 | 33 sn | 71,7 sn | 74,4 sn |
| Cariye bakma | 36 | 0 | 15 sn | 38 sn | 60,3 sn |
| Banka Fişi (masraf) | 17 | 0 | 48,8 sn | 72,2 sn | 72,2 sn |
| Satış faturası (peşin nakit) | 32 | 0 | 34,2 sn | 67,5 sn | 99,4 sn |
| Cari tahsilat (nakit) | 36 | 0 | 30,4 sn | 38 sn | 77,8 sn |
| Cari tahsilat (havale) | 34 | 0 | 33 sn | 91 sn | 102,2 sn |
| Rapor | 11 | 0 | 12,1 sn | 32,3 sn | 32,3 sn |
| Bankalar arası transfer | 14 | 0 | 36,2 sn | 77,8 sn | 77,8 sn |
| Cari ödeme (nakit) | 18 | 0 | 28,5 sn | 85,2 sn | 85,2 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Banka penceresi: özet | 80 | 5.139 ms | 8.312 ms | 24,2 sn |
| Cari penceresi | 166 | 5.026 ms | 8.352 ms | 32,2 sn |
| Banka penceresi: hesaplar | 80 | 5.648 ms | 9.460 ms | 32,9 sn |
| Banka penceresi: ödeme planları | 80 | 5.966 ms | 9.978 ms | 39,3 sn |
| Banka penceresi: son hareketler | 80 | 20,2 sn | 53 sn | 65,2 sn |
| Stok uyarıları | 166 | 5.675 ms | 11,2 sn | 32,9 sn |
| Rapor açma | 11 | 5.418 ms | 10,6 sn | 10,6 sn |
| Banka Hareketleri | 80 | 4.795 ms | 9.017 ms | 11,1 sn |
| Banka Hareketleri: fiş bilgisi | 80 | 4.785 ms | 9.018 ms | 11,1 sn |
| Banka Hareketleri: POS | 80 | 4.848 ms | 9.285 ms | 22,4 sn |
| Cari arama | 166 | 4.122 ms | 8.873 ms | 11,5 sn |
| Cari kartı | 166 | 3.202 ms | 5.648 ms | 7.445 ms |
| Cari kartı: faturalar | 166 | 4.277 ms | 7.834 ms | 40,7 sn |
| Dönem kilidi | 166 | 4.767 ms | 23,5 sn | 53,1 sn |
| Fatura formu: hesaplama | 34 | 2.178 ms | 4.866 ms | 6.122 ms |
| Form: açık faturalar | 96 | 2.934 ms | 5.652 ms | 7.153 ms |
| Form: banka hesapları | 127 | 3.021 ms | 6.766 ms | 9.809 ms |
| Banka Hareketleri (hesap süzgeci) | 39 | 5.645 ms | 10,5 sn | 10,9 sn |
| Banka Fişi (masraf) | 17 | 3.214 ms | 7.416 ms | 7.416 ms |
| Satış faturası (peşin nakit) | 32 | 5.934 ms | 9.598 ms | 10,2 sn |
| Kayıttan sonra hareketler | 31 | 4.463 ms | 5.764 ms | 6.082 ms |
| Arka plan: açık pencere | 2.533 | 3.813 ms | 6.927 ms | 50,8 sn |
| Kayıttan sonra kart | 120 | 4.202 ms | 5.911 ms | 7.431 ms |
| Kayıttan sonra banka hesapları | 31 | 5.291 ms | 9.603 ms | 9.669 ms |
| Kayıttan sonra banka özeti | 31 | 5.988 ms | 9.736 ms | 31 sn |
| Kayıttan sonra faturalar | 120 | 5.464 ms | 8.672 ms | 60,3 sn |
| Kayıttan sonra liste | 120 | 5.719 ms | 30,6 sn | 64,1 sn |
| Arka plan: ana sayfa özeti | 107 | 3.948 ms | 6.849 ms | 8.494 ms |
| Arka plan: vadeler | 1.099 | 4.015 ms | 6.863 ms | 61,4 sn |
| Bankalar arası transfer | 14 | 3.239 ms | 6.575 ms | 6.575 ms |
| Cari tahsilat (nakit) | 36 | 4.180 ms | 8.301 ms | 9.272 ms |
| Cari tahsilat (havale) | 34 | 5.369 ms | 9.565 ms | 9.828 ms |
| Rapor çıktısı (Excel) | 7 | 6.075 ms | 9.615 ms | 9.615 ms |
| Rapor çıktısı (PDF) | 4 | 7.768 ms | 32,2 sn | 32,2 sn |
| Cari ödeme (nakit) | 18 | 5.666 ms | 8.429 ms | 8.429 ms |

#### Gerçek ekranlar, 30 kişi durmuşken

306 sn · en çok donma 1.197 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0

| Rapor · dönem | Açılış | Satır | En büyük yanıt | En uzun |
|---|---|---|---|---|
| banka-bakiye · bu ay · pdf | 1 | — | 36 KB | 4.450 ms |
| banka-bakiye · bu ay | 1 | 12 | 3 KB | 7.671 ms |
| banka-bakiye · bugün · pdf | 2 | — | 36 KB | 14 sn |
| banka-bakiye · bugün · xlsx | 1 | — | 6 KB | 7.562 ms |
| banka-bakiye · bugün | 3 | 12 | 3 KB | 7.051 ms |
| banka-masraf · bu ay · pdf | 2 | — | 56 KB | 32,2 sn |
| banka-masraf · bu ay · xlsx | 1 | — | 14 KB | 10,8 sn |
| banka-masraf · bu ay | 3 | 140 | 29 KB | 8.571 ms |
| banka-masraf · bu yıl · xlsx | 2 | — | 123 KB | 15,2 sn |
| banka-masraf · bu yıl | 2 | 257 | 36 KB | 1.510 ms |
| banka-masraf · bugün · pdf | 1 | — | 40 KB | 17,2 sn |
| banka-masraf · bugün · xlsx | 2 | — | 8 KB | 4.926 ms |
| banka-masraf · bugün | 3 | 7 | 10 KB | 4.752 ms |
| banka-pos-hareketleri · bu ay | 1 | 2.477 | 32 KB | 6.736 ms |
| banka-pos-hareketleri · bu yıl · xlsx | 1 | — | 1.537 KB | 3.026 ms |
| banka-pos-hareketleri · bu yıl | 1 | 43.397 | 33 KB | 2.200 ms |
| banka-pos-hareketleri · bugün · pdf | 2 | — | 53 KB | 14,3 sn |
| banka-pos-hareketleri · bugün | 2 | 143 | 26 KB | 7.464 ms |
| bilanco · bu ay · pdf | 1 | — | 45 KB | 13,8 sn |
| bilanco · bu ay | 1 | 64 | 11 KB | 5.971 ms |
| bilanco · bu yıl · xlsx | 1 | — | 8 KB | 2.381 ms |
| bilanco · bu yıl | 1 | 64 | 11 KB | 3.120 ms |
| bilanco · bugün · pdf | 1 | — | 45 KB | 5.996 ms |
| bilanco · bugün | 1 | 64 | 11 KB | 8.566 ms |
| cari-ekstre · bu ay · xlsx | 1 | — | 5 KB | 20,2 sn |
| cari-ekstre · bu ay | 1 | 1 | 1 KB | 2.407 ms |
| cari-ekstre · bu yıl | 1 | 39 | 5 KB | 3.063 ms |
| cari-ekstre · bugün · pdf | 2 | — | 32 KB | 12,3 sn |
| cari-ekstre · bugün | 3 | 1 | 1 KB | 3.443 ms |
| cari-tahsilat · bu yıl · pdf | 1 | — | 204 KB | 8.756 ms |
| cari-tahsilat · bu yıl · xlsx | 1 | — | 75 KB | 9.615 ms |
| cari-tahsilat · bu yıl | 2 | 2.014 | 20 KB | 5.680 ms |
| cari-tahsilat · bugün · pdf | 2 | — | 39 KB | 12,6 sn |
| cari-tahsilat · bugün | 2 | 4 | 2 KB | 3.010 ms |
| defter-mutabakati · bu ay · pdf | 1 | — | 42 KB | 14,3 sn |
| defter-mutabakati · bu ay | 2 | 100 | 9 KB | 9.672 ms |
| defter-mutabakati · bu yıl | 1 | 100 | 9 KB | 8.546 ms |
| defter-mutabakati · bugün | 1 | 100 | 9 KB | 6.361 ms |
| fatura-satis · bu ay · xlsx | 1 | — | 55 KB | 4.435 ms |
| fatura-satis · bu ay | 1 | 880 | 41 KB | 844 ms |
| fatura-satis · bu yıl · pdf | 1 | — | 3.016 KB | 7.768 ms |
| fatura-satis · bu yıl | 2 | 16.716 | 41 KB | 5.418 ms |
| gelir-tablosu · bu ay · pdf | 1 | — | 41 KB | 2.641 ms |
| gelir-tablosu · bu ay · xlsx | 2 | — | 7 KB | 22,3 sn |
| gelir-tablosu · bu ay | 3 | 36 | 6 KB | 11,5 sn |
| gelir-tablosu · bu yıl · pdf | 1 | — | 42 KB | 8.200 ms |
| gelir-tablosu · bu yıl · xlsx | 2 | — | 7 KB | 8.967 ms |
| gelir-tablosu · bu yıl | 3 | 40 | 6 KB | 7.993 ms |
| gelir-tablosu · bugün · pdf | 1 | — | 39 KB | 13 sn |
| gelir-tablosu · bugün | 1 | 18 | 3 KB | 5.449 ms |
| hesap-mizani · bu ay · xlsx | 1 | — | 7 KB | 11,4 sn |
| hesap-mizani · bu ay | 1 | 33 | 4 KB | 1.798 ms |
| hesap-mizani · bugün · xlsx | 1 | — | 6 KB | 6.075 ms |
| hesap-mizani · bugün | 1 | 32 | 4 KB | 5.578 ms |
| kasa-hareketleri · bu ay | 1 | 2.569 | 26 KB | 5.528 ms |
| kasa-hareketleri · bu yıl · pdf | 1 | — | 1.958 KB | 8.309 ms |
| kasa-hareketleri · bu yıl | 1 | 46.324 | 27 KB | 10,6 sn |
| kasa-hareketleri · bugün · xlsx | 1 | — | 5 KB | 3.269 ms |
| kasa-hareketleri · bugün | 1 | 6 | 1 KB | 4.014 ms |
| mizan · bu ay · pdf | 1 | — | 220 KB | 13,4 sn |
| mizan · bu ay | 1 | 2.014 | 23 KB | 3.882 ms |
| yevmiye · bu ay · pdf | 1 | — | 887 KB | 6.073 ms |
| yevmiye · bu ay | 1 | 12.537 | 15 KB | 5.014 ms |

| Ekran (gerçek Chromium) | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari: tuş → harf | 288 | 3 ms | 16 ms | 236 ms |
| Cari arama sonucu | 72 | 529 ms | 1.095 ms | 1.354 ms |
| Banka Hareketleri hesap süzgeci | 60 | 69 ms | 428 ms | 769 ms |
| Daha Fazla Göster | 60 | 293 ms | 567 ms | 930 ms |
| Masraf Kaydet → listede | 30 | 1.428 ms | 1.982 ms | 2.426 ms |
| Başkasının kaydı → açık listede | 30 | 2.473 ms | 2.997 ms | 3.025 ms |
| Raporlar penceresi açılışı | 46 | 1.330 ms | 1.742 ms | 2.253 ms |
| Banka Bakiye Raporu ön izleme | 46 | 875 ms | 1.453 ms | 1.627 ms |
| PDF | 46 | 415 ms | 884 ms | 1.118 ms |
| Excel | 46 | 534 ms | 1.016 ms | 1.533 ms |

- Yedek (otomatik (zamanlayıcı turu)): 475 ms; 001 - Şirket 1: integrity_check ok, 100.454 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 12.055 para satırı
- Yedek (elle (Şimdi Yedek Al — Tüm Şirketler)): 13,1 sn; 001 - Şirket 1: integrity_check ok, 100.618 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 12.096 para satırı

Doğruluk: 59 / 59 denetim geçti


Açık listede kayıt hâli: kendi [], başkası ["göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü","göründü"]
