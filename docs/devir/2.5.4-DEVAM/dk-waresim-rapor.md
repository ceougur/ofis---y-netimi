GERİLEME / KARARA AYKIRI bulgu VAR: 2 ORTA, 1 DÜŞÜK. YÜKSEK YOK.

Program: `t254-dalga1` (112c03d62), hep birleşik hâl. Eski kod: `/root/destek-ortam/ana-yk/son3`. Betikler `/root/destek-ortam/dk-waresim/s*.mjs`, ham çıktı ve görüntüler aynı klasörde `cikti/`. Pencere 2.5.3'te yok; eski ↔ yeni karşılaştırması yalnız (e)'de yapıldı.

## Bulgu 1 — ORTA (gizlilik): aynı kayıt numarası iki tabloda varsa işaretler yanlış tabloya bağlanır; ev sahibinin adı ve telefonu kendiliğinden işaretli gelip görsele yazılır
- Aykırı olduğu karar: "program o kullanıcı ve o tablo için hatırlar; hiçbir alan (ev sahibinin adı, telefonu, sonradan eklenen sütun) kendiliğinden işaretli gelmez."
- Yeniden üretim (`s1.mjs`): "2026/1" hem Satılık hem Kiralık'ta var. Satılık'taki 2026/1 kartında EV SAHİBİ ve TELEFON işaretlenir. Kiralık'a geçilir, oradaki 2026/1 kartında pencere ilk kez açılır.
- Beklenen: işaretli alan 0. Gelen: `["EV SAHİBİ","TELEFON"]`; görselde "Gizli Ev Sahibi" ve "0500 777 66 55" yazılı (`cikti/s1/iki-sekme.png`). Kiralık'ın öbür kartında (2026/9) işaretli alan 0, yani tablo işaretsiz.
- Ters yön (`s10.mjs`, `s11.mjs`): işaret yalnız Kiralık kartında konur. Saklanan: Satılık `["EV SAHİBİ"]`, Kiralık `[]`. Sonra Satılık'ın başka kartı (2026/2) EV SAHİBİ işaretli açılır; Satılık'ta hiç işaret konmamıştı.
- Neden: `client/assets/hof-doc-share.js:87` `satirOf` satırı yalnız `__hofKey` ile arıyor, ilk bulunan satırın sekmesi `tab` oluyor. Sütun türü de o satırın tablosundan okunuyor. Komşu kod açık sekmeye bakıyor: `hof-choices.js:15-19`, `hof-alerts.js:321`.
- En küçük düzeltme: `satirOf`, `hof-choices.js` `rowFor` gibi önce açık sekmedeki satırı arasın.
- Aynı durumda seçim de boşalmıyor: Satılık'ta tiklenen resim, Kiralık'taki aynı numaralı kartta tikli duruyor ("Kart değişince küme boşalır"). Belgeler kayıt numarasına bağlı olduğundan liste zaten aynı; ayrı bulgu sayılmadı.

## Bulgu 2 — ORTA: arşiv yılında her işaret değişiminde "Arşiv Yalnız Görüntülenir" penceresi açılıp düğmeleri örtüyor
- Aykırı olduğu karar: 3.9 e "Kaydetme hatası (arşiv yılı 403, bağlantı) sessizdir: kopyalama sürer, hata bildirimi çıkmaz."
- Yeniden üretim (`s12.mjs`, `s13.mjs`): `/?arsiv=2025` açılır, resim tiklenir, WhatsApp'a basılır, ODA işaretlenir.
- Beklenen: hiçbir bildirim yok. Gelen: "2025 arşivi yalnız görüntülenir; kayıt eklenemez, değiştirilemez, silinemez. Kayıt girmek için çalışma yılına dönün." penceresi üstte; 'WhatsApp İçin Kopyala' tıklanamıyor (`cikti/s12/once.png`). 'Tamam' denip FİYAT işaretlenince yeniden çıkıyor. Her seferinde kapatılınca kopyalama çalışıyor, yapışan görsel ön izlemeyle aynı.
- Neden: `hof-doc-share.js:195` `isaretleriKaydet` hatayı yutuyor, ama 403 yanıtı `archive-read-only` olayını da yayıyor; pencereyi `hof-devir.js:761` açıyor. Paketin iki test dosyasında arşiv adımı yok (`arşiv` / `arsiv` araması boş).
- En küçük düzeltme: arşiv görüntülenirken (`HOF.archiveYear`) kayıt isteği hiç gönderilmesin; ekran senaryosuna arşiv adımı eklensin.

## Bulgu 3 — DÜŞÜK: pencere açılınca klavye odağı arkadaki düğmede kalıyor
- Aykırı olduğu karar: temel şart ("müşteri uğraşmadan"); ayrıca `hof-core.js`'in kendi kuralı: "Odak hemen (eşzamanlı) verilir".
- Yeniden üretim (`s7.mjs`, `s8.mjs`): karttaki WhatsApp düğmesinde Enter'a basılır. Odak 1,2 sn sonra hâlâ o düğmede. İkinci Enter ikinci bir 'WhatsApp İçin Hazırla' penceresi açıyor (sayı 2). Fareyle açıp Boşluk'a basınca da 2. Pencereye Tab ile 33 basışta ulaşılıyor. Karşılaştırma: 'Not' penceresinde odak yazı alanına gidiyor.
- Neden: `HOF.modal` ilk `input`'a odak veriyor (`hof-core.js:1452-1453`); bu pencerede ilk `input` gizli 'Ekranı Doldur' kutusu, odak alamıyor.
- En küçük düzeltme: 'Kime?' kutusuna `autofocus`.

## Baş mimar yorumları
1. Her 'WhatsApp'ta Aç' yeni sekme açar: UYGUN. Her basışta bir sekme açıldı; iki ayrı numarayla ayrıca denenmedi.
2. Arkadaki kart değişirse pencere kapanır: UYGUN. Başka yönetici açık kaydı silince pencere kapandı (`s6`).
3. İki hızlı basış tek işlem: UYGUN pencere içindeki düğmelerde (çift tıkta 1 sekme; Kopyala + Aç aynı anda 0 sekme, "Kopyalandı"). Pencereyi AÇAN düğmede klavyeyle geçerli değil (Bulgu 3).
4. Alanlar işaretler okunana kadar kapalı: UYGUN (yalnız kod okundu); Bulgu 3'ün nedeni bu değil, gizli kutu.
5. "Görsel hazırlanamadı…" cümlesi: metin UYGUN; koşularda hiç tetiklenmedi, ekranda görülmedi.
6. İşaret kaydı salt okunur lisansta çalışır: gerekçe UYGUN; gerçek salt okunur lisansla ekrandan denenmedi.

## Denenen, bulgu çıkmayan
- (a) localhost izinli ve ofis ağı http: A ve B kartının görseli art arda kopyalandı, yapışan her seferinde ön izlemeyle aynı, B'de A çıkmadı. localhost izinsiz: "Kopyalanamadı, yeniden basın.", sekme 0.
- (b) Tıklamadan 0 / 5 / 20 / 60 ms sonra WhatsApp'a basış: B'nin penceresinde A'nın resmiyle açık düğme görülmedi. Geri tuşu pencereyi kapattı, seçim durdu.
- (c) Eklenen sütun, silinip geri alınan sütun, ikinci şirket, silinip aynı adla açılan kullanıcı: kendiliğinden işaret 0. Silinen sütun pencerede yok. Oturumsuz istek 401.
- (d) 1–10 resim, 12.000 × 9.000, 12.000 × 12.000, 1 × 1, 1080 × 12.000, 12.000 × 300, saydam PNG, EXIF 3 / 5 / 6 / 8, CMYK, GIF, WebP: görsel üretildi, yön doğru, bilgiler en altta, Türkçe harf ve emoji okunuyor (görüntülere bakıldı). Bozuk ve yarım jpg adıyla yazıldı. En yavaş hazırlık 2,8 sn.
- (e) `frame-src` yalnız `/` ve `/index.html`'de. PDF önizleme, resim / PDF / metin yazdırma, .zip indirme, rapor yazdırma çerçevesi eski ↔ yeni aynı, güvenlik satırı hatası 0. Başlıkta, değerde HTML çalışmadı.
- (f) Tiksiz kart düğmesi wa.me açtı; galeri ile kart aynı seçimi gösterdi; başkasının sildiği resim adıyla yazıldı; yeni belge tiksiz geldi.
- (g) 390 piksel genişlikte taşma yok.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
- Çok uzun tek resimde (1080 × 12.000) görsel 288 piksel genişliğe iner, bilgi yazısı çok küçük kalır; "Bilgiler uzun" uyarısı çıkmaz. Onaylı dizginin sonucu, uç durum.
- Karttaki düğmeye fareyle çift tıklanınca pencere açılıp kapanıyor: ikinci basış pencerenin dışına düşüyor (`hof-core.js`, fark öncesinden var olan ortak davranış).

## DOĞRULANMADI
- Gerçek Chrome'da sekme arkadayken kopyalama: başsız tarayıcı sayfayı hep odakta sayıyor, burada kopyalandı.

## DENENMEYEN
- https üzerinden açılış: deneme sunucusuna tarayıcı bağlanamadı (ERR_CONNECTION_RESET, nedeni bulunmadı). localhost aynı kod yolunu kullanıyor.
- Fatura ve taksit yazdırma / önizleme; adı değişen sütun; yedekten dönen veri; belge görme yetkisi olmayan rol; serbest sayfa kartı; iki tarayıcı penceresinde aynı anda iki kart; gerçek WhatsApp.
- 403 yanıtı salt okunur lisansla değil, taklit yanıtla denendi (`s9`): bildirim çıkmadı, kopyalama çalıştı. Gerçek arşivde ise pencere çıkıyor (Bulgu 2).
