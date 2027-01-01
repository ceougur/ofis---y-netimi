# BAĞIMSIZ KONTROL — duzeltmeler: Beşinci kontrolün düzeltmeleri: tekrarlayan fatura, rapordaki ad, yurt dışı numara, Mizan düğmesi, kart satır no, yüksek karşıtlık

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h adbfd172c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 86b921c28 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h fa6749338 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h cfc4816d9 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 36d136a4a -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 00c938dcc -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h bb7d5bcf4 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 98, 94, 106, 103'ün beşinci kontrolde çıkan eksik yolları; 109 ve 110

## BAKILACAK YERLER (yön verir, sınırlamaz)
- aynı carinin iki farklı aylık işi, aynı adlı iki kalem, üç tekrar, tekrar + elle fatura, durdur / sürdür, iptal, devir + Devri Yenile, iki kez açılış (çift taslak çıkmamalı) · rapor: gizli sütun, adı değişen sütun, yinelenen numara, silinmiş satır, 2.000 notlu dosyanın süresi · bilinen Türk cep yazımlarının tümü (0532, +90 532, 90532, boşluk, tire, parantez, iki numara aynı hücrede) · kart satır numarası: silinen, eklenen, devreden taksit

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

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

### S-258-94 · Yıl devredilince tekrarlayan fatura sessizce duruyor (2.5.7'DE CANLI)
Uç durum değil. 10 Aralık'ta 5.000 TL'lik kira faturası kesip "her ay tekrarla" dediniz. Yıl devredilmezse 10 Ocak, 10 Şubat ve 10 Mart'ta taslak fatura kendiliğinden gelir. Yıl devredildiyse hiçbiri gelmez, program bunu söylemez; ön denetim "Şablon yeni yıla taslak olarak taşınır" diye yazar ama taşımaz.
Onaylı devir planında vardı ("Aktif tekrarlayan faturanın şablonu yeni yıla taşınır … şablonu bulunamayan tekrar pasife alınır + uyarı"), eksik yapılmış. İlk gerçek devirler bu ay 2.5.7 ile. O zamana kadarki yol: yeni yılda ilk faturayı elle kesip tekrarı yeniden kurmak.
- A (ÖNERİ): 2.5.8'de düzelsin: tekrar yeni yılda da sürsün. Güncelleme gelince devredilmiş programlarda da kaçan ayların taslakları kendiliğinden gelsin.
- B: 2.5.8 beklenmesin, yalnız bunun için küçük bir ara sürüm çıksın.
- C: Yeni yılda sürmesin; ön denetim "Yeni yılda yeniden kurun" desin.

**KULLANICININ YANITI: A**

### S-258-106 · Adı programda düzeltilen kişi raporda eski adıyla çıkıyor
Uç durum değil; yalnız yazı, sayı yok. Tablodaki "Ayşe Yılmz" adını programda "Ayşe Yılmaz" diye düzelttiniz; Kayıt Notları ve Görevler raporunda hâlâ "Ayşe Yılmz" yazıyor. 2.5.7'de de böyle.

- A (ÖNERİ): Düzelsin; raporda ekranda görünen ad yazsın.
- B: Böyle kalsın.
- C: Sonraki sürüme kalsın.

**KULLANICININ YANITI: A**

### S-258-103 · Yurt dışı telefonda sondaki not numaraya karışıyor (FREN SORUSU)
Uç durum: yalnız yurt dışı numaralarda. Türk numaraları doğru okunuyor. Birincisi, üçüncüsü ve dördüncüsü 2.5.7'de de var.

| Yazılan | Bugün | Doğrusu |
|---|---|---|
| Karta elle eklenen "+49 1512 3456789 (2)" | WhatsApp, sonuna 2 eklenmiş numaraya açılıyor | 49 1512 3456789 |
| "+43 664 123456 10+2" (daire notu) | sonuna 10 eklenmiş numara | 43 664 123456 |
| "+593 987 65 43 21 + 2 kişi" | bir Türk cep numarasına açılıyor | 593 987 65 43 21 |
| "+49 1512 345·6789" | son dört rakam atılıyor | numaranın tamamı ya da düğme hiç çıkmasın |
| Teklif kabulünde özel tireyle yazılmış telefon | başka müşteri "telefonu aynı" diye öneriliyor | önerilmesin |

- A (ÖNERİ): Son bir tur; beşi de düzelsin, program emin olamadığı yurt dışı numarada WhatsApp düğmesini göstermesin.
- B: Uç durum, böyle kalsın.
- C: Yurt dışı numarada rakamın dışında yazı varsa WhatsApp düğmesi hiç çıkmasın (en basit yol).

**KULLANICININ YANITI: A**

### S-258-109 · Yıl devrinden sonra cari kartında tutarı boş satır
Uç durum değil; 2.5.7'de de böyle. Yılı devrettiniz. Taksit kartı olan her müşterinin cari kartındaki Hareketler'de ve Tüm Cari Hareketleri raporunda "01.01.2027 · Açılış (devir) · Devir Açılışı" diye bir satır duruyor; borç ve alacak sütunu boş. Bakiye doğru, satır yalnız yer kaplıyor. Aynı satır taksit kartının kendi penceresinden bu sürümde kaldırıldı.

- A (ÖNERİ): Cari kartında ve raporda da görünmesin. Toplam ve bakiye değişmez.
- B: Böyle kalsın.
- C: Kalsın, ama yanında ne olduğu yazsın ("Taksit kartı yeni yıla taşındı").

**KULLANICININ YANITI: A**

### S-258-110 · Windows'ta Yüksek Karşıtlık açıkken pencerelerin arkası görünüyor
KAYNAK: kullanıcı 01.01.2027 12.31 TSİ, AYNEN: "bu ekran görüntüsüne bakınca diğer ekran kartları ile uyumsuz görünüyor," (kare: Raporlar › Bilanço, sınama karesi 07-karsitlik-bilanco). Yazıldı 01.01.2027 12.37 TSİ; karşılaştırma görüntüsü kullanıcıya gönderildi.
BULUNAN: kare olağan görünüm değildir; Windows'un Yüksek Karşıtlık ayarı (az görenler için siyah-beyaz görünüm) açıkmış gibi çekilmiştir. Dokuz pencere (Raporlar, Cari Kartı, Faturalar, Taksitler, Banka, Stok, Çek/Senet, Teklif, Kasa) iki görünümde de ölçüldü: olağan görünümde dokuzu da aynı beyaz kart, Yüksek Karşıtlık'ta dokuzu da aynı siyah-beyaz kart. Rapor penceresi öbürlerinden ayrılmıyor.
KUSUR: o ayar açıkken BÜTÜN pencerelerin zemini saydam kalıyor; arkadaki sayfa bulanık görünüp okumayı zorlaştırıyor. 2.5.7'de de böyle.
Uç durum: yalnız Windows'ta bu ayarı açan bilgisayarda olur.

- A (ÖNERİ): O ayar açıkken de pencerenin zemini dolu olsun, arkası görünmesin. Olağan görünüm hiç değişmez.
- B: Uç durum, böyle kalsın.
- C: Windows'un ayarı ne olursa olsun program hep kendi renkleriyle görünsün (az gören kullanıcının siyah-beyaz görünümü programda çalışmaz).

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 98: devredilmiş dosyada elle yeniden kurulan tekrar eskisiyle bire bir eşleştirilir: önce eskinin son belgesinden kurulan, sonra kalemleri aynı olan, sonra bütün kalemlerini taşıyan; hangisi olduğu belli değilse hiçbiri durmaz. Kalemin adından ay ve yıl atılır. Durdurulup ya da faturası iptal edilip yeniden kurulan aynı iş tek iştir.
- 106: kişinin adı, ekranda o satırda görünen addır; kişi ilk iki hücrede değilse "kimlik · kişi" yazılır.
- 103: nerede bittiği belli olmayan yurt dışı numarada WhatsApp düğmesi çıkmaz; Türk cep numarası her yazımda tanınır (önünde sabit hat, T.C. no ya da sıra no olsa da). Programın müşterilerinin yurt dışı numarayla işi azdır (kullanıcı): bu konuda yalnız YANLIŞ kişiye giden düğme ya da kaybolan Türk numarası bulgudur.
- 109: tutarı boş açılış satırı kartta ve raporda görünmez, toplam ve bakiye değişmez. 110: yalnız Windows Yüksek Karşıtlık açıkken.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · kalemin adı değişmiş, aralığı farklı ya da iki faturaya bölünmüş tekrarın eskisi durmaz · ofis Ocak'ı hiç kesmemişse Ocak taslağı da gelmez · Belgeler ve Kayıt Tahsilatları raporunun saklanmış adı · "+"sız yurt dışı numara · karta önceden eklenmiş notlu numara.
