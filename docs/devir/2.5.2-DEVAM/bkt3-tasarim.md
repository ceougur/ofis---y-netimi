# BKT-3 küçük tur (2.5.2 birleşik küçük tur 3) — tasarım notu ve "NASIL BOZULUR?" listesi

Görev metni: `docs/devir/2.5.2-DEVAM/bkt3-istem.txt` (taban `t252-bkt3-taban` = 01c8a75d4; ürün kodu d2d4ae1ad = BKT-2 birleşimi + yalnız belge commit'leri — doğrulandı:
d2d4ae1ad..taban yalnız `docs/`). Bu not koddan ÖNCE yazıldı; testler buradan çıkar. Para, defter, kasa, banka yazımı, tek borç sırası, devir, kilit DEĞİŞMEZ.
Kâhin model dosyaları okunmadı, `test/bagimsiz/**` yazılmaz.

## 1. S-BKT2-1 = A — Cari Listesi'nin Tahsilat'ı Excel açılışını (Önceden Ödenen) İÇERİR

Karar (AYNEN, iş listesi D 03.12.2026 11:15 UTC): "Cari Listesi de S-GRT-1 = A ile aynı kurala geçer — cari başına Tahsilat sütunu ve Tahsilat kartı Excel'den gelen
açılışı (Önceden Ödenen) İÇERİR (örnekte 300 → 600), yalnız açılışı olan cari 'Bu Dönemde Ödeme Yapanlar' süzgecinde görünür, Grup Özeti satırı = süzülmüş Liste kartı".

Bugün (koddan, `server/routes/accounts.mjs`):
- `list()` carinin dönem tahsilatını `collectionsByAccount` (lib/account-collections.mjs) ile okur; `collected.total` = beş yol + Diğer (açılış HARİÇ), `collected.opening` ayrı.
  Kart (`totals.collected`), "Tahsilat · N cari" (`collectedCount` — yalnız `total > 0`), "Bu Dönemde Ödeme Yapanlar" (`paid` — yalnız `total > 0`), PDF satırı / özeti, Excel
  satırı / TOPLAM bu `total`'ı okur.
- `groupSummary()` `list()`'i bir kez koşar ve BKT-2 (S-GRT-1 = A) ile satır / alt grup / TOPLAM'da `total + opening` yapar (`withOpening`), "N cari"yi kendi süzgeciyle sayar.
  Ama `paid` süzgeci `list()` içinde açılış-yalnız cariyi DÜŞÜRÜYOR → ORTA-2 (işaretli TOPLAM ≠ işaretsiz TOPLAM).

Tasarım — TEK KURAL TEK YERDE (ders 10; görev metni: "iki ayrı formül olmaz"):
- `lib/account-collections.mjs`'e YENİ yardımcı `withOpening(collected)`: `{ ...collected, total: total + opening }` (kuruşla). Mevcut `collectionsByAccount` / `toMoney` /
  `addCollected` / `periodOf` ANLAMI DEĞİŞMEZ (`total` açılış hariç kalır — Cari Bazında Tahsilat, Taksit Tahsilatları, grup raporu ve öbür çağıranlar `git grep` ile yalnız
  routes/accounts.mjs; rapor tarafı kendi hesabını yapar).
- `list()` cari başına `collected = withOpening(collectionsByAccount(...).get(id) || boş)` — bundan sonra Liste satırı, kart, TOPLAM, "N cari", "Bu Dönemde Ödeme Yapanlar",
  PDF / Excel / Yazdır hepsi AYNI sayıyı okur (ekran = PDF = Excel). `opening` kırılım olarak kalır: Nakit + POS + Havale / EFT + Çek + Senet + Diğer + Önceden Ödenen = Tahsilat.
- `groupSummary()` kendi `withOpening`'ini ve kendi "N cari" sayacını BIRAKIR; `list()`'in sayılarını aynen toplar (yapı gereği Grup Özeti satırı = o gruba süzülmüş Liste
  kartı; işaretli / işaretsiz TOPLAM aynı — ORTA-2 kökten kapanır). Aynı ad (`withOpening`) BKT-2'nin yerel işlevinin yerini alır → iki formül kalmaz.
- Devir açılışı (devir_run dolu) `collectionsByAccount`'ta zaten dışarıda (S-UZ-1 = A) — DEĞİŞMEZ; `opening` yalnız Excel'den elle gelen açılış.
- Açılışın dönemi: `plan_entries.date` (Excel'den yükleme günü) dönem içindeyse — Cari Bazında Tahsilat'ın satır tarihi kuralı ve BKT-2'nin Grup Özeti'yle AYNI (ayrışma yok → soru yok).
- İstemci (`client/assets/hof-accounts.js`): Liste kartının ipucu "(tahsilata dahil)" (Grup Özeti ile aynı); hücre yorumu; Liste'nin öbür sütunları DEĞİŞMEZ.
- WhatsApp toplu gönderimi: "Bu Dönemde Ödeme Yapanlar" işaretliyken seçim YALNIZ ekrandaki listeden tek tek (BAŞ MİMAR KARARI 27.11 (5) — 'Tümüne WhatsApp' yok); aday
  listesi = süzülmüş Liste → yalnız açılışı olan cari de adaydır (kullanıcı kararının sonucu; sayıyla gösterilecek). Gönderim kodu DEĞİŞMEZ.

NASIL BOZULUR? (açılış × dönem × cari × süzgeç × çıktı × Tahsilat Dönemi)
| # | Durum | Beklenen (BKT-2 örneği: A Grubu › 1. Sınıf Excel Veli 1.200 / 4, Ödenen 300 + karttan 200 nakit; A Grubu Nakit Naci 100 bugün + 50 dün; Grupsuz Açılış Ayşe yalnız açılış 150; yükleme günü bugün) | Taban |
|---|---|---|---|
| 1 | Bugün, Tümü | Liste kartı 750 (önce 300), N cari 3 (önce 2); Veli satırı 500 (önce 200), Ayşe 150 (önce 0) | 300 / 2 |
| 2 | Bugün, A Grubu süzgeci | Liste kartı 600 = Grup Özeti A 600 = grup raporu 600 = Cari Bazında Tahsilat 600; Taksit Tahsilatları 500 DEĞİŞMEZ | Liste 300 |
| 3 | Bugün + Bu Dönemde Ödeme Yapanlar | Ayşe (yalnız açılış) listede; kart 750 / 3 cari = süzgeçsiz | Ayşe yok, 300 / 2 |
| 4 | Grup Özeti işaretli / işaretsiz (ORTA-2) | TOPLAM ve "N cari" ikisinde AYNI | işaretli 600 / 2, işaretsiz 750 / 3 |
| 5 | Dün / 01.01–19.10 (açılış dönem dışı) | açılış girmez; Naci 50 | aynı (50) |
| 6 | Bu Hafta / Bu Ay / Tarih Aralığı bugünü içeren | açılış girer (750 + 50 = 800) | 300 + 50 |
| 7 | Boş dönem | 0, N cari 0, "Önceden Ödenen" sütunu Excel'de 0 | aynı |
| 8 | Grupsuz / alt grup / Alt Grupsuz süzgeci | Liste kartı = Grup Özeti satırı (Tahsilat ve N cari) | Liste = satır − açılış |
| 9 | Pasif cari (Durum: Tümü / Pasif) / silinmiş cari | pasifin açılışı Tümü'nde sayılır; silinmiş carinin hiçbiri sayılmaz (collectionsByAccount `deleted_at`) | aynı kural, açılışsız |
| 10 | Aynı adlı iki cari (biri yalnız açılış, biri nakit) | iki ayrı satır, kimlikle; ikisi de "Ödeme Yapanlar"da | açılışlı olan yok |
| 11 | Devirli dosyada devir açılışı (devir_run dolu) | tahsilata GİRMEZ (S-UZ-1 = A): Liste = Grup Özeti = Cari Bazında Tahsilat | aynı |
| 12 | Bakiye süzgeci (Borçlu / Gecikmiş …) + arama | süzgeç önce, sonra tahsilat (bugünkü sıra); açılış dahil | — |
| 13 | Çıktı: ekran / PDF / Excel / Yazdır | satır Tahsilat ve TOPLAM aynı sayı; Excel'de kırılım sütunlarının toplamı = Tahsilat | PDF / Excel açılış hariç |
| 14 | Tahsilat Dönemi Yok | sütun / kart yok (bugünkü gibi) | aynı |
| 15 | Açılış iki kez katılır / hiç katılmaz (mutant) | TOPLAM = Σ satır = Σ kırılım | — |

## 2. ORTA-1 (GERİLEME, BKT-2 F2) — başarısız yükleme kaldığı yerden süren yeniden bağlanmada tazelenmiyor

Kök (koddan): BKT-2 F2 ile kaldığı yerden süren (`resumed`) yeniden bağlanmada ne `live:resync` yayılır ne de Anlık Durum / Takvim `live:hello`'da yeniden yükler (kazanç: sessiz
ofiste istek 0). Ama bir ekranın arka plan yenilemesi (canlı olayla tetiklenen) kısa kopuklukta BAŞARISIZ olursa olay zaten alınmıştır (imleç ilerledi) → yeniden bağlanma
`resumed` → hiçbir şey ekranı tazelemez. Anlık Durum kartının `load()` hatası (403 dışı) sessizce yutuluyor. Aynı kalıp: yenilemesini YALNIZ canlı olayla / `live:resync` /
`live:hello` ile yapan HER ekran (`git grep -n "live:hello\|live:resync"` → 13 dosya + `HOF.onLedger` ile bütün defter ekranları).

Tasarım — TEK YARDIMCI (ders 10; ekran ekran ayrı işaret yerine):
- `client/assets/hof-core.js` `sendApi` (bütün `HOF.api` istekleri buradan geçer): GET isteği ağ hatası / zaman aşımı / yarıda kesilen yanıt (durum 0) ya da 5xx ile düşerse
  `HOF.live.loadFailed(yol)`; GET başarılıysa `HOF.live.loadOk(yol)`. Çağıranın kendi iptali (`signal` — ör. yazarken eski aramanın kesilmesi) BAŞARISIZLIK SAYILMAZ; 4xx
  (403 yetkisizlik, 401 oturum, 400 / 404 / 409) SAYILMAZ (yeniden yüklemek düzeltmez; 403 kartın "yetkisiz" durumu).
- `client/assets/hof-live.js`: `stale` kümesi (anahtar = yolun `?` öncesi). `loadFailed` ekler, `loadOk` siler (başarılı yükleme işareti siler). `hello` geldiğinde: işaret varsa
  → küme boşaltılır ve TEK eşitleme (`live:resync`) yayılır (ekranların bugünkü, sunucu yeniden başlamasında da kullanılan toparlanma yolu — Anlık Durum, Takvim, Rapor Merkezi,
  Cari Listesi, sohbet, şirketler … hepsi onu dinliyor); işaret yoksa bugünkü gibi (`resumed` → hiçbir şey; değilse eşitleme). Böylece sessiz ofiste istek 0 KORUNUR (işaret
  yalnız başarısız yüklemede), kopukluktan sonra yalnız bir kez toparlanır.
- Anlık Durum'un `live:hello` dinleyicisi DEĞİŞMEZ (resumed → yalnız "canlı" çizilir); işaretliyse eşitleme onu da yeniden yükler (tek istek — `reloadSoon` birleştirir).
- Küme eşitlemeyle boşaltılır (kapanmış pencerenin yolu kalıp her planlı yenilemede eşitleme açmasın).
- F2'nin sunucu imleci ve `resumed` anlamı, `server/lib/events.mjs` DEĞİŞMEZ.

NASIL BOZULUR? (yükleme hatası × yeniden bağlanma nedeni × ekran)
| Yükleme | Yeniden bağlanma | Beklenen |
|---|---|---|
| başarısız (ağ / 5xx), olay alınmıştı | resumed | işaret var → eşitleme 1 → ekran tazelenir (Anlık Durum ₺500, Takvim, Liste, Rapor Merkezi) — taban: istek 0, eski sayı |
| başarısız, sonra başka olayla BAŞARILI yüklendi | resumed | işaret silindi → eşitleme 0, istek 0 |
| 403 (yetkisiz) | resumed | işaret yok → eşitleme 0 (kart yetkisiz kalır) |
| 401 / 400 / 404 / 409 | resumed | işaret yok |
| çağıranın iptali (signal) | resumed | işaret yok |
| hiç hata yok (sessiz ofis, 15 dk) | resumed ×3 | eşitleme 0, istek 0 (BKT-2 kabulü) |
| başarısız | resumed değil (geçmiş düştü) | eşitleme 1 (bugünkü gibi; işaret de silinir) |
| başarısız | sunucu yeniden başladı | eşitleme 1 (bugünkü gibi) |
| başarısız | şirket değişti (sayfa yeniden yüklenir) | yeni sayfa, küme boş |
| kopukken başka bilgisayarın kaydı | resumed | olay yeniden gelir (eski ve yeni yeşil) |
| bağlıyken 5xx (kopukluk yok) | sonraki planlı yenileme (≤ 5 dk) | eşitleme 1 (gecikmeli toparlanma) |

## 3. ORTA-2 kalıcı test
Grup Özeti'nde "Bu Dönemde Ödeme Yapanlar" işaretli TOPLAM = işaretsiz TOPLAM, "Tahsilat · N cari" ikisinde aynı (API iki TZ + ekran). Tabanda kırmızı (işaretli açılış-yalnız cari düşer).

## 4. Kılavuz
Yalnız Cari Listesi'nin Grup Özeti ve Tahsilat Dönemi maddelerinin Tahsilat cümlesi (BM-DKBKT2-1 (4) izni) + PDF üret / denetle.
