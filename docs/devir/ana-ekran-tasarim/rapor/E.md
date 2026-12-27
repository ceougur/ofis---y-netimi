# E — Üç yeni kutunun sayıları, yetkiler, açılış hızı

Taban 2.5.5 (829b13f76), yalnız okundu. Yollar `/root/destek-ortam/ana-yk/tasarim-255` altındadır. Betikler ve ham çıktılar: `rapor/E-betik/`.

## 1. Sonuç

1. Üç kutunun bütün sayıları bugünkü isteklerden gelir. Yeni sunucu ucu ve hesap kodu değişikliği GEREKMEZ. Açılışa yalnız BİR istek eklenir: `invoices?tab=sale&pay=open&limit=1`.
2. Fatura kutusu `overview.invoices.openSale` alanından OKUNMAZ. Alan hazır duruyor ama Fatura penceresinden farklı sayı veriyor (taksitli faturayı dışarıda bırakıyor).
3. Çizimdeki Taksitler ₺24.000 kalan alacak değil, GECİKEN tutardır (kalan ₺120.000). Yazısı düzeltilmeli.
4. Çizimdeki beş eski kutunun alt yazısı bugünkünden az bilgi taşıyor; olduğu gibi yapılırsa bilgi kaybolur (§2).
5. Ek istek 100 binlik veride tek başına ~0,3 sn. Kutular çizildikten SONRA atılınca açılışı geciktirmedi; rozetlerle aynı anda atılınca 3 koşunun 2'sinde beş kutu ~3 sn geç geldi.
6. Yönetici olmayan bugün Anlık Durum'u görmez ama ekranında para vardır (Tahsilat Takvimi, tablo, Cari).
7. Üst satırdaki "+ Yeni" bugün YOKTUR; planın §3'ü "Aynı" diyor, bu yanlış.

## 2. Bugünkü beş kutu

| Konu | Bugün | Kaynak |
| --- | --- | --- |
| İstek | `GET /api/workspace/overview`, tek istek | istemci `client/assets/hof-overview.js:256`; sunucu `server/routes/overview.mjs:233` |
| Yetki | `overview.card`, yalnız yönetici; kişiye ya da role verilemez | sunucu `overview.mjs:234`; istemci `hof-overview.js:53, 190, 249`; `server/lib/permissions.mjs` ADMIN_ONLY |
| Önbellek | gün + kaynakların parmak izi; bir kayıt girilince yeniden hesaplanır | `overview.mjs:90-109, 150-153` |
| Yenilenme | sunucu 250 ms'de bir toplar, `overview.changed` yayımlar; ekran en sık 2 sn'de bir; gün dönümü; 1 dk'dan uzun arka plandan dönüş | `overview.mjs:70-81`; `hof-overview.js`, "Kurulum" bölümü (`HOF.refresher(load, …)`) |
| Küçültme | `hof.pulse.collapsed.<kullanıcı>` | `hof-overview.js:57` |

| Kutu | Sayı | Hesap (`overview.mjs`) | Tıklanınca (`hof-overview.js:240-245`) |
| --- | --- | --- | --- |
| Nakit Kasa | `cash.balance` | `cash().summary(day).cashOnly`, 158-165 | Kasa |
| Gerçek Banka | `cash.bank.balance` | `bankAccounts.summary().realBank`, 123-149 | Banka |
| Kritik Stok | `stock.critical` | `stock().list().totals.low`, 167-168 | Stok |
| Toplam Alacak | `receivable.total` | cari borçlu + açık alınan çek, 171-186 | Cari |
| Toplam Borç | `payable.total` | cari alacaklı + açık verilen çek, 187-194 | Çek / Senet (Verilen); yetki yoksa Cari |

**Çizimde görünmeyen, bugün koşulu oluşunca çıkan yazılar** (`hof-overview.js:86-166`). Yeni kutularda kalmalı:

| Kutu | Bugün çıkan satır | Çizimdeki yazı |
| --- | --- | --- |
| Nakit Kasa | "N ileri tarihli hareket hariç" | yok |
| Gerçek Banka | Transfer; Kart ve Kredi Borcu; Hesabı Atanmamış Eski Hareketler; "Banka Hesabı Tanımlanmadı" | "2 banka hesabı": bu sayı `overview` yanıtında yok |
| Kritik Stok | "Eksi stok: N ürün", "N tükendi" | yok |
| Toplam Alacak | "Şüpheli Alacak ₺…" | yok |
| Toplam Borç | "₺26.500 çek vadesi geçmiş ya da 7 gün içinde" | "Perşembe 26.500 çek": bu yanıtta gün yok; birden çok çekte yanlış olur |
| Hepsi | kuruş hanesi (",00") ve üstüne gelince açıklama (`title`) | kuruş yok |
| Başlık | "canlı · 10:24" ya da "bağlantı bekleniyor" | yalnız tarih ve saat |

Öneri: alt yazılar bugünkü `tiles()` çıktısından aynen gelsin, yalnız görünüş değişsin. "2 banka hesabı" ve "Perşembe" konmasın.

## 3. Üç yeni kutu

### 3.1 Çizimdeki sayılar doğrulandı
Çizimin ofisi (`kur.mjs` verisi, 28.12.2026) açılıp istekler okundu (`rol.out`).

| Çizim | Programın verdiği | İstek ve alan | Modülde göründüğü yer |
| --- | --- | --- | --- |
| Fatura ₺292.800 | 292.800 | `invoices?tab=sale&pay=open&limit=1` → `totals.open` | "Açık Bakiye", `hof-invoices.js:387`; hesap `invoices.mjs:1823-1835` |
| 129.000 vadesi geçmiş | 129.000 | aynı yanıt → `totals.overdue` | "Vadesi Geçmiş", aynı satır |
| Rozet 7 | 7 | rozet isteği `invoices?tab=sale&pay=overdue&limit=1` → `total` | menü rozeti, `hof-workspace.js:1168, 1174` |
| Çek / Senet 5 Adet | 5 | rozet isteği `cheques?status=open&limit=1` → `total` | liste altı "N evrak", `hof-cheques.js:181` |
| Eldeki 3 | 3 | aynı yanıt → `summary.in.open.count` | "Portföyde (alınan)", `hof-cheques.js:172` |
| Verilen 2 | 2 | aynı yanıt → `summary.out.open.count` | "Ödenecek (verilen)", aynı satır |
| İlk vade Çarşamba | 30.12.2026 | aynı yanıt → `cheques[0].dueDate` (varsayılan sıra vade) | listenin ilk satırı |
| Taksitler ₺24.000 | 24.000 = GECİKEN | rozet isteği `plans?status=overdue&count=1` → `totals.overdue` | "Geciken", `hof-plans.js:438`; hesap `plans.mjs:722` |
| 4 taksit gecikmiş | 4 | aynı yanıt → `totals.overdueCount` | aynı kutu |
| Rozet 3 | 3 KART | aynı yanıt → `total` | menü rozeti, `hof-workspace.js:1182` |
| Bugün 1 taksit | 1 | açılışta zaten gelen `/dues`: `source=plan`, `state=today` | Tahsilat Takvimi; Taksitler penceresinde böyle bir toplam yok |

₺24.000 aynı veride pencerenin "Bu Ay Beklenen" kutusunda da çıkıyor (rastlantı). Test verisi bu ikisini ayırmalı (ders 59); aşağıdaki 11.01.2027 verisi ayırıyor.

### 3.2 Hazır alan neden kullanılmaz

| Veri | `overview` openSale / overdueSale | Fatura penceresi Açık Bakiye / Vadesi Geçmiş |
| --- | --- | --- |
| Çizimin ofisi | 292.800 / 129.000 | 292.800 / 129.000 |
| + 9.000'lik taksitli fatura | 292.800 / 129.000 | **301.800** / 129.000 |
| 11.01.2027, ilk taksiti geçmiş (araya 7.000'lik çek girdi) | 285.800 / 122.000 | **294.800 / 131.000** |
| 100 binlik veri | 58.065.988,46 / 58.037.302,58 | **67.598.373,42 / 67.463.480,88** |

- Neden: `openItems` taksitli faturayı almaz (`invoices.mjs:6761`, `plan_id = ''`), pencerenin listesi alır.
- Alanın sayısı yanlış değil: Rapor Merkezi'ndeki "Açık Faturalar ve Yaşlandırma" da taksitliyi dışarıda bırakır. Ama kutu Fatura penceresini açtığı için planın §5 madde 10 (c) şartı pencerenin sayısını ister.
- Yan sonuç: taksitli faturanın kalanı hem Fatura'da hem Taksitler'de görünür. İki kutu toplanmaz, bu bugün de böyle.
- DEVİRLİ dosya: `overview` devreden faturaları ekliyor (`overview.mjs:211`); liste toplamında böyle bir ekleme görmedim (`invoices.mjs:1823-1841`). Kutu pencereyle aynı kalır. Devirli dosyada DENENMEDİ.

### 3.3 Önerilen yazılar

| Kutu | Büyük sayı | Alt satırlar | Rozet |
| --- | --- | --- | --- |
| Fatura | ₺292.800 | "Açık satış faturası" · "129.000 vadesi geçmiş" (çizimdeki gibi) | 7 |
| Çek / Senet | 5 Adet | "Eldeki 3 · Verilen 2"; bankaya verilmiş evrak varsa "· Bankada 1". Vadesi geçmiş varsa "N evrakın vadesi geçti", yoksa "İlk vade Çarşamba" | menüdeki rozetle aynı (çizimde yok) |
| Taksitler | ₺24.000 | "Geciken · 3 kartta 4 taksit" · "Bugün 1 taksit"; varsa "+ taksitlendirilmemiş kalan" (`totals.overdueRest`) | 3 |

- "Bankada" gerekli: bir çek bankaya verilince Eldeki 3 + Verilen 2 = 5 kalırken toplam 6 oldu (`rol.out`).
- "İlk vade" en eski AÇIK evraktır; gecikmiş çek varsa geçmiş bir gün yazar. Bu yüzden iki hâlli yazı önerildi. Vadesi geçmiş sayısı: `summary.in.overdue.count + summary.out.overdue.count` (pencerenin "Vadesi Geçmiş" kutusu).

### 3.4 Tıklanınca aynı sayı çıkmıyor (süzgeç hatırlanıyor)
Fatura penceresi kapatılınca süzgeç silinmez (`hof-invoices.js:164-168`). Denendi: "Bu Ay" seçilip kapatıldı; menüden yeniden açılınca Açık Bakiye ₺294.800 yerine ₺0 yazdı (`kutu.mjs`).
- Kutu tıklaması pencereyi temiz süzgeçle açmalı: Satış Faturaları, Tüm Zamanlar, ödeme durumu ve arama boş. `HOF.invoices.open` bugün bunu alamıyor; yalnız görünüm koduna küçük ek gerekir.
- Taksitler'de aynı risk koddan görünüyor (`hof-plans.js:69`; kutular süzülen listeden), denenmedi. Çek / Senet özet kutuları süzgeçten etkilenmez (`cheques.mjs:280`).

## 4. Maliyet: 100.000 satırlık veri, ölçüm

Hazır `/root/destek-ortam/temiz-100k`'nın kopyasında (84.322 + 8.385 para satırı; betik yeniden koşulmadı), `flock -x olcum.lock` ile. Koşulardaki yük 0,8–2,7 / 4 çekirdek. "tek" koşusu 2,74 → 2,25, ilk üç toplu koşudan ikisi 2,1–2,2 yükteydi: ders 52 sınırının (2) üstünde, bu süreler yaklaşık okunmalı. Kutulardan sonra atılan deneme 0,8–2,0 yükte koştu.

| İstek | İlk | Sonraki (ortanca) | Bir kayıttan sonra |
| --- | --- | --- | --- |
| `/overview` | 4.043 ms | 147 ms | 3.492 ms |
| `/dues` (36.084 kalem, 19,4 MB) | 1.814 ms | 177 ms | 2.876 ms |
| `plans` rozeti | 625 ms | 642 ms | 1.666 ms |
| `cheques` rozeti | 254 ms | 241 ms | 344 ms |
| `invoices` rozeti | 315 ms | 284 ms | 1.363 ms |
| **YENİ: `invoices … pay=open`** | **280 ms** | **300 ms** | **1.429 ms** (tek başına) |

İstekler sırayla atıldı; "İlk" sütununda sonrakiler öncekinin ısıttığı önbellekten yararlanır.

| Açılıştaki isteklerin hepsi birlikte | Bugün | + yeni istek |
| --- | --- | --- |
| Yeni açılmış sunucu (3'er koşu) | 6,9 / 7,5 / 7,6 sn | 7,3 / 7,3 / 7,5 sn |
| Isınmış sunucu (ikinci tur) | 1,55–1,56 sn | 1,80–1,87 sn |
| Her kayıttan sonra (5'er) | 7,0–10,0 sn | 7,2–8,1 sn (fark gürültünün içinde) |

| Tarayıcıda, yeni sunucu, giriş sonrası (bugün 6, öbürleri 3'er koşu) | Beş kutu | Rozetler | Yeni sayı |
| --- | --- | --- | --- |
| Bugün | 4,4–5,8 sn | 7,5–9,5 sn | — |
| Ek istek rozetlerle AYNI ANDA | 4,7 / **8,1 / 9,1** sn | 8,0–8,9 sn | 7,7–8,6 sn |
| Ek istek kutular ve rozetlerden SONRA | 4,7–5,3 sn | 8,3–8,8 sn | 9,3–9,8 sn |

Aynı anda atılan deneme programın arka plan kuyruğunu atlıyordu; sonuç "önce kutular" kuralının gerekçesidir.

**Yükleme önerisi**
1. Sekiz kutu hemen çizilir; üç yenisi sayı gelene kadar "…" gösterir, 0 göstermez. Yanıt gelmezse "—" ve sonraki yenilemede yeniden dener.
2. Rozet yanıtları (`loadBadges`, `hof-workspace.js:1156`) kutularla paylaşılır, aynı istek iki kez atılmaz. `/dues` için `HOF.on("dues")` kullanılır.
3. Tek yeni istek, `HOF.emit("overview")` ve rozetlerden sonra `{ background: true }` ile; yalnız `overview.card` yetkisinde ve kutular açıkken. Küçültülmüşse büyütülünce.
4. Yenileme `live:overview.changed` ile, en sık 3 sn'de bir (rozetlerdeki düzen).
5. Sunucuya yeni uç yazılmaz. Yazılsaydı `invoices().list(...)`, `cheques().list(...)`, `plans().list(...)` çağırırdı: aynı hesap, aynı süre, kazanç yok.

## 5. "Bugün" ve "Görevler" sekmeleri

| Kaynak | Nereden | İçerik | Kart nasıl açılır |
| --- | --- | --- | --- |
| Tahsilat Takvimi | `GET /dues` (`dues.mjs:143`), `HOF.dues.data()`, `HOF.on("dues")` | taksit, çek / senet, fatura, planlı banka, cari vadesi; gecikmiş + bugün + 7 gün | `HOF.dues.actions(item)` → `pay` / `go` (`hof-promises.js:150-212`): Taksit Kartı, Çek / Senet Kartı, Fatura Kartı, Planlı İşlemler, Cari |
| Küçük kart (tutar, durum, düğmeler) | `openCard`, `hof-promises.js:235` | pile tıklanınca | DIŞARI AÇIK DEĞİL (`:358`); sekme kullanacaksa `HOF.dues`'a eklenmeli |
| Son tarihler | aynı yanıt, `deadlines` | tablodaki tarihler (Teslim Tarihi…); tutarsız | `HOF.revealRecord(caseKey, { tab })`; başka sayfadaysa `HOF.sessions.select` (`hof-alerts.js:644-645`) |
| Zil | `alerts()`, `hof-alerts.js:184` | takvim + son tarihler + tarihli / acil görevler + güncelleme, eksi kişinin kaldırdıkları | `openPanel`, `:579` |
| Görevler | `GET /tasks?status=open&mine=1` (`workspace.mjs:666`); rozet ve zil zaten istiyor | kişinin açık görevleri | `HOF.workspace.openTasks(görünüm, { focus: id })` |

- Çizimdeki 14 + 3 + 3 programla aynı. Zil 24 = 20 takvim + 4 son tarih; Bugün sekmesi son tarihleri de göstermezse zilden az satır olur.
- Çizim "3 bugün", program "3 bugün/bu ay" yazıyor (`hof-promises.js:311`). "Bu ay" durumunu yalnız `legacyTableDues` (testlere özel) açıkken gelen tablo kalemleri üretir; "bugün" yazmak doğru.
- "14 gecikmiş" ödenecekleri ve karşılığı girilmemiş avansı da sayar. "14 tahsilat gecikti" diye YAZILMAZ.
- Büyük veride 36.084 kalem var. Sekme listesi sınırlı çizilmeli (şerit 40 ile sınırlı, `PILL_LIMIT`); gerisi "Daha Fazla Göster".
- Görevler sekmesindeki sayı "Bana Atananlar"dır. Başkasına verilen görev burada çıkmaz (yönetici 0, personel 1 görüldü).

## 6. Yetki

Yerleşik dört rol: Yönetici (`admin`), Uzman (`avukat`; ekranda bu ofiste "Uzman" yazıyor), Muhasebe, Personel. Ayrıca yöneticinin tanımladığı özel roller ve kişiye eklenen / kaldırılan yetkiler. Menü CSS ile gizlenir (`hof-ui.css`, "Yetkiye göre görünürlük"), sunucu her istekte ayrıca denetler. Her rolle giriş yapıldı, yanıt kodları okundu (`rol.out`).

| | Yönetici | Uzman | Muhasebe | Personel |
| --- | --- | --- | --- | --- |
| Anlık Durum (`/overview`) | 200 | 403 | 403 | 403 |
| Takvimdeki kaynaklar | hepsi | hepsi | hepsi | taksit + cari vadesi |
| Takvim yazısı (aynı ofis) | 15 / 3 / 3 | 15 / 3 / 3 | 15 / 3 / 3 | 6 / 1 / 1 |
| Kasa, Fatura, Çek / Senet, Banka | var | var | var | yok (403) |
| Cari, Stok, Taksitler | var | var | var | var |
| Raporlar | var | var (mizan 403) | var | yok |
| Personel Raporu | var | var | yok | yok |
| Görevler, Mesajlar, Kılavuz | var | var | var | var |
| Ayarlar, Yönetim, Başlarken, adlardaki kalemler | var | yok | yok | yok |
| Kartta "Görev" düğmesi | var | var | yok | yok |
| Ödenen Toplamı, Teslim Tarihi özeti | var | var | var | var |
| Ekran görüntüsü (`rapor/ekran/`) | bugun-admin.png | bugun-ikinci.png | bugun-muhasebe.png | bugun-personel.png |

Ek denemeler: `bugun-personelfinans.png` (Personel + Finans Raporları, Fatura, Çek görme: menüye üç kalem gelir, Anlık Durum yine yok) ve `bugun-dar.png` (Cari, Taksit, Stok kaldırılmış: menüde Görevler, Mesajlar, Kılavuz kalır).

**Yönetici olmayanın bugünkü ekranı:** Anlık Durum kartı hiç yok, boşluk da kalmıyor; ilk sırada iki tablo özeti, sonra Tahsilat Takvimi, sayfalar, sekmeler, tablo. "Rapor Al" da yok (Anlık Durum'un içinde); Raporlar'a menüden gidiyor.

**Yeni yetki vermeden kutu yerine ne gösterilebilir?** (S-256-F2c için bilgi; karar kullanıcıda)

| Rol | Bugün zaten görebildikleri |
| --- | --- |
| Personel | Görevlerim, Mesajlar, Taksitler (geciken), Kritik Stok, Tahsilat Takvimi |
| Uzman, Muhasebe | bunlara ek Fatura, Çek / Senet, Banka, Kasa: sayılar kendi pencerelerinde açık |

- A şıkkı (kutu yok, tablo yukarı gelir) bugünkü davranışın aynısıdır ve yetki riski en düşüktür.
- B şıkkında her kutu kendi modülünün yetkisine bağlanmalı; yoksa `bugun-dar` gibi bir kullanıcıya göremediği modülün kutusu çıkar.
- İş listesindeki "para görünmez" cümlesi yalnız kutular için doğru: Personel bugün takvimde taksit tutarını, tabloda Ödenen Toplamı'nı, Cari'de bütün bakiyeleri görüyor.
- Üst satırdaki "Rapor Al" yeni yerinde de bugünkü kuralla (yalnız Anlık Durum'u gören) çıkmalı; herkese açılırsa davranış değişir.
- "+ Yeni" yeni bir düğmedir. Menüsündeki her iş kendi yetkisiyle süzülmeli; ne içereceği plana yazılmalı.

## 7. Yapımda tutulacak testler
1. Kutu = pencere: taksitli ve gecikmiş fatura, bankaya verilmiş çek, taksitlendirilmemiş kalan içeren veriyle.
2. Pencerede süzgeç bırakılıp kapatıldıktan sonra kutuya tıklama.
3. Altı kullanıcı (dört rol + ek yetkili + dar yetkili): yeni kutu, sekme ve istek sayımı; yetkisiz kullanıcının ağında 403 yok.
4. Beş kutunun koşullu satırları (§2) tek tek ortaya çıkarılıp okunur.

## 8. SONRAKİ SÜRÜME
- Taksit görme yetkisi kaldırılmış kullanıcı takvimde taksitlerin adını ve tutarını görüyor (`dues.mjs:169` taksit için süzgeç koymuyor; `bugun-dar` ile üretildi, 6 kalem). 2.5.5'te var olan durum. Bugün sekmesi aynı listeyi daha görünür yapacağı için kullanıcıya söylenmeli.
- Taksitli faturanın ilk taksiti geçince Fatura penceresi faturanın tamamını (9.000) vadesi geçmiş sayıyor; Taksitler'de geciken toplamı daha küçük artıyor. Hesap değişmez kuralı gereği dokunulmaz.
- 100 binlik veride ilk giriş sonrası sayfa yenilemesinde kutular 11–13 sn'de geldi; nedeni araştırılmadı.

## 9. Denenmeyenler
- Devirli dosya, arşiv görünümü, iki şirket, Excel'siz ofis, özel rol (yalnız koddan), icra takibi açık ofis.
- "+ taksitlendirilmemiş kalan" ve "Şüpheli Alacak" satırları çalışan veride üretilmedi (yalnız koddan).
- İlk ölçümün "tek" adımı 100 sn sınırına takıldı (çıkış 124), sayılmadı; 300 sn sınırla yeniden koşuldu (çıkış 0). `rol.mjs` ilk iki koşuda veri hazırlığında durdu (çıkış 1), üçüncüsü tamam (çıkış 0). "Mevcut Borç kartı" adımı 400 ile reddedildi, o sınıf denenmedi.
- Windows, gerçek ağ ve telefon ölçülmedi.
