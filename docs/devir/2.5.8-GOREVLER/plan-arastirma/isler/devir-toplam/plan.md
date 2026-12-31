# Plan bölümü — yıl sonu devrinden sonra ekrandaki toplamlar (ET-01, ET-02, ET-03, ET-47)

31.12.2026 · ürün kodu v2.5.7 (yalnız okundu). Denenen kod kopyada; farklar `deneme-*.patch` (biçimi örnektir, olduğu gibi alınmaz). Göç hiçbirinde yok. Defter, bakiye ve Mutabakat hiçbirinde değişmiyor.
Koşular: `dene.mjs` (13 cari; 31.12 kilitli ikiz ↔ devirli; `dene-asil.txt` bugün, `dene-yeni2.txt` son kod), `eski.mjs` (v2.5.7 ile devret → yeni kodla aç → Devri Yenile → ikinci devir), `ikinci.mjs`, `mizan.mjs`, `mahsup.mjs`, `iki-eski.mjs`, `ekran.mjs`.
| Konu | Sonuç | Devredilmiş dosya (2.5.5–2.5.7) | Boyut |
|---|---|---|---|
| ET-01 Değersiz → Tahsil Edilen | SORULUR | kendiliğinden düzelir | küçük |
| ET-02 Fatura kutusu 0 | SORULUR | kendiliğinden düzelir | küçük–orta |
| ET-03 Borç / Alacak Toplamı şişiyor | SORULUR | Devri Yenile ile düzelir | küçük kod + kâhin bakımı |
| ET-47 Mahsup Et listesi (a, b) | SORULUR (3. işle birlikte) | kendiliğinden düzelir | küçük |
| ET-47 (c) iki eski belge | SORULUR (B şıkkı; ayrı ek) | kendiliğinden düzelir | orta |

### ET-01) Geçen yıl Değersiz yazılan alacak "Tahsil Edilen" görünüyor
- BUGÜN: 3.000 TL şüpheliye alındı, Aralık'ta 500 TL'si Değersiz yazıldı, Ocak'ta 700 tahsil edildi. Devredilmemiş dosya: Tahsil Edilen 700, Değersiz 500. Devredilmiş: 1.200 / 0 (`dene-asil.txt` A5). Kalan ikisinde 1.800. Rapor toplamı da kayıyor: 1.500 / 2.500 → 4.000 / 0.
  SIKLIK: Değersiz'i kullanan her ofiste. KAYIP: tahsil edilmemiş para tahsil edilmiş görünür; bakiye, Kalan, KDV payı doğru (KDV payı 100 = 100).
- NEDEN VE YERİ: `server/lib/doubtful-gl.mjs:97-102` fresh — devirle gelen kaydın düşen kısmının hepsi `collected` sayılır. Ekran ve rapor bunu toplar (`server/lib/bank/doubtful.mjs:1079-1089` summarize, `:1179` report).
- ÇÖZÜM (`deneme-et01.patch`, denendi): geçen yılın Değersiz satırları devrin sakladığı geçmişte duruyor (devir_history; satırın şüpheli kaydı da yazılı). doubtfulRows, düşen kısmı olan devir kayıtlarında bu tutarı okur; fresh düşen kısmı Değersiz ve Tahsil Edilen diye ayırır (Değersiz, düşen kısmı aşamaz).
  Sonuç: 700 / 500, rapor 1.500 / 2.500, kapanan kayıt 1.000 / "Değersiz Yazıldı"; ikizle fark yok.
- DEVREDİLMİŞ DOSYA: kendiliğinden düzelir (`eski.txt`: 500 / 0 → 700 / 500, Devri Yenile gerekmedi). "Sadece Bakiyeyi Aktar" ile devredilende geçmiş yok → bugünkü gibi kalır (BİLİNEN SINIR).
- AYNI KODU KULLANAN YOLLAR: cari kartı Şüpheli Alacak bölümü, Şüpheli Alacaklar raporu (ekran / PDF / Excel), kayıt durumu, Değersiz sınırı ve KDV payı (`doubtful.mjs:1404` heldBy artık eski Değersiz'i de sayar; doubtfulHoldingsOf zaten eski satırı yazılmamış sayıyordu), yevmiye, ikinci devir, Devri Yenile, Mutabakat.
- NASIL BOZULUR?: iki kayıtlı cari · Değersiz + tahsilat aynı gün · Ocak'ta kalan da Değersiz · ikinci devir (denendi: 700 / 700) · geçmişi okunamayan cari (eski davranış) · Değersiz Devri Yenile oturumunda silinir · Sadece Bakiye.
- TESTLER: yeni `test/devir-toplamlar-258.test.mjs` (dene.mjs'in A5, KISMI, TAMAM, FAT, KDV hücreleri + ikinci devir). Hangi yanlış kod geçerdi? Yalnız raporu düzelten → kart da okunur; geçmişteki bütün alacakları Değersiz sayan → KISMI'de 800 tahsilat var. Komşular (yeşil): devir-d4a5-supheli 22, banka-230-supheli 13, banka-230-supheli-ekran 16, supheli-degersiz-siniri-m2-251 18.
- ÇELİŞKİ DENETİMİ: 2.5.5-IS-LISTESI.md:478 ve 2.5.5-DEGISIKLIKLER.md:258 yalnız baş mimarın "bilinen sınır"ı; S-MMI-5 = A (KDV payı) aynen; S-KD3-3 = a (devirli = devirsiz) ile uyumlu. Aykırı karar yok.
- DOSYALAR: server/lib/doubtful-gl.mjs, server/lib/bank/doubtful.mjs + yeni test. BOYUT: küçük; şüpheli çekirdeği (yalnız görünen ayrım). 3. işi beklemez.
- SORU: Bir müşterinin 3.000 TL'sini şüpheliye aldınız, Aralık'ta 500 TL'sini Değersiz yazdınız. Yıl devredilince bu 500 TL, Şüpheli Alacaklar'da "Tahsil Edilen" sütununa geçiyor; Değersiz 0 görünüyor. Kalan ve bakiye doğru.
  A (öneri): 500 TL devirden sonra da Değersiz'de görünsün; devredilmiş dosyada da kendiliğinden düzelsin. B: sütunlar aynı kalsın, altına "geçen yılın Değersiz'i Tahsil Edilen'e dahildir" yazılsın. C: Uç nokta, böyle kalsın. NEDEN A: rapor, alınmamış parayı alınmış gösteriyor; düzeltme küçük.
- SONUÇ: SORULUR.

### ET-02) Fatura kutusu ve Faturalar'ın Açık Bakiye'si geçen yılın açık faturalarını saymıyor
- BUGÜN: ana sayfadaki Fatura kutusu devirden önce satış 1.400, devirden sonra 0; alış 650 → 0 (`eski.txt`). 13 carilik dosyada satış 7.200 → 900 (`dene-asil.txt` kutu). SIKLIK: devreden her ofiste. KAYIP: "Açık satış faturası yok" yazar; müşterinin borcu ve Açık Faturalar raporu doğrudur.
- DOĞRU ANLAM: devredilmemiş ikiz bütün açık faturaları sayar (taksitliler dahil). Kutu ile açılan pencerenin Açık Bakiye'si aynı istekten gelir, ikisi de 0'dır. Listede eski faturanın satırı olmaması doğru: belge arşivdedir.
- NEDEN VE YERİ: kutu ve pencere yalnız fatura tablosunu okur (`client/assets/hof-overview.js:400`; `server/routes/invoices.mjs:1750` list, toplamlar :1848-1861). Devreden fatura yeni yılda fatura değil, cari satırıdır. Şirketler Özeti'nin okuduğu sayı bu satırları zaten sayıyor (`server/routes/overview.mjs:211`; okundu, koşulmadı).
- ÇÖZÜM (`deneme-et02-et47a.patch`, denendi): liste yanıtına `carried` { adet, açık, vadesi geçmiş } eklenir: devreden fatura kalemleri (var olan devirOpenInvoiceItems) + faturası arşivde kalan taksit kartlarının kalanı. Pencerenin süzgeçleri (sekme, tarih, cari, ödeme durumu, arama) aynen uygulanır.
  Kutu ve Açık Bakiye / Vadesi Geçmiş bunu ekler; pencerede tek cümle: "Açık Bakiye'nin ₺1.400,00 tutarı geçen yıldan devreden 1 faturanındır; … dökümü Açık Faturalar raporundadır." (rapora bağlantı). Toplam (KDV Dahil), KDV ve liste satırları değişmez.
  Sonuç: 7.200 / 6.300 ve 1.220 / 1.150, her cari ve süzgeç ikizle aynı; ekranda kutu 1.900 = pencere 1.900 = rapor TOPLAM 1.900 (`ekran-yeni-faturalar.png`, bakıldı).
- DEVREDİLMİŞ DOSYA: kendiliğinden düzelir. "Sadece Bakiyeyi Aktar"da 31.12'de karşılıklı kapanmış belge sayılmaz (geçmiş yok; Açık Faturalar'da da yok).
- AYNI KODU KULLANAN YOLLAR: Faturalar penceresi (cari süzgeciyle de), ana sayfa kutusu, + Tahsilat'ın Kapatılacak Fatura isteği (aynı uç; yalnız satırları okur), PDF / Excel (satır listesi: toplam = satırlar kalsın; özetine "Geçen Yıldan Devreden Açık" satırı eklenmeli, denenmedi).
- NASIL BOZULUR?: tarih süzgeci "Bu Yıl" (eski fatura sayılmaz, doğru) · taksitli devreden fatura · netleşmiş satış / alış · iade · şüpheliye alınmış fatura · ikinci devir · Daha Fazla Göster (yalnız ilk sayfada gelir; istemci saklamalı) · süzgeçte 0 satır ama devreden var · hız (bütün carilerin borç sırası; aynı önbellek; 100 bin satırda ÖLÇÜLMEDİ, ders 53).
- TESTLER: `test/devir-toplamlar-258.test.mjs` K1, K2, AL, TK, NET, YENI, IAD hücreleri + şirket toplamı; ekranda kutu = pencere = rapor (senaryo-devir-254'e ek ya da yeni kısa senaryo). Hangi yanlış kod geçerdi? Taksitliyi unutan → TK 800; net kalanı okuyan → NET 400. Komşu: fatura-liste-243-fark 4 ve yazim-duzeni 6 (yeşil); senaryo-kutular-256 ve senaryo-d5t3-b5 koşulmadı, kod ajanı koşar.
- ÇELİŞKİ DENETİMİ: hof-overview.js:90-91 (kutudaki sayı = açılan penceredeki sayı) korunur; S229 = A, S-256-1 = A ile uyumlu; 2.5.7-IS-LISTESI.md:290 yalnız gözlem ("kılavuzda söylenir" denmiş, kılavuzda cümle yok). Aykırı karar yok.
- DOSYALAR: server/routes/invoices.mjs, client/assets/hof-overview.js, client/assets/hof-invoices.js + test, kılavuza bir cümle. BOYUT: küçük–orta; para çekirdeği değil. invoices.mjs yüzünden 3. işle aynı ajana, ondan sonra.
- SORU: Kasım'da kestiğiniz 1.400 TL'lik fatura hâlâ ödenmedi. Yılı devredince ana sayfadaki Fatura kutusu 0 yazıyor ve "Açık satış faturası yok" diyor; müşterinin borcu yerinde duruyor.
  A (öneri): kutu ve Faturalar'daki Açık Bakiye 1.400'ü de saysın; altında "1.400 TL'si geçen yıldan" yazıp dökümünü açsın. B: A'ya ek olarak eski faturalar Faturalar listesinde satır olarak da çıksın (daha büyük iş). C: kutu yalnız yeni yılın faturalarını göstersin, bu kılavuza yazılsın. NEDEN A: kutu "açık fatura yok" diyerek yanıltıyor; liste sade kalıyor.
- SONUÇ: SORULUR.

### ET-03) Şüpheli alacağı olan caride Borç / Alacak toplamı şişiyor
- BUGÜN: 3.600 borç, 50 tahsilat, 3.000 şüpheli, 500 Değersiz, Ocak'ta 700 tahsilat. Devirsiz kart 3.600 / 1.250; devirli 6.100 / 3.750; bakiye ikisinde 2.350 (`dene-asil.txt` A5). SIKLIK: şüphelisi olan her ofiste. KAYIP: müşteriye verilen ekstrede olmayan borç ve ödeme görünür.
  NEREDE: cari kartı, Cari Ekstresi, Cari Listesi ve Cari Hareketleri'nin toplamı EVET (Cari Listesi TOPLAM 9.700 / 5.400 yerine 7.200 / 2.900). Mizan ve defter HAYIR: yeni kodla aynı (`mizan.mjs`).
  İKİNCİ DEVİR: hata ters döner, 2.150 / 0 görünür; şüphelisiz ikizi 3.050 / 900 (`ikinci.mjs`).
- NEDEN VE YERİ: `server/lib/devir/plan.mjs:367` accountRows, :404-407 — özet satırlar müşteri hesabının defter toplamlarından yazılır. Şüpheliye alma bu hesapta alacak görünür ve Alacak Toplamı'na girer; aynı tutar `apply.mjs:775-800`'de ayrıca borç satırı olur. Ekstrede böyle hareket yoktur.
- ÇÖZÜM (`deneme-et03.patch`, 15 satır, denendi): özet satırlara giden toplamdan şüpheliye alma çıkarılır, şüpheli hesaba yazılmış tahsilat ve Değersiz eklenir. Aynı yerde iptalin izi için aynı düzeltme var (S-255-2 = A). Satır tutarı kısalır, bakiye ve net aynı kalır.
  Sonuç: 3.600 / 1.250; kısmî 6.000 / 1.300; Şüpheliden Çıkar'lı 2.000 / 0 (bugün 3.600 / 1.600); ikinci devir 3.050 / 900. Mutabakat yeşil.
- DEVREDİLMİŞ DOSYA: kendiliğinden düzelmez; Devri Yenile (düzeltmesiz) düzeltir (`eski.txt`: 6.100 / 3.750 → 3.600 / 1.250).
- KALAN (bugün de öyle, değişmez): bütün borcu şüphelide olan caride özet satır hiç yazılmaz (devirli 1.000 / 0, devirsiz 1.500 / 500); bakiyesi 0 cariye satır yazılmama kuralının (M12) yan sonucu.
- AYNI KODU KULLANAN YOLLAR: devir, Devri Yenile, ön izleme ve Devir Raporu'nun cari satırları, ekstre PDF / Excel, borç sırası (yalnız NET okur; değişmez), ikinci devir.
- NASIL BOZULUR?: kısmî tahsilat · Şüpheliden Çıkar, yeniden al · tedarikçi / diğer türde cari · iki kayıt · iptal edilmiş fatura + şüpheli · ikinci devir · Sadece Bakiye (tek satır, etkilenmez).
- TESTLER: `test/devir-toplamlar-258.test.mjs`: kart, Cari Listesi, ekstre = ikiz; ikinci devirde şüphelili = şüphelisiz ikiz. Hangi yanlış kod geçerdi? Yalnız açık şüpheliyi düşen → COZ 700 fazla kalır; 128 borcundan düşen → ikinci devir 3.750 / 1.600 (ilk denememde oldu).
  BEKLENTİSİ DEĞİŞEN: devir-d3-supheli.test.mjs:97 (BM-1, 600 / 600 satırları kalkar), devir-d3-plan.test.mjs:307 (400 / 400 kalkar). KÂHİN: muhasebe modeli aynı satırları bekliyor (sur-rapor.md:179) → tek kâhin bakımı gerekir. Öbür komşular yeşil: d3-bag 6, d3-uzman 8, d3-tarih 6, d4a5-supheli 22, d4a10-cari-mizani 5, d4a11 4, d4a1-uzman 10, d4a3-kuyruk 7, d4a9-kg17 5, ktb-tur11-kabul 8, cek-taksit-255 18, p5-ikinci-devir-253 12 (`komsu2.txt`, `komsu3.txt`); ktapos2 41 yalnız ilk denemenin koduyla.
- ÇELİŞKİ DENETİMİ: BM-1 (2.5.1-DEVAM/d3-rapor.md:179) baş mimar kararı, kullanıcıya sorulmamış; 2.5.5-IS-LISTESI.md:123 "sorulmayan, böyle kalsın" önerisi; S-255-2 = A aynı ilke; M12 / M13 bakiye kuralı bozulmuyor. Kullanıcı kararına aykırılık yok.
- DOSYALAR: server/lib/devir/plan.mjs + iki test + kâhin beklentileri. BOYUT: kod küçük, kâhin bakımı orta; devir planı (para çekirdeğinin komşusu, ders 60). 3. işle dosyası ortak değil; aynı dalgada olabilir. Ocak'taki devirlerden ÖNCE çıkarsa Devri Yenile gerekmez.
- SORU: Müşterinin 3.600 TL borcu var, 3.000 TL'si şüpheliye alınmış, toplam 1.250 TL'si ödenmiş ya da silinmiş. Yılı devredince kartında ve ekstresinde Borç 6.100, Alacak 3.750 yazıyor; bakiye 2.350 doğru.
  A (öneri): toplamlar gerçek hareketleri göstersin (3.600 / 1.250); daha önce devredilmişse Devri Yenile düzeltsin. B: tutarlar kalsın, satırın adına "şüpheliye aktarılan dahil" yazılsın. C: Uç nokta, böyle kalsın. NEDEN A: ekstre müşteriye gidiyor, olmayan borcu gösteriyor.
- SONUÇ: SORULUR.

### ET-47) Devirden sonra Mahsup Et
- BUGÜN: (a) eski faturanın adı "Borç Yaz (Devir: FIS2026… )" (`dene-asil.txt` YENI). (b) Aralık'ta satış 400 + Alacak Yaz 600; Ocak'ta 900'lük satış. Devirsiz 600 mahsup edilir: yeni fatura 300 kalır, Gecikmiş 400. Devirli en çok 200 seçilir: 700 kalır, Gecikmiş 0 (`mahsup-asil.txt` AY). Satış da 600 ise satır hiç yok (AY2). Borç Yaz'da da aynı (BY).
  (c) Aralık'ın 400 satışı ile 400 alışı Ocak'ta birbirine mahsup edilemez; bugünkü yol Devri Yenile. SIKLIK: (a) Mahsup Et'i kullanan her ofiste, (b) ve (c) seyrek. Bakiye hep doğru.
- NEDEN VE YERİ: `server/routes/invoices.mjs:5335` offsetCandidates. (a) :5357 ad yalnız satırın türünden. (b) seçilebilen tutar devrin yazdığı NET satırdan; 31.12'de başka belgeye netleşmiş kısım yok. (c) mahsup yalnız yeni yılın fatura kartından açılır (:5400-5406; "Fatura bulunamadı." :641); eski belgenin kartı arşivdedir.
- ÇÖZÜM (denendi):
  (a) ad: "Satış Faturası FIS2026…" / "Alış Faturası …"; numara iki kez yazılmasın, tarih 01.01 yerine belgenin günü olsun (denemede ikisi de eski gibi).
  (b) 3. işin üstüne küçük ek (`deneme-et47b-is3-ustune.patch`, ~18 satır): geçen yılın Alacak / Borç Yaz'ı devrin geçmişindeki tam tutarıyla listelenir (tutar − mahsupları); seçilince satırı yoksa 3. işin `openReopened` işlevi 0,00 TL'lik satırı yazar. AY, AY2, AY3 (250 + tahsilat + 350), BY, SADE: ikizle fark 0, Mutabakat yeşil (`mahsup-yeni.txt`).
  (c) AYRI EK: borç sırası iki eski kalemin mahsubunu bugün de doğru okuyor (`iki-eski.txt`: satır veri tabanına elle yazıldı; açık 2 → 0, 900 / 400'de 500 kalır, Mutabakat yeşil). Eksik olan uç nokta ve düğme: cari kartındaki devir satırına Mahsup Et. Denenmedi.
- DEVREDİLMİŞ DOSYA: (a), (b) kendiliğinden; Sadece Bakiye devrinde (b) bugünkü gibi.
- AYNI KODU KULLANAN YOLLAR: Mahsup Et formu (`hof-invoices.js:3061` offsetForm), mahsup kaydı ve kaldırma, Açık Faturalar, Gecikmiş, WhatsApp tutarı (borç sırası), Devri Yenile, ikinci devir.
- NASIL BOZULUR?: mahsup kaldırılır · Alacak Yaz Devri Yenile oturumunda silinir · iki kişi aynı anda · taksit kartına girmiş Borç Yaz · şüpheli pay · ikinci devir · gider / çek kaynaklı satır listeye girmemeli.
- TESTLER: 3. işin `test/devir-netlesmis-belge-258.test.mjs`'ine AY, AY2, AY3, BY. Hangi yanlış kod geçerdi? Yalnız listeyi büyüten → mahsup sonrası Gecikmiş 400 okunur; mahsubu düşmeyen → AY3'te ikinci aday 350. BEKLENTİSİ DEĞİŞEN: devir-kta-is9-mahsup A ve D (ad: "Borç Yaz" → "Satış Faturası …"). Komşular yeşil: kilit4b3-devir-mahsup-252 5, iki-kart-devir-254 100, devir-d4c2-yenile 13, devir-d3-mahsup-borc 7; devir-goz-255 15; devir-gecmis-255 63 + 3. işin bilinen P23 satırı; devir-gecmis-rastgele-255 yük yüzünden 280 sn sınırına takıldı (ilk 4 tohum yeşil, sonuç BELİRSİZ).
- ÇELİŞKİ DENETİMİ: S-KD3-3 = a, S-256-1 = A, S230 = A, S-K4B2-4 = A (Gecikmiş net) okundu; Gecikmiş'in 0 → 400 olması devirsizdekiyle aynı. Aykırı karar yok.
- DOSYALAR: server/routes/invoices.mjs, server/lib/devir/open-items.mjs (3. işle ortak). BOYUT: (a), (b) küçük; (c) orta. Bağ yolu para çekirdeğinin girişi. 3. işle AYNI ajana, ondan sonra.
- SORU: Aralık'ta müşteriye 600 TL Alacak Yaz girdiniz. Ocak'ta 900 TL'lik yeni fatura kesip Mahsup Et'e bastınız. Yıl devredilmişse listede 600 yerine 200 çıkıyor (400'ü eski faturaya sayılmış); yeni fatura 300 yerine 700 açık kalıyor. Eski faturalar da listede numarasıyla değil "Borç Yaz" adıyla görünüyor.
  A (öneri): 600'ün tamamı seçilsin, eski faturalar numarasıyla görünsün; geçen yılın iki belgesini birbirine kapatmak bugünkü gibi Devri Yenile'den yapılsın. B: A'ya ek olarak geçen yılın satışı ile alışı da Ocak'ta doğrudan birbirine kapatılabilsin (ek düğme, daha büyük iş). C: Uç nokta, böyle kalsın. NEDEN A: planlanan işe küçük bir ekle kapanıyor; iki eski belge seyrek ve yolu var.
- SONUÇ: SORULUR.

## DENENMEYEN
100 bin satırda hız · Windows · İstanbul saat dilimi · PDF / Excel özet satırı (ET-02) · ET-47 (c)'nin ekranı · Şirketler Özeti'nin devirli sayısı · tedarikçi türünde şüpheli cari · muhasebe kâhini (koşulmadı) · e2e yığını.
