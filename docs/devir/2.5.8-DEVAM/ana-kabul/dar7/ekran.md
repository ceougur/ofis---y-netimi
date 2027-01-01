# BAĞIMSIZ KONTROL — ekran: Ekranların küçükleri, telefonun ikinci sekmesi, dar pencere

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac diff 461429d91^1 461429d91 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac diff be60a8e70 941037221 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 71aa37856 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac diff fb2bbf52d^1 fb2bbf52d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 48f40f42b -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 03809d453 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h 18372c489 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 121'in ilk üç satırı, 117, 38'in aşağıda yazılı satırları ve müşteri istekleri: üst satırdaki "canlı" yazısı ile duran saat kalktı; dar pencerede fatura formunun ve kartının kalemleri kesilmez
- T1-21: Kapanmış karta sayılmış senet düzeltilirken Taksite Say kutusu boş görünüyor; bağ korunuyor.
- T1-22: Stoğu zaten eksi ürünün faturası değiştirilmeden kaydedilince Stok Eksiye Düşecek sorusu yeniden çıkıyor.
- T1-25: Belgeye özel alıcı adıyla kesilmiş faturanın iadesinde o ad gelmiyor, carinin adı yazılıyor. → ET-61 (ekrandan üretilemedi)
- T1-27: Pasif POS'la yapılmış satışta başka POS seçilip geri dönülünce Tek Çekim oluyor ve Kaydet reddediyor.
- T1-29: Cari düzenlenirken grup boşaltılıp aynı grup seçilince alt grup boş kalıyor.
- T1-32: Görünüm küçükleri: kayıt kartında tutar binlik ayraçsız (2500000); KDV Mahsup penceresinde iki öğe bitişik.
- T1-33: İçe aktarma özetinde '0 kart doğrulandı' yazısı çıkıyor.
- T1-36: Kaydet ve Gönder, e-Belge durumu okunana dek görünüyor; Görev Ata'da kayda bağlama kutusu işaretli geliyor.
- T1-37: Hangi Taksite kutusu kapalıyken uzun nedenin sonu okunmuyor.
- T1-59: 'Görev Ata' adı Hızlı Arama'da ve Görevler'de iki ayrı iş için kullanılıyor.
- T1-63: Silinmiş Ocak tahsilatı devirden sonra geri yüklenince 'silindiği için' yazısı kalabiliyor.
- T1-66: Son incelemenin (ux-254 md. 8, 9, 11, 12, 13, 16; ms-254 D-4, D-5) ve kılavuzun iki söz farkı listede adıyla yok.
- T2-41: Carisi değişmiş stoklu fatura ikinci kez düzenlenince stok kartında satır günün sonuna kayıyor
- T2-50: Küçük görünüm: Taksitler 'Tümü' taşıyor, Ofis Adı Kaydet hizasız, salt okunur yedek klasörü cümlesi, görevde ad yerine dosya no
- T2-56: Tamamlanan acil görevin uyarısı ekranda kalıyor; 'Telefon yok' yazımı; kılavuzda bankayı kullanan roller arasında Uzman yok
- T2-62: Telefonda fatura formu taşıyor; Düzenle'de Vazgeç listeye dönüyor; sonradan ters kaydedilen fiş geçmiş gün tablosunda hâlâ 'Ters Kaydedin' diyor
- T2-65: Yarıda kalan Devri Yenile'nin yedekleri diskte kalıyor; telefonda şirketsiz hesapta boş kutu, bildirimler üst üste, ikinci sekme yenilenmiyor
- T2-78: Kayda Git'e çift tıklayınca Kasa penceresi açılıp kapanıyor
- T2-80: Devirli taksit kartında dönen çek 'iade' küçük yazısında yok, 'fazla 100,00' yazısı çıkıyor; mobil Tahsilat, tamamı Alacak Yaz'la kapanan kartı listelemiyor
- T3-22: Carisi değiştirilmiş stoklu fatura ikinci kez düzenlenince stok kartında satır günün sonuna kayıyor
- T3-36: Telefonda Taksitler "Tümü" düğmesi 6 piksel taşıyor; Ofis Adı'nın Kaydet'i hizasız; salt okunur yedek klasöründe yalnız disk ve virüs tarayıcısı anılıyor; Karşılığı Girilmemiş Ödeme'de tutar / gün
- T3-50: Satırsız yeni Boş Sayfa açıp eski sekmeye dönünce kart alanları Belgeler'in altına iniyor (yenileyince düzeliyor); zil açılışın ilk saniyelerinde bir eksik
- T3-51: Mesajlar açıkken bildirim soldan taşıyor; 1500 pikselde uzun toplamda tarih özetinin sonu kesiliyor; küçük ekran sınırları (2.5.6-DEGISIKLIKLER 4)
- T3-64: Tahsilat Ekle'de "Müşterinin borcu…" cümlesi tutar kutusunun altında değil, üstteki paragrafta
- T4-22: "Kaydım Nerede" araması not, telefon, haciz, serbest sayfa satırı ve personel kartında aramıyor.
- T4-25: Raporlar › İşlem Geçmişi'nde toplu silme için "aynı seferde toplam N belge" sözü yazmıyor.
- T4-28: Eski programda sekmesiz eklenmiş kayıt gizli sekmedeyse sayfa düğmesindeki sayıya hâlâ giriyor.
- T4-29: "Montajda" ile "Ölçü Alındı" aynı renkte görünebiliyor.
- T4-31: Beş küçük görünüm: kart alanları Belgeler'in altında, zil bir eksik, Mesajlar bildirimi, 12 haneli toplam, Hızlı Arama kişi bulmuyor.
- T4-35: Faturalar'da aramaya kısa bir sayı yazınca ilgisiz faturalar da çıkıyor.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- yetkisi kısıtlı kullanıcıya görünmemesi gereken ad, tutar ya da telefon bu ekranlarda görünüyor mu (Kaydım Nerede, Hızlı Arama, ipuçları, bildirimler) · öbür şirketin verisi · iki sekme ve iki kullanıcı: eski yanıtın yeninin üstüne yazması, açık formun silinmesi · çift tıklama ve Enter'ın iki kayıt açması · boş veri, tek kayıt, 10.000 satır · HTML kaçışı (ad içinde < > " ') · eski tarayıcı önbelleğiyle açılan ekran

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-121 · Ekranların beş küçük satırı
| | Satır | Uç durum mu | Öneri |
|---|---|---|---|
| 1 | Kesilmiş faturada Düzenle'yi açıp hiçbir şey değiştirmeden Vazgeç'e basınca "Girdiğiniz bilgiler kaydedilmedi" diye soruyor (2.5.7'de de) | Uç durum değil | Değişiklik yoksa sormasın |
| 2 | Çok dar pencerede (390 piksel) fatura formunun müşteri kutusu yandaki iki düğmeden "Ayşe D"ye sıkışıyor | Uç durum (çok dar pencere) | Düğmeler kutunun altına insin |
| 3 | Çok dar pencerede "Fiyatlar KDV Dahil / Genel İskonto" satırının arkasındaki gri zemin leke gibi görünüyor | Uç durum (çok dar pencere) | Dar pencerede gri zemin kalksın |
| 4 | Google Sheets'te TELEFON başlığı TELEFON NO yapılınca sütun tablonun sonuna gidiyor; yönetici Sütunları Sırala ile yerine alabiliyor | Uç durum | Böyle kalsın |
| 5 | Yarıda kalan her Devri Yenile denemesi bir tam yedek bırakıyor | Uç durum | Yedekler silinmesin, böyle kalsın |

- A (ÖNERİ): Öneri sütunundaki gibi (ilk üçü düzelir, son ikisi kalır).
- B: Yalnız birincisi düzelsin.
- C: Beşi de böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-117 · Beş küçük ekran konusu
Uç durum değil; hiçbirinde rakam değişmiyor.

| | Konu | Önerim |
|---|---|---|
| 1 | Kaydım Nerede, aranan kişinin yalnız personel kartı varsa "personel kartı burada aranmaz" diyor | Böyle kalsın; personel bilgisi gizlidir |
| 2 | Hızlı Arama artık kayıttaki kişileri de buluyor, listenin en altında | Kalsın |
| 3 | Faturalar'da aramaya kısa bir sayı yazınca ilgisiz faturalar çıkıyordu; artık 8 haneden kısası fatura kimliğinde aranmıyor | Kalsın |
| 4 | Boş Sayfa'da küçük ekranda (1366 × 768) en az yedi satır göründüğü için sayfa biraz kayıyor | Böyle kalsın |
| 5 | e-Fatura kullanan ofiste "Kaydet ve Gönder" düğmesi, fatura gönderilemeyecek bir müşteriyse hesap gelince kayboluyor | Böyle kalsın |

- A (ÖNERİ): Beşi de önerdiğim gibi.
- B: Değişmesini istediğiniz satırın numarasını yazın.
- C: 2 ve 3 de geri alınsın, 2.5.7'deki gibi olsun.

**KULLANICININ YANITI: A**

### S-258-38 · Görünüm küçükleri (68 satır)
Örnek: kayıt kartında tutar 2500000 diye ayraçsız yazıyor. Stoğu zaten eksi olan ürünün faturası her kaydedilişte aynı soruyu soruyor. Hiçbirinde rakam yanlış değil.

- A (ÖNERİ): İkinci adımda elden geçsin; işi büyütenler bırakılır, size listesi yazılır.
- B: Yalnız her gün karşılaşılanlar düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Olağan genişlikte (1366 ve üstü) hiçbir ekranın görünümü değişmez; 760 piksel ve altında fatura formunun ve kartının kalemleri Teklif formundaki gibi alt alta dizilir.
- Dokunulmamış Düzenle'den Vazgeç sormaz; dokunulmuşsa sorar. Kaydedilmiş taslakta Vazgeç önceden de sormuyordu, öyle kaldı.
- WhatsApp'ta eleme nedeninin adı "Telefon Yok" yazılır; eski gönderimlerde eski yazım durur.
- Tarayıcıyla bakılmaz (ana oturum görüntülerine baktı); siz kodu okuyun, sunucu yanıtını ve istemci işlevlerini node'da deneyin.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · çok dar pencerede öbür büyük tablolar yana kayar · çok uzun tek resimde bilgi yazısının küçüklüğü · serbest sayfada önceki kaydın düğmeleri · üst üste pencerede çift tıklama yalnız üsttekini kapatır · aynı numara iki satırdaysa ad yazılmaz · bağlantı kopukken arama kutusunun daralması.
