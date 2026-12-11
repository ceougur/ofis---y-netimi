# ud4586e — rapor (2.5.2 UD #4586 düzeltme turu, devam 4)

Görev metni: docs/devir/2.5.2-DEVAM/ud4586e-istem.txt. Taban 4a40408b3. Yedek dalı claude/ajan-252-ud4586e. Tasarım notu: docs/devir/2.5.2-DEVAM/ud4586e-tasarim.md.

SÜREN KOŞU: İş 4 — değişen alanın mevcut sınamaları (158 dosya, UTC, üç parça ud4586e-is4-p1..p3, her biri ≤ 30 dk; 13:10 UTC başladı). İş 5 (mutasyon) sırada.

## ANA YANIT (İş 0 + 1 + 2 + 3) — commit a3558b273 (sınama), 8d3376d41 (kanıt)

### E1–E4 sayıları: önce (4a40408b3) → sonra (bu tur); UTC ve Europe/Istanbul AYNI

Sütunlar: kart taksitleri (veri tabanı, vade:tutar) · açık taksit · F'nin açığı · D · bakiye · gecikmiş. Bugün 15.03.2027 (E3: 15.01.2027).

| Hücre / adım | Önce (4a40408b3) | Sonra |
|---|---|---|
| E1 kilitli | 01.02:300 01.03:300 01.04:300 · 01.03:300 01.04:300 · 600 · 1.000 · 1.600 · 1.300 | aynı |
| E1 kaldır | 01.03:300 01.04:300 · 01.03:300 01.04:300 · 600 · 1.000 · 1.600 · 1.300 | aynı |
| E1 31.12'ye yeniden koy | 01.03:300 01.04:600 · 01.04:600 · 600 · 1.000 · 1.600 · **1.000** | 01.02:300 01.03:300 01.04:300 · 01.03:300 01.04:300 · 600 · 1.000 · 1.600 · **1.300** |
| E1 ikinci döngü (kaldır → 31.12), her adımdan sonra kapat → aç | (ilk 31.12'de durdu) | ilk döngüyle aynı |
| E1k kesim kaydı (kaldır / 31.12 / kaldır; kapat → aç) | kayıt yok (null) | 01.02:300 / yok / 01.02:300; açılışta aynı |
| E1b kaldır → iade iptal | 01.03:300 01.04:600 · 01.03:300 01.04:600 · 900 · 1.000 · 1.900 · **1.300** | 01.02:300 01.03:300 01.04:300 · üçü açık · 900 · 1.000 · 1.900 · **1.600** |
| E1b → 31.12 | (iptalde durdu) | iptal satırıyla aynı |
| E2 kilitli / kaldır | F 3×300 / F 01.03 01.04 · açık 01.03 01.04 · 600 | aynı |
| E2 31.12 | F 01.03:300 01.04:600 · açık 01.04:600 · **300** | F 3×300 · açık 01.03:300 01.04:300 · **600** |
| E2 30.11 → kapat → aç | (31.12'de durdu) | F 01.03:300 01.04:300 · aynı açık · 600; F2'nin kartı her adımda 01.03:300 01.04:300 |
| E3 kilitli / kaldır | 01.11:300 01.12:300 / 01.12:300 · açık 01.12:300 · F 300 · bakiye 300 · gecikmiş 300 | aynı |
| E3 31.12 | **01.12:600** · açık 01.12:300 · 300 · 300 · 300 | **01.11:300 01.12:300** · açık 01.12:300 · 300 · 300 · 300 |
| E4-B3 ayrıntı (sıradaki · satırların kendi kalanı · kendi kalan) | 01.02/300 · 300/300/300 · 900 | 01.03/300 · 0/300/300 · 600 |
| E4-B3 700 → 600 → 100 | 700 → 2xx | 700 → 409 plan-overpay (kalan 600) · 600 → 2xx (F 0 · D 1.000 · bakiye 1.000 · gecikmiş 1.000) · 100 → 409 plan-paid |
| E4-B3a avans 700 | F 0 · D 900 · 900 · 900; fazla 0, kendi kalan 200 | aynı para; fazla 100, kendi kalan 0 |
| E4-B2 ayrıntı · 100 | sıradaki 01.03/300 · 100 → 2xx | sıradaki yok, kendi kalanlar 0 · 100 → 409 plan-paid |
| E4-B2a avans 100 | D 600 · 600 · 600; fazla 0 | aynı para; fazla 100 |
| E4 gösterilen (B3 önce; B3 600'den sonra; B2) | 900/300/600, 01.02 Ödenen 300; 900/900/0; 900/900/0; ownPaid 0 / 600 / 300 | aynı (E4-B3d eski kopyada da yeşil) |
| E5 kilit kalkınca | 01.03:300 01.04:300 · sıradaki 01.03/300 · 600 → 2xx, F 0 · D 1.000 | aynı |

Mutabakat Testi 'Taksit kartları' (plans:totals) E4'ün her adımında tamam. E1–E3'te her adımda: kartın Ödenen + Kalan = Toplam, F'nin açığı = kartın Kalan'ı.

### Kök neden

Kilit kaldırılınca / değişince kartları yeniden kuran yol (`relockOwnCards`) kartı küçültürken hangi taksitten ne kadar kestiğini KAYDETMİYORDU; kilit yeniden konunca ya da iade kilit kalkıkken iptal edilince kartı büyüten yol bu yüzden kayıt bulamıyor ve geri gelen tutarı son taksite yığıyordu. Böylece açık tutar daha geç vadeye kayıyor, gecikmiş borç eksik görünüyordu (E1 300, E2 300 eksik; E3'te kilitli dönemdeki taksit dağılımı bozuluyordu). K8'de ise kilitli hâlde kartın kendi hesabı (sınır ve tek kartın ayrıntısı) kuralına giren iadenin kartta tutulan payını saymıyordu; kart toplamı küçülmediği için kendi kalan 2.5.1'den fazla görünüyor, 2.5.1'in reddettiği tutar kabul ediliyordu.

### Kayıt düzeni

- Alan: iadenin ödeme alanındaki mevcut `ownCutItems` (iade iptalinin / Düzenle'nin zaten okuduğu alan), anahtar kartın kimliği; değer `{ id, seq, dueDate, note, take }` listesi (kesim sırasıyla).
- Yazma: `relockOwnCards`, kuralı DIŞINA düşen ve kaydı olmayan işaretli iadeler için kartı küçültürken kesim günlüğünü tutar; günlük, iadelerin kartta tutulan paylarına (kapanan + aşan, rowid sırasıyla) bölünür — her iade payı kadar, sonuncusu kalanı alır, bir taksit iki iadeye bölünebilir.
- Okuma / silme: kuralına GERİ giren ve kaydı olan iadeler için kart aynı taksitlere ters sırayla büyütülür (silinmiş taksit aynı kimlik / sıra / vade / notla geri konur), sonra kayıt alanı silinir (boş kalırsa alan tümden kalkar). Kilit kalkıkken iade iptalinde / Düzenle'de mevcut `undoReturnCuts` aynı kaydı okur.
- Eş güçlülük: kuralına giren + kaydı olan iade yalnız bir kez geri büyür (kayıt silinir); kuralı dışında + kaydı olan iade yeniden kesilmez (kaydı olan alıcı sayılmaz); açılıştaki onarım aynı fonksiyonu çağırdığı için kapat → aç hiçbir şey yazmaz (E1k).

### K8 yardımcısı

- `ownCardHeld(planId)` (routes/invoices.mjs, dışa açık): aday sorgusu TEK SQL — kartın faturası düzenlenmiş ve ona bağlı işaretli, düzenlenmiş satış iadesi var mı; yoksa / kilit zinciri hiçbir iadeyi kuralına sokmuyorsa null (kilit kalkınca pay sayılmaz — E5). Varsa `lockKept` payını (kapanan + aşan) iadelere rowid sırasıyla dağıtır: `{ invoiceId, held, returns: [{ id, date, amount }] }`.
- Okuyan yerler (DEĞİŞEN): routes/plans.mjs `assertRoom` (tahsilat / düzenleme sınırı ve taksit ayrıntısı — ret kodları ve iletileri aynen) ve tek kartın ayrıntısı (`detailView` → `withHeld`: yalnız `ownNext`, satırların `ownRemaining`'i, `totals.ownRemaining`, `totals.extra`). Pay, iadenin gününde kartın o günkü kalanıyla sınırlı sanal kesimle (2.5.1'in kart küçültmesi gibi: önce en eski açık taksit, sonra sondan) uygulanır.
- DEĞİŞMEYEN giriş noktaları: kart listesi ve cari / dosya kartındaki taksit özetleri (client hof-workspace.js, hof-accounts.js; sunucuda liste / forAccount / forCase yolu ortak `shape`'ten okur), gösterilen Toplam / Tahsil Edilen / Kalan (tek kuyruk, S129 = A), `ownPaid`, `allocate`, Mutabakat denetimleri, `assertNetPaid`. B2 tipi kartta (iade kartın tamamını kapatmış) ÖLÇÜLDÜ (sonda, UTC, yeni kod ve 4a40408b3 aynı): cari kartının taksit özeti `totals.ownRemaining` 600, gösterilen Kalan 0 — yani cari kartındaki Tahsilat seçicisi ve dosya / kayıt penceresinin 'Tahsil Et' düğmesi bu kartı 'kendi kalanı var' diye önermeye devam eder (2.5.1'de kart küçüldüğü için önermezdi); tek kartın ayrıntısı (kendi kalan 0, sıradaki taksit yok) ve sınır (100 → 409 plan-paid) 2.5.1'deki gibi — para yanlış yazılamaz, yalnız öneri boşa düşer (aşağıda 'Diğer bulgular').

### Sınama uyarlamaları

Yok — ud4586b, ud4586c, ud4586d yeni kodda iki saat diliminde değişmeden 52/52 geçti. Yalnız C2: test/ud4586b-iade-kart-252.test.mjs içindeki yorum "409 yerine 201" → "409 yerine 200" (İş 1 commit'i).

### Koşular (ANA YANIT)

| Koşu | Kod | Sonuç |
|---|---|---|
| ud4586e-yeni-utc / -ist | 1013c8409 + sınama dosyası (sha256 55f433ae35ed2299…) | 11/11 GEÇTİ |
| ud4586e-eski-utc / -ist | eski kopya 4a40408b3 + yalnız yeni sınama dosyası | 2/11 geçti; 9 kırmızı, nedeni beklenen (yukarıdaki tablonun 'Önce' sütunu); E4-B3d ve E5 YEŞİL |
| ud4586e-bcd-utc / -ist | 1013c8409 | ud4586b + ud4586c + ud4586d 52/52 GEÇTİ |

Eski kopyadaki kırmızıların ilk iletisi: E1 'kilit 2026-12-31' (01.03:300 01.04:600, gecikmiş 1.000); E1k 'kilit kaldır: iadenin kesim kaydı' (null); E1b 'kaldır → iade iptal' (01.03:300 01.04:600, gecikmiş 1.300); E2 'kilit 2026-12-31' (01.04:600, gecikmiş 300); E3 'kilit 2026-12-31' (01.12:600); E4-B3 / E4-B2 'ayrıntı (kartın kendi hesabı)' (gösterilen sayılar satırı ÖNCE geçti); E4-B3a 'fazla 100, kendi kalan 0' (0 / 200); E4-B2a 'fazla 100' (0). Kilitli / kaldır satırları eski kopyada yeşil.

### DERS 59 — hangi yanlış kod bu testi geçerdi?

- E1: kaydı yazmayan / okumayan yol son taksite yığar → 31.12'de 01.04:600 ve gecikmiş 1.000 (kırmızı); vadesi geçmiş taksitli 'bugün' seçildiği için dağılım gecikmişi değiştirir.
- E1k: kaydı silmeyen ya da kapat → aç'ta ikinci kez yazan yol (kayıt doğrudan okunur).
- E1b: iptalde kaydı okumayan yol → 01.04:600, gecikmiş 1.300 (doğrusu 1.600).
- E2: son taksite yığan → 31.12'de gecikmiş 300; başka faturanın kartına dokunan → F2 değişir.
- E3: son taksite yığan → kilitli dönemde 01.12:600.
- E4: sınırda / ayrıntıda tutulan payı saymayan → B3'te 700 kabul / sıradaki 01.02; B2'de 100 kabul; avansta fazla 0. Gösterileni değiştiren yol E4-B3d'de kırmızı.
- E5: payı kilit kalkınca da sayan → kilitsiz kartta 600 reddedilir.
