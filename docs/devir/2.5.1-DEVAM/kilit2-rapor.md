# KİLİT PAKETİ TUR 2 raporu — S-T4-1-K = A, S-SUR-1 = B program yolu, BM (b) (c) (d) (e) (2.5.1)

Taban: `t251-kilit-tur1` (45d3e3ce — kilit paketi tur 1'in dal ucu; reset ile doğrulandı). Dal: `worktree-agent-afef9a8ddbf1cf3c0`. Kod son hâli 142fd717 (sonrası yalnız rapor / kanıt).
Ortam (bitişte): bkz. §19. Model adı hiçbir yerde yazılmadı.

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

- **Cari kartı / Cari Listesi / Vade Takip / zil / Açık Faturalar / fatura kartı "Bu Faturayı Kapatanlar" / devir ön izlemesi (tek borç sırası) — S-T4-1-K = A.** Kilitten sonra kurulan bağın (faturaya bağlı tahsilat / Ödeme, iade → asıl fatura, Mahsup Et, kart tahsilatı, "Hangi Taksite") kilit sınırı artık bağın YAZILDIĞI andaki kilitten değil, **bağın TARİHİ + GÜNCEL Dönem Kilidi**nden okunur (karşılıksız çek S11 / S18 / S19 AYNEN yazım anında). Tohum 11 eşdeğeri (sınıf a; ödenecek aynası e2):
  - Bağ kilitten ÖNCE yazılmış (06.01 tarihli), kilit 31.12 sonra (10.01) konmuş: **408,00 / 1.117,40 → 280,00 / 1.245,40**, 10.01'de Gecikmiş Borç **408,00 → 280,00** (e2: 300,00 / 672,00 → 172,00 / 800,00).
  - Kilit 31.12 iken yazılan bağ, kilit sonra **kaldırılmış**: **280,00 / 1.245,40 → 408,00 / 1.117,40** (bağ önceliği; Gecikmiş 280,00 → 408,00).
  - Kilit sonra **30.06'ya geri alınmış**: **280,00 / 1.245,40 → 408,00 / 1.117,40** (ölçüldü — tur 1 türetmişti).
  - Kilit **ileri** alınmış (07.01 — bağın tarihi de kilitli) ve kilit kaldırılıp yeniden 31.12'ye konmuş: **DEĞİŞMEDİ** (280,00 / 1.245,40) — ileri almada bağın tarihinden önceki son kilit günü ölçülür (§9 KULLANICIYA SORULMALI — öneri bu).
  - Bakiye hiçbir durumda değişmez (kalemler toplamı = cari bakiyesi).
- **Banka › POS İşlemleri › İade (cari POS tahsilatı, fatura peşinindeki POS tahsilatı, taksit kartının POS tahsilatı) — S-SUR-1 = B.** İade artık AYRI borç kalemi değil: iade edilen tahsilat azalır, tahsilatın kapattığı fatura / taksit o kadar **kendi vadesiyle** yeniden açılır. Kararın örneği (fatura 3.577,42 vade 31.10; 15.10 havale 2.770,79; 05.11 POS 189,00; 12.11 iade 10,00): **fatura 617,63 + 10,00 ayrı kalem (vade 12.11) → fatura 627,63 (vade 31.10)**; 12.11'de Gecikmiş Borç **617,63 → 627,63**. Tam iade 189,00: 617,63 + 189,00 kalem → fatura 806,63. İki iade 10 + 20: fatura 647,63. Fatura peşini: 617,63 + 10 → 627,63 (vade 10.11). Taksit kartı: taksit 617,63 + 10 kalem → taksit 627,63 (kartın kendi geri ödemesi zaten böyleydi). Devir planı aynı veride aynı (plan kuyruğu kullanır): fatura 617,63 + "diğer" 10,00 → fatura 627,63.
  - DEĞİŞMEYEN: kilitli dönemdeki tahsilatın kilitten SONRAKİ iadesi (S-KD3-1 = a) **ayrı kalem** (02.01'de gecikmiş 0, 03.01'de 10); iade faturası (belgeli mal iadesi) ve stok iadesi kendi kuralında; cari ekstresi / kasa / banka / defter hareketleri (iade satırı 10,00 olarak durur); bakiye.
  - Kilit sonradan konmuş (tahsilat da iade de kilidin içinde) → B; S-KD3-1 sınıfında kilit **kaldırılınca** → B (F1 10,00 kendi vadesi 15.12 ile açılır, 02.01'de gecikmiş 10,00; kilitliyken 0) — iki kararın birlikte okuması (§10).
- **Devir ön denetimi iletileri ve Dönem Kilidi reddi — BM (b).** Adımlar ekrandaki adlarla (Yönetim › Sistem › Dönem Kilidi ve Mutabakat: alan **"Son Kapalı Gün (Dahil)"**, düğmeler **"Kilitle"**, **"Kilidi Kaldır"**):
  - S-KD-1 "Kilidi Açıp Yeniden Kilitleyin": "…Dönem Kilidi'nde Kilidi Aç'ı seçin." / "Kilidi yeniden 31.12.2026 gününe koyun (Yeniden Kilitle); …" → **"Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin."** / **"Sonra Son Kapalı Gün (Dahil) alanına 31.12.2026 yazıp Kilitle'yi seçin; kilitli dönem güncel kuralla yeniden donar."** (Başlık DEĞİŞMEDİ — dosya sınırı yalnız adımlar.)
  - S-KD-2 "Kural Farkı Eski Yılda Düzeltilmeli" ve "Kural Farkı Fişi Yeni Yılda": "…Dönem Kilidi'nde kilidi 30.12.2026 gününe alın." / "Dönem Kilidi'ni yeniden 31.12.2026 gününe alın." → **"Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.12.2026 yazıp Kilitle'yi seçin (kilit geriye alınır)."** / **"Dönem Kilidi'nde yeniden Son Kapalı Gün (Dahil) alanına 31.12.2026 yazıp Kilitle'yi seçin."**
  - Kilit ucunun geriye alma reddi (S-KD2-3): 2. adım "Sonra Dönem Kilidi'nde kilidi yeni güne alın" → **"Sonra Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.06.2025 yazıp Kilitle'yi seçin"**.
- **BM (c).** S-KD-2 iletisinde etkin Kural Farkı Düzeltme Fişi varken 1. adım: **"Önce Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2026-000001 (01.12.2026) fişini Ters Kaydet ile geri alın; fiş etkinken kilit geriye alınamaz."** (S-KD-1'de "…kilit kaldırılamaz."). Fiş yokken eski adımlar. SINIR: ön denetim etkin fişleri bugün yalnız alt defter farkı varken taşır → saf S-KD-2'de adım görünmez (§10 BAŞ MİMAR KARARI GEREKİYOR (1)).
- **BM (d) — karar 28 "program bunu kayıtta yazar".** Kilit sınırıyla kesilen bağ artık iki yerde daha yazılır:
  - Cari kartı › Hareketler'de tahsilat satırının altında: **"Bu tahsilatın ₺128,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti."** (Ödemede "Bu ödemenin …").
  - Fatura kartı › Bu Faturayı Kapatanlar'ın altında: **"06.01.2027 tarihli Tahsilat ₺128,00 bu faturaya bağlıydı; fatura kilitli dönemde kapandığı için bu tutar vadesi en önce gelen açık borca gitti."**
  - Kesinti yokken (bağ açık kısımdan küçük, kilitsiz veri) not yok. PDF / Excel ekstreye girmedi (§10 (4)).
- **BM (e) — ölçüldü, program değişmedi:** satış ve ödenecek yönü netleşme sınıflarında (tam / kısmi) iki yön AYNI davranıyor (bağ önceliği), devirli = devirsiz; sayı farkı yok → soru yok (§3).

## 2. DEĞİŞEN DOSYALAR (taban t251-kilit-tur1 → dal ucu)
- `server/lib/obligation-queue.mjs` — `bondLockOf` (bağın kilit sınırı: bağın tarihinden önceki son kilit günü, güncel kilitle sınırlı; S-T4-1-K = A), bağ / Mahsup Et / kart bağı / kart havuzu bununla (önceden `lockAt(linkedAt(...))` yazım / düzeltme anı); karşılıksız (S11 / S18 / S19) `lockAt(bounce.at)` AYNEN. `lockAtOf` izdeki kilit günlerini de verir (`values`). `withPosRefunds` (S-SUR-1 = B; buildObligations ve doubtfulBefore girişinde). BM (d): kesilen bağ izi (kuyrukta `lockCut` / `lockCuts`; sonuçta YALNIZ fatura satırında `lockCuts` — kuyruğun üst düzey alanları değişmedi).
- `server/lib/obligation-input.mjs` — eklere `lockNow` (ayarın kendisi — `ledger.lockedUntil`) ve `posRefunds` (POS İadesi → asıl tahsilat satırı; tek SQL, birincil anahtarlarla); `withExtras` ikisini taşır.
- `server/lib/devir/preflight.mjs` — YALNIZ adım metinleri (BM (b)) ve S-KD-2'de etkin fişte 'önce Ters Kaydet' (BM (c)).
- `server/routes/ledger.mjs` — YALNIZ kilit ucunun geriye alma iletisinin 2. adımı (ekran adı).
- `server/routes/invoices.mjs` (fatura kartı yanıtına `lockCuts`), `server/routes/accounts.mjs` (cari kartı hareketine `lockCut`), `client/assets/hof-invoices.js` (Bu Faturayı Kapatanlar altında not), `client/assets/hof-accounts.js` (hareket satırında not) — YALNIZ iş 5'in notu.
- Testler (yeni): `test/kilit2-s-t4-1-k-251.test.mjs`, `test/kilit2-s-sur-1-251.test.mjs`, `test/kilit2-ileti-adimlari-251.test.mjs`, `test/kilit2-bag-izi-251.test.mjs`, `test/kilit2-devir-sonradan-kilit-251.test.mjs`, `test/e2e/senaryo-kilit2-bag-izi-251.mjs`; CI dışı ölçüm: `test/kilit2-pos-olcum.mjs`, `test/kilit2-netlesme-olcum.mjs`.
- Testler (BEKLENTİ BİLEREK DEĞİŞTİ, gerekçe dosyada): `test/tyk-250.test.mjs` (O-1 "bağ kilitten önce kuruldu" — S-T4-1-K = A: tarihi kilitten sonra → kural; yeni alt örnek: tarihi kilidin içinde → bağ önceliği), `test/tyk-kilit-olcum-250.test.mjs` (rastgele üretici: kilit kaldırma olasılığı 0,8 → 0,2, 40 → 100 tohum — sınıf eşikleri ≥ 50 AYNEN; kilit kalkınca kural uygulanmadığı için ölçüm sınıfı yalnız kilidi süren caride doğuyor: 10.000 caride 81 → 26), `test/devir-d3-kural.test.mjs` (3 adım metni — BM (b)), `test/kilit-bm-t5-3-251.test.mjs` (2 adım metni + "kilit kaldırılamaz"), `test/kilit-v250-sinif.mjs` + `test/fixtures/kilit-v250-beklenen-farklar.json` ("sonradan" kipi, POS kilitsiz beklenen farkları), `test/kilit-mutasyon-251.mjs` (M4 / M10 yeni kaynağa taşındı — anlam aynı; N1–N8).

## 3. ÖNCE ÖLÇÜLDÜ (kod değiştirmeden — taban t251-kilit-tur1; ham çıktı `docs/kanit/2026-11-28/kilit2-pos-olcum-*`, `kilit2-netlesme-olcum-*`)
### İş 2 — POS iadesinin her yolu (kararın örneği: fatura 3.577,42 vade 31.10, havale 2.770,79, POS 189,00, 12.11 iade 10,00; iki TZ BİREBİR)
| Yol | Program (taban) | Devir planı (K = 31.12, aynı veri) | Okuma |
|---|---|---|---|
| POS İşlemleri › İade — cari POS tahsilatı bağsız, kısmi | F 617,63 (31.10) + ayrı kalem 10,00 (12.11); 12.11 gecikmiş 617,63 | F 617,63 + "diğer" 10,00 | **A** |
| aynı, faturaya bağlı | aynı | aynı | **A** |
| tam iade 189,00 (bağsız / bağlı) | F 617,63 + 189,00 kalem | F 617,63 + 189,00 | **A** |
| fatura peşinindeki POS tahsilatı (fatura vade 10.11) | F 617,63 + 10,00 kalem | aynı | **A** |
| taksit kartı POS tahsilatı, POS İşlemleri › İade | taksit 617,63 + 10,00 kalem | kart + 10,00 | **A** |
| taksit kartının kendi geri ödemesi (POS İadesi) | taksit 627,63 (31.10) | — | **B** (zaten) |
| iade faturası (belgeli mal iadesi, POS İadesi peşin) | F 617,63 (iade belgesi faturayı 10 azaltır, geri ödeme iadeyi kapatır) | aynı | S-SUR-1'in konusu değil — değişmedi |
| aynı veri, kilit 12.11 SONRADAN (hepsi kilidin içinde) | A | A | A |
**Sonuç:** kararın sorusundaki "programın bugünkü davranışı (B)" önkabulü POS İşlemleri yolunda tutmuyordu (tur 1'in bulgusu yeniden üretildi); devir planı da bu yolda A taşıyordu (plan tek borç sırasını kullanıyor) — karşılaştırma ajanının B ölçümünün yolu kartın kendi geri ödemesi olabilir (DOĞRULANMADI). Kararın metni (B) POS İşlemleri yollarına uygulandı; devir planı kendiliğinden B (yeni kodda ölçüldü: F 627,63, ayrı kalem yok).

### İş 4 — BM (e) satış ↔ ödenecek netleşme asimetrisi (iki yön × tam / kısmi; kilit K, 06.01 bağ 100; taban = yeni kod BİREBİR)
| Sınıf | NET açık kalemler | Gecikmiş (10.01) | Bağ | Devirli = devirsiz |
|---|---|---|---|---|
| satış tam (F1 300 / A1 300 / F2 200) | F2 100 | 100 | F1'e 100 (bağ önceliği) | EVET |
| satış kısmi (A1 200) | F2 200 | 200 | aynı | EVET |
| ödenecek tam (aynası) | A2 100 (ödenecek) | 0 | A1'e 100 | EVET |
| ödenecek kısmi | A2 200 | 0 | aynı | EVET |
İki yön AYNI davranıyor (netleşme bu sınıflarda kilit ölçümünde bağsız kapanış SAYILMIYOR; fatura durumunda karar (5) gereği iki fatura birbirini kapatmıyor); sayı farkı YOK → soru yok. Tur 1'in "satış yönünde sayıyor" kuşkusu bu sınıflarda üretilemedi (DOĞRULANMADI'dan çıktı; daha karmaşık sınıflar — netleşme + bağsız ödeme birlikte — ölçülmedi → DENENMEYEN).

### İş 1 — kararın üçüncü satırı (kilit 30.06'ya geri alınınca) ÖLÇÜLDÜ: yeni kod 408,00 / 1.117,40 (A sütunu) — kalıcı test (3).

## 4. TARAMA (ders 10; `git grep` — kuyruğun / girdinin / kilit ucunun / iletilerin / POS iadesinin çağıranları)
| Değişen | Çağıran / yol | Test |
|---|---|---|
| `bondLockOf` / bağ kilidi (obligation-queue `queueOnce`: bağ, Mahsup Et, kart bağı, kart havuzu) | tek borç sırasının bütün okuyucuları (tur 1 tablosu AYNEN: cari kartı, Cari Listesi, fatura listesi / kartı / Açık Faturalar / Kapatanlar, Vade Takip / zil, taksit kartı, şüpheli kuyruğu + `doubtfulBefore`, Değersiz sınırı, mobil özet, WhatsApp seçimi, raporlar, devir planı + devirsiz eşdeğer) | komşu koşusu 160 dosya (tur 1'in 115'i + tarama 45): tyk-*, devir-d3-*, obligation-input-250 (hakem), supheli-*, banka-210/220/230 kilit yolları, kural-farki-*, donmus-defter-*, acilis-*, mutabakat-cekirdek, s127, pos-komisyon-*, kart-iade-musteri-249, elestirmen-220 … |
| `withPosRefunds` + `posRefundsOf` (POS İadesi → asıl tahsilat) | aynı okuyucular; POS İşlemleri › İade (bank-pos), POS İadesi yazan öbür yollar (aynı satır) | banka-220-pos-kdv / moduller / valor / iz3, banka-230-46-iade-iptal, kart-iade-musteri-249, pos-komisyon-*, tyk-kapanis-dis-250, kilit-s-kd3-1, kilit2-s-sur-1 |
| `lockNow` (girdi eki; ayardan) | `obligationExtras` / `withExtras` çağıranları: routes/invoices (obligationsFor / allObligations), lib/bank/doubtful, lib/devir/plan-reader | obligation-input-250 (modül = servis; iki şirket, kilit değişimi, işlem içi), t3hiz eşdeğerlik (komşu), supheli-* |
| preflight adımları + kilit ucu iletisi | devir ön izlemesi / Devir Raporu, Dönem Kilidi reddi | devir-d3-kural, kilit-bm-t5-3, kilit-s-kd2-3, kilit2-ileti-adimlari, e2e senaryo-kilit-kural-farki-251 |
| fatura satırı `lockCuts`, cari kartı `lockCut`, iki istemci notu | fatura kartı, cari kartı (ekran); kuyruğun üst düzey alanları DEĞİŞMEDİ (supheli-kuyruk-defter alan bekçisi) | kilit2-bag-izi, e2e senaryo-kilit2-bag-izi-251, yazım düzeni, obligation-input hakemi (alan ayıklanır) |

## 5. Yeni / değişen testler — eski kod (taban t251-kilit-tur1; AYRI seyrek kopya `git worktree add --detach --no-checkout /dev/shm/kilit2-k2/eski t251-kilit-tur1`; yalnız YENİ test dosyaları + beklentisi değişen testlerin YENİ hâlleri `zz-kilit2-yeni-*` adıyla — ders 23, 51) ↔ yeni kod
Son kod 142fd717; eski kod: **124 testte 33 kırmızı / 91 yeşil, UTC = İstanbul BİREBİR** (`kilit2-son-eski-kirmizi-utc/ist`); yeni kod: **176 / 176 UTC ve İstanbul** (`kilit2-son-yeni-utc/ist`: yeni 5 dosya + beklentisi değişen 6 + tur 1'in 4 testi).
| Test | Eski kod | Kırmızının NEDENİ (ileti okundu — ders 38) | Yeni |
|---|---|---|---|
| kilit2-s-t4-1-k-251 (5) | 3 kırmızı ((1) (2) (3)); (4) (5) yeşil — beklenen: bugünkü davranış korunan iki sınıf | (1) `+ 40800 - 28000`, `+ 111740` (yazım anında kilit yoktu → bağ önceliği); (2) `+ 28000 - 40800` (kaldırılan kilit sürüyor); (3) aynı | 5 / 5 |
| kilit2-s-sur-1-251 (8) | 8 kırmızı | `+ 61763 - 62763` + fazladan `['payment', '2026-11-12', 1000]` (iade ayrı kalem); kart: taksit 617,63 + kalem | 8 / 8 |
| kilit2-ileti-adimlari-251 (7) | 5 kırmızı (ekranın adları testi ve "fiş yokken Ters Kaydet yok" yeşil) | "Kilidi Aç'ı seçin", "(Yeniden Kilitle)", "kilidi … gününe alın" kaynakta; S-KD-2'de Ters Kaydet adımı yok | 7 / 7 |
| kilit2-bag-izi-251 (8) | 5 kırmızı (kesintisiz ck / z ve kilitsiz yeşil — beklenen) | yanıtta `lockCuts` / `lockCut` yok | 8 / 8 |
| kilit2-devir-sonradan-kilit-251 (8) | 5 kırmızı (a, b, cb, c2, g; ck / z ve ön koşul yeşil) | `a 2027-01-06 gecikmiş (devirli 28000 ↔ devirsiz 40800)` | 8 / 8 |
| e2e senaryo-kilit2-bag-izi-251 (7) | DEPO=eski: 2 kırmızı | not öğesi yok (`waitForSelector [data-lock-cut]` zaman aşımı) | 7 / 7 (UTC) |
| değişen: tyk-250 (O-1) | kırmızı | `+ 300 - 0` (yazım anı kuralı) | yeşil |
| değişen: tyk-tur2b1-250 (ORTA-1) | kırmızı | `tutar: çek 300 · cari tahsilatı 300 (beklenen 50)` | yeşil |
| değişen: obligation-input-250 (hakem) | kırmızı | `S-T4-1-K = A: üç cari hakemden farklı olmalı (3)` | yeşil |
| değişen: devir-d3-kural (3 adım), kilit-bm-t5-3 | kırmızı | eski adım metinleri | yeşil |
| değişen: tyk-kilit-olcum-250 (üretici büyütüldü) | YEŞİL (beklenen: eski kodda kilit kalkınca da kural sürdüğü için sınıf zaten üretiliyordu — değişiklik dişi korur, beklenti değil) | — | yeşil (25.000 cari: kilitli 1.237, ölçüm 70) |

## 6. KABUL KOŞULLARININ SAYILARI (son kod 142fd717 — dal ucu)
- **A** yeni / değişen testler: eski kodda 33 kırmızı (nedenleri §5), yenide 176 / 176 UTC ve İstanbul; ekran senaryosu 7 / 7 (eski 2 kırmızı); tur 1'in ekran senaryosu `senaryo-kilit-kural-farki-251` 12 / 12 (6063ce51'de; sonraki tek kod commit'i bu ekrana dokunmuyor).
- **B** mutasyon `test/kilit-mutasyon-251.mjs` (kopya `git archive HEAD server client test package.json`): **20 / 20 yakalandı, UTC ve İstanbul** (§7).
- **C** v2.5.0'ın GERÇEK koduyla sınıf sınıf `test/kilit-v250-sinif.mjs`: **92 / 92 UTC ve İstanbul** (6063ce51; son kod commit'i 142fd717 kuyruğun sayılarını değiştirmedi — yalnız üst düzey `lockCuts` alanı kaldırıldı ve cari kartı notu fatura satırından türetildi). Fark YALNIZ beklenen farklar dosyasında: kilitli 6 sınıf (tur 1, S-T4-1), **sonradan** kipi 7 sınıf (a, b, cb, c2, e, e2, g — S-T4-1-K = A; yeni kod hepsinde kararın sayısı), POS kilitsiz 3 biçim (S-SUR-1 = B: F1 10,00 / 210,00 kendi vadesiyle); POS kilitli 3 biçim v2.5.0 = yeni (S-KD3-1 = a). Açıklanmamış fark 0.
- **D** devir gerçek veri (`test/devir-d3-gercek-veri.mjs --eski v2.5.0`): UTC t11 (6063ce51) / t7 / t23 (142fd717) **22 / 22**, "BEKLENEN FARK (S-T4-1)" **0 cari**, sınıf dışı fark **0** (3.684 / 3.684 / 3.852 karşılaştırma), S-T2-1 ayırımı 8 (6 / 2) aynen; İstanbul t11 / t7 / t23 (142fd717) **22 / 22**, BEKLENEN FARK **0 cari**, sınıf dışı fark **0** (3.684 / 3.684 / 3.852). Üreteç "kilit sonradan" sınıfını üretmediği için (S24 = A) bu sınıf ayrı kalıcı testte: `kilit2-devir-sonradan-kilit-251` — 7 sınıf × 5 gün devirli = devirsiz, imza yok, eski kodda 5 sınıf kırmızı.
- **E** komşular 160 dosya: **1.885 / 1.885 UTC, 1.885 / 1.885 İstanbul** (son kod). İLK koşuda (a863f199) 4 kırmızı — hepsi bu turun kendi değişikliği, nedenleri okundu ve düzeltildi (142fd717): (1) `supheli-kuyruk-defter-250` alan bekçisi — kuyruğa üst düzey `lockCuts` alanı eklemiştim → alan kaldırıldı, iz yalnız fatura satırında (DÜZELTME, program); (2) `obligation-input-250` iki hakem vakası — aynı alan bütün carilerin özetini değiştirdi; alan kalkınca 6 / 30 fark: 3'ü yeni `lockCuts` (alan ayıklanır), 3'ü S-T4-1-K = A'nın gereği (kilidi kaldırılan 001'in iki carisi bağ önceliğine döner, kilidi bağdan sonra konan 002'nin carisinde kural uygulanır) → beklenti gerekçeyle; ikinci vaka yalnız alan yüzündendi, düzeldi; (3) `tyk-tur2b1-250` ORTA-1 — bağ kilitten önce kurulmuş, evrak / tahsilat tarihi (−30) kilitten (−40) sonra: S-T4-1-K = A'nın tam sınıfı → beklenti 300 / 300 → 50 / 0 (ELLE hesap dosyada).
- **F** kâhinler (kodunu okumadan): cari kâhini **25.957 / 25.957, 0 fark, 7 bilinen sınır** UTC ve İstanbul (aynı sayılar); defter kâhini **187 / 187, 0 fark** UTC ve İstanbul (6063ce51). Tur 1 ile aynı: kâhinin bugünkü senaryoları S-T4-1-K (kilit sonradan / kaldırılan / geri alınan), POS İşlemleri iadesi ve BM (d) sınıflarını içermiyor ya da iki okumada aynı sonuç veriyor — yeni bakımlarla (cari 32 / 33, muhasebe 3) karşılaştırma ana oturumda.
- **G** HIZ: ÖLÇÜLMEDİ (yük bütün oturum 4–9 / 4 çekirdek; ders 52). Öğe başına ağır okuma EKLENMEDİ: `lockNowOf` tek satır (ayar), `posRefundsOf` istek başına TEK sorgu (POS İadesi kayıtlarından sürülür, birincil anahtar birleşimleri; POS iadesi yoksa `LIMIT 1` varlık sorgusu), `withPosRefunds` satır sayısında doğrusal, `bondLockOf` kilit günü sayısı kadar (birkaç). Kazanç fırsatı: bağ anı okumaları artık kullanılmıyor (§10 (5)). Ana oturum ölçmeli: cari kartı, Cari Listesi, Açık Faturalar, Vade Takip, fatura kartı, devir ön izlemesi (temiz 100 bin) + POS iadeli veri.

## 7. MUTANT TABLOSU (UTC ve İstanbul — 20 / 20)
| # | Mutant | Yakalayan (kırmızı test) |
|---|---|---|
| M1–M3, M5, M6 | tur 1 AYNEN (kilit anı ölçümü, sınır, iade bağı, ödenecek yönü, ikinci bağ) | kilit-s-t4-1 (7 / 9 / 7 / 2 / 1) |
| M4 | kilit yokken de kural (kaynağı artık `bondLockOf` — `if (!now) return () => "2026-12-31"`; anlam aynı) | kilit-s-t4-1 kilitsiz (3) |
| M7–M9, M11, M12 | tur 1 AYNEN | kilit-s-kd2-3 / bm-t5-3 / devir-d3-mahsup-borc |
| M10 | 'önce Ters Kaydet' düşsün (kaynağı artık ortak `reverseFirst`) | kilit-bm-t5-3 (1) |
| N1 | bağın kilidi yazım anına dönsün | kilit2-s-t4-1-k (3) |
| N2 | POS iadesi yine ayrı kalem | kilit2-s-sur-1 (8) |
| N3 | ileti eski düğme adı ('Kilidi Aç') | kilit2-ileti-adimlari (3) |
| N4 | kilitli dönemdeki tahsilatın kilitten sonraki iadesi de tahsilattan düşsün | kilit-s-kd3-1 (3) |
| N5 | ileri almada güncel kilit (harfiyen okuma) | kilit2-s-t4-1-k (1) |
| N6 | kesilen bağın izi yazılmasın | kilit2-bag-izi (5) |
| N7 | kilit ucunun geriye alma iletisi eski adım | kilit2-ileti-adimlari (1) |
| N8 | S-KD-2'de 'önce Ters Kaydet' düşsün | kilit2-ileti-adimlari (1) |

## 8. DEĞİŞMEZLER / EK KANIT
- Bakiye her sınıfta, her iki görünümde, her POS yolunda değişmedi (kalemler toplamı = cari bakiyesi = cari kartının bakiyesi; testlerde ayrıca).
- POS iadesinin cari hareketi (Ödeme, Kredi Kartı yolu, 10,00) veri tabanında ve cari ekstresinde AYNEN.
- Kilit değişince aynı sunucuda cari kartının Gecikmiş Borç'u yenilenir (önbellek anahtarı veri yazımıyla değişir — r-12; kalıcı test 5 vaka).
- İki şirket / kilit değişimi / işlem içi = işlem dışı: obligation-input-250 (modül = servis) yeşil.

## 9. KULLANICIYA SORULMALI (para / kapama — ders 43; KODLANAN okuma programın BUGÜNKÜ davranışını korur, yani bu durumda yeni bir kural KODLANMADI)
- **S-T4-1-K-İ (kilit İLERİ alınınca; kararın sorusunda yoktu; UÇ DURUM DEĞİL — aylık kilit düzeni):** Kilit 31.12 iken 06.01'de bağlı tahsilat girildi; sonra Ocak kapanınca kilit 31.01'e (ya da 07.01'e) ileri alındı — bağın tarihi artık kilidin İÇİNDE. "Tarih + güncel kilit" harfiyen okunursa bağ kilitli dönemin parçası sayılır, kural uygulanmaz → kilitli Aralık'ın kapanışı her ay sonu kilidinde geriye dönük değişir.
  - **A (ÖNERİ — uygulandı; bugünkü davranış AYNEN):** ölçüm bağın tarihinden önceki son kilit gününde (31.12; güncel kilitle sınırlı). Örnek (sınıf a): kilit 07.01'e ileri alınınca 280,00 / 1.245,40, gecikmiş 280,00 (değişmez). Devirde K sonrası kilit (31.01) varken devirli = devirsiz korunur. Kilit kaldırılınca / geriye alınınca kararın sorusundaki A sütunu AYNEN (408,00).
  - **B (harfiyen):** ileri alınca bağ önceliği → 408,00 / 1.117,40, gecikmiş 408,00; Aralık kilidinin koruduğu kapanış Ocak kilidiyle kalkar; K'den sonra kilitli veride devirli (280) ≠ devirsiz (408).
  - Yaygın programlar: belgesi okunmadı.
- (Kod bu okumayla `bondLockOf`'ta; B seçilirse tek satır: `return day > now ? now : ""` — mutant N5 bunu tutar.)

## 10. BAŞ MİMAR KARARI GEREKİYOR / DEĞERLENDİR
1. **(GEREKİYOR) BM (c)'nin verisi:** ön denetim etkin düzeltme fişlerini (`facts.kuralFarki.etkinFisler`, tur 1'in plan okuyucuya eklediği alan) YALNIZ alt defter farkı varken dolduruyor. Saf S-KD-2'de (alt defter farkı yok, fiş yeni yıla düşecek) etkin eski fiş varsa 'önce Ters Kaydet' adımı GÖRÜNMEZ — program yine reddeder (409), kullanıcı reddin iletisinde Ters Kaydet'i görür. Çözüm tek satır, plan okuyucuda (dosya sınırı DIŞI — D3 tur 6 çalışıyor, değiştirilmedi): `etkinFisler: plan.excluded.length ? posted.active.map(…) : []` → `etkinFisler: posted.active.map(…)` (yalnız ileti metni; planın sayısına girmez). Preflight hazır (veriyi alınca adımı yazar — kalıcı test saf çağrıyla sınıyor).
2. **(değerlendir) İz kaybı (r-11):** güncel kilit artık ayarın kendisinden (`ledger.lockedUntil`). Denetim izi olmayan eski veride (kilit var, iz yok) kural ARTIK uygulanır (önceden iz yoksa hiç uygulanmıyordu). Kararın okumasına uygun ("güncel kilit"); eski veride sayı değişebilir — ölçülmedi (v2.4.x izsiz kilit fikstürü yok) → DENENMEYEN.
3. **(değerlendir) S-KD3-1 sınıfında kilit kaldırılınca B:** kilitli dönemdeki POS tahsilatının kilitten sonraki iadesi kilit varken ayrı kalem (S-KD3-1 = a); kilit KALDIRILINCA dönem kilitsiz sayılır → S-SUR-1 = B (F1 10,00 kendi vadesiyle açık; 02.01'de gecikmiş 0 → 10,00). İki kararın S-T4-1-K = A (güncel kilit) ile birlikte okunuşu; kalıcı testte sabitlendi.
4. **(değerlendir) BM (d) PDF / Excel ekstresi:** not ekranda (cari kartı satırı + fatura kartı); Cari Ekstre PDF / Excel'e GİRMEDİ (aynı türden "Normal Cariye İşlendi" notu da ekranda kalıyor). Ekran = PDF ilkesi notlara da uygulanacaksa ayrı iş (statement-detail açıklama sütunu).
5. **(değerlendir) Kullanılmayan iz okumaları:** tek borç sırası bağın yazım / düzeltme anını artık okumuyor; `linkTimesOf` / `chequeLinkMoments` (kilit izi varken her cari kartı / liste çağrısında iki sorgu) hâlâ hesaplanıyor (t3hiz eşdeğerlik hakemi bu alanları karşılaştırıyor). Kaldırılırsa hız kazancı; ayrı küçük iş (SONRAKİ SÜRÜME).
6. **(değerlendir) Kilit izi kaybolmuş bağın düzeltmesi (O-1):** düzeltmeyle kurulan bağın anı artık bakılmıyor; bağın tarihi ≤ kilit ise (kilitli dönemdeki hareket) düzeltme zaten kilit tarafından reddedilir; tarih > kilit ise kural — eski O-1 testinin iki örneği yeni okumayla aynı sonucu veriyor (tyk-250 yeşil).

## 11. SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen)
- Kullanılmayan bağ anı okumaları (`linkTimesOf`, `chequeLinkMoments`) kaldırılabilir (hız; t3hiz hakemi bunlara bağlı) — §10 (5).
- Devir gerçek veri üreteci "Ocak tahsilatı girildikten sonra Aralık kilidi" sınıfını üretmiyor (S24 = A: kilit K sonrası veriden önce); bu sınıf ayrı kalıcı testte (`kilit2-devir-sonradan-kilit-251`). Üretece "sonradan kilit" kipi eklemek devir test dosyasına dokunur (D3 tur 6 ile çakışır) — sonraya.
- Netleşme asimetrisi için daha karmaşık sınıflar (netleşme + bağsız ödeme + iade birlikte) ölçülmedi.

## 12. DOĞRULANMADI
- Karşılaştırma ajanının S-SUR-1 sorusundaki "B = programın bugünkü davranışı" ölçümünün yolu (kartın kendi geri ödemesi olduğu tahmin; okunmadı).
- Yaygın programların S-T4-1-K / ileri alma / POS iadesi davranışı (belgesi okunmadı).
- İzsiz kilitli eski veride (r-11) sayıların değişip değişmediği (fikstür yok).

## 13. DENENMEYEN
- Tam `npm test` (ana oturum; ders 41 — tek borç sırasında yapısal değişiklik).
- Windows (dosya silen / taşıyan yeni test yok; CI'de okunacak).
- Hız ölçümü (§6 G).
- İzsiz kilitli eski sürüm verisi (r-11); iki şirket ve yedek geri yüklemede S-SUR-1 için ayrı kalıcı test (eşleşme şirketin kendi tablolarından; komşu obligation-input iki şirketi sınıyor, POS iadesiz).
- Kaynaksız (Eski Satış) POS iadesi ve asıl satışı iptal edilmiş iadenin ayrı kalem kalması (p-11, p-12) — kod yolu: eşleşme yoksa girdi değişmez; kalıcı testte yok.
- Stok müşteri iadesindeki POS İadesi (belgeli mal iadesi — kapsam dışı sayıldı, ölçülmedi).
- Ekran senaryoları yalnız UTC.

## 14. CI listesine eklenecek
- `test/e2e/senaryo-kilit2-bag-izi-251.mjs` (ci.yml e2e listesi + kapı listesi + yayın listesi). Tur 1'in `senaryo-kilit-kural-farki-251` da hâlâ eklenecek listesinde.
- Yeni `.test.mjs` dosyaları npm test'e kendiliğinden girer (5 dosya). CI dışı: `test/kilit-v250-sinif.mjs --eski <v2.5.0>`, `test/kilit-mutasyon-251.mjs --kopya <kopya>` (kopyaya `client` de girmeli), ölçüm betikleri `test/kilit2-pos-olcum.mjs <kök> [--devir]`, `test/kilit2-netlesme-olcum.mjs <kök>`.

## 15. Kılavuz metni önerisi (kılavuza DOKUNULMADI)
- POS iadesi: "POS ile aldığınız bir tahsilatın bir kısmını Banka › POS İşlemleri'nden iade ettiğinizde, iade edilen tutar tahsilattan düşer; tahsilatın kapattığı fatura o kadar yeniden açılır ve kendi vadesiyle takip edilir. Kilitli dönemde alınmış bir tahsilatı kilitten sonra iade ederseniz kilitli dönem değişmez; iade ayrı bir kalem olarak görünür."
- Dönem Kilidi ve bağlı tahsilat: "Kilitli dönemde kapanmış bir faturaya kilit tarihinden sonraki bir tahsilatı bağlarsanız (kilidi tahsilattan önce ya da sonra koymanız fark etmez), fatura kilit tarihindeki durumunu korur; tahsilatın artan kısmı vadesi en önce gelen açık borca gider. Bu durum tahsilat satırında ve faturanın kartında kısa bir notla yazılır. Kilidi kaldırırsanız ya da daha erken bir güne alırsanız tahsilat yeniden doğrudan faturayı kapatır."

## 16. Commit listesi (dal `worktree-agent-afef9a8ddbf1cf3c0`, taban 45d3e3ce `t251-kilit-tur1`)
- 6dbf44df Kanıt: kilit paketi tur 2 — son kod 142fd717: yeni / değişen 176/176 iki TZ, eski kod 33 kırmızı iki TZ (birebir), e2e 7/7 (eski 2 kırmızı), mutasyon 20/20 iki TZ, komşular 160 dosya 1885/1885 iki TZ, gerçek veri 3 tohum × 2 TZ 22/22 (S-T4-1 sayacı 0, sınıf dışı 0), v2.5.0 sınıf 92/92 iki TZ, kâhin cari 25957 / defter 187 (0 fark) iki TZ, ölçümler (POS iade yolları taban + yeni, netleşme)
- 142fd717 Kilit paketi tur 2: komşu düzeltmesi — kuyruğun üst düzey alanları değişmez (BM (d) izi yalnız fatura satırında; cari kartı notu ondan türetilir — supheli-kuyruk-defter alan bekçisi); beklentisi değişen iki komşu (obligation-input hakemi: lockCuts alanı ayıklanır + S-T4-1-K = A'nın üç carisi; tyk-tur2b1 ORTA-1 tutar / vade 300 → 50 / 0)
- 6063ce51 Kilit paketi tur 2: S-T4-1-K = A devir tarafı — 'Ocak tahsilatı girildikten sonra Aralık kilidi' sınıfında devirli = devirsiz (eski kodda 5 sınıf kırmızı: devirli 280,00 ↔ devirsiz 408,00)
- 5f632708 Kilit paketi tur 2: mutasyon betiği — tur 1'in 12 mutantı (M4 / M10 yeni kaynağa taşındı, anlam aynı) + tur 2'nin 8 mutantı (N1–N8)
- a863f199 Kilit paketi tur 2: BM (d) — kilit sınırıyla kesilen bağ tahsilat hareketinde (cari kartı satırı) ve bağlanan faturanın kartında kısa notla yazılır (karar 28 = A); kalıcı test + ekran senaryosu
- 88f05deb Kilit paketi tur 2: İŞ 4 ölçüm betiği — satış ↔ ödenecek netleşme × tam / kısmi (kilitli; devirli ↔ devirsiz)
- c5f9ecb8 Kilit paketi tur 2: BM (b) — Dönem Kilidi adımları ekrandaki adlarla (Son Kapalı Gün (Dahil), Kilitle, Kilidi Kaldır); BM (c) — S-KD-2 iletisinde etkin düzeltme fişi varken önce Ters Kaydet; kalıcı test + beklentisi değişen iki test
- 967cfa37 Kilit paketi tur 2: S-T4-1-K = A ve S-SUR-1 = B kalıcı testleri; beklentisi değişen tyk-250 (O-1) ve tyk-kilit-olcum (üretici) — gerekçeli; v2.5.0 karşılaştırmasına 'sonradan' kipi ve POS kilitsiz beklenen farkları
- 1fb3f766 Kilit paketi tur 2: S-T4-1-K = A — bağın kilit sınırı bağın TARİHİ + GÜNCEL kilitten (yazım anı değil; ileri almada bağın tarihinden önceki son kilit); S-SUR-1 = B — POS İşlemleri iadesi asıl tahsilattan düşer, kapattığı borç kendi vadesiyle açılır (S-KD3-1 = a kilitli istisnası)
- b9e55237 Kilit paketi tur 2: İŞ 2 ölçüm betiği (POS iadesinin her yolu; kod değiştirmeden tabanda iki TZ koşuldu — POS İşlemleri yolları ayrı kalem, devir planı da aynı; kartın kendi geri ödemesi B)
- a625e29d Kilit paketi tur 2: NASIL BOZULUR (koddan önce) — S-T4-1-K = A, S-SUR-1 = B, BM (b) (c) (d) (e)
- (bu raporun ve kanıtın commit'leri listenin üstünde)

## 17. Kanıt (ham çıktılar)
`docs/kanit/2026-11-28/kilit2-*` (ayrı "Kanıt:" commit'i). Son kod koşuları `kilit2-son-*` (eski kırmızı, yeni, e2e, mutasyon, komşu, kâhin cari, gerçek veri İstanbul + UTC t7 / t23); `kilit2-gercek-veri-utc-t11` (6063ce51), `kilit2-v250-sinif-*`, `kilit2-kahin-defter-*`, `kilit2-mutasyon-*` / `kilit2-yeni-*` / `kilit2-eski-kirmizi-*` / `kilit2-e2e-*` (ara kod 5f632708 / 6063ce51), `kilit2-komsu-utc` (ara kod — 4 kırmızıyı gösteren ilk koşu), ölçümler `kilit2-pos-olcum-utc/ist` (taban, kod değişmeden), `kilit2-pos-olcum-yeni`, `kilit2-netlesme-olcum-yeni/taban` (kanıt aracı bunları "BELİRSİZ — test değil" yazar; ham çıktı ölçümün kendisi). Bölünen ilk gerçek veri UTC zinciri araç zaman sınırına takıldı: t7'nin o koşusu BELİRSİZ, yeniden koşuldu (ders 55).

## 18. Ana oturumun yeniden koşacağı komutlar
```
# yeni / değişen testler (iki TZ): node --test test/kilit2-s-t4-1-k-251.test.mjs test/kilit2-s-sur-1-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs test/kilit2-bag-izi-251.test.mjs test/kilit2-devir-sonradan-kilit-251.test.mjs test/tyk-250.test.mjs test/tyk-kilit-olcum-250.test.mjs test/devir-d3-kural.test.mjs test/tyk-tur2b1-250.test.mjs test/obligation-input-250.test.mjs test/supheli-kuyruk-defter-250.test.mjs test/kilit-s-t4-1-251.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-bm-t5-3-251.test.mjs test/kilit-s-kd3-1-251.test.mjs   # 176/176
# eski kod kırmızısı: git worktree add --detach <yer>/eski t251-kilit-tur1; yalnız 5 yeni test + 6 değişen testin yeni hâli (ayrı adla) → 124 testte 33 kırmızı (§5)
# ekran: PLAYWRIGHT_BROWSERS_PATH=… node test/e2e/senaryo-kilit2-bag-izi-251.mjs   # 7/7; DEPO=<eski> → 2 kırmızı
# mutasyon: git archive HEAD server client test package.json | tar -x -C <kopya>; ln -s <node_modules> <kopya>/node_modules; node test/kilit-mutasyon-251.mjs --kopya <kopya>   # 20/20
# v2.5.0 sınıf: node test/kilit-v250-sinif.mjs --eski <v2.5.0 kopyası>   # 92/92
# gerçek veri: node test/devir-d3-gercek-veri.mjs --eski <v2.5.0 kopyası> --tohum 11|7|23   # 22/22, BEKLENEN FARK 0, sınıf dışı 0
# komşular: liste not defterinde /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit2/komsu-birlesik.txt (160 dosya)   # 1885/1885
# ölçümler: node test/kilit2-pos-olcum.mjs <kök> --devir ; node test/kilit2-netlesme-olcum.mjs <kök>
# kâhinler: npm run test:kahin-cari ; npm run test:kahin-defter
```

## 19. Ortam (bitişte)
Yük 7,85 / 4 çekirdek (bütün oturum 4–9; başka ajanların / ana oturumun koşuları da sürüyordu), bellek boş 4 GB (kullanılabilir 11 GB), disk boş 7,0 GB. Ağır koşular `flock -s` ile; ölçüm yapılmadı (§6 G).
Not defteri: /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit2 (zincir betikleri, ham günlükler, komşu listesi `komsu-birlesik.txt`). Kopyalar (/dev/shm/kilit2-k2/eski, /v250, /mut, /mut2) bitişte kaldırıldı (yalnız kendi tam yollarıyla; çalışma ağacı kopyaları zorlamasız kaldırma komutuyla).

## 0. NASIL BOZULUR (koddan ÖNCE yazıldı; testler buradan)

Kısaltmalar: **K** = GÜNCEL Dönem Kilidi günü (örneklerde 31.12.2026), **bağ** = kilit duyarlı bağ (Kapatılacak Fatura'lı tahsilat / ödeme, iade → asıl fatura, Mahsup Et, kart tahsilatı, "Hangi Taksite"),
**bağın tarihi** = bağı taşıyan hareketin tarihi (Mahsup Et'te mahsubun tarihi). S-T4-1-K = A: kural "hedef ≤ K ve bağın tarihi > K" iken uygulanır; ölçüm K'de (güncel kilit) yapılır; bağın YAZILDIĞI an bakılmaz.
Karşılıksız çek (S11 / S18 / S19) AYNEN yazım anındaki kilitle kalır.

### S-T4-1-K = A (bağın kilit sınırı: tarih + güncel kilit)
| # | Bozulma | Beklenen (karar) | Test |
|---|---|---|---|
| r-1 | Bağ kilitten ÖNCE yazılmış (06.01 tarihli), kilit K sonra (10.01) konmuş — bugün kural uygulanmıyor (yazım anında kilit yok) | A: kural uygulanır → 280,00 / 1.245,40 (a); 172,00 / 800,00 (e2) | kalıcı (§9 satır 1) |
| r-2 | Kilit K iken yazılan bağ; kilit sonra KALDIRILDI — bugün kural sürüyor (280) | A: güncel kilit yok → bağ önceliği → 408,00 / 1.117,40 (a); 300,00 / 672,00 (e2) | kalıcı (§9 satır 2) |
| r-3 | Kilit sonra 30.06'ya GERİ alındı — bugün 280 (kural sürüyor; ölçüm K'de) | A: hedef (13.05) ≤ 30.06 ama FIS-1'in kapanışı 30.06'da yok → bağ önceliği → 408,00 / 1.117,40 — ÖLÇÜLÜR (tur 1 türetmişti) | kalıcı (§9 satır 3) |
| r-4 | Kilit İLERİ alındı (K → 31.01.2027): bağın tarihi (06.01) artık kilit içinde → bağ kilitli dönemin parçası | A: tarih ≤ K → kural UYGULANMAZ (bağ kilit anında vardı) → bağ önceliği; bugün yazım anı K → kural sürüyor | kalıcı (ileri alma) |
| r-5 | Bağın tarihi ≤ K, hedef ≤ K, bağ kilitten önce yazılmış (kilitli dönemin içi) — yeni kural yanlışlıkla sınırlar | uygulanmaz (bağ önceliği; kilitsiz eşdeğer) | eşdeğerlik |
| r-6 | Kilit aç → bağı yaz (tarih ≤ eski K) → yeniden kilitle K | bağ kilit anında var → bağ önceliği (tarih ≤ K) | kalıcı ya da eşdeğerlik |
| r-7 | Karşılıksız çek (S19): karşılıksız kilitten SONRA yazılmış, evrak alışı ≤ K — tarih okuması karşılıksızı da yakalar ya da bırakır | yazım anı AYNEN (değişmez); komşu cheques / S19 testleri yeşil kalır | komşu (tyk-kilit-*, cheques-overview) |
| r-8 | Düzeltmeyle kurulan bağ (O-1: kilitten önce yazılmış tahsilat, kilitten SONRA düzeltmeyle bağlanmış) | bağın tarihi = hareketin tarihi; tarih > K ise kural (bugün de: düzeltme anı > kilit) — sonuç aynı | komşu (tyk-tur2a O-1) |
| r-9 | Kart tahsilatı havuzu (taksit kartı): havuzda ≤K ve >K tarihli tahsilatlar | havuzun bağ tarihi = havuzdaki en geç tahsilatın tarihi (bugünkü "en geç yazım anı"nın tarih karşılığı) | komşu (tyk-kilit-taksitli) |
| r-10 | Mahsup Et (kilitten sonra mahsup, ana belge ≤ K) | mahsubun tarihi > K → kural; mahsup ≤ K tarihli olamaz (kilit) | (d) sınıfı + K3/K4 devir testi |
| r-11 | Kilit izi (denetim izi) YOK ama kilit VAR (eski sürüm verisi / iz kaybı) | güncel kilit ayardan okunur → kural uygulanır (bugün iz yoksa hiç uygulanmıyordu) — BAŞ MİMAR değerlendir | ölçüm |
| r-12 | Önbellek: kilit değişince tek borç sırası eski sonucu verir | kilit yazımı ayar satırını değiştirir → önbellek anahtarı (total_changes / data_version) değişir; ayrıca kilit değeri anahtara katılır | kalıcı (kilit değişimi aynı sunucuda) |
| r-13 | İki şirket: bir şirketin kilidi öbürünün kuyruğunu etkiler | kilit şirketin kendi ayarından (store) — ayrı | komşu (şirket testleri) |
| r-14 | Yedek geri yükleme: geri yüklenen veride kilit ayarı ve iz birlikte döner | kuyruk saf işlev, girdi şirketin veri tabanından | komşu |
| r-15 | Devir: 'Ocak tahsilatı girildikten sonra Aralık kilidi' sınıfında devirli ≠ devirsiz | devir gerçek veri 3 tohum × 2 TZ: S-T4-1 sayacı 0, açıklanmamış fark 0 | iş 1 |
| r-16 | v2.5.0 verisi: v2.5.0'da kilit hep yazım anına bağlıydı | v2.5.0 sınıf karşılaştırması; fark yalnız beklenen farklar dosyasındaki sınıflarda (karar numarasıyla) | iş 6 |

### S-SUR-1 = B (POS iadesi — kilitsiz dönem) ve S-KD3-1 = a (kilitli dönem)
| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| p-1 | POS İşlemleri › İade, kısmi, tahsilat bağsız, kilitsiz: iade ayrı borç kalemi (A) | B: iade edilen tahsilat azalır, kapattığı fatura o kadar yeniden açılır, kendi vadesiyle; kararın örneği 3.577,42 / 189,00 / 10,00 → fatura 627,63 açık; 12.11'de gecikmiş 627,63 | kalıcı (örnek AYNEN) |
| p-2 | Aynı, tahsilat faturaya BAĞLI | B: bağlı faturası yeniden açılır | kalıcı |
| p-3 | Tam iade (189,00) | B: tahsilat sıfırlanır, fatura 189 kadar açılır; ayrı kalem yok | kalıcı |
| p-4 | Birden çok kısmi iade, toplamı tahsilatı aşmaz | her biri tahsilatı azaltır; toplam ≤ tahsilat (POS kuralı zaten sınırlar) | kalıcı |
| p-5 | Fatura peşinindeki POS tahsilatının iadesi (POS İşlemleri › İade) | B: peşin azalır, fatura o kadar açılır | ölçüm + kalıcı |
| p-6 | Taksit kartı POS tahsilatının iadesi (kartın geri ödemesi / POS İşlemleri) | ölçülür; kart havuzu zaten azalıyor mu | ölçüm |
| p-7 | Satıştan iade faturası POS İadesi (belgeli iade) | belge iadesi (mal iadesi) — S-SUR-1'in konusu değil; değişmez (ölçülür) | ölçüm |
| p-8 | Kilitli dönem: tahsilat ≤ K, iade > K (S-KD3-1 = a) | iade AYRI kalem (vade = iade günü), kilitli dönem değişmez — tur 1 testi yeşil kalır | kilit-s-kd3-1 (bozulmaz) |
| p-9 | Kilit sonradan konur (iade kilitten ÖNCE yazılmış, ikisinin de tarihi ≤ K) | iade de kilitli dönemin parçası → B (tahsilat azalır) — güncel kilit + tarih | kalıcı ya da ölçüm |
| p-10 | Kilit kaldırılınca (S-KD3-1 sınıfı) | güncel kilit yok → B (fatura açılır) — S-T4-1-K = A ile aynı okuma | ölçüm (kullanıcıya gösterilir) |
| p-11 | İadenin asıl satışı iptal / silinmiş, asıl tahsilat başka cariye taşınmış | eşleşme yoksa iade ayrı kalem (bugünkü) — çift sayım yok | kalıcı |
| p-12 | Kaynaksız (Eski Satış) POS iadesi | asıl tahsilat yok → ayrı kalem (bugünkü) | kalıcı |
| p-13 | Bakiye / toplam değişir | her seçenekte aynı (kalemler toplamı = cari bakiyesi) | kalıcı (değişmez) |
| p-14 | Cari ekstresi / Kasa / banka / defter etkilenir | yalnız tek borç sırasının açık kalem ve gecikmiş görünümü değişir; hareketler aynen | komşu (banka-220 POS, kasa raporları) |
| p-15 | v2.5.0 verisi ve devir planı | v2.5.0 sınıf karşılaştırmasında POS kilitsiz biçimleri 'beklenen fark (S-SUR-1 = B)'; devir planı aynı veride ne taşıyor — ölçülür | iş 2 / 6 |
| p-16 | İki şirket / yedek geri yükleme | eşleşme şirketin kendi pos tablolarından | komşu |

### BM (b) (c) (d) (e)
| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| m-1 | Devir ön denetimi alt defter iletisi 'Kilidi Aç / Yeniden Kilitle' — ekranda yok | ekrandaki adlar ('Kilidi Kaldır' / 'Kilitle'); tarama testi ekranın düğme adlarını kaynaktan okur | kalıcı |
| m-2 | S-KD-2 iletisi (`kural-farki-kilit`) etkin fiş varken 'kilidi geriye alın' der — program reddeder | etkin fiş varken 1. adım 'önce Ters Kaydet'; fiş yokken AYNEN | kalıcı |
| m-3 | Kesilen bağın izi yalnız paranın gittiği faturada | tahsilat hareketinde (cari kartı satırı) ve bağlanan faturanın kartında da kısa not; yazım düzeni; ekran = PDF ekstre | kalıcı + ekran |
| m-4 | Not kilitsiz / kesilmeyen bağda da görünür | yalnız kesilen kısım > 0 iken | kalıcı |
| m-5 | Satış ↔ ödenecek yönü netleşme asimetrisi | iki yön × sınıflar ÖLÇÜLÜR; sayı farkı çıkarsa KODLANMAZ — KULLANICIYA SORULMALI | ölçüm |
