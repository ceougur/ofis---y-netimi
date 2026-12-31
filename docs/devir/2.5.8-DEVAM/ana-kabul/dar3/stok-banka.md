# BAĞIMSIZ KONTROL — stok-banka: Alış Fiyatı, Aralık'ta silinip Ocak'ta dönen giriş, planlı işlem, toplu fatura işlemi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff 38c6996d0 b9c9cc9d8 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 0f60aca89 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 4be1e7ec2 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 2f0c4705c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 178b8f4ea -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h d6ac9778b -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 77ef1c887 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 6dbd8391f -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 42 ve 14'ün stok, banka ve toplu fatura satırları · 57'nin "500 fatura" satırı. Farkta olmayan satır başka pakettedir

## BAKILACAK YERLER (yön verir, sınırlamaz)
- kart fiyatı: iki alış aynı fiyattan, eskisi düzeltilir / silinir / iptal edilir / geri yüklenir; alış iadesi; elle yazılmış fiyat; aynı gün iki alış; geçmiş günle alış; KDV dahil; dövizli · maliyet: Aralık'ta silinip Ocak'ta geri yüklenen giriş, 2.5.7 ile devredilmiş dosya, Devri Yenile, ikinci devir; stok raporu, kârlılık ve defter aynı sayıyı mı veriyor · kilitli dönem ve arşiv yılı · planlı işlem: gelen / giden, dövizli, birden çok hesap, bugün, geçmiş gün; hesap silinmiş · toplu işlem: 199, 200, 201, 500, 501 belge; yarıda kesilme, iki kişi aynı anda, süzgeç ve arama değişmesi; aynı belge iki kez işlenmemeli; ekranda yazan sayı = gerçekte işlenen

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

### S-258-42 · Notlardan çıkan yedi küçük düzeltme
Bunları önceki sürümün notlarından listeye almıştım; başlamadan görün istedim. Hepsini denedim, düzeltmesi belli.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [2-p3.184] Yanlış girilen 200 TL borcu sildiniz; o müşteriye kartı açtığınız gün 200 indirim de yazmıştınız | Borç 800, taksit kartı 1.000 | Kart da 800 |
| [1-k1.92] 200'den çok fatura seçip toplu sildiniz (205) | 200'ü silinir, kalan 5'i söylemez | 205'i de silinir |
| [6-p5.5] Bankadan ileri tarihli 100 TL masraf planladınız (BSMV hariç) | Vade Takip 100 gösterir, bankadan 105 çıkar | 105 gösterir |
| [3-p2.8] Bu yılın alışını iptal ettiniz, sonra Devri Yenile'de geçen yılın alışını da iptal ettiniz | Ürünün Alış Fiyatı 180 kalır | 100 (duran son alış) |
| [4-p1.7] Geçen yıl müşteriye 100 TL geri vermiştiniz; devirden sonra ondan 50 TL'lik mal geri geldi | Eski fatura 400, yeni fatura 550 | Devredilmemiş dosyadaki gibi 350 ve 600 (toplam aynı) |
| [4-p1.11] İkinci yıl devrinden sonra Alacak Yaşlandırma | En eski gün 407 yazar | 381 |
| [T1-23] Ülkesi boş müşterinin kartını açıp hiçbir şey değiştirmeden kaydettiniz | Ülke Türkiye oluyor | Boş kalır; yeni caride Türkiye hazır gelir |

- A (ÖNERİ): Yedisi de düzelsin.
- B: Yalnız ilk dördü düzelsin.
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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Onaylanan Alış Fiyatı duran belgelerin fiyatıdır: dayandığı alış iptal edilirse kart ondan önceki fiyata döner, Dönem Kilidi onu 31 Aralık'a taşımaz (2.000). Aynı fiyat karttan elle yazılırsa eskisi gibi taşınır (3.000).
- Fiyat önerisine, kartı düzeltme yetkisi olmayanın girişi hiç girmez. Pencerede onaylanan Alış Fiyatı yüzünden Devri Yenile'de Bitir durmaz.
- Faturasız silinen ürünün stoku 0 olur, defterde tutarı durur; bilinçlidir, bulgu değildir.
