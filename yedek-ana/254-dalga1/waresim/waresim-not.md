# waresim — hazırlık notu (ana oturum için; kodu yazan ajana VERİLMEZ)
**Çelişen yerler ve seçilen (sıra: karar > plan B.6 > çürütme > tasarım)**
- Plan B.6'nın üst paragrafı "resmin altında yazı ya da içinde … S-2B açık" diyor, alttaki YERLEŞİM maddesi ve D kapatıyor → resmin içinde, en altta; tasarımın `BILGI_YOLU` seçeneği, iki görsel / iki çerçeve ve hücre 20 düştü.
- Tasarım adlı sekme ve "noopener ile null = engellendi" → çürütme: `_blank`, noopener'sız, sonra `opener = null`.
- Tasarım `whatsapp.kart-alanlari.` anahtarı → `kart-paylasim.` (sıfırlama silsin). Tasarım iz ucu + hücre 18-19'un izi → plan: yapılmaz.
- Tasarım numarada yalnız telefon adlı sütun + `waNumber` → çürütme / plan: bütün alanlar, Türk cebi + ayrılan yabancı; kural 23 örnekte denendi (numara-ornek.mjs, yanlış 0).
- Tasarım `yerlestir` AYNEN; içinde `if (pay) bilgiYeri(…)` satırı var, görev `bilgiYeri` alınmaz diyor → o satır ve `pay` çıkarılır, eşitlik ÇIKTIDAN ölçülür (A10).
- Tasarım `editCase`'i ve derlenmiş paketi değiştiriyordu (kart okuma, `hfCell`) → dokunulmaz; okuma ve biçim yeni dosyada, paketle eşlik testiyle (`tablo` paketiyle çakışma kalkar).
**KULLANICIYA SORULMALI:** yok.
**BAŞ MİMAR KARARI GEREKİYOR** (iş emrinde öneriyle yazıldı)
1. İşaret kaydı salt okunur lisansta açık (öneri: evet) / kapalı (işaretler o sürece hatırlanmaz).
2. Seçim 'Belgeler' penceresi kapanınca durur (öneri; kart ile pencere tek küme olsun) / kapanınca boşalır. Yan etki: yazdırmak için tiklenen resim kart düğmesini "WhatsApp (N Resim)" yapar; 'Seçimi Temizle' bunun için.
3. Uzun bilgi uyarısı (genişliğin 1,15 katı) yalnız tasarımda var, kararı yok: kalsın (öneri) / çıkarılsın (3.6 j, K7).
4. Boşluksuz çok uzun değerin harften bölünmesi onaylı çizimde yok, ben ekledim (yoksa sağdan kesilir). Öneri: kalsın.
**DİŞ KANITI** (kendi kopyamda, 1b62dd023; hepsi geri alındı, kopya silindi; çıktılar boz*.out)
| Bozma | Kırmızı olan 'değişmez' hücre |
|---|---|
| 1: `frame-src blob:` bütün sayfalara, `'self'`siz | A2 (admin / mobil / 404), G11 (PDF önizleme engellendi) |
| 2: kart düğmesi web.whatsapp.com'a adlı sekmeyle; .zip tıklama sırasıyla | E2, G10 |
| 3: PDF'e `X-Frame-Options: DENY`; numarada ilk rakamı atma | A11; ikinci bozma 0 ile başlayan numarada sonucu değiştirmiyor (eşdeğer), yakalanmadı → 4 ile değiştirildi |
| 4: `extractPhones` yalnız ilk numara; hücre deseninden 'telefon' çıkarıldı | K9, E17 |
Kırmızısı görülmeyen 'değişmez' hücreler: A3, K10.
Ölçüm araçları programsız denendi (oz-deneme.mjs, çıkış 0): onaylı çizim tuttu; tek kenardan kesen, sırası bozuk ve hiç kopyalamayan yakalandı. Hazırlık adımları (öbür tablo, birleştirme, başkasının ekleme / silmesi) bugünkü programda çalışıyor (oz-deneme2.mjs, çıkış 0).
**DENENMEYEN**
- Yeni davranış hücrelerinin YEŞİLE döndüğü görülmedi (kod yok; örnek kod yazılmadı). İlk koşuda kırmızı hücrenin nedeni okunmalı: betik kusuru da olabilir. Özellik varken süre ölçülmedi (bugün en uzunu 39 sn; koşu sınırı 110 sn).
- Hücre K2, K3, K6 yazıyı tuvale yazılanı GÖZLEYEREK okur (`fillText` / `toBlob`); iş emri bu yolu sabitliyor.
- Arşiv yılı (sessiz 403), 2. şirket ayrımı, serbest sayfa kartı, 3.200'den büyük fotoğraf ve süre / bellek, tarayıcı engelleyince çıkan yazı: hücre yok.
- Gerçek WhatsApp, Edge, Windows: yok (ağ ve platform dışı).
**SONRAKİ SÜRÜME:** kart tikinden sonra liste yeniden çizilince klavye odağının korunması.
Dosyalar: kabul-ortak.mjs (ortak parça), kabul-api.mjs, kabul-ekran.mjs, kabul-ekran2.mjs, kabul-ekran3.mjs; boz.py; onaylı dizgi yolu `DIZGI=` ile değişir.
