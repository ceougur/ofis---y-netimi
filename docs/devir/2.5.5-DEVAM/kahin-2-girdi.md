# KÂHİN BAKIMI (2.5.5'in ikinci ve SON bakımı: cari 50, muhasebe 24) — KARAR GİRDİSİ

> Ana oturum, 24.12.2026 16:02 UTC. §C kararların kendisinden yazıldı (kod beklenmedi); iki kâhin ajanı bu hâliyle başlayabilir. Bu dosyaya program dosya / alan adı, kod davranışı ve sınama sayısı YAZILMAZ (ders 5).

OKUMA KURALI (bağlayıcı, önceki bakımla aynı): kural, kullanıcının seçtiği şıkkın kendi cümlesidir; seçilmeyen şık ve sorudaki "bugün" sözü kaynak değildir. "KÂHİNE DÜŞEN" ana oturumun kısa yorumudur; şıkla çelişirse ŞIK geçer. Beklenenler senaryo koşulmadan ELLE hesaplanır.
İki okuma çıkarsa KODLAMA, raporda "KULLANICIYA SORULMALI", o alanda SUS. Dilde karşılığı olmayan madde yalnız belgene yazılır (DENENMEYEN).

## A. CARİ KÂHİNİ

### A1. Şüpheli müşteride seçilen faturadan fazla tahsilat: önceki bakımın §1.2'sindeki iki yanıt GERİ ALINDI (S-255-31 = A)
OLAY (kullanıcıya gösterilen): faturaları 600 ve 500 TL, ikisi de davalık; müşteri 800 TL getirir, 600'lük fatura seçilip 800 yazılır.
YANIT (kullanıcı 24.12.2026, AYNEN, üç ileti): "500 TL LİK DİĞER BORCUNDAN DÜŞSÜN KALAN 200 Ü" · "600 TL LİK FATURAYI SEÇİP NEDEN 800 YAZALIMKİ, FATURA NEYSE O YAZILSIN" · "FATURA SEÇMEDEN TAHSİLAT GİRİLEBİLİYORMU İLGİLİ CARİYE, O ZAMAN ESKİDEN BAŞLAYARAK BORCU KAPATSIN. ZATEN BÖYLE YAPIYOR PROGRAM DİYE BİLİYORUM".
KÂHİNE DÜŞEN: S-255-19 = A ve S-255-29 = A KALKTI; S181 = B ve S155 = A'nın önceki hâli AYNEN geri gelir (fazla kısım müşterinin normal borcundan fazlaysa kayıt alınmaz; normal borç yetiyorsa alınır ve ondan düşer). S-255-7 = A (kilitli dönemde de kilitsizdeki gibi) SÜRER: önceki §1.2'nin (a), (b), (c), (d) ve (f) kurguları değişmez.
Değişen kurgular: (e) ve (g) → kayıt ALINMAZ, hiçbir sayı değişmez. (h) → S181 = B'nin hâliyle yeniden hesaplanır. Yeni eşler (ayrı cari): (g1) aynı kurgu, 600 faturaya bağlı + 200 bağsız iki tahsilat; (g2) aynı kurgu, 800 fatura seçilmeden tek tahsilat; (g3) (g2), tahsilat 1.300 (bütün borçtan fazla) → fazlası avans, sonra 300'lük yeni fatura.
SUS (S-255-32, kullanıcıya soruluyor): Şüpheliden Çıkar ya da Değersiz Yaz'dan SONRA girilip onlardan önceki bir günün tarihini taşıyan, faturanın açığını aşan bağlı tahsilat.
SUS: Dönem Kilidi + müşterinin normal borcu da varken faturanın AÇIĞINI aşan bağlı tahsilat (kilitli ile kilitsiz bugün farklı ayırıyor; toplam borç aynı; bilinen sınır).

### A2. Karttan alınan para geri ödenince hangi taksit açılır (S-255-22 = A; önceki §1.6 (c))
YANIT (kullanıcı 24.12.2026, AYNEN: "eski verdiğimiz kararlarla ve kural kitabıyla çelişmiyorsa tüm sorularına önerini uygula"; öneri A): böyle kalsın, vadesi en geç olan ÖDENMİŞ taksit açılsın. KÂHİNE DÜŞEN: (c)'nin beklenenleri buna göre elle yazılır.

### A3. Önceki bakımın üç notu (baş mimar kararı; çelişki görürsen DEĞERLENDİR)
(1) §1.5 (3): işaretli ödemede yeniden doğan avansın karşılığı kendiliğinden büyümez; kullanıcı yeniden Karşılığını Yaz derse yazılır (S-PG-8 = A: açık borca giden kısım kayıtta sabittir). Kâhinin yazdığı gibi kalır.
(2) §1.3 (g)'de "05.12 bağsız 350", (a)'daki 250'nin yerine geçer. Kâhinin okuması doğrudur.
(3) §1.8 (k) ve §1.9 (c) ana oturumun yorumudur; şıklarla çelişmediği için kalır.

## B. MUHASEBE KÂHİNİ

### B1. Önceki bakımın dört sorusu (baş mimar, eski kararlarla)
(1) Türü BOŞ gider: 770.90 (S-MMI-4 = A, AYNEN "Tanınmayan / boş tür 770.90'a"); ekranda dokunulmayan tür "Diğer Giderler"dir ve 770'e gider. Kâhin değişmez, sürücü `diger` gönderir. (2) Mahsup edilmiş ayın alışı silinmez; ay = KDV İndirim Dönemi doluysa o, boşsa belgenin ayı (S-255-3 = A).
(3) İptal gününün ayı mahsup edilmişse (31 Aralık dışında): SUS (bilinen sınır). (4) Carinin Mevcut Borcu'ndan açılmış kartın içindeki faturanın Değersiz yazılmasında KDV payı 0.

### B2. Fiyatı hiç olmayan ürünün yıl sonu devri (S-255-28 = A)
SORU: "Ocak'ta Aralık tarihiyle girilen faturasız stok yıl sonu devrinde kaç TL ile açılır." YANIT A: kartta 31 Aralık'ta hiç fiyat yoksa, o yıla tarihli son girişin fiyatı (örnek: 10 halı, tanesi 25 TL → 250 TL). Kartında 31 Aralık'ta fiyat yazan üründe değer o fiyattandır (S-D4B1-1 = A, değişmez).
KÂHİNE DÜŞEN: dilde ürün kartının fiyatı ya da devir yoksa yalnız belgeye yazılır (DENENMEYEN). Fiyatsız AÇILIŞ stoğu olan üründe SUS.

## C. TAKSİT KARTI VE İKİNCİ YIL

### C1. CARİ — taksit kartının Kalan'ı (önceki bakımın §1.1'i DEĞİŞMEZ; yeni eşler)
Kural aynı: S-254-KART-KALAN = B, S-255-9 = A; Kalan = taksit taksit kalanların toplamı (en az 0). "Alacak Yaz ile kapanan" ile "alışla kapanan" ayrı ayrı okunur, ikisi de tahsilat ve iade DEĞİLDİR (baş mimar kararı: göstergeler karışmaz).
Kurgular (her biri ayrı cari; kart = borcu kendisi getiren "yeni borç" kartı, 900 = 3 × 300, vadeler ileride): (a) Alacak Yaz 100 + bağsız tahsilat 200 + aynı kişiden 50 alış. (b) 500 bağsız tahsilat + Alacak Yaz 700 (borcu aşar). (c) Alacak Yaz 100 + karttan 850 tahsilat (S118 = B: karttan tahsilatın sınırı kartın kendi tahsilatına göredir, kabul edilir).
(d) fatura 900, onun borcuna açılmış tek kart 900; bağsız 500; Alacak Yaz 100.

### C2. CARİ — carinin mevcut borcuna açılan yeni kartın sınırı
KARARLAR (kullanıcı, AYNEN): S-C5C-4 = A, yeni kartın sınırı tek borç sırasından. SK-57 = A: "yeni kartın sınırı 600 — öbür kartın açık taksitleri ikinci kez taksitlendirilmez". SK-58 = A: yeni kart, karta girmemiş açık borcu tek borç sırasıyla taşır; göstergeler buna göre. SK-59 = A: taksitli faturanın taksitleri de "karta girmiş" sayılır.
BAŞ MİMAR KARARI (SK-57'nin gerekçesiyle; çelişki görürsen DEĞERLENDİR): borcu kendisi getiren "yeni borç" kartının taksitleri de karta girmiş borçtur, ikinci kez taksitlendirilmez.
KÂHİNE DÜŞEN: sınır = carinin bakiyesi − bütün kartların gösterilen Kalan'ı (en az 0). Sınırı aşan kart ALINMAZ. Modelde bu kural zaten varsa yalnız eşleri ekle; yoksa önce belgendeki yerini yaz.
Kurgular: (a) fatura 900; mevcut borca kart 600; bağsız 600; fatura 600 → yeni kart 900, 600,01 ve 600 denenir. (b) (a)'nın sonuna Alacak Yaz 100. (c) fatura 600 + fatura 300 + tek taksitli fatura 300, hepsi aynı gün → yeni kart 1.200, 900,01, 900. (d) "yeni borç" kartı 900 → mevcut borca kart 900; sonra Borç Yaz 200 → 200,01 ve 200.
(e) (a)'nın ikinci kartı Borçta Kalsın ile kapatılır → yeni kart denenir. (f) (a)'nın ikinci kartı silinir, arada bağsız 400 alınır, kart geri yüklenir; ayrıca arada para yokken. (g) taksitlendirilmiş kart 900, karttan 200 alınmış, Borçta Kalsın ile kapatılmış → 700'lük yeni kart; sonra kapalı kart yeniden açılıp 5 taksite bölünür.

### C3. CARİ — iki kartlı müşteride faturasız iade
KARARLAR DEĞİŞMEZ: S140 = A, S151 = B. Yeni eş: C2 (a) + stoktan faturasız iade 100. Oku: iki kartın tutarı, Kalan'ı, bakiye. Kart, gereken kadar (iadenin tutarı kadar) küçülür; fazla kesinti kâhinde yoktur.

### C4. CARİ — devir eşleri (dilinde devir YOK, eklenmez; önceki bakımın §0.1'i)
"devir eşi: 31.12.2026" cümlesi: C1 (a), C2 (a) ve şu iki yeni kurgu. (a) 11.11 fatura 250 (vade 10.02); 20.11 fatura 250 (vade 20.12); 03.12 mevcut borca kart 300 = 3 × 100 (ilk 20.12); 13.12 ilk faturaya bağlı tahsilat 100; 19.12 karttan 50; 11.01.2027 ilk faturadan iade 200. (b) 10.11 "yeni borç" kartı 3 × 200 (ilk 10.01); 12.12 birinci taksite sayılan 200'lük çek (vade 15.01); 12.01 çek karşılıksız; eşi: çek 15.01'de tahsil edilir.

### C5. MUHASEBE — ikinci yıl devrinde geçen yılın kârı (S-255-21 = A)
KARAR (kullanıcı 24.12.2026, AYNEN: "bu sürümde yapılan işlerin konusuysa önerini uygula."; öneri A): ikinci devirde geçen yılın kârını "Geçmiş Yıllar Kârları"na program aktarır. Kullanıcıya gösterilen örnek AYNEN: 2026 kârı 100.000, 2027 kârı 80.000 → 2028'de 2026 için 100.000, 2027 için 80.000 ayrı ayrı görünür. Dayanak: kullanıcı 27.11.2026, "sonraki devirde önce 570 / 580'e aktarılır". Kâr dağıtımı mali müşavirin işidir.
KÂHİNE DÜŞEN: yıl sonu kapanışı ve açılışı dilinde varsa: her geçmiş yılın kârı 570'te, zararı 580'de KENDİ yılıyla durur, netleştirilmez; son yılın sonucu 590 / 591'dedir; sonucu 0 olan yıl için kayıt yoktur. Eşler: iki kârlı yıl; 2026 zarar 30.000 + 2027 kâr 80.000; üçüncü yıl (2028 kârı 50.000). Yoksa yalnız belgeye yazılır (DENENMEYEN).
