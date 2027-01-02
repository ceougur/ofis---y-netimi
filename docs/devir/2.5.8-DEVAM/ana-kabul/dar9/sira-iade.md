# BAĞIMSIZ KONTROL — sira-iade: Aynı gün gelen para kendi faturasını kapatır; kilitten sonraki ikinci iade

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4 diff e8010c98f HEAD -- server/lib/obligation-queue.mjs server/lib/bank/doubtful-vat.mjs`
- Aynı dosyalardaki farkın bir kısmı öbür iki paketindir; hepsi okunur, derin inceleme bu paketin konusunadır.

## BU PAKETTEKİ SATIRLAR
- 133 ve 134 (bu turun kararları); 122 ve 125 dayandıkları onaylı kurallardır; 123 ve 135 böyle kalır

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: TEK YÖNLÜ müşteride (yalnız satılan ya da yalnız alınan) ÖNCEKİ ve ESKİ ağaçla hiçbir sayı ayrılmaz; ölçü 2: fatura listesi = kart = takvim = Vade Takip = hatırlatma; ölçü 3: açık yıl = kilitli = devredilmiş = kilidi kaldırılmış; ölçü 4: aynı işler farklı SAATTE ama aynı günde girilirse sonuç aynı mı · aynı günde: peşin satış, peşin alış, iki satış + bir alış, iki ödeme, kapora + taksitli satış, çek, kart / POS, Mahsup Et, Alacak Yaz, şüpheli, Gider Ödemesi, iade (faturadan, stoktan), geri yükleme, silme · iki faturalı tek kartta: yıl içinde bir, kilitten sonra bir ve iki iade, iadenin iptali, tutar düzeltmesi, eşit iki fatura

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-133 · Hem mal sattığınız hem mal aldığınız müşteri: aynı gün alınan / verilen para
**Uç durum değil.**
1. Peşin satış (2.5.7'de de var): 13 Eylül'de ondan 6.000'lik mal aldınız (vade 6 Ekim). 15 Ekim'de ona 3.000'lik mal sattınız, parasını aynı gün aldınız. 30 Ekim'de 8.000'lik daha sattınız (vade 20 Ocak). 4 Kasım'da 6.000 borcunuzu ödediniz. 25 Kasım'da Gecikmiş Borç 3.000 yazıyor; doğrusu 0.
2. Aynı gün iki ödeme (2.5.7'de doğruydu, 2.5.8 için yazdığım S-258-122 bozdu): ondan 5.000'lik iki alış (vade 15 ve 20 Ekim), ona 5.000'lik bir satış (vade 20 Ocak). 24 Ekim'de iki alışı iki ayrı ödemeyle kapattınız. 25 Kasım'da Gecikmiş 5.000 yazıyor; doğrusu 0.

Neden: 10.11.2026'daki iki kararınız (S97 ve S102 = A; ikisi de "uç durum" diye sorulmuştu): "aynı gün önce o günün kalemleri (iki yönde) netleşir, sonra o günün ödemeleri". Kararın örneği: aynı gün Borç 1.000, Alacak 300, tahsilat 1.000 → Alacak 0, müşterinin 300 avansı.

- A (ÖNERİ): Para, aynı gün gelse de önce kendi faturasını kapatsın. İki örnek de düzelir. Eski kararın örneğinde takvim de fatura listesi gibi 300'ü "ödenecek" gösterir (bugün liste 300 açık der, takvim göstermez; bakiye aynı).
- B: Yalnız bu iki örnek düzelsin; aynı gün karşılıklı iki fatura kesildiyse eski kararınız kalsın. Kalan yanlış: 20 Eylül'de ona 5.000 satış (vade 4 Aralık), ondan 8.000 alış, aynı gün 8.000 ödeme → 25 Kasım'da Gecikmiş 5.000 yazar, doğrusu 0 (2.5.7'de de böyle).
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-134 · İki faturası tek taksit kartında olan müşteriden biri yıl içinde, biri yıl kapanınca iki iade
**Uç durum değil. 2.5.7'de de var (orada fark daha büyük).** 250 (vade 5 Aralık) ve 350 (25 Ocak) iki fatura tek kartta, 25 Ocak'ta 600. Ayrı bir işi daha var: 600 (15 Aralık 300, 6 Şubat 300). 1 Ekim'de ilk faturadan 100'lük, yıl kilitlendikten ya da devredildikten sonra 10 Ocak'ta ikinci faturadan 300'lük mal geri geldi. 20 Ocak'ta Gecikmiş 250 yazıyor, doğrusu 300 (2.5.7'de 0). Kartlar 250 ve 550; doğrusu 200 ve 600.

- A (ÖNERİ): Düzelsin.
- B: Sonraki sürümde düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-122 · Hem alıp hem sattığınız esnafta ödenmiş fatura ya da taksit gecikmiş görünüyor
FREN SORUSU (iki yönlü iade ailesinin ikinci turu). Birinci ve üçüncü örnek iadeyle ilgisiz, eski hatalardır.

1. **İade yok. Uç durum değil.** 1 Eylül'de esnaf komşunuza 10.000 TL'lik mal sattınız (vade 1 Ekim). 5 Eylül'de ondan 12.000'lik mal aldınız (vade 30 Ekim). 10 Eylül'de ona 8.000'lik daha sattınız (vade 30 Kasım). O 15 Eylül'de 10.000 ödedi, siz 15 Ekim'de 12.000 ödediniz. Geriye yalnız 30 Kasım'da alacağınız 8.000 kaldı. Fatura listesi doğru: ilk fatura "Ödendi", ikincisi 8.000, vadesi gelmemiş. Ama müşteri kartı "Gecikmiş 8.000" diyor, Vade Takip ve takvim ödenmiş ilk faturayı gecikmiş gösteriyor; ödeme hatırlatması da 8.000 yazar. Bu, 10.11.2026'daki S95 = A kararının programda eksik kalmış yanıdır: tek satış + tek alışta doğru, iki satışta yanlış.
2. **İade var. Uç durum değil.** 16 Eylül'de ona 10.000'lik mal sattınız (vade 30 Eylül), 28 Eylül'de ondan 12.000'lik mal aldınız (vade 28 Ekim). O 3 Ekim'de, siz 4 Ekim'de (vadesinden önce) ödediniz. 11 Kasım'da 6.000'lik mal iade etti. Ödediğiniz alış faturası "Vadesi Geçti, 6.000 açık" oluyor; takvim, Vade Takip ve Açık Faturalar'da da çıkıyor. Siz iade ederseniz aynısı onun ödediği satış faturasında oluyor.
3. **Kaporalı taksit. Uç durum; 10.11.2026'da S109 = C ("böyle kalsın").** 1 Eylül'de ondan 6.000'lik mal aldınız. 5 Eylül'de o size 3.000 kapora verdi, 10 Eylül'de ona üç taksitle 9.000'lik mal sattınız (ilk taksit 10 Ekim). 20 Ekim'de 6.000 borcunuzu ödediniz. İlk taksit kaporayla ödenmiş; fatura listesi 6.000 açık diyor, doğru. Ama müşteri kartı "Gecikmiş 3.000" yazıyor, hatırlatma da 3.000 ister. S109 sorulurken örnekte yalnız hangi kalemin açık göründüğü vardı; müşteriden yanlış para istendiği yazılmamıştı.

- A (ÖNERİ): Üçü de düzelsin. Ödenmiş fatura ya da taksit hiçbir ekranda yeniden açılmasın; kart, takvim, Vade Takip ve hatırlatma fatura listesiyle aynı sayıyı versin. Güncellemeden sonra eski kayıtlarda da düzelir. İkinci örnekte ona olan 6.000 TL borcunuz bakiyede durur, takvimde ayrı satır olarak çıkmaz (bugün bütün müşterilerde böyle).
- B: İlk ikisi düzelsin, üçüncüsü uç durum, böyle kalsın.
- C: Üçü de böyle kalsın.

DENENDİ (ayrı kopya; bugünkü kodla yan yana):
- Bağımsız model (test/bagimsiz/cari; kodu görmeden, kararlardan yazılmış): 640 rastgele iki yönlü müşteri (16 tohum × 40; vadeli, faturasız iadeli, aynı gün çok hareketli), 25.392 denetim. Bugünkü program 30 müşteride ayrılıyor, düzeltilmişte ayrılık 0. Model üçüncü örneğin sınıfında (S109) susar; onun ölçüsü aşağıdaki ekran eşitliğidir.
- Fatura durumu (aynı işler üç müşteride: biri hem alır hem satar, biri yalnız alır, biri yalnız satar): 1.300 geçmiş, 14.988 okuma; düzelen 282, bozulan 0.
- Ekranlar arası eşitlik (fatura listesi ile takvim, kalem kalem; kartlı ve şüphelili geçmişler dahil): 14.805 okuma. Takvimin listeden fazla açık gösterdiği okuma 2.607'den 141'e iner; bozulan 0. Kalan 141'in hepsi S105 = A'nın sonucudur (gelen alış önce açık alış iadesinden, kalanı verilen avans dahil vade sırasıyla düşer). Üçüncü örnek düzelmezse (B) bu sayı 330 kalır ve bir okuma bugünkünden kötüleşir.
- Hız: 5.000 hareketli tek iki yönlü müşteride 0,2 → 0,3 sn.

**KULLANICININ YANITI: A**

### S-258-125 · Yıl kapandıktan sonra gelen iade, iki faturası tek taksit kartında olan müşteride
**Uç durum değil. 2.5.7'de de var.** Müşterinin 250 ve 350 TL'lik iki faturası tek kartta (25 Ocak'ta 600). Ayrı bir işi daha var: 600 (15 Aralık 300, 6 Şubat 300). Yıl kilitli ya da devredilmiş. 9 Ocak'ta 350'lik faturadan 200'lük mal geri geldi. 20 Ocak'ta Gecikmiş 100 görünüyor, doğrusu 300: iade kendi kartından değil öbür işin taksidinden düşüyor (kartlar 600 ve 400 kalıyor, doğrusu 400 ve 600). Kart tek faturadansa ya da yıl açıksa doğru.

- A (ÖNERİ): Düzelsin, tek tur.
- B: Sonraki sürümde düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-123 · Müşterinin elinizde iade alacağı dururken ikinci bir iade gelirse
**Uç durum.** 15 Eylül'de ona 10.000'lik mal sattınız, 5 Ekim'de parasını aldınız; 25 Eylül'de ondan 6.000'lik mal aldınız (vade 20 Kasım). 14 Ekim'de 9.000'lik peşin sattınız, 21 Ekim'de bunun 5.000'ini geri getirdi, parasını vermediniz. 6 Kasım'da 12.000'lik daha aldı, 5.000 alacağı ondan düştü. 10 Kasım'da siz ona 6.000 borcunuzu ödediniz. 25 Kasım'da ilk satıştan 9.000'lik mal daha iade etti. Ödediğiniz alış faturası yine "Vadesi Geçti, 2.000 açık" görünüyor; doğrusu "Ödendi". Bakiye doğru (−2.000). 2.5.7'de de böyle; 780 rastgele geçmişte iki kez çıktı.

- A: Bu da düzelsin (bir tur daha; ödeme penceresinin hesabı da birlikte değişir).
- B: Sonraki sürümde düzelsin.
- C (ÖNERİ): Uç durum, böyle kalsın.

**KULLANICININ YANITI: C**

### S-258-135 · Üç seyrek durum (ÖNERİ: böyle kalsın)
**Üçü de uç durum.** Üçünde de bakiye doğrudur.
1. Uç durum. İki faturası İKİ taksit kartına bölünmüş müşteriden yeni yılda gelen iade, öbür işin taksidinden düşer: 250 + 350 iki karta (25 Ocak 300, 25 Şubat 300), öbür iş 600 (15 Aralık 300, 6 Şubat 300); 10 Ocak'ta 350'lik mal geri geldi → 20 Ocak Gecikmiş 0, doğrusu 300. 2.5.7 ile aynı. Yıl açıkken doğru.
2. Uç durum. Ona satıp parasını aldığınız 12.000'lik mal var; ondan aldığınız 8.000'i ödediniz, 3.000'liğini geri verdiniz (o size 3.000 borçlu). Yeni yılda o da 6.000'lik mal geri getirdi, sonra 9.000'lik yeni satış yaptınız. Cari kartında ve Vade Takip'te 6.000, Faturalar listesinde bu satışın Kalan'ı 3.000 görünür (öbür 3.000, aldığınız malın iadesindendir). 2.5.7'de ikisi de 6.000'di. Yıl açıkken ikisi de 6.000.
3. Uç durum. Faturasız, stoktan yapılan iade müşterinin sonraki alışverişini aşarsa, ödenmiş bir alış faturanız takvimde küçük bir tutarla (örnekte 500) açık görünür. 2.5.7 ile aynı.

- A (ÖNERİ): Üçü de uç durum, böyle kalsın (BİLİNEN SINIR).
- B: Üçü de düzelsin.
- C: Yalnız 2. düzelsin.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın.
- 133 = A, 10.11.2026'daki S97 = A ve S102 = A'nın yerine geçer ("aynı gün önce o günün kalemleri netleşir, sonra o günün ödemeleri" artık geçerli değildir). S95, S96, S98, S99, S103 … S105 = A sürer; S106, S107, S108 = C.
- S-PG-3 = A: işaretli Gider Ödemesi önce o gün açık borcu kapatır.
- Yıl kilitliyken, faturaya bağlı tahsilatın çözdüğü netleşme de kilit günündeki ölçüye girer; yeni yıldaki iade açık yıldaki sonucu verir.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · 135'in üç durumu · S106, S107, S108 = C · borcu başka parayla kapanmış Mevcut Borç kartlı iki yönlü caride eski görünüm · takvimde ayrı satır olarak çıkmayan iade borcumuz.
