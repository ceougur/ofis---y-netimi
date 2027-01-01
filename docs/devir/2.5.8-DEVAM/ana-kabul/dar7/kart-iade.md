# BAĞIMSIZ KONTROL — kart-iade: Sonradan büyüyen borcun taksit kartı; kilitli yılda iade; geri yüklenen kart

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h c1d3d2fd2 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h a67e00f84 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 2aea7eae2 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h c248487ed -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 41a4dedc3 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h b7ebe93da -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h c1da172b1 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 94f4ece08 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 113 (iki satır), 114'ün birinci örneği, 100 ve 81'in beşinci kontrolde çıkan eksik yolları (77 dayandıkları onaylı kuraldır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı + kart dışındaki borç = bakiye; ölçü 2: büyüt → geri al ikizi hiç yapılmamışla aynı; ölçü 3: TEK KARTLI ve kilitsiz müşteride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz · büyütme yolları: fatura Düzenle, Borç Yaz düzeltme, stok satışı düzeltme, kartın kendi Toplam'ı, Mevcut Borç kartı, kısmen taksitli kart · sonra iade, tahsilat (karttan / cariden), Mahsup Et, indirim, çek, silme, geri yükleme · kilit 31.12, yıl devri, Devri Yenile, kilidin kalkması

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin.
- 113: karttaki borç sonradan büyürse artan kısım karta girmez, faturanın kendi vadesiyle ayrı durur; artış geri alınınca kart eski hâline döner. Kartı açarken var olan borcun tutarı kartla birlikte saklanır; 2.5.8'den önceki büyümeler bilinmez. Yalnız BÜYÜYEN borçta sonraki iadeler yeniden paylaştırılmaz (77 geri alınan kayıt içindir).
- 114: yalnız BİRİNCİ örnek düzeltildi (yıl kilitliyken yazılan iade, iadeden ÖNCE kaydedilmiş bağsız paranın kapattığı taksiti başka işe kaydırmaz; ölçü kayıt anıdır). İkinci ve üçüncü örnek uç durumdur, böyle kalır. Para, Alacak Yaz, stoktan iade ve başka iadenin artanı aynı sayılır.
- Kilit DURURKEN kartın Tutar'ı küçülmez (KS41-2 = B), yalnız Kalan'ı kendi işinden düşer.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · aynı faturada art arda Düzenle ya da artırılmış faturaya iade (S245 = C) · karttan önce yazılmış Mahsup Et'in artıştan sonra önce kart dışındaki kısmı kapatması · iki kartından biri stoktan iadeyle sıfırlanmış iş · iade + iki ayrı borcun büyümesi + birinin geri alınması.
