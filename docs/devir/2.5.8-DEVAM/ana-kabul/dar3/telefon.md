# BAĞIMSIZ KONTROL — telefon: Telefonda bütün cariler ve stok, ofis kapalıyken liste, karttan dönüş, erken Kaydet

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff 38c6996d0 aacaf0e7e -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 69313fc7b -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h a58bc36a6 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 367890988 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h c6bf3e141 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 92f504552 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h c7aeaeb1c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 69c66359a -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 67'nin 4., 5. ve 7. satırı

## BAKILACAK YERLER (yön verir, sınırlamaz)
- liste: 0, 1, 50, 51, 5.000 kayıt; arama, süzgeç, sıralama ile sayfalama; aynı adlı iki cari; toplamlar satırlarla aynı mı · iki şirket arasında geçiş; yetkisi kısıtlı kullanıcı; oturumu düşen telefon · ofis kapanınca / açılınca yarıda kalan istek; eski özet ile canlı verinin karışması (bir satır iki kez, bakiye eski) · özet: tahsilat özet hazırlanırken girildi, şirket özette yok, özet kırpıldı, özet bozuk · karttan dönüş: arama, süzgeç, kaydırma yeri, kartta kayıt yazılınca satırın bakiyesi · Kaydet'e iki kez basma, yavaş hat, yanıt gelmeden pencereyi kapatma: tahsilat bir kez yazılmalı (kime kaç kez) · özet dosyasında başka kullanıcının göremeyeceği bilgi var mı

## KULLANICININ İSTEĞİ
- Kullanıcı (30.12.2026, AYNEN): "mobilde cari tıklanınca ekrana en fazla 50 cari yükleniyor, kalan cari gelmiyor. bunu düzeltelim 2.5.8 de" ve "Stok da düzeltilsin".

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-17 · Telefonda karttan listeye dönüş
Telefonda listede 120. müşteriye indiniz, kartını açıp geri döndünüz. Bugün liste en baştan açılıyor, arama da siliniyor.

- A (ÖNERİ): Kaldığı yere, aramasıyla dönsün.
- B: Yalnız arama korunsun, liste baştan açılsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-18 · Ofis kapalıyken telefonda bütün cariler
2.000 cariniz var ve ofis bilgisayarı kapalı. Telefondaki son bilgilerde en çok 500 cari var; ondan sonrakini ararsanız "Kayıt bulunamadı" diyor.

- A (ÖNERİ): Bütün cariler ve ürünler ad ve bakiyeyle görünsün; hareketler yine yalnız ilk 50 caride.
- B: 500 kalsın; "kalanı ofis açılınca görünür" yazsın.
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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Telefonda kaydırırken ofiste bir cari silinip bir cari açılırsa yenisi ↻'ye kadar görünmez. Sayfa ortasında yetki alınırsa yüklenmiş satırlar durur.
- Telefonun ofis kapalıyken gösterdiği özet, kullanıcı başına ham 3 MB yerine yüklenecek paketin boyutuna (6 MB) göre kırpılır; sayı değişmez.
- Telefonda liste gelmeden Havale / POS seçilirse birden çok hesap varsa program sorar.
- Telefonun geri tuşunun programdan çıkarması ayrı istektir (2.6.0); bulgu değildir.
