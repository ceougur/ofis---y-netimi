# BAĞIMSIZ KONTROL — kapora: Kaporalı taksitli fatura (ikinci ve son düzeltme) ve Mahsup Et edilen kartın Tahsil Edilen'i

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu düzeltmeden hemen önceki hâl; 2.5.7'de kapora kutusu yoktur, kaporalı fatura bu ağaçla karşılaştırılır)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 698365434 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h a43dd81ef -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- "Önce Avansı Düş" ile taksitlenen faturanın iadesi, iadenin iptali / silinmesi / düzeltilmesi, dönem kilidi, Otomatik Dağıt, biten kartın durumu, formdaki avans cümlesi · Mahsup Et edilen kartta "Tahsil Edilen"

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Alınan'ların toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = devirsiz · kaporalı fatura: kısmi / tam iade, iki iade, birincisi ya da ikincisi iptal, iade düzelt, iade sil + geri yükle, nakit geri ödemeli iade; kapora kadar, kaporadan büyük, taksitlerin tamamından büyük iade; iade + taksit tahsilatı, taksit tahsilatı + iade; fatura tutarını artır / azalt, iadeli faturayı düzelt; peşin + kapora + taksit; çekli kapora · kapora satırının silinmesi, azaltılması, geri yüklenmesi · dönem kilidi: konması, kaldırılması, yeniden konması; kilit altında iade ve iptali; yıl sonu devri, Devri Yenile · Otomatik Dağıt, + Taksit, taksit silme, Toplam'ı düzeltme, Kartı Kapat / Yeniden Aç · kaporalı karta indirim, Mahsup Et, Alacak Yaz · kutunun işaretsiz olduğu ve hiç siparişi olmayan taksitli faturada hiçbir sayı değişmemiş mi (önceki ağaçla karşılaştırın) · Mahsup Et: iki iş, tahsilat önce / sonra, mahsup tam / kısmi, mahsubun kaldırılması, iade, indirim; 2.5.7'deki sayıyla karşılaştırma

## KULLANICIYA GÖSTERİLMİŞ KURALLAR (AYNEN)

| No | Kural | Dayanak |
|---|---|---|
| 3 | Kalan SAKLANMAZ: sipariş miktarı − yaşayan faturalardaki miktar (bu dosya + devredilmiş yılların arşivi; geçen yılın faturasına iadede bugün kullanılan yol). Fatura iptal edilir, silinir ya da geri yüklenirse kalan kendiliğinden doğru olur. Arşiv açılamazsa kalan "hesaplanamıyor" yazar ve dönüşüm durur; sessizce "hepsi kaldı" denmez (ders 4) | rapor madde 6; harita-baglar §0, T1 |
| 9 | Kapora siparişe değil cariye yazılır: "+ Tahsilat" bugünkü pencereyi açıklaması dolu açar. Fatura formu "Bu carinin 5.000,00 TL avansı var; fatura kaydedilince kendiliğinden düşer, Peşin'e yeniden yazmayın" der. Sipariş iptalinde para müşterinin alacağı olarak durur | araştırma (GİB özelgesi 16.05.2013 / 4: avans için fatura gerekmez, asıl fatura toplam bedelle) |
| 10 | Kaporalı taksitli satışta kapora önce düşer, KALANI taksitlenir ("Önce Avansı Düş" kutusu; siparişten gelen faturada işaretli, siparişsizde işaretsiz: bölüm 8b): 30.000'lik mutfak, 5.000 kapora, 5 taksit → 5 × 5.000. Düşen tutar, avansın o faturaya gerçekten yazılacak kısmıdır: eski borcu 3.000 olan müşteride (kural 11) 5.000'in 3.000'i eski borca gider, faturaya 2.000 düşer, 28.000 taksitlenir; pencere bunu yazar. Kart toplamı fatura toplamı kalır (30.000), taksitlere 25.000'i bölünür. Tutar, peşin, taksit planı ya da kutu değiştiyse yeniden bölünür; hiçbiri değişmediyse kart aynen kalır; taksitleri elle değiştirilmiş kartta bugünkü kural sürer (vadeler durur, fark son taksite: S-255-16 = A, S-255-20 = A). **Kapora sayılan para, fatura tarihine kadar (o gün dahil) alınmış paradır; faturadan sonra ödenenler taksitlere sayılır.** Bu yüzden 36.000'e çıkan faturada kapora 5.000 kalır, 5 × 6.200 olur, ilk aydan 1.200 kalır (S-258-55 = A; denendi, borç 26.000) | S-258-44 = A, S-258-51 = A, S-258-55 = A (tarih sınırı BM yorumu); ikinci cümle 44 ile 45'in birlikte sonucu, teklif-fatura kabulünde kullanıcıya örnekle gösterilir |
| 11 | Kapora bugünkü gibi en eski borçtan başlayarak kapatır; kullanıcı isterse tahsilatı sonradan o faturaya bağlar: yalnız TAKSİTSİZ faturada (denendi). Taksitlide program 409 verir; tahsilat silinip yeni kartın içinden yazılır (31.12.2026'da denendi: eski kart 5 × 1.000 geri geldi, yeni kartın ilk taksitinden 1.000 kaldı, borç 30.000 aynı). Taksiti süren müşterinin kaporası da aynı kurala uyar, günü gelmemiş taksitleri kapatır; program bunu kaporayı alırken ve faturayı keserken açıkça yazar (S-258-56 = A) | S-258-45 = A, S-258-56 = A |

1. **S-258-51 = A · Siparişsiz satışta kapora** (para kuralı). Fatura formunda **"Önce Avansı Düş"** kutusu: yalnız carinin bu faturaya düşecek avansı varsa ve taksit seçiliyse görünür. Siparişten gelen faturada işaretli, siparişsiz faturada işaretsiz gelir; kullanıcı ikisinde de değiştirebilir.
   - İşaretli: taksitlenecek tutar = fatura toplamı − peşin / çek − avansın bu faturaya gerçekten yazılacak kısmı (kural 10). 5.000 avans, 30.000'lik 5 taksit → 5 × 5.000.
   - İşaretsiz: bugünkü gibi. 5 × 6.000 yazılır, avans kaydedilince ilk taksitten düşer (ilk ay 1.000 kalır).
   Kutunun hep işaretli gelmemesinin nedeni: geçen yıldan 500 TL fazla ödemesi kalan müşterinin 12 × 1.000'lik yeni kaydı 12 × 958,33 olurdu (sözleşmesinde 1.000 yazar).

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-9 · Mahsup Et hangi taksitten düşsün?
Müşteriye 900 TL'lik mal sattınız, borcunu sonradan üç taksite böldünüz: Aralık, Ocak, Şubat. Ondan 300 TL'lik mal aldınız ve Mahsup Et'e bastınız. Program 300'ü Şubat taksitinden düşüyor; 5 Ocak'ta 600 gecikmiş görünüyor. Düğmeye basmasaydınız Aralık'tan düşerdi ve 300 gecikmiş görünürdü. Toplam borç ikisinde de 600.

- A (ÖNERİ): İlk taksitten düşsün; tahsilat ve Alacak Yaz gibi. Mahsup edilmiş eski kartlarda da gecikmiş tutar buna göre değişir, borç değişmez.
- B: Böyle kalsın; düğmenin altında "son taksitten düşer" yazsın.
- C: Uç durum, hiçbir şey değişmesin.

**KULLANICININ YANITI: A**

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kapora sayılan para, fatura tarihine kadar (o gün dahil) alınmış paradır. Kartın Toplam'ı faturanın toplamıdır; taksitlere yalnız kalanı bölünür; düşen kısım, vadesi aynı güne denk gelse de, ilk taksitten önce kapanır.
- İade geri alınınca (iptal, silme, düzeltme; dönem kilidi kalkıp yeniden konunca) kart hiç iade yazılmamış gibi olur: taksitlere bölünmemiş kapora payı da kendi yerine döner.
- Kaporalı kartın bütün taksitleri ödenince kart Tamamlandı olur.
- Kartta "Kartın ₺… kısmı avansla ödendi; taksitler kalan ₺… içindir." yazar. Otomatik Dağıt yalnız kalanı böler; kalan yoksa bölmez ve nedenini yazar.
- Siparişten açık hesap faturada yazan avans tutarı, kaydedilince gerçekten düşen tutardır (vadesi önce gelen eski borç öndedir).
- Mahsup Et edilen kartta "Tahsil Edilen" yalnız alınan paradır. Yalnız gösterimdir; kapama sırası, Kalan ve Gecikmiş Borç değişmez.
- BİLİNİYOR, kullanıcıya soruldu ya da soruluyor, bulgu değildir: yıl devrinden / kilitten sonra gelen iadenin hangi karttan düştüğü · yanlış ödeme silinince sonraki faturasız iadenin yeri · eski faturası açık müşterinin yeni taksit kartı · karttan kalanından fazla para · taksitleri yazılmamış işin iptali, Mahsup Et'le kapanmış faturanın iptali, aynı işe Mahsup Et + iade, borcu iki karta bölünmüş işin iadesi · faturanın yalnız bir kısmı taksitliyken Mahsup Et · taksit indiriminin uç hâlleri (bölünmemiş kart, indirimden önceki kaydın silinmesi, taksitsiz kaydedilip yeniden taksitlendirme, indirimin gününün / tutarının düzeltilmesi) · "Kalanın Tamamını Tahsil Et" düğmesinin kaporayı ikinci kez yazması · geçen yıl alınıp eski borca sayılan kaporada bilgi cümlesinin çıkmaması · devirden önce yazılmış iki iadeden birincisinin yeni yılda iptali.
