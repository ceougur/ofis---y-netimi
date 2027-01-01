# BAĞIMSIZ KONTROL — kapora-form: Kaporalı faturanın üç ucu, Kalanın Tamamını Tahsil Et, ürün değişince KDV

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farktan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h ef17224f7 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 880f04120 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 3563fc439 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 12177da46 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 97 (a–c), 92, 83 (51, 55 ve 44 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1–3 (Kalan toplamı = borç · Ödenen ≤ alınan para · geri alınan işlem hiç yapılmamış gibi) · 97: taksit sil + öde + Otomatik Dağıt sıraları; iki iade, birincisi / ikincisi iptal, küçült, sil + geri yükle; kapora sil, azalt, geri yükle, günü değiştir; fatura artır / azalt; kilit ve devir · 92: avanslı, eski borçlu, avansı faturadan büyük, çekli / POS'lu / kredi kartlı, kısmen yazılmış ödeme satırı, siparişten ve siparişsiz, düzenleme, taslak, iade belgesi, makbuz, tedarikçi, ileri / geri tarihli fatura; avansı görmeye yetkisi olmayan kullanıcı · 83: insan hızında yazım, barkod, satır sil + ekle, Kopyala, taslağı açma, KDV dahil / hariç, tevkifat ya da istisna, iade faturası, teklif → sipariş → fatura

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-97 · Kaporalı taksitli faturada üç uç hâl (FREN SORUSU: kapora ailesi iki turunu doldurdu)
Uç durum. Kapora bu sürümde geliyor; (a) 2.5.7'de doğru, kaporanın gerilemesi.
(a) 30.000 TL'lik taksitli fatura, avans yok, 5 × 6.000. Son taksit silindi, müşteri 10 Kasım'da 6.000 ödedi, Otomatik Dağıt ile yeniden 5 taksite bölündü (ilki 10 Aralık).
(b) 15.000 kapora, 5 × 3.000. 12 Ekim'de 15.000'lik, 13 Ekim'de 3.000'lik iade yazıldı; birincisi yanlıştı, iptal edildi (6.000'e düzeltilirse de aynı).
(c) 5.000 kapora silindi, Otomatik Dağıt 5 × 6.000 yaptı, sonra fatura 36.000'e düzeltildi.

| | Bugün | Olması gereken |
|---|---|---|
| (a) | 6.000 "avans" sayılıyor: 5 × 4.800, hepsi açık; 11 Aralık Gecikmiş 4.800 | 5 × 6.000, ilki kapalı; Gecikmiş 0 |
| (b) | Aralık taksiti kapalı, 11 Aralık Gecikmiş 0 | 4 × 3.000 açık; Gecikmiş 3.000 |
| (c) | Son taksit 17.000, taksitlerin toplamı 41.000 (kart 36.000) | Son taksit 12.000, toplam 36.000 |

Borç üçünde de doğru.
- A (ÖNERİ): Üçü de düzelsin; son bir düzeltme, ardından yalnız bu farka bağımsız kontrol.
- B: Yalnız (a), kaporanın bozduğu, düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-92 · "Kalanın Tamamını Tahsil Et" kaporayı ikinci kez yazıyor
Uç durum değil. 30.000 TL'lik mutfak siparişi için 5.000 kapora alındı; teslimde kalan 25.000 nakit ödendi. Siparişten fatura açılıp Kalanın Tamamını Tahsil Et › Nakit'e basılınca kutuya 30.000 geliyor; kaydedilirse Kasa'ya 30.000 giriyor, müşteri 5.000 alacaklı çıkıyor. 2.5.7'de de avansı olan müşterinin faturasında düğme bütün tutarı yazıyor.
Serbest meslek makbuzunda ve alışta tedarikçiye verilen avansta da aynısı olur.
- A (ÖNERİ): Düğme, düşecek avansı çıkarıp 25.000 yazsın ("Kalan 25.000,00 TL; 5.000,00 TL avans düşülür"). Avansı olan her müşterinin faturasında böyle olsun.
- B: 30.000 yazsın ama yanında "Bu müşterinin 5.000,00 TL avansı var" diye uyarsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-83 · Faturada ürün değiştirilince önceki ürünün KDV oranı kalıyor
Uç durum değil. Satıra Ekmek (KDV %1) seçildi, sonra aynı satır Deterjan'a (200 TL; stok kartında KDV boş) çevrildi. Fatura 202 TL çıkıyor; boş satıra doğrudan Deterjan seçilince 240 TL (KDV %20). Teklifte de aynı.
- A (ÖNERİ): Yeni ürünün kartında KDV boşsa formun oranı (%20) gelsin; oranı siz elle seçtiyseniz dokunulmasın. (Fiyat bu sürümde böyle düzeldi: S-258-67 satır 2.)
- B: KDV boş kalsın, program seçtirmeden kaydetmesin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-51 · Siparişsiz satışta kapora — YANITLANDI: A
Faturada "Önce Avansı Düş" kutusu. Metni ve öbür şıklar: 2.5.8-TEKLIF-PLANI.md bölüm 8b.

**KULLANICININ YANITI: A**

### S-258-55 · Kaporası düşülmüş taksitli fatura sonradan değişirse — YANITLANDI: A
30.000 TL'lik faturadan 5.000 kapora düştü: 5 × 5.000. Müşteri ilk ayı (5.000) ödedi, sonra faturayı 36.000'e düzelttiniz. Toplam borç her şıkta 26.000.

- A (ÖNERİ): Kapora yine 5.000 sayılsın: 31.000 bölünür, 5 × 6.200; ilk aydan 1.200 kalır.
- B: O güne kadar ödenen her şey kapora sayılsın: 26.000 bölünür, 5 × 5.200; ödenmiş ilk ay yeniden borç görünür.
- C: Program her düzeltmede sorsun.

**KULLANICININ YANITI: A**

### S-258-44 · Kaporalı taksitli satış
Müşteri 30.000 TL'lik mutfak için 5.000 TL kapora verdi. Teslimde faturayı 5 taksit yapıyorsunuz. Bugünkü programla kart 5 × 6.000 oluyor, kapora ilk taksitten düşüyor: ilk ay 1.000, sonra 6.000'er.

- A (ÖNERİ): Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000.
- B: Bugünkü gibi: 5 × 6.000, kapora ilk taksitten düşer.
- C: Her faturada program sorsun.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 97: kapora sayılan para, fatura tarihine kadar (o gün dahil) alınmış paradır; Otomatik Dağıt sonradan ödenen taksiti avans saymaz. İki iadeden biri iptal edilince ya da küçültülünce kart, o iade hiç yazılmamış gibi olur. Kaporası silinmiş faturanın kartı kaporasız fatura gibi bölünür.
- Taksitleri silinmiş faturalı kart, cari tahsilatıyla kapanınca 2.5.7'deki gibi Aktif kalır ("Bitti" yazmaz).
- 92: düğme, bu belgeye kaydedilince GERÇEKTEN düşecek avansı çıkarır: eski borcu olan müşteride avansın önce eski borca giden kısmı çıkmaz. Serbest meslek makbuzunda ve alışta tedarikçiye verilmiş avansta da aynı. Yalnız düğmenin yazdığı tutar ve yanındaki cümle değişir; kapama kuralı değişmez.
- 83: ürün değişince KDV oranı da ürünle gelir; yeni ürünün kartında oran boşsa formun oranı gelir; kullanıcının elle seçtiği oran kalır. Yeni eklenen kalem önceki kalemin ürününden gelen oranı almaz. Fatura, teklif ve sipariş formunda aynı.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · siparişten gelen faturada kutu işaretli, siparişsizde işaretsiz gelir · "… eski borçlara sayıldı" yazısı bilgidir (56 = A) · parça parça faturada kuruş farkı (54 = A).
