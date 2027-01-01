# BAĞIMSIZ KONTROL — kart: Taksitli müşteri, ikinci düzeltme: kartın kalanı, iade, pazarlık indirimi, Mahsup Et

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h ab85f0a1d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 4c5605ef2 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 9c7342edb -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 73f025ee7 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 diff b8af4acbc 44427feb4 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h f0dc94f72 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h e2bbf7097 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 5a41edb2b -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 7'nin tamamı · 9 (Mahsup Et) · 62, 64, 66 ve 68'in bu farkta bulunan satırları · 59'un tutarı düzeltilen ödeme satırı

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Alınan'ların toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = devirsiz · indirim: yaz, sil, geri yükle, düzelt; bölünmüş / kısmen bölünmüş kart; indirim + iade, iade + indirim; faturayı düzelt, iptal et, sil; kartı sil, başka cariye bağla · Mahsup Et: ikizi Alacak Yaz ve tahsilat; geri alma; iki mahsup; kısmî kart; iadeli, indirimli, avanslı kart; devirden sonra · tek borcu iki karta bölen müşteri; karttan fazla para (Fazlasını Avans Yaz)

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

### S-258-9 · Mahsup Et hangi taksitten düşsün?
Müşteriye 900 TL'lik mal sattınız, borcunu sonradan üç taksite böldünüz: Aralık, Ocak, Şubat. Ondan 300 TL'lik mal aldınız ve Mahsup Et'e bastınız. Program 300'ü Şubat taksitinden düşüyor; 5 Ocak'ta 600 gecikmiş görünüyor. Düğmeye basmasaydınız Aralık'tan düşerdi ve 300 gecikmiş görünürdü. Toplam borç ikisinde de 600.

- A (ÖNERİ): İlk taksitten düşsün; tahsilat ve Alacak Yaz gibi. Mahsup edilmiş eski kartlarda da gecikmiş tutar buna göre değişir, borç değişmez.
- B: Böyle kalsın; düğmenin altında "son taksitten düşer" yazsın.
- C: Uç durum, hiçbir şey değişmesin.

**KULLANICININ YANITI: A**

### S-258-10 · Kartın içinden alınan para
Müşterinin 600 TL'lik iki taksit kartı var; ikisinin de yalnız 300 TL'si taksitlere bölünmüş. İkinci kartın içinden 500 TL aldınız, borç 700 kaldı. Bugün kartlarda toplam 500 borç görünüyor: 200 TL iki kartta birden sayılıyor.

- A (ÖNERİ): Para alındığı kartta kalsın: ikinci kartta 100, birinci kartta 600 kalır; 20 Ocak'ta gecikmiş 300 görünür (bugün 100). Kartın tamamı taksitliyken program zaten böyle yapıyor.
- B: Toplam doğru olsun ama para sırayla dağılsın: ikinci kartta 300, birinci kartta 400; gecikmiş 100 kalır.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-12 · Silinen taksit kartı geri gelmiyor
Müşterinin 900 TL borcunu 3 taksite böldünüz, 300 TL'yi carisinden tahsil ettiniz. Kartı yanlışlıkla sildiniz. Silinenler'den geri gelmiyor: program "borç azaldı" diyor, oysa azalmadı. A ve B bunu düzeltir; aralarındaki fark, kart silindikten sonra 200 TL daha alınmışsa ne olacağı.

- A (ÖNERİ): Kart yine geri gelsin, 200 TL taksitlerden düşsün (kalan 400). Hiç silinmemiş gibi.
- B: Silindikten sonra para alındıysa geri gelmesin; kalan borca yeni kart açılsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-59 · Sabah faturaya ödeme, öğleden sonra şüpheli alacak
UÇ DURUM. 27.11.2026'da aynı hâle "böyle kalsın" demiştiniz (SK-55 = C); S-258-11 ile fatura seçilmeyen hâli değişince ikisi ayrıldı.
S-258-11'de "önce ödediyse şüpheliden düşmesin" dediniz. O kural, ödemeyi yazarken fatura SEÇMEDİYSENİZ çalışıyor. Seçtiyseniz (500 borç, sabah 100 o faturaya, öğleden sonra kalan 400 şüpheliye) bugün yine 100 düşüyor: Şüpheli 300, Gecikmiş 100. Sabahki ödemenin bir kısmı daha eski bir şüpheli kaydı kapattıysa artan kısmında da aynısı oluyor.

- A (ÖNERİ): Aynı kurala uysun: Şüpheli 400, Gecikmiş 0.
- B: Şüpheliye alırken program "bugünkü 100 bu tutardan düşecek" diye yazsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-62 · İki işi olan müşteride iade, taksit kartını yanlış küçültüyor
UÇ DURUM DEĞİL: iki taksitli işi olan müşteride her iadede çıkabilir.
Üç örnekte de müşterinin borcu doğru; taksit kartındaki kalan ve bazı günlerin Gecikmiş Borç'u yanlış. 2.5.7'de de böyle.

| Ne oldu | Bugün | Doğrusu |
|---|---|---|
| Müşterinin 600'lük işi iki taksitte (21 Ekim 300, 22 Kasım 300), 100 ödedi. Sonra 500'lük ikinci iş, o da taksitli (5 Ekim 300, 7 Kasım 200). İkinci işten 400'lük mal geri geldi, borcu 600 | İlk kartta kalan 400, ikinci kartta 200; 26 Ekim'de gecikmiş 100 | 500 ve 100; gecikmiş 200 |
| 300'lük eski faturası vardı, 200 ödedi. Sonra 600'lük iş yaptınız (vadesi 1 Haziran), yalnız 300'ünü 1 Aralık'a taksitlediniz. Eski faturanın malı geri geldi (ya da eski borcu sildiniz), borcu 400 | İlgisi olmayan kartın taksiti 300'den 100'e iniyor; 15 Temmuz'da gecikmiş 300 | Taksit 300 kalır; gecikmiş 100 |
| İki işi de taksitli. İkinci işin kartının içinden 300 aldınız, sonra o işin malının tamamı geri geldi | Aynı 300 iki kartta da "Alınan" görünüyor | Bir kez, borcu süren kartta görünür |

- A (ÖNERİ): Düzelsin: iade yalnız kendi işinin kartını küçültsün, ödenen para önce vadesi gelenden düşsün.
- B: Sayı böyle kalsın; iade ederken program "müşterinin öbür taksit kartı da değişecek" desin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-64 · Karttan alınan para, bölünmemiş kısım
UÇ DURUM: yalnız bir kısmı taksitlere bölünmüş kartta. 2.5.7'de de böyle.
Müşterinin 600'lük faturasının vadesi 5 Kasım. 300'ünü Aralık, Ocak, Şubat'a taksitlediniz, 300'ü bölünmedi. 10 Kasım'da kartından 200 aldınız. Program 200'ü daha vadesi gelmemiş taksitlere yazıyor: Gecikmiş 300 kalıyor. Aynı 200'ü cariden alsaydınız Gecikmiş 100 olurdu. Faturadan 200'lük mal iadesinde de 300 kalıyor.
- A (ÖNERİ): Önce vadesi gelen kısma yazılsın (cariden alınan parada zaten böyle). S-258-62 ile aynı yerde, birlikte yapılır.
- B: Para taksitlere yazılsın (bugünkü gibi); kartta "bölünmemiş 300 gecikmiş" notu çıksın.
- C: Uç durum, böyle kalsın.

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

### S-258-68 · Yanlış yazılan mal iadesi silinince Gecikmiş Borç fazla kalıyor
Uç durum değil. Mehmet Bey'in 710 borcu üç takside bölünmüş: 3 Kasım 230, 1 Aralık 230, 7 Ocak 250.
9 Eylül'de yanlışlıkla 160'lık mal iadesi yazdınız, 11 Eylül'de doğrusunu (180) yazdınız, sonra yanlışı sildiniz ve 60 aldınız. Borcu 470, doğru.

| 10 Aralık'ta | Bugün | Yanlış iade hiç yazılmasaydı |
|---|---|---|
| Gecikmiş Borç | 280 | 220 |

- A (ÖNERİ): Bir iade silinince sonraki iadeler taksitlere yeniden paylaştırılsın; Gecikmiş 220 olsun.
- B: Uç nokta, böyle kalsın.
- C: Böyle kalsın, ama silerken program "taksitlere yeniden paylaştırılmaz, Otomatik Dağıt ile düzeltin" diye uyarsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- İndirimi duran kart silinemez; taksitli faturası iptal edilemez, silinemez ya da indirimin altına düzeltilemez; kart başka cariye bağlanamaz. Önce "Taksit indirimi" satırı silinir (Değersiz Alacak'taki onaylı kuralla aynı). Mal iadesinde ret yoktur.
- Fatura düzenlenince indirim yeni taksitlere kendi türüyle (eşit / son taksitten) yeniden bölünür. Kartın bölünmemiş kısmına düşen indirim de İndirim'dir; karttan alınabilecek en çok tutar indirimli kalandır.
- İade ya da borç silme yalnız KENDİ işinin açık borcundan düşer; o işte karşılığı kalmayan ödenmiş para müşterinin öbür açık borçlarına geçer. Bölünmemiş kısım, borcun kendi vadesinde duran bir taksit gibidir.
- Mahsup Et'te seçilen satışın kartında tutar ilk açık taksitten başlayarak düşer; borç ve kartın Kalan'ı değişmez. Mahsuptan önce yazılmış kapanışlar yerinde kalır.
- Kısmen bölünmüş kartta Mahsup Et'in bölünmemiş kısma düşen payı da kartın Kalan'ından düşer, "Alış" diye yazar (S-255-9 = A: alışla kapanan pay kartın Kalan'ından düşer). Yalnız gösterimdir; kapama sırası ve gecikmiş değişmez.
- "Taksit indirimi" satırı başka faturaya mahsup edilemez; kartları görmeyen kişiye Mahsup Et penceresi kart adını yazmaz.
- Tutarı ya da günü düzeltilen ödemede, düzeltme aynı gün kuralını bozmaz; faturaya ya da karta bağlı ödemede de.
- SORULDU, bulgu değildir: 75, 76, 77, 78, 79 · 81 (eski faturası açık müşterinin yeni kartı) · 85'in 6. satırı · 86'nın dört satırı · taksitleri yazılmamış ya da faturasına Mahsup Et yapılmış işin faturası iptal edilince öbür işin kartının küçülmesi / kapanması · Mahsup Et'li karta iade yazılınca mahsubun "Tahsil Edilen" görünmesi · faturanın yalnız bir kısmı karttayken ya da faturanın iki kartı varken Mahsup Et'in hangi kısımdan düştüğü.
