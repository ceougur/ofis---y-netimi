# BKT-3 küçük tur (2.5.2): rapor

SÜREN KOŞU: YOK (04.12 05:45 UTC). Bütün parçalar bitti. Geçici ağaçlar `/dev/shm/bkt3-k/{eski,kuru,mut}` silindi.

Taban: t252-bkt3-taban = 01c8a75d4. Tasarım ve NASIL BOZULUR listesi: docs/devir/2.5.2-DEVAM/bkt3-tasarim.md (d788a5b5b).

Kanıt yerleri (docs/kanit/2026-12-04/ altında):
- `bkt3-*` — ham çıktılar;
- `bkt3-surucu/` — sürücü günlükleri;
- `bkt3-ekran/` — önce / sonra ve e2e görüntüleri;
- `bkt3-betik/` — bütün betikler.

## 1. Değişen gözlenebilir davranış (önce → sonra)

### 1a. S-BKT2-1 = A — sayı tablosu

BKT-2'nin örneği, dönem Bugün:
- Excel Veli (A Grubu › 1. Sınıf): Önceden Ödenen 300 + karttan 200 nakit.
- Nakit Naci (A Grubu): 100 nakit.
- Açılış Ayşe (Grupsuz): yalnız açılış, 150.

| Ekran | Ne | Önce (taban) | Sonra |
|---|---|---|---|
| Cari Listesi — Tahsilat kartı (Tümü) | kart | ₺300,00 · 2 cari | ₺750,00 · 3 cari |
| Cari Listesi — A Grubu süzgeci | kart | ₺300,00 · 2 cari | ₺600,00 · 2 cari |
| Cari Listesi — Tahsilat sütunu | Excel Veli / Açılış Ayşe | ₺200,00 / ₺0,00 | ₺500,00 / ₺150,00 (Veli'nin alt satırı: Nakit ₺200,00 · Önceden Ödenen (Açılış) ₺300,00) |
| Cari Listesi — TOPLAM / N cari | alt satır | 300 · 2 cari | 750 · 3 cari |
| Cari Listesi — Bu Dönemde Ödeme Yapanlar | satır | 2 (Veli, Naci) — Ayşe YOK | 3 (Veli, Naci, Ayşe) |
| Cari Listesi — kart ipucu | açılış | "(tahsilata dahil değil)" | "(tahsilata dahil)" |
| Cari Listesi PDF / Excel / Yazdır | TOPLAM | 300 · 2 cari | 750 · 3 cari (Excel kırılım sütunları toplamı = Tahsilat) |
| Grup Özeti — işaretsiz | A / TOPLAM | 600 / ₺750,00 · 3 cari | 600 / ₺750,00 · 3 cari (değişmedi) |
| Grup Özeti — Bu Dönemde Ödeme Yapanlar işaretli (ORTA-2) | TOPLAM | ₺600,00 · 2 cari (Grupsuz satırı kayboluyordu) | ₺750,00 · 3 cari (= işaretsiz) |
| Grup Bazında Tahsilat ve Gecikme (grup raporu) | A Grubu | 600 | 600 (DEĞİŞMEDİ) |
| Cari Bazında Tahsilat | A Grubu | 600 | 600 (DEĞİŞMEDİ) |
| Taksit Tahsilatları | A Grubu | 500 | 500 (DEĞİŞMEDİ) |

Kabul koşulları:
- Liste A Grubu 300 → 600. Bu sayı Grup Özeti A (600), grup raporu (600) ve Cari Bazında Tahsilat (600) ile aynı.
- Taksit Tahsilatları 500'de kaldı.
- Ayşe (150) Bu Dönemde Ödeme Yapanlar'da görünüyor.
- ORTA-2 kalıcı test (mi2 verisi): Grup Özeti TOPLAM işaretli = işaretsiz = 1.255 / 7 cari. Tabanda işaretli 600 idi.

Devir açılışı (devir_run dolu) tahsilata GİRMEZ (S-UZ-1 = A):
- `collectionsByAccount` aynen kaldı.
- devir-d4a1-modul yeşil (devirli = devirsiz Cari Listesi Tahsilat Dönemi) ve m5 mutantını yakalıyor.

**WhatsApp toplu gönderim aday listesi.** 'Bu Dönemde Ödeme Yapanlar' işaretliyken aday listesi liste satırlarıdır:
- BKT-2 örneği: 2 → 3 (Ayşe eklenir).
- mi2 verisi: 4 → 5.
- Kuralların kendisi (kime kaç kez, eleme) değişmedi. Yalnız açılışla ödemiş cari aday listesine girer.

### 1b. ORTA-1 — ekran tablosu

Durum: bir yükleme kopuklukta düşer, sonra bağlantı kaldığı yerden sürerek yeniden kurulur. Kaynak: e2e senaryo-bkt3-canli-yukleme-252, iki TZ. 'İstek' = ağ gelince BAŞARIYLA biten istek.

| Ekran | Önce (taban): istek · ekran | Sonra: istek · ekran |
|---|---|---|
| Anlık Durum kartı (K) | 0 · Nakit Kasa ₺100,00 "Bugün +₺100" (veri tabanı 600 — ESKİ) | 1 · ₺600,00 "Bugün +₺600" = veri tabanı 600 |
| Kayıtlar tablosu (T) | 0 | 1 |
| Cari Listesi, Tahsilat Dönemi Bugün (L) | 1 · ₺650,00 (tabanda da tazeleniyordu — kapsam satırı) | 1 · ₺650,00 |
| Rapor Merkezi → Cari Bazında Tahsilat (R) | 0 · "Sunucuya ulaşılamadı…" yazısında kalır | 1 · Toplam ₺675,00 |
| Başarılı yükleme işareti siler (S) | — | eşitleme 0, kart isteği 0 |
| 403 işaretlenmez (Y) | — | eşitleme 0, kart isteği 0 |
| Sessiz ofis, ≥ 3 planlı yenileme (Q) | eşitleme 0, istek 0 | eşitleme 0, istek 0 (BKT-2 F2 kazancı korundu) |

İşaretli tek bir yükleme bile varsa, yeniden bağlanmada TEK tam eşitleme yapılır:
- K günlüğünde bu eşitlemenin istekleri görünür: tasks ×2, liens ×2, plans ×2, cheques ×2, invoices ×2 …
- Her ekran kendi `live:resync` dinleyicisiyle yenilenir.
- Yük, bugünkü uzun kopukluk eşitlemesiyle aynıdır.

### 1c. Kılavuz (HTML + PDF; yalnız izinli iki madde)
- Grup Özeti: "…tahsilatı (nakit, POS, havale / EFT, çek, senet) görünür." → "…(nakit, POS, havale / EFT, çek, senet ve Excel'den gelen önceden ödenen) görünür."
- Tahsilat Dönemi: şu cümle eklendi — "Tahsilat, Excel'den gelen önceden ödenen tutarı da içerir; yalnız önceden ödemesi olan cari de **Bu Dönemde Ödeme Yapanlar**'da görünür."

## 2. Değişen dosyalar (taban → uç, kanıt hariç)

Sunucu:
- server/lib/account-collections.mjs
  - YENİ `withOpening(collected)`: total + opening, kuruşla.
  - Mevcut işlevler aynen; `collectionsByAccount().total` açılış HARİÇ kalır.
- server/routes/accounts.mjs
  - `list()`: carinin Tahsilat'ı `withOpening` ile hesaplanır. 'Bu Dönemde Ödeme Yapanlar' ve "N cari" aynı sayıdan gelir.
  - `groupSummary()`: BKT-2'nin yerel ikinci kuralı kalktı; Liste kartını aynen alır.
  - PDF / Excel / Yazdır `item.collected.total`'ı okur. Kod değişmedi, sayı değişti.

İstemci:
- client/assets/hof-accounts.js — kart ipucu tek kural: "tahsilata dahil".
- client/assets/hof-core.js
  - `sendApi`: GET okumasında ağ hatası, yanıt kesilmesi ya da 5xx → `HOF.live.loadFailed(yol)`; başarılı okuma → `loadOk(yol)`.
  - 403, diğer 4xx ve çağıranın iptali bildirilmez.
  - `HOF.trackRowsRequest`: Kayıtlar tablosunun okuması (arayüz paketinin kendi fetch'i) da aynı işareti koyar. AbortError hariç.
- client/assets/hof-live.js
  - İşaret kümesi tutulur; anahtar, yolun "?" öncesidir.
  - Hello geldiğinde işaret varsa küme boşaltılır ve TEK `live:resync` yayımlanır.
  - İşaret yoksa davranış bugünkü gibi: resumed → eşitleme yok.
- client/assets/hof-report-center.js
  - Ön izleme ağ ya da 5xx hatasıyla yüklenemezse `failed` işareti konur.
  - Sonraki yenileme (değişiklik olayı, eşitleme) ön izlemeyi yeniden dener. Önceden ön izleme boşaldığı için yenileme atlanıyordu.
  - 4xx (süzgeç reddi) yeniden denenmez.

Kılavuz:
- docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html + client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf — iki madde. Ders 42: PDF aynı commit dizisinde üretildi; pdf-denetle 39/39.

Testler:
- YENİ test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs (12 test).
- YENİ test/e2e/senaryo-bkt3-canli-yukleme-252.mjs (18 denetim).
- Ders 28 ile beklentisi değişen: test/mi2-grup-ozeti-251.test.mjs, test/bkt2-grup-tahsilat-acilis-252.test.mjs.

DEĞİŞMEDİ:
- server/lib/events.mjs; F2'nin sunucu imleci ve 'resumed' anlamı.
- Kasa raporları; Taksit Tahsilatları ve Cari Bazında Tahsilat tanımları.
- .github/**, package.json, tools/**, göçler, test/bagimsiz/**.

## 3. TARAMA tablosu — ORTA-1

Tarama komutu: `git grep -n "live:resync\|live:hello\|onLedger(" client/assets/`.

İşaret merkezi okuma yolunda (sendApi + trackRowsRequest) konduğu için her ekranın GET'i kapsanır. Eşitleme her modülün kendi dinleyicisiyle olur; çoğunda yol şudur: `HOF.onLedger` → hof-core `live:resync` → `fire({})`.

| Modül / ekran | Tazeleme dinleyicisi | Önce | Sonra | Kanıt |
|---|---|---|---|---|
| hof-overview (Anlık Durum kartı) | live:resync → reloadSoon | ESKİ kalır | tazelenir | e2e K |
| hof-boot (Kayıtlar tablosu; paket fetch'i) | live:resync → refreshData | ESKİ | tazelenir (trackRowsRequest işareti) | e2e T |
| hof-accounts (Cari Listesi) | onLedger (açık pencere) | tazeleniyordu | tazelenir | e2e L |
| hof-report-center (Rapor Merkezi ön izleme) | onLedger → previewSoon | ESKİ (boş ön izleme atlanıyordu) | tazelenir (`failed`) | e2e R |
| hof-bank, hof-cheques (liste kipi), hof-invoices, hof-plans, hof-stock | onLedger (pencere açıksa yenile) | ESKİ | tazelenir (merkezi işaret) | kod okuması — ekranda DENENMEDİ |
| hof-insight, hof-promises, hof-chat, hof-companies, hof-documents, hof-getting-started, hof-license, hof-sessions, hof-sources, hof-workspace (rozet / etkinlik) | live:resync | ESKİ | tazelenir (merkezi işaret) | kod okuması — ekranda DENENMEDİ |
| hof-documents indirme, hof-reports dışa aktarma (doğrudan fetch) | kullanıcı eylemi | — | kapsam dışı | kod okuması |

## 4. Testler — kırmızı nedeni + yeşil (iki TZ: UTC, Europe/Istanbul)

| Test | Yeni | Taban | Taban kırmızısının NEDENİ (okundu) |
|---|---|---|---|
| bkt3-cari-listesi-tahsilat-acilis-252 (12) | 12/12 iki TZ | 2/12 iki TZ | "Liste A Grubu kartı … (taban: 300)" 600 ≠ 300; Ödeme Yapanlar'da 'Açılış Ayşe' yok; ORTA-2 "Excel&paid=1 · 600 !== 1255"; kılavuz cümlesi yok |
| mi2-grup-ozeti-251 (14; ders 28) | 14/14 iki TZ | 7/14 | yalnız değişen beklentiler (Excel Velisi 0 ≠ 300, 1.680 ≠ 1.980, Grup Özeti ≠ Liste kartı, Excel TOPLAM, Diğer 1.975) |
| bkt2-grup-tahsilat-acilis-252 (8; ders 28) | 8/8 iki TZ | 7/8 | yalnız Liste [300, 450, 2] ≠ [750, 450, 3] |
| e2e senaryo-bkt3-canli-yukleme-252 (18) | 18/18 iki TZ (e2e1b ve yeni sayımla e2e1c) | 14/18 iki TZ | K "ağ gelince kart yeniden istendi: 0", "kart TAZE: ₺100,00 = veri tabanı 600"; T "tablo yeniden istendi: 0"; R "ön izleme tazelendi: istek 0, Toplam (tablo yok)" |

E2E SAYIM DÜZELTMESİ (0ba9c0678):
- Ne oldu: mutasyon koşusunda T adımı, eski sayımla, T'ye dokunmayan iki mutantta (m6 UTC, m8 UTC) 0 saydı.
- Neden: işaret `unroute`'tan 300 ms SONRA konuyordu. Bu aralıkta gelen yeniden bağlanmanın (başarılı) isteği işaretten önce kalıyordu. Ürün hatası değil, test yarışıydı.
- Düzeltme: işaret artık unroute'tan ÖNCE konuyor ve yalnız BAŞARIYLA biten istek sayılıyor. Aynı düzen K / L / R adımlarına da uygulandı.
- Yeni sayımla sonuç:
  - yeni kod 18/18, iki TZ;
  - taban 14/18, iki TZ, aynı nedenlerle;
  - m6 iki TZ'de yakalandı. T bu kez geçti — beklenen, çünkü T'nin işareti ayrı yoldan konuyor.

## 5. Komşular (ders 10 / 58; parça tablosu, yeni kod)

| Parça | Testler | Sonuç |
|---|---|---|
| A (iki TZ) | mi2d-grup-raporu-252 19/19, devir-d4a1-uzman 8/8, devir-d4a1-modul 9/9 (+ §4'ün üç birim testi) | GEÇTİ |
| B (iki TZ) | rapor-tablodaki-kisiler-f1 8, reports 6, raporlar-224 53, tablo-raporlari-u3-244 10, cheques-overview 22, banka-210-kapi 10, banka-210-tek-kaynak 9, supheli-230-ayni-gun-degersiz 2, tyk-kapanis-dis-250 5, mi2-tek-numara-251 12, acilis-isareti-246 6 | GEÇTİ |
| Kılavuz | kilavuz-pdf-surum 2, kilavuz-metin-denetle 7, kilavuz-surum 2; pdf-denetle 39/39 | GEÇTİ |
| Kaynak tarayıcılar (ders 58; iki TZ) | platform-tasinabilirlik 6/6, yazim-duzeni 6/6, ci-kapi-listesi 4/4, kanit-araci 50/50; lisans-servisi-izolasyonu 4/5 | 4'ü GEÇTİ; lisans taraması KIRMIZI (aşağıda) |
| e2e2 (Europe/Istanbul) | senaryo-bkt2-canli-252 yeni 13/13, taban 13/13 (F2 kazancı korunur) | GEÇTİ |
| e2e3 (Europe/Istanbul) | senaryo-grup-raporu-252 50/50, senaryo-bkt2-rapor-merkezi-252 48/48, senaryo-mi2-251 42/42 | GEÇTİ |
| e2e4 (Europe/Istanbul) | senaryo-bkt1-cari-252 43/43, senaryo-bkt1-bildirim-252 23/23, tarih-form-tarama-252 14/14 | GEÇTİ |

Lisans taramasının kırmızısı:
- Neden: `test/e2e/senaryo-bkt2-canli-252.mjs:42/227 createApp(options())`.
- Bu BKT-2'nin dosyası; TABANDA da aynı. Benim yeni e2e'm listede YOK.
- Çalışma dalının ucunda (ef07ddeab) düzeltilmiş: `appOptions()` + `startLicenseTimers: false`. Birleşimde kapanır.

## 6. Kâhin (iş 5)
- `npm run test:kahin-cari`: yeni = taban — "121 senaryo, 29718 denetim, 0 fark (BULGU 0), 7 bilinen sınır, 385 yapım aşaması, 0 okuma hatası, 0 yakalanmayan mutasyon, 12 atlanan senaryo".
- `npm run test:kahin-defter`: yeni = taban — "187 denetim, 0 fark, 0 atlanan olay, 0 reddedilen olay, 0 yakalanmayan mutasyon".
- Kâhin değiştirilmedi.

KÂHİN BEKLENTİ CÜMLESİ (yalnız karar metninden; ana oturum kâhin girdisine koyar): "Cari Listesi'nin Tahsilat'ı (carinin sütunu, kart, TOPLAM, 'N cari', 'Bu Dönemde Ödeme Yapanlar', PDF / Excel / Yazdır) seçilen dönemdeki Excel'den gelen önceden ödenen (açılış) tutarını da İÇERİR; yalnız açılışı olan cari 'Bu Dönemde Ödeme Yapanlar'da görünür; devir açılışı içermez. Grup Özeti'nin bir grup satırı = Liste kartının o gruba süzülmüş hâli; Grup Özeti TOPLAM'ı 'Bu Dönemde Ödeme Yapanlar' işaretli ve işaretsiz aynıdır."

## 7. Hız (iş 6)

Düzen:
- Veri: temiz-100k (1.484 cari, 102.295 cari satırı, 8.162 kart satırı).
- Ölçüm kilidi altında, iki tur (ABBA + BAAB), her koşu 7 tekrar, her koşu taze kopyada.
- Satırdaki sayı, dört koşunun ortancası.
- Başta yük: 1. tur 1,89 → 1,18; 2. tur 1,57 → 1,18.
- Ham çıktılar: bkt3-hiz-abba-1.log, bkt3-hiz-abba-2.log.
- `bkt3-hiz-abba-GECERSIZ-donem-adi.log` GEÇERSİZ: 'thisYear' diye bir dönem adı yok ve yük > 2 idi.

| Yol | Taban (ms) | Yeni (ms) | Oran |
|---|---|---|---|
| Cari Listesi, Tarih Aralığı = Bu Yıl | 701,8 | 671,2 | 0,96 |
| Cari Listesi, Bu Yıl + Bu Dönemde Ödeme Yapanlar | 673,0 | 670,3 | 1,00 |
| Grup Özeti, Bu Yıl | 728,0 | 651,6 | 0,90 |
| Grup Özeti, Bu Yıl + Ödeme Yapanlar | 698,8 | 643,1 | 0,92 |

- Kötüleşen yok. 1. turda Liste tek başına 1,06 idi, 2. turda 0,91 — gürültü.
- Sınır: temiz-100k'da Excel açılışı 0 satır. withOpening cari başına sabit iştir.
- ORTA-1'in istek yükü: sessiz ofiste 0 (e2e Q). Yalnız başarısız yükleme varken tek eşitleme yapılır.

## 8. Mutant tablosu (iki TZ; hepsi YAKALANDI — gerekçe ham çıktıda okundu)

| Mutant | Yakalayan | Neden (okundu) |
|---|---|---|
| m1 açılışı katmama | bkt3 birim (8 başarısız) | "Liste A Grubu kartı: Tahsilat 600 = Nakit 300 + Önceden Ödenen 300" tutmadı |
| m2 iki kez katma | bkt3 birim (8) | aynı A Grubu kartı + "Tümü, Bugün: kart 750 · 3 cari" deep-equal farkı |
| m3 Ödeme Yapanlar'da açılışı saymama | bkt3 birim (6) | "'Bu Dönemde Ödeme Yapanlar': yalnız açılışı olan Ayşe GÖRÜNÜR" + dönem testleri |
| m4 'N cari'de açılışı saymama | bkt3 birim (6) | "Tahsilat · 3 cari (yalnız açılışı olan Ayşe sayılır)" — "2 !== 3" |
| m5 devir açılışını katma | devir-d4a1-modul (iki TZ) | "Cari Listesi Tahsilat Dönemi (Bu Ay)" devirli ≠ devirsiz (bkt3 birimi bunu YAKALAMAZ — açıklama aşağıda) |
| m6 sendApi işaret koymama | e2e (15/18) | K "kart yeniden istendi: 0", "kart TAZE ₺100,00"; R "istek 0" |
| m7 başarıda silmeme | e2e (17/18) | S "işaretler ["/api/workspace/overview"]: eşitleme 1, kart isteği 1" |
| m8 403'ü işaretleme | e2e (17/18; UTC eski sayımla 16/18) | Y "403 işaretlenmedi: eşitleme 1, kart isteği 1" |
| m9 işaretsiz de eşitleme | e2e (15/18) | S, Y ve Q "sessiz ofiste eşitleme 3, istek 9" |
| m10 kılavuz cümlesini silme | bkt3 birim (1) | kılavuz testi "actual: false" |
| m11 tablo işareti koymama | e2e (17/18) | T "tablo yeniden istendi: 0" |
| m12 Rapor Merkezi yeniden denememe | e2e (17/18) | R "ön izleme tazelendi: istek 0, Toplam (tablo yok)" |

Notlar:
- m5'i bkt3 birim testi yakalamaz, çünkü o testte devir verisi yok. Devir dışlama kuralının kapsamı devir-d4a1-modul testindedir.
- Hangi mutant hangi sayımla koştu:
  - yeni sayımla: m6 (yeniden koşu), m8 Europe/Istanbul, m9, m11, m12;
  - eski sayımla: m7 ve m8 UTC. Bu ikisini yakalayan adımlar (S / Y) sayım değişikliğinden etkilenmedi.

## 9. Kuru birleşimler

Yöntem: `merge --no-commit --no-ff`; geçici ağaç sonra silindi.

| Etiket (uç) | Çakışma | Ortak dosya | Geçici birleşimde test |
|---|---|---|---|
| t252-d4a7-uc (5eb8ca81b) | YOK | server/routes/accounts.mjs (bitişik bölge) | bkt3 birim + devir-d4a1-modul 21/21, iki TZ (ayrıntı aşağıda) |
| t252-d4a2345-sinama1 (f4cc65fa4) | YOK | server/routes/accounts.mjs | — |
| t252-se2-sinama1 (04cd95816) | YOK | server/routes/accounts.mjs | — |
| t252-kc35-uc (bea847516) | YOK (se2'nin içinde) | — | — |
| t252-c6on-uc (575ebee66) | YOK | server/routes/accounts.mjs | — |
| çalışma dalı ucu ef07ddeab (`git merge-tree`, ağaçsız) | YOK | — | — |

d4a7 testi BKT-3'ün 527c7ee32 ucu üstünde koşuldu. Sonraki iki commit'im yalnız istemci ve e2e dosyalarına dokunuyor; d4a7 bu dosyalara dokunmuyor.

## 10. Ekran görüntüleri (bakıldı)

docs/kanit/2026-12-04/bkt3-ekran/{once,sonra}/:
- 01 Liste Bugün, 02 Liste + Ödeme Yapanlar, 03 / 04 Grup Özeti işaretsiz / işaretli, 05 / 06 390 px.
- Sayılar `ekran-sayilari.txt` dosyasında.
- 390 px: yatay taşma 0. Tahsilat kartı ekranın altında kalıyor; sayı DOM'dan okundu.
- DERS 57: değişen denetim yok. Tahsilat kartının hesaplanmış stili komşu kartla AYNI (DM Sans 20px 700, yükseklik 82, çerçeve 1px).

docs/kanit/2026-12-04/bkt3-ekran/e2e/senaryo-bkt3-canli-yukleme-252-{yeni,eski}-{UTC,Europe_Istanbul}/:
- 01 K Anlık Durum — yeni ₺600,00 "Bugün +₺600".
- 02 L Cari Listesi.
- 03 R Rapor Merkezi — yeni: tablo ₺675,00; taban: "Sunucuya ulaşılamadı" yazısı.
- 04 Anlık Durum 390 px.

## 11. KULLANICIYA SORULMALI
Yok. Para / defter ayrılığı çıkmadı; S-BKT2-1 ve S-UZ-1 karar metniyle uygulandı.

## 12. BAŞ MİMAR KARARI GEREKİYOR
1. DOSYA SINIRI YORUMU — `hof-core.js` ve `hof-report-center.js` "istemci" kapsamında sayıldı.
   - Gerekçe: işaret merkezi okuma yolunda konmadan "aynı kalıbı kullanan HER ekran" tek yardımcıyla kapsanamıyordu.
   - Rapor Merkezi'nde boşalan ön izleme yenilemeyi atladığı için ayrıca tek satırlık bir düzeltme gerekti.
   - events.mjs, sunucu imleci ve 'resumed' anlamı değişmedi.
   - Uygun bulunmazsa iki dosya geri alınır; o zaman K / T / R yeniden ESKİ kalır.
2. Rapor Merkezi'nde arka plan (sessiz) yenilemesi.
   - Bugünkü davranış (değiştirmedim): yenileme ağ hatasıyla düşerse iyi ön izleme silinir; hata yazısı ve bildirim çıkar.
   - Artık ağ gelince ön izleme tazeleniyor. Ama "Sunucuya ulaşılamadı" bildirimi sonra da ekranda kalıyor (e2e R yeni görüntüsü: tablo ₺675,00 + eski bildirim).
   - Öneri: sessiz yenilemede hata olursa eski ön izleme korunsun; bildirim yalnız kullanıcının başlattığı yüklemede çıksın.

## 13. SONRAKİ SÜRÜME
- Yukarıdaki 12.2 (karar verilirse küçük tur).
- §3'te "kod okuması" diye işaretli ekranların (Banka, Çek / Senet, Fatura, Taksitler, Stok, Takvim vb.) e2e'si. Merkezi işaret ve onLedger ile tazelenmeleri beklenir; ekranda denenmedi.

## 14. DOĞRULANMADI
- §3'te ekranda denenmeyen modüllerde de Rapor Merkezi'ndeki gibi "veri yoksa yenileme" koruması olabilir.
  - onLedger dinleyicilerinde yalnız `!modal` koruması görüldü.
  - Ama her modülün yükleme işlevi tek tek açılmadı.
- T adımının eski sayımla görülen 0'ı yarış olarak açıklandı; ders 6 gereği kök neden yazıldı. Ama yarış ZORLA üretilmedi (ders 20). Yeni sayım yarışın iki sonucunu da doğru sayar.
- Windows: yeni testler dosya silmez / taşımaz. CI sonucu ana oturumca okunacak.

## 15. DENENMEYEN
- Komşu e2e'ler (e2e2–e2e4) yalnız Europe/Istanbul'da koşuldu; bkt3 e2e iki TZ'de.
- Tam `npm test` ve Linux dışı platformlar (ana oturum / CI koşar).
- Kuru birleşimlerden yalnız d4a7 geçici ağaçta test edildi; diğerlerine yalnız çakışma için bakıldı.
- Ortam:
  - Boş disk koşular sırasında 4,8 → 4,6 GB'a indi (5 GB altı). Başka ajanların koşuları sürüyordu; benim eklediğim kanıt ~7 MB. Kendi geçici kâhin klasörlerimi (32 MB) sildim.
  - Yük kısa anlarda 4,1–4,7 oldu (başka ajanların koşularıyla).

## 16. CI listesine eklenecek / package.json (EKLEMEDİM)
- ci.yml e2e adımı: `- run: node tools/kanit.mjs kos e2e-senaryo-bkt3-canli-yukleme-252 -- npm run test:senaryo-bkt3-canli-yukleme-252`
- Kapının `--beklenen` listesine: `e2e-senaryo-bkt3-canli-yukleme-252`
- package.json: `"test:senaryo-bkt3-canli-yukleme-252": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-bkt3-canli-yukleme-252.mjs"`
- Birim test `test/**/*.test.mjs` deseniyle kendiliğinden girer.

## 17. Kılavuz metni
Uygulandı (§1c; izinli iki madde). Ek öneri yok.

## 18. Commit listesi (t252-bkt3-taban..uç)
- d788a5b5b tasarım
- 81bc309c1 kod (S-BKT2-1, ORTA-1, kılavuz, testler)
- 83a674ef6 rapor
- c9c04339f BKT-2 testi (ders 28)
- 3588dc6f5 kılavuz PDF
- 4b17f1a5b Kanıt
- 6d3685dd6 rapor
- 2271c88d3 Kanıt
- 527c7ee32 Kayıtlar tablosu işareti + e2e T
- 2478eda5e Kanıt (hız)
- 7c542f852 rapor
- cb95d604c Rapor Merkezi yeniden deneme
- 20139d84d e2e L iletisi
- 0ba9c0678 e2e sayım yarışı
- 994837f50 Kanıt (e2e, mutant, kuru)
- (bu rapor commit'i)

Dal: `claude/ajan-252-bkt3`.

## 19. Ana oturumun yeniden koşacağı komutlar
Her biri iki TZ'de: `TZ=UTC` ve `TZ=Europe/Istanbul`.

1. Birim testleri:
   `node --test test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/mi2-grup-ozeti-251.test.mjs test/bkt2-grup-tahsilat-acilis-252.test.mjs test/devir-d4a1-modul.test.mjs`
   - Yeni: hepsi yeşil.
   - Taban kopyasında: 2/12, 7/14, 7/8.
2. e2e:
   `LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=<pw-1194> node test/e2e/senaryo-bkt3-canli-yukleme-252.mjs`
   - Yeni: 18/18.
   - Taban (`DEPO=<taban kopyası>` ile): 14/18 — K, T, R kırmızı.
3. Kâhin: `npm run test:kahin-cari` ve `npm run test:kahin-defter` → yeni = taban.
4. Mutant: `python3 -I docs/kanit/2026-12-04/bkt3-betik/mut-uygula.py <kopya> <ad>` + bkt3-betik/mut.sh.
5. Hız: bkt3-betik/olc-abba-2.sh (ölçüm kilidi altında, temiz-100k).
