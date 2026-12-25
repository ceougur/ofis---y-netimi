# MUHASEBE KÂHİNİ BAKIMI 23 / K-D 11 — KARAR GİRDİSİ (2.5.5'in TEK muhasebe bakımı; ana oturum yazdı, 23.12.2026)

Bu bakımın yeni karar kaynağı İKİ belgedir (CLAUDE.md ders 5, 40, 43): bu dosya ve `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-3.md` (kodu görmeyen mali müşavirin kural kitabı; aşağıda EK-3). Önceki kararlar YALNIZ senin belgelerinden okunur: `test/bagimsiz/muhasebe/README.md`nin başlıkları + aşağıdaki maddelerin
gösterdiği bölümler (belge çok büyük, baştan sona okunmaz).
OKUMA KURALI (bağlayıcı): EK-3'ün SORU bıraktığı yerde kural, kullanıcının seçtiği şıktır (bölüm 1); EK-3'ün önerisi seçilmediyse kaynak DEĞİLDİR. "KÂHİNE DÜŞEN" ana oturumun kısa yorumudur; şıkkın cümlesiyle çelişirse ŞIK geçer, farkı raporda yaz.
SAYI: EK-3'ün örnek tabloları kitabın kendi sayılarıdır, kullanabilirsin; "KULLANICIYA GÖSTERİLEN" diye yazılanlar dışında bütün beklenenleri senaryoyu koşmadan ELLE hesaplarsın. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI", o alanda SUS. Dilinde karşılığı olmayan madde yalnız belgene
yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN; hepsi 2026)
- 12.12: "hepsinde önerin" → S-MMI-1 … S-MMI-5, S-MMI-7 = A. · 23.12: "Hepsinde öneri" → S-255-1, -2, -3 = A. · 02.12: "önerilerini uygula" → Gider Ödemesi S-PG-1 … -8 = A, S-PG-9 = B. · 04.12: S-C6ON-1 = A.
- YÜRÜRLÜKTEKİ GENEL KURAL (S-KD3-3 = a): devredilmiş dosyanın sayıları, devredilmemiş dosyada AYNI işlemlerin sonucuyla aynıdır.
- ESKİ KAYITLAR: yeni kurallar yalnız bu sürümden sonraki işlemlere uygulanır; önce iptal edilmiş fatura, önce yazılmış Alacak Yaz, Değersiz Alacak ve gider türü DEĞİŞMEZ.

## 1. EK-3'ÜN SORULARININ YANITLARI

### 1.1 Fatura iptali: ters kayıt (EK-3 §A) — S-MMI-1 = A
ŞIK (AYNEN): "İptal, iptal tarihinde ters kayıt yazsın. Asıl madde yerinde kalır: 10.02 B 120 6.000 / A 600 5.000 / A 391 1.000; iptal günü 05.03: B 600 5.000, B 391 1.000 / A 120 6.000. … Aynı ay içinde iptalde de iki madde yazılır, net sıfır."
KÂHİNE DÜŞEN: EK-3 §A0, §A3.1, §A3.2 (alış; 191'in dönemi = iptal ayı ile KDV İndirim Dönemi'nden GEÇ olan), §A3.3, §A3.5, §A3.6. Dört nokta kullanıcının yanıtıyla kesinleşti, EK-3'ün önerisi DEĞİL:
- **Yıl sınırı (E3-S2, E3-S3 yerine; S-255-1 = A):** SORU: "28 Aralık'ta kestiğiniz faturayı 3 Ocak'ta iptal ettiniz. Hangi yıldan düşsün?" ŞIK: 2026'dan — Aralık açıksa (kilitsiz, KDV mahsubu yapılmamış) ters kayıt 31 Aralık'a yazılır; Aralık'ın KDV mahsubu yapılmışsa program iptali kabul etmez, "mahsubu geri alın ya da
  iade faturası kesin" der. → Ters madde 31.12 tarihlidir ve İLK maddenin hesaplarını taşır (600 / 601; 391); 610 ya da 681 YAZILMAZ; EK-3 §H'deki F-15b satırı kalkar. İptal günü 31.12'nin kendisiyse de mahsup koşulu aynıdır. Kasım faturası Ocak'ta iptal edilirse de ters madde 31.12'dedir; Kasım mahsubu engel değildir.
- **Ekstre (E3-S1 yerine; S-255-2 = A):** iptalin izi YALNIZ Ana Defter'dedir (Yevmiye, Büyük Defter, Mizan, mali tablolar, KDV Özeti). Cari ekstresinde iptal edilen fatura bugünkü gibi hiç görünmez. → Fatura günü ile iptal günü ARASINDAKİ bir tarihte 120, cari toplamından iptal edilen fatura kadar büyüktür; bu bir hata
  değildir. KULLANICIYA GÖSTERİLEN: Şubat faturası Mart'ta iptal edilince 28.02'de Ana Defter mizanı 15.600, Cari Mizanı 9.600. EK-3 §H değişmezi (4) iptal günü ve sonrası için geçerlidir.
- **Formdaki peşin (E3-S4 yerine; S-255-2 = A ve önceki S5 = A):** fatura formunda girilmiş peşin (nakit, havale, POS, çek) faturayla birlikte KENDİ GÜNÜNDEN kalkar, defterde iz bırakmaz; 28.02 kasası geriye dönük düşer. Ayrı girilmiş tahsilat kendi tarihinde kalır ve avans olur (EK-3 §A3.3).
- **Kilit (EK-3 §J (1) yerine; S-255-2 = A "kilitli ay kuralı bugünkü gibi"):** faturanın ayı kilitliyse iptal KABUL EDİLMEZ (işlem reddi, hiçbir şey değişmez).
- **Sil (S-255-3 = A):** iptali deftere yazılmış belge ve KDV'si mahsup edilmiş aydaki kaydedilmiş fatura silinmez (işlem reddi). Mahsupsuz, kilitsiz aydaki fatura bugünkü gibi iz bırakmadan silinir.
Kurgular (en az; her biri ayrı işletme ya da ayrı cari): (a) EK-3 A0 örneği (Şubat iki satış, mahsup, Mart iptali, Mart mahsubu). (b) Aynı ay içinde iptal. (c) Aynı gün iptal. (d) Alış iptali; KDV İndirim Dönemi faturanın ayından sonra. (e) Alış iptali; iptal ayı indirim döneminden sonra. (f) Tevkifatlı satış. (g) Birden çok
oranlı satış. (h) 28.12 satışı 03.01'de iptal, mahsup yok. (i) (h) + Aralık mahsubu yapılmış → ret. (j) 20.11 satışı 03.01'de iptal, Kasım mahsubu yapılmış, Aralık yapılmamış. (k) Formda peşinli satışın sonraki ayda iptali. (l) Ayrı girilmiş tahsilatlı satışın iptali. (m) Stoklu satış ve stoklu alış iptali; 28.02 ve 31.03
Gelir Tablosu. (n) Kilitli aydaki faturanın iptali → ret. (o) Sil: mahsupsuz ay / mahsuplu ay / iptal edilmiş belge. Oku: fatura ayının sonu, iptal ayının sonu, yıl sonu; Mizan, KDV Özeti, Gelir Tablosu, Bilanço, cari bakiyesi, kasa.

### 1.2 Müşteride Alacak Yaz'ın nedeni (EK-3 §G) — S-MMI-2 = A
ŞIK (AYNEN): "Hesap bugünkü gibi kalır, yalnız müşteride Alacak Yaz'a "Neden" seçimi eklenir: "İndirim / İskonto" → B 611 Satış İskontoları; "Diğer" (varsayılan) → 770.90." KDV satırı yok. Kurgular: müşteride İndirim / İskonto; müşteride Diğer; tedarikçide (neden yok); düzeltmede nedenin değişmesi; Gelir Tablosu'nda Satış İndirimleri.

### 1.3 Hesap adları — S-MMI-3 = A
"600 Yurt İçi Satışlar"; 602 "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)". Yalnız ad; modelde ad yazıyorsa düzeltilir, senaryo gerekmez.

### 1.4 Finansman gideri ve tanınmayan tür — S-MMI-4 = A
ŞIK (AYNEN): "Listeye "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)" türü eklensin → 780. Örnek: B 780 2.500, B 191 500 / A 320 3.000 → Gelir Tablosu'nda "Finansman Giderleri (−)". Tanınmayan / boş tür 770.90'a (önceki karar). Eski faturalar değişmez; Düzenle ile türü değiştirilen açık dönem faturası yeniden yazılır."
"Diğer Giderler" türü faturada 770'te KALIR (boş tür ile aynı şey değildir). Modelde zaten varsa 'zaten doğruydu' yaz, senaryosu yoksa ekle. Kurgular: finansman; boş tür; Diğer Giderler; bunların alıştan iadesi (iade, asıl kalemin hesabını alacaklandırır).

### 1.5 Değersiz Alacak'ta KDV payı (EK-3 §B) — S-MMI-5 = A
ŞIK (AYNEN): "Kutu varsayılan İŞARETSİZ; işaretlenince pay faturadan orantılı (değersiz tutar × faturanın KDV'si / KDV dahil toplamı), yalnız faturalı alacakta. … karşılıktaki KDV payı böylece gelir sayılmış olur … Borç Yaz / açılıştan doğan alacakta pay 0 (KDV beyan edilmemiş)."
KÂHİNE DÜŞEN: EK-3 §B1 (Z < 0 → 644), §B3.1 (tevkifat; satıştan iade düşülmüş hâliyle), §B3.2 (faturasız kısım 0; dağılım yürürlükteki şüpheli sırası), §B3.3 (birikimli yuvarlama), §B3.4 (kısmi yazımda karşılık), §B3.5 (devirden gelen faturanın payı asıl faturadan). E3-S5 = B: değersiz yazılan alacağın sonradan tahsili
BUGÜNKÜ gibi normal tahsilattır (cari alacaklı olur); EK-3 §H'nin J-07 satırı KODLANMAZ. Kurgular: karşılık 0 / 6.000 / 9.000 / tam; kutu işaretsiz eşi; iki parçada yazım; üç parçada kuruş; Borç Yaz + fatura karışık; tevkifatlı fatura; iadesi olan fatura; "devir eşi" ile geçen yılın faturası.

### 1.6 Değersiz Alacak'lı caride Alacak Yaz — S-MMI-7 = A
Kaydedilir, yalnız önce uyarı + onay; defter bugünkü gibi. Modelde değişiklik yok (belgeye tek satır).

### 1.7 KDV indirim dönemi (EK-3 §C; önceki KG-7 = A)
Kural yeni değil; EK-3 §C'nin sayılı örneği senaryo değilse eklenir. Yevmiye ve Büyük Defter'de 191 satırının yanında dönem YAZISI çıkar — sayı değişmez.

### 1.8 Gider Ödemesi (EK-3 §F; S-PG-1 … -9) — kural yeni değil, bakım 15'te modele girdi
Bu sürümde programa giriyor. KÂHİNE DÜŞEN: bakım 15'in beklenenleri yeniden okunur, DEĞİŞTİRİLMEZ; EK-3 §F'nin tür → hesap tablosu modelde yoksa eklenir. Üç cümle orada yoksa eklenir ve birer elle senaryo yazılır: (1) ödemenin açık borca giden kısmı ödeme gününün sonundaki görüntüyle BİR KEZ ölçülür; tutar düzeltilince o
kısım sabit kalır, karşılık = yeni tutar − o kısım (en az 0). (2) Müşteri türündeki caride ve çek / senetle yapılan ödemede karşılık yazılmaz. (3) İşaretsiz ödemede kutuyu sonradan işaretlemek, kalanı kadar karşılık yazmaktır (baş mimar yorumu: karar metniyle çelişiyor mu, DEĞERLENDİR).

### 1.9 Gelir Tablosu ve Bilanço (EK-3 §D) — üç eksik nokta
Tablo HESABI değişmez; EK-3 §D2'nin satır sırası ve §D3'ün gösterim kuralları modelle karşılaştırılır, ayrışan satır raporda. S-C6ON-1 = A: dönem kilidi YOKKEN geçerli bir Kural Farkı Düzeltme Fişi varsa iki tabloda da "Kural Değişikliği Farkı" nedeni fişin tamamıyla gösterilir ve "Fişi Ters Kaydedin" denir.
- K-1: fark düzeltme fişiyle KAPANMIŞSA (kalan 0 ve başka neden yok) tabloda ne neden ne bilgi satırı vardır (BAŞ MİMAR KARARI). Modelin "Kural Farkı Düzeltildi" diye bir bilgi satırı bekliyorsa bu kararla değiştirilir.
- K-2: fişin tarihinden ÖNCEKİ bir güne alınan tabloda ham "Kural Değişikliği Farkı" görünür (fiş o güne henüz yazılmamıştır).
- K-3: "Kural Değişikliği Farkı" nedeni yalnız Bilanço'da değil, farkın gelir / gider hesaplarına düşen kısmıyla Gelir Tablosu'nda da yazılır.

### 1.10 Yevmiye Defteri ve Büyük Defter (EK-3 §E)
Madde No YIL başından yürür, rapor aralığından değil; aynı maddenin numarası Yevmiye'de ve Büyük Defter'de aynıdır. Büyük Defter: hesap başına önceki dönemden devreden, dönemin borç / alacağı, yürüyen bakiye; toplamlar Mizan'a eşit. Dilinde madde numarası yoksa yalnız Büyük Defter toplamları yazılır.

### 1.11 Önceki sürümlerin iki kararı (senaryoların beklentisi eski kaldı)
- **Kapatılmış kart (KS41-5 = A; kullanıcı 12.12.2026, 'hepsinde önerin'):** ŞIK (AYNEN): "Kartı Kapat görmüş karta Taksit Tahsilatı girilemez (kart kapalı); Düzenle görmüş kartta sınır düzenlenmiş tutara göre". KÂHİNE DÜŞEN: Kartı Kapat görmüş ve sonra Yeniden Aç görmemiş karta tahsilat reddedilir, hiçbir şey değişmez; Düzenle görmüş kartta sınır, düzenlenmiş tutardır. s121'in kart tahsilatı reddedilir ve ona bağlı beklentiler (gecikmiş, açık kalemler, 100 ve 120) yeniden hesaplanır; aynı tutarda KARTSIZ (bağsız) tahsilatlı bir eş senaryo eklenir, gecikmiş kalemin önce kapandığı onunla ölçülür.
- **Devirde şüpheli faturanın yeri (S-MSUX-1 = A, 21.12.2026):** devirden önce tamamı ya da bir kısmı Şüpheli Alacaklar'a alınmış fatura yeni yılda kendi açığının tamamıyla Açık Faturalar'da ve 'Kapatılacak Fatura' seçiminde görünür; carinin açık kalemlerine, bakiyesine ve ekstresine EK TUTAR getirmez. Beklenen tutar değişmez; modelinde değişiklik gerekmiyorsa 'zaten doğruydu' yaz.

## 2. BELGE DÜZENİ
`README.md` ikiye ayrılır: başta "GÜNCEL KURALLAR DİZİNİ" (konu → geçerli bölüm → onu değiştiren bölüm), altında "BAKIM GEÇMİŞİ". Hiçbir cümle silinmez, yalnız yeri değişir; sonraki bakım yalnız dizini ve kendi bölümünü okuyacak.
