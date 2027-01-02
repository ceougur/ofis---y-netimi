# BAĞIMSIZ KONTROL — ilk-acilis: güncelleme günü iki taksit kartlı müşteride Gecikmiş Borç

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/birlesim3` (825465441). Bu kod daha programa GİRMEDİ; sizin bulgunuz kullanıcıya sorulacak metni belirler. İçinde sürümün öbür paketleri de var; onlar konu değildir, ama bir hata onlarla birlikteyken çıkıyorsa yine bulgudur.
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (5a69c5bf6; bu farktan hemen önceki ortak ağaç)
- İKİ ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (4c991e449; 139, 140 ve 141'in düzeltmesinden önceki hâl; gerektiğinde. Yalnız okunur, içine hiçbir şey yazılmaz: orada tam test sürüyor.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/birlesim3 diff 5a69c5bf6 825465441 -- server/routes/plans.mjs`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU? Bu konuda önceki iki düzeltme de başka bir sayıyı bozmuştu: GERİLEME ARAMASI en önemli iştir.
- Elle seçilmiş örneklerin yanında tohumlu rastgele diziler de koşun (ders 64): aynı dizi YENİ, ÖNCEKİ ve ESKİ ağaçta; ayrılan her satırın doğrusunu elle hesaplayın; düzelen ve BOZULAN sayısını yazın.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ESKİ ağacın koduyla veri klasörü üretin (test/helpers.mjs startTestServer, dataDir; sunucu kapanmadan önce kopyalanır, `-shm` dosyası kopyalanmaz), AYNI klasörü ÖNCEKİ ve YENİ ile açın. Ölçü: kart açıldıktan sonra önceki faturası iade görmüş, iptal edilmiş ya da Düzenle ile değişmiş müşteride her gün ESKİ ile aynı Gecikmiş;
  hiçbir değişikliği OLMAYAN müşteride ÖNCEKİ ile aynı (S-258-81 = A'nın sonucu kaybolmamalı).
- müşteri çeşitleri: bir / iki / üç kart; fatura, Borç Yaz ve stok satışından borç; iade silinmiş ya da iptal edilmiş; fatura iptal edilip yeniden kesilmiş; Düzenle yalnız notu / vadeyi değiştirmiş (tutar aynı); Düzenle iki kez yapılıp tutar eski hâline dönmüş; kartı silinip geri yüklenmiş; kapanmış kart; başka cariye taşınmış fatura; alış faturası
- güncellemeden SONRA aynı müşteride iade / ödeme / Düzenle / yeni kart · ikinci açılışta hiçbir şey değişmez · devredilmiş dosya ve Devri Yenile · binlerce cari olan dosyada ilk açılış süresi (yalnız saniye düzeyi)

## KULLANICIYA SORULACAK METİN

### S-258-144 — Güncelleme günü, iki taksit kartlı müşteri (Uç durum değil; 140'ın eksik kalan yeri)
Müşterinin 600 TL eski borcu ile 900 ve 300 TL'lik iki işi var, iki iş de taksitli. 300'lük işi Düzenle ile 220'ye indirdiniz, sonra 2.5.8'e geçtiniz.
15 Kasım'da gecikmişi 2.5.7'de 450 TL; 2.5.8'de 750 TL yazıyor. Onayladığınız 140'ın sözü: "2.5.7'deki gibi sayılmayı sürdürsün". 300'lük işin tamamı geri geldiyse de aynısı oluyor.
A (ÖNERİ) Düzelsin; düzeltme hazır. C Böyle kalsın (o müşteride gecikmiş fazla görünür).

**KULLANICIYA DAHA GÖSTERİLMEDİ, YANIT YOK.** Ölçü: YENİ ağaç, önerilen A'nın sözünü eksiksiz yapıyor mu, yaparken başka bir sayıyı bozuyor mu?

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-140 — Güncelleme günü Gecikmiş Borç fazla çıkıyor (Uç durum değil)
Müşterinin 300 TL eski borcu ve 1.200 TL'lik faturası var; faturayı üç taksite böldünüz. Güncellemeden önce o faturadan 300 TL'lik malı geri aldınız. 25 Kasım'da gecikmişi 400 TL olmalı; 2.5.7 doğru gösteriyor.
2.5.8'e geçince 700 yazıyor (bakiye doğru). Bizim hatamız. Faturası Düzenle ile düşürülmüş, iki taksit kartlı müşteride ve Devri Yenile'de de çıkıyor.
A (ÖNERİ) Düzelsin: böyle müşterinin eski kartları 2.5.7'deki gibi sayılmayı sürdürsün. Düzeltme hazır. B Uç durum, böyle kalsın (o müşteride gecikmiş fazla görünür).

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kartın tutarı değişmişse ya da kart açıldıktan sonra müşterinin ondan önceki bir faturası iade görmüş / Düzenle ile tutarı değişmişse o müşterinin BÜTÜN eski Mevcut Borç kartları "borcu bilinmiyor" sayılır; 2.5.7'deki sayı sürer. Karttan SONRA kesilmiş faturanın değişmesi kartı bilinmez yapmaz.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115, 119, 121'in 4. ve 5. satırı, 123, 129, 131, 135, 137 · S-258-142 (iki faturası TEK taksit kartında olan müşteride, yıl açıkken iade öbür işin taksidinden düşebilir) · S-258-143 (hem alıp hem satılan müşteride
  yıl kilitliyken malın tamamı geri gelince kartında borç kalabilir) · süren taksidi olan müşterinin aynı gün verdiği kapora (124'ün bedeli) · silinmiş borcun güncellemeden sonra geri yüklenmesinde kart izi (doğrulanmadı).
