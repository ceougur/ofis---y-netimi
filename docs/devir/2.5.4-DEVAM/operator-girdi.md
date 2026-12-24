# İş emri — paket `operator` (OM-1, OM-2, OM-3 + EH-4) · Operatör Merkezi

Depo: `ceougur/destekofis` (site deposu; taban `a5ca5b4`). Bütün satır numaraları bu commit'ten. Yayın, canlı veritabanı ve birleştirme bu işin parçası DEĞİL.
Kısaltma: `admin` = web/assets/admin.js, `sql` = supabase/lisans.sql.

## 1. KARARLAR
**Kullanıcı (22.12.2026, AYNEN)**
- OM-1: "2.5.4 e eklemeni istediğim bir kaç iş var admin sayfasında bunlarıda ekleyelim; 1- lisans durduruldu uyarısı uzayıp gidiyor, ekranı sürekli işgal ediyor buna bir çözüm getir."
- OM-2: "2-denemesi bitmiş ve adı yazılmamış ofislerde mesela 2 ay sonra ekrandan gitsin istiyorum. bu hali kullanışsız ve bilgi olmayınca müşteri de aranamıyor lisans satmak için" · "2. madde düzeltmesi hem tümü hem de denemesi biten sekmesi için geçerli (ekran resminde var sekmeler)"
- OM-3: "3- yine admin ekranında hareketler sekmesinde de 2 aydan eski hareketler tutulmasın"

**Baş mimar kararları**
- K1 Yalnız GÖSTERİM değişir; hiçbir kayıt silinmez, veritabanı işlevi ve operatör ucu değişmez (kurulum satırı silinirse aynı bilgisayar yeniden ücretsiz deneme alır).
- K2 Tek satıra inen türler KAPALI LİSTE: `license.stop_sent`, `check.unknown`, `license.rejected`, `license.not_found`, `trial.repeated`; yalnız bilgisayarı (`machine`) dolu kayıtlar. Anahtar: tür + bilgisayar + lisans (`licenseId`) + neden (`detail.reason`). Öbür türler HİÇ birleşmez.
- K3 Ardışık iki kayıt arası 7 günü aşarsa (İstanbul takvim günü farkı 8 ve üstü) yeni satır açılır.
- K4 Satır İLK görüldüğü günün sırasında durur (yeni kayıt gelince en üste çıkmaz); süzme SON güne bakar.
- K5 "2 ay doldu" tek kural: bugünün İstanbul günü ≥ (kaydın İstanbul günü + 2 takvim ayı; o ayda gün yoksa ayın son günü). 31 Aralık → 28 Şubat'ta kalkar, 27 Şubat'ta durur. OM-2 ve OM-3 aynı işlevi kullanır.
- K6 OM-2: durum 'Denemesi bitti' + ofis adı, yetkili, telefon, e-posta DÖRDÜ DE boş + deneme bitişinden 2 ay dolmuş → gizli. Operatörün not yazdığı ofis gizlenmez; programın KVKK silmesinde kendisinin yazdığı not operatör notu SAYILMAZ.
- K7 Gizleme yalnız arama BOŞKEN. Kurulum koduyla arama her sekmede bulur; ofis kartı her yoldan açılır.
- K8 'Aranması gerekenler'de telefonu VE e-postası boş DENEMELER satır olmaz, altta tek satırda sayılır. Lisansı biten / bitecek müşteri telefonsuz da olsa satır olarak durur.
- K9 Özet kutuları Kullananlar listesiyle aynı kaynaktan sayılır.
- K10 Özet, Hareketler ve Geçmiş aynı uçtan son 1.000 kaydı okur ve AYNI gruplama işlevini kullanır. 'Geçmiş'te 2 ay sınırı yoktur: kime ne zaman lisans verildiğinin tek kaydı oradadır.
- K11 Aç / kapa tarayıcının kendi açılır satırıyladır (`<details><summary>`).
- K12 EH-4 (eski hata, ana oturum canlı sayfanın koduyla ölçtü: %10 kullanımda çubuk %100 dolu): Altyapı kartlarındaki kullanım çubuğu yüzdesi kadar dolar. Güvenlik başlığı DEĞİŞMEZ.

## 2. BUGÜN NASIL
- `web/admin.html:64` yalnız `assets/admin.js`'i klasik betik olarak yükler. Güvenlik başlığı (`web/vercel.json`, `/admin`): `script-src 'self'; style-src 'self'` → satır içi betik ve `style="…"` ÇALIŞMAZ.
- `admin:4` bütün dosya dışa bir şey vermeyen kapalı blok. `admin:72` `ymdOf` İstanbul gününü sabit +3 saatle verir. `admin:74` `addMonths` ay sonunda taşar ve tarayıcının saat dilimini kullanır (31 Aralık + 2 ay → 3 Mart); 2 ay kuralında KULLANILMAZ. `admin:62` `normalizeCode` tam kurulum kodunu (32 onaltılık; boşluk / tire serbest) küçük harfe çevirir, değilse `null`.
- Hareket kaydı alanları (`sql:799-812`): `{ id, at, type, actor, machine, licenseId, ip, detail, officeName }`; `at` UTC ISO metni; yeni → eski sırada; `limit` varsayılan 300, EN ÇOK 1000; tarih parametresi yok.
- Özet (`admin:647-681`) yalnız `overview` ucunu okur: sayılar `overview.counts`, hareketler `overview.recent` (sunucuda SON 12 ham kayıt; beş tür dışarıda, `sql:782`). Taşınan lisansın eski bilgisayarı için her gün bir kayıt yazılır (`sql:626-627`) → 12 satırın çoğu aynı olay.
- Hareketler (`admin:1371-1391`) `limit: 500` ister ve ham basar. Geçmiş (`loadHistory`, `admin:734-744`; ofis kartı `admin:789`, lisans kartı `admin:1007`) `limit: 40` ister → 40 uyarının altındaki 'Lisans oluşturuldu' görünmez.
- Satırı `eventRow` (`admin:637-646`) basar; cümle `eventText`, ek bilgi `eventDetail` (`admin:166`).
- Kullananlar (`admin:697-732`): sekme sayıları `chipsHtml(INSTALL_FILTERS, …, items)`; arama seçili sekmenin İÇİNDE. Liste `loadInstallations` ile önbellekli (`admin:344`); `openInstallation` (`admin:746`) tam listede arar.
- Kurulum kaydı: `{ machine, officeName, contact, phone, email, note, version, lastSeen, trial: { expiresAt, … } | null, license | null, state }`; `state`: `trial`, `trial_expired`, `licensed`, `license_expired`, `blocked`, `none`.
- `overview.attention` öğesi: `{ kind, machine, officeName, contact, phone, email, date }`; `kind`: `trial_ending`, `trial_expired`, `license_ending`, `license_expired` (`sql:763-774`).
- KVKK silmesi nota şunu yazar (`sql:1043`): `Kişisel bilgiler silindi (KVKK) · GG.AA.YYYY`.
- Pencerede Sekme tuşu `modal.trapFocus` ile döner (`admin:416-434`); seçicisinde (`admin:418`) `summary` YOK → pencere içindeki açılır satıra klavyeyle ulaşılamaz.

## 3. YAPILACAK
**3.1 Yeni dosya `web/assets/admin-kurallar.js`** — klasik betik (`import` / `export` yok, belge / ağ erişimi yok). Tek çıktısı `globalThis.OperatorKurallari` (dondurulmuş nesne); Node'da `await import(dosya)` ile de aynı nesne kurulur. Girdileri DEĞİŞTİRMEZ. `now` her yerde `Date`. Adlar kesindir:

| Ad | Girdi → çıktı |
|---|---|
| `EVENT_LIMIT` | `1000` |
| `ymdIstanbul(value)` | ISO metni / `Date` → `"YYYY-MM-DD"` (İstanbul günü) |
| `addMonthsYmd(ymd, months)` | `"2026-12-31", 2` → `"2027-02-28"`; `"2027-12-31", 2` → `"2028-02-29"` |
| `twoMonthsPassed(value, now)` | K5; değer boşsa `false` |
| `isHiddenTrial(item, now)` | K6. KVKK notu: `/^Kişisel bilgiler silindi \(KVKK\) · \d{2}\.\d{2}\.\d{4}$/` (sonuna ek yazılmışsa operatör notudur). Alanlar kırpılarak bakılır |
| `splitInstallations(items, now)` | `{ visible, hidden }`; sıra korunur |
| `overviewCounts(items, now)` | gizlenenler HARİÇ: `{ installations, seenLast7Days, trial, trialEndingSoon, trialExpired, licensed, licenseExpired, blocked }`; tanımlar `sql:752-760` ile aynı (`seenLast7Days`: `lastSeen` > şimdi − 7 gün; `trialEndingSoon`: `trial` ve bitişi ≤ şimdi + 7 gün) |
| `splitAttention(items)` | `{ rows, missing }`; `missing` = K8'e göre satırdan düşen DENEME sayısı |
| `groupEvents(items, { now, window })` | satır dizisi (3.2) |
| `overviewEvents(items, now)` | `operator.login`, `operator.logout`, `check.unknown`, `trial.repeated`, `license.reactivated` dışında kalanların `groupEvents(…, { now, window: true })` sonucunun ilk 12 satırı |
| `limitReached(items, now)` | `items.length >= 1000` ve en eski kayıtta `twoMonthsPassed` `false` ise `true` |

**3.2 Satır biçimi** `{ type, events, count, first, last, older }`: `events` kayıtların kendisi, en yeni önce; `count = events.length`; `first` / `last` en eski / en yeni kaydın `at` değeri; tek kayıt da aynı biçimdedir.
Sıra: (a) bütün kayıtlar K2 + K3 ile gruplanır; (b) `window: true` ise `twoMonthsPassed` olan kayıtlar satırlardan çıkarılır, kaydı kalmayan satır düşer, kaydı eksilen satırda `older: true`; `window: false` ise hiçbir kayıt çıkmaz, `older` hep `false`; (c) satırlar `first`'e göre yeni → eski sıralanır (eşitlikte girdi sırası).
Örnek: 1–20 Aralık arası her gün bir `license.stop_sent`, bugün 10 Şubat → `window: true`: `count 10`, `first` 11 Aralık, `last` 20 Aralık, `older true`; `window: false`: `count 20`, `first` 1 Aralık, `older false`.

**3.3 `web/admin.html`**: `admin.js`'ten ÖNCE `<script src="assets/admin-kurallar.js"></script>`.

**3.4 `eventRow` artık SATIR alır** (3.2). `count === 1` ve `older === false` → bugünkü işaretleme ve yazı aynen. Değilse sınıfa `ev-group` eklenir:
```html
<div class="ev alert ev-group"><time datetime="[first]">[first tarih saat]</time><div><b>[cümle]</b>
  <div class="sub">[ofis] · 60 kez · ilk 13.12.2026 · son 10.02.2027</div>
  <details class="ev-days"><summary>Günleri Göster</summary><div class="ev-day"><time datetime="…">10.02.2027 09:00</time> [ek bilgi]</div>…</details></div></div>
```
- Yazı: `N kez · ilk GG.AA.YYYY · son GG.AA.YYYY`; `older` ise `N kez · 2 aydan uzun süredir · son GG.AA.YYYY`. N `fmtInt` ile. "Gün" sayısı denmez: aynı günde birden çok kayıt olabilir.
- Cümle ve ofis `events[0]`'dan. `eventDetail` özet satırına yalnız bütün kayıtlarda aynıysa yazılır; `.ev-day` satırında o kaydınki yazılır.
- `.ev-day` sayısı = N, en yeni üstte; içinde düğme / bağlantı YOK (pencerede Sekme sırasını bozar). `alert` sınıfı bugünkü `ALERTS` kuralıyla.

**3.5 Hareketler** (`renderEvents`): `limit: EVENT_LIMIT` → `groupEvents(items, { now: new Date(), window: true })`. Süzgeçler satırın `events[0]` kaydına bakar; sekme sayısı = SATIR sayısı.
- Sayfa açıklaması: `Son 2 ayın denemeleri, lisans işlemleri, uyarıları ve operatör girişleri. En yeni en üstte; tekrar eden uyarı ilk görüldüğü günün sırasında durur.`
- `limitReached` ise listenin altında `<p class="faint" id="eventNote">`: `Son 1.000 kayıt gösteriliyor; daha eski hareketler bu listede yok.` Değilse bu paragraf hiç basılmaz.

**3.6 Geçmiş** (`loadHistory`; ofis ve lisans kartı): `limit: EVENT_LIMIT` → `groupEvents(items, { now: new Date(), window: false })`. 1.000 kayıt geldiyse sonuna `<p class="faint">Son 1.000 kayıt gösteriliyor.</p>`. `modal.trapFocus` seçicisine `summary` eklenir.

**3.7 Kullananlar** (`renderInstallations`): `state.installations` TAM liste kalır; ayırma yalnız çizimde.
- `{ visible, hidden } = splitInstallations(items, new Date())`. Sekme sayıları HER ZAMAN `visible` üzerinden (arama yazılıyken de, açılır satır açıkken de değişmez).
- Arama boş: seçili sekmenin süzgeci `visible`'a uygulanır. 'Tümü' ve 'Denemesi biten' sekmelerinde `hidden` boş değilse, listenin (ya da boş liste cümlesinin) ALTINDA, `#installList` içinde ve ana `.rows` kutusunun DIŞINDA:
  `<details class="old-trials"><summary>Gizlenen 3 eski deneme · Göster</summary><div class="rows cols-inst">[installationRow…]</div></details>` (3 = `hidden.length`). Öbür sekmelerde yok.
- Arama dolu: bugünkü gibi seçili sekmenin içinde, ama TAM listede (`items`) aranır; `details` basılmaz. Yazılan metin `normalizeCode` ile tam kurulum koduysa sekme süzgeci UYGULANMAZ: o kurulum her sekmede çıkar.
- Boş liste cümlesi: arama doluyken bugünkü `Aramaya uyan kayıt yok.`; arama boşken `Bu sekmede kayıt yok.`; hiç kurulum yoksa bugünkü cümle.

**3.8 Özet** (`renderOverview`): `overview`, `loadInstallations(true)` (önbellek değil, taze) ve `events` (`limit: EVENT_LIMIT`) birlikte istenir.
- Kutular `overviewCounts` ile; etiketler, notlar ve bağlandıkları sekmeler aynı kalır. 'Kullanılmamış lisans' `overview.unusedLicenses`'tan.
- Aranması gerekenler: satırlar `splitAttention(overview.attention).rows`. `missing > 0` ise altında `<p class="count-note attention-missing">Telefonu ve e-postası yazılmamış 2 deneme daha var.</p>`. Satır yok, `missing > 0` ise boş kutu cümlesi `Telefonu ya da e-postası yazılı, aranması gereken kimse yok.` + sayı satırı.
- Son hareketler: `overviewEvents(items, new Date())`. Hiç kayıt yoksa bugünkü cümle; kayıt var ama satır yoksa `Son 2 ayda hareket yok.`

**3.9 `web/assets/admin.css`**: `.ev-days > summary` ve `.old-trials > summary` — sayfanın yazı ailesi, 13.5px, `var(--primary)`, kalınlık 600, işaretçi el, dokunma yüksekliği en az 32px (`padding: 8px 0`); `.ev-day` `.sub` ile aynı punto ve renk. Dar ekranda sayfa yana taşmaz.

**3.10 `README.md:13`** `assets/` satırına `admin-kurallar.js` eklenir.

**3.11 Altyapı çubuğu (K12)** `meterHtml` (`admin:253-261`; ekrana `admin:339` koyar): `<i style="width:…%">` satır içi stil olduğu için başlık onu düşürüyor ve çubuk hep dolu çiziliyor. Yüzde veri özniteliğiyle yazılır (`<i data-pct="10">`; değer aralığı bugünkü 0,4–100), kart ekrana konduktan sonra genişlik betikten verilir (`el.style.width`; başlık bunu engellemez). `meterHtml`'i kullanan her yerde. `web/` içinde başka satır içi `style="…"` aranır; varsa rapora yazılır, düzeltilmez.

## 4. DOKUNULMAZ
- `supabase/`, `web/api/`, `web/vercel.json`, öbür sayfalar. `admin:74` `addMonths` ve lisans / deneme uzatma hesapları (`admin:819, 1044, 1229`).
- Lisanslar ve e-Belge Kullanımı sayfaları, Altyapı kartlarının sayıları ve sözleri (yalnız çubuğun genişliği düzelir), `EVENTS` cümleleri, `ALERTS`, süzgeçlerin adı ve kapsamı. 'Engelli' kutusu yalnız `blocked` sayar (sekmesi daha geniştir): böyle kalır.
- 9.0.0 sürümlü kayıtlar için özel kural YAZILMAZ.

## 5. KABUL HÜCRELERİ (bugün = 10.02.2027 kabul edilir; sahte saat)
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| 1 | aynı bilgisayardan 10 günlük 'durduruldu' + araya giren 2 başka olay | 3 satır; 10 kez, ilk / son doğru; satır ilk günde | son güne göre sıralayan, ham basan |
| 2 | aynı lisans iki bilgisayar · aynı bilgisayar iki lisans · iki ret nedeni | her biri 2 satır | anahtarı eksik kuran |
| 3 | iki 'Lisans bitişi değiştirildi' | 2 satır, iki tarih | her türü birleştiren |
| 4 | iki kayıt arası 7 gün · 8 gün | 1 satır · 2 satır | arasız birleştiren, sınırı kaydıran |
| 5 | aynı gün 3 kayıt + 2 gün sonra 1 | 4 kez | gün sayan |
| 6 | 1–20 Aralık uyarısı | Hareketler: 10 kez · 2 aydan uzun süredir; Geçmiş: 20 kez · ilk 01.12.2026 | önce süzüp sonra gruplayan; Geçmiş'i de kesen |
| 7 | 60 'durduruldu' altında 'Lisans oluşturuldu' (20.11.2026) | lisans kartının Geçmiş'inde | 40 kayıt isteyen |
| 8 | 500+ hareketin altında 11.12.2026 00:30 kaydı | Hareketler'de var; 10.12 23:30 ve 09.12 yok | 500 isteyen, 60 gün sayan, UTC günü okuyan |
| 9 | bitiş 11.12 00:30 · 10.12 23:30 · 09.12 (dört alan boş) | görünür · gizli · gizli | aynı |
| 10 | bitiş 31 Aralık | 27 Şubat görünür, 28 Şubat gizli | `addMonths` (3 Mart) |
| 11 | bitiş eski ama ad / yetkili / telefon / e-posta / not dolu; lisanslı; engelli | görünür; KVKK notlu olan gizli | yalnız ada bakan, nota bakmayan |
| 12 | sekme sayısı · satır sayısı · Özet kutusu | üçü eşit | kutuyu sunucudan okuyan |
| 13 | gizli ofisin kurulum kodu beş sekmede aranır | her sekmede 1 satır; kartı açılır | listeyi baştan süzen |
| 14 | gizli ofise telefon yazılır | 'Tümü'ne döner | — |
| 15 | telefonsuz: bitecek deneme · bitecek lisans | sayı satırında · satır olarak | hepsini eleyen |
| 16 | Özet: son ham kayıtların çoğu aynı uyarı | yine 12 satır | `recent`'i gruplayan |
| 17 | 1.005 kayıt 1 güne sığıyor | 'Son 1.000 kayıt gösteriliyor; …' | sessiz kesen |
| 18 | Geçmiş penceresinde Sekme + Enter | günler açılır | düğme dinleyicisiyle yazan, `summary`'yi unutan |
| 19 | tarayıcı saati UTC / New York / Auckland / İstanbul | aynı sonuç | tarayıcı gününü okuyan |
| 20 | Altyapı kartı, güvenlik başlığı açıkken, kullanım %10 · %85 · %0 | çubuğun dolu kısmı kutunun %10'u · %85'i (sarı) · %0,4'ü | satır içi stille yazan; başlığı gevşeten |

## 6. TESTLER
- Yeni: `test/operator-kurallar.test.mjs` (düzen: `node --test`, örnek `test/lisans-usage.test.mjs`): 3.1'deki her işlev; 5. bölümün 1–6, 8–12, 15–17, 19. satırları.
- Beklentisi değişecek var olan test YOK. Koşulacak: `node --test test/*.test.mjs` (veritabanı testleri yerel PostgreSQL yoksa atlanır; atlanan adıyla yazılır).
- Ekran: üç sayfa ve iki kart gerçek tarayıcıda, taklit uçla açılıp ekran görüntüsüne bakılır; canlı adrese istek YOK. Uydurma ad, telefon 0500 ile.

## 7. KOMŞULAR
Arama: `eventRow`, `api("events"`, `.recent`, `loadInstallations`, `chipsHtml`, `addMonths`, `trapFocus`, `admin.js` (bütün depo).
- `eventRow` üç yerde: Özet `admin:674`, Geçmiş `admin:740`, Hareketler `admin:1381` — üçü de satır verir. `events` ucu iki yerde: `admin:738, 1372`.
- `loadInstallations`: Özet'teki 'Lisans ver' düğmesi (`admin:605`), `openInstallation`, lisans formu; hepsi TAM listeyi görmeye devam eder.
- `chipsHtml` Lisanslar'da da kullanılır; işlevi değiştirme, yalnız verilen listeyi değiştir. `trapFocus` bütün pencerelerde çalışır.

## 8. KILAVUZ
Yok: Operatör Merkezi kullanım kılavuzunda geçmez; görüntüsü değişen kılavuz ekranı yok.

## 9. BİLİNEN SINIRLAR
- Silinmiş lisansın kayıtları 2 ay sonra ekranda hiçbir yerde görünmez (kartı yok); veritabanında durur.
- Sunucu en çok 1.000 kayıt verir; daha yoğun dönemde liste kısalır ve bu yazılır, süren bir uyarının ilk tarihi de o sınıra kadardır.
- Gizlenen ofis kendiliğinden dönmez (program, deneme bittikten sonra bilgi göndermez); operatör bilgi / not yazınca, lisans verince ya da denemeyi uzatınca döner.
- 'Kişisel bilgileri sil' yapılan, denemesi 2 ay önce bitmiş ofis listeden o an kalkar.

## 10. DOSYA ALANI
- YENİ `web/assets/admin-kurallar.js` · YENİ `test/operator-kurallar.test.mjs`
- `web/assets/admin.js`: `eventRow`, `renderOverview`, `renderInstallations`, `loadHistory`, `renderEvents`, `modal.trapFocus` (yalnız seçici), `meterHtml` ve onu ekrana koyan işlev
- `web/assets/admin.css` (yeni üç kural kümesi) · `web/admin.html` (bir satır) · `README.md` (bir satır)
- Program deposunda değişen dosya yok; öbür paketlerle çakışma yok.
