# BAĞIMSIZ KONTROL — ekran: Fatura formu, ciro çeki, Kayda Git, iptal penceresi, telefon özeti: ikinci düzeltme

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 449f4adcf -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 4ac270e4c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h e93e533ab -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni show --format=%h 06c94ce19 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 16'nın ciro çeki ve iptal yazısı satırları · 57'nin tarih ve ürün satırları · 67'nin 1., 2. ve 5. satırı

## BAKILACAK YERLER (yön verir, sınırlamaz)
- insan hızında yazım, Tab, Enter, fare, barkod, yavaş ve sırası karışan yanıt; miktarın üstüne yazma; satır sil + ekle · ciro: taslak, Düzenle, cari değişimi, başka faturada kullanılmış çek, silinen çek, iki kişi aynı anda · Kayda Git'i çağıran HER yer: adı değişmiş, taşınmış, silinmiş kişi · iptal ve silme pencerelerinin söylediği ay ve tutar gerçekle aynı mı · telefon özeti: kapanışta tahsilat, iki şirket, internet yok, yükleme sürerken ikinci kayıt

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-16 · Yanıltan 26 küçük yazı ve davranış
Örnekler: havaleyle sattığınız malda "Kasa'ya tahsil edildi" yazıyor. Çekin tutarını düzeltince müşteriye verdiğiniz 1 numaralı makbuz programda 2 oluyor. Zilde ödeme sözü günü "vade" diye görünüyor. Hiçbiri borcu ya da bakiyeyi değiştirmiyor.

Yalnız yazı (13):
1. Havaleyle satılan malda "Kasa'ya tahsil edildi" yazıyor; ödeme yolunu yazacak.
2. Mahsup edilen alış faturasında karşı faturanın yerine kendi numarası yazıyor.
3. Büyük Defter'in Kasa satırında kimin parası olduğu yazmıyor.
4. KDV Özeti'nin belge sayısı iptal edilen faturayı iki kez sayıyor; tutarlar doğru.
5. Çek / Senet listesinin alt toplamı alınan çekle verileni birlikte topluyor; ikisi ayrı yazacak.
6. Zilde ödeme sözü günü "vade" diye yazıyor.
7. Fatura silme penceresi numaranın geri verileceğini söylüyor; oysa verilmiyor.
8. İptal Et ipucu, Ana Defter'e ters kayıt yazıldığını söylemiyor.
9. Toplu İptal penceresi de aynısını söylemiyor.
10. Faturayla gelen çeki değiştirmek isterseniz "faturayı iptal edin" diyor; faturanın Düzenle'si yeterli.
11. Kasa eksiye düşünce "başka bir kasadan" diyor; oysa tek Kasa var.
12. Banka hesabını pasife alırken adı verilen düğme ekranda yok; doğru yolu yazacak.
13. Birleşik Rapor'daki Cari Alacak, eldeki çekleri de içeriyor; adında yazacak.

Küçük davranış (13):
1. Ciro çekiyle ödenmiş alışı Düzenle'de açınca çek görünmüyor, Kalan fazla yazıyor.
2. Çekin tutarı düzeltilince müşteriye verilmiş makbuzun numarası değişiyor.
3. Alışa sonradan ciro çeki ekleyen kişinin yerine faturayı ilk yazanın adı çıkıyor.
4. Transferde yanlış girilen valör silinemiyor.
5. Kapatılmış taksit kartına sayılmış senet, Düzenle'de sayılmamış görünüyor.
6. Kredi taksitinde ödeyen hesap olarak başka bankanın hesabı geliyor; kredinin bankası gelecek.
7. "Boş bırakılamaz" uyarısı, kutu dolduktan sonra da duruyor.
8. Sonunda boşluk olan kendi görüşme notunuz "başkası değiştirdi" diye soruluyor.
9. Not iki kez çakışınca hangi kişinin notu olduğu yazmıyor.
10. Formüllü hücreye elle değer yazınca gereksiz yere "siz bakarken değişti" diye soruluyor.
11. Excel'den yüklenen cariler, eski arama açık kaldığı için listede görünmüyor.
12. 8 haneli telefon uyarısız kaydediliyor; yine kaydedecek, eksik olabileceğini söyleyecek.
13. Kayda bağlanacak kişi aranırken aynı adlı iki kişi ayırt edilmiyor (telefonu da yazacak); WhatsApp gönderim hatası Destek Dosyası'na girmiyor.

- A (ÖNERİ): 26'sı da düzelsin.
- B: Yalnız yazılar (13).
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-48 · Yanlış kişiyi gösteren iki durum
İkisini de ekranda denedim. Para doğru; açılan kayıt ya da belgedeki ad yanlış.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| Tablonuzun iki sekmesinde de 2026/40 var: birinde Lale Uz, öbüründe Can Ak. Can Ak'ın cari kartında Kayda Git'e bastınız | Lale Uz'un kaydı açılıyor; oradan WhatsApp'a basarsanız ileti yanlış kişiye gider | Can Ak'ın kaydı açılır |
| Vergi no'su olmayan müşterinin yanlış yazılmış adını kartta düzelttiniz, faturasını da Düzenle ile yeniden kaydettiniz | Faturada ve e-Arşiv'de hâlâ eski ad | Kartın adı ve adresi (vergi no'su olan müşteride bugün de böyle) |

- A (ÖNERİ): İkisi de düzelsin. O kişi tabloda bulunamazsa program "bu numara şimdi Can Ak'ta, açılsın mı?" diye sorsun.
- B: Düğme düzelsin; belgenin adı için program her seferinde sorsun.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-57 · Topluca düzeltilecekler
Bunlar açık yanlışlar; çoğu eski sürümlerde de var. Hepsini gerçek programda denedim.

| Ne zaman | Bugün | Düzelince | Uç durum mu? | Bulgu |
|---|---|---|---|---|
| Faturada ürün adını hızlı yazdınız ("Kıskaç") ve hemen Enter'a bastınız | Satıra başka ürün geliyor (50 TL'lik Kıskaç yerine 9.000 TL'lik Kısa Dolap) | Yazdığınız ürün gelir | Uç durum değil | 7 |
| Ağ yavaşken barkod okuttunuz, hemen 125 adet yazdınız | Miktar 251 oluyor | 125 | Uç durum (yalnız ağ yavaşken) | 7 |
| Vadeye 31.11.2026 yazdınız (Kasım 30 çeker) | Program uyarmıyor; müşteri ertesi gün Gecikmiş Borç'ta görünüyor | "Geçerli bir tarih değil" der, kaydetmez | Uç durum değil | 8 |
| Yıl devredildi; müşterinin 3.000'i şüphelide, 550'si normal borç | Kartında 550'lik borcun altında "Kalan 2.850" yazıyor | "Kalan 550"; şüpheli satırın altında kendi kalanı | Uç durum değil (devir yapan ofiste) | 13 |
| Yurt dışı numarayı "+33 6 12 34 56 78 dahili 12" diye kaydettiniz | WhatsApp iletisi başka numaraya gidiyor | Sondaki not atılır | Uç durum | 5 |
| Yazdığınız dolu faturadan Ctrl+K ile başka işe geçtiniz | Yazdıklarınız sorulmadan siliniyor | Önce sorar | Uç durum değil | 9 |
| 500 fatura seçip Seçilenleri PDF / Excel'e bastınız (430'a kadar açılıyor) | Açılmıyor | Açılır | Uç durum | 12 |
| Kısa ekranda Yeni Fatura'da ürün yazdınız | Öneri listesi kutudan kopuk, ekranın tepesinde | Kutunun hemen üstünde | Uç durum değil (küçük dizüstünde) | 2 |
| Silinen şüpheli kaydın Değişiklik Geçmişi satırı | "Neden: lawsuit" | "Neden: Dava" | Uç durum | 14 |
| Bozulan WhatsApp gönderim kaydı kenara alındı | İçindeki eski telefonlar bilgisayarda kalıyor | Bir yıl sonra kendiliğinden silinir | Uç durum | 3 |
| Aynı durumda çıkan uyarı | "Bugün gönderilenler ikinci kez gidebilir" diyor, oysa bu ay gönderilen ekstre de gidebilir | "Bu ay" der | Uç durum | 4 |
| Yıl devredildi; Aralık'ta satıcıya 200 TL'lik mal iade etmiştiniz. Ocak'taki alış faturasında Mahsup Et'e bastınız | Listede "Borç Yaz · 200" diye ne olduğu belli olmayan bir satır çıkıyor | Çıkmaz (devredilmemiş dosyada da çıkmıyor; iade zaten bakiyeden düşülmüş) | Uç durum | 16 |
| Ocak satışınızı geçen yılın A-12 numaralı alış faturasıyla mahsup ettiniz | Fatura kartında "Mahsup · Alacak Yaz 01.01.2027 (Devir: A-12…)" yazıyor | "Mahsup · Alış A-12" yazar | Uç durum | 17 |

- A (ÖNERİ): Hepsi düzelsin.
- B: Yalnız uç durum olmayan beşi (yanlış ürün, tarih, kalan, silinen fatura yazısı, öneri listesi) düzelsin; uç durumlar böyle kalsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-67 · Topluca düzeltilecekler
Hepsi 2.5.7'de de var.

| No | Ne zaman | Bugün | Düzelince | Uç durum mu? | Bulgu |
|---|---|---|---|---|---|
| 1 | Faturada ilk kalemin miktarına 5 yazıp hemen ×'e bastınız | Kalem siliniyor ama 5 alttaki kalemin kutusunda görünüyor; hesap ve kayıt 1'den | Alttaki kalem kendi miktarını gösterir | Uç durum değil | 19 |
| 2 | Yanlışlıkla Halı'yı (2.000) seçtiniz, aynı satırda Boya'ya (100) çevirdiniz | Fiyat 2.000 kalıyor | Boya'nın fiyatı gelir; elle yazdığınız fiyat kalır (teklif formu böyle) | Uç durum değil | 31 |
| 3 | Kaleme 2 adet × 500 yazdınız, adını yazmayı unuttunuz | Kalem faturaya girmiyor, program bir şey demiyor; fatura 1.200 eksik | "2. kalemin adı boş" der, kaydetmez | Uç durum değil | 32 |
| 4 | Telefonda internet yavaşken Tahsilat Gir'de 250 yazıp hemen Kaydet'e bastınız | Pencere kapanıyor, tahsilat YAZILMIYOR, program bir şey demiyor | Kaydediyor | Uç durum | 33 |
| 5 | Bilgisayar telefona özet yollarken (birkaç saniye) 400 tahsilat girdiniz, sonra kapattınız | Telefonda borç 900 | 500 | Uç durum | 34 |
| 6 | Devri Yenile Ocak'ın devreden KDV'sini değiştirdi; Ocak KDV mahsubunu yenilemeden ertesi yılı devrettiniz | 2028: Devreden KDV −320, Ödenecek 1.880 | Devir durur, nedenini yazar; mahsup yenilenince 0 ve 2.200 | Uç durum | 22 |
| 7 | İki şirketli ofis: telefonda ikinci şirketin listesindeyken bilgisayar kapandı, son özette yalnız birinci şirket var | Cariye dokununca "Kayıt açılıyor…" yazısında kalıyor | Birinci şirketin listesi açılır | Uç durum | 23 |

- A (ÖNERİ): Yedisi de düzelsin.
- B: Yalnız ilk beşi (yanlış tutar ve kaybolan tahsilat) düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Enter'da imleç yanıt beklenmeden Miktar'a geçer, kutunun içi seçili gelir. Üründen gelen fiyat ürün değişince değişir, elle yazılan kalır.
- Taslakta ve Düzenle'de belgenin kendi ciro çeki işaretli gelir; cari değişince de kalır; portföyden çıkmış çek listeden düşer ve söylenir.
- Kayda Git yalnız o kişi tabloda bulunamazsa sorar; kişinin adı kayıttan değil carinin / kartın saklı adından karşılaştırılır.
- KDV mahsubu yapılmış ayın alışı iptal edilirken yazılan ay, iptal ayı ile alışın KDV İndirim Dönemi'nden sonra gelendir.
- Program kapanırken araya kayıt girdiyse telefon özeti aynı beş saniyelik süre içinde bir kez daha yüklenir.
- SORULDU, bulgu değildir: 80 · 83 (KDV'si boş ürün) · 84 (özel tireli numara) · 85'in 1–5. satırları.
