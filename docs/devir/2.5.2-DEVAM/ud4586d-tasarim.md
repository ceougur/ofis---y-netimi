# ud4586d — tasarım notu (dar; S-UD4586-3 = A, KS35-1 = A, BM-SORU-38 (4))

Taban: e8f58a955 (claude/ajan-252-ud4586c). Kapsam: görev metni `docs/devir/2.5.2-DEVAM/ud4586d-istem.txt` (c265affb7).

## 1. Kök neden (kodda doğrulandı)
- Kartın hedefi `ownTarget` (routes/invoices.mjs) işaretli iadenin kartta tuttuğu payı `lockKept` → `lockKeptReturns` üzerinden okur; o da `bondLockNow()` ile GÜNCEL kilit zincirine bakar (`ledger.lockedUntil` + kilit geçmişi). Tek borç sırasındaki uzantı da aynı ölçüyle (lib/obligation-queue.mjs `bondLockOf`).
- Ama kartın taksit satırları (`plans.total`, `plan_items`) yalnız `ownCard` çağrılınca yeniden kurulur: iade yazımı / Düzenle / İptal (`retarget`, `undoReturnCuts`) ve karttaki tahsilat değişimi (`syncOwnCard`). Kilidi yazan iki yol (PUT period-lock ve fişlerin `postAll(lockThrough)` — ikisi de routes/ledger.mjs'te `snapshots.lockChanged`'i kilitle aynı işlemde çağırır) `ownCard`'ı çağırmıyor.
- Sonuç: kilit kalkınca uzantı durur ama kart 900'de kalır → iki taksit açık görünür, iade carinin en eski başka borcunu kapatır (hayalet açık taksit, eksik gecikmiş borç).
- Açılış onarımı `repairOwnCards` yalnız geri ödemeli iadesi olan kartlara bakar (`refunds > 0` değilse aday atlanır); bu kurguda iade geri ödemesiz → onarım hiç denemiyor (ana oturumun ölçümünde "0 kart düzeltti").

## 2. Tek işlev
`relockOwnCards(user, { log })` (routes/invoices.mjs, `repairOwnCards`'tan hemen sonra): TEK SQL ile aday seçimi — etkin (`status = 'issued'`), kartlı (`plan_id <> ''`, kart silinmemiş) ve en az bir etkin, İŞARETLİ (`payment_json.lockAwareReturn` JSON `true`; geçersiz JSON'da `CASE WHEN json_valid` ile güvenli) satış iadesi olan faturalar. Her aday için MEVCUT `ownCard` (hedef `ownTarget`; küçültme `shrinkPlan`, büyütme `growForInvoice`) — yeni hedef formülü / yeni küçültme-büyütme mekanizması YOK. Hepsi tek `store.tx` içinde (iç içe işlemde SAVEPOINT). İdempotent: kart hedefteyse yazım yok. İşaretsiz iade (kilitsizken ya da 2.5.1'in yazdığı) ve onun kartı aday değil.

## 3. İki çağrı
- (a) routes/ledger.mjs: `relockCards(user, previous, next)` yardımcısı — kilit değişmediyse (aynı gün) iş yok; değiştiyse `invoices.relockOwnCards`. İki kilit yazım yerinde, kilit yazıldıktan ve `snapshots.lockChanged`'den SONRA, AYNI işlemde: PUT period-lock'un `store.tx` bloğu ve `createLedgerVouchers({ onLockChanged })` geri çağrısı (postAll lockThrough). Ortak işlev tek değil (iki satır, aynı yardımcı). `invoices` modülü app.mjs'te `{ ...context }` yayılımıyla zaten geliyor (context.invoices ledger'dan önce kurulur) — app.mjs'te kayıt satırı değişmedi.
- (b) app.mjs: açılışta, `repairOwnCards`'ın hemen ardından, aynı `openRepairs` koşulunda, kendi try/catch'iyle (`context.ownCardRelock`).
- Kilidi yazan BAŞKA yollar (koddan okundu; DOKUNULMADI — dosya sınırı): lib/devir/apply.mjs (`period.setLock(K)` devir uygulama, Devri Geri Al / yenileme — satır ~303, ~329, ~569, ~845) ve app.mjs ~1522 (devir tabanı onarımı `context.period.setLock(devirBase)`). Bunlar `relockOwnCards`'ı çağırmaz; açılış çağrısı bir sonraki açılışta kapatır. → BAŞ MİMAR (raporda).

## 4. Yeniden konma (BM-SORU-38 (4))
Aynı işlev kilit yeniden konunca da çalışır; `ownCard`'ın MEVCUT büyütme dalı (`growForInvoice`, sınır `payment_json.rest`) kartı kilitteki hâline döndürüyor ((i)) — ölçüldü: B2 300 → 900/900/0, K2 600 → 900/600/300 (test (e)). Yeni büyütme kodu yazılmadı.

## 5. Değişmez
İşaretsiz iade ve kartı, kapsayan Mevcut Borç kartı (ownCard yalnız faturanın KENDİ kartına dokunur), başka kartlar; kilidin yazımı, ret koşulları, kilitten önceki adım (POS), dondurulmuş defter; devir yolları.
Devirli dosyada kilit zinciri: `assertUnlockAllowed` → `devirLockBlock` kilidin devir tabanı K'nin altına inmesini reddediyor (409 devir-base-lock) → K ve öncesindeki faturaya bağlı işaretli iade kilit kuralında kalır; bu düzeltme devirli dosyada kartı değiştirmez (yalnız koddan okundu, denenmedi).
