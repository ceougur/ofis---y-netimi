# BAĞIMSIZ KONTROL — ilk-acilis-avans: güncelleme günü Gecikmiş Borç ve Fatura Düzenle'de "Kalanın Tamamını"

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (5a69c5bf6; içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (4c991e449; bu farktan hemen önceki ortak ağaç. Yalnız okunur ve betikle koşulur, içine hiçbir şey yazılmaz: orada tam test sürüyor.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4 diff 4c991e449 5a69c5bf6 -- server/routes/plans.mjs server/lib/invoice-advance.mjs server/routes/invoices.mjs`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU?

## BU PAKETTEKİ SATIRLAR
- 140 ve 141 (bu turun yeni kodu). 81, 92 ve 124 dayandığı onaylı kurallardır.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 140: ESKİ ağacın koduyla veri klasörü üretip (test/helpers.mjs startTestServer, dataDir; `-shm` dosyası kopyalanmaz) AYNI klasörü YENİ ağaçla açın; ölçü: bakiye ve Gecikmiş her gün ESKİ ile aynı (S-258-81 = A'nın kendi sonucu dışında: iadesi / düzeltmesi OLMAYAN müşteride kartın tutarı tek bir faturaya
  eşitse kart o faturanındır, Gecikmiş buna göre değişir). Müşteri çeşitleri: güncellemeden önce iade, faturası büyütülmüş / küçültülmüş, kart tutarı düzeltilmiş ya da indirimli, iadesi silinmiş, iki / üç kart, kapanmış kart, kartı silinip geri yüklenmiş, faturası iptal edilmiş, stok satışlı kart; güncellemeden SONRA aynı
  müşteride iade / ödeme / Düzenle; devredilmiş dosya ve Devri Yenile. İadesi OLMAYAN müşteri yanlışlıkla kuralın dışında kalıyor mu?
- 141: Mevcut Borç kartına bölünmüş faturayı Düzenle'de açınca düğme (`credit` yanıtı) ile kaydedince kalan bakiye: eski borç ödenmiş / ödenmemiş, kart yalnız faturanın / iki borcun, taksidi karttan ya da cariden ödenmiş, avansı olan müşteri, faturanın vadesi taksitlerden önce / sonra, fatura tutarı Düzenle'de
  değiştirilerek; kartı olmayan ve kendi formundan taksitli faturada ÖNCEKİ ile hiçbir sayı ayrılmamalı. Aynı ölçü alış faturası ve makbuzda.

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-140 — Güncelleme günü Gecikmiş Borç fazla çıkıyor (Uç durum değil)
Müşterinin 300 TL eski borcu ve 1.200 TL'lik faturası var; faturayı üç taksite böldünüz. Güncellemeden önce o faturadan 300 TL'lik malı geri aldınız. 25 Kasım'da gecikmişi 400 TL olmalı; 2.5.7 doğru gösteriyor.
2.5.8'e geçince 700 yazıyor (bakiye doğru). Bizim hatamız. Faturası Düzenle ile düşürülmüş, iki taksit kartlı müşteride ve Devri Yenile'de de çıkıyor.
A (ÖNERİ) Düzelsin: böyle müşterinin eski kartları 2.5.7'deki gibi sayılmayı sürdürsün. Düzeltme hazır. B Uç durum, böyle kalsın (o müşteride gecikmiş fazla görünür).

**KULLANICININ YANITI: A**

### S-258-141 — Fatura Düzenle'de "Kalanın Tamamını" eksik yazıyor (Uç durum)
900 TL'lik faturayı taksitlere böldünüz; müşteri bu arada eski 300 TL borcunu ödedi. Sonra faturada Düzenle'yi açıp "Kalanın Tamamını" düğmesine bastınız: 900 yerine 600 yazıyor, kaydedince müşteride 300 TL borç kalıyor. 2.5.7'de 900 yazıyor.
A (ÖNERİ) Düzelsin; düzeltme hazır. B Uç durum, böyle kalsın (tutarı siz yazarsınız).

**KULLANICININ YANITI: A**

### S-258-81 · Eski faturası açık müşteriye yeni iş için taksit kartı açılınca eski borcun gecikmesi görünmüyor
Uç durum değil. Müşterinin 100'lük faturasının vadesi 2 Ekim'de doldu, ödemedi. 10 Eylül'de 600'lük yeni fatura kesildi (vade 1 Kasım); ertesi gün Taksitler'den bu 600 için kart açılıp 1 Kasım 300, 1 Şubat 300 diye bölündü. Borç 700, doğru.

| | 15 Ekim Gecikmiş | 5 Kasım Gecikmiş |
|---|---|---|
| Bugün (kart önce eski 100'ü içine alıyor) | 0 | 400 |
| Yeni iş fatura değil "Borç Yaz" ile girilseydi | 100 | 400 |
| Taksitler fatura formundan yapılsaydı | 100 | 400 |

- A (ÖNERİ): Kartın tutarı açık faturalardan yalnız birine eşitse kart o faturanın kartı olsun; eski fatura kendi vadesiyle dursun. ("Borç Yaz"da bugün zaten böyle.)
- B: Bugünkü gibi kalsın: kart önce en eski borcu içine alsın.
- C: Kart açılırken program sorsun: "Bu taksitler hangi borcun?"

**KULLANICININ YANITI: A**

### S-258-124 · Borcunu bugün ödeyen müşteriye aynı gün yeni satış
**Uç durum değil. 2.5.7'de doğruydu, 2.5.8 için yazdığım S-258-92 bozdu.** Müşterinin 25 Kasım vadeli 3.000 TL borcu var. 5 Kasım'da gelip 3.000'i ödedi, aynı gün 1.000 TL'lik mal aldı. "Kalanın Tamamını Tahsil Et" 0 yazıyor ("avansı karşılıyor"); doğrusu 1.000. Öyle kaydedilirse 1.000 Kasa'ya girmez, müşteri borçlu kalır. Taksitli müşteride de aynı (12 taksidin birini bugün ödeyip 800'lük mal alınca 0 yazıyor).

- A (ÖNERİ): Düzelsin; borcunu kapatan para avans sayılmasın. Bedeli: süren taksidi olan müşteri yeni işin kaporasını faturayla AYNI gün verirse düğme kaporayı düşmez (30.000 yazar, 25.000'i siz yazarsınız); kaporayı bir gün önce verdiğinde bugün de böyledir.
- B: Aynı; yanında "bugün alınan 5.000 bu satışın kaporasıysa düşün" notu da çıksın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın.
- 140: güncellemeden önce kartlarından birinin tutarı değişmiş ya da kartın faturasından iade yazılmış müşterinin BÜTÜN eski Mevcut Borç kartları "borcu bilinmiyor" sayılır; 2.5.7'deki sayı sürer. Bu müşteride S-258-81'in yeni kuralı eski kartlara uygulanmaz.
- 141: düğme, faturayı kendi gününde ve kendi tutarıyla ölçer; o faturayı taksitlendiren Mevcut Borç kartı ölçüde bu faturanın kartıdır.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115, 119, 121'in 4. ve 5. satırı, 123, 129, 131, 135, 137 · S-258-142 (iki faturası TEK taksit kartında olan müşteride, yıl açıkken iade öbür işin taksidinden düşebilir) · S-258-143 (hem alıp hem satılan müşteride
  yıl kilitliyken malın tamamı geri gelince kartında borç kalabilir) · süren taksidi olan müşterinin aynı gün verdiği kapora (124'ün bedeli) · silinmiş borcun güncellemeden sonra geri yüklenmesinde kart izi (doğrulanmadı).
