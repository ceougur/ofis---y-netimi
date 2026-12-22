# MI-1 (sütun sırası) + MI-3 (kaydın adı) — TASARIM NOTU (2.5.4 hazırlığı, 22.12.2026)

Kod: `/root/destek-ortam/ana-yk/son3` (HEAD 1b62dd023). Bu notun dayandığı altı ana dosya v2.5.2 ile bayt bayt aynı (dataset.mjs, app paketi, insight/columns.mjs,
workspace.mjs, hof-insight.js, hof-table.js; `cmp`). Betikler ve çıktılar bu klasörde: `<ad>.mjs` → `<ad>.out`; koşucu `kos.sh`. Kısaltma: S/ = server/, C/ = client/assets/.

## 1. BUGÜN NASIL ÇALIŞIYOR

### 1.0 ÖNCE BU: müşterinin tablosu hangi tür? (girdiyle çelişki)
- Girdi "serbest sayfa" diyor; MI-3 görüntüsü buna UYMUYOR. 'Portföy · Kayıt 1' üst satırını program yalnız VERİ SEKMESİNDE (Excel / Sheets / Yeni Kayıt) yazar (C/hof-insight.js:269); serbest
  sayfada üst satır 'SERBEST · 1. SATIR', başlık satırın ilk metin değeridir (C/hof-insight.js:255–259; koştum: ekran-bugun.mjs → "ÜST: SERBEST · 1. SATIR | BAŞLIK: DAİRE").
- Serbest sayfada 'Yeni Kayıt' düğmesi HİÇ görünmez (koştum: ekran-bugun → düğme 8 sn'de bulunamadı; resim/serbest-sayfa.png). Müşteri "portföye kayıt yaparken" diyor → veri sekmesi.
- Görüntüden ayırt etme: serbest sayfada başlıkların üstünde A, B, C harfleri, solda satır numarası ve 'SERBEST SAYFA' etiketi vardır; veri sekmesinde yoktur (resim/ iki görüntü).
  MI-1 görüntüsünü ben görmedim (DOĞRULANMADI); ana oturum bu ölçüyle bakmalı. Aşağıdaki tasarım iki türü de kapsar.

### 1.1 Dört tablo türü (koştum: turler.mjs, çıkış 0; asıl sıra TARİH | TİP | METRE | ODA | KAT)
| Tür | Sırayı kim belirliyor | Boş alanlı yeni kayıt (yalnız ODA) | Sonradan TARİH yazma | Başka sıralı kaynak | Bütün satırlar silinince |
|---|---|---|---|---|---|
| Excel | satırların anahtar sırası, elle eklenen kayıt EN ÖNDE | BOZULUR: ODA başa | düzelmez | 'Yerine Koy' ve 'Devamı Olarak Ekle' BOZAR (ana oturumun sutun-diger.out d, e) | sütun KAYBOLUR: yalnız ODA, TARİH kalır (form da) |
| Google Sheets | aynı | BOZULUR (yalnız KAT → KAT başa) | aynı kod yolu; ayrıca koşulmadı | Sheets'te sütun taşınınca eşitleme sırayı değiştirir | koşulmadı (aynı kod) |
| Serbest (elle açılmış) | sayfanın kendi başlık listesi (`columns_json`) | BOZULMAZ | BOZULMAZ | kaynağı yok | başlıklar kalır (S/lib/free-sheets.mjs:62; koşulmadı) |
| Serbest (Excel'den) | aynı | BOZULMAZ | koşulmadı (aynı kod) | yeniden alınca YENİ sayfa açılır ('SATILIK (2)'), eskisi değişmez | aynı |
| Yalnız elle girilmiş ('Veriyi Kaldır' sonrası) | kayıtlar, EN YENİ önce | BOZULUR | — | — | — (sekme adı da kaybolur, satır sekmesiz) |

- Kök: `view()` elle eklenenleri `created_at DESC` ile içe alınanların önüne koyar (S/lib/dataset.mjs:498–506, 532), kayıt yalnız dolu alanı saklar (S/routes/workspace.mjs:136–141), ekran sütunu
  anahtarların ilk görülüş sırasından kurar (app paketi `dT`, C/app-b419c601a3.js:222).
- SERBEST SAYFADA PROGRAM SIRAYI BOZMAZ, KİŞİ BOZABİLİR: PERSONEL rolü başa kolon ekledi (200), başlığın adını değiştirdi (200), iki kolonun içeriğini yer değiştirdi (200), 'Geri Al' yaptı
  (200); yalnız DOLU kolon silmek 403 (turler.out 3a; yetkiler S/routes/free.mjs:65, 72, 77, 83, 110). Müşterinin "biri oynuyormuş" sözü bu türde kelimesi kelimesine doğru olabilir.
- Veri sekmesinde personel '+ Ekle / × Sil' çubuğunu ve ad kalemini görmez, sunucu da 403 verir (ekran-bugun.out son satır; sira-cozumleme.out C).

### 1.2 Sırayı okuyanlar — bugün TEK YER DEĞİL
| Okuyan | Nereden | Bozuk sırayı görür mü |
|---|---|---|
| Ekrandaki tablo, CSV, tarayıcıdan yazdırma | app paketi `dT` (CSV aynı `w.columns`; yazdırmanın ayrı kodu yok, C/hof-ui.css:5807 yalnız kaydırma çubuğunu gizler) | evet |
| Detay kartı, 'Düzenle' penceresi | aynı `w.columns`; pencere karttaki kutulardan (C/hof-table.js:250–266) | evet |
| Yeni Kayıt formu | S/routes/workspace.mjs:774–785 (elle eklenenleri sona alır) | yalnız kaynak değişince ya da satırlar silinince |
| Excel'e Aktar | S/routes/workspace.mjs:814 `columnOrder(sheet.rows)` | evet (koddan; koşusu 2.5'te) |
| Raporlar → 'Tablo Verisi' (ekran / PDF / Excel) | S/routes/report-center.mjs:3152–3156 kendi döngüsü | evet (koddan) — GİRDİDE YOKTU |
| Kolon Adlarını Değiştir penceresi | C/hof-columns.js:72–88 kendi döngüsü | evet |
| + Ekle / × Sil / geri getir | `tabColumnsOf` S/routes/workspace.mjs:212; yer `added[].after` ile (S/lib/dataset.mjs:230–265). Silinen sütun geri gelince ESKİ yerine döner (koştum: sira-cozumleme D) | — |
| Elle genişlik | `hof.colw`, anahtarı BAŞLIKLARIN SIRALI LİSTESİ (C/hof-grid.js:36) | SIRA DEĞİŞİNCE ELLE GENİŞLİK KAYBOLUR (koştum: EMLAK TİPİ 294 px → 94 px) |
| Arama | satırın bütün değerleri (app `hofTextOf`; C/hof-search.js) | sıradan bağımsız |
| Mobil | tablo kayıtları mobilde YOK (client/mobil ve S/lib/mobile*.mjs'te dataset / records okuması bulunamadı) | — |
| Karttaki WhatsApp | karttaki İLK cep numarası (C/hof-workspace.js:333–339) | sıra değişirse başka numara seçilebilir → MI-2'ye not |

### 1.3 EN BÜYÜK TUZAK: çözümleme de satırın anahtar sırasını okuyor
- Kişi sütununda eşitlik olursa SOLDAKİ kazanır (S/lib/insight/columns.mjs `best`: `value > top`). Koştum (sira-cozumleme A): ALICI + SATICI sütunlu tabloda kişi sütunu ALICI; yalnız SATICI + TUTAR
  yazılmış BİR kayıt eklenince kişi sütunu SATICI oldu. Yani bugün boş alanlı bir kayıt, raporun ve kart başlığının kişisini değiştirebiliyor (önceden var olan hata; bkz. 5, S5).
- Sıraya bakan öbür kararlar: Vade Takip'te 'plaka mı kişi mi önde' (S/lib/insight/dues.mjs:666), Veri Sağlığı'nda kaymış satır (komşu sütunlar; quality.mjs `brokenRowReason`), istemcide cari ön
  dolumundaki ad ve telefon (C/hof-plans.js:157–200). SONUÇ: yöneticinin dizdiği sıra çözümlemeye verilirse kişi sütunu değişebilir; verilmemeli.

### 1.4 Kaydın adı bugün
- Başlık: kişi sütunu doluysa o (C/hof-insight.js:243–270; `insight.primary.person` BÜTÜN sekmelerden tek sütun); boşsa paketin kuralı: adında 'id / no / ad / kod / isim …' geçen İLK sütun ('ADRES' içindeki
  'ad'), o da boşsa 'Kayıt N' (app `dT` → `identityColumn`). Koştum: 'Örnek Sahip Bir' / 'Gül Sokak 3' / 'Kayıt 1'.
- KARTTAKİ KALEM bugün kaydın adını DEĞİL, sütunun görünen adını değiştirir ('Kolon Adlarını Değiştir'; yalnız yönetici, C/hof-columns.js:45). Değer ✎ / 'Düzenle' ile yazılır (records.edit). Başlığın yanında kalem yok.
- Sıradan bir 'Kayıt Adı' sütunu eklenirse (koştum: ad-sutunu.mjs; 20 kayıt, 3'üne ad): **KARARA AYKIRI değişiyor** —
  | Tablo | Kişi sütunu | Veri Sağlığı | Vade Takip |
  |---|---|---|---|
  | Mülk Sahibi / Ad Soyad dolu | aynı | puan aynı 100, denetlenen 80 → 76 | aynı |
  | kişi sütunu olmayan emlak | yok → 'Kayıt Adı' | 100 → 82, '17 kayıt boş' bulgusu | 20 → 19 kalem |
  | araç (Plaka, Şoför) | ŞOFÖR → 'Kayıt Adı' | 100 → 55 | 20 → 19; şoför adı kaybolur |
  20 → 19'un nedeni: 'Toplam Yapı Dükkanı' adı satırı TOPLAM SATIRI saydırıyor (S/lib/insight/cells.mjs:121 `isTotalRow`). Ad serbest metin olduğundan bu gerçek bir tuzak.
- Kaydın sekmesi (`placeRecord`) yalnız içe alınan satırların sütunlarına bakar (S/lib/dataset.mjs:159–199) → değişmez (koddan). Kayıt kimliği içe alınan satırdan ve ESAS / DOSYA NO'dan
  (workspace.mjs:146–149) → değişmez (koddan).
- YETKİ: personel düzeltme yoluyla olmayan bir alana yazabiliyor (200) ve Yeni Kayıt'ta olmayan bir sütun gönderebiliyor (200); '+ Ekle' ona 403 (sira-cozumleme C). İlk adı yazmasına sunucuda engel yok.
- Excel'de KAYIT ADI varsa: '+ Ekle Kayıt Adı' 409; 'Kayıt Adı' alanına yazılan düzeltme KENDİLİĞİNDEN 'KAYIT ADI' sütununa düşer (`applyPatch`, S/lib/sources.mjs:46; koştum B).
- Excel yeniden yüklenince karttan yazılan ad: düzeltme olduğu için bağ kuralına girer. Dosya No'suz ve kişisi olmayan satırda bir hücre değişmişse eşleşmez; program ADIYLA söyler ve onay ister
  (409 'bonds-unmatched'), onaylanırsa o ad görünmez, öbürleri durur (koştum C: 'AD 0' gitti, 'AD 1', 'AD 2' kaldı).
- ADIN SAKLANDIĞI / HESAPLANDIĞI YERLER: bkz. 3.2.

## 2. EN KÜÇÜK TASARIM
DENENDİ: aşağıdaki 2.1, 2.2 (pencere hariç) ve 2.4'ün çekirdeği yalnız kendi kopyamda (`kopya/`, yama `dene-yama.py`, ~100 sunucu satırı) yazıldı; deneme.mjs 35 denetim geçti, kalan 0;
goc-ve-ekran.mjs v2.5.2'nin gerçek koduyla bozulmuş dosyayı açtı. Yama ürün kodu değildir, yol göstericidir.

### 2.1 MI-1 veri sekmeleri: sıra TEK YERDE hesaplanır, satırlara dokunulmaz
- `dataset.mjs` → yeni `screenColumns(sekme)`: (1) içe alınan satırların sütunları, silinmiş satırlar DAHİL (`tabColumns()` zaten bu sırada ve önbellekte); (2) yalnız elle eklenen kayıtlarda geçenler, EN ESKİ
  kayıt önce (yeni kayıt sırayı oynatamasın); (3) '+ Ekle' sütunları bugünkü `after` yerine; (4) saklanan sıra varsa o, saklananda olmayan sütun SOL KOMŞUSUNUN SAĞINA (solu yoksa başa);
  (5) gizlenenler yalnız gösterimde çıkar, listede YERİNİ KORUR.
- `view()` yanıtına `columns: { sekme: { order } }` eklenir. SATIRLARIN ANAHTAR SIRASI DEĞİŞMEZ → çözümleme, Vade Takip, raporlar, cari ön dolumu bugünkü girdiyi okur (1.3'teki tuzak kapanır;
  denendi: SATICI başa dizildi, kişi sütunu ALICI kaldı).
- Okuyanlar bu listeye bağlanır: app paketi `dT` (4. parametre; tablo + kart + CSV + Düzenle birlikte gelir), `sources/columns`, `export.xlsx`, 'Tablo Verisi' raporu, `hof-columns.currentColumns`,
  `tabColumnsOf`. `dT`'nin başlık / kalın hücre kuralı (`identityColumn`) DİZMEDEN ÖNCEKİ listeden hesaplanır (yoksa yöneticinin dizmesi 'Kayıt N' / Adres başlığını değiştirir).
- SAKLAMA: var olan `dataset.columns.layout` içinde `sekme.order` (asıl sekme adıyla). TUZAKLAR: `writeLayout` ekleme / silme olmayan sekmeyi SİLİYOR (S/lib/dataset.mjs:224) → `order` ve `name` de korunmalı;
  `migrateSchema` (1124–1139) yeniden adlandırılan sütunu `order` içinde de değiştirmeli.
- Yükleme / eşitleme: satırlar yazılmadan hemen önce, AYNI işlemde (`apply` çağrısının önünde, iki yer: `commitInto`, `sync`) görünen sıra `order` olarak saklanır. Yönetici hiç dizmemiş olsa da yeni Excel sırayı değiştirmez.
- Performans (ders 47): kayıtların taranması sekme başına ayrı değil, `view()`'un var olan kayıt döngüsünde BİR kez (denemede sekme başına ayrıydı; üründe öyle yazılmamalı).
- Elle genişlik: anahtar başlık listesi olmaktan çıkar, sekme (sayfa + sekme) olur; eski anahtar aynı başlık KÜMESİYLE bir kez okunup taşınır. Yalnız sıralı liste → küme yapmak YETMEZ: yeni sütun gelince yine
  kaybolur (denendi: 299 px → 88 px).

| Olay | Sonuç | Kanıt |
|---|---|---|
| 2.5.2'den güncelleme, sıra boş kayıtla bozulmuş | KENDİLİĞİNDEN DÜZELİR, göç yok | denendi: 'ODA SAYISI, ADRES, İLAN TARİHİ…' → Excel sırası |
| 2.5.2'den güncelleme, sıra başka sıralı Excel / Sheets'le değişmiş | düzelmez (eski sıra hiçbir yerde yok); yönetici bir kez dizer | koddan |
| Sekme adı kalemle değişti; sekme silinip geldi | sıra durur | denendi |
| Excel'in / Sheets'in KENDİ sekme adı değişti | yeni sekme sayılır, sıra kaynaktan (bugün silinen sütunlar da böyle) | koddan |
| Yedekten dönüş | yedekteki sıra (ayar aynı veri dosyasında) | koddan |
| Yeni şirket / yeni veri sayfası | boş başlar (ayar şirkete ve sayfaya özel, `sk()`) | koddan |
| Devir | değişmez (devir bu ayara yazmıyor; apply.mjs:42 'alan') | koddan |
| 'Veriyi Kaldır' | satırlar sekmesiz kalır; sıra en eski kayıttan başlar ve artık oynamaz | koddan |

### 2.2 'Sütunları Sırala' penceresi
- AÇILIŞ: başlık çubuğuna üçüncü düğme '⇄ Sırala' ('+ Ekle', '× Sil' yanında) VE Ayarlar → Veri → 'Kolon Başlıkları' bölümünde 'Sütunları Sırala' (çubuk yalnız fareyle çıkar; dokunmatikte tek yol bu).
  Tablo başlığına düğme KONMAZ: EK-5'in düğmesi orada ve iki yerleştirici birbirini iter (plan B.5 EK-5 (7)).
- DİZME: dikey liste; her satırda sıra no, görünen ad (kalemle verilen), ↑ ↓ 'Başa Al' düğmeleri; satır odaktayken Alt+↑ / Alt+↓; sürükleme ek kolaylık. Kaydet / Vazgeç; hiçbir şey kaydedilmeden değişmez.
  'Excel'deki Sıraya Dön' (Sheets'te 'Sheets'teki Sıraya Dön') `order`'ı siler; onay sorusu yok, kaydettikten sonra 'Geri Al'.
- YETKİ: yeni `POST /api/workspace/columns/order`, sunucuda `sources.manage` ('+ Ekle / × Sil' ile aynı; varsayılan yalnız yönetici). Bkz. S4.
- İKİ YÖNETİCİ: istek pencerenin açıldığı listeyi (`expected`) taşır; farklıysa 409 'Siz bakarken sütunlar değişti…', pencere yeni sırayla açılır (denendi). ÖBÜR BİLGİSAYARLAR: '+ Ekle'nin yayını
  (`changed(user,"source")`) aynen; açık Yeni Kayıt formu bozulmaz, değerleri sütun ADIYLA yollar (C/hof-table.js newRecord).

### 2.3 MI-1 serbest sayfa
- Sıra sayfanın KENDİ başlık listesinde kalır (ikinci bir sıra tutulmaz: ızgara, formül harfleri ve Excel çıktısı ayrışırdı). Yeni işlev `reorderColumns(kullanıcı, sayfa, kolon kimlikleri)`: anlık görüntü → formül
  başvuruları → `columns_json`. Pencere aynı, sayfanın '⋯' menüsünden açılır.
- FORMÜL: tek hücre / tek sütun başvurusu sütunla gider; birden çok sütunu kapsayan aralık (=TOPLA(A1:C1)) ancak o sütunlar yan yana kalırsa taşınır, kalmazsa dizme KAYDEDİLMEZ ve nedeni söylenir ('TOPLAM
  sütunundaki formül OCAK–MART arasını topluyor; bu sütunlar yan yana kalmalı'). Denendi (serbest-dizme.mjs): ilk ikisinde değerler aynı, üçüncüsünde engellenmezse sonuç DEĞİŞİYOR.
- 'Excel'deki Sıraya Dön' burada YOK (elle açılan sayfanın Excel'i yok, Excel'den alınanınki saklanmıyor); 'Geri Al' var. DİKKAT: `undo` records.edit ister → personel yöneticinin dizmesini geri alabilir;
  dizmenin anlık görüntüsünü yalnız dizme yetkisi olan geri alabilmeli.
- Personelin kolon eklemesi / başlık değiştirmesi: S1'in yanıtına bağlı.

### 2.4 MI-3: kaydın adı nerede dursun
| | A. Düz gerçek sütun (bugünkü '+ Ekle' gibi) | B. ÖNERİ: gerçek sütun, çözümlemeye KAPALI | C. Kaydın ayrı alanı (sütun değil) |
|---|---|---|---|
| Karara uyum ('sekmenin gerçek sütunu') | evet | evet | HAYIR |
| Kişi sütunu, Veri Sağlığı, Vade Takip | BOZULUR (1.4 tablosu) | aynı (denendi: çözümleme yanıtı ve son tarihler üç tabloda da birebir) | aynı |
| Arama, Excel, kart, sıralama | kendiliğinden | kendiliğinden | her biri ayrı yazılır |
| Excel yeniden yükleme | var olan düzeltme / bağ kuralı | aynı kural | yeni bağ türü gerekir |

B nasıl çalışır:
- İlk DOLU ad yazılınca sunucu sekmeyi işaretler (`layout[sekme].name = {by, at}`); ad kayıtta `values["Kayıt Adı"]`, Excel satırında düzeltme olarak durur. Göç yok; ad yazılmayan sekmede sütun hiç görünmez.
- `view()` işaretli sekmede bu alanı satırdan çıkarıp iç alan `__hofName` yapar: '__' alanlarını bütün çözümleme yolları zaten atlıyor ('Toplam Yapı…' tuzağı da kapanır). Ekrana giden yanıtta (trpc),
  Excel'de ve 'Tablo Verisi'nde 'Kayıt Adı' sütunu olarak geri konur.
- **PARA TARAFI TUZAĞI (bugünkü kodda koştum, adi-tuzagi.mjs):** tabloda 'ADI' sütunu varsa 'Kayıt Adı' alanına yazılan düzeltme KİŞİNİN ADINI EZER (`applyPatch` son sözcüğe bakıyor → {"ADI":"Bahçeli Ev"}). İşaretli
  sekmede 'Kayıt Adı', eklenen sütunlar gibi (`own`, S/lib/dataset.mjs:515–516) korunmalı ve işaret düzeltmeden ÖNCE konmalı. Denemede öyle; öbür hücreler aynı kaldı.
- `dT`'nin başlık kuralı 'Kayıt Adı'nı ATLAMALI: adında 'ad' geçtiği için yoksa adı boş kayıtlarda başlık Adres yerine 'Kayıt N' olur.
- İstemcide cari / taksit ön dolumu (`nameColumn`, C/hof-plans.js:157) 'Kayıt Adı'nı da atlar: PLAIN_NAME kalıbı ona uyuyor.
- FORM: kutu en üstte, 'Kayıt Adı', yardım: 'Boş bırakırsanız program adı kendisi seçer.' `sources/columns` yanıtı kutunun alan adını ayrıca verir (sütun henüz yokken de kutu görünsün); sütun listede ikinci kez çıkmaz.
- KART: başlığın yanına '✎ Kayıt Adını Değiştir' (records.edit), düzeltme yoluna yazar. Bugünkü ad kaleminin (sütun adını değiştirir) simgesi ve sözü ayrı kalmalı. Boşaltınca başlık bugünkü kurala döner.
- YETKİ: ilk adı personel yazarsa sütunu SUNUCU açar, `records.create` / `records.edit` yeter, işlem geçmişine yazılır (denendi, personel hesabıyla). Personele '+ Ekle' yetkisi verilmez.
- EXCEL'DE 'KAYIT ADI' VARSA (harf büyüklüğü fark etmez): ikinci sütun AÇILMAZ, kutu ve kalem o sütunu yazar, başlık önce ona bakar; sütun çözümlemede BUGÜNKÜ gibi kalır (denendi).
- SÜTUNUN YERİ: tabloda en SONA eklenir (öne konursa yöneticinin 'ilan tarihi önde' sırası bozulur); yönetici isterse taşır. Formda hep en üstte: kararların 'form = ekran sırası' kuralının tek istisnası.
- SERBEST SAYFA: Yeni Kayıt formu yok, kutu da yok; sayfada 'Kayıt Adı' başlıklı kolon varsa kart başlığı önce ona bakar (tek satır).

## 3. KOMŞULAR
### 3.1 MI-1 / ortak (arama: `dataset.view(`, `columnOrder(`, `Object.keys(row)`, `columns.layout`, `hof.colw`)
- Ekran yolu (listeye bağlanır): trpc.mjs:15, workspace.mjs:214, 776, 792–814, report-center.mjs:3152, insight.mjs:201 (yalnız ad listesi), hof-columns.js:72, app `dT`.
- Çözümleme yolu (DOKUNULMAZ): profile.mjs:363, 432, 599; dues.mjs:76; reports.mjs:91–100; plans.mjs:1772; plan-transfer.mjs:173; insight.mjs:38; dataset-bonds.mjs:31, 130; dataset-identity.mjs.
- Düzeni yazanlar: addColumn, hideColumn, unhideColumn, writeLayout, migrateSchema, Silinenler. App paketine başka 2.5.4 işi de dokunursa tek birleşimde yazılmalı.
### 3.2 MI-3: adı kendi hesaplayan her yer (arama: `recordTitle`, `detail-title`, `selectedCase`, `caseTitle`, `recordLabel`, `rowTitle`)
| Yer | Bugün | Öneri |
|---|---|---|
| Kart başlığı; Not, Telefon, Görev, Belge, Düzenle pencerelerinin üst yazısı | hof-core.js:1851 başlık metni | kendiliğinden ad |
| Yeni belge (case_title), belge zip adı | başlık YAZILDIĞI AN saklanır (documents.mjs:77, 113) | yeni belgede ad; eskiler değişmez |
| Veri Sağlığı, kart listeleri, mantık denetimi | quality.mjs:20 `recordTitle` | tek satır: önce ad (denendi) |
| Cari / taksitte 'Tablodaki Kayıt' seçimi | hof-plans.js:190 `recordLabel` | ad + bugünkü etiket |
| Tahsilat → 'Önce cari açın' ön dolumu | kişi → takvim kişisi → KART BAŞLIĞI (hof-workspace.js:45; hof-plans.js:276 benzer) | kişi boşsa Kayıt Adı CARİ ADI OLARAK DOLMAMALI; son çare bugünkü (adsız) başlık |
| Silinenler; raporlarda Kayıt sütunu (Notlar, Görevler, Belgeler, eski tahsilat) | trash.mjs:87, report-center.mjs:266: ham satırın ilk iki dolu değeri; DÜZELTMEYİ GÖRMEZ | ad varsa önce o (ortak küçük yardımcı) |
| Görev listesi, sohbet eki | kaydın iç anahtarı (hof-workspace.js:797, hof-chat.js:310) | değişmez → SONRAKİ SÜRÜME |
| Zil, Vade Takip | kişi / plaka (dues.mjs `computeDeadlines`), yoksa 'Kayıt' | KARAR: değişmez; bkz. S3 |
| WhatsApp (karttan) | yalnız numara, ad yok | değişmez; MI-2'nin 'Kime?' penceresi adı başlıktan okur |
| Arama | bütün hücreler | kendiliğinden (denendi: 'köşe port' → 1 satır) |
| Mobil | tablo kaydı yok | değişmez |
### 3.3 Koşulacak testler
- Değişen alan: table-columns, columns, dataset, free, export, insight, cards, reasoning, schema-flex, sessions, choices, trash, sources, dues, custom-sectors, upgrade-identity, serbest-aktar-210, formula, iz1-sayfa-pencere.
- Kişi / para komşusu: kayit-bag-31e (+birim), plan-case-link, plan-transfer, tablodan-aktar-244, rapor-tablodaki-kisiler-244 / -f1, tablo-borc-* (4 dosya), tablo-raporlari-u3-244, kalan-borc-*, reports,
  nakit-akis-sekme-30e, uyari-ufku-225, kullanici-yetki-210; ayar yazdığı için sema-kapisi-bs7 ve yedek geri yükleme testleri (ders 10); yeni dosya için ders 58'in beş testi.
- e2e: run.mjs, senaryo-211 (yazım), senaryo-218, senaryo-form-izolasyon-243, senaryo-kayit-bag-31e, senaryo-iz1-sayfa + YENİ senaryo (4. bölümün ekran hücreleri).

## 4. KABUL HÜCRELERİ (beklenen KARAR METNİNDEN; örnek sekme SATILIK, Excel sırası TARİH | TİP | METRE | ODA | KAT)
| # | Yapılan | Beklenen | Hangi yanlış kod geçerdi? (veri bunu ayırıyor) |
|---|---|---|---|
| 1 | Yalnız ODA dolu yeni kayıt; sonra TARİH yazılır | sıra aynı | 'dolu kaydı öne koyma' düzeltmesi: ODA seçildi, ilk sütun değil |
| 2 | Yönetici KAT'ı başa alır | tablo = kart = form = Excel = 'Tablo Verisi' = KAT, TARİH, TİP, METRE, ODA; ikinci bilgisayarda da | yalnız tabloyu dizen kod: beşi AYRI okunur |
| 3 | 2'den sonra ODA, CEPHE, TARİH, TİP, METRE, KAT sıralı Excel: 'Devamı' ve AYRICA 'Yerine Koy' | KAT, TARİH, TİP, METRE, ODA, CEPHE | yeni sütunu sona atan kod AYNI sonucu verir → 3b şart |
| 3b | Aynısı, YENİ sütunu TARİH'in sağında olan Sheets eşitlemesi (sıra METRE, TARİH, TİP, ODA, KAT) | METRE, TARİH, YENİ, TİP, ODA, KAT | sona atan ya da Excel'deki sıra numarasına koyan kod kalır |
| 4 | HİÇ dizilmemiş sekmeye başka sıralı Excel | sıra aynı | yalnız yönetici dizince saklayan kod |
| 5 | TİP silinir, kalanlar CEPHE, ODA, KAT, TARİH, METRE dizilir, TİP geri gelir | TİP, TARİH'in sağında | gizli sütunu listeden düşüren kod |
| 6 | Bütün Excel satırları silinir, yalnız ODA'lı kayıt kalır | bütün sütunlar durur | silinmemiş satırlardan sıra kuran kod |
| 7 | '+ Ekle' ya da ad değişikliği dışında hiçbir şey yapılmadan yalnız sıra saklanır, sonra başka sekmede sütun silinir | ilk sekmenin sırası durur | `writeLayout`'un temizliği |
| 8 | ALICI, SATICI eşit dolu; yönetici SATICI'yı başa alır | kişi ALICI; Tablodaki Kişiler, Vade Takip, Veri Sağlığı yanıtı dizmeden önceyle birebir | sırayı satıra işleyen kod |
| 9 | Personel: düğme yok, doğrudan istek | 403, sıra aynı | yalnız ekranda gizleyen kod |
| 10 | İki yönetici aynı eski listeyle kaydeder | ikincisi 409, birincinin sırası durur | son yazan kazanır |
| 11 | v2.5.2 koduyla bozulmuş dosya açılır | Excel sırası, elle dokunmadan | göç isteyen / yalnız yeni kayda bakan kod |
| 12 | EMLAK TİPİ elle 294 px; sıra değişir; sonra ilk 'Kayıt Adı' yazılır | iki adımda da 294 | başlık kümesini anahtar yapan kod ikinci adımda kalır |
| 13 | Serbest sayfa: TUTAR (=B1*C1) başa; ayrıca =TOPLA(OCAK:MART) bölünmeye çalışılır | ilkinde değerler aynı; ikincisi nedeniyle reddedilir, hiçbir şey değişmez | yalnız başlığı taşıyan kod |
| 14 | Yeni Kayıt, Kayıt Adı 'Köşe Portföy', Mülk Sahibi 'Örnek Sahip Bir', Adres 'Lale Sokak 12' | başlık 'Köşe Portföy'; Tablodaki Kişiler'de 'Örnek Sahip Bir' | üçü farklı: kişi sütununu değiştiren kod kalır |
| 15 | Aynısı, ad boş (üç alt durum: kişi dolu / yalnız adres / hiçbiri) | 'Örnek Sahip Bir' / 'Lale Sokak 12' / 'Kayıt N' | ikinci alt durum `identityColumn` tuzağını yakalar |
| 16 | Excel'den gelen kayda karttan ad; sonra boşaltma | ad; sonra 15'teki başlık | boş adı ad sayan kod |
| 17 | ADI + SOYADI sütunlu tabloda karttan ad | ADI hücresi ve kişi DEĞİŞMEZ | `applyPatch`'e bırakan kod |
| 18 | Plaka / Şoför / Muayene tablosunda 20 kaydın 3'üne ad, biri 'Toplam Yapı Dükkanı' | Veri Sağlığı puanı, kişi, 20 son tarih birebir | adı düz sütun yapan kod: 55 puan, 19 kalem |
| 19 | İlk adı PERSONEL yazar (formdan; ayrıca karttan) | sütun açılır, herkes görür; personel '+ Ekle'de yine 403 | yetkiyi gevşeten kod |
| 20 | Excel'de KAYIT ADI var | tek sütun; kutu ve kalem onu yazar | adı birebir karşılaştıran kod ikinci sütun açar |
| 21 | Kişisi boş, adı 'Köşe Portföy' olan kayıtta Tahsilat → 'Önce cari açın' | cari adı 'Köşe Portföy' DOLMAZ | başlığı olduğu gibi kullanan kod |
| 22 | Dosya No'lu tabloda ad verilir, Excel iki yolla yeniden yüklenir; iki sekme; aynı adlı iki kayıt | adlar kendi kaydında durur | adı satır sırasına bağlayan kod |

## 5. RİSK ve KULLANICIYA SORULMALI
RİSKLER: (a) sıranın ya da adın çözümlemeye sızması para tarafını değiştirir (hücre 8, 14, 17, 18, 21); (b) app paketi elle yamalanıyor, `node --check` + ekran şart; (c) `writeLayout` temizliği sırayı sessizce silebilir.
- **S1 — Serbest sayfada kilit (müşterinin tablosu bu türse asıl istek budur; önce 1.0'daki ölçüyle bakılmalı).** Personel bugün araya kolon ekleyip başlık değiştirebiliyor. A (ÖNERİ): yönetici 'Sütunları Sırala'da 'Sütunları
  Kilitle'yi açarsa personel yalnız hücre yazar; kolon ekleme, başlık değiştirme ve bunları geri alma yöneticide kalır. B: yalnız yer değiştirme yöneticide, kalanı bugünkü gibi. C: Uç durum böyle kalsın.
- **S2 — 'Kayıt Adı' sütunu '× Sil' ile silinirse.** A (ÖNERİ): öbür sütunlar gibi; tablodan, karttan kalkar, başlık bugünkü kurala döner, Silinenler'den adlarıyla geri gelir; o sırada kutu görünmez.
  B: yalnız tablodan kalkar, kartın başlığı adı göstermeyi sürdürür. C: Uç durum böyle kalsın (A gibi).
- **S3 — Kişisi olmayan kaydın zil / Vade Takip satırında bugün 'Kayıt' yazıyor.** Karar 'Vade Takip değişmez' diyor. A (ÖNERİ): değişmesin. B: yalnız kişisi ve plakası boşsa Kayıt Adı yazsın.
- **S4 — 'Yalnız yönetici'.** A (ÖNERİ): '+ Ekle / × Sil' ile aynı yetki; varsayılanda yalnız yöneticide, ama yönetici 'Veri Yükleme ve Oturumlar' yetkisini verdiği kişi de dizebilir. B: yetki verilmiş olsa bile yalnız yönetici rolü.
- **S5 — Önceden var olan hata (1.3): boş alanlı bir kayıt, iki taraf sütunlu tabloda kişi sütununu (ALICI → SATICI) değiştirebiliyor.** Tablo raporlarının kişisini etkiler; bu tasarım onu DÜZELTMEZ, kötüleştirmez de. A (ÖNERİ):
  ayrı bulgu olarak ele alınsın (çözümlemeye her zaman kaynağın sırası verilir; rapor sayısı değişebileceği için ders 43). B: Uç durum böyle kalsın.
- **S6 — Sheets'te sütunun ADI değişince** eşitleme onu yeni sütun sayar, yöneticinin verdiği yer kaybolur (denendi: METRE başta → M2, TİP'in sağına). ÖNERİ: Uç durum böyle kalsın (BİLİNEN SINIR); Excel yüklemesinde ad eşleşirse yeri korunur.

## 6. YAPIM SIRASI ve SÜRE
1. `screenColumns` + `columns` yanıtı + okuyanlar (hücre 1, 4, 6, 11) → 2. `order` ucu, saklama, yükleme / eşitleme (2, 3, 3b, 5, 7–10) → 3. pencere + genişlik (12) → 4. MI-3 çekirdeği (14–20) → 5. ad gösteren yerler (3.2; 21) →
6. serbest sayfa (13; S1'den sonra) → 7. yeni test dosyası + e2e senaryosu, eski kopyada kırmızı.
- SÜRE (ana oturum yazarsa): kod + yeni testlerin yazımı 15–30 dk; değişen alanın testleri, e2e senaryosu ve ekran yürüyüşüyle birlikte ~1 saat (~0,1 iş günü). DAYANAK: 1, 2 ve 4'ün çekirdeği olan yama ile
  üç deneme betiği 10:35–10:37 UTC arasında oluşup koştu (dosya saatleri); kalan adımlar ona göre büyütüldü. Test koşularının süresini ÖLÇMEDİM; tam `npm test`, CI ve dar kontrol bunun DIŞINDA. S1'in yanıtı
  beklenirken 1–5 ilerler.
- OKUNMADI: MI-1 / MI-3 müşteri görüntüleri; iş listesi ve -KAYIT'ın kalanı (yalnız EK-5 satırları); hof-free.js'in tamamı; Silinenler'in sütun geri getirme yolu.
- DENENMEDİ: pencere (klavye, dokunma, sürükleme), serbest sayfada dizmenin üründeki hâli (yalnız formül hesabı), 'Tablo Verisi' raporu, yedekten dönüş, devir, yeni şirket, iki açık tarayıcıda canlı yenilenme, 100.000 satırda
  süre, 'Önce cari açın' ön dolumu, gerçek Google Sheets (sahte yanıtla), Windows, npm test ve e2e yığını (görev gereği).
- SONRAKİ SÜRÜME: görev listesi ve sohbette kaydın iç anahtarı yerine adı; yalnız adı yazılmış (başka alanı boş) kayıt sayaçlarda boş satır sayılır.

## ÖNERİ (kapsam dışı)
- Yükleme önizlemesinde 'Sütun sırası korunacak' satırı (Excel'i yeniden dizip yükleyen kişi sıranın neden değişmediğini anlasın).
