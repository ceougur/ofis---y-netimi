# DAR KONTROL — kart-a: Taksit kartı, parça A

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni` (379088ebc; ortak deneme ağacı: içinde sürümün başka paketleri de var, onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur, öyle yazın)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (2.5.7)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff cfee1ac7f 7d16fe330 -- server client bulut test package.json`
- FARK (aynı paket, sonraki adım): `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff cfb5ad0f0 d3ca17f29 -- server client bulut test package.json`
- BAKILACAK YERLER (yön verir, sınırlamaz): kartın Tutar / Alınan / Kalan / Durum dörtlüsü bütün ekranlarda aynı mı · iki kart yan yana, kısmen bölünmüş kart · karttan ve carinin kartından tahsilat karışık · kart küçülmesinden sonra silineni geri yükleme · cari borcu hiç değişmemeli · gecikmiş borç · düzelenin yanında BOZULAN müşteri (rastgele dizide bugün tutan sayı bozulmamalı, ders 64)

Tablolarda köşeli ayraçtaki iş numarasını ana oturum ekledi. "başka pakette" yazan satırın yapılmamış olması bulgu değildir.

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- 1: iki kartı da kısmen bölünmüş müşteride kartların Kalan toplamı bakiyeyi aşmaz (1.200 ödendi, bakiye 0 iken kartlarda 300 + 300 görünmez).
- 10: faturada taksit planı değişince elle verilen vade ve notun silineceğini pencere söyler (davranış değişmez).

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-14 · Günlük işte yanlış görünenler
Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar, stok değeri ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-59; başka pakette] Faturalı taksitte 1.200 TL indirim yaptınız, müşteri kalanını da ödedi | Borç 0; Fatura listesi yine "Vadesi Geçti, 1.200 açık" diyor | "Ödendi" der |
| [ET-60] 12.000 TL'lik faturanın son taksitlerini silip ya da küçültüp müşteriden 7.000 TL aldınız | Borç 5.000, kartta Kalan 4.000 | Kartta da 5.000 |
| [ET-57; başka pakette] Haziran'ı kilitlediniz. Hem alıp hem sattığınız firmayla Temmuz'da Mahsup Et yaptınız, 1.200 TL borç kaldı | Vade Takip'te ve zilde bu borç yok; Alacak Yaşlandırma "vadesi gelmemiş" diyor | Hepsinde 1.200, mahsup günüyle |
| [1-İ] İki taksit kartı olan müşteriden 800 TL'lik mal geri geldi, 400 borcu kaldı | Kartta Kalan 200, gecikmiş 100 | Kalan 400, gecikmiş 300 |
| [ET-14; başka pakette] Yanlışlıkla silinen borç geri yüklendi; arada mal iadesi vardı | Gecikmiş 160 | Gecikmiş 100 |
| [ET-28; başka pakette] Çekte Taksite Say'a Hayır deyip kaydettiniz | "Güncellendi" diyor, çek taksitte kalıyor | Çek taksitten çıkar |
| [ET-64; başka pakette] Tanesi 100 TL olan halıya yanlışlıkla 1.000 yazıp o alışı iptal ettiniz (2.5.7'den önce) | Ürün kartında fiyat hâlâ 1.000; 20 halı 20.000 TL görünüyor | Program böyle ürünleri bir kez listeler; onayladığınız 100'e döner, 20 halı 2.000 olur |
| [ET-10; başka pakette] Kasadan 70, bankadan 400 TL faturasız gider yazdınız | Gelir Tablosu'nda var, Gider Raporu'nda yok | İkisinde de var |
| [ET-44; başka pakette] 600 TL'lik kartın 150'sini Alacak Yaz ile kapattınız | Raporda Ödenen 100, Kalan 350; 150 hiç yok | 150 kendi sütununda |

- A (ÖNERİ): Dokuzu da düzelsin.
- B: Yalnız ilk yedisi düzelsin; iki rapor kalsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-10 · Kartın içinden alınan para
Müşterinin 600 TL'lik iki taksit kartı var; ikisinin de yalnız 300 TL'si taksitlere bölünmüş. İkinci kartın içinden 500 TL aldınız, borç 700 kaldı. Bugün kartlarda toplam 500 borç görünüyor: 200 TL iki kartta birden sayılıyor.

- A (ÖNERİ): Para alındığı kartta kalsın: ikinci kartta 100, birinci kartta 600 kalır; 20 Ocak'ta gecikmiş 300 görünür (bugün 100). Kartın tamamı taksitliyken program zaten böyle yapıyor.
- B: Toplam doğru olsun ama para sırayla dağılsın: ikinci kartta 300, birinci kartta 400; gecikmiş 100 kalır.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-42 · Notlardan çıkan yedi küçük düzeltme
Bunları önceki sürümün notlarından listeye almıştım; başlamadan görün istedim. Hepsini denedim, düzeltmesi belli.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [2-p3.184] Yanlış girilen 200 TL borcu sildiniz; o müşteriye kartı açtığınız gün 200 indirim de yazmıştınız | Borç 800, taksit kartı 1.000 | Kart da 800 |
| [1-k1.92; başka pakette] 200'den çok fatura seçip toplu sildiniz (205) | 200'ü silinir, kalan 5'i söylemez | 205'i de silinir |
| [6-p5.5; başka pakette] Bankadan ileri tarihli 100 TL masraf planladınız (BSMV hariç) | Vade Takip 100 gösterir, bankadan 105 çıkar | 105 gösterir |
| [3-p2.8; başka pakette] Bu yılın alışını iptal ettiniz, sonra Devri Yenile'de geçen yılın alışını da iptal ettiniz | Ürünün Alış Fiyatı 180 kalır | 100 (duran son alış) |
| [4-p1.7; başka pakette] Geçen yıl müşteriye 100 TL geri vermiştiniz; devirden sonra ondan 50 TL'lik mal geri geldi | Eski fatura 400, yeni fatura 550 | Devredilmemiş dosyadaki gibi 350 ve 600 (toplam aynı) |
| [4-p1.11; başka pakette] İkinci yıl devrinden sonra Alacak Yaşlandırma | En eski gün 407 yazar | 381 |
| [T1-23; başka pakette] Ülkesi boş müşterinin kartını açıp hiçbir şey değiştirmeden kaydettiniz | Ülke Türkiye oluyor | Boş kalır; yeni caride Türkiye hazır gelir |

- A (ÖNERİ): Yedisi de düzelsin.
- B: Yalnız ilk dördü düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- Kısmen bölünmüş kart = kartın bir kısmı taksitlere bölünmüş, kalanı "taksitsiz kısım". Bu paketten sonra kartın taksitsiz kısmının durduğu borç o kartındır: başka kartın iadesi ya da tahsilatı onu kapatmaz; sonra açılan kart önce kalandan alır.
- S-258-10 = A: Mevcut Borç kartının içinden alınan para önce o kartın taksitlerini, sonra o kartın taksitsiz kısmını kapatır; artanı sıradaki borca gider.
- 1-İ: stoktan iade bir kartı küçültünce açık taksit kalmadıysa artan, kartın taksitsiz kısmından düşer (karar (4): ödenmiş kısma dokunulmaz).
- Bazı müşterilerde Gecikmiş Borç ARTAR; önceden eksik gösteriliyordu. Ölçü: aynı dizi, kartın tamamı taksitli olsaydı çıkacak sayı.
- Tek borcu iki karta kısmen bölen müşteride hangi kartın önce düşeceğine kural yoktur (toplam doğru): BİLİNEN SINIR.
- Kısmen bölünmüş kartı olan müşteride, kartla ilgisi olmayan eski bir borcun silinmesi ya da malının iadesi kartı da küçültüyor (taksit 300 → 100; Gecikmiş 300 yerine 100 olmalıydı; bazen kartın Kalan'ı borçtan farklı). 2.5.7'de de böyle. SORULACAK, bulgu değildir.
- Aynı sorunun öbür iki yüzü, 2.5.7'de de böyle, SORULACAK, bulgu değildir: (a) iki işin kartı da TAMAMEN taksitli; müşteri ikinci işten ÖNCE 100 ödedi, sonra ikinci işin malının bir kısmı geri geldi → borç doğru, eski kartın Kalan'ı eksik, yenininki fazla; (b) işin kartından 300 alındı, sonra o malın tamamı geri geldi → borç doğru, 300 iki kartta da Alınan görünüyor.
- Borç silinince o borcun kartı, önce açılmış başka kartın taksitsiz kısmına ayrılmış borcu kendine saymaz: yerine geçecek kendi borcu yoksa kapanır, öbür kartların taksitlerine dokunulmaz.
- Borcu silindiği için kapanmış kart, o borcun stoktan iadesi sonradan silinince bir miktarla geri büyüyor (kapalı kartta 200 görünür, Gecikmiş erken artar): sonraki pakette (S-258-37, "borcu silinmiş kart"); bulgu değildir.
- İş 10'da davranış değişmez; onay penceresine bir cümle eklendi. Cümlede "vade, tutar ve açıklamalar" yazar: yalnız tutarı elle değiştirilmiş taksit de yeniden bölünür. Yalnız tutar, peşin ya da not değişince kart durur, cümle çıkmaz.
- Silinen kartın geri gelmesi (S-258-12), pazarlık indirimi (S-258-7), Mahsup Et (S-258-9) sonraki pakettedir; eksik olmaları bulgu değildir.
