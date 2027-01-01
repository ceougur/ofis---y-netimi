# BAĞIMSIZ KONTROL — tekrar: Devirden sonra iki kez gelen tekrar taslağı; tekrar ve arşiv aramasının eksik yerleri

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 0f5ff7d66 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 4c3ecdb1a -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 98, 94 ve 96'nın eksik kalan yerleri + göç 73

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 2.5.7'nin gerçek koduyla devredilmiş dosya: eski tekrar + yenisi elle kurulmuş / kurulmamış; iki eski tekrar; aynı müşteride iki ayrı iş (kira + aidat); aynı adlı iki müşteri; alış, hizmet, makbuz, iade şablonu; aylık / üç aylık / yıllık; bitiş günlü; şablonu silinmiş / iptal; iki şirket · ilk açılış yarıda kesilirse, iki kez açılırsa, iki bilgisayar aynı anda; ay başı, ay sonu (31'i), yılbaşı, İstanbul saati · durdurulan tekrarın faturadan yeniden başlatılması · aynı ay iki taslak ya da hiç taslak · Devri Yenile (sür ve vazgeç), Devri Geri Al, ikinci devir, yedekten geri yükleme, sıfırlama, silinmiş şirket · yetkisi az kullanıcıda şerit ve liste · arşiv: silinmiş / bozuk / hiç yok iken iade araması, tekrar listesi, ön denetim · eski sürümden (2.5.5, 2.5.6) göç 73

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-98 · Devirden sonra elle yeniden kurulan tekrar: her ay iki taslak
Uç durum değil. Kiracıya 10 Aralık'ta 5.000 TL kira kesilip Tekrarla denmiş; 5 Ocak'ta 2.5.7 ile yıl sonu devri yapılmış, tekrar durmuş. 10 Ocak'ta 6.000 TL'lik fatura elle kesilip Tekrarla'ya yeniden basılmış. 2.5.8'e geçince eski tekrar da uyanıyor.

| | 2.5.7 | 2.5.8 (bugünkü hâli) |
|---|---|---|
| 10 Şubat taslağı | 6.000 | 5.000 ve 6.000 |
| 10 Mart taslağı | 6.000 | 5.000 ve 6.000 |
| 10 Ocak taslağı | – | 5.000 (Ocak zaten elle kesilmişti) |

- A (ÖNERİ): Aynı müşteride aynı kalem için devirden sonra kurulmuş bir tekrar varsa eskisi çalışmasın; program bir kez söylesin ("… için eski tekrar durduruldu, yenisi sürüyor"). Yanlışlıkla durduysa faturadan yeniden başlatılır.
- B: Böyle kalsın; fazla taslağı ofis silsin.
- C: Program sorsun: "Bu müşteride iki tekrar var, hangisi sürsün?"

**KULLANICININ YANITI: A**

### S-258-94 · Yıl devredilince tekrarlayan fatura sessizce duruyor (2.5.7'DE CANLI)
Uç durum değil. 10 Aralık'ta 5.000 TL'lik kira faturası kesip "her ay tekrarla" dediniz. Yıl devredilmezse 10 Ocak, 10 Şubat ve 10 Mart'ta taslak fatura kendiliğinden gelir. Yıl devredildiyse hiçbiri gelmez, program bunu söylemez; ön denetim "Şablon yeni yıla taslak olarak taşınır" diye yazar ama taşımaz.
Onaylı devir planında vardı ("Aktif tekrarlayan faturanın şablonu yeni yıla taşınır … şablonu bulunamayan tekrar pasife alınır + uyarı"), eksik yapılmış. İlk gerçek devirler bu ay 2.5.7 ile. O zamana kadarki yol: yeni yılda ilk faturayı elle kesip tekrarı yeniden kurmak.
- A (ÖNERİ): 2.5.8'de düzelsin: tekrar yeni yılda da sürsün. Güncelleme gelince devredilmiş programlarda da kaçan ayların taslakları kendiliğinden gelsin.
- B: 2.5.8 beklenmesin, yalnız bunun için küçük bir ara sürüm çıksın.
- C: Yeni yılda sürmesin; ön denetim "Yeni yılda yeniden kurun" desin.

**KULLANICININ YANITI: A**

### S-258-96 · Geçen yılın arşivi bozulursa program olmayan bir yolu gösteriyor
Uç durum. Arşiv dosyası silinir ya da bozulursa pencere "Yönetici Devir Yedekleri'nden geri yükleyebilir" diyor; o listede yalnız Doğrula düğmesi var.
- A (ÖNERİ): Cümle doğrusunu söylesin: "Destek ekibini arayın; arşiv devir yedeğinde duruyor."
- B: Listeye "Arşivi Geri Yükle" düğmesi eklensin (sonraki sürüm).
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 98 yalnız devri 2.5.7 ve öncesiyle yapılmış dosyada, güncellemeden sonraki ilk açılışta BİR KEZ işler (2.5.8 ile devredilende tekrar hiç durmaz). Kalemin adından ay ve yıl atılır ("Aralık 2026 Kira" = "Ocak 2027 Kira"), fiyata bakılmaz; yeniden kurulup sonra durdurulmuş tekrar da eskisini durdurur; hangisi olduğu belli değilse hiçbiri durmaz. Program bir kez, Faturalar'ın üstünde söyler.
- 98'in sınırları: kalemin adı gerçekten değişmiş, aralığı farklı ya da tek belgedeki işler iki faturaya bölünmüşse eskisi durmaz; aynı adla yeni kurulmuş ikinci iş eskisini durdurabilir (faturadan yeniden başlatılır); ofis Ocak'ı hiç kesmemişse Ocak taslağı da gelmez.
- 94: liste, ön denetim ve sayfanın açılışındaki okuma tekrarı kapatmaz; yalnız bunu açıkça söyleyen istek kapatır. Devri Yenile oturumunda tekrar taslağı yazılmaz. Ön denetimden önce günü gelmiş taslak hazırlanır.
- 94'ün sınırı: devirden sonra İLK taslak gelene kadar ve son taslak silinirse sıradaki taslak gelene kadar tekrar yeni yılda durdurulamaz.
- 96: arşiv silinmiş, değişmiş ya da okunamıyorsa bütün yollar aynı cümleyi yazar: "Destek ekibini arayın; arşiv devir yedeğinde duruyor." Hiç arşivi olmayan (devredilmemiş) programda bu cümle çıkmaz.
- PROGRAM KURALI (kullanıcı, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program" — devri durduran her neden: ne oldu, neden duruyor, ne yapmalı.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · 2.5.4 ve öncesiyle devredilmiş dosya.
