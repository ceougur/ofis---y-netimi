# BAĞIMSIZ KONTROL — kart-uclari: Eşit tutarlı kart, öbür işin kartına dokunmama, taksit indiriminin uçları

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farktan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h cee203377 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h cfcc763b8 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h cdfa56788 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h aa17ad483 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h c6c7c6841 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 81, 87 (a–d) ve 91 (1–5) (62 ve 7 dayandıkları onaylı kurallardır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Ödenen'lerin toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi; ölçü 4: devirli = devirsiz · 81: eşit iki borç, kısmen ödenmiş borç, dövizli ve KDV'li fatura, alış kartı, aynı gün, kart açıldıktan sonra faturası düzeltilen / iptal edilen / iade edilen müşteri, kilitli yıl, devir ve Devri Yenile, 2.5.7'de açılmış kart · 87: iptal + geri yükle, iade + Mahsup Et sıraları, iki kart + indirim, kapatılmış kart · 91: indirim yaz / sil / geri yükle / düzelt, indirimden önceki kaydı sil / düzelt / geri yükle, faturayı Açık yap + yeniden taksitle, cari kartından düzenleme, dönem kilidi, kartı görmeyen kullanıcı, mobil

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-81 · Eski faturası açık müşteriye yeni iş için taksit kartı açılınca eski borcun gecikmesi görünmüyor
Uç durum değil. Müşterinin 100'lük faturasının vadesi 2 Ekim'de doldu, ödemedi. 10 Eylül'de 600'lük yeni fatura kesildi (vade 1 Kasım); ertesi gün Taksitler'den bu 600 için kart açılıp 1 Kasım 300, 1 Şubat 300 diye bölündü. Borç 700, doğru.

| | 15 Ekim Gecikmiş | 5 Kasım Gecikmiş |
|---|---|---|
| Bugün (kart önce eski 100'ü içine alıyor) | 0 | 400 |
| Yeni iş fatura değil "Borç Yaz" ile girilseydi | 100 | 400 |
| Taksitler fatura formundan yapılsaydı | 100 | 400 |

- A (ÖNERİ): Kartın tutarı açık faturalardan yalnız birine eşitse kart o faturanın kartı olsun; eski fatura kendi vadesiyle dursun. ("Borç Yaz"da bugün zaten böyle.)
- B: Bugünkü gibi kalsın: kart önce en eski borcu içine alsın.
- C: Kart açılırken program sorsun: "Bu taksitler hangi borcun?"

**KULLANICININ YANITI: A**

### S-258-87 · Bir işte iptal ya da iade olunca öbür işin taksit kartı da değişiyor (FREN SORUSU: S-258-62 ailesi iki kez düzeltildi)
Uç durum. Dört hâli var.

(a) Taksitleri daha yazılmamış iş. Müşterinin iki işi var. Birincisi 500 TL: kartı açıldı, taksitleri daha yazılmadı. İkincisi 600 TL: kartı 10 Ekim, 10 Kasım, 10 Aralık 200'er taksit. Birinci işin faturası iptal edildi.

| | Borç | İkinci işin kartı | 15 Ekim Gecikmiş | 15 Kasım Gecikmiş |
|---|---|---|---|---|
| Bugün | 600 | kapandı | 600 | 600 |
| Birinci işin taksitleri yazılmış olsaydı | 600 | duruyor (kalan 600) | 200 | 400 |

(b) Mahsup Et ile tamamı kapatılmış iş. Aynı iki iş (500 ve 600); müşteriden 500 TL'lik mal alıp Mahsup Et'le birinci faturayı kapattınız, sonra o faturayı iptal ettiniz.

| | Borç | Birinci işin kartı | İkinci işin kartı | Kartların toplamı |
|---|---|---|---|---|
| Bugün | 100 | açık, kalan 100 | Toplam 500, kalan 100 | 200 |
| Mahsup Et'e basmasaydınız | 100 | kapandı | Toplam 600, kalan 100 | 100 |

(c) Mahsup Et ve iade aynı işte. Birinci iş 900 (10 Kasım, 10 Aralık, 10 Ocak 300'er taksit), ikinci iş 500 (1 Kasım 250, 10 Şubat 250). Birinci işe 250 TL Mahsup Et yaptınız, aynı işten 300 TL'lik iade geldi. Sıraları değişse de olur.

| | Borç | Birinci işin kartı | İkinci işin kartı |
|---|---|---|---|
| Bugün | 850 | kalan 600 | kalan 250 |
| Olması gereken | 850 | kalan 350 | kalan 500 |

Kartta da 250 "Tahsil Edilen" görünüyor; oysa para alınmadı, Mahsup Et yapıldı.

(d) Bir işin borcu iki karta bölünmüşse. Birinci iş 600 (21 Ekim 300, 22 Kasım 300). İkinci iş 500, iki ayrı kartta: 300 (5 Ekim) ve 200 (7 Kasım). İkinci işin ilk kartından 100 alındı, sonra o işten 400 TL'lik mal geri geldi.

| | Borç | Birinci işin kartı | İkinci işin kartları | 26 Ekim Gecikmiş |
|---|---|---|---|---|
| Bugün | 600 | kalan 500 | kalan 0 ve 100 | 200 |
| İkinci iş tek kartta olsaydı | 600 | kalan 600 | kalan 0 | 300 |

- A (ÖNERİ): Bir işte yapılan iptal ya da iade yalnız o işin kartını değiştirsin (a: 200 / 400 · b: kartların toplamı 100 · c: 350 ve 500 · d: 600 ve 0).
- B: Program iptalden ve iadeden önce hangi kartların değişeceğini yazıp sorsun; siz karar verin.
- C: Uç durum, böyle kalsın.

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

### S-258-62 · İki işi olan müşteride iade, taksit kartını yanlış küçültüyor
UÇ DURUM DEĞİL: iki taksitli işi olan müşteride her iadede çıkabilir.
Üç örnekte de müşterinin borcu doğru; taksit kartındaki kalan ve bazı günlerin Gecikmiş Borç'u yanlış. 2.5.7'de de böyle.

| Ne oldu | Bugün | Doğrusu |
|---|---|---|
| Müşterinin 600'lük işi iki taksitte (21 Ekim 300, 22 Kasım 300), 100 ödedi. Sonra 500'lük ikinci iş, o da taksitli (5 Ekim 300, 7 Kasım 200). İkinci işten 400'lük mal geri geldi, borcu 600 | İlk kartta kalan 400, ikinci kartta 200; 26 Ekim'de gecikmiş 100 | 500 ve 100; gecikmiş 200 |
| 300'lük eski faturası vardı, 200 ödedi. Sonra 600'lük iş yaptınız (vadesi 1 Haziran), yalnız 300'ünü 1 Aralık'a taksitlediniz. Eski faturanın malı geri geldi (ya da eski borcu sildiniz), borcu 400 | İlgisi olmayan kartın taksiti 300'den 100'e iniyor; 15 Temmuz'da gecikmiş 300 | Taksit 300 kalır; gecikmiş 100 |
| İki işi de taksitli. İkinci işin kartının içinden 300 aldınız, sonra o işin malının tamamı geri geldi | Aynı 300 iki kartta da "Alınan" görünüyor | Bir kez, borcu süren kartta görünür |

- A (ÖNERİ): Düzelsin: iade yalnız kendi işinin kartını küçültsün, ödenen para önce vadesi gelenden düşsün.
- B: Sayı böyle kalsın; iade ederken program "müşterinin öbür taksit kartı da değişecek" desin.
- C: Böyle kalsın.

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

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 81: kartın tutarı, kart açılırken açık olan borçlardan yalnız BİRİNE eşitse kart o borcun kartıdır (fatura, stoktan veresiye satış ve karşılıksız çek borcu dahil); öbür borçlar kendi vadesiyle durur. Eşit borç birden çoksa ya da hiç yoksa önceki kural (S123 = C) geçer. Kural canlı hesaplanır: eskiden açılmış kartlarda da Gecikmiş Borç buna göre değişir, borç değişmez.
- 87: bir işin iptali, iadesi ya da Mahsup Et'i yalnız o işin kartını değiştirir; taksitleri daha yazılmamış, Mahsup Et'le kapatılmış ya da borcu iki karta bölünmüş işte de. Borcu iki karta bölünmüş işten gelen iade, iki kartın taksitlerinden tek listeymiş gibi vade sırasıyla düşer.
- 91 / 1: taksitleri yazılmamış kartta İndirim yapılamaz, program "Önce kartı taksitlendirin" der. 91 / 2 ve 3: indirim taksitlere kendi türüyle (eşit ya da son taksitten) yeniden bölünür; kural, indirimden ÖNCE yazılmış bütün kayıtların silinmesine ve düzeltilmesine uygulanır. 91 / 4 ve 5: indirim satırının günü kartın açılışından öncesine alınamaz, tutarı kartın kalanını aşamaz; nedeni yazar.
- 91'in sınırı: indirimle silme arasında başka tahsilat varsa paylar o günkü açık taksitlere göre bölünür.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · indirimi duran kart silinemez, faturası iptal edilemez ya da indirimin altına düzeltilemez (önce indirim silinir) · iki indirimden biri silinince kuruş farkının başka taksite geçmesi.
