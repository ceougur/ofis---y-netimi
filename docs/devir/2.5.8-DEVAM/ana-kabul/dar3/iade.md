# BAĞIMSIZ KONTROL — iade: Taksitli müşteride iade: kendi işinin kartından düşer, para önce vadesi gelene; silinen iade hiç yazılmamış gibi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff 14c952281 ec27ff36d -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- hepsi

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Alınan'ların toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = devirsiz · fatura iadesi, stoktan iade, iade faturasının düzenlenmesi / iptali / silinmesi / geri yüklenmesi, fatura azaltma, fatura iptali, Borç Yaz silme ve düzeltme · kart önce / iade önce / ödeme önce sıraları; üç iş üç kart; kısmen bölünmüş, elle dağıtılmış, kapatılmış, silinmiş kart · peşin, çekli, karttan ve cariden ödeme karışık; avanslı müşteri · aynı gün içindeki yazım sırası · şüpheli, Değersiz, indirim ve Alacak Yaz ile birlikte · iadesi olan müşteride çok sayıda iade (hız saniye düzeyinde mi)

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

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

### S-258-71 · Mal iadeli kartta Tutar ve Tahsil Edilen
Uç durum değil, ama yalnız görünüm: Kalan ve Gecikmiş Borç hepsinde doğru ve aynı.
900'lük işin 600'ü taksitlendi, 300'ü alındı, sonra 200'lük mal geri geldi. Kartta Kalan 400.

| | Tutar | Tahsil Edilen | Kalan |
|---|---|---|---|
| Müşterinin başka borcu yoksa (bugün) | 400 | 0 | 400 |
| Başka borcu varsa (bugün) | 600 | 200 | 400 |

- A (ÖNERİ): Bugünkü gibi kalsın.
- B: Hep 400 / 0 / 400 yazsın.
- C: Hep 600 / 200 / 400 yazsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kartlar cari kartından açılmış Mevcut Borç kartlarıdır. İade ya da borç silme yalnız KENDİ işinin açık borcundan düşer (o işin kartında önce vadesi gelen taksitten). Bölünmemiş kısım, borcun kendi vadesinde duran bir taksit gibidir. Öbür işin kartına dokunmaz.
- O işte karşılığı kalmayan ödenmiş para serbest kalır ve müşterinin öbür açık borçlarına geçer; iş kısmen iade edilip kartın yeni tutarı alınandan küçük kaldıysa yalnız fazlası geçer. Paranın ödendiği gün hangi borca sayıldığı (kuyruk) DEĞİŞMEZ. Kartta olmayan eski işin iadesinde serbest kalan para, iade günü vadesi önce gelene geçer.
- Kural Borç Yaz'da ve fatura azaltmada / silmede de uygulanır. Karttan alınan para bölünmemiş kısma, alındığı günle yazılır.
- Faturasız mal iadesi 62 ve 64'ün dışındadır: S254 = C ve S162 = B AYNEN (yazıldığı andaki duruma göre kesilir). "Hangi Taksite" seçilmiş tahsilat AYNEN.
- S-258-68 düzeltmeyi, iptali ve geri yüklemeyi de kapsar. Kullanıcının sonradan elle değiştirdiği kartta ve karttan alınan paranın kartın yeni tutarına sığmadığı durumda paylaştırma bugünkü gibi kalır. Kilitli dönemin iadesi ve asıl faturası geçen yılda kalan iade değişmez. Değişiklik Geçmişi kart başına tek satır yazar.
- TEK borcu iki karta kısmen bölen müşteride hangi kartın önce düşeceğine kural yoktur (toplam doğru).
- SORULDU, bulgu değildir: ödenmiş eski borç silinince paranın hangi işe gittiği (75) · yıl devrinden ya da kilitten sonra yazılan iade hangi karttan düşer (76) · yanlış girilen ÖDEME silinince sonraki faturasız iadenin yeri (77) · karttan, kartın kalanından fazla alınan paranın artanı (79).
