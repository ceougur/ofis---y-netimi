# 2.5.8 plan bölümü — WhatsApp (16 ve 20)

Kod: v2.5.7 (`/home/user/ofis---y-netimi`, yalnız okundu). Meta yerine yerel sahte sunucu kullanıldı; gerçek Meta'ya, kapıcıya, lisans servisine istek yok.
Betikler ve ham çıktılar bu klasörde: `yenileme-bugun.mjs` / `.txt`, `cagri-24s.mjs` / `cagri-cikti-a.txt`, `cagri-cikti-b.txt`, `olgular.mjs` / `olgular.txt`. Dördü de çıkış kodu 0.

### 16/1) WhatsApp bağlantısı süresi dolmadan kendiliğinden yenilensin (F1)
- BUGÜN (koşuldu, `yenileme-bugun.txt`): 18.12.2026'da "WhatsApp'ı Bağla" ile bağlanan ofis. 0.–52. gün uyarı yok. 53. gün günde bir "süresi doluyor… 16.02.2027 tarihinde sona erer (7 gün kaldı)". 60. gün gönderim ekranı 409 `whatsapp-token-expired`, "Yeniden Bağla". 61 günde yenileme isteği 0.
  Bu düğmeyi kullanan HER ofiste iki ayda bir. Yeniden bağlanana dek otomatik ekstre / hatırlatma gitmez; para hesabı etkilenmez. Elle Bağla'da süre yok.
- NEDEN VE YERİ
  - Anahtar şirketin veri dosyasında (`settings` › `whatsapp.meta`) mühürlü (connection.mjs:351 `saveEmbedded`); durum `tokenStatus` (:160), uyarı `expiryNotice` (:242). Yenileyen kod yok; yenileme uygulama sırrı ister, sır yalnız kapıcıda.
  - Bugünkü kapıcı bilinmeyen yola 200 + HTML döndürüyor (`olgular.txt` (1)): program bunu "uç yok" saymalı. Kapıcı `expires_in`'i de aktarmıyor (wa-bagla.mjs `kodAl`, `oturumAl`).
  - KÖR NOKTA (koşuldu, `olgular.txt` (2)): program yeniden açılınca iki bağlı şirketten yalnız 1'i işçide; ikincisi ekrandan açılınca giriyor (app.mjs:1397). Yalnız bakım turuna konan yenileme az açılan 002'yi kaçırır.
- ÇÖZÜM (Meta yolu 26.12.2026'da gerçek bağlantıda tuttu: 2.5.6-IS-LISTESI.md:14-20)
  1. KAPICI: imzalı uç `POST /v1/ofis/<ofis>/wa/yenile` { geçici açık anahtar, eski anahtar }. `ofisIstegi` + geçerli lisans + `hizDenetle`. Meta'ya `fb_exchange_token`, sonra `debug_token` (geçerli mi, iki WhatsApp izni de var mı). Yanıt `waSifrele` ile şifreli + `expires_in`. Kovaya ve günlüğe hiçbir şey yazılmaz.
     Eski anahtar kapıcıya yalnız HTTPS içinde gider (bugün Meta'ya da öyle gidiyor): "yolda şifreli" ilkesinin BAŞ MİMAR YORUMU, dar kontrole yazılır.
  2. PROGRAM: `renewIfDue()` (connection.mjs). Koşul: "embedded", lisans yazılabilir, süre dolmamış, bitişe ≤ 30 gün, son denemeden ≥ 24 saat. Yeni anahtarla Meta'dan bir okuma tutarsa TEK yazımda anahtar + bitiş değişir (arada kayıt değiştiyse yazılmaz, `saveResult` :599 kuralı); tutmazsa eskisi aynen, ertesi gün yeniden. `embeddedSteps` çağrılmaz. Yeni alanlar `read()`'e de eklenir (:119), yoksa ilk yazımda düşer.
  3. ZAMANLAMA: queue.mjs `maintain`, `ensureHook`'un yanı (:2325) + günde bir tarama: yenilemesi gelen kapalı şirket açılır (örnek app.mjs:1355 `posDueCompanies`).
  4. "Bağlantıyı Sına" 30 günü beklemeden dener (anahtar ≥ 24 saatlikse); düşse de sınama sonucu değişmez. Böylece gerçek deneme takvim beklemez.
  5. EKRAN: Bağlantı Süresi "… tarihine kadar · kendiliğinden yenilenir"; deneme düştüyse kısa neden + "her gün yeniden denenir". Son 7 gün uyarısı, Süresi Doldu, Yeniden Bağla AYNEN. Başarıda bildirim yok, işlem geçmişine tek satır.
  6. Kılavuz: "WhatsApp'ı Bağla… onayından sonra çalışır" eskidi (HTML satır 478; onay 18.12.2026) → düzeltilir, PDF üretilir.
- CANLI SERVİS (her biri AYRI kullanıcı onayı): (a) yenileme ucunun kapıcıya yüklenmesi; (b) bağlama yanıtına `expires_in` (aynı yüklemede); (c) gerekirse geri alma + temiz kaynağın yeniden yüklenmesi (2.5.6-IS-LISTESI.md:19). Yeni gizli değer, DNS, Meta izni, Supabase GEREKMEZ. Önce kapıcı, sonra yayın.
- İLK GERÇEK SINAMA (ders 68): 3 saniyelik anahtarla denendi; günler geçmiş anahtar, üst üste yenileme, yeni anahtarla gerçek ileti DENENMEDİ.
  (1) Sürüm kurulduğu gün kullanıcının ofisinde Bağlantıyı Sına → bitiş +60 gün → Kendime Deneme Gönder → bir gerçek ekstre. (2) Ertesi gün bir kez daha. (3) Uygulamada rolü olmayan sıradan Facebook hesabıyla bağlı ikinci ofiste aynısı.
  Kendiliğinden ilk deneme: 18.12'de bağlanan ofiste 17.01.2027, kullanıcının 26.12'de yeniden bağlanan ofisinde (bitiş 24.02.2027) 25.01.2027.
- TEK BAŞINA ÇIKABİLMESİ: ayrı dal, v2.5.7'den başlar, ilk biter. Öbür işler şunlara girmez: `server/lib/whatsapp/*`, `server/routes/whatsapp.mjs`, `client/assets/hof-whatsapp-ayar.js`, `bulut/kapi/*`. Ortak kalanlara yalnız satır eklenir: `server/app.mjs`, `mobile-sync.mjs`, `mobile-ozet.mjs` (18. iş), `audit-catalog.mjs`, kılavuz, sürüm numarası. KARAR GÜNÜ önerisi: 15.01.2027'de aday hazır değilse tek başına küçük sürüm.
- AYNI KODU KULLANAN YOLLAR: queue.mjs (süren iş eski anahtarla biter, o da geçerli), templates.mjs, hook.mjs, hub.mjs `summaryOf`, geri yükleme, Şirket Verisini Sıfırla (`whatsapp` korunur, app.mjs:1521), yıl sonu devri (arşiv örneği yenilemez), mobil (hesap yok).
- NASIL BOZULUR?: yanıt yolda kaybolur · yazımdan önce program kapanır · yenilerken Yeniden Bağla / Kaldır / Elle Bağla · iki pencerede aynı anda Sına · iki şirket aynı numara (her kayıt kendi anahtarını yeniler) · süren gönderim · eski yedek geri yüklenir · saat ileri / geri · salt okunur lisans · izinleri eksik anahtar · uçsuz kapıcı · dosya kilitli / disk dolu.
- ESKİ SÜRÜMDEKİ OFİS: bugünkü gibi uyarı + elle Yeniden Bağla; kapıcı değişikliği onu bozmaz. BİLİNEN SINIR: 30+ gün kapalı kalıp dolan anahtar yenilenemez.
- TESTLER: `test/whatsapp-yenileme-258.test.mjs` (gerçek program + yerel kapıcı + sahte Meta: 31. gün yok / 30. gün var, 24 saatte bir, düşünce eski anahtarla gönderim, Elle Bağla'dan 0 istek, kapalı 002, iki ardışık yenileme, sızıntı) · `test/kapi-wa-yenile-258.test.mjs` (imza, başka ofis, lisans, hız, kovaya yazım 0).
  Sahte Meta dolmuş anahtarı ve başka uygulamanınkini reddeder (ders 61). "Hangi yanlış kod geçerdi?" Yalnız bitişi ileri yazan → test yeni anahtarı Meta isteğinde okur; yalnız ana şirketi yenileyen → 002 hücresi; HTML 200'ü başarı sayan → uçsuz kapıcı hücresi.
  Komşular: whatsapp-w1a-belirtec-suresi-250, -w7-bagla-248, -w7-tasinma-248, -w7-appid-248, -w9-kanca-248, -w1-baglanti, -w2-kaldir-250, -wt2-kod0-250, -tur2-bildirim-yolu-250, -meta-izolasyon, kapi-247, kapi-temizlik-gg-248, devir-d4c1-whatsapp, ders 58'in beş taraması, e2e senaryo-whatsapp-ayar-248.
- ÇELİŞKİ DENETİMİ: 2.5.6-IS-LISTESI.md:474-490 (ilkeler, 30 gün) · WHATSAPP-PAKETI-2.5.0-PLANI.md:16 (10 gün; B yolu içindi, 30 gün daha yeni öneri), :52-55 (Duraklasın / bekleyenlere dönsün: korunur) · 2.4.9-IS-LISTESI.md:246 (ikinci Meta başvurusu yalnız B yolu) · 2.5.3-IS-LISTESI.md:356, 359 (kapıcı yalnız #44'ün toml'uyla; haftada en çok 10 yeni bağlantı) · 2.5.7-IS-LISTESI.md:269-270 · üç arşivin WhatsApp satırları anahtar sözcükle tarandı. Aykırı karar yok; ileti göndermediği için "KİME KAÇ KEZ" etkilenmez.
- DOSYALAR: bulut/kapi/wa-bagla.mjs · server/lib/whatsapp/{connection,embedded,queue,hub}.mjs · server/lib/{mobile-sync,mobile-ozet,audit-catalog}.mjs · server/routes/whatsapp.mjs · server/app.mjs · client/assets/hof-whatsapp-ayar.js · kılavuz HTML + PDF · iki yeni test, test/whatsapp-sahte-graph.mjs.
- BOYUT VE RİSK: orta. Para çekirdeği değil; gizli anahtar + canlı servis → dikkatli dar kontrol. 16/2 ve 20 ile AYNI ajan; hiçbir işi beklemez, ilk dalgada.
- SORU: yok. Canlı yükleme günü ayrıca onay.
- SONUÇ: YAPILIR.

### 16/2) Yeniden bağlanınca çıkan eşitleme yazısı (G3)
- NOT: "G3"ün tanımı depoda yok, yalnız adı geçiyor (2.5.7-IS-LISTESI.md:269, 2.5.7-KOD-GOREVI.md:12). F1 dışında açık kalan tek WhatsApp kalemi 2.5.6-IS-LISTESI.md:491-493 (Meta kodu 135000) olduğu için G3 = o sayıldı. ÇIKARIM; ana oturum doğrular.
- BUGÜN (koşuldu, `yenileme-bugun.txt` son iki satır): ilk bağlanışta iki eşitleme de "tamam"; aynı numara yeniden bağlanınca "tamamlanamadı — İstek değerlerinde bilinmeyen bir sorun var. (Meta hata kodu 135000…)". Bağlantı çalışıyor, yazı korkutuyor. Her yeniden bağlanışta.
- NEDEN VE YERİ: connection.mjs:396 `embeddedSteps` her bağlanışta eşitleme ister; Meta yalnız ilk 24 saatte kabul eder. `saveEmbedded` önceki adım sonucunu siler. Yazı: hof-whatsapp-ayar.js:145.
- ÇÖZÜM: aynı numarada önceki başarılı adım kayda taşınır; Meta 135000 derse adım "ilk bağlanışta yapıldı, yeniden gerekmiyor" olur. İlk bağlanışta tutmadıysa bugünkü uyarı kalır. Önceki başarı kaydı silinmiş ofiste (26.12'de yeniden bağlanan ofis dahil) eski yazı durur.
- AYNI KODU KULLANAN YOLLAR: yalnız Yönetim → WhatsApp kartı. NASIL BOZULUR?: başka numaraya geçiş (taşınmaz), Kaldır + yeniden bağla, başka hata kodu (uyarı kalır), biri tuttu biri tutmadı.
- TESTLER: whatsapp-w7-bagla-248'e dört hücre (yukarıdaki dört durum). "Hangi yanlış kod geçerdi?" Bütün hataları "tamam" sayan → başka kod hücresi.
- ÇELİŞKİ DENETİMİ: 2.5.6-IS-LISTESI.md:491-493 aynen uygulanır; aykırı karar yok.
- DOSYALAR: connection.mjs, hof-whatsapp-ayar.js, test. BOYUT: küçük, para çekirdeği değil; 16/1 ile aynı ajan.
- SONUÇ: YAPILIR.

### 20) Meta'ya günde ~2.000 çağrı
- BUGÜN (koşuldu; 24 saat sahte saatle, işçinin gerçek uyku kuralıyla 2.880 tur):

| Durum | Çağrı / 24 saat | En çok nereye, hangi zamanlayıcı |
|---|---|---|
| İleti yok (Elle Bağla; WhatsApp'ı Bağla) | 24; 24 | `subscribed_apps`, saatte bir: queue.mjs:2325 → connection.mjs:748 (`HOOK_RETRY_MS` :97) |
| Uzaktan adres hiç açılmamış | 0 | — |
| 3 ileti gitti, teslim bekliyor; teslim edildi | 32; 35 | aynı 24 + gönderim ve PDF silme; teslim için yoklama YOK (Meta kendisi bildirir) |
| Günlük sınırda bekleyen 4 kişi | 174 | 143 × `message_templates`, 10 dakikada bir: queue.mjs:1568 (`TEMPLATE_CHECK_MS` :85) |
| Bekleyen ileti + Meta şablon okumasını reddediyor (22 saat) | 1.336 | 1.311 × `message_templates`, dakikada bir: queue.mjs:1516, :1540 (`WATCH_RETRY_MS`) |
| Bekleyen ileti + Meta bütün okumaları reddediyor (22 saat) | 2.294 | 1.311 şablon + 961 numara sınırı (queue.mjs:1586) + 22 |
| Teslim bekliyor, şablon süresi 1 saat, şablon okuması reddediliyor | 1.345 | 1.321 × `message_templates`, her bakım turunda: queue.mjs:2222 |
| Aynı durum, okuma olağan | 28 | — |
| Meta adres kaydını reddediyor | 24 | saatte bir |
| Program yeniden açılınca, ilk 5 dakika | 1 | adres denetimi |
| İki şirket, aynı numara: ileti yok; ikisinde de bekleyen ileti | 47; 345 | iki şirketin toplamı |
| Ekranların 8 okuma ucu | 0 | — |

  Not: işçi 30 saniyede bir uyanır (scheduler.mjs:8) ama Meta'ya gitmez.
- BİLDİRİMDEKİ SAYI AÇIKLANIYOR MU? HAYIR. 12 günde 22,9 / 22,7 bin = günde ~1.908 / ~1.892. Az gönderim yapan ofiste program 24–35, bekleyen iletisi varken 174, iki şirketle en çok 345 çağrı yaptı.
  O büyüklüğe yalnız Meta okumaları SÜREKLİ reddederken ve 12 gün boyunca bekleyen iş dururken çıkılır. Böyle bir iş WhatsApp › Gönderimler'de "Sürüyor" görünürdü; ofiste var mı bilinmiyor.
  İki izindeki sayıların birbirine çok yakın olması, her çağrının iki izne birden yazıldığını düşündürür (DOĞRULANMADI). Kaynağı ancak Meta panelindeki adres (endpoint) dökümü gösterir. Kapıcı düzenli Meta çağrısı yapmıyor (yalnız bağlama anında; okundu).
- NEDEN VE YERİ: gereksiz yoklama tek yerde: Meta "hayır" deyince program aralığı açmadan dakikada bir yeniden soruyor (`watch`, queue.mjs:1534-1603; `maintain`, :2215-2226). Ağ yokken istek Meta'ya ulaşmaz, sayılmaz.
  Ne sıklıkta: seyrek (Meta arızası / izin sorunu + bekleyen iş). Kullanıcı bir şey görmez. Tek sakıncası: "WhatsApp'ı Bağla" ofislerinin hepsi aynı Meta uygulamasını paylaşır (Meta'nın çağrı sınırı belgesi OKUNMADI).
- ÇÖZÜM (A seçilirse): art arda redde bekleme 1 → 2 → 4 → 8 → en çok 10 dakika; ilk başarılı okumada sıfırlanır. Aynı kural 2222'deki okumaya da. Beklenen: ret sürerken okuma başına günde ~150 (hesap, ölçülmedi). Olağan sıklıklar değişmez.
- AYNI KODU KULLANAN YOLLAR: toplu gönderim, yarına kalan ileti, Süresi Doldu kararı, Şablonları Denetle (`forgetTemplates` beklemeyi sıfırlar), iki şirket. Para, rapor, devir, mobil: yok.
- NASIL BOZULUR?: Meta düzelince iş en geç 10 dk sonra sürer (bugün 1 dk; gönderim adımının kendi yeniden denemesi ayrı, değişmez) · saat geri alınır · program yeniden açılır (bekleme sıfırlanır) · iki şablon / iki şirket ayrı sayılır · Şablonları Denetle'den hemen sonra taze okuma.
- TESTLER: yeni `test/whatsapp-cagri-sikligi-258.test.mjs`: yukarıdaki tablonun olağan satırları üst sınır olarak (24, 35, 175, 47) + ret sürerken 24 saatte en çok 160 okuma + ret kalkınca 10 dk içinde sürer. "Hangi yanlış kod geçerdi?" Okumayı bütünüyle kesen kod → son hücre ve şablon Pazarlama'ya dönünce duraklama hücresi yakalar.
  Komşular: whatsapp-w2-cekirdek-248, whatsapp-w2-onbellek-249, whatsapp-w4-hata100-249, whatsapp-w-kok-ttl-249, whatsapp-wt-ttl-249, whatsapp-t2-7-248, whatsapp-t1-b3-248, whatsapp-gonderim-listesi-248.
- ÇELİŞKİ DENETİMİ: WHATSAPP-API-PLANI-2.4.8.md:314, 318 (R2: süren işte her 100 iletide / en geç 10 dakikada bir okuma; 5 dk yetkisiyle) → A korur, B daraltır · :207 (sınır 6 saatte bir) korunur · HIZ İLKESİ ve "programı etkilemeyen iş kovalanmaz" kuralı C'yi de savunulur kılar.
- DOSYALAR: server/lib/whatsapp/queue.mjs · yeni test.
- BOYUT VE RİSK: küçük; para çekirdeği değil. 16 ile aynı ajan, 16'dan sonra ayrı commit (16 tek başına çıkarsa beklemez).
- SORU
  Günlük örnek: Pazartesi toplu ekstre gönderdiniz, günlük sınır dolduğu için dört kişi yarına kaldı. O gün Meta'da arıza var, sorularımıza "hayır" diyor. Program yarını beklerken dakikada bir yeniden soruyor: denemede 22 saatte 2.294 soru. İleti kaybolmuyor, siz bir şey görmüyorsunuz. Arıza yokken aynı bekleyişte günde 174, hiç ileti yokken 24 soru.
  Bildirilen "günde 2.000" bu ölçümle AÇIKLANMIYOR; olağan kullanım günde 24–35.
  - A (ÖNERİ): Meta "hayır" dedikçe program daha seyrek sorsun (1, 2, 4, 8, en çok 10 dakikada bir). Başka hiçbir şey değişmez.
  - B: A'ya ek olarak, yarını bekleyen ileti varken şablonu hiç sormasın; ileti gideceği an sorsun. Günde 174 yerine ~30 (hesap). Şablon bozulursa Gönderimler ekranı bunu ertesi gün öğrenir.
  - C: Uç nokta, böyle kalsın.
  Öneri nedeni: bütün ofisler aynı Meta uygulamasını paylaşıyor; bir arızada hepsi birden dakikada bir sormasın. Değişiklik küçük, 16 ile aynı dosyada.
  Ayrıca iki bilgi istenir: (1) WhatsApp › Gönderimler'de "Sürüyor" yazan eski bir iş var mı? (2) Meta panelindeki kullanım dökümünde sayı hangi adrese ait?
- ÖNERİ SÜZGECİ: taksit, iade, avans, davalık ayrımıyla ilgisi yok (ileti içeriği değişmez). Bozabileceği günlük iş: Meta arızası bitince bekleyen işin en çok 10 dakika geç sürmesi. Kılavuzda bu konuda söz yok.
- SONUÇ: SORULUR.
