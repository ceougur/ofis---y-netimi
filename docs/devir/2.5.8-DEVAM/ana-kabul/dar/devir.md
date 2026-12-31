# DAR KONTROL — devir: Yıl sonu devrinden sonra belge ve bağ

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni` (379088ebc; ortak deneme ağacı: içinde sürümün başka paketleri de var, onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur, öyle yazın)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (2.5.7)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff 7d16fe330 1cc50f91f -- server client bulut test package.json`
- FARK (aynı paket, sonraki adım): `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff d90141082 4b90fae0c -- server client bulut test package.json`
- FARK (aynı paket, sonraki adım): `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff 7a4e86bd3 379088ebc -- server client bulut test package.json`
- BAKILACAK YERLER (yön verir, sınırlamaz): devirli = devirsiz ikizi: aynı dizi iki dosyada, her sayı aynı mı · Devri Yenile açıkken ve bittikten sonra · ikinci devir · arşiv yılı ekranı · iade, iade iptali, silme, geri yükleme · Dönem Kilidi · 2.5.5–2.5.7 ile devredilmiş dosya güncellenince

Tablolarda köşeli ayraçtaki iş numarasını ana oturum ekledi. "başka pakette" yazan satırın yapılmamış olması bulgu değildir.

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- 3: 31 Aralık'ta karşılıklı kapanmış belge yeni yılda Kapatılacak Fatura'da, çekte ve Mahsup Et'te seçilebilir.
- 4: ikinci devirden sonra Açık Faturalar'da görünmeyen küçük belge görünür.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-13 · Yıl sonu devrinden sonra yanlış görünenler
Hepsini denedim. İlk satırda müşterinin borcu da yanlış çıkabiliyor; öbürlerinde borç doğru, ekran yanlış. Daha önce devredilmiş dosyaların çoğu güncellemeyle kendiliğinden düzelir; birkaçı için bir kez Devri Yenile gerekir.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-58] Devri Yenile açıkken geçen yılın satışından iade girdiniz; fatura aramada iki kez çıkıyor, ikincisini seçtiniz | İade eski bir faturadan düşüyor; iptal ettiğiniz faturaya bile yazılıyor (borç 0 iken −800) | Fatura bir kez çıkar, iade kendi faturasından düşer |
| [ET-02; başka pakette] Geçen yılın ödenmemiş 1.400 TL faturası var | Ana sayfadaki Fatura kutusu 0 yazıyor | 1.400; geçen yıldan olduğu da yazar |
| [ET-03; başka pakette] Şüpheli alacağı olan müşterinin ekstresi | Borç 6.100, Alacak 3.750 | 3.600 ve 1.250 (bakiye aynı) |
| [ET-01; başka pakette] Geçen yıl 500 TL Değersiz yazıldı | Raporda Tahsil Edilen sütununda | Değersiz sütununda |
| [ET-05; başka pakette] 4 Ocak'ta 300 TL iade yazıldı, yıl devredildi, sonra iade iptal edildi | Borç 900, taksit kartı 600 | Kart da 900 |
| [ET-06; başka pakette] Eylül kilitliydi, Kasım'da 300 TL iade alındı, yıl devredildi | Kalan 600 iken tahsilat penceresi 900 öneriyor ve alıyor | 600 önerir, fazlasında sorar |
| [ET-56; başka pakette] Devir ile güncelleme aynı açılışa denk geldi | Devir uygulanmıyor, baştan yapılıyor | Önce devir, sonra güncelleme |
| [ET-47] Yeni faturada Mahsup Et listesi açıldı | Geçen yılın faturası "Borç Yaz" adıyla; 600 TL'lik Alacak Yaz 200 | Fatura numarasıyla; 600 |
| [ET-07; başka pakette] Devirde "Sadece Bakiyeyi Aktar" seçildi, taksite sayılmış 200 TL'lik çek karşılıksız çıktı | Borç 600, kart 400 | Kart da 600 |
| [ET-27] Ocak'ta girdiğiniz iadeyi sildiniz, sonra Devri Yenile'de o malın Aralık faturasını iptal etmek istediniz | Program "önce iadeyi iptal edin" diyor; dediğini yapınca da Devri Yenile bitmiyor | Silinen iade sayılmaz, fatura iptal edilir |

- A (ÖNERİ): Hepsi düzelsin.
- B: Yalnız ilk yedisi düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-14 · Günlük işte yanlış görünenler
Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar, stok değeri ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-59; başka pakette] Faturalı taksitte 1.200 TL indirim yaptınız, müşteri kalanını da ödedi | Borç 0; Fatura listesi yine "Vadesi Geçti, 1.200 açık" diyor | "Ödendi" der |
| [ET-60; başka pakette] 12.000 TL'lik faturanın son taksitlerini silip ya da küçültüp müşteriden 7.000 TL aldınız | Borç 5.000, kartta Kalan 4.000 | Kartta da 5.000 |
| [ET-57] Haziran'ı kilitlediniz. Hem alıp hem sattığınız firmayla Temmuz'da Mahsup Et yaptınız, 1.200 TL borç kaldı | Vade Takip'te ve zilde bu borç yok; Alacak Yaşlandırma "vadesi gelmemiş" diyor | Hepsinde 1.200, mahsup günüyle |
| [1-İ; başka pakette] İki taksit kartı olan müşteriden 800 TL'lik mal geri geldi, 400 borcu kaldı | Kartta Kalan 200, gecikmiş 100 | Kalan 400, gecikmiş 300 |
| [ET-14; başka pakette] Yanlışlıkla silinen borç geri yüklendi; arada mal iadesi vardı | Gecikmiş 160 | Gecikmiş 100 |
| [ET-28; başka pakette] Çekte Taksite Say'a Hayır deyip kaydettiniz | "Güncellendi" diyor, çek taksitte kalıyor | Çek taksitten çıkar |
| [ET-64; başka pakette] Tanesi 100 TL olan halıya yanlışlıkla 1.000 yazıp o alışı iptal ettiniz (2.5.7'den önce) | Ürün kartında fiyat hâlâ 1.000; 20 halı 20.000 TL görünüyor | Program böyle ürünleri bir kez listeler; onayladığınız 100'e döner, 20 halı 2.000 olur |
| [ET-10; başka pakette] Kasadan 70, bankadan 400 TL faturasız gider yazdınız | Gelir Tablosu'nda var, Gider Raporu'nda yok | İkisinde de var |
| [ET-44; başka pakette] 600 TL'lik kartın 150'sini Alacak Yaz ile kapattınız | Raporda Ödenen 100, Kalan 350; 150 hiç yok | 150 kendi sütununda |

- A (ÖNERİ): Dokuzu da düzelsin.
- B: Yalnız ilk yedisi düzelsin; iki rapor kalsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-42 · Notlardan çıkan yedi küçük düzeltme
Bunları önceki sürümün notlarından listeye almıştım; başlamadan görün istedim. Hepsini denedim, düzeltmesi belli.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [2-p3.184; başka pakette] Yanlış girilen 200 TL borcu sildiniz; o müşteriye kartı açtığınız gün 200 indirim de yazmıştınız | Borç 800, taksit kartı 1.000 | Kart da 800 |
| [1-k1.92; başka pakette] 200'den çok fatura seçip toplu sildiniz (205) | 200'ü silinir, kalan 5'i söylemez | 205'i de silinir |
| [6-p5.5; başka pakette] Bankadan ileri tarihli 100 TL masraf planladınız (BSMV hariç) | Vade Takip 100 gösterir, bankadan 105 çıkar | 105 gösterir |
| [3-p2.8; başka pakette] Bu yılın alışını iptal ettiniz, sonra Devri Yenile'de geçen yılın alışını da iptal ettiniz | Ürünün Alış Fiyatı 180 kalır | 100 (duran son alış) |
| [4-p1.7] Geçen yıl müşteriye 100 TL geri vermiştiniz; devirden sonra ondan 50 TL'lik mal geri geldi | Eski fatura 400, yeni fatura 550 | Devredilmemiş dosyadaki gibi 350 ve 600 (toplam aynı) |
| [4-p1.11] İkinci yıl devrinden sonra Alacak Yaşlandırma | En eski gün 407 yazar | 381 |
| [T1-23; başka pakette] Ülkesi boş müşterinin kartını açıp hiçbir şey değiştirmeden kaydettiniz | Ülke Türkiye oluyor | Boş kalır; yeni caride Türkiye hazır gelir |

- A (ÖNERİ): Yedisi de düzelsin.
- B: Yalnız ilk dördü düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- 31.12'de karşı belgeyle netleşmiş ama açık duran eski fatura Kapatılacak Fatura, çek / senet ve Mahsup Et listesinde çıkar. Kullanıcı seçince cari hareketlerinde o belge için 0,00 TL'lik bir satır oluşur (tamamı şüpheliye alınmış faturanın satırı gibi, S-MSUX-1 = A); bakiye, defter ve KDV değişmez. Bağ sonra silinse de satır kalır: BİLİNEN SINIR. Dönem kilitliyse satırın günü kilidin ertesi günüdür.
- Geçen yılın TAKSİTLİ faturası bu listelerde çıkmaz, seçilirse reddedilir: kendi taksit kartından kapanır (devredilmemiş dosyadaki gibi).
- Mahsup Et'te geçen yılın Alacak Yaz / Borç Yaz'ı, eski mahsupları düşülmüş TAM tutarıyla aday olur; 31 Aralık'ta başka belgeye netleşmiş kısmı da serbesttir, yeni mahsup o netleşmeyi çözer. İki eski belgenin birbirine kapatılması yapılmadı (kapsam dışı).
- Devri Yenile oturumunda, yeni yılda mahsuba girmiş eski Alacak / Borç Yaz silinir ya da küçülürse Bitir nedenini yazarak durur (S-YEN-1 = A). Mahsup edilmiş eski FATURA iptal edilirse durmaz: mahsup düşer, yeni fatura yeniden açık görünür (devredilmemiş dosyadaki sayılar). BİLİNEN SINIR.
- İptal edilmiş faturaya iade her yerde "İptal edilmiş ya da taslak faturanın iadesi olmaz." diye reddedilir; değişmedi.
- "Sadece Bakiyeyi Aktar" ile devredilmiş dosyada eski belge listelerde yoktur (geçmişi taşınmaz); bugünkü gibi.
- Mahsup Et'in kilitli döneme sığmayan kısmı (S-KS35-6 = A, S96 = A, S-258-14) artık Vade Takip, Bildirimler, Takvim, Alacak Yaşlandırma ve Nakit Akışı'nda da vardır; adı müşteride "Tahsil Edilecek Borç", satıcıda "Ödenecek Borç", günü mahsup günüdür.
- Yeni yılda iadesi olan bütün cariler artık geçmişiyle okunur (sayı doğru, ilk okuma biraz daha uzun).
- SORULACAK, bulgu değildir: açık duran alıştan iade, yalnız devredilmiş dosyada Mahsup Et listesinde "Borç Yaz · 200" diye çıkıyor · mahsuptan sonra fatura kartındaki "Bu Faturayı Kapatanlar" satırında belgenin adı eski ("Alacak Yaz 01.01.2027 (Devir: …)").
- Ana Sayfa'daki Fatura kutusu, şüphelili ekstre, Tahsil Edilen / Değersiz, iade iptalinden sonra kart, kilitli ayın iadesi, "Sadece Bakiyeyi Aktar"da çek (S-258-13'ün öbür satırları) başka paketlerdedir.
