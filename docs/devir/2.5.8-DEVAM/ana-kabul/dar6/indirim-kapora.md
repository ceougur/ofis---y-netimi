# BAĞIMSIZ KONTROL — indirim-kapora: İndirimden sonra alacaklı müşteri; silinen kapora; yetkisize görünen indirim cümlesi; Kalanın Tamamını Öde

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h b22505f51 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h f48cd3026 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h d75e59607 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 6fd944bb9 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 101 (üç satır), 102 (iki satır), 91 ve 92'nin eksik kalan yerleri (97 dayandıkları onaylı kuraldır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1–3 (Kalan toplamı = borç · Ödenen ≤ alınan para · geri alınan işlem hiç yapılmamış gibi) · 101: indirim yaz / sil / geri yükle / düzelt × faturayı iptal, Düzenle (azalt, peşin, açık, cari), iade, borcu sil, kartı kapat / sil / aç, taksit sil / ekle, karttan ve cariden tahsilat; iki indirim; iki kart; tedarikçi kartı; kilit ve devir · durduran cümlenin verdiği yol yürüyor mu (ÇIKMAZ var mı), olağan işleri gereksiz durduruyor mu · 102: kapora sil, azalt, günü değiştir, carisini değiştir, çek / POS kaporası karşılıksız / iptal, geri yükle; sonra Otomatik Dağıt, faturayı büyüt / küçült, taksit ekle / sil; siparişten parça parça fatura; kilit ve devir · 92: hem müşteri hem tedarikçi olan cari, çek / POS, kısmi yazılmış ödeme satırı, düzenleme, taslak, iade belgesi, makbuz, avansı görmeye yetkisi olmayan kullanıcı

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-101 · Taksit indiriminden sonra müşteri alacaklı çıkabiliyor (FREN SORUSU)
Uç durum. İndirim 2.5.8'de yeni; 2.5.7'de yok.

| | Bugün | Doğrusu |
|---|---|---|
| 1. 12.000'lik taksitli fatura, 1.200 indirim; fatura "Açık" kaydedilip iptal edildi | 1.200 alacaklı | dursun: "Önce indirimi silin" |
| 2. İndirim silindi, karttan 11.500 alındı, indirim Silinenler'den geri yüklendi | 700 alacaklı | dursun: kartın kalanı 500 |
| 3. 1.200'lük tek taksitli kart, 500 indirim; taksit silinip yenisi yazılmadan 900 alındı | 200 alacaklı | en çok 700 alınabilir |

- A (ÖNERİ): Son bir tur; üçünde de program dursun ve nedenini yazsın.
- B: Uç durum, böyle kalsın.
- C: Yalnız 1 düzelsin (fatura iptali en olası olanı), 2 ve 3 kalsın.

**KULLANICININ YANITI: A**

### S-258-102 · Kaporası silinen faturada taksitler yanlış bölünüyor (FREN SORUSU)
Uç durum. Borç ikisinde de doğru.
1) 30.000 TL fatura, 5.000 kapora düşülmüş, 5 × 5.000. Kapora yanlış müşteriye yazılmış diye silindi; müşteri 10 Kasım'da 6.000 ödedi; 20 Kasım'da Otomatik Dağıt'a basıldı (ilki 10 Aralık). Program 5 × 5.000 bölüyor, 11 Aralık'ta Gecikmiş 4.000; doğrusu 5 × 6.000 ve 0 (2.5.7'de doğru).
2) Kapora silindi, boşta kalan 5.000 için elle altıncı taksit eklendi, fatura 36.000'e çıkarıldı: taksitlerin toplamı 41.000, doğrusu 36.000.

- A (ÖNERİ): Son bir tur: kapora silinmişse program onu düşmesin, taksitlerin toplamı faturayı aşmasın.
- B: Uç durum, böyle kalsın.
- C: Kapora silinince program uyarsın: "Bu faturanın taksitleri kaporaya göre bölünmüştü; yeniden dağıtın."

**KULLANICININ YANITI: A**

### S-258-91 · Taksit indirimi: beş uç hâl (FREN SORUSU: indirim üç kez düzeltildi)
Uç durum; beşi de art arda alışılmadık işlem ister. İndirim düğmesi bu sürümde geliyor, 2.5.7'de yok. Örnekteki kart 12.000 TL, 6 × 2.000; indirim 1.200, eşit bölünmüş (taksitler 1.800).

| # | Ne yapıldı | Bugün | Olması gereken |
|---|---|---|---|
| 1 | Kartın taksitleri daha yazılmamış (1.200'lük borç, kart açık), 500 indirim yapıldı | Kartta İndirim 0 görünüyor; karttan 900 tahsilat kabul ediliyor, müşteri 200 alacaklı çıkıyor. İki işi olan müşteride indirimin bir kısmı öbür işin kartından düşüyor | En çok 700 alınabilir |
| 2 | Yanlışlıkla 4.000 tahsilat yazıldı, sonra indirim yapıldı, sonra yanlış tahsilat silindi | Taksitler 2.000, 2.000, 1.700 … ; 15 Aralık Gecikmiş 2.000 | Her taksit 1.800; 15 Aralık Gecikmiş 1.800 |
| 3 | Taksitli fatura "Açık" yapıldı, sonra yeniden taksitli yapıldı | İndirim taksitlere bölünmüyor; karttan 12.000 kabul ediliyor, müşteri 1.200 alacaklı çıkıyor | En çok 10.800 |
| 4 | Cari kartında indirim satırının günü, kartın açılışından önceki bir güne alındı | 3 ile aynı | En çok 10.800 |
| 5 | Cari kartında indirim satırının tutarı 20.000 yapıldı | Kabul ediliyor, müşteri 10.000 alacaklı çıkıyor | Kabul edilmez |

- A (ÖNERİ): Beşi de düzelsin, en basit yolla. 1'de program "Önce kartı taksitlendirin" desin; 2 ve 3'te indirim taksitlere yeniden bölünsün; 4 ve 5'te kayıt kabul edilmesin, nedeni yazılsın.
- B: Yalnız müşteriden fazla para aldırabilen dördü (1, 3, 4, 5) düzelsin.
- C: Uç durum, beşi de böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-92 · "Kalanın Tamamını Tahsil Et" kaporayı ikinci kez yazıyor
Uç durum değil. 30.000 TL'lik mutfak siparişi için 5.000 kapora alındı; teslimde kalan 25.000 nakit ödendi. Siparişten fatura açılıp Kalanın Tamamını Tahsil Et › Nakit'e basılınca kutuya 30.000 geliyor; kaydedilirse Kasa'ya 30.000 giriyor, müşteri 5.000 alacaklı çıkıyor. 2.5.7'de de avansı olan müşterinin faturasında düğme bütün tutarı yazıyor.
Serbest meslek makbuzunda ve alışta tedarikçiye verilen avansta da aynısı olur.
- A (ÖNERİ): Düğme, düşecek avansı çıkarıp 25.000 yazsın ("Kalan 25.000,00 TL; 5.000,00 TL avans düşülür"). Avansı olan her müşterinin faturasında böyle olsun.
- B: 30.000 yazsın ama yanında "Bu müşterinin 5.000,00 TL avansı var" diye uyarsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-97 · Kaporalı taksitli faturada üç uç hâl (FREN SORUSU: kapora ailesi iki turunu doldurdu)
Uç durum. Kapora bu sürümde geliyor; (a) 2.5.7'de doğru, kaporanın gerilemesi.
(a) 30.000 TL'lik taksitli fatura, avans yok, 5 × 6.000. Son taksit silindi, müşteri 10 Kasım'da 6.000 ödedi, Otomatik Dağıt ile yeniden 5 taksite bölündü (ilki 10 Aralık).
(b) 15.000 kapora, 5 × 3.000. 12 Ekim'de 15.000'lik, 13 Ekim'de 3.000'lik iade yazıldı; birincisi yanlıştı, iptal edildi (6.000'e düzeltilirse de aynı).
(c) 5.000 kapora silindi, Otomatik Dağıt 5 × 6.000 yaptı, sonra fatura 36.000'e düzeltildi.

| | Bugün | Olması gereken |
|---|---|---|
| (a) | 6.000 "avans" sayılıyor: 5 × 4.800, hepsi açık; 11 Aralık Gecikmiş 4.800 | 5 × 6.000, ilki kapalı; Gecikmiş 0 |
| (b) | Aralık taksiti kapalı, 11 Aralık Gecikmiş 0 | 4 × 3.000 açık; Gecikmiş 3.000 |
| (c) | Son taksit 17.000, taksitlerin toplamı 41.000 (kart 36.000) | Son taksit 12.000, toplam 36.000 |

Borç üçünde de doğru.
- A (ÖNERİ): Üçü de düzelsin; son bir düzeltme, ardından yalnız bu farka bağımsız kontrol.
- B: Yalnız (a), kaporanın bozduğu, düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin.
- 101: indirimi duran kartın borcunu kaldıran ya da indirimin altına indiren her yol durur ve "önce indirimi silin" der (iptal, peşine çevirme, silinmiş / kapatılmış Mevcut Borç kartı, stoktan satışın silinmesi dahil); indirim geri yüklenirken kartın kalanını aşıyorsa geri gelmez, nedeni yazar; bölünmemiş kartta karttan en çok indirimden sonraki kalan alınır.
- 101'in sınırları: birden çok borcu kapsayan Mevcut Borç kartı silinmiş / kapatılmışken o borçlardan biri iptal edilirse durmaz; indirim satırını başka cariye taşıma ya da Borç'a çevirme serbest; taksitleri tamamen silinmiş kartta Kalan indirim kadar fazla görünür.
- 102: kapora, kartın gününe kadar (o gün dahil) alınmış ve BUGÜN duran paradır, en çok faturada yazılı kapora kadar; silinen, azalan, günü ilerleyen, başka cariye taşınan ya da karşılıksız çıkan kapora taksitlerden düşülmez; taksitlerin toplamı faturayı aşmaz. Sınır: araya başka açık fatura girerse kartın kalanı o kadar artar.
- 91 (S-258-19 = A ile): taksit kartlarını görmeye yetkisi olmayan kişiye çıkan cümlede kartın günü ve kalanı yazmaz.
- 92: düğmenin düştüğü avans yalnız belgenin kendi yönündeki, belgeye gerçekten ulaşan paradır; karşı yönün borcu avans sayılmaz.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · indirimli satışın tam iadesinde indirim kadar eksi bakiye (bilinen sınır) · parça parça faturada kuruş farkı (54 = A) · siparişten gelen faturada kutu işaretli gelir.
