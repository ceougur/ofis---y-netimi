# BAĞIMSIZ KONTROL — kalan-dugme: Fatura Düzenle'de "Kalanın Tamamını" düğmesi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/birlesim3` (825465441). Bu kod daha programa GİRMEDİ; sizin bulgunuz kullanıcıya sorulacak metni belirler. İçinde sürümün öbür paketleri de var; onlar konu değildir, ama bir hata onlarla birlikteyken çıkıyorsa yine bulgudur.
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (5a69c5bf6; bu farktan hemen önceki ortak ağaç)
- İKİ ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (4c991e449; 139, 140 ve 141'in düzeltmesinden önceki hâl; gerektiğinde. Yalnız okunur, içine hiçbir şey yazılmaz: orada tam test sürüyor.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/birlesim3 diff 5a69c5bf6 825465441 -- server/lib/invoice-advance.mjs server/routes/invoices.mjs`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU? Bu konuda önceki iki düzeltme de başka bir sayıyı bozmuştu: GERİLEME ARAMASI en önemli iştir.
- Elle seçilmiş örneklerin yanında tohumlu rastgele diziler de koşun (ders 64): aynı dizi YENİ, ÖNCEKİ ve ESKİ ağaçta; ayrılan her satırın doğrusunu elle hesaplayın; düzelen ve BOZULAN sayısını yazın.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- Mevcut Borç kartına bölünmüş faturayı Düzenle'de açınca düğme (POST …/invoices/calc, askCredit: true, existingId → `credit` ve `owed`) ile kaydedince kalan bakiye: eski borç ödenmiş / ödenmemiş, kart yalnız faturanın / iki borcun, taksidi karttan ya da cariden ödenmiş, para alınıp geri verilmiş, indirim / Alacak Yaz, peşinli, çekli,
  avansı olan müşteri, faturanın vadesi taksitlerden önce / sonra, fatura tutarı Düzenle'de değiştirilerek, iki kartı olan müşteri, Mahsup Et yapılmış fatura
- KARTI OLMAYAN ve kendi formundan taksitli faturada, yeni faturada (existingId yok), alış faturasında ve makbuzda (SMM) İKİ ÖNCEKİ ile hiçbir sayı ayrılmamalı
- `owed` (alacağı düşülen) ile `credit` aynı parayı iki kez düşüyor mu · düğmenin yazdığı + yanındaki cümle = kalan · ekranda `credit` / `owed` / `toOffset` kullanan her yer

## KULLANICIYA SORULACAK METİN

### S-258-145 — Fatura Düzenle'de "Kalanın Tamamını" (Uç durum; 141'in düzeltmesi başka yeri bozdu)
900 TL'lik faturayı taksitlere böldünüz. Müşteriden 300 aldınız, sonra aynı 300'ü geri verdiniz. Düğme 900 yazmalı; 600 yazıyor (2.5.7'de doğruydu). 100 TL indirim yaptığınız taksitli faturada da 800 yerine 900 yazıyor.
A (ÖNERİ) Düzelsin; daha basit bir yolla hazır: düğme, faturanın listede görünen "Ödenen"inden fazlasını düşmez. 141'deki örnek de doğru kalır. B 141'in düzeltmesi geri alınsın (o zaman 141'in örneği yine 600 yazar).

**KULLANICIYA DAHA GÖSTERİLMEDİ, YANIT YOK.** Ölçü: YENİ ağaç, önerilen A'nın sözünü eksiksiz yapıyor mu, yaparken başka bir sayıyı bozuyor mu?

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-141 — Fatura Düzenle'de "Kalanın Tamamını" eksik yazıyor (Uç durum)
900 TL'lik faturayı taksitlere böldünüz; müşteri bu arada eski 300 TL borcunu ödedi. Sonra faturada Düzenle'yi açıp "Kalanın Tamamını" düğmesine bastınız: 900 yerine 600 yazıyor, kaydedince müşteride 300 TL borç kalıyor. 2.5.7'de 900 yazıyor.
A (ÖNERİ) Düzelsin; düzeltme hazır. B Uç durum, böyle kalsın (tutarı siz yazarsınız).

**KULLANICININ YANITI: A**

### S-258-124 · Borcunu bugün ödeyen müşteriye aynı gün yeni satış
**Uç durum değil. 2.5.7'de doğruydu, 2.5.8 için yazdığım S-258-92 bozdu.** Müşterinin 25 Kasım vadeli 3.000 TL borcu var. 5 Kasım'da gelip 3.000'i ödedi, aynı gün 1.000 TL'lik mal aldı. "Kalanın Tamamını Tahsil Et" 0 yazıyor ("avansı karşılıyor"); doğrusu 1.000. Öyle kaydedilirse 1.000 Kasa'ya girmez, müşteri borçlu kalır. Taksitli müşteride de aynı (12 taksidin birini bugün ödeyip 800'lük mal alınca 0 yazıyor).

- A (ÖNERİ): Düzelsin; borcunu kapatan para avans sayılmasın. Bedeli: süren taksidi olan müşteri yeni işin kaporasını faturayla AYNI gün verirse düğme kaporayı düşmez (30.000 yazar, 25.000'i siz yazarsınız); kaporayı bir gün önce verdiğinde bugün de böyledir.
- B: Aynı; yanında "bugün alınan 5.000 bu satışın kaporasıysa düşün" notu da çıksın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-111 (yanıtın sözü, AYNEN)
"25.000 yazsın, yanında '5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et' desin."
### S-258-92 (yanıtın sözü, AYNEN)
"Düğme, düşecek avansı çıkarıp 25.000 yazsın…"
### S-258-102 (yanıtın sözü, AYNEN)
"Son bir tur: kapora silinmişse program onu düşmesin, taksitlerin toplamı faturayı aşmasın."

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kartlı faturada düşülen para, faturanın listede görünen "Ödenen"inden (kendi peşini dışında) fazla olamaz; gerisi kartsız faturadaki ölçüdür.
- İki durumda düğme 2.5.7 ve önceki kodla aynı kalır, bu turun konusu değildir: eski borç açıkken karttan o borç kadar ödenmiş · vadesi taksitlerden sonra olan faturada Alacak Yaz.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115, 119, 121'in 4. ve 5. satırı, 123, 129, 131, 135, 137 · S-258-142 (iki faturası TEK taksit kartında olan müşteride, yıl açıkken iade öbür işin taksidinden düşebilir) · S-258-143 (hem alıp hem satılan müşteride
  yıl kilitliyken malın tamamı geri gelince kartında borç kalabilir) · süren taksidi olan müşterinin aynı gün verdiği kapora (124'ün bedeli) · silinmiş borcun güncellemeden sonra geri yüklenmesinde kart izi (doğrulanmadı).
