# BAĞIMSIZ KONTROL — kart-b: Taksit kartı B: silinen kart ve borcun dönüşü, pazarlık indirimi, Borç Tarihi, eski kart listesi; ardından iki düzeltme

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff d9b022c66 0af4432ef -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 8650c1dda -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h ed63db0fe -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 501f3957c -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 14'ün ET-14, ET-28 ve ET-59 satırı · 37'nin ilk üç satırı

## BAKILACAK YERLER (yön verir, sınırlamaz)
- indirim: cari borcu, kart, fatura, KDV, rapor, ekstre ve defter birlikte; kısmen ödenmiş, karttan ödenmiş, çekle ödenmiş kart; indirimi geri alma, silme, geri yükleme, düzeltme; indirim + iade, iade + indirim · silinen kart: arada ödeme, iade, yeni kart, borcun değişmesi, borcun silinmesi; iki kez silip geri yükleme · silinen borç: iki kart, kısmen bölünmüş kart, arada iade · Borç Tarihi: kilitli dönem, geçen yıl, gelecek gün; ekstre, yaşlandırma, dönem raporları · Aralık'ta kapatılan kartı Ocak'ta açmak; ikinci devir; Devri Yenile · kartların Kalan toplamı = borç, her adımdan sonra; Gecikmiş = kartın tamamı taksitli ikizi

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-7 · Taksitte pazarlık indirimi
Ayşe Hanım'ın 12.000 TL borcunu 6 taksite böldünüz; birini ödedi, sonra 1.200 TL indirim yaptınız. Bugün kartın Toplam'ını 10.800 yaparsanız indirim müşterinin borcundan düşmüyor, hatırlatmada yeniden isteniyor.
Daha önce A demiştiniz (Toplam düşünce program sorsun). İnceledim: geçen yıldan devredilen ve faturalı kartlarda o yol çalışmıyor, çünkü program bu kartlarda Toplam'ı değiştirtmiyor. Aynı sonucu her kartta veren daha basit bir yol buldum.

|  | Bugün | A, eşit bölünce | A, son taksitten |
|---|---|---|---|
| Taksit 2–5 | 2.000 | 1.760 | 2.000 |
| Taksit 6 | 800 | 1.760 | 800 |
| Kartın kalanı | 8.800 | 8.800 | 8.800 |
| Müşterinin borcu | 10.000 | 8.800 | 8.800 |
| Hatırlatmada istenen | 1.200 | 0 | 0 |

- A (ÖNERİ): Kartta İndirim düğmesi olsun. Toplam 12.000 kalır, yanında 1.200 indirim ayrı yazar; Kalan ve müşterinin borcu 8.800 olur. İndirimi ister beş taksite bölersiniz, ister son taksitten düşersiniz; tahsilat penceresi de indirimli taksiti (1.760) önerir. Silinince kart eski hâline döner.
- B: İlk söylediğim gibi: Toplam 10.800'e insin, sayılar aynı. Yalnız bu yıl açılmış, faturasız kartlarda çalışır.
- C: Böyle kalsın; kılavuza "indirimi cari kartında Alacak Yaz ile girin" yazılsın.

**KULLANICININ YANITI: A**

### S-258-8 · Eski müşteriye yeni taksit: borç hangi güne yazılsın?
10 Ocak'ta kaydettiğiniz müşteriye 5 Kasım'da 6.000 TL'lik yeni taksit açtınız. Program borcu ve satışı 5 Kasım'a değil, müşteriyi kaydettiğiniz 10 Ocak'a yazıyor; gelir tablosunda Kasım boş, Ocak 6.000. Yıl kilitlenince eski müşteriye taksit açmak da reddediliyor.
Tarih 2.0.12'de böyle ayarlanmıştı: bir müşterimiz, aynı kişinin iki ekranda iki ayrı kayıt tarihi göründüğünü söylemişti.

- A (ÖNERİ): Yeni borç bugünün tarihiyle yazılsın; kutunun ve Taksit Kartları raporundaki sütunun adı Borç Tarihi olsun ki o şikâyet geri gelmesin. Var olan borcu taksite bölen kartta müşterinin kayıt tarihi bugünkü gibi kalsın.
- B: Tarih bugünkü gibi gelsin; eski bir aya yazılacaksa program kaydederken sorsun.
- C: Böyle kalsın; tarihi siz değiştirirsiniz.

**KULLANICININ YANITI: A**

### S-258-12 · Silinen taksit kartı geri gelmiyor
Müşterinin 900 TL borcunu 3 taksite böldünüz, 300 TL'yi carisinden tahsil ettiniz. Kartı yanlışlıkla sildiniz. Silinenler'den geri gelmiyor: program "borç azaldı" diyor, oysa azalmadı. A ve B bunu düzeltir; aralarındaki fark, kart silindikten sonra 200 TL daha alınmışsa ne olacağı.

- A (ÖNERİ): Kart yine geri gelsin, 200 TL taksitlerden düşsün (kalan 400). Hiç silinmemiş gibi.
- B: Silindikten sonra para alındıysa geri gelmesin; kalan borca yeni kart açılsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-49 · Aralık'ta kapattığınız taksit kartını Ocak'ta açmak
Müşteri Aralık'ta ödeyemedi, kartını kapattınız; 8.000 TL borcu duruyor. Yılı devrettiniz, Ocak'ta "dört taksite bölelim" dedi. Bugün program kartı açtırmıyor, geçen yılı yeniden açmanızı istiyor. Yeni kartı "Yeni Borç" diye açarsanız uyarmadan kabul ediyor ve borç 16.000 oluyor.

- A (ÖNERİ): Kart yeni yılda da Yeniden Aç ile açılsın, kalanı taksite bölünsün. Geçen yılın sayıları değişmez.
- B: Kart kapalı kalsın; kalan borç yeni bir karta alınabilsin. Daha büyük iş.
- C: Böyle kalsın; Devri Yenile ile yapılır.

**KULLANICININ YANITI: A**

### S-258-30 · 2.5.6'nın fazla küçülttüğü taksit kartları
2.5.6 bazı taksit kartlarını fazla küçültmüştü. Müşterinin borcu doğru, ama kartta vadesi gelmemiş 200 TL gecikmiş görünüyor. Yeni kartlarda bu olmuyor; eskiler duruyor.

- A (ÖNERİ): Program bakılacak kartları listelesin, taksit gününü siz düzeltin. Hiçbir rakam habersiz değişmez.
- B: Program kendisi düzeltsin. Bilerek değiştirdiğiniz bir taksit de değişebilir.
- C: Böyle kalsın; sürüm notundaki uyarı yeter.

**KULLANICININ YANITI: A**

### S-258-14 · Günlük işte yanlış görünenler
Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar, stok değeri ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-59] Faturalı taksitte 1.200 TL indirim yaptınız, müşteri kalanını da ödedi | Borç 0; Fatura listesi yine "Vadesi Geçti, 1.200 açık" diyor | "Ödendi" der |
| [ET-60] 12.000 TL'lik faturanın son taksitlerini silip ya da küçültüp müşteriden 7.000 TL aldınız | Borç 5.000, kartta Kalan 4.000 | Kartta da 5.000 |
| [ET-57] Haziran'ı kilitlediniz. Hem alıp hem sattığınız firmayla Temmuz'da Mahsup Et yaptınız, 1.200 TL borç kaldı | Vade Takip'te ve zilde bu borç yok; Alacak Yaşlandırma "vadesi gelmemiş" diyor | Hepsinde 1.200, mahsup günüyle |
| [1-İ] İki taksit kartı olan müşteriden 800 TL'lik mal geri geldi, 400 borcu kaldı | Kartta Kalan 200, gecikmiş 100 | Kalan 400, gecikmiş 300 |
| [ET-14] Yanlışlıkla silinen borç geri yüklendi; arada mal iadesi vardı | Gecikmiş 160 | Gecikmiş 100 |
| [ET-28] Çekte Taksite Say'a Hayır deyip kaydettiniz | "Güncellendi" diyor, çek taksitte kalıyor | Çek taksitten çıkar |
| [ET-64] Tanesi 100 TL olan halıya yanlışlıkla 1.000 yazıp o alışı iptal ettiniz (2.5.7'den önce) | Ürün kartında fiyat hâlâ 1.000; 20 halı 20.000 TL görünüyor | Program böyle ürünleri bir kez listeler; onayladığınız 100'e döner, 20 halı 2.000 olur |
| [ET-10] Kasadan 70, bankadan 400 TL faturasız gider yazdınız | Gelir Tablosu'nda var, Gider Raporu'nda yok | İkisinde de var |
| [ET-44] 600 TL'lik kartın 150'sini Alacak Yaz ile kapattınız | Raporda Ödenen 100, Kalan 350; 150 hiç yok | 150 kendi sütununda |

- A (ÖNERİ): Dokuzu da düzelsin.
- B: Yalnız ilk yedisi düzelsin; iki rapor kalsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-37 · Seyrek altı durum
Bunlar ancak birkaç seyrek işlem üst üste gelince oluyor. Müşterinin borcu hepsinde doğru.

| Ne zaman | Ne görünüyor | Önerim |
|---|---|---|
| [ET-63] Karşılıklı alıp sattığınız esnafla iki taraf da ödedi; sonra o size, siz ona mal iade ettiniz | Ödenmiş iki fatura "Vadesi Geçti" görünüyor | Düzelsin |
| [2-p3:186] İki taksit kartı olan, kendisinden mal da aldığınız müşteride iki borcu silip geri yüklediniz | İkinci kart 200 yerine 0, gecikmiş 0 yerine 200 | Düzelsin |
| [borcu silinmiş kart] Taksit kartının borcunu, sonra o karttan düşen iadeyi de sildiniz | Borç 0; kapalı kartta Kalan 400 | Düzelsin |
| [kalsın] KDV dahil bir faturayı üç ayrı iadeyle geri aldınız | İadelerin KDV'si toplamda 1 kuruş fazla; her belge kendi içinde doğru | Kalsın |
| [kalsın] Geçen yıl kartla aldığınız parayı devirden sonra iade ettiniz; banka komisyonu da geri verdi | Komisyonu program yazmıyor, banka hareketi olarak siz yazıyorsunuz | Kalsın |
| [kalsın] Taksitli satışın iadesini Ocak'ta iptal ettiniz, bir taksitin gününü de değiştirdiniz; sonra Devri Yenile'yi iki kez çalıştırdınız | Borç 600, kart 400. İlkinde program söylüyor, ikincisinde söylemiyor | Kalsın; eksik 200'e ek kart açılıyor |

- A (ÖNERİ): İlk üçü düzelsin, son üçü böyle kalsın.
- B: Altısı da düzelsin.
- C: Hiçbirine dokunulmasın.

**KULLANICININ YANITI: A**

### S-258-66 · Bizim getirdiğimiz bir taksit kartı yanlışı (önce bu)
UÇ DURUM sayılır (iki borcu, iki kartı olan ve kartı taksitlere tam bölünmemiş müşteri); ama 2.5.7'de yoktu, biz getirdik. Müşterilerde yok, 2.5.8'in hazırlık kopyasında.

| Ne oldu | 2.5.8 hazırlığı | Doğrusu (2.5.7'deki gibi) |
|---|---|---|
| Müşterinin 600 ve 600 iki borcu var; ikisine taksitlere bölmeden birer kart açtınız, 700 aldınız | Borcu 500, kartlarda 500 + 500 kalıyor | Kartlarda toplam 500 |
| 380'lik faturaya bölünmemiş kart, 30'luk borca iki taksitli kart; 30 aldınız, 230 Alacak Yaz | 30 Kasım'da Gecikmiş 120 | 150 |

Kart işinin bu bölümüne iki kez düzeltme yazıldı; kural gereği üçüncüden önce sorulur (döngü freni).
- A (ÖNERİ): Hazır düzeltme girsin: kartın hangi borcun olduğu belli değilse hesap 2.5.7'deki gibi yapılsın.
- B: Kart işinin bu bölümü bütünüyle çıkarılsın, 2.5.7'deki yanlışlar kalsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-65 · Böyle kalmasını önerdiklerim
Hepsi UÇ DURUM; hepsi 2.5.7'de de var; müşterinin borcu hepsinde doğru.

| No | Ne olunca | Ne yanlış | Bulgu |
|---|---|---|---|
| 1 | İki borç ve iki kart; ilk borç silinir, sonra 280'lik mal iadesi (beş işlem bu sırayla) | Borç 40, kartta kalan 180 | 20 |
| 2 | Geçen yıl kilitliyken 300 iade, 400 yeni borç, karttan 900 "Fazlasını Avans Yaz", 300 taksit iadesi | Gecikmiş 400, doğrusu 100 | 27 |
| 3 | 500'ü ödenmiş 900'lük karta 400'lük iki iade yazıp ikisini de ilk yazılandan başlayarak iptal etmek | Taksitler 300 / 300 / 300 yerine 300 / 600 | 28 |
| 4 | Aynı tutarda (600) üç borç, sonra üç kart; ortadaki borcu silmek | Ortadakinin değil üçüncünün kartı kapanıyor; tutarlar doğru | 30 |
| 5 | Geçen yıl ödenmiş kartın iadesini yeni yılda karttan geri verdikten sonra | Karttan 300 daha tahsilata izin veriyor (kalan 0 yazıyor) | 26 |
| 6 | 5.000 cari, 5.000 ürün, üç telefon, yavaş internet: bilgisayar kapanırken özet 10 saniyeye sığmıyor | Son kayıtlar telefonda ertesi gün görünür; telefon "Son güncelleme" saatini yazar | 35 |

- A (ÖNERİ): Uç durum, böyle kalsın.
- B: Sayısı yanlış olan ilk üçü düzelsin.
- C: Hepsi düzelsin. Kart hesabına yeniden dokunulur, sürüm uzar.

**KULLANICININ YANITI: A**

### S-258-69 · Borç silinip indirim yapılır, sonra borç geri yüklenirse indirim yalnız son taksitlerde kalıyor
Uç durum. İki borç 300 + 300, tek kart dört taksit 150. Borçlardan biri yanlışlıkla silindi, o sırada 40 eşit indirim yapıldı, sonra borç Silinenler'den geri yüklendi. Kalan 560, doğru.
10 Ocak'ta Gecikmiş 300; borç hiç silinmeseydi 280.

- A (ÖNERİ): Uç durum, böyle kalsın (isteyen Otomatik Dağıt ile düzeltir).
- B: Borç geri yüklenince indirim bütün taksitlere yeniden bölünsün.

**KULLANICININ YANITI: A**

### S-258-70 · Alacaklı kalmış müşterinin kartında Tutar ne yazsın
Uç durum. Birinci iş ödenmiş. İkinci iş 500; 300'ü ödenmiş, sonra 400'lük mal geri geldi: müşteri 200 alacaklı. Kartta Kalan 0, doğru. Tutar kutusunda bugün 200 yazıyor.

- A (ÖNERİ): Uç durum, böyle kalsın.
- B: 100 yazsın (iş 500 − iade 400).
- C: 300 yazsın (alınan para).

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- ET-59: kural, faturayı içine alan Mevcut Borç kartında da uygulanır; alışın kapattığı pay faturadan düşmez (Mahsup Et'in işi), devredilmiş dosyada Faturalar sayacı da böyle.
- İndirimden sonra ödeme silinirse indirim ilk taksitlerde kalır. Kapatılmış kart durup yerine yeni kart açılmışsa silinen eski kart dönmez. "2.5.7'den önce" ayrımı ilk silme izinden okunur.
- S-258-69 ve 70 = A: uç durum, böyle kalır; bulgu değildir. S-258-65'in altı satırı da böyle kalır.
- Mahsup Et'in hangi taksitten düştüğü (S-258-9) SONRAKİ pakettedir; bu pakette 2.5.7'deki gibi olması bulgu değildir.
