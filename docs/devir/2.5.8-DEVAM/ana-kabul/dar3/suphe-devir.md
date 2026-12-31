# BAĞIMSIZ KONTROL — suphe-devir: Şüpheli alacakta aynı gün kuralı, yeni yıl ekstresi, Devri Yenile, eskiyen KDV mahsubu

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 8b20a3b07 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 2fbdc4dc0 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h d55426f02 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h be782e7d8 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 882b3668a -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 12e544348 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h b56f3f6b4 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 15535fad7 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h bc6083f75 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 326358136 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 257a7a527 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 554e5c49f -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 547505ad0 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h caf4c264d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar3/yeni show --format=%h 47a28dbcd -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 57'nin 4., 12. ve 13. satırı (devirli müşterinin Kalan'ı, Mahsup Et listesi, mahsubun adı) · 67'nin 6. satırı (devreden KDV)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- aynı gün önce ödeme sonra şüpheli, önce şüpheli sonra ödeme; nakit, havale, karttan, faturaya bağlı, çekle; ödemeyi düzelt / sil / geri yükle / tarihini değiştir; şüpheliyi düzelt / sil / geri yükle / kısmen çıkar / tahsil et / Değersiz yaz · 1. devir, 2. devir, Devri Yenile, Devri Geri Al; devirli = devirsiz ikizi: ekstre, kart, liste, rapor, PDF, Excel, telefon · Aralık belgesi Ocak'ta değişince Devri Yenile'nin ölçüsü (iade, iade iptali, mahsup, çek, kart) · KDV mahsubu: yapılmamış, eskimiş, yenilenmiş, sonraki ay kullanmış; iki yıl arka arkaya devir · devri durduran iletinin söylediği çare gerçekten uygulanabiliyor mu

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-11 · Aynı gün hem ödeme hem şüpheli alacak
Müşterinin 500 TL borcu var. Sabah 100 ödedi, öğleden sonra kalan 400'ü şüpheli alacağa aldınız. Program sabahki 100'ü şüpheliden düşüyor: şüpheli 300, gecikmiş 100 görünüyor. Toplam borç 400, doğru.

- A (ÖNERİ): Şüpheli 400, gecikmiş 0 olsun. Şüpheliye aldıktan sonra gelen ödeme bugünkü gibi şüpheliden düşsün. Aynı gün taksit kartından ya da çekle alınan parada bugünkü sonuç sürer.
- B: Kural aynı kalsın; şüpheliye alırken program "bugünkü 100 TL bu tutardan düşecek" diye yazsın.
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

### S-258-59 · Sabah faturaya ödeme, öğleden sonra şüpheli alacak
UÇ DURUM. 27.11.2026'da aynı hâle "böyle kalsın" demiştiniz (SK-55 = C); S-258-11 ile fatura seçilmeyen hâli değişince ikisi ayrıldı.
S-258-11'de "önce ödediyse şüpheliden düşmesin" dediniz. O kural, ödemeyi yazarken fatura SEÇMEDİYSENİZ çalışıyor. Seçtiyseniz (500 borç, sabah 100 o faturaya, öğleden sonra kalan 400 şüpheliye) bugün yine 100 düşüyor: Şüpheli 300, Gecikmiş 100. Sabahki ödemenin bir kısmı daha eski bir şüpheli kaydı kapattıysa artan kısmında da aynısı oluyor.

- A (ÖNERİ): Aynı kurala uysun: Şüpheli 400, Gecikmiş 0.
- B: Şüpheliye alırken program "bugünkü 100 bu tutardan düşecek" diye yazsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-60 · Borcunun tamamı şüphelide olan müşterinin yeni yıl ekstresi
UÇ DURUM DEĞİL: devir yapan ofiste davalık müşterilerin çoğunda görünür; bakiye doğru.
Müşterinin 1.000 borcu vardı, 200 ödedi, kalan 800'ün tamamını şüpheliye aldınız ve yılı devrettiniz. Yeni yılın ekstresi Borç 800, Alacak 0 ile başlıyor. 800'ün 700'ünü alsaydınız 1.000 / 200 ile başlardı. Bakiye ikisinde de doğru.

- A (ÖNERİ): Tamamı alınınca da 1.000 / 200 ile başlasın.
- B: 800 ile başlasın, ama başına "devirden önce 200 ödendi" notu yazılsın.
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
- S-258-59, SK-55 = C'nin (27.11.2026, "böyle kalsın") ve S-M2-1 = B'nin yerine geçer; yalnız şüpheliden ÖNCE yazılmış aynı gün ödemesi için: şüpheliye alınan 3.000'in tamamı hangi tarihle olursa olsun Değersiz yazılabilir.
- Kısmen tutulan ödemede "Normal Cari Hesaba İşle" kutusu işaretli gelir; kaldırılınca ödemenin tamamı 2.5.7'deki gibi şüpheliden düşer. Tutar düzeltmesi normal borca sığmıyorsa kural kalkar, işlem reddedilmez.
- Önceki güne sonradan yazılan ödeme bakiyeyi şüphelinin altına indiriyorsa bugünkü gibi reddedilir. Ödeme silinmişken aynı gün şüpheliye alınıp geri yüklenirse hiç silinmemiş gibi olur; normal borca sığmıyorsa şüpheliden düşer. Geçmiş günle alınan şüpheli kayıt kuralın dışındadır.
- S-258-60: satırlar devir anında yazılır; önceden devredilmiş dosyada Devri Yenile ya da sonraki devirle düzelir.
- Devri Yenile: yeni yılda mahsup edilmiş ya da tahsilat / çek bağlanmış geçen yıl belgesi iptal edilirse ya da bağlı tutarın altına inerse, 31 Aralık'ta kapanmış belgede de DURUR (S-YEN-1 = A: "kayıt bağı sessizce kopmaz"). Toplamı doğru olan kart için uyarı yazmaz.
- S-258-67 (6): devreden KDV farkını sonraki bir ayın mahsubu kullandıysa yeni yıla yanlış sayı geçmez, devir durmaz.
- Mahsup Et'te geçen yılın fazla ödemesi de aday değildir. Fatura, açık şüphelinin altına düzeltilemez. Önce ödeme, aynı gün şüpheli, sonra fatura iptali reddedilir. Satış formundaki peşin de faturaya bağlı ödeme sayılır.
- S-258-61 = C (geçen yılın Cari Listesi'nin ilk açılışı böyle kalır) ve S-258-63 = A (güncellemeden önce yazılmış aynı gün kayıtları eski hâliyle kalır; kılavuzda anlatılır): bulgu değildir. Çekli Değersiz sınırındaki 123,55 / 150 farkı S-258-78 olarak SORULDU: bulgu değildir.
