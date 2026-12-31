# Plan bölümü: devirde taksit kartı, çek ve devrin durması (ET-55, ET-05, ET-04, ET-07, ET-56)

Kod: v2.5.7. Denemeler kendi kopyamda; yamalar birbirinin üstüne uygulanır: `deneme-ET55.patch` → `deneme-ET05.patch` → `deneme-ET07.patch` → `deneme-ET56.patch`. HİÇBİRİ GÖÇ İSTEMEZ.
"İkiz" = aynı işlemler, devredilmemiş, 31.12 kilitli dosya. Tutarlar TL.

### ET-55) Şüpheli alacağı olan müşteride devrin durması
- BUGÜN: verilen örnek (900 fatura, 300 şüpheli, 900'lük Mevcut Borç kartı, faturaya bağlı 200) yeniden üretildi: devir duruyor, 120 beklenen 400 / bulunan 600 (`e55-bugun.txt`).
  AMA EKRAN BU BAĞI SUNMUYOR: kart faturanın tamamını alınca faturanın açığı 0; + Tahsilat ve Çek / Senet formundaki Kapatılacak Fatura listesi açığı 0 olanı süzer (client/assets/hof-accounts.js:1236 openInvoiceOptions), fatura kartındaki + Tahsilat Ekle de çıkmaz (hof-invoices.js:2999). Ekranla alınan tahsilat bağsız yazılır, devir geçer (`e55b-bugun.txt`).
  Yalnız ekranın sunduğu bağlarla 5 tohum × 24 = 120 rastgele müşteride devir hiç durmadı, fark 0 (`f55-bugun.txt`).
  EKRANDAN ULAŞILAN TEK YOL bulundu (`e55d-bugun.txt`): 900 ve 500'lük iki fatura, 300 şüpheli; Ocak'ta 900'lük faturaya bağlı 200'lük çek → 28.12 tarihli 1.100'lük Mevcut Borç kartı → çekin tutarı 250 yapılır → devir DURUYOR (120: 850 / 1.100). Nakit tahsilatla durmuyor. Çok seyrek. Ekranın gönderdiği alanlarla API'den sınandı, tıklanmadı.
  Kullanıcı ne görür: "bu bir program hatasıdır … destek ekibine iletin"; çare yazmıyor (server/lib/devir/iletiler.mjs:331).
  ÇARE (verilen örnekte denendi, `e55-bugun.txt` bossuz / cekbos): tahsilatta ya da çekte Kapatılacak Fatura "Otomatik" iken devir geçiyor; o zaman şüpheli 300 yerine 100 kalıyor. Çek 250 örneğinde de denendi (`e55d-care.txt`): çek düzenlenip Otomatik yapılınca devir geçiyor, şüpheli 50 kalıyor.
- NEDEN VE YERİ: çek düzenlenince cari satırı yeniden yazılır, kayıt anı karttan sonraya düşer; fatura o anda kartın içinde olduğundan bağlı para şüpheliden HİÇ düşmez (server/lib/bank/doubtful.mjs:178 linkedShares). Devirde faturanın kalemi yoktur, bağ boşalır (server/lib/devir/plan.mjs:843); bağsız satır şüpheliden 200 / 250 düşer. 2.5.4'ün koruması yalnız kalemi olan faturaya bakar (server/lib/devir/plan-reader.mjs:634 looseReceiptsOf, `item.planId` atlanır).
- ÇÖZÜM (denendi): devir planı, kalemi olmayan faturaya bağlı yeni yıl satırını ayırıcıya iki kez sorar (bağlı / bağsız); bağlıyken 0, bağsızken > 0 düşüyorsa satırı yeni yılda "Normal Cari Hesaba İşle" (doubtful_skip, var olan sütun) sayar. plan-reader.mjs yeni keptOffDoubtful + plan.mjs `supheliDisi` + apply.mjs tek UPDATE. Çek satırı 'credit' olduğundan işareti iki yükleyici de okumalı: general-ledger.mjs:553 çek dalı, doubtful.mjs:142 SQL.
  SONUÇ: verilen örnek ve çek 250 örneği devirli = ikiz (400 / 300; Gecikmiş 116,66) (`e55-yeni.txt`, `e55-yeni-cek.txt`, `e55d-yeni.txt`). Açığı 0 olan faturaya da bağlayan (yalnız API) taramada düzeltmesiz 3 tohumun 3'ü duruyordu; düzeltmeyle koşulan 4 tohumun 3'ü geçiyor (3, 4, 7), 1. tohumda bir müşteri (iki faturanın biri kısmen kartta) hâlâ durduruyor; ekrandan ulaşılmıyor (`f55-api-bugun.txt`, `f55-yeni.txt`).
  Geçen 3 ve 7. tohumda 3 müşterinin şüphelisi kilitli ikizden ayrı, kilitsiz ikizle aynı (`f55-yeni-kilitsizikiz.txt`): fark sonradan konan kilitten; yalnız API bağında. Dar kontrol baksın.
  Komşular yeşil: d1-supheli-fatura-devir-254 28 / 28, devir-d4a5-supheli 22 / 22, supheli-kuyruk-defter-250 32 / 32, birlesik-d-ktb-supheli-252 6 / 6.
- AYNI KODU KULLANAN YOLLAR: Devri Yenile, Ana Defter, Mutabakat Testi 120 / 128, cari kartının Şüpheli kutusu.
- NASIL BOZULUR?: çek devirden sonra düzenlenir (işaret satırla gider) · karşılıksız döner · şüpheli Ocak'ta alınır · kısmî pay · iki satır aynı faturaya · Devri Yenile iki kez · devirden sonra tahsilat düzenlenir.
- TESTLER: yeni test/supheli-kart-bag-devir-258.test.mjs (nakit, çek, çek düzenleme, şüphelisiz; ikizle). "Hangi yanlış kod geçerdi?": yalnız nakdi işaretleyen → çek hücresi; bağsız satırı da işaretleyen → 'Otomatik' hücresi (şüpheli 100 kalmalı). Komşu: d1-supheli-fatura-devir-254, d1-supheli-sinif-254, devir-d4a5-supheli, birlesik-d-ktb-supheli-252, supheli-kuyruk-defter-250, d2-yenile-kilit-254, bütün mutabakat ve güvenilirlik testleri (ders 60).
- ÇELİŞKİ DENETİMİ: S25 (c) = S14 (2.5.4-IS-LISTESI.md:479), S-KD3-3 = a, docs/2.5.4-DEGISIKLIKLER.md:141-142 ("ekran bu seçimi sunmaz", bilinen sınır). Aykırı karar yok.
- DEVREDİLMİŞ DOSYA: konu devri durdurduğu için böyle devredilmiş dosya yok.
- DOSYALAR: server/lib/devir/plan-reader.mjs, plan.mjs, apply.mjs, server/lib/general-ledger.mjs, server/lib/bank/doubtful.mjs + test. BOYUT: orta; PARA ÇEKİRDEĞİ. 6 / 8. işle (doubtful.mjs) aynı ajana, onlardan sonra.
- SORU: Müşterinin 900 ve 500 TL'lik iki faturası var, 300 TL'si şüpheli alacakta. Ocak'ta ilk faturaya bağlı 200 TL'lik çek aldınız, sonra 28 Aralık tarihiyle 1.100 TL'yi taksitlendirdiniz, en son çekin tutarını 250 TL diye düzelttiniz. Bu sırayla Yıl Sonu Devri duruyor ve program ne yapacağınızı söylemiyor.
  A (ÖNERİ): Devir bu durumda da doğru hesaplayıp tamamlansın. B: Devir yine dursun, ama program çareyi yazsın. C: Uç nokta, böyle kalsın.
  Öneri nedeni: devir durursa bütün ofis bekler; düzeltme denendi. Çok seyrek olduğu için C de makuldür.
- SONUÇ: SORULUR

### ET-05) Devirden önce yazılmış Ocak iadesi, devirden sonra iptal
- BUGÜN: 900'lük 3 taksitli fatura; 04.01'de 300 iade; 05.01 devir; 12.01'de iade iptal. Kart 600 / kalan 600 (doğrusu 900), 300 ayrı "açık fatura"; Gecikmiş 20.01'de 0 (300), 20.02'de 300 (600); bakiye 900 doğru (`e05-bugun.txt` A). Tahsilatlı, iki iadeli, tam iadeli, şüpheli müşteride de aynı (B, C, D, G, I). Mevcut Borç kartında (E) sorun yok.
  İadenin tutarını DÜZELTİNCE de oluyor: iade 300 → 100 yapılınca kart 600 kalıyor, 20.02 Gecikmiş 300 (500) (`e05y.txt` B). Bazen olur (yalnız Ocak'ın ilk günlerinde, devirden önce iade yazan ofis); müşteriden eksik para istenir.
- NEDEN VE YERİ: server/routes/invoices.mjs:3655 undoReturnCuts asıl faturayı canlı dosyada arar; fatura arşivde olduğundan `original` boş, işlev döner. Kesilen taksitlerin kaydı (iadenin ownCutItems'ı) ve kart canlı dosyada duruyor.
- ÇÖZÜM (denendi): asıl fatura canlıda yoksa iadenin kendi kaydındaki taksitler aynı kartta geri büyütülür (plans().growForInvoice; Mevcut Borç kartının restoreCuts yolu gibi). ~8 satır.
  SONUÇ: 9 müşteri × 4 gün = 36 okumanın 36'sı kilitli ikizle aynı (`e05-yeni-kilitli.txt`). Düzeltme, düzeltip iptal de aynı Kalan ve Gecikmiş; düzeltilende kartın Toplam'ı 900 / Kalan 800 (ikiz 800 / 800) (`e05y.txt`; düzeltip iptal `e05y2.mjs`, çıktısı dosyaya yazılmadı). Devri Yenile art arda iki kez: kart 900, iki kat büyüme yok.
- AYNI KODU KULLANAN YOLLAR: iade iptali, iade Düzenle, toplu iptal, e-Arşiv iptali; kartı okuyan her yer (Gecikmiş, WhatsApp tutarı, mobil özet, Geciken Taksitler).
- NASIL BOZULUR?: iptal + Devri Yenile · düzelt sonra iptal (iki kez büyüme) · kart arada yeniden dağıtılmış / kapatılmış · iki iade, ters sırada iptal · taksit ödenmiş · devirden sonra yazılmış iade (kayıt yok, dokunulmaz: F) · ikinci devir (DENENMEDİ).
- TESTLER: d1b-ocak-iadesi-devir-254'e hücreler (iptal, düzelt, düzelt + iptal, iki iade; ikizle). "Hangi yanlış kod geçerdi?": büyümeyi son taksite yazan → 20.01 Gecikmiş'i 0 bulur; kaydı silmeyen → düzelt + iptalde 1.200. Komşu: mutabakat-iade-yollari-257, ks413-iade-taksit-253, ud4586c-devirli-iade-252, devir-d4a14-iade-kart, p1c-b259-devirli-253, degersiz-iade-devir-257, iptal-kapali-devir-257.
- ÇELİŞKİ DENETİMİ: S-DKKS413-1 = A, S-254-D1B-FREN = A, S-KD3-3 = a, S238 = A (kesilen taksit aynı yere döner); docs/2.5.5-DEGISIKLIKLER.md:218 bilinen sınır. Kullanıcı kararı yok, aykırılık yok.
- DEVREDİLMİŞ DOSYA: iptal güncellemeden SONRA yapılırsa kendiliğinden doğru; önce iptal edilmişse Devri Yenile düzeltir (bugünkü kodda koşuldu: kart 900).
- DOSYALAR: server/routes/invoices.mjs + test. BOYUT: küçük; PARA ÇEKİRDEĞİ (kart tutarı). invoices.mjs'ye dokunan 3, 6. işlerle sırayla; aynı işlevi değiştiren başka plan yok.
- SORU: Müşteriye 900 TL'lik 3 taksitli fatura kestiniz. 4 Ocak'ta 300 TL'lik iade yazdınız, 5 Ocak'ta yıl sonu devrini yaptınız, 12 Ocak'ta iadeyi iptal ettiniz. Borç 900 TL doğru, ama taksit kartı 600 TL'de kalıyor ve Şubat'ta gecikmiş borç 600 yerine 300 TL görünüyor.
  A (ÖNERİ): İptal edince 300 TL karta, eski taksitine dönsün (devirsiz dosyadaki gibi). B: İptal sırasında program uyarsın, Devri Yenile'ye yönlendirsin. C: Uç nokta, böyle kalsın.
  Öneri nedeni: müşteriden eksik para istenmesini önler; küçük ve denenmiş düzeltme.
- SONUÇ: SORULUR

### ET-04) Ciro edilen çek devirden sonra karşılıksız çıkınca gecikme yaşı
- BUGÜN: 1.500'lük fatura (vade 20.10), çek 05.11, ciro 06.11, 05.01 devir, 12.01 karşılıksız. Devirli: 1–30 gün dilimi, Açık Faturalar'da yok; bakiye ve toplam gecikmiş 1.500 doğru.
  DEVİR HATASI DEĞİL: 31.12'ye yalnız Dönem Kilidi konmuş, HİÇ devredilmemiş ikizde de sonuç aynı; 6 müşteri × 3 gün 18 / 18 AYNI (portföyde, ciro, bağlı ciro, iki fatura, taksitli, kısmî tahsilat) (`e04-bugun.txt`). Tarama ikizi KİLİTSİZ olduğu için fark görünmüştü (`e04-kilitsizikiz.txt`: 90+ gün, 1.500 açık). Ciroya özgü de değil, portföydeki çekte de aynı.
- NEDEN VE YERİ: kullanıcı kararı S11 = A (docs/2.5.0-IS-LISTESI.md:1076, AYNEN: "çek / senet faturayı kilitli (ya da devredilmiş) dönemde kapattı, kilitten sonra karşılıksız döndü → kilitli dönemdeki kapanış değişmez, fatura yeniden açılmaz; karşılıksız tutar" ayrı borçtur, vadesi karşılıksız günü). Kod: server/lib/obligation-queue.mjs:13 ve :939.
- ÇÖZÜM: yok. Karar değiştirilirse borç sırası ve devir geçmişi değişir (büyük; denenmedi).
- ÇELİŞKİ DENETİMİ: S8 = A (:1042), S11 = A (:1076), S18, S19 = A. Bugünkü davranış karara uygun; eski karar geçerlidir.
- AYNI KODU KULLANAN YOLLAR / NASIL BOZULUR? / TESTLER / DOSYALAR: değişiklik yok. İstenirse ikiz hücresi kalıcı test olur (sonraki sürüm).
- DEVREDİLMİŞ DOSYA: değişmez.
- SORU (yalnız karar hatırlatması): Ağustos faturasını kapatan çek devirden sonra 12 Ocak'ta karşılıksız çıktı. Program 1.500 TL'yi 12 Ocak'tan gecikmiş ayrı borç gösteriyor; daha önce böyle karar vermiştiniz (kapanmış yılın faturası yeniden açılmaz).
  A (ÖNERİ): Önceki kararınız gibi kalsın. B: Eski fatura kendi vadesiyle yeniden açılsın (önceki karar değişir). C: Uç nokta, böyle kalsın.
- SONUÇ: ÇIKSIN (karara uygun davranış, hata değil)

### ET-07) "Sadece Bakiyeyi Aktar" ile devredilen dosyada taksit kartı
- BUGÜN: 3 × 200'lük kart, ilk taksite sayılan çek 10 Ocak'ta karşılıksız: kart Kalan 400, bakiye 600; Alacak Yaz / alışla kapanan 200 "Tahsil Edilen"de; ikinci taksiti seçerek ödeyende yanlış taksit açık (yaşlandırma 61–90 yerine 31–60) (`e07-bugun.txt` A, C, D, G). Öbür seçenekte 9 müşterinin 9'u ikizle aynı.
  KİM SEÇER: varsayılan "Borç ve Alacakları Aktar". Bu seçeneğin ekrandaki açıklaması (client/assets/hof-devir.js:1139): "Açık kalemler (fatura, taksit, borç kaydı) yine asıl tarihleri ve vadeleriyle yeni yıla geçer; kalan tutar her cari için tek Devir Bakiyesi satırıyla açılır." Ekstreyi tek satırla açmak isteyen seçer; ekran taksit bilgisinin eksik kalacağını söylemiyor. Seyrek.
- NEDEN VE YERİ: server/lib/devir/devir-worker.mjs:158: bu seçenekte devir geçmişi (hangi taksiti hangi para kapattı) hiç toplanmıyor. Gerekçe notu "kalem taşınmadığı için" yanlış: açık kalemler iki seçenekte de taşınır (plan.mjs:399 yalnız özet satırını birleştirir).
- ÇÖZÜM (denendi): koşul kalkar, geçmiş iki seçenekte de yazılır (tek satır; yanındaki not düzeltilir). SONUÇ: 9 müşteri × 2 gün, iki seçenek de ikizle aynı (`e07-yeni.txt`); bakiye iki kat olmuyor, Mutabakat Testi yeşil. Komşular: devir-cek-taksit-255 18 / 18, devir-ikinci-yil-257 12 / 12, soz-dogru-yol-257 6 / 6.
- DEVREDİLMİŞ DOSYA: kendiliğinden düzelmez; Devri Yenile ile düzelir (koşuldu, `e07y.txt`: kart 400 → 600; ikinci yenilemede aynı). 2.5.5–2.5.7'nin gerçek koduyla üretilmiş dosyada koşulmadı.
- AYNI KODU KULLANAN YOLLAR: Devri Yenile, ikinci devir, Değersiz Alacak'ın KDV payı (doubtful.mjs:907 geçmiş yoksa arşive bakar; o yol eski dosya için kalır), Gider Ödemesi'nin alınan para ayrımı.
- NASIL BOZULUR?: taşınmayan kalem iki kat açılır · avanslı / iadeli müşteri · bu seçenekle ikinci devir · 2.5.7 ile böyle devredilmiş dosyada yenileme · dosya büyüklüğü (iki seçenek eşitlenir).
- TESTLER: test/devir-gecmis-255 (P26) "hiç yazılmaz" beklentisi DEĞİŞİR (tek kırmızı, 63 / 64 geçti); iki seçeneğin ikizle eşitliği aynı dosyaya hücre olarak. "Hangi yanlış kod geçerdi?": yalnız çeki düzelten → Alacak Yaz ve ikinci taksit hücreleri. Komşu: devir-cek-taksit-255, devir-gecmis-rastgele-255 (iki seçenekle), devir-ikinci-yil-257, soz-dogru-yol-257, devir-d4b1-uygula, devir-ktb-tur11-kabul, devir-d4a11-yaslandirma.
- ÇELİŞKİ DENETİMİ: GECMIS-KARARLAR.md:2051 (iki seçenek kalır); docs/2.5.5-DEGISIKLIKLER.md:181, 192, 193, 203, 248 bilinen sınırlar (bu düzeltmeyle 193, 203, 248 kalkar; 181, 192 yeniden bakılır). "Geçmiş yazılmaz" kullanıcı kararı değil, tasarım varsayımı (2.5.5-DEVAM/para-tasarim.md:70).
- DOSYALAR: server/lib/devir/devir-worker.mjs, test/devir-gecmis-255.test.mjs. BOYUT: küçük; devir çekirdeği. 4. işle (history.mjs writeHistory) aynı ajana; o değişiklik bu seçenekte de çalışır.
- SORU: Yıl Sonu Devri'nde "Sadece Bakiyeyi Aktar"ı seçtiniz. 600 TL'lik taksit kartına sayılmış 200 TL'lik çek Ocak'ta karşılıksız çıktı. Müşterinin borcu 600 TL doğru, taksit kartı ise 400 TL kaldı diyor. Öbür seçenekte kart da 600 TL.
  A (ÖNERİ): Bu seçenekte de kart doğru göstersin. B: Seçenek kaldırılsın, tek yol "Borç ve Alacakları Aktar" olsun. C: Uç nokta, böyle kalsın.
  Öneri nedeni: tek satırlık, denenmiş düzeltme; iki seçenek aynı sayıyı verir.
- SONUÇ: SORULUR

### ET-56) İlk şirketin devri uygulanırken güncelleme de kurulursa
- BUGÜN: ana oturumun ana/s56.mjs'i üretti (devir düşer, veri devirden önceki hâlinde). Sahte denetleyiciyle sırayı da gördüm: "dur 9.0.0 | deneme aç 9.1.0 · DEVİR DÜŞTÜ" (`e56.mjs`).
  NE KADAR SIK: çok seyrek. Devir bitince program saniyeler içinde KENDİSİ yeniden başlar (server/routes/devir.mjs:749) ve bu yeniden başlama güncelleme kurmaz. Sorun ancak o birkaç saniyede bilgisayar kapanır / servis durursa VE hazırda veri düzenini değiştiren güncelleme varsa çıkar. Aynı durum ilk şirketin Yedekten Geri Yükle'sinde de var.
- NEDEN VE YERİ: server/lib/update-orchestrator.mjs:372 installPreparedAtStartup bekleyen devre bakmıyor; yeni sürüm açılınca server/lib/company-backups.mjs:314 eski düzendeki dosyaya devri uygulamıyor (geri dönüş bozulmasın diye, doğru).
- ÇÖZÜM (denendi): bekleyen hazırlık işareti (geri-yukleme.json) varken güncelleme kurulmaz: `held()` ve installPreparedAtStartup işarete bakar, supervisor.mjs dosyayı okur (~7 satır). Program önce çalışan sürümle açılır, devir uygulanır, güncelleme hemen ardından kurulur. Kullanıcı bir şey yapmaz.
  SONUÇ: "aç 9.0.0 · devir uygulandı | dur 9.0.0 | deneme aç 9.1.0"; bekleyen devir yokken sıra değişmiyor. guncelleme-217 8 / 8, guncelleme-hazir 11 / 11 (gerçek süreçler), devir-d2-bakim-250 10 / 10.
- ÖNEMLİ SINIR: güncellemeyi kuran, ÇALIŞAN sürümün kodudur. 2.5.7'den 2.5.8'e geçişte bu önlem YOKTUR; onu yalnız "2.5.8'de göç yok" kuralı korur. Son düzen 2.5.7'de 70, 2.5.5 ve 2.5.6'da 69: 2.5.5 / 2.5.6'da kalan ofis devri yapıp aynı anda 2.5.8'e geçerse sorun yine olabilir (o birkaç saniyelik aralıkta). ÇAKIŞMA: `isler/degersiz/deneme.patch` göç 71 ekliyor; Ocak sürümüne böyle giremez.
- AYNI KODU KULLANAN YOLLAR: açılışta kurma, boşta / mesai dışı kurma, Şimdi Güncelle, 001'in Geri Yükle / Geri Al / Devri Yenile hazırlıkları (hepsi aynı işaret).
- NASIL BOZULUR?: işaret kalıcı takılır (uygulama onu denemeden önce siler; açılmayan uygulamada güncelleme de beklerdi) · güncelleme indirilirken devir hazırlanır · geri çekilmiş paket.
- TESTLER: guncelleme-217'ye birim (işaret var / yok; Şimdi Güncelle reddi), guncelleme-hazir'e gerçek süreçle bir senaryo. "Hangi yanlış kod geçerdi?": yalnız açılışa bakan → Şimdi Güncelle hücresi. Windows CI iki kez (ders 18, 48).
- ÇELİŞKİ DENETİMİ: otomatik güncelleme kararı (CLAUDE.md "sonraki açılışta kur") ve 2.5.0 D2 tutma kuralı (update-orchestrator.mjs:61) ile uyumlu: devir sürerken zaten kurulmaz.
- DEVREDİLMİŞ DOSYA: ilgisi yok; düşen devir baştan yapılır, veri zarar görmez.
- DOSYALAR: server/lib/update-orchestrator.mjs, server/supervisor.mjs + test. BOYUT: küçük; para çekirdeği değil. Bağımsız.
- SORU: İlk şirketin yıl sonu devrini yaptınız; program yeniden açılırken aynı anda hazır bekleyen büyük bir güncelleme de kuruluyor. Bugün devir uygulanmıyor, veri bozulmuyor ama devri baştan yapıyorsunuz.
  A (ÖNERİ): Önce devir uygulansın, güncelleme hemen ardından kendiliğinden kurulsun. B: Güncelleme bekliyorsa devir başlamasın, "önce güncelleyin" desin. C: Uç nokta, böyle kalsın.
  Öneri nedeni: kullanıcı fazladan bir şey yapmaz; küçük ve denenmiş.
- SONUÇ: SORULUR

## YENİ BULGULAR
- `isler/degersiz/deneme.patch` göç 71 ekliyor (server/lib/migrations.mjs, `debt_detail`; o planın 61. satırı). Ocak'ta çıkacak sürüme girerse ET-56'yı 2.5.7'den geçen ofiste açar. O iş göçsüz tasarlanmalı ya da sonraki sürüme kalmalı.
- Devredilmiş dosyada, devirden SONRA yazılan iadede kart Toplam'ı 900 / Kalan 600 görünür (kilitsiz ikizde 600 / 600); kilitli ikizle aynı, Kalan ve Gecikmiş doğru. Hata sayılmadı.

## DENENMEYEN
- Ekranda tıklanarak hiçbir konu yürünmedi (istemci kodu okundu, API ekranın alanlarıyla çağrıldı).
- devir-gecmis-rastgele-255: 280 sn sınırına takıldı, sonuç BELİRSİZ. d1-supheli-sinif-254: 0 test koştu (eski sürüm etiketi ister), BELİRSİZ.
- Bütün mutabakat ve güvenilirlik testleri, Windows, ikinci devir (ET-05, ET-55), Devri Yenile (ET-55) koşulmadı.
- ET-56 yaması gerçek devir + gerçek güncelleme süreciyle birlikte koşulmadı (sahte denetleyici + ayrı ayrı gerçek testler).
