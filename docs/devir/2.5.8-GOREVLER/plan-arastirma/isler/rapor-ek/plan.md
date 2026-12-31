# rapor-ek — ET-10, 11, 19, 30, 39, 44, 51, 52 (31.12.2026)
Taban: yayındaki 2.5.7 (`/home/user/ofis---y-netimi`, HEAD cfc2fd5cc). Denemeler `deneme-*.patch`; çıktılar `r-*.txt` (…-ofis---y-netimi = bugün, …-kopya = denenen). Göç gereken konu: yok.
Yalnız `node --test` ile tek tek dosya koşuldu; tam `npm test`, e2e, 100 binlik ölçüm ve kâhin karşılaştırması KOŞULMADI. Ekran görüntüsü alınmadı.

### ET-10) Gider Raporu, faturasız giderleri göstermiyor
- BUGÜN (`dene1.mjs`): kira Gider Ödemesi 10.000, elektrik 2.200, Kasa çıkışı 70, Alacak Yaz 50, Banka › Diğer Gider 400. Gider Raporu 12.200; Gelir Tablosu'nun iki gider satırı 12.320 + 400 = 12.720. Fark 520. Her ofiste olur.
  Kılavuz bunu yazıyor (docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html:409: "Faturasız öbür giderler … yalnız Gelir Tablosu'ndadır"); raporun kendi ekranı yazmıyor, açıklaması yalnız fatura ve gider ödemesini sayıyor (report-center.mjs:2626).
  Muhasebeci şöyle sorar: "Kasım gideri bu raporda 12.200, Gelir Tablosu'nda 12.720; hangisi doğru, 520 lira nerede?"
- NEDEN: `server/routes/report-center.mjs:2623-2660` yalnız `invoice_lines` ile `source = 'expense'` satırını okuyor.
- ÇÖZÜM (denendi): raporun `build`'i, defterin (`ledger().book`) gider hesaplarına düşen öbür maddelerini işlemin adıyla ekler: Alacak Yaz, Kasa Çıkışı, Banka Fişi, POS Komisyonu, Değersiz Alacak… Fatura, Gider Ödemesi ve kapanış maddesi atlanır. Sütunlar değişmez.
  Sonuç 12.720 (yeni satırlar 400 + 70 + 50). İndirim / İskonto (30 TL) gider değil, satış indirimi: girmez, iki raporda da böyle.
- KALAN FARK: Demirbaş faturası Gider Raporu'nda var, Gelir Tablosu'nda yok; iptal edilen fatura iptal gününde ters yazılır. Bilinen, konu dışı. Raporun alt yazısına bir cümle yeter.
- AYNI KODU KULLANAN YOLLAR: ekran, PDF, Excel (tek `build`). Gelir Tablosu, defter ve devir değişmez.
- NASIL BOZULUR?: gider iki kez sayılır (fatura + defter) · kapanış maddesi gideri sıfırlar · iade / ters kayıt eksi satırı · boş dönem · kilitli dönem · büyük veride süre (ölçülmedi; Mizan da aynı defteri okuyor).
- TESTLER: yeni `test/gider-raporu-258.test.mjs`: beş tür gider + iskonto + demirbaş; "Toplam Gider = Gelir Tablosu giderleri + demirbaş". Yalnız iki türü ekleyen kod Kasa çıkışında düşer.
  Komşular koşuldu (gider-odemesi-255, gider-turu-255, banka-210-rapor-bulgu, raporlar-210-banka): 79 / 80. Düşen tek test raporlar-210-banka "gider-raporu": beklentisi eski kapsam (2.100; yeni 2.150). Karar verilirse beklenti değişir. raporlar-224 + g1-kart-notlari-253: 58 / 59; düşen yine "gider-raporu" (2.000 → 2.050, aynı neden: kapsamdaki 50 TL faturasız gider; hangi kayıt olduğu ayrıca bakılmadı).
- ÇELİŞKİ DENETİMİ: S-PG-2 = A (docs/2.5.2-IS-LISTESI.md:397) yalnız Gider Ödemesi'ni ekledi, öbürleri için karar yok. A13 (2.5.6-IS-LISTESI.md:384) açık kalem. Çelişki yok.
- DOSYALAR: report-center.mjs, kılavuz HTML + PDF, iki test. BOYUT: küçük; para çekirdeği değil. Devredilmiş dosya: kendiliğinden düzelir (rapor okur).
- SORU: Kasım'da 10.000 kira ödediniz, 2.200 elektrik yazdınız; ayrıca kasadan 70 kargo, bankadan 400 aidat, bir müşteriye 50 Alacak Yaz var. Gider Raporu 12.200, Gelir Tablosu 12.720 gösteriyor.
  A) (ÖNERİ) Öbür giderler de Gider Raporu'na kendi adıyla satır olarak girsin; toplam 12.720 olsun. Neden: muhasebeci iki raporda aynı sayıyı arar.
  B) Rapor aynı kalsın, altına "520 TL faturasız gider yalnız Gelir Tablosu'nda" notu yazılsın.
  C) Böyle kalsın (kılavuzda yazıyor).
- SONUÇ: SORULUR.

### ET-11) Gider Ödemesi yazılmış giderin faturası da girilince uyarı yok
- BUGÜN (`et11.mjs`): 02.11 elektrik 1.200 Gider Ödemesi; 05.11 aynı giderin faturası 1.000 + 200 KDV. Uyarı yok. Elektrik gideri 2.200 (doğrusu 1.000), şirkete 1.200 borçlu görünür. Bazen olur; fark edilmezse gider iki kez.
- NEDEN: `server/routes/invoices.mjs:4312` `docWarnings` alış belgesinde hemen boş dönüyor (`!doc.meta.own`).
- ÇÖZÜM (denendi, 9 satır): alış faturasının ön hesabında, aynı caride Gider Ödemesi varsa, ödemenin tutarı faturanın ödenecek, KDV'li ya da KDV'siz tutarına kuruşu kuruşuna eşitse ve tarihi 45 gün yakınsa Toplamlar'ın altında uyarı yazar. Kaydı durdurmaz, soru sormaz.
  Cümle: "Bu cariye 02.11.2026 tarihinde 1.200,00 TL Gider Ödemesi yazılmış. Bu fatura aynı giderinse gider iki kez yazılır: o ödemeyi düzeltip Gider Ödemesi kutusunun işaretini kaldırın." Yol yürütüldü: kutu kalkınca gider 1.000, bakiye 0.
- BOŞ YERE ÇIKMA: başka tutar, 60 gün sonrası ve başka cari: uyarı yok (koşuldu). Tek olağan boş uyarı: geçen ay faturasız ödenen sabit bedel, bu ay faturalı. Yazı olduğu için iş durmaz.
- AYNI KODU KULLANAN YOLLAR: fatura formu (calc). Gelen e-fatura taslak olarak alınır (invoices.mjs:6729), uyarı taslak formda açılınca çıkar (okundu, koşulmadı); formu açmadan toplu kaydedilende çıkmaz. 1.4 Gider Ödemesi davranışı değişmez; önce fatura, sonra ödeme sırasında borç açık olduğundan bu durum doğmaz.
- NASIL BOZULUR?: silinmiş ödeme · düzenlenen faturanın kendisi · dövizli fatura (TL tutar) · stok faturası (yalnız gider kalemi varsa) · iki ödeme.
- TESTLER: yeni `test/gider-fatura-uyari-258.test.mjs` (et11'in beş satırı + silinmiş ödeme + yol sonu). Cariye bakmayan kod "başka cari" satırında düşer. Komşular: gider-odemesi-255, fatura-215.
- ÇELİŞKİ DENETİMİ: D7 (2.5.6-IS-LISTESI.md:452), S-PG-1…9 ve S-257-7 = A (2.5.7-IS-LISTESI.md:396) okundu; uyarı kuralı değiştirmiyor. DOSYALAR: invoices.mjs, test. BOYUT: küçük. Devredilmiş dosya: geçen yılın ödemesi yeni dosyada yoksa uyarı çıkmaz.
- SORU: 2 Kasım'da elektrik şirketine 1.200 ödeyip Gider Ödemesi olarak işaretlediniz. 5 Kasım'da faturası geldi, onu da girdiniz. Gider 1.000 yerine 2.200 yazılıyor, program bir şey söylemiyor.
  A) (ÖNERİ) Fatura formunda, aynı firmaya son 45 günde aynı tutarda gider ödemesi varsa uyarı yazısı çıksın; kaydı durdurmasın. Neden: olağan girişi yavaşlatmaz.
  B) Aynı durumda "Yine de Kaydet" diye onay sorsun.
  C) Böyle kalsın.
- SONUÇ: SORULUR.

### ET-44) Taksit Kartları raporunda kapanış sütunu yok
- BUGÜN (`dene1.mjs`): 600'lük kart, 100 tahsilat, 150 Alacak Yaz. Rapor: Toplam 600, Ödenen 100, Kalan 350; 150 görünmüyor. Bazen olur. Kalan doğru, satır toplamı tutmuyor.
- NEDEN: `report-center.mjs:2774-2796` yalnız `paid` / `remaining` yazıyor; kart ekranı `returned`, `nettedNote`, `nettedBuy`'ı da gösteriyor (client/assets/hof-plans.js:529).
- ÇÖZÜM (denendi): Ödenen'den sonra kart ekranının adlarıyla "İade ile Kapanan", "Alacak Yaz ile Kapanan", "Alış ile Kapanan"; yalnız tutarı olan sütun gelir. Sonuç 600 = 100 + 150 + 350; TOPLAM satırı da tutar.
- AYNI KODU KULLANAN YOLLAR: ekran, PDF, Excel. Taksit Vade Listesi ve Geciken Taksitler ayrı işlev (`installmentReport`), dokunulmadı.
- NASIL BOZULUR?: fazla tahsilatlı kart (Ödenen > Toplam) · Kapatıldı kart · süzgeç değişince sütun sayısı · PDF genişliği (bakılmadı).
- TESTLER: `test/raporlar-224.test.mjs`'e üç yolla kapanan üç kart (tutarlar farklı) + satır eşitliği. Komşular: raporlar-210-banka taksit-kartlari geçti; raporlar-224 taksit-kartlari ve g1-kart-notlari-253 geçti.
- ÇELİŞKİ DENETİMİ: S151 = B, S-255-9 = A, S-254-KART-KALAN = B (2.5.5-IS-LISTESI.md:245, 322) aynı üç adı istiyor; uyumlu. BOYUT: küçük; ET-10 ile aynı dosya, aynı ajan. kart-sayi işlerinden sonra birleşir (sayıyı oradan okur). Devredilmiş dosya: kendiliğinden.
- SORU: 600 TL'lik kartta müşteri 100 ödedi, 150'sini Alacak Yaz ile kapattınız. Rapor "Toplam 600, Ödenen 100, Kalan 350" diyor; 150 hiç yazmıyor.
  A) (ÖNERİ) Kart ekranındaki "Alacak Yaz ile Kapanan 150" sütunu rapora da gelsin; yalnız böyle bir tutar varsa görünsün. Neden: satır toplanınca 600 eder.
  B) Üç kapanış tek "Tahsilat Dışı Kapanan" sütununda toplansın.
  C) Böyle kalsın.
- SONUÇ: SORULUR.

### ET-30) Aynı Dosya No iki sayfada: başka kişinin notu görünüyor
- BUGÜN (`et30.mjs`): Dosyalar sayfasında 2026/12 Nil Er, Rehber'de 2026/12 Mehmet Başka. İki kartta da ikisinin notu, telefonu ve haczi var. Seyrek (yıl başında numara baştan başlayan ofiste daha sık). Yanlış kişi aranabilir.
- NEDEN: `server/routes/workspace.mjs:410-413, 421` yalnız `case_key` ile okuyor; notes / phones / liens tablolarında sayfa sütunu yok. Görev 2.5.7'de ayrıldı (`case_source`).
- ÇÖZÜM, GÖÇ YOK (denendi, 23 satır): not, telefon, haciz yazılırken açık sayfa o satırın zaten yazılan denetim kaydına eklenir; geçmiş, numara birden çok sayfadaysa satırı oradan ayırır (dizin var: idx_audit_entity). Numara tek sayfadaysa hiçbir şey değişmez.
  Deneme: Nil'in kartında yalnız Nil'in, Mehmet'inkinde yalnız Mehmet'in satırları.
- ESKİ KAYITLAR: sayfası hiçbir yerde yazmıyor. Tahmin edilmez: iki kartta da kalır, yanına "Bu numara iki sayfada var; kime ait olduğu belli değil" yazılır (denendi, `unsure`; ekran yazısı eklenecek). Eski kayıt tahsilatı da böyle; tutarı Toplam Tahsilat'ta kalır (yeni kayıt tahsilatı 2.4.5'ten beri girilmiyor).
- KAPSAM DIŞI KALAN: aynı sayfanın iki sekmesinde / iki satırında aynı numara (görev de yalnız sayfaya göre ayrılıyor); kaydın tek satırlık yapışkan notu (`case_notes`, anahtarı yalnız numara: göçsüz ayrılamaz); Haciz Uyarıları ve Notlar raporu yalnız numarayı yazar.
- NASIL BOZULUR?: sil + geri yükle (kimlik aynı kalır) · numara değiştir · sayfa silinip yeniden yüklenir (sayfa anahtarı değişirse satır gizli kalabilir → sayfası bugün olmayan satır "belli değil" sayılsın; denenmedi) · devir (denetim kaydı yeni yıl dosyasına aynen taşınıyor: server/lib/devir/apply.mjs:50; okundu, koşulmadı).
- TESTLER: `test/gorev-sayfasi-257.test.mjs` yanına `test/not-sayfasi-258.test.mjs` (et30 iki hâl + sil / geri yükle + sayfa yeniden yükleme). Yazarken sayfayı saklamayan kod "Mehmet'in kartı"nda düşer. Komşu gorev-sayfasi-257 koşuldu, geçti; kayit-gecmisi-yetki-255 koşulmadı.
- ÇELİŞKİ DENETİMİ: S-256-8 = A (2.5.6-IS-LISTESI.md:212, :352) "ayrı iş" dedi; bu o iş. Çelişki yok. DOSYALAR: workspace.mjs, kayıt geçmişi ekranı, test. BOYUT: orta. Devredilmiş dosya: yeni kayıtta düzelir, eskide "belli değil".
- SORU: 2026/12 numarası bir sayfada Nil Er'in, başka sayfada Mehmet Başka'nın. Bugün Mehmet'in kartında Nil'in görüşme notu, telefonu ve haczi de görünüyor.
  A) (ÖNERİ) Yeni kayıtlar yalnız yazıldığı kişide görünsün. Eskiler iki kartta da kalsın, yanında "kime ait olduğu belli değil" yazsın. Neden: eskilerin sahibi bilinmiyor; gizlemek bilgi kaybettirir.
  B) Ayırma yapılmasın; numara iki sayfadaysa kartın üstünde yalnız uyarı çıksın.
  C) Uç nokta, böyle kalsın.
- SONUÇ: SORULUR.

### ET-19) Ödeme ile şüpheliye alma aynı günse
- BUGÜN (`et19.mjs`): 500 borç; 05.11'de müşteri 100 ödedi, aynı gün kalan 400 şüpheliye alındı. Program: şüpheli kalan 300, Gecikmiş 100. Şüpheli ertesi günün tarihiyle alınsa 400 / 0. Bakiye hep 400, Mutabakat tamam. Bazen olur.
- NEDEN: aynı günün sırası sabit: önce alma, sonra tahsilat (`server/lib/doubtful-gl.mjs:69` `ORDER`; docs/2.3.0-SUPHELI-KABUL.md:13 K3). Yazılma sırasına bakılmıyor. Kılavuz ise "sonradan gelen tahsilat" diyor (HTML:271).
- İKİ YOLUN ANLAMI: ödeme önce yazıldıysa 100 borcun sağlam kısmını kapattı, kalan 400'ün tamamı şüpheli. Ödeme sonra yazıldıysa şüpheli alacaktan tahsilattır, 300 kalır (bugünkü gibi, doğru).
- ÇÖZÜM (denendi, 5 satır): `server/lib/bank/doubtful.mjs` `take`, şüpheliye alırken aynı gün daha önce yazılmış elle tahsilata var olan "Normal Cari Hesaba İşle" işaretini koyar (carinin başka açık şüpheli kaydı yoksa). Sıra kuralı, defter ve kâhin dili DEĞİŞMEZ; geçmiş sayı oynamaz.
  Sonuç: önce ödeme 400 / 0; önce şüpheli 300 / 100 aynen; öbür üç satır aynen. Şüpheli komşu testleri 98 / 98.
  Sırayı yazım anına göre değiştirmek seçilmedi: eski kayıtları ve kilitli yılın defterini geriye dönük oynatır.
- SINIR: aynı gün karttan alınan taksit ve alınan çek bu işareti taşımaz; onlarda bugünkü sonuç sürer. İşaret Değişiklik Geçmişi'ne yazılmalı (denemede yok).
- NASIL BOZULUR?: şüpheli kaydı iptal edilince işaret kalır (bakiye değişmez) · tahsilat sonra silinir / düzeltilir · iki kayıt aynı gün · faturaya bağlı tahsilat (dokunulmaz) · geriye tarihli alma.
- TESTLER: `test/banka-230-supheli-ayni-gun.test.mjs`'e iki sıra + taksit + çek. Sıraya bakmadan her tahsilatı işaretleyen kod "önce şüpheli" satırında düşer.
- ÇELİŞKİ DENETİMİ: K3 "aynı günde alınan kayda o günün tahsilatı düşer" baş mimar yorumudur; 2.5.5 mali müşavir raporu bu soruyu yazmış, önerisi "böyle kalsın" (docs/devir/2.5.5-DEVAM/ms-255-rapor.md); kullanıcıya sorulmamış. PARA KURALI: yanıt beklenir (ders 43).
- BOYUT: küçük kod; para çekirdeği EVET. Devredilmiş dosya: yalnız yeni işlemde; eskisi tahsilatta "Normal Cari Hesaba İşle" işaretlenerek düzelir (denendi: 400 / 0).
- SORU: Müşterinin 500 borcu var. Sabah 100 ödedi, öğleden sonra kalan 400'ü Şüpheli Alacağa aldınız. Program sabahki 100'ü şüpheliden düşüyor: Şüpheli 300, Gecikmiş 100 görünüyor.
  A) (ÖNERİ) Şüpheliye almadan önce girilmiş aynı günkü ödeme şüpheliden düşmesin: Şüpheli 400, Gecikmiş 0. Sonradan girilen ödeme bugünkü gibi düşsün. Neden: 400'ü yazan sizsiniz, 100 zaten alınmıştı.
  B) Kural aynı kalsın; şüpheliye alırken "bugünkü 100 TL bu tutardan düşecek" diye yazsın.
  C) Uç nokta, böyle kalsın (toplam borç doğru).
- SONUÇ: SORULUR.

### ET-39) Yurt dışı numaranın sonundaki "(2)" ve "-12"
- BUGÜN (`et39.mjs`): "+49 1512 3456789 (2)" → 49151234567892; "-12" → 491512345678912; ikisi de "geçerli" sayılıp WhatsApp'a gidiyor. Veri Sağlığı ise doğru "+49 1512 3456789"u geçersiz sayıyor. Seyrek; yurt dışı müşterisi olanda.
- NEDEN: `server/lib/whatsapp/alici.mjs:13` `waNumber` bütün rakamları birleştiriyor; aynısı `client/assets/hof-doc-share.js:68` ve `hof-workspace.js:42`. Veri Sağlığı: `server/lib/insight/cells.mjs:66` yalnız Türk numarası tanıyor.
- ÇÖZÜM (denendi, 19 satır): "+" / "00" ile yazılmış yurt dışı numarada en az 10 haneden sonra "(2)", en az 12 haneden sonra "-12" numaraya girmez; üç okuyucuda aynı. "+49 1512 34567-89" ve "+33 6 12-34-56-78" aynen okunur. Veri Sağlığı aynı okuyucuyu sorar.
  Üç numara testi 22 / 22, insight testi geçti. KALAN: kısa numarada tek tire ("+47 912 34 567-12") hâlâ birleşik; ek mi son öbek mi ayırt edilemez.
- AYNI KODU KULLANAN YOLLAR: WhatsApp toplu gönderim (`e164Of`), "Kendi WhatsApp'ımla", kayıt kartı düğmesi, 'Kime?' kutusu, Veri Sağlığı.
- NASIL BOZULUR?: "(0)" (E5) · İtalya 0'ı (F6) · parantezli alan kodu "+1 (505) 123-4567" · "(iş)" notu · aynı hücrede iki numara: hepsi et39 ya da testte.
- TESTLER: `test/numara-kurali-254.test.mjs` TEK tablosuna altı satır; insight testine üç yurt dışı numara. Yalnız sunucuyu düzelten kod dört okuyucu eşitliğinde düşer.
- ÇELİŞKİ DENETİMİ: 2.5.4-IS-LISTESI.md:62; 2.5.5'te baş mimar "kesin kural yok" diye almadı (docs/devir/2.5.5-DEVAM/kucuk-tasarim.md:78). Eşik (12 hane) o itirazı karşılıyor. "00"lı numaranın kart düğmesinde okunmaması kullanıcı kararı, değişmedi. BOYUT: küçük. WhatsApp işiyle (16) aynı ajan. Devir konusu değil.
- SORU: Almanya'daki müşterinin telefonunu "+49 1512 3456789 (2)" yazmışsınız. Program sondaki 2'yi de numaraya katıyor, ileti yanlış numaraya gidiyor. Numara eksiz ve doğruyken de Veri Sağlığı "geçersiz telefon" diyor.
  A) (ÖNERİ) Sondaki "(2)" ve "-12" numaraya katılmasın; Veri Sağlığı doğru yurt dışı numarayı geçerli saysın. Neden: ileti doğru kişiye gider.
  B) Sonunda ek olan numara geçersiz sayılsın, ileti gitmesin; kullanıcı düzeltsin.
  C) Uç nokta, böyle kalsın.
- SONUÇ: SORULUR.

### ET-51) WhatsApp kayıt dosyası bozulursa program açılmıyor
- BUGÜN (`et51.mjs`): dosya bozulunca program "file is not a database" ile kapanıyor; cari, kasa, fatura hiçbiri açılmıyor. Çok seyrek (elektrik kesintisi, disk hatası), bedeli bütün iş günü.
- NEDEN: `server/app.mjs:345` `createWhatsappHub` → `server/lib/whatsapp/defter.mjs:243` `openWaLedger` korumasız.
- ÇÖZÜM (denendi, 24 satır): yalnız "dosya bozuk" hatasında (SQLite 11 / 26) program bellekte boş defterle açılır; gönderim kapalıdır (işçi yürümez, yeni gönderim 409, Meta bildirimine 503: Meta yeniden dener). Bozuk dosyaya dokunulmaz. `server/lib/whatsapp/queue.mjs:725` `startBlock` nedeni söyler: ekranda hazır yer var.
  Deneme: cari listesi 200; bozukken giden ileti 0; sağlam dosya geri konunca bekleyen ileti bir kez gitti, aynı kişiye ikincisi "Daha Önce Gönderildi".
- ÇIKIŞ YOLU (`et51b.mjs`, bugünkü kodla koşuldu): bozuk dosya kenara alınıp program yeniden açılınca "taşınan veri" kuralı çalışıyor: almış kişiye gitmedi, bekleyen iş kendiliğinden sürmedi, yeni gönderim açıldı. Bu yüzden Yönetim › WhatsApp'a tek düğme yeter: "Bozuk Kaydı Kenara Al" → dosya `.bozuk-<tarih>` olur, program yeniden başlar (düğme denenmedi).
  Kaybolan: ayın ileti sayısı, 24 saatlik sayaç (sınırı Meta da uyguluyor), durum bildirimi adresi (yeniden kurulur). Risk yalnız iki şey birlikteyse: dosya bozuk + şirket eski yedekten geri yüklenmiş.
- AYNI RİSK, KAPSAM DIŞI (kod okundu, koşulmadı): e-Belge kullanım kaydı da aynı biçimde korumasız açılıyor (app.mjs:280). Aynı kalıpla küçük iş.
- NASIL BOZULUR?: kilitli dosya (bozuk sayılmaz, bugünkü gibi) · disk dolu · iki şirket · bozukken bağlantı kurma, KVKK silme talebi, geri yükleme, devir (bellekteki deftere yazılır, kaybolur → bu düğmeler de aynı nedenle kapanmalı; denenmedi) · dosyanın yalnız bir sayfası bozuk (açılış geçer, talep hatası bugün de iletiyi göndermiyor; okundu).
- TESTLER: yeni `test/whatsapp-bozuk-kayit-258.test.mjs` (et51 + et51b). Boş dosyayla sessizce süren kod "bozukken giden 0" satırında düşer. Dosya taşıyan test: Windows'ta erken koşulur (ders 48). Komşular dk11, dk12, dk13, dk8-i-tasinan koşuldu, geçti.
- ÇELİŞKİ DENETİMİ: "KİME KAÇ KEZ" (GECMIS-KARARLAR.md:2871) korunuyor; S38 (defter bilgisayara özgü) uyumlu; 2.5.5'te "tek başına try yetmez" denip bırakılmış (kucuk-tasarim.md:77), bu çözüm onu karşılıyor. BOYUT: orta. WhatsApp işiyle (16) aynı ajan. Devir konusu değil.
- SORU: Elektrik kesildi, WhatsApp'ın gönderim kaydı bozuldu. Ertesi sabah program hiç açılmıyor; cariye, kasaya da giremiyorsunuz.
  A) (ÖNERİ) Program açılsın, yalnız WhatsApp gönderimi kapalı görünsün ve nedeni yazsın. Yönetici tek düğmeyle bozuk kaydı kenara alıp gönderimi yeniden açsın. Neden: aynı kişiye ikinci ileti gitmez, öbür işler durmaz.
  B) Program bozuk kaydı kendiliğinden kenara alıp WhatsApp'ı da sormadan sürdürsün.
  C) Uç nokta, böyle kalsın.
- SONUÇ: SORULUR.

### ET-52) Yetki küçükleri (11. işle aynı paket)
| Kalem | Bugün (`et52.mjs`) | En basit çözüm |
|---|---|---|
| T1-19 Birleşik Rapor | muhasebecinin yetkisi var (adres 200), düğme yalnız Yönetim'de (client/admin.html:141) | sol üstteki şirket kutusunun altına "Birleşik Rapor" (PDF, Excel); yalnız Finans Raporları yetkisi olan ve birden çok şirket gören kişiye. Denenmedi |
| T2-32 boş şirket kutuları | bütün kutuları kaldırılan personel 001'in cari listesini açıyor (200) | `server/lib/companies.mjs:434`: kutuları boşaltılan kişi hiçbir şirketi görmez; "Yetkili olduğunuz şirket yok; yöneticinize başvurun." Denendi: 403. Kutusuna hiç dokunulmamış kişi 001'i görmeye devam eder |
| T3-10 "Bu dönem arşivde" | avukat devirden sonra notu görmüyor: `client/assets/hof-devir.js:472` tarihi Finans Raporları isteyen adresten okuyor (403) | `server/routes/ledger.mjs:844`: yetkisi olmayana yalnız devredilen yılın son günü. Denendi: 200, yalnız 31.12.2026 |
| T4-12 banka adı | Banka yetkisi olmayan, Çek / Senet'te bankanın adını görüyor (cheques.mjs:123); bakiye yok. Hazır rollerin hiçbirinde bu ayrım yok (permissions.mjs:57, 68), yalnız özel rolde | ÇIKSIN: çekin hangi bankada olduğu çekin bilgisidir; 2.5.7'de aynı karar (6-p5.md:143) |
- 11. İŞLE: `isler/kart-ekran/plan.md` 11 aynı ölçüyü (yetki yoksa yanıttan çıkar) accounts / cash / cheques / invoices'ta uyguluyor; buradakiler companies, ledger ve hof-companies. Dosya çakışması yok, aynı ajan 11'den sonra yapar.
- NASIL BOZULUR?: yönetici etkilenmez · T2-32 güncellemeyle birlikte kutusu boş kişiyi dışarıda bırakır (yönetici bir kutu işaretler) → sürüm notuna yazılır · arşiv kipi · iki şirket.
- TESTLER: `test/kucuk-255.test.mjs` E12-8 "kutuları elle boşaltılan 001'i görür" diyor: yeni kuralda düşüyor (koşuldu, tek düşen), beklenti kararla değişir. Not için yeni satır `test/yetki-257.test.mjs` yanına. yetki-257, yetki-243-muhasebe-finans, sirket-yetkisi-adres-254 geçti.
- ÇELİŞKİ DENETİMİ: S-255-15 "sorulmaz, bugünkü davranış kalır" (2.5.5-IS-LISTESI.md:65) baş mimar kararı, kullanıcıya sorulmamış; bu yüzden T2-32 sorulur. S-254-RAPOR-YETKI = A muhasebeye raporu verdi; düğme onun eksiği. BOYUT: küçük. Devredilmiş dosya: T3-10 kendiliğinden düzelir.
- SORU: Yönetici personelin bütün şirket kutularını kaldırdı; personel yine birinci şirketin carilerini görüyor. Muhasebecinin Birleşik Rapor yetkisi var, düğmesi yok. Avukat, yıl devredilince "geçen yıl arşivde" notunu görmüyor.
  A) (ÖNERİ) Üçü de düzelsin: kutusu boş kişi hiçbir şirketi görmesin, muhasebeciye düğme, avukata not gelsin. Neden: ekran, yöneticinin verdiği yetkiyle aynı olur.
  B) Yalnız düğme ve not gelsin; kutusu boş kişi birinci şirketi görmeye devam etsin.
  C) Uç nokta, böyle kalsın.
- SONUÇ: SORULUR (T4-12 ÇIKSIN).

## SIRA
Rapor paketi: ET-10 + ET-44 (aynı dosya; kart-sayi'den sonra) · ET-11 · Şüpheli: ET-19 tek başına, degersiz paketiyle aynı ajan · WhatsApp paketi (16): ET-51 + ET-39 · Yetki paketi (11): ET-52 + ET-30.

## DENENMEYEN
Ekran görüntüsü, e2e, tam npm test, kâhin, Windows, büyük veride süre (ET-10). ET-11'de gelen e-fatura ekrandan. ET-30'da sayfa yeniden yükleme ve devirden sonraki geçmiş. ET-51'de düğme, bozukken bağlantı / silme talebi. ET-52'de Birleşik Rapor düğmesi, İşlem Geçmişi'nde banka adı.
