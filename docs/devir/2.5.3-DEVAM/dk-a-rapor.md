# DAR KONTROL A — 2.5.3 Dalga 0: P0 (artımlı Dönem Kilidi kart kurma) + P4b (devirli raporlar)

**SONUÇ (üç cümle):** P0'da ve P4b'de YÜKSEK / ORTA YOK; DÜŞÜK bulgu da yok.

P0'ın artımlı yolu, t253-taban'ın gerçek koduyla her durumda aynı sonucu verdi. Kart, kalan, bakiye ve kapama farkı 0, baştan kurmayla farkı da 0. Denenen durumlar:
- 14 tohum × 2 saat dilimi = 28 rastgele koşu (UTC tarafında 2.390 istek, 633 kilit değişimi).
- Eski sürüm verisi.
- Kapalıyken kilit değişimi.
- Aynı anda istekler.

P4b'nin üç düzeltmesi eski kodda beklenen nedenle kırmızı, yeni kodda devirsizle aynı:
- Açık Faturalar'da özgün tutar.
- Stok'ta Dönem Başı.
- Devirli cari silme.

Arşiv bozuk ya da yokken program 500 vermiyor, tasarımdaki gibi devredilen tutara düşüyor. Açıkta yalnız bir DOĞRULANMADI kuşkusu (açılış onarımı ↔ kirli cari) ve test dişiyle ilgili SONRAKİ SÜRÜME notları kaldı.

**Kapsam:**
- Birleşik sınama ağacı t253-d3b (42982336d), kendi worktree'mde.
- P0 farkı `t253-taban..t253-p0`, P4b farkı `t253-taban..t253-p4b` (docs hariç).
- Eski kod ayrı kopyada: `git worktree add --detach … t253-taban` (2b3282a3a). Ders 23 / 51: eski kopyaya yalnız yeni test girdi; kopya iş bitince kaldırıldı.
- Betikler ve ham çıktılar: `docs/kanit/2026-12-12/dk-a/`.

**Ortam (son okuma):** Yük 3,85 / 4 çekirdek, bellek boş 14 GB (kullanılabilir), disk boş 27 GB. Koşu ayarları:
- `yuk-kilit.sh`
- `HUKUK_LICENSE_URL=http://127.0.0.1:9`
- `TMPDIR=/root/destek-ortam/dk-a/tmp`

Tam `npm test` koşulmadı (görev gereği).

## BULGULAR
YÜKSEK / ORTA YOK. DÜŞÜK bulgu da yok. Aşağıdaki notlar bulgu değildir; DOĞRULANMADI ve SONRAKİ SÜRÜME bölümlerinde duruyor.

## NE ARA — satır satır

### (a) P0 eşdeğerlik — DENENDİ
Betik: `p0-genis-rastgele.mjs`.

**Yöntem:**
- Aynı tohumlu işlem dizisi YENİ kodda (t253-d3b) ve t253-taban'ın GERÇEK kodunda koşar.
- Her kilit değişiminden ve her yeniden açılıştan sonra ham durum alınır ve kayıt kayıt karşılaştırılır: kart durumu / kalan / gecikmiş / ödeme bağları, cari bakiyesi, Açık Faturalar, Vade Takip, takvim.
- Yeni kodda ayrıca her adımda baştan tam kurma (`full: true`) çalışır; hiçbir şeyi değiştirmemesi gerekir.

**İşlemler:**
- Faturalar: taksitli, açık hesap, fatura iptali.
- İadeler: faturaya bağlı iade, paralı iade (nakit geri ödeme), iade iptal, iade düzenle (gün ±, miktar 1 ↔ 2).
- Kart: kart tahsilatı, kart ödemesi.
- Bağsız: bağsız tahsilat, tahsilat silme, bağsız ödeme (toplu 2).
- Kilit: ileri al, geri al, kaldır, yeniden koy. Seçilen günler iade / fatura gününe ve bir gün öncesine denk gelir.
- Program: aç-kapa, kapalıyken kilit yazma.

**Sonuçlar:**

| Koşu | Tohum × işlem | Cari | İstek (UTC) | Kilit değişimi | Koşu sonucu |
|---|---|---|---|---|---|
| Toplu 1 (`p0-toplu/ozet.txt`) | 11–18 × 150, UTC + Europe/Istanbul | 3 | 1.062 | 271 | 16 / 16: rc=0, istekAyni=true, surumFarki=0, bastanFark=0 |
| Toplu 2 (`p0-toplu2/ozet.txt`) | 21–26 × 250, iki TZ, bağsız ödeme açık | 2 | 1.328 | 362 | 12 / 12: rc=0, surumFarki=0, bastanFark=0 |

- Açılışlarda artımlı yol gerçekten kart kurdu, yani sınama boş geçmedi. Örnek tohum 22: [0,0,0,0,1,0,0,0,3,0,1,0,0,0,1,2,0,3,0,1,3,6,2,2,0,0,0].
- Sayaç (tohum 21 UTC): yeni {çağrı 57, aday 8, dokunulan 41}, taban {çağrı 57, dokunulan 41}.

**Denenmeyen alt kalemler:** POS tahsilatı / iadesi, çek / senet, cari değiştirme, bağ ekle / kaldır, taksit planı değişikliği. Mahsup Et iade faturasında ve planlı faturada sunucu tarafından reddediliyor (kodda görüldü). Kod okumasıyla bu yollar kartı kilitten bağımsız kuruyor: `ownCard` yalnız retarget, undoReturnCuts, syncOwnCard ve relock'tan çağrılıyor; P0 bunlara dokunmuyor.

### (b) P0 işaretin bayatlaması — DENENDİ (kısmen)
- **Kapalıyken kilit yazma:** rastgele betikte program kapalıyken ayar ve denetim olayı doğrudan yazılır, sonra program açılır. Bu, "kilit yazıldı, kartlar kurulmadan süreç öldü" durumunun benzetimidir. Bütün tohumlarda açılış farkı 0.
- **Eski sürüm verisiyle ilk açılış:** betik `p0-eski-surum-verisi.mjs`, çıktılar `eski-veri-*.json`.
  - Veri t253-taban'ın ve v2.5.1'in GERÇEK koduyla üretildi; aynı kopyalar taban ve yeni kodla açıldı.
  - Adımlar: açılış, kilit 30.11, kilit 10.12, kilit kaldır, kilit 31.12, yeniden açılış.
  - 2 üretici × 2 TZ × 6 adım: fark 0.
  - Taban verisinde 7 işaretli iade vardı. İlk açılış {rebuilt 5, mode tam}, ikinci açılış {rebuilt 0, mode artimli}. v2.5.1 verisinde rebuilt 0.
- **Yedekten geri yükleme, Devri Geri Al:** işaret kartlarla aynı dosyada, aynı işlemde; dosyayla birlikte gider ve gelir. Ayrışma yolu bulunamadı (kod okuması, koşulmadı).
- **Devir yolları:** kilidi kart kurmadan yazıyor (apply.mjs setLock). Ama ≤K özgün faturalar budandığı için aday kalmıyor (kod okuması).
- **Şirket Verisini Sıfırla:** veri boşalıyor (kod okuması).
- **İki şirket:** işaret her şirketin kendi dosyasında; açılış onarımı her bağlamda koşuyor, app.mjs:650 (kod okuması).
- **v2.5.2 üreticisi KOŞULMADI.** t253-taban, kart kurma bakımından 2.5.2 kodudur.

### (c) P0 açılış — DENENDİ
- Kilit değişmediyse kart kurulmuyor: eski veride ikinci açılış rebuilt 0; rastgele betikte kilitsiz açılışlar 0.
- Kilit kapalıyken değiştiyse açılış kartları kuruyor ve sonuç tabanla aynı.
- Açılış onarımlarıyla sıra: bkz. DOĞRULANMADI.

### (d) P0 aynı anda — DENENDİ
Betik `p0-ayni-anda.mjs`, çıktılar iki TZ için ayrı. 10 tur yapıldı; her turda Promise.all ile iki kilit PUT, bir iade ve bir kart ödemesi.
- 40 / 40 istek 200.
- İşaretin zinciri her turda son kilitle aynı.
- Baştan tam kurma 0 değiştirdi.
- Yeniden açılış rebuilt 0 (artimli).

### (e) P0 hız — KOD OKUMASI (ölçüm ana oturumda)
- Adaylar eskisi gibi tek sorguyla okunuyor.
- İşaret tek ayar satırı.
- relockPick satır başına yalnız bellekte üyelik karşılaştırıyor; öğe başına sorgu yok.
- Kart kurma yalnız seçilen ve kirli caride yapılıyor.
- Tam tarama yalnız işaret yoksa, bozuksa ya da `full: true` verildiyse yapılıyor.
- Not: 2.5.2'den güncellemenin ilk açılışında bir kez tam kurma var; maliyeti 2.5.2 ile aynı.

### (f) P4b Açık Faturalar (B 214) — DENENDİ (kısmen)
**Eski kod kırmızısı** (`eski-kod/p4b-test-eski-kodda.txt`): devirli Fatura Tutarı 300 / 70 / 450, devirsiz 800 / 120 / 700. TOPLAM Alacak 900 ↔ 1.400.

**Yeni betik** `p4b-arsiv-sinama.mjs`: testin verisi ve programın kendi takaslı devri, 2 TZ, çıktılar aynı.

| Arşiv durumu | Yanıt | K1 (Fatura Tutarı / Kalan) | M3 (Fatura Tutarı / Kalan) | Not |
|---|---|---|---|---|
| Normal | 200 | 800 / 300 | 120 / 70 | TOPLAM Alacak 2.400 / 1.900 = satırlar |
| Bozuk (çöp bayt) | 200 | 300 / 300 | 70 / 70 | Devredilen tutara düşüyor; 500 yok, Kalan ve Net 1.380 değişmiyor |
| Yok | 200 | 300 / 300 | 70 / 70 | Bozuk ile aynı |
| Geri konunca | 200 | 800 / 300 | 120 / 70 | Özgün tutarlar geri geliyor |

Mutabakat temiz. Devirsiz dosyada değişiklik yok: kalem yoksa `withOriginalPayables` çağrılmıyor.

**Denenmeyen:** Devri Yenile / Devri Geri Al sonrası, kilitli arşiv, iki şirket, yetkisiz kullanıcı, PDF / Excel, her süzgeç. Ekran / PDF / Excel aynı `footers` dizisini kullanıyor (kod okuması).

### (g) P4b cari silme (B 209) — DENENDİ
- **`git grep` taraması:** `deleteBlock` yalnız DELETE /accounts/:id ve cari kartı yolunda çağrılıyor; toplu silme yolu yok.
- **Eski kod kırmızısı:** Q devirli 200 ↔ devirsiz 409.
- **`p4b-arsiv-sinama.mjs` sonuçları:**
  - Q kartında ret cümlesi Türkçe ve dört alanlı: "İptalli Cari carisinin 2026 yılında kaydı var; … Hareketi olan cari silinmez; …". İç kod / İngilizce yok.
  - İstemci sunucunun iletisini gösteriyor (hof-accounts.js:1693).
  - R (hareketsiz) silinebiliyor.
  - Arşiv bozuk ya da yokken Q'nun reddi kalkıyor. Bu, kodda yazılı tasarım: "Açılamayan arşiv bugünkü gibi sayılmaz".
- **Yıl seçimi:** `archiveYearsOf` → `archiveFileOf(dataDir, year)`; doğru yıl (2026) okunuyor.

### (h) P4b Stok (B 208) — DENENDİ (test + kod)
- **Eski kod kırmızısı:** Dönem Başı 0 ↔ 7, dbsMinor 0 ↔ 70.000. Eksi stok (N −3) testte.
- **Dönem başı kuralı** (koşul `from <> '' AND date <= from`):
  - Dönem başı K+1 ya da sonrası: devir açılışı Dönem Başı'na girer; devirsizde de 2026 hareketleri orada; iki dosya aynı.
  - Dönem başı K+1'den önce: P4b-c(ii) sınırı.
- **Devir planı:** plan.mjs:575 ve plan-reader.mjs:772 değerlemenin yalnız qty, unitCost, valueMinor ve dssMinor alanlarını okuyor; P4b bunları değiştirmiyor. Gelir Tablosu smm de aynı.
- **Denenmeyen:** birden çok birim, ay ortası dönem başı.

### (i) Devirli = devirsiz — DENENDİ
Testteki iki devir seçeneği devirsiz eşle karşılaştırıldı, ayrıca arşiv sınamam koşuldu. Fark yalnız P4b-b kararındaki Cari Listesi Borç / Alacak sütunlarında; bunu bulgu saymadım.

### (j) Testler — DENENDİ
**P0 testi eski kodda (UTC):**
- (1) kırmızı, beklenen nedenle: "31.12 → 30.11 (geri): yeniden kurulan kartlar YALNIZ kurala girişi değişenler". Gerçek [A,B,C,G1,G2,S], beklenen [B,C,G1,G2,S].
- (2) ve (3) kırmızı: rebuilt undefined.
- (4) eşdeğerlik kâhini; eski kodda dişsiz olması tasarım gereği. Benim koşumda görülen kırmızısı P0_ISLEM=20 vermemdendi, bulgu değil.

**P4b testi eski kodda (Istanbul):** 3 test, 1 geçti, 2 kaldı; beklenen nedenle.

**`donmus-defter-250`:** yalnız ileti metni değişti, test gevşemedi.

**Ders 59:**
- P4b testinin "hangi yanlış kod geçerdi" listesini verideki sayılarla doğruladım.
- P0'da hiç kurmayan kod (3) ve (4)'te kırmızı verir, hepsini kuran kod (1)'de.
- Savunma dalları mutasyonla denenmedi.

### (k) Komşular — DENENDİ (tarama)
- `relockOwnCards`: app.mjs:650 ve ledger.mjs:710. Vouchers onLockChanged da bu yoldan geçiyor.
- `withOriginalPayables`: yalnız report-center.
- `withArchiveDb` / `archiveYearsOf`: P4b'de accounts ve report-center.
- Stok ayrıntı ucu: devir planı, plan-reader, Rapor Merkezi.
- Mutabakat ve güvenilirlik testleri ana oturumun kapısında.

### Genel (prensip §3)
| Durum | Nasıl denendi |
|---|---|
| Aynı anda | (d) |
| Yarıda kesilme | (b) benzetimi |
| Eski sürüm verisi | (b) |
| Sıra değiştir | Rastgele tohumlar |
| Saat dilimi | Her koşu UTC ve Europe/Istanbul |
| Gün / yıl dönümü | Kilit günleri iade / fatura günü ve bir gün öncesi; P4b sahte saat 05.01.2027, K = 31.12.2026 |
| Sil + aynı adla yeniden aç | DENENMEDİ |

## BAŞ MİMAR YORUMLARI
- **P0-a — UYUYOR.** İşaret `invoices.relockBond` kart kurmayla aynı işlemde yazılıyor. Bozuk ya da eksik işarette 2.5.2'nin tam yoluna düşülüyor. İşaret dosyayla birlikte taşındığı için yedek / geri yükleme tutarlı. Şema kapısı ve geri yükleme testlerinin komşu sayılması doğru.
- **P0-b — UYUYOR.** Kirli caride sonraki adaylar rowid sırasıyla kuruluyor; 2.5.2'nin sıralı etkisi korunuyor. Rastgele koşularda sonuç tabanla birebir aynı. Fazla kurulan kartlar zararsız.
- **P4b-a — UYUYOR.** Farkta ilgili satır yok; aramadım.
- **P4b-b — UYUYOR.** Fark yalnız Borç / Alacak sütunlarında; Bakiye aynı.
- **P4b-c — UYUYOR.** Sınırın dışına taşan durum görmedim. Arşiv okunamayınca devredilen tutara düşme ve silme reddinin kalkması kodda yazılı tercih.

## DOĞRULANMADI
- **Açılış onarımı ↔ kirli cari.** repairOwnCards (invoices.mjs:2575) 2.0.24–26'dan kalma bir kartı yeniden yazarsa, P0'ın relock geçişi o carinin öbür adaylarını kirli saymıyor; 2.5.2'nin tam geçişi sayardı.
  - Bu sürümlerin verisiyle yeniden üretilmedi.
  - Rastgele koşularda bu yol tetiklenmedi.
  - Onarım kendi kirli kümesiyle (2588–2660) carisini kuruyor; fark büyük olasılıkla doğmaz.

## DENENMEYEN (nedenleriyle)
- **Ana oturumun işi / zaman:** ekran yürüyüşü, PDF / Excel görseli.
- **P4b:** iki şirket, Devri Yenile / Geri Al sonrası, kilitli arşiv, yetkisiz kullanıcı, her süzgeç, birden çok birim.
- **P0 işlemleri:** POS, çek / senet, cari değiştirme, bağ ekle / kaldır ve taksit planı değişikliği koşulmadı (kod okumasıyla P0 bunlara dokunmuyor).
- **P0 ortam:**
  - Gerçek süreç öldürme yerine kapalıyken kilit benzetimi kullanıldı.
  - v2.5.2 üreticisi koşulmadı.
  - 100 binlik veride hız ölçümü ana oturumda.
- **Diğer:** P0 testinin savunma dallarında mutasyon.

## SONRAKİ SÜRÜME (programı değiştirmez)
- **P0 testi (4) eski kodda dişsiz.** Şu savunma dallarının mutantı büyük olasılıkla yaşar (eksik test):
  - relockPick'in `ownCutItems` seçimi.
  - `previous` zinciri.
- **İlk açılışta tam kurma.** 2.5.2'den güncellemede bir kez tam kurma yapılıyor; hız kabulünde anılabilir.
- **Arşiv okunamazsa silme reddi kalkıyor (P4b).** Fail-open; çok seyrek. "Açılamazsa reddet" ileride bir kural kararı olabilir.

## OKUNAN DOSYALAR (bağımsızlık denetimi için)
**Belgeler:** CLAUDE.md, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/2.5.3-DEVAM/dk-a-istem.txt, bu rapor.

**Farklar:** P0 ve P4b (docs hariç).

**Program kaynağı:**
- server/routes/invoices.mjs (979–991, 2363–2860, 3889–3950, 4487–4545, 6040–6060)
- server/routes/ledger.mjs (690–900)
- server/app.mjs (512–521, 620–670, 1460–1535)
- server/lib/obligation-queue.mjs
- server/lib/obligation-input.mjs
- server/lib/invoice-settle.mjs (164–260)
- server/lib/devir/open-items.mjs
- server/lib/devir/archive-invoices.mjs (1–80)
- server/lib/devir/archives.mjs (60)
- server/lib/devir/apply.mjs (160–200, 295–335, 835–850)
- server/lib/devir/plan.mjs (565–620)
- server/lib/devir/plan-reader.mjs (760–780)
- server/lib/account-movements.mjs (37–111)
- server/routes/accounts.mjs (160–266, 950–1050)
- server/lib/stock-valuation.mjs (60–240)
- server/routes/report-center.mjs (240–260, 2060–2110, 2640–2675, 2965–2980)
- server/routes/overview.mjs (200–215, 380–395)
- server/routes/plans.mjs (994–1010, 1290–1315)
- server/lib/migrations.mjs (grep)
- client/assets/hof-accounts.js (1680–1700)

**Testler:**
- test/guvenilirlik/surumler.mjs (13–86)
- test/p0-kilit-artimli-253.test.mjs
- test/p4b-devirli-raporlar-253.test.mjs
- test/fixtures/devir-d4b2-ortak.mjs (1–115)

**OKUNMAYANLAR:** düzeltme ajanlarının görev metni / rapor / üreticileri, iş listeleri, başka kanıt klasörleri, başka ajan dalları ve klasörleri.

## YEDEK DALI
`claude/ajan-253-dk-a`. Son commit bu rapor gönderildikten sonra `git ls-remote` ile okunur ve son iletide yazılır.
