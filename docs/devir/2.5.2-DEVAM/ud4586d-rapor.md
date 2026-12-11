# ud4586d — rapor

Taban e8f58a955; görev metni docs/devir/2.5.2-DEVAM/ud4586d-istem.txt (c265affb7). Ortam (başlangıç): 4 çekirdek, yük 3,30, bellek boş ~13 GB (kullanılabilir), disk boş 29 GB.

## SÜREN KOŞU
- ud4586d-is3-p1 BİTTİ: 29 dosya 324 / 324 GEÇTİ (~2 dk); ud4586d-tarayici (ders 58, beş kaynak tarayıcı) 73 / 73 GEÇTİ
- ud4586d-is3-p2 BİTTİ: 58 dosya 594 / 594 GEÇTİ (~2,4 dk); ud4586d-is3-p3 BİTTİ: 58 dosya 682 / 682 GEÇTİ (~5,3 dk) — İş 3 listesinin TAMAMI (145 test dosyası + ud4586b/c/d) koşuldu
- ud4586d-mut-n1..n4 BİTTİ (aşağıda İŞ 4). SÜREN KOŞU YOK.

## ANA YANIT (kod 69e9bd3b3, test 32acfe086; koşular 3fd2ff0e0 = kod + belge)
### B2 / K2 — her kilit eyleminde önce (e8f58a955) → sonra; sütunlar kart Toplam/Ödenen/Kalan · açık taksit · F · D · bakiye · gecikmiş (TL); UTC ve Europe/Istanbul AYNI
| Veri · eylem | önce (e8f58a955) | sonra (yeni) |
|---|---|---|
| B2 kilitli 31.12 | 900/900/0 · yok · 0 · 700 · 700 · 700 | AYNI |
| B2 kilit kaldır | 900/300/600 · 01.03 + 01.04 · 600 · 100 · 700 · 100 | 300/300/0 · yok · 0 · 700 · 700 · 700 |
| B2 30.11'e geri al | 900/300/600 · 01.03 + 01.04 · 600 · 100 · 700 · 100 | 300/300/0 · yok · 0 · 700 · 700 · 700 |
| B2 kaldır → kapat → aynı veriyle aç | 900/300/600 · … · 100 (açılış düzeltmiyor) | 300/300/0 · yok · 0 · 700 · 700 · 700 |
| B2 kaldır → 31.12'ye yeniden koy | 900/900/0 · yok · 0 · 700 · 700 · 700 | AYNI ((i) tuttu) |
| K2 kilitli 31.12 | 900/600/300 · 01.04 · 300 · 1.000 · 1.300 · 1.000 | AYNI |
| K2 kilit kaldır | 900/300/600 · 01.03 + 01.04 · 600 · 700 · 1.300 · 700 | 600/300/300 · 01.04 · 300 · 1.000 · 1.300 · 1.000 |
| K2 30.11'e geri al | 900/300/600 · 01.03 + 01.04 · 600 · 700 · 1.300 · 700 | 600/300/300 · 01.04 · 300 · 1.000 · 1.300 · 1.000 |
| K2 kaldır → kapat → aç | 900/300/600 · … · 700 | 600/300/300 · 01.04 · 300 · 1.000 · 1.300 · 1.000 |
| K2 kaldır → 31.12'ye yeniden koy | 900/600/300 · 01.04 · 300 · 1.000 · 1.300 · 1.000 | AYNI ((i) tuttu) |
Sayılar görev metninin BEKLENEN SAYILAR'ıyla birebir (sonra = 2.5.1; önce = BEKLENEN NEDEN).

### Kök neden (kodda doğrulandı)
Kartın hedefi `ownTarget` → `lockKept` → `lockKeptReturns` GÜNCEL kilide bakar (bondLockNow); tek borç sırasındaki uzantı da öyle. Ama kartın taksit satırları yalnız `ownCard` çağrılınca kurulur (iade yaz / Düzenle / İptal, karttaki tahsilat değişimi); kilidi yazan iki yol (PUT period-lock, fişlerin postAll lockThrough) çağırmıyordu → kilit kalkınca uzantı durur, kart 900'de kalır, iki taksit açık görünür, iade en eski başka borcu kapatır. Açılış onarımı `repairOwnCards` yalnız GERİ ÖDEMELİ iadesi olan kartlara bakar (`refunds > 0` değilse atlar) — bu kurguda hiç denemiyordu.

### İki çağrı ve işlem bütünlüğü
- `relockOwnCards` (routes/invoices.mjs): TEK sorgu — etkin, kartlı (kart silinmemiş) ve en az bir etkin İŞARETLİ (`payment_json.lockAwareReturn` JSON true; `CASE WHEN json_valid`) satış iadesi olan faturalar; her biri için MEVCUT `ownCard` (shrinkPlan / growForInvoice), tek `store.tx` (iç içe → SAVEPOINT). Kilit değişiminde fatura başına iş yalnız bu adaylarda: aday başına bir `ownCard` (coverState + lockKeptReturns + gerekirse bir kart yazımı); işaretsiz iadeli ya da iadesiz fatura okunmaz. (Ölçüm YOK.)
- routes/ledger.mjs `relockCards(user, previous, next)`: kilit değişmediyse iş yok; PUT period-lock'un `store.tx` bloğunda `period.setLock` + `snapshots.lockChanged`'den SONRA ve `createLedgerVouchers({ onLockChanged })` geri çağrısında (postAll lockThrough, aynı işlem) — kart yazımı düşerse kilit de geri alınır (ayrışma yok). `invoices` modülü ledger'a app.mjs'teki `{ ...context }` yayılımıyla zaten geliyordu (context.invoices önce kurulur) — kayıt satırı değişmedi.
- app.mjs açılış: `repairOwnCards`'tan hemen sonra, aynı `openRepairs` koşulu, kendi try/catch'i (`context.ownCardRelock`).
- Kilidi yazan ve bu işleve BAĞLANMAYAN yollar (dosya sınırı dışı — BAŞ MİMAR): lib/devir/apply.mjs `period.setLock` (devir uygulama / Devri Geri Al / yenileme) ve app.mjs ~1522 devir tabanı onarımı; bunlarda kart bir sonraki açılışta ya da sonraki kilit değişiminde kurulur.

### Yeniden konma
`ownCard`'ın mevcut büyütme dalı kartı kilitteki hâline döndürdü (B2 300 → 900/900/0; K2 600 → 900/600/300) — yeni büyütme kodu yok; (ii) gerekmedi. Test (e) iki TZ yeşil (çift sayım / hayalet yok: Ödenen + Kalan = Toplam, F = Kalan).

### Devirli dosyada kilit zinciri (yalnız koddan)
`assertUnlockAllowed` → `devirLockBlock` kilidin devir tabanı K'nin altına inmesini reddediyor (409 devir-base-lock) → K ve öncesindeki faturaya bağlı işaretli iade kilit kuralında kalır; bu düzeltme orada kartı değiştirmez (denenmedi).

### Testler (kanıt docs/kanit/2026-12-11/ud4586d-*)
| Koşu | Kod | Sonuç |
|---|---|---|
| ud4586d-yeni-utc / -yeni-ist | yeni | 9 / 9 GEÇTİ (iki TZ) |
| ud4586d-eski-utc / -eski-ist | e8f58a955 (ayrı kopya, yalnız yeni test) | 3 geçti / 6 kırmızı — (a) (b) (c)×2 (d)×2 kırmızı, ileti BEKLENEN NEDEN (yukarıdaki 'önce' sayıları); (e)×2 ve (f) yeşil — beklendiği gibi |
| ud4586d-bc-utc / -bc-ist | yeni; ud4586b + ud4586c DEĞİŞTİRİLMEDEN | 41 / 43 — KABUL TUTMADI (aşağıda) |
DERS 59 (hangi yanlış kod geçerdi): (a)/(b) kurmayan → F 600 (kırmızı); (c) yalnız kaldırmada kuran → kırmızı; (d) açılışta kartı bozan → kırmızı; (e) yeniden konmada kurmayan → kart 300 kalır (kırmızı); (f) işaretsizi aday alan → elle büyütülmüş işaretsiz kartı küçültür (kırmızı).

### KABUL TUTMADI — BAŞ MİMAR KARARI GEREKİYOR (ders 28 / 40: mevcut testin beklentisi / kurgusu değiştirilmedi, DURDUM)
ud4586b'nin (g3) ve (g4)'ü iki TZ'de kırmızı, NEDEN (iletisi okundu): kilit kaldırılınca / 30.11'e geri alınınca kart artık HEMEN 300/300/0 (ödenmiş) — testin sonraki adımı karta 12.01 tahsilatı 100 yazmak; program `409 plan-paid` "Bu kart ödendi (kalan 0,00 TL); yeni tahsilat yazılmaz" ile reddediyor. Testin kurgusu hayalete dayanıyordu (kart 900/300/600 kalırsa tahsilat yazılabiliyor, düzenleme kartı ancak o zaman kuruyordu). Para sayısı gerilemesi DEĞİL: aynı veride kilit kaldırılınca sayılar (g3/g4'ün kural düşer beklentisinin 50 TL'siz hâli) B2 kilitsiz = 300/300/0, D 700, gecikmiş 700 — 2.5.1 ile aynı ve bu turun (a)/(c) testi bunu iddia ediyor. Öneri: (g3)/(g4)'ün kurgusu ana oturumca güncellenir (ör. tahsilat adımı kaldırılır ve beklenen B2_KILITSIZ olur, ya da tahsilat kilit kaldırılmadan ÖNCE yazılır) — mevcut test dosyası yasak olduğu için yazmadım. Öbür 41 test (ud4586b'nin kalanı + ud4586c'nin tamamı) iki TZ yeşil.

## İŞ 3 — değişen alanın mevcut testleri (UTC)
Liste: `git grep -l -E "period-lock|repairOwnCards|ownCardRepair" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'` → 185 yol; bunların 145'i `.test.mjs` (ud4586b/c/d hariç; kalanlar yardımcı / ölçüm betiği / veri dosyası — koşulmadı). Üç parça, hepsi koşuldu (~10 dk toplam):
| Parça | Kapsam | Sonuç |
|---|---|---|
| ud4586d-is3-p1 | doğrudan komşular (kilit*, iade-kart, kta2-*, açılış onarımı, fiş defteri lockThrough, donmuş defter kilit ucu, tyk-kilit-taksitli …) 29 dosya | 324 / 324 GEÇTİ |
| ud4586d-is3-p2 | kalanın ilk 58 dosyası | 594 / 594 GEÇTİ |
| ud4586d-is3-p3 | kalanın son 58 dosyası | 682 / 682 GEÇTİ |
| ud4586d-tarayici (ders 58) | lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci | 73 / 73 GEÇTİ |
Atlanan 0, iptal 0 (kanit.mjs hükmü). Mutabakat / güvenilirlik / e2e / ikinci TZ — görev gereği koşulmadı (ana oturum).

## İŞ 4 — mutasyon (UTC; ayrı kopya /root/destek-ortam/ud4586d/mut; yeni test + ud4586b + ud4586c, 52 test)
| Mutant | Değişiklik | Sonuç | Öldüren |
|---|---|---|---|
| n1 | kilit değişince yeniden kurma yok (relockCards hemen döner) | ÖLDÜ (6 kırmızı) | (a), (b), (c) B2/K2, (d) B2/K2 |
| n2 | yalnız kilit KALDIRILINCA kurar | ÖLDÜ | (c) B2/K2 (30.11 geri alma), (e) B2/K2 |
| n3 | yeniden konmada / ileri almada kurmaz | ÖLDÜ | (e) B2/K2 (kart 300 kalır) |
| n4 | aday seçimi işaretsiz iadeleri de kapsar | ÖLDÜ | (f) — elle büyütülmüş işaretsiz kart küçültüldü |
Not: ud4586b (g3)/(g4) mutasyonsuz kodda da kırmızı (ANA YANIT'taki kurgu sorunu) — mutantların ölümü yalnız yeni dosyanın testlerinden sayıldı; n1'de g3/g4 YEŞİL (eski davranış), n2'de g4 yeşil.

## Kabul durumu
- ANA YANIT: (a)–(f) iki TZ 9/9 YEŞİL ✔; eski kopyada (a)–(d) beklenen nedenle KIRMIZI, (e)/(f) YEŞİL ✔; ud4586b + ud4586c iki TZ 43/43 ✘ — 41/43 (g3/g4 kurgu; BAŞ MİMAR KARARI GEREKİYOR, yukarıda).
- İş 3 YEŞİL (tamamı) ✔; İş 4 dört mutant ÖLDÜ ✔.
- `git diff e8f58a955 --stat -- server test`: server/app.mjs, server/routes/invoices.mjs, server/routes/ledger.mjs, test/ud4586d-kilit-degisimi-252.test.mjs — DOSYA SINIRI içinde (ledger.mjs'te iki çağrı yeri + `invoices` parametresi + küçük yardımcı; app.mjs yalnız açılış çağrısı).

## BAŞ MİMAR KARARI GEREKİYOR
1. ud4586b (g3)/(g4) kurgusu (yukarıda; öneri: tahsilat adımı kilit kaldırılmadan önceye alınır ya da kaldırılıp beklenen B2_KILITSIZ yapılır). Program doğru (KS35-1 = A).
2. Kilidi yazan devir yolları (lib/devir/apply.mjs `period.setLock` — devir uygulama, Devri Geri Al, yenileme; app.mjs ~1522 devir tabanı onarımı) `relockOwnCards`'ı çağırmıyor (dosya sınırı); işaretli iadesi olan kartın bu yollardaki kilit değişiminden sonra kurulması bir sonraki açılışa ya da sonraki Dönem Kilidi değişimine kalır. Devirli dosyada kilit K'nin altına inemediği için etkisi dar görünüyor — doğrulanmadı.

## DENENMEYEN (görev gereği ana oturum / aday kapısı)
Fişlerin toplu kaydındaki kilit yolu (postAll lockThrough) için ayrı test; x1 / iki faturalı kapsam / iade Düzenle-İptal kurguları; eski yapımın verisiyle açılış; v2.5.1 karşılaştırması; devirli dosya; mutabakat / güvenilirlik tohumları; kâhin / sürücü; gerçek veri; hız ölçümü (kilit değişiminde aday başına bir ownCard — ölçülmedi); ekran yürüyüşü; İş 3 ve mutasyon Europe/Istanbul'da; Windows (CI).

## Gördüğüm başka sorunlar (tek satır; kovalanmadı)
- yok (ud4586b g3/g4 ve devir yolları yukarıda).

## Kılavuz metni önerisi
Yok (davranış değişikliği kullanıcıya görünen yeni adım getirmiyor: Dönem Kilidi kaldırılınca / geri alınınca kartlar kendiliğinden güncellenir).

## Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && git log --oneline -1   # yedek dalı claude/ajan-252-ud4586d
TZ=UTC             TMPDIR=<tmp> HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos ud4586d-yk-utc -- node --test --test-reporter=tap test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs
TZ=Europe/Istanbul ... (aynı)
# eski kod kırmızısı: git worktree add --detach <eski> e8f58a955 && cp test/ud4586d-kilit-degisimi-252.test.mjs <eski>/test/ && (cd <eski> && TZ=UTC node --test test/ud4586d-kilit-degisimi-252.test.mjs)  → 3 geçti / 6 kırmızı
# mutantlar: python3 -I <betik> <kopya> n1|n2|n3|n4 (betik scratchpad/mutasyon.py; tanım yukarıdaki tabloda)
```
