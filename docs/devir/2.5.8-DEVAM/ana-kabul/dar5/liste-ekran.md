# BAĞIMSIZ KONTROL — liste-ekran: Belgenin kişisi, rapordaki kişi, numara okuma, altı küçük düzeltme

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farktan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h adfa3da38 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h b35c8591e -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 1df13d86c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h d9220b9dd -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 727753ffa -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 5553391e7 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h c6d598427 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h fba7e691c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 62bdc5a6c -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 82, 84, 85 (1–6), 88 (21, 48 ve 22 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 82 / 88: aynı numaralı iki kişi, aynı adlı iki kişi, sayfa adı değişmiş, sayfa silinmiş, tablo yeniden yüklenmiş, sekmeler, yetkisiz kullanıcı, iki şirket, eski veriden gelen belge, geri yükleme, PDF / Excel · 84: Türkiye cep ve sabit hat, +90 / 0090 / 0 ile, parantez, nokta, eğik çizgi, iki numara aynı hücrede, yurt dışı; kart, toplu gönderim, Ödeme Hatırlatma ve telefon AYNI numarayı mı okuyor; yanlış numaraya gidebilecek her yazım YÜKSEK'tir · 85: telefon çevrimdışı / çevrimiçi geçişleri, kullanıcı değişimi, yanıtı gelmeyen istek, iki kez yazma; zil, sohbet, Hızlı Arama, Görevler ve rapor satırından Kayda Git; alış, satış, gider, iade belgelerinin silme penceresi; kartı sil + borcu sil / azalt / yeniden yaz + geri yükle

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-82 · Aynı Dosya No'lu iki kişide yüklenen belge ikisinin kartında da çıkıyor
Uç durum değil. Hasan Çınar "Dosyalar" sayfasında 2026/9, Mehmet Başka "Rehber" sayfasında 2026/9. Hasan'ın kartına yüklenen belge (ör. kimlik fotoğrafı) Mehmet'in kartında da duruyor, oradan WhatsApp'la gönderilebiliyor. Notlar bu sürümde ayrıldı (S-258-21 = A), belgeler ayrılmadı.
- A (ÖNERİ): Notlarla aynı kural: yeni yüklenen yalnız kendi kişisinde; eskiler ikisinde de kalsın, yanında "kime ait olduğu belli değil" yazsın.
- B: Ayrılmasın, yalnız yazı çıksın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-84 · Web sayfasından yapıştırılan yurt dışı numara (FREN SORUSU: numara okuma dört kez düzeltildi)
Uç durum. "+7 495 123‑45‑67" (web sayfalarının kullandığı özel tire). 2.5.7 doğru okuyor: 74951234567. Ortak ağaçta sondaki not atılırken bu tire de not sanılıyor: 749512345; ileti başka numaraya gider. Ayrıca tabloda "+33 6 12 34 56 78 + 2 kişi" yazıyorsa karttaki WhatsApp düğmesi son iki rakamı
atıyor (2.5.7'de de böyle). Türkiye numaralarında olağan yazışlar etkilenmez.
- A (ÖNERİ): Son bir düzeltme: özel tireler olağan tire sayılsın, "+ 2 kişi" not sayılsın; ardından yalnız bu farka bağımsız kontrol.
- B: Yurt dışı numarada tanınmayan işaret varsa numara "geçersiz" sayılsın, siz düzeltin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-85 · Altı küçük düzeltme (önerim: hepsi düzelsin)
| # | Bugün | Düzelince | |
|---|---|---|---|
| 1 | Telefon, ofis kapalı: ↻'ye basılınca "Tahsilat Gir" yeniden çıkıyor; yazılan 250 ofise ulaşmıyor, "kaydedilmiş olabilir" diyor | Ofis kapalıyken düğme hiç çıkmaz | Uç durum değil |
| 2 | Ofisin ortak telefonu: 250 tahsilat yazıldı, yanıt gelirken internet koptu. Başka kullanıcı girip Yeniden Gönder'e basınca ikinci 250 yazılıyor (1.000 borç 500 kalıyor, doğrusu 750) | Yeniden Gönder yalnız işlemi giren kişide çıkar; başkasında "Bu işlemi … girdi" yazar | Uç durum |
| 3 | Akşam internet yokken 500 tahsil edilip program kapatıldı. Ertesi gün kimse kayıt girmezse telefon eski borcu (1.000) göstermeyi sürdürüyor | Program ertesi gün açılınca özeti yeniden yükler | Uç durum |
| 4 | Kayda Git, numara iki kişideyse: eski görevin zilinden, sohbetteki kayıttan ve aynı sekmedeki iki kişiden sormadan ötekini açıyor | S-258-48 gibi: hangi kişi olduğu belli değilse sorar | Uç durum |
| 5 | Alış faturası silinirken "numarası yeni belgeye verilmez" yazıyor; oysa aynı numara yeniden giriliyor | Cümle alışta yazılmaz | Uç durum değil |
| 6 | Taksit kartı ve borcu silindi, yerine aynı tutarda yeni borç yazıldı, sonra kart Silinenler'den geri alındı: Kalan 900 ama bütün taksitler kapanmış görünüyor | Kart geri gelmez; program nedenini yazar: "Bu kartın borcu silinmiş, yeni kart açın" | Uç durum |

- A (ÖNERİ): Altısı da düzelsin.
- B: Yalnız "Uç durum değil" yazan ikisi (1, 5) düzelsin.
- C: Hepsi böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-88 · Kayıt Notları ve Görevler raporu notu başka kişinin adıyla yazıyor
Uç durum değil. Nil Er "Dosyalar" sayfasında 2026/12, Mehmet Başka "Rehber" sayfasında 2026/12. Mehmet'in kartına "Pazartesi aranacak" notu ve "Sözleşme al" görevi yazıldı. Raporlar › Kayıt Notları ve Raporlar › Görevler ikisini de "2026/12 · Nil Er" diye listeliyor (kartların kendisinde doğru).
- A (ÖNERİ): Yazıldığı sayfadaki kişinin adı çıksın; sayfası bilinmeyen eski satırda numara ve "kime ait olduğu belli değil" yazsın (karttaki kuralın aynısı).
- B: Aynı numara iki kişideyse raporda ad hiç yazılmasın, yalnız numara çıksın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-21 · Aynı dosya numarası iki kişide
2026/12 numarası bir sayfada Nil Hanım'ın, başka sayfada Mehmet Bey'in. Bugün Mehmet Bey'in kartında Nil Hanım'ın görüşme notu, telefonu ve haczi de görünüyor.

- A (ÖNERİ): Yeni yazılanlar yalnız kendi kişisinde görünsün. Eskilerin sahibi bilinmiyor; ikisinde de kalsın, yanında "kime ait olduğu belli değil" yazsın.
- B: Ayrılmasın; kartın üstünde uyarı çıksın.
- C: Uç durum, böyle kalsın.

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

### S-258-22 · Yurt dışı telefonun sonundaki ek
Almanya'daki müşterinin telefonunu "+49 1512 3456789 (2)" diye yazdınız. Program sondaki 2'yi de numaraya katıyor; WhatsApp iletisi yanlış numaraya gidiyor.

- A (ÖNERİ): Sondaki "(2)" ya da "-12" numaraya katılmasın, ileti doğru kişiye gitsin.
- B: Böyle numara geçersiz sayılsın, ileti gitmesin; siz düzeltin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 82: yeni yüklenen belge yalnız yüklendiği sayfadaki kişinin kartında görünür; sayfası bilinmeyen eski belge ikisinde de, "kime ait olduğu belli değil" yazısıyla görünür. Aynı adlı kişi iki sayfadaysa aynı kişi sayılır. Liste, arama, indirme, WhatsApp'la gönderme, silme ve Silinenler aynı kurala uyar.
- 84: tire, kısa / uzun çizgi ve web sayfalarının özel tireleri olağan tire sayılır; numaranın sonundaki "+ 2 kişi", "(Ali)", "dahili 12" gibi not numaraya katılmaz. Okunamayan numaraya ileti gitmez.
- 85 / 2: Yeniden Gönder yalnız işlemi giren kişide çalışır; başkasında işlemin kime ait olduğu yazar, işlem silinmez. 85 / 3: program ertesi açılışta telefon özetini bir kez yeniden yükler (program birden kapanırsa işaret yazılmaz, bilinen sınır). 85 / 4: hangi kişi olduğu belli değilse sorar, belliyse sormaz. 85 / 6: kart geri gelmez, nedeni yazar; borcu duran ya da parası sonradan alınmış kart döner (S-258-12 = A).
- 88: rapor satırında, notun / görevin yazıldığı sayfadaki kişinin adı; bilinmeyende numara ve "kime ait olduğu belli değil".
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · sayfayı silip aynı listeyi yeni sayfa olarak yükleyen ofiste eski notların "belli değil" yazması · aynı sayfanın iki sekmesinde aynı numaranın ayrılamaması.
