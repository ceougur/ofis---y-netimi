# C — Ekran testlerinin ana ekrana bağımlılığı (taban v2.5.5 = 829b13f76)

Yollar `test/e2e/` içindir; `s-X` = `senaryo-X.mjs`. Süre: GitHub CI koşusu 51833065611 (829b13f76, yeşil), adım başına.
UYARLAMA: **AYNEN** = test değişmez, düzen ona uyar · **DEĞİŞİR** = onaylı çizim beklentiyi gerçekten değiştiriyor · **KARAR** = çizim ile bugünkü davranış çelişiyor, mimar seçer.

## 1. Sonuç
- 217 e2e dosyası tarandı (satır taraması; yalnız ilgili bölümler okundu). CI'nin e2e işi 171 dosya koşar, 46'sı CI dışında (içlerinde yardımcılar da var).
- 122 dosyanın ana ekranla tek bağı `#hof-sidecard` görünür olsun ve `[data-action=…]` tıklansın. Bu iki seçici durursa hepsi AYNEN geçmeli. 25 dosyada aranan seçicilerin hiçbiri yok; 70 dosyada daha derin bağ var (ek §8).
- Koda başlamadan karar isteyen yedi yer (§2). En pahalısı: sağ panelin AÇIK gelen sekmesi. Kart Özeti açık gelmezse 14 masaüstü dosyasındaki kart tıklamaları düşer.
- `s-210, 211, 214, 217, 218, tablodan-aktar, is-akisi-248, d5-devir-252, ui-ux-217` CI'de YOK. CI yeşili bunları kapsamaz, elle koşulur.

## 2. Mimar kararı isteyen yedi yer
| # | Konu | Dayanak | Öneri |
| --- | --- | --- | --- |
| K1 | Sağ panelde açık sekme. "Başlarken" ya da "Bugün" açık gelirse `.hof-case-actions`, `#hof-documents`, `#hof-activity`, `.note-section` gizli kalır, tıklama zaman aşımına düşer | run:489–702, 863; s-iz5:183–278; s-wa-resim:328–498; s-dokunmadan-genel:189–710 | Tablo varken varsayılan KART ÖZETİ; satır seçilince, `HOF.revealRecord` ve Kayda Git'te kendiliğinden Kart Özeti'ne dönülür |
| K2 | Sayfa listesi açılır menüye girince `[data-add]`, `[data-remove-page]`, `[data-rename]`, `.hof-page-pick` görünmez | 7 dosya, 23 satır: run:1185–1190, 1685–1687; s-217:419, 423, 484; s-iz1-sayfa:131–133, 179; s-kayit-bag-31e:255–256; s-cari-243:539; s-d5t2-yenile:239, 306; ui-ux:145, 162, 222, 229. Ayrıca s-225:183–185 (öğeyi alıp tıklar) | DEĞİŞİR (bir tık fazla). Tek ortak yardımcı `sayfaMenusunuAc(page)`; açık sayfanın `.hof-page.is-current .hof-page-pick` düğmesi seçicinin görünen yüzü olursa salt bekleyen satırlar AYNEN geçer |
| K3 | Kullanıcı menüsü bir tık içeri girer | run:1202 (logout), s-dokunmadan-genel:652, 718 (profile), baslarken:88 (gettingStarted, `force: true`), s-211:595 | DEĞİŞİR; ortak yardımcı `kullaniciMenusu(page, eylem)`. Menü DOM'da `#hof-sidecard` İÇİNDE kalmalı: tıklama dinleyicisi oraya bağlı (`hof-getting-started.js:221`, `hof-workspace.js` card dinleyicisi) |
| K4 | Değiştirilmemiş "Sekmeler Başlığı"nın kalemi. Plan §3c "değiştirilmişse görünür" diyor; değiştirilmemişse kalem de yok, yönetici İLK KEZ adlandıramaz | s-dokunmadan-genel:458–471 (`page.title`, `categories.title` "ad verilmemiş" hâli) | Kalem değiştirilmemiş başlıkta da ulaşılabilir kalsın (ör. sekme satırına gelince). Yoksa bir iş kaybolur (Ş8) |
| K5 | "Yeni Kayıt"ın yeri. Bugün Dışa Aktar'ın hemen SOLUNDA; çizimde en SAĞDA | run:465–466; s-ekran-254:306 (`new, export, health, Yenile, density`) | İkisi de DOM sırasını okur. Yalnız CSS `order` ile çizim tutar ve test geçer, ama Tab sırası görünenden ayrılır. Ya DOM da değişsin (DEĞİŞİR, iki satır) ya bugünkü sıra kalsın |
| K6 | Arama kutusu. Çizim başlık satırına alıp kısaltıyor | s-210:108–121: kutu `.toolbar`ın > %90'ı, ipucu yazısı KESİLMEZ, zemin rgb(233,245,238); run:258–270 ipucu metni "Dosya no, borçlu veya telefon ara…" | Metin sektörden gelir, "Tabloda ara…" değil. İpucu sığmıyorsa DEĞİŞİR; renk ve metin AYNEN |
| K7 | Ayarlar ile kullanıcı düğmesinin sırası. Çizimde Ayarlar kullanıcının ÜSTÜNDE | s-211:187–200 (Ayarlar `.hof-user`ın altında, `.sidebar-bottom`ın üstünde) | DEĞİŞİR. `.sidebar-bottom` display:none olursa kutusu 0 okunur, test o yüzden de düşer |

## 3. Gizleme biçimi testleri nasıl etkiler (DENENDİ: Playwright, ayrı sayfada, çıkış 0)
| Gizleme | click | click force | waitForSelector | `$eval` ile click() |
| --- | --- | --- | --- | --- |
| display:none | düşer | düşer | düşer | çalışır |
| visibility:hidden | düşer | "tamam" der, HİÇBİR ŞEY çalışmaz | düşer | çalışır |
| opacity:0 | çalışır | çalışır | geçer | çalışır |
| opacity:0 + pointer-events:none, clip-path | düşer | "tamam" der, çalışmaz | geçer | çalışır |
| ekran dışı | düşer | düşer | geçer | çalışır |

Sonuç: üstüne gelince çıkan düğmeler (belge araçları, kalemler) opacity ile gizlenirse testler AYNEN geçer. Kapalı menü display:none olsun; `baslarken:88`in force'u böylece sessizce geçmez, açıkça düşer.

## 4. Kırılabilecek adımlar
| Dosya:satır | Seçici / beklenti | Neden kırılır | Koruduğu davranış | Uyarlama |
| --- | --- | --- | --- | --- |
| **ANLIK DURUM** run:793–794 | `#hof-pulse .hof-pulse-tile` = `cash,bank,stock,receivable,payable` | Üç yeni kutu ve yeni sıra | Kutu listesi, Kasa ile Banka ayrı | DEĞİŞİR: sekiz ad, yeni sıra |
| run:796–820 | `[data-pulse-go] .hof-pulse-value` | Ad / sınıf değişirse | Çek ve tahsilat kutuya canlı yansır | AYNEN |
| run:827, 853–859 | `#hof-pulse [data-pulse=report/toggle]`, `.is-collapsed .hof-pulse-mini` | Çizimde ikisi üst satırda, kutuların dışında | Rapor Al; küçültme hatırlanır | AYNEN: düğmeler DOM'da `#hof-pulse` içinde kalır, CSS ile yerleşir |
| run:338–346; s-210:117–119 | `.welcome-row #hof-pulse`; ortalı (fark ≤ 40 px) | Kutu başka kaba taşınırsa | Eski özet bloğu görünmez | AYNEN |
| s-banka-210:2461–2477, 2666; s-banka-210-temel:643; s-217:236; s-supheli-230:271; s-alacak-nedeni-255:139; s-bkt3-canli:125, 149, 220, 334; s-d5t3-b5:143–145 | Kutunun adı, title'ı, alt satırları ("Eksi stok: 1 ürün", "çek vadesi geçmiş ya da 7 gün içinde", `[data-pulse-bank]`, `[data-overview-doubtful]`) | Çizim alt metni kısaltıyor ("Bugün giren 12.500") | Kutudaki para bilgisi | AYNEN: bugünkü alt metin kalır, çizimin kısa metni alınmaz (Ş8) |
| s-cari-243:504–511 | "Toplam Borç" 1280 ve 1366'da kesilmez | Sekiz kutu dar kalır | Ad okunur | AYNEN |
| **TAHSİLAT TAKVİMİ** run:1328–1366; s-tablodan-aktar:82–90, 157–160; s-210:364–376; s-gider-odemesi-255:394 | Kapsamsız `.hof-payment-pill:not([aria-hidden])`, SAYISI ve İLKİ | "Bugün" sekmesi aynı sınıfı kullanırsa sayı ikiye katlanır | Tahsilat girilince kalem düşer | AYNEN: "Bugün" kartları AYRI sınıf taşır |
| s-serit-sira-245:82–100; s-pil-karti-245:153–173, 489, 571; s-kayit-tahsilat-244:136–162; s-kilit3-takvim:56–65; s-cari-vade-245:87–90; hiz-243:82–111 | `.hof-payment-promises .hof-payment-pill` görünür; 40 pil, "ilk 40", gün ve ad sırası; şerit yeniden çizilmez | Şerit kalkar ya da yalnız sayı kalırsa | Takvimin içeriği ve sırası | AYNEN: tek satır şeritte piller durur (çizimde de duruyor) |
| run:1329–1330 | "2 gecikmiş", "4 bugün/bu ay" | Çizimde "3 bugün" | Aylık ücret "bu ay" sayılır | AYNEN: metin kısaltılmaz |
| ui-ux:148–158, 165 | 3 sn'de ≤ 4 DOM değişimi, şerit aynı düğüm; `-viewport` hover | Yeni betik düğümleri her karede taşırsa | Titreme yok | AYNEN |
| **SEKME / TABLO BAŞLIĞI** run:198–200, 399–417, 1751; s-ekran-254:145, 251 | `.category-bar .category-tab`, `.active`, `title`, "Aktif 26" | Sekmeler çizimde tablonun içinde | Sekme sayısı ve geçişi | AYNEN: React düğümü yerinde, CSS ile konur |
| s-ekran-254:213–274 (13, 14, 15) | Tek sekmede kutu gizli, ad `.hof-tab-single` ile başlıkta; Sayfalar → tablo ≤ 40 px | Çizimde sayfa seçici ve sekme aynı satırda | Tek sekmede ad ve kalem kaybolmaz | DEĞİŞİR: ölçü yeni düzene göre; "ad ve kalem görünür, sunucuya yazılır" kısmı AYNEN |
| s-ekran-254:166, 205–211, 287 | ANLIK DURUM → takvim 18 px; özet varken 76 px | Özet kartları tablonun altına iniyor | Boşluk ve sıra | DEĞİŞİR: 76 kalkar, tek aralık |
| s-ekran-254:283–286, 336–358 | Özet kartı 36–50 px, tek satır; 390'da ad ≥ 60 px | Alt satır daha ince | Kart okunur, tutar kesilmez | Yükseklik DEĞİŞİR; "kesilmez, taşmaz" AYNEN |
| s-ekran-254:462–474 | Sekme geçişinde zıplama yok; boş özet satırı 44 px yer tutar | Özet artık tablonun üstünde değil | Zıplamaz | "0 px kaydı" AYNEN; 44 px DEĞİŞİR |
| s-ekran-254:297–320 | Beş düğme 34 px, aynı hiza, `border-radius` 10 px, komşusuyla aynı yazı | Yeni stil | Ders 57 | AYNEN: yeni düzende de 34 px / 10 px |
| s-ekran-254:361–400 (27) | 1366, 1536, 1904, 480 px'te `.panel-title` kesilmez, Dışa Aktar simge olur, sınıf durulur | Çizimde tablo adı yazılmıyor | Ad ile düğmeler çakışmaz | DEĞİŞİR: "seçici ve açık sekme adı kesilmez" diye yeniden yazılır |
| run:365, 401; run:377 | `.panel-title`, `.panel-meta` metni | Düğüm kalkarsa | Başlık = açık sekme | AYNEN: düğüm gizli de olsa DOM'da kalır |
| run:310, 321, 957; s-ekran-254:437 | `#hof-summary [data-kpi]` tıklanır, görünür | Altta çakışma | Kart ayrıntı açar | AYNEN |
| run:391–395; run:1320–1325 | `#hof-pager button`, `.cases-panel .hof-density` | — | Sayfalama, sık görünüm | AYNEN |
| run:285–305 | `.hof-col-grip` elementFromPoint ile kavranır | Yapışkan başlık ya da alt çubuk örterse | Kolon genişliği hatırlanır | AYNEN |
| run:445 | Seçili satır rgb(226, 240, 231), 4 px inset | Yeni palet | Seçili satır ayrılır | AYNEN: renk korunur |
| s-cari-243:487–493 | 1366'da tablo yana kaymaz | Sağ panel geniş kalırsa | Dizüstünde tablo sığar | AYNEN; kodda ölçülmeli |
| s-cari-243:528–547 | Geç gelen sayfa listesi: kayma < 0,005 | Seçici sonradan gelip sekmeleri iter | Tablo itilmez | AYNEN: seçiciye yer ayrılır |
| **KART** run:1587; s-wa-resim:498 | `li[data-kind=image/pdf] .hof-mini[data-doc-view]` doğrudan tıklanır | Çizimde resmin işleri "…" içinde | Önizleme tek tık | AYNEN: araçlar opacity ile üstüne gelince çıkar |
| s-wa-resim:187–188, 298, 328, 450, 698 | "Seç: ad", "3 Resim Seçili", Seçimi Temizle, `.hof-doc-more` | Seçimi Temizle çizimde yok | Ş7 | AYNEN (plan §3a) |
| s-g1-kart-253:443–487; run:673–702; s-214:261–266 | `#hof-case-plan` görünür, düğme odağı geri gelir | Sekme arkasında kalırsa | Karttan taksit tahsilatı | AYNEN |
| s-dokunmadan-genel:954–958; s-kucuk-255:619–628, 758–767; run:863 | `.note-section textarea`, `.save-note` | Sekme değişince kaybolursa | Not kaydı | AYNEN; kaydedilmemiş not sekme geçişinde durur |
| run:1499–1500; s-sutun-sirasi:72–74, 264; s-dokunmadan-genel:388–390 | `.dynamic-detail-grid > div`, `.detail-title` kalemi | Kart yeniden çizilirse | Kolon sırası, Kayıt Adı | AYNEN |
| **SOL MENÜ / ÜST SATIR** s-iz5-230:118–123 | Arama kutusu menünün hemen üstünde, `.sidebar` içinde | Çizimde üst satırda | Arama bulunur | DEĞİŞİR: "üst satırda, görünür" |
| s-221:108–112 | `#hof-company` sonrası öğe `#hof-company-warn` | Şirket üst satıra çıkıyor | Uyarı kutunun altında | AYNEN: ikisi birlikte taşınır |
| s-210:153–160; s-217:412–448; s-is-akisi:667–723; s-225:286–302 | Şirket menüsü ekranın içinde; `[data-toggle] / [data-pick] / [data-new]` | Taşma, üst katman | İki şirket, sınırda + Yeni Şirket yok | AYNEN |
| run:360–375; s-dokunmadan-genel:458 | `.topbar .page-title` üstüne gel, kaleme tıkla | Çizimde başlık yok, adı seçicide | Sayfa Başlığı değiştirilir | KARAR: `.page-title` düğümü seçicinin yazısı olursa AYNEN; değilse DEĞİŞİR |
| s-d5-devir-252:313–321, 344–352 | Arşivde `.sidebar` şeridin altında; `.topbar` üstü ≥ 40, metninde sayfa adı | Yeni sabit konumlar `body` boşluğunu ezerse | Arşiv şeridi hiçbir şeyi örtmez | AYNEN |
| 11 dosyada zil (ör. s-pil-karti:318, 519; guncelleme-gercek:111–112) | `.topbar .top-actions > .icon-button`, `.hof-bell-badge` | İkinci `.icon-button` önce gelirse yanlış düğme | Bildirim listesi | AYNEN: `.top-actions` doğrudan çocuğu tek simge düğmesi zil |
| run:350–357; s-tablodan-aktar:72 | `.brand-subtitle` ilk metin düğümü | Metin sarmalanırsa | Alt başlık | AYNEN: "…" yalnız CSS ile |
| run:201–202, 967–982; s-211:144, 412; s-215:139–143; s-ekran-254:608, 615 | `.hof-side-text` tam ad, menü sırası, `.hof-sidecard-edit` | Kısaltılmış ad metne yazılırsa | Ad değiştirme, finans sırası | AYNEN |
| s-217:452 | `.sync-card .hof-company-line` metni | Kart kalkarsa | Hangi şirket açık | AYNEN (gizli de okunur) |
| s-cari-243:472–486 | İlk Tab "Tabloya Atla"; takvim tek durak | Menü / seçici araya girerse | Klavye | AYNEN |
| s-cari-243:513–520; s-ekran-254:501–506; run:957–960; s-210:264–270 | Personelde ilk bölüm ≤ 40 px, `.welcome-row` display none | Koyu üst alan boş kalırsa | Boş alan yok | AYNEN (S-256-F2c'nin A şıkkıyla uyumlu) |
| s-211:228 | `mouse.click(600, 60)` "boş yer" sayılır | Yeni düzende orada kutu olabilir, pencere açılır | Arama odağı | DEĞİŞİR: boş alan seçiciyle bulunur |
| ui-ux:52–100 | Her ekranda taşma, kırpılan yazı, ≥ 22 px düğme, küçük yazı kontrastı ≥ 3:1 | Renkli kutular, ince alt satır | Okunurluk | AYNEN |
| **BAŞLARKEN** baslarken:111–130 | Boş ofiste `#hof-getting-started`, `#hof-start`in ilk çocuğu | Sağ sekmeye taşınıyor | İlk adımlar görünür | Konum DEĞİŞİR; tek kimlik kalır (iki kopya olmaz), adım ve sayılar AYNEN |
| s-222:202–208, 216–238 | 10 kayıtta fatura ≤ 7, taksit ≤ 7, toplam ≤ 50 istek; Başlarken 1–6 | Üç yeni kutu ayrı istek atarsa; Başlarken hep ekranda | Yük birleştirilir | AYNEN: kutular yeni istek atmaz, var olan özet yanıtından beslenir |
| s-d5t2-devirsiz:145–152, 246 (CI dışı) | `#hof-company`, `.hof-pages-add` HTML'i eski kodla AYNI | Düğme yeniden yazılırsa | Devirsiz dosyada ekran değişmez | AYNEN: düğüm taşınır, HTML'i değişmez |

## 5. Ana ekranın kaynağını okuyan birim testleri (`test/`)
| Dosya:satır | Kural | Etki |
| --- | --- | --- |
| yetki-gorunurluk:15–27 | hof-*.js'teki her `data-requires` için kural **hof-ui.css**'te | Yeni kutunun yetkisi oraya yazılır, ayrı CSS dosyası yetmez |
| banka-210-arayuz:45–72 | `SIDE_ITEMS` sırası, Banka Taksitler'in altında; hof-bank.js, hof-overview.js'ten önce | Menü listesi taşınmaz |
| tyk-birlesik8-ekranlar-250:285–296 | index.html'deki betikte `plan.totals.remaining` / `plan.next` geçerse dosya listede olmalı | Taksit kutusu bu alanları okursa liste değişir |
| duzenleme-pencereleri:20–33 | Dosya başına PUT / PATCH sayısı | Kod dosyadan dosyaya taşınırsa `fixtures/duzenleme-*.mjs` değişir |
| kalan-metin-246:113–147; takvim-pil-kaynak:82–147 | hof-overview, hof-promises, hof-alerts metinleri ve kaynak dalları; paket adı index.html ile aynı | "Bugün" sekmesi `HOF.dues.actions` kullanır, kendi dalını yazmaz |
| kapi-para-245:374–391 | Kartta ve CSS'te `data-case-action="payment"` YOK | Kart düğmeleri yeniden yazılırsa dikkat |
| personel-ozluk-244:64–69; hof-xslt-255:83–86; wa-resim-254:42–50 | reports.staff kuralı; betik sırası; ana sayfa güvenlik satırı | AYNEN |
| static:13–22 | Satır içi betik yok, CSP `script-src 'self'` | Yeni kod ayrı dosyada |
| yazim-duzeni:155–205 | Bütün hof-*.js ve React paketi | Yeni adlar Büyük Harfle |
| form-izolasyon:13 | `hof-[a-z-]+.js` adları taranır | Dosya adında rakam olursa taranmaz |

## 6. CI düzeni ve süre
| İş | Süre (dk) | Ne koşar |
| --- | --- | --- |
| Uçtan uca (Chromium) | 163 | Bütün e2e TEK işte, sırayla: 171 dosya |
| Test, Windows (4 iş) | 143 / 121 / 135 / 100 | npm test, 2 parça × Node 22 / 24 |
| Test, Linux (4 iş) | 67 / 64 / 42 / 45 | aynı |
| Muhasebe Kâhini Mutasyon / Bağımsız Kâhinler | 105 / 32 | |
| Yayımla: Testler (Ekran) / (Birim) | 175 / 93 | release.yml aynı e2e listesini ayrıca koşar |

240 dakika sınırına e2e işinde 77, yayının ekran işinde 65 dakika var. Yeni senaryolar toplamı 60 dakikayı aşacaksa iş bölünmeli.
En uzun e2e dosyaları (sn): dokunmadan-para 484, suzgec-tarih-yazim 471, dokunmadan-fatura 444, dokunmadan-genel 334, banka-210 272, izt 253, guncelleme-gercek 239, kucuk-255 219.

## 7. Yeni dosya eklenince değişen listeler
| Eklenen | Elle değişir | Kendiliğinden girer |
| --- | --- | --- |
| `client/assets/hof-….js / .css` | `client/index.html` (sıra: hof-core, auth, boot önce; hof-overview'dan veri okuyan ondan sonra) | Statik sunum (`server/lib/static.mjs`: HTML no-store, öbürleri no-cache + ETag; izin listesi yok), `tools/package.mjs` (client klasörü bütün), `npm run check`, yazım, yetki, form taramaları |
| `test/*.test.mjs` | yok | npm test deseni ve iki parça (`tools/test-parca.mjs`) |
| `test/e2e/*.mjs` | (1) package.json `test:…` (2) ci.yml'de `kanit.mjs kos e2e-…` adımı (3) kapının `--beklenen` listesi (4) release.yml'de `npm run test:…`, bir kez. Denetim: ci-kapi-listesi:39–47, 65–70, 83–97 | check-syntax, platform-tasinabilirlik, lisans-servisi-izolasyonu |
| Programı açan betik | `HUKUK_LICENSE_URL=http://127.0.0.1:9` ya da `enforce: false` | — |
| Yalnız belge yolu | `tools/kanit.mjs` BELGE_YOLLARI ile ci.yml `paths-ignore` birlikte (kanit-araci:290–294) | — |

Kılavuz da komşudur: `test:kilavuz-metin` (144 sn) `docs/kilavuz/ekran-banka.mjs`i koşar, `#hof-pulse`a bağlıdır (:576–584). Ana ekranı gösteren resimler (k04, k05, k10, k19, k25) ve "Sol menü", "Sayfalar şeridi (ortada)", "Kullanıcı kartı" anlatımı eskir; PDF yeniden üretilir (ders 42).

## 8. En riskli 40 senaryo (koşma sırası)
D = beklentisi değişecek, A = aynen geçmeli. "CI dışı" elle koşulur.
| Sıra | Senaryo | sn | Neden |
| --- | --- | --- | --- |
| 1 | run.mjs | 135 | D: her bölgeye dokunur; kutu listesi, sayfa menüsü, çıkış |
| 2 | senaryo-ekran-254 | 120 | D: piksel ölçüleri, başlık satırı |
| 3 | senaryo-211 | CI dışı | D: Ayarlar yeri, menü, (600, 60) tıklaması |
| 4 | senaryo-210 | CI dışı | D: arama kutusu payı, ortalama, şirket menüsü |
| 5 | senaryo-dokunmadan-genel | 334 | D: profil, başlık kalemleri, not, serbest sayfa |
| 6 | senaryo-iz5-230 | 32 | D: arama yeri; İşlem Geçmişi'nin tamamı |
| 7 | baslarken-244 | 19 | D: listenin yeri, menü girişi |
| 8 | senaryo-217 | CI dışı | D: şirket seçici, sayfa menüsü |
| 9 | senaryo-iz1-sayfa | 18 | D: sayfa ekle / sil, üç pencere |
| 10 | senaryo-225 | 28 | D: açık sayfadan silme, sekme kalemi |
| 11 | senaryo-kayit-bag-31e | 47 | D: sayfa silme, Ayarlar |
| 12 | ui-ux-217 | CI dışı | D: sayfa menüsü; taşma, kontrast, titreme |
| 13 | senaryo-cari-243 | 58 | A: Tab sırası, kayma, 1366 sığma, kutu adı |
| 14 | senaryo-wa-resim-254 | 59 | A: Ş7 |
| 15 | senaryo-222 | 116 | A: istek sayısı sınırı |
| 16 | senaryo-pil-karti-245 | 29 | A: pil ve zil |
| 17 | senaryo-serit-sira-245 | 4 | A: 40 pil, sıra |
| 18 | senaryo-tablodan-aktar | CI dışı | A: ilk pil, İşlem Geçmişi |
| 19 | senaryo-kayit-tahsilat-244 | 17 | A: pilden tahsilat |
| 20 | hiz-243-arka-plan | 13 | A: şerit yeniden çizilmez |
| 21 | senaryo-sutun-sirasi-254 | 90 | A: kart kolonları, Kayıt Adı |
| 22 | senaryo-g1-kart-253 | 61 | A: karttan taksit |
| 23 | senaryo-kart-iade-gecmis-250 | 12 | A: İşlem Geçmişi |
| 24 | senaryo-form-izolasyon-243 | 198 | A: kart, Yeni Kayıt, dar ekranda Dışa Aktar |
| 25 | senaryo-kucuk-255 | 219 | A: not kutusu, silme düğmesi |
| 26 | senaryo-dokunmadan-para | 484 | A: İşlem Geçmişi'nden düzeltme |
| 27 | senaryo-d5-devir-252 | CI dışı | A: arşivde üst satır |
| 28 | senaryo-221 | 5 | A: şirket uyarısı |
| 29 | senaryo-is-akisi-248 | CI dışı | A: iki şirkette günlük iş |
| 30 | senaryo-d5t2-yenile | 36 | D: arşivde sayfa listesi |
| 31 | senaryo-banka-210 | 272 | A: Gerçek Banka kutusu |
| 32 | senaryo-bkt3-canli-yukleme-252 | 123 | A: kutu canlı yenilenir |
| 33 | senaryo-alacak-nedeni-255 | 34 | A: Toplam Borç alt satırı |
| 34 | senaryo-214 | CI dışı | A: yavaş yazım, odak dönüşü |
| 35 | senaryo-215 | CI dışı | A: menü sırası |
| 36 | senaryo-supheli-230 | 36 | A: Şüpheli Alacak satırı |
| 37 | senaryo-gider-odemesi-255 | 82 | A: pil, zil |
| 38 | senaryo-ui251-gorunum | 38 | A: 390 px'te menü ekran dışında |
| 39 | guncelleme-gercek | 239 | A: eski sekme yeni sunucuyla, zil |
| 40 | kilavuz-metin (`docs/kilavuz/ekran-banka.mjs`) | 144 | A: ekrandaki adlar kılavuzla aynı |

Kalan derin bağlı dosyalar: s-cari-vade-245, s-kilit3-takvim-252, s-d5t3-b5, s-banka-210-temel, s-banka-210b, s-225-uyari, s-220, s-218, s-maliyet-246, s-acilis-olabilir-250, e2e-not-yaris, banka-210-analiz-yaris, s-d5t2-devirsiz, zil-oku; yalnız ana tabloya 1–3 satırla dokunan 15 dosya daha (s-212, 213, 219, 225-yaris, bkt2-canli, bkt2-rapor-merkezi, c7bt-ayni-ad, d4a11-rapor-merkezi, grup-raporu, mali-tablo-255, mi1, mi2, s223, s231, whatsapp).
Yanlış alarm: s-mobil-247, s-mobil-ozet-247, s-mobil-yazma-247 kendi sayfasını (`client/mobil`) sınar, s-ekstre-ayrinti-245 rapor içidir; ana ekrana bağlı değiller.

## 9. Denenmeyen / okunmayan
- Yeni düzenin kodu yok; hiçbir senaryo yeni ekranda KOŞULMADI. "Kırılır" yargıları seçicinin okunmasına ve onaylı çizime dayanır.
- Çalıştırılan tek deneme §3'tür. Süreler tek koşudan; CI dışı senaryoların süresi bilinmiyor.
- 122 "yalnız menü" dosyasının içi baştan sona okunmadı; ana ekran seçicileri desenle arandı. Değişkenle kurulan seçici kaçmış olabilir.
- Uzun satırlar kesilerek okundu; §4'teki satır aralıkları adımın yerini gösterir, her satır tek tek incelenmedi.
- windows.yml, uzun-dogrulama.yml ve test/ altındaki sunucu testlerinin özet yanıtına (overview) bağımlılığı incelenmedi.

## 10. SONRAKİ SÜRÜME
- CI dışındaki arayüz senaryolarının (210–218, tablodan-aktar, is-akisi-248) CI'ye alınması.
