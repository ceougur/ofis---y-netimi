# Kendi hesabım — şirket 001, 2026 verisi ve 31.12.2026 kapanış beklentisi

Program kodu görülmeden, girilen işlemlerden elle hesaplandı (mali müşavir ajanı, 11.12.2026).
Veri ekrandan keşfedilen kullanıcı uçlarıyla (kara kutu API) girildi; sahte saat 31.12.2026 10:00.

## Girilen işlemler

| Tarih | İşlem | Tutar (KDV dahil) | Ödeme |
|---|---|---|---|
| 05.01 | Epsilon — hizmet satışı 50.000 + %20 | 60.000 | Havale 60.000 |
| 05.01 | Ofis Kira — kira gideri 5.000 + %20 (770) | 6.000 | Havale 6.000 |
| 10.01 | Alfa — hizmet 1.000 + %20 | 1.200 | Açık, vade 10.02 |
| 15.01 | Gama — 10 Dizüstü × 2.000 + %20 (stoğa) | 24.000 | Havale 14.000, kalan açık |
| 10.02 | Alfa — hizmet 1.000 + %20 | 1.200 | Nakit 100, Havale 200, POS 300, Çek C-0001 400 (vade 10.05), kalan 200 açık |
| 20.02 | Mehmet Yılmaz (1) — 3 Dizüstü × 3.000 + %20 | 10.800 | Nakit |
| 25.02 | Mehmet Yılmaz (1) — satıştan iade 1 × 3.000 + %20 | 3.600 | Açık (cari alacaklı) |
| 10.03 | Mehmet Yılmaz (2) — 2 Dizüstü × 3.000 + %20 | 7.200 | 3 taksit (ilki 10.04) |
| 15.03 | Alfa — tahsilat (otomatik, en eski vade) | 1.200 | Nakit |
| 20.03 | Gama — alıştan iade 1 × 2.000 + %20 | 2.400 | Açık (borçtan düşer) |
| 05.04 / 05.07 / 05.10 | Ofis Kira — kira 5.000 + %20 | 3 × 6.000 | Havale |
| 12.04 | Delta — kırtasiye 1.000 + %10 (770) | 1.100 | Nakit |
| 11.05 | Çek C-0001 bankadan tahsil | 400 | Banka |
| 10.06 | Epsilon — hizmet 10.000 + %20 | 12.000 | POS 7.000, Çek C-0002 5.000 (vade 15.02.2027) |
| 30.06 | Gama — ödeme | 5.000 | Havale |
| 15.07 | Epsilon — hizmet 1.000 + %10 | 1.100 | Açık, vade 15.08 |
| 15.09 | Mehmet Yılmaz (1) — hizmet 1.000 + %1 | 1.010 | Nakit |
| 10.10 | Alfa — 2 Dizüstü × 3.000 + %20 | 7.200 | Açık, vade 10.11 |
| 15.11 | Gama — 5 Dizüstü × 2.000 + %20 | 12.000 | Verilen çek V-0001 (vade 01.03.2027) |
| 30.11 | Dönem Kilidi — Son Kapalı Gün 30.11.2026 | | |
| 10.12 | Beta — hizmet 10.000 KDV dahil (%20) — UZMAN KABUL TESTİ | 10.000 | Havale 4.000, kalan 6.000 açık, vade 20.01.2027 |
| 15.12 | Epsilon — Şüpheli Alacağa Al (İcra) | 1.100 | |
| 31.12 | Alfa — hizmet 2.000 + %20 | 2.400 | POS (valör 1 iş günü → bankaya 2027'de geçer) |
| Ocak–Kasım | KDV Mahsup Fişi her ay | | |

POS komisyonu %2 (tek çekim, BSMV dahil).

## KDV (aylık; kendi hesap = programın mahsup fişi)

| Ay | Hesaplanan | İndirilecek | Devreden giren | Ödenecek / Devreden |
|---|---|---|---|---|
| Ocak | 10.200 | 5.000 | 0 | Ödenecek 5.200 |
| Şubat | 2.000 | 600 (satış iadesi KDV'si 191) | 0 | Ödenecek 1.400 |
| Mart | 1.600 (alış iadesi KDV'si 391'e) | 0 | 0 | Ödenecek 1.600 |
| Nisan | 0 | 1.100 | 0 | Devreden 1.100 |
| Mayıs | 0 | 0 | 1.100 | Devreden 1.100 |
| Haziran | 2.000 | 0 | 1.100 | Ödenecek 900 |
| Temmuz | 100 | 1.000 | 0 | Devreden 900 |
| Ağustos | 0 | 0 | 900 | Devreden 900 |
| Eylül | 10 | 0 | 900 | Devreden 890 |
| Ekim | 1.200 | 1.000 | 890 | Devreden 690 |
| Kasım | 0 | 2.000 | 690 | Devreden 2.690 |
| Aralık | 2.066,67 | 0 | 2.690 | Devreden 623,33 |

Program Şubat–Kasım mahsup fişleri bu tabloyla kuruşu kuruşuna aynı çıktı (Ocak 5.200 onay penceresinde).

## 31.12.2026 beklenen hesap bakiyeleri (Aralık mahsubu 31.12 tarihli yapıldıktan sonra)

| Hesap | Beklenen | Hesap yolu |
|---|---|---|
| 100 Kasa | 12.010,00 B | 100 + 10.800 + 1.010 + 1.200 − 1.100 |
| 101 Alınan Çekler | 5.000,00 B | C-0002 |
| 102 Bankalar | 28.754,00 B | 60.000 − 6.000 − 14.000 + 200 − 3 × 6.000 − 5.000 + 400 + 4.000 + 294 + 6.860 |
| 103 Verilen Çekler | 12.000,00 A | V-0001 |
| 108 POS | 2.352,00 B | 2.400 brüt − 48 komisyon (program komisyonu satışta 653'e yazıyor) |
| 120 Alıcılar (net) | 17.000,00 B | Alfa 7.400 + Beta 6.000 + Mehmet (2) 7.200 − Mehmet (1) 3.600 |
| 128 Şüpheli Ticari Alacaklar | 1.100,00 B | Epsilon (karşılık ayrılmadı; VUK 323 isteğe bağlı) |
| 153 Ticari Mallar | 16.000,00 B | 8 adet × 2.000 (kapanışta 621 ile 12.000 SMM) |
| 190 Devreden KDV | 623,33 B | Aralık mahsubundan sonra |
| 191 / 391 | 0 | mahsupla kapanır |
| 320 Satıcılar | 2.600,00 A | Gama 24.000 − 14.000 − 2.400 − 5.000 |
| 360 Ödenecek Vergi | 9.100,00 A | 5.200 + 1.400 + 1.600 + 900 |
| 600 Yurt İçi Satışlar | 95.333,33 A | |
| 610 Satıştan İadeler | 3.000,00 B | |
| 621 SMM (kapanışta) | 12.000,00 B | 30.000 alış − 2.000 alış iadesi − 16.000 kalan |
| 653 Komisyon | 194,00 B | 6 + 140 + 48 |
| 770 Genel Yönetim | 21.000,00 B | 4 × 5.000 + 1.000 |
| Dönem kârı | 59.139,33 | 95.333,33 − 3.000 − 12.000 − 194 − 21.000 |

Bilanço denetimi: Aktif 12.010 + 5.000 + 28.754 + 2.352 + 17.000 + 1.100 + 16.000 + 623,33 = 82.839,33;
Pasif 12.000 + 2.600 + 9.100 = 23.700 + Kâr 59.139,33 = 82.839,33 (eşit).
