# 2.5.2 SON ADAY — Mali müşavir S + UI/UX raporu (taslak; yazılıyor)

Taban: t252-b2 = 04fa11d18 (son aday). Ajan kodu görmez; program ekrandan ve kullanıcıya açık API'den kara kutu olarak kullanıldı.
Ben lisanslı bir SMMM değilim; aşağıdaki görüşler bir SMMM'nin imzalı görüşünün yerine geçmez.

SÜREN KOŞU: yok (11.12.2026 ~00:55 UTC — açık sunucular: veri-a, veri-b)

## SONUÇ
(yazılacak)

## VERİ DÜZENİ (DENENEN)
- Şirket 001, 2026 yılı, sahte saat; veri ekrandan (cari, fatura, KDV mahsup Ocak / Aralık, Dönem Kilidi, devir sihirbazı) ve hızlandırmak
  için ekranın kullandığı uçlardan (kara kutu) girildi. İşlem listesi ve kendi hesabım: `ms-ux-son-kanit/kendi-hesap-2026.md`.
- Kapsanan türler: müşteri + tedarikçi + aynı adlı iki cari (Mehmet Yılmaz × 2, farklı telefon), %20 / %10 / %1 KDV'li satış ve alış, gider
  faturası (770), satış iadesi (610 / 191), alış iadesi (153 / 391), nakit / havale / POS / alınan çek / verilen çek, çekin bankadan tahsili,
  taksitli satış (3 taksit), stok (ağırlıklı ortalama), şüpheli alacak (128), Ocak–Aralık KDV Mahsup Fişi, Dönem Kilidi 30.11.2026,
  31.12 POS satışı (valör 1 iş günü → bankaya 2027'de geçer), uzman ilk kabul testi (Beta 10.12 10.000 / 4.000 tahsil / 02.01.2027 1.000).
- Kopyalar: DEVİRSİZ (Aralık mahsubu + 02.01 tahsilatından sonra, devirden önce), DEVİRLİ (Borç ve Alacakları Aktar, kesim 31.12.2026,
  devir 05.01.2027), B kopyası (Sadece Bakiyeyi Aktar için aynı devir öncesi hâl).

## AÇILIŞ = KAPANIŞ TABLOSU (Borç ve Alacakları Aktar; kesim 31.12.2026, devir 05.01.2027)

Kendi hesabım (ms-ux-son-kanit/kendi-hesap-2026.md) ↔ programın 2026 arşiv mizanı (kapanıştan sonra) ↔ 2027 açılış fişi / Hesap Planı Mizanı:

| Hesap | Kendi hesabım 31.12.2026 | Arşiv mizanı 31.12.2026 | 2027 açılış satırı | Fark |
|---|---|---|---|---|
| 100 Kasa | 12.010,00 B | 12.010,00 B | 12.010,00 B (Kasa açılışı) | 0 |
| 101 Alınan Çekler | 5.000,00 B | 5.000,00 B | 5.000,00 B (Çek / Senet · C-0002) | 0 |
| 102 Bankalar | 28.754,00 B | 28.754,00 B | 28.754,00 B (Banka fişi) | 0 |
| 103 Verilen Çekler | 12.000,00 A | 12.000,00 A | 12.000,00 A (V-0001) | 0 |
| 108 POS | 2.352,00 B (net) | 2.352,00 B | 2.400 B brüt + 48 A ters komisyon = 2.352 (S-D4A11-2 = A) | 0 |
| 120 Alıcılar (net) | 17.000,00 B | 17.000,00 B | Cari başına net satırlar: 7.400 + 6.000 + 7.200 − 3.600 = 17.000 | 0 |
| 128 Şüpheli | 1.100,00 B | 1.100,00 B | 1.100,00 B | 0 |
| 153 Ticari Mallar | 16.000,00 B | 16.000,00 B | 16.000,00 B (8 Adet × 2.000) | 0 |
| 190 Devreden KDV | 623,33 B | 623,33 B | 623,33 B | 0 |
| 320 Satıcılar | 2.600,00 A | 2.600,00 A | 2.600,00 A | 0 |
| 360 Ödenecek Vergi | 9.100,00 A | 9.100,00 A | 9.100,00 A | 0 |
| 590 Dönem Net Kârı | 59.139,33 A | 59.139,33 A | 59.139,33 A (Açılış Fişi · Fiş 2027-000001) | 0 |
| 519 Eşleştirilecek Açılış | — | — | Borç 86.487,33 = Alacak 86.487,33, bakiye 0 | 0 |

- Arşivde kapanış maddeleri (2026-000001 … 006): dönem sonu stok değerlemesi 621 / 153 12.000; 7/A yansıtma 632 B / 771 A 21.000 ve 771 B / 770 A;
  sonuç hesapları → 690 (600 B 95.333,33; 610, 621, 632, 653 A; 690 A 59.139,33); 690 → 692; 692 → 590. TDHP sırasıyla uyumlu. Sonuç hesaplarının hepsi 0.
- Devir Raporu (Ön İzleme): her hesapta arşiv = yeni yıl, FARK 0; dönem net kârı 59.139,33 = kendi hesabım; borç bakiyeli toplam = alacak bakiyeli toplam.
- Devri Yenile ile geç gelen Aralık faturasından (Delta, 28.12.2026, 500 + %20, nakit) sonra yeni açılış: 100 11.410,00; 190 723,33; 590 58.639,33;
  519 bakiye 0; açılış fişi yine 2027-000001 — kendi hesabımla aynı (12.010 − 600; 623,33 + 100; 59.139,33 − 500).

## DEVİRLİ = DEVİRSİZ TABLOSU (2027 Ocak; 27 rapor)

Aynı devir öncesi kopyadan: DEVİRSİZ (devir yok) ↔ DEVİRLİ (Borç ve Alacakları Aktar). Ham dosyalar ms-ux-son-kanit/rapor/karsi1 (OZET.json).

| Rapor | Toplam / bakiye aynı mı | Fark ve değerlendirme |
|---|---|---|
| Cari Mizanı, Şüpheli Alacaklar, Kasa Hareketleri, Çek / Senet Portföyü, Stok Durumu, KDV Özeti, Cari Bazında Tahsilat, Satış Faturaları, Taksit Kartları, Taksit Vadeleri, Grup Bazında Tahsilat ve Gecikme, POS Ödeme Takvimi, Kasa Aylık, Banka Nakit Akış, Ba-Bs, Banka Hareket (toplam) | AYNI | — |
| Cari Listesi | Bakiye AYNI (net 14.500) | Borç / Alacak sütunları devirlide açılış satırlarından (kararla uyumlu; bkz. UX-6) |
| Cari Ekstresi (Beta, uzman kabul testi) | Dönem sonu AYNI (5.000 B) | Devirsizde Devir 6.000 → 5.000; devirlide Devir 0 + memo satırları + "Devir: FIS2026000000011 (10.12.2026) 6.000" → 5.000 |
| Açık Faturalar | Kalanlar AYNI (şüpheliye alınmış Epsilon kalemi hariç) | Devirsiz şüpheliye alınmış FIS2026000000008'i hâlâ açık fatura listeler (13.500); devirli listelemez (12.400). Fatura Tutarı devirlide kalan tutar (bilinen sınır §8) |
| Alacak Yaşlandırma | Dilimler ve Toplam AYNI (25.700) | Devirlide Epsilon 1.100 "Faturasız Alacak" sütununda da görünür (devirsizde boş) — bkz. UX-7 |
| Banka Bakiye | Dönem Sonu AYNI (32.106) | Devirlide Dönem Başı 0 + "Açılış ve Devir Düzeltmesi" 28.754 |
| Stok Hareketleri / Stok Özeti, Cari Hareketleri, Hesap Planı Mizanı | Bakiye AYNI | Devirlide açılış hareketleri dönem içinde görünür (bilinen sınır §8 / beklenen) |

- Uzman ilk kabul testi: Beta açılış 6.000, Ocak tahsilatı 1.000, güncel 5.000, Açık Faturalar'da FIS2026000000011 vade 20.01.2027 (asıl vade) kalan 5.000 "Vadesi Gelmemiş" — GEÇTİ.
- İKİ SEÇENEĞİN FARKI (karsi-sb): 'Sadece Bakiyeyi Aktar' ile 'Borç ve Alacakları Aktar' arasında Hesap Planı Mizanı, Cari Mizanı, Açık Faturalar,
  Alacak Yaşlandırma, Taksit ve bütün para raporları AYNI; fark yalnız ekstre / cari hareketlerinde "Devir — Borç Toplamı / Alacak Toplamı" bilgi satırları
  (Borç ve Alacakları Aktar'da var, Sadece Bakiye'de yok) ve Cari Listesi'nin Borç / Alacak sütunları. Açık kalemler iki seçenekte de asıl tarih ve vadeyle
  geçiyor (karar S-T5-1 = A ile uyumlu). Bkz. UX-5 (seçenek metni).
- GERİ AL: Sadece Bakiye devri Devri Geri Al ile geri alındı → 27 rapor 2027 Ocak'ta ve 2026 tam yılda DEVİRSİZ kopyayla birebir AYNI (karsi-geri, karsi-geri-2026).
- YENİDEN DEVİR (geri almadan sonra, Borç ve Alacakları Aktar) → ilk devirle 27 raporda AYNI; tek fark banka açılış işleminin numarası (BNK-2027-000006 ↔ 000004:
  geri alınan devrin numaraları kullanılmış sayılıyor — mevcut karar "silinen numara kullanılmış sayılır" ile uyumlu, bulgu değil).

## KESİNTİ
- 11.12.2026 ~00:24 UTC kapsayıcı yeniden başladı; açtığım iki program sunucusu ve tarayıcı kapandı, veri klasörleri yerinde. Kesintiden
  önce DEVİRLİ ↔ DEVİRSİZ karşılaştırması (27 rapor) TAMAMLANMIŞ ve dosyaya yazılmıştı (55 dosya, OZET.json) — yarım çıktı yok. Kesintiden
  sonra sunucular aynı veri klasörleriyle yeniden açıldı; kesilen yürüyüş yoktu.
