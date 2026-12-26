# F — kişisel ve ofis ayarları, telefon görünümü, erişilebilirlik, eski önbellek

Taban: 2.5.5 (829b13f76), `/root/destek-ortam/ana-yk/tasarim-255`; yollar `client/assets/` ve `server/lib/` altında. Uydurma veri, sahte saat 28.12.2026. Betik ve ham çıktı: `/root/destek-ortam/ana-ekran/f/` (`e1`–`e7.mjs`, `e1.json`, `e2.json`, `e4`–`e7.out`).

## 0. Sonuç (mimar kararını etkileyenler)
1. KARIŞIK SAYFA AÇILABİLİYOR (denendi, üretildi). Güncellemeden sonra tarayıcının GERİ düğmesiyle ana ekrana dönülünce yeni `index.html` + yeni `hof-ana-ekran.css|js` geliyor, ama `hof-ui.css`, `hof-core.js`, `hof-search.js` önbellekten ESKİ geliyor; "Yenileyin" şeridi de çıkmıyor (sürüm sunucudan yeni okunuyor). Güncelleme Yönetim sayfasından kurulduğu için olağan bir yol. ÇÖZÜM DENENDİ, TUTTU: `index.html`'deki css / js adresleri `?v=<sürüm>` taşır (§5).
2. DÜĞÜM TAŞIMAK TEK BAŞINA YETMEZ (denendi). Şirket seçici, Anlık Durum, Sayfalar, Tahsilat Takvimi, özet kartları ve Ayarlar her ekran değişiminde kendi kodunca eski yerine geri konuyor: dışarıdan taşınınca 4 saniyede 190–250 kez gidip geliyor (sürekli işlemci yükü, düşen odak). Yerleri kendi yerleştirme kodunda değişmeli (§1b altı). Yalnız Hızlı Arama bir kez taşınıp kalıyor.
3. KOLON GENİŞLİĞİ başlıkta yazan metinle saklanıyor: yeni düzen `th` içine tek sözcük eklerse kişinin genişliği kaybolur (228 → 111 px, denendi). Öbür bütün ayarların anahtarı ve biçimi korunursa okunur; değişmesi gereken anahtar yok.
4. ÇİZİM 1280 PİKSELDE BİTİYOR, KULLANICI BİTMİYOR: 1366 ekran + Windows %125 = 1093, %150 = 911 px; tablet 768 px. Bugün bu boylarda sayfa yana taşmadan tek sütunla çalışıyor; yeni düzene aynı kural yazılmalı (§2d). Gerçek telefon ana ekranı görmez (`/mobil/`'e yönlenir); mobil özete dokunmak gerekmiyor.
5. BAŞLARKEN'i sağ sekmeye almak yetki / gizleme kuralına dokunur: liste bugün yalnız açılış ekranı (`#hof-start`) varken çizilir ve yenilenir (hof-getting-started.js:153-156, 236-237). Sekme eklenirken `onScreen` de genişletilmezse adım tamamlanınca liste eski kalır. "Zaten kurulu" (`established`) ve gizleyen ofiste çıkmamalı (`state.show`).
6. ≤ 720 pikselde bugün zil hiç yok ve Ctrl+K ekran dışındaki kutuya odaklanıyor; arama ile zil üst satırda görünür kalırsa ikisi de düzelir.
7. Menünün yanına açılacak Yönetici menüsü `.sidebar` içinde kırpılır (`overflow`, hof-ui.css:5149); `body`'ye eklenmeli.

## 1. Kalıcı ayarlar
### 1a. Tarayıcıda (bu bilgisayar)
| Anahtar | Yazan / okuyan | Biçim | Yeni düzende şart | Bozulma yolu |
| --- | --- | --- | --- | --- |
| `hof.colw` (kolon genişliği) | hof-grid.js:18, 23, 31, 48-55 | `{"sekme:<sayfa anahtarı>\|<sekme>": {"<başlıkta YAZAN metin>": piksel}}`; eski kayıt: başlık listesiyle | `th` içindeki metin yalnız kolon adı kalır; `.dynamic-table`, `.dynamic-table-wrap`, `thead` tek satır | `th` içine yazı eklemek. DENENDİ: "Müşteri" başlığına bir sözcük eklendi, 228 px → 111 px (e2). Simge gerekiyorsa SVG ya da CSS `::after` |
| `hof.density` (Sık Görünüm) | hof-chips.js:152-163, 192 | `dense` / `comfortable`; `body.hof-dense` | Sınıf `body`'de kalır; yeni tablo stili `hof-dense`'i de tanır | Yeni CSS satır yüksekliğini sabitlerse düğme çalışır ama görünüm değişmez |
| `hof.pulse.collapsed.<kullanıcı>` (Kutuları Küçült) | hof-overview.js:57-67 | `1` / `0` | Aynı anahtar; `data-pulse="toggle"` düğmesi taşınır | Yeni üç kutu kartın dışında çizilirse küçültmeye uymaz |
| `hof-tab` (son sekme; sessionStorage, pencere başına) | app-b419c601a3.js:223 | sekme adı | Sekme değiştirme React'in kendi düğmesiyle (HOF.selectTab) yapılır | Yeni seçici sekmeyi yalnız CSS ile değiştirirse F5'te eski sekme. Olmayan ad ilk sekmeye düşer (denendi) |
| `hof-pages-seen:<kullanıcı>` (Sayfalar şeridine yer tutucu) | hof-sessions.js:208-219 | `1` | Sayfalar tablonun başına taşınınca yer tutucu da (`is-pending`) aynı yere | Taşınmazsa açılışta eski yerinde ~56 px boşluk görünüp kaybolur |
| `hof-free-wide` (boş sayfada kart gizli / geniş) | hof-free.js:96, 1473; hof-ui.css:4293-4300 | `1` / `0` | Izgara `.workspace-grid` kuralına bağlı (`!important`) | Yeni ızgara bu iki kuralı ezerse Geniş düğmesi etkisiz |
| `hof.documents.columns` (Yan Yana Gör 1–4) | hof-documents.js:505-508, 625 | sayı | Pencere içinde; dokunulmaz | — |
| `hof-notices:<k>`, `hof-notices-off:<k>` (gösterilen / susturulan sağ alt bildirim) | hof-alerts.js:46-57, 76 | `{"shown":{…}}` | Dokunulmaz | Anahtar değişirse eski bildirimlerin hepsi yeniden çıkar |
| `hof-chat-sessiz` | hof-chat.js:11, 33, 440 | `1` / `0` | Dokunulmaz | — |
| `hof.stock.alerted`, `hof.recovery.nudge.<k>`, `hof-contact-asked`; `hof-license-snooze` (session) | hof-stock.js:572; hof-workspace.js:1481-1490; hof-license.js:11, 28, 55, 83, 107 | gün / zaman | Dokunulmaz; lisans şeridi aynı kodla | Şeridi yeniden yazmak "gizle"yi unutturur |
| `hof.accounts.sort`, `hof.plans.sort`, `hof.rc.gl.v1`, `hof.rc.group.v1`, `hof.rc.range.v1`, `hof.rc.booktype.v1`, `hof.rep.mizan.range.v1`, `hof.whatsapp.*` | hof-accounts.js:130, 2503; hof-plans.js:61, 1506; hof-report-center.js:123, 164, 273, 684; hof-overview.js:375; hof-whatsapp.js:51-55 | modül içi | Ana ekranda değil; yeni kutular bu modülleri `HOF.*.open` ile açar, kendi dönemiyle değil | Yeni kutu dönem / sıra yazarsa kişinin seçimi ezilir |
| `hukuk-ofisi-sheet-url`, `-sync-minutes`, `-ai-mapping`, `-active-source-label` | hof-boot.js:20-25, 51-59, 253-268 | sunucudaki ayarın kopyası; YAZILINCA SUNUCUYA GİDER | Yeni kod bu anahtarlara yazmaz | Yazılırsa bütün ofisin ayarı değişir (köprü `Storage.prototype.setItem`'ı sarar) |
| `hukuk-ofisi-notlar`, `hof-notes-imported:<ofis>` | hof-boot.js:26, 102-125 | not kopyası | Dokunulmaz | `localStorage.clear()` hiç kullanılmaz |
| Bir kerelik (session): `hof-flash`, `hof-analyze`, `hof-reveal`, `hof-plan-transfer-ask`, `hof-devir-is`, `hof-devir-arsiv-ac`; local `hof-devir-001-yenile` | hof-boot.js:462; hof-insight.js:1475; hof-sessions.js:17, 444; hof-plan-transfer.js:410; hof-devir.js:409-439 | iş aktarımı | `hof-reveal` kaydı tabloda seçer: tablo çizilmiş olmalı | Yeni düzen ilk açılışta tabloyu gizli başlatırsa (Bugün sekmesi önde) Kayda Git boşa düşer |

İki sürüm aynı anahtarları yazar (yeni ekran + açık kalmış eski sekme; geri dönülen sürüm): BİÇİM DEĞİŞMEZ. Yeni bir tercih (sağdaki seçili sekme) yeni anahtarla yazılır.

### 1b. Sunucuda (settings tablosu)
| Ayar | Kapsam | Kod | Şart / bozulma yolu |
| --- | --- | --- | --- |
| `ui.labels` (sayfa başına `@…` ekli) — 6 veri başlığı + alt başlık + 15 menü adı | ofis; veri başlıkları sayfa başına | profile.mjs:23-49, 69, 97-116; istemci hof-insight.js:139-148, hof-workspace.js:1021, 1064-1092 | Yuva SEÇİCİLERİ sabit: `.sidebar .brand-subtitle`, `.topbar .page-title`, `.welcome-row .section-title / .section-description`, `.category-bar .category-heading > span`, `.cases-panel .panel-title / .panel-meta`. Yuva yalnız DOM'da varsa yazılır: düğüm silinir ya da kabı değişirse ad sessizce varsayılana döner. Kalem öğenin SON çocuğu olmak ister (hof-insight.js:325-327) |
| `ui.columns` (kolonun görünen adı), `ui.columns.fixed` | ofis, sayfa başına | profile.mjs:52, 121-123, 309; hof-columns.js:58-80 | `.dynamic-table thead th` ve `.dynamic-detail-grid .detail-label` |
| `dataset.columns.layout` (sıra, gizli, eklenen kolon, Kayıt Adı) | ofis, sayfa + sekme | dataset.mjs:83, 250-252, 598-631 | Sunucuda uygulanır; istemci kolonu kendisi süzmemeli |
| `dataset.sessions`, `dataset.defaultSession`, `dataset.sessionName`, `dataset.session.user.<k>` (sayfa adları, SON SAYFA) | ofis + kişi | dataset.mjs:108, 1420-1423, 1905-1921 | Sayfa seçici `/sessions/select`'i bugünkü düğmeyle çağırır |
| `company.user.<k>` (son şirket) | kişi | companies.mjs:417, 446 | `#hof-company` taşınır; bkz. 1c |
| `client.gettingStarted.hidden.<k>`, `.baseline` | kişi; şirket | getting-started.mjs:12-13, 51-54, 93 | Bkz. sonuç 5 |
| `alerts.dismissed.<k>` (zilde kaldırılan) | kişi | routes/dues.mjs:206-232 | "Bugün" sekmesi kaldırılanı da gösterecekse bu bilerek seçilir |
| `insight.sector`, `.intro`, `.dismissed`, `.roles`, `.quality.ignored`, `sectors.custom`, `bank.setup.dismissed.<k>`, `client.syncMinutes`, `client.aiMapping` | ofis / kişi | profile.mjs:52; custom-sectors.mjs:10; bank/accounts.mjs:285; client-state.mjs:7-12 | Dokunulmaz |

### 1c. Taşınınca kendi koduyla geri dönen düğümler (denendi, e6: `HOF.onDom` ile dışarıdan taşındı, 4 sn sayıldı)
| Düğüm | Geri koyan kod | Kez |
| --- | --- | --- |
| `#hof-company` | hof-companies.js:157-163 (`nav`'dan önce) | 221 |
| `#hof-pulse` | hof-overview.js:188, 225 (`.welcome-row` içi) | 190 |
| `#hof-pages` | hof-sessions.js:250-254 | 222 |
| `.hof-payment-promises` | hof-promises.js:296, 355-364 | 237 |
| `#hof-summary` | hof-insight.js:606, 641 | 247 |
| `.hof-side-settings` | hof-sources.js:743-753 | 250 |
| `#hof-search` | yok (bir kez kurulur, hof-palette.js:197-203) | 1 |

Tablo başı düğmeleri (hof-insight.js:602, hof-export.js:169-182), belgeler (hof-documents.js:108), kart düğmeleri (hof-workspace.js:1369), taksit planı (:206) ve denetim kutusu (hof-checks.js:39) da komşusuna göre yerini her değişimde denetler; bunlar koddan okundu, taşınarak denenmedi.

## 2. Dar ekran
### 2a. Bugünkü kurallar (ana ekranı etkileyen)
| Sınır | Nerede | Ne yapar |
| --- | --- | --- |
| ≤ 1640 | hof-ui.css:8189 | Anlık Durum tam satır |
| ≤ 1499 ya da yükseklik ≤ 860 | hof-ui.css:5087 | Sağ alt bildirim küçülür |
| 1100–1499 / ≥ 1100 | hof-ui.css:10065; hukuk-ofisi-enhancements.css:132 | Kart en az 400 / 500 px |
| ≤ 1100 (JS) | hof-table.js:503 | Satıra basınca ekran karta kayar |
| ≤ 1099 | hof-ui.css:10058 | Tek sütun: kart tablonun ALTINDA |
| ≤ 900 | hof-ui.css:8196 | Kutular 2'li; küçültülmüş özet satırı gizli |
| ≤ 760 | hukuk-ofisi-enhancements.css:61-79, 129 | Üst satır 70 px, araçlar alt alta |
| ≤ 720 | app-8cf49bb5a6.css (tek satır) | Menü çekmece olur, ☰ çıkar, `.top-actions > .icon-button` GİZLENİR (zil) |
| ≤ 640 / 560 / 480 | hof-ui.css:10139, 9810, 3093 / 5096 / 2200 | Dışa Aktar simge; bildirim tam en; özet küçülür |
| `hover: none` | hof-ui.css:2267, 4075 | Dokunmatikte kalemler sürekli soluk görünür |

960 px sınırı yok (görev metnindeki "960" kodda bulunmadı).

### 2b. Ölçülen (yönetici, 44 satırlı tablo; e1.json)
| Boy | Sayfa yana taşma | Sayfa boyu | Tablo başı | Kart başı | Not |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | yok | 3.500 px | 967. px | 2.124. px | Zil hiç yok; menü çekmece |
| 768 × 1024 | yok | 3.397 px | 906. px | 2.067. px | Menü sabit 264 px, içeriğe 466 px kalır |
| 911 × 512 (1366 ekran, %150) | yok | 3.230 px | 739. px | 1.900. px | Kart tablonun altında |
| 1093 × 614 (1366 ekran, %125) | yok | 3.178 px | 707. px | 1.868. px | Kart tablonun altında |
| 1366 × 768 | yok | 1.968 px | 675. px | yanında | |
| 1920 × 1080 | yok | 1.955 px | 662. px | yanında | |

Menü 264 px, içerik boşluğu 246 px (`.main-shell` margin-left): bugün 18 px üst üste biner; yeni dar menüde ikisi aynı sayıdan gelmeli.

Görüntüler `/root/destek-ortam/ana-ekran/rapor/ekran/`: `bugun-390x844.png`, `bugun-768x1024.png`, `bugun-911x512.png`, `bugun-1093x614.png`, `bugun-1366x768.png`, `bugun-1920x1080.png`, `bugun-390-menu.png`, `bugun-390-ctrlk.png`, `bugun-390-menu-kasa.png`, `bugun-yuksek-karsitlik.png`, `bugun-yazdir-ekran.png`.

### 2c. Kim dar ekranda ana ekranı görür? (denendi, e1)
| Açan | Sonuç |
| --- | --- |
| iPhone / Android telefon, ana adres | 302 → `/mobil/` (app.mjs:881, mobile.mjs:213-214) |
| Aynı telefon, `?masaustu=1` | Ana ekran |
| iPad, Android tablet | Ana ekran (768 × 1024 gerçek kullanım) |
| Windows %125 / %150 | Ana ekran (1093 / 911 px) |
| 390 px'lik 12 e2e dosyası (telefon kimliği vermeyen) | Ana ekran |

Mobil özet ayrı ürün: `client/mobil/` kendi html / css / js'iyle; `hof-*.css|js` yüklemez, hizmet işçisinin kapsamı `/mobil/` (sw.js:1-2). Yeni ekran için dokunmak gerekmez.

### 2d. Yeni düzende öneri
| Genişlik | Düzen |
| --- | --- |
| ≥ 1280 | Çizimdeki düzen (çizimin en küçük boyu 1280 × 600) |
| 1100–1279 | Aynı dar menü; kutular iki satır; kart 360–400 px |
| 721–1099 | Aynı dar menü; tek sütun; Kart Özeti tablonun altında; satıra basınca karta kayma korunur (hof-table.js:503 sınırı ızgarayla aynı kalır) |
| ≤ 720 | Menü çekmece (☰, React'in `sidebar-open` sınıfı aynen); kutular 2'li; ZİL VE ARAMA GÖRÜNÜR |
| Yükseklik sabitleme (100vh + iç kaydırma) | Yalnız ≥ 1100 genişlik; altında sayfa bugünkü gibi kayar |

## 3. Klavye ve ekran okuyucu
| Yol | Bugün | Kod | Yeni düzende |
| --- | --- | --- | --- |
| Tabloya Atla / Menüye Atla | İlk iki Tab; tablo aramasına / `#hof-sidecard [data-action]` ilkine gider. İlki kalem düğmesi (`editSide`), Görevler değil | hof-workspace.js:1498-1515 | `#hof-sidecard`, `.cases-panel .search-field input` kalır. Kalem menüden önce gelmesin |
| Ctrl+K | Hızlı Arama'ya odak; pencere açıkken de | hof-palette.js:237-247 | Kutu üst satıra taşınır. ≤ 720'de bugün kutu ekran DIŞINDA (x = −214) odaklanıyor, sonuç listesi −246 px'te (bugun-390-ctrlk.png): üst satırda bu düzelir |
| Ctrl+Shift+F, Enter | Tablo araması; ilk sonuç açılır | hof-search.js:66-74, 23-49 | `.search-field input` |
| Esc | Hızlı aramada temizler + odağı bırakır; pencere, menü, takvim kartı, ad düzenleyici kapanır. Tablo aramasında ve dar menüde bir şey yapmaz | hof-palette.js:210; hof-core.js:1346; hof-export.js:84; hof-insight.js:391 | Aynen; yeni Yönetici menüsü Esc ile kapanır ve odak düğmeye döner |
| Alt + ↑ / ↓ (Sütunları Sırala), ←/→ (yana kaydırma, belge) | var | hof-colops.js:222; hof-grid.js rail; hof-documents.js:401 | Aynen |
| Satır | Satır `tabindex`'siz; klavyeyle yalnız arama + Enter ile açılır | e2.json `satirKlavye` | Değişmez |
| Odak sırası | Atla → alt başlık → şirket → hızlı arama → menü 12 → Profil, Parola, Yönetim, Başlarken, Çıkış → Ayarlar → başlık → zil → Rapor Al → kutular → özet → takvim → sayfalar → sekmeler → tablo → kart (yaklaşık 105 durak; e2.json `odak`) | DOM sırası | Sıra DOM'dan gelir: yalnız CSS ile yer değiştirilen React düğümü yanlış sırada okunur. Şirket ve arama üst satıra taşınınca odak: menü → üst satır → kutular → tablo → kart |
| Bölgeler | `main`, `aside`, `header`, adlı `section`'lar; canlı bölge: bildirim, `#hof-checks`, `#hof-activity` | e2.json `isaret` | `aria-label`'lar düğümle taşınır. Sağdaki sekmeler `role="tablist"` + ←/→; gizli panel `hidden`, canlı bölge gizli panelde susar |

Yeni açılır parçalarda: `aria-expanded`, `aria-controls`, Esc, dışarı tık, odağın geri dönmesi (örnek: hof-companies.js:191, hof-export.js:60-100). `.sidebar` `overflow` taşıyor (hof-ui.css:5149): menüden sağa açılan pencere KIRPILIR; `document.body`'ye eklenir.

## 4. Yazdırma, koyu, yüksek karşıtlık
| Konu | Bugün | Yeni düzende |
| --- | --- | --- |
| Yazdırma | Ana ekran için kural yok, yalnız yana kaydırma çubuğu gizlenir (hof-ui.css:5875). Ctrl+P 4 sayfa, sol menü her sayfada yinelenir (e2). Programın kendi çıktıları ayrı çerçevede / PDF'te | 100vh + iç kaydırma Ctrl+P'yi tek sayfaya KESER: `@media print` içinde yükseklik ve `overflow` serbest bırakılır |
| Koyu | Ana ekranda koyu görünüm yok; Windows koyu iken hiçbir öğenin rengi değişmiyor (hesaplanan stil farkı 0; e3). İki `prefers-color-scheme` kuralı WhatsApp balonu ve devir şeridinde (hof-ui.css:10555, hof-devir.css:118) | Koyu sol menü SABİT renkle yazılır |
| Yüksek karşıtlık | Ekran okunur (bugun-yuksek-karsitlik.png); özel kural yok | Renkli kutular zeminini kaybeder: çerçeve + yazı kalmalı, durum yalnız renkle anlatılmaz |
| Az hareket | Takvim şeridi durur (hukuk-ofisi-enhancements.css:128) | Korunur |

## 5. Güncellemede açık kalan eski sayfa ve önbellek
Koddan: `*.html` `no-store`; css / js `no-cache` + ETag (boy + dosya zamanı) (static.mjs:72-90; e5). Yani olağan açılış ve F5 her dosyayı sunucuya sorar. Masaüstünde hizmet işçisi yok (yalnız `/mobil/`). Açık sayfa sürümü canlı kanaldan (hof-boot.js, `live:hello`) ve dakikada bir (`poll`) karşılaştırır.

Deneme (2.5.5'in kendi kodu → aynı kapıda işaretlenmiş 2.5.6 kopyası, gerçek Chromium, e4 + e7):
| Durum | Sonuç |
| --- | --- |
| Güncelleme sırasında açık kalan ana ekran | Eski sayfa bütünüyle eski kalır (karışmaz), 2,4–4,4 sn'de "2.5.6 sürümüne güncellendi… Yenile" şeridi çıkar |
| Şeritteki Yenile, F5 | Bütün dosyalar yeni |
| Ana ekran → Yönetim → güncelleme → Yönetim yenilenir → tarayıcı GERİ | KARIŞIK: `index.html`, `hof-ana-ekran.*`, `hof-ui.css`, `hof-core.js` yeni; yalnız ana sayfada yüklenen `hof-search.js` ESKİ; şerit yok |
| Aynısı, Yönetim yenilenmeden | KARIŞIK: `hof-ui.css`, `hof-core.js`, `hof-search.js` ESKİ, `hof-ana-ekran.*` yeni; şerit yok |
| Karışık sayfada F5 | Düzelir |
| `index.html`'de `?v=2.5.6` varken GERİ | Bütün dosyalar yeni (sunucu `?v`'yi yok sayar, 200) |
| HTML gelmiş, dosyalar gelirken sunucu kapanmış (503) | "DestekOfis açılıyor…"da kalır, F5'e kadar (bugün de böyle) |
| Yalnız `hof-workspace.js` gelmemiş | Sol menü boş, tablo çalışır; uyarı yok (bugün de böyle) |

Neden: Chromium geri / ileri gezintide `no-cache` dosyayı sormadan önbellekten kullanır; HTML `no-store` olduğu için yeniden iner. Açık kalan eski sayfa sonradan yalnız Excel okuyucusunu yükler (`hof-excel-worker.js`; hof-sources.js:35, hof-plans.js:1094, hof-free.js:211).

Öneri (yapıma):
1. `index.html` ve `admin.html`'deki bütün `/assets/*.css|js` adreslerine `?v=<package.json sürümü>`; `hof-app-bundle` adı içerik özetli, ona gerek yok. Eşitliği bir test tutar; yoksa sonraki sürümde unutulur. `tools/patch-bundle.mjs:249-254` index.html'i yazıyor: kalıbı `?v`'yi tanımalı.
2. Yeni düzenin bütün CSS'i bir sınıfa bağlı olsun (ör. `html.hof-yeni-ekran`); sınıfı, yeni CSS'in yüklendiğini gören yeni JS koyar. Dosyalardan biri gelmezse bugünkü ekran bütün olarak açılır, yarım düzen görünmez.
3. Kabul testi: "eski sürüm → Yönetim → güncelle → GERİ" adımı e2e'ye girer; bugünkü düzende kırmızı görülür.

## DENENMEYEN / OKUNMADI
- Gerçek Windows, Edge, Firefox, Safari; gerçek iPad / telefon (yalnız Chromium ve kimlik yazısı). Tarayıcının "kapatılan sekmeyi geri aç"ı.
- Gerçek güncelleyiciyle (supervisor) değiştirme: sürüm geçişi aynı kapıda eski ve yeni kodun sırayla açılmasıyla denendi.
- 40 kolonlu tablo, icra takibi açık ofis, iki şirket, yönetici olmayan kullanıcı dar ekranda (öbür görevlerin kapsamı).
- Ekran okuyucu yazılımıyla dinleme; yalnız `aria` ve odak okundu.

## SONRAKİ SÜRÜME (davranışı değiştirmeyen / önceden var olan)
- Tablo başlığında `aria-sort`, satırda klavye odağı yok; hızlı aramada `aria-expanded` / `aria-activedescendant` yok.
- Dar ekranda Esc çekmece menüyü kapatmıyor; menüden modül açılınca çekmece arkada açık kalıyor (e1 `menuEsc`, `menuKasaSonrasi`).
- `hof.colw` anahtarında şirket yok (`dataset://ofis` iki şirkette aynı): aynı adlı sekmenin genişliği iki şirkette ortak.
