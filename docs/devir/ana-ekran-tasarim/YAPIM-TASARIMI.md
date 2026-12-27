# Yeni ana ekran — yapım tasarımı (26.12.2026, baş mimar)

Taban v2.5.5. Dayanak: GECIS-PLANI.md (şartlar), A–G raporları (`rapor/`), onaylı çizimler. Çelişkide sıra: kullanıcının sözü → GECIS-PLANI → bu belge → rapor.
Kısa ad: YE = yeni ekran. Yeni dosyalar: `client/assets/hof-home.js`, `client/assets/hof-home.css`.

## 1. Temel kararlar
- T1 KAPI: bütün yeni görünüm `html.hof-home` sınıfına bağlıdır. Sınıfı `hof-home.js` koyar. Dosya gelmezse bugünkü ekran bütün olarak çalışır.
- T2 REACT DÜĞÜMÜ TAŞINMAZ, silinmez, className'ine durum yazılmaz; CSS ile yerleşir. Gizlenen React düğümü DOM'da kalır (testler ve hof betikleri okuyor).
- T3 HOF DÜĞÜMÜNÜ YALNIZ KENDİ YERLEŞTİRİCİSİ KOYAR. İkinci betik taşımaz (sonsuz döngü ölçüldü). Yerleştiren satır hedefini `HOF.home?.slot("<ad>") || <bugünkü hedef>` ile alır. Özet, takvim, sayfalar AYNI pakette değişir.
- T4 `hof-home.js` hof-core.js'ten hemen sonra yüklenir; kapları kuran işlev `HOF.onDom`'a yükleme anında, herkesten önce kaydolur; kap yerindeyse DOM'a dokunmaz. Boşta ortak gözlemci 0 tur döner (test).
- T5 SEÇİCİLER KORUNUR: `#hof-sidecard`, `[data-action]`, `.hof-side-item`, `#hof-company`, `#hof-pages`, `#hof-pulse`, `.hof-pulse-tile`, `.hof-payment-promises`, `.hof-payment-pill`, `#hof-summary`, `#hof-side-settings`, `#hof-search`, `.category-tab`, `.detail-panel`, `#hof-documents`, `#hof-activity`, `.hof-case-actions`, `#hof-toolbar-*`, `.hof-density`, `#hof-pager`. Yeni düğmeler bugünkü sınıfları (`icon-button`, `nav-item`, `banner-link`, `button-row`, `search-field`, `data-badge`, `hof-payment-pill`) ALMAZ.
- T6 AYAR ANAHTARI VE BİÇİMİ DEĞİŞMEZ (F raporu §1). `th` metnine sözcük eklenmez (kolon genişliği o metinle saklı). Yeni tercih gerekiyorsa yeni anahtar.
- T7 HESAP YOK: sunucuda hesap kodu ve yeni uç yok. Yeni kutular bugünkü isteklerin yanıtını okur. `server/` farkı 0 satır (yalnız istemci); gerekirse DUR, ana oturuma yaz.
- T8 GİZLEME: kapalı menü / sekme `display:none` (ya da `hidden`); üstüne gelince çıkan araçlar `opacity` ile, `:focus-within` ve `hover:none`'da görünür.
- T9 KAYDIRMA: genişlik ≥ 1100'de ekran `calc(100vh - var(--hof-arsiv-serit,0px))`; sayfa kaymaz, tablo ve kart kendi içinde kayar. Kaplarda `overflow: clip | auto`, `hidden` yok. Bunun komşuları AYNI pakette: tablonun dikey kaydırma çubuğu görünür (hof-ui.css:5791 `scrollbar-width:none`), yüzen ✎ / × / kolon çubuğu tablo dışında görünmez (hof-table.js:66, hof-colops.js:67), pil kartı iç kaydırmada kapanır (hof-promises.js:288 `capture`), sekme değişince tablo başa döner, Kayda Git satırı görünür yapar. `@media print`'te yükseklik ve taşma serbest.
- T10 `backdrop-filter`: YE'de `.topbar`, `.panel`, `.category-bar` için kapalı (içindeki fixed menüyü kaydırıyor).
- T11 ÖNBELLEK: `index.html` ve `admin.html`'de bütün `/assets/*.css|js` adresleri `?v=<package.json sürümü>` taşır; eşitliği bir test tutar; `tools/patch-bundle.mjs`, `tools/release.mjs`, sürüm yükseltme adımı ve index.html'i okuyan testler uyarlanır. Yoksa güncellemeden sonra tarayıcının Geri düğmesi yeni / eski karışık sayfa açıyor (F §5).
- T12 `subgrid` kullanılır (A §5.1); `@supports not (grid-template-rows: subgrid)` için yedek: sayfa seçici + sekmeler tablonun üstünde ayrı satır.

## 2. Yerler (kaplar: `HOF.home.slot(ad)`)
| Kap | Nerede | İçinde |
| --- | --- | --- |
| `top` | `.topbar` içinde, `.top-actions`'tan önce | `#hof-company` + `#hof-company-warn`, tarih ve saat (hof düğümü; React'inki gizli), Kutuları Küçült, boşluk, `#hof-search`, Rapor Al, + Yeni. Zil React'in `.top-actions`'ında, en sağda |
| `strip` | `.welcome-row`'dan hemen sonra, koyu alan | `.hof-payment-promises` |
| `pages` | `.content-wrap` ızgarasında tablo kartının başlık satırı (`.panel-heading` DIŞINDA; serbest sayfada başlık gizleniyor) | `#hof-pages`: seçici düğme + açılan kutu |
| `foot` | `.cases-panel` içinde, `#hof-pager` ile aynı satır | `#hof-summary` |
| `side-tabs`, `side-panels` | `.workspace-grid`'in hof çocukları | sekme şeridi; Bugün, Görevler, Başlarken panelleri. Kart Özeti = `.detail-panel`, yalnız gizlenir |
Sol menü: 104 px, `#hof-sidecard` içi; Ayarlar (`#hof-side-settings`) DOM'da son kalemden sonra, `.hof-user`'dan önce. `.main-shell` boşluğu aynı değişkenden.
`#hof-pulse` bugünkü yerinde (`.welcome-row`) kalır; Rapor Al ve küçült düğmesi `top`'a çizilir (`data-pulse` aynı), küçültülmüşken `.hof-pulse-mini` tek satır görünür.

## 3. Raporlardaki sorulara kararlar
- K1 Sağda açık gelen sekme KART ÖZETİ; satır seçilince, Kayda Git'te, `HOF.revealRecord`'da kendiliğinden ona dönülür. Excel yokken Başlarken (yalnız gösterilmesi gereken yöneticide). Kaydedilmemiş not sekme değişince durur.
- K2 Sayfa listesi açılır kutuda: sayfalar (seç, adını değiştir, sil), + Sayfa (Excel, Google Sheets, Boş), senkron durumu ve kaynak bilgisi (React kartından okunup yazılır), Başlıkları Düzenle. Testte ortak yardımcı.
- K3 Kullanıcı menüsü `.hof-user` içinde kalır, `position: fixed` açılır; açma düğmesi `renderUser` HTML'inde, açık sınıfı `.hof-user`'ın kendisinde. ≤ 720'de menünün içinde satır olarak durur (transform).
- K4 HİÇBİR KALEM KAYBOLMAZ: yeri olmayan başlıklar değiştirilmişse görünür (GECIS-PLANI §3c); değiştirilmemişken de düzenlenebilir: Başlıkları Düzenle › Sayfa Başlığı, Sekmeler Başlığı, Tablo Başlığı, Tablo Açıklaması (yalnız `profile.manage`); aynı düzenleyici, konumu düğmeden. Sayfa seçicinin yazısı Sayfa Başlığı'dır.
- K5 Yeni Kayıt en sağda: DOM sırası da değişir (Tab sırası görünenle aynı).
- K6 Arama ipucu metni sektörden gelir, değişmez; dar yerde … ile kısalır. Zemin rengi bugünkü.
- K7 Ayarlar kullanıcı düğmesinin üstünde.
- K8 KUTULARIN YAZISI bugünkü `tiles()` metni, koşullu satırları ve açıklaması (title) AYNEN; yalnız görünüş değişir. Kuruş küçük punto kalır. Çizimdeki "2 banka hesabı", "Perşembe" KONMAZ (yanıtta yok). Üç yeni kutu E §3.3 yazılarıyla; Taksitler'in büyük sayısı "Geciken"dir. Sayı gelene kadar "…", gelmezse "—", asla 0.
- K9 Yeni istek yalnız `invoices?tab=sale&pay=open&limit=1`, kutular ve rozetlerden SONRA, arka planda, yalnız `overview.card` ve kutular açıkken; gerisi rozet yanıtlarından paylaşılır. `overview.invoices.openSale` KULLANILMAZ (taksitli faturayı saymıyor).
- K10 Yeni kutu, pencereyi TEMİZ süzgeçle açar (Fatura, Taksitler); böylece kutudaki sayı = penceredeki sayı. Menüden açılış bugünkü gibi (süzgeç hatırlanır).
- K11 "+ YENİ" bugün YOK, yeni düğmedir (plandaki "Aynı" yanlıştı). İçindekiler: Hızlı Arama'da bugün kayıtlı olan yeni kayıt işleri (Yeni Kayıt, Yeni Cari, Yeni Fatura, Yeni Taksit Kartı, Yeni Çek / Senet, Görev Ata …), aynı `run`, aynı yetki. Yeni iş yazılmaz. Boş kalırsa düğme çıkmaz.
- K12 Rapor Al bugünkü kuralla yalnız Anlık Durum'u görende.
- K13 `priority-banner` ("… içinde ödeme günü olan kayıtlar") koşulu oluşunca tablonun üstünde ince satır; kaybolmaz.
- K14 Bugün sekmesi: takvimin (`HOF.dues.data`) gecikmiş + bugün + yaklaşan kalemleri ve son tarihler; tıklanınca pil kartıyla aynı `actions`. Sınırlı çizim + "Daha Fazla Göster". Sınıfı ayrı. Sayısı "bugün" kalemi. Görevler: Bana Atananlar; tıklanınca görev penceresi.
- K15 Belge araçları: dururken "…", üstüne gelince / odakta bugünkü dört düğme (aynı düğmeler, menü yok).
- K16 Tablo süsleri yalnız `td` özniteliği / stil değişkeniyle (hof-chips düzeni), metne dokunmadan: durum hapı (`data-tone`), Ödenen çubuğu ve kartın Toplam / Ödenen / Kalan şeridi yalnız kolonların anlamı bugünkü çözümlemede KESİNSE. Yeni sayı yazılmaz, hücredeki yazı gösterilir. Kart alanları (kalemler dahil) eksiltilmez.
- K17 F3 (durum noktasının hep gri olması) bu pakette düzelir. `#hof-missing-note` ↔ `.hof-case-actions` döngüsü düzelir: not, düğme satırının altında.
- K18 Lisans şeridi bugün ALT ORTADA (plan "en üst" diyordu); yeri aynı, görününce ekranın altında yüksekliği kadar yer ayrılır, tablonun alt satırını örtmez.
- K19 Yönetici olmayan: `.welcome-row` yok, tablo yukarı gelir (S-256-F2c = A).
- K20 DAR EKRAN: ≥ 1280 çizim · 1100–1279 kutular iki satır, kart 360–400 · 721–1099 aynı dar menü, tek sütun, sayfa kayar, kart altta, satıra basınca karta kayma (hof-table.js:503 sınırı) korunur · ≤ 720 çekmece menü, kutular ikili, ZİL VE ARAMA GÖRÜNÜR. Yüksek karşıtlıkta kutularda çerçeve.
- K21 Üst satırdaki Hızlı Arama kutusunun içi beyaz, yazısı koyu (S-256-F2d; çizimdeki koyu kutunun yerine geçer). Şirket kutusu koyu kalır.
- K22 (G raporu, 26.12.2026) Tablo aramasının kısayol bilgisi kutunun ipucundadır; "Yenile" şeridi altta, ekran onun yüksekliği kadar yukarıda biter; Mesajlar ≥ 1100'de üst satırın altında ve yalnız sağ kartın yerinde açılır (Rapor Al, + Yeni, zil, tablo kullanılabilir); ekrana dosya sürüklenince Kart Özeti öne gelir.
- K23 Zilden ✕ ile kaldırılan son tarih "Bugün" sekmesinde de görünmez (Geri Al ile döner); takvim kalemleri bundan etkilenmez. BAŞ MİMAR KARARI: kişi aynı işi bir kez kaldırır.
- K24 Excel yüklenmemiş ofiste kutular bugünkü gibi çıkmaz (D raporu 4): Anlık Durum'un bugünkü koşulu değişmez.

## 4. Paketler
| Paket | Kapsam | Dosyalar (ağırlık) | Koşul |
| --- | --- | --- | --- |
| Y1 İskelet | T1–T12; kaplar; bütün yerleştiricilerin hedefi; ızgara, kaydırma ve komşuları; dar ekran; Excel'siz ekranın iskeleti; `?v`; K13, K17 (ikinci yarı), K18, K19. `hof-home.css` bölümleri (`/* == Y2 … == */`) hazır açılır | hof-home.*, index / admin.html, companies, overview, insight, promises, sessions, sources, table, colops, export | önce, tek başına |
| Y2 Sol menü ve üst satır | marka, 13 / 14 kalem, rozet, simgeler, Ayarlar, kullanıcı menüsü, şirket, tarih, arama, + Yeni | workspace, companies, palette | Y1 sonrası, paralel |
| Y3 Kutular ve takvim | sekiz kutu, küçültme, Rapor Al, takvim şeridi, K8–K10 | overview, promises, invoices ve plans'ın yalnız `open` işlevi | paralel |
| Y4 Tablo | sayfa seçici kutusu, sekmeler, alt tablolar, araçlar, süzgeç şeridi, süsler, alt satır, serbest sayfa, K4, K5, K6 | sessions, tabs, sections, export, chips, insight (başlıklar), free | paralel |
| Y5 Sağ panel | sekmeler, Bugün, Görevler, Başlarken, kart görünümü, belgeler, K14–K16 | getting-started, documents, workspace (kart), promises (`HOF.dues`) | paralel |
| Y6 Testler | beklentisi değişen e2e'ler (C §2, §4) nedeniyle; yeni `senaryo-ana-ekran-256.mjs`; sayım karşılaştırması; ci.yml / release.yml / package.json listeleri | test/, .github | Y2–Y5 birleşince |
| Y7 Kılavuz ve sürüm | kılavuz metni, ekran resimleri, PDF, CHANGELOG, 2.5.6-DEGISIKLIKLER, sürüm no | docs/, client/kilavuz | Y6 ile |

## 5. Her paketin bitti ölçüsü
Kendi alanının sayımı (`ana-ekran-sayim.mjs`) 2.5.5'e karşı eksik 0; çizimle yan yana ekran görüntüsü (1920, 1536, 1366 × 768, 1280 × 600, 1093 × 614, 768, 390); dokunduğu senaryolar; sayfa hatası 0; `npm run check`; boşta gözlemci 0 tur; `git diff v2.5.5 -- server` boş.
