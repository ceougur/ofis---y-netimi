# BKT-2 + Mİ-2 küçük tur (2.5.2): rapor

- Görev metni: `docs/devir/2.5.2-DEVAM/bkt2-istem.txt`.
- Tasarım notu ve NASIL BOZULUR listesi: `docs/devir/2.5.2-DEVAM/bkt2-tasarim.md`. Koddan önce yazıldı (72b99325e).
- Taban: `t252-bkt2-taban` = 3e9de8d40.
- Değişmeyenler:
  - Para, defter, kasa, tek borç sırası, devir ve Dönem Kilidi değişmedi.
  - Kâhinin model dosyaları okunmadı; `test/bagimsiz/**` yazılmadı.
  - `.github/**`, `package.json`, `tools/**`, göçler ve kılavuz değişmedi.
- Çalışan D4a tur 3 ajanının alanlarına dokunulmadı. Bunlar Cari Listesi / Grup Özeti'nin DEVİR KARTI satırı ve Rapor Merkezi'nin KDV satırı. Çakışma çıkmadı: `groupSummary` içinde yalnız Tahsilat / açılış satırları değişti.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

### 1.1 F1: Rapor Merkezi, yazılan tarih aralığı + başka süzgeç (ORTA; 2.5.1'de de var)

Durum: Bu Yıl açıkken Başlangıç / Bitiş kutularına 18.11.2026 – 28.11.2026 yazılır. Ön İzle'ye basılmadan başka bir süzgeç değiştirilir: Cari Türü, Grup, Hesap, POS, Yol, Durum, onay kutusu, cari seçici ya da Sütunlar.

- **Önce:** istek 01.01.2026 – 31.12.2026 ile gider. Kutular 01.01.2026 / 31.12.2026'ya döner. Kullanıcı yazdığı dönemi gördüğünü sanır.
- **Sonra:** istek 18.11.2026 – 28.11.2026 ile gider. Kutular yazılanı gösterir, "Bu Yıl" düğmesi söner, dönem hatırlanır. Kural Ön İzle'ninkiyle aynıdır.
- **Örnek (Cari Bazında Tahsilat, A Grubu, ekran testi):** aralıkta Ali'nin tek tahsilatı 250.
  - Önce: TOPLAM 350, Bu Yıl'ın 100 + 250'si.
  - Sonra: TOPLAM 250 = satırlar = veri tabanı.
- **26 raporun tamamında** (aşağıdaki F1 tablosu) istek dönemi:
  - önce: 0 / 26 raporda yazılan aralık;
  - sonra: 26 / 26 raporda yazılan aralık.

### 1.2 F1: geçersiz yazım + başka süzgeç

Durum: yarım tarih (gün + ay yazılmış, yıl yok) ya da başlangıç > bitiş yazılır, sonra başka süzgeç değişir.

- **Önce:** eski dönem sessizce kullanılır; neden görünmez.
- **Sonra:** rapor önceki dönemle hazırlanır. Tarih kutularının altında kırmızı not görünür:
  - "Tarih eksik ya da hatalı yazıldı; rapor önceki dönemle (Bu Yıl: 01.01.2026 – 31.12.2026) gösteriliyor."
  - "Başlangıç tarihi bitiş tarihinden sonra olamaz; rapor önceki dönemle (…) gösteriliyor."
- Rapor gelince kutular raporun gerçek dönemini gösterir; not nedenini söyler.
- Not şu durumlarda kalkar: dönem düğmesine basılınca, geçerli aralık uygulanınca, rapor değişince.

### 1.3 F1: Ön İzle geçersiz aralıkta

- **Önce:** yarım tarih boş tarih sayılıp istek GİDİYORDU. Başlangıç > bitiş durumunda yalnız bildirim çıkıyordu.
- **Sonra:** iki durumda da istek gitmez. Bildirim çıkar ("Tarih eksik ya da hatalı yazıldı." / "Başlangıç tarihi bitiş tarihinden sonra olamaz.") ve kutunun altında not görünür.

### 1.4 F2: canlı bağlantının planlı yenilenmesi (kök; DÜŞÜK)

Sunucu canlı bağlantıyı belli aralıkla (5 dk + pay) kapatır, tarayıcı yeniden bağlanır.

- **Önce:**
  - Sekme hiç kimlikli olay almamışsa (sayfa açıldıktan beri kimse kayıt girmemiş; gerçek sessiz ofis) her yenileme "kaçırılanı bilmiyorum" diye eşitleme (live:resync) yapar. Açık Rapor Merkezi ön izlemesi, Anlık Durum kartı ve Ödeme Sözleri / Takvim sunucudan yeniden istenir.
  - Ekran testinde eski kod: (a0) 2 yenilemede eşitleme 2, yenileme kaynaklı istek 6 (overview ×2, dues ×4; pencerede bütün istekler 68–72). (a) Rapor Merkezi açıkken 3 yenilemede eşitleme 3, istek 14–15 (cari-tahsilat ön izlemesi ×3 dahil).
  - Sekme kimlikli olay almış olsa bile Anlık Durum ve Takvim her yenilemede yeniden istenir (v1 testinde 4 yenilemede 6 istek: overview ×3, dues ×3).
- **Sonra:**
  - Eşitleme 0, yenilemeden doğan istek 0 ((a0) 2–3, (a) 3 planlı yenileme). Her yenileme kaldığı yerden sürer. (a0) penceresinde yalnız sayfa açılışının kendi gecikmeli 4 isteği var, her biri 1 kez.
  - Kopukken başka kullanıcının kaydı (b) ve sunucunun yeniden başlaması (c) bugünkü gibi ekrana gelir. İkisi eskide de yeşil (4.2).

### 1.5 M33: Rapor Merkezi Alt Grup seçicisi pasifken

- **Önce:** pasif seçicide "Tüm Alt Gruplar" yazıyordu; neden görünmüyordu.
- **Sonra:**
  - Grup seçilmemişse seçicide "Önce Grup Seçin" yazar. Üzerine gelince: "Alt grup seçmek için önce grubu seçin."
  - Grubun alt grubu yoksa "Alt Grubu Yok" yazar. Üzerine gelince: "Seçilen grubun alt grubu yok."
- Görünüm: seçici komşularıyla aynı yazı / punto / yükseklik / çerçeve (ders 57 stil denetimi).

### 1.6 S-GRT-1 = A: Grup Özeti (Cari ekranı) ve "Grup Bazında Tahsilat ve Gecikme"

Kural:
- Tahsilat ve TOPLAM, Excel'den gelen açılışı (Önceden Ödenen) İÇERİR.
- Açılış kırılım sütunu olarak kalır: Nakit + POS + Havale / EFT + Çek + Senet + Önceden Ödenen (Açılış) = Tahsilat.
- Ekran = PDF = Excel; üçü de aynı `groupSummary` hesabını okur.

Örnekler:
- `test/mi2d-grup-raporu-252`, Bugün:
  - Grupsuz 80 → 380 (Nakit 20 + Havale / EFT 60 + Önceden Ödenen 300).
  - TOPLAM 1.660 → 1.960.
  - Bu Hafta 1.710 → 2.010; Bu Ay 1.750 → 2.050.
  - Dün 50 → 50: açılış dönem dışında, girmez.
- Kararın örneği (A Grubu: Excel'den 1.200 / 4, Ödenen 300; karttan 200 nakit; ikinci cari 100 nakit):
  - grup raporu 300 → 600;
  - Grup Özeti 300 → 600;
  - Cari Bazında Tahsilat 600 (değişmedi);
  - Taksit Tahsilatları 500 (DEĞİŞMEDİ).

Metinler:
- Grup Özeti dipnotu ve Tahsilat kartının ipucu: "tahsilata dahil değil" → "tahsilata dahil".
- Grup raporunun açıklama cümlesi açılışı sayar.
- "Tahsilat · N cari" sayısı yalnız açılışı olan cariyi de sayar.

Rapor ilişkileri:
- Cari Bazında Tahsilat'ın Toplam'ı artık grubun Tahsilat'ına EŞİT. Önce "Tahsilat + Önceden Ödenen"e eşitti.
- **Cari Listesi'nin cari başına Tahsilat'ı DEĞİŞMEDİ:** kararda yok. → KULLANICIYA SORULMALI S-BKT2-1.

### 1.7 Değişmeyenler

- F3: 14 form tarih alanının hiçbiri bozulmadı; düzeltme gerekmedi.
- M09 / M10 / M21 / M26 / M32 / M36 / M38: yalnız teste girdi, davranış aynı.

## 2. Değişen dosyalar

| Dosya | Ne |
|---|---|
| client/assets/hof-report-center.js | F1: `typedRange` / `applyRange` / `setRangeNote` / `takeTypedRange`. Süzgeç değişimi, cari seçici, Sütunlar ve Ön İzle aynı yardımcıyı çağırır. M33 metinleri. |
| client/assets/hof-ui.css | `.hof-rc-range-note` (not satırı) |
| server/lib/events.mjs | F2: hello ve kaçırılanların yeniden gönderiminden sonra kimlikli `cursor` çerçevesi (imleç) |
| client/assets/hof-live.js | F2: `cursor` çerçevesinin kimliği `lastId`'ye yazılır |
| client/assets/hof-overview.js, client/assets/hof-promises.js | F2: kaldığı yerden (`resumed`) bağlanışta `live:hello` yeniden istemez |
| server/routes/accounts.mjs | S-GRT-1: `groupSummary` satır / alt grup / TOPLAM `collected.total` = total + opening. "Tahsilat · N cari" açılışlı cariyi sayar. `list()` değişmedi. |
| server/routes/report-center.mjs | S-GRT-1: grup raporunun açıklama cümlesi (hesap Grup Özeti'nden gelir) |
| client/assets/hof-accounts.js | S-GRT-1: Grup Özeti kart ipucu ve dipnot cümlesi |
| test/bkt2-grup-tahsilat-acilis-252.test.mjs (YENİ) | S-GRT-1 sayıları + M26 |
| test/bkt2-canli-imlec-252.test.mjs (YENİ) | F2 sunucu imleci (sahte istek / yanıtla) |
| test/mi2-grup-ozeti-251.test.mjs, test/mi2d-grup-raporu-252.test.mjs | S-GRT-1 beklentileri BİLEREK değişti (ders 28; 6. bölüm) |
| test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs (YENİ) | F1: 26 rapor, gerçek klavye |
| test/e2e/senaryo-bkt2-canli-252.mjs (YENİ) | F2: (a0) / (a) / (b) / (c) |
| test/e2e/tarih-form-tarama-252.mjs (YENİ) | F3: 14 form tarih alanı, yazım ortasında zorla canlı yenileme |
| test/e2e/senaryo-grup-raporu-252.mjs | M09, M10, M32, M33 adımları (M33 istek sürerken de) + ders 57 stil |
| test/e2e/senaryo-bkt1-cari-252.mjs | M21, M36, M38 adımları |

### 2.1 TARAMA tablosu (değişen yardımcıların bütün çağıranları, `git grep` ile)

| Değişen | Çağıran / okuyan | Denendi |
|---|---|---|
| `takeTypedRange` (yeni) | süzgeç `change` (tarih ve kategori hariç), cari seçici `onPick`, `saveColumns` | F1 ekran testi, adım 2–6 |
| `typedRange` / `applyRange` | Ön İzle (`data-rc-run`), `takeTypedRange` | F1 ekran testi, adım 3 ve 6 |
| `setRangeNote` | dönem düğmesi (siler), Ön İzle, `takeTypedRange`. `select()` notu sıfırlar. | F1 ekran testi, adım 3 |
| `run({ quiet })` canlı yenileme | yazılanı ALMAZ (değişmedi) | F1 ekran testi, adım 4 |
| events.mjs `cursor` çerçevesi | `hof-live.js` (`lastId`) ve tarayıcının Last-Event-ID'si. Başka dinleyen yok (`git grep '"cursor"'`). | imleç birim testi, F2 ekran testi |
| `live:hello` dinleyenleri | `hof-overview.js`, `hof-promises.js` (değişti). Başka dinleyen yok. | F2 ekran testi |
| `live:resync` dinleyenleri (değişmedi) | `HOF.onLedger` üzerinden bütün defter ekranları | F2 ekran testi (c) |
| `groupSummary` | Grup Özeti ekranı / PDF / Excel, `grup-tahsilat-gecikme` raporu | mi2, mi2d, bkt2-grup birim testleri; grup ekran testi; S-GRT-1 ekran görüntüsü |
| Cari Listesi `list()` | DEĞİŞMEDİ | mi2 (Liste = Grup Özeti − açılış denetimi) |

## 3. Yeni / değişen testler: eski kodda kırmızı nedeni, yeni kodda yeşil (iki TZ)

Ham çıktılar: `docs/kanit/2026-12-03/bkt2-*`.

| Test | Yeni kod UTC | Yeni kod İstanbul | Eski kod (taban) | Eski kodda kırmızının nedeni (okundu) |
|---|---|---|---|---|
| Birim (4 dosya, 44 test) | 44/44 | 44/44 | 28/44 (UTC ve İstanbul) | İmleç 2: `imleç çerçevesi yok: ["hello"]`, `Cannot read properties of null (reading 'id')`. bkt2-grup 5: beklenen 600 / gelen 300, 800 / 350, 300 / 750 … mi2 3: 1.930 / 1.630 … mi2d 6: 1.960 / 1.660 … Hepsi açılış hariç Tahsilat. |
| İmleç (3): ortadan kalkan durumda eşitleme | yeşil | yeşil | yeşil (eskide de) | Kabul 2 (c) eskide de yeşil olmalı. |
| senaryo-bkt2-rapor-merkezi-252 (F1) | 48/48 | 48/48 | 7/48 (iki TZ) | `istek dönemi 2026-01-01 – 2026-12-31 (beklenen yazılan 2026-11-18 – 2026-11-28)`; `neden görünür: ""`; `Ön İzle (yarım tarih): istek 1 (önceden boş tarih sayılıp gidiyordu)`; F1 tablosunda 26 raporun 0'ında yazılan aralık. |
| senaryo-bkt2-canli-252 (F2), son sürüm v3 ((a0) gerçek sessiz ofis) | 13/13 | 13/13 | 9/13 (iki TZ) | `(a0) eşitleme (live:resync) 2 (beklenen 0); her yenileme kaldığı yerden: false`; `(a0) … isteği 6: /api/workspace/overview ×2, /api/workspace/dues ×4`; (a) `eşitleme 3`, `isteği 14: … /api/workspace/report-center/cari-tahsilat ×3`. (b) ve (c) eskide de yeşil (İstanbul'da eski (b) eşitlemeyle geldi). |
| senaryo-bkt2-canli-252, (a0)'sız ilk sürüm v1 | 10/10 | 10/10 | 9/10 (iki TZ) | `yenilemeden doğan … isteği 6 (beklenen 0): /api/workspace/overview ×3, /api/workspace/dues ×3`. O sürümde sekme kurulumdan kimlikli olay almıştı; eşitleme eskide de 0 görünüyordu. Bu yüzden (a0) eklendi. |
| tarih-form-tarama-252 (F3) | 14/14 | 14/14 | 14/14 (eskide de yeşil) | Bozuk alan yok. Test açığı kapandı; ürün değişmedi. |
| senaryo-grup-raporu-252 (M09 / M10 / M32 / M33), son sürüm v2 | 50/50 | 50/50 | 46/50 | M33: `{"disabled":true,"text":"Tüm Alt Gruplar",…,"title":""}` (4 adım). M09 / M10 / M32 adımları eskide de yeşil: davranış aynıydı, testleri yalnız mutantı yakalar. |
| senaryo-bkt1-cari-252 (M21 / M36 / M38) | 43/43 | 43/43 | 43/43 (eskide de yeşil) | Davranış aynıydı; adımlar mutantı yakalar. |

## 4. Kabul sayıları

- **A (kırmızı → yeşil):** 3. bölüm.
  - "Eskide de yeşil" olması gerekenler eskide de yeşil: F2 (b) kopukken kaydın gelmesi, F2 (c) sunucu yeniden başlaması, imleç (3).
- **B (mutasyon):** 7. bölüm.
- **C:**
  - Mİ-2 ve BKT-1 testleri yeşil: mi2 / mi2d / bkt2-grup birim, grup ve BKT-1 ekran testleri.
  - Dört ekran senaryosu yeşil: senaryo-grup-raporu-252 50/50 iki TZ, senaryo-bkt1-cari-252 43/43 iki TZ, senaryo-bkt1-bildirim-252 23/23, tarih-elle-tarama-252 30/30.
  - Bilerek değişen beklentiler 6. bölümde.
- **D (komşular):** parça tablosu aşağıda.
  - senaryo-223 LANG=tr_TR'de 4 kırmızı verdi. Aynı 4 kırmızı eski kodda da var. Neden: testin vade tarihini ay/gün/yıl sırasıyla yazması (`DUE_TYPED`), tarayıcı Türkçe olunca kutu gün/ay/yıl bekliyor. LANG'sız (CI gibi) yeni kodda 29/29 → SONRAKİ SÜRÜME.
- **E:** ekran görüntüleri 9. bölümde. Ders 57 stil denetimi:
  - F1 notu varken denetimlerin stili aynı: from / to / type / group / subgroup 12.5px · 32px.
  - Pasif ve etkin Alt Grup komşularıyla aynı.
- **F:** açıklanmamış fark yok. senaryo-223'ün nedeni ve hız turu 3'ün oynaklığı yazıldı.

### 4.1 Parça tablosu (TEST BÖLME; her parça ≤ ~30 dk)

| Parça | Kapsam | Sayılar | Çıkış |
|---|---|---|---|
| p1 | yeni birim iki TZ + rapor / canlı kanal komşu birim testleri (`git grep "report-center\|/api/events\|createEventHub\|resumed"` → 120 dosya, katalog korumaları dahil) + yazim-duzeni | 44/44, 44/44, 1388/1388 | 0 |
| p2 | yeni / değişen ekran testleri UTC | F1 48/48, F2 10/10, F3 14/14, grup 47/47, BKT-1 43/43 | 0 |
| p3 | aynı testler Europe/Istanbul | aynı sayılar | 0 |
| p4 | ekran komşuları: senaryo-bkt1-bildirim-252, tarih-elle-tarama-252, senaryo-banka-rapor-243, suzgec-cubugu-yaris, uiux-ui11-244, senaryo-ekstre-ayrinti-247, senaryo-221, senaryo-223, senaryo-224 | 23/23, 30/30, 38/38, 5+5 denetim, 153/153, 34/34, 28/28, **25/29**, 69/69 | senaryo-223 dışında 0 |
| p4 ek | senaryo-223 yeni kod LANG'sız / eski kod LANG=tr | 29/29 / 25/29 (aynı 4) | 0 / 1 |
| p4b | senaryo-216, senaryo-211 (yazım düzeni ekranda), banka-210-kart-onbellek | 54/54, 59/59, 49/49 | 0 |
| p5 | ESKİ kod: birim iki TZ, F1 ve F2 ekran testi iki TZ | 28/44 ×2, 7/48 ×2, 9/10 ×2 | 1 (beklenen) |
| p6 | ESKİ kod: grup, BKT-1, F3 (UTC) | 45/47 (M33), 43/43, 14/14 | 1 / 0 / 0 |
| p7 | grup senaryosu v2 (M33 istek sürerken): yeni iki TZ + eski UTC | 50/50, 50/50, 46/50 | 0, 0, 1 (beklenen) |
| p8 | F2 v3 ((a0) eklendi): yeni iki TZ + eski iki TZ | 13/13, 13/13, 9/13, 9/13 | 0, 0, 1, 1 (beklenen) |
| ekran | S-GRT-1 ekran görüntüsü betiği eski / yeni + F3 ekran görüntülü koşu (yeni, UTC) | sayılar 6.1'de; F3 14/14 | 0 |

### 4.2 F2 yeniden bağlanma tablosu (neden × yenilendi mi × istek sayısı)

| Neden | Eski kod: eşitleme / yenileme kaynaklı istek | Yeni kod: eşitleme / yenileme kaynaklı istek | Gerekli mi |
|---|---|---|---|
| (a0) planlı yenileme ×2–3, sayfa yeni açıldı, sekme hiç olay almadı | **2 / 6** (overview ×2, dues ×4; pencerede 68–72 istek) | **0 / 0** (pencerede 4: sayfa açılışının kendi istekleri) | hayır |
| (a) planlı yenileme ×3, Rapor Merkezi açık (v3) | **3 / 14–15** (dues ×8, overview ×3–4, cari-tahsilat ön izlemesi ×3) | **0 / 0** | hayır |
| (a) v1 (sekme önceden kimlikli olay almış), ×4 | 0 / **6** (overview ×3, dues ×3) | 0 / **0** | hayır |
| (b) ağ kopukluğu, kopukken başka kullanıcı 250 girdi | geldi: Toplam 350 = veri tabanı 350 (UTC: resumed, yeniden gönderilen olayla; İstanbul v3: resumed false, eşitlemeyle) | resumed, yeniden gönderilen olayla geldi (350 = 350), eşitleme 0 | evet, geldi (eskide de) |
| (c) sunucu yeniden başladı | resumed false, eşitleme 1, ön izleme 1 kez | aynı | evet, yenilendi (eskide de) |
| birim (1) planlı yenileme, kimlik yok | resumed false (imleç yok) | imleç `<oturum>.0`, 3 yenileme resumed | hayır |
| birim (2) başka kullanıcıya giden olaylar sırayı ilerletti | (imleç yok) | resumed; sıra hello → workspace.changed → cursor | hayır / kaçırılan gelir |
| birim (3) geçmiş bellekten düştü / sunucu yeniden başladı | resumed false | resumed false | evet |

Test tasarımı notu: (a0) sayfa yeniden açıldıktan hemen sonra, ikinci kullanıcı gelmeden 10 sn'lik pencerede ölçülür; sekmenin "son alınan olay"ı boştur, F2'nin kökü tarayıcıda görünür. 15 dk'lık sahte saat yerine sunucunun bağlantı ömrü 3 sn'ye indirildi (`createApp({ eventsMaxAgeMs: 3000 })`). 14 sn'de 4 planlı yenileme olur; 15 dk'daki 5 dk'lık ömrün 3 yenilemesine eşdeğer. Ağ kopukluğu `context.setOffline` ile kuruldu. Açık akış hemen düşmediği için kopukluk, 8 sn'de yeni hello olmamasıyla kanıtlandı.

## 5. F1 tablosu (rapor, değişen süzgeç, önce / sonra istek dönemi; yazılan aralık 18.11.2026 – 28.11.2026)

Katalog: 64 rapor. 51'i tarih aralıklı: 26'sında tarihten başka süzgeç var, 25'i yalnız aralık / kategori kullanır (F1 yolu yok). Tasarım notunda 24 / 27 tahmin edilmişti; katalog ekranda sayıldı.

| Rapor | Değişen süzgeç | Önce (eski kod) istek dönemi | Sonra istek dönemi |
|---|---|---|---|
| Cari Mizanı | Cari Türü | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Cari Ekstre | Fatura Kalemlerini Göster | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Tüm Cari Hareketleri | Cari Türü | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Cari Bazında Tahsilat | Cari Türü | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Grup Bazında Tahsilat ve Gecikme | Cari Türü | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Şüpheli Alacaklar | Durum | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Satış Faturaları | Cari (seçici) | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Alış Faturaları | Cari (seçici) | 01.01–31.12.2026 | 18.11–28.11.2026 |
| İade Faturaları | Cari (seçici) | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Çek / Senet Portföyü | Yön | (boş) – bugün | 18.11–28.11.2026 |
| Taksit Tahsilatları | Grup | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Banka Bakiye Raporu | Hesap Grubu | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Banka Hareket Raporu | Banka Hesabı | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Banka Masraf Raporu | Banka Hesabı | 01.01–31.12.2026 | 18.11–28.11.2026 |
| POS Ödeme Takvimi | POS | (boş) – bugün | 18.11–28.11.2026 |
| Faturası Beklenen Komisyonlar | POS | 01.01–31.12.2026 | 18.11–28.11.2026 |
| POS Satış Raporu | POS | 01.01–31.12.2026 | 18.11–28.11.2026 |
| POS Komisyon Raporu | POS | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Günlük Banka Raporu | Banka Hesabı | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Aylık Banka Raporu | Banka Hesabı | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Bankalar Arası Transfer Raporu | Banka Hesabı | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Kasa ve Banka Transfer Raporu | Banka Hesabı | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Cari ve Banka Hareketleri | Hesap | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Fatura ve Banka Hareketleri | Hesap | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Taksit ve Banka Hareketleri | Hesap | 01.01–31.12.2026 | 18.11–28.11.2026 |
| Banka ve POS Hareketleri | Yol | 01.01–31.12.2026 | 18.11–28.11.2026 |

Not: yeni kod koşusunun tablosunda Cari Ekstre, Cari Bazında Tahsilat ve Satış Faturaları satırlarının "önceki dönemi" de yazılan aralık görünür. Nedeni: bu üç rapor 2. / 5. adımda yazılan aralıkla zaten çalıştırıldı ve dönem hatırlandı. Bu üç rapor için yazılan aralık + süzgeç yolu ayrıca 2. adımda (Cari Bazında Tahsilat, önce Bu Yıl) ve 5. adımda (Satış Faturaları cari seçici, Cari Ekstre Sütunlar) önce / sonra denetlendi.

Ek F1 yolları (ekran testi): canlı yenileme yazılanı uygulamaz (istek uygulanmış dönemle, kutularda yazılan kalır); dönem düğmesi notu siler; 390 px'te yatay taşma yok.

## 6. Bilerek değişen beklentiler (ders 28)

| Test | Önce | Sonra | Neden |
|---|---|---|---|
| mi2-grup-ozeti-251: Grupsuz Tahsilat | 60 (açılış 300 ayrı) | 360 | S-GRT-1 = A |
| mi2-grup-ozeti-251: Tahsilat kartı = Liste | Grup Özeti = Liste | Grup Özeti = Liste + Liste açılışı | Liste kararda yok; açılış hariç kaldı |
| mi2-grup-ozeti-251: personel Bugün TOPLAM | 1.630 | 1.930 | + açılış 300 |
| mi2-grup-ozeti-251: "Diğer" senaryosu TOPLAM | 1.675 | 1.975 | + açılış 300 |
| mi2d-grup-raporu-252: Grupsuz Bugün | 80 | 380 | + açılış 300 |
| mi2d-grup-raporu-252: TOPLAM Bugün / Hafta / Ay / Dün | 1.660 / 1.710 / 1.750 / 50 | 1.960 / 2.010 / 2.050 / 50 | açılışın yükleme günü bugün; Dün'e girmez |
| mi2d-grup-raporu-252 (c) çapraz | Cari Bazında Tahsilat = Tahsilat + Önceden Ödenen | = Tahsilat (açılış sütunları ayrıca eşit) | üç rapor aynı sayı |
| mi2d-grup-raporu-252 (b) bağımsız SQL | Tahsilat açılış hariç | açılış dahil (sütun ayrıca) | S-GRT-1 = A |
| mi2d-grup-raporu-252 şirket ayrımı | 1.660 | 1.960 | + açılış 300 |
| senaryo-grup-raporu-252 | 47 denetim | 50 denetim | M33 istek sürerken (+3); M09 / M32 tablo gelmezse ekrandaki iletiyi yazar |
| senaryo-bkt2-canli-252 | 10 denetim | 13 denetim | (a0) gerçek sessiz ofis (+3) |

### 6.1 S-GRT-1 sayı tablosu (rapor × örnek × önce / sonra)

| Rapor | Örnek | Önce | Sonra |
|---|---|---|---|
| Grup Bazında Tahsilat ve Gecikme, A Grubu Tahsilat (kararın örneği, Bugün) | Veli açılış 300 + kart 200, Naci 100 | 300 | 600 (Nakit 300 + Önceden Ödenen 300) |
| Grup Özeti, A Grubu Tahsilat | aynı | 300 | 600 |
| Cari Bazında Tahsilat, A Grubu Toplam | aynı | 600 | 600 (değişmedi) |
| Taksit Tahsilatları | aynı | 500 | 500 (DEĞİŞMEDİ) |
| Grupsuz, yalnız açılışlı cari (Ayşe, açılış 150) | Tahsilat | 0 | 150; "Tahsilat · N cari" sayısına girer |
| Dün / yükleme gününden önceki dönem | açılış dönem dışı | 50 | 50 (açılış girmez) |
| Boş dönem | | 0, sütun yok | 0, sütun yok |
| mi2d TOPLAM Bugün | | 1.660 | 1.960 |
| S-GRT-1 ekran görüntüsü verisi (A Grubu: Excel Veli Ödenen 300 + Naci 100 nakit; Grupsuz Ayşe yalnız açılış 150), Grup Özeti ve grup raporu, ekrandan | Bugün: A Grubu / Grupsuz / TOPLAM Tahsilat; kart | 100 / 0 / 100; kart ₺100,00 · 1 cari; ipucu "(tahsilata dahil değil)" | 400 / 150 / 550 (= Nakit 100 + Önceden Ödenen 450); kart ₺550,00 · 3 cari; ipucu "(tahsilata dahil)"; Grup Özeti = grup raporu |

Açılışın dönemi (koddan, tasarım notunda): Cari Bazında Tahsilat açılışı defter satırının tarihiyle sayar; bu tarih Excel'den yüklemenin günüdür. Grup Özeti'nin kaynağı aynı satırı `plan_entries.date` ile, aynı aralıkla sayar. Ayrışma yok, soru yok. Devirle gelen açılış S-UZ-1 = A ile girmez; değişmedi.

## 7. Mutant tablosu (kopya `/dev/shm/bkt2-mut/kopya` = d96e7e6ad + son grup testi)

| Mutant | Dosya | Test | UTC | İstanbul | Neden (okundu) |
|---|---|---|---|---|---|
| M09 (grup değişince alt grup sıfırlanmaz) | hof-report-center.js | grup ekran testi | YAKALANDI | YAKALANDI | `M09: B Grubu → [] · tablo yok — ekranda: Seçilen alt grup B Grubu grubunun alt grubu değil.` (ilk koşuda tablo yok çökmesi; test adımı iletiyi yazacak biçimde düzeltildi) |
| M10 (Bu Hafta +1 gün kayık) | hof-report-center.js | grup ekran testi | YAKALANDI | YAKALANDI | `bugün (2026-12-03) Bu Hafta: 2026-12-01 – 2026-12-07 (beklenen 2026-11-30 – 2026-12-06)` + sahte saatli hafta başı / yıl sonu adımları |
| M32 (silinmiş hatırlanan grup kalır) | hof-report-center.js | grup ekran testi | YAKALANDI | YAKALANDI | `M32: silinmiş grup yerine Tüm Gruplar: seçici …` |
| M33 (değişim anında Alt Grup etkin) | hof-report-center.js | grup ekran testi | **ilk koşu YAŞADI** → test düzeltildi → YAKALANDI | YAKALANDI | İlk sürüm son durumu okuyordu; yanıt gelince çubuk baştan çizildiği için doğruydu. Şimdi istek sürerken: `{"disabled":false,"text":"Alt Grubu Yok",…}` |
| M21 (kutudan çıkışta hemen uygulama yok) | hof-core.js | BKT-1 ekran testi | YAKALANDI | YAKALANDI | `~300 ms içinde aralıkla istek 0 (beklenen 1)` |
| M36 (Enter'da hemen uygulama yok) | hof-core.js | BKT-1 ekran testi | YAKALANDI | YAKALANDI | `M36 Enter: ~300 ms içinde aralıkla istek 0 (beklenen 1)` |
| M38 (dönem ipucu güncellenmez) | hof-accounts.js | BKT-1 ekran testi | YAKALANDI | YAKALANDI | `ipucu "Başlangıç ve bitiş günlerini seçin…"` (beklenen "Başlangıç tarihi bitiş tarihinden sonra olamaz.") |
| M26 (grubu silinen carinin geciken taksiti) | report-center.mjs | bkt2-grup birim testi | YAKALANDI | YAKALANDI | `grup raporu Grupsuz: Geciken Taksit 3 / 900 …` |
| K-GRT-KATMA (açılış Tahsilat'a katılmaz) | accounts.mjs | bkt2-grup birim testi | YAKALANDI | YAKALANDI | `KARARIN ÖRNEĞİ … 600` |
| K-GRT-IKI-KEZ (açılış iki kez katılır) | accounts.mjs | bkt2-grup birim testi | YAKALANDI | YAKALANDI | `KARARIN ÖRNEĞİ … 600` |
| K-F1-ESKI (süzgeç değişiminde eski dönem) | hof-report-center.js | F1 ekran testi | YAKALANDI | YAKALANDI | `istek dönemi 2026-01-01 – 2026-12-31 (beklenen yazılan …)` |
| K-F1-NOT (geçersizde not yok) | hof-report-center.js | F1 ekran testi | YAKALANDI | YAKALANDI | `neden görünür: ""` |
| K-F2-IMLEC-YOK (sunucu imleç yazmaz = planlı yenileme "kaçırılan olay" sayılır) | events.mjs | imleç birim + F2 ekran testi | YAKALANDI (B: birim [1, 0]; v1 ekran testi yakalamıyordu. B2 v3 ile [1, 1]: `(a0) eşitleme 3`, `isteği 6`) | YAKALANDI (birim + ekran testi, [1, 1]) | `ilk bağlanışta … kimlikli imleç gelir` |
| K-F2-KART (Anlık Durum her hello'da yeniler) | hof-overview.js | F2 ekran testi | YAKALANDI | YAKALANDI | `isteği 3 (beklenen 0): /api/workspace/overview ×3` |
| K-F2-TAKVIM (Takvim her hello'da yeniler) | hof-promises.js | F2 ekran testi | YAKALANDI | YAKALANDI | `isteği 3 (beklenen 0): /api/workspace/dues ×3` |
| K-F2-KACAN-YOK (gerçek kaçırılan olay yok sayılır) | events.mjs | imleç birim testi | YAKALANDI | YAKALANDI | `not ok 3 - gerçekten kaçırılmış olabilecek durum eşitlenir` |

Kopya her mutanttan sonra `git checkout --` ile geri alındı; "kopya temiz" okundu.

## 8. Hız tablosu (temiz-100k: 1.484 cari, 102.295 cari satırı, 8.162 taksit hareketi)

Ölçüm koşulları: `flock -x`, başta yük ≤ 2 (1,41 / 1,23 / 1,20 / 1,31), her ölçüm temiz-100k'nın TAZE kopyasında.

| Yol | Eski tur 1 + 2 (10 örnek ortanca) | Yeni tur 1 + 2 | Aralıklı A/B × 15 (eski / yeni / fark) | Olay döngüsü en çok (eski / yeni, tur 1–2) |
|---|---|---|---|---|
| Grup Özeti (Bu Yıl) | 848,5 ms | 854,8 ms | 1.056 / 943,8 / −10,6 % | 904 / 771 ms |
| Grup Özeti (Bugün) | 783,1 ms | 839,6 ms | 932,6 / 936,9 / +0,5 % | 824 / 832 ms |
| Grup Bazında Tahsilat ve Gecikme (Bu Yıl) | 1.429,6 ms | 1.387,5 ms | 1.494,7 / 1.506,1 / +0,8 % | 1.547 / 1.429 ms |
| Cari Bazında Tahsilat (Bu Yıl; tanımı değişmedi) | 1.637,4 ms | 1.629,3 ms | 1.854,9 / 1.711 / −7,8 % | 1.852 / 0 ms |

Yorum: kötüleşme yok.
- Grup Özeti Bugün tur 1'de +13 % göründü (762 → 860). Tur 2'de fark yok (829 / 833).
- Ters sıralı tur 3'te (× 9) bütün yollar %15–20 yavaştı; tanımı değişmeyen Cari Bazında Tahsilat da (1.630 → 1.943 / 1.860). Bu makine dalgası olduğu için aynı süreçte aralıklı A/B ölçümü yapıldı. Sonuç: fark ±1 % ya da yeni daha hızlı.
- Eklenen iş: grup satırlarında toplama ve 1.484 carilik tek `filter`; milisaniyenin altında.
- Not: temiz-100k'da grup yok ve Bu Yıl / Bugün içinde Excel açılışı yok. Tahsilat toplamı önce / sonra aynı (44.372.221,20 / 104.499,45). Ölçüm yolu ölçer, sayı değişimini değil; sayı değişimi birim testlerinde.

Canlı bağlantının sessiz 15 dk istek sayısı: 4.2'deki tablo, ekran testi (a). Bağlantı ömrü kısaltılarak sıkıştırıldı: v3'te (a0) eski eşitleme 2 / istek 6, (a) eski eşitleme 3 / istek 14–15; yeni 0 / 0 (v1: 4 yenilemede eski 6 istek, yeni 0).

Kanıt: `bkt2-hiz.txt`, `bkt2-hiz-tur3.txt`, `bkt2-hiz-ab.txt` + betikler (`bkt2-hiz-olc-*.mjs.txt`).

## 9. Ekran görüntüleri (bakıldı)

Önce / sonra: `docs/kanit/2026-12-03/bkt2-ekran/once/` ve `docs/kanit/2026-12-03/bkt2-ekran/sonra/`.

- `senaryo-bkt2-rapor-merkezi-252-01-f1-gecerli-aralik-grup-degisti.png`:
  - önce: kutular 01.01.2026 / 31.12.2026, Bu Yıl yanık, alt başlık "01.01.2026 – 31.12.2026 · Grup: A Grubu", TOPLAM ₺350,00, işlem 2;
  - sonra: kutular 18.11.2026 / 28.11.2026, dönem düğmesi sönük, alt başlık 18.11–28.11, TOPLAM ₺250,00, işlem 1. Alt Grup "Alt Grubu Yok", önce "Tüm Alt Gruplar".
- `…-02-f1-yarim-tarih-notu-1440.png`, `…-03-f1-yarim-tarih-notu-390.png`:
  - sonra: kutuların altında kırmızı, 11,5 px, satırın tamamını kaplayan not; 390 px'te iki satıra sarar, taşma yok. Seçiciler aynı boyda.
  - önce: not yok.
- `senaryo-grup-raporu-252-04-alt-grup-pasif-nedeni-b-grubu.png`:
  - sonra: B Grubu'nda Alt Grup "Alt Grubu Yok", pasif, Cari Türü / Grup ile aynı boy;
  - önce: "Tüm Alt Gruplar".
- `senaryo-grup-raporu-252-01-grup-raporu-bugun-masaustu.png`, `…-06-grup-raporu-390px-tablo.png`: bu veride Excel açılışı yok; önce / sonra aynı (beklenen).
- `senaryo-bkt2-canli-252-01-b-kopukluk-sonrasi-kayit-geldi.png`: önce / sonra aynı; Toplam ₺350,00 (kabul (b) eskide de yeşil).
- S-GRT-1 (Excel açılışlı veri; betik `docs/kanit/2026-12-03/bkt2-ekran-sgrt1.mjs.txt`, çıktı `bkt2-ekran-sgrt1.txt`): `docs/kanit/2026-12-03/bkt2-ekran/sgrt1-eski/` ve `…/sgrt1-yeni/` (01 Grup Özeti 1440, 02 Grup Özeti 390, 03 grup raporu 1440, 04 grup raporu 390).
  - Yeni: Grup Özeti kartı ₺550,00 · 3 cari; A Grubu Tahsilat ₺400,00 (Nakit 100 + Önceden Ödenen 300), Grupsuz ₺150,00, TOPLAM ₺550,00. Kırılımların toplamı her satırda Tahsilat'a eşit. Dipnot önceden ödenenin tahsilata dahil olduğunu yazar. Grup raporu aynı sayılar.
  - Eski: kart ₺100,00 · 1 cari, A Grubu ₺100,00, Grupsuz ₺0,00, dipnot "tahsilata dahil değil".
  - 390 px'te Grup Özeti tablosu kendi kutusunda yana kayar (önceden de böyle; sayfa taşmıyor).
- F3 taraması (14 alan, yeni kod, UTC): `docs/kanit/2026-12-03/bkt2-ekran/f3/<alan>.png`. Her görüntüde form açık, alan 15.06.2026, odak alanda (ör. cek-vade.png: Çek / Senet Al, Vade Tarihi 15.06.2026, yıl bölümü seçili).

## 10. F3 form alanı tablosu

Sahte saat 2026-06-20. Her alanda "1506" yazılır. Ardından zorla canlı yenileme: live:resync + overview.changed + workspace.changed + API ile gerçek kayıt. Sonra "2026" yazılır.

| Alan | Dosya | Değer | Odak | Form açık | Yeni hata | Eski kod |
|---|---|---|---|---|---|---|
| Cari tahsilat: Tarih | hof-accounts.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Cari ödeme: Tarih | hof-accounts.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Cari: Kayıt Tarihi | hof-accounts.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Yeni taksit kartı: Kayıt Tarihi | hof-plans.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Taksit tahsilatı: Tarih | hof-plans.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Personel: Doğum Tarihi | hof-staff.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Personel: İşe Giriş | hof-staff.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Personel: Ayrılış | hof-staff.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Stok girişi: Tarih | hof-stock.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Vergi ödemesi: Tarih | hof-tax.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Çek / senet: Vade | hof-cheques.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Çek / senet: Alış Tarihi | hof-cheques.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Kasa tahsilat: Tarih | hof-workspace.js | 2026-06-15 | alanda | evet | 0 | aynı |
| Kasa ödeme: Tarih | hof-workspace.js | 2026-06-15 | alanda | evet | 0 | aynı |

Toplam: 14 alan, bozuk 0, açılamayan 0, sayfa hatası 0 (UTC ve İstanbul). Eski kodda da 14/14: bu test açığı kapatıldı, ürün hatası çıkmadı.

## 11. KULLANICIYA SORULMALI

**S-BKT2-1: Cari Listesi'nin Tahsilat'ı açılışı içersin mi?** (uç durum değil: Excel'den yüklenen her taksit kartında açılış var)

Kapsam: cari başına Tahsilat sütunu, Tahsilat kartı ve "Bu Dönemde Ödeme Yapanlar" süzgeci. S-GRT-1 = A yalnız grup raporu ve Grup Özeti'ni söylüyor; Cari Listesi kararda yok. Bu yüzden değiştirilmedi.

Bugünkü durum (kararın örneği, A Grubu, Bugün):
- Grup Özeti A Grubu 600'dür.
- Satıra tıklayınca açılan Liste'nin Tahsilat kartı 300'dür (açılış 300 ayrı, "Önceden Ödenen" küçük satırında).
- Yalnız açılışı olan cari (Ayşe 150) "Bu Dönemde Ödeme Yapanlar" süzgecinde görünmez, Grup Özeti'nin "Tahsilat · N cari" sayısında görünür.

Seçenekler:
- **A (ÖNERİ): Liste de aynı kurala geçer.** Liste'nin Tahsilat'ı ve kartı açılışı içerir (örnekte 600). Yalnız açılışı olan cari "Bu Dönemde Ödeme Yapanlar"da görünür. Grup Özeti satırı = süzülmüş Liste kartı (2.5.1'den beri var olan eşitlik geri gelir). Dayanak: 03.10.2026 kalıcı kararı, "Tahsilat raporlarında toplam Excel'den gelen açılışı (önceden ödenen) DAHİL eder".
- **B: Liste bugünkü gibi açılış hariç kalır.** Liste kartının adı "Tahsilat (Açılış Hariç)" olur. Grup Özeti 600 / Liste 300 farkı görünür olur.

Yaygın programlardaki karşılığı doğrulanmadı.

## 12. BAŞ MİMAR KARARI GEREKİYOR

Yok. F2'nin mekanizması (sunucu imleci) tasarım notunda gerekçelendi: olay sırası ve geçmiş zaten vardı, eksik olan imleçti. Alternatif olan istemci süre sezgisi, kaçırılan olayı bilemediği için reddedildi. Ana oturum değerlendirebilir.

## 13. SONRAKİ SÜRÜME (20.11 kuralı; programı / kullanıcıyı etkilemiyor ya da bilinen DÜŞÜK)

1. **F3'ün iki bilinen DÜŞÜK'ü:** Şüpheli Alacak "Değersiz Yaz" tarih ipucu ve çek tahsil bakiye satırının yarım yılda ek isteği. Son yanıt kazanıyor, görünür etki yok. Ortak yardımcıyla küçük düzeltme değil: iki ayrı formun kendi ipucu isteği.
2. **senaryo-223'ün tarayıcı dili bağımlılığı:** test vade tarihini ay/gün/yıl sırasıyla yazıyor. LANG=tr_TR ile koşunca 4 kırmızı veriyor; eski kodda da aynı. CI'de (LANG'sız) yeşil.
3. **Mutasyon eşlemesi:** dar kontrol betiğinde M26'nın testi `test/mi2d-grup-raporu-252` değil, artık `test/bkt2-grup-tahsilat-acilis-252.test.mjs`.
4. **Kategori metin kutusu:** yazılıp başka süzgeç değişince alınmıyor; bugünkü gibi yalnız Ön İzle'de alınıyor. F1 kapsamı tarih aralığıydı. Kategori kutusu da aynı kurala alınabilir.
5. **İstemci imleç dinleyicisi:** `hof-live.js`'in `cursor` dinleyicisi yalnız elle yeniden bağlanmada (bağlantı kapandı / sekme gizliydi) önemlidir. Tarayıcı kendi yeniden bağlanışında Last-Event-ID'yi kimlikli her çerçeveden kendisi tutar. Bu yüzden yalnız istemci dinleyicisini kaldıran bir mutant planlı yenileme testinde yaşayabilir; ayrı denenmedi. Sunucu imlecini kaldıran K-F2-IMLEC-YOK artık hem birim hem ekran testinde ((a0)) yakalanıyor.

## 14. DOĞRULANMADI

- Gerçek 15 dk'lık sessiz ofis, gerçek sunucu ömrüyle (5 dk + pay). Bağlantı ömrü 3 sn'ye indirilerek denendi (4.2).
- Sekme gizliyken (> 1 dk) ve sonra dönünce yeniden bağlanma (`hof-live.js`'in elle yeniden bağlanma yolu). Birim testteki imleç sunucu tarafını kapsıyor; tarayıcıda denenmedi.
- Windows: yeni testler dosya silmiyor, taşımıyor, kilitlemiyor. CI'de ana oturum okur.

## 15. DENENMEYEN

- Kalan 31 form tarih alanı F3 taramasına girmedi:
  - banka: açılış / hareket / plan / valör / işlem;
  - POS: 2 alan;
  - fatura: tekrar 2 alan, fatura tahsil / ödeme;
  - taksit planı: firstDue / dueDate / defaultFirstDue;
  - cari: due / expected;
  - toplu firstDue;
  - stok: openingDate / planFirstDue;
  - haciz / görev / tahsilat düzelt / transfer / kasa açılış.
  Tablodan Aktar ilk vadesi: dokunulmaz.
- Tam `npm test`: ana oturum koşar.
- CI dışı diğer arayüz senaryoları: yalnız Rapor Merkezi / canlı kanal / cari / grup komşuları koşuldu.

## 16. CI listesine eklenecek

- `test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs` (F1)
- `test/e2e/senaryo-bkt2-canli-252.mjs` (F2)
- `test/e2e/tarih-form-tarama-252.mjs` (F3)

Bunlar için `package.json`'a `test:` betik adı da gerekir (bu turda `package.json` yasaktı). Birim testleri (`test/bkt2-*.test.mjs`) `npm test`'in `test/*.test.mjs` deseniyle zaten koşar.

## 17. Kılavuz metni önerisi (kısa, "nasıl yapılır")

- **Raporlar → tarih aralığı:** Başlangıç ve Bitiş'i yazdıktan sonra Grup, Cari Türü ya da başka bir seçimi değiştirdiğinizde rapor yazdığınız aralıkla hazırlanır. Tarih eksik ya da başlangıç bitişten sonraysa rapor önceki dönemle kalır ve tarih kutularının altında nedeni yazar.
- **Cari → Grup Özeti:** Tahsilat, seçilen dönemde carilerden alınan paradır (nakit, POS, havale / EFT, çek, senet). Excel'den yüklenen önceden ödenen tutar da buna dahildir ve kendi sütununda ayrıca görünür.

## 18. Kâhin için beklenti cümlesi (yalnız karar metninden)

"Grup Bazında Tahsilat ve Gecikme raporunun Tahsilat sütunu ve TOPLAM'ı, Excel'den gelen açılışı (Önceden Ödenen) İÇERİR. 'Önceden Ödenen (Açılış)' Nakit / POS / Havale / Çek / Senet gibi kırılım sütunudur; kırılımların toplamı = Tahsilat. Cari ekranındaki Grup Özeti'nin Tahsilat'ı da aynı kuraldır (ekran = PDF = Excel). Kararın örneğinde (A Grubu: Excel'den 1.200 TL / 4 taksit, Ödenen 300; karttan 200 nakit; ikinci cari 100 nakit) grup raporu Tahsilat 600 = Cari Bazında Tahsilat 600 = Grup Özeti 600; Taksit Tahsilatları 500 (yalnız taksit tarafı, ayrı kalır)."

## 19. Commit listesi (taban `t252-bkt2-taban`'dan sonra, sırayla)

Ürün kodu yalnız iki commit'te: `8c36129ec` ve `efc289ecb`. p7 kanıtı `7d4426a77` içinde.

- `72b99325e` docs(2.5.2 BKT-2): tasarım notu ve NASIL BOZULUR listesi (koddan önce)
- `8c36129ec` (KOD) feat(2.5.2 S-GRT-1 = A): grup raporu ve Grup Özeti'nin Tahsilat'ı Excel açılışını içerir; M26 testi
- `efc289ecb` (KOD) fix(2.5.2 BKT-2 F1/F2/M33): Rapor Merkezi yazılan aralığı korur; sessiz ofiste bağlantı yenilemesi ekranları yenilemez; alt grup pasifliğinin nedeni
- `b2ce5e465` (test) test(2.5.2 BKT-2): yaşayan mutantlar M09, M10, M21, M32, M33, M36, M38 için ekran adımları
- `d96e7e6ad` (test) test(2.5.2 BKT-2 F1/F2/F3): Rapor Merkezi yazılan aralık, canlı bağlantı yenilemesi, form tarih alanları ekran testleri
- `09fc31939` Kanıt: 2.5.2 BKT-2 p1 — yeni birim testleri iki TZ (44/44) + rapor / canlı kanal komşu birim testleri (1388/1388)
- `bf6110f86` Kanıt: 2.5.2 BKT-2 p2 — yeni / değişen ekran testleri UTC (F1 48/48, F2 10/10, F3 14/14, grup 47/47, BKT-1 cari 43/43)
- `eb9625dde` Kanıt: 2.5.2 BKT-2 p3 — yeni / değişen ekran testleri Europe/Istanbul (F1 48/48, F2 10/10, F3 14/14, grup 47/47, BKT-1 cari 43/43)
- `3e9a4832f` Kanıt: 2.5.2 BKT-2 hız — Grup Özeti / Grup Bazında Tahsilat ve Gecikme / Cari Bazında Tahsilat, temiz-100k, önce / sonra (2 tur × 5 + tur 3 × 9 + aralıklı A/B × 15; kötüleşme yok)
- `9aafd0277` Kanıt: 2.5.2 BKT-2 p4 — ekran komşuları (9 senaryo; senaryo-223 LANG=tr_TR'de 4 kırmızı = eski kodda da aynı 4 kırmızı, tarayıcı dili kaynaklı; LANG'sız (CI gibi) yeni kodda 29/29)
- `e3869e75c` Kanıt: 2.5.2 BKT-2 p4b — ekran komşuları senaryo-216 (54/54), senaryo-211 yazım düzeni (59/59), banka-210-kart-onbellek (49/49)
- `d3179b4c9` Kanıt: 2.5.2 BKT-2 p5 — ESKİ kod (t252-bkt2-taban) beklenen kırmızılar: birim 28/44 iki TZ (16 kırmızı: imleç 2, S-GRT-1 sayıları 14), F1 e2e 7/48 iki TZ (istek dönemi 26 raporun 0'ında yazılan), F2 e2e 9/10 iki TZ (sessiz ofiste 6 istek)
- `5285b9672` Kanıt: 2.5.2 BKT-2 p6 — ESKİ kod: grup senaryosu 45/47 (yalnız M33 iki adımı kırmızı — beklenen), BKT-1 cari 43/43 ve form tarih taraması 14/14 eskide de yeşil
- `acda4a6dc` (test) test(2.5.2 BKT-2 M33): Alt Grup seçicisinin pasifliği istek sürerken de denetlenir; tablo gelmeyen adım nedenini yazar
- `7d4426a77` Kanıt: 2.5.2 BKT-2 mutasyon A (UTC) — 10 mutantın 9'u yakalandı, M33 YAŞADI (son durum yeniden çizimle doğru); test düzeltildi (acda4a6dc), A2: M33 / M09 / M32 yakalandı (nedenleri okunur); grup senaryosu v2 yeni kod 50/50 iki TZ, eski kod 46/50 (M33 metni)
- `af7be5a92` Kanıt: 2.5.2 BKT-2 mutasyon B (UTC) — F1 / F2 / S-GRT-1 dışı kendi mutantları 6/6 yakalandı (K-F2-IMLEC-YOK yalnız birim testte; ekran testi eskide de olay kimliği aldığı için yakalamaz)
- `cde470b7c` docs(2.5.2 BKT-2): rapor taslağı (adım adım)
- `0f35fc7e7` Kanıt: 2.5.2 BKT-2 mutasyon A (Europe/Istanbul) — 10/10 yakalandı (M09, M10, M32, M33, M21, M36, M38, M26, K-GRT-KATMA, K-GRT-IKI-KEZ)
- `1185b1fae` (test) test(2.5.2 BKT-2 F2): gerçek sessiz ofis adımı (a0) — sayfa yeni açılmış, hiç kimlikli olay almamış sekme
- `4c41b4acc` Kanıt: 2.5.2 BKT-2 p8 — F2 v3 ((a0) gerçek sessiz ofis): yeni kod 13/13 iki TZ (eşitleme 0, istek 0); eski kod 9/13 iki TZ ((a0) eşitleme 2, istek 6; (a) eşitleme 3, istek 14–15)
- `e5c92503b` Kanıt: 2.5.2 BKT-2 mutasyon B (Europe/Istanbul) 6/6 + B2 (UTC, F2 v3 ekran testiyle) 3/3 yakalandı — K-F2-IMLEC-YOK artık ekran testinde de yakalanır ((a0) eşitleme 3, istek 6)
- `085099e37` Kanıt: 2.5.2 BKT-2 ekran görüntüleri — önce / sonra (F1, M33, F2 (b), grup raporu), S-GRT-1 Excel açılışlı veri (Grup Özeti + grup raporu, 1440 + 390: eski A 100 / Grupsuz 0 / TOPLAM 100 → yeni 400 / 150 / 550), F3 taramasının 14 alanı
- `59aafe884` Kanıt: 2.5.2 BKT-2 ekran görüntüleri (önce / sonra, S-GRT-1 eski / yeni, F3 14 alan)
- (bu raporun son hâli; dal ucu, 20. bölüm)

## 20. Dal ucu

- Rapordan önce: `git ls-remote origin claude/ajan-252-bkt2` → `59aafe884ba5c6d3e258362d0ea961185d3af119`.
- Rapor commit'inden sonraki uç ajanın son iletisinde (`git ls-remote` çıktısı).

## 21. Ana oturumun yeniden koşacağı komutlar

Kök: worktree ya da birleşim ağacı. Ortam:
`HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 LANG=tr_TR.UTF-8`

```
TZ=UTC node --test test/bkt2-grup-tahsilat-acilis-252.test.mjs test/mi2d-grup-raporu-252.test.mjs test/mi2-grup-ozeti-251.test.mjs test/bkt2-canli-imlec-252.test.mjs
TZ=Europe/Istanbul node --test (aynı dört dosya)
TZ=UTC node test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs
TZ=UTC node test/e2e/senaryo-bkt2-canli-252.mjs
TZ=UTC node test/e2e/tarih-form-tarama-252.mjs
TZ=UTC node test/e2e/senaryo-grup-raporu-252.mjs
TZ=UTC node test/e2e/senaryo-bkt1-cari-252.mjs
npm run test:senaryo-bkt1-bildirim-252; npm run test:tarih-elle-tarama-252
```

- Eski kod: `git worktree add --detach <yer> t252-bkt2-taban` + yalnız yeni test dosyaları; beklenenler 3. bölümde.
- Mutasyon: `python3 -I <not defteri>/bkt2/betik/mutasyon.py <kopya> <TZ> <kimlikler>`. Betik `docs/kanit/2026-12-03/bkt2-mutasyon-betik.py.txt`'de; mutant tanımları içinde.
