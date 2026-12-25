# Büyük yük testi — özet

## Veri üretimi (programın API'sinden)

Para satırı: 001 10.442, 002 1.636

| Parça | Yazım (001 / 002) | Üretim | Toplam | Açılış | En çok bellek | 001 satır |
|---|---|---|---|---|---|---|
| 1 | 947 / 744 | 0 dk | 2 dk | 638 ms | 399 MB | 2.259 |
| 2 | 5.000 / 0 | 1 dk | 1 dk | 735 ms | 424 MB | 10.442 |

## Tek kullanıcı

Veri 41 MB · makine {"yuk":"1.17 1.42 1.66 1/184 6053","bosBellekGB":14.4,"bosDiskGB":13.4}

| Ölçüm | Süre | Bütçe | En çok donma | En çok bellek |
|---|---|---|---|---|
| Programın açılışı | 1.437 ms | yok | — | 224 MB |
| Cari Listesi (ilk sayfa) | 61 ms | yok | 62 ms | 240 MB |
| Cari Listesi (ikinci açılış) | 25 ms | yok | 25 ms | 240 MB |
| Cari arama | 14 ms | 1.000 ms | 17 ms | 240 MB |
| Banka Hareketleri (ilk sayfa) | 21 ms | 1.000 ms | 23 ms | 241 MB |
| Banka Hareketleri (ana hesap) | 12 ms | 1.000 ms | 13 ms | 241 MB |
| Banka Hareketleri'nde arama | 15 ms | 1.000 ms | 16 ms | 241 MB |
| Kasa (bu yıl) | 118 ms | yok | 103 ms | 248 MB |
| Gelir Tablosu | 402 ms | yok | 13 ms | 338 MB |
| Bilanço | 508 ms | yok | 14 ms | 342 MB |
| Büyük Defter (100 Kasa, bu yıl) | 361 ms | yok | 26 ms | 342 MB |
| Banka Bakiye Raporu | 199 ms | yok | 10 ms | 342 MB |
| Ekran: giriş | 1.240 ms | yok | 265 ms | 342 MB |
| Ekran: Cari Listesi açılışı | 194 ms | yok | 24 ms | 342 MB |
| Ekran: Cari araması | 338 ms | yok | 32 ms | 342 MB |
| Ekran: Banka Hareketleri açılışı | 489 ms | yok | 45 ms | 342 MB |
| Yazım: cari tahsilat (nakit) | 40 ms | 1.000 ms | 48 ms | 342 MB |
| Yazım: cari tahsilat (havale) | 25 ms | 1.000 ms | 27 ms | 342 MB |
| Yazım: cari ödeme (nakit) | 32 ms | 1.000 ms | 35 ms | 342 MB |
| Yazım: Banka Fişi (masraf) | 19 ms | 1.000 ms | 19 ms | 342 MB |
| Yazım: Banka Fişi (masraf), ana hesap (en kalabalık hesap) | 15 ms | 1.000 ms | 16 ms | 342 MB |
| Yazım: bankalar arası transfer | 21 ms | 1.000 ms | 21 ms | 342 MB |
| Yazım: satış faturası (peşin) | 35 ms | 1.000 ms | 36 ms | 342 MB |
| Elle yedek (Tüm Şirketler) | 144 ms | yok | 146 ms | 342 MB |
| Mutabakat Testi (001) | 496 ms | yok | 498 ms | 342 MB |
| Mutabakat Testi (002) | 308 ms | yok | 308 ms | 342 MB |
| Programın açılışı (5 Ocak, devirden önce) | 1.407 ms | yok | — | 223 MB |
| Devir hazırlığı: 1 taslak fatura silme (002) | 11 ms | yok | 14 ms | 284 MB |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (002) | 422 ms | yok | 77 ms | 296 MB |
| Devir ön denetimi (002) | 518 ms | 600 sn | 14 ms | 381 MB |
| Devir (002) | 1.520 ms | 600 sn | 48 ms | 432 MB |
| Devir hazırlığı: 1 taslak fatura silme (001) | 10 ms | yok | 16 ms | 432 MB |
| Devir hazırlığı: 2026 KDV mahsubu, Sırayla Mahsup Et (001) | 1.762 ms | yok | 285 ms | 511 MB |
| Devir ön denetimi (001) | 1.018 ms | 600 sn | 13 ms | 622 MB |
| Devir (001) | 4.552 ms | 600 sn | 115 ms | 738 MB |
| Programın açılışı (devirden sonra) | 763 ms | yok | — | 144 MB |
| Mutabakat Testi (002, devirden sonra) | 45 ms | yok | 47 ms | 197 MB |
| Mutabakat Testi (001, devirden sonra) | 61 ms | yok | 61 ms | 199 MB |

Ölçülemeyen satır: 0 / 38


## Yük

### 30 kullanıcı, 60 sn, 3 pencere, yedekleme sırasında

İstek 1.341 (20,7 / sn) · başarılı yazım 685 · 5xx 0 · kopan 0 (boşta kapanan bağlantıda yinelenen 0) · beklenen 409 {"cash-negative":36} · olay döngüsü en çok 741 ms · en çok bellek 756 MB

| İşlem | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari tahsilat (nakit) | 181 | 205 ms | 603 ms | 853 ms |
| Rapor açma | 236 | 481 ms | 1.185 ms | 2.031 ms |
| Cari arama | 206 | 219 ms | 585 ms | 835 ms |
| Banka Hareketleri listesi | 178 | 193 ms | 593 ms | 784 ms |
| Cari tahsilat (havale) | 135 | 188 ms | 646 ms | 853 ms |
| Satış faturası (peşin nakit) | 134 | 187 ms | 596 ms | 801 ms |
| Banka Fişi (masraf) | 84 | 200 ms | 718 ms | 806 ms |
| Cari ödeme (nakit) | 96 | 197 ms | 693 ms | 798 ms |
| Bankalar arası transfer | 91 | 232 ms | 597 ms | 699 ms |

| Ekran (gerçek Chromium) | Adet | Ortanca | 95. yüzdelik | En çok |
|---|---|---|---|---|
| Cari: tuş → harf | 60 | 5 ms | 40 ms | 67 ms |
| Cari arama sonucu | 15 | 452 ms | 886 ms | 886 ms |
| Banka Hareketleri hesap süzgeci | 12 | 86 ms | 753 ms | 753 ms |
| Daha Fazla Göster | 12 | 436 ms | 1.474 ms | 1.474 ms |
| Masraf Kaydet → listede | 6 | 1.061 ms | 2.152 ms | 2.152 ms |
| Başkasının kaydı → açık listede | 6 | 911 ms | 1.558 ms | 1.558 ms |
| Raporlar penceresi açılışı | 9 | 1.179 ms | 2.705 ms | 2.705 ms |
| Banka Bakiye Raporu ön izleme | 9 | 979 ms | 2.724 ms | 2.724 ms |
| PDF | 9 | 653 ms | 873 ms | 873 ms |
| Excel | 9 | 765 ms | 1.749 ms | 1.749 ms |

- Yedek (otomatik (zamanlayıcı turu)): 136 ms; 001 - Şirket 1: integrity_check ok, 10.592 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 1.670 para satırı
- Yedek (elle (Şimdi Yedek Al — Tüm Şirketler)): 586 ms; 001 - Şirket 1: integrity_check ok, 10.831 para satırı · 002 - Ölçek İkinci Şirket: integrity_check ok, 1.707 para satırı

Doğruluk: 56 / 56 denetim geçti


Açık listede kayıt hâli: kendi [], başkası ["göründü","göründü","göründü","göründü","göründü","göründü"]
