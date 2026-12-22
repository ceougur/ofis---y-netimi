# İş emri — `tablo` paketi: sütun sırası, kaydın adı, yurt dışı WhatsApp numarası, kişi sütunu

Satır numaraları `ana-yk/son3` ağacındandır. Tek kaynağın bu metindir. Kapsam yalnız VERİ SEKMELERİ (Excel / Sheets tablosunun sekmeleri ve elle eklenen kayıtlar); serbest sayfa DEĞİŞMEZ.

## 1. KARARLAR
- **K1 — MI-1 isteği (kullanıcı, AYNEN):** "1- burda sıralamayı yaptıktan sonra mesela ilan tarihi önde emlak tipi ikinci gibi kilitlemeyi istiyor biri oynuyormuş. sıralamayı yapacak o sıralama öyle kalacak"
- **K2 — S-254-MUSTERI-1 = A (kullanıcı, AYNEN: "İkisi de olsun").** Sorulan: "İlan Tarihi, Emlak Tipi gibi sütunları yönetici bir kez sıralasın. Sıra bütün bilgisayarlarda öyle kalsın, personel değiştiremesin." Sıra sekme başına saklanır; yalnız yönetici ayrı 'Sütunları Sırala' penceresinden değiştirir ('Excel'deki Sıraya Dön' de orada); yeniden yükleme ve Sheets eşitlemesi sırayı değiştirmez; yeni sütun soldaki komşusunun sağına girer. Ekran = detay kartı = Yeni Kayıt formu = Excel'e Aktar.
- **K3 — MI-3 isteği (kullanıcı, AYNEN):** "3-portföye kayıt yaparken; portföy kayıt ismini kendi oluşturuyor program diyor. program kendi rastgele kolunun birini seçip oraya atıyormuş. orayı kendim girmem lazım diyor müşteri. …"
- **K4 — S-254-MUSTERI-3 = A (kullanıcı, AYNEN: "önerini uygula").** Yeni Kayıt'ın en üstünde 'Kayıt Adı' kutusu; sekmenin gerçek sütunu olur; kartın başlığı önce ona bakar, boşsa bugünkü kural; karttan değiştirilir. Taksit, vade, rapor ve cari eşleştirmesinin kullandığı kişi sütunu DEĞİŞMEZ.
- **K5 — BAŞ MİMAR KARARLARI:** (a) yetki '+ Ekle / × Sil' ile aynı (`sources.manage`); (b) ad en çok 80 karakter; silinirse başlık bugünkü kurala döner; zil ve Vade Takip değişmez; (c) Excel'de birebir 'Kayıt Adı' başlığı ad sayılır, başka yazımlar bugünkü gibi sıradan sütundur; Excel'in kendi KAYIT ADI sütunu varken İKİNCİ sütun açılmaz, kutu ona yazar; (d) Sheets'te adı değiştirilen sütunun yeri kaybolur; (e) 'Veriyi Kaldır' sırayı silmez.
- **K6 — EH-1 (eski hata, bu pakette düzelir):** `+` ya da `00` ile başlayan ve 90 olmayan numara ülke koduyla, olduğu gibi açılır; Türk numaralarının bütün yazılışları bugünkü sonuçla birebir.
- **K7 — EH-2 (eski hata, bu pakette düzelir):** alanı boş bırakılan yeni kayıt kişi sütununu değiştiremez.
- **K8 — BAŞ MİMAR KARARI (22.12.2026; ana oturum bugünkü işlevlerle yeniden üretti):** kişi sütunu, elle eklenen kayıt ile kaynaktan gelen satır birlikteyken yalnız KAYNAK satırların doluluğuyla seçilir. Neden: yalnız SATICI yazılmış tek kayıt, sıra düzelse bile SATICI'yı daha dolu yapar.

## 2. BUGÜN NASIL
- `server/lib/dataset.mjs` `view` (486–603): elle eklenen kayıtlar (499–506, en yeni önce) içe alınan satırların ÖNÜNE konur; kayıt yalnız dolu alanlarını taşır. Ekran, kart ve Excel sütun sırasını satırların anahtar sırasından kurar: yalnız ODA yazılmış kayıt ODA'yı başa alır. Form sırayı ayrı yoldan (`server/routes/workspace.mjs` `tabColumnsOf` 212, `sources/columns` 774) okur, bu yüzden ekrandan ayrışır.
- Sütun ekleme / silme `dataset.columns.layout` ayarında (anahtar satır 60; `readLayout` 219, `writeLayout` 223, `arrangeRow` 230, `addColumn` 274, `hideColumn` 299, `unhideColumn` 314). `writeLayout` eklemesi ve silmesi olmayan sekmeyi ayardan SİLER (224).
- `tabColumns` (159) sekmesi yazılmamış satırları atlar. `remove` (1426) ayarı silmez. `migrateSchema` (1089) sütun adı değişimini taşır; `commitInto`'da 1240, `apply` 1241, eşitlemede 1363.
- Ekranın tablo hazırlığı `client/assets/app-b419c601a3.js` satır 222, `function dT(n,r,i=new Date)`; tek çağrısı aynı satırda `w=C.useMemo(()=>dT(ut,nt),[ut,nt])`. Kişi boşken başlığı `identityColumn` seçer: adında id / no / kod / ad … geçen İLK sütun ("ad" ADRES'te de geçer).
- Kart başlığı `client/assets/hof-insight.js` `applyDetailTitle` (243). Sunucudaki kayıt başlığı `server/lib/insight/quality.mjs` `recordTitle` (20). Kişi sütunu `server/lib/insight/columns.mjs` `primaryColumns` (489; kişi 504: tekillik × 1.000.000 + dolu hücre).
- WhatsApp numarası `client/assets/hof-workspace.js` `extractPhones` (25): metindeki 5'li on hane aranır, önündeki ülke kodu atılır → `+49 1512 3456789` için `905123456789`, `+1 (505) 123-4567` için `905051234567` (yanlış kişi).

## 3. YAPILACAK
**Sunucu — sıra**
1. Ayarın sekme kaydına iki isteğe bağlı alan: `order` (sütun adları dizisi; o an tabloda olmayan ad SİLİNMEZ) ve `name` (`{ by, at }`: sekmede programın 'Kayıt Adı' sütunu var). Göç yok. `writeLayout` ikisinden biri dolu sekmeyi korur.
2. Sekmenin DOĞAL sırası tek işlevde kurulur: içe alınan satırların sırası (silinen satırlar dahil) + yalnız elle eklenen kayıtlarda geçenler (en eski kayıt önce) + sekmesiz satırların sütunları + yalnız düzeltmede yaşayan sütunlar + '+ Ekle' ile eklenenler (bugünkü `arrangeRow` yeri). GÖRÜNEN sıra = `order` + listede olmayan her sütun doğal sıradaki sol komşusunun sağına (komşusu yoksa başa). Programın 'Kayıt Adı' sütunu, dizilmemişse en sonda. Hiçbir sütun kaybolmaz.
3. `view()` yanıtına `columns: { "<görünen sekme adı>": { order, name } }` (sekmesiz veride anahtar `""`); `name` = kaydın adını taşıyan var olan sütun, yoksa `""`; silinmiş sütun iki alanda da yok. Satırların anahtar sırası yöneticinin sırasına göre DEĞİŞTİRİLMEZ (çözümleme onu okur). Doğal sıra sekme başına `view` içinde BİR kez kurulur; kayıt başına sorgu yok.
4. Elle eklenen kayıt `view`'da doğal sıranın bütün sütunlarıyla (boşlar "") ve DOĞAL sırada verilir. Tuzak: yönetici dizince form da o sırayla yollar, kayıt yönetici sırasıyla saklanır; çözümlemeye yine doğal sırayla girmelidir.
5. `POST /api/workspace/columns/order` `{ tab, order: [...] | null, expected? }`, yetki `sources.manage` (yoksa 403). `expected` şimdiki görünen sıradan farklıysa 409 "Siz bakarken sütunlar değişti. Yeni sıra yüklendi; yeniden dizip kaydedin."; `order` görünen sütunların tam ve yinelemesiz listesi değilse 409. Gizli (× Sil) sütun sol komşusunun yanında kalır. `null` = saklanan sırayı sil, Excel / Sheets sırasına dön. Yanıt `{ order, name }`. Bitince canlı bildirim `changed(user, "records", {})` (açık bilgisayarlar yenilemeden görür; "source" türü tabloyu yenilemez).
6. Yeniden yükleme ('Devamı', 'Yerine Koy') ve Sheets eşitlemesi: `apply`'dan ve `migrateSchema`'dan ÖNCE, aynı işlemde, o ana kadarki görünen sıra `order`'a yazılır; gelen dosyanın yeni sütunları gelen dosyadaki sol komşusunun sağına eklenir. `migrateSchema` `order` içindeki adı da değiştirir. 'Veriyi Kaldır' ve sekme adı değişimi sırayı korur.
7. Sırayı okuyan yollar `view().columns`'u kullanır: `sources/columns` (774), `export.xlsx` (790; sütunlar 814), 'Tablo Verisi' raporu (`server/routes/report-center.mjs` 3145), `tabColumnsOf` (212), kolon adı listesi (`server/routes/insight.mjs` 198).

**Sunucu — kaydın adı**
8. Alan adı "Kayıt Adı" ile gelen değer (kayıt açma 131, düzeltme 294) sunucuda doğru sütuna çözülür: sekmede `name` varsa programın sütunu; yoksa başlığı (büyük / küçük harf ayırmadan) 'Kayıt Adı' olan sütun; yoksa görünen adı 'Kayıt Adı' yapılmış sütun; hiçbiri yoksa ilk DOLU ad sekmeyi işaretler (`name`). İşaret için `records.create` / `records.edit` yeter. 80 karakteri aşan ad 400 "Kayıt Adı en çok 80 karakter olabilir."; kırpılmaz.
9. `sources/columns` yanıtına `name` (kutunun yazacağı alan; sütun silinmişse `""`); `columns` bu sütunu içermez.
10. Yüklenen dosyada birebir 'Kayıt Adı' başlığı varsa sekme işaretlenir (yalnız yüklemede). Ad önce yazılmış, sonra dosyada başka yazımla (KAYIT ADI) sütun gelmişse kayıtlardaki ve düzeltmelerdeki adlar o sütuna taşınır, tek sütun kalır.
11. Çözümleme programın 'Kayıt Adı' sütununu GÖRMEZ: `view` satırında değer iç alan `__hofName` olur; ekrana giden yanıtta (`server/routes/trpc.mjs` 15), Excel'de ve 'Tablo Verisi'nde yeniden "Kayıt Adı" sütunudur. `dataset-bonds.mjs` `layoutOf` (29) onu saymaz. '× Sil'in dolu hücre sayısı onu sayar.
12. `recordTitle`, raporların Kayıt sütunu (`caseTitles` 266) ve Silinenler (`server/routes/trash.mjs` 87–119; uç `/api/admin/trash`) önce adı yazar. Kişi, taksit, Vade Takip, zil DEĞİŞMEZ.

**Sunucu — kişi sütunu (EH-2)**
13. `analyzeColumns` / `primaryColumns`: satırların bir kısmı elle eklenmiş (`__hofRecord`), bir kısmı kaynaktansa kişi puanındaki tekillik ve doluluk yalnız kaynak satırlardan. Hiç kaynak satırı yoksa bugünkü gibi. Başka rolün puanı değişmez.

**Ekran**
14. `dT`'ye 4. parametre `hofC` = `view.columns[etkin sekme]` (kopyası verilir, yanıt nesnesi değiştirilmez): sütunlar `hofC.order` ile dizilir, satırda hiç geçmeyen sütun da boş gösterilir, satırda olup `hofC.order`'da olmayan sütun SONA eklenir (dolu sütun hiçbir yolda görünmez olmaz; CSV düğmesi de bu listeyi yazar); `identityColumn` DİZMEDEN ÖNCEKİ listeden ve `hofC.name` atlanarak seçilir. '⚠ İşaretlenen hatalar' sekmesinde satırın kendi sekmesinin sırası.
    PAKET DOSYASI: `client/assets/app-b419c601a3.js` elle, tek eşleşmeli küçük yamayla değişir; dosya adı aynı kalır; `node --check`. `tools/patch-bundle.mjs` KOŞULMAZ ve bu yama ona eklenmez: 2.0.11'den beri paketi yeniden üretemiyor, koşulursa sonraki düzeltmeleri düşürür (docs/2.4.5-IS-LISTESI.md:66).
15. `HOF.data`'ya `columns` eklenir (`hof-core.js` 1796); `hof-columns.js` `currentColumns` (72) onu okur.
16. Başlık çubuğu (`hof-colops.js` 25–46): `+ Ekle` · `⇄ Sırala` · `× Sil`; aynı satır, aynı yazı ve yükseklik. Yalnız `allowed()` olan yerde: serbest sayfada, '⚠ İşaretlenen hatalar'da ve personelde yok.
17. Pencere **Sütunları Sırala**: her sütun `li[data-column]`, odaklanabilir; düğmeler ↑ (`aria-label` ve `title` "Yukarı Al"), ↓ ("Aşağı Al"), "Başa Al"; klavyede Alt+↑ / Alt+↓ (odak taşınan satırda kalır); altta "Sırayı Kaydet", "Vazgeç", "Excel'deki Sıraya Dön" (Sheets bağlıysa "Sheets'teki Sıraya Dön"). Bildirim "Sütun sırası kaydedildi." + "Geri Al" (önceki sırayı geri yazar). 409'da ileti gösterilir, liste yenilenir. Sürükleyip bırakma yok.
18. Ayarlar penceresinin 'Kolon Başlıkları' bölümünde (`hof-columns.js` 225) aynı yetkiyle "Sütunları Sırala" düğmesi (dokunmatik için).
19. Elle verilen sütun genişliği (`hof-grid.js` `layoutKey` 36, `hof.colw`) sekmeye bağlanır: anahtar `sekme:<veri anahtarı>|<sekme>`; eski anahtar aynı başlık kümesiyle bir kez taşınır. Sıra değişince ve ilk ad yazılınca genişlik kaybolmaz.
20. Yeni Kayıt (`hof-table.js` `newRecord` 317): `name` doluysa en üstte "Kayıt Adı" (en çok 80, yardım "Boş bırakırsanız program adı kendisi seçer."); öbür alanlar görünen sırayla ve bugünkü `c0, c1, …` adlarıyla (sütunun sırası; e2e adımları bu adlarla yazıyor), Kayıt Adı kutusu ayrı adla (`recordName`). Değer sunucuya `sources/columns` yanıtındaki `name` sütun adıyla gider.
21. Kart: başlık önce `columns[sekme].name` sütunundaki ad, yoksa bugünkü başlık. Başlığın yanında ✎ (`title` / `aria-label` "Kayıt Adını Değiştir", yetki `records.edit`, serbest sayfada yok) → pencere "Kayıt Adını Değiştir", kutu "Kayıt Adı", "Kaydet", bildirim "Kayıt adı kaydedildi."; boş kaydetmek adı siler.
22. Cari yolları ADI KULLANMAZ: `hof-plans.js` `nameColumn` (157), `personOf` (179) 'Kayıt Adı'nı atlar; adsız etiket (`plainLabel`) ayrı tutulur. Cari Adı ön dolumu (`hof-plans.js` 276, `hof-workspace.js` `accountFirst` 42–60) kişiyi, yoksa ADSIZ başlığı yazar (`selectedCase()` yanıtına `plainTitle`). 'Tablodaki Kayıt' listesindeki etiket: ad · bugünkü etiket.
23. `extractPhones` (EH-1): `+` / `00` ile başlayan, hemen ardından 1–9 gelen (ülke kodu 0 ile başlamaz: `+0500 111 22 33` Türk numarasıdır, bugünkü sonuç kalır), 90 olmayan, ülke koduyla toplam 8–15 haneli numara rakamlarıyla olduğu gibi; numaralar metindeki sırayla (ilk = soldaki). İSTİSNA: `+` / `00`'dan sonra TAM on hane varsa, 5 ile başlıyorsa ve ilk rakam öbeği iki hane DEĞİLSE (`+500 111 22 33`, `+5001112233`, `00500 111 22 33`) bu, 90'ı unutulmuş Türk cebidir: bugünkü sonuç kalır (905001112233). İlk öbeği iki haneyse (`+53 5001 1122`, Küba) ülke kodudur (5350011122). Satır sonu numarayı birleştirmez. Hemen önünde rakam ya da rakam + virgül / nokta / iki nokta olan `00` ülke kodu DEĞİLDİR; `Tel:0049 …` ülke kodudur (`1.250,00` tutarı ve `09:00` saati Türk numarasından önce gelince numara bozulmaz). Telefon penceresi (222) yurt dışı numarayı `+4915123456789` diye yazar.

## 4. DOKUNULMAZ
- Serbest sayfa; tahsilat / taksit / cari / vade / zil hesapları; kişi, tutar, tarih rollerinin seçimi (madde 13 dışında); hücre değerleri; içe aktarma ön izlemesi; `caseKey` üretimi.
- Sıra ve 'Kayıt Adı' hiçbir rapor sayısını, Veri Sağlığı puanını, takvimi değiştirmez.
- `server/lib/whatsapp/alici.mjs` (ayrı karar), veri tabanı şeması, `tools/patch-bundle.mjs`, `tools/vendor/`.

## 5. KABUL HÜCRELERİ
Veri: B = TARİH, TİP, METRE, ODA, KAT (2 satır, dosya no'suz). İki taraflı tablo T (TARİH, ALICI, SATICI, VADE, TUTAR; 4 satır): iki sütun eşit dolu, ALICI'nın adları SATICI'dan ayrı, HER İKİ sütunda da tekrar eden ad YOK (SATICI'da tekrar olursa ALICI tekillikle zaten kazanır, hata bugünkü kodda üretilemez). "Dört yer" = ekran, form, Excel'e Aktar, 'Tablo Verisi'.

| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| 1 | Yalnız ODA'sı dolu yeni kayıt | dört yer ve kart = B | satırların anahtar sırasına dönen |
| 2 | Yönetici KAT'ı başa alır; başka kullanıcının açık ekranı | dört yer, kart ve açık ekran KAT, TARİH, TİP, METRE, ODA | yalnız ekranda / yalnız o bilgisayarda dizen |
| 3 | Personel uca yazar; eski listeyle ikinci yönetici; eksik / yinelenen liste | 403; 409; 400 ya da 409; sıra durur | yetkiyi yalnız ekranda denetleyen; son yazanı kazandıran |
| 4 | Excel'deki Sıraya Dön; Geri Al; Vazgeç | B; önceki sıra; değişiklik yok | |
| 5 | 'Devamı': hepsi yeni satır, başka sıra, CEPHE dosyada TARİH'in sağında | CEPHE TARİH'in sağında, gerisi yerinde | yeni sütunu sona atan |
| 6 | 'Yerine Koy' ve 'Veriyi Kaldır' + yeniden yükleme; bir yüklemede olmayan CEPHE geri gelir | yöneticinin sırası; CEPHE eski yerinde | olmayan adı listeden silen |
| 7 | Hiç dizilmemiş sekmeye başka sıralı Excel; Sheets eşitlemesi | sıra değişmez | yalnız dizilmiş sekmeyi koruyan |
| 8 | '+ Ekle' ODA'nın sağına; TİP silikken dizilir, geri alınır; öbür sekmede sütun işlemi | ODA'nın sağında; TİP TARİH'in sağında; sıra durur | `writeLayout`'un sekmeyi silmesi |
| 9 | Başa alınan METRE yeni dosyada METREKARE | METREKARE başta | sırayı `migrateSchema`'dan sonra yazan |
| 10 | Bütün Excel satırları silinir, yalnız ODA'lı kayıt kalır | bütün sütunlar durur | sırayı canlı satırdan kuran |
| 11 | Değeri karttan yazılmış sütun yeni Excel'de yok; sekme adı okunamayan Sheets | sütunlar görünür | listede olmayanı düşüren |
| 12 | T'ye yalnız SATICI'sı dolu kayıt; alanlar sonra dolar; hepsi dolu ikinci kayıt | kişi hep ALICI; 'Tablodaki Kişiler' alıcıları yazar | yalnız sırayı düzelten (madde 13'süz) |
| 13 | T'de yönetici SATICI'yı başa alır, sonra o sırayla dolu kayıt açılır | ekran değişir; kişi, Veri Sağlığı, Vade Takip, tablo raporları birebir aynı | yöneticinin sırasını çözümlemeye veren |
| 14 | Boş alanlı kayıt varken yapılan düzeltme ve cari bağı, tutarı değişen yeni yüklemede | ikisi de kopmaz | |
| 15 | Personel formdan 'Köşe Portföy' yazar | başlık o; sütun tabloda sonda, formda yalnız en üstte; Mülk Sahibi aynen | adı ADI / kişi sütununa yazan |
| 16 | 80 ve 81 karakter; adı boşalt | olur; 400; başlık bugünkü kurala döner | sessizce kırpan |
| 17 | Adsız kayıt: kişi var / yalnız ADRES var / ikisi de boş; sonra KAT NO başa alınır | kişi / adres / Kayıt N; dizince de aynı | `identityColumn`'u dizilmiş listeden seçen; "ad" geçti diye 'Kayıt Adı'nı seçen |
| 18 | Excel'de KAYIT ADI (ve ADI) sütunu varken ad | KAYIT ADI'na yazılır, ADI değişmez, tek sütun | ikinci sütun açan |
| 19 | Ad yazıldıktan sonra Excel'e KAYIT ADI gelir | tek sütun; yazılan adlar durur | |
| 20 | Excel'e Aktar → 'Yerine Koy' ve yeni sayfa | adlar kendi kaydında; kişi ve Veri Sağlığı aynı | adı kişi adayı sayan |
| 21 | 3 adlı sütunda '× Sil', sonra Silinenler'den geri | 3 dolu hücre söylenir, kutu ve ad kalkar; geri gelince hepsi yerinde | |
| 22 | Adlı kayıtta Tahsilat → cari formu; Cari → 'Tablodaki Kayıt' seçimi | Cari Adı'na Kayıt Adı DOLMAZ (kişi, yoksa adsız başlık); listede ad görünür | `selected.title` / etiketi olduğu gibi yazan |
| 23 | Arama 'deniz manz'; Silinenler'de adlı kayıt | bulunur; adıyla yazar | |
| 24 | +49 1512 3456789 · +1 (505) 123-4567 · 0049 1512 3456789 · +44 7500 123456 · Tel:0049 1512 3456789 · +53 5001 1122 | 4915123456789 · 15051234567 · 4915123456789 · 447500123456 · 4915123456789 · 5350011122 | her iki noktadan sonraki `00`'ı atlayan |
| 25 | Türk numarasının on dört yazılışı (0'lı, 0'sız, bitişik, +90, 0090, 90, parantez, tire, nokta, `+0500 …`, 90'ı unutulmuş `+500 …` / `+5001112233` / `00500 …`), önünde `1.250,00` | hep 905001112233 | ",00"ı, `+0`'ı ya da `+500`'ü ülke kodu sanan |
| 26 | "+49 … / 0500 …" ve tersi; sabit hat; cari kartı düğmesi | soldaki; WhatsApp açılmaz; aynı kural | önce yurt dışını toplayan |
| 27 | Elle genişletilmiş TİP; sütunlar dizilir; ilk ad yazılır | genişlik durur | anahtarı başlık kümesinden kuran |

## 6. TESTLER
- YENİ `test/sutun-sirasi-kayit-adi-254.test.mjs` (hücre 1–23'ün sunucu yanı; eski kodda kırmızı görülür) ve YENİ `test/e2e/senaryo-sutun-sirasi-254.mjs` (ekran yanı). CI'ye bağlama (`package.json` betiği, `ci.yml` adımı ve kapının `--beklenen` listesi, `release.yml`) ANA OTURUMUNDUR: sen yazmazsın; raporun 'CI LİSTESİNE EKLENECEK' satırına senaryonun dosya adını ve süresini yaz.
- Beklentisi K4'ten değişen TEK var olan adım: `test/e2e/run.mjs:455` Yeni Kayıt formunun alan sayısı 8 → 9 (en üstteki 'Kayıt Adı' kutusu); aynı adımda ilk kutunun 'Kayıt Adı' olduğu da okunur. Başka kırmızı çıkan test değiştirilmez; önce nedeni yazılır (izin veren cümle K2 ya da K4 olmalı).
- Değişen alan: table-columns, columns, dataset, free, export, insight, cards, reasoning, reports, schema-flex, sessions, choices, trash, sources, dues, custom-sectors, upgrade-identity, serbest-aktar-210, formula, fixes, temporal, kolon-ipucu-244, iz1-sayfa-pencere, kayit-bag-31e ve -birim, plan-case-link, plan-transfer, tablodan-aktar-244, rapor-tablodaki-kisiler-244 ve -f1, tablo-borc-dosya-u2, tablo-borc-e1-e2 (v2.4.3 etiketi ister), tablo-borc-r31e, tablo-raporlari-u3-244, tablo-hucre-bicim, kalan-borc-ortak-30a, kalan-borc-satir-31d, nakit-akis-sekme-30e, uyari-ufku-225, kullanici-yetki-210, whatsapp-213, sema-kapisi-bs7 + yedekten geri yükleme testleri; lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci.
- e2e: `run.mjs` (sütun çubuğu 1619–1630), senaryo-211, 213, 218, cari-243, form-izolasyon-243 ve yeni senaryo. Hız: 100.000 satır + 500 elle eklenen kayıtta `view` önce / sonra.

## 7. KOMŞULAR (aramam: `dataset.view(`, `recordTitle|recordLabel|detail-title`, `Object.keys(row)|HOF.data?.rows`, `extractPhones|wa.me|waNumber(`, `patch-bundle`)
- `dataset.view(`: profile 363 / 432 / 599, trpc 15, plans 1772, insight 38 / 201, report-center 3152, dues 76, workspace 214 / 776 / 792, reports 91, plan-transfer 173 → hepsi satırları okur, `__hofName` ve boş hücreler onlara zarar vermemeli.
- `recordLabel` / `personOf`: hof-accounts.js 1087–1118, hof-plans.js 194 / 242 / 270 / 276, hof-workspace.js 45–47. `extractPhones`: hof-accounts.js 546, hof-invoices.js 2767, hof-plans.js 464, hof-workspace.js 1268 → aynı yardımcı, ayrı kopya yazılmaz.
- Sütun adı kalemi, '+ Ekle / × Sil', kolon türü menüsü aynı başlık satırındadır.

## 8. KILAVUZA GİRECEK CÜMLELER (bölüm 5, 'Sütun ekle / sil' maddesinin altı; kılavuz (HTML + PDF) ANA OTURUMUNDUR, sen yazmazsın)
- **Sütunları sırala** (yönetici): başlığın üzerine gelip **⇄ Sırala**'ya basın (dokunmatikte **Ayarlar → Kolon Başlıkları → Sütunları Sırala**), sütunları ↑ ↓ ile dizin, **Sırayı Kaydet**. Sıra bütün bilgisayarlarda, kartta, formda ve Excel çıktısında aynıdır; yeni Excel yüklemek onu bozmaz. **Excel'deki Sıraya Dön** ilk hâline getirir.
- **Kayıt adı:** **Yeni Kayıt**'ta en üstteki **Kayıt Adı** kartın başlığı olur; sonra değiştirmek için başlığın yanındaki **✎**. Boş bırakırsanız program adı kendisi seçer. Kayıt adı cariye geçmez.
- Yurt dışı numarayı **+** ya da **00** ve ülke koduyla yazın; **WhatsApp** o numarayı açar.
- Google Sheets'e bağlı, dosya no'su ve kişisi olmayan tabloda kayıt adı yazılmış satır Sheets'te değişirse eşitleme yöneticinin onayını bekler.
- SÜRÜM NOTU (kılavuza değil): boş alanlı kayıtla bozulmuş sütun sırası, güncellemeden sonraki ilk açılışta Excel'deki sırasına döner.
- Görüntüsü değişen ekranlar: `k04-ana-ekran.jpg`, `k05-detay-acilir-liste.jpg` (kart başlığında ✎).

## 9. BİLİNEN SINIRLAR
- Sheets'te adı değiştirilen sütunun yeri kaybolur; yeni sütun gibi komşusunun yanına girer. Daha önce başka sıralı Excel'le bozulmuş sıra kendiliğinden düzelmez, yönetici bir kez dizer; boş alanlı kayıtla bozulmuş sıra güncellemeden sonra kendiliğinden düzelir.
- Dosya no'su ve kişisi olmayan Sheets tablosunda adı yazılmış satır Sheets'te değişince eşitleme yönetici onayını bekler (bugünkü davranış).
- Zil ve Vade Takip'te Kayıt Adı yazmaz; önceden üretilmiş belgelerin adı değişmez; aynı hücrede yalnız boşlukla ayrılmış iki numara tek numara sanılabilir.

## 10. DOSYA ALANI
- `server/lib/dataset.mjs`: `writeLayout`, `view`, `migrateSchema`, `commitInto`, eşitleme, yeni sıra / ad işlevleri, dışa açılanlar · `server/lib/dataset-bonds.mjs`: `layoutOf`
- `server/lib/insight/columns.mjs`: `analyzeColumns`, `primaryColumns` · `server/lib/insight/quality.mjs`: `recordTitle`
- `server/routes/workspace.mjs`: kayıt açma, düzeltme, `tabColumnsOf`, yeni `columns/order`, `sources/columns`, `export.xlsx` · `server/routes/trpc.mjs` · `server/routes/insight.mjs` (kolon adları) · `server/routes/report-center.mjs` ('Tablo Verisi', `caseTitles`) · `server/routes/trash.mjs`
- `client/assets/app-b419c601a3.js`: `dT` ve çağrısı · `hof-core.js`: `HOF.data`, `selectedCase` · `hof-insight.js`: `applyDetailTitle` · `hof-table.js`: `newRecord` · `hof-plans.js`: `nameColumn`, `personOf`, `recordLabel`, 276 · `hof-workspace.js`: `extractPhones`, `accountFirst`, telefon penceresinin `pretty`'si · `hof-colops.js` · `hof-columns.js`: `currentColumns`, ayar bölümü · `hof-grid.js`: `layoutKey` · `hof-ui.css`: `.hof-colops`, sıralama listesi, başlık kalemi
- YENİ `test/sutun-sirasi-kayit-adi-254.test.mjs`, YENİ `test/e2e/senaryo-sutun-sirasi-254.mjs`, `test/e2e/run.mjs` (yalnız 455; dosyayı `ekran` paketi de değiştirir). CI dosyaları ve kılavuz senin alanın DEĞİL (bölüm 6, 8).
