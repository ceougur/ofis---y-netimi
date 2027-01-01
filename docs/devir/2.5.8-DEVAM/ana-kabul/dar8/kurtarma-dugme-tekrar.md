# BAĞIMSIZ KONTROL — kurtarma-dugme-tekrar: Silineni Kurtarma'nın altı eksiği; geri dönen bağlı tahsilat; Kalanın Tamamını düğmesi; tekrarlayan fatura; rapordaki ad

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 940d6394a -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 3d07ce8c9 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac diff 86b9a910d b3534cdf2 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 4f8988101 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 73337f98b -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 86b9a910d -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 31 ve 32'nin altıncı kontrolde çıkan eksik yerleri, 127, 124, 132, 130, 106'nın eksiği (92, 111 ve 98 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- kurtarma ölçüsü: sil + geri yükle ikizi hiç silinmemişle aynı (bakiye, Gecikmiş, kart, kasa, mahsup, KDV); tek tek ve toplu; iki kez; yarıda ret; yetkisiz kullanıcı · düğme: müşteri, tedarikçi; aynı gün ödeyen, avanslı, alacaklı, Mahsup Et'li, taksitli; yeni, taslak, Düzenle, siparişten; yazılan tutarla belge kapanıyor mu, bakiye 0 mı · tekrar: iki ve üç iş, birleşik, aynı ad, boş açıklama, taslaktan kurulan, zincir, iptal; her ay tek taslak, öbür işin taslağı kaybolmuyor · rapor: banka sütunlu, yalnız Adı, Adı + Soyadı ayrı tablo

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-31 · Silinen kaydedilmiş fatura nasıl dönsün?
Ali'ye 1 Ekim'de 12.000 TL'lik satış yaptınız: 10 masa, 2.000 peşin, kalanı 5 taksit. Faturayı yanlışlıkla silip geri yüklediniz. Bugün "İptal Edildi" olarak döner: borç, kasa, stok ve taksitler geri gelmez.

- A (ÖNERİ): Kendi numarası ve tarihiyle, bütün etkileriyle dönsün. Engel varsa (dönem kilitli, numara başka faturada, o ayın KDV'si mahsup edilmiş) program nedenini yazsın.
- B: Taslak olarak dönsün; bakıp Kaydet deyin, yeni numara alsın.
- C: Böyle kalsın. (Hangisi olursa olsun, bu sürümden önce silinmiş faturalar bugünkü gibi döner.)

**KULLANICININ YANITI: A**

### S-258-32 · Birlikte silinenlerden biri dönemezse?
Yıldız Toptan'ın 4.000, 2.500 ve 1.500 TL'lik üç alış faturasını birlikte sildiniz, 2.500'lüğü yeniden girdiniz. Şimdi Hepsini Geri Yükle'ye bastınız.

- A (ÖNERİ): Dönebilenler dönsün (4.000 ve 1.500); dönemeyenin yanında nedeni yazsın.
- B: Biri dönemiyorsa hiçbiri dönmesin.
- C: Toplu düğme olmasın, bugünkü gibi tek tek yüklensin.

**KULLANICININ YANITI: A**

### S-258-127 · Silinen bağlı tahsilatın yıl sonu devrinden sonra geri yüklenmesi
**Uç durum. 2.5.7'de de var.** Müşterinin 500 (vade 10 Aralık) ve 1.000 (vade 10 Mart) iki faturası açık. 4 Ocak'ta 400 alındı, Kapatılacak Fatura olarak ikincisi seçildi; kayıt aynı gün silindi, 6 Ocak'ta yıl devredildi, sonra geri yüklendi. Gecikmiş 100, doğrusu 500: para eski faturaya gidiyor. Program "faturaya bağlanmadı" diye yazıyor.

- A (ÖNERİ): Düzelsin; fatura yeni yıla açık geçtiyse bağ kurulsun.
- B: Sonraki sürümde düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-124 · Borcunu bugün ödeyen müşteriye aynı gün yeni satış
**Uç durum değil. 2.5.7'de doğruydu, 2.5.8 için yazdığım S-258-92 bozdu.** Müşterinin 25 Kasım vadeli 3.000 TL borcu var. 5 Kasım'da gelip 3.000'i ödedi, aynı gün 1.000 TL'lik mal aldı. "Kalanın Tamamını Tahsil Et" 0 yazıyor ("avansı karşılıyor"); doğrusu 1.000. Öyle kaydedilirse 1.000 Kasa'ya girmez, müşteri borçlu kalır. Taksitli müşteride de aynı (12 taksidin birini bugün ödeyip 800'lük mal alınca 0 yazıyor).

- A (ÖNERİ): Düzelsin; borcunu kapatan para avans sayılmasın. Bedeli: süren taksidi olan müşteri yeni işin kaporasını faturayla AYNI gün verirse düğme kaporayı düşmez (30.000 yazar, 25.000'i siz yazarsınız); kaporayı bir gün önce verdiğinde bugün de böyledir.
- B: Aynı; yanında "bugün alınan 5.000 bu satışın kaporasıysa düşün" notu da çıksın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-132 · Alışla Mahsup Et yapılmış fatura Düzenle'de
**Uç durum. 2.5.7'de de var.** 30.000'lik satışın 4.000'i aynı firmadan alışla mahsup edildi, Kalan 26.000. Fatura Düzenle'de açılıp "Kalanın Tamamını Tahsil Et" denince 30.000 yazıyor; doğrusu 26.000.

- A (ÖNERİ): Düzelsin (hazır, bd3673203).
- B: Sonraki sürümde düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-92 · "Kalanın Tamamını Tahsil Et" kaporayı ikinci kez yazıyor
Uç durum değil. 30.000 TL'lik mutfak siparişi için 5.000 kapora alındı; teslimde kalan 25.000 nakit ödendi. Siparişten fatura açılıp Kalanın Tamamını Tahsil Et › Nakit'e basılınca kutuya 30.000 geliyor; kaydedilirse Kasa'ya 30.000 giriyor, müşteri 5.000 alacaklı çıkıyor. 2.5.7'de de avansı olan müşterinin faturasında düğme bütün tutarı yazıyor.
Serbest meslek makbuzunda ve alışta tedarikçiye verilen avansta da aynısı olur.
- A (ÖNERİ): Düğme, düşecek avansı çıkarıp 25.000 yazsın ("Kalan 25.000,00 TL; 5.000,00 TL avans düşülür"). Avansı olan her müşterinin faturasında böyle olsun.
- B: 30.000 yazsın ama yanında "Bu müşterinin 5.000,00 TL avansı var" diye uyarsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-111 · Eski programdan alacaklı gelen müşteride "Kalanın Tamamını Tahsil Et"
Uç durum değil. Ayşe Hanım'ın açılışta 5.000 TL alacağı var. 30.000 TL'lik fatura kesip Kalanın Tamamını Tahsil Et › Nakit dediniz. Program 30.000 yazıyor; müşteriden 25.000 aldıysanız Kasa 5.000 fazla çıkar. Alacak Yaz yapılmış müşteride ve avans verilmiş tedarikçide de böyle.

- A (ÖNERİ): 25.000 yazsın, yanında "5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et" desin.
- B: 30.000 yazsın, altında uyarsın (faturadaki Tahsilat Ekle penceresi böyle).
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-130 · Tekrarlayan fatura: eskisinin durması gereken dört hâl
**Uç durum; bir kerelik geçiş** (yılını 2.5.5–2.5.7 ile devretmiş ve eskiden Tekrarla kurmuş ofis). Yalnız TASLAK gelir ya da gelmez; kesmeden borç yazılmaz. FREN: ailenin iki turu doldu.

| # | Örnek | Bugün | Doğrusu |
|---|---|---|---|
| 1 | Kira ve Aidat ayrı ayrı tekrarlanıyordu; yeni yılda tek faturada birleştirilip yeniden Tekrarla dendi | Her ay üç taslak (500, 5.000 ve 6.600) | Yalnız 6.600 |
| 2 | Aynı müşteride iki "Araç Kirası"; birinin açıklaması boş, öbürününki "Plaka 2". Plaka 2 yenilendi | Plaka 2 için iki taslak | Bir taslak |
| 3 | Aynı müşterinin iki dairesi de "Kira"; birincisi yenilendi, onun taslağına bir kez daha Tekrarla dendi | İkinci dairenin kira taslağı hiç gelmiyor | Gelsin |
| 4 | Ahmet'in Ocak kira taslağı Mehmet'in faturasına çevrilip kesildi, Tekrarla dendi | Ahmet'in kirası duruyor, uyarıda Mehmet yazıyor | Ahmet'inki sürsün |

- A (ÖNERİ): Dördü de düzelsin, tek tur; para hesabına dokunmaz.
- B: Yalnız 4 (yanlış kişi) düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-98 · Devirden sonra elle yeniden kurulan tekrar: her ay iki taslak
Uç durum değil. Kiracıya 10 Aralık'ta 5.000 TL kira kesilip Tekrarla denmiş; 5 Ocak'ta 2.5.7 ile yıl sonu devri yapılmış, tekrar durmuş. 10 Ocak'ta 6.000 TL'lik fatura elle kesilip Tekrarla'ya yeniden basılmış. 2.5.8'e geçince eski tekrar da uyanıyor.

| | 2.5.7 | 2.5.8 (bugünkü hâli) |
|---|---|---|
| 10 Şubat taslağı | 6.000 | 5.000 ve 6.000 |
| 10 Mart taslağı | 6.000 | 5.000 ve 6.000 |
| 10 Ocak taslağı | – | 5.000 (Ocak zaten elle kesilmişti) |

- A (ÖNERİ): Aynı müşteride aynı kalem için devirden sonra kurulmuş bir tekrar varsa eskisi çalışmasın; program bir kez söylesin ("… için eski tekrar durduruldu, yenisi sürüyor"). Yanlışlıkla durduysa faturadan yeniden başlatılır.
- B: Böyle kalsın; fazla taslağı ofis silsin.
- C: Program sorsun: "Bu müşteride iki tekrar var, hangisi sürsün?"

**KULLANICININ YANITI: A**

### S-258-106 · Adı programda düzeltilen kişi raporda eski adıyla çıkıyor
Uç durum değil; yalnız yazı, sayı yok. Tablodaki "Ayşe Yılmz" adını programda "Ayşe Yılmaz" diye düzelttiniz; Kayıt Notları ve Görevler raporunda hâlâ "Ayşe Yılmz" yazıyor. 2.5.7'de de böyle.

- A (ÖNERİ): Düzelsin; raporda ekranda görünen ad yazsın.
- B: Böyle kalsın.
- C: Sonraki sürüme kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin. (Bu söz 130 ve 98 için.)
- Kurtarma: içine girdiği Mevcut Borç kartı eski hâline dönemeyen fatura kendiliğinden değil SORULARAK kartsız döner · iade belgesi için bu soru yoktur · iki faturası da silinmiş mahsup ikinci dönen faturayla kurulur · karşı belge arada bağlı çek / senetle ödendiyse mahsup kurulmaz ve söylenir · Hepsini Geri Yükle 200'lük parçalarla gider.
- 127: bağ yalnız yeni yıla AÇIK geçen faturaya kurulur; kapanmışta kurulmaz ve nedeni yazar.
- 124: borcunu kapatan para avans sayılmaz. Kabul edilmiş bedel: süren taksidi olan müşteri yeni işin kaporasını faturayla AYNI gün verirse düğme kaporayı düşmez.
- Avans ya da alacak kalanın tamamını karşılıyorsa düğme yol sormaz, "Kalan tutar yok: … düşüldü." yazar.
- 130: yeninin her kalemi bir eskiyi karşılar (birleşik faturada iki eski de durur); adı, açıklaması ve ürünü bire bir aynı olan önce eşlenir; süren tekrarın hazırladığı belgeye yeniden Tekrarla denmesi ikinci bir iş değildir; taslağı başka cariye çevrilen iş sürer; hangisi olduğu belli değilse hiçbiri durmaz.
- 106: kişi sütunu tablonun kendi sütunlarından seçilir.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · 129 (indirimli taksitli satıştan kısmi iade) · 131 ("5- 0532 …" biçiminde telefon) · türü "Diğer" olan carinin alacağı düğmede düşülmez · geri yüklenen iade geri ödemesinin bağı · silinmişken devri yenilenen Ocak iadesi · kalemin adı değişmiş, aralığı farklı ya da iki faturaya bölünmüş tekrar.
