# D4a TUR 14 — rapor (cari / para çekirdeği yarısı)

SÜREN KOŞU (SÜRDÜRME, 05.12 ~16:00 UTC — kapsayıcı yenilendi, ilk ajan kesildi; yeni ajan t252-d4a14-yarim = 79f5daff4'ten sürdürüyor): komşu + kâhin + sürücü İSTANBUL (son kod) → UTC '-son' (p01–p03, diğer-p4, kâhin cari / defter, sürücü — önceki UTC kanıtı son kod commit'i c78a793b5'ten ÖNCEKİ commit'lerde koşmuştu, p01 UTC kırmızıydı) → ilgili e2e (iki TZ) → kuru birleşim. Betik docs/kanit/2026-12-05/d4a14-kos/zincir.sh.txt. Bu satır bitişte kaldırılır.

Taban: t252-d4a14-taban (5f07e01df). Yedek dalı: claude/ajan-252-d4a14. Tasarım notu: docs/devir/2.5.2-DEVAM/d4a14-tasarim.md.

## 1. ÖZET

| İş | Durum |
|---|---|
| 0 Tasarım notu | YAPILDI (5c015ef01) |
| 1 X (POS bekleyen) | DUR — BAŞ MİMAR KARARI GEREKİYOR (defter maddesi sınır dışı; §4) — 'pos-bekleyen' durdurması ve iletisi AYNEN |
| 2 BM-K4B4-DEVIR | YAPILDI — kök neden + düzeltme (plan.mjs bağ eşlemesi) + kalıcı test (kendi verisi + v2.5.1 gerçek kod verisi) |
| 3 Açık iade alacağı | YENİDEN ÜRETİLDİ, KÖK NEDEN BULUNDU, KOD YOK → SONRAKİ DEVİR TURUNA (§6); D4c TUR 3'ün BİLİNEN SINIR cümlesi düzeltildi (yanlıştı) |
| 4 G1 | YAPILMADI → SONRAKİ DEVİR TURUNA |
| 5 KS36-2 | ÖLÇÜLDÜ: devirli ≠ devirsiz (tür değişiyor) → DUR — BAŞ MİMAR KARARI GEREKİYOR (apply.mjs sınır dışı); öneri yaması sondada iki TZ'de denendi (§5) |
| 6 İş S (S-D4A11-3 = A) | YAPILDI — receivable-aging.mjs, göçsüz; kalıcı test; komşu test bilerek değişti |
| 7 Mutabakat kilit anı | YAPILMADI → SONRAKİ DEVİR TURUNA |
| 8 TUR 11 (a) (b) | YAPILMADI → SONRAKİ DEVİR TURUNA |

## 2. DEĞİŞEN DAVRANIŞLAR (önce → sonra)

1. K'den önce kesilmiş TAKSİTLİ faturaya K'den SONRA (devirden önce) bağlı iade yazılmışsa: önce devir 'stopped' (yeni yıl Mutabakat 'Fatura ↔ taksit kartı bağı' 1) → sonra devir 'done',
   Mutabakat yeşil, kart / bakiye / tek borç sırası alanları / Açık Faturalar / Alacak Yaşlandırma devirli = devirsiz (kart 600 [01.02:300, 01.04:300], bakiye 150).
2. Devirli dosyada Alacak Yaşlandırma: devrin cari satırı kalemi (Borç Yaz / Alacak Yaz / Cari Kalemi) önce kalemin vadesinden → sonra ASIL HAREKET GÜNÜNDEN (devirsiz gibi).
   Örnek: 28.12.2026 Borç Yaz, vade 10.02.2027, 700 TL — önce devirli 'Vadesi Gelmemiş', devirsiz '1–30 Gün' → sonra ikisi '1–30 Gün'. Fatura kalemi AYNEN (vadesinden).
   Toplam değişmez; Toplam Gecikmiş devirsizle aynı olur.
3. Devirsiz dosyada hiçbir davranış değişmez (receivable-aging'in yeni dalı yalnız devir satırında; plan.mjs yalnız devirde).

## 3. DEĞİŞEN DOSYALAR

| Dosya | Değişiklik | Sınır |
|---|---|---|
| server/lib/devir/plan.mjs | bağ eşlemesi: `link.table === "plans"` bağı kaleme yönelmez (arşiv başvurusu) | YAZAR listesinde adıyla YOK; X.6 (plan.mjs) ve görev metninin 'iade ↔ kart bağı' bloğu (plan-reader / apply için yazılmış) kapsamı — BAŞ MİMAR ONAYI istenir (§8) |
| server/lib/receivable-aging.mjs | devir `kalem-line:` satırının tarihi açıklamadaki asıl günden | YAZAR |
| server/lib/devir/open-items.mjs | yalnız yorum (BİLİNEN SINIR cümlesinin düzeltmesi) | YAZAR |
| test/devir-d4a14-iade-kart.test.mjs, test/fixtures/d4a14-v251-iade/* | yeni kalıcı test + v2.5.1 gerçek kod verisi (üretici uret.mjs.txt) | YAZAR |
| test/devir-d4a14-is-s.test.mjs | yeni kalıcı test | YAZAR |
| test/devir-d4a11-yaslandirma.test.mjs | BİLEREK DEĞİŞEN KOMŞU TEST: S10 'bilinen fark' → devirli = devirsiz | YAZAR |

## 4. X — DUR (BAŞ MİMAR KARARI GEREKİYOR)

Okumalar (kodla denetlendi; tasarım notu §a): S1'de tutulan POS modül satırı yeni yıl defterinde sınır içi hiçbir yolla B 108.T BRÜT / A 519 üretemiyor:
- işaretsiz kalırsa defter onu 30.12'de B 108.T / A 120 yazar → 120 iki kez (devrin net satırında da var) ve 'Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok' kırmızı;
- `devir_run` ile işaretlenirse routes/ledger.mjs ~150 onu açılışa çevirip carinin NET maddesine (120 / 519) katar → 108.T hiç açılmaz;
- 108 açılışını banka fişiyle (apply.mjs 'POS bekleyen' bloğu) yazmak: 108 yalnız 'pos' para rolüyle izinli → `pos:terminal` refTotal (tutulan satış + fiş) ikiye katlanır;
- ayna satır hilesi yalnız account_entries'te tutar; plan_entries (devir kartının ≤K maddeleri bastırılır), payments ve stock_moves (600 hasılat) ayrı ayrı bozulur.
TUR 9 §X.2 (2) madde kuralını zaten `general-ledger.mjs` + `routes/ledger.mjs rows()`'a koymuştu; ikisi bu turda YAZILMAZ (routes/ledger.mjs D4c TUR 4'ün, general-ledger YAZILMAZ).
KANIT (sınır dışı deney kopyası, yalnız iki durdurma kapatılarak — ürün koduna girmedi): docs/kanit/2026-12-05/d4a14-x/x-durdurmasiz-pos-temel-UTC.txt — ön izleme 'done' (durdurur []),
kuru koşu 'stopped': "Devir Denetimi Tutmadı … 108.01 Kredi Kartı Tahsilatları (POS): beklenen borç yönünde 780,00 TL, bulunan alacak yönünde 20,00 TL; 519 …" — kullanıcıya teknik,
nedeni söylemeyen ileti. Bu yüzden 'pos-bekleyen' durdurması ve cümlesi AYNEN kaldı (DEVİR NEDEN DURDU: değişen ileti YOK).
ASGARİ YAMA ÖNERİSİ (DENENMEDİ — sınır dışı): (1) routes/ledger.mjs rows(): `devir_role = 'pos'` modül satırı (account_entries / plan_entries; payments için fin_events.devir_run)
K+1'de B 108.T (satırın brütü; iade ters) / A 519 açılış maddesi olur, carinin kontrol hesabına madde YAZMAZ (net madde zaten devirde); general-ledger.mjs grup kuralı bu satırı
"Devir Açılışı (Net)"a KATMAZ. (2) apply.mjs pruneNewYear: K'de bekleyen kalemi olan satışın olayı + modül satırı budanmaz, `devir_run` + `devir_role='pos'`. (3) pos-commission.mjs
devir tabanı (TUR 8 pos-acilis.patch'teki SALE_SCOPE / SETTLED_EXPECTED_SCOPE AYNEN; ≤K komisyonu A 108.T / B 519 K+1). (4) okuyucular (routes/accounts.mjs liste toplamı +
planCredit, routes/plans.mjs paid, case-collections, account-collections, obligation-input rol) satırı İZ (0) sayar. (5) plan.mjs: POS satırları newYear.banka'dan newYear.pos'a —
routes/devir.mjs:780 reddi kendiliğinden düşer. (6) preflight 'pos-bekleyen' kalkar. Kabul X.3 tablosu (iki TZ, banka POS + ödeme kuruluşu).
SEÇENEK: A (öneri) — ayrı tur, sınıra routes/ledger.mjs (yalnız devir POS maddesi bloğu; D4c TUR 4 bittikten sonra) + general-ledger.mjs (yalnız grup kuralı) eklenir;
B — X 2.5.2'de yapılmaz, 'pos-bekleyen' durdurması kalır (bugünkü güvenli varsayılan; kullanıcı etkisi: valörü K'den sonraki POS tahsilatı olan şirket devir yapamaz).

## 5. KS36-2 — DUR (BAŞ MİMAR KARARI GEREKİYOR)

Ölçüm (taban = yeni kod; sonda docs/kanit/2026-12-05/d4a14-ks362/, iki TZ aynı): cari 05.11 Borç Yaz 100 + 20.11 tahsilat 100 (K bakiyesi 0):
- DEVİRSİZ (Dönem Kilidi 31.12) tür değiştir → 409 period-locked ("Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez …").
- DEVİRLİ → 200 (tür DEĞİŞTİ) — KS36-2 = A'ya aykırı. Hiç hareketsiz cari ikisinde 200 (doğru).
Kök neden: M12 gereği bakiyesi 0 ve açık kalemi olmayan cariye devir hiç satır yazmaz; yeni yıl dosyasında carinin ≤K hareketinin izi kalmıyor → `assertTypeDevirBase` / `movedThrough`
bir şey bulamıyor. routes/accounts.mjs (YAZAR) tek başına bilemez; iz devirde yazılmalı (apply.mjs — bu iş için YAZILMAZ).
ÖNERİ YAMASI (sondada iki TZ'de denendi; komşu testleri KOŞULMADI): docs/kanit/2026-12-05/d4a14-ks362/ks36-2-oneri.patch — apply.mjs cari döngüsünde satırı yazılmayan ama ≤K borç / alacağı
olan cariye `archive_refs` (src_table 'accounts', field 'type') işareti; routes/accounts.mjs movedThrough o işareti de okur → devirli 409 devir-account-type ("… devredilmiş 2026 yılında
(31.12.2026 ve öncesi) kaydı var …" — mevcut cümle). Öneri testi: sonda.mjs.txt (kalıcı teste çevrilmeli).

## 6. İŞ 3 (açık iade alacağı) — kök neden (kod yok)

Yeniden üretim (iki TZ aynı; docs/kanit/2026-12-05/d4a14-iade/iade-iki-tz.txt):
| | Açık Faturalar | özet | Alacak Yaşlandırma | cari kartı |
|---|---|---|---|---|
| alıştan iade devirsiz | 'Alacak (Alıştan İade)' FIS…001 Kalan 120 | Açık Alacak 120 | 120 Vadesi Gelmemiş (faturasız) | bakiye 120, overdueDebt 120 |
| alıştan iade devirli | yok | Açık Alacak 0 | 120 1–30 (faturasız) | AYNI |
| satıştan iade devirsiz | 'Borç (Satıştan İade)' IAD…001 Kalan 120 | Açık Borç 120 | — | bakiye −120 |
| satıştan iade devirli | yok | Açık Borç 0 | — | AYNI |
Kök neden: K'de açık iade belgesi FATURA KALEMİ olarak devretmez. Alıştan iade: tek borç sırası iadenin cari satırını (source invoice) ödeme rolünde vadesiz kalem görür →
plan.mjs `devir-<yıl>-kalem-line:<aentry>` "Devir: Cari Kalemi (16.12.2026)" (devir_role 'odeme'); open-items.mjs yalnız `kalem-inv:` okur ve bu satırın tek borç sırasında durumu yok
(allEntryStates'te kayıt yok). Satıştan iade: alacak tarafı yükümlülük olmayan kalem → net satıra girer, kalem yok. Para tarafı (bakiye, gecikmiş) iki dosyada aynı.
Önerilen tasarım (sonraki tur): plan.mjs itemText iade kalemine belge numarası + türü ("Devir: FIS2026000000001 Alıştan İade (16.12.2026)"; arşivdeki belge K dosyasında okunabiliyor);
satıştan iade için ayrı kalem (net satırdan ayrılır — para kuralı DEĞİL, yalnız gösterim satırı; ders 43 açısından kâhin / baş mimar değerlendirmeli); open-items.mjs bu kalemi
'Alacak (Alıştan İade)' / 'Borç (Satıştan İade)' diye verir, Kalan = kalem − bağlı geri ödemeler; Fatura Tutarı 240 yeni yıl dosyasında okunamaz → BİLİNEN SINIR cümlesi:
"Devirli dosyada iade belgesinin Fatura Tutarı devredilen (açık) tutardır; belgenin asıl toplamı arşiv yılındadır."
D4c TUR 3'ün BİLİNEN SINIRLAR düzeltmesi (open-items.mjs yorumunda yapıldı): eski cümle "alıştan iade belgesi kalemi satış gibi görünür" YANLIŞTI — kalem Açık Faturalar'a hiç gelmiyor.
Doğru cümle: "Devirli dosyada K'de açık iade belgesi Açık Faturalar'da görünmez (Açık Alacak / Açık Borç 0); carinin bakiyesi doğrudur."

## 7. TABLOLAR

### BM-K4B4-DEVIR TABLOSU (iki TZ aynı)
| veri | taban devir | yeni devir | kart devirli = devirsiz | bakiye | Mutabakat |
|---|---|---|---|---|---|
| iade 03.01.2027 (sonda) | stopped (invoice:plan 1) | done | EVET (600 [01.02:300, 01.04:300]) | 150 = 150 | yeşil |
| iade 20.12.2026 | done | done | EVET | 150 = 150 | yeşil |
| iadesiz | done | done | EVET | 450 = 450 | yeşil |
| v2.5.1 gerçek kod verisi (üç cari aynı sıra; şema 54 → güncel) | stopped (invoice:plan 1, plan-2470ea53 = 'İade Ocak') | done | EVET | 150 / 150 / 450 | yeşil |

### İŞ S TABLOSU (bugün 05.01.2027; iki TZ aynı)
| satır | devirsiz | taban devirli | yeni devirli |
|---|---|---|---|
| Borç Yaz 20.11.2026, vade 01.03.2027, 700 | 31–60 | Vadesi Gelmemiş | 31–60 |
| Borç Yaz 01.10.2026 vadesiz 300 | 90+ | 90+ | 90+ |
| Satış faturası 20.12.2026, vade 15.02.2027, 400 | Vadesi Gelmemiş | Vadesi Gelmemiş | Vadesi Gelmemiş |
| Özet Vadesi Gelmemiş / 31–60 | 400 / 700 | 1.100 / 0 | 400 / 700 |

### DERS 59
| Kabul | Ayırt edici veri | Yanlış yol → sonuç |
|---|---|---|
| İş 2 | iade K+3, 1 × 300; 04.01 tahsilat 100 → 150 | bağ kaleme → devir stopped (M2a ÖLDÜ); bütün bağlar arşive (M2b) → Açık Faturalar satır 1, planRemaining 0 ≠ 150 (ÖLDÜ); iade bağı da arşive (M2c) ÖLDÜ |
| İş S | 700 (hareket 20.11 / devir günü 01.01 / vade 01.03 → üç ayrı dilim), 300 (90+ ↔ 1–30), fatura 400 (vade ↔ belge günü) | kural yok (MS2) ÖLDÜ; devir günü (MS3) ÖLDÜ; gün / ay ters (MS4) ÖLDÜ; kural fatura kalemine de (MS1) YAŞADI — EŞDEĞER (fatura kalemi Alacak Yaşlandırma'da skip kümesinde) |

### TEST KIRMIZI / YEŞİL (KANIT_DIR not defteri d4a14/kanit; kanıt klasörüne kopyalandı)
| test | yeni UTC | yeni İstanbul | taban UTC | taban İstanbul | kırmızının nedeni |
|---|---|---|---|---|---|
| devir-d4a14-iade-kart | 2/2 | 2/2 | 0/2 | 0/2 | devir stopped — Mutabakat (Yeni Yıl) invoice:plan 1 |
| devir-d4a14-is-s | 1/1 | 1/1 | 0/1 | 0/1 | özet Vadesi Gelmemiş 1.100 ≠ 400 |
| devir-d4a11-yaslandirma (bilerek değişti) | 4/4 | 4/4 | — | — | (eski beklenti S10 bilinen fark) |

### MUTANTLAR (UTC; kos.py) — 6 / 7 öldü, MS1 eşdeğer (yukarıda).

### KOMŞU (ders 10 / 58 / 60) — SON KODDA İKİ TZ YEŞİL
Kapsam: 113 devir test dosyasının TAMAMI (`ls test/devir-*.test.mjs` = 113) + 51 diğer (bütün `test/mutabakat*` ve `test/guvenilirlik*` kısa koşuları — DERS 60; beş kaynak tarayıcı — ders 58; Alacak Yaşlandırma / Nakit Akışı / rapor / iade / banka komşuları). Parça listeleri docs/kanit/2026-12-05/d4a14-kos/parca-*.txt; her parça `node --test --test-concurrency=2`, kendi kanıt kaydıyla (docs/kanit/2026-12-05/d4a14-kanit/d4a14-komsu-<parça>-<TZ>.json / .log).
SON KOD = c78a793b5 (son ürün kodu commit'i; sonrası yalnız kanıt / rapor). SÜRDÜRMEDE: İSTANBUL beş parçası ilk kez koşuldu; UTC'de p01–p03 ve diğer-p4 '-son' adıyla YENİDEN koşuldu, çünkü ilk ajanın UTC koşuları c78a793b5'ten ÖNCEKİ commit'lerdeydi (p01–p03 22035f663, diğer-p4 a62ae511b; p01 UTC orada 3 kırmızıydı — S10 beklentisi a08b2dafb'de bilerek değişmeden önce). p00 UTC son kodda zaten vardı (p00-UTC-son, c78a793b5). Dosya başına sayım TAP günlüğünden (docs/kanit/2026-12-05/d4a14-kos/dosya-say.py.txt: üst düzey test adı, dosyadaki describe / test sabitine eşlenir; 164 dosyanın hepsi eşlendi, eşlenemeyen 0).
| parça | UTC son kod | İstanbul |
|---|---|---|
| devir-p00 (30 dosya) | 199 / 199 GEÇTİ | 199 / 199 GEÇTİ |
| devir-p01 (29) | 163 / 163 GEÇTİ | 163 / 163 GEÇTİ |
| devir-p02 (26) | 167 / 167 GEÇTİ | 167 / 167 GEÇTİ |
| devir-p03 (28) | 362 / 362 GEÇTİ | 362 / 362 GEÇTİ |
| diğer-p4 (51) | 662 / 662 GEÇTİ | 662 / 662 GEÇTİ |
| TOPLAM (164) | 1.553 / 1.553 | 1.553 / 1.553 |
Not: koşular boyunca 1 dk yük 3,5–6,5 (paralel D4c TUR 4 + başka oturumların koşuları; ilerleme satırları docs/kanit/2026-12-05/d4a14-kanit/*.json 'basladi'). Testler süre ölçmez; sonuç yükten bağımsız.
DOSYA BAŞINA (son kod, iki TZ):
| parça | dosya | UTC (son kod) geçen / başarısız | İstanbul geçen / başarısız | not |
|---|---|---|---|---|
| devir-p00 | test/devir-arsiv-wal-250.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p00 | test/devir-d2-arsiv-250.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p00 | test/devir-d2-arsiv-goc-kesinti-250.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p00 | test/devir-d2-bakim-250.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p00 | test/devir-d2-yedek-250.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p00 | test/devir-d3-acik.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p00 | test/devir-d3-bag.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p00 | test/devir-d3-banka.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p00 | test/devir-d3-damga-kaynak.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p00 | test/devir-d3-damga.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p00 | test/devir-d3-esdeger.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p00 | test/devir-d3-eski-kapali-kart.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p00 | test/devir-d3-evrak-sinif.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p00 | test/devir-d3-evrak.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p00 | test/devir-d3-ikinci.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p00 | test/devir-d3-ileti-tum.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p00 | test/devir-d3-ileti.test.mjs | 13 / 0 | 13 / 0 |  |
| devir-p00 | test/devir-d3-kart-tarihi.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p00 | test/devir-d3-kilit-bag.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p00 | test/devir-d3-kural.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p00 | test/devir-d3-mahsup-borc.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p00 | test/devir-d3-mahsup.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p00 | test/devir-d3-olgu.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p00 | test/devir-d3-plan.test.mjs | 21 / 0 | 21 / 0 |  |
| devir-p00 | test/devir-d3-sifir-pay.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p00 | test/devir-d3-stok.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p00 | test/devir-d3-supheli.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p00 | test/devir-d3-tarih.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p00 | test/devir-d3-uc.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p00 | test/devir-d3-uzman.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p01 | test/devir-d3-wa.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p01 | test/devir-d3-zaman.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p01 | test/devir-d4a1-goc.test.mjs | 11 / 0 | 11 / 0 |  |
| devir-p01 | test/devir-d4a1-modul.test.mjs | 9 / 0 | 9 / 0 |  |
| devir-p01 | test/devir-d4a1-taban.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p01 | test/devir-d4a1-uzman.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p01 | test/devir-d4a10-cari-mizani.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p01 | test/devir-d4a10-kapi.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p01 | test/devir-d4a10-kdv-kapsam.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p01 | test/devir-d4a10-sur7.test.mjs | 13 / 0 | 13 / 0 |  |
| devir-p01 | test/devir-d4a11-alt-mizan.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p01 | test/devir-d4a11-yaslandirma.test.mjs | 4 / 0 | 4 / 0 | bilerek değişti (S10) |
| devir-p01 | test/devir-d4a12-is5.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p01 | test/devir-d4a13-o1.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p01 | test/devir-d4a13-o2.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p01 | test/devir-d4a13-sifirla-kapsam.test.mjs | 1 / 0 | 1 / 0 |  |
| devir-p01 | test/devir-d4a14-iade-kart.test.mjs | 2 / 0 | 2 / 0 | YENİ (bu tur) |
| devir-p01 | test/devir-d4a14-is-s.test.mjs | 1 / 0 | 1 / 0 | YENİ (bu tur) |
| devir-p01 | test/devir-d4a2-defter.test.mjs | 11 / 0 | 11 / 0 |  |
| devir-p01 | test/devir-d4a2-eksik-yol.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p01 | test/devir-d4a2-goc.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p01 | test/devir-d4a2-ice-aktarma.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p01 | test/devir-d4a3-kuyruk.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p01 | test/devir-d4a3-takas.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p01 | test/devir-d4a4-bekleyen.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p01 | test/devir-d4a4-evrak-tahsil.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p01 | test/devir-d4a4-is-parcacigi.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p01 | test/devir-d4a4-kapi.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p01 | test/devir-d4a4-kilit-istisna.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p02 | test/devir-d4a5-atanmamis.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p02 | test/devir-d4a5-donem-sonucu.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p02 | test/devir-d4a5-evrak.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p02 | test/devir-d4a5-supheli.test.mjs | 22 / 0 | 22 / 0 |  |
| devir-p02 | test/devir-d4a6-iletiler.test.mjs | 9 / 0 | 9 / 0 |  |
| devir-p02 | test/devir-d4a6-kayit-tahsilati.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p02 | test/devir-d4a6-kdv-ozeti.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p02 | test/devir-d4a6-odeme-rolu.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p02 | test/devir-d4a6-stok-degeri.test.mjs | 8 / 0 | 8 / 0 |  |
| devir-p02 | test/devir-d4a6-tablodan-aktar.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p02 | test/devir-d4a6-v251-zincir.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p02 | test/devir-d4a7-bekleyen-sinifi.test.mjs | 9 / 0 | 9 / 0 |  |
| devir-p02 | test/devir-d4a7-evrak-kunye.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p02 | test/devir-d4a7-kural-farki-etkin-fis.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p02 | test/devir-d4a7-odeme-sozu.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p02 | test/devir-d4a7-on-izleme-nedenleri.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p02 | test/devir-d4a7-yenile-okuyucu.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p02 | test/devir-d4a8-kdv-mahsup.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p02 | test/devir-d4a9-ileti.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p02 | test/devir-d4a9-kdv-devreden.test.mjs | 1 / 0 | 1 / 0 |  |
| devir-p02 | test/devir-d4a9-kdv-ileti.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p02 | test/devir-d4a9-kg17.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p02 | test/devir-d4a9-sur7.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p02 | test/devir-d4b1-durma.test.mjs | 19 / 0 | 19 / 0 |  |
| devir-p02 | test/devir-d4b1-sinif.test.mjs | 9 / 0 | 9 / 0 |  |
| devir-p02 | test/devir-d4b1-uygula.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p03 | test/devir-d4b2-dosya.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p03 | test/devir-d4b2-ileti.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p03 | test/devir-d4b2-kesinti.test.mjs | 26 / 0 | 26 / 0 |  |
| devir-p03 | test/devir-d4b2-takas.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p03 | test/devir-d4c1-geri-al-yollar.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p03 | test/devir-d4c1-geri-al.test.mjs | 1 / 0 | 1 / 0 |  |
| devir-p03 | test/devir-d4c1-ileti.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p03 | test/devir-d4c1-kesinti.test.mjs | 32 / 0 | 32 / 0 |  |
| devir-p03 | test/devir-d4c1-whatsapp.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p03 | test/devir-d4c2-b1-bag.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p03 | test/devir-d4c2-d5-girdileri.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p03 | test/devir-d4c2-geri-al-sayim.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p03 | test/devir-d4c2-yenile-kesinti.test.mjs | 10 / 0 | 10 / 0 |  |
| devir-p03 | test/devir-d4c2-yenile.test.mjs | 13 / 0 | 13 / 0 |  |
| devir-p03 | test/devir-d4c3-001-yenile-kesinti.test.mjs | 11 / 0 | 11 / 0 |  |
| devir-p03 | test/devir-d4c3-001-yenile.test.mjs | 7 / 0 | 7 / 0 |  |
| devir-p03 | test/devir-d4c3-b5.test.mjs | 2 / 0 | 2 / 0 |  |
| devir-p03 | test/devir-d4c3-g.test.mjs | 6 / 0 | 6 / 0 |  |
| devir-p03 | test/devir-d4c3-v251.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p03 | test/devir-d4c3-yaris.test.mjs | 1 / 0 | 1 / 0 |  |
| devir-p03 | test/devir-d4on-belge-temizligi-251.test.mjs | 3 / 0 | 3 / 0 |  |
| devir-p03 | test/devir-d4on-yedek-tasima-251.test.mjs | 4 / 0 | 4 / 0 |  |
| devir-p03 | test/devir-d4on-yol-251.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p03 | test/devir-d5-saf.test.mjs | 80 / 0 | 80 / 0 |  |
| devir-p03 | test/devir-d5t2-saf.test.mjs | 95 / 0 | 95 / 0 |  |
| devir-p03 | test/devir-d5t3-saf.test.mjs | 12 / 0 | 12 / 0 |  |
| devir-p03 | test/devir-hiz-onizleme.test.mjs | 5 / 0 | 5 / 0 |  |
| devir-p03 | test/devir-hiz-yedek.test.mjs | 3 / 0 | 3 / 0 |  |
| diger-p4 | test/acilis-sinir-250.test.mjs | 4 / 0 | 4 / 0 |  |
| diger-p4 | test/banka-210-altin.test.mjs | 6 / 0 | 6 / 0 |  |
| diger-p4 | test/banka-210-gg2-gosterge.test.mjs | 5 / 0 | 5 / 0 |  |
| diger-p4 | test/banka-210-ileri-tarihli-eski.test.mjs | 14 / 0 | 14 / 0 |  |
| diger-p4 | test/banka-210-mutabakat-araci.test.mjs | 5 / 0 | 5 / 0 | DERS 60 |
| diger-p4 | test/banka-210-nakit-akis-k10.test.mjs | 6 / 0 | 6 / 0 |  |
| diger-p4 | test/banka-210-rapor-bulgu.test.mjs | 6 / 0 | 6 / 0 |  |
| diger-p4 | test/banka-220-pos-moduller.test.mjs | 7 / 0 | 7 / 0 |  |
| diger-p4 | test/banka-220-tahsile-ver-dogrulama.test.mjs | 17 / 0 | 17 / 0 |  |
| diger-p4 | test/banka-220-tahsile-ver.test.mjs | 19 / 0 | 19 / 0 |  |
| diger-p4 | test/banka-230-supheli-ekran.test.mjs | 16 / 0 | 16 / 0 |  |
| diger-p4 | test/bulgu-223.test.mjs | 40 / 0 | 40 / 0 |  |
| diger-p4 | test/cheques-overview.test.mjs | 22 / 0 | 22 / 0 |  |
| diger-p4 | test/ci-kapi-listesi.test.mjs | 4 / 0 | 4 / 0 | kaynak tarayıcı (ders 58) |
| diger-p4 | test/defter-243-raporlar.test.mjs | 7 / 0 | 7 / 0 |  |
| diger-p4 | test/ertelenen-224.test.mjs | 35 / 0 | 35 / 0 |  |
| diger-p4 | test/guvenilirlik-221-ariza.test.mjs | 19 / 0 | 19 / 0 | DERS 60 |
| diger-p4 | test/guvenilirlik-221-bulgular.test.mjs | 3 / 0 | 3 / 0 | DERS 60 |
| diger-p4 | test/guvenilirlik-221-goc.test.mjs | 7 / 0 | 7 / 0 | DERS 60 |
| diger-p4 | test/guvenilirlik-221-rastgele.test.mjs | 3 / 0 | 3 / 0 | DERS 60 |
| diger-p4 | test/guvenilirlik-221-tatbikat.test.mjs | 6 / 0 | 6 / 0 | DERS 60 |
| diger-p4 | test/iade-210-onarim.test.mjs | 5 / 0 | 5 / 0 |  |
| diger-p4 | test/iade-210.test.mjs | 14 / 0 | 14 / 0 |  |
| diger-p4 | test/iade-224.test.mjs | 14 / 0 | 14 / 0 |  |
| diger-p4 | test/iade-kapama-k1.test.mjs | 18 / 0 | 18 / 0 |  |
| diger-p4 | test/is-akisi.test.mjs | 7 / 0 | 7 / 0 |  |
| diger-p4 | test/izt4-s255-bagli-odeme-250.test.mjs | 17 / 0 | 17 / 0 |  |
| diger-p4 | test/kanit-araci.test.mjs | 50 / 0 | 50 / 0 | kaynak tarayıcı (ders 58) |
| diger-p4 | test/kapama-ks7-245.test.mjs | 8 / 0 | 8 / 0 |  |
| diger-p4 | test/kapama-rastgele-223.test.mjs | 3 / 0 | 3 / 0 |  |
| diger-p4 | test/kapi-uyari-245.test.mjs | 13 / 0 | 13 / 0 |  |
| diger-p4 | test/lisans-servisi-izolasyonu.test.mjs | 5 / 0 | 5 / 0 | kaynak tarayıcı (ders 58) |
| diger-p4 | test/mutabakat-213.test.mjs | 8 / 0 | 8 / 0 | DERS 60 |
| diger-p4 | test/mutabakat-araci-uyari-250.test.mjs | 2 / 0 | 2 / 0 | DERS 60 |
| diger-p4 | test/mutabakat-cekirdek.test.mjs | 5 / 0 | 5 / 0 | DERS 60 |
| diger-p4 | test/mutabakat-yil-donumu.test.mjs | 2 / 0 | 2 / 0 | DERS 60 |
| diger-p4 | test/nakit-akis-ileri-tarihli-yol.test.mjs | 6 / 0 | 6 / 0 |  |
| diger-p4 | test/platform-tasinabilirlik.test.mjs | 8 / 0 | 8 / 0 | kaynak tarayıcı (ders 58) |
| diger-p4 | test/projeksiyon-vade-246.test.mjs | 18 / 0 | 18 / 0 |  |
| diger-p4 | test/raporlar-209.test.mjs | 13 / 0 | 13 / 0 |  |
| diger-p4 | test/raporlar-210-banka.test.mjs | 48 / 0 | 48 / 0 |  |
| diger-p4 | test/raporlar-224.test.mjs | 53 / 0 | 53 / 0 |  |
| diger-p4 | test/raporlar-230-banka.test.mjs | 14 / 0 | 14 / 0 |  |
| diger-p4 | test/supheli-230-karar.test.mjs | 11 / 0 | 11 / 0 |  |
| diger-p4 | test/tyk-tur2a-250.test.mjs | 5 / 0 | 5 / 0 |  |
| diger-p4 | test/tyk-tur2b1-250.test.mjs | 11 / 0 | 11 / 0 |  |
| diger-p4 | test/tyk-tur2b2-250.test.mjs | 31 / 0 | 31 / 0 |  |
| diger-p4 | test/vade-takip-kaynak-yetki-210.test.mjs | 6 / 0 | 6 / 0 |  |
| diger-p4 | test/vade-takip-soz-b7-250.test.mjs | 6 / 0 | 6 / 0 |  |
| diger-p4 | test/yaslandirma-carisiz-evrak-250.test.mjs | 4 / 0 | 4 / 0 |  |
| diger-p4 | test/yazim-duzeni.test.mjs | 6 / 0 | 6 / 0 | kaynak tarayıcı (ders 58) |
| TOPLAM | 164 dosya | 1553 / 0 | 1553 / 0 | |

### KÂHİN / SÜRÜCÜ — SÜREN KOŞU
### HIZ (100 bin veri temiz-100k; `flock -x -w 3600 …/olcum.lock`; kilit bekleme süresi ve yük her çıktının ilk satırında; ham çıktı docs/kanit/2026-12-05/d4a14-hiz/)
Değişen yollar: Alacak Yaşlandırma + Nakit Akışı (receivable-aging), Genel Bakış (karşılaştırma), devir ön izleme / kuru koşu / takas (plan.mjs). Her okuma 3 kez (ilki soğuk), medyan ms.
Yanıt özetleri (zaman alanları hariç) HER koşuda eski = yeni: devirsiz Alacak Yaşlandırma ae71810e…, Nakit Akışı a8472709…, Genel Bakış 8ab25614…; devirli fd9ee2af… / 2292c077… / c58afdd1…
(100 bin veride vadesi hareket gününden farklı devir cari kalemi yok — İş S'nin farkı bu veride görünmez; kalıcı testte görünür). Takaslı devir dört koşuda da KANCASIZ 'done', kuru koşu 'kırmızı değişmez YOK'.
| koşu (kod) | sıra | devirsiz AY | devirsiz Nakit | devirli AY | devirli Nakit | ön izleme | kuru koşu | takas |
|---|---|---|---|---|---|---|---|---|
| UTC-1 (ara kod, CASE her satırda) | eski → yeni | 1749 → 1919 | 3830 → 3778 | 1197 → 1158 | 2421 → 2066 | 15,98 → 15,00 sn | 48,0 → 44,5 | 47,6 → 42,8 |
| UTC-ba (ara kod) | yeni → eski | 1976 ↔ 1871 | 3680 ↔ 3168 | 1127 ↔ 1148 | 1826 ↔ 2101 | 13,6 ↔ 13,6 | 43,9 ↔ 44,2 | 42,3 ↔ 45,3 |
| UTC-son (SON kod; yeni ağaçta, eski /dev/shm) | yeni → eski | 1985 ↔ 1816 | 3633 ↔ 3677 | 1166 ↔ 1147 | 2093 ↔ 2301 | 16,1 ↔ 19,1 | 48,9 ↔ 52,8 | 45,6 ↔ 49,2 |
| UTC-adil1 (SON kod; ikisi /dev/shm) | eski → yeni | 1900 → 1990 | 4324 → 3217 | 1210 → 1215 | 2117 → 2197 | 16,3 → 17,1 | 47,0 → 49,8 | 43,1 → 43,8 |
| İSTANBUL-son (SON kod; ikisi /dev/shm) | yeni → eski | 1763 ↔ 1793 | 3458 ↔ 3327 | 1248 ↔ 1244 | 2266 ↔ 2108 | 14,7 ↔ 14,6 | 41,1 ↔ 43,5 | 42,9 ↔ 47,1 |
DEVİRSİZ ALACAK YAŞLANDIRMA AYRIŞTIRMASI (3 örnekli medyanlar karışık çıktı; ders 53 — kök neden ayrıca ölçüldü):
- SQL düzeyi (plan-q.mjs.txt; aynı kopya): iki sorguda plan AYNI ("SCAN account_entries" + "USE TEMP B-TREE FOR ORDER BY"); 24.380 satır; üç turda taban CASE 63 / 47 / 43 ms, yeni düz `date` 56 / 44 / 40 ms.
- Uç düzeyi, 11'er örnek, sıra yeni → eski → yeni → eski (hiz14-UTC-ay11.out.txt): GEÇERLİ iki koşu (yük ≤ 2) yeni medyan 1663 / eski 1826 ms; yük > 2 olduğu için GEÇERSİZ sayılan
  iki koşu yeni 1811 / eski 1954. Devirsiz dosyada sunucu farkı yalnız bu sorgunun tarih ifadesi (taban her satırda CASE, yeni düz `date`) — kötüleşme YOK; 3 örnekli farklar koşu içi
  yayılımın içinde (eski kendi içinde 1724–1900).
- Devirli Nakit Akışı İstanbul'da +158 ms (2266 ↔ 2108), UTC'de üç koşunun ikisinde yeni hızlı (2066 / 1826 / 2093 ↔ 2421 / 2101 / 2301) — gürültü; olay döngüsü en çok devirsiz ve
  devirlide eski ile aynı düzeyde.
SONUÇ: kötüleşen yol YOK. 'Cari Listesi, cari kartı, taksit kartı, Açık Faturalar, Cari Mizanı / Ekstre, Banka › POS, Alt Hesap Mizanı' bu turda DEĞİŞMEDİ (X kodlanmadı, İş 3 / 7 / G1
kodlanmadı) — ölçülmedi.
### E2E — SÜREN KOŞU
### KURU BİRLEŞİM — SÜREN KOŞU

## 8. BAŞ MİMAR KARARI GEREKİYOR
1. X (§4): A (öneri) ayrı tur + sınıra routes/ledger.mjs + general-ledger.mjs bloğu / B X 2.5.2'de yok.
2. KS36-2 (§5): apply.mjs'e cari işareti (öneri yaması) — onay ya da başka yer.
3. plan.mjs (İş 2 düzeltmesi) YAZAR listesinde adıyla yok — onay (gerekçe §3).

## 9. KULLANICIYA SORULMALI
YOK (para / kapama kuralı farkı çıkmadı; İş 3'teki satıştan iade ayrı kalemi kâhin / baş mimar değerlendirmesine — §6).

## 10. SONRAKİ DEVİR TURUNA
İş 3 kodu (§6 tasarım), İş 4 G1, İş 7 Mutabakat kilit anı (önce yanlış alarm ölçümü), İş 8 TUR 11 (a) (b); X (karara göre); KS36-2 (karara göre).

## 11. SONRAKİ SÜRÜME
MS1 eşdeğer mutantı Nakit Akışı'nda ayrışabilir mi (DENENMEDİ; 20.11 kuralı).
