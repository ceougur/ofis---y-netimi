# CARİ KÂHİNİ BAKIMI 39 + MUHASEBE KÂHİNİ BAKIMI 19 (DEVİR BAKIMI K-D 7) — KARAR GİRDİSİ (2.5.2; devir / POS / kilit kısmının dördüncü bakımı; ana oturum yazdı, 10.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md` — son bakım 38 = §50;
muhasebe: `test/bagimsiz/muhasebe/README.md` — son bakım 18 / K-D 6).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi ve S7B1-B'nin sonundaki süreç cümlesi atıldı); içlerindeki "program …", "bugün …",
"ölçüm …", "ÖLÇÜLDÜ …", "sınama …", "s7-c / s7-d …", "2.5.1'de …", "2.5.2'nin şimdiki kodu …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen
şıktır (seçeneğin kendi cümlesi). Kullanıcı kararının kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" başlıklı
satırlar yalnız KURULUMDUR (veri, sıra, tarih): beklenen değerleri SEN kendi modelinle, kararlardan hesaplarsın — girdide beklenen sayı verilmediyse uydurma, hesapla. Bir kuralın iki okuması çıkarsa
KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran, sütun, adım) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e,
nedeniyle) — §4'ün yetkisi dışında. "devirli = devirsiz" ölçütü devir planının ve senin belgelerinin değişmezidir; bu girdide yeni bir kural değil, kararların ölçütü olarak geçer.

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 10.12.2026 16:03 UTC, AYNEN: "Önerilerini uygula" — KS38-1 = A, KS38-2 = B, KS38-3 = A (o an açık üç soru; üçü öneriyle yazılmıştı; para / kapama kuralı kullanıcının kendi iletisiyle — ders 43).
- 10.12.2026 16:23 UTC, AYNEN: "C şıkkı" — S7B1-B = C.
- 10.12.2026 10:21 UTC, AYNEN: "önerini uygula" — S-KTA2-1 = B.
- 10.12.2026 11:10 UTC, AYNEN: "ÖNERİLERİNİ YAP" — S-KTAPOS-1 = B, S-KTAPOS-2 = A.
- 10.12.2026 03:46 UTC, AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula." — S-KTAH-1 = A (bakım 38 §1.2'de işlendi; 1.7 bunun iade belgesi eşi).
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — "eski sürümden gelen veri" senaryoları 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. CARİ KÂHİNİ — BAKIM 39

### 1.1 Kilitli / devredilmiş dönemdeki BAĞSIZ ya da taksit kartlı POS tahsilatının kilitten sonraki iadesi (KS38-1 = A)
**KS38-1 = A** — kilitli ya da devredilmiş dönemde BAĞSIZ ya da taksit kartlı POS tahsilatının kilitten sonraki iadesi carinin hangi kalemini açar? Örnek: F1 300 TL (vade 01.12), F2 200 TL (vade 10.12); 05.12 bağsız POS tahsilatı 500 TL; kilit / devir 31.12; 08.01 iade 200 TL. A (KC-38 önerisi): kapanışlar değişmez, iade 200 TL ayrı borç kalemi (vade 08.01) — 20.01'de gecikmiş 200, yaşlandırmada 0–30 gün. B: en son kapanan fatura geri açılır — F2 200 TL kendi vadesiyle (10.12) açık, yaşlandırmada 31–60 gün; kilitli dönemin kapanışı değişir. C: uç durum böyle kalsın (BİLİNEN SINIR — iki kâhin bu sınıfta susmaya devam eder). ÖNCEKİ KARARLAR (ana oturum okudu): 2.5.1 S-KD3-1 = a (kilitli / devredilmiş dönemdeki tahsilatın kilitten sonraki kısmi POS iadesi kilitli dönemi değiştirmez, AYRI kalem; bağlı / bağsız ayrımı yazmıyor) ve 2.5.2 S-KC37-1 = B (bağlı tahsilatta ayrı kalem) A yönünde. Yaygın programlarda: okunmadı. PROGRAMIN BUGÜNKÜ DAVRANIŞI — ÖLÇÜLDÜ 10.12.2026 15:12 UTC (ana oturum; s7-c = t252-s7-c; bu örnek bire bir, iki TZ AYNI; D BM-KS38-OLC): A GİBİ — F1 açık 0, F2 açık 0, cari bakiye 200, 20.01'de gecikmiş 200; Vade Takip / takvim / projeksiyonda F1 ve F2 yok, carinin 200 TL'lik tek kalemi var. HANGİ SEÇENEK KOD DEĞİŞİKLİĞİ İSTER: A → program DEĞİŞMEZ (iki kâhin bu sınıfı sonraki kâhin bakımında öğrenir); B → KOD DEĞİŞİR (kilitli dönemin kapanışı değişir — birleşik düzeltme turuna); C → program değişmez. DENENMEYEN: taksit kartlı POS örneği ölçülmedi — A ya da C'de kâhin bakımı kart örneğini de ekler, program onunla karşılaştırılır. ÖNERİ: A (program zaten böyle; S-KD3-1 = a ve S-KC37-1 = B ile aynı yön; kilitli dönem değişmez).

KÂHİNE DÜŞEN: bakım 38'de bu sınıfta açılan SUS KALKAR. Kural: bakım 38 §1.1'in (S-KC37-1 = B — bağlı tahsilat) ayrı borç kalemi BAĞSIZ tahsilata ve taksit kartına bağlı POS tahsilatına da uygulanır —
kilitli / devredilmiş dönemin kapanışları değişmez, iade tutarında iade günü vadeli AYRI borç kalemi açılır. Devirli dosyada da aynı (devirli = devirsiz). Alt durumlar (her biri ayrı cari — ders 59):
(i) kilitli, devirsiz dosya — bağsız tahsilat; (ii) devirli dosya — bağsız tahsilat (tahsilat devredilen yılda); (iii) taksit kartına bağlı POS tahsilatı (kilitli dönemde), kilitten sonra kısmi iade —
var olan adımlarınla kurulabiliyorsa (kurulamıyorsa DENENMEYEN, nedeniyle; §4).
SENARYO VERİSİ: kararın örneği AYNEN, yıl 2026 → 2027 (F1 300 vade 01.12.2026; F2 200 vade 10.12.2026; 05.12.2026 bağsız POS tahsilatı 500; kilit / K 31.12.2026; 08.01.2027 iade 200). Kararın kendi sayıları
(F1 / F2 açık 0; carinin 200'lük tek kalemi vade 08.01.2027; 20.01.2027'de gecikmiş 200; yaşlandırmada 0–30 gün) ELLE doğrulanır. (iii) için kart ve vadeleri SEN seç — ders 59: A ile B'yi (iade
kart taksitini / faturayı geri açar) hem açık kalemde hem yaşlandırma diliminde ayıran bakış günü.

### 1.2 Ayrı POS iadesi kalemi yazıldıktan sonra kilit kaldırılır ya da tahsilattan önceki bir güne alınırsa (KS38-2 = B)
**KS38-2 = B** — ayrı 'POS İadesi' kalemi yazıldıktan SONRA kilit kaldırılır ya da tahsilattan önceki bir güne alınırsa kalem kalır mı? Örnek (cari kâhini d85 C2): F2 500 TL (vade 20.09); 05.10 bağlı POS tahsilatı 500 TL; kilit 31.10; 05.11 iade 100 TL; sonra kilit 03.10'a alınır. A (KC-38 önerisi): kalem kalır — F2 0, gecikmiş 100 TL (vade 05.11). B: kalem kalkar — F2 100 TL kendi vadesiyle (20.09) açık (S-SUR-1 = B kuralı). C: uç durum böyle kalsın (BİLİNEN SINIR). ÖNCEKİ KARARLAR BİRBİRİNE ZIT YÖN GÖSTERİYOR (ana oturum okudu): 2.5.1 BM-K2-3 (baş mimar KABULÜ — 'S-KD3-1 = a yalnız KİLİTLİ dönem için; kilit kalkınca S-SUR-1 = B geçer' = B; 2.5.1 programı böyleydi) ↔ 2.5.2 S-K4B4-1 = A ('kilitsizken yazılıp kilitten sonra düzenlenen iadede ölçü ilk yazılış anı') ve muhasebe kâhininin bugünkü okuması (kalem yazıldığı andaki kilitle) = A. Yaygın programlarda: okunmadı. PROGRAMIN BUGÜNKÜ DAVRANIŞI — ÖLÇÜLDÜ 10.12.2026 15:12 UTC (ana oturum; s7-c; d85 C2 bire bir, iki TZ AYNI; D BM-KS38-OLC): B GİBİ — F2 100 TL açık (kendi vadesi 20.09), gecikmiş 100, bakiye 100; ayrı kalem yok (2.5.1'deki gibi). HANGİ SEÇENEK KOD DEĞİŞİKLİĞİ İSTER: A → KOD DEĞİŞİR (kilit kalkınca / tahsilattan önceki güne alınınca da ayrı kalem kalmalı — birleşik düzeltme turuna); B → program DEĞİŞMEZ (iki kâhin B'yi sonraki kâhin bakımında öğrenir; muhasebe kâhininin bugünkü A okuması değişir); C → program değişmez (B gibi kalır), iki kâhin susar. ÖNERİ: B — ayrı kalemin tek nedeni kilitli dönemi korumak; kilit tahsilatın önüne alınınca bu neden kalkar ve borç faturanın kendi vadesiyle görünür (yaşlandırma gerçek vadeyi gösterir); program ve 2.5.1 böyle, kod değişmez. S-K4B4-1 = A kilit DEĞİŞMEDEN düzenlenen iade içindi; bu soru kilidin kendisi değişince ne olacağı. ÇOK UÇ olduğu için C de uygun.

KÂHİNE DÜŞEN: bakım 38'de bu sınıfta açılan SUS KALKAR. Kural: ayrı kalem kilitli dönemi korumak içindir; kilit kalkınca ya da tahsilattan ÖNCEKİ bir güne alınınca ayrı kalem KALKAR, iade
asıl faturayı (S-SUR-1 = B kuralınla) açar — fatura kendi vadesiyle açık görünür. Kilit değişmeden iadenin düzenlenmesi bu sınıf DEĞİLDİR (bakım 37'nin S-K4B4-1 = A kuralı AYNEN).
SENARYO VERİSİ: kararın örneği senin d85 C2 senaryon (F2 500 vade 20.09; 05.10 bağlı POS tahsilatı 500; kilit 31.10; 05.11 iade 100; sonra kilit 03.10'a alınır) — kararın sayıları (F2 100 açık, vade
20.09, gecikmiş 100, bakiye 100) ELLE doğrulanır. Ders 59 eşleri (ayrı cariler): kilit TAMAMEN kaldırılır; kilit tahsilatla iade ARASINDAKİ bir güne alınır (tahsilat hâlâ kilitli dönemde); kilit
önce tahsilattan önceye alınır, sonra yeniden tahsilatı kapsayan güne getirilir. Son iki eşte kendi kurallarından TEK okuma çıkmıyorsa 'KULLANICIYA SORULMALI' (iki okuma + her birinde açık kalem,
vade, gecikmiş; çok uç olduğu için üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)') ve o alanlarda SUS.

### 1.3 Kilit yokken yazılmış (kilit sonradan konmuş) satış iadesinde Mevcut Borç kartının gösterimi (KS38-3 = A)
**KS38-3 = A** — dönem kilitlenmeden ÖNCE yazılmış (kilit sonradan konmuş) bir satış iadesi, Mevcut Borç taksit kartını ekranda nasıl göstersin? Örnek (cari kâhini d81): SKF faturası 01.12 900 TL; 02.12 Mevcut Borç kartı 600 TL (3 × 200, ilk vade 01.02); 10.12 bağsız tahsilat 300 TL; 05.01 SKF2 300 TL; 10.01 SKF'ye bağlı 300 TL iade (kilit YOKKEN); sonra kilit 31.12. İKİ SEÇENEKTE AYNI: bakiye 600, SKF2 300 açık, kartın Kalan'ı 300, taksit kalanları 01.02: 0 / 01.03: 100 / 01.04: 200, 15.01'de gecikmiş 300, 15.03'te 400, 15.04'te 600. AYIRAN YALNIZ kartın Toplam / Ödenen gösterimi. A (ÖNERİ): 2.5.1'deki gibi (program bugün böyle — s7-c, iki TZ; 2.5.1'in gerçek koduyla KTA-2 D81 tablosu): kart Toplam 600, Ödenen 300, Kalan 300 — S-K4B3-2 = B'nin 'kilitsizken yazılan iade ESKİSİ GİBİ' sözü; güncellemede ekran değişmez; program DEĞİŞMEZ, kâhin sonraki kâhin bakımında A'yı öğrenir. B: kartın toplamı küçülür: Toplam 300, Ödenen 0, Kalan 300 — iade kartı 'keser' (S-K4B3-2 = B'nin 'kartı küçültür' sözü ve S-KLDK-2'nin B seçeneğindeki 'kart 300'e iner' cümlesi; KC-38 kâhininin okuması); 10.12 tahsilatı faturanın kart dışı kısmında kalır → KOD DEĞİŞİR (kart gösterimi; birleşik düzeltme turuna). C: uç durum böyle kalsın (BİLİNEN SINIR — kâhin bu iki anahtarda susar; program A gibi kalır). Yaygın programlarda: okunmadı. Yanıta kadar ne kodda ne kâhinde kesinleşir (yapım aşaması listesinde 'KC-38 — d81 kart gösterimi' paketinde bekler).

KÂHİNE DÜŞEN: bakım 38'in 1.6 için verdiği tek okuma (Y38-4 — kart toplamı 300, tahsil edilen 0) bu kararla GERİ ALINIR: kilit yokken yazılmış iadede kart Toplam 600 / Ödenen 300 / Kalan 300
(kararın 'İKİ SEÇENEKTE AYNI' sayıları AYNEN geçerli). d81 / d86 / d87'de kart toplamı ve tahsil edilen eski → yeni, anahtar anahtar. Hangi kuralının bu sonucu verdiğini yaz (bakım 38'in
girdisindeki iki okumadan hangisi — dayandığın sözlerle); kural değişikliği yalnız bu sınıfla sınırlı (kilit VARKEN yazılan iade — S-KLDK-2 = A / S-K4B3-2 = B — DEĞİŞMEZ).
SENARYO VERİSİ: kararın örneği (senin d81 senaryon) AYNEN; bakış günleri 15.01 / 15.03 / 15.04 (kararın gecikmiş sayıları 300 / 400 / 600) ve kartın vadelerinden birinin ertesi günü.

### 1.4 2.5.1'in Dönem Kilidi varken yazdığı (yazım anı işareti olmayan) satış iadesi (S-KTA2-1 = B)
**S-KTA2-1 = B** — 2.5.1'in Dönem Kilidi VARKEN yazdığı (yazım anı işareti olmayan) satış iadesi. Örnek (KTA-2 D81 tablosu): satış faturası SKF 900 + ikinci fatura SKF2 300, kartlı alacak 600, 10.12 tahsilat 300, kilit 31.12, kilitten SONRA 2.5.1 ile SKF'ye bağlı iade 300. 2.5.1'in kendi sonucu: SKF2 açık 300, Gecikmiş Borç 300, kart 600 / Kalan 300 / Ödenen 300; 2.5.2'nin şimdiki kodu (kilit kuralı S-KLDK-2 = A bu iadeye de uygulanıyor, kilit geçmişinden okunarak): SKF2 açık 0, Gecikmiş 0, kart 600 / Kalan 600 / Ödenen 0; bakiye ikisinde 600. Yani 2.5.1'den 2.5.2'ye geçen kullanıcıda bu iadeli dosyada açık fatura / gecikmiş / kart kalanı güncellemeyle SESSİZCE değişir. Önceki iki karar iki yöne çekiyor: S-K4B3-2 = B ('kural yalnız iade kilit VARKEN yazıldıysa') A'ya, S-K4B2-3 = A ('2.5.1 verisi olduğu gibi kalır — kural yalnız 2.5.2'de yazılan iadeye; eski kayıtta sessiz para hareketi yok') B'ye. A (KTA-2 ajanının önerisi): şimdiki kod — kilit varken yazılmış her iade kilit kuralına girer (2.5.2'nin yazdığıyla aynı); B (BAŞ MİMAR ÖNERİSİ): işaretsiz (2.5.1 ve öncesinin yazdığı) iade 2.5.1'deki gibi kalır — güncellemede sayı değişmez, yeni kural yalnız 2.5.2'nin yazdığı (işaretli) iadeye; C (uç durum — kilitli dönemden sonra kilitli faturaya iade yazmış 2.5.1 kullanıcısı): şimdiki hâli kalsın, BİLİNEN SINIR yazılır. Yaygın programlar için doğrulanmış belge okunmadı (hafızadan dayanak yazılmaz). Yanıta kadar ne kodda ne kâhinde kesinleşir.

KÂHİNE DÜŞEN: belgene kural olarak yaz — 2.5.1 ve öncesinin yazdığı iade 2.5.1'deki gibi kalır; kilit kuralları (S-KLDK-2 = A, S-K4B3-2 = B, bakım 38 §1.1) yalnız 2.5.2'nin YAZDIĞI iadeye.
SENARYO AÇMA: senin dilin bir iadeyi 'eski sürümün yazdığı' diye kuramaz; bu sınıfın bağımsız beklentisi 2.5.1'in gerçek kodudur (eski sürüm fark testi — ana oturum). DENENMEYEN'e nedeniyle yaz.

### 1.5 Devirli dosyada kısmen bankaya geçmiş POS kaydına yeni yılda iadenin üst sınırı (S-KTAPOS-1 = B)
**S-KTAPOS-1 = B** — devirden sonra yeni yılda, taksitlerinin bir kısmı eski yılda bankaya geçmiş (kısmi aktarımlı) POS kaydına iadenin ÜST SINIRI. Örnek: 15.10'da 1.200 TL 3 taksit; iki taksit (800) eski yılda bankaya geçti, 400 yeni yıla taşındı; yeni yılda 300 iade yapıldı, sonra 500 TL daha iade isteniyor. Devirsiz dosya kabul eder (kaydın bütünü 1.200 − 300 = 900'e kadar); devirli dosya reddeder ('satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL' — kullanıcı 1.200'lük satışı bilir, 'satış 400' yanıltıcı). A: böyle kalsın — yeni yılda iade en çok taşınan kısım kadar (ileti 'yeni yıla taşınan kısım 400,00 TL' diye düzeltilir); B (ÖNERİ — KTA-POS ajanı ve baş mimar): devirsizdeki gibi kaydın bütünü üst sınır (devirli = devirsiz ilkesi; yeni yıl kopyasına asıl brüt yazılır, POS iade denetimi onu okur; ileti kendiliğinden doğru); C (uç durum): böyle kalsın, BİLİNEN SINIR. Yaygın programların davranışı doğrulanmadı (dayanak yazılmaz). Yanıta kadar ne kodda ne kâhinde kesinleşir.

KÂHİNE DÜŞEN (cari): modelinde POS iadesinin üst sınırı (aşan iade RET) VARSA devirli dosyada sınır devirsizdeki gibi kaydın BÜTÜNÜ (önceki iadeler — devredilen yıldakiler dahil — düşülür); yoksa
yalnız belgene yaz (kapsam dışı — DENENMEYEN). Muhasebe tarafı 2.3'te.
SENARYO VERİSİ: kararın örneği, yıl 2026 → 2027 (15.10.2026 1.200 POS, 3 taksit 400; iki taksit 2026'da bankaya geçer; K 31.12.2026; 10.01.2027 iade 300; 15.01.2027 iade 500) — devirli / devirsiz.
Ders 59: ardından 20.01.2027'de 450'lik üçüncü iade (kaydın bütününü aşar → iki dosyada RET) ve yalnız taşınan kısmı sayan okumayı ayıran 500'lük iade.

### 1.6 Kayıt tahsilatı ve stok satışından alınmış, K'de bankaya geçmemiş POS'un yeni yıla taşınması (S-KTAPOS-2 = A)
**S-KTAPOS-2 = A** — S-KTAX-1 = A ile 'kayıt (dosya) tahsilatı ve stok satışı da 2.5.2'de yeni yıla taşınır' denmişti; KTA-POS bu ikisini YAPAMADI — devrin bu türlerde bıraktığı POS izi yeni yıl dosyasında stok miktarı / Mutabakat kuralına ve Devri Yenile'nin silme adımına çarpıyor; doğru çözüm GÖÇ (iz satırına 'rol' bilgisi) + bu iki tabloyu okuyan ~20 yerde süzgeç + Devri Yenile değişikliği = AYRI bir devir turu (para çekirdeği; dar kontrol, kâhin karşılaştırması AYNEN). Bugün bu iki türde K'de bankaya geçmemiş POS devri DURDURUR; ileti artık dürüst: valörü K ve öncesindeyse 'bankaya geçişini işleyin' (işlenince devir açılır), valörü K'den sonraysa devir o dosyada yapılamaz, destek cümlesi. Kayıt tahsilatı 2.4.5'ten beri yeni girişe kapalı (yalnız eski taksitli POS'lar — örn. bir hukuk bürosunun Eylül 2026'da 6 taksitle aldığı dosya ücreti: kalan taksitlerin valörü 2027'de olduğu için o büroda devir hiç yapılamaz); stok satışında Aralık sonundaki her kartlı satış (valörü Ocak) devri durdurur. A (BAŞ MİMAR ÖNERİSİ): 2.5.2'de yapılır — ayrı devir turu (KTA-POS2; teknik yol baş mimar kararı: devrin mevcut 'devir işareti' düzeniyle aynı biçimde rol sütunu; S-KTAPOS-1 de aynı turda), son aday yaklaşık bir devir turu + bir dar kontrol gecikir, kullanım hakkı harcar; B: sonraki sürüme — 2.5.2'de bu iki türde durdurma ve dürüst ileti kalır, BİLİNEN SINIR (müşteri valörü K'den sonra olan böyle bir POS'u varsa devri sonraki sürümde yapar).

KÂHİNE DÜŞEN (cari): bakım 38 §1.7 (S-KTAX-1 = A) bu iki türü zaten saymıştı; bu karar kapsamın 2.5.2'de yapıldığını söyler. Modelinde kayıt / stok yoksa 'kapsam dışı' AYNEN; varsa 'zaten var — §X'
ya da eksik alt durumu ekle: taksitlerinin bir kısmı K'den önce bankaya geçmiş; K'den önce kendi kısmi iadesi olmuş.

### 1.7 K'de açık iade belgesinin devri (BAŞ MİMAR KARARI — devirli = devirsiz; S-KTAH-1 = A ile aynı yön)
BAŞ MİMAR KARARI (10.12.2026; devirli dosyanın sınamasında görüldü): devredilen yılda yazılmış ve K'de AÇIK kalan iade belgesi — satış iadesi (biz müşteriye borçluyuz) ve alıştan iade (tedarikçi bize
borçlu) — yeni yıla kendi açık kalemiyle geçer; yeni yıldaki Açık Faturalar / Açık Alacak / Açık Borç / gecikmiş / yaşlandırma devirli = devirsiz. Karşı yönlü açık belgeyle yalnız Mahsup Et kapatır
(S-KTAH-1 = A — bakım 38 §1.2). Modelin bunu zaten veriyorsa 'zaten var — §X' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: K = 31.12.2026; ayrı cariler — (a) 10.11.2026 satış faturası 500, 15.11.2026 tahsilat 500, 01.12.2026 faturaya bağlı satış iadesi 120 (iade açık kalır); (b) aynı, ama tahsilat 450
(fatura iadeden önce 50 açık); (c) alış faturası 400, ödeme 400, 05.12.2026 bağlı alıştan iade 100. Devirli / devirsiz; yeni yılda iki bakış günü (biri 31.01.2027'den sonra).
Ders 59: (a)'da iadenin açık kalemini yok sayan model ile faturayı yeniden açan modeli ayıran alan.

### 1.8 Ters sıralı Excel kartının 'Excel'de ödenmiş' kısmının günü (S7B1-B = C)
**S7B1-B = C** — Excel / Sheets'ten yüklenmiş taksit kartının Kayıt Tarihi yüklemeden SONRA ileri düzeltilirse ('ters sıra') kartın 'Excel'de ödenmiş' kısmı cari defterde hangi günde yazılsın? Örnek (ana oturum; s7-d ve v2.5.1'in gerçek kodu, iki TZ, sayılar AYNI): 10.11.2025'te yükleme — Toplam 3.000, Ödenen 600, Kayıt Tarihi 10.11.2025; 20.01.2026'da Kayıt Tarihi 15.01.2026'ya düzeltildi. BUGÜN (s7-d = 2.5.1): 31.12.2025 Cari Mizanı'nda bu cari 600,00 TL ALACAKLI (Cari Ekstre: 10.11.2025 'Excel'de ödenmiş (açılış)' 500 + 100 alacak; 'Taksit Planı' 3.000 borcu 15.01.2026'da); Hesap Mizanı 120'de bu cari için 0; kilit 31.12.2025 → s7-d'de Mutabakat 'Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)' başarısız, Kilidi Aç → Yeniden Kilitle'den sonra da başarısız; v2.5.1'de Mutabakat temiz (bu denetim yok, fark aynı); bugünkü bakiye (10.11.2026) iki sürümde 2.400 Borçlu. Denetim kartı (DÜZ sıra, Kayıt Tarihi 15.10.2025 < yükleme): s7-d ödenen 600'ü 15.10.2025'te yazıyor (S-SUR7-1 = A), v2.5.1 10.11.2025'te; 31.12.2025'te ikisinde de 2.400 = 120. A (ÖNERİ): ödenmiş kısım Kayıt Tarihi'nde (örnekte 15.01.2026) — S-SUR7-1 = A ('modül = defter') ters sırada da; 31.12.2025'te cari 0 = 120, Mutabakat temiz; Tahsilat raporları yükleme gününde kalır (S-SUR7-2 = A); böyle kartı olan eski dosyalarda yalnız [yükleme, Kayıt Tarihi) aralığının Cari Mizanı / Ekstre'si değişir, bugünkü bakiye değişmez → KOD DEĞİŞİR (birleşik düzeltme turu; S7-B1'in önerdiği tek koşul değişikliği + devrin ters sıra bölmesi — devir tarafı DENENMEDİ). B: bugünkü gibi (yükleme gününde) — Cari Mizanı o aralıkta Ana Defter'den farklı kalır; yeni Mutabakat denetimi bu dosyaları kilitte kırmızı göstermesin diye denetime bu durum tanıtılır → KOD DEĞİŞİR (denetim). C: uç durum böyle kalsın (BİLİNEN SINIR) — kod değişmez; böyle bir kartı olan dosyada 2025 kilitlenince Mutabakat kırmızı kalır ve kullanıcının düzeltme yolu yok (öğüt 'destek ekibine başvurun'). Yaygın programlarda: okunmadı (dayanak yazılmaz). Yanıta kadar ne kodda ne kâhinde kesinleşir.

KÂHİNE DÜŞEN (cari): dilinde Excel kartı yoksa (bakım 36–37) kapsam dışı — belgene yalnız 'S7B1-B = C — BİLİNEN SINIF' notu (aşağıda 2.5).

## 2. MUHASEBE KÂHİNİ — BAKIM 19 (DEVİR BAKIMI K-D 7)

### 2.1 Bağsız / taksit kartlı POS tahsilatının kilitten sonraki iadesi — defter ve kalem tarafı (KS38-1 = A)
Karar 1.1'de AYNEN. KÂHİNE DÜŞEN: yeni defter kuralı YOK — iadenin fişi bugünkü POS iadesi kuralınla (bakım 18 İ18-1'in bağsız eşi); modelin açık kalem / gecikmiş taşıyorsa bu sınıftaki SUS
KALKAR (ayrı kalem, iade günü vadeli); devirli = devirsiz. Senaryo verisi 1.1 ile aynı.

### 2.2 Kilit kalkınca / tahsilattan önceki güne alınınca ayrı kalem kalkar (KS38-2 = B)
Karar 1.2'de AYNEN. KÂHİNE DÜŞEN: modelindeki 'kalem yazıldığı andaki kilitle' okuması bu sınıfta B'ye DÖNER (eski → yeni, anahtar anahtar); defter fişleri değişmez. Ders 59 eşleri 1.2 ile aynı;
tek okuma çıkmayan eşte aynı soru (1.2 ile TEK soru) ve SUS.

### 2.3 Devirli dosyada POS iadesinin üst sınırı (S-KTAPOS-1 = B)
Karar 1.5'te AYNEN. KÂHİNE DÜŞEN: senin POS iadesi aşım reddin devirli dosyada kaydın bütününü (devredilen yıldaki iadeler dahil) sayıyorsa 'zaten var — bakım 18 §X' yaz ve kararın örneğini
senaryo olarak ekle; saymıyorsa düzelt (eski → yeni). Senaryo verisi 1.5 ile aynı (iki taksit 2026'da bankaya geçmiş; 400 yeni yıla taşınmış; Ocak 2027'de bankaya geçiş satırları ve iadelerin
fişleri devirli = devirsiz).

### 2.4 Kayıt / stok kaynaklı bekleyen POS'un devri (S-KTAPOS-2 = A)
Karar 1.6'da AYNEN. KÂHİNE DÜŞEN: bakım 18 §2.3 (S-KTAX-1 = A + S-D4A11-2 = A — dört tür) bu iki türü kapsıyorsa 'zaten var — §X'; eksik alt durumu ekle: (i) kayıt tahsilatı POS 900 (3 × 300),
ilk taksit 20.12.2026'da bankaya geçmiş, kalanı K'de bekliyor; (ii) aynı kayıtta 15.12.2026'da 100 kısmi POS iadesi; (iii) stok satışı POS 500, valör 05.01.2027 — K = 31.12.2026, iki komisyon
türünden modelinde olanlar; devirli / devirsiz (açılış ve Ocak'taki aktarım satırları, 108 / 102 / 653, 120). Beklenenleri SEN hesaplarsın.

### 2.5 Ters sıralı Excel kartı (S7B1-B = C)
Karar 1.8'de AYNEN. KÂHİNE DÜŞEN: senin S-SUR7-1 = A kuralın (ödenmiş kısım Kayıt Tarihi'nde — 'modül = defter') DEĞİŞMEZ, ters sırada da (ders 40 — kâhin programa uydurulmaz). Kullanıcı C'yi
seçti: ters sırada programın cari tarafı ile senin kuralın arasındaki fark BİLİNEN SINIR'dır — belgene 'S7B1-B = C — BİLİNEN SINIF' adıyla yaz (KDV-DAHIL-ISKONTO / KASA-ACILIS-649 gibi: kural
değişmez, karşılaştırmada bu sınıfın farkı adıyla ayrılır). YENİ DİL ADIMI AÇMA: modelinde ters sıra (yüklemeden SONRA ileri alınan Kayıt Tarihi) yoksa senaryo DENENMEYEN (nedeniyle); varsa
kararın örneğini senaryo yap (10.11.2025 yükleme — Toplam 3.000, Ödenen 600, Kayıt Tarihi 10.11.2025; 20.01.2026'da Kayıt Tarihi 15.01.2026'ya düzeltilir) ve hangi alanların bu sınıfa düştüğünü yaz.

### 2.6 Muhasebe tarafında değişmeyenler
- KS38-3 = A (kart gösterimi) ve S-KTA2-1 = B (2.5.1'in yazdığı iade): fişler değişmez; modelin açık kalem / kart taşımıyorsa 'kapsam dışı', taşıyorsa 1.3 / 1.4 ile AYNI kural.
- 1.7 (K'de açık iade belgesinin devri): açılış bakiyeleri (120 / 320) devirli = devirsiz zaten değişmezin; 'zaten var — §X'.

## 3. BU BAKIMA GİRMEYENLER
- S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı (2.5.0'dan önce kilitlenmiş dönemdeki Excel kartı): bakım 37 §1.6'da işlendi — yeni iş YOK ('zaten var — §X').
- Ayrı POS iadesi kaleminin 'Kalan'ı ve fazla ödenmiş taksitli faturaya kilitsiz iade: bakım 37–38'deki beklentilerin AYNEN (değişmez).
- İleti cümleleri, ekran adları, Mutabakat'ın iç denetimleri, 'Sırayla Mahsup Et' düğmesi: kâhinin işi değil.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (bakım 36 §3 AYNEN).
- Yanıtı gelmemiş soru: YOK (10.12.2026 16:23 UTC'den beri açık soru yok).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 10.12.2026)
Bu bakımda YENİ DİL ADIMI AÇILMAZ; var olan adımlara yeni ALAN da eklenmez — tek istisna: 1.1 (iii) taksit kartına bağlı POS tahsilatı, YALNIZ kart ve POS adımların zaten varsa ve aralarında
bağ kurmak bir alanla yapılabiliyorsa. Başka her eksik: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, beklenen ret kodları).
