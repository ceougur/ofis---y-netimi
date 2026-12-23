# 2.5.5 `kucuk-o` — İŞ EMRİ: Operatör Merkezi (site deposu `ceougur/destekofis`)

Ajan: `kucuk-o`. Taban: site deposunun 8400b21 hâli. Yayın bu paketin işi değildir: değişiklik tek site PR'ı ile, kullanıcı onayıyla gider. Dosya:satır 8400b21'e göredir; işlev adı esastır.

## 1 KARARLAR
- Kullanıcı (23.12.2026): plan listesindeki öneriler için "Hepsinde öneri". O1 ve O2 planın `kucuk` satırındadır.
- BAŞ MİMAR KARARI (O1): ay eklenince o ayda aynı gün yoksa bitiş, ayın SON günüdür (31.01 + 1 ay = 28.02; 29.02 + 1 yıl = 28.02). Aynı kural sayfada 'Son hareketler'in iki aylık penceresinde zaten kullanılıyor.
- Var olan lisansların bitiş tarihi DEĞİŞMEZ; yalnız bundan sonraki uzatma ve yeni lisans.

## 2 BUGÜN NASIL
- `web/assets/admin.js:74–78` `addMonths(base, months)`: `Date.setMonth` kullanır; taşan gün sonraki aya kayar (31.01.2027 + 1 ay → 03.03.2027) ve hesap bilgisayarın saat dilimiyle yapılır.
  İki kullanan: `:1149` (`changeExpiry` › `compute`, 'Süreyi değiştir') ve `:1333` (`licenseForm` › `compute`, yeni lisansın 1 yıl / 2 yıl seçeneği).
- `web/assets/admin-kurallar.js:23–27` `addMonthsYmd(ymd, months)`: doğru kural, İstanbul günüyle, birim testli; `globalThis.OperatorKurallari` içinde dışarı verilir (`:105`). `admin.js:8` bu nesneden aldığı adlar arasında YOK.
- `admin.js:695–711` `eventRow(...)`: ofis adını `<button class="who" data-act="open-installation|open-license">` olarak çizer. Düğmeleri yalnız `$("#content")`'in dinleyicisi işler (`:650`).
  `loadHistory` (`:845–856`) aynı satırları `#modal` içindeki 'Geçmiş' kutusuna (`[data-history]`; kurulum kartı `openInstallation`, lisans kartı `openLicense`) çizer → orada düğme hiçbir şey yapmaz.

## 3 YAPILACAK
1. `admin.js:8`: `OperatorKurallari`'dan `addMonthsYmd` de alınır.
2. `:1149` → `endOfDay(addMonthsYmd(ymdOf(base), months[term]))`; `:1333` → `endOfDay(addMonthsYmd(ymdOf(new Date()), term === "2y" ? 24 : 12))`. `base` seçimi ('mevcut bitiş ileri tarihliyse o, değilse bugün') AYNEN kalır.
3. Yerel `addMonths` (`:74–78`) silinir (başka kullananı yok: `grep -n addMonths web/assets/admin.js`).
4. `eventRow({ events, count, first, last, older }, { link = true } = {})`: `link` false ise iki düğme dalı atlanır, ad kaçışlanmış düz yazı olur (`who = esc(event.officeName)`); ad yoksa bugünkü kurulum kodu yazısı.
5. `loadHistory`: `rows.map(row => eventRow(row, { link: false })).join("")`. Öbür iki çağrı (`:776` Özet › Son hareketler, `:1487` Hareketler) `….map(row => eventRow(row))` olur: `map` ikinci değer olarak sıra
   numarasını verir, o sayı seçenek nesnesinin yerine geçmemeli.

## 4 DOKUNULMAZ
- `admin-kurallar.js`'in hiçbir kuralı; `EVENT_LIMIT`, gruplama; sunucu (`web/api`), veri tabanı (`supabase/`), site sayfaları; deneme uzatma (`extendTrial`, gün ekler: `addDays`) ve 'Tarih seç'.
- Oturum / giriş kodu (`login`, `me`, `otherLoginHtml`) ayrı güvenlik işinindir. Canlı hizmete istek yok; lisans adresi değişmez.

## 5 KABUL HÜCRELERİ (bugün 23.12.2026)
| No | Adım | Beklenen | Hangi yanlış kod ne verirdi |
|---|---|---|---|
| O1-1 | Bitişi 31.01.2027 lisans › Süreyi değiştir › +1 ay | Yeni bitiş: 28.02.2027 | `setMonth` 03.03.2027; 30 gün ekleyen 02.03.2027 |
| O1-2 | aynı lisans, +3 ay | 30.04.2027 | `setMonth` 01.05.2027 |
| O1-3 | 31.08.2027, +6 ay | 29.02.2028 (artık yıl) | sabit 28 → 28.02.2028; `setMonth` 02.03.2028 |
| O1-4 | 29.02.2028, +1 yıl | 28.02.2029 | `setMonth` 01.03.2029 |
| O1-5 | O1-1'i Kaydet → giden istek | `expiresAt` = 2027-02-28T20:59:59.000Z | günü UTC sonuna yazan 23:59:59Z |
| O1-6 | saat dilimi Tokyo olan bilgisayarda 29.02.2028, +1 ay | 29.03.2028 | yerel saatle hesaplayan (bugünkü) 31.03.2028 |
| O1-7 | 29.02.2028'de + Yeni lisans › 1 yıl | Bitiş: 28.02.2029 | yalnız uzatmayı düzelten 01.03.2029 |
| O1-8 | DEĞİŞMEZ 15.03.2027, +3 ay | 15.06.2027 | ayın sonuna yapıştıran 30.06.2027 |
| O1-9 | DEĞİŞMEZ 31.01.2027, +1 yıl | 31.01.2028 | her zaman 28'e indiren 28.01.2028 |
| O2-1 | Kullananlar › Ayrıntı › Geçmiş | ofis adı yazılı, `button.who` 0 | bugün 1; adı da silen: ad yok |
| O2-2 | Lisanslar › kart › Geçmiş | aynı | yalnız kurulum kartını düzelten 1 |
| O2-3 | DEĞİŞMEZ Hareketler: iki satırın adı düğme; basınca kurulum / lisans kartı açılır | 2 düğme, iki kart | düğmeyi her yerde kaldıran 0 |
| O2-4 | DEĞİŞMEZ Özet › Son hareketler | düğmeler durur | `map`'in sıra numarasını seçenek sayan kod: ilk satır düz yazı |

## 6 TESTLER
- `test/operator-kurallar.test.mjs`'e satır: 2027-01-31 + 1 → 2027-02-28; 2027-08-31 + 6 → 2028-02-29; 2028-02-29 + 12 → 2029-02-28. Kaynak denetimi: `admin.js`'te `setMonth(` geçmez, `addMonthsYmd(` iki kez çağrılır.
- Beklentisi değişen test YOK. Koşulacak: `node --test test/operator-kurallar.test.mjs test/operator-api.test.mjs`. Satır bölme `/\r?\n/`.

## 7 KOMŞULAR
`grep -rn "addMonths\|eventRow\|class=\"who\"\|setMonth" web test` → `admin.js` (yukarıdaki yerler), `admin-kurallar.js` (yalnız `addMonthsYmd`), `web/assets/admin.css` (`.who` düğme stili; düz yazıda kullanılmaz).

## 8 KILAVUZA GİRECEK CÜMLE
Yok (müşteri bu sayfayı görmez).

## 9 BİLİNEN SINIRLAR
Ayın son günü art arda uzatılınca gün geri dönmez: 31.01 → 28.02 → 28.03 (her uzatma o anki bitişten sayılır). Geçmişte 1–3 gün uzun verilmiş bitişler düzeltilmez.

## 10 DOSYA ALANI
`web/assets/admin.js` (`addMonths`, `changeExpiry`, `licenseForm`, `eventRow`, `loadHistory`, `renderOverview`, `renderEvents`) ve `test/operator-kurallar.test.mjs`. Güvenlik işi aynı `admin.js`'e dokunuyorsa O ondan SONRA başlar (ana oturum söyler).

## 11 HIZ
Ölçüm gerekmez (istek sayısı ve yanıtlar aynı).

## 12 SIRA
1) O1 + testi → commit. 2) O2 → commit. 3) dar testler, `node --check web/assets/admin.js`.
