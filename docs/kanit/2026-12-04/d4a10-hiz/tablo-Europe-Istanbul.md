## Europe-Istanbul — yük eski 1.07 1.13 1.45 / yeni 0.64 0.97 1.62; sonda 1.22 1.17 1.34 / 1.14 1.15 1.47
| yol | eski ms | yeni ms | yanıt özeti eski = yeni |
|---|---|---|---|
| devirsiz hesapMizani | 2549 | 2749 | AYNI (satır 34 / 34) |
| devirsiz yevmiyeAralik | 1656 | 1643 | AYNI (satır 0 / 0) |
| devirsiz cariMizani | 1229 | 1504 | AYNI (satır 1484 / 1484) |
| devirsiz cariEkstre | 159 | 164 | AYNI (satır 97 / 97) |
| devirsiz mutabakat | 14744 | 15792 | AYNI (satır None / None) |
| devirsiz cariListesi | 715 | 759 | AYNI (satır None / None) |
| devirsiz cariTahsilat | 1225 | 1669 | AYNI (satır 200 / 200) |
| devirsiz taksitTahsilat | 149 | 206 | AYNI (satır 200 / 200) |
| devirsiz vadeTakip | 579 | 628 | AYNI (satır 5000 / 5000) |
| devirsiz cariMizaniKasim | 1279 | 1197 | AYNI (satır 1484 / 1484) |
| onIzleme1Ms | 16501 | 16110 | — |
| onIzleme2Ms | 17888 | 16754 | — |
| dryMs | 50868 | 47487 | — |
| onIzleme3Ms | 15798 | 16811 | — |
| takasMs | 49748 | 51484 | — |
| yeniYilMutabakatMs | 2472 | 2486 | — |
| yeni yıl hesapMizaniMs | 1094 | 1182 | — |

DÖNGÜ (olay döngüsü en çok, ms):
  devirsiz-cariEkstre: 156 / 163
  devirsiz-cariListesi: 0 / 0
  devirsiz-cariMizani: 0 / 1501
  devirsiz-cariMizaniKasim: 1276 / 1193
  devirsiz-cariTahsilat: 1224 / 1667
  devirsiz-hesapMizani: 2546 / 2747
  devirsiz-mutabakat: 0 / 0
  devirsiz-taksitTahsilat: 0 / 0
  devirsiz-vadeTakip: 0 / 610
  devirsiz-yevmiyeAralik: 1656 / 0
  evrakCiro: 0 / 0
  evrakKarsiliksiz: 0 / 0
  evrakTahsil: 2357 / 0
  evrakVade: 0 / 76
  kuruKosu: 375 / 331
  onIzleme1: 165 / 184
  onIzleme2: 247 / 152
  onIzleme3: 168 / 257
  takas: 322 / 353
  yeniCariMizani: 0 / 0
  yeniHesapMizani: 1091 / 1178
  yeniTurDegistir: 0 / 0
  yeniYevmiye: 0 / 593
  yeniYilMutabakat: 0 / 0

ön izleme 1 durdurur kodları eski / yeni: ['kdv-mahsup-yapilmamis'] ['kdv-mahsup-yapilmamis']
ön izleme 1 uyarır kodları eski / yeni: ['aralik-mahsubu', 'yeniden-baslatma', 'erken-devir'] ['onceki-yil-kdv-mahsubu', 'aralik-mahsubu', 'yeniden-baslatma', 'erken-devir']
YENİ KDV DURDURUR ne oldu: Ocak 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 714.107,07 TL, İndirilecek KDV 729.322,92 TL); Şubat 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 282.562,29 TL, İndirilecek KDV 435.252,96 TL); Mart 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 264.338,10 TL, İndirilecek KDV 633.001,23 TL); ve 7 ay daha (tam liste Devir Raporu'nun ayrıntısında).
  ne yapmalı: ['Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile mahsubu yapılmamış 10 ayı, ilki Ocak 2026 ve sonuncusu Ekim 2026 olmak üzere en eskiden başlayarak sırayla mahsup edin, sonra devri yeniden başlatın.']
YENİ UYARI baslik: Önceki Yıl KDV Mahsubu Yapılmamış
YENİ UYARI neOldu: 2022, 2023, 2024 ve 2025 yıllarında KDV mahsubu yapılmamış 39 ay var — 2022: 3 ay (Hesaplanan KDV 1.366.714,18 TL, İndirilecek KDV 1.051.359,92 TL); 2023: 12 ay (Hesaplanan KDV 3.862.676,48 TL, İndirilecek KDV 6.707.753,52 TL); 2024: 12 ay (Hesaplanan KDV 3.967.359,97 TL, İndirilecek KDV 6.765.074,36 TL); 2025: 12 ay (Hesaplanan KDV 4.013.688,78 TL, İndirilecek KDV 6.962.364,99 TL). Aylar: Ekim 2022 (Hesaplanan KDV 26.961,74 TL, İndirilecek KDV 178.216,22 TL); Kasım 2022 (Hesaplanan KDV 1.191.320,26 TL, İndirilecek KDV 530.774,14 TL); Aralık 2022 (Hesaplanan KDV 148.432,18 TL, İndirilecek KDV 342.369,56 TL); ve 36 ay daha (tam liste Devir Raporu'nun ayrıntısında).
YENİ UYARI neden: Önceki yılların mahsupsuz ayları devri durdurmaz: 191 / 391 / 190 / 360 bakiyeleri bugünkü gibi dönemleriyle birlikte açılış olarak yeni yıla devreder; yeni yılın KDV Özeti'nde 'Önceki Dönemden Devreden' satırı devir yapılmamış dosyadakinden farklı görünebilir (hesap bakiyeleri aynıdır).
YENİ UYARI neYapmali: ['Bu ayların vergisi program dışında ödendiyse bir şey yapmanız gerekmez; devir sürer.', 'Mahsup etmek isterseniz devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile en eski aydan başlayarak sırayla mahsup edin.']
YENİ UYARI nereye: Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur
ESKİ KDV DURDURUR ne oldu: Ekim 2022 KDV mahsubu yapılmamış (Hesaplanan KDV 26.961,74 TL, İndirilecek KDV 178.216,22 TL); Kasım 2022 KDV mahsubu yapılmamış (Hesaplanan KDV 1.191.320,26 TL, İndirilecek KDV 530.774,14 TL); Aralık 2022 KDV mahsubu yapılmamış (Hesaplanan KDV 148.432,18 TL, İndirilecek KDV 342.369,56 TL); ve 46 ay daha (tam liste Devir Raporu'nun ayrıntısında).
kuru koşu kırmızı eski / yeni: [] []
yeni yıl Mutabakat eski / yeni: {'toplam': 92, 'yesil': 92, 'kirmizi': []} {'toplam': 92, 'yesil': 92, 'kirmizi': []}
yeni yıl Cari Mizanı toplamı eski / yeni: {"opening": 0, "debit": 637499115.99, "credit": 752063741.92, "closing": -114564625.93, "openingDebtor": 0, "openingCreditor": 0, "closingDebtor": 165539711.57, "closingCreditor": 280104337.5, "count": 1484} / {"opening": -114564625.93, "debit": 0, "credit": 0, "closing": -114564625.93, "openingDebtor": 165539711.57, "openingCreditor": 280104337.5, "closingDebtor": 165539711.57, "closingCreditor": 280104337.5, "count": 1484}
evrak yazımları eski: {"adet": 4, "yazimlar": [{"tag": "evrakVade", "status": 200, "ms": 2270, "kapi": "evrak bazında eski sapma", "hata": ""}, {"tag": "evrakTahsil", "status": 200, "ms": 2357, "kapi": "evrak bazında eski sapma", "hata": ""}, {"tag": "evrakCiro", "status": 200, "ms": 1928, "kapi": "evrak bazında eski sapma", "hata": ""}, {"tag": "evrakKarsiliksiz", "status": 200, "ms": 2266, "kapi": "evrak bazında eski sapma", "hata": ""}]}
evrak yazımları yeni: {"adet": 4, "yazimlar": [{"tag": "evrakVade", "status": 200, "ms": 78, "kapi": "temiz", "hata": ""}, {"tag": "evrakTahsil", "status": 200, "ms": 75, "kapi": "temiz", "hata": ""}, {"tag": "evrakCiro", "status": 200, "ms": 71, "kapi": "temiz", "hata": ""}, {"tag": "evrakKarsiliksiz", "status": 200, "ms": 63, "kapi": "temiz", "hata": ""}]}
yeni yıl Hesap Mizanı farklı hesaplar: []
