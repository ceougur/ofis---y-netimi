# 2.5.2 D4a TUR 11 — RAPOR (taslak adım adım; son ileti bu dosyanın son hâlidir)

SÜREN KOŞU: YOK (16:30 UTC) — İş 6 / 7 / 8 / 9 bitti; kuru birleşim son uçla yapıldı.
Arka planda süren işim yok.

## 1. ÖNCE → SONRA DAVRANIŞLAR (ekran adıyla)
1. Raporlar › Rapor Merkezi (İş R): ön izleme ağ / sunucu hatasıyla düştükten sonra para olayı, bağlanışta eşitleme ve planlı yenileme ekranı KENDİLİĞİNDEN yenilemez.
   ÖNCE (taban, BKT-3 hâli): T1'de para olayından sonra Başlangıç kutusu yazılan 25.10.2026'dan bugünün ayına (2026-12-04) dönüyor, odak düşüyor (BODY), ana alan 2 kez
   yeniden kuruluyor, 1 ön izleme isteği; T2'de cari aramasına yazılan 'Al' siliniyor, ana alan 3 kez kuruluyor; kalıcı 500'de her para olayında yeni istek (4–6) ve
   "Sunucu işlemi tamamlayamadı." bildirimi 4–5 kez. SONRA: kutu 2026-10-25 / 'Al' kalır, odak yerinde, kurulum 0, istek 0, yeni bildirim 0, "Sunucuya ulaşılamadı" yazısı
   kalır; ön izleme VARKEN para olayında canlı yenileme AYNEN (istek 1, tutar 100,00 → 105,00). Ön İzle'ye basınca yazılan dönemle istek (from 2026-10-25).
2. Raporlar › Alacak Yaşlandırma (İş 1) — devirli dosyada ('Borç ve Alacakları Aktar'): devrin Borç / Alacak Toplamı satırları artık kalanı EN SON alır; açık kalemler asıl
   vadeleriyle yaşlanır. Örnekler (bugün 05.01.2027): kısmen ödenmiş fatura (10.000, 5.000 ödenmiş, vade 30.11.2026) ÖNCE 1–30 gün 4.000 + 31–60 gün 1.000 → SONRA 31–60 gün
   5.000 (devirsizle aynı); açılış borcu 2.000 (01.08.2026) ÖNCE 1–30 gün 500 + 90+ 1.500 → SONRA 90+ 2.000; evraklı carinin Vade Gecikme'si ÖNCE 4 → SONRA 26 gün; fatura +
   Borç Yaz carisi ÖNCE 1–30 1.500 / 31–60 800 → SONRA 900 / 1.400. 'Sadece Bakiyeyi Aktar' seçeneğinde bu sınıflar zaten aynıydı. Devirsiz dosyada değişiklik YOK (a8e147c23'ten beri devirsiz
   dosyada sorgu tabanla bayt bayt aynı).
   BİLİNEN FARK (BAŞ MİMAR KARARI GEREKİYOR, §11 madde 2): vadeli Borç Yaz (28.12.2026, vade 10.02.2027, 700) devirli dosyada vadesine göre 'Vadesi Gelmemiş', devirsizde hareket
   gününe göre 1–30 gün; Toplam Gecikmiş devirli 19.100 ↔ devirsiz 19.800 (Toplam 24.100 aynı).
3. Banka › Raporlar › Alt Hesap Mizanı (İş 4) — devirli dosyada: 2026 aralığında devirle gelen evrak artık "cariye işlenmemiş evrak" sayılmaz (ÖNCE 101.01 3.050 / 121.01 450
   borç; Hesap Mizanı boş — SONRA boş); 2027'de evrakın açılışı Devir sütununda değil 01.01.2027 hareketi (ÖNCE 101.01 Devir 3.050, 121.01 Devir 450 — SONRA Devir 0, Borç
   3.050 / 450), Hesap Mizanı ile aynı. Devirsiz dosyada değişiklik YOK.
4. Değişmeyenler: İş 2 (K'de bekleyen POS satışında devir yine DURUR — cümle AYNEN, §DEVİR NEDEN DURDU), İş 3 ('Sırayla Mahsup Et' düğmesi YOK), İş 5 (TUR 10'un kalanları
   yapılmadı — sonraki devir turuna).

## 2. DEĞİŞEN DOSYALAR
- `client/assets/hof-report-center.js` (İş R; BKT-3'ün 3 satırı geri alındı — dosya 1be55d8c7 ile aynı)
- `server/lib/receivable-aging.mjs` (İş 1; vadesiz devir satırlarına EN SON sıra anahtarı — yalnız dosyada devir satırı varken (a8e147c23); açık kalemin vadesi tabandaki gibi)
- `server/lib/bank/collections.mjs` (İş 4; computeChequeSubTrial devir olayı)
- testler: `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` (yeni), `test/e2e/senaryo-bkt3-canli-yukleme-252.mjs` (R adımının beklentisi), `test/platform-tasinabilirlik.test.mjs`
  (İş T), `test/kilit-mutasyon-251.mjs` (İş K; yalnız N2 / M10 / M11), `test/devir-d4a11-yaslandirma.test.mjs` (yeni), `test/devir-d4a1-uzman.test.mjs` (ikinci veri),
  `test/devir-d4a11-alt-mizan.test.mjs` (yeni)
- belgeler: `docs/devir/2.5.2-DEVAM/d4a11-tasarim.md`, bu rapor; kanıt `docs/kanit/2026-12-04/d4a11-*`
- DOKUNULMAYAN (bekçi): `pos.mjs`, `integrity.mjs`, `bank/repair.mjs`, `financial-statements.mjs`, kilit uçları / kilit iletisi, `ledger-snapshots.mjs`, `account-collections.mjs`,
  `report-center.mjs`, `finance-report.mjs`, `hof-core.js` / `hof-live.js`, kılavuz, göç (64 kullanılmadı), `.github/**`, `package.json`, `tools/**`.

## 3. TARAMA (komşular — `git grep`, tahminle değil)
- `reconcileReceivables` çağıranları: `server/routes/report-center.mjs` (Alacak Yaşlandırma) ve `server/routes/overview.mjs` unbilledFlows (Nakit Akış Projeksiyonu,
  `skip` ile). Vade Takip / Açık Faturalar / Ödeme Hatırlatma / cari kartı bu işlevi ÇAĞIRMIYOR (değişmedi). Nakit Akış Projeksiyonu sınıf verisinde taban = bu tur, dört
  liste, iki TZ (bu veride 'Faturasız Cari Alacağı' satırı iki tarafta da yok — ayırt edici veri DENENMEDİ, §16).
- `computeChequeSubTrial` çağıranı: `server/routes/bank.mjs` /bank/sub-trial (Alt Hesap Mizanı; PDF / Excel aynı işlev).
- Rapor Merkezi yenileyicisi: yalnız `hof-report-center.js`; komşu e2e'ler (BKT-2 canlı, BKT-2 Rapor Merkezi, BKT-3, grup raporu, süzgeç çubuğu yarışı, raporlar) iki TZ yeşil.

## 4. YENİ / DEĞİŞEN TESTLER — tabanda kırmızı nedeni, bu turda yeşil (iki TZ; kanıt `docs/kanit/2026-12-04/d4a11-*`)
| test | taban (7bb56d471, ayrı kopya `/dev/shm/d4a11-eski`) | bu tur |
|---|---|---|
| `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` (yeni) | UTC ve İstanbul BAŞARISIZ; nedenler AYNEN beklenen: T1 kutu '2026-12-04' (beklenen 2026-10-25), odak BODY, kurulum 2, istek 1; T2 arama '' , kurulum 3; kalıcı 500 istek 4–6, bildirim 4–5; Ön İzle from=2026-12-04 | 22/22 UTC, 22/22 İstanbul |
| `test/e2e/senaryo-bkt3-canli-yukleme-252.mjs` (R adımının beklentisi: ağ gelince ön izleme kendiliğinden YENİLENMEZ) | UTC 18/19 — "✗ ağ gelince ön izleme kendiliğinden yenilenmez … istek 1 (beklenen 0)" | 19/19 UTC, 19/19 İstanbul |
| `test/platform-tasinabilirlik.test.mjs` (İş T) | eski test: çakışmalı ağaçta 8/8 GEÇTİ (çakışmayı görmüyordu); yeni test taban ağacında 8/8 | çakışmalı ağaçta 7/8 (iki TZ) — ileti §HARF; temiz ağaçta 8/8 |
| `test/kilit-mutasyon-251.mjs` (İş K; N2 / M10 / M11 kaynak metni) | kuru koşu 39/42 — M10, N2, M11 'GEÇERSİZ 0 kez' (kaynak metni bugünkü kodda yok) | kuru 42/42; M10 / N2 / M11 YAKALANDI (iki TZ) |
| `test/devir-d4a11-yaslandirma.test.mjs` (yeni) + `test/devir-d4a1-uzman.test.mjs` (ikinci veri) | 12/14 (iki TZ): "uzman verisi vade 30.11.2026 … 31–60 gün" (taban 1–30 gün 4.000 + 31–60 1.000) ve "sınıf tablosu" (S2 / S4 / S8 / S9 farklı) | 14/14 (iki TZ) |
| `test/devir-d4a11-alt-mizan.test.mjs` (yeni) | 0/6 (iki TZ): 2026 alt 101.01 [0; 3.050; 0; 3.050] ↔ ana boş; 2027 alt Devir 3.050 ↔ ana Devir 0 | 7/7 (iki TZ; 7. test = ön koşul denetimi, aşağıda B6B) — son koşu `d4a11-4e-UTC` / `d4a11-4f-Istanbul` 5ab6a874c'nin kodu commit edilmeden hemen önce (kanıt satırı '55155d3 +1 değişmiş dosya' = collections.mjs'in `+kind` hâli) |
Not: `d4a11-4b-yeni-UTC` BAŞARISIZ — B6B'yi yakalamak için yazdığım ilk denemede verme gününü ≤K'ye elle çeken adım programın bütünlük kapısına takıldı ("İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı (Tahsildeki Çek ve Senetler (101.02 + 121.02 = bankaya tahsile verilen evrak)). Hiçbir değişiklik yazılmadı; yöneticinize bildirin.") — o adım kaldırıldı, yerine ön koşul denetimi (aşağıda).

## 5. KABUL SAYILARI
- İş R: N0 (ön izleme varken para olayı) istek 1, tutar 100,00 → 105,00; T1 kutu 2026-10-25, odak Bitiş, kurulum 0, istek 0; bağlanışta eşitleme / planlı yenileme kurulum 0, istek 0;
  Ön İzle from=2026-10-25, toplam 116,00; T2 'Al' kalır, kurulum 0; kalıcı 500 istek 0, bildirim 0.
- İş T: çakışmalı ağaç → iki çift (aşağıda); sentetik liste → dosya çifti + klasör çifti çakışır, farklı klasörde aynı ad çakışmaz.
- İş K: kuru 42/42; M10 kırmızı test 1, N2 kırmızı test 8, M11 kırmızı test 1 (iki TZ).
- İş 1: uzman verisi 31–60 gün 5.000,00, Vade Gecikme 36, iki seçenek; sınıf tablosu S1–S9 devirli = devirsiz ('Faturasız' dışında); S10 bilinen fark (aşağıda).
- İş 4: ALT ≠ ANA 4 → 0; 2026 devirli alt mizan boş; 2027 devirli 101.01 [0; 3.050; 2.000; 1.050], 101.02 [0; 800; 0; 800], 121.01 [0; 450; 0; 450]; Mutabakat yeşil; 100 bin devirli
  dosyada alt = ana iki yılda (2027: 101 [0; 1.298.680,87; 6.424,27; 1.292.256,60], 102 [0; 4.190.643,47], 108 [0; 55.832.433,27], 309 [0; 0; 334.766,14]).

## 6. TABLOLAR

### KİLİT MUTASYON TABLOSU (İş K)
| mutant | tabanda kaynakta kaç kez | bu tur kaynak metni AYNEN | UTC | İstanbul | ilk kırmızı test |
|---|---|---|---|---|---|
| M10 devirin alt defter iletisinde 'önce Ters Kaydet' adımı düşsün | 0 (eski metin `  const reverseFirst = what => (activeVouchers.length\n`) | `    return blocking.length\n` → `    return false\n` (preflight.mjs) | YAKALANDI | YAKALANDI | kırmızı test 1 |
| N2 POS iadesi yine ayrı kalem olsun (S-SUR-1 = B) | 0 (eski `  const input = withPosRefunds(withEditCuts(given));`) | `  const input = withDevir(withPosRefunds(withEditCuts(given)));` → `  const input = withDevir(withEditCuts(given));` | YAKALANDI | YAKALANDI | kırmızı test 8 |
| M11 etkin fiş ekran yanıtında görünmesin | 0 (eski `    const block = lockedUntil ? unlockBlock("", lockedUntil) : null;`) | `    const block = devir \|\| (lockedUntil ? unlockBlock("", lockedUntil) : null);` → `    const block = devir \|\| null;` | YAKALANDI | YAKALANDI | kırmızı test 1 |
Öbür 39 mutant: kaynak metni bugünkü kodda 1 kez (kuru koşu `d4a11-k/kmut-kuru-yeni.txt`); anlam değişmedi.

### HARF ÇAKIŞMASI TABLOSU (İş T)
| ağaç / liste | sonuç | ileti AYNEN |
|---|---|---|
| bu turun ağacı (temiz) | 8/8 GEÇTİ (iki TZ) | — |
| çakışmalı ağaç (`docs/kanit/2026-12-03/d4a2-ice-utc.*` eklenmiş kopya) | 7/8, "depodaki (izlenen) adlarda harf büyüklüğü çakışması yok" KIRMIZI (iki TZ) | "Windows'ta biri ötekinin üstüne yazılır — aynı klasörde yalnız harf büyüklüğüyle ayrışan adlar:" + `docs/kanit/2026-12-03/d4a2-ice-UTC.json ↔ docs/kanit/2026-12-03/d4a2-ice-utc.json`, `docs/kanit/2026-12-03/d4a2-ice-UTC.log ↔ docs/kanit/2026-12-03/d4a2-ice-utc.log` |
| sentetik listeler | GEÇTİ | dosya çifti ve klasör çifti çakışır; farklı klasörde aynı ad çakışmaz |
| taban testi çakışmalı ağaçta | 8/8 GEÇTİ (görmüyordu) | — |
Mutantlar: T1 (yalnız son düzey) YAKALANDI, T2 (üst klasör anahtarda yok) YAKALANDI — iki TZ.

### RAPOR MERKEZİ TABLOSU (İş R)
| senaryo | taban (iki TZ aynı) | bu tur (iki TZ aynı) |
|---|---|---|
| N0 ağ hatasız canlı yenileme | istek 1, kutu korunur, 100,00 → 105,00 | AYNI (canlı yenileme KALDI) |
| T1 para olayı (ön izleme ağ hatasıyla düşmüş) | kutu 2026-10-25 → 2026-12-04, odak BODY, ana alan kurulumu 2, istek 1, "Sunucuya ulaşılamadı" silinir | kutu 2026-10-25, odak Bitiş, kurulum 0, istek 0, yazı kalır |
| bağlanışta eşitleme | kutu 2026-12-04, odak BODY, kurulum 2, istek 1 | kutu korunur, kurulum 0, istek 0 (eşitleme 1) |
| planlı yenileme | aynı (kurulum 2, istek 1) | kurulum 0, istek 0 |
| Ön İzle'ye basma | istek from=2026-12-04 (yazılan dönem kayboldu) | from=2026-10-25, toplam 116,00 |
| T2 cari araması ('Al', 3 para olayı) | arama '', odak BODY, kurulum 3 | 'Al' kalır, odak aramada, kurulum 0, öneri listesi açık |
| kalıcı 5xx | istek 4–6, bildirim "Sunucu işlemi tamamlayamadı." 4–5 kez (zamanlamaya bağlı) | istek 0, yeni bildirim 0 |
Ekran görüntüleri: `docs/kanit/2026-12-04/d4a11-r/ekran-r-yeni-UTC/` (t1-para-olayi, t1-on-izle, t2-cari-arama, r-kalici-500, n0-ag-hatasiz .png), `ekran-r-yeni-Europe_Istanbul/`, `ekran-r-eski-UTC/` (taban),
`ekran-bkt3-yeni-UTC/`. Kod: `client/assets/hof-report-center.js` yenileyici koşulu `center?.host?.isConnected && center.preview ? run({ quiet: true }) : null`; BKT-3'ün `center.failed`
satırları geri alındı (dosya 1be55d8c7 ile aynı). Mutantlar R1 / R2 YAKALANDI (iki TZ; §7).

### B4 TABLOSU (İş 1; dokuz cari, bugün 05.01.2027, K 31.12.2026; dilimler Vade Gecikme · Gelmemiş · 1–30 · 31–60 · 61–90 · 90+; iki TZ aynı)
| sınıf | seçenek | devirsiz | taban devirli | bu tur devirli |
|---|---|---|---|---|
| S2 kısmen ödenmiş fatura | Borç ve Alacakları Aktar | 36 · 0 · 0 · 5.000 · 0 · 0 | 36 · 0 · 4.000 · 1.000 · 0 · 0 | = devirsiz |
| S4 açılış borcu | B ve A Aktar | 157 · 0 · 0 · 0 · 0 · 2.000 | 1–30 500 + 90+ 1.500 | = devirsiz |
| S8 evraklı | B ve A Aktar | gecikme 26, 1–30 400 | gecikme 4, 1–30 400 | = devirsiz |
| S9 fatura + Borç Yaz | B ve A Aktar | 41 · 0 · 900 · 1.400 · 0 · 0 | 1–30 1.500, 31–60 800 | = devirsiz |
| S10 (`b4-sinif` adıyla S5) vadeli Borç Yaz | iki seçenek | 96 · 0 · 700 · 0 · 0 · 1.400 | gelmemiş 700 + 1–30 300 + 90+ 1.100 | 96 · 700 · 0 · 0 · 0 · 1.400 — BİLİNEN FARK (§11 madde 2) |
| S1, S3, S6, S7 | iki seçenek | — | AYNI | AYNI |
| S2 / S4 / S8 / S9 | Sadece Bakiyeyi Aktar | — | AYNI (tabanda da) | AYNI |
'Faturasız' sütunu: devirsiz boş, devirli = carinin toplamı (B5 kökü; dokunulmadı). Özet: Toplam 24.100 iki tarafta; Toplam Gecikmiş devirsiz 19.800 ↔ devirli 19.100 (fark = S10'un 700'ü).
Nakit Akış Projeksiyonu (komşu, `overdue=1`): taban = bu tur, dört liste, iki TZ (`d4a11-b4/komsu2-*`).

### DERS 59 TABLOSU — tasarım notu (f) AYNEN; ek: alt mizan testi `101.01 Borç 2.250 ↔ 3.050` farkıyla tabanı ve B6C'yi ayırır; B6B'yi ve devirli ↔ devirsiz Hesap Mizanı farkını AYIRMAZ (B6B eşdeğer — aşağıda).
'Hangi yanlış kod bu testi geçerdi?': yaşlandırma testinde toplam satırını EN SONA alıp açık kalemi devir gününden yaşlandıran kod S2'yi geçemez (1–30 5.000); vadeyi belge gününden alan kod gecikme 56 verir.

### X TABLOSU (İş 2 — KOD YAZILMADI, DUR)
| X.3 alt durumu | taban: devir | bu tur devirli | devirsiz (Ocak sonrası 102 / 108) |
|---|---|---|---|
| temel | DURUR — cümle AYNEN (§DEVİR NEDEN DURDU) | taban ile AYNI | 1.170 / 0 |
| iade-ocak | DURUR | AYNI | 780 / 0 |
| iki-pos | DURUR | AYNI | 1.657,50 / 0 |
| sifir | DURUR | AYNI | 1.200 / 0 |
| taksit | DURUR | AYNI | 390 / 1.158 (bekleyen 115.800) |
| kdv (ödeme kuruluşu) | DURUR | AYNI | 1.164 / 0 |
| k-oncesi, k-gunu | durmaz | AYNI | 1.170 / 0 |
İki TZ aynı; Mutabakat hepsinde yeşil (`d4a11-x/taban/`). X.2 (2)'nin ölçümü: banka POS'unda K'de 108 = 780, 653 = 20 (komisyon satışta); ödeme kuruluşunda 108 = 800 (komisyon aktarımda) → §11.

### MAHSUP TABLOSU (İş 3 — KOD YAZILMADI): 'Sırayla Mahsup Et' düğmesi YOK; 'devredilen yıl' tanımı koddan tek anlamlı çıkmadı → §10. Engel / uyarı cümleleri tasarım notu (d)'de AYNEN.

### B6 TABLOSU (İş 4; küçük sınıf verisi `d4a11-b6/*`, iki TZ aynı)
| hesap | yıl | Alt Hesap Mizanı önce | Alt Hesap Mizanı sonra | Hesap Mizanı |
|---|---|---|---|---|
| 101.01 | 2026 (devirli) | [0; 3.050; 0; 3.050] | boş | boş |
| 121.01 | 2026 (devirli) | [0; 450; 0; 450] | boş | boş |
| 101.01 | 2027 | Devir 3.050 | Devir 0, Borç 3.050, Alacak 2.000, Bakiye 1.050 | aynı |
| 121.01 | 2027 | Devir 450 | Devir 0, Borç 450 | aynı |
| 101.02 | 2027 | — | [0; 800; 0; 800] | aynı |
| devirsiz | iki yıl | alt = ana | alt = ana | — |
100 bin devirli: taban 2026 alt 101 açılış 6,08 milyon ↔ ana boş; 2027 alt 101 7,22 milyon, 121 3,66 milyon ↔ ana 101 1,29 milyon → bu tur iki yılda alt = ana.

### 100 BİN SINIF TABLOSU (temiz-100k → 72 ay mahsup → ön izleme → kuru → takas; taban ↔ bu tur 5ab6a874c, UTC ve İstanbul; ilk UTC koşusu 55155d30e öncesi kodla `hiz11-*-UTC-ilk`)
| değişmez / sınıf | taban | bu tur | kök neden |
|---|---|---|---|
| devirsiz beş yol (yaşlandırma, nakit akışı, alt mizan, hesap mizanı, vade takip) özet | ae71810e…, a1e0422d…, 3873722c…, 90f4eef9…, fc8ea67c… | AYNI | devirsiz dosyada sıra anahtarı 0, devir CTE'si boş |
| devirli Nakit Akış Projeksiyonu | ddefc98e… | AYNI | bu veride faturasız açık kalem yok (§16) |
| devirli Alacak Yaşlandırma | 27136fa3… | 734516bf… FARKLI | beklenen (İş 1) |
| devirli Alt Hesap Mizanı 2026 / 2027 | alt ≠ ana / alt ≠ ana | alt = ana / alt = ana | beklenen (İş 4) |
| devirli Hesap Mizanı, Vade Takip | özet | AYNI | — |
| yeni yıl Mutabakat | 92/92 yeşil | 92/92 yeşil | — |
| mahsup 72 ay | 51 × 200, 21 × 409 | AYNI | aynı veri |

### DEVİRSİZ EŞDEĞERLİK: yukarıdaki beş yolun özetleri taban = bu tur (UTC ilk koşu + 5ab6a874c ile UTC ve İstanbul — beşi de AYNI); küçük veride B4 sınıf tablosu ve B6 devirsiz dalları iki TZ aynı.

### GÖÇ: kullanılmadı (64 boş kaldı).

### MUHASEBE SÜRÜCÜSÜ (red / ölçülemedi, taban ↔ bu tur)
| koşu | kod | senaryo × TZ | AYNI | U | P | K | R | SINIFLANMADI | ÖLÇÜLEMEDİ | SUSMA | red farkı | adım farkı | düğüm sayısı (geçti / başarısız / atlanan) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| taban UTC | 7bb56d471 | 365 | 19.290 | 2.036 | 18 | 174 | 46 | 8 | 834 | 44 | 28 | 24 | 20.308 / 160 / 444 |
| bu tur UTC | 55155d30e ağacı | 365 | AYNI | | | | | | | | | | 20.308 / 160 / 444 |
| taban İstanbul | 7bb56d471 | 365 | AYNI | | | | | | | | | | 20.308 / 160 / 444 |
| bu tur İstanbul | 9c8c3415f ağacı (koşu sırasında a8e147c23 yazıldı — §16) | 365 | AYNI | | | | | | | | | | 20.308 / 160 / 444 |
Normalleştirilmiş satır karşılaştırması (`kahin-karsi.py`): taban ↔ bu tur yalnız 'Ölçüm (olay döngüsü en çok)' satırında farklı (süre). Kâhin cari: 129 senaryo, 30.417 denetim,
0 fark, 7 bilinen sınır, 640 yapım aşaması — taban = bu tur, iki TZ, satır farkı 0; kâhin defter: 187 denetim, 0 fark, 0 yakalanmayan mutasyon — taban = bu tur, iki TZ.
Sürücünün 160 başarısız düğümü tabanda da AYNI (bu turun eklediği yok). Not: ilk zincirdeki sürücü İstanbul koşuları zincirin süre sınırında kesildi; ayrı yeniden koşuldu
(`kahin-*-2.out`).

### HIZ TABLOSU (İş 7; ders 53 (a) — değişen her yol)
Ölçüm düzeni: `hiz11.sh` (temiz-100k kopyası → taslak silme → devirsiz okumalar ×3 → 72 ay KDV mahsubu → ön izleme → kuru koşu → ön izleme → takas → yeni yıl Mutabakat → devirli
okumalar ×3 + alt ↔ ana), özel kilit, başta 90 sn bekleme, yük 1 dk ≤ 2 (GEÇERLİ). Kod: taban 7bb56d471 (`/dev/shm/d4a11-eski`), bu tur 5ab6a874c. UTC 'yeni-önce', İstanbul 'eski-önce'.
Değerler ms; "3 çağrı" = ilk (soğuk) / ikinci / üçüncü; tam tablo `docs/kanit/2026-12-04/d4a11-hiz/hiz-tablo.txt`.

| yol | UTC taban medyan (soğuk) | UTC bu tur | İstanbul taban | İstanbul bu tur | özet |
|---|---|---|---|---|---|
| devirsiz Alacak Yaşlandırma | 1.791 (10.072) | 1.804 (11.030) | 1.920 (11.199) | 1.975 (11.633) | AYNI |
| devirsiz Nakit Akış Projeksiyonu | 3.852 | 4.148 | 3.745 | 4.229 | AYNI |
| devirsiz Alt Hesap Mizanı | 299 | 214 | 231 | 218 | AYNI |
| devirsiz Hesap Mizanı | 2.852 | 2.799 | 2.840 | 3.205 | AYNI |
| devirsiz Vade Takip | 544 | 591 | 587 | 636 | AYNI |
| devirli Alacak Yaşlandırma | 1.126 | 1.190 | 1.278 | 1.188 | FARKLI (beklenen, İş 1) |
| devirli Nakit Akış Projeksiyonu | 2.204 | 2.035 | 2.361 | 2.384 | AYNI |
| devirli Alt Hesap Mizanı 2027 | 6 (soğuk 40) | 7 (soğuk 51) | 8 (45) | 8 (60) | FARKLI (beklenen, İş 4) |
| devirli Alt Hesap Mizanı 2026 | 4 (35) | 6 (57) | 5 (37) | 5 (43) | FARKLI (beklenen) |
| devirli Hesap Mizanı 2027 / 2026 | 944 / 1.063 | 1.144 / 1.003 | 1.167 / 1.042 | 1.069 / 1.207 | AYNI |
| devirli Vade Takip | 469 | 481 | 581 | 632 | AYNI |
| devir ön izleme (2. / 3.) | 15.823 / 15.146 | 15.315 / 15.676 | 16.693 / 17.928 | 17.522 / 17.035 | — |
| kuru koşu | 46.104 | 47.587 | 51.077 | 50.718 | — |
| takas | 45.867 | 45.931 | 49.383 | 51.179 | — |
| yeni yıl Mutabakat | 2.462 (92/92) | 2.849 (92/92) | 3.075 (92/92) | 2.568 (92/92) | — |

Yorum: devir işlemleri ve devirli okumalar iki TZ'de karşılıklı (biri hızlı, öbürü yavaş) — gürültü sınırında; Hesap Mizanı'na bu tur DOKUNMADI. İlk UTC koşusundaki (55155d30e öncesi)
devirli Alt Hesap Mizanı soğuk çağrısı 5.639 / 5.600 ms idi (§8) — bu turda 51 / 57 ms (taban 40 / 35; fark ~10–20 ms, yalnız ilk çağrıda, devir olayı aramasının kendisi).
DEVİRSİZ Nakit Akış Projeksiyonu iki TZ'de de bu turda yüksek göründüğü (+%8 / +%13) için ODAK ÖLÇÜMÜ yapıldı (`nakit-hiz.sh`: aynı veri kopyası, taban / bu tur sırayla üç tur, her
yol 1 ısınma + 6 çağrı; birleşik medyan, yalnız GEÇERLİ turlar — `d4a11-hiz/nakit-ozet.txt`):
| kod | Nakit Akış Projeksiyonu taban → bu tur | Alacak Yaşlandırma taban → bu tur |
|---|---|---|
| 5ab6a874c, UTC | 3.522 → 3.670 (+%4,2; en az 3.298 → 3.150) | 1.714 → 1.772 (+%3,4) |
| a8e147c23, UTC | 3.736 → 4.014 (+%7,5; taban 1. tur GEÇERSİZ, n 12 ↔ 18; en az 3.544 → 3.443) | 1.873 → 1.902 (+%1,5) |
| a8e147c23, İstanbul | 3.836 → 3.683 (−%4,0) | 1.754 → 1.791 (+%2,1) |
a8e147c23 ile devirsiz dosyada yaşlandırma sorgusu tabanla BAYT BAYT aynı (ek sıra anahtarı yalnız devir satırı varken; yoklama planı "SCAN account_entries USING COVERING INDEX
idx_account_entries_devir_run" — devirsiz dosyada boş kısmi dizin). Bu iki yolun sunucu tarafında başka değişen kod yok (çağıranlar §3). Kalan farklar yönü değişen gürültü
(tur içi dağılım ±%10). SONUÇ: ölçülebilir kötüleşme YOK; devirli 100 bin dosyada a8e147c23 yalnız tek satırlık yoklama ekler (ayrıca tam ölçülmedi — DENENMEYEN).

### TAM TEST PARÇA TABLOSU (TAM ağaç `/dev/shm/d4a11-tam`, a8e147c23, UTC, `--test-concurrency=1`, dört parça)
| parça | dosyalar (LC_ALL=C sıralı `find test -name '*.test.mjs'`, 798) | süre | tests | pass | fail | cancelled | skipped | todo | kanıt |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1–199 (test/accounts-stock … test/devir-d2-yedek-250) | 15:12:51–15:29:06 | 1.880 | 1.880 | 0 | 0 | 0 | 0 | `d4a11-tam-p1` GEÇTİ |
| 2 | 200–399 (test/devir-d3-acik … test/hakem-k4-yineleme-sirasi) | 15:29:06–15:52:12 | 1.590 | 1.590 | 0 | 0 | 0 | 0 | `d4a11-tam-p2` GEÇTİ |
| 3 | 400–598 (test/hakem-k5-banka-eksi-kodu … test/schema-map) | 15:52:12–16:13:28 | 2.014 | 2.014 | 0 | 0 | 0 | 0 | `d4a11-tam-p3` GEÇTİ |
| 4 | 599–798 (test/sections … test/zip) | 16:13:28–16:28:47 | 1.691 | 1.691 | 0 | 0 | 0 | 0 | `d4a11-tam-p4` GEÇTİ |
| TOPLAM | 798 dosya | 75 dk | 7.175 | 7.175 | 0 | 0 | 0 | 0 | kod a8e147c23, UTC, `--test-concurrency=1` |
Not: parça 2 sırasında bellek sınırında bir tarayıcı süreci çekirdekçe öldürüldü (başka işlerle ortak sınır); parçanın sayıları eksiksiz (1.590 / 1.590, iptal 0) — etkilenen bu
koşu değil. Ardından kendi bitmiş mutasyon kopyamı (`/dev/shm/d4a11-mut`) kaldırdım. Tabanda kırmızı karşılaştırması gerekmedi (kırmızı yok).

## 7. MUTANT TABLOSU (`scratchpad/d4a11/betik/mut11.py`; hüküm kanıt satırından)
| mutant | ne | UTC | İstanbul | ilk kırmızı |
|---|---|---|---|---|
| B4A | toplam satırları yine önce (summaryLast boş) | YAKALANDI | YAKALANDI | uzman 30.11 + sınıf tablosu |
| B4B | açık kalem vade yerine devir günü | YAKALANDI | YAKALANDI | uzman 30.11 + sınıf tablosu |
| B6A | devir olayı tanınmaz | YAKALANDI | YAKALANDI | alt mizan testi 1 (2026 101.01 [0; 3.050; 0; 3.050]) |
| B6B | bankaya verme günü devrin gününe taşınmaz | YAŞADI | YAŞADI | EŞDEĞER — devir (apply.mjs 6b) bekleyen vermenin `given_date`'ini zaten K+1'e yazıyor, ≤K kapanmışı siliyor; ≤K'ye elle çekmek bütünlük kapısında reddediliyor (§4 not). Kural Ana Defter'in savunma kuralının eşi; testin 7. maddesi ön koşulu (bekleyen verme `given_date` = 2027-01-01, iki seçenek) tutar |
| B6C | bankada tahsildeki devir evrakının açılışı yazılmaz | YAKALANDI | YAKALANDI | 101.01 [0; 2.250; 2.000; 250] |
| B6D | devir günü araması boş döner | YAKALANDI | YAKALANDI | alt mizan testi 1 |
| T1 / T2 | §HARF | YAKALANDI | YAKALANDI | çakışma testi |
| R1 | yenileyici düşen ön izlemede de çalışır | YAKALANDI (8/22) | YAKALANDI (8/22) | "✗ T1 para olayı: Başlangıç kutusu '2026-10-25' kalır (kutu '2026-12-04')" — taban nedeniyle aynı |
| R2 | ön izleme varken para olayında yenilemez | YAKALANDI (20/22) | YAKALANDI (20/22) | "✗ N0 ağ hatasız: para olayından sonra ön izleme yenilendi (istek 0)" + "ön izleme yeni tutarı gösterir (105,00)" |
| M10 / N2 / M11 | §KİLİT | YAKALANDI | YAKALANDI | |
B6A–B6D 5ab6a874c (hız düzeltmesi) ile, B4A / B4B / R1 / R2 a8e147c23 ile YENİDEN koşuldu: aynı hükümler (`d4a11-mutasyon/mut-b6-2.out.txt`, `mut-c.out.txt`;
B4A'nın kaynak metni a8e147c23'e uyarlandı: `const summaryLast = hasDevirRows ? … : "";` → `const summaryLast = "";`).

## 8. HIZ BULGUSU VE DÜZELTMESİ (ders 47 / 53)
İlk UTC ölçümünde devirli Alt Hesap Mizanı'nın SOĞUK çağrısı 42 ms → 5.639 ms (2026: 37 → 5.600). 55155d30e (devir CTE'sini evrak başına yeniden okumak yerine evrak başına arama)
yetmedi (yüklü makinede ~4,2 sn). Plan dökümü (`b6-plan` ölçüm kopyasında, geçici; asıl ağaç değişmedi): devir günü araması `idx_cheque_events_kind (kind=?)` ile her evrak için BÜTÜN
devir olaylarını tarıyordu (yeni yıl dosyasında 6.148 olayın hepsi 'devir'; satır 3 tek başına 4.818 ms) — veritabanında planlayıcı istatistiği yok, evrak dizini
(`idx_cheque_events_cheque`) seçilmiyor. 5ab6a874c: `+kind` (tekli artı kind dizinini kapatır) — aynı satır 24–32 ms, çağrı 180 / 237 ms (yük 9,5'te, ölçüm kopyasının ek dökümüyle
birlikte); sonuç özetleri değişmedi (0a5e31f9…, 4f53cda1…). Geçerli ölçüm (§6 HIZ): soğuk 51 / 57 ms UTC, 60 / 43 ms İstanbul (taban 40 / 35, 45 / 37).

İkinci bulgu (devirsiz Nakit Akış Projeksiyonu / Alacak Yaşlandırma medyanı bu turda birkaç yüzde yüksek): a8e147c23 — devirsiz dosyada ek sıra anahtarı eklenmez, sorgu
tabanla aynı; odak ölçümünde kalan fark yönü değişen gürültü (§6 HIZ). İş 1 testleri a8e147c23 ile iki TZ 14/14 (`d4a11-1b-UTC`, `d4a11-1c-Istanbul`).

## 9. DEVİR NEDEN DURDU
Bu turda eklenen / değişen / kaldırılan neden YOK. 'pos-bekleyen' KALKMADI (İş 2 DUR) — cümle AYNEN: başlık "Bankaya Geçmemiş POS Tahsilatı Var"; ne oldu "Devir için son işlem
tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL."; neden "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor;
devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor."; ne yapmalı "Banka › POS'ta valörü 31.12.2026 ya da öncesi olan bütün POS tahsilatlarının
bankaya geçişini işleyin.". Mahsupsuz ay cümlesi AYNEN (yeni 'ne yapmalı' adımı EKLENMEDİ — İş 3 sorusu): "KDV Mahsubu Yapılmamış Ay Var" / "Aralık 2026 KDV mahsubu yapılmamış
(Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL)." / "Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın."

## 10. KULLANICIYA SORULMALI
S-D4A11-1 (İş 3 — 'Sırayla Mahsup Et'in 'devredilen yıl'ı): KDV Mahsup Fişi ekranında devir tarihi (K) yok; devir ön denetimi yılı devir isteğinin K'sinden alıyor. Düğme hangi
yılın mahsupsuz aylarını sırayla mahsup etsin?
- A (ÖNERİ): bugünün yılı − 1 (son devirden sonraysa; değilse düğme görünmez) — devir sihirbazının bugün önerdiği K ile aynı yıl; yaygın programlarda yıl sonu işlemleri geçen mali yıl için yapılır.
- B: son devirden sonraki ilk yıl (iki yıldır devir yapılmamış dosyada en eski devredilmemiş yıl).
- C: açılır listede seçili ayın yılı (kullanıcı ayı seçer, düğme o yılın o aya kadar mahsupsuz aylarını sırayla yapar).
- D: Uç durum böyle kalsın (BİLİNEN SINIR) — düğme yapılmaz; ön denetim cümlesi tek tek mahsubu söylemeye devam eder.
(İki yıldan uzun süre devir yapılmamış dosyada A / B / C farklı yıl verir; tek yıllık dosyada üçü aynı.) Para / defter kuralı (ders 43) değil, ekran tanımı — ama kapsamı kullanıcı kararıydı.

## 11. BAŞ MİMAR KARARI GEREKİYOR
1. İş 2 (X — K'de bankaya geçmemiş POS satışının taşınması): X.2 (2)'nin "108.T açılışı = brüt" varsayımı banka POS'unda tutmuyor (komisyon satışta yazılıyor: K'de 108 = 780, 653 = 20;
   ödeme kuruluşunda 108 = 800, komisyon aktarımda). Öneri: devir izli POS kaynak satırı yeni yılda B 108.T BRÜT / A 519, ayrıca ≤K'de yazılmış komisyon için A 108.T / B 519 açılış
   satırı (ödeme kuruluşunda 0) — 108.T açılışı = K'deki defter bakiyesi (net). Alternatif: kaynak satır NET tutarla. İkisi de ders 43 sınırında (POS açılışının defter kuralı) →
   büyük olasılıkla kullanıcıya iki seçenek + öneri.
2. İş 1 S10 (vadeli Borç Yaz devirli ↔ devirsiz): devirsiz yaşlandırma faturasız hareketi HAREKET gününden, devir kalemi Borç Yaz'ın VADESİNDEN yaşlandırıyor (yeni yıl dosyasında
   asıl hareket günü yok). Seçenekler: A — devir kalemine asıl hareket gününü yazan alan (göç 64) ve yaşlandırma onu kullanır (devirli = devirsiz); B — BİLİNEN SINIR (devirli dosya
   vadeyi gösterir); C — devirsiz yaşlandırma da faturasız harekette vadeyi kullanır (devirsizin bugünkü sayıları değişir — para / rapor kuralı, kullanıcıya). Öneri: A ya da B
   (C yalnız kullanıcı kararıyla).
3. B6B eşdeğer mutantı: verme gününü devrin gününe taşıyan satır bugün ölü savunma (Ana Defter'deki eşiyle aynı); kalsın mı (önerim: kalsın — iki rapor aynı kuralı taşır).

## 12. SONRAKİ DEVİR TURUNA (İş 5 — zaman; YÜKSEK yok)
5a sıfırlamada KDV açılışı + arşiv başvuruları, kilidin devir tabanına bağlanması; 5b B7 devir cümlesi; 5c D1 devir satırının düzenlenemezliği işareti; 5d D2 'Bu Ay' toplamları;
+ İş 2 (karardan sonra), İş 3 (yanıttan sonra; mahsupsuz ay cümlesine 'Sırayla Mahsup Et' adımı), S10 (karardan sonra).

## 13. D4c TUR 2 / D5 GÖREV METNİNE
X.4 (6): bekleyen POS satışlı devrin kabul testi İş 2 kararından sonra. B5 'Faturasız' sütunu: devirli dosyada her açık kalem 'Faturasız' sayılıyor (devirsiz boş) — B4 testleri bu
sütunu karşılaştırma DIŞINDA tutuyor; D4c TUR 2 / D5 düzeltince `test/devir-d4a11-yaslandirma.test.mjs`'teki dışlama kaldırılmalı.

## 14. KİLİT 4b-2 / GİDER ÖDEMESİ / ÖDEME HATIRLATMA GÖREV METNİNE
Yaşlandırmanın dağıtım sırası değişti (`reconcileReceivables`): çağıranlar Alacak Yaşlandırma ve Nakit Akış Projeksiyonu (`skip`). Ödeme Hatırlatma / Vade Takip / Açık Faturalar bu
işlevi çağırmıyor — Ödeme Hatırlatma turu yaşlandırmaya bağlanırsa devirli dosyada vadesiz devir satırlarının EN SON kalanı aldığını bilmeli; Gider Ödemesi tedarikçi tarafı (borç
yaşlandırma) bu işlevi kullanırsa aynı kural. Kilit: değişiklik kilit iletisine dokunmadı.

## 15. KURU BİRLEŞİM (`git merge-tree --write-tree`, dal ucu 44f186edc; 5ab6a874c ile de aynı sonuç)
`origin/claude/epic-thompson-w0lc2l` (9942039c8; önce 4acef7a56) çakışmasız; `t252-c6on-uc` çakışmasız; `t252-bkt3-sinama2` ve `t252-se2-sinama1` çakışmasız (aynı ağaç);
`origin/claude/ajan-252-d4a9` (82d0fe5df) çakışmasız. Hepsinde çıkış 0.

## 16. DOĞRULANMADI / DENENMEYEN / BİLİNEN SINIRLAR
- DOĞRULANMADI: Nakit Akış Projeksiyonu'nun 'Faturasız Cari Alacağı' satırında ayırt edici veri (iki veride de satır yok — taban = bu tur yalnız eşitlik); iki sekme (Rapor Merkezi
  ortak katmanı); İş 1'in 2.5.1 gerçek koduyla üretilmiş veride denenmesi (sınıf verisi bu turun koduyla — eski sürüm verisi devirsiz).
- DENENMEYEN: İş 2, İş 3, İş 5 (kod yok); e2e'lerin Windows'u (CI'de); ekran yürüyüşü (ana oturumda).
- SIRA: tasarım notu (g) R / T / K kodundan SONRA, (c) İş 4 kodundan SONRA yazıldı (yeniden üretimler koddan önce alınmıştı).
- Kâhin koşuları: defter / cari iki TZ ve sürücü UTC b24c894 ağacıyla (55155d30e / 5ab6a874c öncesi; aradaki değişiklik yalnız alt mizanın sorgu planı, sonuç özetleri aynı); sürücü
  İstanbul 9c8c3415f ağacıyla başladı; a8e147c23 (devirsiz yaşlandırma sorgusu) koşu sürerken yazıldı — senaryolar ayrı süreçte yüklendiği için bir kısmı yeni dosyayı
  okumuş olabilir; iki sürüm de devirsizde aynı SQL'i, devirlide aynı sırayı üretir, sayılar taban ile birebir aynı çıktı.

## 17. SONRAKİ SÜRÜME — yok.

## 18. CI LİSTESİNE EKLENECEK
`test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` (ci.yml e2e listesi — ana oturum ekler). Birim testleri (`test/devir-d4a11-*.test.mjs`, değişen testler) `test/**/*.test.mjs` ile kendiliğinden.
Ders 58 tarayıcıları iki TZ yeşil (lisans 5/5, platform 8/8, yazım 6/6, ci-kapı 4/4, kanıt aracı 50/50).

## 19. KILAVUZ ÖNERİSİ (kılavuza dokunulmadı)
- Devirden sonra yaşlandırma: "Devirden sonra Alacak Yaşlandırma açık faturaları asıl vadeleriyle gösterir; geçen yılın kapanmış hareketlerinin özeti en son dikkate alınır."
- K'de bekleyen POS satışıyla devir: bugünkü gibi "Devirden önce Banka › POS'ta valörü yıl sonuna kadar olan POS tahsilatlarının bankaya geçişini işleyin." (İş 2 kararına kadar).
- 'Sırayla Mahsup Et': İş 3 yanıtından sonra.

## 20. COMMIT LİSTESİ (dal `claude/ajan-252-d4a11`)
adcd0ccc9 (İş R), ccc3c67f7 (İş T), 579b58b3a (İş K), 55fca0bdb (BKT-3 e2e beklentisi), 7cc7d9552 (tasarım notu a/e/f/g), 87bf22649 (İş 1 + testler), c66bf3fa9 (İş 4),
fcc8ed49a (tasarım notu b/c/d), b24c89409 (rapor taslağı), 93e74b986 (kanıt), c7521c37e (B6 ön koşul testi), 55155d30e (hız düzeltmesi 1 + taslak), 5ab6a874c (hız düzeltmesi 2: `+kind`), 9c8c3415f (kanıt + taslak), a8e147c23 (devirsiz yaşlandırma sorgusu tabanla aynı), 676be5111 (kanıt: kâhin, hız), 0fa6f8065 (kanıt: mutasyon + taslak), 44f186edc (kanıt: tam test), 0d9e826da (kuru birleşim), ve bu satırı yazan son rapor commit'i.
Dal ucu: bu raporu taşıyan son commit (kodun son hâli a8e147c23; sonrası yalnız kanıt / belge).

## 21. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (iki TZ)
- `node --test --test-concurrency=1 test/devir-d4a11-yaslandirma.test.mjs test/devir-d4a1-uzman.test.mjs test/devir-d4a11-alt-mizan.test.mjs test/platform-tasinabilirlik.test.mjs`
- `node test/kilit-mutasyon-251.mjs` (kuru: 42/42)
- `node test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs`, `node test/e2e/senaryo-bkt3-canli-yukleme-252.mjs` (+ komşular: bkt2-canli, bkt2-rapor-merkezi, grup-raporu, raporlar, süzgeç çubuğu yarışı)
- eski kod kırmızısı: `t252-d4a11-taban` (7bb56d471) ayrı kopyasında aynı dosyalar (ders 51: e2e'lerin eski kopyaya yeni test girer — test değişikliği kendisi kanıt).
- hız: `flock -x … olcum.lock bash scratchpad/d4a11/betik/hiz11.sh <TZ> <sıra>`; alt mizan soğuk çağrı `node scratchpad/d4a11/betik/b6-hiz.mjs <kök> <devirli veri>`.
- kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter`, `node test/bagimsiz/muhasebe-surucu/kos.mjs --program <kök> --cikti <klasör>`.
