# devir paketi — ana oturuma not
## Çelişen yerler ve seçimim
- Tasarım 'Ön İzleme'yi yeniden başlat' sözünü yalnız bir grupta değiştiriyor; aynı söz iletiler.mjs 200, 215, 316, 319, 352, 509 ve routes/devir.mjs 425, 436'da da var. Hepsi tek ada çevrildi (girdi 3.1); yarısı kalırsa kullanıcı olmayan düğmeyi arar.
- Tasarım Geri Al sonucunu yalnız 001'den okuyordu; çürütme gereği seçili şirketin kendi dosyasından (iki şirket ayrı hücre). Yedekten geri yüklemenin denetim izi 001'in dosyasına yazılıyor (routes/admin.mjs:403) → satırı gizlemek için ize güvenilmez, hazırlanan dosyadan `devir.lastUndo` silinir.
- Belirsiz yanıt ölçütü: durum 0 ya da `code` / `ileti` taşımayan ≥ 500 (app.mjs:1257'nin 500'ü ikisini de taşımaz); şirket bakımının (küçük harfli `maintenance`, iletili) 503'ü rettir; güncelleme kapısının `MAINTENANCE` 503'ü BELİRSİZDİR (goz-b düzeltti: süreç istek sürerken kapanınca kapı bunu döner).
## BAŞ MİMAR KARARI GEREKİYOR
1. Eski sözün geçtiği BÜTÜN devir iletileri değişsin mi? A (öneri, girdi böyle): hepsi. B: yalnız tasarımdaki grup → M11, M12, M13 hücreleri ve girdinin ilgili satırları çıkar.
2. 3.8 (oturumda fatura nedeni) invoices.mjs'e dokunuyor; `para` paketi de dokunuyorsa sıra gerekir. A (öneri): kalsın, bu paket sonra birleşsin. B: 2.5.5'e → N11 çıkar.
3. 'Not' kutusu "Kâr / zarar vergi öncesidir." (ölçüldü: 7 puntoda iki satıra sığar; sayı kuralı değil, yazı).
## KULLANICIYA SORULMALI
Yok (para / kapama kuralı değişmiyor).
## Dişin kanıtı (1b62dd023 kopyası; kopya silindi)
| Bozma | Kırmızı olan değişmez |
|---|---|
| admin.js: retten sonra yazılan gün silinir | kabul-kilit D4, D5 |
| hof-devir.js:1892: onay kutusu boş gelir | kabul-ekran-metin D1 |
| report-pdf.mjs: kutu hep 45 punto | kabul-api D7 |
| report.mjs:284: farkın işareti ters | kabul-api D5 |
| undo.mjs:403: sonuç başka anahtara yazılır | kabul-geri-al D5 |

Bozulmamış kopyada kabul-kilit yeniden koşuldu: çıkış 0.
## Betikler
kabul-api, kabul-geri-al, kabul-kilit, kabul-kilit-belirsiz, kabul-ekran, kabul-ekran-metin, kabul-bekleyis (33 sn gerçek bekleyiş); ortaklar: ortak.mjs, kilit-ortak.mjs, ekran-ortak.mjs. Girdinin 5. bölümündeki satırlar bu 96 hücreye dağılır (goz-b ekledi: kabul-api M14, D3'ün dördüncü cümlesi; kabul-geri-al A14, A15, D6; kabul-ekran D5).
Bakım, Bitir ve kilit retlerinde bazı yanıtları vekil uydurur (N3, N4, N7–N10, D5, K6, K9–K12); K10'da geç yazımı betik yapar. Bakım penceresi sayfanın kendi istek işleviyle açtırılır (tıklamayla değil).
## DENENMEYEN
- Yeni davranış hücrelerinin YEŞİLİ görülmedi (kod yok); ilk koşuda kırmızı kalan hücrede önce betik de okunmalı.
- Açılış bildirimi, 'Oturum Kapandı' dışındaki kapanış yolları ve 'Vazgeçilemedi' pencerelerinde 'Nereye' ayrı hücre değil (aynı işleyici).
- Oturum penceresinde kopan yanıt ve ret bildirimi; Windows; dar ekran; gerçek 100 bin satırlık kilit.
- İki satıra da sığmayan özet değeri (3.3-4'ün son cümlesi) için hücre yok.
## SONRAKİ SÜRÜME
Kilit süresinin kısalması; eski saklı raporların ön denetim cümleleri.
