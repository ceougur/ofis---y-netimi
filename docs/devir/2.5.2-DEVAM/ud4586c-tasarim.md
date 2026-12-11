# UD #4586 düzeltme turu (devam 2, ajan ud4586c) — tasarım notu (koddan ÖNCE; 11.12.2026)

Başlangıç: önceki ajanın ucu b506d2bd0 (devirsiz uzantı `ownReturnLinks`). Karar: BM-UD4586-DVR-1 = A (devirli dosyada aynı uzantı). Kurgu ve beklenen sayılar görev metninde.
Keşif (kodda + programın kendi devriyle kurulan dosyada okundu — /root/destek-ortam/ud4586c/is/dokum.mjs, B2 kurgusu, b506d2bd0, UTC):

## 1. Bağın bugün nasıl yazıldığı (devirli dosya)
- İade `arsiv:2026:<F>` ile yazılınca `invoices.original_id` = devrin biçimi (routes/invoices.mjs `originalColumnOf`): F K'de açık kalem bıraktıysa `devir-2026-kalem-inv:<F>`, kapandıysa ''.
  Tam taksitli F'de faturanın kalemi 0 (kartın tükettiği) → B / B2 / K2'de **''**. Arşiv başvurusu: `archive_refs` (src_table 'invoices', src_id = iade, field 'original_id',
  archive_id = F, doc_date = F'nin günü 2026-12-01, devir_run '').
- F'nin KENDİ kartı (plan P) yeni yılda AYNI kimlikle durur; `plans.invoice_id` devirde '' yapılmış, karşılığı `archive_refs` (src_table 'plans', src_id = P, field 'invoice_id',
  archive_id = F; devrin çalışma kimliğiyle). Kart kuyruğa devir kartı olarak girer (lib/accounts.mjs `devirCard` → withDevir (2): `covers: false`) → kuyrukta `kind "separate"`,
  `invoiceId` YOK. Mevcut Borç (kapsayan) kartında `invoice_id` zaten '' → plans başvurusu yok → bu harita YALNIZ faturanın kendi kartını verir.
- SONUÇ: kuyrukta iade → F bağı YOK ('' → bağ kurulmaz; kalem biçiminde bağ kaleme kurulur ama kalemin `invoiceId`'si yok) ve kart → F bağı YOK → `ownReturnLinks` hiç çalışmıyor;
  iade bağsız dağılıp en eski borcu kapatıyor (B2 devirli 900/300/600 · gecikmiş 100; K2 900/300/600 · gecikmiş 700 — önceki ajanın bulgusu, burada da aynı).

## 2. İşaretin bugünkü durumu
- YAZILMIYOR: `writeIssued` iadede `before = coverState(doc.original.id)` — arşivdeki F canlı dosyada yok → null → `retarget(pre = null)` hemen döner, işaret (`lockAwareReturn`)
  yazılmaz (dökümde payment_json'da alan yok). İşaretsiz satış iadesi `returnBondGate` → `{ lockable: false }` (S-KTA2-1 = B dalı) → kilit dalı da uzantı da kapalı.
- DÜZELTME (routes/invoices.mjs, arşiv iadesi bölgesi — `writeArchiveRef` çağrısının hemen ardından, aynı işlemde): asıl fatura arşivdeyse işaret retarget'in AYNI ölçüsüyle yazılır —
  yeni iade: `underLock(bondLockNow(), <F'nin günü (arşivdeki issueDate)>, <iadenin günü>)`; Düzenle: ESKİ belgenin işareti (`lockMarkOf(edit.paymentJson)`; null ise yazılmaz) —
  retarget ile birebir (yalnız `pre` yerine arşivdeki F'nin günü). Kural kopyası YOK: `underLock`, `bondLockNow`, `lockMarkOf`, `LOCK_AWARE` aynen çağrılır. Taslak kaydı (3061)
  işaret yazmaz (retarget de yazmıyor). Devirli dosyada devir tabanı kilidi K hep dolu → devirden sonra yazılan arşiv iadesi daima `true` (kural içinde).
- Devirden ÖNCE yazılıp devirle '' / kalem + başvuruya çevrilen iade (apply 9 / 9b): işareti kendi yazım anındaki retarget'ten (F canlıyken) — DEĞİŞMEZ; uzantı aynı ölçüyle okur.

## 3. Tek çözümleme (iade → asıl fatura → kendi kartı)
- GİRDİ (toplu okuma; tek borç sırası saf işlevdir, veri tabanı okumaz): `lib/devir/archive-invoices.mjs` `archiveReturnLinksOf(store, accountId | null)` — (i) carinin satış
  iadelerinin `archive_refs` (invoices / original_id) satırları → Map(iade → { id: F, date }); (ii) YALNIZ (i) boş değilse, carinin kartlarının `archive_refs` (plans / invoice_id)
  satırları → Map(F → kart). İki sorgu, ikisi de `idx_archive_refs_src` (src_table, src_id) ile; devirsiz dosyada (i) boş tablo → ikinci sorgu yok. Tablo yoksa (göç öncesi kopya) boş.
  Bağlayan: lib/obligation-input.mjs `obligationExtras` (+1 alan) ve `withExtras` (+1 alan). DOSYA SINIRI YORUMU: görev metni toplu okumayı obligation-queue.mjs'e yazmış
  ("onların toplu okuması"); kuyruk saf olduğundan (store yok) okumanın tek yeri girdi kurucusu — değişiklik orada iki satırla sınırlı (BAŞ MİMAR'a raporda gösterilir).
- KUYRUK (obligation-queue.mjs): not satırının bağı TEK yardımcıda — `returnOriginalOf(noteId)` → { key, archive }: canlı asıl fatura → `inv:<F>`; devrin biçimi (kalem) → kalemin
  anahtarı + arşiv başvurusu; '' + başvuru → anahtarsız bağ (yalnız arşiv başvurusu). Kartı bulan TEK yardımcı — `ownCardOf(link, target)`: arşiv başvurusu varsa başvurudaki F'nin
  kartı (Map(F → kart)); yoksa bugünkü gibi `byId(F).planId` + `kind "own"` + aynı fatura. `ownReturnLinks(link, card, lock)` kartı parametre alır (kuralı DEĞİŞMEZ).
- ASIL FATURANIN GÜNÜ: arşiv başvurusu varsa başvurudaki gün (F'nin günü), yoksa hedef kalemin günü — `lock && <gün> <= lock`.
- ANAHTARSIZ BAĞ ('' + başvuru): `invoiceLinks(4)` hedef kalemi yoksa yalnız uzantı koşar: `lock` = bugünkü ölçü (`lockable && returnWrittenLocked` → `bondLock(iadenin günü)`;
  işaretli iadede `writeLock` yok) → `lock && F günü <= lock && writeLock === undefined` → `ownReturnLinks`. Kalem kapatma, `held`, `capped`, §22 tutmaları anahtarsız bağda YOK
  (hedef yok); `linkHolds` / `firstReturn` anahtar '' tutmaz.

## 4. Kilit anı geçişi / güncel geçiş / bağ sınırı (devirli)
- Uzantının taksit bağları devirsizdeki gibi ayrı kilit duyarlı bağ (`ret:<iade satırı>:<taksit>`); ölçüm geçişinde 0, sınırlı geçişte `linkCap` (taksit − kilit anına kadar bağsız
  kapanan − sabit kapatıcılar − bu geçişte kilit bağlarının aldığı). Devirli dosyada kartın K'deki ödemesi devir açılışı (kart ödemesi; withDevir (2)) — taksitleri en eskiden 1c'de
  (sıra 4'ten önce) kapatır; K anında bağsızla kapanmış taksit yoksa sınır taksitin tamamı.
- Kalem biçiminde (F'nin K'de açık kalemi varken) bağın kalemi kapatan kısmı bugünkü dalla (işaret artık yazıldığı için kilit dalına girer — devirsizdeki K kilitli eşiyle aynı ölçü;
  kalemin K'den önce bağsız kapanmış kısmı yok → sınır kalemin tamamı, gözlenen sayı değişmez).

## 5. Uzantının devirli dosyada UYGULANMADIĞI durumlar
- İşaret false (devirden ÖNCE ve kilitsizken yazılmış iade — S-K4B3-2 = B) / işaretsiz (2.5.1 — S-KTA2-1 = B) → b506d2bd0 ile aynı.
- F'nin kendi kartı yok (peşin / açık hesap F; kapsayan Mevcut Borç kartı — S-KLDK-2 = A) → Map'te kart yok → uzantı yok.
- Alış iadesi (yalnız satış iadesi okunur).
- F'nin günü > güncel kilit (olamaz: arşivdeki F ≤ K = devir kilidi) — ölçü yine yazılı.

## 6. Hız (tasarım 5)
- Okuma: `obligationExtras` başına +1 sorgu (carinin satış iadelerinin başvurusu; devirsizde boş tablo), yalnız başvurulu iadesi olan caride +1 (kart başvuruları). Toplu yolda
  (bütün cariler) iki sorgu, cari başına sorgu YOK. Kuyruk: başvurusu olan iadede +1 harita okuması; döngüler devirsizdeki uzantıyla aynı (kartın taksitleri). Ölçüm ana oturumda.

## 7. Çekirdek testlerin DERS 59 planı (test/ud4586c-devirli-iade-252.test.mjs; her test devirli ve devirsiz AYNI veriyle; devirsizde Dönem Kilidi K)
Kurgu: cari 01.10.2026; D 01.11.2026 (B'de yok); F 01.12.2026 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027); 10.12 kart tahsilatı 300; Aralık KDV mahsubu; devir (K 31.12.2026); kilit K;
10.01.2027 F'ye iade; bugün 15.01.2027. Sütunlar kart T/Ö/K · açık taksitler · bakiye · gecikmiş.

| Test | Beklenen (devirli = devirsiz) | Ayırt ettiği yanlış yollar |
|---|---|---|
| (a) B2 (iade 900, D 1.000) | 900/900/0 · yok · 700 · 700 | bağı çözmeyen (b506d2bd0: 900/300/600 · 01.03+01.04 · gecikmiş 100 — n1); işaretsiz kalan (n3 aynı); başka karta / kapsayan karta giden (n4 — kart açık kalır) |
| (b) K2 (iade 300, D 1.000) | 900/600/300 · 01.04 300 · 1.300 · 1.000; yaşlandırma VG 300 · 61–90 1.000 | çözmeyen (gecikmiş 700, 01.03+01.04 açık); en yeniden kapatan (01.03 açık kalır); sınırı yok sayan (n5 — bu veride K'de bağsız kapanan taksit yok; (o)-benzeri veri (e/kalan) gerekir) |
| (c) B (iade 900, D yok) | 900/900/0 · yok · −300 · 0 | b506d2bd0'da da aynı (artan zaten bağsız karta giderdi) — gerileme koruması; tarih koşulunu yok sayan (n2) burada ayırt edilmez |
| (d) devirden ÖNCE ve kilitsizken yazılmış iade (işaret false) | b506d2bd0 ile aynı sayılar (uzantı yok) | işaret koşulunu yok sayan (n3) — kartı kapatır |
| n2 ayırt eden veri | — | F'nin günü > kilit yeni yılda kurulamaz (arşiv ≤ K = devir kilidi); n2 eşdeğer olabilir — mutasyonda gerekçe |
Sayılar API yanıtından (kart, cari) ve veri tabanından (iadenin bağı, işaret).
