# D3 — çürütme notu (Devir ekranı ve Devir Raporu metinleri + EK İŞ: WhatsApp)

Kod: /root/destek-ortam/ana-yk/son4 (yalnız okundu; program, test, ölçüm koşulmadı). `git diff --stat 1b62dd023 406a9842d -- server client` boş:
tasarımın satır numaraları son adayda da geçerli. "Tahmin" yazan yerler ölçülmedi.

## 1. Düzeltilmesi gerekenler

### Veri / yanlış gönderim (EK İŞ — tasarımda HİÇ yok)
1. **WhatsApp durdurması tasarımda yazılı değil.** Bugün wa_batches / wa_jobs yeni yıla aynen geçer (server/lib/devir/apply.mjs:50); 002'de ilk açılıştaki
   queue.recover (server/app.mjs:717) işi sürdürür; 001'de app.mjs:347 devri bilerek dışarıda bırakır (`!stagedRestore.devir`).
2. **"Kalanlar almamış" defterin neden listesine bağlı.** server/lib/whatsapp/defter.mjs:200 yalnız canceled / restored / moved / reset / removed nedenlerini tanır. 'devir'
   eklenmezse Meta'nın bekletip bıraktığı kişi yeni gönderimde "Daha Önce Gönderildi" sayılıp elenir (ilke 1 bozulur).
3. **Ad yanlış çıkar.** queue.mjs recover (~2028–2043) ve runJob (~1535–1538) defterde durmuş her işe "Durduruldu (Geri Yükleme)" yazar. Yalnız deftere yazmak yetmez: yeni yıl
   dosyasındaki işe 'Durduruldu (Devir)' yazılmalı. Ayırma devrin çalışma kimliğiyle (runId) yapılmalı; "dosya devirli mi" sorusu iki ardışık devirde yanlış cevap verir.
4. **Yer: bakım kipine girişte durdurmak YANLIŞ.** Kipe Denetle (kuru koşu) ve Devri Yenile oturumu da girer; devir yarıda durursa "Verileriniz değişmedi" sözü bozulur. Doğru yer:
   002'de takas başarılı olduktan ve canlı kopya ölçümünden (`canliKopyaIleAyni`) SONRA; 001'de yalnız açılışta, hazırlık gerçekten uygulandıysa (stagedRestore.ok && devir), recover'dan
   önce. 001'in hazırlık anında durdurulursa ve hazırlık açılışta uygulanamazsa (app.mjs:231–240 geri alma yolu) iş boşuna durmuş olur.
5. **Sıra: önce 'Gönderiliyor' işler sonuçlandırılır, sonra toplu iş durdurulur** (recover'daki settleSending → stopBatch). Tersinde stopBatch 'sending' işi kapsamaz (queue.mjs:1274);
   iş sonra 'Bekliyor'a döner ve durmuş toplu işin içinde öyle kalır.
6. **Mevcut test kırılır:** test/devir-d4c1-whatsapp.test.mjs. Devir artık işi durdurduğu için devirden sonra E'ye ileti 1 → 0; "Geri Al = geri yükleme" birebir defter
   karşılaştırması da tutmaz (defter ilk nedeni korur, :290: 'stop:devir' kalır). Beklenti KARARDAN yeniden yazılmalı. Bağımsız sürücü (test/bagimsiz/whatsapp-248/surucu.mjs:1189)
   yalnız "restored"ı adlandırıyor. Tasarım bunları listelemiyor.
7. **Ön denetim cümlesi:** preflight.mjs:573 "Devir başlarken bu gönderimler Durduruldu (Devir) olur" → "Devir uygulanınca" olmalı (devir durursa iş sürer); test/devir-d3-wa.test.mjs etkilenir.

### Yanlış bilgi (Geri Al sonucu)
8. **"002 ve sonrasında sonuç pencerede doğrudur, değişmez" kesintide YANLIŞ.** Yarım kalan geri alma açılışta BÜTÜN şirketler için çözülür (server/routes/devir.mjs ~461–478) ve sonuç
   (ok:false, neden 'kesinti') o şirketin KENDİ dosyasına yazılır. Yalnız 001'i okuyan tasarım 002'nin sonucunu hiç göstermez. Hazır 'acilista-uygulanamadi' metni de "İlk şirketin (001)" der;
   002 için 'kesinti' iletisi zaten var (iletiler.mjs ~698).
9. **404 dalı asıl yol, tasarımda değişmiyor.** İş bellekte tutulur (undos); yeniden başlatmadan sonra GET 404 döner (routes/devir.mjs:1025). Sayfa yenilenince pencere bu dala düşer: arşiv yoksa
   doğrudan "Devir geri alındı", varsa genel "Geri Alma İşi Bulunamadı". İki dal da son geri alma kaydına (aynı iş kimliği) bakmalı.
10. **Gizleme kuralı "aynı yıl" yetmez.** 2026'nın geri alması başarısız kalıp 2027 devredilirse kart hâlâ "devri geri almayı yeniden başlatın" der; oysa yalnız SON devir geri alınır.
    Başarılı geri almadan sonra başka yıl da devredilebilir (yıl listesi son 3 yıl: hof-devir.js:247–254); o zaman "şirket devirden önceki hâlinde" yanlış olur. Kural: kayıttan sonra
    HERHANGİ bir yılın devri / yenilemesi varsa gösterme; cümle geçmiş zamanlı ("…hâline döndü").
11. **Kaydın ömrü (tasarımın DOĞRULANMADI'sı):** Şirket Verisini Sıfırla'da KALIR ("devir." korunan ayar, server/app.mjs ~1448–1454); Tümünü Sıfırla'dan sonra "devirden önceki hâlinde"
    yanlıştır. Yedekten geri yüklemede değer YEDEKLE gelir (company-backups.mjs:45, 149–150): satır kaybolur ya da eski bir sonuç geri döner. İkinci devirde yeni yıla aynen geçer.
12. **Başka şirketin sonucu görünür.** sonYenile kartında 001 koşulu var (hof-devir.js:980); tasarım yeni satır için yazmıyor. Sunucu yanıtı da şirket izniyle süzülmüyor (routes/devir.mjs:184).
13. **Kayıt eksik olabilir:** writeUndoTrace hatayı yutar, 'bilinmiyor' hâlinde kayıt yazılmaz. Arşiv kalkmış ama kayıt yoksa "geri alındı" değil "ayrıntı okunamadı" denmeli (ders 4).
14. **Yeniden başlatma istenemediğinde** pencerede başarı cümlesinin altında zaten 'Program Yeniden Başlatılacak' uyarısı çiziliyor; yeni cümle eklenirken bu kaldırılmazsa yineleme olur.
    Yeni cümle "yeniden başlatmaya kadar kayıt girilemez"i de söylemeli (bakım açık kalır).

### Yanlış bilgi / metin (Ön İzleme – Yeniden Denetle)
15. **"B'dekiler sonuç ekranındadır, düğme 'Yeniden Başla'dır" iki iletide YANLIŞ.** iletiler.mjs:234 ve :254 devriBaslat'ın hata yolunda ÖN DENETİM adımındaki kartta gösterilir
    (hof-devir.js ~1016–1036, ~1255–1262); orada düğme 'Yeniden Denetle'. A seçeneği aynı kusuru aynı ekranda bırakır.
16. **Tersi de var:** ön denetim nedenleri SONUÇ ekranında da çıkar (devir-worker.mjs:134 → 'on-denetim' özeti, iletiler.mjs:262). Orada düğme 'Yeniden Başla'; aynı kartta iki ad yan yana gelir.
    Cümleler Devir Raporu PDF / Excel'ine de girer.
17. **Tasarım kendisiyle çelişiyor:** 'atanmamis-banka' ve 'pos-bekleyen-kismi' A listesinde; ama "… ve devri yeniden onaylayın" biçimi ve devir-ktapos:383 "değişmez" deniyor. Bu iki ileti
    TAM o biçimdedir (iletiler.mjs:391, :430). Biri seçilmeli; değişirse yenileAdimi'ne (preflight.mjs:37–50) ayrı kalıp gerekir.

### PDF
18. **Dikeyde 'Not' iki satıra da sığmayabilir (tahmin).** Metin 39 karakter; kutu değer alanı ~66 punto; 7 punto kalında ~150 punto > 2 × 66. K4'ün "'…' yok" şartı tutmaz. 'Veri Sürümü' 24
    karakterlik tek sözcüktür (plan-reader.mjs:203): sözcük sınırından bölünemez. Tam metin 'Bilgi' satırında zaten var; en küçük çözüm 'Not' kutusunu kısaltmak ya da kaldırmak.

### Bozulan kullanım ('Nereye' işleyicisi)
19. **"HOF.renewSession varken" koşulu yetmez.** Oturum kapandı penceresinde (hof-devir.js:602) HOF.renewSession hâlâ doludur; yalnız `oturumKapandi` bayrağı kalkar. Hedef kapanmış oturumun
    adresinde açılır. Koşula `!oturumKapandi`, adrese çalışma yılı eklenmeli.
20. **Bakım penceresi (:739) yazma yapan HER kullanıcıya çıkar; hedefi Yıl Sonu Devri'dir** (iletiler.mjs:548). Yöneticilik yetkisi olmayanda tıklama açamayacağı yere götürür: yetki yoksa düz yazı.
21. Dosya hem ana sayfada hem admin.html:21'de yüklü; işleyici yalnız ana sayfa dalında kurulmalı, yoksa Yönetim'deki bağlayıcılarla (:1670, :1842, :1885) iki kez açılır. Yeni sekme kullanılmalı:
    aynı sekmede açık form kaybolur.

## 2. Atlanan komşular
(arama: server, client, test, docs/kilavuz altında "Ön İzleme'yi yeniden başlatın", yenileAdimi, lastUndo, lastSwap, iletiHtml, data-devir-git, stopCompany, stop:restored, Kapanış Öncesi)
- server/lib/whatsapp/defter.mjs:200, :290; queue.mjs recover, runJob, stopBatch:1274; app.mjs:347, :717; preflight.mjs:573; plan-reader.mjs:649–659.
- test/devir-d4c1-whatsapp, test/devir-d3-wa, test/bagimsiz/whatsapp-248/surucu.mjs.
- test/devir-d3-kural.test.mjs:107 (tasarım yalnız :184'ü yazıyor).
- test/fixtures/devir-dz1-252-sakli-rapor.json: eski sözü taşıyan 2.5.2 raporu; DEĞİŞTİRİLMEMELİ. Eski raporlar eski sözle kalır (saklı rapor çevirisi report.mjs:80 yalnız adları çevirir): not düşülmeli.
- `devir.lastSwap` (app.mjs:550, :560) aynı "001 açılışta uygulanamadı" kalıbının hazır örneği; Geri Al satırı onunla aynı yerden, aynı düzenle okunabilir.
- preflight.mjs:452 "Dondurma" önekine göre süzer: bu önek değişmemeli.
- "Aynı sözü çeviren başka yer" arandı, YOK: yalnız yenileAdimi (tek çağıranı routes/devir.mjs:1493).

## 3. Kabul hücreleri
K1–K11'in kaynağı karar metinleri; çoğu ayırt edici. K4 bugünkü çözümle tutmayabilir (madde 18); K7 yarım (istek reddi + elle yeniden başlatma sonrası yok); K9 / K10 yalnız aynı yılı dener. Eksikler:
- W1 002'de 40 kişilik iş, 15'i gitmiş → Durduruldu (Devir); yeni gönderimde 25 'gönderilecek', 15 elenir. W2 Meta'nın beklettiği kişi elenmez. W3 Denetle işi DURDURMAZ.
- W4 devir takasta durursa iş sürer. W5 001: hazırlık uygulandı ↔ uygulanamadı. W6 Geri Al'dan sonra ad 'Geri Yükleme', kimseye ikinci ileti yok. W7 iki ardışık devir + Geri Al.
- W8 devir anında 'Gönderiliyor' iş. W9 duraklatılmış iş durur; öbür şirketin işi sürer. W10 bitmiş işin devirden sonra Meta bildirimiyle yeniden açılması.
- G1 002 geri alması kesintide. G2 yeniden başlatma sırasında sayfa yenilenir (404 dalı), başarı ve başarısızlık. G3 başarısız geri alma + BAŞKA yılın devri. G4 002 ekranında 001 sonucu yok.
  G5 Tümünü Sıfırla ve yedekten geri yükleme sonrası satır.
- M1 bayat ön izleme kartı (2. adım) düğme adı = cümledeki ad. M2 Sonuç ekranında 'on-denetim'. M3 iki takas iletisi Devri Yenile'de. P1 dikeyde 'Not' ve 'Veri Sürümü'.
- N1 yetkisiz kullanıcıda bakım penceresi. N2 kapanmış oturum penceresinden 'Nereye'. N3 Yönetim'de tek tıklamada tek sekme.

## 4. Çürütülemeyenler
- Devri Yenile durmuş işi geri getirmez: yeni yıl dosyası canlının kopyasından yazılır (devir-worker.mjs:300–305). AÇIK: Yenile'nin takası da işi durduracak mı? Karar yalnız 'devir uygulanınca' diyor;
  tasarım 001'deki koşula `!stagedRestore.devir.yenile` yazılıp yazılmayacağını belirtmeli.
- KDV metninin kök nedeni ve satırları; :47 kalıbının birlikte değişme zorunluluğu.
- PDF: 12 kutu, 6 sütun, 2 sıra; kart yüksekliği artışı sayfa TAŞIRMAZ (satırlar `newPage` ile akar, report-pdf.mjs ~192–245); yalnız tablo aşağı iner, sayfa sayısı artabilir.
- 'Fark' satırının nedeni (report.mjs:284) ve A çözümü; bu satırı tutan test bulunmadı.
- Geri Al'ın erken "geri alındı" demesi (iki yol) ve archives yanıtında geri alma sonucunun olmaması (routes/devir.mjs:184).
- 'Nereye' bağlayıcısı olmayan beş pencere (:602, :684, :697, :739, :806); invoices.mjs:1225 ve :4529 satırları; Durum satırında bakım nedeninin hazır olması; veri göçü gerekmemesi.

## 5. GÖSTERİLEMEDİ / OKUNMADI
- PDF yazı genişlikleri (tahmin; ölçülmedi) ve yatayda hangi kutunun kesildiği.
- "Devri Geri Al Öncesi" yedeğinin geri yüklenmesindeki devir denetimi; durmuş toplu işteki 'Bekliyor' işin işçice seçilip seçilmediği (madde 5'in kullanıcıya etkisi buna bağlı).
- hof-core.js penceresinin 1315'ten sonrası (tıklamayı durduran kod görülmedi); sayfa yenilemede şirket kodu kutusu (hof-devir.js ~860).
- report-pdf komşu testlerinin tam konum tutup tutmadığı; invoices.mjs'in düzeltme oturumunu bilip bilmediği.
- Zamanlanmış (ileri tarihli) WhatsApp gönderimi queue.mjs ve routes/whatsapp.mjs'te bulunamadı: hücresi yok.
- Tasarımın "2.5.2'den beri" iddiaları v2.5.2 koduyla karşılaştırılmadı.

## Sonuç
Metin, 'Fark' ve bağsız pencere kısımları düzeltmelerle kullanılabilir; WhatsApp ve Geri Al kısmı bu hâliyle kodlanmamalı. Önce WhatsApp durdurmasının yeri, sırası ve defter nedeni; sonra Geri Al'ın
hangi şirketin kaydından okunacağı ve ne zaman gizleneceği yazılmalı. WhatsApp çekirdeği, kırılan testler ve dar kontrol eklenince yarım gün gerçekçi değil.
