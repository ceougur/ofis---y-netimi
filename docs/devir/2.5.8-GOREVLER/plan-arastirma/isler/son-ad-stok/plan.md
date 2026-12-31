# Son deneme turu: ad, yanlış kayıt, stok ve e-Belge (31.12.2026)
Program: yayındaki 2.5.7 kodu. Betikler ve çıktıları bu klasörde; "deneme-*.patch" kopyada denenen farktır (kopya silindi).

### S1a) Vergi no'su olmayan (ya da 11111111111) carinin düzeltilen adı, Düzenle ile kaydedilen belgeye geçmiyor (T1-24)
1. KOŞU: `s1.mjs` → `s1.txt`, `s1-kagit.txt`. Cari "Yanlış Ahmed Yılmaz", 600 TL'lik fatura; ad ve adres kartta düzeltildi, fatura Düzenle ile kaydedildi. Belge, liste, basılan PDF: "Yanlış Ahmed Yılmaz", "Eski Sokak 1". 11111111111'li müşteride "Kes, Sonra Gönder" belgesi sonra gönderildi: (sahte) EDM'ye giden e-Arşiv gövdesinde de ESKİ ad ve adres. Taslakta da aynı.
2. DOĞRUSU: "Doğru Ahmet Yılmaz". İkiz: TC kimlik no'lu caride aynı adımlar yeni adı yazıyor (PDF ve e-Belge).
3. SIKLIK: bazen; vergi no'suz müşterinin adı her ofiste düzeltilir. Yanlış adlı fiş ya da e-Arşiv müşteriye gider; gönderildikten sonra düzenlenmez (409), iptal gerekir. Bakiye doğru (600).
4. ÇARE (koşuldu, `s1-care.txt`): Düzenle'de cari başka cariye alınıp kaydedilir, sonra geri alınır → yeni ad gelir, bakiye 600 / 0, e-Arşiv doğru adla gider. Kullanıcı bunu tahmin edemez.
5. NEDEN: server/routes/invoices.mjs:2101 saklı alıcıyı geri veriyor; :2003 (partySnapshot) vergi no yoksa onu kartın üstüne yazıyor. ÇÖZÜM denendi (`deneme-s1.patch`, 6 satır): yalnız belgeye AYRICA yazılmış alıcı (`own`) saklanır ve korunur; gerisi karttan. Sonuç: PDF ve e-Arşiv yeni adla. duzenle-korunur-254 8/8, ebelge-240-kontrol3 14/14, fatura-215 6/6, fatura-217 21/21. Göç yok (alan belgenin kendi metninde).
6. KARAR: BM-254-ALICI (docs/devir/2.5.4-IS-LISTESI.md:623): "belgedeki alıcı yalnız AYNI caride korunur … nihai tüketicinin belgeye yazılan adı (sürüyor)" (baş mimar kararı). S-255-13 = A (docs/devir/2.5.5-IS-LISTESI.md:110): "eski fatura düzenlenince firma bilgisi güncelinden yazılır" (satıcı için; aynı yön). :136 bu iki satırı 2.5.5'e bırakmış, yapılmamış. Çözüm ikisine de uyuyor.
7. SONUÇ: SORULUR.
SORU: Müşterinin adını yanlış yazmışsınız, vergi no'su da yok. Kartta adı düzelttiniz, 600 liralık faturasını Düzenle ile yeniden kaydettiniz. Belgede hâlâ eski ad çıkıyor; e-Arşiv de eski adla gidiyor. A (ÖNERİ): Düzenle ile kaydedilen belge adı ve adresi karttan alsın (vergi no'lu müşteride zaten böyle). Bedeli: karttaki adres de yenilenir; düzenlemediğiniz belgeler değişmez. B: Program sorsun: "Kartta ad değişmiş, belgeye yazılsın mı?" Her böyle düzenlemede bir soru çıkar. C: Böyle kalsın.

### S1b) Belgeye özel alıcı adıyla kesilen faturanın iadesi (T1-25)
1. KOŞU: aynı betik "E". Belgeye özel ad yalnız programın iç kapısından yazılabildi: satış "Özel Alıcı Can Kaya", iade "Nihai Tüketici" (PDF'te özel ad yok). Ekrandan: fatura formunda alıcı adı kutusu YOK (`ekran.txt` "fatura formu alanları", ekran/bugun-fatura-form.png); v2.0.15–v2.5.3 arasından bakılan 9 sürümün ekran kodunda da `buyer` alanı yok. Ayrıca özel adlı e-Arşiv gövdesinde kişi satırı "Nihai Tüketici" kalıyor (yalnız iç kapıdan). Müşterinin iadesi e-Belge olarak gitmez (tür kâğıt).
2. DOĞRUSU: iade, satışın alıcısını taşır. 3. SIKLIK: ekrandan üretilemez. 4. ÇARE: gerekmez. 5. NEDEN: invoices.mjs:2101; `deneme-s1.patch` bunu da düzeltti (iade "Özel Alıcı Can Kaya"). 6. KARAR: docs/devir/2.5.4-IS-LISTESI.md:136'da kalan iş; kullanıcı kararı bulunamadı.
7. SONUÇ: ÜRETİLEMEDİ (ekrandan). S1a yapılırsa bedelsiz kapanır.

### S2) Ülkesi boş cari değiştirilmeden kaydedilince Türkiye yazılıyor (T1-23)
1. KOŞU: `ekran.mjs` → `ekran.txt`. "Hans Müller", Berlin, +49'lu, ülke boş: pencere "Türkiye" gösteriyor, Kaydet → kayıtta ülke "" → "Türkiye". `s2.mjs`: e-Belge gövdesinde ülke, kayıtta boşken de "Türkiye" (öncesi ve sonrası AYNI); "Almanya" yazılıysa Almanya. WhatsApp numarası 4915111122233, ülke alanı hiç kullanılmıyor.
2. DOĞRUSU: boş kalmalı. 3. SIKLIK: Excel'den gelen ya da ülkesi yazılmamış caride her Düzenle'de; belge ve ileti değişmez, yalnız karta yanlış bilgi yazılır.
4. ÇARE: yok (kutuyu elle silmek denenmedi). 5. NEDEN: client/assets/hof-accounts.js:852 `a.country || "Türkiye"`. ÇÖZÜM denendi (`deneme-s2.patch`, 1 satır): kayıtlı caride kutu kayıttaki gibi, yeni caride Türkiye. Sonuç: boş → boş (`ekran-yama.txt`). test/e2e/senaryo-dokunmadan-para.mjs:386'daki "bilinen" satırı kalkar. Yeni Cari penceresi denenmedi (kod okundu).
6. KARAR: DOKUNMADAN KAYDET, 23.12.2026 (CLAUDE.md "SON ADAYIN STANDART TESTLERİ"): "değişiklik yapılmadan kaydedilir, veri tabanında hiçbir bilgi değişmez". docs/devir/2.5.4-IS-LISTESI.md:131 DÜŞÜK diye bırakmış.
7. SONUÇ: SORULUR (karar zaten yön veriyor; tek satır).
SORU: Berlin'deki müşterinin ülkesi boş. Kartını açıp hiçbir şey değiştirmeden Kaydet'e bastınız; ülke Türkiye oldu. A (ÖNERİ): Boş kalan ülke kutusu boş görünsün, siz yazmadıkça değişmesin; yeni caride Türkiye hazır gelsin. Bedeli yok: faturada boş ülke bugünkü gibi Türkiye basılır. B: Boş ülkeli eski carilerde program bir kez "Ülke Türkiye mi?" diye sorsun (her böyle kartta bir soru). C: Böyle kalsın.

### S3) e-Belge taslağında Düzenle EDM'yi beklerken çekin vadesi değişirse (T2-76)
1. KOŞU: `s3.mjs` → `s3.txt`. Portal taslağı, 1.200'lük çek; Düzenle EDM yanıtını beklerken çekin vadesi kendi kartından 30.01.2027 → 01.03.2027. Çek düzeltme 200; fatura Düzenle 409 "Bu fatura siz bakarken değişti". Çekte vade 01.03.2027: düzeltme SİLİNMEDİ.
2. DOĞRUSU: bu. 3. SIKLIK: çok seyrek. 4. ÇARE: iletinin dediği: kart yenilenip yeniden kaydedilir (koşulmadı).
5. NEDEN: düzeltilmiş: server/routes/invoices.mjs:4753 bekleyişten sonra ikinci sürüm denetimi. Ekran sürüm bilgisini hep gönderiyor (client/assets/hof-invoices.js:2641, :2681). Sürüm bilgisi göndermeyen istek (ekran değil) çeki hâlâ ezer (aynı çıktı, 2. satır).
6. KARAR: docs/devir/2.5.5-DEVAM/ana-yanit/dk-gunluk-para.md:20 B3 (öneri uygulanmış). 7. SONUÇ: DÜŞER.

### S4) Kayda Git yanlış kişinin kaydını açıyor (T4-26)
1. KOŞU: `ekran.mjs` → `ekran.txt`, ekran/bugun-cari-CanAk-iki-sekme.png; sunucu yanıtı `s4.txt`. Tek Excel, iki sekme: "Bizim İşler" 2026/40 Lale Uz, "Karşı Taraf" 2026/40 Can Ak.
 - Hiçbir şey silinmeden: Can Ak'ın CARİ KARTINDAN Kayda Git → LALE UZ açılıyor (kartta "2026/40 · Can Ak" yazarken).
 - Lale'nin satırı Excel'den çıkıp tablo "Yerine Koy" ile yenilenince: Lale'nin GÖREVİNDEN ve cari kartından Kayda Git → CAN AK açılıyor.
 - Sayfa silinip aynı tablo yeniden yüklenince (kaynaktaki söz): görev "sayfası silinmiş" diyor, yanlış kayıt AÇILMIYOR (yeni sayfanın anahtarı ayrı).
2. DOĞRUSU: bağın yazıldığı kişi; o yoksa sormadan başkası açılmaz.
3. SIKLIK: aynı Dosya No'yu iki sekmede kullanan ofiste her tıklamada. Açılan kartta WhatsApp, Not, Telefon düğmeleri var: ileti ya da not yanlış kişiye gidebilir.
4. ÇARE: yok (sekme elle seçilip satır elle bulunur; ayrıca koşulmadı).
5. NEDEN: client/assets/hof-accounts.js:2453 ve hof-plans.js:1505 yalnız numarayı veriyor; hof-insight.js:512 numaranın İLK satırının sekmesini seçiyor (hof-core.js:1855). Görevde server/lib/dataset.mjs:706 (placeOf) "tek satır kaldıysa kayıt oraya taşınmıştır" sayıyor. ÇÖZÜM denendi (`deneme-s4.patch`, ~24 satır, göç yok): kartta zaten saklı kayıt adı (caseTitle) aranır, o kişinin satırı açılır; kişi yoksa ya da görevin sekmesi değiştiyse program sorar ve adı gösterir. Sonuç: Can Ak → Can Ak; öbür ikisinde soru çıkıyor (`ekran-yama.txt`). gorev-sayfasi-257 5/5. Taksit kartının düğmesi aynı işlevi kullanıyor: okundu, koşulmadı. Aynı sekmede iki kez geçen numara çözülmez.
6. KARAR: S-256-8 = A (docs/devir/2.5.6-IS-LISTESI.md:352): "2.5.6'da yalnız görev ayrılır; not, telefon, tahsilat ve haciz ayrı iş". Aynı dosya :353 2.4.4 kuralı: "farklı sekmede aynı Dosya No ayrı sayılır". :206 "TEKRAR DENENMEZ: düğmeyi gizleyen dördüncü koşul" → çözüm düğmeyi gizlemiyor. Çelişki yok.
7. SONUÇ: SORULUR.
SORU: Excel'inizin iki sekmesinde de 2026/40 var: birinde Lale Uz, öbüründe Can Ak. Can Ak'ın cari kartında Kayda Git'e basınca Lale Uz'un kaydı açılıyor; oradan WhatsApp'a basarsanız ileti yanlış kişiye gider. A (ÖNERİ): Program karttaki ada bakıp doğru kişiyi açsın; o kişi tabloda yoksa "bu numara şimdi Can Ak'ta, açılsın mı?" diye sorsun. Bedeli: kaydı başka sekmeye taşıdıysanız ya da tabloda adını değiştirdiyseniz her tıklamada bir soru çıkar. B: Aynı numara iki sekmede varsa hep sorsun, listeden siz seçin. C: Uç durum, böyle kalsın.

### S5) Bankaya geçmiş kartlı satış silinip geri yüklenince BSMV (T2-17 / ET-22)
1. KOŞU: `s5.mjs`, `s5b.mjs` → `s5.txt`, `s5b.txt`. 10.000 kartlı tahsilat, %2,5 komisyon, bankaya geçti, silindi, geri yüklendi. Banka +9.750, komisyon gideri (653) 250, alıcı −10.000; rapor TOPLAM'ında BSMV 11,90. "Hariç" kipte 9.737,50 / 262,50 / 12,50. Aynı gün ikinci satış (4.000) varken, Kasım'da silip geri yükleme: TOPLAM 333,34 + 16,66 = 350.
2. DOĞRUSU: hiç silinmemiş ikiz: bütün sayılar AYNI. 3. SIKLIK: seyrek; kayıp yok. 4. ÇARE: gerekmez.
5. NEDEN: yalnız görünüm: silinmeyle ters kaydedilen eski fiş ve onun ters kaydı raporda BSMV 0 ile duruyor (+250 / −250; ikisi birbirini götürüyor), yeni fiş 238,10 + 11,90. server/lib/bank/movements.mjs:863, :886 (BSMV kalemden okunuyor, kalem yeni fişe geçti). 780 ve 770 bu işte hiç kullanılmıyor (komisyon 653). KDV raporu ayrıca açılmadı; BSMV KDV hesabına yazılmıyor (mizan okundu).
6. KARAR: bulunamadı (docs/devir ve sürüm listeleri "bsmv + geri yükle", "restoreSale" ile arandı). 7. SONUÇ: DÜŞER.

### S6) Aralık'ta silinip Ocak'ta geri yüklenen stok girişi (13/3-p2.10)
1. KOŞU: elestiri/soru-2/stok-ek.mjs → `s6-ofis---y-netimi.txt`. 10a: açılış 21 × 100 = 2.100 (kilitli ve kilitsiz). 10b: araya giren 180'lik alış iptal edilince kart 100.
2. DOĞRUSU: ikiz 21 × 150 = 3.150; 10b'de kart 150. 3. SIKLIK: çok seyrek; yıl sonu stok değeri 1.050 düşük.
4. ÇARE (bağımsız göz koştu, stok-ek.txt E1–E4): karta 150 yazmak düzeltmiyor (kart zaten 150); 151 yazıp yeniden 150 yazmak, sonra kilitleyip devretmek açılışı 3.150 yapıyor.
5. NEDEN: önceki planın tarifi YANLIŞ: timelineOf geri yüklenen girişi zaten ilk yazıldığı anla sayıyor. Asıl neden server/lib/stock-price.mjs:334 (correctedPricesAt): 31 Aralık fiyatını yalnız DÜŞEN belgeler için yeniden okuyor, geri gelenler için okumuyor; latePricesOf (:278) de 10b'deki girişi yeni yıla taşımıyor. ÇÖZÜM denendi (`deneme-s6.patch`, 12 satır): 10a kilitli / kilitsiz 3.150, 10b 150 (`s6-kopya.txt`); 2k, 8, 8b satırları değişmedi. Testler: alis-fiyati-257 8 geçti 3 atlandı (eski sürüm etiketi isteyenler; kopyada git yok), alis-fiyati-ikiz-257 2/2, devir-d3-stok 3/3, devir-d4a6-stok-degeri 9/9, c6h-degerleme-dondurma 2/2, c6h-degerleme 12/12, devir-d4b1-uygula 7/7.
 KİLİTLİ YIL: saklanan fiyat değişmiyor: kilitten sonra geri yükleme 409 ile reddediliyor (`s6b-*.txt` a). Geri yükleyip SONRA kilitleyip devredende açılış 150'den olur (10a); kilidin sakladığı fiyat ayrıca okunmadı. Araya Aralık'ta elle 120 yazılmışsa kart 120 kalıyor (d). Küçük ve bu testlerde güvenli; Devri Yenile oturumunda, rastgele dizide ve büyük dosyada hız denenmedi.
6. KARAR: S-D4B1-1 = A (docs/2.5.2-IS-LISTESI.md:284): "K'deki kart fiyatı — 700,00 TL (devir K gününün değerini dondurur; devirli = devirsiz)"; örneği karta Ocak'ta yazılan fiyattı. Aynı örnek için BAŞ MİMAR yanıtı var (docs/devir/2.5.7-IS-LISTESI.md:233): "bugünkü gibi (S-D4B1-1 = A …), BİLİNEN SINIR; ikizde karar istisnası" — kullanıcıya sorulmamış. Kullanıcının İKİZ ilkesi (25.12.2026): "geri alınan işlem hiç yapılmamış gibi olur". İki yön ayrıştığı için kullanıcı karar verir.
7. SONUÇ: SORULUR.
SORU: 20 halıyı 100'den, 1 halıyı 150'den aldınız. 150'lik girişi Aralık'ta yanlışlıkla sildiniz, 4 Ocak'ta geri aldınız, yılı devrettiniz. Yeni yıl 21 × 100 = 2.100 ile açılıyor; hiç silmeseydiniz 3.150 olurdu. A (ÖNERİ): Hiç silinmemiş gibi 3.150. Bedeli: yalnız böyle geri alınan üründe yıl sonu stok değeri değişir; soru çıkmaz, kilitli yıl değişmez. B: 31 Aralık gecesi kartta yazan fiyat, 2.100 (bugünkü). C: Uç durum, böyle kalsın; fiyatı karta önce başka, sonra doğru yazarak düzeltirsiniz.

### S7a) e-Belge kullanım kaydı bozulursa program açılmıyor (server/app.mjs:280)
1. KOŞU: `s7.mjs`, `s7c.mjs` → `s7.txt`, `s7c-ofis---y-netimi.txt`. Dosya baştan sona ya da ortadan bozuk: PROGRAM AÇILMADI ("file is not a database" / "database disk image is malformed"). Dosya boş ya da silinmişse açılıyor, kayıt şirketten yeniden kuruluyor (8 iz → 8 satır).
2. DOĞRUSU: program açılmalı; bu dosya yalnız gönderim sayacı. 3. SIKLIK: çok seyrek (elektrik kesintisi, disk hatası); bedeli bütün iş günü.
4. ÇARE (koşuldu): program kapalıyken bozuk e-belge-kullanim.sqlite dosyası silinince açılıyor, sayılar geri geliyor (8 → 8). Kullanıcı bunu bilemez, destek ister.
5. NEDEN: server/lib/einvoice/kullanim-defteri.mjs:36 (openUsageLedger) hatayı aynen fırlatıyor. ÇÖZÜM denendi (`deneme-s7.patch`, ~17 satır): yalnız "dosya bozuk" hatasında dosya ".bozuk-<tarih>" adıyla kenara alınır, kayıt şirketlerden yeniden kurulur; yalnız günlüğe yazıyor, yöneticiye ekran bildirimi eklenmedi. Program açıldı, 3 iz → 3 satır. createapp-acilis-geri-alma-249 23/23, edoc-kullanim-birim-247 10/10, -kesinti 1/1, -yedek 4 geçti 1 atlandı. Kaybolabilen: SIFIRLANMIŞ ya da eski yedekten dönmüş şirketin eski sayıları (şirkette izi kalmayan); kenardaki dosyada durur. Windows denenmedi (ders 48).
6. KARAR: S4, 27.10.2026 (kullanim-defteri.mjs:1): "Yedekten Geri Yükle ve Şirket Verisini Sıfırla sayacı ETKİLEMEZ". Bozuk dosya için karar bulunamadı.
7. SONUÇ: SORULUR (ET-51 ile aynı soruda sorulabilir).
SORU: Elektrik kesintisinde e-Fatura gönderim sayacının dosyası bozuldu; ertesi sabah program hiç açılmıyor. A (ÖNERİ): Program bozuk dosyayı kenara koyup açılsın, sayacı kayıtlarınızdan yeniden kursun, yöneticiye bir kez yazsın. Bedeli: verisi sıfırlanmış şirketin eski gönderim sayısı eksik görünebilir. B: Program açılsın, siz onaylayana kadar e-Belge gönderimi kapalı kalsın. C: Uç durum, böyle kalsın (destek dosyayı siler).

### S7b) İki kişi aynı faturanın aynı kalemini aynı anda iade ederse
1. KOŞU: `s7.mjs`, `s7b.mjs` → `s7.txt`, `s7b.txt`. 10 adetlik belge, iki kullanıcı, EDM yavaşlatılmış; satış ve alış iadesi; doğrudan, iki taslaktan, Düzenle ile büyütme (4 + 4 → 6 + 6); Kes ve Gönder / Kes, Sonra Gönder / Kaydet. Toplam iade her seferinde 10 (hiç 20 olmadı); cari −1.200 → 0, stok 110 → 100; ikinci numara harcanmadı.
2. DOĞRUSU: bu. 3. SIKLIK: çok seyrek; para kaybı yok. 4. ÇARE: gerekmez.
5. NEDEN: Kes ve Gönder'de ilk miktar denetimini iki istek de geçiyor (EDM beklenirken; invoices.mjs:4681-4687), ikincisini defter kapısı 409 ile geri alıyor. İletisi ürkütücü: "kayıt defterler arasında sapma oluşturacaktı … yöneticinize bildirin"; öbür yollarda "en çok 0 Adet iade edilebilir". Cümle düzeltmesi SONRAKİ SÜRÜME (sayı doğru).
6. KARAR: bulunamadı (gerek yok). 7. SONUÇ: DÜŞER.

# DENENMEYENLER
Gerçek EDM (sahte servisle koşuldu), Windows, tam test, kâhin, mutasyon. S4'te taksit kartının düğmesi, başka sayfaya geçerek açma, gizli sekme. S6'da Devri Yenile ve rastgele dizi. S2'de Yeni Cari penceresi. Deneme farkları ayrı ayrı değil, aynı kopyada birlikte sınandı.
