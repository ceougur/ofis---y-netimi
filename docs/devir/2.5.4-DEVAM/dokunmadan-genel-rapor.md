**BİLGİ KAYBI / SAYI DEĞİŞİMİ VAR** — iki ORTA bulgu (B1 serbest sayfada satır sonu siliniyor, B2 değişmeyen hücre düzeltme sayılıp Excel'in yeni değerini örtüyor). Bakiye, gecikmiş, kasa, stok hiçbir adımda değişmedi. Bulguların hepsi eskiden kalma.

Hazırlık: `73e39e5de Dokunmadan Kaydet taraması: veri tabanını önce / sonra karşılaştıran ortak yardımcı ve düzenleme pencerelerinin tamlık testi (listeler henüz boş)`

# Son koşu (ham)
- 2.5.4: 33 adım, **340 geçti, 18 kaldı, ÇIKIŞ 1, 463 sn**. 18 kırmızı = B1 (2) + B2 (10) + B3 (5) + B4 (1); atlatılmadı, düzeltmeye kadar KIRMIZI kalır.
- Yayımlanmış 2.5.3 (`DEPO=…/ana-yk/son3`): 328 geçti, 20 kaldı, ÇIKIŞ 1. Aynı 18 kırmızı + 2.5.4'te yeni olan iki pencere (Kayıt Adı, Sütunları Sırala: 2.5.3'te yok, bulgu değil). O koşuda 'personel: geçmişte not' alt adımı vardı.
- Komşular: platform-tasinabilirlik 8/8, yazim-duzeni 6/6, ci-kapi-listesi 7/7, kanit-araci 53/53. duzenleme-pencereleri 6/7: 'genel' yeşil, benim dosyalarımın adedi tutuyor; kırmızı satır yalnız para ve fatura paylarının dosyalarını sayıyor.
- **lisans-servisi-izolasyonu 4/5 KIRMIZI, benim dosyamdan değil**: `test/e2e/senaryo-ekran-254.mjs:672` createApp'te `startLicenseTimers: false` ya da `license: { enforce: false }` yok (dosya taban commit'te vardı). Düzeltilmezse CI'de de kırmızı beklenir.

# Bulgular
## B1 — ORTA · Serbest sayfa: çok satırlı hücre dokunmadan kaydedilince satır sonu siliniyor (2.5.3'te de var)
- Adım: hücrede "Çam Sok. 9 ⏎ Kat 4"; çift tıkla + Enter. Aynısı: hücreyi seç, formül çubuğuna tıkla + Enter.
- Önce ↔ sonra: `free_cells.raw` "Çam Sok. 9\nKat 4" → "Çam Sok. 9Kat 4"; ekranda da öyle (sözcükler birleşiyor).
- Neden: düzenleyici ve çubuk tek satırlı `<input>` (client/assets/hof-free.js:584, 589); tarayıcı satır sonunu atıyor, commit bunu saklanan ham değerle karşılaştırıp (1127) "değişti" sayıyor.
- En küçük düzeltme: commit, düzenleyicinin AÇILIŞTA gösterdiği değerle karşılaştırsın. Sınır: metin gerçekten değiştirilirse satır sonu yine gider; onun için çok satırlı düzenleyici gerekir (SONRAKİ SÜRÜME).
## B2 — ORTA · Tablodaki hücre ✎ penceresi ve listenin 'Başka Bir Değer Yaz…' penceresi (2.5.3'te de var)
- Adım: herhangi bir hücrenin ✎'ı → Değişikliği Kaydet. 8 sütun türünün hepsinde ve liste penceresinde aynı.
- Önce ↔ sonra: `overrides` satırı yok → aynı değerle satır var. O an ekranda fark yok.
- Sonucu (denendi, adım yeniden-yukleme): 2026/12'nin telefon penceresi dokunmadan kaydedildi; Excel yeni numarayla yeniden yüklendi (Yerine Koy). Beklenen 0555 000 12 12, ekranda eski **0500 444 55 66** kaldı. Penceresi açılmayan 2026/13 yeni numarayı aldı. TUTAR gibi para sütununda da aynı düzeltme satırı doğuyor; Excel sonrası sayısı ayrıca denenmedi.
- Formül donmuyor: KALAN penceresi kaydedildikten sonra ÖDENEN 4.500 olunca KALAN 3.500 oldu.
- Neden: client/assets/hof-table.js editCell (211–227) ve hof-choices.js:119–131 değişiklik var mı bakmadan POST ediyor; server/lib/dataset.mjs düzeltmeyi her zaman kaynağın üstüne koyuyor. 'Kayıt Bilgilerini Düzenle' yalnız değişen alanı gönderdiği için doğru.
- En küçük düzeltme: iki pencerede de değer değişmediyse istek göndermeden kapat.
- ÇELİŞKİ DENETİMİ: CHANGELOG.md:762 "ofisin düzeltmeleri korunur" GERÇEK düzeltme içindir; öneri ona dokunmaz. Çelişki yok.
## B3 — DÜŞÜK · Karttaki ✎, çok satırlı değer (2.5.3'te de var)
- Adım: 2026/13 kartında ADRES "Nar Sok. 3 ⏎ Kat 1" → ✎ → Kaydet. Kutu tek satır gösteriyor; sunucu 409 veriyor ve tek kullanıcıya "Bu alan siz bakarken değişti … Başka bir kullanıcı" soruluyor. Üzerine Yaz → satır sonu boşluğa döner. Vazgeç'te bilgi değişmez.
- Neden: hof-table.js describeCell değeri kartın ekran metninden okuyor; app-b419c601a3.js `hf()` boşlukları teke indiriyor.
- Eski karar: CHANGELOG.md:607 uyarıyı İKİ KİŞİ aynı hücreyi düzenlerse diye tanımlıyor; bugünkü davranış ona aykırı.
- En küçük düzeltme: ham değeri kaydın satırından oku (B2 ile aynı yerde; birlikte düzeltilmesi kolay).
## B4 — DÜŞÜK · Karttaki 'Notu Kaydet', not yazılmamış kayıt (yalnız haciz takipli sektör; 2.5.3'te de var)
- Kutu, not yokken tablodaki açıklamayı gösteriyor; düğmeye basınca bu metin not olarak kaydediliyor (`case_notes`: yok → "kapatıldı"). Açıklama sonradan değişirse kutunun eski metni göstermesi beklenir (koddan; denenmedi).
- Neden: app-b419c601a3.js `hofNoteOf(kayıt, açıklama)`. Öneri: metin gösterilenle aynıysa yazma.
## B5 — DÜŞÜK · Yönetim › Sistem: kart yüklenmeden Kaydet (2.5.3'te koşulmadı; üç kaydetme işleyicisi aynı)
- Yalnız yanıt 4 sn geciktirilerek, zorla üretildi (geçici betik; kalıcı senaryoda yok): Ofis Adı "Çetin & Ortakları" → ""; Eksi Bakiye "block" → "warn"; Ağ "manual" → "auto", atlanacak adresler → "".
- Neden: client/assets/admin.js:1027, 1351, 1521: düğme, değerler gelmeden açık. Öneri: ilk değer gelene kadar düğme kapalı.

# Tablo
Her pencere iki kez denendi (formül çubuğu bir kez). 'Doğru' = kutuların hepsi kayıtla aynı; '—' = kutu karşılaştırması yok.

| Pencere | Denenen durumlar | Kutu ↔ kayıt | Fark | Sonuç |
|---|---|---|---|---|
| Kayıt Bilgilerini Düzenle | 12 sütun dolu; yalnız Açıklama değişti; personel | Doğru | Yok | GEÇTİ |
| Hücre ✎ | metin, telefon, durum, liste dışı, tutar, formül, tarih, çok satırlı | Doğru | `overrides` | **B2** |
| Karttaki ✎ | çok satırlı adres | YANLIŞ | `overrides`, satır sonu | **B3** |
| Açılır liste | aynı seçenek / Başka Bir Değer Yaz | Doğru | Yok / `overrides` | GEÇTİ / **B2** |
| Kayıt Adı; Not, Telefon, Haciz Düzelt | dolu; not personelle de | Doğru | Yok | GEÇTİ |
| Karttaki not kutusu | notlu / notsuz | Doğru | Yok / `case_notes` | GEÇTİ / **B4** |
| Kolon Adları, Sütunları Sırala, sayfa başlıkları | ad verilmiş / verilmemiş, sıralı | Doğru | Yok | GEÇTİ |
| Sektör, Sekme Adı, Sayfanın Adı | kendi sektörü; tablo ve serbest | Doğru | Yok | GEÇTİ |
| Serbest sayfa hücresi | metin, sayı, tarih, formül / çok satırlı | Doğru / satır sonu yok | Yok / `free_cells` | GEÇTİ / **B1** |
| Serbest sayfa kartı, sütun başlığı | dolu | Doğru | Yok | GEÇTİ |
| Personel Kartı, Profilim | ayrılacak, ayrılmış, fotoğraf; yönetici, personel | Doğru | Yok | GEÇTİ |
| Rapor Sütunları | bir kolon gizliyken | Doğru | Yok | GEÇTİ |
| Kullanıcı, kişiye özel yetki, Rol | ekli / kaldırılmış yetki; özel rol | Doğru | Yok | GEÇTİ |
| Şirket adı / kodu, şirket yetkisi | iki şirket; kaldır, geri koy | Doğru | Yok | GEÇTİ |
| Ofis Adı, Eksi Bakiye, Ağ, Güncelleme, Dönem Kilidi | dolu; parolalı vekil; kapalı vekil | Doğru | Yok | GEÇTİ (yavaş açılışta **B5**) |
| Mobil erişim, WhatsApp bağlantısı ve onayı | dolu | Doğru | Yok | GEÇTİ |

# İzinler ve karşılaştırmanın süzdükleri
`izin` kullanan adım YOK. Karşılaştırma öncesi süzülenler: ortak yardımcının serbest sütunları; ayar JSON'undaki updatedAt / updatedBy; rol yetkilerinin SIRASI (küme); ağ parolasının mührü (her yazışta değişir, çözülmüş parola karşılaştırılır). WhatsApp'ta şablonlar ve sınama sonucu önceden durulmuş hâle getirildi: 'Kaydet ve Sına'nın ilk kez şablon açması bu adımda görünmez.

# DENENMEYEN
- Pencere yok: görev, hatırlatıcı, ödeme sözü, arama kaydı, belge adı, yedek ayarı, firma bilgileri (tek seferlik form), WhatsApp şablon metni. Kaydet düğmesi olmayan denetimler gerekçeleriyle `test/fixtures/duzenleme-genel.mjs`'te.
- summary.title / summary.subtitle başlıkları (senaryonun ekranında görünmüyor); Eşitleme Sıklığı (bağlı Google Sheets ister).
- Yetkisi az kullanıcıyla hücre ✎ ve serbest sayfa; serbest sayfaya biçimli / birleşik hücre; iki kişi aynı anda; Windows; mobil ekran.
- B2'nin Sheets'e bağlı tabloda eşitlemeyi bekletip bekletmediği (2.5.4-IS-LISTESI-KAYIT.md:40'taki kural nedeniyle kuşku). Okunmayan: ekran görüntülerinden yalnız 01-kayıt-kartı'na bakıldı.

# SONRAKİ SÜRÜME
- Serbest sayfada çok satırlı düzenleyici. Öneri (yazılmadı): senaryoyu ci.yml e2e listesine eklemek; B1–B4 düzelmeden eklenirse kapı kırmızı olur.
