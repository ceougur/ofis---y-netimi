# EK — ÇÜRÜTME NOTU (iki kartın kalkması + Görev Ata'nın Görevler'e girmesi)
Kod: /root/destek-ortam/ana-yk/son4 (salt okunur). Program / test koşulmadı; her madde koddan okundu.
Kısaltma: insight = client/assets/hof-insight.js · workspace = client/assets/hof-workspace.js · export = client/assets/hof-export.js

## 1. Düzeltilmesi gerekenler (önem sırasıyla)

1. **"Kaydedince Görevler listesine dönülür" — varsayılan görünümde yeni görev GÖRÜNMEZ (yanlış bilgi).**
   openTasks varsayılanı "mine" (workspace:781, 792 → status=open&mine=1); sunucu mine=1'de yalnız KENDİSİNE atananı döndürür (server/routes/workspace.mjs:636-641).
   Başkasına atayan yönetici "Size atanmış açık görev yok." görür. Düzeltme: "open" görünümüyle ve yeni görevin kimliğiyle açılır (POST kimliği döndürüyor: workspace.mjs:665;
   vurgulama parametresi var: workspace:781, 795). Görev Atama yetkisi olup Herkesin Görevlerini Görme'si OLMAYAN kişi (iki ayrı yetki, server/lib/permissions.mjs:260-261):
   sekmeleri yalnız "Açık Görevlerim / Tamamladıklarım" (workspace:787); başkasına atadığını hiçbir sekmede göremez (sunucu "open" isteğinde kendi oluşturduğunu verir). Karar yazılmalı.
2. **Dönüş HER yerden istenmiyor; tasarım ayırmıyor (bozulan kullanım).** Aynı actions.task() dört yerden çağrılır: menü (workspace:1021), Görevler (workspace:822-824), Hızlı Arama (menü
   tıklamasıyla, 931) ve kayıt kartı (1242-1246). Dönüş formun içine yazılırsa kayıt kartından görev verenin üstüne liste açılır; kart zaten İşlem Geçmişi'ni yeniliyor (afterCaseChange).
   test/e2e/senaryo-iz5-230.mjs:271-280 bunu tutar: karttan görev → hemen arkadaki "Kayda Git" tıklanır; liste açılırsa düğmenin üstünü pencere örter. Tasarımın komşu listesinde YOK.
3. **Kalan kartlar yalnız tutar / tarih değil (yanlış bilgi).** Şerit scope.cards'ın ilk ikisini gösterir (insight:525); sıra: tutar, son tarih, DURUM, SORUMLU, TÜR, OLAY TARİHİ
   (server/lib/insight/cards.mjs:324). Yalnız Durum kolonu olan tabloda da kart çıkar ("12 Açık · Kapalı 5"). İki isme göre yazılan kod bu kartları düşürür ya da biçimsiz bırakır.
   Kural: "total ve quality dışındaki bütün kartlar ince satırda"; BM-254-EK-5B'nin tarifi buna göre genişletilmeli (kullanıcıya bir cümle).
4. **"Bilgi kaybı yok" eksik: 'Toplam …' kartının PENCERESİ kayboluyor.** Kart yalnız sayı değil, sekmenin kart raporunu açar (insight:616, 680-701: doğrulanan kartlar, üçüncü ve sonraki kartlar "yalnızca
   raporda", gösterilmeyen kartların nedenleri). Öbür yol yalnız Ayarlar → Verimi Analiz Et sonucundaki düğme (insight:1191, 1224) ve o yönetici işidir. Kayıt sayısı gerçekten başka yerde de yazılı.
   En küçük çare: ince satırdaki pencereye / Veri Sağlığı penceresine "Özet Kartları Raporu" bağlantısı (HOF.openCardReport hazır, insight:703) ya da bilerek bırakıldığı yazılsın.
   Ayrıca rapordaki "yalnızca kayıt sayısı ve veri sağlığı gösterilir" cümlesi (insight:691) yanlış kalır.
5. **"Uyarı varsa sayı, yoksa sade simge" bugünkü üç bilgiden ikisini susturur (yanlış bilgi).** Kart şunları ayrı yazar: warn bulgu grubu, toplam bulgu (info dahil) ve akıllı denetim bulgusu
   (insight:531-532). Para tutarsızlığı ("Kalan 21.000 görünüyor, 8.500 olmalı") akıllı denetimdedir (insight.reasoning), scope.quality.issues'ta DEĞİL: düzey "İyi %100" iken bile var olabilir → sade
   simge "sorun yok" der. Rozetin tanımı yazılmalı: öneri = scope'un warn bulgu grubu + reasoning.warn (server/lib/profile.mjs:411), renk = quality.level, ipucu = kartın bugünkü iki satırı.
   Sayı KAYIT değil BULGU GRUBU'dur (ipucunda "uyarı" densin). reasoning bütün sayfanın, quality açık sekmenindir (insight:530-532).
6. **Düğmenin YERİ yanlış seçilirse ekran sonsuz döngüye girer (bozulan kullanım).** export:166 Dışa Aktar'ı "başlıktaki ilk yabancı düğme"nin önüne koyar; Yeni Kayıt da onun önüne (export:178-179). Yeni düğme
   Dışa Aktar'ın SOLUNA konursa iki yerleştirici birbirini sürekli taşır (export:163-165'te yaşanmış olay yazılı). Üstelik run.mjs:449-450 "Yeni Kayıt, Dışa Aktar'ın hemen solunda" ister.
   Tek güvenli yer: Dışa Aktar'ın SAĞI, Yenile'nin solu; kendi "before" sorgusu #hof-toolbar-export, #hof-toolbar-new ve kendini dışarıda bırakır; data-hof-ui taşır.
7. **Yetki yazılmamış.** Kartı bugün giriş yapan HERKES görür ve açar (renderKpis'te yetki yok, insight:536-560; GET insight requireUser, server/routes/insight.mjs:132-133); yalnız Yok Say sources.manage
   (insight:710), toplu düzeltme uygulama records.edit ister (insight:789). Düğme mountToolbarButton'ın içine konursa Dışa Aktarma yetkisi alınmış kişide (export:162) kaybolur. Kural: herkese, dışa aktarmadan bağımsız.
8. **Düğmenin görünme koşulu kartınkiyle aynı olmalı.** renderKpis şu hâllerde şeridi kaldırır: veri yok, tablo çizilmemiş, açık sekme analizde yok (insight:540-551). Başlıkta kalan düğme eski sekmenin sayısını
   gösterir ve tıklanınca BAŞKA sekmenin raporunu açar: activeScope analizde olmayan sekmede ilk sekmeye düşer (insight:489-493, 612-615; kod bunu 546-551'de bilerek önlüyor). Düğme aynı işlevden, "kart yok → şerit yok" erken dönüşünden ÖNCE güncellenmeli (prototipteki erken return düğmeyi atlatır).
9. **Sekme değiştirince sayfa zıplar — YENİ davranış, tasarımda yok (bozulan kullanım).** Bugün her sekmede en az iki kart var, şerit hep aynı yükseklikte. Yeni düzende kartlı sekme → kartsız sekme geçişinde ince satır
   ve boşluğu (~44 + 32 px) gelir / gider; sekme çubuğu şeridin ALTINDA olduğundan tıklanan düğme imlecin altından kayar. Prototip tek sekmeli iki tablo ölçtü, bunu görmez. Karar: sayfadaki herhangi bir
   sekmede kart varsa satırın yeri korunur (öneri) ya da kayma bilerek kabul edilir.
10. **"Lisans salt okunurken düğme görünmez" bugünkü davranış DEĞİL.** hof-read-only sınıfı yazılıyor (hof-license.js:37) ama hiçbir CSS kuralı kullanmıyor; HOF.can lisansa bakmaz (hof-core.js:500); menüdeki Görev Ata ve
   'Yeni Görev' salt okunurda da görünür, sunucu reddeder. Ya "aynen" (görünür, ret penceresi açılır) ya da yeni koşul (HOF.license?.writable !== false; banka modülündeki gibi, hof-bank.js:463) — yeni koşulsa kayıt
   kartındaki 'Görev' ile çelişir, bu da yazılmalı. Arşiv penceresinde yetki listesi süzülür (hof-core.js:59).
11. **Kalemle verilmiş ad.** "Görev Ata"yı "İş Ver" yapmış ofisin kaydı ui.labels içinde kalır; satır pencereden kalkınca ad hiçbir yerde görünmez, "Tümünü Varsayılana Döndür" de silmez (workspace:956-988 yalnız
   listedeki satırlar). Sunucudaki "side.newTask" yuvası SİLİNMEMELİ: silinirse güncellemeden önce açılmış eski sayfada bu adı da değiştiren / sıfırlayan toplu kayıt tümden 400 döner (server/lib/profile.mjs:253-255) ve
   test/insight.test.mjs:510 kırılır. Emsal: "side.newRecord" yuvası düğme kalktıktan sonra da duruyor (profile.mjs:31). Yeni düğme sabit ad mı, saklı ad mı — bir cümle yazılmalı (öneri: sabit ad).
   Kalem penceresinde sıralama / gizleme ayarı YOKTUR (yalnız ad); o konuda yapılacak iş yok.
12. **Hızlı Arama iki işlemdir.** Kayıtlar SIDE_ITEMS'tan türetilir (workspace:926-932). Öğe listeden silinirse "görev ata" sonuç vermez (sessiz çalışmama değil, hiç yok); bu yüzden ayrı "İşlem" kaydı gerekir:
   requires "tasks.create" ve run → formu doğrudan. SIDE_ITEMS'ta gizli tutma çözümü kalem penceresinde satırı geri getirir (workspace:957-958).
13. **18 px boşluk seçicisi.** ".hof-has-pulse" sınıfı ANLIK DURUM kalkınca silinmez (hof-overview.js:190-191 yalnız kartı kaldırır). Boşluk ".welcome-row:has(> #hof-pulse) + *" ile verilmeli; .hof-payment-promises'e doğrudan
   üst boşluk verilirse şerit varken ikinci boşluk oluşmaz (dış boşluklar birleşir) ama takvimi olmayan ekranda #hof-pages (hof-ui.css:10480, üst boşluk 0) yine yapışır. Personelde üst boşluk 0 kuralı
   (hof-ui.css:9728) korunur; tutan test senaryo-cari-243:513-521 (≤ 40 px).

## 2. Atlanan komşular (arama: hof-summary, data-kpi, openQuality, newTask, data-new, panel-heading, side.newTask, Görev Ata; client + server + test + docs/kilavuz)
- test/e2e/run.mjs'te bağ "kart sayısı ve üç tıklama"dan fazla: 261 (4 kart), 296 / 307 / 315 ve 1523 (DÖRT tıklama), 384 (sekme geçişini total kartının sayısından bekler), 940 (personelde kart bekler). Menüde bir
  tıklama (1027) + bir görünürlük okuması (978-979: düğme yokken null.isVisible() ile çöker).
- run.mjs:1047 "personelde [data-new] yok": düğmenin özniteliği değişirse bu test BOŞA yeşil kalır; öznitelik korunmalı ya da test birlikte değişmeli.
- senaryo-iz5-230:271 (karttan görev), senaryo-cari-243:513 ve 528 (üst boşluk, kayma), ui-ux-217:149-160 (şeritler yer kavgası yapmasın, 3 sn'de ≤ 4 değişim), insight.test.mjs:510 (yuva listesi).
- senaryo-211: 448-483 puanı '#hof-summary … .hof-summary-value' metninden okur ("Orta|Zayıf", "%100"); düğmede puan yazmazsa bu iki denetim silinmemeli, düğmenin ipucuna / pencere başlığına taşınmalı.
  Ayrıca 414 ve 578 (menü adı, gezinti), 144 (.hof-summary-label yazım gezintisi — ince satırda sınıf korunmalı).
- senaryo-210:238 menü düğmesine tıklar. ekran-cek.mjs:309 ve 311 karta bağlı. Kılavuz: satır 85 (menü listesi), 88 (özet kartları), 108 ("Karta tıklayın").
- Metinler: insight:1191 "Özet Kartları", 691; hof-tabs.js sekme penceresi "özet kartlarında" (kart kalan tabloda doğru).
- Mobil arayüz (client/mobil) kartlara ve göreve bağlı DEĞİL. Şeridin kendine ait yazdırma ve süzgeç davranışı YOK (tıklama yalnız pencere açar); yeni bir şey yapılmaz.
- Şerit alt satırı: 1100 px altında iki sütun, 480 px altında tek sütun ızgara (hof-ui.css:2181-2189). "Tek ince satır" telefonda iki satıra çıkar; ince düzen bu iki kuralı da ezmeli.
- Dar başlık: 430 px altında yalnız simge kuralı .hof-toolbar-export sınıfına bağlı (hof-ui.css:9769-9778); beşinci düğme başlık adını daha erken keser — 1366 × 768 ve telefonda bakılmalı.
- S-EK-SEKME (soru açık): kod gerekçesi doğru (hof-free.js:172-178, tools/patch-bundle.mjs:93-95). Ama tek yol kaygısı yalnız serbest sayfada değil: tek EXCEL sekmesinin adını değiştirme / silme kalemi de o
  çubuktadır (hof-tabs.js:27-60; başka çağıranı yok), ayrıca "Sekme › Alt Tablo"lu tek sekmede alt tablo düğmeleri de (hof-sections.js:85-135). Çubuk DOM'dan kalkarsa HOF.activeTab() boş döner. Soruda bu bedel yazılmalı.

## 3. Kabul hücreleri
Listelenen hücreler yalnız DURUM adı; beklenen sonuç (sayı / görünen metin) yazılmamış — bu hâliyle yanlış kodu ayırt etmez. Eklenecekler:
- Görev BAŞKASINA atanır → listede o görev görünür ve vurguludur (kendine atama "mine" hatasını geçirir). Aynısı Görev Atama'sı olup Herkesin Görevleri'ni göremeyen kişiyle.
- Karttan görev → liste AÇILMAZ, İşlem Geçmişi'nde görünür. Görevler'den açılan formda Vazgeç / Esc → listeye dönülür mü (bugün pencere kapanmış olur, workspace:823).
- Yalnız Durum kolonlu tablo; yalnız olay tarihli tablo; beş kart çıkan tablo.
- İki sekmeli sayfa: biri kartlı biri kartsız → geçişte sekme düğmesinin ekrandaki yeri; düğmedeki sayının sekmeyle değişmesi.
- Yalnız info bulgulu; yalnız akıllı denetim bulgulu (puan %100); sonra Yok Say → sayı düşer; Geri Al → çıkar.
- Dışa Aktarma yetkisi alınmış kişi ve personel: düğme görünür, pencere açılır, Yok Say yok.
- Kalemle "İş Ver" kayıtlı ofis: güncellemeden sonra kalem penceresi kaydedilebilir.
- Arama sonuçsuz kalınca, boş tabloda ve serbest sayfada düğme ve şerit; 3 sn'de DOM değişim sayısı (madde 6'yı yakalar).

## 4. En küçük çözüm
- EK-6: 'Yeni Görev' tıklamasındaki modal.close() (workspace:823) kaldırılıp form listenin ÜSTÜNDE açılır, actions.task(sonra) geri çağırması listeyi yeniler. Pencereler üst üste açılabiliyor ve odak açan düğmeye
  dönüyor (hof-core.js:1261-1290); Kasa da böyle (workspace:757, editCashEntry(…, load)). Böylece Vazgeç de listeye döner, karttan ve Hızlı Arama'dan açılan form hiç değişmez. Görünüm "open"a alınır.
- EK-5: kpiCards'ta iki kartı süzmek + düğmeyi renderKpis'ten güncellemek yeter; takvim ve sayfa şeridine kod gerekmez.

## 5. Çürütülemeyenler
- Takvim: şerit yoksa başlığa tutunur, sonradan şerit gelirse altına taşınır (hof-promises.js:294, 360-364); sayfa şeridi takvim → şerit → başlık sırasıyla (hof-sessions.js:247-256). Sonsuz döngü görülmedi.
- Kayıt sayısı sayfa düğmesinde, tablo altında ("Gösterilen X / Y kayıt") ve sol alttaki kutuda (kolon sayısıyla) yazılı.
- Veri Sağlığı penceresinin öbür yolu yalnız analiz sonucu (insight:1192-1194, 1223). Görevler'deki 'Yeni Görev' aynı formu açar, seçili kayda bağlama kutusu korunur. Rozet Görevler düğmesine bağlıdır (workspace:1066-1068).
- Bildirimden göreve gitme openTasks'ı doğrudan çağırır (workspace:1174, 1291-1293; hof-alerts.js:443), menü düğmesine bağlı değil.

## 6. GÖSTERİLEMEDİ / OKUNMADI
- 128 / 110 / 44 px değerleri: prototip çıktısı 128'i gösteriyor (442 → 314); 18 px'li 110 ve ince satırın ~44 px'i için ölçüm çıktısı yok, tarayıcı koşulmadı. Madde 9'daki kayma ve madde 6'daki döngü koddan okundu, koşulmadı.
- Prototip yalnız yönetici, 1904 × 1040, tek sekme ve ANLIK DURUM açıkken ölçtü; kapalı / yok / telefon ölçülmedi. Ekran görüntülerine bakılmadı.
- Sitedeki kılavuz ve kılavuzun PDF'i açılmadı.
