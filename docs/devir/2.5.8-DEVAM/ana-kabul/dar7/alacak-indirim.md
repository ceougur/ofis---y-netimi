# BAĞIMSIZ KONTROL — alacak-indirim: Kalanın Tamamını düğmesi carinin alacağını istemez; taksit indirimi faturada da düşer

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 3560605fe -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 04c112e1e -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h bcfc700cc -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 26a5707d9 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 111, 118, 91 ve 101'in beşinci kontrolde çıkan eksik yolları (7, 14 ve 92 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- müşteri ve tedarikçi; avansı, elle Alacak'ı, iade alacağı, kısmi ödemesi olan; ikisi birden · fatura formu (yeni, taslak, Düzenle, Kopyala, siparişten), peşin / kısmi / taksitli · düğmenin tutarı, yanındaki cümle, kaydedilen ödeme, sonra faturanın durumu ve bakiye · indirim: eşit / son taksit, tamamı, ödenmiş taksit, iki indirim, silme, düzeltme, geri yükleme, kart kapama, iade, Mahsup Et, devir; faturanın Ödenen / Kalan / Durum'u, Açık Faturalar, takvim, Vade Takip, kart aynı sayıyı mı söylüyor

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-111 · Eski programdan alacaklı gelen müşteride "Kalanın Tamamını Tahsil Et"
Uç durum değil. Ayşe Hanım'ın açılışta 5.000 TL alacağı var. 30.000 TL'lik fatura kesip Kalanın Tamamını Tahsil Et › Nakit dediniz. Program 30.000 yazıyor; müşteriden 25.000 aldıysanız Kasa 5.000 fazla çıkar. Alacak Yaz yapılmış müşteride ve avans verilmiş tedarikçide de böyle.

- A (ÖNERİ): 25.000 yazsın, yanında "5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et" desin.
- B: 30.000 yazsın, altında uyarsın (faturadaki Tahsilat Ekle penceresi böyle).
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-118 · İndirim verilen taksitli satış bitince sonraki fatura açık görünüyor
Uç durum değil. FREN SORUSU (indirim ailesi: S-258-91 ve 101 "son bir tur"du). Ayşe Hanım'a 1.200 TL'lik taksitli satış yaptınız, kartta 200 TL İndirim verdiniz, kalan 1.000'i ödedi. Sonra 5.000'lik satış yapıp 5.000 aldınız. Borcu 0, Gecikmiş 0, kart bitti; ama yeni fatura "Gecikti, açık 200" görünüyor ve bunu kapatmanın bir yolu yok. Aynı nedenle 200 indirimli karta 1.500 ödemiş müşterinin 5.000'lik yeni faturasında "Kalanın Tamamını Tahsil Et" 4.700 yazıyor, doğrusu 4.500. Yeni satış peşin yazılırsa sorun yok.

- A (ÖNERİ): Son bir tur. İndirim, faturada da kendi taksitlerinden düşsün; yeni fatura "Ödendi" görünsün.
- B: İndirim de Alacak Yaz gibi Mahsup Et listesinde çıksın; kalan 200'ü siz kapatın.
- C: Böyle kalsın.

DENENDİ: A ile altı örneğin altısı doğru, düğme 4.500 yazıyor, indirimin beş sınama dosyası 379 / 379 yeşil. 2.5.7'de kartta İndirim düğmesi yoktu; yerine Alacak Yaz yazılınca yeni fatura yine "açık 200" görünür, ama Mahsup Et listesinde "Alacak Yaz 200" çıkar ve kapatır.

**KULLANICININ YANITI: A**

### S-258-92 · "Kalanın Tamamını Tahsil Et" kaporayı ikinci kez yazıyor
Uç durum değil. 30.000 TL'lik mutfak siparişi için 5.000 kapora alındı; teslimde kalan 25.000 nakit ödendi. Siparişten fatura açılıp Kalanın Tamamını Tahsil Et › Nakit'e basılınca kutuya 30.000 geliyor; kaydedilirse Kasa'ya 30.000 giriyor, müşteri 5.000 alacaklı çıkıyor. 2.5.7'de de avansı olan müşterinin faturasında düğme bütün tutarı yazıyor.
Serbest meslek makbuzunda ve alışta tedarikçiye verilen avansta da aynısı olur.
- A (ÖNERİ): Düğme, düşecek avansı çıkarıp 25.000 yazsın ("Kalan 25.000,00 TL; 5.000,00 TL avans düşülür"). Avansı olan her müşterinin faturasında böyle olsun.
- B: 30.000 yazsın ama yanında "Bu müşterinin 5.000,00 TL avansı var" diye uyarsın.
- C: Böyle kalsın.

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

### S-258-7 · Taksitte pazarlık indirimi
Ayşe Hanım'ın 12.000 TL borcunu 6 taksite böldünüz; birini ödedi, sonra 1.200 TL indirim yaptınız. Bugün kartın Toplam'ını 10.800 yaparsanız indirim müşterinin borcundan düşmüyor, hatırlatmada yeniden isteniyor.
Daha önce A demiştiniz (Toplam düşünce program sorsun). İnceledim: geçen yıldan devredilen ve faturalı kartlarda o yol çalışmıyor, çünkü program bu kartlarda Toplam'ı değiştirtmiyor. Aynı sonucu her kartta veren daha basit bir yol buldum.

|  | Bugün | A, eşit bölünce | A, son taksitten |
|---|---|---|---|
| Taksit 2–5 | 2.000 | 1.760 | 2.000 |
| Taksit 6 | 800 | 1.760 | 800 |
| Kartın kalanı | 8.800 | 8.800 | 8.800 |
| Müşterinin borcu | 10.000 | 8.800 | 8.800 |
| Hatırlatmada istenen | 1.200 | 0 | 0 |

- A (ÖNERİ): Kartta İndirim düğmesi olsun. Toplam 12.000 kalır, yanında 1.200 indirim ayrı yazar; Kalan ve müşterinin borcu 8.800 olur. İndirimi ister beş taksite bölersiniz, ister son taksitten düşersiniz; tahsilat penceresi de indirimli taksiti (1.760) önerir. Silinince kart eski hâline döner.
- B: İlk söylediğim gibi: Toplam 10.800'e insin, sayılar aynı. Yalnız bu yıl açılmış, faturasız kartlarda çalışır.
- C: Böyle kalsın; kılavuza "indirimi cari kartında Alacak Yaz ile girin" yazılsın.

**KULLANICININ YANITI: A**

### S-258-14 · Günlük işte yanlış görünenler
Bunlar devirle ilgisiz. Müşterinin borcu yine doğru; yanlış olan fatura listesi, kart, Vade Takip, gecikmiş tutar, stok değeri ya da rapor. Düzelince bazı müşterilerde Gecikmiş Borç artar, çünkü bugün eksik görünüyor.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| Faturalı taksitte 1.200 TL indirim yaptınız, müşteri kalanını da ödedi | Borç 0; Fatura listesi yine "Vadesi Geçti, 1.200 açık" diyor | "Ödendi" der |
| 12.000 TL'lik faturanın son taksitlerini silip ya da küçültüp müşteriden 7.000 TL aldınız | Borç 5.000, kartta Kalan 4.000 | Kartta da 5.000 |
| Haziran'ı kilitlediniz. Hem alıp hem sattığınız firmayla Temmuz'da Mahsup Et yaptınız, 1.200 TL borç kaldı | Vade Takip'te ve zilde bu borç yok; Alacak Yaşlandırma "vadesi gelmemiş" diyor | Hepsinde 1.200, mahsup günüyle |
| İki taksit kartı olan müşteriden 800 TL'lik mal geri geldi, 400 borcu kaldı | Kartta Kalan 200, gecikmiş 100 | Kalan 400, gecikmiş 300 |
| Yanlışlıkla silinen borç geri yüklendi; arada mal iadesi vardı | Gecikmiş 160 | Gecikmiş 100 |
| Çekte Taksite Say'a Hayır deyip kaydettiniz | "Güncellendi" diyor, çek taksitte kalıyor | Çek taksitten çıkar |
| Tanesi 100 TL olan halıya yanlışlıkla 1.000 yazıp o alışı iptal ettiniz (2.5.7'den önce) | Ürün kartında fiyat hâlâ 1.000; 20 halı 20.000 TL görünüyor | Program böyle ürünleri bir kez listeler; onayladığınız 100'e döner, 20 halı 2.000 olur |
| Kasadan 70, bankadan 400 TL faturasız gider yazdınız | Gelir Tablosu'nda var, Gider Raporu'nda yok | İkisinde de var |
| 600 TL'lik kartın 150'sini Alacak Yaz ile kapattınız | Raporda Ödenen 100, Kalan 350; 150 hiç yok | 150 kendi sütununda |

- A (ÖNERİ): Dokuzu da düzelsin.
- B: Yalnız ilk yedisi düzelsin; iki rapor kalsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 111: düğmenin düştüğü alacak, belgenin kendi yönündeki ve belgeye gerçekten ulaşan paradır; müşteride alacak, tedarikçide borç düşer. Hem alıp hem satan caride not düşülmez; taksitli belgede cümle kısalır; müşteriye geri verilen para avans sayılmaz.
- 118: taksit indirimi fatura durumunda da kendi taksitlerinden düşer; faturada "Ödenen" sayılmaz, ayrı satırda yazar (S-258-14 = A).
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · indirimli satışın tam iadesi (müşteri indirim kadar alacaklı kalır) · iki indirimden biri silinince kuruş farkı · taksitleri tamamen silinmiş kartta Kalan'ın indirim kadar fazla görünmesi · araya tahsilat girerse indirimin yeniden bölünmesi.
