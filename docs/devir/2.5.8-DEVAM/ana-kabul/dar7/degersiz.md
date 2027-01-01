# BAĞIMSIZ KONTROL — degersiz: Şüpheli alacaktan çıkarılan, tutarı faturaya eşit olan ve stoktan iade edilen Değersiz

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 02f877f51 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 12a3b5a9e -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h a0ab91c04 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 8cf2542c4 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h fb5f6ae1d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 0d596b517 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 96e2d61ef -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 112, 116, 120 (50, 27, 28 ve 99 dayandıkları onaylı kurallardır; 28'in iki örneği 120 ile değişti)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- müşteri: tek fatura, iki eşit fatura, üç fatura, fatura + Borç Yaz, taksitli, avanslı, iki kayıtlı, biri çıkarılmış · sıra: Al → Çıkar → Al; Al → yeni fatura → Değersiz; Değersiz → sil → geri yükle → yeniden yaz; kısmi + kısmi · KDV payının tutarı ve nedeni (pencere, satır, mizan 191) · stoktan satış + Değersiz + stoktan iade (kısmi, tam, iki satış, başka ürün, silme, geri yükleme) · devredilmiş yıl, kilitli dönem, Devri Yenile, yedekten dönüş · Yaşlandırma ve Gecikmiş aynı borcu mu söylüyor

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-112 · Değersiz yazılan tutar yanlış faturadan düşüyor: önce çıkar, sonra yaz
Uç durum değil. Mehmet Bey'in icradaki iki faturası var: 1.200 (vadesi 15 Kasım) ve 1.100 (vadesi 15 Şubat, KDV'si 100). 1.200 için anlaştınız, şüpheliden çıkardınız; sonra 1.100'ü Değersiz yazdınız. Program 1.100'ü öbür faturadan düşüyor: Gecikmiş 100 (doğrusu 1.200), KDV payı 0 (doğrusu 100). S-258-50'de tersi sıra düzelmişti (önce değersiz, sonra çıkar); bu sıra eksik kaldı. Değersiz yazılmış faturaya iade girerken programın yazdığı üç adımı izleyince de aynısı oluyor.

- A (ÖNERİ): Bu sırada da kendi faturasından düşsün; program size soru sormaz.
- B: Değersiz yazarken hangi fatura olduğunu sorsun.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-116 · Stoktan açık hesap satış değersiz yazıldıktan sonra mal geri gelirse
Uç durum. Stoktan 1.200'lük açık hesap satışı Değersiz yazdınız; müşterinin ayrıca 5.000 borcu var. Malın yarısı geri geldi, stok kartından Müşteri İadesi girdiniz: borç 4.400'e iniyor, doğrusu 5.000. Faturalı satışta program duruyor ve yolu yazıyor.

- A (ÖNERİ): Stokta da dursun ve aynı yolu yazsın.
- B: Uyarsın; Yine de Kaydet denirse alsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-120 · İki faturadan yalnız biri şüpheliye alınıp Değersiz yazılınca
Uç durum değil. FREN SORUSU (Değersiz ailesi: S-258-112 son turdu). Mehmet Bey'in vadesi geçmiş iki faturası var: 1.200 (KDV'si 200) ve 1.100 (KDV'si 100). Yalnız 1.100'lüğü icraya verdiniz, sonra Değersiz yazdınız. Program tutarı öbür faturadan düşüyor: 1.200'lükte 100 kalıyor, 1.100'lük hâlâ açık görünüyor; indirilecek KDV 183,33 öneriliyor, doğrusu 100. 2.5.7'de de böyle. S-258-112'de düzelen, kayıtlardan biri önce şüpheliden çıkarılmışsa olan hâldi.

- A (ÖNERİ): Son bir tur. Şüpheliye alınan tutar bir faturanın açığına kuruşu kuruşuna eşitse Değersiz yazılınca hep o faturadan düşsün; KDV de onun KDV'si olsun. Program soru sormaz. Güncellemeden sonra yazdıklarınızda geçerli olur.
- B: Değersiz yazarken hangi fatura olduğunu sorsun.
- C: Böyle kalsın.

DENENDİ: A ile sekiz örneğin sekizi doğru ve kod sadeleşiyor. A seçilirse S-258-28'de onayladığınız iki örneğin sonucu değişir: kaydı silip yeniden aldıysanız 583 yerine 1.000, öbür kayıtta 917 yerine 500 önerir (toplam yine 1.500); şüpheliden sonra eski tarihli borç girdiyseniz susmak yerine doğru tutarı (1.500) önerir. Kayıt şüphelide BEKLERKEN Gecikmiş bugünkü gibi hesaplanır: vadesi gelmemiş fatura şüpheliye alınmışsa beklerken Gecikmiş eksik görünür (1.200 yerine 100; uç durum, BİLİNEN SINIR), Değersiz yazılınca düzelir. İki kayıt da şüphelideyken faturadan iade girilmişse kaydın tutarı kendiliğinden düşmez: faturalar doğru görünür, kayıtta kalan iade kadar tutar Şüpheliden Çıkar'la kapatılana dek Gecikmiş eksiktir (1.200 yerine 650; uç durum, BİLİNEN SINIR).

**KULLANICININ YANITI: A**

### S-258-50 · Değersiz yazdığınız tutar öbür faturadan düşüyor
Mehmet Bey'in icradaki iki faturası var: 1.200 (vadesi 15 Kasım) ve 1.100 (vadesi 15 Şubat). 1.100'den umudu kesip Değersiz yazdınız; 1.200 için anlaştınız, şüpheliden çıkardınız. Program 1.200'lük faturanın kalanını 100 gösteriyor, değersiz yazdığınızı hâlâ 1.100 açık sayıyor. Gecikmiş borç ve WhatsApp hatırlatması 1.200 yerine 100 oluyor. Toplam borç (1.200) doğru.

- A (ÖNERİ): Değersiz yazılan tutar kendi faturasından düşsün: kalanlar 1.200 ve 0, gecikmiş 1.200. Güncellemeden sonra yazdıklarınızda geçerli olur, eskiler değişmez.
- B: Hesap kalsın; faturada "bu tutar öbür faturanın değersizi" yazsın. Gecikmiş 100 kalır.
- C: Uç durum, böyle kalsın; para gelince iki fatura da kapanıyor.

**KULLANICININ YANITI: A**

### S-258-27 · Değersiz yazılmış faturadan mal geri gelirse
1.200 TL'lik faturayı (200'ü KDV) tahsil edemeyip Değersiz yazdınız. Müşterinin ayrıca 5.000 TL borcu var. Sonra malın yarısı (600 TL) geri geldi. Program iadeyi alıyor; borç 5.000 yerine 4.400, indirilen KDV 200 yerine 300 oluyor. Müşterinin başka borcu olmasaydı program durdurup ne yapacağınızı yazıyordu.

- A (ÖNERİ): Başka borç varken de dursun ve yolu yazsın: Değersiz satırını silin, iadeyi girin, kalanı yeniden yazın. Bedeli: faturanın küçük bir kısmı Değersiz yazılmışken de iade, iptal ve tutar düşürme bu üç adımı ister.
- B: Uyarsın; Yine de Kaydet denirse bugünkü gibi alsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-28 · Değersiz yazarken önerilen KDV payı
Davalık müşterinin iki faturası var: 6.000 (KDV'si 1.000) ve 5.500 (KDV'si 500). İki durumda program, KDV payını beklediğiniz gibi önermiyor.

| Ne zaman | Bugün | Önerim |
|---|---|---|
| Unutulmuş, eski tarihli 5.000 TL borcunu sonradan girdiniz; şimdi 11.500'ü değersiz yazıyorsunuz | 1.045 öneriyor, doğrusu 1.500 | Tutar önermesin, nedenini yazsın; payı müşavirinizle siz girin |
| İlk faturanın şüpheli kaydını silip yeniden aldınız; şimdi 6.000'i değersiz yazıyorsunuz | 583 öneriyor, öbürü için 917 önerecek; toplam 1.500 doğru | Payın hangi faturadan ne kadar geldiğini pencerede yazsın |

- A (ÖNERİ): İkisi de önerdiğim gibi olsun.
- B: Program doğru tutarı kendisi bulsun. Daha büyük iş; Şüpheli Alacağa Al her seferinde hangi fatura olduğunu sorar.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-99 · Değersiz yazılmış borç silinebiliyor, müşterinin öbür borcu azalıyor
Uç durum değil; 2.5.7'de de böyle. 1.200 TL faturasız Borç Yaz ile girilmiş, ödenmemiş, değersiz yazılmış; müşterinin ayrıca 5.000 borcu var. 1.200'lük Borç Yaz satırı silinince borç 5.000 yerine 3.800 görünüyor (600'e düşürülürse 4.400).

- A (ÖNERİ): Faturadaki gibi dursun ve yolu yazsın: "Önce Değersiz satırını silin, sonra bu borcu silin ya da düşürün."
- B: Uyarsın; "Yine de Sil" denirse silsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 112: şüpheliye hangi borcun alındığı, kayıt alınırken saklanır (göç 72'nin ikinci alanı). 2.5.8'den önce alınmış kayıtta başka kayıt alınırken ya da çıkarılırken yazılır. Çıkarılan borcu açık kalan kayıt tutamaz; kayıttan sonra kartlanan borç da o kaydındır.
- 120: şüpheliye alınan tutar bir faturanın açığına kuruşu kuruşuna eşitse o fatura kaydın kendi borcudur; birkaç faturanın toplamına eşitse de belli sayılır. Tutar hem tek faturaya hem en eski borçların toplamına eşitse tek fatura seçilir. Kayıttan SONRA kesilen eşit tutarlı fatura kaydın sayılmaz. Çıkarılmış kayıt borcunu sonra alınan kayda karşı tutmaz. Güncellemeden sonra yazılanlarda geçerlidir; 2.5.7'de yazılmış satırda hiçbir sayı değişmez.
- 28'in değişen örnekleri: 583 yerine 1.000, 917 yerine 500; sonradan eski tarihli borç girilince susmak yerine 1.500.
- 116: değersiz yazılmış stok satışında stoktan Müşteri İadesi de durur ve aynı üç adımı yazar. İade önce değersiz yazılmamış satıştan sayılır; faturası değersiz yazılmış malın stoktan iadesi de durur.
- "Kısmî" ve "Çıkarılan Aynı Oran" yazımlarında KDV payı artık yazılır.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · tutarı hiçbir faturaya eşit olmayan iki kayıt (bugünkü gibi) · 2.5.7'nin dökümsüz satırı (koruma ve döküm yok) · kayıt şüphelide BEKLERKEN Gecikmiş (bugünkü gibi) · iki kayıt şüphelideyken girilen iadenin kaydın tutarını düşürmemesi · iadeyle aynı gün şüpheliye alınan borcun o gün değersiz yazılamaması · değersiz olmayan ikinci satışın iadeden sonra silinmesi · peşin satılmış malın açık hesaba iadesi.
