# BAĞIMSIZ KONTROL — telefon: Yurt dışı telefon; raporda düzeltilmiş ad; Kayda Git ve Kayıt Notları'nın eksik yerleri

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h eab9812a0 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h b7e2b7e6c -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 9353b6d65 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 6cf67d5a8 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 103, 106, 85 (4. satır) ve 88'in eksik kalan yerleri (84 ve 48 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 103: yanlış kişiye ileti gidebilecek her yazım YÜKSEK'tir. Türk cep / sabit hat (+90, 0090, 90, 0, boşluk, parantez, nokta, tire çeşitleri, eğik çizgi, iki numara aynı hücrede, sonda not, dahili), KKTC, yurt dışı (Almanya, Avusturya, Hollanda, İngiltere, ABD, Azerbaycan, Suudi Arabistan …), özel boşluk ve tireler; iki ağaçta aynı yazı listesini koşup farkları okuyun · karttaki düğme, cari kartı, taksit, fatura, teklif, Kime?, toplu gönderim, Ödeme Hatırlatma, telefon uygulaması · 106: ad düzeltme, birleştirilmiş ad, gizli sütun, sayfa adı değişmiş, aynı numaralı iki kişi, geri alma, PDF / Excel, çok kayıtlı raporun süresi · Kayda Git: zil, sohbet, Vade Takip, Hızlı Arama, Görevler, rapor; aynı numaralı iki kişi, aynı adlı iki kişi, silinmiş sayfa, yetkisiz kullanıcı, iki şirket

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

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

### S-258-106 · Adı programda düzeltilen kişi raporda eski adıyla çıkıyor
Uç durum değil; yalnız yazı, sayı yok. Tablodaki "Ayşe Yılmz" adını programda "Ayşe Yılmaz" diye düzelttiniz; Kayıt Notları ve Görevler raporunda hâlâ "Ayşe Yılmz" yazıyor. 2.5.7'de de böyle.

- A (ÖNERİ): Düzelsin; raporda ekranda görünen ad yazsın.
- B: Böyle kalsın.
- C: Sonraki sürüme kalsın.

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin.
- 103: telefon TEK okuyucuyla okunur (kart, toplu gönderim, Ödeme Hatırlatma, teklif, telefon uygulaması aynı sonucu verir). Nerede bittiği belli olmayan yurt dışı numarada WhatsApp düğmesi çıkmaz. Türk numaralarında 2.5.7'ye göre hiçbir fark olmaz. Karta elle eklenen "0049…" + olarak saklanır; "+"sız yazılmış yurt dışı numara ve tabloda "0049…" 2.5.7'deki gibidir (2.5.4 kararı).
- 103'ün sınırları: "+41 79 123 45 67 2 kişi", "+49 170 1234567 2 kişi", "+43 664 123456-12", "+376 312 345 · 2" yazımlarında düğme çıkmaz; kısa numaranın arkasındaki "-12" numaraya katılır; karta önceden eklenmiş notlu numaralar düzelmez; aynı hücrede ilk numara belli değilse ikinciye açılır; fazla haneli (15'i aşan) numara belli değildir.
- 106: raporda kişinin programda düzeltilmiş (ekranda görünen) adı yazar. Belgeler ve Kayıt Tahsilatları raporu o gün saklanmış adı basar (kapsam dışı).
- 85 / 4: sohbet iletisi 2.5.8'den başlayarak gönderenin açık sayfasını saklar, Kayda Git o sayfayı açar; eski iletide birden çok sayfa varsa sorar; aynı kişinin iki satırından ilki açılır, sormaz. 88: silinmiş kaydın sayfası yalnız sayfası bilinmeyen satırda sayılmaz.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · sayfayı silip aynı listeyi yeni sayfa olarak yükleyen ofiste eski notların "belli değil" yazması.
