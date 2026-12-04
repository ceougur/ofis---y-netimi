# KİLİT TUR 4b-2 — rapor taslağı (adım adım yazılır)

SÜREN KOŞU (21:58 UTC): zincir 5 — S229 yürüyüşü yeni / taban, yeni ekran senaryosunun son hâli yeni / taban, sonra yapım aşaması yeniden üretimi + kâhin cari / defter iki TZ + muhasebe sürücüsü iki parça (scratchpad/kilit4b2/zincir5.out); sırada: hız (ölçüm kilidi), eski 41 mutant.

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
