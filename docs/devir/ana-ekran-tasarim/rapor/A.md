# A — React ana sayfası (client/src/pages/Home.tsx) ve CSS ile yeni yerleşim
Kaynak: `/root/destek-ortam/ana-yk/tasarim-255` (829b13f76). Kısaltmalar: P = `client/assets/app-b419c601a3.js`, U = `hof-ui.css`, E = `hukuk-ofisi-enhancements.css`, A = `app-8cf49bb5a6.css` (tek satır; "A:1").
Bileşen P:222'nin sonunda başlar (`function pT()`), P:223'te biter; paket küçültülmüş olduğu için yer `data-loc` satırıyla verildi (L82 = Home.tsx:82).

## SONUÇ
1. **Onaylı çizimin ana iskeleti düğüm taşımadan, yalnız CSS ile kuruluyor.** 1920 × 1080'de denendi: kategori sekmeleri + sayfa seçici + arama + düğmeler tablo kartının TEK başlık satırında, tablo kendi içinde kayıyor, kart sağda 440 piksel, sayfa kaymıyor (1080 / 1080), sayfa hatası 0.
   Yol: `.category-bar{display:contents}` + `.content-wrap` ızgarası + `.workspace-grid` ve `.cases-panel` için `subgrid`. Deneme CSS'i: `/tmp/claude-0/s/464153500745/scratchpad/ajan-a/v2.css` (ürün kodu değil).
2. **CSS'in YETMEDİĞİ yedi yer var** (§5): tarih yazısı, durum kartının sayfa menüsüne girmesi, şirket kutusunun yeri, "Rapor Al" ile "Kutuları Küçült"ün üst satıra geçmesi, "Dışa Aktar"ın dar / geniş ölçümü, Excel'siz ekranda Başlarken adımlarının ayrılması, kartın sekme şeridi. Hepsi hof betiklerinde küçük değişiklikle çözülür; React paketi değişmez.
3. **Planda olmayan bir parça bulundu:** `priority-banner` ("Aralık 2026 içinde ödeme günü olan kayıtlar … 21 kayıt eşleşti."). GECIS-PLANI §3 / §3b'de yok, bugün GÖRÜNÜYOR. Koşul: ödeme anlamlı bir tarih kolonunda bu ayın tarihi. Deneme: sunucu yanıtında "Teslim Tarihi" kolonunun adı "Ödeme Tarihi" yapıldı, bant 41 px göründü; örnek dosyanın kendi hâlinde çıkmıyor. Yeri kararlaştırılmalı.
4. **Karar isteyen teknik konu:** `subgrid` bugün programın hiçbir CSS dosyasında yok (0 kullanım). Tarayıcı tabanı docs/*.md ve README'de arandı, bulunamadı (alt klasörler taranmadı); denenen tek tarayıcı Playwright'ın Chromium'u; eski tarayıcı için yedek yerleşim gerekir (§5, madde 1).

## 1. Düğümler: ne zaman çizilir, ne değişir
`className` sütunu: "sabit" = React ilk çizimden sonra yazmaz, hof'un eklediği sınıf kalır. Çalışan programda 15 sabit düğüme deneme sınıfı eklendi; satır, sekme, arama, sayfa, mobil menü sonrası 15 / 15 kaldı.

| Düğüm (L) | Çizilme koşulu | Yeniden çizilince değişen | className |
| --- | --- | --- | --- |
| `aside.sidebar` (82) | her zaman | senkron yazısı, kaynak adı, "N kayıt · M kolon" | **React yazar** (`sidebar` / `sidebar-open`, yalnız mobil menü açılıp kapanınca); hof'un `hof-has-session`'ı silinir, betik geri koyar |
| `button.mobile-overlay` (83) | mobil menü açıkken | eklenir / silinir | sabit |
| `main.main-shell`, `header.topbar` (84) | her zaman; çocukları sabit: mobile-menu, tarih + başlık, top-actions | tarih (`p.eyebrow`), `h1.page-title` | sabit |
| `content-wrap` (85) | her zaman | çocuk ekler / siler: category-bar, priority-banner | sabit |
| `welcome-row` (85) | her zaman; React'in iki çocuğu CSS ile gizli, içinde yalnız `#hof-pulse` görünür | açıklama yazısı | sabit |
| `category-bar` (86) | sekme > 1, ya da sekme ≥ 1 ve `window.hofAlwaysTabs` (hof-free.js:175) | kendisi eklenir / silinir | sabit |
| `category-tab` (86) | sekme başına bir | sayaç, `aria-pressed` | **React yazar** (`active`, `hof-tab-nohit`) |
| `stats-grid` (87) | her zaman; CSS ile hep gizli (E:86) | sayılar | sabit |
| `priority-banner` (88) | ödeme anlamlı bir kolon varsa ve satırlarda BU AYIN tarihi varsa | yazı | sabit |
| `workspace-grid` (89) | her zaman; çocukları sabit iki kutu | — | sabit |
| `cases-panel`, `panel-heading`, `toolbar` (89) | her zaman | başlık, meta | sabit |
| `filter-button`, `filter-strip` (89) | icra modülü açık + dosya / borçlu / icra kolonu var; şerit ayrıca düğmeyle açılır | — | düğmede **React yazar** (`active`) |
| `dynamic-table-wrap` (90) | her zaman; içinde `table` YA DA `empty-state` (biri silinip öbürü eklenir) | satırlar; bir sayfada 20 | sabit (`hof-wide` vb. kalır) |
| `tr` (90) | satır başına | — | **React yazar** (`selected`, `hof-row-flagged`) |
| `panel-footer` (90) | her zaman | "Gösterilen x / y kayıt", "Kaynak: …" | sabit |
| `detail-panel` (91) | her zaman; içi kayıt varsa kart, yoksa `empty-state` | `data-hof-key`, `data-hof-case`, bütün içerik | sabit |
| `note-section` (91) | kayıt seçili + icra koşulu | not kutusu | sabit |
| `bottom-grid` (92) | her zaman | Kaynak özeti yazısı | sabit |
| `modal-backdrop` (94) | React'in kendi "Tabloyu Değiştir" penceresi; onu açan düğmeleri hof yakalar (hof-sources.js:695) | — | sabit |

Sonuç: `content-wrap`, `topbar`, `workspace-grid`, `detail-panel` içine hof düğümü eklemek güvenli (denendi, §5 madde 9). `category-tab`, `tr`, `sidebar` üstüne kalıcı durum sınıfı konmaz; `body` ya da `data-` özniteliği kullanılır.

## 2. Boş, yüklenirken, hata, seçimsiz (hepsi çalıştırıldı)
| Durum | React'in çizdiği | Ekranda |
| --- | --- | --- |
| Excel hiç yok | başlık "Çalışma Tablosu", 0 kayıt; category-bar yok; iki `empty-state` | `html.hof-no-data` `#hof-start` dışındaki HER ŞEYİ gizler (U:1752), para kutuları dahil |
| Yükleniyor (yanıt 9 sn bekletildi) | satırsız tablo, category-bar YOK, "Sheet okunuyor" | tabloda "Aramanızla eşleşen kayıt bulunamadı.", kartta "Detay görmek için bir kayıt seçin." Yanıt gelince sekmeler belirir: başlık satırı o an dolar |
| Sunucu hatası (500) | yüklenirkenkiyle aynı; ayrı hata çizimi yok | aynı iki yazı, "Senkron bekliyor" |
| Boş sekme (0 satır) | kart `empty-state`'e döner | **kart düğmeleri (`hof-case-actions`) kayıt yokken de görünür kalır** (bugün de böyle) |
| Arama sonuçsuz | tablo yerine `empty-state`; hscroll ve pager silinir | kart son seçili kaydı göstermeyi sürdürür |
| Tek sekme | category-bar DOM'da | gizli (U:5267), ad ve kalem tablo başlığında (hof-tabs.js `placeSingle`) |
| İcra (`hukuk-icra`) | filter-button, filter-strip, note-section | görünür |

## 3. Durum akışı
| İş | React'te | hof bağı |
| --- | --- | --- |
| Arama | input → metin durumu; süzme bütün alanlarda; sayfa 1'e döner; sekme sayaçları eşleşme sayısına döner | kutu `.search-field input` seçicisiyle bulunur (hof-search.js:10, 68; hof-insight.js:505; hof-table.js:409) |
| Sekme | `category-tab` tıklaması → durum + `sessionStorage["hof-tab"]`; ilk kayda geçer | hof React düğmesine TIKLAR (hof-sections.js `select`); etkin sekmeyi `.category-bar > .category-tabs:not(.hof-category-tabs)` içindeki `active` sınıfından okur (hof-sections.js:65). Bu düğümler DOM'dan kalkarsa `HOF.activeTab()` boşalır; görünmemeleri sorun değil |
| Satır | `tr` tıklaması → kart; veri yenilenince aynı `__hofKey` yeniden bulunur, yoksa ilk satır | `HOF.selectedCase()` kaydı `detail-panel[data-hof-key]`'den okur (hof-core.js:1897) |
| Sayfa | React; 20 satır | `HOF.tableWindow` + "table-window" olayı; düğmeler hof-table.js'te |
| Kart / kutu küçültme | React'te yok | hof-overview.js, `is-collapsed` |
| Yenile | React düğmesi | `HOF.refreshData` görünürlük olayıyla tetikler (hof-core.js:1805-) |
| Yerleştirme | — | `HOF.onDom` tek gözlemci (hof-core.js:1789): her DOM değişikliğinde yerleştiriciler yeniden koşar ve düğümü KENDİ bildiği yere geri koyar |

Zincirli yerleştiriciler: `#hof-pulse` → welcome-row içi (hof-overview.js:188-); `#hof-summary` → welcome-row'dan sonra (hof-insight.js:606-); takvim → özetten sonra (hof-promises.js:296, 364); `#hof-pages` → takvimden sonra (hof-sessions.js:242-). CSS yerleşimi DOM sırasına dokunmadığından bu zincir bozulmaz.

## 4. Bugünkü yerleşimi veren kurallar
| Konu | Kural |
| --- | --- |
| Sol menü | sabit, z 30, 246 px (A:1) → 264 px (E:13); içi kayar (U:5149); arşiv şeridinde `top` kayar (hof-devir.css:89) |
| `main-shell` | `margin-left:246px; min-height:100vh` (A:1). Sol menü 264 olduğundan ana alanın ilk 18 pikseli menünün altında kalır (içerik 246 + 48 = 294) |
| `topbar` | 92 px, bulanık zemin (A:1, E:18) |
| Gizlenenler | stats-grid + top-profile E:86; welcome-row'un React çocukları U:9932, 9935; detail-actions ve eski menü düğmeleri U:5172-5178; panel-meta U:9983; tek sekmede category-bar U:5267; Excel yokken hepsi U:1752; serbest sayfada tablo parçaları U:4284; icra kapalıyken filtre U:3105 |
| Tablo / kart oranı | E:134 (≥ 1100, `!important`), U:10066 (1100–1499, `!important`), U:10059 (≤ 1099 tek kolon, `!important`), serbest sayfa U:4294-4297 (`!important`) |
| Yapışkanlık | `th` E:47; ilk kolon U:5765; alt kaydırma çubuğu U:5802; `cases-panel{overflow:clip}` U:5761 |
| Kapsayıcı ölçümü | `panel-heading` ve `toolbar` `container-type:inline-size` (U:10007, 10035); eşikler 430 ve 360 |
| Bulanık zemin | `.panel`, `.category-bar` E:25; `.topbar` E:18 |
| Kart içi | `dynamic-detail-grid{max-height:455px}` (A:1) → iç içe iki kaydırma |
| Ana sayfa eşikleri | genişlik 1640 (U:8189), 1499 / 1100 (U:10066), 1100 ve 720 (A:1), 900 (U:8196), 760 ve 430 (E:62-84). Yükseklik için ana ekran eşiği bulunmadı; çizim 1039 / 859 / 719 / 639 kullanıyor |

## 5. Yalnız CSS ile çizime ulaşmanın engelleri
| # | Engel | Kanıt | Çözüm |
| --- | --- | --- | --- |
| 1 | Başlık satırındaki sayfa seçici, sekmeler ve kart düğmeleri üç ayrı ebeveynde; ortak kolon ölçüsü için `subgrid` gerekiyor | `subgrid` ile çalıştı; CSS dosyalarında 0 kullanım | `subgrid` + `@supports not` yedeği (sekmeler ayrı satırda). Tarayıcı tabanı kullanılacak karar |
| 2 | `category-bar` kutusu | `display:contents` ile yok oldu, sekmeler başlığa oturdu, tıklama sekmeye gitti | Alt tablolar (`hof-section-tabs`) tablonun hemen üstünde kendi satırını aldı, tıklama çalıştı (sekme adları yanıtta değiştirilerek denendi). Tek sekme kuralı (U:5267) korunmalı |
| 3 | `container-type:inline-size` "içerik kadar" kolonda genişliği sıfıra indirir | kapatılınca başlık 305 px, açıkken 24 px | başlıkta `container-type:normal`; 430 eşiği (U:10016) yerine ekran eşiği |
| 4 | "Dışa Aktar" 1920'de bile simge oluyor | başlık `is-tight` kaldı; `fitHeading` boş yeri başlık kutusundan ölçüyor (hof-export.js), kutu artık içerik kadar | `fitHeading` ölçüsü yeni düzene uyarlanır |
| 5 | 1366'da başlık satırı dar: sekmelere 153 px kaldı, 306 gerekiyor (kendi içinde kayıyor), arama ipucu taşıyor | ölçüm + görüntü | sayfa seçici tek düğme, "+ Sayfa" menüye; arama ipucu dar ekranda gizli |
| 6 | Üst satırdaki tarih React'in BÜYÜK HARFLİ metni ("28 ARALIK 2026 PAZARTESİ"), saatsiz; CSS küçültüp saat ekleyemez | P L84 | React'inki gizlenir, hof düğümü yazar |
| 7 | Şirket kutusu üst satıra konunca betik geri alıyor | denendi: 400 ms sonra yine `.sidebar`'da (hof-companies.js:157, 284) | `place()` hedefi değişir |
| 8 | Üst satırdaki bulanık zemin, içindeki `position:fixed` menüyü kaydırıyor | `left:0` verilen kutu 104'te çizildi; bulanıklık kapatılınca 0 | `topbar{backdrop-filter:none}`; şirket menüsü (U:3476) buna bağlı |
| 9 | Kartın sekme şeridi React'te yok | `workspace-grid`'e iki, `topbar`'a bir hof düğümü eklendi; 5 tur sekme + sonuçsuz arama sonrası yerinde, hata 0. Kart `display:none` iken satır seçildi: kayıt doğru, 7 düğme ve belgeler duruyor, açılınca doğru kayıt | sekme şeridi ve "Bugün" paneli `workspace-grid`'in hof çocuğu; kart yalnız gizlenir, silinmez |
| 10 | Soldaki durum kartı (`sync-card`) React'in; sayfa menüsüne taşınamaz | P L82 | gizlenir, menüde hof düğümü aynı metni okuyup yazar |
| 11 | Excel'siz ekran: U:1752 kutuları ve tabloyu da gizliyor | kuraldan daha özgül seçiciyle kutular ve kart çerçeveleri göründü, `#hof-start` tablonun yerine oturdu ve içinde kaydı (773 / 1002) | kural daraltılır; Başlarken adımları bugün `#hof-start`'ın içinde, sağ sekmeye ayrı alınmalı; iskelet satırlar hof düğümü |
| 12 | Üst satıra "Rapor Al" ve "Kutuları Küçült" | ikisi `#hof-pulse` içinde, `HOF.swap` her yenilemede yeniden yazıyor (hof-overview.js:187-) | çizimleri üst satırdaki ayrı hof düğümüne alınır |
| 13 | `!important` yerleşim kuralları | §4. Serbest sayfada U:4294 yeni ızgarayı ezdi: ızgara kartın ÜSTÜNE bindi (x 854, en 1041) | yeni kural aynı eşiklerde ve `!important` ile, ya da eskisi kaldırılır; serbest sayfa için aynı özgüllükte kural yazılınca düzeldi (ızgara x 121, en 1318; kart 1457, en 438) |
| 14 | Arşiv şeridi `body`'ye üstten boşluk veriyor | hof-devir.css:88 | `height:calc(100vh - var(--hof-arsiv-serit,0px))`; yalnız `100vh` ile sayfa 1124 / 1080 taştı (44 px boşluk elle verildi; gerçek arşiv yılı açılmadı) |
| 15 | Kolon başlığının üstünde açılan "+ Ekle / Sırala / Sil" balonu | görüntü: alt tablo düğmelerinin alt kenarına biniyor | balon başlığın altına açılır ya da satır arası bırakılır; P6'da bakılır |

Sorunsuz çıkanlar (1920, denendi): "+ Sayfa" menüsü tablonun üstünde açılıyor; tablo içeride kayarken başlık satırı yapışkan (449 / 450).
Klavye: Tab sırası DOM sırasıdır; başlık düğmeleri aramadan ÖNCE gelir, çizimde arama soldadır (bugün de arama düğmelerden sonra).
Yeni davranış: tablo artık kendi içinde kaydığı için sayfa koddan değişince kaydırma yeri kalıyor (317); sayfa düğmesi başa alıyor (hof-table.js), sekme değişiminde başa alınması yazılmalı.

## DENENMEYEN / OKUNMADI
- 12 sekme, iki şirket, arşiv yılı, yönetici olmayan kullanıcı, telefon, %125 / %150, Windows, `subgrid`siz tarayıcı.
- Renkler, sol menünün simge düzeni, para kutuları ve kart içi görünüm bu görevde yapılmadı; deneme yalnız yerleşimdir.
- hof betikleri baştan sona okunmadı; yalnız React düğümlerine dokunan yerler.

## SONRAKİ SÜRÜME
- Yüklenirken ve sunucu hatasında "Aramanızla eşleşen kayıt bulunamadı." yazması (bugün de böyle).
- Kayıt yokken kart düğmelerinin görünür kalması (bugün de böyle).
