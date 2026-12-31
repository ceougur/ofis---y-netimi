# BAĞIMSIZ KONTROL — devir-fatura-rapor: Devirden sonra fatura ekranları; Raporlar paketi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff d9b022c66 040a72838 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni diff d9b022c66 e5e6effe7 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 13'ün ET-02, ET-05, ET-06 satırı · 14, 15 ve 16'nın rapor satırları (Taksit Kartları, Gider Raporu, Büyük Defter, KDV Özeti, Birleşik Rapor, eskiyen devreden). Farkta olmayan satır başka pakettedir

## BAKILACAK YERLER (yön verir, sınırlamaz)
- devirli dosyada geçen yılın faturası: listede, kutuda, pencerede, aramada, Açık Faturalar raporunda, PDF / Excel'de, telefonda aynı tutar mı; kısmen ödenmiş, taksitli, iadeli, mahsuplu, çekli, dövizli, şüpheli · Ocak'ta iade, iade düzeltme / iptal / silme, tahsilat, mahsup; ardından Devri Yenile ve ikinci devir · arşiv yılı ekranı · her raporda toplam = satırlar, her süzgeçte; boş dönem, tek kayıt, geçen yıl, bugünden sonraki kayıt, yetkisiz kişi; ekran = PDF = Excel · Birleşik Rapor'un sayısı tek tek raporların sayısıyla aynı mı · büyük defterde açılış ve devir satırları

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-13 · Yıl sonu devrinden sonra yanlış görünenler
Hepsini denedim. İlk satırda müşterinin borcu da yanlış çıkabiliyor; öbürlerinde borç doğru, ekran yanlış. Daha önce devredilmiş dosyaların çoğu güncellemeyle kendiliğinden düzelir; birkaçı için bir kez Devri Yenile gerekir.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-58] Devri Yenile açıkken geçen yılın satışından iade girdiniz; fatura aramada iki kez çıkıyor, ikincisini seçtiniz | İade eski bir faturadan düşüyor; iptal ettiğiniz faturaya bile yazılıyor (borç 0 iken −800) | Fatura bir kez çıkar, iade kendi faturasından düşer |
| [ET-02] Geçen yılın ödenmemiş 1.400 TL faturası var | Ana sayfadaki Fatura kutusu 0 yazıyor | 1.400; geçen yıldan olduğu da yazar |
| [ET-03] Şüpheli alacağı olan müşterinin ekstresi | Borç 6.100, Alacak 3.750 | 3.600 ve 1.250 (bakiye aynı) |
| [ET-01] Geçen yıl 500 TL Değersiz yazıldı | Raporda Tahsil Edilen sütununda | Değersiz sütununda |
| [ET-05] 4 Ocak'ta 300 TL iade yazıldı, yıl devredildi, sonra iade iptal edildi | Borç 900, taksit kartı 600 | Kart da 900 |
| [ET-06] Eylül kilitliydi, Kasım'da 300 TL iade alındı, yıl devredildi | Kalan 600 iken tahsilat penceresi 900 öneriyor ve alıyor | 600 önerir, fazlasında sorar |
| [ET-56] Devir ile güncelleme aynı açılışa denk geldi | Devir uygulanmıyor, baştan yapılıyor | Önce devir, sonra güncelleme |
| [ET-47] Yeni faturada Mahsup Et listesi açıldı | Geçen yılın faturası "Borç Yaz" adıyla; 600 TL'lik Alacak Yaz 200 | Fatura numarasıyla; 600 |
| [ET-07] Devirde "Sadece Bakiyeyi Aktar" seçildi, taksite sayılmış 200 TL'lik çek karşılıksız çıktı | Borç 600, kart 400 | Kart da 600 |
| [ET-27] Ocak'ta girdiğiniz iadeyi sildiniz, sonra Devri Yenile'de o malın Aralık faturasını iptal etmek istediniz | Program "önce iadeyi iptal edin" diyor; dediğini yapınca da Devri Yenile bitmiyor | Silinen iade sayılmaz, fatura iptal edilir |

- A (ÖNERİ): Hepsi düzelsin.
- B: Yalnız ilk yedisi düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-14 · Günlük işte yanlış görünenler
Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar, stok değeri ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-59] Faturalı taksitte 1.200 TL indirim yaptınız, müşteri kalanını da ödedi | Borç 0; Fatura listesi yine "Vadesi Geçti, 1.200 açık" diyor | "Ödendi" der |
| [ET-60] 12.000 TL'lik faturanın son taksitlerini silip ya da küçültüp müşteriden 7.000 TL aldınız | Borç 5.000, kartta Kalan 4.000 | Kartta da 5.000 |
| [ET-57] Haziran'ı kilitlediniz. Hem alıp hem sattığınız firmayla Temmuz'da Mahsup Et yaptınız, 1.200 TL borç kaldı | Vade Takip'te ve zilde bu borç yok; Alacak Yaşlandırma "vadesi gelmemiş" diyor | Hepsinde 1.200, mahsup günüyle |
| [1-İ] İki taksit kartı olan müşteriden 800 TL'lik mal geri geldi, 400 borcu kaldı | Kartta Kalan 200, gecikmiş 100 | Kalan 400, gecikmiş 300 |
| [ET-14] Yanlışlıkla silinen borç geri yüklendi; arada mal iadesi vardı | Gecikmiş 160 | Gecikmiş 100 |
| [ET-28] Çekte Taksite Say'a Hayır deyip kaydettiniz | "Güncellendi" diyor, çek taksitte kalıyor | Çek taksitten çıkar |
| [ET-64] Tanesi 100 TL olan halıya yanlışlıkla 1.000 yazıp o alışı iptal ettiniz (2.5.7'den önce) | Ürün kartında fiyat hâlâ 1.000; 20 halı 20.000 TL görünüyor | Program böyle ürünleri bir kez listeler; onayladığınız 100'e döner, 20 halı 2.000 olur |
| [ET-10] Kasadan 70, bankadan 400 TL faturasız gider yazdınız | Gelir Tablosu'nda var, Gider Raporu'nda yok | İkisinde de var |
| [ET-44] 600 TL'lik kartın 150'sini Alacak Yaz ile kapattınız | Raporda Ödenen 100, Kalan 350; 150 hiç yok | 150 kendi sütununda |

- A (ÖNERİ): Dokuzu da düzelsin.
- B: Yalnız ilk yedisi düzelsin; iki rapor kalsın.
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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Düzeltilen Ocak iadesinde kart olduğu gibi tutulmaz, yeniden kesilir.
- Rapor sütununun adı "İade / Değersiz ile Kapanan"; taksit indirimi ayrı "İndirim" sütununda.
- 2.000 caride fatura kutusu 5 → 72 ms, arama 7 → 142 ms (yüklü makinede). Milisaniye farkı bulgu değildir.
