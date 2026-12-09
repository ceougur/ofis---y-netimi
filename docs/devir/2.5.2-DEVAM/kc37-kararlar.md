# CARİ KÂHİNİ BAKIMI 37 + MUHASEBE KÂHİNİ BAKIMI 17 (DEVİR BAKIMI K-D 5) — KARAR GİRDİSİ (2.5.2; devir / POS / kilit kısmının ikinci bakımı; ana oturum yazdı, 09.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md` — son bakım 36 = §48;
muhasebe: `test/bagimsiz/muhasebe/README.md` — son bakım 16 / K-D 4).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi ve bir kanıt dosyası adı atıldı); içlerindeki "program …", "yeni kod …", "taban …", "ölçüldü …",
"2.5.1'de …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen şıktır. Kullanıcı kararının kendi örnek sayılarını ELLE yeniden hesaplarsın;
tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" başlıklı satırlar yalnız KURULUMDUR (veri, sıra, tarih): beklenen değerleri SEN kendi modelinle, kararlardan hesaplarsın
— girdide beklenen sayı verilmediyse uydurma, hesapla. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran,
sütun, adım) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e, nedeniyle) — §4'ün yetkisi dışında.

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 03.12.2026 14:55 UTC, AYNEN: "önerini uygula," — S-DKK4A-1 = A.
- 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — S-K4B3-1 = C, S-K4B3-2 = B, KS36-1 = A, KS36-2 = A.
- 05.12.2026 11:08 UTC, AYNEN: "önerilerini uygula" — S-K4B4-1 = A.
- 05.12.2026 15:12 UTC, AYNEN: "önerilerini uygula, yeni tur açma" — S-DKD1-1 = A (KS36-1 = A bu noktada GERİ ALINDI).
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — "eski sürümden gelen veri" senaryoları 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. CARİ KÂHİNİ — BAKIM 37

### 1.1 Mahsup Et'ten doğan Verilen Avans ve gecikmiş borç (S-DKD1-1 = A; KS36-1 geri alındı)
**S-DKD1-1 = A** — İKİ YANITLANMIŞ KARAR AYNI ÖRNEKTE ÇELİŞİYOR — örnek: S1 satış 05.12 400 (vade 20.12), A1 alış 10.12 150, kilit 31.12, S2 satış 10.01 300 (vade 30.01), 17.01'de Mahsup Et S2 ↔ A1 150, 01.02.2027'de bakılır. S-K4B2-1 = A (05.12 03:35 UTC) gecikmiş 550 diyor; KS36-1 = A (05.12 07:14 UTC) aynı örnekte gecikmiş 400 diyor (ikisi de ana oturumun sorusuydu — çelişki soru yazılırken görülmedi). Program (2.5.1 ve çalışma dalı): bakiye 550, gecikmiş 550 (kalem sayısı 2.5.1'de 2, şimdi 3 — tutar aynı). A (ÖNERİ): gecikmiş 550 — S-K4B2-1 geçerli, KS36-1 bu noktada geri alınır; program değişmez, kalemler toplamı = bakiye (S96 = A ile tutarlı), 2.5.1 ile aynı tutar. B: gecikmiş 400 — KS36-1 geçerli; Mahsup Et'ten doğan Verilen Avans gecikmişe girmez, bakiye ile gecikmiş arasında 150 fark görünür; kod kilit turunda değişir (devirli dosyada da aynı kural — S-K4B2-4). C: uç durum böyle kalsın (BİLİNEN SINIR) — program 550'de kalır, kâhin bu noktada susar. Yaygın programlarda: belgesiyle okunmadı.

**KS36-1 = A — S-DKD1-1 = A ile BU NOKTADA GERİ ALINDI (aşağıda)** — Mahsup Et'ten doğan Verilen Avans gecikmiş borca girer mi? Örnek 01.02: açık S1 250 + S2 150, Avans 150, bakiye 550. A (ÖNERİ): girmez — gecikmiş 400 (kararın örneğiyle aynı). B: girer — gecikmiş 550. C: uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: belgesiyle okunmadı. Yanıt kâhinin sonraki bakımına ve programın karşılaştırmasına.

KÂHİNE DÜŞEN: Mahsup Et'ten doğan Verilen Avans gecikmiş borca GİRER — kalemler toplamı = bakiye (S96 = A ile tutarlı). S-DKD1-1'in örneğinde 01.02.2027'de bakiye 550, GECİKMİŞ 550. Bakım 36'da bu
noktada SUS açıldıysa (KS36-1 sorusu yüzünden) KALKAR; bakım 36 girdisinin 'GECİKMİŞ 550' cümlesi (S-KS35-6 örneği) ile bu örnek AYNI kural. Devirli dosyada (kilit yerine devir sınırı; S-K4B2-4 = A)
aynı örnek: senaryonu kur.

### 1.2 Kilitten sonraki iade — hangi iade kartı küçültmez (S-K4B3-2 = B, S-K4B4-1 = A, S-K4B3-1 = C)
**S-K4B3-2 = B** — iade kilit yokken yazılıyor, kilit sonra konuyor, sonra tahsilat düzenleniyor: yeni kod kartı 900'e büyütüyor ama iki taksitle (01.02'de 300, 01.04'te 600; silinen 01.03 taksiti geri gelmiyor); taban kartı 600'de bırakıyor; bakiye ve gecikmiş ikisinde aynı (kanıt dosyasının adı atıldı). A: böyle kalsın (kural iadenin tarihine ve güncel kilide bakar). B (ÖNERİ): kural yalnız iade kilit VARKEN yazıldıysa uygulansın (kilitsizken yazılan iade eskisi gibi kartı küçültür). C: uç durum böyle kalsın (BİLİNEN SINIR). Kod değişmedi; yanıt sonraki kilit / devir turuna.

**S-K4B4-1 = A** — iade kilit YOKKEN yazıldı, sonra dönem kilitlendi, sonra iade Düzenle'yle değişti — 'kilit varken yazılan iade kartı küçültmez' kuralının ölçüsü hangi an? A (ÖNERİ; kodun bugünkü hâli): ilk yazılış — iade kartı küçültmeye devam eder (örnek: kart 300, cari bakiye 0); B: son düzenleme anı — kart küçülmez, iadenin kapattığı taksit Ödendi (örnek: kart 900, bakiye 0); C: uç durum böyle kalsın (BİLİNEN SINIR). Cari bakiyesi üç seçenekte aynı; fark yalnız kartın taksit dağılımı. Yaygın programlarda: belgenin kilit denetimi kayıt anında yapılır, düzenleme ilk belgenin hükmünü taşır (öneri A bu nedenle) — belirli bir programın davranışı doğrulanmadı.

**S-K4B3-1 = C** — kilitten sonra kilitli döneme ait taksitli faturaya iade yazılınca kart küçülmüyor; iadenin kapattığı taksit 'Ödendi' görünüyor, üstte 'Tahsil Edilen ₺600,00' yazıyor (300'ü iade), Hareketler'de iade satırı yok. A: böyle kalsın. B: kartta iadenin kapattığı kısım ayrı görünsün (taksitte 'İade ile Kapandı', Hareketler'de iade satırı, 'Tahsil Edilen' yalnız para, ayrı 'İade ile Kapanan' göstergesi) — 2.5.2'de. C (ÖNERİ — baş mimar; ajanın önerisi B'nin K1–K5 birleşik turunda yapılmasıydı, K1–K5 S-KAPSAM-1 = A ile sonraki sürümde): B'nin gösterimi SONRAKİ SÜRÜMDE K1–K5 ile; 2.5.2'de bilinen sınır (seyrek durum: kilitten sonra taksitli faturaya iade).

KÂHİNE DÜŞEN: (a) 'Kilitten sonra kilitli faturaya yazılan iade kartı küçültmez' kuralı (bakım 35–36'daki §46 / §47 bağ kuralı ve S-KS35-2) YALNIZ iade dönem kilidi VARKEN yazıldıysa uygulanır.
Kilit YOKKEN yazılan iade — sonradan kilit konsa da — eskisi gibi kartı küçültür. (b) Ölçü iadenin İLK YAZILIŞ anıdır: kilitsizken yazılıp kilitten sonra Düzenle ile değiştirilen iade yine kartı
küçültür (S-K4B4-1'in örneği: kart 300, cari bakiye 0). (c) S-K4B3-1 = C: iadenin kapattığı kısmın ayrı gösterimi ('İade ile Kapandı', Hareketler'de iade satırı, ayrı gösterge) 2.5.2'de YOK —
bu gösterim alanlarında SUS (anahtar adıyla), kartın taksit dağılımı (a)'ya göre. Cari bakiye ve gecikmiş üç durumda aynı kuraldan.
DEVİRLİ DOSYA (S-K4B3-2 = B'nin devir sınırındaki karşılığı — kilit yerine devir sınırı): K'den önce kesilmiş TAKSİTLİ faturaya K'den SONRA ve devirden ÖNCE, dönem kilidi YOKKEN bağlı iade
yazılmış dosyada devir yapılır: devirli = devirsiz (kart taksitleri, bakiye, gecikmiş, açık kalemler).
SENARYO VERİSİ (devirli): K = 31.12.2026; taksitli satış faturası K'den önce (üç taksit, Şubat / Mart / Nisan vadeli); K'den önce bir tahsilat; 03.01.2027'de (kilit yok) faturaya bağlı iade
(bir taksit tutarı kadar); 04.01.2027 tahsilat; sonra devir. Ayırt edici seç (ders 59): iadenin küçülttüğü taksit ile tahsilatın kapattığı taksit farklı vadede olsun.

### 1.3 Açılış satırı olmayan carinin türü (KS36-2 = A)
**KS36-2 = A** — devirden önce hareketi olan ama bakiyesi 0 olduğu için açılış satırı olmayan carinin türü yeni yılda değişebilir mi? A (ÖNERİ): reddedilir — devirli = devirsiz (kâhin kodu değişmez). B: kabul edilir. C: uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: belgesiyle okunmadı.

KÂHİNE DÜŞEN: devirli dosyada, K ve öncesinde hareketi olan ama K bakiyesi 0 olduğu için devir açılış satırı OLMAYAN carinin türü değiştirilemez (RET — devirsiz dosyada ≤ K hareketi olan
caride bugünkü ret ile aynı; devirli = devirsiz). Hiç hareketi olmayan caride değiştirilebilir (iki dosyada). Kararın kendisi 'kâhin kodu değişmez' diyor: modelin bu sınıfı zaten reddediyorsa
'zaten var' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: cari 05.11.2026 Borç Yaz 100; 20.11.2026 tahsilat 100 (K bakiyesi 0); K = 31.12.2026 devir; yeni yılda tür değiştir. Yanına hiç hareketsiz cari (ayırt edici).

### 1.4 Devirli Alacak Yaşlandırma — devir kalemi asıl hareket gününde (S-D4A11-3 = A — bakım 36 §2.5; KAPSAM EKİ)
Karar bakım 36'nın girdisinde (S-D4A11-3 = A); kural AYNEN. Bakım 36'nın senaryolarında vadesi hareket gününden FARKLI devir cari kalemi ve vadesiz kalem birlikte YOK — kapsam eki.
SENARYO VERİSİ (bugün 05.01.2027; devirli ve devirsiz iki dosya): Borç Yaz 20.11.2026, vade 01.03.2027, 700; Borç Yaz 01.10.2026 vadesiz, 300; satış faturası 20.12.2026, vade 15.02.2027, 400.
Beklenen: her satırın dilimi devirli = devirsiz (kendi modelinin devirsiz hesabından). Ders 59: hareket günü / devir günü (01.01) / vade üç ayrı dilime düşmeli — düşmüyorsa tarihleri sen değiştir.
Modelinde yaşlandırma yoksa yalnız belgene yaz (DENENMEYEN).

### 1.5 Devirli dosyada K'de açık iade belgesi (BAŞ MİMAR KARARI — devirli = devirsiz ölçütü; D5 TUR 3 sunucu bulgusu 1)
BAŞ MİMAR KARARI (05.12.2026 11:39 UTC; kullanıcıya gösterildi): K'de açık iade belgesinin (alıştan iade alacağı / satıştan iade borcu) devirden sonra Açık Faturalar'dan düşmesi devirli ≠ devirsiz
olduğu için HATA sayıldı (S-D4A11-3 = A'nın ölçütü: devirli dosyanın açık kalem / yaşlandırma görünümü devirsizle aynı; para hareketi yok, carinin bakiyesi iki dosyada aynı).
KÂHİNE DÜŞEN: modelinde Açık Faturalar (açık kalem listesi, Açık Alacak / Açık Borç) varsa: devirli dosyada K'de açık iade belgesi açık kalem olarak görünür, Kalan = devirsizdeki Kalan; Açık
Alacak / Açık Borç ve Alacak Yaşlandırma dilimi devirli = devirsiz. SUS: iade belgesinin 'Fatura Tutarı' (belge toplamı) alanı devirli dosyada (belgenin asıl toplamı arşiv yılında — gösterim
kuralı kod turunda belirlenecek). Satıştan iadenin ayrı kalem olup olmayacağı yalnız GÖSTERİM ise kuralı devirli = devirsiz'den çıkar; iki okuma çıkarsa KULLANICIYA SORULMALI.
SENARYO VERİSİ: alış faturası Kasım 2026, ona bağlı alıştan iade 16.12.2026 (K'de açık, karşılığı ödenmemiş) 120; ayrı caride satış faturası ve ona bağlı satıştan iade 16.12.2026 (K'de açık) 120;
K = 31.12.2026; yeni yılda bir geri ödeme (iade alacağının bir kısmı) — devirli / devirsiz iki dosya. Modelinde açık kalem listesi yoksa yalnız belgene yaz.

### 1.6 Eski kurallı kilit dönemindeki Excel kartı — 'ikisi de içeride' alt sınıfı (S-DKA611-1 = A — bakım 36 §1.8 / §2.7; KAPSAM EKİ)
Karar bakım 36'nın girdisinde (S-DKA611-1 = A); kural AYNEN. BAŞ MİMAR OKUMASI (05.12.2026 02:42 UTC; kullanıcıya gösterildi): kararın metni ('2.5.0'dan önce kilitlenmiş dönemdeki Excel kartında ödenen kısım
cari tarafta da eski yerinde kalır (2.5.1'deki gibi, Ana Defter'le uyumlu)') kartın Kayıt Tarihi VE yükleme gününün İKİSİNİN DE eski kurallı kilidin İÇİNDE olduğu alt sınıfı da KAPSAR — tek okuma.
KÂHİNE DÜŞEN: dört sınıf birlikte (ders 59): (a) Kayıt Tarihi kilit içinde, yükleme günü kilitten sonra; (b) bakım 36'nın öbür sınıfı; (c) ikisi de eski kurallı kilidin içinde; (d) kilitsiz dosya (ya da
2.5.0 ve sonrası kurallı kilit). (a)–(c)'de ödenen kısım cari tarafta ve defterde AYNI yerde (eski kuralın yeri); kilitli dönemin Cari Mizanı 120 bakiyesi = Ana Defter 120. (d)'de S-SUR7-1 = A düzeni.
Devirli dosyada aynı (devirli = devirsiz). Bakım 36'da (c) kurulduysa 'zaten var' yaz.

### 1.7 Fazla ödeme varken kilitli faturanın iadesi düzenlenince kart (DALGA 1 dar kontrolünün DÜŞÜK-2'si — 'AÇIKÇA DENE')
BAŞ MİMAR KARARI (05.12.2026 15:12 UTC; kullanıcı 'yeni tur açma' dedi): bu durum için 2.5.2'de kod turu AÇILMAZ (BİLİNEN SINIR + sonraki sürüm); kâhin durumu açıkça KURAR ve kendi beklentisini
yazar — ana oturum programla karşılaştırır, fark çıkarsa yalnız teslim notunun BİLİNEN SINIRLAR'ına gider.
SENARYO VERİSİ: kilitli dönemde taksitli satış faturası 900; fatura tutarını AŞAN tahsilat (fazla ödeme 50); dönem kilidi; faturaya bağlı iade İKİ çeşitle — (i) kilit VARKEN yazılmış,
(ii) kilit YOKKEN yazılmış, sonra kilit konmuş; ikisinde de iade sonra Düzenle ile tutar değiştirir. Beklenen: 1.2 (a)–(c) ve S-KS35-2 = A'dan (kart küçülmez; bakiye ve gecikmiş kalemler toplamından). Kartın gösterim alanlarında S-K4B3-1 = C'nin SUS'u.

## 2. MUHASEBE KÂHİNİ — BAKIM 17 (DEVİR BAKIMI K-D 5)

### 2.1 Kural Farkı Düzeltme adımları — ön denetim = Dönem Kilidi (S-DKK4A-1 = A)
**S-DKK4A-1 = A** — nasıl ilerleyelim? A (ÖNERİ): KİLİT TUR 4b (temiz bağlamlı yeni ajan) planlanan maddelerle (S-KLDK-2, S-K3-1, S-KS35-2 = A, S-KS35-6 = A, BM-K4A-2) birlikte DÜŞÜK-1 + DÜŞÜK-2'yi de düzeltir; ret iletisi ve ekran ipucu TEK yerde, sunucuda kilidin ŞİMDİKİ yerinden hesaplanır (ileri adım yok, 'en erken' yalnız geri yönde); TEK BİR TABLO TESTİ bütün kilit yerlerini (iki fişin önünde / arasında / ardında / fiş gününde) × bir ve iki etkin fiş × iki TZ × 2.5.1'in gerçek koduyla üretilmiş veride dener — bu ailenin uç durumları tek tek değil topluca kapanır; dar kontrol aynı tabloyu bağımsız kurar. B: 4b'den önce kodu görmeyen bir ajan bu tablonun beklenen adımlarını kararlardan yazar (ayrı kâhin), 4b ona karşı kodlanır — bir ajan turu ve ~1–2 saat daha. C: uç durum böyle kalsın (BİLİNEN SINIR) — DÜŞÜK-1 ve DÜŞÜK-2 düzeltilmez (yol çalışıyor, defter tutuyor; yalnız ileti / ipucu yanıltıcı), 4b yalnız planlanan maddelerle.

KÂHİNE DÜŞEN: Kural Farkı Düzeltme'nin önerdiği ADIM DİZİSİ (Ters Kaydet / kilidi geri al / hedef) tek kuraldan, kilidin ŞİMDİKİ yerinden hesaplanır: ileri adım yok, 'en erken' yalnız geri yönde.
Devir ön denetiminin kural farkı adımları ile Dönem Kilidi'nin (Kilit Koy / Kilidi Kaldır reddi) adımları AYNI dizidir (iki ayrı kural değil). Modelinde bu adım dizisi varsa (bakım 15–16'daki kural
farkı / kilit senaryoları) tek tablo senaryosu: kilit yerleri × bir ve iki etkin fiş, adım dizisi ELLE; iletinin cümlesi senin işin değil — yalnız adım türleri, sırası ve tarihleri.
SENARYO VERİSİ (devir ÖNCESİ dosya, kesim günü K = 31.12.2026; devir ön denetimi ve Dönem Kilidi aynı veride): fiş 1 01.01.2027 (31.12.2026'yı düzeltir); fiş 2 04.01.2027 (03.01.2027'yi düzeltir); kilit yerleri 31.12.2026 / 02.01.2027 / 03.01.2027 /
06.01.2027 (bir fiş: ilk ikisi; iki fiş: son ikisi); ayrıca 2.5.1 düzeniyle (2.4.9 kilidi + fiş 01.12.2026, kilit 02.01.2027) Kilidi Kaldır yolu. Adım dizisini SEN hesaplarsın.

### 2.2 Devredilmiş yılın ayına KDV mahsubu (BAŞ MİMAR KARARI — devir planının genel kuralı; S-D4A8-2 = B + C ile birlikte)
BAŞ MİMAR KARARI (05.12.2026 08:52 UTC — D5 TUR 2 raporunun sunucu bulgusu; kullanıcıya bildirildi): devir tabanı (K) ve öncesindeki ay devredilmiş yıldadır (hareketleri arşivde); yeni yıl dosyasında o aya KDV Mahsup Fişi
yazılamaz — RET, fiş yazılmaz (kilitli ayın bugünkü reddiyle aynı sınıf). Önceki yılların mahsupsuz ayları bilgi listesi (S-D4A8-2 = B) bakım 16'da.
KÂHİNE DÜŞEN: modelinde devirli dosyada KDV mahsubu adımı varsa: ≤ K ayına mahsup RET (fiş sayısı değişmez, 191 / 391 / 190 / 360 değişmez); K'den sonraki aya mahsup bugünkü gibi. Bakım 16'da
kurulduysa 'zaten var'.

### 2.3 Kural Farkı Düzeltme Fişinden sonra devir (BAŞ MİMAR KARARI — devirli = devirsiz; D4a TUR 13 yeni bulgusu B1)
BAŞ MİMAR KARARI (05.12.2026 00:07 UTC; kullanıcıya gösterildi): eski kurallı (2.4.9) kilit + kilitten sonra yüklenmiş Excel kartı olan dosyada kullanıcı Kural Farkı Düzeltme Fişi'ni yazınca devir DURMAZ;
devir yapılır, yeni yılın denetimi tutar, devirli = devirsiz (519, 120, Cari Mizanı). Fişin düzelttiği fark devirde BİR kez sayılır.
KÂHİNE DÜŞEN: senaryo — 2.4.9 düzeninde kilit, kilitten sonra Excel kartı (Kayıt Tarihi kilit içinde), kendi modelinin önerdiği Kural Farkı Düzeltme Fişi, sonra devir. Beklenen: devirli = devirsiz
(519 açılışı, 120, Cari Mizanı); fişin tutarı SENİN modelinden. Ders 59: fişi iki kez sayan ya da yanlış alt hesaba bağlayan model kırmızı vermeli.

### 2.4 Bankaya geçmemiş POS satışı — yeni yıldaki satırlar (S-D4A11-2 = A — bakım 36 §1.5; KAPSAM EKİ)
Karar bakım 36'nın girdisinde (S-D4A11-2 = A); kural AYNEN. Kapsam eki: devirden SONRA yeni yılda olan adımlar.
SENARYO VERİSİ: K = 31.12.2026; K'de bankaya geçmemiş POS satışı 800 iki türde — (i) komisyonu SATIŞTA yazılan banka POS'u (komisyon 20), (ii) komisyonu AKTARIMDA yazılan ödeme kuruluşu
(komisyon 20); valör 05.01.2027 (bankaya geçiş yeni yılda); ayrıca (iii) K'de bekleyen satışın 08.01.2027'de iadesi (kısmi, 200). Beklenen: açılış (bakım 16 §1.5) + Ocak'taki aktarım / iade
satırlarının brüt / komisyon / net tutarları ve 108 / 102 / 653 bakiyeleri devirli = devirsiz; carinin (120) bakiyesi ve açık kalemleri devirli = devirsiz. Ders 59: komisyonu iki kez yazan, ödeme kuruluşunu
banka POS'u gibi işleyen, bekleyen tutarı net açan model kırmızı vermeli.

## 3. BU BAKIMA GİRMEYENLER
- Ekran / ileti / sıfırlama işleri (modelinde yoksa): Şirket Verisini Sıfırla'nın devirli dosyadaki kilit yanıtı; Kasa ve Genel Bakış 'Bugün' göstergesinin devir açılışını saymaması; Devri Yenile'nin
  takas kesilmesi iletileri; çakışma iletisinin cümlesi. İletinin metni kâhinin işi değildir. Modelinde bunlardan biri VARSA yalnız 'kapsam dışı — ekran / ileti' yaz.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (bakım 36 §3 AYNEN).
- 102.00 'Hesabı Atanmamış Banka' kovası: bakım 36'daki kararla SUS AYNEN (bu sürümde program değişmez).
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 09.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) iadenin yazıldığı andaki kilit durumu / ilk yazılış anı (1.2 — alan yoksa); (b) açık iade belgesinin açık kalem alanları (1.5 —
yalnız açık kalem listesi modelde zaten varsa); (c) Kural Farkı adım dizisinin karşılaştırılabilir çıktısı (2.1 — adım dizisi modelde zaten varsa); (d) devirli dosyada POS aktarımı / iadesi (2.4 —
bakım 16'nın POS alanları yetmiyorsa). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan raporun "SÜRÜCÜ İÇİN" bölümünde alan alan
(adım adı, alanlar, anlamı, beklenen ret kodları).
