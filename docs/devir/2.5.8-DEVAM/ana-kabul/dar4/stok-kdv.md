# BAĞIMSIZ KONTROL — stok-kdv: Alış Fiyatı, KDV mahsubu, aynı gün kuralı, faturanın vadesi: ikinci düzeltme

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 4ed5b6f5c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h e095d72c6 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 1019896683 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 9cf1306bf -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 48d42f514 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 67'nin 6. satırı (devreden KDV) · 14'ün ET-59 satırı

## BAKILACAK YERLER (yön verir, sınırlamaz)
- kart fiyatı: geç girilen eski günlü alış, aynı gün iki alış, düzelt / sil / iptal / geri yükle, yetkisiz kullanıcı, alış iadesi, dövizli · KDV mahsubu: yapılmamış, eskimiş, yenilenmiş; sonraki ay tam / kısmen kullanmış; alışı satışından çok ay; iki yıl arka arkaya devir, Devri Yenile · aynı gün: önce ödeme sonra şüpheli, ödeme faturaya / karta bağlı, kısmen tutulan ödeme, düzelt / sil / geri yükle · fatura vadesi: Alacak Yaz, avans, iade ve mahsupla kapanan fatura; listede, kutuda, raporda, telefonda aynı söz

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-25 · Eski alış faturası düzeltilince kart fiyatı
Aynı halıyı 5 ve 8 Aralık'ta 100 TL'den aldınız. Sonra 5 Aralık faturasını düzeltip 130 yaptınız. Ürün kartında Alış Fiyatı 130 oluyor, oysa en son 100'den aldınız.

- A (ÖNERİ): 100 kalsın: en son alış fiyatı. Fiyatlar farklıyken program zaten böyle yapıyor.
- B: Program sorsun: "Kartın alış fiyatı da değişsin mi?"
- C: Böyle kalsın: 130, en son düzelttiğiniz fiyat.

**KULLANICININ YANITI: A**

### S-258-26 · Aralık'ta silinip Ocak'ta geri yüklenen stok girişi
20 halıyı 100 TL'den, 1 halıyı 150 TL'den aldınız. 150'lik girişi Aralık'ta yanlışlıkla sildiniz, Ocak'ta geri aldınız, yılı devrettiniz. Yeni yıl 21 × 100 = 2.100 TL ile açılıyor; hiç silmeseydiniz 21 × 150 = 3.150 olurdu. İki kararınız burada ayrı yön gösteriyor: "devir 31 Aralık'taki fiyatı alır" 2.100 der, "geri alınan işlem hiç yapılmamış gibi olur" 3.150 der.

- A (ÖNERİ): Hiç silinmemiş gibi: 3.150. Yalnız böyle geri alınan üründe değişir; kilitli yıl değişmez.
- B: 31 Aralık'ta kartta yazan fiyat: 2.100 (bugünkü).
- C: Uç durum, böyle kalsın. Düzeltmek için karta önce başka bir fiyat, sonra 150 yazmanız gerekiyor.

**KULLANICININ YANITI: A**

### S-258-59 · Sabah faturaya ödeme, öğleden sonra şüpheli alacak
UÇ DURUM. 27.11.2026'da aynı hâle "böyle kalsın" demiştiniz (SK-55 = C); S-258-11 ile fatura seçilmeyen hâli değişince ikisi ayrıldı.
S-258-11'de "önce ödediyse şüpheliden düşmesin" dediniz. O kural, ödemeyi yazarken fatura SEÇMEDİYSENİZ çalışıyor. Seçtiyseniz (500 borç, sabah 100 o faturaya, öğleden sonra kalan 400 şüpheliye) bugün yine 100 düşüyor: Şüpheli 300, Gecikmiş 100. Sabahki ödemenin bir kısmı daha eski bir şüpheli kaydı kapattıysa artan kısmında da aynısı oluyor.

- A (ÖNERİ): Aynı kurala uysun: Şüpheli 400, Gecikmiş 0.
- B: Şüpheliye alırken program "bugünkü 100 bu tutardan düşecek" diye yazsın.
- C: Uç durum, böyle kalsın.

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- "En son alış" belgenin gününden okunur. Fiyatlar farklıysa her alış üstüne yazar (2.5.6'dan beri). Kartı düzeltme yetkisi olmayan geri yüklemede fiyat kendiliğinden değişmez, öneri yazılır.
- Eskiyen KDV mahsubunun farkını sonraki bir ayın mahsubu kısmen ya da tamamen kullandıysa yeni yıla yanlış sayı geçmez; geçecekse devir durur ve nedenini yazar.
- S-258-59: kısmen tutulan ödemede aşan yalnız 50 iken 250'nin tamamı şüpheliden düşer (Şüpheli 250, Gecikmiş 200); "Normal Cari Hesaba İşle" kutusu kullanıcınındır.
- Faturanın vadesi, kalanı alacakla kapanmışsa "Vadesi Geçmiş" yazmaz (S-258-14 = A).
- SORULDU, bulgu değildir: 78 (çekli Değersiz sınırı) · 86'nın 3. ve 4. satırı.
