# 2.5.2 DEVİR TURU G1 — tasarım notu (S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı)

Taban: `t252-g1-taban` = a81f6f6e9 (7. adımın birleşik sınama ağacı t252-s7-a). Yedek dalı: `claude/ajan-252-g1`. Bu not KODDAN ÖNCE yazıldı (İş 0).

## 1. Kural (karar metni AYNEN okunuşu — BAŞ MİMAR NETLEŞTİRMESİ (1))
S-DKA611-1 = A: 2.5.0'dan ÖNCE (2.4.9 kuralıyla) kilitlenmiş dönemdeki Excel kartında "Excel'de ödenmiş" kısım cari tarafta da ESKİ YERİNDE (yükleme gününde) kalır — 2.5.1'deki gibi,
Ana Defter'le uyumlu. Hedef 2.5.1'in GERÇEK davranışı. 'İkisi de içeride' (Kayıt Tarihi VE yükleme günü 2.4.9 kilidinin içinde) sınıfında bugün (taban) Ana Defter doğru, cari taraf kartı
Kayıt Tarihi'ne kaydırıyor. Sınıf (a), (b), kilitsiz ve 2.5.0'dan SONRA kilitlenmiş dosya DEĞİŞMEZ.

## 2. Tabanda yeniden üretim (iki TZ; `docs/kanit/2026-12-10/g1/`)
Okuma betiği `g1-oku.mjs.txt` (KTA-2'nin g1-oku'sunun genişletilmişi: + plan kartı, Cari Listesi, Alacak Yaşlandırma, Açık Faturalar, Taksit Tahsilatları, Hesap Planı Mizanı'nın TÜM satırlarının ve
yevmiyenin özeti), matris `g1-matris.sh`, karşılaştırma `g1-karsilastir.py`. Her açılışta 2.4.9 dondurmasının BİTMESİ beklenir (`runPending` — BM-CI1161-1'in yarışı). Üç kod: taban
(/root/destek-ortam/g1/eski = t252-g1-taban, git worktree), v2.5.1'in GERÇEK kodu (/root/destek-ortam/g1/v251 = v2.5.1 etiketi, git worktree), öneri yaması (KTA-2 g1-oneri.diff, bu ağaçta
commit'siz). Ham çıktı `matris-{taban,v251,oneri}-{UTC,Europe-Istanbul}.txt`, karşılaştırma `karsilastir-oneri.txt`. İKİ TZ'DE SONUÇ AYNI:

| sınıf (devirsiz) | Cari Mizanı 30.06 B / A / Bakiye — 2.5.1 · taban · öneri | Hesap 120 30.06 (üçünde) | Cari Ekstre açılış satırı — 2.5.1 · taban · öneri | cari kartı açılış günü — 2.5.1 · taban · öneri | plan kartı satırı (üçünde) | bakiye / Cari Listesi / Alacak Yaşlandırma (üçünde) | Mutabakat (üçünde) |
|---|---|---|---|---|---|---|---|
| 'ikisi de içeride' (G1) | 2.400/0/2.400 · **2.400/600/1.800** · 2.400/0/2.400 | 2.400/0/2.400 | 20.11 · **15.06** · 20.11 | 20.11 · **15.06** · 20.11 | 20.11 'in' 600 açılış | 1.800 / 2.400-600-1.800 / 90+ dilimlerde aynı | [rule-diff 2.400] |
| (a) Kayıt Tarihi içeride, yükleme 03.12 dışarıda | üçünde 2.400/0/2.400 | 2.400/0/2.400 | üçünde yok (01.01–30.11) | üçünde 03.12 | 03.12 | aynı | [rule-diff 2.400] |
| (b) 2.5.1'de kilitlenmiş | 2.400/0/2.400 · 2.400/600/1.800 · 2.400/600/1.800 (taban = öneri; 2.5.1 farklı — S-SUR7-2 = A, beklenen) | 1.800/0/1.800 | yok · 15.06 · 15.06 | 03.12 · 15.06 · 15.06 | 03.12 | aynı | [] |
| kilitsiz (v2.4.9'da 20.11 yüklenmiş) | 2.400/0/2.400 · 2.400/600/1.800 · 2.400/600/1.800 (taban = öneri; 2.5.1 farklı — beklenen) | 1.800/0/1.800 | 20.11 · 15.06 · 15.06 | 20.11 · 15.06 · 15.06 | 20.11 | aynı | [] |

ANA DEFTER (Hesap Planı Mizanı'nın bütün satırlarının özeti 30.06 / 30.11 / 31.12, yevmiye özeti + satır sayısı, Hesap 120, Mutabakat): dört dosyada iki TZ'de taban = öneri (= 2.5.1). Plan kartı
(kartın kendi satırları), bakiye, Cari Listesi, Alacak Yaşlandırma, Açık Faturalar, Taksit Tahsilatları dört sınıfta üç kodda AYNI — fark yalnız Cari Mizanı'nın 30.06 kesiti, Cari Ekstre'nin
açılış satırının günü ve cari kartında açılış satırının günü (bakiye her kesitte 30.11 / 31.12'de aynı; fark yalnız 15.06 ↔ 20.11 arasındaki kesitlerde).
Fikstürler: `test/fixtures/kta2-g1/uretim.json` — v2.4.9 (ccf0b0cab) → v2.5.1 (2525b2f98) GERÇEK koduyla API'den üretim (g1-uret / g1-kilit / p3-zincir). Üretim bir kez yeniden koşulup okuma
karşılaştırılır (§7'de; sonuç rapora).

## 3. Kök neden
`server/lib/ledger-opening.mjs` oldRulePinnedPlans: kartın eski kuraldaki maddeleri (kart Kayıt Tarihi'nde + her açılış satırı kendi gününde) ile yeni kuraldaki tek maddesi (Kayıt Tarihi)
eski kurallı (2.4.9) bölgenin İKİ YANINA düşüyorsa kart "bağlı" (pinnedOld). 'İkisi de bölgede' kartı bağlı SAYILMAZ — bu Ana Defter için DOĞRU: donmuş dönem Ana Defter'de donmuş satırlardan
okunur (eski yer), canlı türetme yeni kuralla, ikisinin farkı Kural Değişikliği Farkı'nda (ruleDiff) görünür. Cari tarafı ise donmaz (her okumada canlı türetilir); `lib/accounts.mjs` excelPaid
pinnedOld'u AYNI kümeden okuduğu için (lib/account-lines.mjs ×2, routes/plans.mjs forAccount) G1 kartı cari tarafta Kayıt Tarihi'ne kayar → kilitli dönemin cari ekstresi ve Cari Mizanı
2.5.1'den farklı, Ana Defter'le uyumsuz (30.06: Cari 1.800 ↔ 120 2.400).

## 4. Yol (BAŞ MİMAR NETLEŞTİRMESİ (2) — eski kural yardımcısı TEK KAYNAK)
oldRulePinnedPlans'a YALNIZ cari tarafının verdiği bir seçenek (KTA-2 önerisindeki ad: `frozenInside`): seçenek varken 'iki yerleşim de bölgede' kartı da, eski maddelerinden biri donmuş
satırlarda GERÇEKTEN varsa bağlı sayılır. Ana Defter'in çağrısı (routes/ledger.mjs) seçeneği VERMEZ → Ana Defter'in kararı ve ruleDiff DEĞİŞMEZ. Cari tarafının üç çağrısı seçeneği verir.
Koşulların her birinin GEREKÇESİ:
- **'iki yerleşim de bölgede'** (freshInside && inside.length === legacy.length): yalnız bu durum bugün Ana Defter'le cari arasında ayrışır. Öbür durumlar zaten bağlı (ters yön — taze yer
  bölgede, eski maddelerden biri dışarıda: hep bağlı) ya da bağsız (ikisi de dışında: kilit dışı, yeni kural). Seçenek yalnız bu dalı değiştirir.
- **'eski maddelerin HEPSİ bölgede'**: ters yön (biri dışarıda) zaten koşulsuz bağlı; 'hepsi' koşulu 'biri'ye inerse ters yön de 'GERÇEKTEN var' denetimine düşer ve donmadan sonra yüklenmiş
  ters yön kartı (varsa) cari tarafta bağsızlaşır → Ana Defter (bağlı) ile ayrışır. Yani koşul ters yönün mevcut kararını KORUR (mutasyon §6'da denenir; bu sınıfın verisi 2.4.9 kilidinden
  SONRA yüklenmiş ve Kayıt Tarihi kilidin içinde olan kart ister — üretilebilirse teste girer, üretilemezse mutant eşdeğer sayılır ve neden yazılır).
- **'eski maddelerden biri donmuş satırlarda GERÇEKTEN var'** (present — tarih indeksiyle): kart 2.4.9 donmasında defterde YOKSA (dondurmadan sonra Silinenler'den dönen kart; donmuş
  kesitte hiç yazılmamış kart) Ana Defter'de de eski maddesi yoktur → eski yerde tutmak için dayanak yok, yeni kural (ileri yöndeki mevcut kuralla aynı ilke). Bekleyen (pending) eski kurallı
  kesitte present = true (ara dilim o kuralla canlı türetilir — Ana Defter de eski yerde gösterir).
Sadeleştirme değerlendirmesi: aynı tek kaynakla daha sade bir ifade ('seçenek varsa freshInside dalında `freshInside ||` yerine yalnız present') ters yönün mevcut kararını da değiştirirdi
(yukarıdaki 'hepsi' gerekçesi) → öneri yamasının dal yapısı KORUNUR. accounts.mjs (excelPaid) DEĞİŞMEZ: pinnedOld'u zaten okuyor; seçenek çağrıda verilince doğru kart işaretlenir.

## 5. OKUYUCU TABLOSU (`git grep -n "oldRulePinnedPlans\|pinnedOld\|excelPaid\|ledgerPlansByAccount\|ledgerPlansOf\|forAccount(\|allLedgers\|createAccountLines\|createObligationInput" -- server`)
| okuyucu | dosya:satır (taban) | seçeneği alıyor mu | sınama |
|---|---|---|---|
| Ana Defter / yevmiye / Hesap Planı Mizanı / Mutabakat'ın kural farkı | routes/ledger.mjs:228 | HAYIR (değişmez — kural farkı ve Ana Defter kararı) | kalıcı test: Ana Defter özetleri taban = sen |
| Cari kart haritası (bütün cariler): Cari Mizanı, Cari Listesi, Cari Hareketleri, Cari Tahsilat, Açık Faturalar (invoices allLedgers), Genel Bakış (overview), Mutabakat 'Kilit Günündeki Cari Bakiyeleri' (integrity.mjs:630), Tek Yükümlülük Kuyruğu / Alacak Yaşlandırma (obligation-input:376), devir ön izleme / uygulama (devir/plan-reader:733 → obligation-input) | lib/account-lines.mjs:142 (ledgerPlansByAccount) | EVET | Cari Mizanı 30.06, Cari Listesi, Alacak Yaşlandırma, Açık Faturalar, Mutabakat (kalıcı test), devirli hâl |
| Cari kart haritası (verilen cariler): şüpheli ↔ kuyruk kesiti (bank/doubtful.mjs:209), carinin defter bakiyesi (doubtful.mjs:830) | lib/account-lines.mjs:177 (ledgerPlansOf) | EVET | eşdeğerlik: ledgerPlansOf([cari]) = ledgerPlansByAccount'un o carisi (pinnedOld dahil) — kalıcı test |
| Cari kartı (detay), WhatsApp önizlemesi (waFacts), cari satırı düzenleme denetimi (accounts.mjs:1109) | routes/plans.mjs:1906 (forAccount) | EVET | cari kartı açılış günü + bakiye (kalıcı test) |
| Cari Ekstre (Ayrıntılı) | routes/report-center.mjs:1951 → allLedgers → account-lines:142 | EVET (haritadan) | Cari Ekstre açılış satırı (kalıcı test) |
| excelPaid (cari satırının günü) | lib/accounts.mjs:169 | okur (değişmez) | yukarıdakilerin hepsi |
| journal() pinnedOld (Ana Defter'in madde yapısı) | lib/general-ledger.mjs:609 | Ana Defter'in kendi işaretini okur (değişmez) | Ana Defter özetleri |
| plan kartı (kartın kendi satırları; plan_entries.date) | routes/plans.mjs detail | pinnedOld'a bakmaz (satır kendi gününde — 20.11; üç kodda aynı) | plan kartı satırı (kalıcı test) |

## 6. NASIL BOZULUR (testler / denemeler bu listeden; sonuçları rapora)
1. Kilit sınır günü tam K (Kayıt Tarihi = kilit günü; yükleme = kilit günü) — bölge (from, through] sınırı.
2. Gece yarısı İstanbul ↔ UTC (yükleme 23:30 İstanbul) — açılış satırının günü yerel gün.
3. İki kilitli dönem (2.4.9 kilidi 30.06, sonra 30.11) — iki eski kurallı kesit.
4. Kilit kaldırılıp yeniden konmuş (thaw → freeze): kaldırma bölgeyi kırpar; yeniden kilit 2.5.x kuralıyla → bölge değil.
5. Kilit ileri taşınmış (2.4.9'da 30.06, 2.5.x'te 30.11) — ikinci kesit yeni kural.
6. Kartın bir kısmı / tamamı ödenmiş (açılış = toplam).
7. Aynı carinin içeride + dışarıda iki kartı (biri G1, biri (b)) — kart başına karar, cari toplamı.
8. Kart silinip yeniden yüklenmiş / Silinenler'den dönmüş (present = false → yeni kural).
9. Kural Farkı Düzeltme Fişi yazılmış / yazılmamış.
10. Devir iki seçenek + Geri Al + Devri Yenile (devirli hâl — §7).
11. Yedekten geri yükleme (veri aynı → karar aynı; koşu tablosu ve donmuş satırlar dosyada).
12. 2.5.1'den gelen veri (fikstürler v2.4.9 → v2.5.1 gerçek koduyla).
Kapsam dışı yeni sınıf (kilit kaldırılıp yeniden konmuş vb.) farklı sonuç verir ve kural iki okumaya izin verirse KODLANMAZ → KULLANICIYA SORULMALI.

## 7. Devirli hâl ((4)) — İş 3'te yeniden üretilir (taban ve sen, iki TZ, iki seçenek; durma iletisi AYNEN; fişten sonra devir). Sonuçlar raporun DEVİRLİ HÂL tablosuna.

## 8. DERS 59 — kalıcı kabul testinin her beklenen sayısı için 'hangi yanlış kod bu testi geçerdi?'
| beklenen | seçenek hiç verilmez (= taban) | seçenek Ana Defter çağrısına da verilir | 'GERÇEKTEN var' atlanır | 'hepsi' → 'biri' | okuyuculardan biri seçeneği almaz |
|---|---|---|---|---|---|
| G1 30.06 Cari Mizanı 2.400/0/2.400 | KIRMIZI (600 alacak) | geçer (cari doğru) — Ana Defter iddiası yakalar | geçer (G1 kartı donmuş satırlarda var) — ayrı veri gerekir | geçer (G1'de hepsi içeride) — ayrı veri gerekir | haritayı almayan okuyucu KIRMIZI (ledgerPlansByAccount); forAccount almazsa bu sayı geçer — kart iddiası yakalar |
| G1 Cari Ekstre satırı 20.11 | KIRMIZI | geçer | geçer | geçer | ledgerPlansByAccount almazsa KIRMIZI |
| G1 cari kartı açılış günü 20.11 | KIRMIZI | geçer | geçer | geçer | forAccount almazsa KIRMIZI |
| G1 Ana Defter özetleri (hesap mizanı 30.06/30.11/31.12, yevmiye) = taban değerleri + Mutabakat [rule-diff 2.400] | geçer | KIRMIZI (Ana Defter G1 kartını eski yapıyla yazar → ruleDiff / yevmiye değişir) | geçer | geçer | geçer |
| ledgerPlansOf([cari]) = ledgerPlansByAccount'un o carisi | geçer | geçer | geçer | geçer | ledgerPlansOf almazsa KIRMIZI |
| (b) / kilitsiz: 30.06 Cari Mizanı 2.400/600/1.800, satır 15.06 | geçer | geçer | geçer | geçer | geçer — 'seçenek her kartta (bölge denetimi olmadan) eski yere' mutantı KIRMIZI (2.5.1 davranışı) |
| (a): 30.06 2.400/0/2.400, satır yok | geçer | geçer | geçer | geçer | — ('biri' mutantı (a)'da yakalanmaz: (a) kartı donmuş satırlarda var) |
'GERÇEKTEN var' mutantı için ek veri: G1 düzeninde kart 2.4.9'da kilitten ÖNCE silinip kilitten SONRA (2.5.x'te) Silinenler'den geri alınır → present = false → yeni kural (Kayıt Tarihi);
mutantta eski yer. Üretilebilirse kalıcı teste girer (§6 madde 8). 'hepsi → biri' için ek veri: 2.4.9 kilidinden sonra yüklenen, Kayıt Tarihi kilidin içinde kart (ters yön, present = false) —
üretilebilirse teste girer; 2.5.x kilitli döneme yüklemeyi reddediyorsa mutant gözlenemez (eşdeğer) — raporda.
