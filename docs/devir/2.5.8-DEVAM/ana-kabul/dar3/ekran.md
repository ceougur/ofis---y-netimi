# BAĞIMSIZ KONTROL — ekran: Ekran Düzeltmeleri: Kayda Git, düzeltilen ad, dört uyarı, yanıltan yazılar ve davranışlar

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff 6d0894820 088483648 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 42'nin T1-23 satırı · 16'nın bu farkta bulunan satırları; farkta olmayan satır başka pakettedir

## BAKILACAK YERLER (yön verir, sınırlamaz)
- Kayda Git: aynı numara iki sekmede / iki sayfada / iki kişide; kaydı taşınmış, silinmiş, adı değişmiş; cari kartı, taksit kartı, görev, zil, Hızlı Arama, raporlar (revealRecord'u çağıran HER yer) · düzeltilen ad ve adres: kesilmiş, taslak, numaralı, e-Belge'ye gönderilmiş, iadesi olan belge; vergi no'lu ve no'suz müşteri; Nihai Tüketici; toplu kaydetme; Devri Yenile · aynı çek no: hesabın adı değişmiş, hesap silinmiş, senet, alınan çek, ciro; geri yükleme · KDV mahsubu uyarısı: alış, satış, iade, tevkifat, dövizli, taslak; uyarı yazıp kaydı durdurmuyor mu, yersiz çıkıyor mu · Gider Ödemesi uyarısı: yersiz çıkma · alışta ciro çeki Düzenle: işaretini kaldır, ekle, değiştir; çekin sahibi ve bağı · çekin taksit kartı bağı: kapalı kart, Hayır · Görüşme Notu iki kişi aynı anda · boş Ülke: e-Belge'de alıcı ülkesi ne gider

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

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

### S-258-15 · Program bu dört durumda uyarsın mı?
Bugün dördü de sessizce kaydediliyor.

| Durum | Önerim |
|---|---|
| 2 Kasım'da elektriğe 1.200 TL Gider Ödemesi yazdınız, 5 Kasım'da faturası gelince onu da girdiniz. Gider iki kez yazılıyor. | Fatura formunda uyarı; kaydı durdurmaz |
| Mart'ın KDV mahsubunu yaptınız, sonra Mart'a fatura girdiniz ya da birini iptal ettiniz. Mahsup eski tutarla kalıyor. KDV Özeti bunu söylüyor; fatura ekranı, Nisan'ın mahsubu ve geçen yılı Devri Yenile ile değiştirdiyseniz Bilanço söylemiyor. | Üçünde de uyarı yazar; hiçbirini durdurmaz |
| Şirket kartının borcu 40 TL iken kart borcu ödemesine 100 yazdınız. | Ödeme formunda uyarı yazar; durdurmaz (kart harcamalarını programa girmeyen ofisi her ay sorguya çekmesin) |
| 777 numaralı çeki verdiniz, banka hesabının adını değiştirdiniz, aynı çeki yeniden girdiniz. Tedarikçiye iki kez ödenmiş görünüyor. | Ad değişmese ne yapıyorsa onu yapar: "zaten kayıtlı" der |

- A (ÖNERİ): Dördü de olsun.
- B: Yalnız ilk ikisi olsun.
- C: Hiçbiri olmasın.

**KULLANICININ YANITI: A**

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

### S-258-42 · Notlardan çıkan yedi küçük düzeltme
Bunları önceki sürümün notlarından listeye almıştım; başlamadan görün istedim. Hepsini denedim, düzeltmesi belli.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [2-p3.184] Yanlış girilen 200 TL borcu sildiniz; o müşteriye kartı açtığınız gün 200 indirim de yazmıştınız | Borç 800, taksit kartı 1.000 | Kart da 800 |
| [1-k1.92] 200'den çok fatura seçip toplu sildiniz (205) | 200'ü silinir, kalan 5'i söylemez | 205'i de silinir |
| [6-p5.5] Bankadan ileri tarihli 100 TL masraf planladınız (BSMV hariç) | Vade Takip 100 gösterir, bankadan 105 çıkar | 105 gösterir |
| [3-p2.8] Bu yılın alışını iptal ettiniz, sonra Devri Yenile'de geçen yılın alışını da iptal ettiniz | Ürünün Alış Fiyatı 180 kalır | 100 (duran son alış) |
| [4-p1.7] Geçen yıl müşteriye 100 TL geri vermiştiniz; devirden sonra ondan 50 TL'lik mal geri geldi | Eski fatura 400, yeni fatura 550 | Devredilmemiş dosyadaki gibi 350 ve 600 (toplam aynı) |
| [4-p1.11] İkinci yıl devrinden sonra Alacak Yaşlandırma | En eski gün 407 yazar | 381 |
| [T1-23] Ülkesi boş müşterinin kartını açıp hiçbir şey değiştirmeden kaydettiniz | Ülke Türkiye oluyor | Boş kalır; yeni caride Türkiye hazır gelir |

- A (ÖNERİ): Yedisi de düzelsin.
- B: Yalnız ilk dördü düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- S-258-15'in kart ödemesi satırında soru değil yazı çıkar (onaylanan şık). KDV mahsubu yapılmış ayda iptal penceresi, iptalin KDV'sinin iptal gününün ayına yazılacağını söyler.
- 2.5.8'den önce belgeye ayrıca yazılmış alıcı adı işaretsizdir; Düzenle'de karttan gelir (ekranda böyle bir kutu yoktur).
- SORULDU, bulgu değildir: KDV Mahsup Fişi penceresinde ay kutusunun alttaki cümleye değmesi; 390 genişlikte fatura düzenlemede belge no'nun sağdan kesilmesi (80).
