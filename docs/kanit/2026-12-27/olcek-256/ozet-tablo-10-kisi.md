# Büyük yük testi — özet

## Veri üretimi (programın API'sinden)

Para satırı: 001 100.339, 002 12.029

| Parça | Yazım (001 / 002) | Üretim | Toplam | Açılış | En çok bellek | 001 satır |
|---|---|---|---|---|---|---|
| 1 | 59.800 / 7.008 | 16 dk | 16 dk | 700 ms | 638 MB | 100.339 |

## Tek kullanıcı

Veri 322 MB · makine {"yuk":"1.69 0.71 0.32 1/266 3354","bosBellekGB":15,"bosDiskGB":115.2}

| Ölçüm | Süre | Bütçe | En çok donma | En çok bellek | Satır |
|---|---|---|---|---|---|
| Programın açılışı | 6.904 ms | yok | — | 791 MB |  |
| Cari Listesi (ilk sayfa) | 324 ms | yok | 324 ms | 802 MB |  |
| Cari Listesi (ikinci açılış) | 96 ms | yok | 94 ms | 802 MB |  |
| Cari arama | 20 ms | 1.000 ms | 24 ms | 803 MB |  |
| Banka Hareketleri (ilk sayfa) | 14 ms | 1.000 ms | 21 ms | 803 MB |  |
| Banka Hareketleri (ana hesap) | 42 ms | 1.000 ms | 47 ms | 803 MB |  |
| Banka Hareketleri'nde arama | 47 ms | 1.000 ms | 49 ms | 803 MB |  |
| Kasa (bu yıl) | 986 ms | yok | 879 ms | 937 MB |  |
| Gelir Tablosu | 1.337 ms | yok | 13 ms | 1.189 MB |  |
| Bilanço | 2.009 ms | yok | 12 ms | 1.197 MB |  |
| Büyük Defter (100 Kasa, bu yıl) | 1.253 ms | yok | 180 ms | 1.206 MB |  |
| Banka Bakiye Raporu | 329 ms | yok | 11 ms | 1.206 MB |  |
| Rapor: Cari Mizanı · bugün | 611 ms | yok | 615 ms | 1.206 MB | 2.014 |
| Rapor: Cari Mizanı · bu ay | 627 ms | yok | 635 ms | 1.206 MB | 2.014 |
| Rapor: Cari Mizanı · bu yıl | 598 ms | yok | 598 ms | 1.206 MB | 2.014 |
| Rapor: Mizan (hesaplar) · bugün | 1.251 ms | yok | 1.258 ms | 1.206 MB | 33 |
| Rapor: Mizan (hesaplar) · bu ay | 1.181 ms | yok | 1.184 ms | 1.292 MB | 33 |
| Rapor: Mizan (hesaplar) · bu yıl | 1.163 ms | yok | 1.171 ms | 1.416 MB | 33 |
| Rapor: Yevmiye · bugün | 814 ms | yok | 821 ms | 1.525 MB | 0 |
| Rapor: Yevmiye · bu ay | 827 ms | yok | 828 ms | 1.525 MB | 11.910 |
| Rapor: Yevmiye · bu yıl | 1.175 ms | yok | 1.184 ms | 1.525 MB | 226.423 |
| Rapor: Defter Mutabakatı · bugün | 4.237 ms | yok | 4.238 ms | 1.538 MB | 100 |
| Rapor: Defter Mutabakatı · bu ay | 4.243 ms | yok | 4.245 ms | 1.565 MB | 100 |
| Rapor: Defter Mutabakatı · bu yıl | 4.377 ms | yok | 4.379 ms | 1.579 MB | 100 |
| Rapor: Kasa Hareketleri · bugün | 689 ms | yok | 694 ms | 1.579 MB | 1 |
| Rapor: Kasa Hareketleri · bu ay | 717 ms | yok | 718 ms | 1.579 MB | 2.376 |
| Rapor: Kasa Hareketleri · bu yıl | 986 ms | yok | 988 ms | 1.579 MB | 46.034 |
| Rapor: Banka Hareketleri raporu · bugün | 414 ms | yok | 10 ms | 1.579 MB | 12 |
| Rapor: Banka Hareketleri raporu · bu ay | 453 ms | yok | 11 ms | 1.579 MB | 2.256 |
| Rapor: Banka Hareketleri raporu · bu yıl | 1.164 ms | yok | 13 ms | 1.579 MB | 42.945 |
| Rapor: Bilanço (dönemle) · bugün | 3 ms | yok | 10 ms | 1.579 MB | 64 |
| Rapor: Bilanço (dönemle) · bu ay | 3 ms | yok | 10 ms | 1.579 MB | 64 |
| Rapor: Bilanço (dönemle) · bu yıl | 2 ms | yok | 10 ms | 1.579 MB | 64 |
| Rapor çıktısı: Kasa Hareketleri · bu ay · pdf | 1.102 ms | yok | 1.105 ms | 1.579 MB |  |
| Rapor çıktısı: Kasa Hareketleri · bu ay · xlsx | 822 ms | yok | 829 ms | 1.579 MB |  |
| Ekran: giriş | 963 ms | yok | 1.455 ms | 1.579 MB |  |
| Ekran: Cari Listesi açılışı | 352 ms | yok | 125 ms | 1.579 MB |  |
| Ekran: Cari araması | 390 ms | yok | 108 ms | 1.579 MB |  |
| Ekran: Banka Hareketleri açılışı | 260 ms | yok | 90 ms | 1.579 MB |  |
| Yazım: cari tahsilat (nakit) | 54 ms | 1.000 ms | 61 ms | 1.579 MB |  |
| Yazım: cari tahsilat (havale) | 38 ms | 1.000 ms | 39 ms | 1.579 MB |  |
| Yazım: cari ödeme (nakit) | 100 ms | 1.000 ms | 101 ms | 1.579 MB |  |
| Yazım: Banka Fişi (masraf) | 31 ms | 1.000 ms | 34 ms | 1.579 MB |  |
| Yazım: Banka Fişi (masraf), ana hesap (en kalabalık hesap) | 31 ms | 1.000 ms | 40 ms | 1.579 MB |  |
| Yazım: bankalar arası transfer | 40 ms | 1.000 ms | 44 ms | 1.579 MB |  |
| Yazım: satış faturası (peşin) | 28 ms | 1.000 ms | 28 ms | 1.579 MB |  |
| Elle yedek (Tüm Şirketler) | 2.022 ms | yok | 2.024 ms | 1.579 MB |  |
| Mutabakat Testi (001) | 3.590 ms | yok | 3.592 ms | 1.579 MB |  |
| Mutabakat Testi (002) | 1.005 ms | yok | 1.016 ms | 1.579 MB |  |
| Programın açılışı (5 Ocak, devirden önce) | 6.478 ms | yok | — | 797 MB |  |
| Devir hazırlığı: 1 taslak fatura silme (002) | 9 ms | yok | 15 ms | 811 MB |  |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (002) | 1.323 ms | yok | 217 ms | 821 MB |  |
| Devir ön denetimi (002) | 1.028 ms | 600 sn | 13 ms | 943 MB |  |
| Devir (002) | 4.028 ms | 600 sn | 199 ms | 1.087 MB |  |
| Devir hazırlığı: 1 taslak fatura silme (001) | 16 ms | yok | 16 ms | 1.087 MB |  |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (001) | 11,6 sn | yok | 1.825 ms | 1.965 MB |  |
| Devir ön denetimi (001) | 4.544 ms | 600 sn | 15 ms | 1.965 MB |  |
| Devir (001) | 30,3 sn | 600 sn | 1.751 ms | 1.965 MB |  |
| Programın açılışı (devirden sonra) | 3.705 ms | yok | — | 279 MB |  |
| Mutabakat Testi (002, devirden sonra) | 31 ms | yok | 40 ms | 295 MB |  |
| Mutabakat Testi (001, devirden sonra) | 143 ms | yok | 146 ms | 322 MB |  |

Ölçülemeyen satır: 0 / 61


## Yük

### 10 kullanıcı, 1200 sn, 3 pencere, yedekleme sırasında

İstek 10.857 (5,9 / sn) · başarılı yazım 358 · 5xx 0 · kopan 0 (boşta kapanan bağlantıda yinelenen 4) · beklenen 409 {} · olay döngüsü en çok 1.258 ms · en çok bellek 2.176 MB

Bütün aşamalar birlikte (hızı aşamalardan okuyun):

| İşlem | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Açılış: vadeler | 10 | 90 ms | 758 ms | 758 ms |
| Banka penceresi: özet | 157 | 594 ms | 4.006 ms | 5.297 ms |
| Banka penceresi: hesaplar | 157 | 607 ms | 4.017 ms | 7.162 ms |
| Banka penceresi: ödeme planları | 157 | 607 ms | 4.241 ms | 7.283 ms |
| Banka penceresi: son hareketler | 157 | 820 ms | 6.358 ms | 11,6 sn |
| Banka Hareketleri | 157 | 93 ms | 3.807 ms | 5.107 ms |
| Banka Hareketleri: fiş bilgisi | 157 | 94 ms | 3.807 ms | 5.107 ms |
| Banka Hareketleri: POS | 157 | 94 ms | 3.808 ms | 10,5 sn |
| Cari penceresi | 320 | 1.147 ms | 3.945 ms | 5.560 ms |
| Stok uyarıları | 320 | 1.256 ms | 4.112 ms | 5.922 ms |
| Cari arama | 320 | 716 ms | 3.792 ms | 6.618 ms |
| Cari kartı | 320 | 306 ms | 2.638 ms | 5.328 ms |
| Cari kartı: faturalar | 320 | 381 ms | 3.115 ms | 5.934 ms |
| Dönem kilidi | 320 | 387 ms | 3.613 ms | 7.443 ms |
| Form: açık faturalar | 209 | 151 ms | 3.291 ms | 5.425 ms |
| Form: banka hesapları | 270 | 267 ms | 3.281 ms | 5.454 ms |
| Fatura formu: hesaplama | 45 | 17 ms | 2.731 ms | 3.282 ms |
| Bankalar arası transfer | 28 | 367 ms | 2.487 ms | 2.571 ms |
| Kayıttan sonra hareketler | 61 | 438 ms | 2.883 ms | 3.700 ms |
| Kayıttan sonra banka hesapları | 61 | 853 ms | 3.673 ms | 4.639 ms |
| Kayıttan sonra banka özeti | 61 | 946 ms | 3.813 ms | 5.200 ms |
| Arka plan: ana sayfa özeti | 217 | 1.846 ms | 3.910 ms | 7.487 ms |
| Arka plan: açık pencere | 3.910 | 1.708 ms | 3.419 ms | 8.059 ms |
| Arka plan: vadeler | 1.711 | 1.086 ms | 3.436 ms | 10,5 sn |
| Cari tahsilat (havale) | 99 | 211 ms | 3.686 ms | 5.619 ms |
| Kayıttan sonra kart | 247 | 695 ms | 3.613 ms | 6.089 ms |
| Kayıttan sonra faturalar | 247 | 909 ms | 3.933 ms | 12,1 sn |
| Kayıttan sonra liste | 247 | 1.226 ms | 4.671 ms | 14,8 sn |
| Satış faturası (peşin nakit) | 45 | 915 ms | 3.529 ms | 4.503 ms |
| Cari tahsilat (nakit) | 119 | 355 ms | 3.936 ms | 5.496 ms |
| Rapor açma | 31 | 1.132 ms | 5.950 ms | 6.067 ms |
| Cari ödeme (nakit) | 34 | 744 ms | 4.575 ms | 4.944 ms |
| Banka Hareketleri (hesap süzgeci) | 94 | 834 ms | 4.131 ms | 5.340 ms |
| Banka Fişi (masraf) | 33 | 429 ms | 2.458 ms | 3.338 ms |
| Rapor çıktısı (PDF) | 13 | 1.932 ms | 7.953 ms | 7.953 ms |
| Rapor çıktısı (Excel) | 16 | 2.441 ms | 9.112 ms | 9.112 ms |
| Aynı anda rapor (kasa-hareketleri) | 10 | 3.683 ms | 7.468 ms | 7.468 ms |
| Aynı anda rapor (banka-bakiye) | 10 | 983 ms | 1.839 ms | 1.839 ms |
| Aynı anda rapor (mizan) | 10 | 2.884 ms | 5.721 ms | 5.721 ms |

#### ASIL SONUÇ — insan hızı (bir iş ~30 sn), tarayıcısız

1.201 sn · en çok donma 7.256 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0 · 308 iş, bir işte beklenen toplam: ortanca 2.259 ms, 95. yüzdelik 9.159 ms, en çok 14,9 sn; 1 saniyenin altında %27,6

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Bankalar arası transfer | 18 | 0 | 2.199 ms | 9.587 ms | 9.587 ms |
| Cari tahsilat (havale) | 46 | 0 | 1.845 ms | 10,5 sn | 14,6 sn |
| Satış faturası (peşin nakit) | 31 | 0 | 3.553 ms | 10,6 sn | 10,9 sn |
| Cari tahsilat (nakit) | 54 | 0 | 3.458 ms | 8.561 ms | 14,7 sn |
| Cari ödeme (nakit) | 22 | 0 | 2.751 ms | 9.483 ms | 9.509 ms |
| Banka Hareketlerine bakma | 60 | 0 | 1.306 ms | 6.223 ms | 8.003 ms |
| Cariye bakma | 37 | 0 | 1.875 ms | 5.165 ms | 8.467 ms |
| Banka Fişi (masraf) | 22 | 0 | 2.613 ms | 8.983 ms | 14,9 sn |
| Rapor | 18 | 0 | 2.119 ms | 11,4 sn | 11,4 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Banka penceresi: özet | 102 | 166 ms | 2.268 ms | 5.297 ms |
| Banka penceresi: hesaplar | 102 | 175 ms | 2.821 ms | 7.162 ms |
| Banka penceresi: ödeme planları | 102 | 177 ms | 3.303 ms | 7.283 ms |
| Banka penceresi: son hareketler | 102 | 183 ms | 4.163 ms | 7.470 ms |
| Banka Hareketleri | 102 | 13 ms | 1.698 ms | 2.944 ms |
| Banka Hareketleri: fiş bilgisi | 102 | 14 ms | 1.699 ms | 2.944 ms |
| Banka Hareketleri: POS | 102 | 14 ms | 1.792 ms | 2.945 ms |
| Cari penceresi | 193 | 289 ms | 2.660 ms | 4.915 ms |
| Stok uyarıları | 193 | 307 ms | 2.834 ms | 4.927 ms |
| Cari arama | 193 | 138 ms | 2.693 ms | 6.618 ms |
| Cari kartı | 193 | 18 ms | 1.915 ms | 3.728 ms |
| Cari kartı: faturalar | 193 | 22 ms | 2.181 ms | 5.934 ms |
| Dönem kilidi | 193 | 22 ms | 2.507 ms | 6.490 ms |
| Form: açık faturalar | 125 | 17 ms | 908 ms | 5.136 ms |
| Form: banka hesapları | 165 | 133 ms | 2.228 ms | 5.100 ms |
| Fatura formu: hesaplama | 31 | 2 ms | 893 ms | 1.806 ms |
| Bankalar arası transfer | 18 | 15 ms | 2.571 ms | 2.571 ms |
| Kayıttan sonra hareketler | 40 | 14 ms | 1.902 ms | 2.993 ms |
| Kayıttan sonra banka hesapları | 40 | 442 ms | 2.812 ms | 3.450 ms |
| Kayıttan sonra banka özeti | 40 | 530 ms | 2.908 ms | 5.200 ms |
| Arka plan: ana sayfa özeti | 145 | 1.809 ms | 2.801 ms | 7.487 ms |
| Arka plan: açık pencere | 2.684 | 1.645 ms | 2.847 ms | 8.059 ms |
| Arka plan: vadeler | 1.163 | 805 ms | 2.754 ms | 6.631 ms |
| Cari tahsilat (havale) | 46 | 28 ms | 2.499 ms | 3.401 ms |
| Kayıttan sonra kart | 153 | 15 ms | 2.839 ms | 6.089 ms |
| Kayıttan sonra faturalar | 153 | 27 ms | 3.076 ms | 6.091 ms |
| Kayıttan sonra liste | 153 | 450 ms | 3.658 ms | 6.845 ms |
| Satış faturası (peşin nakit) | 31 | 146 ms | 1.736 ms | 2.179 ms |
| Cari tahsilat (nakit) | 54 | 117 ms | 1.726 ms | 5.496 ms |
| Rapor açma | 20 | 860 ms | 3.373 ms | 6.067 ms |
| Cari ödeme (nakit) | 22 | 141 ms | 2.042 ms | 2.933 ms |
| Banka Hareketleri (hesap süzgeci) | 60 | 126 ms | 3.132 ms | 5.229 ms |
| Banka Fişi (masraf) | 22 | 27 ms | 1.929 ms | 2.027 ms |
| Rapor çıktısı (PDF) | 7 | 1.445 ms | 7.953 ms | 7.953 ms |
| Rapor çıktısı (Excel) | 11 | 1.105 ms | 5.296 ms | 5.296 ms |

#### Herkes aynı anda aynı iş

41 sn · en çok donma 6.526 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0 · 80 iş, bir işte beklenen toplam: ortanca 314 ms, 95. yüzdelik 5.645 ms, en çok 7.468 ms; 1 saniyenin altında %72,5

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Aynı anda tahsilat | 50 | 0 | 195 ms | 360 ms | 435 ms |
| Aynı anda rapor (kasa-hareketleri, bu ay) | 10 | 0 | 3.683 ms | 7.468 ms | 7.468 ms |
| Aynı anda rapor (banka-bakiye, bu ay) | 10 | 0 | 983 ms | 1.839 ms | 1.839 ms |
| Aynı anda rapor (mizan, bu ay) | 10 | 0 | 2.884 ms | 5.721 ms | 5.721 ms |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari tahsilat (havale) | 25 | 192 ms | 347 ms | 420 ms |
| Cari tahsilat (nakit) | 25 | 219 ms | 360 ms | 435 ms |
| Aynı anda rapor (kasa-hareketleri) | 10 | 3.683 ms | 7.468 ms | 7.468 ms |
| Aynı anda rapor (banka-bakiye) | 10 | 983 ms | 1.839 ms | 1.839 ms |
| Aynı anda rapor (mizan) | 10 | 2.884 ms | 5.721 ms | 5.721 ms |

#### SINIR ÖLÇÜMÜ (bir iş ~5 sn; ofisin hızı DEĞİLDİR)

305 sn · en çok donma 4.142 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0 · 189 iş, bir işte beklenen toplam: ortanca 11,3 sn, 95. yüzdelik 17,7 sn, en çok 22,1 sn; 1 saniyenin altında %1,1

| İş (yolun bütün istekleri) | Adet | Başarısız | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|---|
| Banka Fişi (masraf) | 11 | 0 | 13 sn | 18 sn | 18 sn |
| Cari tahsilat (havale) | 28 | 0 | 13,8 sn | 18,2 sn | 20,6 sn |
| Cariye bakma | 29 | 0 | 7.469 ms | 10,7 sn | 11,8 sn |
| Satış faturası (peşin nakit) | 14 | 0 | 13,1 sn | 19,8 sn | 19,8 sn |
| Banka Hareketlerine bakma | 34 | 0 | 7.899 ms | 13,7 sn | 22,1 sn |
| Rapor | 11 | 0 | 6.710 ms | 11,9 sn | 11,9 sn |
| Cari tahsilat (nakit) | 40 | 0 | 13,7 sn | 18,7 sn | 20 sn |
| Cari ödeme (nakit) | 12 | 0 | 13,6 sn | 17,6 sn | 17,6 sn |
| Bankalar arası transfer | 10 | 0 | 10,3 sn | 14,1 sn | 14,1 sn |

| Tek istek | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari penceresi | 127 | 2.546 ms | 4.326 ms | 5.560 ms |
| Stok uyarıları | 127 | 2.548 ms | 4.634 ms | 5.922 ms |
| Banka penceresi: özet | 55 | 2.352 ms | 4.273 ms | 4.850 ms |
| Banka penceresi: hesaplar | 55 | 2.426 ms | 4.285 ms | 4.861 ms |
| Banka penceresi: ödeme planları | 55 | 2.436 ms | 4.285 ms | 4.861 ms |
| Banka penceresi: son hareketler | 55 | 2.991 ms | 8.585 ms | 11,6 sn |
| Cari arama | 127 | 2.067 ms | 4.501 ms | 5.672 ms |
| Cari kartı | 127 | 965 ms | 3.017 ms | 5.328 ms |
| Cari kartı: faturalar | 127 | 1.700 ms | 3.966 ms | 5.767 ms |
| Dönem kilidi | 127 | 1.916 ms | 4.170 ms | 7.443 ms |
| Form: banka hesapları | 105 | 1.505 ms | 4.015 ms | 5.454 ms |
| Form: açık faturalar | 84 | 1.144 ms | 3.753 ms | 5.425 ms |
| Banka Hareketleri | 55 | 2.191 ms | 4.317 ms | 5.107 ms |
| Banka Hareketleri: fiş bilgisi | 55 | 2.192 ms | 4.318 ms | 5.107 ms |
| Banka Hareketleri: POS | 55 | 2.192 ms | 4.318 ms | 10,5 sn |
| Fatura formu: hesaplama | 14 | 666 ms | 3.282 ms | 3.282 ms |
| Rapor açma | 11 | 2.520 ms | 5.950 ms | 5.950 ms |
| Banka Fişi (masraf) | 11 | 1.135 ms | 3.338 ms | 3.338 ms |
| Cari tahsilat (havale) | 28 | 2.095 ms | 4.463 ms | 5.619 ms |
| Kayıttan sonra hareketler | 21 | 2.296 ms | 3.259 ms | 3.700 ms |
| Kayıttan sonra kart | 94 | 2.326 ms | 4.115 ms | 5.694 ms |
| Kayıttan sonra banka hesapları | 21 | 2.874 ms | 4.444 ms | 4.639 ms |
| Kayıttan sonra banka özeti | 21 | 2.967 ms | 4.537 ms | 4.729 ms |
| Kayıttan sonra faturalar | 94 | 2.820 ms | 4.711 ms | 12,1 sn |
| Kayıttan sonra liste | 94 | 3.195 ms | 5.838 ms | 14,8 sn |
| Arka plan: açık pencere | 1.226 | 2.102 ms | 3.779 ms | 5.910 ms |
| Satış faturası (peşin nakit) | 14 | 2.285 ms | 4.503 ms | 4.503 ms |
| Arka plan: ana sayfa özeti | 72 | 2.578 ms | 4.079 ms | 4.271 ms |
| Arka plan: vadeler | 548 | 2.061 ms | 4.002 ms | 10,5 sn |
| Banka Hareketleri (hesap süzgeci) | 34 | 2.667 ms | 4.744 ms | 5.340 ms |
| Rapor çıktısı (Excel) | 5 | 3.356 ms | 9.112 ms | 9.112 ms |
| Cari tahsilat (nakit) | 40 | 1.877 ms | 4.043 ms | 4.110 ms |
| Rapor çıktısı (PDF) | 6 | 3.048 ms | 7.885 ms | 7.885 ms |
| Cari ödeme (nakit) | 12 | 3.469 ms | 4.944 ms | 4.944 ms |
| Bankalar arası transfer | 10 | 623 ms | 2.487 ms | 2.487 ms |

#### Gerçek ekranlar, 30 kişi durmuşken

303 sn · en çok donma 1.258 ms · 30 sn'yi aşan istek (ekranda “Sunucu zamanında yanıt vermedi”) 0

| Rapor · dönem | Açılış | Satır | En büyük yanıt | En uzun |
|---|---|---|---|---|
| banka-bakiye · bu ay · xlsx | 2 | — | 6 KB | 2.441 ms |
| banka-bakiye · bu ay | 2 | 12 | 3 KB | 2.359 ms |
| banka-hareket · bu ay · pdf | 1 | — | 346 KB | 4.603 ms |
| banka-hareket · bu ay | 1 | 2.362 | 38 KB | 5.950 ms |
| banka-pos-hareketleri · bu ay · xlsx | 1 | — | 91 KB | 3.006 ms |
| banka-pos-hareketleri · bu ay | 1 | 2.416 | 32 KB | 2.520 ms |
| banka-pos-hareketleri · bu yıl · xlsx | 1 | — | 1.530 KB | 9.112 ms |
| banka-pos-hareketleri · bu yıl | 1 | 43.233 | 33 KB | 1.939 ms |
| banka-pos-hareketleri · bugün · pdf | 1 | — | 34 KB | 290 ms |
| banka-pos-hareketleri · bugün · xlsx | 1 | — | 7 KB | 1.055 ms |
| banka-pos-hareketleri · bugün | 3 | 3 | 11 KB | 1.065 ms |
| bilanco · bu yıl · xlsx | 1 | — | 8 KB | 3.356 ms |
| bilanco · bu yıl | 1 | 64 | 11 KB | 5.658 ms |
| bilanco · bugün · pdf | 2 | — | 45 KB | 7.885 ms |
| bilanco · bugün | 2 | 64 | 11 KB | 4.658 ms |
| cari-ekstre · bu ay · pdf | 1 | — | 32 KB | 3.048 ms |
| cari-ekstre · bu ay · xlsx | 1 | — | 5 KB | 4.854 ms |
| cari-ekstre · bu ay | 2 | 1 | 2 KB | 1.837 ms |
| cari-ekstre · bu yıl · pdf | 1 | — | 37 KB | 1.344 ms |
| cari-ekstre · bu yıl | 1 | 48 | 6 KB | 16 ms |
| cari-tahsilat · bu yıl · xlsx | 1 | — | 16 KB | 97 ms |
| cari-tahsilat · bu yıl | 1 | 314 | 20 KB | 90 ms |
| defter-mutabakati · bugün · pdf | 1 | — | 43 KB | 1.932 ms |
| defter-mutabakati · bugün · xlsx | 1 | — | 8 KB | 5.296 ms |
| defter-mutabakati · bugün | 2 | 100 | 9 KB | 6.067 ms |
| fatura-satis · bu ay · pdf | 1 | — | 53 KB | 1.385 ms |
| fatura-satis · bu ay | 1 | 122 | 25 KB | 2.328 ms |
| fatura-satis · bu yıl · pdf | 2 | — | 3.006 KB | 7.953 ms |
| fatura-satis · bu yıl · xlsx | 1 | — | 954 KB | 1.105 ms |
| fatura-satis · bu yıl | 3 | 16.653 | 41 KB | 860 ms |
| gelir-tablosu · bu ay · xlsx | 1 | — | 7 KB | 3.545 ms |
| gelir-tablosu · bu ay | 1 | 36 | 6 KB | 1.310 ms |
| hesap-mizani · bugün · pdf | 1 | — | 39 KB | 1.470 ms |
| hesap-mizani · bugün | 1 | 33 | 4 KB | 1.399 ms |
| kasa-hareketleri · bugün · xlsx | 1 | — | 6 KB | 650 ms |
| kasa-hareketleri · bugün | 1 | 19 | 3 KB | 90 ms |
| mizan · bu yıl · pdf | 1 | — | 65 KB | 1.445 ms |
| mizan · bu yıl | 2 | 314 | 24 KB | 743 ms |
| mizan · bugün · pdf | 1 | — | 212 KB | 820 ms |
| mizan · bugün | 1 | 2.014 | 23 KB | 736 ms |
| yevmiye · bu ay · xlsx | 1 | — | 283 KB | 1.177 ms |
| yevmiye · bu ay | 1 | 12.128 | 15 KB | 943 ms |
| yevmiye · bu yıl · xlsx | 1 | — | 5.181 KB | 4.028 ms |
| yevmiye · bu yıl | 1 | 226.665 | 15 KB | 3.373 ms |
| yevmiye · bugün · xlsx | 2 | — | 13 KB | 2.831 ms |
| yevmiye · bugün | 2 | 288 | 16 KB | 1.132 ms |

| Ekran (gerçek Chromium) | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari: tuş → harf | 292 | 3 ms | 12 ms | 100 ms |
| Cari arama sonucu | 73 | 549 ms | 1.030 ms | 1.456 ms |
| Banka Hareketleri hesap süzgeci | 0 | — | — | — |
| Daha Fazla Göster | 0 | — | — | — |
| Masraf Kaydet → listede | 0 | — | — | — |
| Başkasının kaydı → açık listede | 0 | — | — | — |
| Raporlar penceresi açılışı | 45 | 1.457 ms | 1.792 ms | 2.118 ms |
| Banka Bakiye Raporu ön izleme | 45 | 868 ms | 1.059 ms | 1.474 ms |
| PDF | 45 | 492 ms | 734 ms | 792 ms |
| Excel | 45 | 480 ms | 886 ms | 967 ms |

- Yedek (otomatik (zamanlayıcı turu)): 2.021 ms; 001 - Şirket 1: integrity_check ok, 100.398 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 12.040 para satırı
- Yedek (elle (Şimdi Yedek Al — Tüm Şirketler)): 2.320 ms; 001 - Şirket 1: integrity_check ok, 100.448 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 12.056 para satırı

Doğruluk: 59 / 59 denetim geçti

Ekran olayları (1): banka döngüsü: page.waitForSelector: Timeout 300000ms exceeded.
Call log:
  - waiting for locator('.hof-bank-modal .hof-bank-moves tbody tr[data-event]') to be visible


Açık listede kayıt hâli: kendi [], başkası []
