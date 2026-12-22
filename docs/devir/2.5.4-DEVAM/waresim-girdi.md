# İŞ EMRİ — `waresim` (2.5.4, MI-2): seçilen resimler ve işaretlenen kart bilgileri TEK görselde WhatsApp'a
Program tabanı: yayımlanan 2.5.3 (1b62dd023). Satır numaraları o sürümden okundu; kayarsa yanındaki ada göre bul. Kısaltma: D = `client/assets/hof-documents.js`, W = `client/assets/hof-workspace.js`, C = `client/assets/hof-core.js`.
Kullanıcının beğendiği dizgi ve çizim iki dosyada (salt okunur; yalnız aşağıda adı geçen satırlar alınır): `docs/devir/2.5.4-DEVAM/waresim-dizgi/yerlesim.mjs` ve aynı klasörde `deneme2-uret.mjs`. Görünen metinlerde kesme işareti düz (') yazılır.

## 1. KARARLAR
KULLANICI (sözleri aynen):
- "müşteri uğraşmadan seçtiği resimleri whatsapp a yüklemek istiyor. en fazla ctrl+v kadar işlem yapabilir. temel şartımız bu" → seç, düğmeye bas, en çok BİR Ctrl+V; hiçbir bilgisayarda kurulum yok; klasörle uğraşma yok. Sayfa birden çok ayrı resmi kopyalayamadığı için seçilenler TEK görselde birleşir.
- "sayfayı tam doldursun, görseller küçük kalmasın" ve "b hali gayet güzel." → ölçüt telefon ekranı; birden çok resimde her kenardan EN ÇOK %10 kırpılır, tek resim hiç kırpılmaz; 'Ekranı Doldur' tiki işaretli gelir, kaldırılınca kırpma olmaz; giden görsel göndermeden önce pencerede görünür.
- "whatsapp için kopya diye bir buton vardı öncekinde, yenisinde yokmu?" → iki düğme birlikte: 'WhatsApp İçin Kopyala' (numara yok, sohbeti kişi açar) ve 'WhatsApp'ta Aç' (numarayla sohbeti program açar).
- "İkisi de olsun" → 'Kime?' BOŞ gelir; karttaki numara tek tıkla seçilir ya da başka numara yazılır.
- "Bilgiler altta kalsın" → kart bilgileri İKİ düğmede de resmin içinde, görselin EN ALTINDA.
- "whatsapp butonunu bu ekrana mı ekleyeceksin?" → evet: 'Belgeler' (Yan Yana Gör) penceresinde 'İndir' ve 'Yazdır'ın yanına; kartın belge listesine de tik gelir.
- Gidecek bilgileri kullanıcı ilk seferde işaretler, program o kullanıcı ve o tablo için hatırlar; hiçbir alan (ev sahibinin adı, telefonu, sonradan eklenen sütun) kendiliğinden işaretli gelmez.
BAŞ MİMAR KARARI:
- Tikli resim yoksa karttaki WhatsApp düğmesi bugünkü gibi çalışır. Fiyat tablodaki biçimiyle yazılır. En çok 10 resim. Değişiklik Geçmişi'ne iz yazılmaz. Belgeyi görebilen herkes kullanır (yeni yetki yok).
- Her 'WhatsApp'ta Aç' YENİ sekme açar (adlı sekme yeniden kullanılırsa resim önceki kişinin sohbetine yapışabiliyor). Sohbet `https://web.whatsapp.com/send?phone=…` ile açılır.
- İşaretleri kaydeden uç salt okunur lisansta da çalışır (görünüm tercihi; 'Başlarken' listesini gizlemek gibi). Excel güncellemesinde adı değişen sütunun işareti düşer.
- YAPILMAZ: bilgileri mesaj yazısı olarak göndermek (adreste `text=`), bilgiyi resimlerin arasına koymak, iz ucu, resmi sunucuda birleştirmek, sekmeyi yeniden kullanmak, yurt dışı numara düzeltmesini bugünkü düğmelere uygulamak (ayrı paket).

## 2. BUGÜN NASIL
- Kart belge listesi `render()` D:83-121; satır `<li data-kind>` D:100; başlık D:118. 7 belgeye kadar hepsi, 8'den itibaren ilk 6 satır + "+N belge daha" (D:48, 91, 116). Satır ızgarası üç sütun: hof-ui.css:3794-3803.
- `load()` D:123-147: kart değişince `documents = []` (D:131-134). Başka kullanıcının eklediği / sildiği belge canlı gelir (D:664-667); aynı kullanıcının öbür penceresine olay gitmez → silinmiş belgenin dosya isteği 404 dönebilir.
- 'Belgeler' penceresi `gallery()` D:478-610: `picked` pencere açılınca yeniden doğar (D:482); araç çubuğu D:491-494; düşen belge D:513; kutu D:517 (`aria-label="Seç: <ad>"`, `data-pick`); `sync()` D:545-555; dinleyici D:556-570; İndir / Yazdır belge listesinin sırasıyla (D:584, 588); dışa açılanlar D:675.
- Belge nesnesi: `{ id, name, kind, mime, size, viewable }`. jpg / png / gif / webp: `kind "image"`, `viewable true`; tiff: `kind "image"`, `viewable FALSE` (tarayıcı açamaz); bozuk jpg `viewable true` gelir, çözülürken hata verir (server/lib/documents.mjs:23-43).
- Karttaki WhatsApp: düğme W:1242, eylem `whatsapp()` W:331-337, `openWhatsApp` W:32 (`noopener` ile açar; öyle açılan sekmede `window.open` hep `null` döner → bu satırı örnek ALMA).
- Kart alanlarını okuma örneği: `editCase()` client/assets/hof-table.js:250-258 (`.dynamic-detail-grid > div`; asıl ad `HOF.columnOf(.detail-label)`, görünen ad `HOF.columnLabel`, değer `.detail-value`; boş alan "—"). Serbest sayfada görünen ad asıl addır (hof-columns.js:52). Kart HAM değeri ("4750000"), tablo biçimli değeri ("4.750.000,00") gösterir.
- Tablonun biçimi derlenmiş pakettedir (client/assets/app-b419c601a3.js: `od`, `T0`, `sT`, `oT`, `uT`, `hofIdHeader`, `cT`, `hf`, `hfCell`): sütun türü = `cT(ad, o sekmedeki satırların dolu değerleri)`, yazı = `hfCell(değer, tür)`. Paketten işlev çıkarıp koşma örneği test/tablo-hucre-bicim.test.mjs:15-35.
- Karta eklenen telefonlar: `GET /api/workspace/cases/:key/activity` → `items`, `type: "phone"`, `phone`, `label` (server/routes/workspace.mjs:340).
- Sunucudaki numara kuralı `waNumber` server/lib/whatsapp/alici.mjs:6-22.
- Güvenlik satırı `HTML_CSP` server/lib/http.mjs:25-36; bütün .html'lere server/lib/static.mjs:75'te konur, sayfaya özel başlık örneği static.mjs:27-28, 76, 80. `frame-src` olmadığı için `blob:` çerçeve bugün ENGELLENİR. `connect-src 'self'` → `fetch("blob:…")` YASAK.
- Ofis ağı adresi (http) güvenli bağlam değildir: `navigator.clipboard` yoktur. Orada tek yol, basıştan ÖNCE hazır duran resim çerçevesinde `execCommand("copy")`; basıştan sonra kurulan çerçevede ara sıra düşer.
- Kullanıcı başına ayar örneği: server/lib/getting-started.mjs:13 + server/routes/getting-started.mjs; salt okunur istisna listesi server/lib/license.mjs:68-81. 'Tümünü Sıfırla' `KEEP_SETTINGS` önekli ayarları KORUR (server/app.mjs:1448-1453): `whatsapp`, `client.`, `office.` … ile başlayan anahtar silinmez.
- Pencere: `HOF.modal` C:1240 (`{title, eyebrow, body, size, onClose}` → `{dialog, close}`). `[data-nodirty]` içindeki alanlar "kaydedilmemiş" sorusu sordurmaz (C:387-388).

## 3. YAPILACAK (adlar SABİT; harfi harfine)
**3.1 Güvenlik satırı.** http.mjs'e `APP_CSP = HTML_CSP + "; frame-src 'self' blob:"`; static.mjs'te YALNIZ `client/index.html` için kullanılır (`/` ve `/index.html`). Admin, mobil ve 404 sayfaları değişmez. `'self'` şarttır: yazılmazsa PDF önizleme ve yazdırma çerçeveleri kapanır.
**3.2 Seçim (D).** `picked` modül değişkeni olur; pencere ile kart AYNI kümeyi gösterir.
 a) Kart satırının başına kutu: `<input type="checkbox" data-doc-pick="<id>" aria-label="Seç: <dosya adı>">`, her belge türünde (yüklenen satırda yok). `data-pick` adı kartta KULLANILMAZ.
 b) Kart değişince küme boşalır; sayfa yenilenince boş başlar; saklanmaz. Liste her yenilendiğinde listede olmayan kimlik düşer. Sonradan eklenen ya da "Geri Al" ile dönen belge tiksiz gelir. Pencere kapanınca seçim DURUR.
 c) Seçili resim = `kind === "image" && viewable` ve tikli. Sıra her yerde belge listesinin sırası (tıklama sırası değil).
 d) En az bir seçili resimde kart başlığında "N Resim Seçili" ve yanında 'Seçimi Temizle' düğmesi.
 e) `HOF.documents`'e `selectedImages()` (seçili resimler, sıralı) ve `selection()` (bütün seçili belgeler, sıralı) eklenir; seçim ya da belge listesi değişince `HOF.emit("documents-selection")`.
**3.3 Karttaki düğme (W).** Seçili resim yoksa yazısı "WhatsApp", işi bugünkü (yalnız PDF tikliyken de). Varsa yazısı "WhatsApp (N Resim)" ve basınca 3.5'teki pencere açılır. Bugünkü `whatsapp()` satırları aynen kalır, başına tek koşul eklenir.
**3.4 'Belgeler' penceresi (D).** Araç çubuğunda 'Yazdır'ın hemen sağına 'WhatsApp' düğmesi: sınıf `hof-button hof-button-small hof-button-ghost`, `data-bulk-whatsapp`, simge + `<span>WhatsApp</span>`; yazısı hep "WhatsApp". Yazı ailesi, punto, yükseklik, çerçeve ve zemin 'İndir' ile aynı (yeşil `hof-whatsapp` sınıfı VERİLMEZ). Seçili resim yoksa pasif; seçim var ama resim yoksa araç çubuğunda görünür yazı: "Seçilenlerde resim yok; PDF ve Excel WhatsApp görseline girmez." Basınca pencere açılır, 'Belgeler' penceresi altta kalır.
**3.5 Yeni pencere: `client/assets/hof-doc-share.js` (YENİ).** index.html'de `hof-documents.js`'ten hemen sonra `defer`; öbür `hof-*.js` gibi işlev içinde; dışarı `HOF.docShare = { open }`. Başlık 'WhatsApp İçin Hazırla'; bütün gövde `data-nodirty` (Esc sormadan kapatır). İçindekiler sırayla:
 1. Ön izleme: giden görselin KENDİSİ, tek `<img alt="WhatsApp'a gidecek görsel">`. Yanında `<label><input type="checkbox" checked> Ekranı Doldur</label>` + açıklama "(gerekirse her kenardan en çok %10 kırpar)". Her açılışta işaretli; tek resimde görünmez.
 2. `<fieldset><legend>Kart Bilgileri</legend>`: karttaki her alan için, kartın sırasıyla `<label><input type="checkbox"> <b>Görünen Ad</b> <span>değer</span></label>`. Boş alan listede "—" ile durur.
 3. 'WhatsApp İçin Kopyala' düğmesi; altında "Numara gerekmez. WhatsApp'ta sohbeti açıp Ctrl+V yapın."
 4. `<label>Kime? <input type="tel"></label>` (boş, `placeholder="05xx xxx xx xx"`, `autocomplete="off"`); varsa `<fieldset><legend>Karttaki Numaralar</legend>` içinde numara düğmeleri; 'WhatsApp'ta Aç' düğmesi; altında "Sohbet bu tarayıcıda açılır. WhatsApp'ınız başka yerdeyse WhatsApp İçin Kopyala'yı kullanın."
 5. Durum yazısı `role="status"`; görsele girmeyen dosyaların yazıları ayrı satırlarda.
**3.6 Görseli hazırlama.**
 a) Pencere açılınca başlar, her değişiklikte (tik, 'Ekranı Doldur', seçim, belge listesi) yeniden. Değişiklik ANINDA (aynı olay içinde, beklemeden) iki düğme pasifleşir; hazır olunca açılır; önceki durum yazısı silinir. Sıra numarası tutulur: geç biten eski hazırlık atılır. Hazırlanırken "Görsel hazırlanıyor… 3 / 10".
 b) Dosya `fetch(HOF.apiUrl("/api/workspace/documents/<id>/file"))` → blob → `createImageBitmap` (EXIF yönünü tarayıcı uygular). Resimler TEK TEK çözülür, uzun kenarı 2.500 pikselden (tek resimde 3.200) büyükse küçültülür, büyüğü hemen `close()` edilir; küçükler pencere kapanana kadar tutulur, tik değişince yeniden indirilmez.
 c) Dizgi: `yerlesim.mjs`'teki `yerlestir` (satır 5-38) ve `kaynak` (satır 40) AYNEN, `export` sözcükleri olmadan, `/* MI2-YERLESIM-BASLA */` ile `/* MI2-YERLESIM-BITIS */` satırları arasında. Tek fark: `pay` seçeneği ve `if (pay) …` satırı alınmaz; `bilgiYeri` ve `GOR` ALINMAZ. Blok DOM'a ve HOF'a dokunmaz, dışarıdan bir şey istemez. Çıktısı onaylı dosyayla her girdide birebir aynıdır.
 d) Çizim `deneme2-uret.mjs`'teki `sar` (satır 51), `bilgi` (53-55) ve `gorsel` (62-66) gibi (ölçü, punto, renk aynen; 'yazı' seçeneğiyle ilgili hiçbir şey alınmaz). Dizgiye verilenler: bilgi yoksa `ekran = 1.9`; varsa `pay = bilgi yüksekliği / genişlik` (1.000 genişlikte ölçülür), `ekran = Math.max(0.9, 2.05 - pay)`; `kirp = 0.2` yalnız birden çok resimde ve 'Ekranı Doldur' işaretliyken, yoksa 0; `uzun = 3200`; toplam boy 3.600'ü geçerse aynı oranla küçültülüp yeniden dizilir. Dizgiye resmin KÜÇÜLTÜLMEDEN önceki (yönü düzeltilmiş) eni ve boyu verilir. Zemin beyaz; bilgi bölümü en altta. `sar`'a tek ek (BAŞ MİMAR KARARI): satıra tek başına sığmayan boşluksuz uzun değer (ör. bağlantı) harften bölünür, sağdan taşmaz.
 e) `document.createElement("canvas")` + `toBlob("image/png")`; bir hazırlıkta tek görsel üretilir. İlk çizimden önce `document.fonts.load` ile "DM Sans" 400 ve 600 beklenir (gelmezse sistem yazısıyla sürer).
 f) Görselin blob adresi hem ön izlemeye hem HAZIR çerçeveye verilir (`<iframe>`, 1×1, `opacity:0`, `tabindex="-1"`, `aria-hidden="true"`); çerçevenin `load`'u gelmeden düğmeler açılmaz.
 g) Görsele girmeyenler, adıyla: resim değilse "“sozlesme.pdf” resim değil, görsele girmedi."; `kind` image ama `viewable` değilse "“plan.tiff” tarayıcıda açılmıyor, görsele girmedi."; çözülemezse "“bozuk.jpg” açılamadı (dosya bozuk olabilir), görsele girmedi."; dosya isteği 404 / 410 ya da belge listeden düşmüşse "“salon.jpg” silinmiş, görsele girmedi."
 h) Pencere açıkken `documents-selection` dinlenir: silinen seçili resim görselden düşer, düğmeler hemen pasifleşir, görsel kalanlarla yeniden hazırlanır. Hiç resim kalmazsa düğmeler pasif kalır.
 i) 10'dan çok seçili resimde hazırlık başlamaz, düğmeler pasif: "En çok 10 resim gönderilebilir (şu an 11 seçili)." Tam 10 çalışır.
 j) Bilgi bölümünün yüksekliği genişliğin 1,15 katını geçerse uyarı (engel değil): "Bilgiler uzun, resimler telefonda küçülür. Uzun alanların işaretini kaldırın."
 k) Kapanınca çerçeve, blob adresleri ve resimler bırakılır, dinleyiciler kaldırılır.
**3.7 Kopyalama.** `window.isSecureContext && navigator.clipboard?.write` varsa `write([new ClipboardItem({"image/png": blob})])`; yoksa hazır çerçevede `contentWindow.focus()` + `contentDocument.execCommand("copy")` + `window.focus()`. `false` ya da hata: "Kopyalanamadı, yeniden basın." ve sohbet AÇILMAZ (panoda eski resim durur, yanlış kişiye gidebilir). Kopyadan sonra odak basılan düğmeye döner. Başarı yazısı: "Kopyalandı. WhatsApp'ta sohbeti açıp Ctrl+V yapın."
**3.8 'WhatsApp'ta Aç'.** Sıra: numarayı oku (geçersizse nedeni yaz, kutuya odaklan, ne kopyala ne sekme aç) → kopyala → `const w = window.open("https://web.whatsapp.com/send?phone=" + no, "_blank")`; `noopener` VERİLMEZ, `w` varsa hemen `w.opener = null`. Adreste `phone`'dan başka bir şey yoktur. `w` yoksa: "Tarayıcı yeni sekmeyi engelledi. Resim kopyalandı; WhatsApp'ta sohbeti açıp Ctrl+V yapın." Başarı: "Resim kopyalandı, sohbet açılıyor. Açılınca Ctrl+V yapın."
**3.9 Kart bilgileri ve hatırlama.**
 a) Yazı = tablodaki biçim: `cT` / `hfCell` ve yardımcıları `/* MI2-DEGER-BASLA */ … /* MI2-DEGER-BITIS */` arasına kopyalanır; tür, `HOF.data.rows`'ta aynı `__sheet`'teki satırların o sütundaki dolu değerlerinden bulunur. Örnek: FİYAT 4750000 → "4.750.000,00"; DEPOZİTO 25000 → "25000" (tabloda da öyle). Derlenmiş pakete DOKUNULMAZ.
 b) Değer kartta görünendir (düzeltilmiş hücre yeni değeriyle, yeniden adlandırılan sütun yeni adıyla, silinen sütun yok). Boş ("—") alan işaretli olsa da görsele yazılmaz. Kartın başlığı görsele kendiliğinden girmez.
 c) Sunucu (server/routes/documents.mjs), ikisi de `requireUser`:
   `GET /api/workspace/document-share/fields?tab=<sekme>` → `{ tab, fields: [asıl ad…] }` (kayıt yoksa `[]`);
   `PUT /api/workspace/document-share/fields` gövde `{ tab, fields }` → aynı yanıt. `tab` boş, `fields` dizi değil, öğesi metin değil, 300'den çok öğe ya da 300 harften uzun ad → 400. Yinelenen ad bir kez, verilen sırayla saklanır.
   Ayar anahtarı `kart-paylasim.<kullanıcı kimliği>.<sekme>`, değer JSON dizi (şirket ayrımı kendiliğinden: her şirketin kendi veri dosyası). Göç yok, iz yok, canlı olay yok.
 d) `tab` = kartın sekmesinin ASIL adı: `HOF.data.rows`'taki satırın `__hofSheet`'i, yoksa `__sheet`'i (`HOF.tabOfKey` GÖRÜNEN adı verir; onunla saklanırsa sekmenin adı kalemle değişince aynı tablonun işaretleri kaybolur). Her işaret değişiminde kaydedilir; İŞARETLİ asıl adlar yazılır. Okunurken yalnız listede adı olan ve kartta bulunan alan işaretlenir.
 e) Kaydetme hatası (arşiv yılı 403, bağlantı) sessizdir: kopyalama sürer, hata bildirimi çıkmaz. Okuma hatasında hiçbir alan işaretli gelmez.
 f) license.mjs `READ_ONLY_ALLOWED`'a tam yol: `/^\/api\/workspace\/document-share\/fields$/`.
**3.10 Numaralar** (`/* MI2-NUMARA-BASLA */ … /* MI2-NUMARA-BITIS */`, saf). `extractPhones` bu pakette değişmez ve burada kullanılmaz (yurt dışı düzeltmesi `tablo` paketinde, aynı dosyada; o paket önce birleşmişse gövdesi farklı görünür, dokunma).
 a) Taranan yer: kartın BÜTÜN alanları (sırayla) + karta eklenen telefonlar. Belge adı, not, görev ve başlık TARANMAZ.
 b) Kural: önce + ya da 00 ile başlayan, hemen ardından 1-9 gelen ve 90 olmayan numara ayrılır (ülke koduyla toplam 8-15 hane, olduğu gibi; `tablo` paketindeki kuralla AYNI). Hemen önünde rakam ya da rakam + virgül / nokta / iki nokta olan `00` ülke kodu DEĞİLDİR (`09:00`, `1.250,00`). İSTİSNA (aynı kural `tablo`'da): `+` / `00`'dan sonra TAM on hane varsa, 5 ile başlıyorsa ve ilk rakam öbeği iki hane DEĞİLSE (`+500 111 22 33`, `+5001112233`, `00500 111 22 33`) bu, 90'ı unutulmuş Türk cebidir: bugünkü sonuç kalır (905001112233). İlk öbeği iki haneyse (`+53 5001 1122`, Küba) ülke kodudur (5350011122). Sonra kalan yazıda Türk cebi aranır; bulunan numaranın önünde ya da arkasında bitişik rakam olamaz. Başka hiçbir rakam dizisi düğme olmaz.
| Yazı | Numara |
|---|---|
| `0500 111 22 33 - 0500 444 55 66` (arada iki boşluk ya da alt satır da) | 905001112233, 905004445566 |
| `1. 0500 111 22 33` · `+90 0500 111 22 33` · `0500 111 22 33 dahili 5` | 905001112233 |
| `Örnek Kişi (eşi 0500 777 88 99)` | 905007778899 |
| `+49 1512 3456789` · `0049 1512 3456789` | 4915123456789 |
| `+1 (505) 123-4567` | 15051234567 |
| `+47 912 34 567` (on hane) | 4791234567 |
| `+500 111 22 33` · `+5001112233` · `00500 111 22 33` (90'ı unutulmuş) | 905001112233 |
| `+53 5001 1122` | 5350011122 |
| `+0500 111 22 33` · `Randevu 09:00 0500 111 22 33` · `1.250,00 0500 111 22 33` | 905001112233 |
| `+49 1512 3456789 - 0500 111 22 33` | 4915123456789, 905001112233 |
| `10500111223` · `15001112233` · `0500 111 22 333` · `0212 555 44 33` | yok |
 c) Düğme yazısı "0500 111 22 33 · TELEFON" (alanın görünen adı; eklenen telefonda etiketi), yabancıda "+4915123456789 · TELEFON". Aynı numara bir kez. Tık yalnız 'Kime?' kutusunu doldurur, sekme açmaz.
 d) Elle yazılan: boş → "Kime? kutusuna cep telefonu yazın."; + / 00'lı yabancı 8-15 hane → geçer; Türk cebi (90'ı unutulmuş `+500 …` dahil) → 905…; sabit hat → "Sabit hat; WhatsApp cep numarası ister."; +'sız yabancı görünen (0, 5, 90 ile başlamayan) → "Yurt dışı numarasının başına + ve ülke kodunu yazın."; gerisi → "Numara eksik ya da fazla haneli."
**3.11 Görünüm.** Kurallar hof-ui.css sonuna, `hof-doc-share` / `hof-doc-pick` adlarıyla; kart satırının ızgarasına tik sütunu; pencere 1366×900'de kaydırmadan iki düğmeyi gösterir, dar ekranda tek sütun.

## 4. DOKUNULMAZ
Tiksiz kart düğmesi (wa.me, yeni sekme); tablodaki / karttaki telefon hücresine tıklama; Telefon penceresi; `extractPhones`, `openWhatsApp`, `waNumber`; İndir / Yazdır / .zip ve sırası; belge yükleme, silme, Geri Al; `editCase`; derlenmiş paket (app-*.js); `HTML_CSP`; belge dosyasının başlıkları (documents.mjs:119-135); admin ve mobil sayfalar; WhatsApp Business gönderimi; `KEEP_SETTINGS`.

## 5. KABUL HÜCRELERİ
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| 1 | Kartta 4, 1, 2 sırasıyla tikle → WhatsApp → Kopyala → Ctrl+V (panoda önce BAŞKA görsel) | tek PNG; resimler 1, 2, 4 | tıklama sırası; hiç kopyalamayan |
| 2 | Aynısı 127.0.0.1'de ve http ofis ağı adresinde | ikisinde de onaylı dizginin ölçüsü | yalnız `navigator.clipboard` |
| 3 | 2 yatay: 'Ekranı Doldur' açık / kapalı; tek resim | iki yandan %10 / 0; tek resimde 0 ve tik yok | %20'yi tek kenardan kesen |
| 4 | 'WhatsApp'ta Aç' iki ayrı numarayla | iki ayrı sekme, ilk sohbet yerinde, adreste yalnız phone | adlı sekme; `text=` |
| 5 | Kopya zorla düşer | hata yazısı, sekme 0, pano eski | dönüşe bakmayan |
| 6 | Hazırlanırken / hazırken tik değiştir | düğmeler aynı anda pasif; yapışan son hâl | eski görseli kopyalayan |
| 7 | Pencerede 1 + 3 tikle, kapat; kart B'ye geç, A'ya dön | kartta 1 + 3 tikli; dönünce 0 | iki ayrı küme; boşaltmayan |
| 8 | Yalnız PDF tikli | pencere düğmesi pasif + neden; kart düğmesi wa.me | `picked.size` sayan |
| 9 | Resim + PDF + TIFF + bozuk jpg | görselde yalnız resim, üç ayrı neden | `kind === "image"`; bozukta duran |
| 10 | EXIF yön 6 fotoğraf | dik, ham sol kenar üstte | ham piksel çizen |
| 11 | 11 resim / 10 resim | pasif + sayı / çalışır | `>= 10` |
| 12 | Pencere açıkken başkası seçili resmi siler | adı yazılır, görselde yok | bellekteki resmi çizen |
| 13 | İlk açılış | işaretli alan 0; görselde yazı yok | adı kendiliğinden ekleyen |
| 14 | ODA, FİYAT, DEPOZİTO işaretle | "3+1", "4.750.000,00", "25000"; en altta, kart sırasıyla | ham fiyat; her sayıyı biçimleyen |
| 15 | Başka kart, başka tarayıcı / kullanıcı / tablo | aynı üç işaret / 0 / 0 | localStorage; kullanıcısız anahtar |
| 16 | Hücre düzelt, FİYAT → "Satış Fiyatı", KAT ekle, EMLAK TİPİ sil, sekmenin adını değiştir | 4+1; yeni ad, işaret durur; KAT işaretsiz; silinen yok; üç işaret durur | sütunu ya da sekmeyi görünen adla saklayan |
| 17 | Tümünü Sıfırla + aynı adlı tablo | işaret 0 | `whatsapp.` önekli anahtar |
| 18 | Excel'de FİYAT → FİYATI, birleştir | FİYATI işaretsiz, öbürü durur | sıraya göre saklayan |
| 19 | 3.10'daki yazılar | tablodaki gibi; belge adı ve nottaki numara yok | bütün kart yazısını tarayan |
| 20 | Salt okunur lisans | işaret kaydı 200, not ekleme 403 | geniş istisna |
| 21 | Güvenlik satırı; PDF önizleme | yalnız ana sayfada; önizleme açılır | `'self'`siz izin |
| 22 | 'WhatsApp' ile 'İndir'in hesaplanmış stili | aynı | yeşil sınıf |

## 6. TESTLER
- YENİ `test/wa-resim-254.test.mjs`: güvenlik satırı (ana sayfada var; admin, mobil, 404'te yok), uçlar (15, 17, 20 ve 400'ler), dizgi bloğu (`yerlesim.mjs`'in `yerlestir` + `kaynak`'ı `test/fixtures/wa-resim-dizgi-254.mjs` olarak depoya girer; 4.000 karışımda fark 0), değer bloğu ↔ derlenmiş paket eşliği (aynı başlık ve değerlerle), numara tablosu.
- YENİ `test/e2e/senaryo-wa-resim-254.mjs`: hücre 1-16, 18, 19, 21, 22. Sahte sohbet (`web.whatsapp.com` yönlendirilir): yalnız `phone` kabul eder, adresten resim almaz, kendiliğinden göndermez. Ofis ağı adresi düz TCP aktarıcıyla (deneme sunucusu yalnız 127.0.0.1 dinler). Başsız tarayıcıda 127.0.0.1 için `clipboard-read` / `clipboard-write` izni verilir. CI'ye bağlama (`package.json` betiği, `ci.yml` adımı ve kapının `--beklenen` listesi, `release.yml`) ANA OTURUMUNDUR: sen yazmazsın; raporun 'CI LİSTESİNE EKLENECEK' satırına senaryonun dosya adını ve süresini yaz.
- Beklentisi DEĞİŞEN var olan test: yok (güvenlik satırını okuyan static, mobil-247, senaryo-whatsapp-ayar-248 `frame-src`'ye bakmıyor). Kırılırsa beklentiyi değiştirme, nedenini yaz.
- Koşulacak: static, documents, license, baslarken-244, mobil-247, whatsapp-213, tablo-hucre-bicim, form-izolasyon, yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi, kanit-araci; `npm run check`; e2e `run.mjs` (belge adımları), senaryo-211 (yazım gezintisi), yeni senaryo.

## 7. KOMŞULAR
Aramalar (test, server, client, docs/kilavuz): `hof-documents|data-doc-|hof-gallery|data-pick`; `frame-src|HTML_CSP|content-security`; `READ_ONLY_ALLOWED|allowedWhenReadOnly`; `extractPhones`; `wa\.me`.
- Belge listesi / pencere: test/e2e/run.mjs:1553-1582, docs/kilavuz/ekran-cek.mjs:107-111. `data-pick` başka ekranlarda da geçer (hof-bank, hof-plans, hof-insight, hof-companies) → kart kutusunun adı ayrı.
- `frame-src` bütün uygulama çerçevelerini kapsar: belge önizleme / yazdırma (D:341, 373, 474), fatura (hof-invoices.js:3711), taksit (hof-plans.js:340), rapor (hof-reports.js:157) → biri elle açılıp bakılır.
- `extractPhones` kullanan cari, fatura, taksit düğmelerine dokunulmaz. Para, defter, kâhin yolu yok.

## 8. KILAVUZA GİRECEK CÜMLELER (ajan YAZMAZ)
"16. Belgeler ve Mesajlar"a: "**Resimleri WhatsApp'tan gönderme:** kartta ya da **Yan Yana Gör**'de resimleri işaretleyin, **WhatsApp**'a basın. Gitmesini istediğiniz kart bilgilerini işaretleyin; program sonraki sefere hatırlar. **WhatsApp İçin Kopyala** deyip istediğiniz sohbette **Ctrl+V** yapın ya da **Kime?**'yi doldurup **WhatsApp'ta Aç** deyin, açılan sohbette **Ctrl+V** yapın. En çok 10 resim tek görselde gider." Kart düğmeleri maddesine: "Resim işaretliyse **WhatsApp** o resimleri hazırlar."
Görüntüsü değişen ekranlar: k07-belge-karti (kesin); belge listesi görünüyorsa k04-ana-ekran ve k05-detay-acilir-liste.

## 9. BİLİNEN SINIRLAR
Sohbette resme dokunmadan bilgilerin yalnız ilk satırları görünür, dokununca tamamı. Program Edge'de, WhatsApp Chrome'daysa 'WhatsApp'ta Aç' Edge'de açılır ve kare kod isteyebilir; Kopyala her durumda çalışır. Excel güncellemesinde adı değişen sütun yeniden işaretlenir. Hareketli GIF'in tek karesi gider; TIFF girmez. Arşiv yılında işaretler hatırlanmaz, kopyalama çalışır. Pencere açıkken kart değeri değişirse görsel açılıştaki değerle kalır.

## 10. DOSYA ALANI
YENİ: `client/assets/hof-doc-share.js`, `test/wa-resim-254.test.mjs`, `test/fixtures/wa-resim-dizgi-254.mjs`, `test/e2e/senaryo-wa-resim-254.mjs`.
DEĞİŞEN: `client/assets/hof-documents.js` (`picked`, `render`, `load`, `gallery` / `sync`, `HOF.documents`) · `client/assets/hof-workspace.js` (yalnız `whatsapp()` ve düğme yazısı) · `client/assets/hof-ui.css` (`.hof-doc-list li` ızgarası + dosya sonu) · `client/index.html` (bir betik satırı) · `server/lib/http.mjs` (`APP_CSP`) · `server/lib/static.mjs` (`appPage`) · `server/routes/documents.mjs` (iki uç) · `server/lib/license.mjs` (`READ_ONLY_ALLOWED`). CI dosyaları ve kılavuz senin alanın DEĞİL (bölüm 6, 8).
