# BAĞIMSIZ KONTROL — siparis: Siparişten fatura, kapora ve "Önce Avansı Düş"

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 diff 14c952281 66d33a28d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h d891964e9 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 1fb1ef124 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 10561ecfe -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h c621baef8 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h fcf578d27 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h d5b3c3cc1 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- siparişten fatura, siparişte kalan, kapora, taksitlere bölme, iptal / silme / geri yükleme, Siparişi İptal Et düğmesi, E-Posta düğmesi · ayrıca küçük farklar: 10561ecfe (57'nin 1., 67'nin 2. satırı: açılan belgede ürün değişince yeni ürün bağlanır), c621baef8 (25: günü düzeltilen alış), fcf578d27 (21: not geçmişi), 1fb1ef124 (taksit alanları insan hızında), d5b3c3cc1 (iki yazı)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- İNSAN HIZINDA YAZIM (tuş arası 300–800 ms) ve yavaş yanıt: formun her alanında odak ve rakamlar kalıyor mu · kalan: parça parça, Düzenle, iptal, sil, geri yükle, iade, iki kişi aynı anda, taslaklar, yıl sonundan sonra (arşiv), Devri Yenile · kapora: eski borçlu, taksitli, gecikmiş müşteri; fatura gününden önce / aynı gün / sonra alınan para; peşin + kapora; kaporanın silinmesi, düzeltilmesi; fatura tutarı artar / azalır; iade, indirim, Mahsup Et ile birlikte; kartların Kalan toplamı = borç; Gecikmiş doğru mu · siparişi OLMAYAN faturada hiçbir şey değişmemiş mi (kart, yanıt, PDF) · dövizli, KDV dahil, iskontolu sipariş · Kopyala ve Tekrarla bağı taşımamalı · düğmenin adı ile durumun adı, cari ve ürün silme engelinin söylediği yol · e-posta: konu, adres, uzun metin, adresi olmayan cari

## KULLANICIYA GÖSTERİLMİŞ KURALLAR (AYNEN)

| No | Kural | Dayanak |
|---|---|---|
| 3 | Kalan SAKLANMAZ: sipariş miktarı − yaşayan faturalardaki miktar (bu dosya + devredilmiş yılların arşivi; geçen yılın faturasına iadede bugün kullanılan yol). Fatura iptal edilir, silinir ya da geri yüklenirse kalan kendiliğinden doğru olur. Arşiv açılamazsa kalan "hesaplanamıyor" yazar ve dönüşüm durur; sessizce "hepsi kaldı" denmez (ders 4) | rapor madde 6; harita-baglar §0, T1 |
| 3b | Taslak fatura kalanı düşürmez; siparişte "Taslakta 4" yazar, ikinci taslak kaydedilirken kural 6 çalışır (taslak kaydedilirken öbür taslaklar da sayılır; fatura kaydedilirken yalnız kaydedilmiş faturalar). Reddedilmiş e-Fatura İptal Et yapılana kadar sayılır; sipariş kartı bunu yazar | BM; harita-baglar |
| 4 | Bağ satırdadır: fatura kalemi → sipariş kalemi → teklif kalemi. Faturayı Düzenle bağı taşır; Kopyala ve Tekrarla TAŞIMAZ. Tek istisna: İPTAL EDİLMİŞ siparişli faturanın kopyası bağı taşır (yeniden kesmenin yolu budur; taşımasaydı aynı mal ikinci kez faturalanabilirdi). Ürünü ya da birimi değişen satır siparişten kopar, form bunu yazar; stoksuz satıra ürün seçmek koparmaz | rapor "TEK üst belge alanı yetmez"; harita-baglar T2, T4 |
| 4b | Stok kartı olmayan satır (özel ölçü, montaj) faturada bugünkü gibi hizmet satırı olur, stok düşmez; kullanıcı formda ürün seçebilir. Dönüşüm senaryoyu satırlara göre açar: stoklu satır varsa mal satışı. Dönüşüm satış faturası açar; serbest meslek makbuzu bu sürümde siparişten açılmaz | BM; bugünkü fatura kuralı (harita-ekran tuzak 4) |
| 5 | İade siparişi yeniden AÇMAZ (mal gitmiş, geri gelmiştir); yerine yenisi istenirse yeni sipariş. İptal ve silme açar | BM; raporda sessiz açma şikâyet konusu |
| 6 | Siparişten fazla yazılırsa program sorar, "Yine de Kaydet" geçirir (eksi stok sorusu gibi). Faturayı Düzenle'de yalnız miktarı artan satır için sorulur. Denetim faturanın yazıldığı işlemin İÇİNDE: iki kişi aynı kalanı aynı anda faturalarsa biri 409 alır. Bu sorunun onayı eksi stok onayından AYRI alandır; toplu kayıtta (Seçilenleri Kaydet) belge belge reddedilir. Silinen fatura geri yüklenince sipariş aşılacaksa aynı soru sorulur | BM; harita-baglar T3 |
| 7 | Bir fatura bir siparişten yazılır. Birden çok siparişi tek faturada toplama ve irsaliye 2.6.0'da (bağ buna hazır) | BM |
| 8 | Fiyat siparişten gelir, sessizce güncellenmez. Dövizlide kur kutusu boş gelir, yanında "Siparişteki kur: 40,00" yazar; fatura gününün kurunu kullanıcı yazar. Teklif ve siparişte kur isteğe bağlı kutudur; boşsa bu cümle çıkmaz. Listenin alt TOPLAM'ı para birimi başına ayrı satırdır | BM; bugün kur faturada elle yazılıyor |
| 9 | Kapora siparişe değil cariye yazılır: "+ Tahsilat" bugünkü pencereyi açıklaması dolu açar. Fatura formu "Bu carinin 5.000,00 TL avansı var; fatura kaydedilince kendiliğinden düşer, Peşin'e yeniden yazmayın" der. Sipariş iptalinde para müşterinin alacağı olarak durur | araştırma (GİB özelgesi 16.05.2013 / 4: avans için fatura gerekmez, asıl fatura toplam bedelle) |
| 10 | Kaporalı taksitli satışta kapora önce düşer, KALANI taksitlenir ("Önce Avansı Düş" kutusu; siparişten gelen faturada işaretli, siparişsizde işaretsiz: bölüm 8b): 30.000'lik mutfak, 5.000 kapora, 5 taksit → 5 × 5.000. Düşen tutar, avansın o faturaya gerçekten yazılacak kısmıdır: eski borcu 3.000 olan müşteride (kural 11) 5.000'in 3.000'i eski borca gider, faturaya 2.000 düşer, 28.000 taksitlenir; pencere bunu yazar. Kart toplamı fatura toplamı kalır (30.000), taksitlere 25.000'i bölünür. Tutar, peşin, taksit planı ya da kutu değiştiyse yeniden bölünür; hiçbiri değişmediyse kart aynen kalır; taksitleri elle değiştirilmiş kartta bugünkü kural sürer (vadeler durur, fark son taksite: S-255-16 = A, S-255-20 = A). **Kapora sayılan para, fatura tarihine kadar (o gün dahil) alınmış paradır; faturadan sonra ödenenler taksitlere sayılır.** Bu yüzden 36.000'e çıkan faturada kapora 5.000 kalır, 5 × 6.200 olur, ilk aydan 1.200 kalır (S-258-55 = A; denendi, borç 26.000) | S-258-44 = A, S-258-51 = A, S-258-55 = A (tarih sınırı BM yorumu); ikinci cümle 44 ile 45'in birlikte sonucu, teklif-fatura kabulünde kullanıcıya örnekle gösterilir |
| 11 | Kapora bugünkü gibi en eski borçtan başlayarak kapatır; kullanıcı isterse tahsilatı sonradan o faturaya bağlar: yalnız TAKSİTSİZ faturada (denendi). Taksitlide program 409 verir; tahsilat silinip yeni kartın içinden yazılır (31.12.2026'da denendi: eski kart 5 × 1.000 geri geldi, yeni kartın ilk taksitinden 1.000 kaldı, borç 30.000 aynı). Taksiti süren müşterinin kaporası da aynı kurala uyar, günü gelmemiş taksitleri kapatır; program bunu kaporayı alırken ve faturayı keserken açıkça yazar (S-258-56 = A) | S-258-45 = A, S-258-56 = A |
| 14 | Yıl sonunda bütün teklif ve siparişler kendi numarasıyla iki dosyada da durur; açık siparişin kalanı doğru gelir (kural 3). Devri Yenile oturumunda teklif / sipariş yazılmaz ve siparişten fatura kesilmez: yeni yılın faturaları o dosyada görünmediği için kalan yanlış çıkardı; ileti nedenini yazar | BM; Vio ve Logo'da numara korunuyor; harita-baglar T1 |
| 15 | İki kişi aynı teklifi kabul ederse ikincisi "SIP… siparişi zaten açıldı" görür, ikinci sipariş açılmaz. Siparişe dönmüş teklif değiştirilemez; siparişi silinirse yeniden kabul edilebilir. Faturası (taslak dahil) olan sipariş silinmez, yolu yazar. Faturalanan miktarın altına inilemez. Teklifin yaşayan siparişi varsa silinmiş eskisi geri yüklenmez; siparişi silinmiş fatura geri yüklenirken önce sipariş, carisi silinmiş belgede önce cari istenir (nedeni yazılır) | BM |
| 16 | Bekleyen teklifi ya da açık siparişi olan cari ve açık siparişteki ürün silinmez; neden ve yol yazar (süresi dolmuş ya da reddedilmiş teklif engel değildir) | BM; harita-sunucu T16, T17 |

1. **S-258-51 = A · Siparişsiz satışta kapora** (para kuralı). Fatura formunda **"Önce Avansı Düş"** kutusu: yalnız carinin bu faturaya düşecek avansı varsa ve taksit seçiliyse görünür. Siparişten gelen faturada işaretli, siparişsiz faturada işaretsiz gelir; kullanıcı ikisinde de değiştirebilir.
   - İşaretli: taksitlenecek tutar = fatura toplamı − peşin / çek − avansın bu faturaya gerçekten yazılacak kısmı (kural 10). 5.000 avans, 30.000'lik 5 taksit → 5 × 5.000.
   - İşaretsiz: bugünkü gibi. 5 × 6.000 yazılır, avans kaydedilince ilk taksitten düşer (ilk ay 1.000 kalır).
   Kutunun hep işaretli gelmemesinin nedeni: geçen yıldan 500 TL fazla ödemesi kalan müşterinin 12 × 1.000'lik yeni kaydı 12 × 958,33 olurdu (sözleşmesinde 1.000 yazar).

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-44 · Kaporalı taksitli satış
Müşteri 30.000 TL'lik mutfak için 5.000 TL kapora verdi. Teslimde faturayı 5 taksit yapıyorsunuz. Bugünkü programla kart 5 × 6.000 oluyor, kapora ilk taksitten düşüyor: ilk ay 1.000, sonra 6.000'er.

- A (ÖNERİ): Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000.
- B: Bugünkü gibi: 5 × 6.000, kapora ilk taksitten düşer.
- C: Her faturada program sorsun.

**KULLANICININ YANITI: A**

### S-258-45 · Eski borcu da olan müşterinin kaporası
Müşterinin geçen aydan 3.000 TL borcu var. Yeni siparişi için 5.000 TL kapora verdi, sonra 20.000 TL'lik fatura kestiniz. Bugün para önce eski borcu kapatıyor: eski borç 0, faturada 18.000 kalıyor. Toplam borç her şıkta 18.000.

- A (ÖNERİ): Bugünkü gibi: para en eski borçtan başlasın. İsterseniz tahsilatı sonradan o faturaya bağlarsınız.
- B: Kapora o siparişin faturasına yazılsın: eski borç 3.000 açık kalır, faturada 15.000 kalır. Daha büyük iş.
- C: Kapora alırken program sorsun.

**KULLANICININ YANITI: A**

### S-258-54 · Parça parça faturalanan siparişte kuruş farkı — YANITLANDI: A (31.12.2026 10.35, AYNEN "Üç soruya A")
10 adetlik sipariş (33,33 TL, %7 iskonto, KDV %20) 371,96 TL. Üç faturada teslim edince 111,59 + 111,59 + 148,79 = 371,97 TL. Her fatura kendi içinde doğru, toplam 1 kuruş fazla.

- A (ÖNERİ): Böyle kalsın; kılavuza bir cümle yazılsın.
- B: Son fatura farkı kapatsın: siparişle tam tutar, ama son faturada fiyat siparişten biraz farklı görünür.
- C: Uç nokta, kılavuza da yazılmasın.

**KULLANICININ YANITI: A**

### S-258-55 · Kaporası düşülmüş taksitli fatura sonradan değişirse — YANITLANDI: A (31.12.2026 10.35, AYNEN "Üç soruya A")
30.000 TL'lik faturadan 5.000 kapora düştü: 5 × 5.000. Müşteri ilk ayı (5.000) ödedi, sonra faturayı 36.000'e düzelttiniz. Toplam borç her şıkta 26.000.

- A (ÖNERİ): Kapora yine 5.000 sayılsın: 31.000 bölünür, 5 × 6.200; ilk aydan 1.200 kalır.
- B: O güne kadar ödenen her şey kapora sayılsın: 26.000 bölünür, 5 × 5.200; ödenmiş ilk ay yeniden borç görünür.
- C: Program her düzeltmede sorsun.

**KULLANICININ YANITI: A**

### S-258-56 · Taksiti süren müşteriden yeni iş için kapora — YANITLANDI: A (31.12.2026 10.35, AYNEN "Üç soruya A")
Müşterinin ayda 1.000'den 5 taksiti sürüyor, gecikmesi yok. Yeni mutfak için 5.000 kapora verdi; 30.000 TL'lik faturayı 5 taksit kestiniz. Bugünkü kuralla kapora eski kartın beş taksitini kapatıyor: eski kart bitmiş görünüyor, yeni kart 5 × 6.000. Toplam borç her şıkta 30.000.

- A (ÖNERİ): Kural aynı kalsın; program kaporayı alırken ve faturayı keserken bunu açıkça yazsın. Sonradan değiştirmek isterseniz tahsilatı silip yeni kartın içinden yazarsınız.
- B: Kapora kendi faturasını beklesin: eski kart 5 × 1.000 sürer, yeni kart 5 × 5.000. Para kuralına yeni istisna, daha büyük iş.
- C: Uç nokta, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-72 · Siparişi iptal etmenin düğmesi
Uç durum değil. Müşteri vazgeçti, sipariş hiç faturalanmadı. Düğmenin adı bugün "Kalanı Kapat"; basınca sipariş "İptal Edildi" olur.
- A (ÖNERİ): Hiç faturası olmayan siparişte düğme "Siparişi İptal Et" yazsın; bir kısmı faturalanmışsa "Kalanı Kapat" kalsın. İşleyiş aynı.
- B: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-74 · E-Posta düğmesi Gmail'i açsın mı
Uç durum değil. Gmail'i tarayıcıdan kullanan ofiste düğme bugün Windows'un varsayılan e-posta programını açar; ayarlanmamışsa Windows hangi programla açılacağını sorar.
- A (ÖNERİ): İlk basışta bir kez sorsun: "Bilgisayardaki E-Posta Programı" ya da "Gmail"; seçimi o bilgisayarda hatırlasın. Fatura, teklif ve siparişte aynı. PDF yine elle eklenir.
- B: Böyle kalsın.
- C: Program e-postayı PDF ekli olarak kendisi göndersin (e-posta hesabının parolasını saklamayı ister; ayrı sürüm işi).
ÇELİŞKİ DENETİMİ: e-posta düğmesi hakkında eski karar yok (GECMIS-KARARLAR ve iş listeleri arandı); 73 için planın "Bu sürümde yok" satırı var, A onu değiştirmez.

**KULLANICININ YANITI: A**

### S-258-21 · Aynı dosya numarası iki kişide
2026/12 numarası bir sayfada Nil Hanım'ın, başka sayfada Mehmet Bey'in. Bugün Mehmet Bey'in kartında Nil Hanım'ın görüşme notu, telefonu ve haczi de görünüyor.

- A (ÖNERİ): Yeni yazılanlar yalnız kendi kişisinde görünsün. Eskilerin sahibi bilinmiyor; ikisinde de kalsın, yanında "kime ait olduğu belli değil" yazsın.
- B: Ayrılmasın; kartın üstünde uyarı çıksın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-25 · Eski alış faturası düzeltilince kart fiyatı
Aynı halıyı 5 ve 8 Aralık'ta 100 TL'den aldınız. Sonra 5 Aralık faturasını düzeltip 130 yaptınız. Ürün kartında Alış Fiyatı 130 oluyor, oysa en son 100'den aldınız.

- A (ÖNERİ): 100 kalsın: en son alış fiyatı. Fiyatlar farklıyken program zaten böyle yapıyor.
- B: Program sorsun: "Kartın alış fiyatı da değişsin mi?"
- C: Böyle kalsın: 130, en son düzelttiğiniz fiyat.

**KULLANICININ YANITI: A**

### S-258-57 · Topluca düzeltilecekler
Bunlar açık yanlışlar; çoğu eski sürümlerde de var. Hepsini gerçek programda denedim.

| Ne zaman | Bugün | Düzelince | Uç durum mu? | Bulgu |
|---|---|---|---|---|
| Faturada ürün adını hızlı yazdınız ("Kıskaç") ve hemen Enter'a bastınız | Satıra başka ürün geliyor (50 TL'lik Kıskaç yerine 9.000 TL'lik Kısa Dolap) | Yazdığınız ürün gelir | Uç durum değil | 7 |
| Ağ yavaşken barkod okuttunuz, hemen 125 adet yazdınız | Miktar 251 oluyor | 125 | Uç durum (yalnız ağ yavaşken) | 7 |
| Vadeye 31.11.2026 yazdınız (Kasım 30 çeker) | Program uyarmıyor; müşteri ertesi gün Gecikmiş Borç'ta görünüyor | "Geçerli bir tarih değil" der, kaydetmez | Uç durum değil | 8 |
| Yıl devredildi; müşterinin 3.000'i şüphelide, 550'si normal borç | Kartında 550'lik borcun altında "Kalan 2.850" yazıyor | "Kalan 550"; şüpheli satırın altında kendi kalanı | Uç durum değil (devir yapan ofiste) | 13 |
| Yurt dışı numarayı "+33 6 12 34 56 78 dahili 12" diye kaydettiniz | WhatsApp iletisi başka numaraya gidiyor | Sondaki not atılır | Uç durum | 5 |
| Yazdığınız dolu faturadan Ctrl+K ile başka işe geçtiniz | Yazdıklarınız sorulmadan siliniyor | Önce sorar | Uç durum değil | 9 |
| 500 fatura seçip Seçilenleri PDF / Excel'e bastınız (430'a kadar açılıyor) | Açılmıyor | Açılır | Uç durum | 12 |
| Kısa ekranda Yeni Fatura'da ürün yazdınız | Öneri listesi kutudan kopuk, ekranın tepesinde | Kutunun hemen üstünde | Uç durum değil (küçük dizüstünde) | 2 |
| Silinen şüpheli kaydın Değişiklik Geçmişi satırı | "Neden: lawsuit" | "Neden: Dava" | Uç durum | 14 |
| Bozulan WhatsApp gönderim kaydı kenara alındı | İçindeki eski telefonlar bilgisayarda kalıyor | Bir yıl sonra kendiliğinden silinir | Uç durum | 3 |
| Aynı durumda çıkan uyarı | "Bugün gönderilenler ikinci kez gidebilir" diyor, oysa bu ay gönderilen ekstre de gidebilir | "Bu ay" der | Uç durum | 4 |
| Yıl devredildi; Aralık'ta satıcıya 200 TL'lik mal iade etmiştiniz. Ocak'taki alış faturasında Mahsup Et'e bastınız | Listede "Borç Yaz · 200" diye ne olduğu belli olmayan bir satır çıkıyor | Çıkmaz (devredilmemiş dosyada da çıkmıyor; iade zaten bakiyeden düşülmüş) | Uç durum | 16 |
| Ocak satışınızı geçen yılın A-12 numaralı alış faturasıyla mahsup ettiniz | Fatura kartında "Mahsup · Alacak Yaz 01.01.2027 (Devir: A-12…)" yazıyor | "Mahsup · Alış A-12" yazar | Uç durum | 17 |

- A (ÖNERİ): Hepsi düzelsin.
- B: Yalnız uç durum olmayan beşi (yanlış ürün, tarih, kalan, silinen fatura yazısı, öneri listesi) düzelsin; uç durumlar böyle kalsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-67 · Topluca düzeltilecekler
Hepsi 2.5.7'de de var.

| No | Ne zaman | Bugün | Düzelince | Uç durum mu? | Bulgu |
|---|---|---|---|---|---|
| 1 | Faturada ilk kalemin miktarına 5 yazıp hemen ×'e bastınız | Kalem siliniyor ama 5 alttaki kalemin kutusunda görünüyor; hesap ve kayıt 1'den | Alttaki kalem kendi miktarını gösterir | Uç durum değil | 19 |
| 2 | Yanlışlıkla Halı'yı (2.000) seçtiniz, aynı satırda Boya'ya (100) çevirdiniz | Fiyat 2.000 kalıyor | Boya'nın fiyatı gelir; elle yazdığınız fiyat kalır (teklif formu böyle) | Uç durum değil | 31 |
| 3 | Kaleme 2 adet × 500 yazdınız, adını yazmayı unuttunuz | Kalem faturaya girmiyor, program bir şey demiyor; fatura 1.200 eksik | "2. kalemin adı boş" der, kaydetmez | Uç durum değil | 32 |
| 4 | Telefonda internet yavaşken Tahsilat Gir'de 250 yazıp hemen Kaydet'e bastınız | Pencere kapanıyor, tahsilat YAZILMIYOR, program bir şey demiyor | Kaydediyor | Uç durum | 33 |
| 5 | Bilgisayar telefona özet yollarken (birkaç saniye) 400 tahsilat girdiniz, sonra kapattınız | Telefonda borç 900 | 500 | Uç durum | 34 |
| 6 | Devri Yenile Ocak'ın devreden KDV'sini değiştirdi; Ocak KDV mahsubunu yenilemeden ertesi yılı devrettiniz | 2028: Devreden KDV −320, Ödenecek 1.880 | Devir durur, nedenini yazar; mahsup yenilenince 0 ve 2.200 | Uç durum | 22 |
| 7 | İki şirketli ofis: telefonda ikinci şirketin listesindeyken bilgisayar kapandı, son özette yalnız birinci şirket var | Cariye dokununca "Kayıt açılıyor…" yazısında kalıyor | Birinci şirketin listesi açılır | Uç durum | 23 |

- A (ÖNERİ): Yedisi de düzelsin.
- B: Yalnız ilk beşi (yanlış tutar ve kaybolan tahsilat) düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Faturalanmış ya da taslakta geçen sipariş satırının ürünü ve birimi değiştirilemez, satır silinemez; "faturalananın altına inemez" yalnız miktarı azaltılan satıra bakar. Siparişte karşılığı kalmayan satır, geri yüklenen faturada siparişe bağsız döner.
- Kapatılmış siparişin duran taslağı düzenlenmez, faturaya çevrilmez; silinebilir. Silinmiş taslak geri yüklenirken fazla sorusu taslak kuralıyla gelir.
- Düşen kısım, vadesi aynı güne denk gelse de, kendi faturasının ilk taksitinden önce gelir. Hiçbir şeyi değişmeden (yalnız tarihi değişen dahil) kaydedilen ya da silinip geri yüklenen faturada kart ve düşen avans aynen kalır.
- Bütün satırları siparişten kopmuş fatura sıradan faturadır: sonradan taksitlenirse kutu işaretsiz gelir. Siparişin carisi değişmişse geri yüklenen fatura siparişe bağsız döner.
- "… günü alınan … eski borçlara sayıldı" yazısı siparişsiz taksitli satışta da çıkar; bilgidir (S-258-56 = A), sıklığı bulgu değildir.
- Ödeme bölümünün alanları (Taksit Sayısı, İlk Vade, Aralık, Vade Tarihi) hesap dönünce yeniden çizilmez; yalnız Kalan ve avans yazısı yerinde yenilenir.
- Taslakta, Düzenle'de, Kopyala'da ve teklifte ürün değişince yeni ürün bağlanır. Fiyat bugün de eski ürünün kart fiyatıysa kendiliğinden gelmiş sayılır, yeni ürününki gelir; değilse elle yazılmıştır, kalır.
- SORULDU, bulgu değildir: 80 (dar pencere) · 83 (KDV'si boş ürün).
