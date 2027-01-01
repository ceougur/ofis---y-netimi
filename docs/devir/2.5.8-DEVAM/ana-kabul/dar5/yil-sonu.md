# BAĞIMSIZ KONTROL — yil-sonu: Teklif ve siparişin yıl sonu devri, tekrarlayan fatura, 1 Ocak tarihli çek, okunamayan arşiv

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farktan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 diff 23d041078 853076e4a -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h b8eef1f32 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 1d0498f48 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h d80854601 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 94, 95, 96 ve teklif / sipariş devri (aşağıdaki 3, 13 ve 14. kurallar)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- aynı sayı iki yoldan: devirli = devirsiz · sipariş: hiç / kısmen / tamamen faturalı, taslaklı, iadeli, iptalli, kapatılmış, silinmiş; yeni yılda iade, iptal, yeni fatura; ikinci devir; Devri Geri Al; Devri Yenile; iki şirket; yedekten geri yükleme; arşiv silinmiş / bozuk · tekrar: aylık, birkaç ayı kaçmış, bitiş tarihli, durdurulmuş, şablonu silinmiş / iptal edilmiş, iki tekrar, e-Belge taslağı, aynı ay iki kez gelme, program kapalıyken geçen ay, devir ile aynı gün, Devri Yenile ve ikinci devir, iki bilgisayar aynı anda · çek: 1 Ocak'ta tahsil / karşılıksız / ciro / geri alma, devirden önce ve sonra, borç çeki, senet · neden cümleleri: Türkçe mi, yapılacak işi söylüyor mu

## KULLANICIYA GÖSTERİLMİŞ KURALLAR (AYNEN)

| No | Kural | Dayanak |
|---|---|---|
| 3 | Kalan SAKLANMAZ: sipariş miktarı − yaşayan faturalardaki miktar (bu dosya + devredilmiş yılların arşivi; geçen yılın faturasına iadede bugün kullanılan yol). Fatura iptal edilir, silinir ya da geri yüklenirse kalan kendiliğinden doğru olur. Arşiv açılamazsa kalan "hesaplanamıyor" yazar ve dönüşüm durur; sessizce "hepsi kaldı" denmez (ders 4) | rapor madde 6; harita-baglar §0, T1 |
| 3b | Taslak fatura kalanı düşürmez; siparişte "Taslakta 4" yazar, ikinci taslak kaydedilirken kural 6 çalışır (taslak kaydedilirken öbür taslaklar da sayılır; fatura kaydedilirken yalnız kaydedilmiş faturalar). Reddedilmiş e-Fatura İptal Et yapılana kadar sayılır; sipariş kartı bunu yazar | BM; harita-baglar |
| 4 | Bağ satırdadır: fatura kalemi → sipariş kalemi → teklif kalemi. Faturayı Düzenle bağı taşır; Kopyala ve Tekrarla TAŞIMAZ. Tek istisna: İPTAL EDİLMİŞ siparişli faturanın kopyası bağı taşır (yeniden kesmenin yolu budur; taşımasaydı aynı mal ikinci kez faturalanabilirdi). Ürünü ya da birimi değişen satır siparişten kopar, form bunu yazar; stoksuz satıra ürün seçmek koparmaz | rapor "TEK üst belge alanı yetmez"; harita-baglar T2, T4 |
| 6 | Siparişten fazla yazılırsa program sorar, "Yine de Kaydet" geçirir (eksi stok sorusu gibi). Faturayı Düzenle'de yalnız miktarı artan satır için sorulur. Denetim faturanın yazıldığı işlemin İÇİNDE: iki kişi aynı kalanı aynı anda faturalarsa biri 409 alır. Bu sorunun onayı eksi stok onayından AYRI alandır; toplu kayıtta (Seçilenleri Kaydet) belge belge reddedilir. Silinen fatura geri yüklenince sipariş aşılacaksa aynı soru sorulur | BM; harita-baglar T3 |
| 13 | Numara `TKF` / `SIP` + yıl + 6 hane; her yıl 1'den; silinen numara yeniden verilmez; belge tarihi başka yıla düzeltilirse numara değişmez | BM |
| 14 | Yıl sonunda bütün teklif ve siparişler kendi numarasıyla iki dosyada da durur; açık siparişin kalanı doğru gelir (kural 3). Devri Yenile oturumunda teklif / sipariş yazılmaz ve siparişten fatura kesilmez: yeni yılın faturaları o dosyada görünmediği için kalan yanlış çıkardı; ileti nedenini yazar | BM; Vio ve Logo'da numara korunuyor; harita-baglar T1 |

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-94 · Yıl devredilince tekrarlayan fatura sessizce duruyor (2.5.7'DE CANLI)
Uç durum değil. 10 Aralık'ta 5.000 TL'lik kira faturası kesip "her ay tekrarla" dediniz. Yıl devredilmezse 10 Ocak, 10 Şubat ve 10 Mart'ta taslak fatura kendiliğinden gelir. Yıl devredildiyse hiçbiri gelmez, program bunu söylemez; ön denetim "Şablon yeni yıla taslak olarak taşınır" diye yazar ama taşımaz.
Onaylı devir planında vardı ("Aktif tekrarlayan faturanın şablonu yeni yıla taşınır … şablonu bulunamayan tekrar pasife alınır + uyarı"), eksik yapılmış. İlk gerçek devirler bu ay 2.5.7 ile. O zamana kadarki yol: yeni yılda ilk faturayı elle kesip tekrarı yeniden kurmak.
- A (ÖNERİ): 2.5.8'de düzelsin: tekrar yeni yılda da sürsün. Güncelleme gelince devredilmiş programlarda da kaçan ayların taslakları kendiliğinden gelsin.
- B: 2.5.8 beklenmesin, yalnız bunun için küçük bir ara sürüm çıksın.
- C: Yeni yılda sürmesin; ön denetim "Yeni yılda yeniden kurun" desin.

**KULLANICININ YANITI: A**

### S-258-95 · Yıl devredilmeden önce 1 Ocak tarihiyle işlenen çek, ERTESİ yılın devrini durduruyor
Uç durum. Ocak'ın ilk günlerinde yıl daha devredilmedi; elinizdeki çeki 1 Ocak tarihiyle "tahsil edildi" ya da "karşılıksız" diye işlediniz, sonra yılı devrettiniz. Bir yıl sonra yeni devir "Ön denetimde devri durduran 2 neden" diye durur (Alınan Çekler tutmuyor); yazdığı yol çözmez. Tarih 2 Ocak ise ya da çek devirden sonra işlendiyse sorun yok. 2.5.7'de de var; sayılar doğru, yalnız devir duruyor.
- A (ÖNERİ): Düzelsin: devrin yazdığı satır o günün ilk olayı sayılsın. Dosyadaki eski kayıtlar da düzelir.
- B: 1 Ocak tarihi girilince program uyarsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-96 · Geçen yılın arşivi bozulursa program olmayan bir yolu gösteriyor
Uç durum. Arşiv dosyası silinir ya da bozulursa pencere "Yönetici Devir Yedekleri'nden geri yükleyebilir" diyor; o listede yalnız Doğrula düğmesi var.
- A (ÖNERİ): Cümle doğrusunu söylesin: "Destek ekibini arayın; arşiv devir yedeğinde duruyor."
- B: Listeye "Arşivi Geri Yükle" düğmesi eklensin (sonraki sürüm).
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Teklif / sipariş: yıl sonunda bütün teklif ve siparişler iki dosyada da durur; açık siparişin kalanı, geçen yıl kesilen faturalar düşülmüş gelir. Arşiv okunamıyorsa kalan yazılmaz, "hesaplanamıyor" der ve siparişten fatura kesilmez. Devri Yenile oturumunda teklif / sipariş yazılmaz, siparişten fatura kesilmez, Silinenler'den geri yüklenmez; nedeni ve yolu yazar.
- 94: geçen yıl kurulmuş tekrar yeni yılda da sürer; şablon yeni yıla kopyalanmaz, geçen yılın arşivinden okunur. 2.5.5–2.5.7 ile devredilmiş programlarda da kaçan ayların taslakları güncellemeden sonra kendiliğinden gelir, her ay bir kez. Ön denetimden önce günü gelmiş taslak hazırlanır. Tekrar yeni yılda durdurulabilir.
- 94'ün sınırı: son taslak silinirse sıradaki taslak gelene kadar tekrar yeni yılda durdurulamaz.
- 95: devrin yazdığı çek satırı o günün İLK olayı sayılır; eski kayıtlarda da. Yalnız sıradır, çekin durumu ve tutarı değişmez.
- 96: arşiv silinmiş, değişmiş ya da okunamıyorsa bütün yollar aynı cümleyi yazar: "Destek ekibini arayın; arşiv devir yedeğinde duruyor." Silinmiş arşivde geçen yılın faturasına iade "fatura bulunamadı" demez.
- PROGRAM KURALI (kullanıcı, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program" — devri durduran her neden: ne oldu, neden duruyor, ne yapmalı.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 2.5.4 ve öncesiyle devredilmiş dosya · siparişli devirde oturum sınırı (Devri Yenile sürerken teklif / sipariş kapalı).
