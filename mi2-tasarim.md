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
