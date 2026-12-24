# MI-1 + MI-3 — ÇÜRÜTME NOTU (22.12.2026)
Kod: `ana-yk/son3` (1b62dd023). Deneme: tasarımın yaması (`dene-yama.py`) kendi kopyama uygulandı (`kopya/`). Betik → çıktı bu klasörde: `<ad>.mjs` → `<ad>-tasarim.out` (yama), `-bugun.out` (son3),
`-duzeltilmis.out` (yama + `duzeltme.py`). Kısaltma: S/ = server/, C/ = client/assets/. `resim/tasarim-*` görüntüleri son (düzeltilmiş) koşunundur; kanıt .out dosyalarıdır.
SONUÇ: iki kök neden ve "satırlara dokunma, sırayı ayrı listede tut" yönü ayakta. Ama 2.1'deki liste tarifi EKSİK: yazıldığı gibi kodlanırsa dolu sütunlar ekrandan, karttan, formdan ve Excel'den kaybolur.

## 1. DÜZELTİLMESİ GEREKENLER
### Veri görünmez olur
1. **Yalnız DÜZELTMEDE yaşayan sütun ekrandan kaybolur.** Tasarım 2.1 listeyi (1) içe alınan satırlardan, (2) elle eklenen kayıtlardan, (3) '+ Ekle'den kurar; `overrides` listede yok. Bugün satırda olan her anahtar görünür.
   - 'Veriyi Kaldır'dan sonra kalan elle eklenmiş kayıt (yalnız ODA yazılmış, TARİH ve MÜLK SAHİBİ sonradan karttan yazılmış): bugün tablo ve kart `ODA | TARİH | MÜLK SAHİBİ`; yamada yalnız `ODA` (ekran-bugun.out / ekran-tasarim.out 1).
   - NOTUM sütununa değer yazılmış, sonra o sütunu olmayan Excel 'Yerine Koy': bugün NOTUM = 'Anahtar komşuda' tabloda, kartta, formda; yamada üçünde de yok (ekran 2, sira 3). Veri silinmez ama kullanıcı onu göremez.
   - Bu, müşterinin senaryosunun ta kendisi: boş bırakılan alanın sonradan doldurulması düzeltmedir.
2. **Sekmesiz satırların tablosu BOŞ çıkar.** `tabColumns()` sekmesi olmayan satırı atlar (S/lib/dataset.mjs:164–165); liste `[]` olur, `dT` bütün sütunları siler. Gerçek yol var: sekme adı okunamayan Google Sheets
   (S/lib/sheets.mjs:229 `title: ""`). Koştum: bugün `TARİH | TİP | METRE | ODA | KAT`; yamada başlık yok, 2 satır boş (sekmesiz-bugun.out / -tasarim.out). Tasarımda bu durum hiç yazılmamış.
   - ÇÖZÜM (1 ve 2): liste ayrıca sekmesiz satırların ve düzeltmelerin sütunlarını alır. DENENDİ (duzeltme.py; üç durum da bugünkü sütunları gösteriyor). Emniyet olarak ekran / form / Excel, 'satırda olup listede olmayan sütunu
     SONA ekler' (gizlenen sütun satırdan zaten çıkmış olur; bu ek kural denenmedi).
### Karara aykırı sıra
3. **'Yeni sütun soldaki komşusunun sağına' 'Devamı Olarak Ekle'de TUTMAZ.** Yama komşuyu birleşik satırlardan arar; eski satırlar önce geldiği için yeni sütun hep sona düşer. Koştum: Excel `TARİH, CEPHE, TİP…` → sonuç `… MÜLK SAHİBİ,
   CEPHE` (sira-tasarim.out 1). Tasarımın deneme.mjs'i geçti, çünkü eklenen tek satır var olan satırın YERİNE yazılıyor (kişi sütunu yok). Komşu GELEN dosyanın kendi başlık sırasından aranmalı. DENENDİ: TARİH | CEPHE | TİP…
4. **'Excel yüklemesinde ad eşleşirse yeri korunur' (S6) YANLIŞ, tarif edilen yerde.** 2.1 saklamayı '`apply` çağrısının önüne' koyuyor; orası `migrateSchema`'dan SONRA (S/lib/dataset.mjs, commitInto). 'Yerine Koy'da satırlar hâlâ eski adı
   taşır, yeni ad canlı sayılmaz, düşer. Koştum (`order` içinde yeniden adlandırma eklenmiş hâliyle): yönetici METRE'yi başa almış, dosyada METREKARE → 3. sıraya döndü. Saklama `migrateSchema`'dan ÖNCE olunca başta kaldı (sira-kaydirma-once.out 5).
5. **Bir yüklemede eksik olan sütunun yeri unutulur.** Yönetici TİP'i başa almış; TİP'siz Excel, sonra TİP'li Excel → TİP 2. sırada (sira-tasarim.out 7). Karar: 'yeniden yükleme sırayı değiştirmez'. Saklanan listeden o an olmayan ad
   SİLİNMEMELİ, yalnız gösterimde atlanmalı. DENENDİ: TİP başta.
   - 3–5 birlikte ~10 satır; düzeltilmiş kopyada tasarımın 35 denetimi yine geçti (deneme-tasarim-duzeltilmis.out, kalan 0) ve 9 sunucu test dosyası 108 / 108 (testler.out).
### Kişi sütunu yine değişebiliyor (MI-3)
6. **Programın KENDİ Excel çıktısı geri yüklenince 'Kayıt Adı' kişi sütunu olur.** Araç tablosunda 3 ada → Excel'e Aktar → başka sayfaya yükle: kişi ŞOFÖR → 'Kayıt Adı', Veri Sağlığı 100 → 70 (ad-tasarim.out 2). Aynı sayfaya 'Yerine Koy' sorunsuz.
   Tasarım 'Excel'de KAYIT ADI varsa çözümleme bugünkü gibi' diyor; ama bu dosyayı artık program üretiyor. ÖNERİ: başlık birebir 'Kayıt Adı' ise yükleme sekmeyi işaretlesin; başka yazımlar bugünkü gibi. KULLANICIYA SORULMALI: kullanıcının
   kendi Excel'inde aynı başlık varsa kişi sütunu yalnız yeni yüklemede değişir.
7. **Ad önce yazılmış, sonra Excel'e KAYIT ADI sütunu eklenmişse İKİ sütun olur:** `… KAYIT ADI | Kayıt Adı`, kişi sütunu KAYIT ADI (ad-tasarim.out 3). Tasarım yalnız ters sırayı (Excel önce) denemiş.
8. **'Kayıt Adı' yazımı KAYIT ADI'na 'kendiliğinden düşer' (1.4) her zaman doğru değil.** Tabloda ADI da varsa `applyPatch` iki eşleşme bulur (S/lib/sources.mjs:55–56), ikinci sütun açılır; elle eklenen kayıtta `applyPatch` hiç çalışmaz (dataset.mjs
   view, records döngüsü), yine ikinci sütun (kendi-adi-tasarim.out). Alan adını SUNUCU çözmeli: sekmede aynı katlanmış adlı sütun varsa yazma ona gider.
### Bozulan kullanım
9. **Sheets'e bağlı, Dosya No'su ve kişisi olmayan tabloda ad vermek eşitlemeyi DURDURUR.** Adı yazılmış satırda Sheets'te bir hücre değişince bütün tablo 'yönetici onayı' bekler, öbür satırların değişikliği de gelmez (ad-tasarim.out 6: `held:true`,
   `reason:"bonds"`). Kural eski (her düzeltmede böyle), ama MI-3 onu her adlandırılmış kayda yayar; emlak tablosunda sık olur. Tasarım yalnız Excel'in onay sorusunu yazmış. En azından kabul hücresi + kılavuz cümlesi; davranış sorusu kullanıcıya.
10. **80 karakterden uzun ad başlıkta GÖRÜNMEZ**, program sessizce eski kurala döner (C/hof-insight.js `useName`: `name.length <= 80`). Kutu ve kalem 80 ile sınırlanmalı; tasarımda sınır yok.
11. **'Tablodaki Kayıt' seçilince cari adı:** 3.2 `recordLabel`'a adı ekliyor; C/hof-plans.js:276 aynı işlevi CARİ ADI için kullanıyor (`personOf(row) || recordLabel(row)`). Etiket değişince kişisi boş kayıtta cari adı 'Köşe Portföy · …' dolar; hücre 21 yalnız
    Tahsilat yolunu sınıyor. Cari adı için adsız etiket ayrı işlev olmalı (koddan; koşulmadı).
### Metin
12. Hazır yamada 'Kayıt Adı'na görünen ad verme 400 ('bu veride yok') ve silinince işlem geçmişine 'dolu hücre 0' yazılıyor (ad-tasarim.out 4, 5): ad satırdan çıkarıldığı için S/routes/insight.mjs:202 ve workspace.mjs `tabColumnsOf` sayımı onu görmez. Tasarım
    birincisini 'listeye bağlanır' diye anıyor, ikincisinin SAYIMI yazılı değil.
13. 1.4'ün ad-sutunu denemesinde rapor sütunu hep `404` (ad-sutunu.out): 'Tablodaki Kişiler' orada hiç ölçülmemiş. Ben ölçtüm, yama değiştirmiyor (bölüm 4).

## 2. ATLANAN KOMŞULAR
Arama: `Object.keys|entries(row…)`, `columnOrder(`, `dataset.view(`, `HOF.data?.rows`, `selected.title`, `recordLabel(`, `columns_json` / `saveColumns`.
- **'⚠ İşaretlenen hatalar' sekmesi** (app paketi `hofP`): adı `view.columns`'da yok; aynı kayıt burada Excel sırasında, asıl sekmede yöneticinin sırasında (sekmesiz-tasarim.out: `NOT…AD SOYAD` ↔ `AD SOYAD…NOT`). Satırın kendi sekmesinin sırası kullanılmalı.
- **Serbest sayfada personelin başka sütun yolları** (uc-iddia.out C, hepsi 200): boş kolonu silme, araya kolon, 'Toplam' kolonu, sığmayan yapıştırma (`grow`: 4 kolon birden). S1-A yalnız 'kolon ekleme, başlık değiştirme, geri alma' diyor;
  kilit dördünü de kapsamalı. Kolon içeriğini yer değiştirerek yapıştırma hücre yazmaktır, kilit onu ENGELLEMEZ; kullanıcıya söylenmeli.
- **Aynı ada başka sütunun GÖRÜNEN adıyla sahip olmak:** yönetici TİP'e 'Kayıt Adı' görünen adını vermişse ad yazılınca iki 'Kayıt Adı' başlığı olur (ad-tasarim.out 4). İşaretlemeden önce görünen adlara da bakılmalı.
- **'Veriyi Kaldır' sıra ayarını silmez** (S/lib/dataset.mjs `remove`, silinen ayar listesinde `columnLayout` yok): aynı sekme adıyla yeni Excel ESKİ sırayla açılır (sira-tasarim.out 6). Karara aykırı değil; tasarımın 'Veriyi Kaldır' satırı bunu yazmıyor.

## 3. KABUL HÜCRELERİ
Beklenenler karar metninden; 1, 2, 3b, 5–11, 14–19 ayırt edici. Düzeltilecek / eklenecek:
| Hücre | Neden | Veri → beklenen |
|---|---|---|
| 3 | 'Devamı' hâli yanlış kodu geçiriyor: tek satır var olanın yerine yazılıyor, CEPHE de sona yakın | kişi sütunu dolu, hepsi YENİ satır, CEPHE TARİH'in sağında → TARİH, CEPHE, TİP… |
| 20 | yalnız KAYIT ADI ile ayırt etmez | + ADI sütunu; + elle eklenen kayda karttan ad; + ad önce, Excel sonra → hep tek sütun |
| 22 | yalnız Dosya No'lu (kolay) hâl | Dosya No ve kişi yok, Sheets'e bağlı, adlı satırda hücre değişir → verilen karara göre |
| YENİ a | bulgu 1 | elle eklenen kayda TARİH sonradan yazılır, 'Veriyi Kaldır' → TARİH tabloda, kartta, formda, Excel'de görünür |
| YENİ b | bulgu 1 | düzeltmesi olan sütun yeni Excel'de yok → sütun değeriyle görünür |
| YENİ c | bulgu 2 | sekme adı okunamayan Sheets → bütün sütunlar görünür |
| YENİ d | bulgu 4, 5 | başa alınan METRE, dosyada METREKARE → başta; başa alınan TİP bir yüklemede yok, sonra var → başta |
| YENİ e | bulgu 6 | Excel'e Aktar → başka sayfaya yükle → kişi sütunu ve Veri Sağlığı aynı |
| YENİ f | bulgu 10, 11 | 81 karakterlik ad → kutu kabul etmez; kişisi boş kayıt 'Tablodaki Kayıt' ile seçilir → cari adı Kayıt Adı DOLMAZ |

## 4. ÇÜRÜTÜLEMEYENLER (kendi betiğimle)
- Boş alanlı kayıt sırayı bozuyor ve kişi sütununu değiştiriyor: `TARİH | ALICI | SATICI | TUTAR` → `SATICI | TUTAR | TARİH | ALICI`, kişi ALICI → SATICI; 'Tablodaki Kişiler'de ilk kişi 'Ali Ak' → 'Oya Gül' (uc-iddia.out A). S5 gerçek bir rapor hatası.
- 'Kayıt Adı' düzeltmesi bugün ADI hücresini eziyor (uc-iddia.out B: ADI = 'Bahçeli Ev').
- Kayıt Adı çözümlemeye kapalıyken kişi sütunu, Veri Sağlığı, Tablodaki Kişiler, Vade Takip, Nakit Akışı üç tabloda (emlak, sahipli, araç; 20 satır, 3 ad, biri 'Toplam Yapı Dükkanı') BİREBİR aynı (ad-tasarim.out 1).
- Veri sekmesinde personel sırayı API'den değiştiremiyor: yalnız yeni alan adı gönderip SONA sütun ekleyebiliyor (bugün de böyle). `sources.manage` varsayılanı yalnız yönetici (S/lib/permissions.mjs:105).
- Serbest sayfa ile Excel / Sheets sekmesi AYNI yoldan geçmiyor; tasarım bunu doğru ayırıyor (sıra `columns_json`'da, S/lib/free-sheets.mjs:52). Veri sekmesindeki çözüm müşterinin tablosu serbest sayfaysa İŞE YARAMAZ; orada 2.3 + S1 gerekir.
- Altı ana dosya v2.5.2 ile aynı (`cmp`, kendim koştum). Devir bu ayara yazmıyor: settings 'alan' (S/lib/devir/apply.mjs:42). Yedekte ayar aynı dosyada (koddan).
- GÜNCELLEME: bozulmuş tabloda sıra ilk açılışta kullanıcıya sorulmadan Excel sırasına döner. Karara uygun ama ALIŞILMIŞ görüntü değişir; sürüm notuna bir cümle yazılmalı. Başka Excel ile değişmiş sıra yerinde kalır.
- En küçük çözüm mü: evet. Satırı yeniden dizmek 1.3'teki tuzağı açar; daha dar yol bulamadım. 1–5'in düzeltmesi aynı işlevin içinde kalıyor.

## 5. GÖSTERİLEMEDİ / OKUNMADI
- Müşterinin tablosunun türü GÖSTERİLEMEDİ: görüntüler bende yok. Tasarımın ölçüsü (A, B, C harfleri; satır numarası) ana oturumca uygulanmalı; yanıt gelmeden MI-1'in müşteriye yarayacağı söylenemez.
- 'Veriyi Kaldır'dan sonra sıra 'artık oynamaz': silinmiş sayılan kayıtta doğru (ad-tasarim.out 7); kaydın veritabanından gerçekten kalkması denenmedi.
- DENENMEDİ: pencere (ürün kodu yok), iki açık tarayıcı, 100.000 satırda süre, yedekten dönüş ve devir koşusu, Windows, serbest sayfa dizme / formül (tasarımın hesabı okundu, yeniden koşulmadı), 11. bulgunun ekranı, e2e yığını ve tam npm test (yasak).
- OKUNMADI: hof-free.js, hof-chips.js ve hof-alerts.js'in tamamı; 3.3'teki test listesinin kalanı.
- SONRAKİ SÜRÜME: `/columns/order` ucu liste olmayan girdiyi açık iletiyle reddetsin; ad içinde telefon yazılırsa karttaki WhatsApp önce onu seçebilir (C/hof-workspace.js:334; MI-2 'Kime?' penceresi kapatır).
