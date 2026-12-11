# KİLİT TUR 4b-2 — rapor taslağı (adım adım yazılır)

SÜREN KOŞU (00:10 UTC): YOK — bütün koşular bitti (yapım, kâhin, sürücü, eski mutantlar, hız); rapor tamam.

ÖNCE OKU: bu dal BU HÂLİYLE birleşirse üç kalıcı devir testi KIRMIZI (devir-d3-bag 2, devir-d3-tarih 3, devir-d3-mahsup 1 — iki TZ; tabanda 19 / 19 yeşil): S-KS35-6 = A'nın devirli hâli devir planı
okuyucusunda (dosya sınırı dışında) — BAŞ MİMAR KARARI GEREKİYOR 1 + KULLANICIYA SORULMALI 4 (§10, §11). S-KS35-2'nin yazma yolu da sınır dışında (BM 2). Bunlar dışında kabul A–D, F–H karşılandı.

## 0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

### 0.1 2.5.1'in GERÇEK koduyla (etiket v2.5.1 = 2525b2f98) yazılmış veri 2.5.2'de açılınca (kanıt docs/kanit/2026-12-04/kilit4b2-sonda251-*.txt; UTC = İstanbul birebir)
| Örnek | Ekran / alan | 2.5.1 | 2.5.2 |
|---|---|---|---|
| S-K3-1 (MHF1 / Borç Yaz / MHF3 / MHA, mahsup 07.01, geriye tarihli bağsız 20.11, kilit 31.12) — mahsup satış faturasından | MHF3 Açık (fatura kartı / Faturalar / Açık Faturalar) | 10.000,00 Gecikmiş | 0 Ödendi |
| aynı | MHA Açık | 10.000,00 Gecikmiş | 0 Ödendi |
| aynı — mahsup ALIŞ faturasının sayfasından | MHF3 Açık | 10.000,00 | 0 |
| aynı | Cari Gecikmiş Borç | 10.000,00 | 0 |
| aynı | Takvim (Vade Takip) | MHF3 10.000,00 | yok |
| S-KS35-6 (S1 400 / A1 alış 150 / kilit / S2 300 / mahsup 17.01; 01.02'de) — iki giriş sayfası | Takvim S1 | 400,00 | 250,00 |
| aynı | Fatura durumu S1 / S2 / A1 | 400 / 150 / 0 | 400 / 150 / 0 (değişmez — karar (5): fatura durumunda alış satışı netlemez) |
| aynı | Cari bakiye / Gecikmiş Borç | 550 / 550 | 550 / 550 (KULLANICIYA SORULMALI 1 — karar örneği 400) |
| S-KLDK-2 (SKF 900 / Mevcut Borç kartı 600 / bağsız 300 / kilit / SKF2 300 / iade 300) | hepsi | SKF2 300 açık, kart 300 | DEĞİŞMEZ — 2.5.1 iadeyi yazarken kartı kayıtta 300'e indirmiş (kayıt verisi); kural yalnız 2.5.2'de yazılan iadede (KULLANICIYA SORULMALI 3) |
| S-KS35-2 (taksitli fatura 900 / tahsilat 300 / kilit / iade 300) | taksit kartı | 600 (01.03 ödendi, 01.04 300 açık) | DEĞİŞMEZ — yazma yolu (kartı küçülten) dosya sınırı dışında (BAŞ MİMAR KARARI GEREKİYOR 2) |

### 0.2 Yeni veride (2.5.2'de yazılan) — taban (t252-k4b2-taban) ↔ yeni, kanıt docs/kanit/2026-12-04/kilit4b2-sonda-taban.txt + yeni sonda
- S-KLDK-2: SKF2 300 açık → 0; cari Gecikmiş 300 → 0; Mevcut Borç kartı ödenen 300 / kalan 300 → ödenen 0 / kalan 600; bakiye 600 (aynı).
- S-K3-1: MHF3 10.000 → 0, MHA 10.000 → 0 (iki giriş sayfasında aynı); Borç Yaz 10.000; bakiye 10.000.
- S-KS35-6: net görünüm (takvim / zil / Vade Takip) S1 400 → 250, S2 150, mahsuptan kesilen 150 Verilen Avans (17.01); Gecikmiş Borç 550 (01.02); bakiye 550.
- S-SONDA-K1 (2.5.1'de kilidi kaldırılmış Fiş 2026-000001, 22.300,00 TL): kilit 31.12.2025'te Kural Farkı Düzeltme 22.300,00 TL'lik İKİNCİ fiş öneriyordu → artık satır yok, "Kural Farkı Düzeltme Fişi (Fiş 2026-000001) artık fazla; yeni düzeltme fişi önerilmez. Fişi aşağıdaki Yazılmış Düzeltme Fişleri'nden Ters Kaydet ile ters kaydedin." Kilitsizken de fazla fiş adıyla söylenir (önceden yalnız "Dönem kilidi yok"). Kısmi fazlada (kilit 31.10.2025: fark 1.100,00) öneri sürer.
- Mutabakat Testi: fiş kilitli dönemdeyken "ön izlemedeki fişi kaydedin" → "fişin yanındaki adımları izleyip ters kaydedin".
- Mahsup Et reddi: yanıta `code` (offset-exceeds-open, offset-exceeds-counter, …); ileti metni aynı.

## 1. DEĞİŞEN DOSYALAR (taban t252-k4b2-taban = 2ba45eee1 → dal ucu)
| Dosya | Ne değişti |
|---|---|
| server/lib/obligation-queue.mjs | S-KLDK-2: iade (sıra 4, `ret:`) kilit sınırına kartın tuttuğu kısım düşülür (sıra 3 ile aynı `linkHolds` ölçüsü). S-K3-1 / S-KS35-6: Mahsup Et'te kilit İKİ taraf için ölçülür (`lockedA` / `lockedB`); yalnız biri kilitli dönemdeyse kilitsiz taraf tamamını, kilitli taraf kilit anındaki açığını alır; kesilen kısım `offset-cut:<id>` bağsız para kalemi (mahsup günü). `lockClosedBy`: kilit anındaki kapanış NET görünümde netleşmeyi de sayar. `unnet` kesilen kalemin kilitli dönemdeki netleşmesini geri almaz. İki taraf kilitli → bugünkü davranış. |
| server/lib/ledger-snapshots.mjs | `ruleDiffOverState` — Kural Farkı fazlası tek yerden (Mutabakat Testi + ön izleme). |
| server/routes/ledger.mjs (yalnız Kural Farkı Düzeltme ön izlemesi bloğu) | tam fazlada kod `rule-diff-over`, satır yok, neden fazla fişi adıyla + Ters Kaydet yönlendirmesi; kısmi fazlada bugünkü öneri. |
| server/routes/invoices.mjs (yalnız Mahsup Et ret yanıtları) | her ret yanıtına `code` (ileti metni AYNEN). |
| test/bagimsiz/cari/kos.mjs (yalnız ret nedeni okuma) | ret nedenini `code`'dan okur (`NEDEN_KODU`). |
| test/bagimsiz/muhasebe-surucu/siniflama.json | s159'un iki elle U kuralı → K 'KÂHİN BAKIMI (S-KSEML-1 = A)'; s158'in iki U kuralı (S-KLDK-2) kaldırıldı. |
| test/bagimsiz/cari/YAPIM-ASAMASI.json | `--yapim-asamasi-yaz` çıktısı (+ elle etiketler §8'de tek tek). |
| test/kilit4b2-iade-mahsup-252.test.mjs (YENİ) | iade + Mahsup Et iki yön × iki giriş sayfası, kısmi ikinci veri, kilit günü sınırı, silme, kilitsiz eşdeğer — 18 test. |
| test/kilit4b1-tablo-252.test.mjs | S-SONDA-K1 hücreleri (dört kilit yeri + kısmi), ipucu metni yapısal adımlarla 1:1 (`ipucuBirebir`), aynı günü düzelten iki fiş. |
| test/fixtures/kilit4b1-veri251.mjs | `ayniGun` seçeneği (2.5.1'in gerçek koduyla iki fiş aynı güne). |
| test/kural-farki-yil-250.test.mjs | tam fazla beklentisi `rule-diff-over` (BİLEREK — S-SONDA-K1 = A). |
| test/devir-d3-sifir-pay.test.mjs | devirsiz Z1 kapatanları `[["offset",30000],["linked",10000]]` (BİLEREK — S-K3-1 / S-KS35-6 = A; tek taraflı kilitli mahsup kilitli tarafın kilit anındaki açığını alır). |
| test/e2e/senaryo-kilit4b2-252.mjs (YENİ) | S-SONDA-K1 ekranı, 2.5.1 verisi, dört kilit yeri, Ters Kaydet ekrandan. CI listesine eklenecek. |
| test/kilit-mutasyon-251.mjs | 'tests 0' / iptal / özet yok → BELİRSİZ; `--kur` → `git worktree add --detach` (.git'li), sonda `git worktree remove --force`; mutantlar V1–V12, T10, T11; P3 metni sıra 4'le. |
| client/assets/hof-kural-farki.js | DEĞİŞMEDİ — neden yazısı sunucunun alanı (`[data-rule-diff-reason]`, mevcut öğe; yeni denetim yok). |

## 2. TARAMA TABLOSU (komşular — ders 10; `git grep` taraması, betik scratchpad/kilit4b2/komsu.py + komsu2.py)
| Tarama | Desen | Dosya | Parça |
|---|---|---|---|
| 1 | `offsets`, `Mahsup Et`, `sale_return`, `period-lock`, `obligation-queue`, `buildObligations` + `test/kilit*`, `test/tyk*`, `test/devir-d3-*`, `test/devir-d4a3-*` | 210 | p1–p4 (UTC: 597 / 527 / 564 / 739 test) |
| 2 | `rule-diff`, `ruleDiff`, `Kural Farkı`, `kural-farki`, `hof-kural-farki`, `correctionView`, `lockGuide`, `ledger-snapshots`, `offset-exceeds`, `ledger:rule-diff` (1'de olmayanlar) | 17 | p6 |
| ders 58 | lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci | 5 | p6 |
| yeni | test/kilit4b2-iade-mahsup-252.test.mjs | 1 | p5 |
| e2e | Kural Farkı ekranı (kilit-kural-farki-251, kilit4a-252, kilit4b1-252, acilis-duzeni-250, acilis-olabilir-250, c7b-kabul-250), Mahsup Et (217, yuruyus-s229-250), kilitli dönemde iade (kart-iade-gecmis-250, iade-246) + yeni kilit4b2-252 | 11 | e2e-komsu |

## 3. YENİ / DEĞİŞEN TESTLER — TABAN KIRMIZISI (nedeni okundu, ders 38) + YENİDE YEŞİL (iki TZ)
Taban = t252-k4b2-taban (2ba45eee1), ayrı kopya /dev/shm/kilit4b2-eski/eski (git worktree); yeni testler + fikstür kopyaya kopyalandı, kod tabanın.
| Test | Taban UTC | Taban İstanbul | Kırmızının NEDENİ (taban) | Yeni UTC | Yeni İstanbul |
|---|---|---|---|---|---|
| test/kilit4b2-iade-mahsup-252.test.mjs (YENİ) | 9 / 18 kırmızı | 9 / 18 kırmızı | S-KLDK-2: `cardPaid 30000, skf2 30000, overdue 30000` (beklenen 0 / 0 / 0, kart kalan 60000); S-K3-1: `mhf3 1000000, mha 1000000` (beklenen 0); S-KS35-6: takvim `invoice 2026-12-20 40000` (beklenen 25000); alış sayfasından KISMİ: kilitsiz taraf da kilitli tarafın açığıyla sınırlı. DEĞİŞMEZ hücreleri (kilitsiz eşdeğer, kilitten önce iade, silme) tabanda da YEŞİL; satış sayfasından KISMİ tabanda rastlantıyla yeşil (mahsup bağsız ödemeden önce işleniyor) — alış sayfasından KISMİ ayırt ediyor | 18 / 18 | 18 / 18 |
| test/kilit4b1-tablo-252.test.mjs (genişledi) | 2 / 101 kırmızı | 2 / 101 kırmızı | kilitsiz: ekran fazla fişi adıyla söylemiyor + 3 satırlık öneri; 31.12.2025: `view.disabled` false (22.300,00 TL'lik İKİNCİ fiş öneriyor). Aynı gün iki fiş + `ipucuBirebir` hücreleri tabanda YEŞİL (4b-1 metni zaten doğru — dişi mutantla: T10, T11 yakalandı) | 101 / 101 (p4b içinde) | 101 / 101 (p4 içinde) |
| test/kural-farki-yil-250.test.mjs (BİLEREK) | 1 / 10 kırmızı | — | [y7] fiş kilitli dönemdeyken Mutabakat 'ters kaydı yazılamaz — ön izlemedeki fişi kaydedin; fazla ilk açık güne alınır' (yeni: 'yeni düzeltme fişi önerilmez … fişin yanındaki adımları izleyip ters kaydedin') | geçti (p4b) | geçti (p4) |
| test/devir-d3-sifir-pay.test.mjs (BİLEREK) | 1 / 3 kırmızı | — | devirsiz Z1 kapatanları `[["offset",40000]]` (yeni `[["offset",30000],["linked",10000]]` — tek taraflı kilitli mahsup kilitli tarafın kilit anındaki açığını alır) | 3 / 3 | 3 / 3 (p3) |
| test/e2e/senaryo-kilit4b2-252.mjs (YENİ) | 3 kırmızı (UTC) | — | kilitsiz: sunucu `rule-diff-no-lock, satır 3, toplam 2230000`, ekran yalnız 'Dönem kilidi yok …' (fazla fiş adı yok); 31.12.2025: neden yazısı YOK, ikinci fiş önerisi (aşağıda son koşu) | 63 / 63 (UTC) | — (e2e tek TZ) |
Ham çıktı: docs/kanit/2026-12-04/kilit4b2-taban-*.txt, kilit4b2-komsu-{utc,ist}-*.txt, kilit4b2-e2e-*.txt.

## 5. EKRAN (G) — yeni senaryo + e2e komşuları
- senaryo-kilit4b2-252 (UTC, gerçek tıklama + insan hızı; 2.5.1 verisi; kilit ekrandan): 63 / 63. Ekran görüntüleri (okundu): scratchpad/kilit4b2/e2e-yeni/01…08 → kanıt klasörüne kopyalandı
  (docs/kanit/2026-12-04/kilit4b2-ekran/). OKUNAN: 01 kilitsiz — turuncu neden 'Dönem kilidi yok; … Kural Farkı Düzeltme Fişi (Fiş 2026-000001) artık fazla; yeni düzeltme fişi önerilmez. Fişi aşağıdaki
  Yazılmış Düzeltme Fişleri'nden Ters Kaydet ile ters kaydedin.', 'Fişe yazılacak satır yok.', Fişi Kaydet soluk (pasif), fişin yanında Ters Kaydet; 07 kilit 31.12.2025 — aynı yol, üstte kilit
  bilgisi; 08 ters kayıttan sonra 'Düzeltilecek kural farkı yok.', Yazılmış Düzeltme Fişleri listesi boş. 03 / 05 (30.09 / 30.12) 'kendi yılında ters kaydedin' (değişmedi).
  Ders 57: yeni denetim YOK; neden yazısı mevcut öğe (`[data-rule-diff-reason]`) — hesaplanmış stil DM Sans 14px 400, çerçeve yok (dört yerde aynı). Not: neden metni pencerede iki kez
  görünür (üstte turuncu, altta gri — 4b-1'den beri aynı düzen; bu turda dokunulmadı).
- e2e komşuları (UTC; GEÇTİ): kilit-kural-farki-251 12 / 12, kilit4a-252 35 / 35, kilit4b1-252 51 / 51, acilis-duzeni-250 27 / 27, acilis-olabilir-250 45 / 45, c7b-kabul-250 39 / 39,
  217 65 / 65, kart-iade-gecmis-250 8 / 8, iade-246 26 / 26; yuruyus-s229-250 (ROOT / OUT ile; yeni ↔ taban çıktı satırları) aşağıda.

## 6. MUTASYON (İş 8; kopya `--kur` = `git worktree add --detach`; ham çıktı docs/kanit/2026-12-04/kilit4b2-mutasyon-{a,b,c}.txt)
| Mutant | Değişiklik | Sonuç |
|---|---|---|
| P3 | bağın kilit sınırı kartın tuttuğunu düşmesin (sıra 3 + 4) | YAKALANDI (3 / 5) |
| V1 | iade kilitten önce sayılsın (sıra 4'te kilit sınırı yok) | YAKALANDI (2 / 18) |
| V2 | iadenin kilit sınırı kartın tuttuğunu düşmesin (taban) | YAKALANDI (2 / 18) |
| V3 | kesilen kısım kilitsiz tarafta da kesilsin | YAKALANDI (8 / 18) |
| V4 | kesilen kısım bağsız kalem olmasın (kaybolur) | YAKALANDI (8 / 18) |
| V5 | alış yönü atlansın | YAKALANDI (5 / 18) |
| V6 | kural yalnız mahsubun girildiği faturada (taban) | YAKALANDI (3 / 18) |
| V7 | kilit günü (girilen taraf) kilitsiz (≤ → <) | YAKALANDI (1 / 18) |
| V8 | kilit günü (karşı taraf) kilitsiz (≤ → <) | YAKALANDI (1 / 18) |
| V9 | kilit anındaki kapanış netleşmeyi saymasın | YAKALANDI (4 / 18) |
| V10 | kesilen kalem kilitli dönemdeki netleşmeyi geri alsın | YAKALANDI (4 / 18) |
| T10 | aynı günü düzelten öteki fiş 'daha geç' (> → ≥) — 4b-1'in yaşayanı | YAKALANDI (4 / 101) |
| T11 | ipucu yalnız ilk adım — 4b-1'in yaşayanı | YAKALANDI (5 / 101) |
| V11 | kısmi fazla tam sayılsın | YAKALANDI (14 / 101) |
| V12 | tam fazla kısmi sayılsın (ikinci fiş önerilir — taban) | YAKALANDI (3 / 111) |
YAŞAYAN 0, BELİRSİZ 0 (15 / 15). UYGULANAMAYAN (kod bu turda yok): "taksitli kartı küçült" (S-KS35-2 — yazma yolu dosya sınırı dışında, BM 2), "devirli dalda K'yi kilit sayma" (devir planı okuyucusu dosya sınırı dışında, BM 1).
Kuru denetim: aracın 56 mutantının hepsi bugünkü kaynakta TAM bir kez bulunuyor (GEÇERSİZ 0); eski 41 mutantın yeniden koşusu §DENENMEYEN'de.

## 4. KABUL A–H
| | Ölçüt | Sonuç | Kanıt |
|---|---|---|---|
| A | taban beklenen nedenle kırmızı, yeni yeşil, iki TZ | KARŞILANDI — §3 tablosu (yeni test 9 / 18 → 18 / 18; tablo 2 / 101 → 101 / 101; kural-farki-yil 1 / 10 → geçti; devir-d3-sifir-pay 1 / 3 → 3 / 3; e2e 5 kırmızı → 63 / 63 (e2e yalnız UTC)) | kilit4b2-taban-*.txt, kilit4b2-komsu-*.txt, kilit4b2-e2e-senaryo-kilit4b2-252-{yeni,taban}.txt |
| B | 2.5.1'in gerçek koduyla yazılmış veri eski ↔ yeni | KARŞILANDI — §0.1 (v2.5.1 = 2525b2f98 ile yazılan veri; UTC = İstanbul birebir); S-KLDK-2 / S-KS35-2 2.5.1 verisinde DEĞİŞMEZ (kayıt verisi — SORU 3) | kilit4b2-sonda251-*.txt |
| C | mutant tablosu | KARŞILANDI — yeni 15 / 15 (§6), eski 41 / 41 (§6b) YAKALANDI; yaşayan 0 | kilit4b2-mutasyon-{a,b,c,d,e,f,g}.txt |
| D | kâhin ↔ program iki TZ; 'KİLİT TUR 4b-2' / 'Kilit paketi' sınıfı 0; S-K3-1'in U kuralı yok; d75 AYNI; s159 K | KARŞILANDI — cari kâhini iki TZ 29806 / 29806, 0 fark, 0 yakalanmayan mutasyon (ÖZET satırı iki TZ'de aynı); defter kâhini 187 / 187 iki TZ; yapım listesinde 'KİLİT TUR 4b-2' ve 'Kilit paketi' paketli kayıt 0, 'eşleme' 0, AYRIŞTIRILMADI 0 (§8); d75'in 12 kaydı KAPANDI (program = kâhin); s159 = K, s158 farksız, S-K3-1'in U kuralı yok (§9). İki TZ koşusu elle etiketten ÖNCEKİ listeyle yapıldı (d71'in 6 kaydı o an 'KİLİT TUR 4b-2: S-KLDK-2'); ELLE ETİKETLİ son listeyle yeniden koşu (UTC, kod ef22d9805): 29806 / 29806, 0 fark, 0 yakalanmayan mutasyon, paketler 'Cari kâhini 36 2, Gider Ödemesi (GÖ) 245, K1–K5 birleşik tur 11, Ç5-C 353' — 'KİLİT TUR 4b-2' 0 (kilit4b2-kahin-cari-son-utc.txt) | kilit4b2-kahin-{cari,defter}-{utc,ist}.txt, kilit4b2-yapim-fark.txt, kilit4b2-surucu-*.txt |
| E | devirli = devirsiz | KARŞILANMADI — BAŞ MİMAR KARARI GEREKİYOR 1 (devir planı okuyucusu dosya sınırı dışında) + KULLANICIYA SORULMALI 4 (S-T2-1 = B örneği ↔ S-KS35-6 = A). Bu turun kodunda üç devir eşdeğerlik testi KIRMIZI (6 test, iki TZ), tabanda YEŞİL (19 / 19, iki TZ) | kilit4b2-komsu-{utc,ist}-p1 / -p2 / -p4(b).txt, kilit4b2-taban-devir3-{utc,ist}.txt, kilit4b2-bm1-oneri-yamasi.txt |
| F | 4a / 4b-1 / tablo testleri iki TZ yeşil | KARŞILANDI — komşu taraması p1–p6 içinde (kilit4a, kilit4b1, kilit4b1-tablo 101 / 101) | kilit4b2-komsu-*.txt |
| G | ekran görüntüleri okundu | KARŞILANDI — §5 | kilit4b2-ekran/*.png |
| H | hız tablosu | KARŞILANDI (bir kuşkuyla) — §7: kilitli yollar −10…0 %; kilitsiz farklar gürültü (404 denetim ucu da +32 %); dondurma duvar saati +19 % ama süreç CPU −2 % — DOĞRULANMADI'da | kilit4b2-hiz-*.txt |

## 6b. ESKİ MUTANTLAR (2.5.1 kilit paketi + tur 2 / 3 / 4a / 4b-1) bu turun kodunda
Dört parça, her biri kendi `--kur` kopyası (TZ=UTC; süre 27 / 45 / 27 / 344 sn); ham çıktı docs/kanit/2026-12-04/kilit4b2-mutasyon-{d,e,f,g}.txt.
| Parça | Mutantlar | Sonuç |
|---|---|---|
| d | M1–M12 (kilit anı ölçümü, fazla bağ, iade bağı, kilitsiz eşdeğerlik, ödenecek yönü, NET netleşme, ikinci bağ, Kilidi Aç / geriye alma reddi, ileti adımları, etkin fiş) | 12 / 12 YAKALANDI |
| e | N1–N8, P1, P2, P4 (S-T4-1-K, S-SUR-1, düğme adı, S-KD3-1, kilit ileri alma, kesilen bağın izi, ileti adımları, SK-65 iki kolu, önbellek anahtarı) | 11 / 11 YAKALANDI |
| f | R1–R9 (düzelttiği güne geri alma sınırları, ters kaydedilmiş fiş, iki fiş, kaldırma, ileti dönemi / adımı) | 9 / 9 YAKALANDI |
| g | T1–T9 (4a / 4b-1 tablo: kilit adımı, ileri adım, 'en erken' cümlesi, öteki fiş, fiş sırası, sınırlar) | 9 / 9 YAKALANDI |
ESKİ 41 / 41 YAKALANDI, YAŞAYAN 0, BELİRSİZ 0. Yeni 15 ile birlikte 56 / 56 (aracın bütün mutantları).

## 7. HIZ (ders 47, 53 (a)) — temiz-100k (1484 cari, 102.295 cari satırı, 34.026 fatura, 13.992 kart), her koşu TAZE kopya, `flock -x olcum.lock`, ABBA (taban, yeni, yeni, taban) × 2; yük her koşu başında ≤ 1,66 (GEÇERSİZ satır YOK); nproc 4
Değişen yollar: tek borç sırası kilitsiz / kilitli (Faturalar, Açık Faturalar, fatura kartı, cari kartı, Vade Takip, takvim / zil, Alacak Yaşlandırma), Mahsup Et adayları, Kural Farkı ön izleme,
Dönem Kilidi dondurması, iki yazım (Mahsup Et ve bağlı iade — ikisi de ölçüm verisinde REDDEDİLDİ: 409 / 400, iki sürümde aynı; yazımın KABUL yolu ölçülmedi — aşağıda). "cari ekstre" ucu iki
sürümde 404 (ölçüm betiğindeki yanlış yol) — değişmeyen bir uç olarak GÜRÜLTÜ DENETİMİ işe yaradı: ikinci ABBA'da 404 yanıtı bile +32 % "yavaşladı".
| Yol | Yanıt | Taban ortanca ms (n) | Yeni ortanca ms (n) | Fark | Olay döngüsü en çok (taban / yeni) |
|---|---|---|---|---|---|
| kilitsiz Faturalar listesi | 200 | 423.9 (12) | 452.3 (12) | +7 % | 528 / 556 |
| kilitsiz Açık Faturalar (pay=open) | 200 | 352.1 (12) | 380.1 (12) | +8 % | 0 / 428 |
| kilitsiz fatura kartı | 200 | 14.1 (12) | 16.0 (12) | +13 % | 0 / 15 |
| kilitsiz Mahsup Et adayları | 200 | 1.4 (12) | 2.0 (12) | +43 % | 0 / 0 |
| kilitsiz cari kartı | 200 | 79.3 (12) | 85.2 (12) | +7 % | 77 / 0 |
| kilitsiz cari ekstre (404 — gürültü denetimi) | 404 | 1.9 (12) | 2.5 (12) | +32 % | 0 / 0 |
| kilitsiz Vade Takip | 200 | 1159.4 (12) | 1260.1 (12) | +9 % | 1251 / 1488 |
| kilitsiz takvim / zil | 200 | 277.9 (12) | 320.5 (12) | +15 % | 1419 / 1789 |
| kilitsiz Alacak Yaşlandırma | 200 | 1450.8 (12) | 1476.7 (12) | +2 % | 1650 / 1980 |
| kilitsiz Kural Farkı ön izleme | 200 | 2.0 (12) | 2.4 (12) | +20 % | 0 / 0 |
| kilitli Faturalar listesi | 200 | 1221.5 (12) | 1161.5 (12) | −5 % | 11509 / 8791 |
| kilitli Açık Faturalar (pay=open) | 200 | 407.9 (12) | 382.1 (12) | −6 % | 451 / 438 |
| kilitli fatura kartı | 200 | 14.1 (12) | 12.7 (12) | −10 % | 13 / 12 |
| kilitli Mahsup Et adayları | 200 | 1.7 (12) | 1.4 (12) | −18 % | 0 / 0 |
| kilitli cari kartı | 200 | 82.9 (12) | 74.5 (12) | −10 % | 0 / 0 |
| kilitli Vade Takip | 200 | 1238.6 (12) | 1137.2 (12) | −8 % | 10 / 1346 |
| kilitli takvim / zil | 200 | 1584.5 (12) | 1498.4 (12) | −5 % | 1725 / 1465 |
| kilitli Alacak Yaşlandırma | 200 | 1537.5 (12) | 1534.2 (12) | 0 % | 1784 / 1858 |
| kilitli Kural Farkı ön izleme | 200 | 3529.0 (12) | 3520.9 (12) | 0 % | 4251 / 0 |
| kilitli YAZIM Mahsup Et (RET) | 409 | 3.0 (12) | 3.2 (12) | +7 % | 0 / 0 |
| kilitli fatura kartı (mahsuptan sonra ilk) | 200 | 11.8 (12) | 11.5 (12) | −3 % | 10 / 15 |
| kilitli YAZIM bağlı iade (RET) | 400 | 24.7 (12) | 24.3 (12) | −2 % | 0 / 0 |
| kilitli cari kartı (iadeden sonra ilk) | 200 | 81.7 (12) | 76.3 (12) | −7 % | 0 / 0 |
| Dönem Kilidi dondurması (PUT'tan sonra runPending, duvar saati) | 200 | 1642 (16) | 1957 (16) | +19 % | — |
| Dönem Kilidi PUT + dondurma — SÜREÇ CPU (bütün iş parçacıkları) | 200 | 9683 (6) | 9453 (6) | −2 % | — |
| kilitten hemen sonra Vade Takip (soğuk önbellek — bütün carilerin kilitli kuyruğu) | 200 | 9606 (6) | 9544 (6) | −1 % | — |
OKUMA: kilitsiz satırlardaki +7…+43 % ikinci ABBA'nın yeni koşularının yüksek yüklü başlamasından (1,58 / 1,66 ↔ 1,33 / 1,36) — 404 denetim ucu da aynı oranda "yavaşladı"; kilitsiz yolda
kod değişmedi (kilit yokken `lockedA` = `lockedB` = false → eski dal). Kilitli yollar −10…0 %. DONDURMA: duvar saati iki sürümde de İKİ KİPLİ (~1,2–1,8 sn ya da ~2,3–3,4 sn; tabanda da 2820 /
2946 ms görüldü); yeni sürüm üç ayrı ölçümde yüksek kipe daha sık düştü (ortanca +19 %, n = 16 + 16) — aynı pencerenin SÜREÇ CPU'su −2 % (n = 6 + 6) ve kilitten hemen sonra bütün carilerin
kilitli kuyruk hesabı −1 %: dondurma işi artmadı; fark iş parçacığı zamanlamasının gürültüsü olarak okunuyor. KESİN DEĞİL — ana oturumun hız kabul ölçümünde dondurma ayrıca bakılmalı
(DOĞRULANMADI'da). Yazım yolları (Mahsup Et, bağlı iade) ölçüm verisinde reddedildi (409 / 400) — kabul edilen yazımın hızı ÖLÇÜLMEDİ (yazım yolunda bu tur yalnız ret yanıtına `code`
ekledi). Ham çıktı: docs/kanit/2026-12-04/kilit4b2-hiz-{1,2}.txt, kilit4b2-hiz-dondurma-{1,2}.txt; betikler kilit4b2-hiz-betik-*.txt (scratchpad/kilit4b2/hiz.sh, olc-k4b2.mjs, hiz-dondurma.sh, olc-dondurma.mjs).

## 8. YAPIM AŞAMASI LİSTESİ (İş 7)
Üretim: `node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz` (TZ=UTC, kod cbf8fe2bf; 648 sn). Kâhin koşusunun son iki özet satırı ("YAPIM-ASAMASI.json YAZILDI …" / "ESKİ LİSTEYLE FARK …") günlükte YOK
(süreç `process.exit(0)` ile borudan çıkarken çıktının sonu kesildi — kanit aracı "BELİRSİZ (özet satırı tanınmadı) · çıkış 0" dedi); dosya yazıldı (git farkı), fark ayrı dökümle okundu
(kilit4b2-yapim-fark.txt). Eski liste 640 kayıt → yeni 611.
| Fark | Adet | Kayıtlar |
|---|---|---|
| yeni | 0 | — |
| kapanan | 29 | eşleme 6 (d71 mm, d74 n1m / n3m / n4m1 / n5m1 / n7m — Mahsup Et ret kodu: program 'kod:yok' → kod okunuyor); KİLİT TUR 4b-2: S-K3-1 12 (d75 MHA / MHF3 açık / gösterilen / liste × k1 / k2 — program = kâhin 0); KİLİT TUR 4b-2: S-KLDK-2 11 (d79 S gecikmiş, SKF2 / SKF açık, kart KS kalan / ödenen / taksit, takvim SKF2 — program = kâhin) |
| değeri değişen | 0 | — |
| paketi değişen (üretici) | 2 | d64 SA / SD gecikmiş: üretici kural metnindeki S92 / S93 yüzünden 'Ç5-B tur 2' verdi ve SE2'nin elle notunu sildi → ELLE GERİ KONDU (aşağıda) |
ELLE ETİKETLER (her biri):
1. d71-c5c-mahsup-kilit-komsular k1 / k3 × kart:KIK:taksit1 / taksit2 / taksit3:odenen (6 kayıt): 'KİLİT TUR 4b-2: S-KLDK-2' → 'K1–K5 birleşik tur', not "İKİ PAKET …" (BM-DKKCSE-1 DÜŞÜK-6):
   S-KLDK-2'nin tek borç sırası kısmı bu turda yazıldı (d79 kapandı); kalan fark kartın iade kaydında küçülmesi — S-KS35-2'nin yazma yolu (BM 2) + K1 (kartın gösterdiği Toplam / Ödenen).
   Değerler aynı (taksit1 0 ↔ 30000; taksit2 / taksit3 'okunamadı' ↔ 0).
2. d64-c5c-s260-yeni-kart-siniri k1:cari:SA:gecikmis ve k1:cari:SD:gecikmis: 'Ç5-B tur 2' → 'Ç5-C' + SE2'nin elle notu AYNEN geri (değer aynı: 70000 ↔ 40000, 60000 ↔ 30000).
SONUÇ: paketler — Gider Ödemesi (GÖ) 245, Ç5-C 353, K1–K5 birleşik tur 11, Cari kâhini 36 2; 'KİLİT TUR 4b-2' 0, 'Kilit paketi' 0, 'eşleme' 0, AYRIŞTIRILMADI 0. d75'in yanlış notu (DÜŞÜK-1) kayıtlar
kapandığı için listede kalmadı. Elle etiketli son listeyle cari kâhini (UTC): GEÇTİ 29806 / 29806, 'KİLİT TUR 4b-2' 0. Yapım listesindeki kâhin farkları (BULGU satırları: GÖ Y35-7 takvim etiketi, km14 / M14) taban listesinde de AYNEN var (yeni 0).

## 9. MUHASEBE SÜRÜCÜSÜ (İş 6, 10)
İki parça × iki TZ (`--senaryo s1` 144 sn; `--senaryo s0,s2,…,s9,gp0,ras,bek` 498 sn): parça 1 8332 denetim / 140 başarısız; parça 2 12582 / 24. Başarısızların HEPSİ sınıflı ve TABANDA da var:
aynı 15 senaryo bu ağacın sürücüsü + sınıflamasıyla, PROGRAM = taban (`--program`) koşuldu → 156 ↔ 156 satır; tek fark Mahsup Et reddine eklenen kod (taban "program 409 " → yeni
"program 409 offset-exceeds-open"; s138a / s138b / s149a / s149b / s149c / s159 × 2 TZ). Sınıflar (yeni = taban): s137d R 22, s138a K 22, s149a K 34, s149b K 34, s159 K 4, s141 R 2,
s82 P 2, s87 OLCULEMEDI 4, s92 OLCULEMEDI 6; SINIFLANMADI: s130 (devir ret kdv-mahsup-yapilmamis), s138b + s149c (devirsiz Mahsup Et reddi offset-exceeds-open — bağsız tahsilatla
önceden kapanmış faturaya mahsup, S-KSEML-1 sınıfı; kilit yok), s144 (POS iadesi alt hesap), s04 (devir kdv), s23 / s72 / rastgele-7 (devir pos-bekleyen), s67 (kilit ilerletme
gecikmiş C2 0 ↔ 10000). Bu SINIFLANMADI'ların hiçbiri bu turda açılmadı (tabanla aynı) — sınıflaması bu turun dosya sınırı dışında (yalnız s159 / d75 / 'KİLİT TUR 4b-2' kuralları).
D ölçütleri: s159 = K ('KÂHİN BAKIMI (S-KSEML-1 = A)'); s158 farksız (U kuralları kaldırıldı, AYNI); S-K3-1'in U kuralı yok; s137d R ('SORU S-K3-1 (açık)' kimlikli eski R kuralları —
BM 1, aşağıda).

## 10. KULLANICIYA SORULMALI (para / kapama — kod yazılmadı ya da bugünkü davranış korundu; ders 43)
1. **S-KS35-6 — Gecikmiş Borç 550 mı 400 mü?** (kc35-rapor örneği: S1 400 / A1 alış 150 / kilit / S2 300 / Ocak'ta S2 ↔ A1 Mahsup Et; 01.02'de bakılınca). Kararın örnek metni gecikmiş 400 diyor;
   bugün (2.5.1 ve bu tur) 550: mahsuptan kesilen 150 (A1 kilit anında S1'le netleşmiş olduğu için kilitli tarafa yazılamayan kısım) 'Verilen Avans' gibi bağsız ödeme kalemi olur ve
   S96 = A gereği ödeme gününden sonra gecikmiş sayılır. Bakiye 550 her iki seçenekte aynı.
   A (öneri): 550 kalır — kesilen kısım bağsız ödeme gibi (S96 = A ile tutarlı; kalemler toplamı = bakiye). B: kesilen kısım gecikmişe girmez (400) — kalemler toplamı bakiyeden 150 az
   görünür. Yaygın programlarda: mahsup fişi iki cariyi aynı tutarla kapatır, açıkta kalan avans ayrı kalem olarak yaşlanır (doğrulanmış belge okunmadı — hafızadan dayanak YAZILMAZ).
2. **İki taraf da kilitli dönemdeyse (devir-d3-mahsup B4 sınıfı)** kararlar söylemiyor — bugünkü davranış AYNEN (yalnız mahsubun girildiği taraf ölçülür). A (öneri): böyle kalsın
   (kilitli dönemin iki belgesi zaten kilit anındaki hâlinde). B: tek taraflı kuralın aynısı her iki tarafa. C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
3. **2.5.1'in yazdığı iade verisi** — 2.5.1 kilitten sonra yazılan iadede taksitli / Mevcut Borç kartını kayıtta KÜÇÜLTMÜŞ (kayıt verisi). S-KLDK-2 / S-KS35-2 = A yalnız 2.5.2'de
   yazılan iadede geçerli (bu tur yazma yoluna dokunmadı); BM 2'nin yaması girerse ilk kart yeniden hesabında (ör. sonraki tahsilat düzenlemesi) 2.5.1'in küçülttüğü kart GERİ BÜYÜR.
   A (öneri): 2.5.1 verisi olduğu gibi kalır (yama yalnız 2.5.2'de yazılan iadeye; 2.5.1'den gelen küçülmüş kart geri büyütülmez — eski kayıtta sessiz para hareketi yok).
   B: yama 2.5.1 verisine de uygulanır (kart geri büyür, taksit tutarları değişir — kullanıcıya bildirimle). C: Uç durum böyle kalsın (BİLİNEN SINIR).
4. **S-T2-1 = B örneği ↔ S-KS35-6 = A (devirli dosya)** — devir-d3-mahsup testi S-T2-1 = B'nin örneğini taşıyor: "M1 01.01 = 400, 01.02 = 550" (devirli = devirsiz). S-KS35-6 = A ile
   devirsiz M1 01.01 = 250 oldu; ikisi birlikte tutamaz (komşu testlerde 6 kırmızı — tabanda yeşil). A (öneri): S-KS35-6 = A geçer; devirde de ≤K belgenin K'deki netleşmesi yerinde kalır,
   S-T2-1 = B'nin örneği 01.01 = 250 olur (01.02 = 550 aynı) — kodu BM 1'in yaması. B: S-T2-1 = B'nin örneği geçer; S-KS35-6 = A devirsiz dosyada da geri alınır (bu turun Mahsup Et
   kuralı kalkar; M1 01.01 = 400). (Uç durum değil: Aralık alışına Ocak'ta Mahsup Et sık bir iş.)

## 11. BAŞ MİMAR KARARI GEREKİYOR
**BM 1 — devirli dosyada S-K3-1 / S-KS35-6 (dosya sınırı dışında: server/lib/devir/plan-reader.mjs).** Devir planı okuyucusu (offsetReservations, S-T2-1 = B) ≤K belgeye ayrılan payı
mahsubun GİRİLDİĞİ faturanın kapatanlarından okuyor; bu turun kuralında iki taraf farklı tutar alabildiği için devirli ≠ devirsiz. SONUÇ: üç kalıcı test KIRMIZI (devir-d3-bag 2,
devir-d3-tarih 3, devir-d3-mahsup 1 — iki TZ; tabanda 19 / 19 yeşil). Bu dal bu hâliyle birleşirse CI kırmızı olur. En küçük öneri: plan-reader'da her ≤K belgenin payı KENDİ kapatanından
+ tek borç sırasında arşivdeki karşı belge için tek taraflı kural (yama ve öneri testi: docs/kanit/2026-12-04/kilit4b2-bm1-oneri-yamasi.txt). Seçenekler: (a) BM 1 yaması devir zinciri
ajanına (KULLANICIYA SORULMALI 4'ün yanıtıyla); (b) bu turun Mahsup Et kuralı devirli dosyalarda da çalışana kadar birleşmez. Ayrıca sürücü sınıflamasında s137d'nin R kuralları
'SORU S-K3-1 (açık)' kimliğini taşıyor (S-K3-1 artık yanıtlı) — kimlik metni sürücü bakımında güncellenir (bu turun izni yalnız s159 / d75 / 'KİLİT TUR 4b-2' kuralları).
**BM 2 — S-KS35-2 = A yazma yolu (dosya sınırı dışında: server/routes/invoices.mjs ownTarget / ownCard / retarget).** Kartın küçülmesi iade KAYDEDİLİRKEN veri tabanına yazılıyor; tek borç
sırası küçülmüş kartı görür. Aynı yol iade düzenleme / iptal ve kart tahsilatı değişince (~5529) de çalışır — yalnız iade kaydında atlamak yetmez. En küçük öneri: ownTarget kilit duyarlı
(kilitten sonra yazılmış, kilitli faturaya bağlı iadenin mahsubu hedeften düşülmez) — yama + öneri testi (kart 90000 / ödenen 60000 / taksit 3 30000 açık; tahsilat düzenlemesi ayırt edici
adım): docs/kanit/2026-12-04/kilit4b2-bm2-oneri-yamasi.txt. 2.5.1 verisine etkisi KULLANICIYA SORULMALI 3. d71'in 6 KIK yapım kaydı bu yüzden açık (§8).

## 12. SONRAKİ SÜRÜME (programı / kullanıcıyı etkilemeyen ya da bu turda kovalanmayan)
- Kural Farkı Düzeltme penceresinde neden metni iki kez görünüyor (üstte turuncu, altta gri) — 4b-1'den beri aynı düzen; sayılar doğru (görünüm ayrıntısı).
- Fişe yazılacak satır yokken 'Fişi Kaydet' pasif ama yanındaki onay kutusu görünür kalıyor (görünüm ayrıntısı).
- Cari kâhin koşucusu `--yapim-asamasi-yaz` kipinde `process.exit(0)` borudan çıkarken son özet satırlarını kesiyor (kanit 'BELİRSİZ') — test aracı; liste dosyası doğru yazılıyor.
- Yapım listesi üreticisi elle etiketi yalnız otomatik etiket AYRIŞTIRILMADI iken koruyor; d64'te otomatik etiket kural metninden üretildiği için SE2'nin elle etiketini sessizce değiştirdi (bu turda elle geri kondu) — test aracı.
- Muhasebe sürücüsünde tabandan gelen SINIFLANMADI satırları (s130, s138b, s149c, s144, s04, s23, s72, rastgele-7, s67) — sınıflaması bu turun izni dışında; hiçbiri bu turda açılmadı.
- Görev metni s159'un "dört" elle U kuralını söylüyordu; sınıflamada iki tane vardı (fatura + adım 7) — ikisi K oldu.

## 13. DOĞRULANMADI
- Windows (CI) — bu ajan CI'ye göndermez; Windows koşusu yok.
- e2e yalnız UTC (senaryo ve 9 komşusu + S229 yürüyüşü).
- Cari kâhininin ELLE ETİKETLİ listeyle yeniden koşusu yalnız UTC'de (İstanbul koşusu etiketten önceki listeyle — etiket yalnız paket / not alanını değiştirdi, değerleri değil).
- BM 1 / BM 2 öneri yamaları UYGULANMADI ve koşulmadı (yalnız öneri).
- Dönem Kilidi dondurmasının duvar saati (§7: ortanca +19 %, iki kipli; süreç CPU −2 %) — fark gürültü olarak okundu, kesin değil; ana oturumun hız kabulünde ayrıca ölçülmeli.
- Kabul edilen Mahsup Et / bağlı iade yazımının hızı (ölçüm verisinde ikisi de reddedildi).

## 14. DENENMEYEN
- Tam `npm test` (görev: yok — ana oturumda).
- Uzun koşular (mutabakat 5.000+, güvenilirlik) — son aday.
- Devirli dosyada iki yön × iki TZ eşdeğerlik (E) — BM 1 olmadan kırmızı (ölçüldü, kırmızı; yeşil denemesi yok).
- 2.5.1 verisinde S-KS35-2 / S-KLDK-2 kartının yeniden büyümesi — yazma yolu değişmediği için olmuyor (SORU 3).

## 15. CI LİSTESİNE EKLENECEK
- `test/e2e/senaryo-kilit4b2-252.mjs` (ci.yml e2e listesi; ci-kapi-listesi denetimi yeni e2e'yi işaretlemedi — liste ana oturumda elle).
- `test/kilit4b2-iade-mahsup-252.test.mjs` `npm test` kapsamında (test/*.test.mjs) — ek iş yok.

## 16. KILAVUZ METNİ ÖNERİSİ (kılavuza dokunulmadı)
"Kural Farkı Düzeltme penceresi, daha önce yazılmış bir düzeltme fişi artık fazla geliyorsa yeni fiş önermez; fazla fişi adıyla gösterir. Fazla fişi 'Yazılmış Düzeltme Fişleri'
listesinden 'Ters Kaydet' ile ters kaydedin."
"Kilitli döneme ait bir faturaya kilitten sonra iade ya da mahsup yazarsanız, kilitli dönemde kapanmış tutar yerinde kalır; artan kısım carinin en eski açık borcuna düşer, yoksa avans olarak görünür."

## 17. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)
| Test / hücre | Ayırt edici veri | Geçemeyen yanlış kodlar |
|---|---|---|
| kilit4b2-iade-mahsup — S-KLDK-2 | SKF2'nin günü (05.01) kartın ilk taksitinden (01.02) ÖNCE | "iade faturayı yine kapatır" → SKF2 300; "iade kartın taksitine gider" → kart ödenen 300; "kartın tuttuğunu düşmeyen sınır" (taban) → bağsız 300 karta kayar |
| — S-K3-1 (iki giriş sayfası) | MHF3 vade 05.01 ↔ Borç Yaz 31.03 | "kesilen kısım yazım sırasıyla Borç Yaz'a" → MHF3 10.000; "iki belgeden kırpılır" (taban) → MHA 10.000; "kural yalnız girildiği faturada" (taban) → alış sayfasından MHF3 10.000 |
| — S-KS35-6 | A1 kilit anında S1'le netleşmiş | "kesilen kalem kilitli netleşmeyi geri alır" → S1 400; "netleşme kilit anındaki kapanışa sayılmaz" (taban) → S1 400; "kesilen kısım yok sayılır" → gecikmiş 400 |
| — KISMİ (ikinci veri) | mahsuptan SONRA geriye tarihli bağsız, en son kilit | "kilitli taraf hiç almaz" → A1 50, A0 150; "kilitsiz taraf da kilitli açığıyla sınırlı" (taban) → S2 250, A0 300 (alış sayfasından ayırt ediyor; satış sayfasından tabanda rastlantıyla yeşil — §3) |
| kilit4b1-tablo — S-SONDA-K1 (dört kilit yeri + kısmi) | kısmi: kilit 31.10.2025 (fark 1.100,00) | taban → 31.12.2025'te 22.300,00 TL'lik ikinci fiş; "fiş var = fazla" → kısmi hücre; Mutabakat ipucunu eski bırakan → 'aynı yol'; kilitsizde ad söylemeyen → kilitsiz ad denetimi |
| — ipucuBirebir | iki fiş, kilit 31.03.2026 / 01.01.2026 | yalnız ilk adımı yazan ipucu → 3 adım beklenir (T11 yakaladı) |
| — aynı günü düzelten iki fiş | iki fiş aynı gün | "daha geç" ≥ → öteki fişi engelleyen sayar (T10 yakaladı); gün başına ayrı grup yazan kart iletisi |
| e2e senaryo-kilit4b2-252 | 2.5.1'de kilidi kaldırılmış fiş, kilit ekrandan dört yerde | taban → ekran fazla fişi adıyla söylemiyor + 31.12.2025'te ikinci fiş önerisi |

## 18. COMMIT LİSTESİ (taban t252-k4b2-taban = 2ba45eee1 → dal ucu; `git log 2ba45eee1..HEAD`, eskiden yeniye)
KOD / TEST: dfc30b679 tasarım notu + NASIL BOZULUR · 7dea9e5e5 tek borç sırası (S-KLDK-2, S-K3-1 / S-KS35-6) · 5017feeca S-SONDA-K1 · 15b23d722 Mahsup Et ret kodu + cari koşucu ·
4ee634691 sıfır pay testi (BİLEREK) · de524e421 kalıcı testler · 9cddfe2b4 mutasyon aracı · 5c146af4b / efbb8f8d5 / f1a0aced9 / 6c6e264f9 ekran senaryosu · 163498e2e sürücü sınıflaması ·
660740ab0 yapım aşaması listesi. RAPOR: 545779ef7, bdd57977b, cbf8fe2bf, ef22d9805 (+ bu commit). KANIT: 014c458f1, 1efff14db, 694969022, 5ae4b999e, ffa24a13d, a6acd018b, 91d827bac,
d47d2f5be, fcfe2f621, 8b6cda60f, 7554d1d57, 9ebab25e5, 95dd034ec, ce396f927.
Dal ucu: `git ls-remote origin claude/ajan-252-kilit4b2` — teslim iletisinde okunan değer.
Kaynak tarayıcılar (ders 58) son kanıt dosyalarından sonra yeniden (UTC): platform-tasinabilirlik, kanit-araci, lisans-servisi-izolasyonu, yazim-duzeni, ci-kapi-listesi 73 / 73 GEÇTİ.

## 19. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (iki TZ: TZ=UTC ve TZ=Europe/Istanbul; HUKUK_LICENSE_URL=http://127.0.0.1:9; `node tools/kanit.mjs kos <ad> -- …` ile)
1. Yeni / değişen testler: `node --test test/kilit4b2-iade-mahsup-252.test.mjs test/kilit4b1-tablo-252.test.mjs test/kural-farki-yil-250.test.mjs test/devir-d3-sifir-pay.test.mjs`
   ESKİ KOD KIRMIZISI: taban kopyası (`git worktree add --detach <yol> t252-k4b2-taban`), yeni testler + test/fixtures/kilit4b1-veri251.mjs kopyaya; beklenen nedenler §3.
2. BM 1 kırmızısı (bu dalda KIRMIZI olmalı, tabanda yeşil): `node --test test/devir-d3-bag.test.mjs test/devir-d3-tarih.test.mjs test/devir-d3-mahsup.test.mjs` (yeni 6 kırmızı; taban 19 / 19).
3. Komşular: tarama listesi scratchpad/kilit4b2/komsu.py + komsu2.py (parçalar p1–p6 — §2).
4. e2e (UTC): `PLAYWRIGHT_BROWSERS_PATH=<pw-1194> node test/e2e/senaryo-kilit4b2-252.mjs` (63 / 63; taban için `DEPO=<taban kopyası>` → 5 kırmızı) + §5'in 9 komşusu + `ROOT=<kod> OUT=<klasör> node test/e2e/yuruyus-s229-250.mjs`.
5. Kâhinler: `npm run test:kahin-cari` (29806 / 29806; yapım listesi paketleri §8), `npm run test:kahin-defter` (187 / 187).
6. Sürücü: `node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo s1 --tz UTC,Europe/Istanbul` ve `--senaryo s0,s2,s3,s4,s5,s6,s7,s8,s9,gp0,ras,bek` (başarısızlar sınıflı ve tabanla aynı —
   karşılaştırma: aynı senaryolar `--program <taban kopyası>`; §9).
7. Mutasyon: `node test/kilit-mutasyon-251.mjs --kopya <boş yol> --kur --secim <liste>` (yeni: P3, V1–V12, T10, T11; eski: M1–M12 / N1–N8, P1, P2, P4 / R1–R9 / T1–T9 — 56 / 56).
8. Hız: `flock -x olcum.lock bash scratchpad/kilit4b2/hiz.sh <taban> <yeni>` ve `hiz-dondurma.sh` (temiz-100k taze kopya; §7 — dondurma ayrıca).
9. Yapım listesi: `node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz` → eski listeyle fark scratchpad/kilit4b2/yapim-fark.py (elle etiketler §8'de; üretici d64'ü yeniden 'Ç5-B tur 2' yapar).
