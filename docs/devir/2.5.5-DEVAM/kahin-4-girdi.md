# Kâhin bakımı 4 (2.5.5) — girdi: Gider Ödemesi'nin ölçüsü (İKİ KÂHİN: cari bakım 53, muhasebe bakım 26)

OKUMA KURALI: bu dosya bağlayıcıdır; yalnız burada yazılı kararlar işlenir. Kararların metni AYNEN tırnak içindedir. "BAŞ MİMAR YORUMU" satırları değerlendirilir: kararın sözüyle çelişiyorsa uygulama, iki metni yan yana yaz. Programın ne yaptığı bu dosyada YAZILMAZ; sorulmaz, tahmin edilmez.

## 1. Geri alınan yorum
Bakım 3 girdisinin (kahin-3-girdi.md) §6'sındaki BAŞ MİMAR YORUMU'nun şu üç yeri kullanıcının kararıyla ÇELİŞİYORDU ve GERİ ALINDI: (a)'daki "S95 = A ile önceki günlerin netleşmesi geri alınınca açılanlar dahil" sözü (ölçü için), (b)'nin tamamı, 2. ELLE ÖRNEK. Yerlerine aşağıdaki §3 ve §4 geçer. §6'nın öbür maddeleri (a'nın sıra kuralı, c'nin "ödemeden SONRA alınmış para gider değildir" sözü, d, örnek 1, 3, 4, 5, 6) AYNEN geçerlidir.

## 2. Kararlar (KULLANICI)
- İsteğin kendisi (28.11.2026, AYNEN): "borcu olmayan cariye ödeme girilirken sabit ödeme seçeneği olsun mümkünse o tiki tıklarsa otomatik karşılığını yazıp sıfırlasın program".
- S-PG-3 = A (02.12.2026): "açık borç varken otomatik bölme — önce açık borç kapanır, kalan karşılık olur"; örneği: "3.000 açık + 12.000 ödeme: karşılık 9.000, bakiye 0". 2.5.2'de sana verilen kuralları AYNEN: "Karşılık tutarı: ödeme − ödeme tarihinde carinin açık "ödenecek" kalemlerinin toplamı (alt sınır 0)." · "Açık borcu olmayan caride tam gider ödemesi: bakiye değişmez; Vade Takip / takvim / zil / nakit akışında kalem YOK".
- S-255-37 = A (24.12.2026): "cariden ALINMIŞ, geri verilmemiş para Gider Ödemesi'nde açık borç SAYILMAZ."
- karar (5) = A (05.11.2026) "Bakiyeden Netleşsin"; S-PG-6 / S-PG-8 = A, S95 = A, S97 = A, S98 / S99 = A, S102 = A, S103 = A, iadenin geri ödenmesi kuralı (K-b / KS8.1): AYNEN.

## 3. Kural (BAŞ MİMAR YORUMU; kararların sözünden)
(b) ÖLÇÜ. P = ödeme, A = borca giden kısım, K = P − A = gider. A = en çok P olmak üzere, ödeme gününün SONUNDA (o güne kadarki bütün kayıtlarla, bu ödeme YOKKEN) carinin NET görünümünde AÇIK duran ödenecek kalemlerin toplamı, alınan para hariç. Birbirini kapatmış karşı yönlü iki kayıt (satış ↔ alış, Borç Yaz ↔ Alacak Yaz, satış ↔ kendi iadesi) açık DEĞİLDİR; ölçü onları yeniden AÇMAZ. Denetimi: açık borç + alınan para = carinin o günkü alacaklı bakiyesi (bakiye 0 ya da borçluysa 0).
  İade borcu, kişiden o satış için gerçekten alınmış para kadardır; satışın tahsil edilmemiş kısmını kapatan iade borç doğurmaz.
(c) SONRADAN İŞARETLEME. Ödeme, BUGÜNKÜ kayıtlarla sıraya BAŞTAN İŞARETLENMİŞ gibi konur: kendi gününde yalnız AÇIK kalemleri kapatır (kapanmış çifti yeniden açmaz), sonra daha önce alınmış parayı; artanı verilen avanstır, onu ödemeden sonraki borç ve geri gelen para kapatır (S-PG-6). K = avansın bugün kalan kısmı + ödeme gününde ya da daha önce alınmış parayı kapatan kısmı. Sonuç: baştan işaretlenen ödeme = işaretsiz girilip hemen işaretlenen ödeme.
(a) SIRA (YAZILMIŞ ödeme; bakım 3'teki gibi). Ödemenin borca giden kısmı A borç sırasına işaretsiz ödeme gibi girer; tek farkı, alınan parayı EN SON kapatmasıdır. Kayıt anında A açık borcu aşmadığı için hiçbir netleşme geri alınmaz; kapattığı borç SONRADAN silinir, iptal edilir ya da tarihi değişirse genel sıra kuralı (S95 dahil) işler. Karşılığını Yaz (liste) DEĞİŞMEZ: yalnız verilen avans kadar.
- Muhasebe kâhininin bakım 25'te sorduğu iki soru: (1) geriye tarihli ödeme: kararların sözü (S-PG-3 "ödeme tarihinde", S-PG-6 "kalan kısmı") ile bugünkü okuman (A) KALIR. (2) yıl sınırındaki netleşme: konusu KALKTI; (b) ile kilitli, devredilmiş ve devredilmemiş dosyada gider AYNI (örnek 2).

## 4. Elle örnekler (carinin türü Diğer; TL; "borcumuz" = biz borçluyuz). Örnek 1, 3, 4, 5, 6 bakım 3'teki gibi
2. (DEĞİŞTİ) 01.09 satış 5.000; 05.09 alış 8.000; 10.09 işaretli Ödeme 10.000 → A 3.000, gider 7.000, bakiye 0. Fatura görünümünde satış 5.000 ve alış 5.000 açık kalır (birbirini yalnız Mahsup Et ile kapatır). İşaretsiz girilip hemen işaretlenince de aynı. Yıl sınırında da aynı: iki fatura 2026'da, ödeme 10.01.2027'de; yıl kilitliyken, devredilmişken ve ikisi de değilken gider 7.000, bakiye 0.
7. (YENİ) 01.09 Borç Yaz 5.000; 05.09 Alacak Yaz 5.000 (bakiye 0); 10.10 işaretli Ödeme 3.000 → A 0, gider 3.000, bakiye 0, açık kalem yok. Sonradan işaretlenince de aynı.
8. (YENİ; sonucu VERİLMEZ) 01.09 Borç Yaz 5.000; 03.09 Alacak Yaz 5.000; 05.09 Tahsilat 50.000; 10.10 işaretli Ödeme 8.000 → A, gider ve bakiyeyi S95 = A ile §3 (b)'den ELLE sen hesapla; hesabı senaryonun yorumuna yaz.
9. (YENİ) 01.09 satış 10.000; 02.09 Tahsilat 6.000; 05.09 tam iade; 10.09 işaretli Ödeme 12.000 → A 6.000, gider 6.000, bakiye 0, faturanın kalanı 0. Tahsilat faturaya bağlıyken de bağsızken de; sonradan işaretlenince de aynı.
10. (YENİ) 01.09 Tahsilat 10.000; 16.09 işaretsiz Ödeme 12.000; 20.09 alış 3.000; ödeme sonradan işaretlenir → gider 10.000, borcumuz 11.000.
