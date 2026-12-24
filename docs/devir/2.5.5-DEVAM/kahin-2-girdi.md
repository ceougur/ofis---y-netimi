# KÂHİN BAKIMI (2.5.5'in ikinci ve SON bakımı: cari 50, muhasebe 24) — KARAR GİRDİSİ

> TASLAK (ana oturum, 24.12.2026 15:35 UTC). `para-2` ve `para-3` birleşip soruları yanıtlanınca §C eklenir, sonra iki kâhin ajanına verilir. Bu dosyaya program dosya / alan adı, kod davranışı ve sınama sayısı YAZILMAZ (ders 5).

OKUMA KURALI (bağlayıcı, önceki bakımla aynı): kural, kullanıcının seçtiği şıkkın kendi cümlesidir; seçilmeyen şık ve sorudaki "bugün" sözü kaynak değildir. "KÂHİNE DÜŞEN" ana oturumun kısa yorumudur; şıkla çelişirse ŞIK geçer. Beklenenler senaryo koşulmadan ELLE hesaplanır.
İki okuma çıkarsa KODLAMA, raporda "KULLANICIYA SORULMALI", o alanda SUS. Dilde karşılığı olmayan madde yalnız belgene yazılır (DENENMEYEN).

## A. CARİ KÂHİNİ

### A1. Şüpheli müşteride seçilen faturadan fazla tahsilat: önceki bakımın §1.2'sindeki iki yanıt GERİ ALINDI (S-255-31 = A)
OLAY (kullanıcıya gösterilen): faturaları 600 ve 500 TL, ikisi de davalık; müşteri 800 TL getirir, 600'lük fatura seçilip 800 yazılır.
YANIT (kullanıcı 24.12.2026, AYNEN, üç ileti): "500 TL LİK DİĞER BORCUNDAN DÜŞSÜN KALAN 200 Ü" · "600 TL LİK FATURAYI SEÇİP NEDEN 800 YAZALIMKİ, FATURA NEYSE O YAZILSIN" · "FATURA SEÇMEDEN TAHSİLAT GİRİLEBİLİYORMU İLGİLİ CARİYE, O ZAMAN ESKİDEN BAŞLAYARAK BORCU KAPATSIN. ZATEN BÖYLE YAPIYOR PROGRAM DİYE BİLİYORUM".
KÂHİNE DÜŞEN: S-255-19 = A ve S-255-29 = A KALKTI; S181 = B ve S155 = A'nın önceki hâli AYNEN geri gelir (fazla kısım müşterinin normal borcundan fazlaysa kayıt alınmaz; normal borç yetiyorsa alınır ve ondan düşer). S-255-7 = A (kilitli dönemde de kilitsizdeki gibi) SÜRER: önceki §1.2'nin (a), (b), (c), (d) ve (f) kurguları değişmez.
Değişen kurgular: (e) ve (g) → kayıt ALINMAZ, hiçbir sayı değişmez. (h) → S181 = B'nin hâliyle yeniden hesaplanır. Yeni eşler (ayrı cari): (g1) aynı kurgu, 600 faturaya bağlı + 200 bağsız iki tahsilat; (g2) aynı kurgu, 800 fatura seçilmeden tek tahsilat; (g3) (g2), tahsilat 1.300 (bütün borçtan fazla) → fazlası avans, sonra 300'lük yeni fatura.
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

## C. `para-2` ve `para-3`ten gelenler
(birleşince yazılacak: ikinci yıl devri; taksit kartının Kalan'ı — önceki §1.1; mevcut borca açılan yeni kartın sınırı)
