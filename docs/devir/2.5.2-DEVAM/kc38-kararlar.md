# CARİ KÂHİNİ BAKIMI 38 + MUHASEBE KÂHİNİ BAKIMI 18 (DEVİR BAKIMI K-D 6) — KARAR GİRDİSİ (2.5.2; devir / POS / kilit kısmının üçüncü bakımı; ana oturum yazdı, 10.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md` — son bakım 37 = §49;
muhasebe: `test/bagimsiz/muhasebe/README.md` — son bakım 17 / K-D 5).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi ve bir kanıt dosyası adı atıldı); içlerindeki "program …", "bugün …", "ölçüm …", "sınama …",
"tabanda …", "2.5.1'de …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen şıktır. Kullanıcı kararının kendi örnek sayılarını ELLE yeniden hesaplarsın;
tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" başlıklı satırlar yalnız KURULUMDUR (veri, sıra, tarih): beklenen değerleri SEN kendi modelinle, kararlardan hesaplarsın
— girdide beklenen sayı verilmediyse uydurma, hesapla. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran,
sütun, adım) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e, nedeniyle) — §4'ün yetkisi dışında. "devirli = devirsiz" ölçütü devir planının ve senin belgelerinin
değişmezidir (devirden sonra yeni yıl dosyasındaki her cari / defter sayısı, devir yapılmamış aynı veriyle aynı); bu girdide yeni bir kural değil, kararların ölçütü olarak geçer.

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 10.12.2026 03:46 UTC, AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula." — S-KC37-1 = B, S-KTAH-1 = A, S-KTAH-2 = A, S-DKD2-1 = A, S-DKD2-2 = A, S-DKD2-3 = A,
  S-KTAX-1 = A (o an açık bütün sorular; para / kapama soruları kullanıcının kendi iletisiyle — ders 43).
- 05.12.2026 18:47 UTC, AYNEN: "önerini yap" — S-LIMIT-3 = A (kapsam kararı: devirli dosyada Mahsup Et'in devir kalemiyle alış faturasını kapatmaması düzeltilir — aşağıda 1.3).
- 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — S-KLDK-2 = A (1.6 için).
- 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — S-K4B3-2 = B (1.6 için).
- 04.12.2026 17:15 UTC, AYNEN: "küçültmeden yapalım o zaman tur 12 yi" + seçim ekranında "A … (Öneri)" — S-D4A11-2 = A (1.7 ve 2.3 için).
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — "eski sürümden gelen veri" senaryoları 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. CARİ KÂHİNİ — BAKIM 38

### 1.1 Kilitli / devredilmiş dönemde POS'la tahsil edilmiş faturanın yeni yıldaki POS iadesi (S-KC37-1 = B)
**S-KC37-1 = B** — kilitli ya da devredilmiş dönemde POS'la tahsil edilmiş satış faturası yeni yılda POS iadesiyle (kısmen) geri ödenirse carinin hangi kalemi açılır? Örnek: 15.12 F0 100 TL (vade 25.01); 30.12 F1 800 TL satış, aynı gün POS'la tahsil (F1 kapandı); devir 31.12; 08.01 POS iadesi 200 TL. A: F1 yeniden açılır — F1 200 TL açık (vadesi 30.12); Açık Faturalar: F1 200 + F0 100. B (ÖNERİ): ayrı 'POS İadesi 08.01' 200 TL borç kalemi (vade 08.01); F1 kapalı kalır (kilitli / devredilmiş belge değişmez); Açık Faturalar yalnız F0 100. C: Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu sınıfta cari kalem raporlarını susmaya devam eder. İki seçenekte bakiye 300 TL ve 20.01'deki gecikmiş 200 TL aynı; ayıran Açık Faturalar listesi ve kalemin vadesi (A'da 30.12'den, yani 01.01'de bile gecikmiş; B'de 08.01'den). Yaygın programlarda: okunmadı. Yanıta kadar kod / kâhin kesinleşmez.

KÂHİNE DÜŞEN: bakım 35–37'den gelen bu sınıftaki SUS (cari kalem raporları) KALKAR. Kural: asıl tahsilatı (POS) kilitli ya da devredilmiş dönemde olan ve o tahsilatla kapanmış satış faturası, kilitten /
K'den SONRAKİ bir POS iadesiyle (kısmen) geri ödenince faturanın kendisi KAPALI kalır; iade tutarında AYRI bir borç kalemi açılır (adı kararın sözüyle 'POS İadesi <iade günü>', vadesi iade günü);
Açık Faturalar'da yalnız gerçekten açık faturalar görünür. Bakiye ve gecikmiş kalemler toplamından. Devirli dosyada da aynı (devirli = devirsiz). Alt durumlar (her biri ayrı cari — ders 59):
(i) kilitli, devirsiz dosya; (ii) devirli dosya, POS K'den ÖNCE bankaya geçmiş; (iii) devirli dosya, POS K'de bankaya geçmemiş (S-D4A11-2 = A açılışıyla — 1.7 / 2.3 ile birlikte kur).
KİLİTSİZ VE DEVİRSİZ İKİZ (fatura kilitli / devredilmiş dönemde DEĞİL): bu karar o sınıfı DEĞİŞTİRMEZ — senin önceki kararların AYNEN; orada kural yoksa SUS kalır ve 'KULLANICIYA SORULMALI'ya
yazılır (önceki bakımlarda sorulmadıysa).
SENARYO VERİSİ: kararın örneği AYNEN (15.12.2026 F0 100, vade 25.01.2027; 30.12.2026 F1 800 satış, aynı gün POS'la tahsil; kilit / K 31.12.2026; 08.01.2027 POS iadesi 200). Bakış günlerini SEN
seç — ders 59: A ile B'yi hem Açık Faturalar'da hem kalemin vadesinden doğan YAŞLANDIRMA DİLİMİNDE ayıran en az bir gün (iki vade arasında 9 gün var: dilim sınırını aradan geçiren bir gün seç);
kararın kendi sayıları (bakiye 300, 20.01'de gecikmiş 200) senaryonda ELLE doğrulanır.

### 1.2 Devirli dosyada karşı yönlü açık belgeler (S-KTAH-1 = A)
**S-KTAH-1 = A** — devirli dosyada Açık Faturalar'ın devredilmiş yıldaki satış kalemi, aynı carinin YENİ YILDAKİ açık alış faturasıyla (Mahsup Et yapılmadan) düşüyor — tabanda da var (bu turun getirdiği değil). Örnek: devredilen yılda 1.200 açık satış + 05.01 600 açık alış → devirsiz dosyada Açık Alacak 1.200 / Açık Borç 600; devirli dosyada 600 / 600. Cari bakiyesi, defter ve Alacak Yaşlandırma özeti iki dosyada AYNI; fark yalnız Açık Faturalar ve Yaşlandırma satırında. A (ÖNERİ) devirli = devirsiz: karşı yönlü iki belge birbirini yalnız Mahsup Et ile kapatır (devirli Açık Alacak 1.200) — yaygın programlarda fatura kapama belge bazında, cari bakiyesi ayrı izlenir; devirsiz dosyamızın bugünkü davranışı; B devirli dosyada net görünüm kalsın (600; raporlar yıl dönümünde değişir); C uç durum böyle kalsın (BİLİNEN SINIR). Kod yeri KTA-HAZIR'ın dosya sınırı dışında → yanıt A ise sonraki devir kod turuna (KTA-2).

KÂHİNE DÜŞEN: karşı yönlü iki açık belge (devredilmiş yıldan gelen açık satış faturasının devir kalemi ile yeni yıldaki açık alış faturası) birbirini YALNIZ Mahsup Et ile kapatır; devirli dosyada
Açık Faturalar, Açık Alacak / Açık Borç ve Alacak Yaşlandırma satırı devirsizle AYNI. Bakım 37 §1.5'in (devirli dosyada açık kalem = devirsiz) karşı yön eki. Modelin bunu zaten veriyorsa
'zaten var' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: kararın örneği (devredilen yılda 1.200 açık satış faturası; 05.01.2027 aynı cariden 600 açık alış faturası; devirli / devirsiz iki dosya); aynı veride sonra 06.01.2027'de 600'lük
Mahsup Et (ders 59: mahsuptan önce ve sonra iki bakış).

### 1.3 Devirli dosyada Mahsup Et devir kalemiyle alış faturasını kapatır (BAŞ MİMAR KARARI — devirli = devirsiz; kullanıcı S-LIMIT-3 = A ile kapsama aldı)
BAŞ MİMAR KARARI (05.12.2026; devirli dosyanın sınamasında görüldü; kullanıcı 05.12.2026 18:47 UTC "önerini yap" ile düzeltmeyi bu sürümün kapsamına aldı): devirli dosyada Mahsup Et, devredilmiş
yıldan gelen cari devir kalemiyle (alacağımız) yeni yıldaki alış faturasını (borcumuz) KAPATIR — faturanın açık / ödenen durumu devirsizle AYNI (cari bakiyesi ve defter iki dosyada zaten aynıydı;
ayrılan yalnız alış faturasının kapanmasıydı). Ölçüt: devirli = devirsiz.
KÂHİNE DÜŞEN: devirli dosyada Mahsup Et'in kapattığı belgeler ve tutarlar devirsizle aynı — alış faturası mahsup tutarı kadar kapanır, devir kalemi o kadar azalır; Açık Faturalar / Açık Alacak /
Açık Borç / gecikmiş devirli = devirsiz. Bakım 36'nın Mahsup Et alış yönü kuralları (S-KS35-6 = A ve S-K4B2-1 / -2 / -4 = A — devirde de ≤ K belgenin K'deki netleşmesi yerinde kalır) AYNEN.
Modelin bunu zaten veriyorsa 'zaten var' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: K = 31.12.2026; cari Kasım 2026'da 1.000 satış faturası (K'de açık); 05.01.2027 aynı cariden 400 alış faturası; 06.01.2027 Mahsup Et (alış faturası ↔ devir kalemi, 400); devirli /
devirsiz. Ders 59 için ayrıca: kısmi mahsup (250) ve devir kaleminden BÜYÜK alış faturası (1.500; mahsup 1.000 — fazlası açık kalır).

### 1.4 Devirden sonra geçen yılın faturasına iade — cari tarafı (S-DKD2-3 = A)
**S-DKD2-3 = A** — devirden SONRA geçen yılın faturasına İADE GİRİLEMİYOR — iade belgesi asıl faturayı zorunlu istiyor, fatura arşivde; istek 'Fatura bulunamadı.' ile reddediliyor (dört alanlı ileti yok), iade seçicisi arşiv faturasını sunmuyor, asıl faturasız iade kaydedilemediği için geçici yol da YOK. Sınama (01.12.2026 taksitli fatura 3 × 300, Aralık tahsilatı 300; 04.01.2027'de 1 adet iade): devirsiz bakiye 150 / devirli 450 (iade girilemedi); Alacak Yaşlandırma 300 / 600. Devirden ÖNCE yazılan iadeler (açılış günü, aynı faturaya iki iade, kalanı aşan iade) devirli = devirsiz — sorun yalnız devirden sonra. Plan: 'arşivdeki faturaya salt okunur başvuru (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari; açık kalem varsa önce onu kapatır; KDV iade ayında; stok yeni yıla girer; e-Belge'de asıl belgeye başvuru'. A (ÖNERİ): plandaki gibi 2.5.2'de yapılır — ayrı ajan (iade penceresi ve fatura yolu; devir dosyalarıyla çakışmaz, KTA-2 ile PARALEL), 7. adımın TEK dar kontrolüne girer; bedeli bir ajan turu daha. B: 2.5.2'de yalnız ret iletisi dört alanlı açık Türkçe olur (iade sonraki sürüme kadar girilemez — Ocak / Şubat iadeleri bekler), tam özellik sonraki sürüme.

DEVİR PLANI G14 'G13 yanıtları' (1), AYNEN: "(1) Ocak'ta Aralık faturasının iadesi — arşivdeki faturaya salt okunur başvuru (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari; açık kalem varsa önce onu kapatır; KDV iade ayında; stok yeni yıla girer; e-Belge'de asıl belgeye başvuru."
KÂHİNE DÜŞEN (cari): devirli dosyada K'den SONRA devredilmiş yılın satış faturasına (ve alış faturasına) iade YAZILABİLİR (asıl faturaya arşivdeki başvuruyla); iade önce o faturanın açık
kalemini (devir kalemi) kapatır, fazlası kendi kuralınla (devirsiz dosyadaki aynı iade gibi). Ölçüt devirli = devirsiz: bakiye, açık kalemler, gecikmiş, yaşlandırma ve — asıl fatura taksitliyse ya da
bir Mevcut Borç kartının içindeyse — kartın taksitleri (S234 / S237 / Y35-13'ün iadenin YAZILDIĞI andaki kilit ölçüsü AYNEN). Modelin devirli dosyada kartın küçülmesini kuramıyorsa o alanlarda
SUS + DENENMEYEN (nedeniyle), bakiye / açık kalem değerle.
SENARYO VERİSİ: kararın sınamasının kurulumu — 01.12.2026 taksitli satış faturası 900 (2 adet; 3 taksit × 300; vadeleri SEN seç — ders 59: iadenin küçülttüğü taksit ile tahsilatın kapattığı taksit
ayrı vadede), Aralık 2026 tahsilatı 300, K = 31.12.2026, 04.01.2027'de 1 adet iade; devirli / devirsiz. Ayrıca: alış faturasına iade (alıştan iade); açık kalemini AŞAN iade (fazla); aynı faturaya iki
iade (biri devirden önce, biri sonra).

### 1.5 Devirli dosyada devredilmiş yılda hareketi olan carinin silinmesi (S-KTAH-2 = A)
**S-KTAH-2 = A** — devirli dosyada devredilmiş yılda hareketi olan, bakiyesi 0 cari SİLİNEBİLİYOR; devirsiz eşinde silme reddediliyor ("Bu carinin 2 cari hareketi var. Hareketi olan cari silinmez; …") — tabanda da var. A (ÖNERİ) devirli = devirsiz: silme reddedilir, açık Türkçe devir cümlesiyle (devredilmiş 2026 yılında kaydı var; ne yapmalı: pasife alın ya da yeni cari açın — DEVİR NEDEN DURDU ilkesi); B silinebilsin (bugünkü; arşivdeki 2026 kapanışında cari var, yeni yılda yok; Silinenler'den geri yüklenebilir); C uç durum böyle kalsın (BİLİNEN SINIR). Kod → yanıttan sonra KTA-2.

KÂHİNE DÜŞEN: modelinde cari silme adımı VARSA: devirli dosyada devredilmiş yılda hareketi olan cari (bakiyesi 0 olsa da) SİLİNMEZ (RET; veri değişmez) — devirsiz dosyadaki 'hareketi olan cari
silinmez' kuralının aynısı; hareketsiz cari ve ilk hareketi K'den sonra olan cari devirsizdeki kuralla. İletinin cümlesi senin işin değil. Modelinde silme yoksa yalnız belgene yaz (kapsam dışı —
DENENMEYEN).
SENARYO VERİSİ: cari 05.11.2026 Borç Yaz 100; 20.11.2026 tahsilat 100 (K bakiyesi 0); K = 31.12.2026; devir; yeni yılda sil. Yanına (ders 59): hiç hareketi olmayan cari; yalnız yeni yılda hareketi olan
ve bakiyesi sonra 0'lanan cari.

### 1.6 d81 kalıntısı — kilitsizken yazılmış iadenin Mevcut Borç kartını küçültmesi: kartın toplamı ve tahsil edileni (S-K4B3-2 = B, S-KLDK-2 = A)
**S-KLDK-2 = A** — Dönem Kilidi'nden SONRA, kilitli dönemdeki bir faturaya BAĞLI İADE faturası kesilirse iade nereye sayılsın? Örnek: SKF faturası 01.12.2026 900 TL; 02.12 Mevcut Borç taksit kartı 600 TL (3 taksit, ilk vade 01.02.2027); 10.12 bağsız tahsilat 300 TL; kilit 31.12.2026; 05.01.2027 SKF2 faturası 300 TL; 10.01.2027 SKF'ye bağlı 300 TL iade. BUGÜN: iade SKF'yi kapatıyor, kilitli dönemde SKF'yi kapatmış olan 10.12 tahsilatı karta kayıyor (kart ödenen 300 / kalan 300); SKF2 300 açık ve GECİKMİŞ 300 — kilit anındaki kapanış kayıyor (S-T4-1 = A bunu kilitten sonra bağlanan tahsilat / mahsup için yasakladı; iade için kural yok). A (ÖNERİ): iade de kilitten sonra bağlanan tahsilat gibi davransın (S-T4-1 = A ile aynı çizgi): kilit anındaki kapanış yerinde kalır, iadenin 300'ü bağsız gibi en eski borca gider → SKF2 kapanır, gecikmiş 0, kart ödenen 0 / kalan 600 (vadesi gelmemiş). B: iade kartı keser (kilitten ÖNCE kesilen iadedeki gibi): kart 300'e iner, SKF2 300 açık ve gecikmiş kalır. C: Uç durum böyle kalsın (BİLİNEN SINIR). Üçünde de cari bakiye 600. Yaygın programlardaki karşılığı doğrulanmadı.

**S-K4B3-2 = B** — iade kilit yokken yazılıyor, kilit sonra konuyor, sonra tahsilat düzenleniyor: yeni kod kartı 900'e büyütüyor ama iki taksitle (01.02'de 300, 01.04'te 600; silinen 01.03 taksiti geri gelmiyor); taban kartı 600'de bırakıyor; bakiye ve gecikmiş ikisinde aynı (kanıt dosyasının adı atıldı). A: böyle kalsın (kural iadenin tarihine ve güncel kilide bakar). B (ÖNERİ): kural yalnız iade kilit VARKEN yazıldıysa uygulansın (kilitsizken yazılan iade eskisi gibi kartı küçültür). C: uç durum böyle kalsın (BİLİNEN SINIR). Kod değişmedi; yanıt sonraki kilit / devir turuna.

KÂHİNE DÜŞEN: bakım 37'nin d81 senaryosu (kilitsizken yazılan iade, kilit sonra) kartın TOPLAMI ve TAHSİL EDİLENİ için hangi kuralına dayanıyor — yeniden oku ve yaz. İki karar metninde
'kilitsizken yazılan iade eskisi gibi kartı küçültür' (S-K4B3-2 B) ve 'iade kartı keser (kilitten ÖNCE kesilen iadedeki gibi): kart 300'e iner' (S-KLDK-2'nin B şıkkı) sözleri var; S-KLDK-2'nin
ilk cümlesi (BUGÜN — ölçüm, kural DEĞİL) başka bir dağılım anlatıyor. Senin kendi kuralların: S234 / S237 (kart vadesi en önce gelen açık taksitten küçülür), C13.4 (3) 'bağlar önce', §37 Y25-3
(S239 — iade önce dış açık). SORU: asıl faturanın kartın DIŞINDA kalan kısmını iadeden ÖNCE BAĞSIZ bir tahsilat kapatmışsa, bağlı iade için o dış kısım 'açık' mı ('bağlar önce' → iade dış kısmı
kapatır, bağsız tahsilat sıradaki borca — karta — akar; kart küçülmez) yoksa 'kapalı' mı (zaman sırası → iade S234 ile kartı küçültür)? İki okumada kartın toplamı / tahsil edileni / kalanı, taksit
taksit açık tutar ve vadeler, bakiye ve kartın vadelerinden sonraki iki bakış gününde gecikmiş — ELLE HESAPLA. Kendi kararlarından TEK okuma çıkıyorsa hangi sözüne dayandığını yaz ve modeli ona göre
bırak ya da düzelt (düzeltirsen eski → yeni, anahtar anahtar); iki okuma kalıyorsa 'KULLANICIYA SORULMALI' (iki okuma + her birinde yukarıdaki sayılar; uç durumsa üçüncü seçenek 'Uç durum böyle
kalsın (BİLİNEN SINIR)') ve o iki alanda (kart toplamı, tahsil edilen) SUS. Programın bu senaryodaki sayıları sana VERİLMEZ (ders 40).

### 1.7 Yeni yıla taşınan POS tahsilatları — cari tarafı (S-KTAX-1 = A; S-D4A11-2 = A)
**S-KTAX-1 = A** — faturanın peşin tahsilatı olarak kartla alınmış POS, taksitlerinin bir kısmı bankaya geçmiş taksitli POS, kayıt tahsilatı ve stok satışı hâlâ devri durduruyor; program 'devri bekletin' diyor ama beklemek devri AÇMIYOR (yeni yılda bankaya geçse de durdurur). Örnek: 31.12'de kartla ödenmiş 600 TL'lik satış faturası (valör 04.01) varsa o dosyada 2.5.2 ile devir hiç yapılamaz. A (ÖNERİ): bu dört durum da 2.5.2'de yeni yıla taşınır (ayrı ajan, KTA-2 ile aynı anda; para çekirdeğine dokunur — yeniden koşu, dar kontrol, kâhin karşılaştırması AYNEN); veri onarımı isteyen uç durumlar (Banka Fişi'nden yazılmış POS satırı, Onarım Bekliyor, asıl işlemi bulunamayan, POS bakiyesi tutmazlığı) durdurmaya devam eder. B: bu sürümde böyle kalsın (BİLİNEN SINIR) — ileti dürüstleşir ('bu tür tahsilat varken bu sürümde devir yapılamaz'), bu müşteriler devri sonraki sürümde yapar. Her iki seçenekte de yanıltıcı 'devri bekletin' cümlesi sonraki devir turunda düzeltilir (DEVİR NEDEN DURDU kuralı — soru değil).

KÂHİNE DÜŞEN (cari): kararın dört durumunda (satış faturasının peşin tahsilatı POS'la; taksitlerinin bir kısmı bankaya geçmiş taksitli POS; kayıt tahsilatı; stok satışı) devir YAPILIR; carinin
bakiyesi, açık kalemleri, gecikmiş ve yaşlandırma devirli = devirsiz; POS'un yeni yılda bankaya geçişi cari tarafını değiştirmez. Kararın saydığı veri onarımı isteyen uç durumlar devri durdurmaya
devam eder — modelinde varsa RET senaryosu. Modelinde olmayan tür (ör. kayıt tahsilatı, stok satışı): kapsam dışı (DENENMEYEN, nedeniyle).

## 2. MUHASEBE KÂHİNİ — BAKIM 18 (DEVİR BAKIMI K-D 6)

### 2.1 Mahsuptan sonra değişmiş KDV ayı devri durdurur (S-DKD2-2 = A)
**S-DKD2-2 = A** — Aralık KDV'si mahsup edildikten SONRA Aralık tarihli yeni satış girilirse ay 'Mahsuptan Sonra Değişti' olur. Bugün devir DURMUYOR (yalnız hiç mahsup edilmemiş ay durduruyor — S-D4A8-2); yeni yılda 391'de 'Aralık 2026' dönemli 20,00 TL açılıyor ve HİÇBİR mahsupla kapanamıyor (Aralık devredildiği için yeni yılda mahsup edilemez; Ocak mahsubu önceki dönemli tutarı almaz); yeni yılın KDV Mahsup Fişi penceresi ayı 'Devirden önce mahsubu yapılmamış önceki yıl ayı (Aralık 2026)' diye YANLIŞ adlandırıyor (ay mahsup edilmişti). Sınama (iki TZ aynı): Kasım satış 1.000 + 200 KDV ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve mahsup; sonra 28.12 satış 100 + 20 KDV → devir 'tamam', yeni yılda 391 / 2026-12 = −20,00. A (ÖNERİ): devredilen yılın mahsuptan sonra değişmiş ayı da devri DURDURUR (S-D4A8-2'nin uzantısı; program bugün de bu durumda 'mahsubu geri al + yeniden mahsup et' istiyor — S4); ileti dört alanlı: ne oldu (Aralık 2026 mahsubundan sonra kayıt değişti, fark tutarı), neden duruyor, ne yapmalı (KDV Mahsup Fişi'nde Aralık mahsubunu geri al → yeniden mahsup et → Ön İzleme'yi yeniden başlat), nereye. B: devir durmaz, yalnız uyarır; yeni yıldaki cümle ayı 'mahsuptan sonra değişmiş' diye doğru adlandırır, tutar için elle yol gösterilir. C: Uç durum böyle kalsın (BİLİNEN SINIR). NOT: aynı kökün İndirilecek KDV'yi AZALTAN eşi (mahsuptan sonra girilen Aralık alış iadesi — S4 farkı sonraki aya taşır) DENENMEDİ; kod turunda denenir, farklı davranırsa yeniden sorulur.

KÂHİNE DÜŞEN: devir ön denetimi — devredilen yılın bir ayının KDV mahsubundan SONRA o ayın KDV'si değişmişse (mahsup fişinin tutarları ayın güncel KDV'siyle tutmuyorsa) devir RET (fiş
yazılmaz, yeni yıl açılmaz); bakım 16'nın mahsupsuz ay durdurmasının (S-D4A8-2 = B + C) uzantısı; önceki yılların ayları için S-D4A8-2'nin bilgi kuralı AYNEN (durdurmaz). Kullanıcı o ayın mahsubunu
geri alıp yeniden mahsup edince devir yapılır; yeni yılda devredilen yılın dönemine ait açık KDV tutarı kalmaz (191 / 391 / 190 / 360 açılışı = arşiv kapanışı). İndirilecek KDV'yi AZALTAN eş
(mahsuptan sonra girilen alış iadesi): kararın NOT'u 'kod turunda denenir, farklı davranırsa yeniden sorulur' diyor — bu eşte SUS (DENENMEYEN); kendi beklentini raporda yalnız bilgi olarak yaz.
Modelinde KDV mahsubunun geri alınması yoksa §4 (d).
SENARYO VERİSİ: kararın sınaması AYNEN (Kasım satış 1.000 + 200 KDV ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve mahsup; sonra 28.12 satış 100 + 20 KDV → devir); ikinci adım: Aralık mahsubu
geri alınır → yeniden mahsup → devir. Ders 59: yalnız mahsupsuz ayı durduran model ilk adımda devri yapar → kırmızı; önceki yılın değişmiş ayını da durduran model → ayrı senaryoda (önceki yılın
mahsuptan sonra değişmiş ayı) kırmızı.

### 2.2 Devirden sonra geçen yılın faturasına iade — defter tarafı (S-DKD2-3 = A)
Karar 1.4'te AYNEN; devir planının metni 1.4'te AYNEN.
KÂHİNE DÜŞEN: iade fişi YENİ yılda (iadenin tarihinde); satış iadesinde planın sözü '610 / 191 ↔ cari'; alış iadesinde senin kural kitabındaki alıştan iade düzeni; KDV iade AYINDA (o ayın mahsubuna
girer); stok yeni yıla girer (stok modelin varsa); arşiv yılına fiş YAZILMAZ. Ölçüt devirli = devirsiz (120 / 320, 610, KDV hesapları, stok). Senin bugünkü satış iadesi fişin planın '610 / 191'
düzeninden farklıysa (ör. KDV'yi başka hesaba yazıyorsa) devirli ile devirsiz bu hesapta ayrışır → BAŞ MİMAR KARARI GEREKİYOR (iki okuma + her birinde hesap bakiyeleri); o hesapta SUS.
SENARYO VERİSİ: 1.4 ile aynı veri (satış ve alış iadesi; açık kalemini aşan iade; aynı faturaya iki iade); Ocak 2027 KDV mahsubu iadeyle birlikte.

### 2.3 Yeni yıla taşınan POS tahsilatları — defter tarafı (S-KTAX-1 = A; S-D4A11-2 = A)
**S-D4A11-2 = A** — devir tarihinde bankaya henüz geçmemiş POS satışı yeni yıl dosyasına nasıl açılsın? Ölçüm (TUR 11, iki TZ): banka POS'unda komisyon SATIŞTA yazılıyor (800 satış → bekleyen 780 + komisyon gideri 20); ödeme kuruluşunda komisyon AKTARIMDA (bekleyen 800). Bugün devir bu durumda DURUYOR (açık Türkçe cümleyle). A (ÖNERİ): iki satır — bekleyen POS brüt 800 borç, daha önce yazılmış komisyon 20 için ters satır; açılış bakiyesi 780 (eski yılın defteriyle aynı), yeni yılda bankaya geçiş ekranı bankanın POS dökümündeki brüt / komisyon tutarlarını AYNEN gösterir; B: tek satır NET 780 (devir fişleri genelde bakiye taşır); bakiye aynı, yeni yıldaki bankaya geçişte brüt / komisyon ayrımı görünmez. Yaygın programlar (doğrulanmamış genel uygulama — hafızadan dayanak yazılmaz): açılış fişi hesap bakiyesini taşır; POS ayrıntısı ayrı modülde tutulur.

KÂHİNE DÜŞEN: S-D4A11-2 = A'nın kuralı (bekleyen POS brüt borç + daha önce yazılmış komisyon için ters satır; açılış bakiyesi eski yılın defteriyle aynı; yeni yılda bankaya geçişte brüt /
komisyon AYNEN) S-KTAX-1 = A'nın dört durumuna da: (i) satış faturasının peşin tahsilatı POS'la; (ii) taksitli POS — bir kısmı K'den önce bankaya geçmiş, kalanı K'de bekliyor (açılışta yalnız
bekleyen kısım); (iii) kayıt tahsilatı POS'la; (iv) stok satışı POS'la. Her birinde iki komisyon türü (satışta yazılan banka POS'u / aktarımda yazılan ödeme kuruluşu) — modelinde olanlar.
Beklenen: açılış ve Ocak'taki aktarım satırları (108 / 102 / 653) ve cari (120) devirli = devirsiz. Kararın saydığı veri onarımı isteyen uç durumlar devri durdurur — modelinde varsa RET senaryosu.
Modelinde olmayan tür: kapsam dışı (DENENMEYEN).
SENARYO VERİSİ: K = 31.12.2026; her tür ayrı işlem, brüt 800, komisyon 20, valör 05.01.2027; (ii) için 3 taksit (300 / 300 / 200), ilki 20.12.2026'da bankaya geçmiş; ayrıca bir türde 08.01.2027'de
kısmi POS iadesi 200 (1.1 ile birlikte — S-KC37-1 = B'nin defter karşılığı; yeni defter kuralı YOK, bugünkü POS iadesi kuralın — bakım 17 §2.4 (iii) — ve devirli = devirsiz).

### 2.4 Kilitli / devredilmiş dönemdeki POS tahsilatının yeni yıldaki iadesi — defter tarafı (S-KC37-1 = B)
Karar 1.1'de AYNEN. KÂHİNE DÜŞEN: yeni defter kuralı yok — iadenin fişi bugünkü POS iadesi kuralınla; devirli = devirsiz. Modelin bu sınıfın defter tarafını SUS'ta tutuyorsa nedeniyle yaz.

## 3. BU BAKIMA GİRMEYENLER
- S-DKD2-1 = A (Devri Yenile'nin kendi iç denetimi):
**S-DKD2-1 = A** — Devri Yenile'nin iki denetim açığı. B1 (ORTA): Yenile yeni yıla yazdığı açılışları arşivin kapanışıyla ya da devrin denetlenmiş yeni yılıyla KARŞILAŞTIRMIYOR — bugün sayılar doğru; yalnız Yenile'nin yazma adımında bir program hatası olursa yanlış açılış sessizce kalır (sınamada yazma adımına bilerek 1,00 TL eklendi: Yenile 'tamam', Mutabakat yeşil, cari açılışı 901 ↔ arşiv 900, açılış fişi değişmedi). B4 (DÜŞÜK): Yenile'nin Mutabakat karşılaştırması yalnız denetimin ADINA bakıyor — Yenile'den önce zaten kırmızı olan bir denetim Yenile'den sonra kötüleşirse (adet 1 → 2) Yenile yine 'tamam'. A (ÖNERİ): B1 KTA-2'de kapatılır (takastan önce yeni yılın devir satırlarının toplamları — cari başına, kasa, stok, KDV, banka, açılış fişi — devrin denetlenmiş yeni yılıyla karşılaştırılır; fark varsa Yenile dört alanlı açık Türkçe iletiyle durur, veri değişmez); B4 BİLİNEN SINIR (DURMA KURALI: DÜŞÜK). B: ikisi de KTA-2'de. C: Uç durum böyle kalsın — ikisi de BİLİNEN SINIR.
  KÂHİNE DÜŞEN: YOK — Yenile'nin yazma adımının denetimi programın iç denetimidir (yazma adımına bilerek hata katmak kâhinin işi değil). Yenile'den sonra yeni yılın açılışlarının arşiv
  kapanışına eşitliği senin değişmezin (bakım 15–17): 'zaten var — §X' yaz, yeni senaryo AÇMA.
- 'Sırayla Mahsup Et' düğmesi (S-D4A11-1 = A — ekran): ay ay mahsuptan farklı yeni defter kuralı yok; modelinde ay ay mahsup varsa 'zaten var'.
- İleti cümleleri (yanıltıcı 'devri bekletin' cümlesinin düzeltilmesi, dört alanlı durdurma iletileri, silme reddinin cümlesi, iade reddinin cümlesi): iletinin metni kâhinin işi değildir.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (bakım 36 §3 AYNEN).
- 102.00 'Hesabı Atanmamış Banka' kovası: bakım 36'daki kararla SUS AYNEN.
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 10.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) POS iadesinin açtığı ayrı borç kalemi ve vadesi (1.1 — POS iadesi adımı modelde zaten varsa); (b) devirli dosyada
devredilmiş yılın faturasına iade — asıl faturaya arşivdeki başvuru (1.4 / 2.2); (c) cari silme adımı (1.5 — yalnız modelinde carinin yaşam döngüsü zaten varsa); (d) KDV mahsubunun geri alınması
(2.1 — modelde yoksa); (e) POS tahsilatının kaynağı (2.3 — var olan POS / tahsilat adımına bir 'kaynak' alanı olarak: peşin fatura tahsilatı, taksitli POS, kayıt tahsilatı, stok satışı; kayıt ya da
stok modülü dile EKLENMEZ — modelinde yoksa o tür kapsam dışı). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan raporun
"SÜRÜCÜ İÇİN" bölümünde alan alan (adım adı, alanlar, anlamı, beklenen ret kodları).
