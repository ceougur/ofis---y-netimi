# KİLİT PAKETİ raporu — S-T4-1 = A, S-KD2-3 = A, BM-T5-3, S-KD3-1 = a (2.5.1)

Taban: `t251-kilit-taban` (d183d780 — çalışma dalı + D3 tur 1–5 birleşimi). Dal: `worktree-agent-a532fd824fd23d232`.

## 0. NASIL BOZULUR (koddan ÖNCE yazıldı; testler buradan)

Sınıf kısaltmaları: **K** = Dönem Kilidi günü (örneklerde 31.12.2026), **bağ** = faturaya bağlı tahsilat / ödeme (Kapatılacak Fatura), iade → asıl fatura, Mahsup Et, kart tahsilatı.
"Kilit anındaki durum" = BAŞ MİMAR OKUMASI: K'ye kadarki kayıtlar, bağsız ödemeler kendi tarihlerindeki sırayla, kilitten sonraki bağ HENÜZ YOKKEN.

### S-T4-1 = A (tek borç sırasının kilit sınırı)
| # | Bozulma | Beklenen (karar) | Test |
|---|---|---|---|
| t-1 | Kilitli dönemde iade (bağlı) + bağsız tahsilatla kapanmış faturaya kilitten SONRA bağlı tahsilat (tohum 11 eşdeğeri) — bağ, bağsız kapanışı kaydırır | A: bağ faturada 0 alır, tamamı bağsız gibi vadesi en önce gelen açık borca (kapatanlarda "Bağsız (kilitli dönemde kapanmıştı)"); 280,00 / 1.245,40; gecikmiş (≤19.01) 280,00; bakiye 1.525,40 | (a) |
| t-2 | Aynı biçim iadesiz (yalnız bağsız tahsilat kapatmış) — bugün doğru; düzeltme bunu bozar | değişmez (172,00 / 800,00) | (b) |
| t-3 | Kısmi: kilit anında açık kısım > 0; bağ bundan BÜYÜK — fazlası faturada kalır | bağ yalnız kilit anındaki açık kısmı kapatır, fazlası bağsız | (c-büyük) |
| t-4 | Kısmi; bağ açık kısımdan KÜÇÜK — düzeltme bağı gereğinden fazla keser | bağın tamamı faturaya | (c-küçük) |
| t-5 | Kilitten sonra Mahsup Et (ana belge kilitli dönemde) — mahsup kilit anındaki bağsız kapanışı kaydırır | mahsup da bağdır: yalnız kilit anındaki açık kısım | (d) |
| t-6 | Ödenecek (tedarikçi) yönü unutulur: alış faturası iade + bağsız ödemeyle kapanmış, kilitten sonra bağlı ödeme | aynı kural (A), aynı sayıların aynası | (e) |
| t-7 | Kilitten sonra kısmi POS iadesi, POS tahsilatı kilitli dönemde (S-KD3-1 = a) — kilitli dönemin kapanışı değişir | iade ayrı kalem (vade = iade günü); kilitli dönemde kapanan fatura açılmaz; kilitsiz dönemde S-SUR-1 = B AYNEN | (f) |
| t-8 | Kilit kaldırılınca kural sürer | kilit izi olmayan (ya da bağ anında kilit olmayan) bağ önceliği aynen (eşdeğerlik) | eşdeğerlik |
| t-9 | Kilitsiz veride davranış değişir (eşdeğerlik) | kilit izi olmayan her girdide sonuç birebir aynı | eşdeğerlik (tohumlu) |
| t-10 | Kilit aç → yeniden kilitle; kilidi geriye çekme / ileri alma | kural yazım anındaki kilitle (B12 — bugünkü düzen); BAŞ MİMAR 20:57 okuması (bağın TARİHİ) ile ayrışma ölçülür, düzen değişmek zorundaysa KODLANMAZ → KULLANICIYA SORULMALI | ölçüm |
| t-11 | Aynı gün birden çok bağ aynı faturaya | toplamları kilit anındaki açık kısmı aşmaz (ilk yazılan önce) | (g) |
| t-12 | Kart tahsilatı (taksit) kilitli dönemde bağsız kapanmış taksite | aynı ölçüm (kart bağları da `linkCap`) — gerileme yok | komşu (tyk-kilit-taksitli) |
| t-13 | Bağın silinmesi / değiştirilmesi (bağı kaldır → yeniden bağla) | bağın anı = düzeltmenin anı (O-1, bugünkü düzen); sonuç yeni anın kilidiyle | komşu (tyk-tur2a O-1) |
| t-14 | Silinenler'den geri yükleme / yedek geri yükleme / iki şirket | kuyruk saf işlev, girdi veri tabanından: geri yüklenen veri aynı sonucu verir; şirketler ayrı | komşu + (h) |
| t-15 | Eski sürüm (v2.5.0) verisi | v2.5.0'ın gerçek koduyla sınıf sınıf; fark yalnız S-T4-1 / S-KD3-1 sınıflarında | iş 5 |
| t-16 | Devir: tohum 11 farkı | D3 gerçek veri "BEKLENEN FARK (S-T4-1)" sayacı 0; açıklanmamış 0 | iş 6 |
| t-17 | Hız: ölçüm geçişi öğe başına ağır okuma ekler | kilit geçmişi toplu okunur (bugünkü önbellek); kuyrukta yeni geçiş yok | hız |

### S-KD2-3 = A (Kilidi Aç reddi) ve BM-T5-3
| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| k-1 | Etkin Kural Farkı Düzeltme Fişi varken Kilidi Kaldır geçer → fark ikinci kez düzeltilir (602 / 519 iki kez) | 409 + dört alanlı Türkçe ileti; kilit DEĞİŞMEZ (veri tabanından); ikinci fiş yazılamaz | API |
| k-2 | Kısmi açma (kilidi geriye çekme) reddedilmez | KD3-4 (BAŞ MİMAR KABUL): etkin fiş varken HER açma (kilit geriye) reddedilir | API |
| k-3 | İleri alma / aynı güne yeniden kaydetme yanlışlıkla reddedilir | geçer (açma değil) | API |
| k-4 | Fiş ters kaydedildikten sonra Kilidi Aç hâlâ reddedilir | geçer | API |
| k-5 | Ret yalnız ekranda (istemci) — sunucuda yok | sunucu reddeder (yanıt kodu + gövde) | API |
| k-6 | Ekranda düğme etkin görünür, neden yazmaz | düğme pasif + görünür neden yazısı (kalıcı ürün kararı) | ekran senaryosu |
| k-7 | İleti iç kod / İngilizce / ISO tarih içerir | dört alan Türkçe; fiş numarası, tutar, dönem sayıyla | API + tarama |
| k-8 | Devir ön denetimi "Kilidi Açıp Yeniden Kilitleyin" iletisinin 1. adımı etkin fiş varken reddedilecek adımı söyler (BM-T5-3) | etkin fiş varken 1. adım "önce düzeltme fişini Ters Kaydet"; fiş yokken ileti AYNEN | devir testi |
| k-9 | İki kişi aynı anda: biri fişi ters kaydederken öbürü kilidi açar | ret kararı işlemin içinde, yazımla aynı anda okunur | API |
| k-10 | Ters kayıt da ters kaydedilmiş (fiş yeniden etkin) | etkin sayılır (ret) | API (postedRuleDiffCorrections tanımı) |

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)
- **Cari kartı / Cari Listesi / Vade Takip / zil / Açık Faturalar / fatura kartı "Bu Faturayı Kapatanlar" (tek borç sırasının iki görünümü) — S-T4-1 = A.** Dönem Kilidi'nden SONRA yazılmış bağ (faturaya bağlı tahsilat / Ödeme, aynı faturaya iki bağ, Mahsup Et, kart tahsilatı) kilitli dönemde kapanmış faturanın kilit anındaki kapanışını artık kaydırmıyor; bağ yalnız kilit anındaki AÇIK kısmı kapatır, fazlası "Bağsız (kilitli dönemde kapanmıştı)" diye vadesi en önce gelen açık borca gider.
  - Tohum 11 eşdeğeri (sınıf a): açık kalemler 408,00 (22.12.2026) + 1.117,40 (19.01.2027) → **280,00 + 1.245,40**; 10.01.2027'de Gecikmiş Borç 408,00 → **280,00**; bakiye 1.525,40 (değişmez). FIS-1'in kapatanları "Bağlı 128,00 + Bağlı 175,20 (iade) + Otomatik 47,20" → **"Bağlı 175,20 (iade) + Otomatik (vadesi en önce gelen) 175,20"**; 128,00 FIS-3'ün kapatanlarında **"Bağsız (kilitli dönemde kapanmıştı)"**.
  - Kısmi (cb: kilit anında açık 50, bağ 150): 300,00 + 900,00 → **200,00 + 1.000,00**, gecikmiş 300,00 → **200,00**. Aynı faturaya iki bağ (c2: 30 + 30, açık 50): 300,00 + 990,00 → **290,00 + 1.000,00**.
  - **Ödenecek yönü (tedarikçi) — ikinci kök neden:** NET görünümde alış faturasının kilitli dönemdeki bağsız Ödeme'yle kapanışı HİÇ ölçülmüyordu (kapanış alış faturasında ters kayıt olarak duruyordu); iade olmasa da bağlı Ödeme kaydırıyordu. e (iadeli): ödenecek 408,00 + 1.117,40 → **280,00 + 1.245,40**; e2 (iadesiz): 300,00 + 672,00 → **172,00 + 800,00**. Fatura durumu (Açık Faturalar) e2'de zaten doğruydu; e'de 408 → 280.
  - DEĞİŞMEYEN: iadesiz satış (b), bağ açık kısımdan küçük (ck), Mahsup Et (d — program mahsubu açık tutarla sınırlıyor), kilit anında hiç kapanmamış fatura (z), kilit izi olmayan HER veri (kilitsiz: bağ önceliği — karar (2)).
- **Yönetim › Sistem › Dönem Kilidi ve Mutabakat — S-KD2-3 = A.** Etkin (ters kaydedilmemiş) Kural Farkı Düzeltme Fişi varken: **Kilidi Kaldır pasif**, altında turuncu neden yazısı; kilidi daha erken güne almak (Kilitle) **reddedilir** (bildirim aynı cümle). Önce: ikisi de 200, kilit kalkıyor / geriye gidiyordu. Sunucu PUT /api/admin/period-lock → **409 `rule-diff-correction-active`**, kilit ve kilit izi değişmez. Aynı güne yeniden kaydetmek ve ileri almak serbest. Fiş Ters Kaydet ile geri alınınca düğme açılır (kart kendiliğinden yenilenir). İletinin kendisi (programın ürettiği, v2.4.9 fikstürü):
  > Fiş 2026-000001 (01.01.2026, 22.300,00 TL) numaralı Kural Farkı Düzeltme Fişi kilitli dönemin (31.12.2025 ve öncesi) Kural Değişikliği Farkını düzeltiyor. Kilit kaldırılırsa kilitli dönem yeniden donar ve aynı fark ikinci bir fişle yeniden düzeltilebilir; fark iki kez sayılır, defter tutmaz. Yapılacaklar: (1) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden fişi Ters Kaydet ile geri alın. (2) Sonra Dönem Kilidi'nde Kilidi Kaldır'ı seçin. Gidilecek yer: Yönetim › Sistem › Kural Farkı Düzeltme Fişi.
  (Geriye almada ikinci cümle "Kilit 30.06.2025 gününe alınırsa …", 2. adım "Sonra Dönem Kilidi'nde kilidi yeni güne alın".) Yanıtta makine alanları: `ileti` {baslik "Önce Düzeltme Fişini Ters Kaydedin", neOldu, neden, neYapmali[], nereye}, `fisler` [{no, tarih, tutarMinor}].
- **Devir ön denetimi "Kilidi Açıp Yeniden Kilitleyin" (alt defter kural farkı) — BM-T5-3.** Etkin düzeltme fişi varken 1. adım: **"Önce Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2026-000001 (01.12.2026) fişini Ters Kaydet ile geri alın; fiş etkinken kilit açılamaz."**, sonra eski üç adım AYNEN. Fiş yokken ileti AYNEN (devir-d3-kural testi değişmedi, yeşil).
- **S-KD3-1 = a:** program DEĞİŞMEDİ — ölçüm (§3 (f)) programın bunu kilit paketinden önce de (v2.5.0 dahil) verdiğini gösterdi; sabitleme testi eklendi.

## 2. DEĞİŞEN DOSYALAR
- `server/lib/obligation-queue.mjs` — `freeClosedBy` (bağsız kapanış ölçümü iki yönde: ters kayıt dahil), ölçüm geçişinde kilit duyarlı olmayan kapatıcıların payı (`caps.fixed`), `linkCap` kilit anındaki açık kısım (tutar − bağsız kapanan − öbür kapatıcılar − bu geçişte kilit bağlarının aldığı), `lockTook` (dört yazım yeri: Mahsup Et, faturaya bağ / iade, kartın bağlı tahsilatı, kart tahsilatı). Kilit izi okuması (B12, yazım anındaki kilit) DEĞİŞMEDİ.
- `server/routes/ledger.mjs` — YALNIZ kilit ucu: `unlockBlock` / `assertUnlockAllowed` (PUT'ta önce ve işlemin içinde ikinci kez), GET /api/workspace/ledger/lock'a `unlock` alanı.
- `client/assets/admin.js` — Dönem Kilidi kartı: `renderUnlock` (Kilidi Kaldır pasif + görünür neden), Kural Farkı penceresinden dönüşte kart yenilenir (`loadPeriod`).
- `server/lib/devir/preflight.mjs` — YALNIZ `kural-farki-alt-defter` iletisinin adımları (BM-T5-3).
- `server/lib/devir/plan-reader.mjs` — `facts.kuralFarki.etkinFisler` (yalnız alt defter farkı varken; iletinin metni için TEK alan; planın hesabına girmez) → §10 (a) BAŞ MİMAR değerlendir.
- Testler (yeni): `test/kilit-s-t4-1-251.test.mjs`, `test/kilit-s-kd2-3-251.test.mjs`, `test/kilit-bm-t5-3-251.test.mjs`, `test/kilit-s-kd3-1-251.test.mjs`, `test/e2e/senaryo-kilit-kural-farki-251.mjs`; CI dışı: `test/kilit-v250-sinif.mjs`, `test/kilit-mutasyon-251.mjs`; yardımcılar `test/fixtures/kilit-siniflar.mjs`, `test/fixtures/eski-kilit-yolu.mjs`, `test/fixtures/kilit-v250-beklenen-farklar.json`.
- Testler (BEKLENTİ BİLEREK DEĞİŞTİ — S-KD2-3 = A): `test/kural-farki-duzeltme-250.test.mjs` [5], `test/kural-farki-yil-250.test.mjs` [y7] [y10], `test/c6h-kural-farki-fis.test.mjs` (kasa geriye alma), `test/c6h-tek-okuma.test.mjs` (lockTo). Hepsi etkin fiş varken açmayı yapıyordu; şimdi önce 409 + kod denetlenir, sonra "fiş fazla" durumu (eski sürüm verisinde sürer — S185 = A, Ç6 KALAN) eski sürümün kilit yoluyla (`eski-kilit-yolu.mjs`) kurulur ve eski denetimler AYNEN sürer.

## 3. ÖNCE ÖLÇÜLDÜ (iş 1; kod değiştirmeden, taban t251-kilit-taban; veri programın API'sinden — `test/fixtures/kilit-siniflar.mjs`; ham çıktı §17)
| Sınıf | Biçim | Taban (bugünkü program) | A (karar) | Ayrışıyor mu |
|---|---|---|---|---|
| (a) iade + bağsız kapanmış, kilitten sonra bağ (tohum 11 eşdeğeri) | tam | 408,00 / 1.117,40; gecikmiş 408,00; FIS-1 kapatanları Bağlı 128 + Bağlı 175,20 + Otomatik 47,20 | 280,00 / 1.245,40; 280,00 | EVET |
| g (a + aynı gün iki bağ 64 + 64) | tam | 408,00 / 1.117,40 | 280,00 / 1.245,40 | EVET |
| (b) yalnız bağsız kapanmış (iadesiz) | tam | 172,00 / 800,00 | aynı | HAYIR (D3 tur 5 ölçümü doğrulandı) |
| (c) kısmi, bağ > açık (cb: açık 50, bağ 150) | kısmi | F3 300 + F2 900; gecikmiş 300 | F3 200 + F2 1.000; 200 | EVET |
| (c) kısmi, bağ < açık (ck: bağ 30) | kısmi | F 20 + F3 300 + F2 1.000; 320 | aynı | HAYIR |
| c2 kısmi, iki bağ 30 + 30 > açık 50 | kısmi | F3 300 + F2 990 | F3 290 + F2 1.000 | EVET |
| (d) kilitten sonra Mahsup Et (ana belge kilitli dönemde, açık 50, mahsup 50) | kısmi | S3 200 | aynı | HAYIR (program mahsubu açık tutarla sınırlıyor) |
| z kilit anında hiç kapanmamış fatura + bağ 100 | boş | F 200 | aynı | HAYIR |
| (e) ödenecek: alış iade + bağsız Ödeme, bağlı Ödeme | tam | 408,00 / 1.117,40 (fatura durumunda da 408) | 280,00 / 1.245,40 | EVET |
| e2 ödenecek iadesiz | tam | NET 300,00 / 672,00 (fatura durumu doğru: 172 / 800) | 172,00 / 800,00 | EVET — İKİNCİ KÖK NEDEN |
| (f) POS: tahsilat kilitli dönemde (500 / 300; bağsız / bağlı), 02.01 kısmi POS iadesi 10 | — | iade AYRI kalem (vade 02.01); 02.01 gecikmiş 0 (kısmide 200), 03.01'de 10 (210) | aynı (S-KD3-1 = a) | HAYIR — kod değişmedi, sabitlendi |

**KÖK NEDEN 1 (iade bağının ölçüm geçişindeki yeri — tur 4'ün okumasıyla aynı):** sınır (`linkCap`) = tutar − kilit gününe kadar bağsız kapanan − bağın KENDİ sırasındaki ANLIK bağlı kapanışlar. Bağlı tahsilat sıra 3'te, iade → asıl fatura sıra 4'te uygulanır; bağın sınırı hesaplanırken iade henüz faturada YOK → sınır 350,40 − 175,20 = 175,20 → bağ 128,00 alır, iade sonra 175,20 alır, havalenin 128,00'i faturadan düşer ve 19.01 vadeli faturaya gider. İadesiz biçimde (b) bağlı kapatıcı olmadığı için sınır doğru (0).
**KÖK NEDEN 2 (ödenecek yönü):** NET görünümde kapanışın "hedefi" her zaman borç (+) kalemidir; alış faturası bağsız Ödeme'yle kapanınca kapanış alış faturasında TERS kayıt olarak durur ve `freeClosures`'a girmez → kilitli dönemdeki bağsız kapanış 0 ölçülüyordu (fatura durumu görünümünde doğru).
**DÜZELTME:** ölçüm geçişinde (kilit duyarlı bağlar 0 alır) kilit duyarlı OLMAYAN kapatıcıların payı (iade, kilitten önce kurulmuş bağ, peşin, mahsup) ayrıca ölçülür; sınır = tutar − bağsız kapanan − o pay − bu geçişte kilit bağlarının zaten aldığı. Bağsız kapanış iki yönde sayılır (ters kayıt dahil) — AMA yalnız ÖDEME kapanışı: NET görünümün iki yükümlülük kalemi arasındaki netleşmesi (karar (5)) ödeme değildir (bu ayrım ilk düzeltmede yoktu → `devir-d3-mahsup-borc` B4 kırmızısı, §6'da). Kilit izi okuması (B12 — yazım anındaki kilit) DEĞİŞMEDİ. Kilit izi olmayan veride kod yolu hiç çalışmaz (`state.lockLinks` boş) → kilitsiz eşdeğerlik yapısal + ölçülmüş (§8 C, mutant M4).
**"Program bunu kayıtta yazar":** bağın kesilen kısmı vadesi en önce gelen açık borcu "Bağsız (kilitli dönemde kapanmıştı)" yoluyla kapatır — fatura kartı "Bu Faturayı Kapatanlar" (kapatan satırı, ad AYNEN, yazım düzenine uygun; bugünkü gösterim). Bağın hedef faturasında kesilen kısım ayrıca yazılmıyor → §11 SONRAKİ / BAŞ MİMAR (d).

## 4. TARAMA (ders 10; `git grep buildObligations|obligationsOf|obligationsFor|allSettled` + kilit ucu / ileti çağıranları)
| Değişen | Çağıran / yol | Test |
|---|---|---|
| `runQueue` / `linkCap` / `freeClosedBy` (obligation-queue) | routes/invoices.mjs `obligationsFor` / `obligationsOf` / `allSettled` → cari kartı + Cari Listesi (routes/accounts.mjs:209), fatura listesi / kartı / Açık Faturalar / Kapatanlar, Vade Takip / zil (dues), taksit kartı (routes/plans.mjs:374–409), şüpheli kuyruğu, Değersiz sınırı, mobil özet, WhatsApp seçimi (cari listesi süzgeci), raporlar; devir plan-reader.mjs:250 / 491 (devir planı + devirsiz eşdeğer fikstürü) | komşu koşusu 115 dosya (tyk-* 14, devir-d3-* 31, s160-*, izt4-s255, supheli-degersiz-siniri-m2-251, supheli-kuyruk-defter, dues, plans, fatura-durum-222, cari-vade-245, vade-takip-soz-b7, raporlar-209, s229-acik-fatura-kart-payi, cheques-overview, iade-geri-odeme-246, kapama-rastgele-223, tablo-borc-*, kalan-borc-ortak-30a, fatura-217, projeksiyon-vade-246, mobil-ozet-247, mobil-247, whatsapp-* (gecikmiş okuyan 4), c7b-*, donmus-defter-*, banka-210/220/230 kilit yolları, sema-kapisi-bs7, yazım düzeni, platform taşınabilirlik, lisans izolasyonu) |
| PUT / GET kilit ucu (routes/ledger.mjs) | Dönem Kilidi kartı (admin.js), Kural Farkı Düzeltme penceresi, devir ön denetimi (kilit okuması), şirket sıfırlama (kendi kilit kaldırması — uç dışı, etkilenmez), fiş postAll lockThrough (yalnız ileri — etkilenmez) | kural-farki-* 4, c6h-* 2, acilis-*, kg16-geri-alma, donmus-defter-tur1/3/4, devir-d3-kural / olgu, e2e 5 senaryo |
| preflight `kural-farki-alt-defter`, plan-reader `etkinFisler` | devir ön izlemesi (iş parçacığı), Devir Raporu, ileti kataloğu | devir-d3-kural (fiş yokken AYNEN), devir-d3-plan / olgu / ileti / ileti-tum, kilit-bm-t5-3 |

## 5. Yeni / değişen testler — eski kod (taban; AYRI kopya `git worktree add --detach /dev/shm/kilit-k1/eski t251-kilit-taban`, YALNIZ yeni test dosyaları + fikstür — ders 23, 51) ↔ yeni kod
| Test | Eski kod (UTC = İstanbul, birebir) | Kırmızının NEDENİ (ders 38; ileti okundu) | Yeni kod UTC / İst |
|---|---|---|---|
| kilit-s-t4-1-251 (15) | 8 kırmızı (a, cb, c2, e, e2, g, FIS-1 kapatanları, e fatura durumu); 7 yeşil (veri tabanı ön koşulu, b, ck, d, z, kilitsiz a / e2 / b) | a: `+ 40800 - 28000`, `+ 111740 - 124540` (408 / 1.117,40); FIS-1 kapatanları `["Bağlı",12800]` fazladan; e: fatura durumu `expected 280 actual 408`; e2: NET 300 / 672 | 15 / 15 |
| kilit-s-kd2-3-251 (1) | kırmızı | `200 !== 409` — Kilidi Kaldır geçti, gövde `{"lockedUntil":""…}` (kilit kalktı) | 1 / 1 |
| kilit-bm-t5-3-251 (1) | kırmızı | `neYapmali` 1. adım "Önce … Ters Kaydet …" yok, eski üç adım | 1 / 1 |
| kilit-s-kd3-1-251 (3) | YEŞİL (beklenen: sabitleme — program zaten S-KD3-1 = a; §3 (f)) | — | 3 / 3 |
| e2e senaryo-kilit-kural-farki-251 (12) | 4 kırmızı (DEPO=eski) | Kilidi Kaldır etkin, neden yazısı yok, geriye alma bildirimi yok (kilit değişti) | 12 / 12 (UTC) |
| Değişen komşular (kural-farki-duzeltme [5], kural-farki-yil [y7] [y10], c6h-kural-farki-fis kasa, c6h-tek-okuma kasa) | eski kodda değişen beklenti 409 → kırmızı olur (eski 200); YENİ kodda değişiklik öncesi 5 kırmızı: ret 409 (beklenen neden) | — | 45 / 45 + komşu koşusunda yeşil |
Toplam eski kod: 21 testte 10 kırmızı / 11 yeşil (yeşiller: veri tabanı ön koşulu, b, ck, d, z, kilitsiz üç, S-KD3-1 üç) — iki TZ aynı. Yeni kod 21 / 21 iki TZ.

## 6. KABUL KOŞULLARININ SAYILARI (son kod 437bec07)
- **A** yeni testler: eski kodda 10 kırmızı (nedenleri §5), yenide 21 / 21 UTC ve İstanbul; e2e 12 / 12 (eski 4 kırmızı).
- **B** mutasyon `test/kilit-mutasyon-251.mjs` (kopya `git archive HEAD`): **12 / 12 yakalandı, iki TZ** (§7).
- **C** v2.5.0'ın GERÇEK koduyla sınıf sınıf `test/kilit-v250-sinif.mjs`: **59 / 59, iki TZ** — fark YALNIZ `kilit-v250-beklenen-farklar.json`'daki 6 sınıfta (a, cb, c2, e, e2, g — S-T4-1), hepsi kararın sayısında; b / ck / d / z (kilitli) ve kilitsiz 10 sınıf v2.5.0 = yeni; POS 6 biçim v2.5.0 = yeni (S-KD3-1 = a kilitli üçünde sağlanıyor). Açıklanmamış fark 0.
- **D** devir gerçek veri (`test/devir-d3-gercek-veri.mjs --eski v2.5.0`): **3 tohum × 2 TZ = 6 / 6 koşu 22 / 22**; "BEKLENEN FARK (S-T4-1)" sayacı **0 cari, 0 karşılaştırma** her koşuda (D3 tur 5'te t11: 1 cari, 12 karşılaştırma — kabul ölçütü karşılandı); sınıf dışı fark 0 (t11 / t7: 3.684, t23: 3.852 karşılaştırma); S-T2-1 ayırımı 8 (6 / 2) aynen. D3'ün S-T4-1 sabitleme testi (`devir-d3-kilit-bag`) komşu koşusunda yeşil — artık "kilit paketi sonrası" dalı: devirsiz = devirli (280,00 / 1.245,40), imza yok.
- **E** komşular 115 dosya: **1483 / 1483 UTC, 1483 / 1483 İstanbul** (son kod). İLK koşuda (ilk düzeltme 544e7aa7/e71a097) 1 kırmızı: `devir-d3-mahsup-borc` B4 (01.01'de açık kalemler `10.12|300 / 20.12|100` beklenen `10.12|100 / 20.12|300`) — KÖK NEDEN: ödenecek yönü düzeltmesi NET görünümün karar (5) netleşmesini (alış ↔ satış, kilitli dönemde) bağsız kapanış sayıp kilitten sonraki Mahsup Et'i 0'a indiriyordu (S-T2-1 = B'nin devirli = devirsiz eşitliğini bozdu; eski kodda yeşil — GERİLEME, benim ilk düzeltmemin). Düzeltme 437bec07 (yalnız ödeme kapanışı), mutant M12 bunu tutar. Ekran senaryoları (admin.js'e dokunan yollar, UTC): kilit-kural-farki 12/12, acilis-duzeni 27/27, c7b-kabul 39/39, acilis-olabilir 45/45, donem-kilidi-ilerleme 39/39.
- **F** kâhinler (son kod): cari kâhini **25.957 / 25.957 iki TZ** (108 senaryo, 0 fark, 7 bilinen sınır), defter kâhini **187 denetim, 0 fark iki TZ**. TABAN (eski kopya, UTC) AYNI: 25.957 / 187, 0 fark → bugünkü kâhinle program arasındaki fark listesi BOŞ: kâhinin bugünkü senaryoları S-T4-1 (kilitten sonra bağ + kilitli dönemde bağlı kapatıcı / ödenecek) ve S-KD2-3 (etkin fişle Kilidi Aç) sınıflarını İÇERMİYOR ya da iki kodda aynı sonuç veriyor. Yeni kâhin bakımlarıyla (cari 32, muhasebe 3) karşılaştırmayı ana oturum yapar.
- **G** HIZ: ÖLÇÜLMEDİ (yük 4–6 / 4 çekirdek bütün oturum boyunca; ders 52 — ölçüm geçersiz olurdu). Değişiklik öğe başına okuma EKLEMEZ: kuyruk yalnız kilit bağı OLAN caride ölçüm geçişinde her kilit bağı için hedefin kapanış listesini bir kez tarar (bellekte); kilit geçmişi okuması aynı (lockResolver, toplu, önbellekli); yeni geçiş yok. Kilit ucu: GET /ledger/lock ve PUT'a `postedRuleDiffCorrections` (fiş yoksa tek `LIMIT 1` sorgusu) + etkin fiş başına bir toplam sorgusu. Ana oturum özel kilitle ölçmeli: cari kartı, Cari Listesi, Açık Faturalar, devir ön izlemesi (temiz 100 bin) + GET /api/workspace/ledger/lock.

## 7. MUTANT TABLOSU (iki TZ, 12 / 12)
| # | Mutant | Yakalayan (kırmızı test sayısı) |
|---|---|---|
| M1 | kilit anı ölçümü kalksın (kilit duyarlı olmayan kapatıcılar sınırdan düşer) | kilit-s-t4-1 (7) |
| M2 | fazla bağ faturada kalsın (sınır yok) | kilit-s-t4-1 (9) |
| M3 | iade bağı ölçümden düşsün | kilit-s-t4-1 (7) |
| M4 | kilit yokken de kural uygulansın (kilit kalkınca kural sürsün / kilitsiz eşdeğerlik) | kilit-s-t4-1 kilitsiz (3) |
| M5 | ödenecek yönü unutulsun (ters kapanış sayılmaz) | kilit-s-t4-1 (2: e, e2) |
| M6 | aynı hedefe ikinci bağ ilk bağın aldığını görmesin | kilit-s-t4-1 (1: c2) |
| M7 | Kilidi Aç reddi kalksın | kilit-s-kd2-3 + kilit-bm-t5-3 (2) |
| M8 | geriye alma (kısmi açma) reddedilmesin | kilit-s-kd2-3 (1) |
| M9 | ret iletisinde 'Ters Kaydet' adımı düşsün | kilit-s-kd2-3 (1) |
| M10 | devirin alt defter iletisinde 'önce Ters Kaydet' adımı düşsün | kilit-bm-t5-3 (1) |
| M11 | etkin fiş ekran yanıtında görünmesin (Kilidi Kaldır etkin) | kilit-s-kd2-3 (1) |
| M12 | NET görünüm netleşmesi (karar (5)) bağsız kapanış sayılsın | devir-d3-mahsup-borc (1) |
Not: "kilit kalkınca kural sürsün" kararın okumasında bugün programın davranışıdır (yazım anındaki kilit) — §9 S-T4-1-K; M4 kilitsiz veride kuralın uygulanmamasını tutar.

## 8. DEĞİŞMEZLER / EK KANIT
- Bakiye her sınıfta, her iki görünümde değişmedi (v2.5.0 ↔ yeni; kalemler toplamı = cari bakiyesi).
- S-KD2-3: ret kilidi ve kilit izini değiştirmez (veri tabanı); aynı güne kaydetme 200; Ters Kaydet sonrası Kilidi Kaldır 200, yeniden kilitte ikinci fiş yazılamaz ("Fişle düzeltilebilen fark kalmadı"), defter değişmezi (karma 1–5 sınıfı = baştan türetilmiş) tutar.

## 9. KULLANICIYA SORULMALI (para / kapama kuralı — ders 43; KODLANMADI)
- **S-T4-1-K (BAŞ MİMAR OKUMASI 27.11 20:57 ↔ programın kilit düzeni; görev metni: "Programın kilit geçmişi bugün yazım anına bağlıysa ve bu okuma için o düzen değişmek zorundaysa KODLAMA").** Program bağın kilidini bağın YAZILDIĞI andaki kilitten okur (B12 / tasarım C5B §1: "kilit sonradan ilerlerse karar değişmez"; S19 karşılıksız için aynı). Okuma ise bağın TARİHİNİ ve güncel kilidi esas alıyor. Ölçüldü (son kod, sınıf a; `olc-okuma.mjs`):
  | Durum | Program (yazım anı) | Okuma (tarih + güncel kilit) |
  |---|---|---|
  | 06.01 tarihli bağ kilitten ÖNCE yazıldı, kilit K 10.01'de kondu | 408,00 / 1.117,40 (bağ önceliği; kural uygulanmaz) | 280,00 / 1.245,40 |
  | Kilit K iken yazılan bağ; kilit sonra KALDIRILDI | 280,00 / 1.245,40 (kural sürer) | 408,00 / 1.117,40 (açık dönemde bağ önceliği) |
  | Kilit sonra 30.06'ya GERİ alındı | 280,00 / 1.245,40 (ölçüldü) | kilit anında (30.06) FIS-1'in kapanışı yok → bağ önceliği: 408,00 / 1.117,40 (okumadan TÜRETİLDİ, ölçülmedi — o kod yok) |
  (ödenecek e2'de aynası: 300 / 672 ↔ 172 / 800.) Seçenekler:
  - **A (ÖNERİ): bağ için tarih + güncel kilit** (okuma) — devir planı ≤K / K sonrasını TARİHLE ayırıyor; ilk satır (kilit Ocak başında, Ocak bağları kilitten önce girilmiş — sık durum) bugün devirli (280) ≠ devirsiz (408) verir, A ile eşitlenir. Bedel: tek borç sırasında bağın kilit ölçümü yazım izinden değil güncel kilitten (kuyruğa güncel kilit + bağın tarihi); karşılıksız (S11 / S18 / S19 — kullanıcı kararı) AYNEN yazım anında kalır; kilit değişince kuyruğun önbellek anahtarına kilit eklenir (bugün eklenmiyor — tasarım §5).
  - **B:** bugünkü düzen kalsın (yazım anındaki kilit) — devir ile ayrışma o carilerde BİLİNEN SINIR (devir gerçek veri karşılaştırması bu yüzden kilidi K sonrası veriden ÖNCE koyuyor — S24 = A).
  - **C:** uç durum böyle kalsın (BİLİNEN SINIR) — ilk satır uç değil (Ocak'ta önce tahsilat, sonra Aralık kilidi), bu yüzden C önerilmez.
  - Yaygın programlar: belgesi okunmadı — DOĞRULANMADI.
- **S-SUR-1 = B UYUŞMAZLIĞI (ders 6; kilitsiz dönem — görev metni "S-SUR-1 = B AYNEN kalır").** Ölçüm (§3 (f), v2.5.0 ve yeni kod AYNI): POS İşlemleri › satır › İade (`/api/workspace/bank/pos/sales/:id/refund`) ile kilitSİZ dönemde kısmi POS iadesi 10 → iade AYRI kalem (vade 02.01), fatura AÇILMIYOR (500'lük tahsilatta F1 0; 300'lükte F1 200 + 10 ayrı) — bu S-SUR-1'in A'sı. Karar B'nin sorusu "B … programın bugünkü davranışı" diyordu; bu yolla öyle değil. Örneğin (fatura 3.577,42 / POS 189,00 / iade 10,00) hangi yolla üretildiği okunmadı — DOĞRULANMADI. KODLANMADI (S-SUR-1 bu paketin kararı değil; S-KD3-1 = a kilitli dönem için zaten sağlanıyor). Ana oturum: B'nin ölçüldüğü yolu kâhin raporundan okusun; bu yolda da B isteniyorsa ayrı tur (tek borç sırası zincirinde) — iki seçenek: A' programın bugünkü davranışı (iade ayrı kalem; kilitli = kilitsiz aynı kural), B kararın metni (kilitsizde tahsilat azalır, fatura kendi vadesiyle açılır; kilitlide S-KD3-1 = a). Öneri: kararın metni (B) + kilitli istisna (S-KD3-1 = a) — ama bu "programın bugünkü davranışı" önkabulü yanlışsa kullanıcıya yeniden gösterilmeli.

## 10. BAŞ MİMAR KARARI GEREKİYOR (değerlendir)
- (a) **Dosya sınırı:** `server/lib/devir/plan-reader.mjs`'e TEK olgu alanı (`kuralFarki.etkinFisler`, yalnız alt defter farkı varken dolu) eklendi — iletinin metni için gerekli, planın hesabına / sayısına girmez, devir saf hesap kodu (plan.mjs) DEĞİŞMEDİ. Sınırın "yalnız ileti metni" maddesinin içinde sayılmazsa geri alınmalı (ileti bu bilgiyi başka yoldan alamıyor).
- (b) **Düğme adları:** devir iletisi "Kilidi Aç'ı seçin" / "(Yeniden Kilitle)" diyor; ekrandaki düğmeler "Kilidi Kaldır" ve "Kilitle". Benim ret iletim ekrandaki adı kullanıyor ("Kilidi Kaldır'ı seçin"). Görev metni devir iletisinin yalnız yeni adımını istediği için eski adımlar AYNEN bırakıldı → ileti turunda (D4a / D5) eşitlenmeli.
- (c) **S-KD-2 iletisi (`kural-farki-kilit`)** 1. adımı "kilidi bir gün geriye alın" — etkin bir düzeltme fişi de varsa (önceki yılın fişi) S-KD2-3 = A (KD3-4) bunu reddeder; bu paket o iletiye dokunmadı (dosya sınırı). Aynı "önce Ters Kaydet" adımı orada da gerekip gerekmediği (fiş eski yılda ve doğruysa ters kaydı yanlış olabilir) karar ister.
- (d) **Kesilen bağın izi:** "program bunu kayıtta yazar" bugün yalnız paranın gittiği kalemin kapatanlarında "Bağsız (kilitli dönemde kapanmıştı)" yoluyla görünür; bağlanan (kilitli) faturanın kartında "bu faturaya bağlı X TL kilitli dönem nedeniyle başka borca gitti" yazmıyor. Yeterli mi? (Görünüm; para aynı.)
- (e) **Satış yönünde netleşme (v2.5.0'dan beri, ölçülmedi):** NET görünümde satış faturası kilitli dönemde bir ALIŞLA netleşmişse (karar (5)) bugünkü kod bunu da "bağsız kapanış" sayıyor (hedefte düz kayıt); ödenecek yönünde bu paket netleşmeyi saymıyor (M12). Satış yönünde de sayılmaması tutarlı olurdu, ama v2.5.0 davranışı ve ölçülmedi → DOĞRULANMADI, ayrı ölçüm önerilir.
- (f) Eski sürüm verisinde zaten "fiş etkin + kilit açılmış / geriye alınmış" durum olabilir; program onu S185 = A / Ç6 KALAN ipuçlarıyla göstermeye devam ediyor (değişen testler bunu eski kilit yoluyla sınıyor). Göçle bir şey yapılmadı.

## 11. SONRAKİ SÜRÜME (20.11 kuralı)
- `test/fixtures/eski-kilit-yolu.mjs` sunucunun iç işlevlerini (period.setLock, snapshots.lockChanged, integrity.adoptLock) doğrudan çağırıyor — eski sürüm verisini kurmak için; v2.5.0'ın gerçek koduyla üretilmiş "fiş + kilit açılmış" fikstürü daha sağlam olur.
- Mahsup Et sınıfında (d) program mahsubu ekranda açık tutarla sınırladığı için kilit sınırı farkı üretilemiyor; ham kuyruk girdisiyle (açık tutardan büyük mahsup — eski sürüm verisi) sınama yok.
- Eşdeğerlik için ayrı tohumlu rastgele karşılaştırma yazılmadı (kilitsiz yol yapısal olarak çalışmıyor; v2.5.0 kilitsiz 10 sınıf + tyk değişmez testleri + M4).

## 12. DOĞRULANMADI
- S-SUR-1 = B'nin "programın bugünkü davranışı" önkabulünün hangi yolla ölçüldüğü (§9).
- Yaygın programların S-T4-1 / S-KD2-3 davranışı (belgesi okunmadı).
- Satış yönünde netleşmenin kilit sınırındaki etkisi (§10 (e)).
- İki kişi aynı anda (biri Ters Kaydet, öbürü Kilidi Kaldır): sunucu kararı kilit işleminin İÇİNDE yeniden veriyor (kod okundu); zorla üretilmedi.
- Ters kaydın ters kaydı (fiş yeniden etkin): program buna izin veriyor mu ölçülmedi; etkin tanımı Kural Farkı Düzeltme ekranıyla aynı işlev.

## 13. DENENMEYEN
- Tam `npm test` (ana oturum; ders 41 — tek borç sırası yapısal değişiklik → bir tam koşu gerekir).
- Windows (dosya silen / taşıyan yeni test yok; CI'de okunacak).
- Hız ölçümü (§6 G).
- İki şirket ve yedek geri yükleme için ayrı S-T4-1 / S-KD2-3 testi (kuyruk saf işlev, girdi şirketin veri tabanından; komşu koşusunda sirket / yedek testleri yok — dar kontrol isterse).
- Silinenler'den geri yükleme ve bağın silinmesi / değiştirilmesi için yeni sınıf (bugünkü O-1 düzeni — tyk-tur2a komşusu yeşil).
- Ekran senaryoları yalnız UTC.

## 14. CI listesine eklenecek
- `test/e2e/senaryo-kilit-kural-farki-251.mjs` (ci.yml e2e listesi + kapı listesi + yayın listesi). Yeni `.test.mjs` dosyaları npm test'e kendiliğinden girer. CI dışı: `test/kilit-v250-sinif.mjs --eski <v2.5.0>`, `test/kilit-mutasyon-251.mjs --kopya <kopya>`.

## 15. Kılavuz metni önerisi (kılavuza DOKUNULMADI)
- Dönem Kilidi: "Kural Farkı Düzeltme Fişi yazdıysanız kilidi kaldıramaz ya da daha erken bir güne alamazsınız. Önce Yönetim › Sistem › Kural Farkı Düzeltme'de fişi Ters Kaydet ile geri alın, sonra kilidi kaldırın."
- Kilitli dönem ve sonradan bağlanan tahsilat: "Kilitli dönemde kapanmış bir faturaya sonradan bağlı tahsilat girerseniz, faturanın kilit tarihindeki durumu değişmez; tahsilatın artan kısmı vadesi en önce gelen açık borca gider ve kapatanlarda 'Bağsız (kilitli dönemde kapanmıştı)' diye görünür."

## 16. Commit listesi (dal `worktree-agent-a532fd824fd23d232`, taban d183d780 `t251-kilit-taban`)
- cbde88ef Kanıt: kilit paketi koşuları — yeni testler 21/21 iki TZ, eski kod 10 kırmızı iki TZ, komşular 1483/1483 iki TZ (ilk koşudaki B4 gerilemesi dahil), mutasyon 12/12 iki TZ, v2.5.0 sınıf 59/59 iki TZ, gerçek veri 3 tohum × 2 TZ 22/22 (S-T4-1 sayacı 0), kâhin cari 25957 / defter 187 (taban ile aynı), ekran 5 senaryo, iş 1 ölçümleri
- 437bec07 Kilit paketi: ödenecek yönünde yalnız ÖDEME kapanışı bağsız kapanış sayılır — NET görünüm netleşmesi (karar (5)) sayılmaz (devir-d3-mahsup-borc B4 gerilemesi; S-T2-1 = B); mutant M12
- 3c18b0da Kilit paketi: S-KD2-3 ekran senaryosu (Kilidi Kaldır pasif + görünür neden; geriye alma reddi bildirimi; Ters Kaydet sonrası açılır; kilit kalkar)
- bbcd1e72 Kilit paketi: v2.5.0'ın gerçek koduyla sınıf sınıf karşılaştırma (tam / kısmi / boş × kilitli / kilitsiz + POS iadesi) ve beklenen farklar dosyası (yalnız S-T4-1)
- be97416c Kilit paketi: S-KD3-1 = a sabitleme testi (kilitten sonra kısmi POS iadesi ayrı kalem; program zaten veriyor) + boş sınıf z + POS kurgusu fikstürde
- e71a097e Kilit paketi: mutasyon betiği (11 mutant — kilit anı ölçümü, sınır, iade bağı, kilitsiz eşdeğerlik, ödenecek yönü, iki bağ, Kilidi Aç reddi, geriye alma, ileti adımları, ekran yanıtı)
- 3f5c96e0 Kilit paketi: S-T4-1 sınıfı c2 — aynı faturaya iki bağ, toplamları kilit anındaki açığı aşar
- 0ef54d5b Kilit paketi: BM-T5-3 kalıcı testi — alt defter farkı + etkin düzeltme fişi: iletinin 1. adımı Ters Kaydet; atlanırsa Kilidi Aç 409; adımlar uygulanınca fark kalkar
- 61eefec2 Kilit paketi: S-KD2-3 = A — beklentisi değişen dört komşu test (etkin fiş varken açma 409; fişin fazla kaldığı eski sürüm verisi eski kilit yoluyla kurulur)
- e99c3f8c Kilit paketi: S-KD2-3 = A kalıcı testi (v2.4.9 fikstürü: Kilidi Kaldır / geriye alma 409 + dört alan, kilit değişmez, aynı gün 200, Ters Kaydet sonrası açılır, ikinci fiş yok, defter değişmezi)
- 9fad151b Kilit paketi: S-T4-1 = A kalıcı testi — sınıf sınıf (iade + bağsız, iadesiz, kısmi büyük / küçük, mahsup, ödenecek iki biçim, aynı gün iki bağ) + kilitsiz bağ önceliği
- 544e7aa7 Kilit paketi: S-KD2-3 = A — etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi açılamaz (kaldırma / geriye alma 409, dört alanlı Türkçe ileti; Kilidi Kaldır pasif + görünür neden); BM-T5-3 — devirin alt defter iletisine 'önce Ters Kaydet' adımı
- 866b8f12 Kilit paketi: S-T4-1 = A — tek borç sırasının kilit sınırı kilit anındaki GERÇEK durumdan (iade ve öbür kilit duyarlı olmayan kapatıcılar sınırda; ödenecek yönünde ters kapanış da bağsız kapanış sayılır); sınıf fikstürü
- 75ae6ebf Kilit paketi: NASIL BOZULUR (koddan önce) — S-T4-1 / S-KD2-3 / BM-T5-3 / S-KD3-1

## 17. Kanıt (ham çıktılar)
`docs/kanit/2026-11-27/kilit-*` ve `docs/kanit/2026-11-28/kilit-*` (kanıt commit'i ayrı). Son kod koşuları `kilit-son-*`, gerçek veri `kilit-gercek-veri-*`, eski kod kırmızısı `kilit-eski-kirmizi-*.log`; ilk koşular (B4 gerilemesini gösteren `kilit-komsu-utc/ist`, ilk mutasyon 11/11, ilk v2.5.0 karşılaştırması) da tarih klasöründe.

## 18. Ana oturumun yeniden koşacağı komutlar
```
# yeni testler (iki TZ): node --test test/kilit-s-t4-1-251.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-bm-t5-3-251.test.mjs test/kilit-s-kd3-1-251.test.mjs   # 21/21
# eski kod kırmızısı: git worktree add --detach <yer>/eski t251-kilit-taban; yalnız 4 yeni test + test/fixtures/kilit-siniflar.mjs → 10 kırmızı / 11 yeşil (§5)
# ekran: PLAYWRIGHT_BROWSERS_PATH=… node test/e2e/senaryo-kilit-kural-farki-251.mjs   # 12/12; DEPO=<eski> → 4 kırmızı
# mutasyon: git archive HEAD server test package.json | tar -x -C <kopya>; ln -s <node_modules> <kopya>/node_modules; node test/kilit-mutasyon-251.mjs --kopya <kopya>   # 12/12
# v2.5.0 sınıf: git worktree add --detach <yer>/v250 v2.5.0; node test/kilit-v250-sinif.mjs --eski <yer>/v250   # 59/59
# gerçek veri: node test/devir-d3-gercek-veri.mjs --eski <yer>/v250 --tohum 11|7|23   # 22/22, "BEKLENEN FARK (S-T4-1)": 0 cari
# komşular: test listesi not defterinde /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit-k1/komsu-son.txt (115 dosya)   # 1483/1483
# kâhinler: npm run test:kahin-cari ; npm run test:kahin-defter
```

## 19. Ortam (bitişte)
Yük 4,71 / 4 çekirdek, bellek boş 0 GB (kullanılabilir 7 GB), disk boş 7,3 GB. Oturum boyunca yük 4–8 (başka ajanlar + benim koşularım); ağır koşular `flock -s` ile, ölçüm yapılmadı (§6 G).
Not defteri: /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit-k1 (betikler, ham günlükler). Kopyalar: /dev/shm/kilit-k1/eski (taban worktree), /dev/shm/kilit-k1/v250 (v2.5.0 worktree), /dev/shm/kilit-k1/mut (mutasyon kopyası) — ana oturumun yeniden koşusu için BIRAKILDI (iş bitince `git worktree remove` + tam yolla silinir; node_modules bağları önce).
