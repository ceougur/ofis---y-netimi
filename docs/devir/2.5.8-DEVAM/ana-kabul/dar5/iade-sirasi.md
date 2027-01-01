# BAĞIMSIZ KONTROL — iade-sirasi: Yıl kapandıktan sonra gelen iade ve geri alınan kayıttan sonraki iade

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farktan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h c9bc1355e -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 5d2925bf7 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 44d598d6f -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 03736ba46 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 6effbd3ab -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 30bd182f2 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h b9dfcbdde -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 7b3f3a5c9 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 76 ve 77'nin tamamı (62 ve 68, aynı kuralın önceden onaylanmış hâlleridir)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Ödenen'lerin toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = kilitli = (kilit kalkınca) açık yıl · iade: kısmi, tam, iki iade, nakit geri ödemeli, faturasız stok iadesi; düzelt, iptal, sil + geri yükle · kart: tek, iki, aynı borç iki karta, kısmen bölünmüş, faturanın kendi kartı, kaporalı, indirimli, kapatılmış · kilit: iadeden önce / sonra, kalkma, yeniden konma, başka güne alma; devir, Devri Yenile, ikinci devir · geri alınan kayıt: cariden, karttan, çekle, POS'la tahsilat; tutar, gün, cari düzeltme; iade aynı gün; iki kişi aynı anda; banka yetkisi olmayan kullanıcı · İşlem Geçmişi ve Değişiklik Geçmişi satırları · yarıda kesilme (yazım hatası): her şey geri alınıyor mu

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-76 · Yıl devrinden (ya da dönem kilidinden) sonra gelen iade hangi karttan düşsün
Uç durum değil. Müşterinin iki taksitli işi var. 1. iş 600: 10 Şubat 300, 10 Nisan 300. 2. iş 500: 5 Şubat 300 (alınmış), 7 Mart 200. Yıl devredildi; 10 Ocak'ta 2. işten 400'lük mal geri geldi. Borcu 400, doğru.

| | 1. kart Kalan | 2. kart Kalan | 20 Şubat Gecikmiş |
|---|---|---|---|
| Bugün (2.5.7'de de böyle) | 300 | 100 | 0 |
| İade kendi işinin kartından düşseydi | 400 | 0 | 100 |

- A (ÖNERİ): Yeni yılda da kendi işinin kartından düşsün; yıl içindeki iadeyle (S-258-62 = A) aynı olsun.
- B: Bugünkü gibi kalsın: önce en eski borcu kapatır.
- C: Uç durum, böyle kalsın; kılavuza bir cümle yazılsın.

**KULLANICININ YANITI: A**

### S-258-77 · Yanlış girilen ödeme silinince, sonra gelen mal iadesi taksitlerde nerede kalsın
Uç durum. Müşterinin 710 borcu üç taksit: 3 Kasım 230, 1 Aralık 230, 7 Ocak 250. 5 Eylül'de başkasının 230 ödemesi yanlışlıkla bu müşteriye
girilir. 9 Eylül'de faturasız 100'lük mal geri alınır. 12 Eylül'de yanlış ödeme silinir. Borç iki durumda da 610, doğru.

| | Taksitler | 10 Kasım Gecikmiş |
|---|---|---|
| Bugün (2.5.7'de de böyle) | 230 · 130 · 250 | 230 |
| Yanlış ödeme hiç girilmemiş olsaydı | 130 · 230 · 250 | 130 |

Ödeme silinmeyip 230'dan 30'a düzeltilirse de aynı: 200 yazar, 100 olmalı. Fatura üzerinden yapılan iadede sorun yok.

- A (ÖNERİ): Yanlış ödeme silinince ya da düzeltilince sonraki iade de taksitlere yeniden paylaştırılsın (silinen iadeyle, S-258-68 = A, aynı kural).
- B: Uç durum, böyle kalsın.
- C: Program değiştirmesin; ödeme silinirken "bu müşterinin sonradan girilmiş mal iadesi var, taksitlerini kontrol edin" diye uyarsın.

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
- 76: yıl kapandıktan (Dönem Kilidi ya da yıl sonu devri) sonra yazılan iade, kendi işinin kartının açık taksitlerinden, vadesi önce gelenden düşer; kartın ödenmiş kısmına gelirse serbest kalan para müşterinin öbür açık borçlarına, vadesi önce gelene geçer. Kartın Tutar'ı kilitliyken küçülmez (S-KLDK-2 = A, KS41-2 = B); kilit kalkınca iade hiç kilitli yazılmamış gibi küçülür (KS42-4 = A), kilit yeniden konunca eski hâline döner. Kilit açılmadan önce ve sonra borç aynıdır.
- 76 yalnız iade edilen işin kendi taksit kartı varken geçerlidir; kartı olmayan işin iadesi S-KLDK-2 = A'daki gibi en eski borçtan başlar.
- 76 iade belgesine yazılan bir işaret değildir, her hesapta yeniden uygulanır: 2.5.7 ile Ocak'ta yazılmış iadeler de 2.5.8'de bu kurala göre görünür; borç değişmez.
- Bir kısmı taksitlere bölünmemiş kartta, karttaki ön ödeme iade yokken ölçülür: iade, taksitlerin Ödenen'ini yerinden oynatmaz. Aynı para Ödenen'de iki kez sayılmaz.
- 77: kural, geri alınan (silinen, iptal edilen, tutarı / günü / carisi düzeltilen) ve geri yüklenen HER para ya da borç kaydına uygulanır: tahsilat, çek, Borç Yaz, Mahsup Et, açık fatura, veresiye stok satışı. Düzeltilen ve geri yüklenen kayıt eski sırasını korur. Borcun karttaki payı, sonraki iadeler yokken ölçülür; sonra iadeler yeniden kesilir.
- 77: iadeden sonra taksitleri elle yeniden bölünmüş karta dokunulmaz. Kilitli ya da devredilmiş yılın kartı yeniden kesilmez.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · yıl kilitliyken serbest kalan paranın birinci karta yazılması (borç ve 20 Şubat gecikmişi aynı, kilit kalkınca düzelir) · aynı müşteride üç iş ve iki iade olan dizide yalnız kartların kalan dağılımının ya da kart Toplam'ının farklı kalması · parası önceden ödenmiş işin yıl kapandıktan sonraki iadesinde kartın Toplam ve Ödenen'inin eski hâliyle durması (KS41-2 = B) · faturasız stok iadesinin yazıldığı andaki duruma göre kesilmesi (S162 = B, S166 = B).
