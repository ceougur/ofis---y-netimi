# Kâhin bakımı 3 (2.5.5) — girdi: modellere hiç verilmemiş ya da eksik okunmuş kararlar

BÖLÜMLER: §1 – §5 ve §7 YALNIZ muhasebe kâhini (bakım 25 / K-D 13). §6 İKİ kâhin (cari: bakım 52). Cari kâhini ajanı yalnız bu başlığı ve §6'yı okur.
OKUMA KURALI: bu dosya bağlayıcıdır; yalnız burada yazılı kararlar işlenir. Kararların metni AYNEN tırnak içindedir. "BAŞ MİMAR YORUMU" ve "BAŞ MİMAR KARARI" satırları değerlendirilir: kararın sözüyle çelişiyorsa uygulama, iki metni yan yana yaz. Programın ne yaptığı bu dosyada YAZILMAZ; sorulmaz, tahmin edilmez.

## 1. Kilit İLERİ alınınca bağın sınırı — S-T4-1-K-İ = A (KULLANICI, 28.11.2026). Muhasebe modeline bugüne kadar verilmemişti
- S-T4-1-K = A (KULLANICI, 27.11.2026): "bağ için tarih + güncel kilit … karşılıksız çek (S19) yazım anında kalır."
- S-T4-1-K-İ = A (KULLANICI, 28.11.2026; sorunun metni): "S-T4-1-K = A ile bağın kilit sınırı bağın TARİHİ ve GÜNCEL kilitle okunuyor. Kilit sonradan İLERİ alınınca (ör. Aralık kilidinden sonra Ocak kilidi) ne olsun? A (ÖNERİ; uygulandı): ölçüm bağın tarihinden önceki SON kilit gününde yapılır — … 280,00 / 1.245,40 kalır (gecikmiş 280); devirli = devirsiz. B (harfiyen okuma): bağ önceliği — 408,00 / 1.117,40; Aralık kilidinin koruduğu kapanış Ocak kilidiyle kalkar, devirli ≠ devirsiz. … Öneri A: kilidi ileri almak geçmiş dönemi daha çok korumalı, gevşetmemeli; devirli = devirsiz ölçütü korunur." Seçilen: A.
- S-K32-TEYIT = A (KULLANICI, 12.12.2026; sende zaten var, İ22-2) ve S-P1B2-2 = A (KULLANICI, 18.12.2026): kilit GERİ alınmışsa (31.03 → 31.12 → 30.06) ve bağın günü (15.05) güncel kilidin içindeyse güncel kilit geçer: 408,00. "sonraki karar geçerli — 408,00".
- BAŞ MİMAR YORUMU (değerlendir): ikisi birlikte okunur. (i) Kilit yalnız İLERİ alındıysa bağın sınırı, bağın tarihinden önceki son kilit günüdür; yeni kilidin bağın gününü de kapsaması bunu DEĞİŞTİRMEZ. (ii) Kilit GERİ alındıysa ve bağın günü geri alınmış kilidin içindeyse eski gün o bağ için sınır olmaktan çıkar; kilit sonradan yeniden ileri alınsa da geri gelmez. (iii) Kilit tamamen kaldırıldıysa kural kalkar.
- Bakım 21 İ21-6'nın "kilit bağın gününü de kapsayınca bağ kilitli dönemin içindedir → karar (2) (geri alır)" cümlesi (i) ile çelişir: o cümle yalnız GERİ alma sınıfında doğrudur.
- Kapsam: İ21-6'nın iki bağı (Kapatılacak Fatura tahsilatı / ödemesi, kart tahsilatı). İade küçültmesi (S-K4B3-2 = B), Mahsup Et (S-T2-1 = B), POS iadesi ve S19 karşılıksız AYNEN.
- İstenen elle senaryo: s160'ın verisi, kilit 31.03 → 31.12 (geri alınmadan) — kararın kendi sayıları (280,00 / 1.245,40; gecikmiş 280,00). s67'nin son kilidi (31.01.2027) yeniden elle hesaplanır.

## 2. Açık Faturalar: Borç Yaz / Alacak Yaz da karşı yönlü belgedir
- karar (5) = A (KULLANICI, 05.11.2026): "Bakiyeden Netleşsin": "gecikmiş tutar carinin net borcunu aşmaz (alış faturası düşülür); bize alacaklı kişiye hatırlatma gitmez; faturaların Açık / Ödendi durumu yalnız Mahsup Et ile."
- S-KTAH-1 = A (KULLANICI, 10.12.2026): "devirli = devirsiz: karşı yönlü iki belge birbirini yalnız Mahsup Et ile kapatır … yaygın programlarda fatura kapama belge bazında, cari bakiyesi ayrı izlenir".
- BAŞ MİMAR YORUMU (değerlendir): fatura görünümünde (Açık Faturalar) alış faturasını Borç Yaz, satış faturasını Alacak Yaz KENDİLİĞİNDEN kapatmaz (bağlanmadıkça ve Mahsup Et yapılmadıkça); tahsilat ve ödeme bugünkü gibi kapatır. Net görünüm (gecikmiş, açık kalemler) DEĞİŞMEZ. Bugünkü kuralın ("karşı yönlü iki FATURA") kapsamı bu iki satıra genişler. s159'un Açık Faturalar'ı elle yeniden hesaplanır.

## 3. Bilanço bilgi satırı: "Kural Farkı Düzeltildi"
- BAŞ MİMAR KARARI (21.11.2026 09:49, AYNEN): "t ≥ fiş tarihinde Yönetim'in kullandığı düzeltme planının KALANI (yazılmış fişler düşülmüş) 0 ise 'Kural Değişikliği Farkı' Kesin Değil nedeni düşer, yerine bilgi satırı 'Kural Farkı Düzeltildi (Fiş <numara>)'".
- Nedenin düşmesi sende var; bilgi satırı (`bilgi` listesinde "Kural Farkı Düzeltildi", ay eki yok) hiçbir senaryoda üretilmiyor. Eklenir: s30, s49, s229 ve etkin fişi olan her Bilanço raporu. Durum ve sayılar değişmez. Yalnız Bilanço (Gelir Tablosu'nda bilgi satırı yok).

## 4. "Biten Ay Mahsupsuz" ayın son gününde
- Uzman önerisi, kullanıcı onaylı (EK-2 soru 34): önceki yılın mahsupsuz ayı Kesin Değil nedenidir; tablonun kendi yılının biten mahsupsuz ayı yalnız BİLGİdir.
- BAŞ MİMAR KARARI (24.12.2026; sayı değil bilgi satırı): tablonun günü ayın SON GÜNÜ ise o ay biten aydır (KDV mahsup fişi de ayın son günü tarihlidir; o güne alınan tabloda fiş yoksa ay mahsupsuzdur). Bugünkü okumandaki "ayın sonu < tablo günü" → "≤". Etkilenen: s01, s02, s04, s06, s220 ve tablosu ay sonu günlü öbür senaryolar.

## 5. Kapatılmış (Borçta Kalsın) kartın kalanı devirden sonra da kartında görünür
- S-KD3-3 = a (KULLANICI, 28.11.2026): "devirli = devirsiz".
- Devredilmemiş dosyada kapalı kartın `kartlar` raporunda kart kalanı kalemleri kartın taksitleri olarak durur; devirli dosyada aynı kart boş liste veriyor (s127 `kt3`). Devirli = devirsiz: kapalı kartın kalanı yeni yılda da kartın altında aynı vade ve kalanla görünür. Defter, cari bakiyesi, gecikmiş ve açık kalemler DEĞİŞMEZ. s127'nin `kt3/TK2/taksitler: []` beklentisi elle yeniden yazılır (tamamı ödenmiş ve iptalle kapanmış kartlar boş kalır).

## 6. Gider Ödemesi (İKİ KÂHİN): "önce açık borç kapanır" sözü borç sırasında da geçerlidir
Kararlar (KULLANICI):
- S-PG-3 = A (02.12.2026): "açık borç varken otomatik bölme — önce açık borç kapanır, kalan karşılık olur"; sorunun örneği: "3.000 açık + 12.000 ödeme: karşılık 9.000, bakiye 0".
- S-255-37 = A (24.12.2026): "cariden ALINMIŞ, geri verilmemiş para Gider Ödemesi'nde açık borç SAYILMAZ. Kutu görünür; işaretlenirse ödemenin tamamı (öbür açık borçları aşan kısmı) gider yazılır, alınan para borç olarak kalır; işaretlenmezse ödeme bugünkü gibi borçtan düşer. Alış faturası, Alacak Yaz, açılış ve iade borcu ESKİSİ GİBİ önce kapanır (S-PG-3 = A aynen)."
- S-PG-6 / S-PG-8 = A, S95 = A, S97 = A, S98 / S99 = A, S102 = A, S103 = A ve iadenin geri ödenmesi kuralı (K-b / KS8.1) AYNEN geçerlidir.
BAŞ MİMAR YORUMU (değerlendir; kararın sözüyle çelişiyorsa uygulama, iki metni yan yana yaz):
(a) SIRA. İşaretli ödeme borç sırasına işaretsiz ödemeyle AYNI yerden girer; tek farkı alınan paradır: önce açık borçları kapatır (alış faturası, Alacak Yaz, alacaklı Açılış, iade borcu; S95 = A ile önceki günlerin netleşmesi geri alınınca açılanlar dahil), cariden alınmış ve geri ödenmemiş parayı EN SON. İşaretsiz ödemenin sırası DEĞİŞMEZ (en eski kalem, alınan para dahil).
(b) ÖLÇÜ. A = bu ödeme, ödeme gününün SONUNDA (o güne kadarki kayıtlarla) sıraya konsaydı açık borçlardan kapatacağı tutar; K = P − A. A, "borç tarafının tek başına toplamı" değildir: tek borç sırasından ölçülür (aynı gün netleşmesi kesindir — S97 = A). Sonuç: baştan işaretlenen ödeme = işaretsiz girilip hemen işaretlenen ödeme.
(c) SONRADAN İŞARETLEME. Ödeme, BUGÜNKÜ kayıtlarla sıraya işaretli hâliyle konur. K = hiçbir kalemi kapatmayan kısmı (verilen avans, S-PG-6) + ödeme gününde ya da daha önce alınmış parayı kapatan kısmı. Ödemeden SONRA alınmış parayla kapanan kısmı gider değildir (avansın geri gelmesi). Karşılığını Yaz (liste) DEĞİŞMEZ: yalnız verilen avans kadar.
(d) Düzeltmede A sabit (S-PG-8 = A) AYNEN; cari değişince A yeni caride (b) ile yeniden.
ELLE ÖRNEKLER (carinin türü Diğer; tutarlar TL; "borcumuz" = biz borçluyuz):
1. 01.09 Tahsilat 50.000; 05.09 Alacak Yaz 8.000; 10.09, 10.10, 10.11, 10.12 işaretli Ödeme 20.000'er → gider 12.000 / 20.000 / 20.000 / 20.000; borcumuz hep 50.000; Alacak Yaz 10.09'da kapanır (kalanı 0), sonraki aylarda açık borç 0.
2. 01.09 satış 5.000 (açık); 05.09 alış 8.000 (açık); 10.09 işaretli Ödeme 10.000 → A 8.000 (alış kapanır), gider 2.000; satış 5.000 açık kalır, cari bize 5.000 borçlu. Aynı ödeme işaretsiz girilip hemen işaretlenince de aynı.
3. 01.09 satış 10.000; 02.09 bağsız Tahsilat 10.000; 05.09 tam iade; 10.09 işaretli Ödeme 12.000 → A 10.000 (iade borcu), gider 2.000, bakiye 0. Tahsilat faturaya bağlıysa da aynı.
4. 10.10 Tahsilat 10.000; 10.12 işaretsiz Ödeme 8.000, aynı gün ikinci işaretsiz Ödeme 8.000; ilki sonradan işaretlenir → gider 8.000, borcumuz 2.000 (ikinci ödeme alınan paradan düşer).
5. 16.10 işaretsiz Ödeme 9.000; 20.10 Tahsilat 4.000; ödeme sonradan işaretlenir → gider 5.000, bakiye 0.
6. 01.09 işaretsiz Ödeme 5.000 (avans); 05.09 Alacak Yaz 8.000; 10.09 işaretli Ödeme 10.000 → A 3.000, gider 7.000, bakiye 0.

## 7. Eldeki miktarı sıfır ya da eksi olan ürünün birim fiyatı devirden sonra da bilinir
- S-KD3-3 = a (KULLANICI, 28.11.2026): "devirli = devirsiz". KG-10 (kural kitabı): fiyatı bilinmeyen ürün için uyarı.
- BAŞ MİMAR YORUMU (değerlendir): açılışında ya da alışında fiyatı yazılmış ürünün son bilinen birim fiyatı, 31 Aralık'ta eldeki miktarı sıfır ya da eksi olsa da yeni yılda bilinir; uyarı yalnız hiç bilinen fiyat yoksa. Değer (tutar) DEĞİŞMEZ. Etkilenen: s150 (U3: açılış 4 adet × 5,00; satış 6; yeni yıl `degerleme`).

