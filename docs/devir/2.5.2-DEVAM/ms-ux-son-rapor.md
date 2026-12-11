# 2.5.2 SON ADAY — Mali müşavir S + UI/UX raporu (taslak; yazılıyor)

Taban: t252-b2 = 04fa11d18 (son aday). Ajan kodu görmez; program ekrandan ve kullanıcıya açık API'den kara kutu olarak kullanıldı.
Ben lisanslı bir SMMM değilim; aşağıdaki görüşler bir SMMM'nin imzalı görüşünün yerine geçmez.

SÜREN KOŞU: yok (11.12.2026 ~00:40 UTC — kopmadan sonra sunucu yeniden açılacak)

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

## KESİNTİ
- 11.12.2026 ~00:24 UTC kapsayıcı yeniden başladı; açtığım iki program sunucusu ve tarayıcı kapandı, veri klasörleri yerinde. Kesintiden
  önce DEVİRLİ ↔ DEVİRSİZ karşılaştırması (27 rapor) TAMAMLANMIŞ ve dosyaya yazılmıştı (55 dosya, OZET.json) — yarım çıktı yok. Kesintiden
  sonra sunucular aynı veri klasörleriyle yeniden açıldı; kesilen yürüyüş yoktu.
