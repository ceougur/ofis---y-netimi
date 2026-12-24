# İŞ EMRİ — 2.5.4 `ekran` paketi (ana ekran, Görevler, firma bilgisi sorusu)
Satır numaraları 2.5.3 programınındır (commit 1b62dd023). Kısaltma: insight = client/assets/hof-insight.js · workspace = client/assets/hof-workspace.js · css = client/assets/hof-ui.css · lisans = client/assets/hof-license.js.
Para, defter, veri tabanı ve göç YOK. Yeni sunucu ucu, yeni ayar anahtarı YOK.

## 1 KARARLAR
- **EK-5** (kullanıcı): "5- bu program arayüzü ile alakalı; ekran fotoğrafında X işareti yaptığım 2 kolonu kaldırmamız mümkün mü? çok yer kaplıyor ve pek bir işe yaramıyor. bağlı olduğu başka yerleri bozmadan ve sayfa kaldırılan kolonlar kadar yukarı kaydırılabilirmi, baş mimar şapkanla bak." İşaretli iki kart: 'Toplam …' ve 'Veri Sağlığı'.
- **EK-6** (kullanıcı): "6-sol menüde görevler ve görev ata 2 ayrı sekme olarak gereksiz oluyor, bunu görevler sekmesiyle birleştirelim istiyorum."
- **S-EK-SEKME = A, S-OM-BILGI = A** (kullanıcı: "Hepsinde öneri"): tek sekmeli tabloda 'Sheet Sekmeleri / Kategoriler' kutusu kalkar, sekme adı ve düzenleme düğmesi küçük olarak tablo başlığına geçer, ikinci sekme eklenince kutu döner. Firma bilgisi ilk açılışta da sorulur, 'Daha Sonra' ile geçilir, deneme boyunca 3 günde bir yinelenir.
- BAŞ MİMAR KARARLARI (kullanıcıya gösterildi): (a) kalan kartların HEPSİ (tutar, son tarih, durum, sorumlu, tür, olay tarihi; bugünkü gibi ilk ikisi) tek ince satıra iner, tıklayınca bugünkü pencere açılır. (b) Veri Sağlığı penceresi tablo başlığındaki küçük düğmeden açılır; herkes görür.
  (c) Rozet = açık sekmenin uyarı grupları + sayfanın Akıllı Denetim uyarıları. (d) 'Özet Kartları Raporu' Veri Sağlığı penceresinden açılır. (e) Sayfanın bir sekmesinde kart varsa ince satırın yeri öbür sekmelerde de durur. (f) Görev formu Görevler'in üstünde açılır; kaydedince yeni görev listede vurgulu. (g) Yeni düğmenin adı sabittir.

## 2 BUGÜN NASIL
- insight:521-534 `kpiCards`: başa `total`, sona `quality` ekler; arada `scope.cards.slice(0, 2)`. insight:536-576 `renderKpis`: veri yok / tablo çizilmemiş (541-544) ve açık sekme analizde yok (547-551) hâllerinde şeridi kaldırır; `HOF.onDom` her değişiklikte çağırır (1403-1406), bu yüzden imza (556, 565) olmadan yazılan her şey döngü kurar.
- insight:611-616 `openKpi("quality")` → `openQuality(scope.quality, key)`; `openKpi("total")` → `openScopeReport([key])`. insight:681-703 kart raporu (`HOF.openCardReport` bütün sekmeler). insight:691'deki cümle iki kartın şeritte olduğunu söylüyor. insight:705-775 `openQuality`; Yok Say / Geri Al sonrası `reopen` analizi yeniden alır.
- Akıllı Denetim sayıları: `insight.reasoning.count` (hepsi), `insight.reasoning.warn` (yalnız uyarılar) — server/lib/profile.mjs:410-411. Bütün sayfanındır; `scope.quality` açık sekmenindir.
- client/assets/hof-export.js:159-183: Dışa Aktar, başlıktaki "ilk yabancı düğme"nin önüne; Yeni Kayıt onun önüne konur. Yeni düğme Dışa Aktar'ın SOLUNA konursa iki yerleştirici sonsuz döngüye girer (163-165'te yaşanmış olay). Yenile paketin düğmesidir (`.icon-button`); en sağda `.hof-density` (hof-chips.js:169-181).
- Tahsilat Takvimi şeridi `#hof-summary` yoksa `.welcome-row`'a tutunur (hof-promises.js:294, 360-364); Sayfalar şeridi de (hof-sessions.js:247-256). İkisine KOD GEREKMEZ.
- css:2101-2195 kart şeridi (ızgara; 1100 px altında 2, 480 px altında 1 sütun; alt boşluk 14, üst 18). css:9728 ANLIK DURUM yoksa (personel) ilk kutunun üst boşluğu 0. `.hof-has-pulse` sınıfı kart kalkınca SİLİNMEZ (hof-overview.js:190-191) → seçicide kullanılmaz.
- Sekme kutusu `.category-bar`'ı paket çizer: birden çok sekmede herkese, tek sekmede yalnız kayıt ekleyebilene (tools/patch-bundle.mjs:92-96, hof-free.js:173-178). Kutu DOM'da olmazsa `HOF.activeTab()` boş döner (hof-sections.js:139-143) ve sekmeye bağlı on kadar dosya yanılır. Kalem `#hof-tab-edit` seçili sekme pilinin yanına konur (hof-tabs.js:25-54) ve sekme adını değiştirmenin / silmenin TEK yoludur.
- Serbest sayfa açıkken tablo başlığı gizlidir (css:4240) → tek sekmesi serbest sayfa olan sayfada kalem yalnız kutuda görünebilir.
- Tek sekmede tablo başlığı sekmenin değil VERİNİN adını yazar (paket: `st.length>1?hofP:w.title`); sekme adı başlıkta bugün yok. Başlığın metin düğümlerini kalem / sektör adı yazar (insight:172-203, yuva `.panel-title`).
- workspace:886 menü satırı `newTask`; 926-932 Hızlı Arama kayıtları SIDE_ITEMS'tan türer ve menü düğmesine TIKLAR; 954-955 kalem penceresinin satırları da SIDE_ITEMS'tan; 1021 tıklama. workspace:303-330 `actions.task()` formu (331'de `whatsapp()` başlar, o `waresim` paketinin); 1243-1246 kayıt kartından çağrı.
- workspace:781-828 `openTasks`: varsayılan görünüm `mine`; altta 'Yeni Görev' (`data-new`) pencereyi KAPATIP formu açar (822-824). Başkasına atanan görev 'Bana Atananlar'da görünmez. Vurgulama var: `focus` → `.is-highlight` (797-800). POST /api/workspace/tasks `{id}` döndürür (server/routes/workspace.mjs:665); `?status=open` herkesi göremeyen kişiye kendisine atananı + kendi verdiğini verir (workspace.mjs:27-28, 641).
- Yetki: `tasks.create` yönetici ve uzman rolünde, kişiye ayrıca verilebilir; `tasks.viewAll` ayrı yetki (server/lib/permissions.mjs:87-88, 260-261). Lisans salt okunurken sunucu yazma yetkilerini listeden süzer (server/lib/license.mjs:49-51, 729) → `HOF.can("tasks.create")` yanlış döner, düğme bugün de görünmez.
- server/lib/license.mjs:266 `contactAfterDays = 2`; 567-571 `askContact`. lisans:81-119 pencere: başlık "DestekOfis'i kullanmaya devam ettiğiniz için teşekkürler", üst yazı "DENEMENİN 3. GÜNÜ"; `hof-contact-asked` ile 3 gün susar. lisans:148-153 yalnız sayfa açılışında, 2,5 sn sonra sorar; o an bir pencere açıksa (87) bir daha SORMAZ. Deneme sayfa açıldıktan sonra başlarsa `license.changed` olayı yalnız `refresh()` çağırır (161), soru gelmez.

## 3 YAPILACAK
### A. İki kart kalkar, ince satır (insight, css)
1. `kpiCards`: `total` ve `quality` kartları üretilmez; `scope.cards`'ın ilk ikisi aynen (kart TÜRÜNE göre süzme YOK). `openKpi("quality")` ve `openKpi` öbür dalları durur; `total` dalı kaldırılabilir.
2. Şerit `#hof-summary`, kart `.hof-summary-card[data-kpi]`, `.hof-summary-label / -value / -help` adları KORUNUR (testler ve yazım gezintisi okur). Görünüm: tek satır, yükseklik 44 px; simge + ad + değer + küçük açıklama yan yana, sola yaslı, taşan metin "…". 1100 px ve 480 px kuralları ezilir: telefonda da TEK satır (kartlar eşit genişlikte; açıklama 480 px altında gizlenebilir, ad ve değer görünür).
3. Yerin korunması: açık sekmede kart yoksa ama sayfanın (`scopeKeys()`) herhangi bir sekmesinde kart varsa şerit boş ve görünmez (`visibility:hidden`, 44 px) olarak durur. Hiçbir sekmede kart yoksa şerit kaldırılır.
4. Boşluk: `.main-shell .content-wrap > .welcome-row:has(> #hof-pulse) + * { margin-top: 18px; }`. css:9728 (personel, 0) aynen.
5. Beklenen ölçü (1904 × 1040, ANLIK DURUM açık): ANLIK DURUM altı → Takvim üstü kartsız tabloda 128 → 18 px; kartlı tabloda Takvim 52 px yukarı.
### B. 'Veri Sağlığı' düğmesi (insight, css)
6. `button#hof-toolbar-health`, sınıf `hof-toolbar-export hof-toolbar-health`, `data-hof-ui`; içinde `icon("pulse", 16)` ve sayı varsa `<b class="hof-toolbar-count">N</b>` (sağ üst köşede, 99'dan büyükse "99+"). Boy 34 × 34, köşe ve yazı ailesi Dışa Aktar ile aynı (ders 57).
7. Yeri: `.cases-panel > .panel-heading` içinde Dışa Aktar'ın SAĞI, Yenile'nin SOLU. "Önüne konacak düğme" sorgusu `#hof-toolbar-export`, `#hof-toolbar-new` ve kendisini DIŞARIDA bırakır; yeri doğruysa DOM'a dokunulmaz. hof-export.js DEĞİŞMEZ.
8. `renderKpis` içinden güncellenir: şeridin kaldırıldığı iki erken dönüşte düğme de kaldırılır; "kart yok" dönüşünden ÖNCE çizilir. Yetki koşulu YOK (Dışa Aktarma yetkisine bağlanmaz). İçerik imzayla yazılır.
9. Sayı = `scope.quality.issues` içinde `severity === "warn"` olan GRUP sayısı + `insight.reasoning.warn`. `info` bulgusu sayılmaz. 0 ise sayı yazılmaz.
10. Renk `scope.quality.level`'dan (iyi yeşil, orta sarı, zayif kırmızı; var olan renk değişkenleri). `title` iki satır: "Veri Sağlığı: İyi · %98" ve kartın bugünkü yardım satırı ("1 uyarı · 2 bulgu · 1 akıllı denetim bulgusu" ya da "Sorun bulunmadı"). `aria-label` aynı iki satır, " · " ile.
11. Tıklama `openKpi("quality")`: pencere bugünkü gibi, açık sekmeyle. Yok Say / Geri Al sonrası sayı kendiliğinden yenilenir.
12. Veri Sağlığı penceresine, 'Toplu Düzeltmeler' bölümünden önce bağlantı düğmesi: `<button type="button" class="hof-link" data-card-report>Özet Kartları Raporu</button>`. Sekme verilmişse `openScopeReport([key])`, verilmemişse `HOF.openCardReport()`; rapor Veri Sağlığı penceresinin ÜSTÜNDE açılır.
13. insight:691 cümlesi: "Bu sekmede doğrulanabilen özet kartı yok."
### C. Tek sekmede kutu (css, client/assets/hof-tabs.js)
14. Kutu DOM'dan KALDIRILMAZ, paket ve `hofAlwaysTabs` DEĞİŞMEZ; yalnız CSS ile gizlenir (açılışta görünüp kaybolmasın):
    `body:not(.hof-free-mode) .category-bar:not(:has(> .category-tabs:not(.hof-category-tabs) > .category-tab ~ .category-tab)) { display: none; }`
15. `hof-tabs.js place()`: `HOF.tabLabels()` tek adlıysa ve o ad serbest sayfa değilse (`freeIdOf`) başlığın ilk kutusuna (`.panel-heading > :first-child`) `span.hof-tab-single[data-hof-ui]` eklenir: `span.hof-tab-name` (sekme adı, 12 px, soluk, "…" ile kısalır, `title` tam ad) + yetkisi olana aynı `#hof-tab-edit` kalemi. `.panel-title`'ın İÇİNE yazılmaz; kalem `.panel-heading`'in doğrudan çocuğu OLMAZ (Dışa Aktar'ın yer sorgusunu bozar).
16. Tablo başlığı, sekme adı ve kalem tek satırda, dikey ortalı. İkinci sekme gelince `.hof-tab-single` kalkar, kalem pilin yanına döner; sekme silinip bir taneye inince yeniden başlığa geçer. Değişmeyen durumda DOM'a dokunulmaz.
17. Tek sekmesi serbest sayfa olan sayfada kutu ve kalem BUGÜNKÜ gibi kalır. Yalnız görüntüleyen kişide (tek sekmede kutu hiç çizilmez) ek iş yok.
### D. 'Görev Ata' Görevler'in içinde (workspace, css)
18. SIDE_ITEMS'tan `newTask` satırı, 1021'deki dal ve 927'deki koşul kalkar. Kalem penceresindeki satır kendiliğinden kalkar. server/lib/profile.mjs:30 `"side.newTask"` yuvası DURUR (eski sayfaların toplu kaydı 400 almasın); saklı eski ad hiçbir yerde gösterilmez.
19. Hızlı Arama'ya ayrı kayıt: `{ group: "İşlem", label: "Görev Ata", path: "Görevler", keywords: ["Yeni Görev"], run: () => actions.task() }`, yalnız `HOF.can("tasks.create")` ise. Liste açılmaz, form doğrudan açılır.
20. `openTasks`: alttaki 'Yeni Görev' kalkar; süzgeç düğmeleriyle AYNI SATIRDA, sağda `<button type="button" data-new>+ Görev Ata</button>` (yetkiyle; `data-new` özniteliği korunur). Boy, punto ve yazı ailesi süzgeç düğmeleriyle aynı (`.hof-tabs button` biçimi). Altta yalnız 'Kapat'.
21. Tıklayınca pencere KAPANMAZ; form üstünde açılır. Vazgeç / Esc listeye döner.
22. `actions.task({ onSaved })`: kayıt başarılı olunca `onSaved(id)` çağrılır. Yalnız `openTasks` verir. Kayıt kartı (1245 `actions[action]()`) ve Hızlı Arama parametresiz çağırır: form ve sonrası DEĞİŞMEZ, liste açılmaz.
23. `onSaved`: `focus = id`; görünüm `tasks.viewAll` varsa `open` ('Tüm Açık Görevler'), yoksa `given`; liste yenilenir, yalnız yeni görev vurgulu. Kendine atanan görevde de aynı görünüm.
24. `tasks.create` olup `tasks.viewAll` olmayan kişide sekmeler: "Açık Görevlerim | Verdiğim Görevler | Tamamladıklarım". `data-view="given"` → `GET /api/workspace/tasks?status=open`, istemcide `actorId === HOF.user.id` süzülür. Boşsa "Görev bulunmuyor.". Öbür kişilerin sekmeleri aynen.
25. Rozet, açılış görünümü ('Bana Atananlar'), formun başlığı ('Görev Ata'), alanları ve 'Görevi Ata' düğmesi değişmez.
### E. Firma bilgisi ilk açılışta (server/lib/license.mjs, client/assets/hof-license.js, server/routes/license.mjs yorumu)
26. `contactAfterDays` varsayılanı 0. Öbür koşullar aynen: yalnız deneme, yalnız yönetici, bilgi verilmişse hiç, deneme bitince hiç, lisanslıda hiç.
27. Pencere metni (her gün aynı; BAŞ MİMAR KARARI): üst yazı "ÜCRETSİZ DENEME", başlık "Firma Bilgilerinizi Bırakın"; giriş cümlesi, alanlar, KVKK bağlantısı, 'Bilgileri Gönder' ve 'Daha Sonra' aynen.
28. 3 gün susma (`hof-contact-asked`) aynen. Soru zamanı bir pencere açıksa araya girilmez, susma YAZILMAZ; 3 sn'de bir bakılır, pencere kapanınca sorulur (tek zamanlayıcı; sorarken son lisans durumu yeniden okunur).
29. `refresh()` lisans durumunu aldıktan sonra `askContact` doğruysa aynı işlevi çağırır: deneme program açıkken başlarsa sayfa yenilenmeden sorulur.
30. Kod yorumlarındaki "3. gün" anlatımı (license.mjs:557-559, routes/license.mjs:40, hof-license.js:81-82) yeni kurala göre düzeltilir.

## 4 DOKUNULMAZ
- hof-export.js, hof-promises.js, hof-sessions.js, hof-overview.js, hof-sections.js, hof-free.js, tools/patch-bundle.mjs ve paket dosyası; server/lib/profile.mjs; görev uçları ve yetkiler.
- Veri Sağlığı penceresinin içeriği (Yok Say, Geri Al, Toplu Düzeltmeler, Akıllı Denetim), kart pencereleri, Ayarlar → Verimi Analiz Et sonucu, kayıt kartındaki 'Görev', bildirimden göreve gitme, iki ve daha çok sekmeli sayfanın kutusu.

## 5 KABUL HÜCRELERİ
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| 1 | Kart çıkarmayan tek kayıtlı tablo (araç listesi) | şerit yok; ANLIK DURUM → Takvim 18 px (±2); küçültülmüş ANLIK DURUM'da da 18 | boşluğu `.hof-has-pulse`'a bağlayan; şeridi boş bırakan |
| 2 | Tutar + son tarih + durum + sorumlu kolonlu 24 kayıt | iki kart tek satırda, 36–50 px; "Tutar Toplamı ₺435.000" ve "Son Ödeme Tarihi · 7 Gün İçinde" | dört kartı da gösteren; ızgarada bırakan |
| 3 | Yalnız Durum kolonlu 20 kayıt (12 / 5 / 3) | "Durum 12 Açık" ince satırda; tıkla → Kapalı → 5 kayıt | yalnız tutar / tarih kartını tutan |
| 4 | Tek bulgu geçersiz telefon (bilgi) | düğmede sayı yok; ipucu "1 bulgu" | bütün bulguları sayan |
| 5 | Sekme 1: 1 uyarı + 1 bilgi grubu + 1 tutarsız satır; sekme 2: temiz, kartsız | sayı 2 → 1; sekme 2 ipucu %100 ve akıllı denetim | yalnız puana / yalnız sekmeye bakan |
| 6 | 5'teki iki sekme arasında geçiş | sekme düğmesi 0 px kayar; sekme 2'de kart yok, 44 px yer durur | şeridi kaldıran |
| 7 | 5'te Yok Say, sonra Geri Al | 2 → 1 → 2 | sayıyı yenilemeyen |
| 8 | Başlık düğmeleri, 3 sn izleme | Yeni Kayıt, Dışa Aktar, Veri Sağlığı, Yenile, Sık Görünüm; aynı 34 px; ≤ 4 DOM değişimi | Dışa Aktar'ın soluna koyan |
| 9 | Dışa Aktar yetkisi alınmış personel | düğme var, pencere açılır, Yok Say yok; üst boşluk ≤ 40 px | düğmeyi yetkiye bağlayan |
| 10 | Veri Sağlığı → Özet Kartları Raporu | açık sekmenin raporu; üçüncü kart "yalnızca raporda" | raporu kaybeden |
| 11 | 390 px ve 1366 × 768 | kartlar tek satır, taşma yok; başlık düğmeleri tek hizada, tablo adı okunur | 480 px kuralını ezmeyen |
| 12 | Aramada sonuç yok | ince satır ve düğme yerinde | tabloyu yok sayan |
| 13 | Tek Excel sekmesi | kutu yok; Sayfalar → tablo ≤ 40 px (altında bilgi şeridi yoksa); başlıkta sekme adı + kalem; adı değiştir → sunucuda yeni ad | kalemi kutuda bırakan |
| 14 | Boş Sayfa ekle, sonra sil | kutu iki sekmeyle döner, başlıktaki ad kalkar; silinince yeniden gizlenir | yalnız açılışta bakan |
| 15 | Tek sekmesi serbest sayfa | kutu ve kalem duruyor | hep gizleyen |
| 16 | Tek sekmede Yeni Kayıt | sekmenin kolonları; kayıt o sekmeye yazılır | kutuyu DOM'dan kaldıran |
| 17 | Görevler → + Görev Ata → Vazgeç | form üstte (2 pencere), listeye dönülür | pencereyi kapatan |
| 18 | BAŞKASINA görev ver | 'Tüm Açık Görevler', yalnız yeni görev vurgulu; ikinci görevde vurgu yeniye geçer | 'Bana Atananlar'da kalan |
| 19 | Atayan ama herkesi göremeyen kişi | üçüncü sekme; kayıttan sonra 'Verdiğim Görevler'de yalnız kendi verdiği | sekmeyi eklemeyen; süzmeyen |
| 20 | Kayıt kartından görev | liste AÇILMAZ, İşlem Geçmişi'nde görünür | dönüşü formun içine yazan |
| 21 | Hızlı Arama "görev ata" + Enter; yetkisizde aynı arama | form açılır, tek pencere; yetkisizde sonuç yok | menü düğmesine tıklatan |
| 22 | Eskiden "İş Ver" adı verilmiş ofis | menüde yok, penceredeki ad '+ Görev Ata'; kalem penceresi kaydedilir; eski ad sunucuda | yuvayı silen |
| 23 | Denemenin ilk günü yönetici | pencere gelir; "3. gün" yazmaz; Daha Sonra → aynı gün sorulmaz; 2 gün 23 saatte hayır, 3 gün 1 saatte evet | yalnız eşiği değiştiren; her açılışta soran |
| 24 | Bilgi verilmiş / personel / deneme bitmiş / lisanslı | sorulmaz | koşulları gevşeten |
| 25 | Soru anında Görevler açık; sonra kapat | araya girmez, kapanınca sorulur | bir daha sormayan |
| 26 | Deneme sayfa açıldıktan sonra başlar | sayfa yenilenmeden sorulur | yalnız açılışta soran |

## 6 TESTLER
- YENİ: `test/e2e/senaryo-ekran-254.mjs` (hücre 1–22) ve `test/ekran-bilgi-254.test.mjs` (hücre 23–24'ün sunucu tarafı). CI'ye bağlama (`package.json` betiği, `ci.yml` adımı ve kapının `--beklenen` listesi, `release.yml`) ANA OTURUMUNDUR: sen yazmazsın; raporun 'CI LİSTESİNE EKLENECEK' satırına senaryonun dosya adını ve süresini yaz. Sahte saat; `HUKUK_LICENSE_URL=http://127.0.0.1:9`.
- BEKLENTİSİ KARARDAN DEĞİŞEN (yalnız bunlar; denetim SİLİNMEZ, yeni yerine taşınır):
  - test/e2e/run.mjs:261 (dört kart → iki kart: Tutar Toplamı ve tarih; Veri Sağlığı düğmede) · 315-318 (`total` tıklaması → Veri Sağlığı → Özet Kartları Raporu) · 384 (sekme geçişini `total` sayısından bekler → tablo başlığı 'Kapanan') · 978-979 (menüde `newTask` yokken `null.isVisible()` ile çöker → öğe YOK beklenir) · 1027 (menü tıklaması → Görevler → + Görev Ata; sonra pencere kapatılır) · 1523 (`quality` kartı → `#hof-toolbar-health`): "işaretli iki kart 'Toplam …' ve 'Veri Sağlığı'", "menüde tek 'Görevler' kalır".
  - test/e2e/run.mjs:1739-1761 (3. gün adımı) ve run.mjs:130-137: "ilk açılışta da sorulur". Soru artık ilk günde gelir; ilk giriş adımında pencere BEKLENİR ve 'Daha Sonra' ile geçilir (sonraki tıklamaları örtmesin). 1740'tan önce tarayıcıdaki `hof-contact-asked` silinir (tarayıcı saati ilerletilmiyor); 1743'teki başlık metni yenisi olur.
  - test/license.test.mjs:459 ve 466: "ilk gün sorulmaz" → ilk gün sorulur (`true`); 3. gün denetimi kalır.
  - test/e2e/senaryo-210.mjs:238 (menüden 'Görev Ata' → Görevler → + Görev Ata). 238 sonrası Görevler açık kalır, kapatılır.
  - test/e2e/senaryo-211.mjs:414 (menüde 'Görev Ata' beklenmez, 'Görevler' beklenir) · 448-451, 467, 479-480 (`quality` kartı → düğme; "Orta|Zayıf" ve "%100" düğmenin `title`'ından okunur) · 578 (`open("newTask")` → Görevler içindeki form da yazım gezintisine girer).
  - docs/kilavuz/ekran-cek.mjs:309, 311 (karta değil düğmeye tıklar).
- DEĞİŞMEDEN YEŞİL KALMALI: test/insight.test.mjs:510 (yuva listesi), test/e2e/senaryo-iz5-230.mjs:271-280 (karttan görev), senaryo-cari-243.mjs:513-521 (personelde üst boşluk ≤ 40), ui-ux-217.mjs:149-160 (3 sn'de ≤ 4 değişim), senaryo-225.mjs:171-177 (sekme kalemi), run.mjs:449-450 (Yeni Kayıt, Dışa Aktar'ın hemen solunda), 940 (personelde kart), 1047 (personelde `[data-new]` yok).
- KOŞULACAK: test/license, insight, cards, permissions, kullanici-yetki-210, yazim-duzeni, lisans-nobetci, ci-kapi-listesi, kanit-araci, lisans-servisi-izolasyonu, platform-tasinabilirlik; e2e run, 210, 211, 225, iz5-230, cari-243, ui-ux-217 ve yeni senaryo. Yeni testler eski kodda kırmızı görülür, nedeni okunur.

## 7 KOMŞULAR (arama: client, server, test, tools, docs/kilavuz içinde `hof-summary|data-kpi|openQuality|openCardReport|newTask|side.newTask|data-new|Görev Ata|Yeni Görev|panel-heading|category-bar|category-tab|hof-tab-edit|activeTab|hofAlwaysTabs|askContact|hof-contact|contactAfterDays`)
- `HOF.activeTab()` okuyanlar: hof-checks:79, hof-choices:14, hof-colops:18, hof-columns:74, hof-export:58, hof-free:106, hof-grid:69, hof-table:149/174/319 — kutu DOM'da kaldığı sürece etkilenmez. hof-table:393 seçili pili DOM'dan okur.
- `.panel-heading` kullananlar: hof-chips:170 (Sık Görünüm sona eklenir), hof-export:160/175, hof-free:508.
- `category-heading` yazısı test/yazim-duzeni.test.mjs:182-191'de okunur; değişmez. `.hof-summary-label` senaryo-211:144 yazım gezintisinde.
- `data-kpi` hof-staff.js:32-35'te de var (ayrı pencere) → seçiciler `#hof-summary` ile yazılır. Telefon arayüzü (client/mobil) bu parçaları kullanmaz.

## 8 KILAVUZ (kılavuz (HTML + PDF) ANA OTURUMUNDUR, sen yazmazsın; yalnız çekim betiği `docs/kilavuz/ekran-cek.mjs`'in 309 ve 311. satırı senindir)
- Satır 85: "Görev Ata" listeden çıkar. Satır 88: "**ANLIK DURUM** (yalnız yönetici) ve altındaki **özet satırı:** tutar toplamı, yaklaşan tarihler, durum. Tıklayınca ilgili liste açılır." Satır 108: "Tablonun başlığındaki **Veri Sağlığı** düğmesi (Dışa Aktar'ın yanında) eksik ve hatalı hücreleri gösterir; üstündeki sayı uyarı sayısıdır. Düğmeye tıklayın:"
- Yeni cümleler: "**Görev vermek için:** Görevler → **+ Görev Ata**." · "Sayfada tek sekme varsa adı ve kalemi tablo başlığındadır; ikinci sekme eklenince sekme düğmeleri görünür." · "Deneme sırasında program firma bilgilerinizi sorar; **Daha Sonra** ile geçebilirsiniz."
- Görüntüsü değişenler (sol menü ya da ana ekran görünür): tam ekran çekilen k04-ana-ekran, k11, k12, k13, k15, k16 ve yeni bağlantı görünen k23-veri-sagligi; öbürleri çekimde gözle denetlenir; PDF aynı adayda üretilir (ders 42).

## 9 BİLİNEN SINIRLAR
- Tek sekmede 'Sheet Sekmeleri / Kategoriler' başlığının adını değiştiren kalem görünmez; ikinci sekmede döner.
- 'Verdiğim Görevler' yalnız AÇIK görevleri gösterir. Eski özel ad ("İş Ver") Hızlı Arama'da bulunmaz.
- Susma tarayıcıya yazılır: aynı yönetici ikinci bilgisayarda ilk açılışta yine sorulur (bugünkü gibi).

## 10 DOSYA ALANI
- client/assets/hof-insight.js: `kpiCards`, `renderKpis`, yeni düğme işlevi, `openKpi`, `openScopeReport` (tek cümle), `openQuality` (bağlantı)
- client/assets/hof-workspace.js: `actions.task`, `openTasks`, `SIDE_ITEMS`, `HOF.search.register` bloğu, `installSidebar` tıklaması
- client/assets/hof-tabs.js: `place` · client/assets/hof-ui.css: `.hof-summary*`, `.welcome-row` boşluğu, `.hof-toolbar-health`, `.category-bar` gizleme, `.hof-tab-single`, Görevler üst satırı
- client/assets/hof-license.js: `askContact`, `refresh`, açılış · server/lib/license.mjs: `contactAfterDays`, yorum · server/routes/license.mjs: yorum
- test/e2e/run.mjs, senaryo-210.mjs, senaryo-211.mjs, test/license.test.mjs, docs/kilavuz/ekran-cek.mjs; YENİ test/e2e/senaryo-ekran-254.mjs, YENİ test/ekran-bilgi-254.test.mjs. CI dosyaları ve kılavuz metni senin alanın DEĞİL (bölüm 6, 8).
