# BAĞIMSIZ KONTROL — degersiz: Değersiz Alacak: kendi borcundan düşer; yazılmış borç silinmez, azaltılmaz

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 diff 23d041078 1b09d2169 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 2ecba37d9 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 50, 27, 28, 99 (59 ve 104 dayandıkları onaylı kurallardır) + göç 72

## BAKILACAK YERLER (yön verir, sınırlamaz)
- müşteri: tek fatura, iki fatura, fatura + Borç Yaz, taksitli, avanslı, karşı carisi olan, Mahsup Et'li, şüphelisi iki kayıtlı · Değersiz: kısmi, tam, iki kez, KDV'li / KDV'siz, aynı gün tahsilatla, sil + geri yükle, düzelt · sonra: iade (kısmi, tam, nakit geri ödemeli, faturasız), iptal, Düzenle (tutar, kalem, vade, cari, tür), sil + geri yükle, taksite çevirme, çek, Mahsup Et, stok satışının silinmesi · durduran cümlenin verdiği yol gerçekten yürüyor mu (ÇIKMAZ var mı) · defter: 689, 128, 129, 191 fişleri ve Mutabakat Testi · kilit, devir, 2.5.5–2.5.7 ile devredilmiş dosya, 2.5.7'nin Değersiz satırları, yedekten dönüş, ikinci şirket, göç 72 iki kez · Gecikmiş, hatırlatma, Yaşlandırma, Vade Takip aynı sayıyı mı veriyor

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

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

### S-258-59 · Sabah faturaya ödeme, öğleden sonra şüpheli alacak
UÇ DURUM. 27.11.2026'da aynı hâle "böyle kalsın" demiştiniz (SK-55 = C); S-258-11 ile fatura seçilmeyen hâli değişince ikisi ayrıldı.
S-258-11'de "önce ödediyse şüpheliden düşmesin" dediniz. O kural, ödemeyi yazarken fatura SEÇMEDİYSENİZ çalışıyor. Seçtiyseniz (500 borç, sabah 100 o faturaya, öğleden sonra kalan 400 şüpheliye) bugün yine 100 düşüyor: Şüpheli 300, Gecikmiş 100. Sabahki ödemenin bir kısmı daha eski bir şüpheli kaydı kapattıysa artan kısmında da aynısı oluyor.

- A (ÖNERİ): Aynı kurala uysun: Şüpheli 400, Gecikmiş 0.
- B: Şüpheliye alırken program "bugünkü 100 bu tutardan düşecek" diye yazsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-99 · Değersiz yazılmış borç silinebiliyor, müşterinin öbür borcu azalıyor
Uç durum değil; 2.5.7'de de böyle. 1.200 TL faturasız Borç Yaz ile girilmiş, ödenmemiş, değersiz yazılmış; müşterinin ayrıca 5.000 borcu var. 1.200'lük Borç Yaz satırı silinince borç 5.000 yerine 3.800 görünüyor (600'e düşürülürse 4.400).

- A (ÖNERİ): Faturadaki gibi dursun ve yolu yazsın: "Önce Değersiz satırını silin, sonra bu borcu silin ya da düşürün."
- B: Uyarsın; "Yine de Sil" denirse silsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-104 · Değersiz yazdıktan sonra, ondan önceki tahsilatı silmek
Uç durum. Müşterinin 2.900'lük faturası ve 3.400'lük borcu var. Faturaya 2.876,45 tahsilat girilmiş, sonra 3.000 değersiz yazılmış, ardından o tahsilat yanlış diye silinmiş. Toplam borç iki hâlde de 3.300.

| | Fatura | Öbür borç |
|---|---|---|
| 2.5.7 | 0 | 3.300 |
| Yeni kod | 2.876,45 | 423,55 |

- A (ÖNERİ): Böyle kalsın: değersiz tutar, yazıldığı borçta dursun.
- B: Tahsilat silinince değersiz tutar eskisi gibi yeniden dağıtılsın.
- C: Tahsilat silinirken program uyarsın: "Bu müşteride değersiz yazılmış tutar var, kontrol edin."

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 50: program, Değersiz yazılan tutarın hangi borca yazıldığını kayıt anında saklar (göç 72); güncellemeden SONRA yazılanlarda geçerlidir, eski satırlarda hiçbir sayı değişmez. Hangi fatura olduğu bilinmeyen satırda döküm boş kalır, borç eski sırayla kapanır.
- 27: Değersiz yazılmış faturada iade, iptal, silme, tutar düşürme, cariyi değiştirme ve taksitli iade, kalan yetmiyorsa durur ve yolu (üç adım) yazar. Değersiz yazılan kısma dokunmayan iade serbesttir.
- 28: program doğru payı bilmiyorsa tutar önermez, nedenini yazar; payın hangi faturadan geldiğini pencerede yazar.
- 99: aynı koruma Borç Yaz satırında, stoktan açık hesap satışta, Yeni Borç kartında ve borcu Mevcut Borç kartıyla taksitlendirilmiş borçta da geçerlidir. Borcu belli olmayan (birden çok borçlu) kartta, 2.5.7'de yazılmış dökümsüz satırda ve son devirden eski yılın satırında koruma yoktur (bilinen sınır).
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · 104: Değersizden önceki tahsilat silinince değersiz tutar yazıldığı borçta durur · şüpheli alacağın yıl kilitlenince geri gelmesi (S-258-29 = A).
