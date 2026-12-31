# BAĞIMSIZ KONTROL — form-numara: Fatura ve teklif formu, yurt dışı telefon numarası, Silinenler araması, siparişin alıcısı

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h f98876ec5 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 10d3d2743 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h f3d63790a -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 634350422 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 7e7e07136 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h c601a16b1 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 5623c8bb5 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 57'nin 4., 12. ve 13. satırı dışındakiler · 67'nin 1., 2. ve 3. satırı

## BAKILACAK YERLER (yön verir, sınırlamaz)
- insan hızında yazım, Tab, Enter, fare; iki satır arasında gidip gelme; satır sil + ekle; barkod; yavaş ve sırası karışan yanıt · 31.11, 29.02, 30.02, yarım tarih, boş tarih: fatura, teklif, sipariş, kabul penceresi, taksit, çek, tahsilat, görev, dönem kilidi (tarih kutusu olan HER form) · fiyat: elle yazılmış, ürün kartından, siparişten, teklif satırından, ipucundan; ürün değişimi, KDV dahil / hariç, iskonto · adı boş kalem: miktarı ya da fiyatı var, yalnız açıklaması var, son boş satır · numara: ülke kodlu ve kodsuz, "dahili 12", iki numara bir hücrede, İtalya'nın sıfırı; üç okuyucu (sunucu, Belge Paylaş, cari kartı) aynı sonucu vermeli; numarası düzelen kişide kime kaç kez ilkesi · kabulde kayıtlı cari: adı, adresi, vergi bilgisi kimin kalır; carinin kendi kartı değişir mi

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-22 · Yurt dışı telefonun sonundaki ek
Almanya'daki müşterinin telefonunu "+49 1512 3456789 (2)" diye yazdınız. Program sondaki 2'yi de numaraya katıyor; WhatsApp iletisi yanlış numaraya gidiyor.

- A (ÖNERİ): Sondaki "(2)" ya da "-12" numaraya katılmasın, ileti doğru kişiye gitsin.
- B: Böyle numara geçersiz sayılsın, ileti gitmesin; siz düzeltin.
- C: Uç durum, böyle kalsın.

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

### S-258-58 · Teklifi, kayıtlı bir müşteriyle kabul etmek
UÇ DURUM DEĞİL.
Elle yazdığınız teklifi kabul ederken listeden kayıtlı müşteriyi seçtiniz. Müşterinin kartında ilçe ve il boş; program onları teklifteki alıcıdan tamamlıyor. Kartta "Kızılay Cad. 5 Çankaya Ankara", teklifte "Kadıköy / İstanbul" varsa siparişte ikisi yan yana çıkıyor. Vergi numarası boşsa o da tekliften geliyor.

- A (ÖNERİ): Siparişin alıcısı yalnız müşterinin kartından gelsin; kartta boş olan boş kalsın. Fatura da zaten karttan alıyor.
- B: Bugünkü gibi boşlar tekliften tamamlansın.
- C: Alıcının tamamı teklifte yazdığınız gibi kalsın, yalnız borç o müşteriye yazılsın.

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
- 500'ü aşan seçimde PDF / ZIP nedenini söyler (önceden sessizce ilk 500'ü alıyordu).
- Eski kayıtta duran, dokunulmamış tuhaf tarih Kaydet'i durdurmaz. Faturanın ödeme bölümü yeniden çizilirse geçersiz tarih Kaydet'te bir kez söylenir.
- 0'sız Türk cebi ekiyle yazılmışsa ("500 111 22 33-12") yurt dışı sayılmaz; 0'lı yazılışındaki gibi "Numara eksik ya da fazla haneli" der.
- Yurt dışı numarada tire hem ek ("- 12") hem numaranın kendi ayracı olabilir. Tireden önceki rakamlar ülkesinin olağan numara boyundaysa sonrası ektir, kısaysa numaranın son parçasıdır.
- Enter önceki listeden seçmez: yazılan adla bire bir tutan tek ürün varsa o gelir, yoksa yeni liste açılır.
- İpucundan "Uygula"nan fiyat elle yazılmış sayılmaz: ürün değişince yeni ürünün fiyatı gelir. Siparişte Yetkili tekliftendir.
- Silinenler'de arama yalnız görünen metne bakar.
