# KİLİT PAKETİ TUR 3 raporu (2.5.2) — G1 takvim / Anlık Durum önbelleği, SK-65 = A kilit zinciri, G3 S255 + kilit; G2 Mahsup Et → KULLANICIYA SORULMALI

Taban `t252-kilit3-taban` (bb6495899; reset ile doğrulandı). Dal `worktree-agent-ad783d6aae284dec7`, yedek dalı `claude/ajan-252-kilit3`. Ürün kodunun son hâli 7e503b606 (sonrası yalnız test aracı / kanıt / rapor).
Model adı hiçbir yerde yazılmadı. Kâhin MODEL dosyaları okunmadı, `test/bagimsiz/**` yazılmadı (senaryo girdileri ve kâhinin KARARLAR.md'sindeki Y34-4 / Y34-6 metni okundu — §9'daki S-K3-2 için).

## §0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra; örnek sayılar kâhinin d75 / d71 kurgusundan, bugün 15.01.2027)
1. **Takvim (zil, Tahsilat Takvimi şeridi) ve Anlık Durum kartı — Dönem Kilidi değişince artık GÜNCEL sayıyı gösterir (G1).** Önce: kilit değişimi takvimin ve Anlık Durum'un önbellek anahtarını
   değiştirmiyordu; fatura kartı, Açık Faturalar, cari kartı ve Vade Takip yeni sayıyı gösterirken takvim / zil / Anlık Durum ESKİ kilidin sayısını gösteriyordu. Örnek — kilit 31.12'den 30.06'ya
   GERİ alınınca: takvimde Tahsil Edilecek Fatura TF2 **280,00 → 408,00**, Tahsil Edilecek Borç (tb) **1.245,40 → 1.117,40**, FF3 ve MHF3 kalemleri (10.000,00, gecikmiş) **yoktu → var**;
   Anlık Durum alacak gecikmişi **1.180,00 → 21.308,00** (cari kartlarının Gecikmiş Borç toplamı). Kilit kaldırılınca aynı. Kilit değişmeyen günlük kullanımda değişiklik yok.
2. **SK-65 = A — kilit GERİ alınıp ya da KALDIRILIP yeniden İLERİ konunca eski kilidin günü bağın sınırında sayılmaz.** Cari kartı / Cari Listesi Gecikmiş Borç, fatura kartı açığı, Açık Faturalar,
   Faturalar listesi, takvim, Vade Takip, devir ön izlemesi (tek borç sırasının bütün okuyucuları). Kararın örneği 31.12 → 30.06 → 10.01 (ve d75 sırası 31.12 → 10.01 → 30.06 → 10.01;
   kaldırma kolu 31.12 → kaldır → 10.01): T carisi **280,00 + 1.245,40 → 408,00 + 1.117,40**, Gecikmiş Borç **280,00 → 408,00**; F carisi FF3 **0 → 10.000,00** (gecikmiş), Borç fb2 Kalan
   **10.000,00 → 0**. DEĞİŞMEYEN: tek kilit, yalnız İLERİ alınan kilit (S-T4-1-K-İ = A — 280,00 / 1.245,40), kaldırıp AYNI güne yeniden koyma (280,00), aynı güne yeniden kaydetme, iki kez geri
   alma (408,00). Bakiye hiçbir durumda değişmez.
3. **Mevcut Borç kartının içine aldığı faturaya kilitten sonra bağlı tahsilat (G3 — 28 = A + S255 = A).** Kilitli dönemde bağsız tahsilatla kapanmış GÖSTERİLEN açık (kartın almadığı kısım)
   kilitten sonraki bağla artık yeniden açılmaz; bağ bağsız ödeme gibi vadesi en önce gelen açık borca gider. Örnek (SKF 900; kart 600 / 3 taksit, ilk vade 01.02; 10.12 bağsız 300; kilit 31.12;
   SKF2 300 (05.01); 10.01 300 SKF'ye bağlı): SKF2 açık **300,00 → 0**, Gecikmiş Borç **300,00 → 0**, kartın Tahsil Edilen'i **300,00 → 0** (Kalan **300,00 → 600,00**; taksit 1 / 2 ödenen
   200 / 100 → 0), SKF'nin kendi açığı **300,00 → 600,00** (kartta 600, gösterilen 0 — aynı); bakiye 600,00 aynı. Kilit kaldırılınca / kartsız faturada DEĞİŞMEDİ. Tur 2'nin BM (d) notu bu
   sınıfta da çıkar: cari kartında 10.01 tahsilatının altında "Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti."
   ve SKF'nin kartında Kapatanlar altında (§10 (3) — metin nüansı).
4. **DEĞİŞMEYEN (KULLANICIYA SORULMALI S-K3-1):** Mahsup Et kabul → geriye tarihli bağsız → kilit sınıfında (d75 MH) fatura durumundaki MHA / MHF3 — program bugünkü gibi (§9).

## §1. KÖK NEDEN TABLOSU (iş 1 — koddan ÖNCE; commit edildikten sonra düzeltmeye geçildi)

Yeniden üretim (a): kalıcı test `test/kilit3-zincir-252.test.mjs` (kurgu `test/fixtures/kilit3-zincir.mjs` — kâhinin d75 / d71 senaryolarının ADIMLARIYLA aynı, programın API'si; sayılar yanıt
gövdesinden ve veri tabanından). Tabanda KIRMIZI, iki TZ'de BAYT BAYT aynı 46 fark satırı (`docs/kanit/2026-12-02/kilit3-taban-kirmizi-*`). Kâhin sürücüsü de tabanda koşuldu
(d66 / d71 / d75): girdideki 50 satırın hepsi aynı değerlerle yeniden üretildi.
Eski kodlarda (b): CI dışı `test/kilit3-olcum.mjs --kok <kopya>` — aynı kurgu, k1 31.12 → k2 10.01 → k3 30.06 → k4 10.01 → k5 kaldır; kopyalar `git archive` ile /dev/shm/kilit3-k3/
(calisma = tabanın 1. ebeveyni 4da2c2195 (kilitsiz çalışma dalı), t251 = `t251-kilit-taban`, v250 = `v2.5.0`); dört kodda UTC = İstanbul BAYT BAYT (`docs/kanit/2026-12-02/kilit3-olcum-oncesi-*`).

| # | Grup / fark (girdi satırları) | Program (taban) | Beklenen | Hangi kodda doğdu (b) | Kök neden (c) | Sınıf (d) |
|---|---|---|---|---|---|---|
| 1 | **G1 TAKVİM** — d66 k2 (AF2, EF2, FF3, HF2, IF2, KF2, TF2, tb), d75 k3 / k5 (FF3, MHF3, TF2, tb) — 16 satır | kilit değişince takvim (`GET /api/workspace/dues` — zil, Tahsilat Takvimi şeridi) ÖNCEKİ kilidin sonucunu gösteriyor (k3: TF2 280,00 / tb 1.245,40 / FF3 yok); AYNI anda fatura kartı, Vade Takip, cari kartı güncel (408,00 / 1.117,40 / 10.000). Aynı bayatlık Anlık Durum kartında (alacak gecikmişi k3: 1.180,00 ↔ cari kartları 21.308,00) | takvim = fatura açığı / Kalan (madde 4, K6.3) | önbellek anahtarı 2.0.15'ten (dues) / Ç5-B'den (25c449d9c, overview gecikmişi TYK'dan) beri kilitsiz; GÖRÜNÜR oldu: tur 2 `1fb3f766` (S-T4-1-K = A — kilit değişimi artık sayıyı değiştiriyor; calisma / t251 / v250'de kilit değişimi bu kurguda sayıyı değiştirmiyor → takvim = kart) | `server/routes/dues.mjs:70` takvim önbelleğinin anahtarı = tablo + taksit + çek + **fatura parmak izi** (`server/routes/invoices.mjs:5515` — fatura ve cari satırı sayısı / damgası) + banka planı + **cari vade parmak izi** (`server/routes/accounts.mjs:2294`) — Dönem Kilidi (ayar `ledger.lockedUntil` + denetim izi) HİÇBİRİNDE yok; kilit yazımı bu anahtarları değiştirmiyor → eski sonuç döner. Anlık Durum (`server/routes/overview.mjs:88`) aynı iki parmak izini kullanıyor. (Tek borç sırasının kendi önbellekleri — `invoices.mjs` settleKey / LOCK_PRINT — kilidi görüyor; fatura kartı / liste / cari kartı / Cari Listesi / Vade Takip bu yüzden güncel.) | **PROGRAM HATASI** (madde 4 / K6.3: kalem tutarı = açık / Kalan — aynı yardımcı, aynı sonuç) |
| 2 | **SK-65 (kilit zinciri)** — kâhin d75 k4'te SUSUYOR (SK-65 = A yanıtlandı, kâhine girmedi); bu kurguda k4: TF2 280,00 / tb 1.245,40, FF3 0, MHA 10.000 | 31.12 → 10.01 → 30.06 → 10.01'de bağın sınırı 31.12 (geri alınmış gün) | SK-65 = A: geri alınmış / kaldırılmış kilidin günü sayılmaz → 408,00 / 1.117,40 (kararın örneği AYNEN); F: FF3 10.000; MH: MHA 0 | tur 2 `1fb3f766` (calisma / t251 / v250 yazım anı okuması — 408) | `server/lib/obligation-queue.mjs:88` `bondLockOf` sınır günlerini izdeki BÜTÜN kilit günlerinden (`lockAtOf(...).values` — tekil, sıralı) alıyor; yalnız güncel kilitle üstten kırpıyor (`best > now ? now : best`). Geri alma / kaldırma izdeki eski günü silmiyor → sonradan İLERİ konan kilitte eski gün (31.12) yeniden "son kilit günü" oluyor | **PROGRAM HATASI** (SK-65 = A'nın açık metni; görev metni iş 2) |
| 3 | **G3 S255 YOLU + KİLİT** — d71 k1 / k3 (SK gecikmiş, SKF / SKF2 açık · gösterilen · kartta, KSK ödenen / kalan / taksit1–2) — 20 satır + takvim SKF2 (2) | k1 / k2: SKF2 300 açık, gecikmiş 300, KSK ödenen 300 (200 + 100), SKF kendi 300 (kartta 300) — kilitsiz sonuçla AYNI | 28 = A + S255 = A: kilitli dönemde 10.12 bağsız 300 SKF'nin GÖSTERİLEN açığını kapatmış; 10.01 bağı onu açamaz, 300 bağsız gibi en eski açık borca (SKF2): SKF2 0, gecikmiş 0, KSK ödenen 0 / kalan 600, SKF kendi 600 (kartta 600) | v2.5.0'da da AYNI (v250 / t251 / calisma / taban dört kodda aynı sayı) — S255 (20bd65d52, İzleyen tur 4) kilit sınırına bağlanmadan girdi | `server/lib/obligation-queue.mjs:626` `linkCap` sınırı faturanın TAMAMINDAN ölçüyor: tutar (900) − kilide kadar bağsız kapanan (300) − öbür kapatıcılar (0) = 600; bağ ise yalnız kartın TUTMADIĞI kısma yazabiliyor (`:722` `held` = kartın aldığı 600). Sınır 600 ≥ bağ 300 → bağ kesilmiyor; sınırlı geçişte bağ gösterilen 300'ü kapatıyor, 10.12 bağsız para kartın taksitlerine kayıyor (ölçüm geçişinde aynı para gösterilen açığı kapatmıştı) | **PROGRAM HATASI** (28 = A "kilitli dönemde bağsız ödemeyle kapanmış kalem kilitten sonraki bağla yeniden açılmaz" — burada açılıyor; S255 = A "gösterilen açık") |
| 4 | **G2 MAHSUP + KİLİT ZİNCİRİ** — d75 k1 / k2 MHA (YENİ) ve MHF3 (SÜREN) açık / gösterilen / liste — 12 satır | fatura durumunda MHA 10.000 açık (ödenecek), MHF3 10.000 açık; NET görünümde ikisi netleşir (gecikmiş 0, takvimde MHF3 yok, mb Kalan 10.000) | kâhin: MHA 0, MHF3 0 (mb 10.000) — Mahsup Et alış tarafını kapatır, satış tarafının kesilen kısmı bağsız gibi en eski açık alacağa (MHF3) | MHA: tur 2 `1fb3f766` (kilitten ÖNCE yazılmış, tarihi kilitten sonra Mahsup Et artık kurala giriyor; calisma / t251 / v250: kural yok, Mahsup Et MHF1'i kapatır, MHA 0, geriye tarihli bağsız mb'yi kapatır → MHF3 10.000). MHF3 dört kodda 10.000 (eski kodlarda kural uygulanmadığı için — kâhinin 0'ı kilit kuralının sonucu) | `server/lib/obligation-queue.mjs:663–672` Mahsup Et kilit sınırında İKİ belgeyi BİRLİKTE kırpıyor (`take` hem satışa hem alışa): MHF1 kilit anında geriye tarihli bağsızla kapanmış → sınır 0 → Mahsup Et HİÇ uygulanmıyor; kesilen 10.000 hiçbir yere dağılmıyor (ödemedeki `lockFreed` / bağsız dağılım karşılığı yok). NET görünümde alış faturası karşı yönlü kalem olarak alacakla netleşiyor (S92) — gecikmiş ve takvim iki okumada aynı | **KARAR GEREKİYOR → KULLANICIYA SORULMALI (S-K3-1)**: kararlar Mahsup Et'in kesilen kısmının KARŞI belgeye (alış faturası) ne yapacağını söylemiyor — 28 = A "bağ bağsız ödeme gibi dağılır" (alış kapanır, satış tarafı en eski alacağa) ↔ karar (5) "karşı yönlü iki fatura birbirini yalnız Mahsup Et ile kapatır" (Mahsup Et kesilince alış açık kalır). KODLANMADI (ders 43) |

Ek gözlem (fark listesinde YOK, aynı kök neden 1): Anlık Durum kartının alacak gecikmişi (ve mobil özetin aynı kaynağı) kilit değişince eski — kalıcı testte k3'te kırmızı.

**Girdinin 50 satırının sonucu (G — 'açıklanmamış' YOK):** G1 16 satır → DÜZELTİLDİ (kök neden 1; test `kilit3-zincir-252`); d75 k4 (kâhin SUSUYOR) → SK-65 = A DÜZELTİLDİ (test `kilit3-sk65-252`);
G3 20 satır + takvim SKF2 2 satır → DÜZELTİLDİ (kök neden 3; testler `kilit3-s255-kilit-252`, `kilit3-zincir-252`); G2 12 satır → KULLANICIYA SORULMALI S-K3-1 (§9; KODLANMADI; testte yalnız
iki okumada aynı sayılar). Yeni kodla kâhin sürücüsü (d66 / d71 / d75, iki okuma `docs/kanit/2026-12-02/kilit3-kahin-*`): girdideki 50 satırdan kalan YALNIZ G2'nin 12 satırı (d75 k1 / k2 MHA ×3 ve MHF3 ×3);
d71'de kalan 7 yapım aşaması kaydı başka paketlerin (KIK ×6 Ç7b BM-KS-2, `adim:mm:neden` sürücü eşlemesi) — kilit paketi kaydı değil, değerleri tabanla aynı.

## §2. DEĞİŞEN DOSYALAR (taban → dal ucu)
- `server/lib/obligation-queue.mjs` — `lockChainOf` (YENİ, kilit zinciri — SK-65 = A); `lockAtOf` izden zinciri de verir (`chain`); `bondLockOf` sınır günlerini zincirden okur (önceden izdeki bütün
  günler + güncel kilitle kırpma); `linkCap` sıra 3 bağında kartın tuttuğu kısmı (`held`) düşer (G3). Karşılıksız çek (S11 / S18 / S19) yazım anı okuması DEĞİŞMEDİ.
- `server/lib/obligation-input.mjs` — `lockPrintOf` (YENİ; Dönem Kilidi'nin denetim izi + ayarı — tek yardımcı).
- `server/routes/invoices.mjs` — fatura parmak izine (`fingerprint` — takvim ve Anlık Durum anahtarı) ve bütün carilerin kuyruk önbelleğinin kilit izine (`accountPrints` LOCK_PRINT; önceden yalnız
  denetim izi) `lockPrintOf`.
- `server/routes/accounts.mjs` — cari vade parmak izine (`dueFingerprint` — takvim ve Anlık Durum anahtarı) `lockPrintOf`.
- İstemci, preflight, plan okuyucu, göç, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**`: DOKUNULMADI.
- Testler (YENİ): `test/kilit3-zincir-252.test.mjs`, `test/kilit3-sk65-252.test.mjs`, `test/kilit3-s255-kilit-252.test.mjs`; fikstür `test/fixtures/kilit3-zincir.mjs`; CI dışı ölçüm
  `test/kilit3-olcum.mjs --kok <program kökü>`.
- Testler (DEĞİŞEN, beklenti DEĞİŞMEDİ): `test/kilit-mutasyon-251.mjs` (P1–P4 + `--secim`; M2 / N5'in kaynak metni yeni satıra taşındı — anlam aynı), `test/kilit-v250-sinif.mjs` ("zincir" kipi),
  `test/fixtures/kilit-v250-beklenen-farklar.json` ("zincir" bölümü — her fark karar numarasıyla). Mevcut hiçbir testin beklentisi değişmedi.

## §3. TARAMA (ders 10; `git grep` — değişen yardımcıların çağıranları ve tek borç sırasının sonucunu SAKLAYAN önbellekler)
| Değişen | Çağıran / yol | Durum / test |
|---|---|---|
| `lockChainOf` / `lockAtOf.chain` / `bondLockOf` | `obligation-queue` queueOnce (faturaya bağ, iade → asıl fatura, Mahsup Et, kart bağı / havuzu), `withPosRefunds` (S-KD3-1 = a); `lockAtOf` ← `obligation-input` lockResolver ← tek borç sırasının bütün girdileri: `routes/invoices` obligationsFor / obligationsOf / allSettled (cari kartı, Cari Listesi, fatura kartı / listesi / Açık Faturalar / Kapatanlar, takvim, Vade Takip, Nakit Akış, Anlık Durum, taksit kartı — `routes/plans`, Rapor Merkezi), `lib/bank/doubtful` (şüpheli kuyruğu, Değersiz sınırı), `lib/devir/plan-reader` (devir planı + devirsiz eşdeğer) | kilit3-sk65 (saf + API), kilit3-zincir, kilit2-s-t4-1-k, kilit-s-kd3-1, kilit2-s-sur-1, devir-d3-*, supheli-* (komşu koşusu) |
| `linkCap(…, held)` (yalnız sıra 3) | queueOnce invoiceLinks(3) — S255 tutulan kısım; sıra 4 (iade) ve Mahsup Et / kart bağı DEĞİŞMEDİ | kilit3-s255-kilit (4 sınıf), izt4-s255, tyk-kilit-*, s229 / s230, kilit-s-t4-1 (komşu) |
| `lockPrintOf` | `routes/invoices` fingerprint → `routes/dues.mjs:70` (takvim / zil), `routes/overview.mjs:97` (Anlık Durum kartı + mobil özet `lib/mobile.mjs` /api/mobil/overview); `routes/accounts` dueFingerprint → dues.mjs:54, overview.mjs:99; `routes/invoices` accountPrints LOCK_PRINT → allSettled artımlı önbellek | kilit3-zincir (k3 / k5 takvim, Anlık Durum, Cari Listesi), dues / takvim-* / tyk-onbellek / hiz-243 (komşu) |
| Önbellek taraması (tek borç sırasının sonucunu saklayan HER yer) | dues (DÜZELDİ), overview kart (DÜZELDİ), invoices settledCache / oneCache (settleKey = total_changes + data_version + gün — kilit yazımı değiştirir; LOCK_PRINT artık ayarı da içerir), plans queueOf (allObligations), `lib/bank/doubtful` belleği (total_changes · data_version), devir plan okuyucu (`devirVeriSurumu` kilidi içeriyor), reports allCalendar (yalnız tablo — tek borç sırası okumaz), overview vade-takip / nakit-akisi / Rapor Merkezi / WhatsApp seçimi (önbelleksiz okuma) | kâhin d66 / d71 / d75 (takvim, Vade Takip, projeksiyon, hatırlatma) |

## §4. YENİ TESTLER — eski kod (taban; AYRI kopya `git archive t252-kilit3-taban` → /dev/shm/kilit3-k3/eski, YALNIZ yeni test dosyaları + fikstür — ders 23, 51) ↔ yeni kod
Eski kod: **17 testte 8 kırmızı / 9 yeşil, UTC = İstanbul BİREBİR**; yeni kod: **17 / 17 UTC ve İstanbul** (son hâl `kilit3-son-eski-*`, `kilit3-son-yeni-*` — commit 2eda34471, kirli 0; ilk koşu
`kilit3-ilk-*` aynı sayılar). Ekran: yeni senaryo `senaryo-kilit3-takvim-252` yeni kodda **9 / 9**, eski kodda (DEPO) **4 kırmızı** — şerit eski kilidin sayısında (TF2 ₺280,00, Borç ₺1.245,40,
FF3 kalemi yok) ve Selim'in kartında not yok (`waitForSelector [data-lock-cut]` zaman aşımı — bağ kesilmiyor, G3).
| Test | Eski kod | Kırmızının NEDENİ (ileti okundu — ders 38) | Yeni |
|---|---|---|---|
| kilit3-zincir-252 (1) | kırmızı | k1 / k2 SK: `fatura:SKF2:acik: program 30000 ↔ beklenen 0`, `kart:KSK:odenen 30000 ↔ 0` (G3); k3 / k5: `takvim:fatura:TF2: program 28000 ↔ beklenen 40800`, `takvim:hareket:tb 124540 ↔ 111740`, `takvim:fatura:FF3 yok ↔ 1000000`, `takvim:fatura:MHF3 yok ↔ 1000000`, `Anlık Durum gecikmiş 118000 ↔ cari kartları 2130800` (G1); k4: `fatura:TF2:acik 28000 ↔ 40800`, `fatura:FF3:acik 0 ↔ 1000000`, `fatura:MHA:acik 1000000 ↔ 0` (SK-65) | 1 / 1 |
| kilit3-sk65-252 saf (7) | 3 kırmızı (z-1/2/4/8, z-3, z-5/6) | `queue.lockChainOf is not a function` (yeni işlev) ve z-5'te `bondLockOf` 31.12 (kaldırılmış gün sayılıyor); z-7, z-9, tek kilit / İLERİ, z-10 eski kodda YEŞİL (beklenen: bu sıralarda tur 2 ile aynı sonuç) | 7 / 7 |
| kilit3-sk65-252 API (5) | 2 kırmızı (z-5, z-3) | `fatura:TF2:acik: program 28000 ↔ beklenen 40800`, `fatura:FF3:acik 0 ↔ 1000000` (geri alınmış / kaldırılmış 31.12 sayılıyor); z-6 / z-7 / z-8 eski kodda YEŞİL (beklenen) | 5 / 5 |
| kilit3-s255-kilit-252 (4) | 2 kırmızı ((a) kilitli, (b)) | (a) `skf2 30000 / cardPaid 30000 / overdue 30000` (beklenen 0 / 0 / 0); (b) `skf2 30000 / cardPaid 10000` (beklenen 20000 / 0); (a) kilit kaldırılınca ve (c) eski kodda YEŞİL (beklenen: düzeltme bu sınıfları değiştirmez) | 4 / 4 |

## §5. KABUL KOŞULLARININ SAYILARI (ürün kodu 7e503b606)
- **A** yeni testler: eski kodda 8 kırmızı (nedenleri §4), yenide 17 / 17 UTC ve İstanbul.
- **B** mutasyon `test/kilit-mutasyon-251.mjs` (kopya `git archive HEAD server client test package.json`): **24 / 24 yakalandı, UTC ve İstanbul** (tur 1 + 2'nin 20'si + P1–P4; §6).
- **C** v2.5.0'ın GERÇEK koduyla sınıf sınıf `test/kilit-v250-sinif.mjs` (yeni "zincir" kipi dahil): **132 / 132 UTC ve İstanbul**; fark YALNIZ beklenen farklar dosyasındaki sınıflarda: tur 1 / 2'ninkiler AYNEN +
  zincir k1 / k2 T (S-T4-1 = A), MH (S-T4-1-K = A; S-K3-1 soru — fatura durumu), SK (28 = A + S255 = A — tur 3), k3 / k5 F (S-T4-1-K = A), k4 F (SK-65 = A); yeni kod her kipte kararın sayısı; bakiye aynı. Açıklanmamış fark 0.
- **D** devir gerçek veri (`test/devir-d3-gercek-veri.mjs --eski v2.5.0`; her tohum ayrı koşu ~12–13 dk — TEST BÖLME): UTC t11 / t7 / t23 **22 / 22 · 22 / 22 · 22 / 22**; İstanbul t11 / t7 / t23
  **22 / 22 · 22 / 22 · 22 / 22**; her koşuda "BEKLENEN FARK (S-T4-1)" **0 cari, 0 karşılaştırma**, devirsiz eşdeğer sınıf dışı fark **0** (3.684 / 3.684 / 3.852 karşılaştırma). Açıklanmamış fark 0.
- **E** komşular (`git grep` taraması — tek borç sırası / girdisi / takvim / Anlık Durum / kilit ucu / kart / Mahsup Et çağıranları — + ad taraması: 282 dosya, `docs/kanit/2026-12-02/kilit3-komsu-listesi.txt`;
  TEST BÖLME 3 parça, her biri ≤ 14 dk):
  | Parça | Dosya | UTC | İstanbul |
  |---|---|---|---|
  | p0 | 95 | 949 / 949 (11 dk) | 949 / 949 (11 dk) |
  | p1 | 97 | 1.039 / 1.039 (11 dk) | 1.039 / 1.039 (11 dk) |
  | p2 | 90 | 1.021 / 1.021 (14 dk) | 1.021 / 1.021 (14 dk) |
  | **Toplam** | **282** | **3.009 / 3.009** | **3.009 / 3.009** |
  Mevcut testlerin hiçbirinin beklentisi değişmedi.
- **F** ekran senaryoları (UTC; `kilit3-e2e-*`): `senaryo-kilit-kural-farki-251` **12 / 12**, `senaryo-kilit2-bag-izi-251` **7 / 7**, yeni `senaryo-kilit3-takvim-252` **9 / 9** (eski kodda 4 kırmızı).
- **G** girdinin her satırı: §1 sonu — açıklanmamış YOK.
- **Ek — kâhinler (kodunu okumadan; yeni kod, UTC):** cari kâhini BÜTÜN senaryolar (`kos.mjs --mutasyonsuz`) — 29.339 denetimin 29.205'i geçti; kalan 134'ün **128'i 'YAPIM AŞAMASI KAPANDI'**
  (yapım aşaması listesindeki 134 'Kilit paketi' kaydından 128'i kapanıyor: d66 68, d71 22, d75 38 — liste yeniden üretilince silinir) ve **6'sı G2'nin YENİ MHA satırları** (d75 k1 / k2 — S-K3-1);
  listede kalan 'Kilit paketi' kaydı **6** (d75 k1 / k2 MHF3 — S-K3-1). Başka senaryoda fark YOK (öbür paketlerin kayıtları değişmedi). Muhasebe (defter) kâhini **187 / 187, 0 fark**.
  (Ana oturumun tabanı: 100 kapanan / 34 süren / 16 yeni → yeni kodda 128 kapanan / 6 süren / 6 yeni — kalanların hepsi S-K3-1.)

## §6. MUTANT TABLOSU (UTC ve İstanbul — 24 / 24)
| # | Mutant | Yakalayan (kırmızı test) |
|---|---|---|
| M1–M12, N1–N8 | tur 1 + 2 AYNEN (M2 / N5'in kaynak satırı yeni koda taşındı, anlam aynı) | tur 1 + 2 testleri (tablo `kilit2-rapor.md` §7) |
| P1 | kilit zinciri yerine izdeki BÜTÜN günler (tur 2'nin okuması — SK-65 bozulur) | kilit3-sk65 + kilit3-zincir (9) |
| P2 | kaldırma zinciri boşaltmasın | kilit3-sk65 (3) |
| P3 | bağın kilit sınırı kartın tuttuğu kısmı düşmesin (G3) | kilit3-s255-kilit + kilit3-zincir (3) |
| P4 | önbellek anahtarlarında Dönem Kilidi olmasın (G1) | kilit3-zincir (1) |

## §7. HIZ (ders 47, 52, 53)
Öğe başına ağır okuma EKLENMEDİ: `lockPrintOf` istek başına iki tek satırlık sorgu (kilit denetim izi — `idx_audit_entity` dizinli `COUNT / MAX(rowid)` — ve tek ayar satırı); takvim / Anlık Durum
anahtarı ve bütün carilerin kuyruk önbelleği (önceden de aynı iz sorgusunu koşuyordu) bunu çağırır. `lockChainOf` kilit değişim sayısı kadar (birkaç) — girdi başına bir kez; `linkCap`'e bir çıkarma.
Takvim / Anlık Durum önbelleği YALNIZ kilit değişince yeniden hesaplanır (önceden hiç — hata buydu); günlük yazımda davranış aynı.
**HIZ ÖLÇÜLMEDİ** — neden: ölçüm kuralı yük ≤ 2 ister (ders 52); oturum boyunca yük 2,8–5,1 / 4 çekirdek (öbür ajanlar ve ana oturumun koşuları + benim paylaşılan kilitli koşularım), son okuma 3,00.
Ana oturum ölçmeli (özel kilit, temiz-100k): takvim (`GET /api/workspace/dues` — soğuk / sıcak, kilit değişiminden sonra bir kez soğuk), Anlık Durum, cari kartı, Cari Listesi, Açık Faturalar, kilit ucu.

## §8. EKRAN GÖRÜNTÜLERİ (bakıldı — ders 57: yeni düğme / kutu / seçici YOK, istemciye dokunulmadı; değişen yalnız gösterilen sayılar)
`docs/kanit/2026-12-02/kilit3-ekran/` (kopya /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit3/ekran/): 01 şerit (kilit 31.12), 02 zil (kilit 31.12 — Tülin TF2 ₺280,00 (kalan),
Borç ₺1.245,40; Selim ve Mahir kalemi yok), 03 Selim'in cari kartı (Bakiye 600,00 · Taksitten Kalan 600,00 · Gecikmiş Borç 0,00; SKF2 'Ödendi'), 04 şerit (kilit 30.06), 05 zil (kilit 30.06 —
Tülin TF2 ₺408,00, Ferda FF3 ₺10.000,00, Mahir MHF3 ₺10.000,00, Selim SKF2 ₺300,00 gecikmiş; Tülin Borç ₺1.117,40 (kalan)). Sayılar kararla ve cari / fatura kartlarıyla aynı.

## §9. KULLANICIYA SORULMALI (para / kapama — ders 43; KODLANMADI, program bugünkü davranışta)
- **S-K3-1 (G2 — Mahsup Et + kilit; KAPAMA; UÇ DURUM: Mahsup Et kabul edildikten SONRA geriye tarihli bağsız tahsilat girilip sonra kilit konunca):** kilitten SONRA tarihli Mahsup Et (satış ↔ alış),
  bağlandığı satış faturası kilit anında bağsız tahsilatla kapanmış çıkarsa (S-T4-1 = A / 28 = A: Mahsup Et o faturada 0 alır) kesilen tutar ne olsun? Örnek (kâhin d75 MH): MHF1 satış 01.11 10.000;
  elle Borç 05.12 10.000 (vade 31.03); MHF3 satış 05.01 10.000; MHA alış 06.01 10.000; 07.01 Mahsup Et MHF1 ↔ MHA 10.000 (o anda MHF1 açık — kabul); SONRA 20.11 tarihli bağsız tahsilat 10.000;
  kilit 31.12; bugün 15.01.
  - **A (ÖNERİ — kâhinin okuması):** Mahsup Et alış faturasını (kilitli değil) KAPATIR; satış tarafının kesilen kısmı bağsız tahsilat gibi vadesi en önce gelen açık alacağa gider (MHF3). Fatura
    durumu: MHA **0**, MHF3 **0**, Borç Kalan 10.000; Açık Faturalar'da ödenecek fatura yok.
  - **B (programın bugünkü davranışı):** Mahsup Et kilit sınırıyla İKİ belgede birlikte kesilir (uygulanmamış sayılır). Fatura durumu: MHA **10.000 açık (ödenecek)**, MHF3 **10.000 açık**, Borç
    Kalan 10.000 (karar (5): karşı yönlü iki fatura birbirini yalnız Mahsup Et ile kapatır).
  - **C:** uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu sınıfta susar.
  - Her seçenekte AYNI: bakiye 10.000 (borçlu); NET görünüm — cari kartı / Cari Listesi Gecikmiş Borç 0, takvim / zil / Vade Takip (MHA ↔ MHF3 netleşir). Ayrışma yalnız fatura durumunda
    (Açık Faturalar, fatura kartı, Faturalar listesi; kâhin d75 k1 / k2'nin 12 satırı). Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz).
  - Öneri A'nın gerekçesi: Mahsup Et kullanıcının iki belgeyi kapatma iradesi; kilit sınırı yalnız KİLİTLİ faturanın kilit anındaki kapanışını korur — alış faturası kilitli değil; 28 = A'nın
    "bağ bağsız ödeme gibi dağılır" sözü B'de karşılıksız kalıyor (kesilen tutar hiçbir kaleme dağılmıyor). A seçilirse kod: tek borç sırasında Mahsup Et'in kilit kesintisi karşı belgeyi
    kırpmaz, satış tarafının kesilen kısmı bağsız alacak gibi kuyruğa girer + BM (d) izi Mahsup Et'te de (küçük tur; kâhin değişmez). B seçilirse kâhinin Y34-4 kırpması B'ye çekilir.
- **S-K3-2 (kilit zinciri — SK-65 = A'nın söylemediği sıra; KAPAMA; UÇ DURUM):** geri alma hedefinin ALTINDA kalan, hiç geri alınmamış eski kilit günü bağın sınırında sayılsın mı? Örnek sıra:
  kilit 31.03 → 31.12 (İLERİ) → 30.06 (GERİ); bağın tarihi 15.05 (31.03 ile 30.06 arası), hedef fatura 31.03'ten önce, kilitli dönemde bağsız kapanmış.
  - **A (ÖNERİ; programda — tur 2'nin bugünkü davranışı AYNEN):** sayılır — 31.03'e kadarki dönem hiç açılmadı (SK-65'in gerekçesi: geri ALINAN dönem açık sayılır — burada 30.06–31.12);
    bağın sınırı 31.03, kural uygulanır (tohum 11 eşdeğeri sınıf bu tarihlerle kurulursa 280,00 / 1.245,40 — TÜRETİLDİ, ölçülmedi).
  - **B (kâhinin Y34-6 (a) okuması):** geri almada zincir yalnız yeni güne iner (Z = [30.06]) — bağın sınırı yok, bağ önceliği (408,00 / 1.117,40 — türetildi).
  - **C:** uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu sırada susar.
  - Kâhinin bugünkü senaryolarında bu sıra YOK (d75'te geri alma hedefinin altında gün yok) — iki okuma bütün senaryolarda aynı sonucu veriyor. Kod yeri: `lockChainOf` (B: geri almada
    `chain.length = 0` — tek satır); saf test `kilit3-sk65-252` z-10 bugünkü davranışı sabitler.

## §10. BAŞ MİMAR KARARI GEREKİYOR / DEĞERLENDİR
1. **(değerlendir) BM-K2-2 — "kilit var, iz yok" eski veri:** gerçek program sürümlerinde OLUŞMUYOR. Dönem Kilidi denetim iziyle birlikte 2.0.13'te geldi (20e110dde — `ledger.period.locked`
   aynı ucun içinde); v2.0.12'de Dönem Kilidi yok; kilidi yazan HER yol iz yazar (`routes/ledger.mjs` PUT, `lib/ledger-vouchers.mjs` fiş kilidi, şirket sıfırlama); `audit_events`'ten silen kod yok.
   İz yalnız elle veri tabanı düzenlemesiyle kaybolur → kural saf testte (z-9: iz yok + ayar var → güncel kilit; iz ↔ ayar ayrışırsa ayar son adım). v2.5.0 gerçek verisiyle (izli) zincir kipi
   132 / 132. Öneri: dar kontrolün BM-K2-2 'ölç' maddesi bu bulguyla kapatılabilir.
2. **(değerlendir) Takvim / Anlık Durum anahtarı:** kilit izi fatura ve cari vade parmak izlerine eklendi (iki anahtar da takvim ve Anlık Durum'a giriyor — biri yetiyor; ikisi de "bu veri
   kilide bağlı" diye tek yardımcıyla). Bütün carilerin kuyruk önbelleğinin kilit izi artık ayarı da içerir (izsiz ayar değişiminde de bütün cariler yenilenir).
3. **(değerlendir — görünüm, sayılar doğru) BM (d) notu G3 sınıfında:** "Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde kapandığı için …" — SKF'nin yalnız
   GÖSTERİLEN açığı kapanmıştı; 600,00'ü hâlâ kartın taksitlerinde. Metin "faturanın kart dışındaki açığı kilitli dönemde kapandığı için" olabilir (iki istemci dosyasında YALNIZ iş notu) —
   20.11 kuralıyla SONRAKİ SÜRÜME önerildi, değiştirilmedi.
4. **(değerlendir) G3 yalnız sıra 3:** faturaya bağlı ödeme. Sıra 4 (iade → asıl fatura) kartça tutulan faturada farklı tutulan ölçüsü (`holds` / `capped`) kullanıyor; kilit + kart + iade
   sınıfı üretilmedi (DOĞRULANMADI) — değiştirilmedi.

## §11. SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen ya da sayısı doğru görünüm)
- §10 (3) not metni nüansı.
- `lockPrintOf`'un AYAR kısmı (izsiz kilit değişimi) yalnız kod okumasıyla; ürün yolu olmadığı için (§10 (1)) API testi / mutant yok — ayar kısmını düşüren mutantın YAŞAYACAĞI çıkarım (koşulmadı).
- Yeni ekran senaryosu yalnız UTC.

## §12. DOĞRULANMADI
- Kilit + Mevcut Borç kartı + iade (sıra 4) sınıfında G3'ün karşılığı (§10 (4)).
- Yaygın programların Mahsup Et + kilit ve kilit zinciri davranışı (belgesi okunmadı).

## §13. DENENMEYEN
- Tam `npm test` (ana oturum; ders 41 — tek borç sırasında yapısal değişiklik).
- Windows (dosya silen / taşıyan / kilitleyen yeni test yok; CI'de okunacak).
- v2.4.x ve öncesinden zincirleme göçle bu sınıflar (v2.5.0 gerçek kodu yeterli sayıldı; 2.0.13 öncesinde kilit yok).
- Kâhinlerin İstanbul koşusu (UTC koşuldu — §5 Ek; ana oturumun ölçümünde iki TZ bayt bayt aynıydı).
- İki şirket / yedek geri yüklemede kilit zinciri (zincir şirketin kendi `audit_events`'inden; geri yüklenen veri kendi iziyle gelir — kod okuması).
- Hız (§7).

## §14. CI listesine eklenecek
- `test/e2e/senaryo-kilit3-takvim-252.mjs` (ci.yml e2e listesi + kapı listesi + yayın listesi). Tur 1 + 2'nin `senaryo-kilit-kural-farki-251` ve `senaryo-kilit2-bag-izi-251` da hâlâ eklenecek.
- Yeni `.test.mjs` dosyaları (3) npm test'e kendiliğinden girer. CI dışı: `test/kilit-v250-sinif.mjs --eski <v2.5.0>` (zincir kipi dahil), `test/kilit-mutasyon-251.mjs --kopya <kopya> [--secim …]`,
  `test/kilit3-olcum.mjs --kok <kök>`.
- Yapım aşaması listesi: kâhin karşılaştırmasında 128 'Kilit paketi' kaydı KAPANIYOR — liste birleşimde yeniden üretilmeli (`--yapim-asamasi-yaz`; ana oturum işi, `test/bagimsiz/**` yazmadım).

## §15. Kılavuz metni önerisi (kılavuza DOKUNULMADI)
- Dönem Kilidi'ni değiştirmek: "Kilidi daha erken bir güne alır ya da kaldırırsanız, o tarihten sonraki dönem yeniden açılır; sonradan kilidi yeniden ileri alsanız da arada açılmış dönem için eski kilit
  günü geçerli sayılmaz. Tahsilat takvimi, bildirimler ve Anlık Durum kilidi değiştirdiğiniz anda yeni duruma göre güncellenir."
- Taksit planına alınmış fatura ve kilitli dönem: "Taksit planına alınmış bir faturanın plan dışındaki kısmı kilitli dönemde kapanmışsa, kilit tarihinden sonra o faturaya bağladığınız tahsilat
  taksitlere değil vadesi en önce gelen açık borca gider; taksit planı değişmez."

## §16. Commit listesi (dal `worktree-agent-ad783d6aae284dec7`, taban bb6495899 `t252-kilit3-taban`) — rapor commit'iyle birlikte §17'de dal ucu
(eskiden yeniye; üstte son kanıt + rapor commit'i ayrıca; model adı commit'lerde 0 — `git log … --format=%B` taraması)
- 4e0eb745e NASIL BOZULUR + tasarım notu (koddan önce); kurgu ve CI dışı ölçüm betiği
- f9eebf5fa iş 1 kök neden tablosu (rapor §1) + yeniden üretim testi
- 18b9ac562 Kanıt: iş 1 — tabanda kırmızı (iki TZ), dört kodda kurgu ölçümü
- 6c6f2cb08 G1 — takvim / Anlık Durum önbellek anahtarına Dönem Kilidi (lockPrintOf)
- f0c536fba SK-65 = A — kilit zinciri + kalıcı test (saf + API)
- 7e503b606 G3 — 28 = A + S255 = A: bağın kilit sınırı gösterilen açıktan + kalıcı test (ÜRÜN KODUNUN SON HÂLİ)
- 4467813ac mutasyon P1–P4; v2.5.0 sınıf karşılaştırmasına zincir kipi; beklenen sayılar fikstürde
- 265f3520b mutasyon betiğine --secim (test bölme)
- 973f6b2d7 / 8af562e9b / 2eda34471 Kanıt: ara koşular
- 89958bc46 / 57570f585 G1 + G3 ekran senaryosu

## §17. Dal ucu / yedek dalı
Yerel dal ucu ve `git ls-remote origin claude/ajan-252-kilit3` rapor commit'inden sonra okunur; son iletideki değer geçerlidir.

## §18. Ana oturumun yeniden koşacağı komutlar
```
# yeni testler (iki TZ): node --test --test-concurrency=1 test/kilit3-zincir-252.test.mjs test/kilit3-sk65-252.test.mjs test/kilit3-s255-kilit-252.test.mjs   # 17/17
# eski kod kırmızısı: git archive t252-kilit3-taban server client test tools package.json | tar -x -C <yer>; node_modules bağı; yalnız bu 3 test + test/fixtures/kilit3-zincir.mjs kopyalanır → 17'de 8 kırmızı (§4)
# ekran: PLAYWRIGHT_BROWSERS_PATH=… node test/e2e/senaryo-kilit3-takvim-252.mjs   # 9/9; DEPO=<eski> → 4 kırmızı; + senaryo-kilit-kural-farki-251 (12/12), senaryo-kilit2-bag-izi-251 (7/7)
# mutasyon: git archive HEAD server client test package.json | tar -x -C <kopya>; ln -s <node_modules> <kopya>/node_modules; node test/kilit-mutasyon-251.mjs --kopya <kopya>   # 24/24
# v2.5.0 sınıf: node test/kilit-v250-sinif.mjs --eski <v2.5.0 kopyası>   # 132/132
# gerçek veri: node test/devir-d3-gercek-veri.mjs --eski <v2.5.0 kopyası> --tohum 11|7|23   # 22/22, BEKLENEN FARK 0, sınıf dışı 0 (her biri ~13 dk)
# komşular: docs/kanit/2026-12-02/kilit3-komsu-listesi.txt (282 dosya; 3 parça ~11–14 dk)   # 3009/3009
# kurgu ölçümü (kâhinsiz, dört kod): node test/kilit3-olcum.mjs --kok <kök> --cikti <dosya>
# kâhinler: node test/bagimsiz/cari/kos.mjs --mutasyonsuz --cikti <klasör> ; npm run test:kahin-defter
```

## §19. Ortam (bitişte)
Yük 3,00 / 4 çekirdek (oturum boyunca 1,0–5,1; öbür ajanlar + ana oturum), bellek boş 6 GB (kullanılabilir 12 GB), disk boş 15 GB. Bütün koşular `flock -s` paylaşılan ölçüm kilidi altında ve
`tools/kanit.mjs kos` ile; hız ölçülmedi (§7). Not defteri /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit3 (betikler, ham günlükler, kâhin çıktıları, ekran görüntüleri).
Eski kod kopyaları (/dev/shm/kilit3-k3/eski, v250, t251, calisma, mut) bitişte YALNIZ kendi tam yollarıyla kaldırıldı (node_modules bağları önce).
