# D4a TUR 13 — kısa tasarım notu (İş 0; koddan ÖNCE)

Taban t252-d4a13-taban = 7a2b6adc8. Ham çıktılar: not defteri `d4a13/o1/` (kanıta kopyalanır: `docs/kanit/2026-12-04/d4a13-is0/`).
Eski sürüm kodu: `git worktree add --detach` v2.4.9 (ccf0b0cab) ve v2.5.1 (2525b2f98), seyrek kopya `/dev/shm/d4a13-v249`, `/dev/shm/d4a13-v251`; taban `/dev/shm/d4a13-eski`.

## (a) O1 — yeniden üretim (ana oturumun betikleri AYNEN: p3-uret / p3-zincir / p3-oku; veri programın GERÇEK eski koduyla)
Kart: Kayıt Tarihi 15.06.2026, Toplam 2.400, Excel'de Ödenen 600, yükleme 03.12.2026; kilit 30.11.2026. Sütunlar Cari Mizanı (Alacak · Bakiye) | Hesap 120 (Alacak · Bakiye).

| sınıf | kod | 30.06 / 30.11 Cari Mizanı | 120 | 31.12 Cari | 120 | kilitli dönem Cari Ekstre 'Açılış (devir) · 1. taksit' | Mutabakat |
|---|---|---|---|---|---|---|---|
| (a) 2.4.9 → 2.5.1 zincir (pinnedOld 1, dondurma 2.4.9) | v2.5.1 | 0 · 2.400 | 0 · 2.400 | 600 · 1.800 | 600 · 1.800 | YOK | ok |
| (a) | taban | **600 · 1.800** | 0 · 2.400 | 600 · 1.800 | 600 · 1.800 | **VAR (600 A)** | ok |
| (b) doğrudan 2.5.1 (pinnedOld 0, dondurma 2.5.0-defter) | v2.5.1 | 0 · 2.400 | 0 · 1.800 | 600 · 1.800 | 0 · 1.800 | YOK | ok |
| (b) | taban | 600 · 1.800 | 0 · 1.800 | 600 · 1.800 | 0 · 1.800 | VAR | ok |

İki TZ (UTC, Europe/Istanbul) AYNI; ana oturumun `k252-dka611/p3-*-yeni.json` sayılarıyla AYNI.

Eski kural ayrımının kodda okunduğu yer: `server/lib/ledger-opening.mjs` `oldRulePinnedPlans` (158); Ana Defter `server/routes/ledger.mjs` 219–223 (plan.pinnedOld = 1) → `server/lib/general-ledger.mjs` 609 (pinnedOld kartı eski yapısıyla: kart Kayıt Tarihi'nde T, açılış satırları kendi günlerinde).
Cari tarafı: `server/lib/accounts.mjs` accountLedger 'Excel'de ödenmiş' bloğu (`excelPaid` — satırı Kayıt Tarihi'ne taşır). accountLedger saf işlevdir (store yok); kart nesnesini
üç yükleyici kurar: `server/lib/account-lines.mjs` ledgerPlansByAccount / ledgerPlansOf (Cari Mizanı, Tek Yükümlülük Kuyruğu girdisi) ve `server/routes/plans.mjs` forAccount (cari kartı,
Cari Ekstre, WhatsApp çekirdeği). Hiçbiri `pinnedOld` taşımıyor → **O1, accounts.mjs'e ek olarak kartı kuran yükleyicilere `pinnedOld` işaretini (oldRulePinnedPlans — tek kaynak,
değiştirilmeden) koymayı gerektirir.** Bu dosyalar YAZILMAZ listesinde değil ama YAZAR listesinde de değil → en küçük değişiklik (yükleyici başına bir satır: bağlı kartta `pinnedOld: 1`)
yapılır ve raporda 'BAŞ MİMAR KARARI GEREKİYOR (dosya sınırı onayı)' diye yazılır; bağlı kart yoksa nesne bayt bayt aynı.

## (b) O2 — yeniden üretim (ana oturumun p1-sifirla.mjs AYNEN, taban kodu)
Devirli dosyada sıfırlamadan sonra (iki kip × iki TZ AYNI): payments 0 / invoices 0 / vat_openings 0 (TUR 12) ama **payment_openings 1, vat_invoice_openings 1**; Hesap Mizanı 336 −1.000 /
519 +1.000; Ocak yevmiyesi 2 satır; Ocak KDV Özeti 1 satır; Mutabakat ok. Devirsizde hepsi 0. (Ana oturumun ölçümü TUR 12 öncesi koddaydı: 191 / 360 ve 6 satır yevmiye KDV açılışından
geliyordu — TUR 12 onu sildi; kalan fark tam olarak iki tablonun satırları.) İki tablonun tek yazıcısı `server/lib/devir/apply.mjs`; sıfırlama listesi `server/app.mjs` resetData.

## (c) İş 2 / 3 / S — TUR 11 ölçümleri
X: TUR 11 X TABLOSU tabanda AYNEN geçerli (taban devir hâlâ 'pos-bekleyen' ile DURUYOR — TUR 12 X'e dokunmadı; kod okundu: `server/lib/devir/preflight.mjs`). Yeniden ölçüm X'in kırmızı testiyle (İş 2).
İş 3 / S: TUR 12'de dokunulmadı; ölçüm kendi işlerinin kırmızı testinde.

## (d) NASIL BOZULUR
O1: kilit 2.4.9'da (bağlı) / 2.5.0-defter'de (bağlı değil) / kilitsiz (bağlı değil — oldRulePinnedPlans boş); Kayıt Tarihi kilidin içinde / dışında (her ikisi de bölgenin aynı yanında →
bağlı değil) / tam kilit gününde (bölge (from, through] → içeride); ödenen 0 (açılış satırı yok → fark yok) / kısmi / tam; kart silinip yeniden yüklenmiş (yeni kart donmuş defterde yok →
ileri yön present() yanlış → bağlı değil, yeni kural); devirli / devirsiz (devir kartı devirCard dalında — excelOpening devir dalı değişmez); kilit açılıp yeniden konmuş (thaw kırpar →
bölge daralır, kural yardımcıda). Bunların hepsi yardımcının KENDİ kuralıdır (Ana Defter ile aynı karar) — cari tarafı aynı kümeyi okuduğu için ikinci tanım yok.
O2: iki kip; iki şirket (öbür şirketin dosyası ayrı); sıfırlama → geri yükleme → yeniden sıfırlama; devirsiz (tablolar boş — SQL aynı); iki işlem arası kesinti (kilit işlemi başlamadan
süreç düşer).
X / mahsup / S: TUR 12 görev metnindeki NASIL BOZULUR listeleri AYNEN (X.4 tablosu).
Gece yarısı İstanbul ↔ UTC: bütün testler iki TZ. v2.5.1'den gelen veri: O1 sınıf (b) ve zincir sınıf (a).

## (e) DERS 59 — kalıcı kabul testleri
| test | beklenen | ayırt ettiği yanlış yol | ayırt edemediği |
|---|---|---|---|
| O1 sınıf (a) | 30.11 Cari Mizanı A 0 / bakiye 2.400 = 120; ekstrede satır yok | ayrım yapmayan kod (her kart yeni yerde) → A 600 / 1.800 | — |
| O1 sınıf (b) | 30.11 Cari Mizanı A 600 / 1.800 = 120 1.800 | her kartı eski yerde tutan kod → A 0 / 2.400 | — |
| O2 | iki tablo 0, 336 / 519 yok, KDV Özeti / yevmiye 0 | yalnız birini silen kod (iki tablo da dolu veri) | — |
