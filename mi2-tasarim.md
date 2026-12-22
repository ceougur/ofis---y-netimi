# MI-2 — Seçilen resimler (ve işaretlenen kart bilgileri) WhatsApp'a tek görselle — TASARIM NOTU
Kod: 2.5.3 adayı `ana-yk/son3` (1b62dd023). Denemeler bu klasörde, `bash kos.sh <betik>` ile (Chromium 158, Linux); sonuçlar aynı adlı `.out`. "KOPYA" = son3'ün `git archive` kopyası, yalnız güvenlik satırı değişik. Kısaltmalar: D = `client/assets/hof-documents.js`, W = `client/assets/hof-workspace.js`.

## 1. BUGÜN NASIL ÇALIŞIYOR

**Yer**
- Kart belge listesi `render()` (D:83-121): tik yok; en çok 6 satır görünür, 7'den çok belgede gerisi "+N belge daha" (D:48, 91, 116). 33 resimli kartta 27 resim yalnız pencerede seçilebilir.
- 'Belgeler' penceresi `gallery()` (D:478-610): tikler `picked` kümesinde, küme pencere her açıldığında YENİDEN doğar (D:482), kapanınca kaybolur. Silinen belge kümeden düşer (D:513). İndir / Yazdır seçimi liste sırasıyla alır, tıklama sırasıyla değil (D:584, 588).
- Kart değişince `documents` boşalır, yeni kartın listesi okunur (D:131-141).
- Öbür kullanıcının eklediği / sildiği belge açık karta kendiliğinden gelir / kalkar (koştum: kart.mjs). AYNI kullanıcının öbür penceresine olay GİTMEZ (`except: user.id`, server/routes/documents.mjs `changed`; koştum: aynı) → bayat belge kimliği mümkün, dosya isteği 404 döner.
- Karttaki WhatsApp düğmesi (W:1242, eylem W:331-337): kartın BÜTÜN yazısındaki ilk cep numarasını alır, `https://wa.me/<no>` adresini yeni sekmede açar (W:32). Resimle ilgisi yok.
- Tikler "taslak" sayılmaz: tikliyken Esc soru sormadan kapatır (`[data-pick]`, hof-core.js:388; koştum: kart.mjs).

**Hangi belge resim** (server/lib/documents.mjs TYPES; koştum: turler.mjs)
| Dosya | Programa eklenir mi | `kind` / `viewable` | Görsele girer mi |
|---|---|---|---|
| jpg, jpeg, jfif, png, webp | evet | image / true | evet; EXIF yönü doğru uygulanıyor (yön 3 ve 6), saydam yer beyaz |
| gif | evet | image / true | evet; `createImageBitmap` tek kare verir, hareket gitmez |
| tif, tiff | evet | image / **false** | HAYIR: tarayıcı çözemiyor |
| heic | HAYIR (415 "Bu dosya türü eklenemez") | — | — |
| yarım / bozuk jpg, png | evet (yalnız ilk baytlar denetlenir) | image / true | HAYIR: `InvalidStateError` |
| 108 MP jpg | evet (25 MB altıysa) | image / true | evet, 0,34 sn |
→ Doğru ölçüt `kind === "image"` DEĞİL: `kind === "image" && viewable` + çözme başarısı.

**Yetki, lisans, iz**
- Belgeyi görmek, indirmek, zip almak yalnız giriş ister (`requireUser`: liste, archive, file uçları). "Görebilen ama indiremeyen" kullanıcı YOK. `documents.upload` / `documents.manage` ekleme ve silme içindir (permissions.mjs:26-27). `records.export` yalnız ana tablonun Excel / CSV'sidir (permissions.mjs:134, workspace.mjs:791).
- Lisans salt okunurken GET serbest, yazma 403; istisnalar tek tek listeli (license.mjs READ_ONLY_ALLOWED, 731-734). Arşiv yılında HER yazma 403, istisnasız (app.mjs:773-775).
- İz: zip indirme `case.document.exported` yazar; tek dosya indirme iz YAZMAZ. Türkçe karşılıklar admin.js:72-75.

**Güvenlik kuralı** (koştum: csp.mjs, akis.mjs)
- `HTML_CSP`'de `frame-src` yok → `default-src 'self'` geçer (http.mjs:25-36). Sonuç: blob çerçeve ENGELLENİYOR ("frame-src ← blob").
- Belge adresini çerçeveye koymak da olmuyor: bütün yanıtlarda `X-Frame-Options: DENY`, resimde ayrıca `sandbox` (http.mjs:14, documents.mjs:128) → çerçeve erişilemez.
- Ofis ağı adresinde (http) `isSecureContext` ve pano API'si yok; 127.0.0.1'de ikisi de var → bugünkü kuralla kopyalama yalnız ana bilgisayarda çalışırdı.
- KOPYA'da `frame-src 'self' blob:` ile iki adreste de çerçeve açılıyor, görsel tam ölçüsünde yapışıyor. Blob içine konan betik ÇALIŞMADI (kural devralınıyor; turler.mjs). PDF önizleme çerçevesinde kural ihlali yok.
- Çerçeve düğmeye basıldıktan SONRA kurulursa kopyalama ARA SIRA düşüyor (başlı koşuda ofis ağında 3 denemenin 1'i `false`; girdideki "http'de hiç çalışmıyor" iddiası bu tarayıcıda birebir çıkmadı). Önceden hazır çerçeve: 6 / 6. Kopya düşünce panoda ESKİ görsel kalıyor → müşteriye yanlış resim gidebilir; `false` mutlaka hata sayılmalı.
- Kopyadan sonra açılan sekme, açılır pencere engeli AÇIKKEN bütün denemelerde açıldı (20 / 20; kopyalama 50-100 ms).
- Adlı sekme: ofis ağında yeniden kullanılıyor (1→2→2); ana bilgisayarda (127.0.0.1) HER basışta yeni sekme (1→2→3) — `cross-origin-opener-policy: same-origin` bağı koparıyor.
- `--app` penceresinden açılan sohbet, ayrı ve OLAĞAN bir tarayıcı penceresinde açılıyor (koştum: pencere-app.mjs; Chromium / Linux. Edge / Windows DOĞRULANMADI).

**Hazırlama süresi** (koştum: olc.mjs; programın belge uçlarından, 12 MP, EXIF'li, dosya ~2 MB, aynı makinede sunucu + tarayıcı)
| Resim | Görsel | Tek tek küçült: süre / tepe bellek artışı | Hepsini tam tut: süre / bellek | PNG |
|---|---|---|---|---|
| 1 | 2400×3200 | 0,8 sn / +95 MB | 0,6 sn / +90 MB | 13 MB |
| 4 | 1684×3200 | 1,1 sn / +88 MB | 0,8 sn / +250 MB | 9 MB |
| 10 | 1684×3200 | 1,9 sn / +195 MB | 1,4 sn / +593 MB | 9 MB |
| 20 | 1684×3200 | 3,2 sn / +375 MB | 2,4 sn / +1.103 MB | 7 MB |
Ofis ağından indirme süresi buna eklenir (ölçülmedi). Ekranın en uzun takılması 0,2-0,3 sn.

**Kart bilgileri** (koştum: kart.mjs)
- Kart alanları seçili satırın bütün sütunlarıdır; düzeltilmiş hücre ("3+1" → "4+1") yeni değeriyle, silinen sütun YOK, yeni eklenen sütun boşken "—", yeniden adlandırılan sütun yeni adıyla görünür. Asıl ad `HOF.columnOf`, görünen ad `HOF.columnLabel` (hof-core.js:1856-1857).
- Hazır örnek okuma: `editCase()` (hof-table.js:249-262) aynı hücrelerden ad + değer çıkarıyor.
- Kart HAM değeri, tablo biçimli değeri gösterir: aynı fiyat kartta `4750000`, tabloda `4.750.000,00` (`hf` ↔ `hfCell`, app-b419c601a3.js) → SORU 1.
- Kullanıcıya bağlı saklama için sunucuda hazır örnek var: "Başlarken" gizleme tercihi `settings` tablosunda kullanıcı anahtarıyla (getting-started.mjs `hiddenKey(userId)`), salt okunur lisansta da yazılabilir.

**Numaralar** (koştum: numara.mjs, kart.mjs)
- İki kural var: istemci `extractPhones` (W:25-31) ve sunucu `waNumber` (server/lib/whatsapp/alici.mjs:6-22). Aynı değiller.
- **BULGU (var olan, 2.5.2'de de aynı kod):** `extractPhones("+49 1512 3456789")` → `905123456789`. Yurt dışı numaradan başka birine ait olabilecek Türk numarası üretiyor; bugünkü kart, cari, fatura ve taksit WhatsApp düğmeleri bunu kullanıyor. `"0500 111 22 333"` (fazla haneli) de geçerli sayılıyor. `waNumber` ikisini de doğru ele alıyor.
- Bugünkü tarama kartın bütün yazısına bakıyor: denemede belge adındaki ("0500 999 88 77 salon.jpg") ve nottaki ("Arayan: …") numaralar da listeye girdi.

**Mobil sayfa:** `client/mobil/` içinde kayıt kartı ve belge YOK (dosyalarda `belge`, `document`, `whatsapp` araması: ilgili sonuç yok); uzaktan yalnız `/mobil/` ve `/api/mobil/` yolları açık (mobile-remote.mjs:91). Düğme orada görünmez, çünkü bağlanacağı ekran yok. Telefonun ofis ağından ana sayfayı açması DENENMEDİ.

## 2. EN KÜÇÜK TASARIM

**2.1 Dosyalar**
| Dosya | Değişiklik |
|---|---|
| `client/assets/hof-doc-share.js` (YENİ) | Pencere, dizgi, çizim, kopyalama. Öbür `hof-*.js` gibi eski usul betik (index.html'de `defer`, `hof-documents.js`'ten sonra); masaüstünde modül kullanılmıyor. `yerlestir` ve `kaynak` AYNEN, `MI2-YERLESIM-BASLA … MI2-YERLESIM-BITIS` arasında; birim testi bu parçayı okur (hof-devir.js `D5-SAF-BASLA` ve test/devir-d5-saf.test.mjs örneği) |
| D (`hof-documents.js`) | Seçim modül düzeyine çıkar; kart satırına tik; pencereye düğme; dışarı `HOF.documents.selection()` |
| W (`hof-workspace.js`) | `whatsapp()` eyleminin başına: seçili resim varsa yeni pencere, yoksa bugünkü satırlar AYNEN |
| `server/lib/http.mjs`, `static.mjs` | Yalnız `client/index.html` için `frame-src 'self' blob:` |
| `server/routes/documents.mjs`, `lib/license.mjs`, `client/assets/admin.js` | İşaret hatırlama + iz uçları, iki tam yol, iz metni |
| `hof-ui.css`, `index.html`, kılavuz (+ PDF) | Görünüm, betik satırı, kısa "nasıl yapılır" |

**2.2 Seçim (tek küme)**
- `picked` D'de modül değişkeni; pencere ile kart AYNI kümeyi gösterir. Pencerede tik değişince `render()`, pencere açılırken küme olduğu gibi.
- Kart değişince (`load()` içinde anahtar farklıysa) boşalır; sayfa yenilenince de. Saklanmaz.
- Liste her yenilendiğinde listede olmayan kimlik kümeden düşer (bugün yalnız `draw()` yapıyor, D:513 → `render()`'a da). Başkasının eklediği belge tiksiz gelir. "Geri Al" ile dönen belge tiksiz gelir.
- Karttaki tik bütün belge türlerinde çıkar (pencerede PDF tikliyse kart yalan söylemesin). Tik özelliği `data-doc-pick` olur; `data-pick` adı kapsamlı seçicilerde geçiyor.
- 6 satırdan sonrası kartta görünmez → başlıkta "N Resim Seçili" ve yanında "Seçimi Temizle".
- Sıra: belge listesinin sırası (İndir / Yazdır ile aynı), tıklama sırası değil.

**2.3 Düğmeler**
- Pencere araç çubuğu: 'İndir' ve 'Yazdır'ın yanına `hof-button hof-button-small hof-button-ghost` sınıfıyla 'WhatsApp'. Aynı sınıf olduğu için ölçü tutar (bugün ikisi 12px / 700 / 32 nokta, kart.out). Seçili resim yoksa pasif; neden görünür yazı: "Seçilenlerde resim yok; PDF ve Excel WhatsApp görseline girmez."
- Kart düğmesi: seçili resim yoksa yazısı ve işi BUGÜNKÜ gibi (yalnız PDF tikliyse de). Varsa yazısı "WhatsApp (3 Resim)" ve yeni pencere açılır.

**2.4 Pencere — 'WhatsApp İçin Hazırla'** (içindeki kutular `data-nodirty`: Esc "kaydedilmemiş" diye sormaz)
1. Ön izleme (giden görselin kendisi) + 'Ekranı Doldur' (işaretli; tek resimde görünmez, çünkü tek resim kırpılmaz).
2. 'Kart Bilgileri': alan listesi, tikler hatırlanan seçimden; ilk seferde hepsi BOŞ.
3. 'WhatsApp İçin Kopyala' (numara yok, bilgiler resmin içinde).
4. 'Kime?' (boş) + karttaki numaralar tek tıklık düğmeler + 'WhatsApp'ta Aç'.
- Hazırlık pencere AÇILINCA başlar. Hazır değilken iki düğme pasif ve üstünde yazar: "Görsel hazırlanıyor… 3 / 10". Resimler tek tek çözülür, uzun kenar ≤ 2.500 piksele küçültülür (tek resimde 3.200), büyük hâli hemen bırakılır; küçükler pencere kapanana kadar tutulur, tik değişince yeniden indirilmez. 2.500'ün dayanağı: dizgi en çok 2.490 piksel istiyor (adet.out).
- Her değişiklikte sıra numarası artar; geç biten eski hazırlık atılır (deneme sayfasındaki `sira`). Değişiklik anında düğmeler HEMEN pasifleşir; yoksa eski görsel kopyalanır.
- Çözülemeyen dosya adıyla yazılır: "“salon.jpg” açılamadı (dosya bozuk olabilir), görsele girmedi." TIFF: "“plan.tiff” tarayıcıda açılmıyor, görsele girmedi." PDF / Excel: "“sozlesme.pdf” resim değil, görsele girmedi." Hiç resim kalmazsa düğmeler pasif. Dosya isteği 404: "“salon.jpg” silinmiş, görsele girmedi."
- Kapanınca çerçeveler, blob adresleri ve resimler bırakılır.

**2.5 Kopyalama:** `isSecureContext && navigator.clipboard?.write` varsa pano API'si, yoksa HAZIR çerçevede `execCommand("copy")`; `false` ya da hata = "Kopyalanamadı, yeniden basın." ve sohbet AÇILMAZ. Tür PNG. 'Yazı' yolu için iki görsel (bilgisiz + bilgili) ve iki çerçeve baştan hazır.

**2.6 Yazı mı, resmin içi mi:** tek satır `const BILGI_YOLU = "icinde"; // S-254-MUSTERI-2B: "yazi" | "icinde"`. Yalnız 'WhatsApp'ta Aç'ı etkiler: "yazi" → bilgisiz görsel + adreste `&text=`; "icinde" → bilgili görsel, `text` yok. 'WhatsApp İçin Kopyala' iki durumda da bilgiyi resmin içine koyar. Pencerede yol seçici YOK. Kullanıcının denemesi gelene kadar "icinde" (her durumda çalıştığı bilinen yol).
- Bilgi bölümü uzarsa görsel telefonda küçülür. Ölçü (bilgi-payi.mjs; genişliğe oran): 7 kısa alan 0,66, 10 kısa alan 0,91, 300 harflik tek alan 0,94, 1.000 harf 2,90. Oran 1,15'i geçince (dizginin resme ayırdığı en az pay, 2,05 − 0,90) uyarı: "Bilgiler uzun, resimler telefonda küçülür. Uzun alanların işaretini kaldırın." Kısaltma ve engelleme yok.

**2.7 Güvenlik satırı — iki seçenek**
- A (ÖNERİ): `APP_CSP = HTML_CSP + "; frame-src 'self' blob:"`, yalnız index.html'e (static.mjs'te `mobilePage` / `adminPage` gibi `appPage`). KOPYA'da denendi: `/` ve `/index.html`'de var, admin / mobil / 404'te yok; iki adreste kopyalama çalışıyor; static + documents + mobil-247 testleri 29 / 29 (csp-dar.out). `'self'` şart: yazılmazsa PDF önizleme çerçevesi kapanır.
- B: görseli sunucuya gönderip aynı kökenden sunmak. Yeni uç, geçici saklama ve gevşetilmiş X-Frame-Options ister; elendi.

**2.8 Kart bilgileri ve hatırlama**
- `HOF.cardFields()`: `editCase()`'teki okuma ortak yardımcıya çıkar → `[{ column: asıl ad, label: görünen ad, value }]`. "—" ve boş alan listede görünür ama görsele / yazıya GİRMEZ.
- Saklama: `settings` tablosu, anahtar `whatsapp.kart-alanlari.<kullanıcı>.<sayfa anahtarı>.<sekmenin asıl adı>`, değer İŞARETLİ asıl adlar. Şirket ayrımı kendiliğinden (her şirketin kendi veri dosyası). Okunurken yalnız listede ADI YAZAN işaretlenir → sonradan eklenen sütun boş gelir. Sütun yeniden adlandırılırsa işaret korunur (asıl ad); silinmiş sütunun adıyla yeni sütun zaten açılamıyor (dataset.mjs:283-287).
- Uçlar: `GET` / `PUT /api/workspace/document-share/fields?tab=` (`requireUser`). localStorage yerine sunucu, çünkü karar "kullanıcı ve tablo için hatırlar"; aynı kişi öbür bilgisayarda yeniden işaretlemesin.

**2.9 'Kime?'**
- Kural tek: `waNumber` istemciye kopyalanır (`HOF.waNumber`), test iki kopyayı aynı girdilerle karşılaştırır (test/tablo-hucre-bicim.test.mjs örneği). `extractPhones` bu pencerede KULLANILMAZ.
- Hızlı düğmeler: (1) kart alanlarından adı telefon / tel / gsm / cep olanlar (W:1267'deki desen; hücrede birden çok numara varsa hücre `, ; / |` ile bölünüp her parça ayrı denenir; `waNumber` tek başına yalnız ilkini verir), (2) karta eklenen telefonlar (`cases/:key/activity`, `type: "phone"`). Düğmede numara + alan adı ("0500 111 22 33 · Telefon"). Belge adı, not ve görev yazısı TARANMAZ.
- Hatalı numarada sekme açılmaz, nedeni yazılır: boş, eksik / fazla hane, sabit hat. Yurt dışı "+49…" kabul; kutunun altında okunan numara görünür.
- Adres: `https://web.whatsapp.com/send?phone=…` (SORU 3). Sekme `null` dönerse: "Tarayıcı yeni sekmeyi engelledi. Resim kopyalandı; WhatsApp'ta sohbeti açıp Ctrl+V yapın."
| Durum | web.whatsapp.com/send | wa.me (bugünkü düğme) |
|---|---|---|
| WhatsApp programın tarayıcısında açık | doğrudan sohbet (kullanıcının denediği yol) | ara sayfa, fazladan tık |
| Program Edge, WhatsApp Chrome'da | Edge'de kare kod ister | ara sayfa, sonra yine Edge |
| Yalnız masaüstü uygulaması | kare kod ister | ara sayfa uygulamayı açabilir |
  Tablodaki WhatsApp davranışları genel bilgidir, burada DOĞRULANMADI. Son iki satırda en az şaşırtan yol 'WhatsApp İçin Kopyala' (pano ortak); düğmenin altında yazar: "Sohbet bu tarayıcıda açılır. WhatsApp'ınız başka yerdeyse Kopyala'yı kullanın."

**2.10 İz ve yetki:** yeni yetki YOK (belgeyi gören zaten indirebiliyor). `POST /api/workspace/cases/:key/documents/shared` `{ ids, action: "copied" | "chat-opened", fields }`; sunucu kimliklerin o karta ait olduğunu denetler. İz metni: "Belge resimlerini WhatsApp için kopyaladı" / "WhatsApp sohbetini açtı"; içerik: kart, resim sayısı, alan ADLARI. Alan değeri, telefon ve "gönderildi" YAZILMAZ. İstek kopyalamayı bekletmez, hatası kullanıcıya çıkmaz. Bu yol ile fields ucu READ_ONLY_ALLOWED'a tam yol olarak girer; arşiv yılında ikisi de 403 alır, kopyalama yine çalışır.

**2.11 En çok kaç resim:** öneri 10 (SORU 2). Telefonda en küçük resmin kısa kenarı (390 nokta genişlik; adet.mjs): 10 resimde 119-146, 20'de 84-96, 33'te 56-75. Bütün düzenleri deneyen dizgi de 10'a kadar. Aşılınca düğme pasif: "En çok 10 resim gönderilebilir (şu an 33 seçili)."

**DEĞİŞMEZ:** tiksiz kart düğmesi, tablodaki numaraya tıklama, Telefon penceresi, İndir / Yazdır / zip, belge yükleme, `extractPhones`, admin ve mobil sayfaların başlıkları.
**2.5.2'den güncellenen kurulum:** göç YOK (yeni tablo / sütun yok, `settings` var). Eski belgeler olduğu gibi seçilebilir; ilk açılışta hiçbir alan işaretli değil.

## 3. KOMŞULAR
Arama: `grep -rln "hof-documents|data-doc-|hof-gallery|data-pick|wa.me|extractPhones|/documents"` (test, server, client) ve `grep -rn "content-security"` (test).
- Seçim / belge listesi: D'nin bütünü; `HOF.documents` başka betikte kullanılmıyor. e2e: `test/e2e/run.mjs:1553-1582` (liste, önizleme, pencere, Tümünü Seç, zip).
- Güvenlik satırı: `test/static.test.mjs:15-16`, `test/documents.test.mjs:62`, `test/mobil-247.test.mjs:113`. Hiçbiri `frame-src`'ye bakmıyor → yeni satırı sabitleyen test YAZILMALI (index'te var; admin, mobil, 404'te yok).
- Kart okuma: `editCase`, `decorateFormulas`, `describeCell` (hof-table.js), hof-columns, hof-chips. Ortak yardımcı `editCase`'i değiştirir → run.mjs kart düzenleme adımları.
- Numara: `extractPhones` kullanan cari (hof-accounts.js:546), fatura (hof-invoices.js:2767), taksit (hof-plans.js:464), W — dokunulmuyor. `waNumber`: test/whatsapp-213.test.mjs.
- Salt okunur liste: `test/baslarken-244.test.mjs`, lisans testleri. İz türü: `test/devir-d3-damga-kaynak.test.mjs:33` ("case.document." öneki).
- Kaynak tarayıcılar (yeni betik ve test): lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci, form-izolasyon; `npm run check`; e2e senaryo-211 (yazım gezintisi). Kılavuz: `pdf-uret.mjs` + `pdf-denetle.mjs`.
- Para, defter, kâhin yolu YOK → mutabakat komşu değil.

## 4. KABUL HÜCRELERİ
Veri: "SATILIK DAİRE" tablosu; kart A: Emlak Tipi Daire, Oda 3+1, Fiyat 4750000, Ev Sahibi Örnek Kişi A, Telefon 0500 111 22 33. Belgeler sırayla: 1 kırmızı yatay 1600×1200, 2 yeşil yatay, 3 mavi dik 1200×1600, 4 sarı yatay, `sozlesme.pdf`, `plan.tiff`, `bozuk.jpg`, adı "0500 999 88 77 salon.jpg" olan resim. Renk = kimlik: yapışan görselden kutu ortasının rengi okunur.
| # | Adım → beklenen (karar) | Bunu geçerdi denilen yanlış kod |
|---|---|---|
| 1 | Kartta 4, 1, 2 sırasıyla tikle → Kopyala → tek Ctrl+V: TEK görsel, renkler kırmızı → yeşil → sarı (sıra değişmez) | tıklama sırası; üç resimle ve bu tik sırasıyla ayrılır |
| 2 | Pencerede 1 + 3 tikle, kapat → kartta aynı ikisi tikli; "WhatsApp (2 Resim)" | iki ayrı küme |
| 3 | Kart B'ye geç, A'ya dön → tik yok, düğme "WhatsApp", wa.me açılır (bugünkü) | kümeyi kart değişince boşaltmayan |
| 4 | Yalnız PDF tikli: pencere düğmesi pasif + neden; kart düğmesi bugünkü gibi | `picked.size` sayan |
| 5 | 1 + PDF + TIFF + bozuk → görselde yalnız kırmızı; üç dosya adıyla ve ayrı nedenle yazılı | `kind === "image"` sayan; bozukta tümden duran |
| 6 | EXIF yön 6 telefon fotoğrafı (sol üstü kırmızı) → görselde dik, kırmızı köşe sağ üstte | ham piksel çizen |
| 7 | 2 yatay: 'Ekranı Doldur' açıkken her kenardan kesilen ≤ %10, kapatınca 0; tek resimde hep 0 | %20'yi tek kenardan kesen: kenar çizgili resimle ölçülür |
| 8 | İlk açılış: işaretli alan 0. Oda + Fiyat işaretle, kapat, öbür tarayıcıdan aynı kullanıcıyla aç → ikisi işaretli; öbür kullanıcı ve öbür sekmede 0 | localStorage; kullanıcısız / sekmesiz anahtar |
| 9 | Yönetici "KAT" sütunu ekler ve değer yazar → KAT işaretsiz; Fiyat'ın adı "Satış Fiyatı" yapılır → işaret durur, görselde yeni ad | işaretsizleri saklayan; görünen adla saklayan |
| 10 | Oda 3+1 → 4+1 düzeltilir → 4+1 gider; silinen sütun listede yok; boş alan görselde yok | yüklenen ham satırı okuyan |
| 11 | Hiçbir işaret yokken görselde ve adreste Ev Sahibi, Telefon, kart başlığı yok | adı kendiliğinden ekleyen |
| 12 | 'Kime?' boş gelir; düğmelerde 0500 111 22 33 ve karta eklenen telefon var, 0500 999 88 77 YOK | bütün kart yazısını tarayan |
| 13 | "+49 1512 3456789" → adreste `phone=4915123456789`; "0500 111 22", "0212 555 44 33", boş → sekme yok, neden yazılı | `extractPhones` (905123456789 üretir) |
| 14 | http ofis ağı adresi ve 127.0.0.1: ikisinde de yapışan görselin ölçüsü ve renkleri ekrandakiyle aynı. Önce panoya BAŞKA görsel konur | hiç kopyalamayan kod: eski pano sayesinde yeşil görünürdü (akis.mjs'te yaşandı) |
| 15 | Kopya zorla düşürülür (`execCommand` false) → hata yazısı, sekme açılmaz, iz yok | dönüşe bakmayan |
| 16 | Hazırlık sürerken tik değiştir, hemen bas → düğme pasif; hazır olunca yapışan son seçim | eski görseli kopyalayan |
| 17 | 11 resim → düğme pasif, sayı yazılı; 10 resim → çalışır (SORU 2 kabulüyle) | `>= 10` |
| 18 | Salt okunur lisans: kopyalama, işaret hatırlama ve iz çalışır. Arşiv yılı: kopyalama çalışır, hata bildirimi çıkmaz | izi kopyanın önüne koyan |
| 19 | İz satırı: 1 "kopyaladı" (2 resim); metinde numara, değer, "gönder" yok | "gönderildi" yazan |
| 20 | `BILGI_YOLU` iki değerde: "yazi" → adreste text, görsel bilgisiz; "icinde" → text yok, görsel bilgi payı kadar uzun | tek yolu bağlayan |
| 21 | PDF önizleme ve yazdırma yeni güvenlik satırıyla açılıyor (geçerli PDF ile) | `'self'`siz `frame-src blob:` |
| 22 | 'WhatsApp' düğmesi İndir / Yazdır ile aynı yazı ailesi, punto, yükseklik (hesaplanmış stil + görüntü) | — |

**Deneme düzeni**
- CI'de e2e yalnız Linux'ta (ci.yml `e2e`, ubuntu-24.04). Başsız Chromium panosu çalışıyor (akis.out): http'de çerçeve yolu izinsiz; 127.0.0.1'de API yolu `grantPermissions(["clipboard-read","clipboard-write"])` ister, yoksa `NotAllowedError`.
- Deneme sunucusu yalnız 127.0.0.1 dinliyor (helpers.mjs:106); ofis ağı adresi için düz TCP aktarıcı yeter (ortak.mjs `lan`). Okuma: sahte sohbet sayfasında gerçek Ctrl+V → `clipboardData.files` → ölçü + renk. Pano ortaktır: testler sırayla koşar, her denemeden önce ayırt edici başka görsel konur.
- Windows: `windows.yml`'ye gerçek Edge ile bir adım ya da `deneme-resim.yml` örneğinde elle koşu; iki kez yeşil (ders 18).
- Sahte WhatsApp şunları taşımalı: yalnız `phone` (ülke kodlu, salt rakam) ve `text` kabul eder, başka biçimde hata sayfası; adresten resim ALMAZ; sohbet geç açılır, açılmadan yapılan yapıştırma kaybolur; oturum kapalı hâli (kare kod, kutu yok); kendiliğinden GÖNDERMEZ. "Yazı resmin altına geçiyor" diye taklit EDİLMEZ (bilinmiyor); gerçek WhatsApp'ta gözlenince eklenir.

## 5. RİSK ve KULLANICIYA SORULMALI
**Riskler**
- Kullanıcının denediği sayfa dosyadan açıldıysa pano API yolu denendi. Ofis ağı yolunda panoda görselin yanında `text/html` de var (akis.out); gerçek WhatsApp'ın bunu aynı aldığı DOĞRULANMADI → kabulde ofis ağı bilgisayarından bir gerçek yapıştırma.
- Seçim artık pencere kapanınca durur: yazdırmak için tiklenen resimler kart düğmesini değiştirir. Önlem: düğmede sayı, 'Seçimi Temizle'. BAŞ MİMAR YORUMU olarak gösterilmeli.
- Ön izleme penceresi yüzünden akış: seç → 'WhatsApp' → 'Kopyala' → Ctrl+V. Karar "göndermeden önce pencerede görünür" bunu istiyor; şarttaki "düğmeye bas" iki basış oluyor.
- Ana bilgisayarda her 'WhatsApp'ta Aç' yeni sekme açar (COOP); bugünkü düğme de öyle → BİLİNEN SINIR önerisi.
- Pencere açıkken başkası fiyatı düzeltirse görsel eski değerle kalır (pencere kısa ömürlü) → BİLİNEN SINIR önerisi. Hareketli GIF'in yalnız bir karesi gider.

**Sorular** (hepsinde üçüncü yol: "Uç durum böyle kalsın", BİLİNEN SINIR yazılır)
1. Fiyat nasıl yazılsın? Kartta "4750000", tabloda "4.750.000,00" görünüyor. (a) tablodaki gibi, (b) karttaki gibi. ÖNERİ a: müşteriye giden yazı okunur olsun; `hfCell` paketten dışarı açılır.
2. En çok kaç resim? (a) 10, (b) 20, (c) sınırsız. ÖNERİ a: 20'de en küçük resim telefonda yaklaşık üçte bir küçülüyor; 33 resim zaten birkaç gönderim ister.
3. Müşteri WhatsApp'ı nerede kullanıyor: programın açıldığı tarayıcıda mı, başka tarayıcıda mı, masaüstü uygulamasında mı? (a) web.whatsapp.com, (b) bugünkü wa.me. ÖNERİ a; uygulamaysa b yeniden bakılır.
4. Ana tabloyu dışa aktarma yetkisi kapatılmış personel kart bilgilerini görsele koyabilsin mi? (a) evet, (b) yalnız resimler. ÖNERİ a: gördüğü tek kart.
5. (Açık) S-254-MUSTERI-2B: yazı mı, resmin içi mi — kullanıcının gerçek denemesi.
**Ayrıca bildirilecek var olan hata:** yurt dışı numarada bugünkü WhatsApp düğmeleri yanlış Türk numarası açıyor (bölüm 1). MI-2'nin parçası değil; yanlış kişiye yazdırabildiği için 2.5.4'te ayrı küçük kalem önerilir.

## 6. YAPIM SIRASI ve SÜRE
1. Güvenlik satırı + başlık testi. 2. Dizgi bloğu + birim test (yerlesim-dene2.mjs karışımları). 3. Ortak seçim, kart tiki, düğmeler. 4. Pencere, hazırlık, kopyalama. 5. Kart alanları + hatırlama ucu. 6. 'Kime?' + `waNumber` eşlik testi. 7. İz, salt okunur, arşiv. 8. e2e senaryosu (hücre 1-22), ci.yml ve kapı listesi. 9. Kılavuz + PDF. 10. Windows'ta iki yeşil, ofis ağından gerçek yapıştırma.
1-4 tek başına çalışan ilk parçadır (kart bilgisiz 'WhatsApp İçin Kopyala').
Süre: kodu ana oturum yazarsa yazım ve değişen alanın yerel denemeleri 0,1-0,2 gün. Dayanak: yaklaşık 700 satır kod + test; buradaki tarayıcı denemelerinin her biri 2 dakika sınırının altında bitti. Tam `npm test`, CI, dar kontrol, Windows koşuları ve kullanıcı yanıtları bunun DIŞINDA; sürelerini ölçmedim, takvimi onlar belirler.

**DENENMEDİ:** gerçek WhatsApp (yapıştırma, yazının resim altına geçişi, adres davranışları, uzun `text` sınırı); Edge ve Windows; ofis ağından indirme süresi; zayıf bilgisayarda bellek ve süre; arşiv yılında kopyalama; salt okunur lisansta akış; serbest sayfada kart; telefonun tarayıcısından ana sayfa; pencerenin bütünü programda (yalnız parçaları: çerçeve, kopya, sekme, hazırlama, kart okuma).
**OKUNMADI:** `docs/GECMIS-KARARLAR.md` WhatsApp arşivleri, hof-free.js'in tamamı, 2.5.4 plan / iş listesi, windows.yml'nin adım içerikleri.
**SONRAKİ SÜRÜME:** ana bilgisayarda aynı WhatsApp sekmesini yeniden kullanmak (COOP).

## ÖNERİ (kapsam dışı)
- Bugünkü kart düğmesi belge adı ve nottaki numarayı da alıyor; yalnız telefon alanlarına bakabilir.
- `extractPhones` yerine her yerde `waNumber`.
