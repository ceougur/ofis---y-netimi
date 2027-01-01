# BAĞIMSIZ KONTROL — rapor: Üç raporun ikinci açılışta hazır gelmesi; raporların küçük görünüm satırları

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 diff b7e2b7e6c 47a69b430 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 39 (Defter Mutabakatı, Hesap Planı Mizanı, Alacak Yaşlandırma) ve 38'in aşağıdaki satırları
- T1-34: Devirle gelen kartın Hareketler bölümünde 'Açılış (devir) ₺0,00' satırı görünüyor.
- T2-29: Eksi stokla devreden üründe 1 Ocak Bilançosu gereksiz 'Satışların Maliyeti Tahminidir' yazıyor
- T2-38: Raporlarda görünüm: %125 yakınlaştırmada alt satırda yazı izi, telefonda Bilanço tek satıra iniyor, çok toplamda satırlar üst üste, yüksek karşıtlık
- T2-39: Nakit Akışı'nda aynı günlü satırların sırası program yeniden açılınca değişebiliyor
- T2-40: Makbuzda üç satıra sığmayan müşteri adı '…' konmadan kesiliyor
- T2-42: Bağlantı kopukken açılan pencere; PDF'te 'Temmu / z' bölünmesi; yalnız iptal faturası olan carinin türü; beşten çok kart adsız
- T2-43: Hesap Planı Mizanı'ndan hesaba tek tıkla Büyük Defter açılamıyor (yeni düğme önerisi)
- T2-44: Gelir Tablosu / Bilanço'daki 'KDV Mahsubu Güncel Değil' ve 'Kesin Değil' cümleleri nereye gidileceğini ve sırayı söylemiyor
- T2-45: Önizle'ye iki hızlı tıklama iki pencere açıyor; telefonda fatura kartının toplamı taşıyor
- T2-48: Toplu Karşılığını Yaz: tür hep Diğer Giderler, neden yalnız 'Müşteri carisi', telefonda gidere yazılacak tutar yok
- T2-49: Yevmiye / Büyük Defter'de Madde No yok; çek satırında Kayda Git cariyi açıyor; veri yokken 0,00; Devir Raporu'nda 'Devir Çalışma Kimliği' kutusu
- T2-61: Toplu Karşılığını Yaz: yalnız yazılamayanlar kalınca açıklama yok; 500'den çok satırda Tümünü Seç yalnız uyarıyor; Takvim avansa 'Tahsil Edilecek' diyor
- T2-62: Telefonda fatura formu taşıyor; Düzenle'de Vazgeç listeye dönüyor; sonradan ters kaydedilen fiş geçmiş gün tablosunda hâlâ 'Ters Kaydedin' diyor
- T2-77: Raporda tarih değişmeden Ön İzle'ye basınca 'Bu Yıl' düğmesi sönüyor; hafif raporda ilk yükleme sırasında gelen kayıt sayıyı yenilemiyor
- T4-27: Devir Raporu'nda "Devir Çalışma Kimliği: devir-2026" diye iç ad görünüyor.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 39 (en önemlisi): her yazma yolundan sonra üç raporun yanıtı baştan hesapla bayt bayt aynı mı: cari, fatura (kes, düzenle, iptal, sil, geri yükle), banka, çek, stok, fiş, KDV mahsubu, şüpheli, personel, ayar (KDV, hesap planı, rapor ayarı, firma adı), kilit, kullanıcı yetkisi ve şirket izni, yedekten geri yükleme, devir, Devri Yenile, Devri Geri Al, arşiv silme, başka bağlantıdan / arka plan işçisinden yazım, program yeniden açılınca; gece yarısı ve İstanbul saati; iki kullanıcı aynı anda; büyük sonuçta bellek · 38: her satırın ekran, PDF ve Excel'deki hâli; yeni cümlelerin gönderdiği menü yolu programda var mı; düğme yetkisiz kullanıcıda; aynı günlü satır sırası değişince toplam ve sayfa bölünmesi; telefonda görünüm

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-39 · Raporun ikinci açılışı hazır gelsin
25 Aralık'ta "ön bellekten çağırmayı da ekleyelim" demiştiniz; 29 Aralık'ta çok kişili ofisin hız işini çıkarmıştınız, bu onun küçük bir parçası. 100 bin satırlık dosyada ölçtüm: Defter Mutabakatı her açılışta 12-15 saniye, Hesap Planı Mizanı ile Alacak Yaşlandırma 3 saniye bekletiyor. Öbür raporlar 2,3 saniye ve altında; Bilanço ile Gelir Tablosu'nun ikinci açılışı zaten anında.

- A (ÖNERİ): İkinci adımda yalnız bu üçü ikinci açılışta hazır gelsin. Arada bir kayıt değiştiyse yeniden hesaplansın, eski rakam hiç görünmesin.
- B: Bütün raporlar böyle olsun (daha büyük iş).
- C: Kalsın.

**KULLANICININ YANITI: A**

### S-258-38 · Görünüm küçükleri (68 satır)
Örnek: kayıt kartında tutar 2500000 diye ayraçsız yazıyor. Stoğu zaten eksi olan ürünün faturası her kaydedilişte aynı soruyu soruyor. Hiçbirinde rakam yanlış değil.

- A (ÖNERİ): İkinci adımda elden geçsin; işi büyütenler bırakılır, size listesi yazılır.
- B: Yalnız her gün karşılaşılanlar düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 39: saklanan sonuç yalnız hiçbir şey değişmemişse verilir: arada tek bir kayıt yazıldıysa, gün döndüyse, kilit, şirket, yetki, süzgeç ya da arşiv değiştiyse yeniden hesaplanır. ESKİ RAKAM GÖSTERMEK YASAK. Yetkisi az olanın sonucu yetkisi çok olana (ve tersi) verilmez. Ekran, PDF ve Excel aynı sonuçtan çıkar.
- 39'un sınırı: PDF / Excel indirince sonraki açılış yeniden hesaplayabilir (yalnız süre).
- 38: hiçbir raporda tutar değişmez; yalnız görünüm, sıra, cümle ve düğme. Satırların üretilemeyen ya da işi büyüten kısmı bırakıldı (bulgu değildir). Aynı günlü kalemlerin sırası sabit olur.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · Mizan'dan Büyük Defter'e geçen düğme yeni eklenmiştir (onaylı).
