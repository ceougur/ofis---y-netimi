GERİLEME / KARARA AYKIRI bulgu VAR (YÜKSEK yok · 3 ORTA · 1 DÜŞÜK)

# Dar kontrol — 2.5.4 `ekran` paketi
Yeni = t254-dalga1 (112c03d62), eski = 2.5.3 (`/root/destek-ortam/ana-yk/son3`). Aynı betik ikisinde de koşuldu. Betikler `/root/destek-ortam/dk-ekran/*.mjs`, ham çıktı `cikti/<betik>-<eski|yeni>.txt`, ekran görüntüleri `cikti/<eski|yeni>/`. Satır numaraları t254-dalga1'indir.

## Bulgular
### B1 (ORTA) Serbest sayfada Veri Sağlığı'na ulaşılamıyor
- Aykırı olduğu cümleler (AYNEN): "bağlı olduğu başka yerleri bozmadan"; "Veri Sağlığı penceresi tablo başlığındaki küçük düğmeden açılır; herkes görür."
- Üretim (`serbest.mjs`): Excel'li sayfaya serbest sayfa ekle → sütunlar Müşteri / Telefon / Tutar, 12 satır, ikisinin telefonu eksik → serbest sayfanın sekmesini aç. Yönetici ve personelde aynı.
- Eski: kartlar "Toplam Kayıt 12 · Tutar Toplamı 78.000 · Veri Sağlığı Orta · %94 1 bulgu"; karta tıklayınca "Veri Sağlığı: Orta (%94)" penceresi açılıyor. Yeni: yalnız "Tutar Toplamı 78.000"; Veri Sağlığı düğmesi görünmüyor, oysa analizde o sekmenin puanı hâlâ orta / 94 / 1 bulgu. Tek sekmesi serbest sayfa olan sayfada da böyle.
- Kalan yol: kodda Ayarlar → Verimi Analiz Et sonucundaki düğme var (denenmedi; sayfanın tümünü gösterir). Serbest sayfa açıkken bu sekmenin penceresine ve kart raporuna giden bir yol bulunamadı; Hızlı Arama "sağlık" sonuç vermiyor.
- Neden: düğme `.cases-panel > .panel-heading` içine konuyor (client/assets/hof-insight.js:574-575 `renderHealth`), serbest sayfada bu başlık gizli (client/assets/hof-ui.css:4280).
- En küçük düzeltme: `body.hof-free-mode` iken düğmeyi görünen bir yere, örneğin sekme kutusunun başlık satırına (`.category-heading`) koymak; tabloya dönünce eski yerine almak.

### B2 (ORTA) Bilgisayarın saati lisans servisininkinden biraz geriyse firma bilgisi ilk açılışta sorulmuyor
- Aykırı olduğu cümle (AYNEN): "Firma bilgisi ilk açılışta da sorulur".
- Üretim (`lisans.mjs`; deneme sayfa açıkken başlıyor, yalnız iki saat arasındaki fark değişiyor):

| Bilgisayar ne kadar geri | askContact | Açık sayfada | Sayfa hemen yeniden açılınca |
|---|---|---|---|
| 0 sn | true | soruldu (2,6 sn) | soruldu |
| 2 sn | false | sorulmadı | soruldu |
| 30 sn, 5 dk, 1 saat | false | sorulmadı | sorulmadı |

- Lisans hepsinde "deneme" ve yazılabilir; soru dışında belirti yok. Koda göre saat farkı kapandıktan sonraki ilk açılışta ya da saat başı tazelemede sorulur (beklenerek denenmedi). Eski sürümde eşik 2 gün olduğundan bu fark önemsizdi.
- Neden: server/lib/license.mjs:572 `askContact`: `now() - started >= contactAfterDays * DAY`. `started` servisin saatidir; eşik 0 olunca fark eksiye düşüp koşulu bozuyor.
- En küçük düzeltme: `started != null && (contactAfterDays <= 0 || now() - started >= contactAfterDays * DAY)`. Testi: servis saati 30 sn ileride, ilk gün `askContact === true`.

### B3 (ORTA, görünüm) Tek sekmeli sayfada 1366 ve 1536 px'te tablo adı ve sekme adı kesiliyor
- Aykırı olduğu cümleler (AYNEN): "sekme adı ve düzenleme düğmesi küçük olarak tablo başlığına geçer"; kabul hücresi 11 "tablo adı okunur".
- Üretim (`ek.mjs`), görünen / gereken genişlik (px):

| Sayfa / sekme adı | Ekran | Eski: tablo adı | Yeni: tablo adı | Yeni: sekme adı |
|---|---|---|---|---|
| 2026 Müşteri Takip Listesi / Müşteriler | 480 | 219 / 219 | 143 / 219 | 25 / 55 |
| aynı | 1366 | 219 / 219 | 130 / 219 | 20 / 55 ("M…") |
| aynı | 1536 | 219 / 219 | 167 / 219 | 35 / 55 |
| Kiralık ve Satılık Portföy / Portföy Listesi | 1366 | 202 / 202 | 118 / 202 | 32 / 78 |
| Dosya Listesi / Sayfa1 | 1366 | 124 / 124 | 118 / 124 | 31 / 34 |

- 1024 px'te birkaç piksel kesiliyor, 1904 px'te üç ad da tam. Görüntü: `cikti/yeni/e-Mteriler.png` ↔ `cikti/eski/e-Mteriler.png`.
- Neden: aynı satıra sekme adı, kalem ve Veri Sağlığı düğmesi eklendi; daralınca iki ad birlikte kısalıyor (client/assets/hof-ui.css:5266-5284 `.hof-tab-single`, `.hof-tab-name`).
- En küçük düzeltme: yer dar olduğunda Dışa Aktar'ı 480 / 768 px'teki gibi yalnız simgeyle göstermek; yetmezse önce sekme adını kısaltmak. Sayfanın adı üstteki büyük başlıkta tam okunuyor, veri kaybı yok.

### B4 (DÜŞÜK) 500'den çok açık görevde 'Verdiğim Görevler' yeni görevi göstermiyor
- Üretim (`gorev.mjs`): 520 acil açık görev varken herkesi göremeyen ama görev atayabilen kişi yeni görev verdi. Görünüm 'Verdiğim Görevler'e geçti, liste "Görev bulunmuyor.", vurgu yok.
- Aykırı olduğu cümle (AYNEN): "kaydedince yeni görev listede vurgulu". Eski sürümde bu sekme yoktu.
- Neden: server/routes/workspace.mjs:667 `LIMIT 500`, kişiye göre süzmeden önce uygulanıyor. Öneri: süzmeyi SQL'e almak; sonraki sürüme kalabilir.

## Sorun çıkmayanlar
- Roller (`gorev.mjs`): yönetici, personel, atama izni verilmiş personel, uzman, muhasebe. Tabloda Veri Sağlığı ve Özet Kartları Raporu hepsinde açılıyor; '+ Görev Ata' yalnız atayabilende var.
- Görevler (`gorev2.mjs`): çift tıkta tek form; form açıkken başkasından gelen görev yazılanı silmiyor; Esc "Kaydedilmemiş Değişiklik" soruyor; art arda iki atamada yalnız yenisi vurgulu; 120 acil görevin altındaki yeni görev görünür alana kayıyor; kayıt kartından açılan form tek pencere. 'Verdiğim Görevler'de tamamlama çalışıyor (`gorev.mjs`).
- Yerleşim (`yerlesim.mjs`; tek sekmede 480, 768, 1024, 1366, 1536, 1904 px; iki sekmede 480 ve 1366; on sekmede 480, 1366, 1904): yatay taşma yok; kartlı ↔ kartsız sekme geçişinde (1366 px) sekme kutusu 0 px oynuyor. Alt tablolu tek sekmede kutu ve alt tablo düğmeleri duruyor.
- Durgun sayfa, 20 sn: tek sekmede 2 DOM değişimi (bir bildirim), kartsız sekmede 0; kartsız sekmede eski sürüm de 0.
- Sekme kutusu (`yol.mjs`): serbest sayfa eklenince dönüyor, silinince kalkıyor (sayfa yenilenmeden). Özel karakterli uzun sekme adı düz yazı olarak görünüyor.
- Kayıt sayısı: 'Toplam' kartı kalkınca da Sayfalar şeridinde ("24 kayıt") ve tablo altında ("Gösterilen 8 / 24 kayıt") okunuyor.
- Salt okunur (deneme bitmiş): Veri Sağlığı açılıyor, Görevler'de atama düğmesi yok (eskide de yok).
- Firma bilgisi (`lisans.mjs`, `ek.mjs`, `soru.mjs`): ilk gün, 7. gün ve son gün soruluyor; deneme yok / doğrulanamadı / bitmiş / saat geri alınmış / bilgi verilmiş hâllerinde sorulmuyor. "Deneme henüz başlamadı" ve Görevler penceresi kapanınca geliyor, analiz penceresinin üstüne çıkmıyor; aynı tarayıcının iki sekmesinden yalnız birinde çıkıyor.
- (f) Değişen test beklentileri (okunarak; run.mjs, senaryo-210, senaryo-211, license.test): her biri EK-5, EK-6 ya da S-OM-BILGI ile açıklanıyor, kararsız gevşeme görülmedi. Bu farkta B1 ve B2'yi yakalayan denetim görülmedi (senaryo-ekran-254'ün tamamı okunmadı).

## BAŞ MİMAR YORUMLARI
1. Kartların tek ince satıra inmesi: UYGUN.
2. Veri Sağlığı'nın küçük düğmeden herkese açılması: tabloda UYGUN, serbest sayfada EKSİK (B1).
3. Rozet kuralı: karar metnine aykırılık görülmedi; sayının doğruluğu burada sınanmadı (ana oturumun kabul hücreleri 4, 5, 7).
4. Formun Görevler'in üstünde açılması ve vurgu: UYGUN (uç durum B4).
5. 'Daha Sonra' ile 3 günde bir sorulması: UYGUN (3 günlük aralık koddan okundu, süresi ana oturumun 23. hücresinde); "ilk açılışta" kısmı saat farkında tutmuyor (B2). Test adının değişmesi kararla açıklanıyor.

## KULLANICIYA SORULMALI
Yok. B1'de düğmenin serbest sayfadaki yeri baş mimar kararıdır.

## SONRAKİ SÜRÜME
- B4 (500 görev sınırı).
- Oturum düştüğü anda soru giriş ekranının arkasında açılıyor (`soru.mjs`); kod susmayı pencere açılırken yazdığı için görülmeden 3 gün susar. Eski sürümde 3. günden sonra aynı olup olmadığı denenmedi.

## DOĞRULANMADI
- Serbest sayfada yazarken soru gelince pencere açılıyor, odak hücrede kalıyor; basılan harflerin kaybolup kaybolmadığı ayrıştırılamadı.
- Görevler açıkken gelen görevin, form kapatılınca arkadaki listede görünüp görünmediği okunmadı.

## DENENMEYEN
- İkinci şirket, arşiv yılı, engelli lisans, tam lisanslı kurulum. Engelli ve lisanslı hâlin koşulu yalnız koddan okundu (`token.kind !== "trial"` / `state !== "trial"` → sorulmaz).
- "Yalnız görüntüleyen" rol: `goruntuleme` adıyla oluşturma isteği 400 "Geçersiz rol." döndü; yetkileri tek tek kapatılmış kişi denenmedi.
- Koyu görünüm: arayüz stil dosyasında program geneli koyu tema bulunmadı (tek kural WhatsApp balonu); ayrıca koşulmadı.
- Görev silme (pencerede silme düğmesi görülmedi), Hızlı Arama'dan 'Görev Ata', hatırlatma bağlantısından göreve gitme; Windows.
- `yol` betiğinin ilk koşusu yer bulunamadığı için koşulmadı (çıkış 75), sonra yeniden koşuldu (çıkış 0).

Yedek dalı: `claude/ajan-254-dk-ekran` (bu raporu taşıyan commit).
