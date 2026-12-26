# GÖREV B — hof-*.js betiklerinin ana ekrana bağlandığı yerler (2.5.5, 829b13f76)

Kısaltma: `ui` = client/assets/hof-ui.css, `enh` = hukuk-ofisi-enhancements.css. "DENENDİ" = çalışan programda ölçüldü (`/root/destek-ortam/ana-ekran/b-deneme/`: dene.mjs → kosu.log, dene2.mjs → kosu2.log, dene3.mjs → kosu3.log; üçü de çıkış 0, sayfa hatası 0).

## 0. Sonuç
1. YERİNİ SAVUNAN 16 PARÇA VAR. Başka yere konan düğümü kendi betiği bir sonraki karede eski yerine alıyor. Yeni düzen betiği de onu geri koyarsa sonsuz döngü: saniyede 31–63 tam ekran işi (DENENDİ; boşta 0). Kural: düğümü ikinci bir betik TAŞIMAZ; onu yerleştiren satırın HEDEFİ kendi dosyasında değişir.
2. ÖZET → TAKVİM → SAYFALAR BİRBİRİNE GÖRE YER BULUYOR. Yalnız özet tablonun altına alınınca Tahsilat Takvimi de tablonun altına indi, sayfa şeridi yukarı çıktı (DENENDİ). Üçü AYNI pakette değişir (§2).
3. SAYFA SEÇİCİ TABLO BAŞLIĞININ İÇİNE KONAMAZ: Boş (serbest) sayfada başlık bütünüyle gizleniyor (DENENDİ); seçici ve sekmeler içindeyse kullanıcı o sayfadan çıkamaz. Başlığın dışında, üstünde bir satırda durur.
4. SABİT (fixed) MENÜLER: üst satır ve bütün paneller `backdrop-filter` taşıyor (enh:18, enh:25); içlerindeki fixed kutu ekrana göre değil o panele göre konumlanır. Şirket seçici üst satıra konunca menüsü 246 px sağa kaydı (DENENDİ).
5. TAŞMA: `.cases-panel` ya da `.workspace-grid` `overflow:hidden` olursa yana kaydırma çubuğu ekran dışına düşüyor; `clip` ile bozulmuyor (DENENDİ).
6. React ana düğümleri yaşatıyor: satır, sekme, arama, yenileme hiçbir ana kutuyu yeniden yaratmadı (§4). Düğüm yenileyen hof betikleridir (§3).

## 1. Çalışma düzeni: kim, ne zaman
- Tek ortak gözlemci hof-core.js:1765-1805 (`HOF.onDom`): body'deki her değişiklikten sonra kare başına bir kez bütün yerleştiriciler sırayla. Hedefi `[data-hof-ui]` içinde kalan değişiklik SAYILMAZ (1782-1795). `HOF.el` her düğüme `data-hof-ui` koyar (943-945).
- Açılış: hof-boot.js boot → `ready` → React paketi (`loadApp`) → ilk çizim → kare → yerleştiriciler. `ready` anında sayfa henüz YOK.
- Gerçek sıra (DENENDİ): chips (ready'den ÖNCE, hof-chips.js:194) → palette → workspace → overview → choices → table → grid → sections → sources → getting-started → companies → sessions → insight → columns → free → tabs → checks → promises → alerts → search → export → documents. license, devir, chat, colops bu sırada yok (kendi olaylarıyla).
- Sunucu yanıtıyla sonradan gelenler: Anlık Durum, özet kutuları, takvim, sayfalar, şirket, plan, belgeler, denetim, geçmiş.

YENİ DÜZEN BETİĞİ NE ZAMAN ÇALIŞMALI
- Boş kapları (üst satır, kutular, Bugün, seçici yeri) kuran işlev `HOF.onDom`'a yerleştiricilerden ÖNCE kaydolur: script satırı hof-core.js'ten hemen sonra, kayıt yükleme anında (chips gibi). Sonda çalışırsa parça önce eski yerinde görünür, sonra sıçrar.
- Her çağrıda "kap var mı, yerinde mi" diye bakar, doğruysa DOM'a DOKUNMAZ.
- Kapların içindeki değişiklik ortak gözlemciyi UYANDIRMAZ. Kabın boş / dolu hâli olaylardan izlenir: `overview` (hof-overview.js:261), `dues` (hof-promises.js:76, 90), `insight` (hof-insight.js:420, 1204), `rows` (hof-core.js:1838), `profile`, `user-changed`, `documents-selection`.
- Düzen sınıfı html / body'ye yazılır. React `className`'i değişince baştan yazıyor: `.sidebar`'a eklenen sınıf mobil menü açılınca silindi (DENENDİ).

## 2. Yerini savunan parçalar
"Geri alır" = DENENDİ, taşınınca eski yerine döndü. "Çoğalır" = taşınınca eski yerde İKİNCİ kopya oluştu.

| Parça | Yerleştiren | Koşul (bugünkü yer) | Taşınırsa | Yeni düzende gereken |
| --- | --- | --- | --- | --- |
| `#hof-company` + `#hof-company-warn` | hof-companies.js:157-167 | `.sidebar`'ın doğrudan çocuğu, ilk NAV'ın önünde | Geri alır | place() hedefi değişir; uyarı kutunun hemen ardında kalır. `.sidebar`'a başka `<nav>` konmaz (160) |
| Şirket menüsü | hof-companies.js:214-233 | fixed; ekran koordinatı düğmeden | `.topbar` / `.panel` içinde kayar | Menü body'ye alınır ya da kabın `backdrop-filter`'ı kaldırılır; menü body'deyse dışarı tıklama (265) ve `node.querySelector` (215) da uyarlanır |
| `#hof-pulse` | hof-overview.js:187-227, 825-830 | `.welcome-row`'un doğrudan çocuğu | Geri alır | place() ve 829'daki `parentNode !== welcome` BİRLİKTE değişir. ui:9932-9980 satırı yalnız `> #hof-pulse` varsa gösterir |
| `#hof-summary` | hof-insight.js:605-653 | `.welcome-row`'un hemen ardı | Geri alır | 641 değişir. Üç ayrı yerde silinir (611, 618, 630), sonra yeni düğüm doğar |
| `.hof-payment-promises` | hof-promises.js:293-366 | `#hof-summary`'nin, yoksa `.welcome-row`'un ardı | Geri alır | 296, 304, 355, 364, 365. ÖZET TABLONUN ALTINA İNERSE TAKVİM DE İNER (DENENDİ) |
| `#hof-pages` | hof-sessions.js:241-256 | `.content-wrap` çocuğu; takvim → özet → başlık satırının ardı | Geri alır | 250-255. Tek yer tutucu burada (is-pending, 230-238); yeni yerde yükseklik ui:10779'dan ayarlanır |
| `#hof-start` | hof-sources.js:436-464 | `.content-wrap` çocuğu, veri yokken | Denenmedi | `html.hof-no-data` `.content-wrap`'ın öbür çocuklarını gizler (ui:1752). Kap dışına alınan parça boş ofiste GÖRÜNÜR kalır, bilinçli gizlenir |
| `#hof-side-settings` | hof-sources.js:742-754 | `#hof-sidecard`'ın hemen ardı | Geri alır | Son kalem olarak kalabilir; kullanıcı düğmesi onun altına inecekse 753 |
| `#hof-tab-edit`, `.hof-tab-single` | hof-tabs.js:44-82 | Açık sekme düğmesinin ardı; tek sekmede `.panel-heading > :first-child` İÇİNDE | Geri alır | Tablo başlığına yeni İLK çocuk konmaz: sekme adı ve kalemi onun içine gider |
| `.hof-category-tabs`, `.hof-section-tabs` | hof-sections.js:85-136 | `.category-bar` içinde, React sekmelerinin ardı | Denenmedi | `.category-bar` içindeki sıra korunur; React sekmeleri gizli de olsa DOM'da kalır (tıklama onlara gider, 67-74) |
| `#hof-toolbar-export`, `-new` | hof-export.js:159-183 | `.panel-heading`'in doğrudan çocuğu, "ilk yabancı düğme"nin önü | Geri alır | Başlığa yeni denetim `<div>` içinde konur; doğrudan `<button>` sınır sayılır, bugünkü üç düğme onun soluna geçer (166, 178; DENENDİ) |
| `#hof-toolbar-health` | hof-insight.js:575-603 | Aynı satır; serbest sayfada `.hof-free-corner-tools` | Geri alır | Aynı kural (601) |
| `.hof-density` | hof-chips.js:169-191 | `.panel-heading > .hof-density` | Çoğalır | Başlıkta kalır ya da 172 / 179 değişir |
| `.hof-hscroll` | hof-grid.js:267-296 | `.dynamic-table-wrap`'in hemen ardı | Geri alır | Araya başka düğüm konmaz |
| `#hof-pager` | hof-table.js:413-480 | Çubuğun, yoksa tablonun ardı | Geri alır | Özet satırı SAYFALAMADAN SONRA gelir |
| `#hof-free` | hof-free.js:504-514 | `.cases-panel > .panel-heading`'in hemen ardı | Denenmedi | Başlık ile ızgara arasına düğüm konmaz |
| `.hof-case-actions` | hof-workspace.js:1357-1371 | `.detail-header`'ın ardı | Çoğalır | Kartta kalır. "Belge" (hof-documents.js:705-713) ve "Düzenle" (hof-table.js:493-499) ilk bulduğu satıra girer |
| `#hof-checks` → `#hof-case-plan` | hof-checks.js:35-39; hof-workspace.js:197-206 | Düğmeler → denetim → plan; odak içindeyse taşınmaz | Geri alır | Sıra korunur |
| `#hof-documents` → `#hof-activity` | hof-documents.js:106-109; hof-workspace.js:1299-1302 | `.detail-panel` çocuğu; belgeler geçmişin hemen önünde | Geri alır | Alt sekme isteniyorsa taşıma yok, CSS ile göster / gizle |
| `#hof-missing-note` | hof-sources.js:784-801 | `.detail-header`'ın hemen ardı | Denenmedi | DİKKAT: `.hof-case-actions` da aynı yeri istiyor (1369), §6 madde 5 |

SERBESTÇE TAŞINABİLEN (DENENDİ, yerinde kaldı): `#hof-sidecard` (yalnız yoksa kurulur, hof-workspace.js:1111-1112; Ayarlar düğmesi peşinden gelir) ve `#hof-search` (hof-palette.js:198-204; paneli body'de, yeri kutudan ölçülür, kaydırmayı izler).

## 3. Betik betik bağlar

| Dosya:satır | Seçici / iş | Taşınma, position, overflow değişirse | Gereken |
| --- | --- | --- | --- |
| hof-workspace.js:1128-1148 | `#hof-sidecard`'da tek tıklama dinleyicisi (`data-action`) | Kalem kartın DIŞINA çıkarsa tıklanınca hiçbir şey olmaz | 13 kalem ve kullanıcı menüsü kartın içinde kalır |
| hof-workspace.js:1105-1109 | `.hof-user` içi BAŞTAN yazılır (`profile`, yetki değişimi: 1458, 1468) | İçine konan "açık" sınıfı, yeni düğme silinir | Açık / kapalı sınıfı `.hof-user`'ın KENDİSİNE yazılır; açma düğmesi renderUser'ın HTML'ine girer |
| hof-getting-started.js:199-222 | "Başlarken"i `#hof-sidecard .hof-user .hof-user-menu` içine ekler; `.hof-user`'ın doğrudan çocuklarını gözler | Menü dışarı alınırsa Başlarken kaybolur | Menü `.hof-user` içinde kalır |
| Kullanıcı menüsü (yan sütun) | `.sidebar` taşma `hidden auto`, z 30 (ui:5149) | Sütunun dışına taşan `absolute` kutu KESİK, tıklanmıyor; `fixed` tıklanıyor (DENENDİ) | Açılır menü `position: fixed`. 720 px altında `.sidebar` `transform` taşır → orada ayrıca denenir. `.hof-user` bugün sticky (ui:5156) |
| hof-workspace.js:1156-1187; hof-stock.js:581; hof-chat.js:82 | Rozet: ilk `[data-badge="…"]` | Yeni kutu aynı özniteliği taşırsa rozet yanlış yere yazılır | Yeni kutularda `data-badge` yok |
| hof-workspace.js:1042, 1045-1046; hof-overview.js:240 | Hızlı arama ve Kasa kutusu menü düğmesine kodla tıklar | Kimlik / öznitelik değişirse sessizce çalışmaz | `#hof-sidecard`, `#hof-side-settings`, `#hof-toolbar-new` kimlikleri aynen |
| hof-workspace.js:1498-1514 | Menüye / Tabloya Atla | Menü gizliyse odak gitmez | Hedefler görünür kalır |
| hof-workspace.js:1374-1395 | Telefon hücresine ikinci tık → WhatsApp | Konumdan bağımsız | — |
| hof-insight.js:139-149, 210-239 | 7 başlık yuvası: kök + sınıf ile bulunur, metni ve kalemi yazılır | React öğesi gizlenirse kalemi de gizlenir | §3c'deki başlık React'in kendi öğesiyle gösterilir |
| hof-insight.js:343-367 | Ad düzenleyicisi öğenin ekrandaki yerinde açılır | Öğe gizliyse konum 0,0 okunur, düzenleyici sol üst köşede (12, 4) açılır (DENENDİ) | Kopya başlık yapılacaksa konum ayrıca verilir |
| hof-insight.js:242-276 | Kart başlığı ve kayıt adı kalemi | Kartla birlikte | — |
| hof-insight.js:493-521; hof-core.js:1862-1882 | Kayda Git: sekme → sayfa → satır; `scrollIntoView` ortaya | `overflow:hidden` kap da kodla kayar, kullanıcı geri kaydıramaz | Kaplarda `clip` ya da `auto` |
| hof-insight.js:1324-1350 | Tanıtım kartı, body, sağ alt (ui:2744) | Sağ sütunun altını örter | §3b listesine eklenir |
| hof-overview.js:201-216 | Kutunun İÇİ (başlık, Rapor Al, küçült oku, kutular) her canlı yenilemede yeniden yazılır | Rapor Al ya da ok söküp taşınırsa yenisi içeride tekrar çıkar | Üst satırdaki Rapor Al ayrı düğme → `HOF.overview.openReports()`; içerdeki çizilmez ya da CSS ile gizlenir. Rapor Al bugün yalnız kart varken görünür (yönetici) |
| hof-overview.js:57-71, 231-236 | Küçültme anahtarı `hof.pulse.collapsed.<kullanıcı>` | — | Anahtar aynen; düğme adı değişince odak satırı (234) korunur |
| hof-promises.js:299-355 | İçerik değişince şerit SİLİNİP yeniden kurulur | Dışarıdan eklenen sınıf / dinleyici kaybolur | Dinleyici dıştaki kaba |
| hof-promises.js:271-291 | Pil kartı body'de fixed; `window` scroll'da kapanır (yakalama YOK) | Sayfa yerine iç alan kayarsa kart AÇIK ve havada kalır (DENENDİ) | Sayfa kayması korunur ya da 288'e `capture: true` |
| hof-table.js:20-114 | Kalem ve × düğmeleri body'de fixed, z 60 (ui:1030) | Yalnız yatay kırpma var (66-73): tablo kendi içinde dikey kayarsa düğme tablonun dışında görünür (yapay fare olayıyla ölçüldü, 105 px yukarıda) | Tablo dikeyde sayfayla kayar ya da `position()`'a üst / alt sınır eklenir |
| hof-table.js:502-512 | 1100 px ve altında satır seçilince karta kaydırır | Sağ sütun sekmeliyse gizli karta gider | Önce Kart Özeti sekmesi açılır |
| hof-colops.js:62-98 | Kolon çubuğu body'de fixed, z 61; kaydırmayı yakalar | Dikey kırpma yok (67) | Aynı |
| hof-grid.js:67-115, 185, 276-285 | Kolon genişliği tablonun eninden; ResizeObserver tablo + kap | Kap eni değişince yeniden ölçer; kişisel genişlik korunur (107) | Kapta geçiş animasyonu olmaz (her karede ölçüm) |
| ui:5761, 5791-5815 | Yapışkan çubuk; tablo geniş iken tarayıcı çubuğu gizli (`scrollbar-width:none`) | Tablo kendi içinde dikey kayarsa DİKEY çubuk da görünmez (eni 0, DENENDİ); başlık satırı yapışık kalıyor | Üst öğelerde `overflow` yalnız `clip`; dikey iç kaydırma yapılacaksa bu kural değişir |
| hof-export.js:187-229 | Başlık eni ölçülür: `is-tight`, `is-tabless` | Ölçü düğme SAYISI ya da metin değişince yenilenir (202), sayfa seçicinin adı değişince DEĞİL | Seçici başlığa girerse anahtara (202) adı eklenir |
| ui:10007 | `.panel-heading` `container-type: inline-size` | Kapsayıcı sorguları başlığın enine bağlı | Başlık iki satıra bölünürse eşikler yeniden ölçülür |
| hof-export.js:238-251; hof-sources.js:692-710, 763-781 | `.button-row button`, `.banner-link`, `.detail-actions button`, `.sidebar .nav-item` tıklaması yakalanır, yazıya göre gizlenir | Yeni düğme bu sınıfları alırsa gizlenir ya da Ayarlar'ı açar | Yeni düğmede bu sınıflar kullanılmaz |
| hof-search.js:10, 53-75; hof-table.js:409; hof-free.js:493 | Tabloda ara: ilk `.search-field input` | Üst satıra aynı sınıflı kutu konursa Ctrl+Shift+F ve Kayda Git oraya yazar | Hızlı arama kendi sınıfında (`hof-search-field`) kalır |
| hof-alerts.js:554-577, 672-681 | Zil: `.topbar .top-actions > .icon-button` (ilk) | O satıra aynı sınıflı düğme konursa Bildirimler'i açar | Yeni düğmelere başka sınıf. 720 px altında zil CSS ile gizli |
| hof-alerts.js:392-401, 468-475; ui:5003 | Bildirim: body, sağ alt; yüksekliği toast'ı iter | Sağ sütunun ve sayfalamanın altını örter | Son kontrolde bildirim açıkken bakılır |
| hof-license.js:34-63, 153-166; ui:3049 | Lisans şeridi: body, ALT ORTA; her tazelemede silinip yeniden kurulur | Tablonun alt satırını örter | Alt boşluk bırakılır; bkz. §6 |
| hof-devir.js:505-520, 553-564; hof-devir.css:84-89 | Arşiv şeridi: body başı, fixed, z 900; yükseklik `--hof-arsiv-serit` | `100vh` hesaplı düzen şerit kadar taşar; yapışkan üst satır şeridin altında kalır | `calc(100vh - var(--hof-arsiv-serit, 0px))`, `top: var(--hof-arsiv-serit, 0px)` |
| hof-free.js:485-486; ui:4287-4299 | Serbest sayfada `.panel-heading`, araç satırı, tablo, çubuk, sayfalama GİZLENİR | Sayfa seçici / sekmeler başlığın içine konursa serbest sayfadan ÇIKIŞ YOLU kalmaz (başlık GİZLİ, sekmeler ve sayfalar görünür: DENENDİ) | Seçici ve sekmeler `.panel-heading` DIŞINDA durur |
| hof-free.js:932-945, 1843-1885 | Izgara kendi kabında kayar; menü body'de, kaydırınca kapanır | Konumdan bağımsız | — |
| hof-companies.js:169-179 | Senkron kartına şirket satırı ekler | Kart React'in: taşınamaz | Bilgi seçiciye KOPYALANIR |
| hof-getting-started.js:153-171, 236 | Başlarken yalnız `#hof-start` varken çizilir; yenilenmesi de ona bağlı | Sağ sekmede çizilir ama adımlar YENİLENMEZ | renderInline (154, 156, 170) ve onScreen (236) yeni kaba bakar |
| hof-choices.js:85-139; hof-columns.js:48-69; hof-chips.js:106-149; hof-table.js:174-199; hof-doc-share.js:104-107 | Karttaki alanlar: `.dynamic-detail-grid > div` | Izgara sarmalanırsa pil, ƒ, kalem, renk, WhatsApp görseli çalışmaz | Karttaki kolon ızgarası React'in bıraktığı gibi |
| hof-chat.js:141-160, 426; hof-core.js:958-965 | Sohbet ve toast body'de | Konumdan bağımsız; sohbet sağ sütunu örter (bugünkü gibi) | — |
| hof-core.js:1898-1911 | Seçili kayıt `.detail-panel`'den okunur | Kart `display:none` iken seçim, başlık, geçmiş, belge çalıştı (DENENDİ) | Sekmeler kartı CSS ile gizler; Bugün / Başlarken `.detail-panel` DIŞINDA kardeş kap |

Ana ekrana düğüm koymayanlar (seçici taramasında bağ çıkmadı; yalnız pencere, veri, yönetim ekranı ya da rozet): accounts, plans, plan-transfer, bank, bank-pos, invoices, cheques, stock (rozet), maliyet, tax, staff, reports, report-center, whatsapp*, xslt, live, auth, excel-*, acilis-*, mobile-*, devir-yedekleri, kural-farki. Karttaki taksit planı hof-plans'ta değil hof-workspace.js:165-215'te.

## 4. Düğümü kim yeniden yaratıyor (DENENDİ)

| İşlem | Yeni yaratılan |
| --- | --- |
| Başka satır seçme, veri yenileme | Yok (izlenen 29 düğümün hepsi aynı kaldı) |
| Sekme değiştirme | Yalnız tablo satırları |
| Sonuçsuz arama | Tablo kalkar, `.dynamic-table-wrap` kalır; arama silinince tablo yeniden kurulur |
| Canlı yenileme (koddan) | Takvim şeridi ve lisans şeridi baştan; `#hof-pulse`, `#hof-pages`, `#hof-company`, `.hof-user` yalnız İÇİ |
Denenen durum: Excel sayfası, yönetici, 1920 × 1080. Kayıt hiç seçili değilken React'in kartı denenmedi.

## 5. Bugünkü sıra (DENENDİ, Excel sayfası)
- İçerik: `.welcome-row` → `#hof-summary` → `.hof-payment-promises` → `#hof-pages` → `.category-bar` → `.stats-grid` (gizli) → `.workspace-grid` → `.bottom-grid`.
- Tablo paneli: `.panel-heading` → (`#hof-free`) → `.toolbar` → `.dynamic-table-wrap` → `.hof-hscroll` → `#hof-pager` → `.panel-footer`.
- Tablo başlığı: ad kutusu → Yeni Kayıt → Dışa Aktar → Veri Sağlığı → Yenile (React) → Sık Görünüm.
- Kart: `.detail-header` → düğmeler → denetim → plan → alanlar → `.detail-actions` → Belgeler → İşlem Geçmişi. `.detail-panel`, `#hof-pulse` ve takvim `overflow:hidden`: içlerinde açılan `absolute` menü kesilir (hesaplanmış stilden).

## 6. Plana düzeltme önerileri (GECIS-PLANI.md)
1. Lisans şeridi "ekranın en üstü" yazıyor; kodda ALT ORTA (ui:3049).
2. "Rapor Al, + Yeni, zil: Aynı" yazıyor; bugünkü ekranda "+ Yeni" adlı düğme yok (dom.html: yalnız "Yeni Kayıt" ve "+ Yeni Şirket"). Yeni düğmeyse ne açtığı yazılmalı.
3. Sol alttaki durum kartı React'in düğümü: taşınamaz, bilgisi kopyalanır.
4. §3b'ye tanıtım kartı (`#hof-intro`) ve şema şeridi (`#hof-schema-bar`) eklenmeli.
5. BUGÜNKÜ HATA (2.5.5'te var): `#hof-missing-note` ("Bu kayıt bağlı Google Sheets'te artık yok") ile `.hof-case-actions` ikisi de "kart başlığının hemen ardı"nı istiyor (hof-sources.js:800, hof-workspace.js:1369). Böyle bir kayıt seçiliyken birbirlerini sürekli taşıyorlar: saniyede 33 tam ekran işi, not yokken 0 (dene3.mjs → kosu3.log, çıkış 0; "eksik kayıt" listesi denemede elle verildi, gerçek Sheets bağlantısı kurulmadı). Yeni düzende not düğme satırının ALTINA alınır.

## 7. Denenmeyen / okunmadı
Yönetici olmayan kullanıcı, boş ofis, iki şirket, arşiv yılı, 720 / 1100 px, icra takibi açık ofis, alt tablolu sekme çalıştırılmadı (bağlar koddan yazıldı). Derlenmiş React paketi yalnız ilgili noktalarda okundu.

## SONRAKİ SÜRÜME
- hof-sessions.js:438 `data` olayını dinliyor; bu olayı yayan satır bulunmadı.
