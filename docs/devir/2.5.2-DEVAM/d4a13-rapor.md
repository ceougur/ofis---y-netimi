# D4a TUR 13 — RAPOR (TASLAK — adım adım yazılıyor)

Taban t252-d4a13-taban = 7a2b6adc8. Yedek dalı claude/ajan-252-d4a13.

## İLERLEME
- İş 0: 7854332fd (tasarım notu d4a13-tasarim.md + yeniden üretim kanıtı d4a13-is0/).
- O1: 117edb0d5 — test/devir-d4a13-o1.test.mjs iki TZ 3 / 3; taban 2 / 3 (sınıf (a) 30.06 Cari Mizanı 600 / 1.800 ↔ beklenen 0 / 2.400).
- O2: a1307f87d — test/devir-d4a13-o2.test.mjs + iki komşu iki TZ 17 / 17; taban 1 / 4 (iki tablo 1 + 1, 336 / 519, KDV 1, yevmiye 2).
- O2 Mutabakat değerlendirmesi → kaynak denetimi testi c8c4ec906 (test/devir-d4a13-sifirla-kapsam.test.mjs).
- YENİ BULGU (O1 sırasında): sınıf (a) dosyasında Kural Farkı Düzeltme Fişi'nden sonra devir kuru koşusu 'Devir Denetimi Tutmadı' (519 beklenen 1.800 ↔ bulunan 4.200) — taban ile
  AYNI, iki TZ (kanıt d4a13-o1/bulgu-a/).
- İş 2 (X): DUR — BAŞ MİMAR KARARI GEREKİYOR (dosya sınırı; aşağıda). KOD YAZILMADI.
- İş 3, İş S, İş V: YAPILMADI → SONRAKİ DEVİR TURUNA (D4a TUR 14) — görev metninin 'zaman yetmezse' kuralı (X'in DUR'u + zorunlu kanıt 6–9 önce).
- Kuru birleşim (21:0x UTC): çalışma dalı c1ae77592 ve KİLİT 4b-2 de524e421 ile `git merge-tree --write-tree` ÇAKIŞMASIZ (801b49de4 / b2af73111); KİLİT 4b-2 ile ortak dosya YOK.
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
- SÜREN KOŞU (23:17 UTC): hız Europe/Istanbul (yeni önce) — ölçüm kilidinde (betik scratchpad d4a13/betik/hiz13.sh; kanıt docs/kanit/2026-12-04/d4a13-hiz/ bitince).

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
