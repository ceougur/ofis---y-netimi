# BAĞIMSIZ KONTROL — kart-degersiz: Kilitli yılda iki faturalı kartın iadesi; sonradan gelen ya da büyüyen borç; Değersiz'in üç hâli

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 3bd5328b6 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h a14915376 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h fc7846c5b -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h c0201ca85 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 125, 126, 128 ve 113'ün sonradan bulunan eksiği (100, 76, 114 ve 120 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı + kart dışındaki borç = bakiye; ölçü 2: TEK FATURALI kart ikizi aynı sayıyı verir; ölçü 3: TEK KARTLI, kilitsiz ve Değersiz'i olmayan müşteride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz; ölçü 4: devirli = kilitli · kart: iki, üç fatura; eşit, son taksit; kısmen bölünmüş; iki kartlı iş · iade: kısmi, tam, art arda iki, iptal, silme, geri yükleme · sonra tahsilat, Düzenle, kilidi kaldırma · Değersiz: geçmiş tarihli, bugün, kısmi + kısmi, sil + yeniden yaz; KDV payı; stoktan iadenin gereksiz yere durması (ödenmemiş satışta durmamalı)

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-125 · Yıl kapandıktan sonra gelen iade, iki faturası tek taksit kartında olan müşteride
**Uç durum değil. 2.5.7'de de var.** Müşterinin 250 ve 350 TL'lik iki faturası tek kartta (25 Ocak'ta 600). Ayrı bir işi daha var: 600 (15 Aralık 300, 6 Şubat 300). Yıl kilitli ya da devredilmiş. 9 Ocak'ta 350'lik faturadan 200'lük mal geri geldi. 20 Ocak'ta Gecikmiş 100 görünüyor, doğrusu 300: iade kendi kartından değil öbür işin taksidinden düşüyor (kartlar 600 ve 400 kalıyor, doğrusu 400 ve 600). Kart tek faturadansa ya da yıl açıksa doğru.

- A (ÖNERİ): Düzelsin, tek tur.
- B: Sonraki sürümde düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-126 · Taksit kartından sonra gelen eski tarihli borç
**Uç durum. 2.5.7'de de var.** 500 (vade 20 Ekim) ve 600 (15 Aralık) iki fatura tek kartta: 5 Kasım 550, 5 Ocak 550. Karttan önce yanlışlıkla silinmiş 300'lük borç (vade 20 Ekim) Silinenler'den geri geliyor. 26 Ekim'de Gecikmiş 0, doğrusu 300: borç kartın içine girmiş sayılıyor. Yanlış müşteriye yazılmış stok satışı bu müşteriye alınınca da böyle.

- A (ÖNERİ): Düzelsin (tek satırlık).
- B: Sonraki sürümde düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-128 · Değersiz yazmada üç uç durum
**Uç durum.** FREN: ailenin son turu S-258-120 = A ile kullanıldı.

| # | Örnek | Bugün | Doğrusu |
|---|---|---|---|
| 1 | Kasım'daki 720 ve 600'lük iki fatura 20 Kasım'da icraya verildi, programa 15 Aralık'ta 20 Kasım tarihiyle girildi; arada, 10 Aralık'ta, tam 1.320'lik yeni fatura kesilmişti. Kayıt değersiz yazıldı. (Bunu ben bozdum; 2.5.7'de doğru.) | Gecikmiş 1.320; KDV payı 120 | Gecikmiş 0; KDV payı 220 |
| 2 | 1.200 ve 1.100'lük iki fatura. 1.100 şüpheliye alındı, 600'ü değersiz yazıldı, kalan 500 çıkarıldı; anlaşma bozulunca 500 yeniden şüpheliye alınıp değersiz yazıldı | Gecikmiş 700 (2.5.7'de 100) | 1.200 |
| 3 | Yarısı ödenmiş, yarısı değersiz yazılmış 1.200'lük satışın malının yarısı stok kartından geri alındı; müşterinin vadesi daha önce gelen 5.000 borcu var | Program durmuyor, borç 4.400'e iniyor | Program dursun, borç 5.000 |

- A (ÖNERİ): Üçü de düzelsin, tek tur.
- B: Yalnız birincisi (kendi hatam) düzelsin; öbür ikisi uç durum, böyle kalsın.
- C: Uç durum, üçü de böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-113 · İki faturası bir taksit kartında olan müşteride birinin tutarı değişince
Uç durum değil. 500'lük (vadesi 20 Ekim) ve 600'lük (vadesi 15 Aralık) iki faturayı bir karta aldınız: 5 Kasım 550, 5 Ocak 550.

| Ne yaptınız | Program | Doğrusu |
|---|---|---|
| İlk faturayı 750'ye çıkardınız | 26 Ekim'de gecikmiş 0 | 250 |
| Yanlış çıkarmıştınız, 500'e geri aldınız | İlk taksit 300'e iniyor, 25 Kasım'da gecikmiş 300 | 550 ve 550 |

- A (ÖNERİ): İkisi de düzelsin: artan kısım faturanın kendi vadesiyle dursun, geri alınca kart eski hâline dönsün.
- B: Yalnız geri alma düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-100 · İade ve Mahsup Et iki taksit kartına bölünmüş işte yanlış taksitten düşüyor (FREN SORUSU)
Uç durum: bir işin borcunu iki ayrı karta bölmek ya da yıl kilidini sonradan kaldırmak gerekir. Borç altısında da doğru; 1. ve 4. satırı 2.5.8'in kendi değişikliği bozdu.

| | Bugün | Doğrusu | 2.5.7 |
|---|---|---|---|
| 1. 600'lük fatura iki kartta (400 · 7 Mart, 200 · 5 Şubat); yıl kilitliyken 300 iade; sonra kilit kaldırıldı: kartların Kalan toplamı | 100 | 300 | 300 |
| 2. Aynı müşteri, yıl açıkken 300 iade: 20 Şubat Gecikmiş | 200 | 0 | 200 |
| 3. Birinci iş 600; 500'lük ikinci iş iki kartta; 250 Mahsup Et: 26 Ekim Gecikmiş | 550 | 350 | 550 |
| 4. Yanlış girilen 300'lük ödeme silindi, sonra kilit kaldırıldı: 20 Şubat Gecikmiş | 400 | 300 | 300 |
| 5. İadeden sonra yanlışlıkla silinen 100'lük kart tahsilatı Silinenler'den | geri gelmiyor | geri gelsin | geliyor, Gecikmiş yanlış (200; doğrusu 300) |
| 6. Kilitli yılda 300'lük ikinci işin iadesi: iki karttaki Ödenen toplamı (alınan 150) | 300 | 150 | 350 |

- A (ÖNERİ): Son bir tur. Bir işin iki kartı tek kart gibi çalışsın (önce vadesi gelen taksitten düşsün); kilit kalkınca iade kartlara baştan paylaştırılsın. Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır.
- B: Yalnız 1 ve 4 düzelsin (2.5.7'deki doğru hâle dönsün); kalanı uç durum, böyle kalsın.
- C: S-258-76 geri alınsın: yıl kapandıktan sonraki iade 2.5.7'deki gibi en eski borcu kapatsın.

**KULLANICININ YANITI: A**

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

### S-258-114 · Yıl kapandıktan sonra geçen yılın taksitli satışından mal geri gelirse
Yıl açıkken üçü de doğru; yıl kapalıyken şaşıyor. S-258-100'de "bundan sonra çıkan yeni uç durum düzeltilmez, yazılır" demiştiniz; birincisi uç durum olmadığı için soruluyor.

| Ne oldu | Gecikmiş: program | Doğrusu | |
|---|---|---|---|
| İki ayrı işi, iki kartı olan müşteri 10 Ocak'ta 300 ödedi; 15 Ocak'ta birinci işten 300'lük mal geri geldi | 7 Şubat'ta 0 | 250 | Uç durum değil |
| 900'lük satışın 300'ünü taksite bölmemiştiniz; 15 Ocak'ta 200'lük mal geri geldi | 7 Şubat'ta 600 | 400 | Uç durum |
| Bir taksitin yarısı karttan, yarısı cariden ödenmişti; 15 Ocak'ta 150'lik mal geri geldi | 20 Şubat'ta 150 | 300 | Uç durum |

- A (ÖNERİ): Yalnız birincisi düzelsin, tek tur; başka sayıyı bozarsa geri alınır. Öbür ikisi uç durum, böyle kalsın.
- B: Üçü de düzelsin.
- C: Hiçbirine dokunulmasın.

**KULLANICININ YANITI: A**

### S-258-120 · İki faturadan yalnız biri şüpheliye alınıp Değersiz yazılınca
Uç durum değil. FREN SORUSU (Değersiz ailesi: S-258-112 son turdu). Mehmet Bey'in vadesi geçmiş iki faturası var: 1.200 (KDV'si 200) ve 1.100 (KDV'si 100). Yalnız 1.100'lüğü icraya verdiniz, sonra Değersiz yazdınız. Program tutarı öbür faturadan düşüyor: 1.200'lükte 100 kalıyor, 1.100'lük hâlâ açık görünüyor; indirilecek KDV 183,33 öneriliyor, doğrusu 100. 2.5.7'de de böyle. S-258-112'de düzelen, kayıtlardan biri önce şüpheliden çıkarılmışsa olan hâldi.

- A (ÖNERİ): Son bir tur. Şüpheliye alınan tutar bir faturanın açığına kuruşu kuruşuna eşitse Değersiz yazılınca hep o faturadan düşsün; KDV de onun KDV'si olsun. Program soru sormaz. Güncellemeden sonra yazdıklarınızda geçerli olur.
- B: Değersiz yazarken hangi fatura olduğunu sorsun.
- C: Böyle kalsın.

DENENDİ: A ile sekiz örneğin sekizi doğru ve kod sadeleşiyor. A seçilirse S-258-28'de onayladığınız iki örneğin sonucu değişir: kaydı silip yeniden aldıysanız 583 yerine 1.000, öbür kayıtta 917 yerine 500 önerir (toplam yine 1.500); şüpheliden sonra eski tarihli borç girdiyseniz susmak yerine doğru tutarı (1.500) önerir. Kayıt şüphelide BEKLERKEN Gecikmiş bugünkü gibi hesaplanır: vadesi gelmemiş fatura şüpheliye alınmışsa beklerken Gecikmiş eksik görünür (1.200 yerine 100; uç durum, BİLİNEN SINIR), Değersiz yazılınca düzelir. İki kayıt da şüphelideyken faturadan iade girilmişse kaydın tutarı kendiliğinden düşmez: faturalar doğru görünür, kayıtta kalan iade kadar tutar Şüpheliden Çıkar'la kapatılana dek Gecikmiş eksiktir (1.200 yerine 650; uç durum, BİLİNEN SINIR).

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin.
- 125: kilitli yıldaki iade, iki borçlu kartın taksitlerinden en çok o faturanın taksitlere bölünmüş payı kadar düşer, artanı sıradaki borca gider. Kartın hangi borçlar için açıldığı belli değilse eski davranış.
- 126: kart açılırken carinin olmayan borç karta girmez; borcu belli tek kartta eski davranış.
- 113'ün eksiği: iade yeniden ölçülürken iadeden sonra büyümüş borç iadenin yazıldığı andaki tutarıyla, azalmış borç bugünkü tutarıyla sayılır.
- 128 (1): ölçü kaydın TARİHİDİR, programa girildiği gün değil. 128 (2): değersiz yazılmış kısım geri dönmez. 128 (3): ek ölçü yalnız stoktan iadede; geçen yıl kapanmış satışın ölçüsü o yılın Değersiz satırlarıdır.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · yıl AÇIKKEN iki faturası bir kartta olan müşterinin iadeden önce cariden ödeme yapması · iki faturalı kartta faturası kısmen önceden ödenmiş iade · yıl kilitliyken önce stoktan, sonra faturadan iade · yarısı ödenmiş ve değersiz yazılmış satışın malının art arda iki kısmi stok iadesiyle dönmesi · silinen Değersiz satırının arada iade girildikten sonra geri yüklenmesi · kayıt şüphelide BEKLERKEN Gecikmiş.
