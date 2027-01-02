# BAĞIMSIZ KONTROL — ilk-acilis-kart: 2.5.7'den gelen dosyanın ilk açılışı; karttaki borcun izi; silinen ve geri dönen belge; Kalanın Tamamını düğmesi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4 diff e8010c98f HEAD -- server/lib/obligation-queue.mjs server/lib/invoice-advance.mjs server/lib/invoice-restore.mjs server/routes/invoices.mjs server/routes/stock.mjs server/routes/plans.mjs server/routes/report-center.mjs client/assets/admin.js`
- Aynı dosyalardaki farkın bir kısmı öbür iki paketindir; hepsi okunur, derin inceleme bu paketin konusunadır.

## BU PAKETTEKİ SATIRLAR
- 81, 126, 128, 132, 31, 32 ve 127'nin yedinci kontrolde ve sonrasında düzeltilen eksik yerleri (124 dayandığı onaylı kuraldır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ilk açılış: ESKİ ağacın koduyla veri klasörü üretip (test/helpers.mjs startTestServer, dataDir) AYNI klasörü YENİ ağaçla açın (-shm dosyası kopyalanmaz); ölçü: her müşteride ilk okuma = yeniden başlatma sonrası okuma = ertesi gün okuma; bakiye ve Gecikmiş ESKİ ile aynı; şirket açılıyor mu. Müşteri çeşitleri: iki kart, kapanmış kart, tahsilatı silinmiş kart, borcu silinmiş / küçülmüş kart, stok satışlı kart, çekli, şüpheli, iadeli, devredilmiş dosya (2.5.5 – 2.5.7), iki şirket, yedekten geri yükleme, Devri Yenile · kart + ödeme, kart + Alacak Yaz, silme + geri yükleme ikizi · düğme: mahsuplu, avanslı, Borç / Alacak Yaz'lı fatura; yazılan tutarla belge kapanıyor mu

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

### S-258-126 · Taksit kartından sonra gelen eski tarihli borç
**Uç durum. 2.5.7'de de var.** 500 (vade 20 Ekim) ve 600 (15 Aralık) iki fatura tek kartta: 5 Kasım 550, 5 Ocak 550. Karttan önce yanlışlıkla silinmiş 300'lük borç (vade 20 Ekim) Silinenler'den geri geliyor. 26 Ekim'de Gecikmiş 0, doğrusu 300: borç kartın içine girmiş sayılıyor. Yanlış müşteriye yazılmış stok satışı bu müşteriye alınınca da böyle.

- A (ÖNERİ): Düzelsin (tek satırlık).
- B: Sonraki sürümde düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-128 · Değersiz yazmada üç uç durum
**Uç durum.** FREN: ailenin son turu S-258-120 = A ile kullanıldı.

| # | Örnek | Bugün | Doğrusu |
|---|---|---|---|
| 1 | Kasım'daki 720 ve 600'lük iki fatura 20 Kasım'da icraya verildi, programa 15 Aralık'ta 20 Kasım tarihiyle girildi; arada, 10 Aralık'ta, tam 1.320'lik yeni fatura kesilmişti. Kayıt değersiz yazıldı. (Bunu ben bozdum; 2.5.7'de doğru.) | Gecikmiş 1.320; KDV payı 120 | Gecikmiş 0; KDV payı 220 |
| 2 | 1.200 ve 1.100'lük iki fatura. 1.100 şüpheliye alındı, 600'ü değersiz yazıldı, kalan 500 çıkarıldı; anlaşma bozulunca 500 yeniden şüpheliye alınıp değersiz yazıldı | Gecikmiş 700 (2.5.7'de 100) | 1.200 |
| 3 | Yarısı ödenmiş, yarısı değersiz yazılmış 1.200'lük satışın malının yarısı stok kartından geri alındı; müşterinin vadesi daha önce gelen 5.000 borcu var | Program durmuyor, borç 4.400'e iniyor | Program dursun, borç 5.000 |

- A (ÖNERİ): Üçü de düzelsin, tek tur.
- B: Yalnız birincisi (kendi hatam) düzelsin; öbür ikisi uç durum, böyle kalsın.
- C: Uç durum, üçü de böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-132 · Alışla Mahsup Et yapılmış fatura Düzenle'de
**Uç durum. 2.5.7'de de var.** 30.000'lik satışın 4.000'i aynı firmadan alışla mahsup edildi, Kalan 26.000. Fatura Düzenle'de açılıp "Kalanın Tamamını Tahsil Et" denince 30.000 yazıyor; doğrusu 26.000.

- A (ÖNERİ): Düzelsin (hazır, bd3673203).
- B: Sonraki sürümde düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-124 · Borcunu bugün ödeyen müşteriye aynı gün yeni satış
**Uç durum değil. 2.5.7'de doğruydu, 2.5.8 için yazdığım S-258-92 bozdu.** Müşterinin 25 Kasım vadeli 3.000 TL borcu var. 5 Kasım'da gelip 3.000'i ödedi, aynı gün 1.000 TL'lik mal aldı. "Kalanın Tamamını Tahsil Et" 0 yazıyor ("avansı karşılıyor"); doğrusu 1.000. Öyle kaydedilirse 1.000 Kasa'ya girmez, müşteri borçlu kalır. Taksitli müşteride de aynı (12 taksidin birini bugün ödeyip 800'lük mal alınca 0 yazıyor).

- A (ÖNERİ): Düzelsin; borcunu kapatan para avans sayılmasın. Bedeli: süren taksidi olan müşteri yeni işin kaporasını faturayla AYNI gün verirse düğme kaporayı düşmez (30.000 yazar, 25.000'i siz yazarsınız); kaporayı bir gün önce verdiğinde bugün de böyledir.
- B: Aynı; yanında "bugün alınan 5.000 bu satışın kaporasıysa düşün" notu da çıksın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-31 · Silinen kaydedilmiş fatura nasıl dönsün?
Ali'ye 1 Ekim'de 12.000 TL'lik satış yaptınız: 10 masa, 2.000 peşin, kalanı 5 taksit. Faturayı yanlışlıkla silip geri yüklediniz. Bugün "İptal Edildi" olarak döner: borç, kasa, stok ve taksitler geri gelmez.

- A (ÖNERİ): Kendi numarası ve tarihiyle, bütün etkileriyle dönsün. Engel varsa (dönem kilitli, numara başka faturada, o ayın KDV'si mahsup edilmiş) program nedenini yazsın.
- B: Taslak olarak dönsün; bakıp Kaydet deyin, yeni numara alsın.
- C: Böyle kalsın. (Hangisi olursa olsun, bu sürümden önce silinmiş faturalar bugünkü gibi döner.)

**KULLANICININ YANITI: A**

### S-258-32 · Birlikte silinenlerden biri dönemezse?
Yıldız Toptan'ın 4.000, 2.500 ve 1.500 TL'lik üç alış faturasını birlikte sildiniz, 2.500'lüğü yeniden girdiniz. Şimdi Hepsini Geri Yükle'ye bastınız.

- A (ÖNERİ): Dönebilenler dönsün (4.000 ve 1.500); dönemeyenin yanında nedeni yazsın.
- B: Biri dönemiyorsa hiçbiri dönmesin.
- C: Toplu düğme olmasın, bugünkü gibi tek tek yüklensin.

**KULLANICININ YANITI: A**

### S-258-127 · Silinen bağlı tahsilatın yıl sonu devrinden sonra geri yüklenmesi
**Uç durum. 2.5.7'de de var.** Müşterinin 500 (vade 10 Aralık) ve 1.000 (vade 10 Mart) iki faturası açık. 4 Ocak'ta 400 alındı, Kapatılacak Fatura olarak ikincisi seçildi; kayıt aynı gün silindi, 6 Ocak'ta yıl devredildi, sonra geri yüklendi. Gecikmiş 100, doğrusu 500: para eski faturaya gidiyor. Program "faturaya bağlanmadı" diye yazıyor.

- A (ÖNERİ): Düzelsin; fatura yeni yıla açık geçtiyse bağ kurulsun.
- B: Sonraki sürümde düzelsin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın.
- 81: önceki sürümle açılmış Mevcut Borç kartının borcu, güncellemeden sonraki ilk açılışta bir kez bulunup kartın açılış izine yazılır. Güncellemeden önce tutarı değişmiş kartın borcu bilinemez: boş yazılır, 2.5.7'deki sayı sürer (karar). İlk açılış HİÇBİR müşteride durmamalı, yavaşlamamalı; ilk günkü ekranlar ertesi gününkiyle aynı olmalı.
- 126: kart açılırken carinin olmayan borç karta girmez; cariye verilmiş ve karta alınmış para (ödeme) karttadır, sonradan gelmiş sayılmaz. Silinip geri yüklenen stok satışı eski kimliğiyle döner.
- 128 (3): ek ölçü yalnız stoktan iadede; devirli dosyada da geçen yılın Değersiz satırlarıyla.
- 132: Alacak Yaz / Borç Yaz ile mahsup edilmiş fatura da mahsuplu sayılır.
- Silinip geri yüklenen faturanın mahsubu, arada iade ya da bağlı para varsa kalanı kadar kurulur; yıl devredilmişse fatura yine döner. Hepsini Geri Yükle'de kartın sorusu en sona kalır.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · 129 (indirimli taksitli satıştan kısmi iade) · 131 · silinmiş borcun güncellemeden sonra geri yüklenmesinde kart izi (doğrulanmadı) · 2.5.7 ve öncesinde silinmiş faturalar "İptal Edildi" döner.
