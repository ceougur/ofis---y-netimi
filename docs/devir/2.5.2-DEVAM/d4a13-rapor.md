# D4a TUR 13 — RAPOR

Taban t252-d4a13-taban = 7a2b6adc8. Yedek dalı claude/ajan-252-d4a13.

## ÖNCE → SONRA (kullanıcının gördüğü davranış)
- **O1 (S-DKA611-1 = A)** — 2.5.0'dan önce (2.4.9 kuralıyla) kilitlenmiş dönemin iki yanına düşen Excel kartı (Kayıt Tarihi kilitli dönemde, yükleme kilitten sonra): kartın 'Excel'de
  ödenmiş' kısmı cari tarafta da yükleme gününde (2.5.1'deki gibi, Ana Defter'le aynı yerde). Örnek (kart 15.06.2026, Toplam 2.400, Excel'de Ödenen 600, yükleme 03.12.2026, kilit 30.11.2026):
  ÖNCE (taban) 30.06 / 30.11 Cari Mizanı Alacak 600 · Bakiye 1.800 ↔ Hesap Mizanı 120 bakiye 2.400 (ayrışık); Cari Ekstre'de kilitli dönemde 15.06 'Açılış' 600 satırı; cari kartında açılış 15.06.
  SONRA 30.06 / 30.11 Cari Mizanı Alacak 0 · Bakiye 2.400 = 120 (2.400); ekstrede kilitli dönemde açılış satırı YOK; kart açılışı 03.12; 31.12'de iki tarafta 600 · 1.800 (değişmedi).
  2.5.0 ve sonrasında kilitlenmiş dosyalar (sınıf (b)) DEĞİŞMEDİ (Cari Mizanı 600 · 1.800 = 120 1.800, açılış 15.06).
- **O2** — devirli dosyada Ayarlar › Şirket Verisini Sıfırla (iki kip) devrin kayıt tahsilatı açılışını (göç 60) ve KDV Özeti detay açılışını (göç 63) da siler.
  ÖNCE: sıfırlamadan sonra iki tabloda 1 + 1 satır kalıyordu → 2027 Hesap Mizanı'nda 336 / 519, Ocak yevmiyesinde 2 satır, Ocak KDV Özeti'nde 1 satır. SONRA: 0 / yok / 0 / 0 (iki kip, iki TZ).
  100 bin veride (programın kendi takaslı devri): devirli sıfırlamadan sonra kayıt tahsilatı açılışı taban 1 → yeni 0. Devirsiz sıfırlamada değişiklik yok. Kilit devir tabanında (31.12.2026) kalır (TUR 12).
- **X (bekleyen POS'un yeni yıla açılışı)**: YAPILMADI — DUR (dosya sınırı; BAŞ MİMAR KARARI GEREKİYOR, aşağıda). Kullanıcıya etkisi: 'Bankaya Geçmiş POS Tahsilatı Var' durdurması AYNEN sürer.
- İş 3 (Sırayla Mahsup Et), İş S, İş V: YAPILMADI → D4a TUR 14.

## DEĞİŞEN DOSYALAR (taban 7a2b6adc8 ↔ uç)
- server/app.mjs (+4 / −1): resetData MOVEMENT_TABLES'a payment_openings, vat_invoice_openings.
- server/lib/accounts.mjs (+3 / −1): accountLedger 'Excel'de ödenmiş' — `pinnedOld` kartta yükleme gününde.
- server/lib/account-lines.mjs (+9 / −2): ledgerPlansByAccount ve ledgerPlansOf `pinnedOld: 1` işareti (oldRulePinnedPlans — Ana Defter'in AYNI kararı; içe aktarılmış kart yoksa sorgu yok).
- server/routes/plans.mjs (+4 / −1): forAccount `pinnedOld: 1` (cari kartı).
- test/devir-d4a13-o1.test.mjs (yeni, 3), test/devir-d4a13-o2.test.mjs (yeni, 4), test/devir-d4a13-sifirla-kapsam.test.mjs (yeni, 1), test/devir-d4a4-kilit-istisna.test.mjs (RESET_ALLOWED +2 tablo).
- test/fixtures/d4a13-dka611/ (v249-251.sqlite.gz — v2.4.9'un gerçek koduyla üretilip v2.5.1'den geçmiş; v251.sqlite.gz — v2.5.1'in gerçek koduyla; üretim betikleri .txt + uretim.json).
- Belge / kanıt: docs/devir/2.5.2-DEVAM/d4a13-tasarim.md, d4a13-rapor.md; docs/kanit/2026-12-04/d4a13-*/.
- Göç YOK; istemci YOK; YAZILMAZ listesindeki hiçbir dosyaya dokunulmadı (account-lines.mjs ve routes/plans.mjs görev metninin YAZAR listesinde açıkça YOK — BAŞ MİMAR KARARI GEREKİYOR (2), aşağıda).

## KIRMIZI / YEŞİL (iki TZ; eski kod ayrı kopyada /dev/shm/d4a13-eski = taban)
| test | taban UTC / İst | SEN UTC / İst | tabandaki kırmızının nedeni (iletiden okundu) |
|---|---|---|---|
| test/devir-d4a13-o1.test.mjs | 2 / 3 · 2 / 3 | 3 / 3 · 3 / 3 | sınıf (a) 30.06 Cari Mizanı Alacak 600 (beklenen 0), bakiye 1.800 (beklenen 2.400 = 120) |
| test/devir-d4a13-o2.test.mjs | 1 / 4 · 1 / 4 | 4 / 4 · 4 / 4 | iki tablo 1 + 1 kaldı; 'expected 0 actual 2' (kesinti alt testi) |
| test/devir-d4a13-sifirla-kapsam.test.mjs | 0 / 1 · 0 / 1 | 1 / 1 · 1 / 1 | "sıfırlamada silinmeyen B tabloları: payment_openings, vat_invoice_openings" |
| o2 + iki komşu (d4a12-is5, d4a4-kilit-istisna) | — | 17 / 17 · 17 / 17 | — |

## İLERLEME
- İş 0: 7854332fd (tasarım notu d4a13-tasarim.md + yeniden üretim kanıtı d4a13-is0/).
- O1: 117edb0d5 — test/devir-d4a13-o1.test.mjs iki TZ 3 / 3; taban 2 / 3 (sınıf (a) 30.06 Cari Mizanı 600 / 1.800 ↔ beklenen 0 / 2.400).
- O2: a1307f87d — test/devir-d4a13-o2.test.mjs + iki komşu iki TZ 17 / 17; taban 1 / 4 (iki tablo 1 + 1, 336 / 519, KDV 1, yevmiye 2).
- O2 Mutabakat değerlendirmesi → kaynak denetimi testi c8c4ec906 (test/devir-d4a13-sifirla-kapsam.test.mjs).
- YENİ BULGU (O1 sırasında): sınıf (a) dosyasında Kural Farkı Düzeltme Fişi'nden sonra devir kuru koşusu 'Devir Denetimi Tutmadı' (519 beklenen 1.800 ↔ bulunan 4.200) — taban ile
  AYNI, iki TZ (kanıt d4a13-o1/bulgu-a/).
- İş 2 (X): DUR — BAŞ MİMAR KARARI GEREKİYOR (dosya sınırı; aşağıda). KOD YAZILMADI.
- İş 3, İş S, İş V: YAPILMADI → SONRAKİ DEVİR TURUNA (D4a TUR 14) — görev metninin 'zaman yetmezse' kuralı (X'in DUR'u + zorunlu kanıt 6–9 önce).
- Kuru birleşim (21:0x UTC): çalışma dalı c1ae77592 ve KİLİT 4b-2 de524e421 ile `git merge-tree --write-tree` ÇAKIŞMASIZ (801b49de4 / b2af73111) — burada 'ortak dosya YOK' yazmıştım: YANLIŞ; aşağıdaki yeniden birleşim satırı geçerli (iki ortak dosya, çakışmasız).
- Kapsam testi: yeni iki TZ 1 / 1; taban iki TZ 0 / 1 (neden: "sıfırlamada silinmeyen B tabloları: payment_openings, vat_invoice_openings") — 86d45c3d6.
- Kâhin defter (yeni) iki TZ 187 / 187, 0 fark (21:16 UTC). İlk kâhin zinciri 21:23 UTC'de arka plan süre sınırına takıldı (sürücü UTC yarıda — BELİRSİZ, ders 55; yalnız o adımdan
  yeniden başlatıldı).
- Mutasyon UTC: 7 mutantın 6'sı ÖLDÜ; M4 (ledgerPlansOf işaretlemez — şüpheli alacak yolu) YAŞADI → iki sonda (sınıf (a), şüpheli 02.12 ve 03.12): yeni ↔ mutant şüpheli kaydı,
  Değersiz Alacak sınırı (01.12 / 02.12 / 04.12), Hesap Mizanı 120 / 128 ve Mutabakat BİREBİR (kanıt d4a13-mutasyon/m4-sonda/) → gözlenebilir fark bulunamadı; SONRAKİ SÜRÜME (aşağıda).
- Kâhin, komşu, mutasyon İstanbul ve tam npm test (4 parça) BİTTİ (aşağıdaki tablolar). Hız UTC (eski önce) BİTTİ 23:16:51 UTC.
- Kuru birleşim YENİDEN (23:2x UTC, son uç 419b2221d): çalışma dalının GÜNCEL ucu f2024c0d7 → ÇAKIŞMASIZ (e63e70b55; çalışma dalının tabandan bu yana server / test farkı YOK); KİLİT 4b-2'nin GÜNCEL ucu
  95dd034ec → ÇAKIŞMASIZ (1caaf53e7). Eski uçlar c1ae77592 / de524e421 de çakışmasız (9a4711f55 / 799201bc3). Ortak dosya: server/app.mjs ve test/devir-d4a4-kilit-istisna.test.mjs —
  KİLİT 4b-2 dalı TUR 12'den ÖNCEKİ tabandan çıktığı için iki dosyada TUR 12 eklerini 'yok' gösteriyor (geri alma değil; birleşim tabanı merge-base); metin çakışması yok. Birleşimden sonra
  ana oturum MOVEMENT_TABLES'ta TUR 12 (vat_openings, archive_refs) + TUR 13 (payment_openings, vat_invoice_openings) ve RESET_ALLOWED'ın birlikte durduğunu OKUMALI.
- Hız (iki sıra + dönüşümlü ek ölçüm) ve devirsiz eşdeğerlik BİTTİ (00:04 UTC, 05.12). SÜREN KOŞU YOK.

## X — İŞ 2: DUR (BAŞ MİMAR KARARI GEREKİYOR — dosya sınırı; KOD YAZILMADI)
Görev metninin kuralı: "X.6 dosya sınırının DIŞINA çıkmak gerekirse DUR". Tasarım (TUR 9 §X.2 (1c) + (3)) POS satışının MODÜL SATIRINI (carinin tahsilat satırı
`account_entries` / kayıt tahsilatı `payments` / taksit tahsilatı `plan_entries` / perakende `stock_moves`) yeni yıl dosyasında ≤K tarihiyle TUTAR ve carinin defterinde
yalnız `lib/accounts.mjs accountLedger` / `routes/accounts.mjs entriesOf`'u değiştirmeyi öngörür. Koddan okundu (deney YAPILMADI — sınır dışı değişiklik gerektirdiği koddan kesin):
1. **Cari Listesi bakiyesi** `server/routes/accounts.mjs:393` (YAZILMAZ): `SELECT account_id, kind, SUM(amount) FROM account_entries GROUP BY account_id, kind` — bütün satırları toplar.
   Tutulan ≤K POS satırı (30.12, 800) carinin bakiyesinden İKİNCİ KEZ düşer (bir kez devrin net satırında). Bu liste Mutabakat `party:accounts`'un (integrity.mjs:552–565)
   "kart" tarafı, Rapor Merkezi Cari Listesi / Cari Mizanı süzgeci ve yaşlandırmanın bakiye okumasıdır (routes/accounts.mjs:384–386 yorumu). → `accountLedger`'a iz eklense de
   Cari Listesi ↔ cari kartı ↔ Hesap Mizanı ayrışır; Mutabakat `party:accounts` kırmızı olur (ya da defter de çift sayarsa ikisi birlikte yanlış).
2. **Taksit kartı** `routes/accounts.mjs:437` (YAZILMAZ) `planCredit = paid − devirOpening − devirIz` — kartın tutulan ≤K POS tahsilatı `paid`'de, devrin kart açılışı (apply.mjs
   `odenenMinor − excelIzMinor`) da onu içerir → çift sayım; plan-reader'da açılıştan düşmek (sınır içi) routes/accounts.mjs'in formülünü değiştirmeden kartın `paid`'ini düzeltmez.
3. **Kayıt tahsilatı** `payments`: göç 56'da `devir_run` sütunu YOK (yalnız account_entries / cash_entries / stock_moves / plan_entries / fin_events / cheque_events) → iz işareti
   ya yeni göç (bu turda yalnız göç 64 İş S'ye ayrılmış) ya da `fin_events.devir_run` birleştirmesiyle her okuyucuda; kayıt bakiyesi (göç 60 payment_openings açılışı) çift sayar.
4. **İşaretin kendisi**: `account_entries.devir_run` dolu satır bugün `routes/ledger.mjs:150–160`'ta açılış satırına çevrilip KG-17 net maddesine girer (kind in → credit) — POS satırı
   için ayrı rol (`devir_role = 'pos'`; sütun göç 62'de var) gerekir; `obligation-input.mjs:198` (KİLİT 4b-2 dosyası — YAZILMAZ) `devir_role <> ''` satırları ödeme rolü sayar.
5. Mutabakat `pos:source` (pos.mjs 1417–1440; YAZILMAZ) etkin satışın POS'lu MODÜL SATIRINI ister → modül satırını tutmadan (TUR 8 yaması gibi yalnız Banka Fişi açılışı) X'in
   kabulü (Mutabakat yeşil) pos.mjs değişmeden sağlanamaz.
SEÇENEKLER (baş mimara; para kuralı DEĞİŞMEZ — S-D4A11-2 = A aynen):
- **S1 (öneri)**: tasarım aynen + dosya sınırı genişler: tutulan POS modül satırı `devir_run` + `devir_role = 'pos'` (account_entries / plan_entries; payments için `fin_events.devir_run`
  birleştirmesi, göçsüz); okuyucular bu satırı İZ sayar (tutar 0): `routes/accounts.mjs` (liste toplamı + kart `planCredit`), `routes/plans.mjs` (kartın `paid`'i), kayıt tahsilatı
  okuyucuları (case-collections, payment_openings açılışı plan-reader'da), `obligation-input.mjs` (KİLİT 4b-2 ile sıra — kesişim), `account-collections.mjs` (`devir_run = ''`
  süzgeci zaten var), `receivable-aging.mjs`; defterde (sınır içi) B 108.T brüt / A 519 + ≤K komisyonu A 108.T / B 519 (K+1); Alt Hesap Mizanı (`lib/bank/accounts.mjs`
  subTrialData — YAZILMAZ listesinde değil ama X.6'da da yok) satırı satış gününde (≤K) yerleştirir → 2027 görünümünde sütun farkı (Devir 780 ↔ Hesap Mizanı Borç 800 / Alacak 20;
  bakiye aynı) — TUR 11 İş 4'ün 'alt = ana' kuralı için o dosya da sınıra girer. Tahmini dokunulan dosya: 8–10; para çekirdeği; ayrı tur + kâhin bakımı.
- **S2**: 'pos-bekleyen' durdurması 2.5.2'de KALIR (bugünkü güvenli varsayılan; cümle AYNEN — aşağıda); X sonraki sürüme. Kullanıcıya etkisi: K'de valörü K'den sonra olan POS
  tahsilatı olan müşteri bu sürümde devir yapamaz (iletinin 2. adımı "destek ekibine başvurun").
- **S3**: devir, K'de bekleyen POS'u yeni yıla 'Bankaya Geçmiş Say' benzeri TEK Banka Fişi açılışıyla (B 108.T net / A 519) taşır ve satışı yeni yılda "devirle bankaya
  geçmiş" sayar — KULLANICI KARARI S-D4A11-2 = A'nın (brüt + ters komisyon, bankanın dökümü AYNEN) ÖBÜR seçeneği → ders 43: kullanıcıya sorulmadan yapılamaz.
ÖNERİ: S1, ayrı tur (yalnız X) — kâhin bakımı + dar kontrol; 2.5.2 kapsamı için zaman yetmezse S2 (kullanıcıya söylenir).
DEVİR NEDEN DURDU — 'pos-bekleyen' cümlesi DEĞİŞMEDİ (TUR 11 kanıtından AYNEN, d4a11-x/taban/pos-temel-UTC.txt):
  başlık "Bankaya Geçmiş POS Tahsilatı Var"; ne oldu "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL."; neden "Bekleyen POS
  tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor."; ne yapmalı
  ["Banka › POS'ta valörü 31.12.2026 ya da öncesi olan bütün POS tahsilatlarının bankaya geçişini işleyin.", "Valörü 31.12.2026 tarihinden sonra olan (bankaya yeni yılda geçecek)
  tahsilat varsa bu sürümde devir yapılamaz; destek ekibine başvurun.", "Bekleyen tahsilat kalmayınca Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın."]; nereye "Banka › POS".
X.4 (6) Devri Yenile × bekleyen POS → D4c TUR 2 notu AYNEN sürer (X girmediği için bugün devir zaten durur).

## O1 — MUTABAKAT DEĞERLENDİRMESİ (integrity.mjs YALNIZ OKUNDU; kod YOK)
Neden yakalamadı: `party:accounts` (integrity.mjs:552–565) carinin Ana Defter bakiyesini (`partyBalances(entries)` — bütün maddeler, TARİHSİZ) Cari Listesi bakiyesiyle (bütün satırlar)
karşılaştırır. O1'in farkı TUTAR değil YER (sınıf (a): 'Excel'de ödenmiş' 600 cari tarafta 15.06'da, defterde yükleme günü 03.12'de) — tüm zamanların toplamı iki tarafta eşit → yeşil.
`period-lock` özeti (1185, 1313, 1409) donmuş DEFTERİ (maddeleri) izler; carinin tarihli görünümü (Cari Mizanı / Ekstre — lib/accounts.mjs accountLedger) donmuş defterin parçası değil.
ÖNERİ (yama DENENMEDİ — integrity.mjs bu turda yazılmaz): `party:accounts-at-lock` — kilit varken her cari için `accountLedger` bakiyesi (≤ kilit günü) = `partyBalances(entries ≤ kilit)`;
fark → "Kilitli dönemde carinin defteri ile cari ekstresi ayrıştı". Maliyet: Cari Mizanı'nın kilit gününde bir kez kurulması (100 bin veride ölçülmeli — ders 47). Bu turun kalıcı
testi (test/devir-d4a13-o1.test.mjs) aynı karşılaştırmayı (Cari Mizanı ↔ Hesap Mizanı 120, 30.06 / 30.11 / 31.12) iki sınıfta yapar.

## O2 — MUTABAKAT DEĞERLENDİRMESİ (integrity.mjs YALNIZ OKUNDU; kod YOK)
Neden yakalamadı: göç 60 / 63 tabloları KENDİ alt defteridir — Ana Defter maddesi onlardan türer (B 336 / A 519 ya da KDV ↔ 519; dengeli), karşılaştırılacak ikinci kaynak (cari / kasa /
banka satırı) yok; `balance`, `gl:*` ve `party:*` yeşil kalır (tabanda yeniden üretildi: sıfırlamadan sonra iki tablo 1 + 1, Mutabakat yeşil). Bu sınıf (bir B tablosu sıfırlama listesinden
düşer) Mutabakat'la değil KAYNAK denetimiyle yakalanır → bu turda eklendi: `test/devir-d4a13-sifirla-kapsam.test.mjs` — plan sınıfı B olan her tablo (plan-reader DEVIR_TABLE_CLASSES)
sıfırlama listelerinde ya da kendi silme işlevi olan beş defter tablosunda (ledger_vouchers / lines — clearVouchers; ledger_snapshots / ledger_snapshot_runs / ledger_valuation_cards — clearSnapshots).
Tabanda kırmızı (payment_openings, vat_invoice_openings), bende yeşil (iki TZ — tablo aşağıda). Sonraki göçte eklenen B tablosu da yakalanır.

## O1 TABLOSU (Kart: Kayıt Tarihi 15.06.2026, Toplam 2.400, Excel'de Ödenen 600, yükleme 03.12.2026; kilit 30.11.2026)
Hücre: Cari Mizanı (Alacak · Bakiye) / Hesap 120 (Alacak · Bakiye). İki TZ (UTC, Europe/Istanbul) her satırda AYNI. Kaynak: v2.5.1 ve taban d4a13-is0/p3-*.json; sen d4a13-o1/okuma/p3-*-yeni.json + kalıcı test.

| sınıf | kod | 30.06 | 30.11 | 31.12 | kilitli dönem Cari Ekstre 'Açılış' satırı | cari kartında açılış günü | Mutabakat |
|---|---|---|---|---|---|---|---|
| (a) v2.4.9'da kilit → v2.5.1 zincir | v2.5.1 | 0 · 2.400 / 0 · 2.400 | 0 · 2.400 / 0 · 2.400 | 600 · 1.800 / 600 · 1.800 | YOK | 03.12 | ok |
| (a) | taban | **600 · 1.800** / 0 · 2.400 | **600 · 1.800** / 0 · 2.400 | 600 · 1.800 / 600 · 1.800 | **VAR (15.06, 600)** | 15.06 | ok (tarihsiz — aşağıda) |
| (a) | SEN | 0 · 2.400 / 0 · 2.400 | 0 · 2.400 / 0 · 2.400 | 600 · 1.800 / 600 · 1.800 | YOK | 03.12 | ok |
| (b) doğrudan v2.5.1 | v2.5.1 | **0 · 2.400** / 0 · 1.800 | **0 · 2.400** / 0 · 1.800 | 600 · 1.800 / 0 · 1.800 | YOK | 03.12 | ok |
| (b) | taban | 600 · 1.800 / 0 · 1.800 | 600 · 1.800 / 0 · 1.800 | 600 · 1.800 / 0 · 1.800 | VAR (15.06, 600) | 15.06 | ok |
| (b) | SEN | 600 · 1.800 / 0 · 1.800 | 600 · 1.800 / 0 · 1.800 | 600 · 1.800 / 0 · 1.800 | VAR (15.06, 600) | 15.06 | ok |

Devirli (programın KENDİ takaslı devri, K = 31.12.2026): sınıf (b) SEN — cari bakiyesi 1.800, cari kartı 1.800, 2027 Cari Mizanı bakiye 1.800, Mutabakat ok = devirsiz (kalıcı test 3. alt test).
Sınıf (a) devirli: KOŞULAMADI — devir 2.4.9 kuralıyla donmuş dönemin 'Kural Değişikliği Farkı' ile duruyor (S-3 = A, doğru); Kural Farkı Düzeltme Fişi'nden sonra kuru koşu 'Devir
Denetimi Tutmadı' (519 beklenen 1.800 ↔ bulunan 4.200) — TABANDA AYNI (YENİ BULGU, aşağıda; bu turun değişikliğinden bağımsız). Yeni / taban 30.11'de: sınıf (a) Cari Mizanı = Hesap 120 (ikisi de
2.400) yalnız SENDE; sınıf (b) her tarihte Cari Mizanı bakiye = 120 bakiye (1.800) — v2.5.1'deki (b) ayrışması (2.400 ↔ 1.800) S-SUR7-2 = A ile zaten kapanmıştı, AYNEN sürer.

## O2 TABLOSU (devirli dosya: programın takaslı devri, K = 31.12.2026, taban veri d4a13-is0 p1; iki TZ AYNI)

| kip | kod | payment_openings | vat_invoice_openings | 2027 Hesap Mizanı 191 / 336 / 360 / 519 | Ocak yevmiyesi | Ocak KDV Özeti | Mutabakat | kilit | geri yükleme |
|---|---|---|---|---|---|---|---|---|---|
| Tüm Hareketleri Sil | taban | **1** | **1** | — / **336** / — / **519** | **2 satır** | **1 satır** | ok | 31.12.2026 | — |
| Tüm Hareketleri Sil | SEN | 0 | 0 | yok | 0 | 0 | ok | 31.12.2026 (devir tabanı) | zorunlu yedekten: iki tablo AYNEN (1 + 1) |
| Tümünü Sıfırla | taban | **1** | **1** | — / **336** / — / **519** | **2 satır** | **1 satır** | ok | 31.12.2026 | — |
| Tümünü Sıfırla | SEN | 0 | 0 | yok | 0 | 0 | ok | 31.12.2026 | zorunlu yedekten: iki tablo AYNEN |
| devirsiz | taban = SEN | 0 | 0 | yok | 0 | 0 | ok | '' | — (yanıtın sayılarında iki tablo YOK — silinen satır yok) |
| KESİNTİ (sıfırlama işlemi bitti, kilit işlemi başlamadan süreç düştü — test yardımcısıyla, ürün kodunda kanca YOK) | SEN | 0 | 0 | — | — | — | ok (yeniden açılışta) | **'' (BİLİNEN SINIR, TUR 12 §3.1)** | — |
| KESİNTİ | taban | **1 + 1 (+ payments 0)** → kırmızı 'expected 0 actual 2' | | | | | | '' | — |

KESİNTİ ayrıntısı (SEN, iki TZ): sıfırlama isteği 200 DÖNMEDİ (süreç düştü — test 'notEqual 200' ile okur); yeniden açılışta kilit '' , devir tabanı 31.12.2026 (period.devirBase), ≤ K tarihli
yazma (Cari › Tahsilat 30.12.2026) **409** — gövdede `code: "devir-closed"`, ileti 'Gidilecek yer: Ayarlar › Yıl Sonu Devri' cümlesini içerir (TUR 12'nin devir tabanı yasağı; DEĞİŞMEDİ);
Mutabakat ok. İki şirket: DOĞRULANMADI (aşağıda DENENMEYEN).
Sayılar: bu tabloda 191 / 360 YOK — ana oturumun ölçümü TUR 12 öncesi koddaydı (KDV açılışı 191 +60 / 360 −200 ve 6 satır yevmiye vat_openings'ten geliyordu; TUR 12 onu sildi).

## DERS 59 TABLOSU
| test | beklenen sayı | ayırt ettiği yanlış yollar | ayırt edemediği / neden |
|---|---|---|---|
| test/devir-d4a13-o1.test.mjs sınıf (a) | 30.06 / 30.11 Cari Mizanı A 0 · B 2.400 = Hesap 120; ekstrede açılış satırı YOK; kart açılışı 03.12 | ayrım yapmayan kod (her kart Kayıt Tarihi'nde — taban) → A 600 / 1.800; Cari Mizanı yükleyicisini işaretlemeyen kod (M3) | ledgerPlansOf'u işaretlemeyen kod (M4 — şüpheli alacak yolu; aşağıda: iki sondada da gözlenebilir fark YOK) |
| aynı test sınıf (b) | her tarihte Cari Mizanı A 600 · 1.800 = 120 1.800; açılış 15.06 | her kartı eski yerde tutan kod (2.5.1 — M2) → 30.11 A 0 / 2.400 | — |
| aynı test devirli (b) | devirli = devirsiz (1.800) | devir dalında pinnedOld'u yanlış okuyan kod | sınıf (a)'nın devirlisi YENİ BULGU yüzünden koşulamadı |
| test/devir-d4a13-o2.test.mjs (iki kip) | iki tablo 0; 336 / 519 yok; yevmiye 0; KDV Özeti 0 | yalnız payment_openings'i silen (M7) ya da yalnız vat_invoice_openings'i silen (M6) kod — iki tablo da DOLU veri; kilidi K'den başka yere koyan kod | — |
| aynı test kesinti | kilit '', ≤K yazımı 409, Mutabakat ok | kilit yokken devir tabanı yasağını kaldıran kod | — |
| test/devir-d4a13-sifirla-kapsam.test.mjs | B sınıfı her tablo sıfırlama listesinde ya da kendi silme işlevinde | sonraki göçte eklenip listeye girmeyen B tablosu | listede olup DELETE'i olmayan kod → o2 testi (veri tabanından) yakalar |

## MUTANT TABLOSU (ayrı kopya /dev/shm/d4a13-mut; iki TZ; kanıt docs/kanit/2026-12-04/d4a13-mutasyon/{UTC kökü, Europe-Istanbul}/)
| kod | mutant | UTC | Europe/Istanbul | kırmızı test |
|---|---|---|---|---|
| M1 | O1 ayrımsız (bütün kartlar yeni kural = taban) | ÖLDÜ 2/3 | ÖLDÜ 2/3 | o1 sınıf (a) |
| M2 | O1 bütün kartlar eski kural | ÖLDÜ 2/3 | ÖLDÜ 2/3 | o1 sınıf (b) |
| M3 | ledgerPlansByAccount işaretlemez (Cari Mizanı / Ekstre) | ÖLDÜ 2/3 | ÖLDÜ 2/3 | o1 sınıf (a) |
| M4 | ledgerPlansOf işaretlemez (şüpheli alacak yolu) | **YAŞADI 3/3** | **YAŞADI 3/3** | — (aşağıda) |
| M5 | routes/plans forAccount işaretlemez (cari kartı) | ÖLDÜ 2/3 | ÖLDÜ 2/3 | o1 sınıf (a) |
| M6 | payment_openings sıfırlama listesinde yok | ÖLDÜ 9/13 | ÖLDÜ 9/13 | o2 (iki kip + kesinti) + kapsam |
| M7 | vat_invoice_openings sıfırlama listesinde yok | ÖLDÜ 9/13 | ÖLDÜ 9/13 | o2 + kapsam |
M4 (eksik test arandı — iki sonda, kanıt d4a13-mutasyon/m4-sonda/): sınıf (a) dosyasında Haziran Öğrencisi için kilitten sonra Şüpheli Alacak (1.500; 02.12 ve 03.12 = yükleme günü — aynı gün
kuralı) → şüpheli kaydı (tahsil 600 / kalan 900), Değersiz Alacak sınırı (01.12 / 02.12 / 04.12), Hesap Mizanı 120 / 128 (02.12 ve 04.12) ve Mutabakat SEN ↔ M4 BİREBİR. Neden: ledgerPlansOf'un
iki tüketicisinden `ledgerBalanceMinor` tarihsiz toplamdır; `baseOf` kesiti şüpheli tarihindeki aynı gün satırlarını ayırır, kayıt tutarı / tahsil ise başka kaynaktan (defter satırları) okunur;
Excel'de ödenmiş satırın 15.06 ↔ 03.12 yeri kilitli dönemde (≤ 30.11) yeni şüpheli yazılamadığı için bu yolda gözlenmiyor. YAŞAMAYA DEVAM ETTİ → SONRAKİ SÜRÜME (20.11 kuralı: yaşayan
mutantın gösterdiği eksik test; program davranışı farkı bulunamadı). İşaret yine de tutarlılık için konur (iki yükleyici aynı alanları taşır — dosyanın kendi yorumu).

## TARAMA (değişen işlevlerin okuyucuları — `git grep`, uzaklık 2)
| değişen | doğrudan okuyucu | uzaklık 2 (ekran / yol) | denendi |
|---|---|---|---|
| lib/accounts.mjs `accountLedger` — 'Excel'de ödenmiş' satırı `pinnedOld` kartta YÜKLEME GÜNÜNDE (O1) | routes/accounts.mjs 212 / 280 (cari kartı / detay), 1063 (satır düzeltme denetimi); lib/account-lines.mjs 33 `ledgerLinesOf`; bank/doubtful.mjs 242 (tek satır — kart yok, etkisiz) | Cari Listesi kartı, Cari Mizanı / Cari Ekstre (report-center 1950 / 1985 allLedgers), Genel Bakış (overview 257), fatura kapama (invoices 726 / 2293), TYK girdisi (obligation-input 367–382: Alacak Yaşlandırma, Vade Takip, Nakit Akış, Ödeme Hatırlatma), devir plan okuyucu (plan-reader 653), şüpheli alacak (doubtful 210 / 830) | o1 testi (Cari Mizanı, Hesap 120, Ekstre, kart, Mutabakat), komşular (tyk-kapanis, obligation-input, mi2-kuyruk, supheli-kuyruk-defter, rapor-220, kural-farki, s127, sur7 ×2…), M4 sondası, kâhin cari / defter / sürücü |
| lib/account-lines.mjs `ledgerPlansByAccount` / `ledgerPlansOf` — `pinnedOld: 1` (oldRulePinnedPlans; bağlı kart yoksa nesne aynı) | routes/plans.mjs 2131 (dışa verir) → routes/accounts.mjs 2128 allLedgers, invoices 2289; obligation-input 374; doubtful 209 / 830 | yukarıdaki | aynı |
| routes/plans.mjs `forAccount` — `pinnedOld: 1` | routes/accounts.mjs 211 / 279 / 1063 | cari kartı, Cari Ekstre (kart satırları), WhatsApp çekirdeği | o1 testi (kart açılış günü), M5 |
| app.mjs resetData MOVEMENT_TABLES + payment_openings, vat_invoice_openings (O2) | resetData (iki kip) | Ayarlar › Şirket Verisini Sıfırla; zorunlu yedek / geri yükleme | o2 testi, kapsam testi, c7b-sifirla, devir-d4a12-is5, d2-yedek, d4a1-taban, sirketler-217, sema-kapisi-bs7, gg-geri-yukle, yedek-220, kilit-istisna |
Kilit kesişimi: obligation-input.mjs (KİLİT 4b-2 dosyası) `own.ledgerPlansByAccount()` üzerinden `pinnedOld` alanını ALIR (dosyaya yazılmadı); TYK satırları sınıf (a) kartında kilitli dönemde Ana Defter'le aynı yerde.

## KOMŞU TABLOSU (9.1; son kod; liste `git grep` taramasıyla — TARAMA tablosu; 33 dosya; kanıt docs/kanit/2026-12-04/d4a13-komsu/)
Toplam: UTC 292 / 292, Europe/Istanbul 292 / 292 (kanit.mjs GEÇTİ, iki TZ). Sayım dosya başına (sayim.txt; TAP üst blok adı → dosya; şablonlu iki blok adı 'D4a TUR 10 — İş 1' devir-d4a10-sur7'ye ait — elle değil, kaynakta tek dosyada geçtiği görüldü).
| dosya | UTC geçti / başarısız | Europe/Istanbul geçti / başarısız | neden komşu |
|---|---|---|---|
| test/devir-d4a13-o1.test.mjs | 3 / 0 | 3 / 0 | yeni (O1) |
| test/devir-d4a13-o2.test.mjs | 4 / 0 | 4 / 0 | yeni (O2) |
| test/devir-d4a13-sifirla-kapsam.test.mjs | 1 / 0 | 1 / 0 | yeni (O2 kaynak denetimi) |
| test/devir-d4a4-kilit-istisna.test.mjs | 8 / 0 | 8 / 0 | değişti (RESET_ALLOWED) |
| test/acilis-sinir-250.test.mjs | 4 / 0 | 4 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/defter-hiz-esdegerlik-250.test.mjs | 4 / 0 | 4 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/defter-hiz-esdegerlik-tur1d-250.test.mjs | 4 / 0 | 4 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/defter-kaynak-iz-250.test.mjs | 2 / 0 | 2 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/devir-d4a10-sur7.test.mjs | 13 / 0 | 13 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/devir-d4a9-sur7.test.mjs | 3 / 0 | 3 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/iade-kesinti-tarama-249.test.mjs | 4 / 0 | 4 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/kapali-kart-ekstre-tarihi-250.test.mjs | 4 / 0 | 4 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/kural-farki-duzeltme-250.test.mjs | 8 / 0 | 8 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/mi2-kuyruk-girdisi-251.test.mjs | 4 / 0 | 4 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/obligation-input-250.test.mjs | 2 / 0 | 2 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/rapor-220.test.mjs | 9 / 0 | 9 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/s127-tek-kez-250.test.mjs | 9 / 0 | 9 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/supheli-kuyruk-defter-250.test.mjs | 32 / 0 | 32 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/tablodan-aktar-244.test.mjs | 9 / 0 | 9 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/tyk-kapanis-250.test.mjs | 35 / 0 | 35 / 0 | O1 — kart / Excel açılışı / pinnedOld / S127 / TYK / şüpheli okuyucusu |
| test/c7b-sifirla-kdv-mahsup-250.test.mjs | 2 / 0 | 2 / 0 | sıfırlama |
| test/devir-d4a12-is5.test.mjs | 5 / 0 | 5 / 0 | sıfırlama (TUR 12 5a) |
| test/devir-d2-yedek-250.test.mjs | 5 / 0 | 5 / 0 | devir yedeği / sıfırlama |
| test/devir-d4a1-taban.test.mjs | 8 / 0 | 8 / 0 | devir tabanı / sıfırlama |
| test/sirketler-217.test.mjs | 9 / 0 | 9 / 0 | sıfırlama / şirket |
| test/sema-kapisi-bs7.test.mjs | 4 / 0 | 4 / 0 | ortak katman / yedek (ders 10) |
| test/banka-210-gg-geri-yukle.test.mjs | 2 / 0 | 2 / 0 | geri yükleme (ders 10) |
| test/yedek-220.test.mjs | 22 / 0 | 22 / 0 | yedek / geri yükleme (ders 10) |
| test/lisans-servisi-izolasyonu.test.mjs | 5 / 0 | 5 / 0 | kaynak tarayıcı (ders 58) |
| test/platform-tasinabilirlik.test.mjs | 8 / 0 | 8 / 0 | kaynak tarayıcı (ders 58, 33) |
| test/yazim-duzeni.test.mjs | 6 / 0 | 6 / 0 | kaynak tarayıcı (ders 58) |
| test/ci-kapi-listesi.test.mjs | 4 / 0 | 4 / 0 | kaynak tarayıcı (ders 58) |
| test/kanit-araci.test.mjs | 50 / 0 | 50 / 0 | kaynak tarayıcı (ders 58) |
| TOPLAM (33 dosya) | 292 / 0 | 292 / 0 | |

## KÂHİN KARŞILAŞTIRMASI (6; kâhin DEĞİŞMEDİ; kanıt docs/kanit/2026-12-04/d4a13-kahin/)
| koşu | taban (7a2b6adc8) UTC / İst | SEN UTC / İst | fark |
|---|---|---|---|
| test:kahin-cari | 29.777 / 29.777 GEÇTİ · 29.777 / 29.777 GEÇTİ | 29.777 / 29.777 GEÇTİ · aynı | normalleştirilmiş çıktı 0 satır (karsilastirma.txt) |
| test:kahin-defter | 187 / 187 · 187 / 187 | 187 / 187 · 187 / 187 | 0 satır |
| muhasebe sürücüsü (183 senaryo × TZ) | 10.154 / 10.456 (80 başarısız, 222 atlanan) iki TZ | aynı | senaryo senaryo öz denetim satırı 0 fark (surucu-sayim.txt); red farkı 14, ÖLÇÜLEMEDİ 417, SUSMA 22 — TUR 12 ile AYNI (yapım aşaması) |
İlk kâhin zinciri arka plan süre sınırına takıldı (sürücü UTC yarıda — BELİRSİZ, ders 55); o adımdan itibaren yeniden koşuldu, tablo yeniden koşudan.
KÂHİNİN SONRAKİ BAKIMINA GİRDİ: O1 sınıf (a) — kâhin senaryolarında 2.5.0 öncesi (2.4.9) kuralla dondurulmuş dönem + kilitten sonra yüklenmiş Kayıt Tarihli Excel kartı YOK (bu yüzden fark 0);
S-DKA611-1 = A kuralı (Cari Mizanı / Ekstre kilitli dönemde Ana Defter'le aynı yerde) kâhin cümlesi olarak eklenmeli. O2 — kâhin senaryolarında devirli dosyada Şirket Verisini Sıfırla YOK.
X'in Ocak POS satırları — X yapılmadı (girdi yok).

## TAM TEST (9; UTC, `--test-concurrency=1`, package.json "test" kümesi, TAM kopya `git worktree add --detach /dev/shm/d4a13-tam 6942d734c` + node_modules bağlantısı; kanıt docs/kanit/2026-12-04/d4a13-tam/)
Kopya 6942d734c: kodu son uçla AYNI (6942d734c'den sonraki commit'ler yalnız docs/ — `git diff --stat 6942d734c HEAD -- server test client tools package.json` boş).
| parça | dosyalar | başlangıç–bitiş (UTC) | başta 1 dk yük | sonuç | taban kırmızısı |
|---|---|---|---|---|---|
| p1 | 1–200 | 21:47:45–22:00:48 | 2.95 | 1.883 / 1.883 GEÇTİ | — |
| p2 | 201–401 | 22:08:15–22:27:19 | 4.00 (ilk deneme 5.20 > 4 → BAŞLATILMADI, ertelendi) | 1.659 / 1.659 GEÇTİ | — |
| p3 | 402–602 | 22:27:19–22:45:00 | 3.18 | 2.032 / 2.032 GEÇTİ | — |
| p4 | 603–803 | 22:45:06–22:58:30 | 2.48 | 1.695 / 1.695 GEÇTİ | — |
| TOPLAM | 803 dosya | | | **7.269 / 7.269, 0 başarısız, 0 atlanan / iptal** | kırmızı yok → taban karşılaştırması gerekmedi |
Tam kopya kaldırıldı (`git worktree remove`).

## HIZ (7; 100 bin veri temiz-100k, ana-kabul düzeneği; özel kilit `flock -x -w 3600 olcum.lock`; kanıt docs/kanit/2026-12-04/d4a13-hiz/)
Kilit bekleme: UTC koşusu kilidi 23:01:30'da aldı; İstanbul 23:17'de; ek ABBAAB koşusu 23:43:45'te (başka ajanın ölçümü ~22 dk bitene kadar BEKLEDİ). Her ölçümden önce 1 dk yük — bütün ölçümler
GEÇERLİ (en yüksek 1.47 < 2). Sıra: UTC eski önce, İstanbul yeni önce (görev metni). Okumalar 3 çağrı (medyan; ilk çağrı soğuk), sıfırlama / cari türü tek çağrı. Ayrıntı hiz-tablo.txt.
| yol (100 bin) | UTC eski → yeni medyan ms | İstanbul eski → yeni | olay döngüsü en çok (yeni) | özet eski = yeni |
|---|---|---|---|---|
| devirsiz Genel Bakış | 143 → 112 | 117 → 120 | 9.093 / 9.563 (ilk soğuk çağrı — tabanda da 9.504 / 9.731) | EVET |
| devirsiz Cari Listesi | 548 → 530 | 573 → 714 | 559 / 710 | EVET |
| devirsiz cari detay | 124 → 116 | 146 → 132 | 123 / 130 | EVET |
| devirsiz Cari Mizanı 2026 / 2027 | 1.137 → 1.086 · 1.138 → 1.112 | 1.288 → 1.127 · 1.187 → 1.087 | ≤ 1.174 | EVET |
| devirsiz Cari Ekstre | 147 → 137 | 158 → 131 | ≤ 158 | EVET |
| devirsiz Hesap Mizanı | 2.272 → 2.133 | 2.747 → 2.654 | 0 | EVET |
| devirsiz cari türü değiştir | 114 → 80 | 76 → 77 | 79 / 76 | — |
| devirsiz Şirket Verisini Sıfırla (Tüm Hareketleri Sil) | 4.084 → 3.967 | 4.045 → 3.960 | 0 | 200 iki tarafta; kilit '' |
| devirli Genel Bakış | 36 → 42 | 37 → 42 | 760 / 674 (ilk çağrı) | EVET |
| devirli Cari Listesi | 485 → 590 | 564 → 573 | 587 / 622 | EVET |
| devirli cari detay | 10 → 13 | 11 → 14 | 20 / 17 | EVET |
| devirli Cari Mizanı 2026 / 2027 | 544 → 511 · 423 → 530 | 463 → 476 · 492 → 454 | ≤ 565 | EVET |
| devirli Cari Ekstre | 10 → 12 | 12 → 12 | 13 / 0 | EVET |
| devirli Hesap Mizanı | 922 → 1.080 | 963 → 998 | 0 | EVET |
| devirli cari türü değiştir | 409 devir-account-type (3 → 3) | aynı | 0 | — |
| devirli Şirket Verisini Sıfırla | 511 → 637 | 599 → 671 | 0 | 200; kilit 31.12.2026; kayıt tahsilatı açılışı **taban 1 → yeni 0**; KDV açılışı 0 / 0 |
| ön izleme / kuru koşu / takaslı devir (yeni) | 12.755 / 41.589 / 44.718 (taban 13.911 / 41.729 / 40.758) | 16.443 / 43.379 / 47.096 (taban 14.935 / 45.608 / 44.365) | — | kuru koşu kırmızı değişmez YOK; takas done; yeni yıl Mutabakat 92 / 92 (iki tarafta) |
DEĞERLENDİRME: devirli okumalarda UTC (eski önce) yeni %17–30 yavaş görünüyordu; İstanbul'da (yeni önce) fark ±%4 (cari detay 11 → 14 ms). Kod yolunda ek iş yok: 100 bin veride içe aktarılmış
kart SIFIR (`plans.import_id <> ''` = 0, iki şirket — say-imp ölçümü), bu yüzden `oldRulePinnedPlans` boş kimlik listesiyle ilk satırda döner; routes/plans.mjs'te `imported.size` 0. Sıra etkisini
ayırmak için EK ölçüm: AYNI devirli kopyada (yeni kodun takaslı devri) eski / yeni dönüşümlü üçer açılış (ABBAAB), her yol 5 çağrı (ilk hariç medyan), iki TZ (ab/ab-tablo.txt):
| yol (devirli) | UTC eski → yeni (3 açılış ort.) | İstanbul eski → yeni |
|---|---|---|
| Genel Bakış | 42 → 42 (+1,6) | 39 → 40 (+2,6) |
| Cari Listesi | 562 → 552 (−1,8) | 506 → 526 (+4,0) |
| cari detay | 12 → 13 (+5,4) | 11 → 10 (−11,8) |
| Cari Mizanı 2026 | 453 → 419 (−7,5) | 422 → 394 (−6,6) |
| Cari Mizanı 2027 | 469 → 461 (−1,8) | 419 → 407 (−2,9) |
| Cari Ekstre | 13 → 12 (−7,9) | 11 → 10 (−6,2) |
| Hesap Mizanı | 1.051 → 994 (−5,4) | 941 → 950 (+1,0) |
SONUÇ: kötüleşen yol YOK (dönüşümlü ölçümde işaret karışık, en büyük artış +%5,4 = 1 ms); ilk koşudaki devirli farkı sıra / ısınma etkisi. Sıfırlama devirli 511 → 637 ms (UTC) / 599 → 671
(İstanbul): yeni iki tabloyu da siler (taban birini bırakıyordu) — tek çağrı, ±100 ms aralığında; O2'nin gereği. DENENMEYEN (100 bin): O1'in pinnedOld yolu bu veride boş (içe aktarılmış kart
yok) — içe aktarılmış kartlı büyük veri yok; sınıf (a) dosyası (v2.4.9 kilidi) 100 bin ölçekte üretilmedi. X / İş 3 / S / V yolları yapılmadığı için ölçülmedi.

## 100 BİN SINIF TABLOSU
| sınıf | 100 bin veride | sonuç |
|---|---|---|
| devirsiz (Tüm Hareketleri Sil dahil) | VAR (iki TZ) | özetler eski = yeni; sıfırlama 200, kilit '' |
| devirli (programın takaslı devri, K = 31.12.2026; 72 ay KDV mahsubu sırayla, 51'i yazıldı — iki tarafta aynı) | VAR (iki TZ) | özetler eski = yeni; Mutabakat 92 / 92; sıfırlamada göç 60 tablosu 1 → 0 |
| devirli + iki şirket | şirket 002 VAR ama yalnız şirket 001 devredildi | iki şirkette sıfırlama DOĞRULANMADI |
| O1 sınıf (a) (2.4.9 kilidi + kilitten sonra yüklenmiş Excel kartı) | YOK (içe aktarılmış kart 0) | DENENMEYEN — küçük gerçek veride (v2.4.9 → v2.5.1 zinciri) kalıcı testte |
| O1 sınıf (b) (2.5.0+ kilit) | YOK | aynı |
| O2 göç 63 (KDV Özeti detay açılışı) | 0 satır (veride KDV detay açılışı oluşmadı) | yalnız küçük veride (o2 testi) |

## DEVİRSİZ EŞDEĞERLİK (100 bin, temiz-100k; eski ve yeni kod her biri kendi temiz kopyasında; zaman alanları hariç yanıt özeti; kanıt docs/kanit/2026-12-04/d4a13-hiz/esd/)
| TZ | yanıt | AYNI | FARKLI | 200 olmayan |
|---|---|---|---|---|
| UTC | 76 | 76 | 0 | 0 / 0 |
| Europe/Istanbul | 76 | 76 | 0 | 0 / 0 |
Kapsam: Genel Bakış, Genel Bakış Mizanı, Vade Takip, Nakit Akış Projeksiyonu, Mutabakat, Ana Defter, Banka özeti, Alt Hesap Mizanı (bank/sub-trial), KDV Mahsup Fişi ön izlemesi (2026-11),
Cari Listesi, cari detay (en çok hareketli cari), Şüpheli Alacaklar, tahsilat takvimi (dues), Çekler ve Rapor Merkezi'nin 62 raporunun HEPSİ (Açık Faturalar, Alacak Yaşlandırma, Alt Hesap Mizanı, Cari Ekstre,
Cari Mizanı, Hesap Mizanı, KDV Özeti, POS Satış / Komisyon / Ödeme Takvimi, Banka POS Hareketleri, Yevmiye … — tam liste esd-tablo.txt), 01.01–31.12.2026. Hız bölümündeki devirli okumalar da
özetleriyle eski = yeni (devirli 8 yol). SINIR: 100 bin veride içe aktarılmış kart yok — O1'in istisnası (sınıf (a) kilitli dönem) bu veride oluşmaz; sınıf (a) / (b) farkı O1 TABLOSU'nda (küçük gerçek veri).


## GÖÇ
Bu turda göç YOK (yeni sütun / tablo yok). Göç 60 / 63 tablolarının kendisi değişmedi; yalnız sıfırlama listesine girdi.

## MUHASEBE SÜRÜCÜSÜ (taban ↔ bu tur)
Red farkı 14 ↔ 14, ÖLÇÜLEMEDİ 417 ↔ 417, SUSMA 22 ↔ 22, başarısız 80 ↔ 80, atlanan 222 ↔ 222, senaryo senaryo öz denetim satırı farkı 0 (iki TZ) — KÂHİN KARŞILAŞTIRMASI tablosu.

## YENİ BULGU (O1 sırasında; bu turun değişikliğinden BAĞIMSIZ — tabanda AYNI, iki TZ; kanıt docs/kanit/2026-12-04/d4a13-o1/bulgu-a/)
Veri: sınıf (a) dosyası (v2.4.9'un gerçek koduyla yüklenip kilitlenmiş, v2.5.1'den geçmiş). Devir ön denetimi 'Kural Değişikliği Farkı' ile durur (S-3 = A — doğru). Kullanıcı önerilen
yolu izleyip Kural Farkı Düzeltme Fişi'ni yazınca (200, Fiş 2026-000001; Mutabakat yeşil) devrin KURU KOŞUSU durur — ileti AYNEN:
  başlık "Devir Denetimi Tutmadı"; ne oldu "Hazırlanan kopyalarda devrin denetimi tutmadı: Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır, Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri
  (Hesap, Alt Hesap, Cari) ve Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı). İlk 2 fark: 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 1.800,00 TL,
  bulunan alacak yönünde 4.200,00 TL; 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 4.200,00 TL, bulunan alacak yönünde 1.800,00 TL."
  (betik yalnız başlık ve ne oldu alanını yazdı — neden / ne yapmalı / nereye alanları OKUNMADI → DOĞRULANMADI.)
Okuma: 519'da iki fark birbirinin AYNASI (1.800 ↔ 4.200) — büyük olasılıkla iki karşılaştırma tarafı (devirli / devirsiz kopya) Kural Farkı Düzeltme Fişi'nin 519 satırını farklı alt hesaba /
cariye bağlıyor; kök neden ARANMADI (kod yok; plan-reader / apply / ledger-rule-shift bu turun sınırında değil). Kullanıcıya etkisi: 2.4.9'da kilitlenmiş ve kilitten sonra Excel kartı yüklenmiş
dosya, önerilen düzeltmeden sonra da devredilemez; iletideki 'Hazırlanan kopyalarda … 6 / 7 Sınıfı Sıfır …' cümlesi teknik (DEVİR NEDEN DURDU kuralının 'ne yapmalı' kısmı bu iletide
okunmadı). Sınıflama: ORTA (devir durur; veri bozulmaz). → D4a TUR 14 (yeniden üretim betiği hazır: bulgu-a.sh + devir-a-bulgu.mjs).

## KULLANICIYA SORULMALI
Yeni soru YOK. (X'te S3 seçilirse — S-D4A11-2 = A'nın öbür seçeneği — ders 43 gereği kullanıcıya sorulur.)

## BAŞ MİMAR KARARI GEREKİYOR
1. X dosya sınırı: S1 (öneri — ayrı tur, sınır 8–10 dosyaya genişler, kâhin bakımı + dar kontrol) / S2 ('pos-bekleyen' durdurması 2.5.2'de kalır, X sonraki sürüme) / S3 (ders 43 — kullanıcıya).
2. O1 iki yükleyici dosyası (server/lib/account-lines.mjs, server/routes/plans.mjs) görev metninin YAZAR listesinde açıkça YOK (YAZILMAZ listesinde de yok): `pinnedOld` işaretini kartı kuran
   yükleyici koymadan lib/accounts.mjs kartın eski kurallı olup olmadığını bilemez (accountLedger kartı parametre olarak alır, deposuz). Değişiklik dar (işaret alanı; içe aktarılmış kart yoksa
   sorgu yok). Onay ya da başka yer kararı.
3. YENİ BULGU'nun yönlendirmesi (D4a TUR 14 önerisi; sınıf (a) dosyası 2.5.1 kullanıcılarında gerçek olabilir — v2.4.9'da kilit + sonra Excel yükleme).
4. Mutabakat önerisi `party:accounts-at-lock` (O1 değerlendirmesi) — integrity.mjs bu turda YAZILMAZ; hangi tura.

## SONRAKİ SÜRÜME (20.11 kuralı)
- M4 (ledgerPlansOf işaretlemez) YAŞADI — iki sondada gözlenebilir program farkı bulunamadı (MUTANT TABLOSU altı); eksik test arayışı.
- 100 bin veride içe aktarılmış kartlı (Excel) ölçek verisi yok — ölçüm düzeneğine eklenmeli.

## DOĞRULANMADI
- O2 iki şirkette (şirket 002 devirli + sıfırlama).
- O1 sınıf (a) devirli (YENİ BULGU yüzünden devir koşulamıyor).
- O1 100 bin ölçekte (içe aktarılmış kart yok).
- YENİ BULGU iletisinin neden / ne yapmalı / nereye alanları; kök neden.

## DENENEN / DENENMEYEN
DENENEN: O1 (sınıf (a) / (b), devirli (b), iki TZ, v2.4.9 → v2.5.1 gerçek kod verisi), O2 (iki kip, kesinti, geri yükleme, devirsiz, iki TZ), kaynak kapsam testi, mutasyon (7 mutant iki TZ),
kâhin cari / defter / sürücü (taban ↔ yeni, iki TZ), komşu 33 dosya iki TZ, tam npm test 4 parça UTC, hız 100 bin (iki sıra + dönüşümlü), devirsiz eşdeğerlik 100 bin, kuru birleşim.
Dersler: 2 (sayılar çıktıdan), 4, 5 (kâhin değişmedi), 6, 7 (eski kod kırmızısı + mutasyon), 10 (komşu + şema kapısı + geri yükleme), 13 (sahte saat), 17 (eski sürüm gerçek verisi), 23 (eski kod
ayrı kopyada), 24 (disk ≥ 5 GB), 25, 33 (dosya adları), 36, 41 (tam test), 47 / 52 / 53 (hız; özel kilit; yük), 54, 55 (süre sınırı aşan kâhin adımı yeniden), 58 (kaynak tarayıcılar), 59 (tablo).
DENENMEYEN: İş 2 (X), İş 3 (Sırayla Mahsup Et — ekran), İş S, İş V; ekran yürüyüşü ve ekran görüntüsü (ekrana dokunulmadı; değişen davranış Cari Mizanı / Ekstre / kart sayılarında — ana oturum
yürüyüşünde 2.4.9 → 2.5.1 sınıf (a) dosyasıyla Cari Mizanı 30.06 ve kart açılış günü okunmalı); Windows / CI (çalışma dalına ajan göndermez); e2e (yeni senaryo yok; değişen ekran kodu yok).

## CI LİSTESİNE EKLENECEK
Yeni e2e YOK. Yeni birim testleri (test/devir-d4a13-o1, -o2, -sifirla-kapsam) package.json "test" kümesine kendiliğinden girer (tam testte sayıldı).

## KILAVUZ
Gerekmez (davranış 2.5.1'e döner — O1; sıfırlama zaten 'bütün hareketler' diye anlatılıyor — O2).

## DEVİR NEDEN DURDU
Eklenen / değişen / kaldırılan neden YOK. 'pos-bekleyen' AYNEN (X bölümünde). Sıfırlama kesintisinden sonra ≤ K yazımının 409 'devir-closed' iletisi DEĞİŞMEDİ. YENİ BULGU'daki ileti mevcut iletidir
(AYNEN yukarıda) — 'Hazırlanan kopyalarda …' cümlesinin açık Türkçe olmadığı D4a TUR 14'e not.

## SONRAKİ DEVİR TURUNA (D4a TUR 14)
X (baş mimar kararına göre), İş 3 (Sırayla Mahsup Et), İş S, İş V, YENİ BULGU (sınıf (a) + Kural Farkı Düzeltme Fişi → kuru koşu 519 ayna farkı), kâhin bakım girdileri (O1 sınıf (a) kuralı;
O2 devirli sıfırlama senaryosu), O2 iki şirket doğrulaması.

## D4c TUR 2 / D5 TUR 2 GÖREV METNİNE
- D4c TUR 2: X.4 (6) Devri Yenile × bekleyen POS (X girmediği için bugün devir durur — not AYNEN sürer); devirli dosyada sıfırlamadan sonra Devri Geri Al / Yenile (sıfırlama iki açılış tablosunu
  artık siliyor — geri alma yedeği iki tabloyu geri getiriyor mu: o2 testinin geri yükleme satırı zorunlu yedekten 1 + 1 AYNEN döndüğünü gösterdi; Devri Geri Al ayrıca denenmeli).
- D5 TUR 2: sınıf (a) dosyasında Cari Mizanı / Cari Ekstre ekranı (kilitli dönemde 'Açılış' satırı YOK, kart açılışı yükleme günü) ekran yürüyüşünde okunmalı; YENİ BULGU iletisinin ekrandaki hâli.

## KİLİT 4b-2 İLE KESİŞİM
- obligation-input.mjs (KİLİT 4b-2 dosyası; YAZILMADI) kartları `own.ledgerPlansByAccount()` ile alır → `pinnedOld` alanı TYK girdisine gelir; sınıf (a) kartında TYK satırları kilitli dönemde Ana
  Defter'le aynı yerde (komşu testleri tyk-kapanis, obligation-input, mi2-kuyruk yeşil).
- plan-reader 653 (devir) `ledgerLines` üzerinden aynı işareti okur.
- server/app.mjs ve test/devir-d4a4-kilit-istisna.test.mjs iki dalda da değişti — metin çakışması yok (KURU BİRLEŞİM, İLERLEME'de).

## COMMIT LİSTESİ (taban 7a2b6adc8 → uç; hepsi claude/ajan-252-d4a13'te)
- 7854332fd D4a TUR 13: İş 0 — O1 / O2 yeniden üretimi ve kısa tasarım notu
- 117edb0d5 D4a TUR 13: O1 — 2.4.9'da kilitlenmiş dönemin Excel kartı cari tarafta yükleme gününde (S-DKA611-1 = A)
- a1307f87d D4a TUR 13: O2 — Şirket Verisini Sıfırla devrin iki açılış tablosunu da siler (göç 60 / 63)
- 996be5eb7 D4a TUR 13: rapor taslağı (İş 0, O1, O2)
- c8c4ec906 D4a TUR 13: O2 — sıfırlama kapsamı kaynak denetimi (B sınıfı tablolar)
- c96605ea3 D4a TUR 13: rapor taslağı — X DUR (dosya sınırı), O1 / O2 Mutabakat değerlendirmesi, kuru birleşim
- 86d45c3d6 D4a TUR 13: sıfırlama kapsamı testi — ledger_snapshots kendi silme işlevinde (yorum satırı sayılmaz); kanıt iki TZ
- 9c8ecb9a8 D4a TUR 13: mutasyon UTC kanıtı, M4 sondası, kâhin defter (yeni) iki TZ, rapor ilerlemesi
- 9493321a6 D4a TUR 13: rapor taslağı — O1 / O2 / DERS 59 / mutant tabloları
- f4a53cbe0 Kanıt: D4a TUR 13 mutasyon Europe/Istanbul (7 mutant; M4 yaşadı, öbürleri öldü)
- 6942d734c Kanıt: D4a TUR 13 komşu testleri iki TZ (33 dosya, 292 / 292) + dosya başına sayım
- 47d900f00 Kanıt: D4a TUR 13 kâhin (yeni) — cari 29.777 / 29.777, defter 187 / 187, sürücü 10.154 / 10.456 (80 başarısız; taban karşılaştırması sürüyor) iki TZ
- 778e9e19e D4a TUR 13: rapor taslağı — TARAMA
- 996872a3a Kanıt: D4a TUR 13 tam npm test parça 1 / 4 (UTC, 200 dosya, 1.883 / 1.883)
- cbb10f031 Kanıt: D4a TUR 13 kâhin (taban) defter + sürücü iki TZ; sürücü taban ↔ yeni senaryo farkı 0 (iki TZ)
- b005b0a7f Kanıt: D4a TUR 13 tam npm test parça 2 / 4 (UTC, 201 dosya, 1.659 / 1.659)
- ef4e4c44f Kanıt: D4a TUR 13 kâhin (taban) cari iki TZ + taban ↔ yeni karşılaştırma (cari / defter / sürücü 0 fark)
- 6809614c5 Kanıt: D4a TUR 13 tam npm test parça 3 / 4 (UTC, 201 dosya, 2.032 / 2.032)
- 9a98bbe96 D4a TUR 13: rapor taslağı — KOMŞU ve KÂHİN tabloları
- 419b2221d Kanıt: D4a TUR 13 tam npm test parça 4 / 4 (UTC, 201 dosya, 1.695 / 1.695) — toplam 803 dosya 7.269 / 7.269
- 5739f9ed6 D4a TUR 13: rapor taslağı — kuru birleşim güncel uçlarla (çakışmasız), süren koşu hız İstanbul
- 8f2f7cb21 Kanıt: D4a TUR 13 hız 100 bin (UTC eski önce, İstanbul yeni önce; bütün ölçümler GEÇERLİ, yük < 2) — devirsiz özet eski = yeni; devirli sıfırlamada göç 60 taban 1 → yeni 0
- 700f6d51d Kanıt: D4a TUR 13 hız ek — aynı devirli 100 bin kopyada eski / yeni dönüşümlü (ABBAAB, iki TZ): bütün yollar ±12 içinde, işaret karışık, özet eski = yeni (sıra etkisi; kötüleşme yok)
- f5e19dc18 Kanıt: D4a TUR 13 — koşu betiği kos.sh ve 100 bin veride içe aktarılmış kart sayımı (0)
- (bu raporun son commit'i — dal ucunda)
Dal ucu: bu raporun commit'i (karması teslim iletisinde; `git ls-remote origin claude/ajan-252-d4a13` ile gönderimden sonra okundu).
Temizlik: /dev/shm/d4a13-eski (taban kopyası, `git worktree remove`), /dev/shm/d4a13-tmp ve ölçüm kopyaları (/dev/shm/d4a13-veri) kaldırıldı; not defteri betikleri SAKLANDI.

## ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (betikler depoda .txt olarak; not defteri kopyaları /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/d4a13/)
- Yeni testler iki TZ: `bash scratchpad/d4a13/kos.sh <kök> <kanıt klasörü> yeni test/devir-d4a13-o1.test.mjs test/devir-d4a13-o2.test.mjs test/devir-d4a13-sifirla-kapsam.test.mjs test/devir-d4a12-is5.test.mjs test/devir-d4a4-kilit-istisna.test.mjs`
  (kos.sh: iki TZ, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, kanit.mjs kos, yuk-kilit; kopyası docs/kanit/2026-12-04/d4a13-o1/kos.sh.txt). Eski kod kırmızısı: aynı komut `git worktree add --detach <yer> t252-d4a13-taban`
  kopyasında yeni test dosyalarıyla (ders 51 gerekmez — testler yeni).
- Komşu: docs/kanit/2026-12-04/d4a13-komsu/komsu13.sh.txt (liste liste.txt; sayım komsu-say.py.txt).
- Kâhin: docs/kanit/2026-12-04/d4a13-kahin/betik/kahin13.sh (taban ↔ yeni) + kahin-karsi13.sh + surucu-say13.py.txt.
- Mutasyon: docs/kanit/2026-12-04/d4a13-mutasyon/betik/mut13.py (UTC) ve mut13-tz.py (İstanbul).
- Tam test: docs/kanit/2026-12-04/d4a13-tam/tam13.sh.txt (tam-liste.txt; 4 parça).
- Hız: `flock -x -w 3600 scratchpad/olcum.lock bash d4a13-hiz/hiz13.sh.txt UTC eski-once` ve `… Europe/Istanbul yeni-once`; ek `… ab13.sh.txt`; eşdeğerlik `bash scratchpad/yuk-kilit.sh bash esd13.sh.txt`.
- YENİ BULGU: docs/kanit/2026-12-04/d4a13-o1/bulgu-a/bulgu-a.sh (ROOT + SRC ile devir-a-bulgu.mjs).
