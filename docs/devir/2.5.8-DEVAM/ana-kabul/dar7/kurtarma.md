# BAĞIMSIZ KONTROL — kurtarma: Silineni Kurtarma: fatura, taksit, mahsup, banka hesabı, POS ve personel kartı geri döner

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac diff 5a85ac082^1 5a85ac082 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 31 … 34 (12 dayandıkları onaylı kuraldır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü: sil + geri yükle ikizi hiç silinmemişle aynı (bakiye, Gecikmiş, kart, kasa, banka, stok adedi ve maliyeti, Alış Fiyatı, KDV, mizan, Değişiklik Geçmişi) · sıra: arada tahsilat, iade, Düzenle, aynı numara, cari silme, ürün silme, kilit, devir, Devri Yenile, yedekten dönüş · iki kez geri yükleme, iki kişi aynı anda, yetkisiz kullanıcı, öbür şirket · 200'den çok satırlı toplu silme · taslak, iptal edilmiş, e-Belge'li, iadeli, çekli, taksitli, dövizli belge · red iletileri: ne oldu, neden, ne yapmalı

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-31 · Silinen kaydedilmiş fatura nasıl dönsün?
Ali'ye 1 Ekim'de 12.000 TL'lik satış yaptınız: 10 masa, 2.000 peşin, kalanı 5 taksit. Faturayı yanlışlıkla silip geri yüklediniz. Bugün "İptal Edildi" olarak döner: borç, kasa, stok ve taksitler geri gelmez.

- A (ÖNERİ): Kendi numarası ve tarihiyle, bütün etkileriyle dönsün. Engel varsa (dönem kilitli, numara başka faturada, o ayın KDV'si mahsup edilmiş) program nedenini yazsın.
- B: Taslak olarak dönsün; bakıp Kaydet deyin, yeni numara alsın.
- C: Böyle kalsın. (Hangisi olursa olsun, bu sürümden önce silinmiş faturalar bugünkü gibi döner.)

**KULLANICININ YANITI: A**

### S-258-32 · Birlikte silinenlerden biri dönemezse?
Yıldız Toptan'ın 4.000, 2.500 ve 1.500 TL'lik üç alış faturasını birlikte sildiniz, 2.500'lüğü yeniden girdiniz. Şimdi Hepsini Geri Yükle'ye bastınız.

- A (ÖNERİ): Dönebilenler dönsün (4.000 ve 1.500); dönemeyenin yanında nedeni yazsın.
- B: Biri dönemiyorsa hiçbiri dönmesin.
- C: Toplu düğme olmasın, bugünkü gibi tek tek yüklensin.

**KULLANICININ YANITI: A**

### S-258-33 · Müşterisi de silinmiş satış
Ali'ye 1.000 TL'lik mal sattınız; sonra satışı da Ali'nin kartını da sildiniz. Satışı geri yükleyince mal stoktan düşüyor ama borç yazılmıyor. Ali'yi sonra geri yükleseniz de borcu 0 kalıyor.

- A (ÖNERİ): Program "Önce cariyi geri yükleyin" desin. Tahsilat, çek ve faturada bugün zaten böyle.
- B: Cari de kendiliğinden geri gelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-34 · Silinen personel kartı
Aynı adlı iki çalışandan yanlış olanın kartını sildiniz. Bugün personel kartı kalıcı siliniyor; bütün bilgiler yeniden yazılıyor.

- A (ÖNERİ): 30 gün Silinenler'de dursun, sonra gerçekten silinsin; yalnız personel yetkisi olan görsün.
- B: Süresiz dursun, yalnız yetkili görsün.
- C: Böyle kalsın, kalıcı silinsin.

**KULLANICININ YANITI: A**

### S-258-12 · Silinen taksit kartı geri gelmiyor
Müşterinin 900 TL borcunu 3 taksite böldünüz, 300 TL'yi carisinden tahsil ettiniz. Kartı yanlışlıkla sildiniz. Silinenler'den geri gelmiyor: program "borç azaldı" diyor, oysa azalmadı. A ve B bunu düzeltir; aralarındaki fark, kart silindikten sonra 200 TL daha alınmışsa ne olacağı.

- A (ÖNERİ): Kart yine geri gelsin, 200 TL taksitlerden düşsün (kalan 400). Hiç silinmemiş gibi.
- B: Silindikten sonra para alındıysa geri gelmesin; kalan borca yeni kart açılsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Silinen fatura bütün etkileriyle (stok, cari, kasa, mahsup, taksit kartı, tekrar) döner; birlikte silinenler Silinenler'de tek satırdır ve tek tuşla döner. Dönüşte yapılamayan parça, kullanıcıya adıyla yazılır.
- Kilitli döneme ya da devredilmiş yıla dönüş durur ve nedeni Türkçe yazılır.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · arada mahsubun yerini başka tahsilat aldıysa ya da kart yeniden kurulduysa mahsup / taksit dönmez · silinmişken devri yenilenen Ocak iadesi dönmez · silinen personel kartı eski yedeklerde durur · açılış kaydı bulunmayan banka hesabı açılışsız döner · carisiyle silinen stok hareketinin satırı yeni kimlikle döner · silinmişken aynı iş için yeni tekrar kurulduysa iki tekrar çalışır.
