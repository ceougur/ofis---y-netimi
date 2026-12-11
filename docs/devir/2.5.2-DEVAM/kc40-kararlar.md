# CARİ KÂHİNİ BAKIMI 40 — KARAR GİRDİSİ (2.5.2; son adayın son dört para düzeltmesinin yolları; ana oturum yazdı, 11.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 39 = §51).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi, programın iç tur adları ve süre / bedel cümleleri atıldı);
içlerindeki "program …", "son aday …", "ÖLÇÜLDÜ …", "2.5.1'de / 2.5.1 …", "açılış onarımı …", "kayıt …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, seçilen
şıkkın kendi cümlesi ve "KÂHİNE DÜŞEN" satırıdır. "BAŞ MİMAR KARARI" satırları kullanıcıya gösterilmiş, itiraz edilmemiş baş mimar kararlarıdır (ders 40 — kaynak olarak geçerli, adıyla yazılır).
Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" satırları yalnız KURULUMDUR (veri, sıra,
tarih): beklenen değerleri SEN kendi modelinle, kurallardan hesaplarsın. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde HİÇ
olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 11.12.2026 ~14:12 UTC, AYNEN: "silinmesinde mahsur yoksa sil. soru için önerini uygula, sen testlere devam ederken bakımda yapılsın yapılacaksa bakım" — bu bakımın kendisi
  (son dört düzeltmenin yolları bağımsız modelde sayı verilmeyen sınıftaydı; kullanıcı bakımın testlerle paralel yapılmasını istedi).
- 11.12.2026 ~14:01 UTC, AYNEN: "önerini uygula ayrıca son adaya kahin testi yapılacakmı? son değişikliklerden sonra kahin bakımı yapılmalı?" — S-DKUD4586E-1 = B.
- 11.12.2026 12:21 UTC, AYNEN: "düşük bulguyu, fren sorusunu hemen bir ajana düzelltirelim. ajan kapsamını özeleştirine göre yap. dar kontrol sonucu gelen bulgu varsa ekleyelim düzeltmeye" — S-UD4586-4 = A
  (ve kilitli hâlde kartın kendi hesabı — aşağıda 1.5).
- 11.12.2026 11:16–11:23 UTC, AYNEN iki ileti: "hemen şimdi bir ajana düzelttir, tam teste girsin düzeltilmiş hali" ve "tam teste yetişir bence bu düzeltme" — S-UD4586-3 = A.
- 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ama cl koşularını biraz daha bekleyelim başka hatalarda çıkarsa onları da yapalım gibi düşünüyorum. madem yeni tur açılıp 10 saat kaybediyoruz. sence?" — S-UD4586-1 = A.
- 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — S-KS35-2 = A; aynı iletide gösterilen KS35-1 = A'ya (aşağıda 1.3) itiraz edilmedi.
- 05.11.2026, AYNEN: "önerilerini uygula" — karar (4) 2B-S3 = A (aşağıda 1.1; senin belgende "karar (4)" diye geçen kural).

## 1. CARİ KÂHİNİ — BAKIM 40

SENARYO AİLESİ (yalnız KURULUM — beklenenleri sen hesaplarsın; aşağıdaki maddeler bu adlarla anar): taksitli satış faturası F 01.12.2026 900 (3 adet × 300; "Bu Satışı Taksitlendir"),
kendi kartı 3 × 300 (vade 01.02 / 01.03 / 01.04.2027); Dönem Kilidi 31.12.2026 (madde kilitsiz demiyorsa); 10.01.2027 F'ye bağlı (borçtan düşülen) iade; "eski borç" = aynı caride 01.11.2026
açık hesap satış faturası D.
- K1: 10.12.2026 kart tahsilatı 300; eski borç YOK; iade 1 adet (300) — S-KS35-2'nin örneği.
- K2: 10.12.2026 kart tahsilatı 300; eski borç 1.000; iade 1 adet (300).
- K3: kart tahsilatı YOK; eski borç 1.000; iade 1 adet (300).
- K4: kart tahsilatı YOK; eski borç YOK; iade 1 adet (300).
- B2: 10.12.2026 kart tahsilatı 300; eski borç 1.000; iade 3 adet (900) — S-UD4586-1 / S-UD4586-3'ün B2'si.
- B3: 10.12.2026 kart tahsilatı 300; eski borç 200; iade 3 adet (900) — iadenin faturayı aşan kısmı eski borçtan büyük.
Kararların örnek sayıları bu kurgulardan birine aittir; hangisine ait olduğunu sayılarla kendin bul, ELLE doğrula — hiçbirine uymuyorsa farkı raporda yaz (sayı uydurma).

### 1.1 Ç7b SINIRI AÇILIR — taksitli faturanın KENDİ kartı, kilit YOKKEN (ya da kilit faturayı kapsamıyorken) iade ve iade iptali (BAŞ MİMAR KARARI + karar (4) 2B-S3 = A + S238 = A)
BAŞ MİMAR KARARI (11.12.2026; bu bakım — senin §48 Y36-1 "kod sırasında netleşen" satırındaki "BAŞ MİMAR KARARI GEREKİYOR (Ç7b sınırının açılması ayrı bakım işi)" isteğinin yanıtı): Ç7b sınırı AÇILIR.
Taksitli satış faturasının ("Bu Satışı Taksitlendir") KENDİ kartı, faturaya bağlı (borçtan düşülen) iadede ve iadenin iptalinde Carinin Mevcut Borcu kartıyla AYNI kuralla küçülür / geri büyür;
yeni kural değildir, kaynakları:
- Karar (4) 2B-S3 = A (kullanıcı 05.11.2026), AYNEN: "kart küçülmesi (iade borçtan düşülünce, kartın faturası iptal / silinince) vadesi en önce gelen açık taksitten başlar; küçülme kartın açık
  kalanını aşarsa fazlası carinin avansı; parası geri verilen iadede kart değişmez."
- Kural kitabı EK-2B madde 32 (a) (kaynak listende; sorunun kendi metni EK-2B §4 2B-S3): "borçtan düşülen iade … o borcu taksitlendiren kartı (faturanın kendi kartı ya da Carinin Mevcut Borcu
  kartı) aynı tutarda küçültür; küçülme kartın açık kalanını aşarsa fazlası carinin bağsız alacağı (avans) olur."
- S238 = A (senin §37'de AYNEN): iade iptalinde geri gelen tutar küçülmenin TERSİYLE, iadenin küçülttüğü AYNI taksite döner (iade hiç olmamış gibi).
KÂHİNE DÜŞEN: senin §13 C13.4 (11) 'Tanımsız' listesindeki "taksitli faturanın iadesi (kartın küçülmesi (4) / 2B-S3 Ç7b'de)" SUS'u ve bu sınıfa bağlı gösterim SUS'ları (örnek: §49 Y37-7 (ii)'nin
fatura gösterimi — Y23-6 (ii) SUS) KALKAR — kilit yokken ya da iadenin yazıldığı anda kilit faturayı kapsamıyorken (S-K4B3-2 = B / KS38-3 = A: kilitsiz yazılan iade ESKİSİ GİBİ). Kilit VARKEN
yazılan iade 1.2'de. "Fazlası carinin avansı" ile S-UD4586-1 = A'nın (1.2) "artanı" aynı kavram mı, iki ayrı kural mı — kendi belgelerinden tek okuma çıkmıyorsa SUS + KULLANICIYA SORULMALI.
SENARYO VERİSİ: (i) kararın kendi örneği (EK-2B §4 2B-S3) — 3 × 3.000 taksit (vade 01.02, 01.03, 01.04), hiç ödenmemiş; 15.03'te 3.000 iade (kararın sayısı: 01.02 taksiti kapanır, 15.03'te
gecikmiş 3.000; B okumasında 6.000 — ELLE doğrula); (ii) K2, K3 ve B2 KİLİTSİZ (Dönem Kilidi hiç konmaz) — bakış günleri 15.01.2027, 15.02.2027 ve 15.03.2027; (iii) B3 kilitsiz (fazlası eski borçtan
büyük); (iv) K2 ve K3 kilitsiz, iade 20.01.2027'de iptal edilir (S238) — aynı bakış günleri. Ders 59: "son taksitten küçülen" (2B-S3 B), "iptalde son taksite büyüyen" (S238 B) ve "fazlasını kartta
borç bırakan" okumaları AYRI sayı versin.

### 1.2 Kilitten SONRA yazılan iade, kilitli dönemdeki taksitli faturanın KENDİ kartı (S-KS35-2 = A + S-UD4586-1 = A + BAŞ MİMAR KARARI)
**S-KS35-2 = A** — kilitten sonra yazılan iade, kilitli dönemdeki TAKSİTLİ faturanın KENDİ kartını küçültecekse. ÖRNEK: Fatura 01.12 900, kendi kartı 3 × 300 (vade 01.02 / 01.03 / 01.04.2027); 10.12 tahsilat 300; kilit 31.12; 10.01 faturaya bağlı iade 300. A (ÖNERİ): kural aynen, kart küçülmez — kart 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (vade 01.04); bakiye 300. B: taksitli faturanın kendi kartı istisna — kart 600, açık taksit 300 (vade 01.03); bakiye 300. Fark yalnız kartın toplamı ve açık taksitin vadesi (gecikmiş / takvim).

**S-UD4586-1 = A** — Dönem Kilidi'nden (ya da devirden) sonra, kilitli döneme düşen taksitli satış faturasına yazılan iade faturanın o anki açığını aşınca son aday kartı ve açık kalemleri kuraldan (S-KS35-2 = A) farklı hesaplıyor; müşterinin başka açık borcu varsa faturada hayalet açık taksit kalıyor, gecikmiş borç eksik çıkıyor (B2: kural ve 2.5.1 gecikmiş 700 / fatura açığı 0; son aday gecikmiş 400 / fatura açığı 300) — 2.5.1'e göre GERİLEME; bakiye, Ana Defter, KDV doğru. SEÇENEKLER: A (öneri) şimdi düzeltilsin — iadenin artanı kartın hedefinden düşülmez; kart kuraldaki gibi kalır, açık kalemler 2.5.1 ve kuralla aynı olur; B 2.5.2 böyle çıksın (BİLİNEN SINIR), 2.5.3'te düzeltilsin — gerilemeyle yayın — önerilmez; C açığı aşan iadede 2.5.1 davranışına dönülsün (kart 2.5.1'deki gibi küçülür, açık kalemler doğru) — S-KS35-2 = A'dan bu yol için sapma, denetim modeli de değişir.

BAŞ MİMAR KARARI (11.12.2026 09:24 UTC; kullanıcıya gösterildi, değiştirilmedi): kuralına giren iade (kilitten SONRA yazılmış, asıl fatura kilitli dönemde, güncel kilit zinciri faturayı hâlâ kapsıyor)
asıl faturanın açığını önce faturanın kendi kaleminden, sonra faturanın KENDİ kartının açık taksitlerinden (en eskiden) kapatır; üst sınır bugünkü bağ sınırı (kilit anındaki kapanışlar yerinde
kalır — S-T4-1 = A, S-KLDK-2 = A); artan bağsız gider (carinin en eski açık borcu). Kart küçülmez (S-KS35-2 = A). Kararın gerekçesindeki sayılar: S-UD4586-1 = A'nın B2 sayıları (kart 900 / 900 / 0,
fatura açığı 0, eski borç 700, gecikmiş 700) iadenin ÖNCE faturanın kendi kartını kapattığını, YALNIZ artanın en eski borca gittiğini söyler; S-KS35-2 = A'nın örneği iadenin faturanın kendi taksitini
ödediğini söyler. Faturanın kendi kartı YOKKEN (kapsayan Mevcut Borç kartı) S-KLDK-2 = A DEĞİŞMEZ.
KÂHİNE DÜŞEN: §47 Y35-13 (c) SUS'u (S-KS35-2'nin sınıfı) ve §48 Y36-1'in "Ç7b sınırı" susması KALKAR; §48 Y36-1'in kendi okuması (`kldk2`: L_b itibarıyla açık kısmı en eski açık taksitten
kapatır, fazlası bağsız) bu kararla aynı yönde — "zaten var" ise öyle yaz, eksik alt durumu ekle. §49 Y37-4 (S-K4B3-1 = C — gösterim) AYNEN.
SENARYO VERİSİ: K1, K2, K3, K4, B2, B3 (kilitli) — bakış günleri 15.01.2027, 15.02.2027, 15.03.2027 ve 15.04.2027. Ders 59: "kartı küçülten" (S-KS35-2 B), "artanı hedeften düşen",
"iadeyi faturanın kendi kartına bağlamayıp bağsız dağıtan" (K2 / K3'te eski borcu kapatır) ve "taksitleri en YENİDEN kapatan" okumaları ayrı sayı versin (açık taksitin vadesi + bakış günü).

### 1.3 Kilit kaldırılınca ya da faturanın gününden önceye geri alınınca (KS35-1 = A + S-UD4586-3 = A)
BAŞ MİMAR KARARI (03.12.2026; kullanıcıya S-KS35-2 ile aynı iletide gösterildi, itiraz edilmedi) — KS35-1 = A: kilitten sonra yazılan bağlı iadeden SONRA kilit kaldırılırsa — S-T4-1-K = A kararından
ÇIKAR: kilit kalkınca kural kalkar, küçülme kurulur (ÖRNEK: gecikmiş 300, bakiye 600).

**S-UD4586-3 = A** — Dönem Kilidi varken (31.12) yazılmış, kilitli döneme düşen taksitli faturaya bağlı iadeden SONRA kilit kaldırılır ya da faturanın gününden önceye geri alınırsa (ve aynı güne yeniden konmazsa) faturanın taksit kartı kilitteki hâlinde (900) kalıyor, ama iade artık kartın taksitlerini kapatmıyor → kartta hayalet açık taksit, fatura açık görünüyor, iade carinin en eski başka borcunu kapatıyor, gecikmiş borç eksik. ÖLÇÜLDÜ (ana oturum; üç kod, iki saat dilimi aynı): B2 (fatura 900 = 3 × 300, 300 tahsil, eski borç 1.000, iade 900) — kilitliyken kart 900/900/0, gecikmiş 700 (doğru); kilit kalkınca kart 900/300/600 (01.03 + 01.04 açık), fatura açığı 600, eski borç 100, gecikmiş 100 (doğrusu 700); 2.5.1 her durumda kart 300/300/0, gecikmiş 700. K2 (iade 300) — kilit kalkınca kart 900/300/600, gecikmiş 700 (doğrusu 1.000); 2.5.1 kart 600/300/300, gecikmiş 1.000. Bakiye her durumda doğru. Program yeniden açılınca DÜZELMİYOR (açılış onarımı kartı kesmiyor); kart ancak karttaki bir tahsilat düzenlenince küçülüyor ya da kilit aynı güne yeniden konunca sayılar doğruya dönüyor. 2.5.1'e göre GERİLEME. Devirsiz dosyada ölçüldü. SEÇENEKLER — A (ÖNERİ): şimdi düzelt — kilit kaldırılınca / geri alınınca etkilenen kartlar hemen yeniden hesaplanır (KS35-1 = A), açılış onarımı da aynı kuralla; sayılar 2.5.1 ile aynı (B2 kart 300/300/0, gecikmiş 700; K2 kart 600/300/300, gecikmiş 1.000). B: kart kilitteki hâliyle kalsın, iade kartın taksitlerini kapatmayı sürdürsün — para sayıları hemen doğru (gecikmiş 700 / 1.000), kart 900 görünür ve karttaki ilk düzenlemede küçülür; değişiklik daha küçük ama KS35-1 = A'nın 'küçülme kurulur'u ertelenir. C: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — program değişmez; teslim notuna 'Dönem Kilidi kaldırılır / geri alınırsa kilit altında yazılmış iadenin faturasının taksit kartı, kilit aynı güne yeniden konana ya da kartta bir tahsilat düzenlenene kadar açık taksit ve eksik gecikmiş borç gösterir; bakiye doğru'; düzeltme 2.5.3'te (A).

KÂHİNE DÜŞEN: §47 Y35-13 (b) SUS'u (iadeden sonra kilit kalkar — KS35-1) KALKAR: güncel kilit zinciri faturayı artık kapsamıyorsa (kilit kaldırıldı ya da faturanın gününden önceye geri alındı)
1.2'nin kuralı o iade için düşer ve kart 1.1'in kuralıyla (2B-S3 = A) küçülmüş sayılır — HEMEN (bir sonraki işlemi beklemeden; ölçü kontrol anındaki kilit — S-T4-1-K = A). Küçülme, seçeneğin
"sayılar 2.5.1 ile aynı" sözüyle, iadenin YAZILDIĞI andaki en eski açık taksitten sayılır (iade hiç kilitli olmamış gibi). İade ile kilidin kalkması arasında karta tahsilat, tahsilat silme / iptal
gibi bir işlem varsa ve "yazıldığı an" ↔ "kilidin kalktığı an" okumaları farklı sayı veriyorsa: beklentin "yazıldığı an"dır, o alanları "1.6 ADAYI — <tetikleyici>" etiketiyle ayır ve raporda listele
(bilinen sınıfa girip girmediğine ana oturum karar verir; sen BİLİNEN demezsin). Kilit faturayla iade ARASINDAKİ bir güne alınırsa fatura hâlâ kilitli dönemde → 1.2 sürer.
BAŞ MİMAR KARARI (11.12.2026 11:51 UTC; kullanıcıya gösterildi, değiştirilmedi): kilit kalkınca kart hemen küçülmüş sayıldığı için küçülmüş (ödenmiş) karta kartın kalanını aşan tahsilat 2.5.1'deki gibi
REDDEDİLİR — senin karttan tahsilat sınırı kuralların (S165 = A / S118 = B) küçülmüş kartla.
SENARYO VERİSİ: B2, K2, K3, K4 (kilitli, 1.2'deki gibi); 15.01.2027'de kilit (a) kaldırılır, (b) 30.11.2026'ya geri alınır (faturanın gününden önce), (c) 15.12.2026'ya alınır (fatura ve kart tahsilatından
SONRA, iadeden ÖNCE — kilit sürer); bakış günleri 15.01.2027, 15.03.2027 ve 15.04.2027; (a) ve (b) sonrası karta 20.01.2027'de kalanı aşan tahsilat (ret beklenen yerde ret kodu). Kararın sayıları (S-UD4586-3
A seçeneğinin metni): B2 kart 300/300/0, gecikmiş 700; K2 kart 600/300/300, gecikmiş 1.000; KS35-1'in örneği "gecikmiş 300, bakiye 600" — ELLE doğrula. Ders 59: "kilit kalkınca kartı kilitteki hâlinde
bırakan" (hayalet açık taksit: B2 kart 900/300/600 — sorunun ölçümü) okumasını ayıran alan.

### 1.4 Kilit aynı kapsama yeniden konunca ve kilit kalkıkken iade iptal edilince (S-UD4586-4 = A + BAŞ MİMAR KARARI)
**S-UD4586-4 = A** — Dönem Kilidi kaldırılıp aynı güne yeniden konunca (kilidi kaldır → düzelt → yeniden kilitle) kilit altında yazılmış iadenin faturasının taksit kartının TOPLAMI kilitteki hâline dönüyor ama taksit VADELERİ dönmüyor: açık tutar daha geç vadeye kayıyor, gecikmiş borç eksik (örnek: 1.000; doğrusu, 2.5.1 ve önceki aday 1.300). Bakiye, fatura açığı, eski borç doğru. SEÇENEKLER — A (ÖNERİ): şimdi düzelt — kilit kaldırılınca kesilen taksitler programın iade iptalinde zaten kullandığı kayıtla saklanır, yeniden konmada (ve kilit kalkıkken iade iptalinde) aynı taksitlere geri yazılır (yeni hesap kuralı yok). B: yeniden konmada kart büyümesin (kilit kalkınca o iadenin kuralı kalıcı kalksın; kart 2.5.1 sayılarında kalır, para sütunları doğru), kart toplamı kilitteki hâlden farklı kalır. C: uç durum BİLİNEN SINIR — teslim notuna; 2.5.3'te A.

BAŞ MİMAR KARARI (11.12.2026 ~11:29 UTC; kullanıcıya gösterildi, değiştirilmedi): kart ve kural her an GÜNCEL kilide göre (S-T4-1-K = A "güncel kilit"): kilit kaldırılıp aynı kapsama yeniden
konunca kart kilitteki hâline döner (B2 900/900/0, K2 900/600/300); para sütunları (fatura açığı, eski borç, bakiye, gecikmiş) iki yolda AYNI — fark yalnız kartın Toplam'ı / taksit dağılımı.
KÂHİNE DÜŞEN: güncel kilit zinciri faturayı YENİDEN kapsayınca 1.2 o iade için yeniden geçerli; kart, kilit kalkınca kesilen AYNI taksitlerle (vadeleriyle) geri büyür — kilit hiç kalkmamış gibi.
Kilit kalkıkken (1.3) iadenin iptali kartı S238 = A ile AYNI taksitlere geri büyütür. Kilit dururken kuralına giren iadenin iptali: iade hiç olmamış gibi (kapattığı taksitler yeniden açık).
Senin §46 Y34-6 / §47 Y35-12 kilit zinciri kuralların (kaldırma boşaltır, geri alma, ileri alma) AYNEN ölçüdür.
SENARYO VERİSİ: B2, K2, K3 (kilitli, 1.2'deki gibi); kilit 15.01.2027'de kaldırılır, 16.01.2027'de yeniden 31.12.2026'ya konur; bakış günleri 15.02.2027 ve 15.03.2027 (vadeler arası). Ayrı cariler: K2 ve
K3, kilit kaldırılır, iade 16.01.2027'de iptal edilir, kilit 17.01.2027'de yeniden konur. Kararın örnek sayısı (S-UD4586-4): gecikmiş doğrusu 1.300 (ölçülen yanlış 1.000) — hangi kurgu ve bakış gününe
ait olduğunu bul, ELLE doğrula. Ders 59: "yeniden konmada kartı büyütmeyen" (S-UD4586-4 B — kart Toplam'ı), "geri gelen tutarı son taksite yazan" (sorunun ölçümü: açık tutar daha geç vadeye kayar,
gecikmiş eksik) okumalarını AYIRAN kurgu + bakış günü (iki vade arasında; K2'de iki okuma aynı çıkabilir — ayıran K3'tür, kendin denetle).

### 1.5 Kilitli hâlde kartın KENDİ hesabı (BAŞ MİMAR KARARI — kullanıcının 12:21 UTC iletisinin "düşük bulgu"su)
BAŞ MİMAR KARARI (11.12.2026 12:36 UTC; kullanıcıya gösterildi, değiştirilmedi): kilitli hâlde (1.2'nin kuralı geçerliyken) kartın KENDİ hesabı — karttan tahsilat sınırı, kalanı aşan tahsilatta
soru / "Fazlasını Avans Yaz", formun önerdiği sıradaki taksit, kartın kendi kalanı ve fazla tahsilat — 2.5.1'deki gibi: kuralına giren iadenin kartta tutulan payı kendi hesapta iadenin gününde en
eski açık taksiti kapatan pay olarak sayılır (2.5.1'de iade o taksitleri keserdi). Kartın GÖSTERDİĞİ Tahsil Edilen / Kalan (S129 = A, tek kuyruk) ve kart tahsilatı iadesinin sınırı ("iade tahsil
edilenden fazla olamaz") DEĞİŞMEZ.
KÂHİNE DÜŞEN: modelinde karttan tahsilat sınırı (RET / "Fazlasını Avans Yaz") varsa kilitli hâlde sınır, 1.1'in kuralıyla küçülmüş kartın sınırıdır (kendi hesap = kilit yokmuş gibi); gösterge
alanların 1.2'deki gibi kalır. Önerilen taksit modelinde yoksa yalnız belgene yaz (DENENMEYEN). Kendi belgelerindeki S165 = A ("karttan tahsilat sınırı YALNIZ karttan alınan parayı sayar") —
2.5.1'de iade kartı küçülttüğü için sınır küçülmüş karttan hesaplanırdı — ile bu kararın birlikte tek okuması çıkmıyorsa SUS + KULLANICIYA SORULMALI.
SENARYO VERİSİ: B2 ve K4 (kilitli), kilit dururken 20.01.2027'de karttan tahsilat — B2'de 100, K4'te 700 — hem "Fazlasını Avans Yaz" ile hem onsuz (ret beklenen yerde ret kodu); ardından kartın
gösterge alanları. Ders 59: "sınırı küçülmemiş karttan (iadeyi saymadan) hesaplayan" okumayı ayıran tutar.

### 1.6 Aynı faturaya kilitten sonra iki iade, ilki iptal (S-DKUD4586E-1 = B — BİLİNEN SINIF)
**S-DKUD4586E-1 = B** — aynı taksitli faturaya Dönem Kilidi'nden sonra yazılmış iki iadeden ilki iptal edilince kalan iade, 2.5.1'deki gibi yazıldığı anda kestiği taksitte kalmıyor, kartın en eski açık taksitini kapatıyor (kilit dururken de; kilit kaldırılıp yeniden konunca da). İki vade arasındaki günlerde gecikmiş borç bir taksit kadar eksik görünüyor (örnek: bugün 15.02 — 1.000, 2.5.1'de 1.300; sonraki vade geçince fark kapanıyor). Bakiye, fatura açığı, eski borç, Ana Defter doğru. Seçenekler: A) şimdi düzelt — kalan iade 2.5.1'deki gibi yazıldığı anda kestiği taksite bağlı kalır (iade başına taksit kaydı; kilitli hâlin dağıtımı bu kayda göre); B) 2.5.2'de BİLİNEN SINIR (teslim notunda), 2.5.3'te A'daki kuralla düzeltilir; C) uç durum böyle kalsın (BİLİNEN SINIR, kalıcı — 'iade en eski açık taksiti kapatır'). ÖNERİ B: yol seyrek (aynı faturaya kilitten sonra iki ayrı iade + ilkinin iptali), para doğru, fark yalnız gecikmişte ve bir vade aralığında.

KÂHİNE DÜŞEN: kural (2.5.3'te programa girecek olan, seçeneğin kendi cümlesi): A — kuralına giren iade, yazıldığı anda (1.1'in 2B-S3 = A kuralıyla) keseceği taksite bağlı kalır; kilitli hâlin
dağıtımı ve kilit kalkınca küçülme bu kayda göre. 2.5.2'de program bunu yapmıyor (kullanıcı B: BİLİNEN SINIR — teslim notunda). Bu sınıfta senin beklentin A'dır, AMA 2.5.2'nin karşılaştırmasında
iki okumanın ("yazıldığı anki taksit" ↔ "o anki en eski açık taksit") FARKLI çıktığı her alan "S-DKUD4586E-1 = B — BİLİNEN SINIF" adıyla ayrılır: ya o alanları SUS'a alırsın (iki okuma dünyası —
senin SK-55 düzenin) ya da A ile yazıp sınıf etiketiyle ayırırsın — hangisi senin dilinde daha az yanlış eşleme riski taşıyorsa (gerekçesiyle). ŞART: iki okumanın AYNI çıktığı alanlar (tek iade,
öncesindeki bir kapanış sonradan kaldırılmamış) DEĞERLE yazılır — 1.2–1.5'in senaryoları SUS'a düşmez. Kullanıcının kararı YALNIZ "aynı faturaya kilitten sonra iki iade, ilki iptal" yoluna aittir;
iki okumanın ayrıştığı BAŞKA bir tetikleyici bulursan (iadeden önceki bir kapanışın sonradan kalkması — örneğin kilit kalkıkken silinen / iptal edilen kart tahsilatı, sonra yeniden kilit — ya da 1.3'teki
ara işlem) onu bu sınıfa katma: beklentin "yazıldığı an" okumasıdır, alanı "1.6 ADAYI — <tetikleyici>" etiketiyle DEĞERLE yaz ve raporda listele (sınıflamayı ana oturum yapar).
SENARYO VERİSİ: kararın örneği — K3 (kart tahsilatı YOK, eski borç 1.000), kilitten sonra iki iade (10.01.2027 300, 12.01.2027 300), 14.01.2027'de ilki iptal; bakış günleri 15.02.2027 ve 15.03.2027
(kararın sayısı: 15.02'de bu sınıfta programda 1.000, 2.5.1'de 1.300 — ÖLÇÜM; ELLE doğrula). Aynı kurgu K2 ile (kart tahsilatı 300): iki okuma ayrışıyor mu — kendin hesapla, yaz.

### 1.7 Değişmeyenler (bu bakımda AYNEN)
- S-K4B3-2 = B / KS38-3 = A (kilitsiz yazılan iade eskisi gibi — 1.1'in kuralı), S-K4B4-1 = A (ölçü ilk yazılış), S-KTA2-1 = B (2.5.1'in yazdığı iade — senin dilinde kurulamaz, DENENMEYEN AYNEN),
  S-KLDK-2 = A (kapsayan Mevcut Borç kartı), KS38-1 / KS38-2 / S-KC37-1 (POS iadesi ayrı kalemi), S-D82-1 = A (d82'nin iade belgesi açığı — beklentin 2.5.3'te düzeltilir; bu bakımda o alana
  DOKUNMA; Ç7b açılınca d82'nin başka alanları değişirse G3'te adıyla yaz).

## 2. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (defter fişleri bu düzeltmelerle değişmedi; açık kalem / gecikmiş tarafındaki eşleri 2.5.3'te) — `test/bagimsiz/muhasebe/` OKUNABİLİR (yalnız İ16-12 çevresi), YAZILMAZ.
- Devir (cari dilinde yok — §48 Y36-3): devirli dosyada aynı kurallar ve devirli dosyada kilitli hâlin kendi hesabı (BİLİNEN SINIR — 2.5.3) kapsam dışı.
- Taksit sıra numarası, ekran seçicileri, ileti cümleleri, Mutabakat iç denetimleri: kâhinin işi değil.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (AYNEN).
- Yanıtı gelmemiş soru: YOK (11.12.2026 ~14:12 UTC'den beri açık soru yok).

## 3. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 11.12.2026)
YENİ DİL ADIMI ve var olan adımlara YENİ ALAN AÇILMAZ — gereken adımlar dilde var (taksitli satış faturası ve kendi kartı, karttan tahsilat, faturaya bağlı iade, fatura / iade iptali, Dönem Kilidi
koy / kaldır / geri al / ileri al, Borç Yaz). Bir eksik çıkarsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı.
RASTGELE ÜRETİCİ: var olan adımlarla YENİ BİR BÖLÜM açabilirsin (yeni adım değildir): taksitli satış faturası + kendi kartı, kart tahsilatı, eski borç, Dönem Kilidi, kilitten sonra faturaya bağlı
iade (açığın içinde / açığı aşan), kilit kaldır / geri al / yeniden koy, iade iptali, kilitli / kilitsiz hâlde karttan tahsilat. Bölüm 1.6'nın sınıfını bilerek KURMAZ (ama model sınıfı yine tanır).
Bu bölüm ANA YANITTAN SONRA ve süre hedefiyle (görev metni).
