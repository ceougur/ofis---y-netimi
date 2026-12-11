# Muhasebe sürücüsü raporu — SÜRÜCÜ BAKIMI 8 (2.5.2; kâhin bakımları 15–18 ↔ program; taban t252-s7-d = c319431b4)

Görev metni docs/devir/2.5.2-DEVAM/sur8-istem.txt + sürdürme eki sur8-surdurme.txt. Yalnız test/bagimsiz/muhasebe-surucu/**, bu rapor ve docs/kanit/2026-12-10/sur8-* değişti. Kâhinin MODEL kodu okunmadı; program hatası düzeltilmedi.

## 1. SONUÇ

Yeni sürücü (bakım 15–18 eşlemeleri: Sırayla Mahsup Et, kaynaklı POS tahsilatı (kayıt / stok), devir reddinde KDV `aylar`, iade belgesinin Düzenle'si, `yedekten` kilit açmada eski sürüm sınırı, N13'te diğer alt defter, programın atladığı Excel satırları, açık iade kalemi) × 226 senaryo × iki saat dilimi koşuldu: SINIFLANMADI UTC 0 · İstanbul 0; sınıfsız red / uygulanamayan / adım farkı ve koşu hatası her iki dilimde 0 (taban: 248 / 13 / 8 / 21 / 1 her dilimde). Bir YENİ P var: **s188** — mahsuptan sonra değişen KDV ayı devri DURDURMUYOR; KTA-2 kuralı kodlamış ama olguyu üreten okuyucu bağı yok (`facts.kdvMahsupSonrasi` hiçbir yerde doldurulmuyor) → BİRLEŞİK DÜZELTME TURUNA. Bir P ADAYI var: **s174a** — K'den sonra yazılmış kilitsiz iade devir planına (K anının resmine) sızıyor; toplam tutuyor, kart / açık kalem dağılımı ve 'Borç Toplamı' farklı; 7. adımdan önce de var (67b4de43 ve t252-s7-oncesi'nde aynı) → BİRLEŞİK DÜZELTME TURUNA (plan susarsa ders 43 sorusu). Madde 3: G1'in s181a / s181b cari C2 farkı (G1 öncesi mz31 C2 program 180.000 · kâhin 240.000) t252-s7-d'de KAPANDI. Öz denetim 20 / 20 bozma KIRMIZI (UTC ve İstanbul: 20 / 20); gerileme: taban sürücü ↔ yeni sürücü aynı programda 216 senaryo BİREBİR / yalnız sıra, 10 FARKLI senaryonun hepsi yeni eşlemenin beklenen sonucu (UTC; İstanbul AYNI 10 senaryo). Kabul A ve B boş (kâhin / cari kâhini / program dosyalarına dokunulmadı).

## 2. EŞLEME TABLOSU EKİ (bakım 15–18 ↔ program; 0.1–0.4 KODDAN ÖNCE yazıldı, 0.5 kod yazılırken)

Kaynak: kâhin README 'SÜRÜCÜ İÇİN' (bakım 15 / 16 / 17 / 18) + kc36 / kc37 §3 / kc38 'Yeni dil adımları'; programın uçları server/routes/** (yalnız uç / plan / 409 kodu okundu). Senaryo kullanımı kâhin senaryo dosyalarından sayıldı.
Bakım 15'in GÖ (Gider Ödemesi) olayları SE2'de (03.12, a529ffd2d / da2653580 / 9d0170ddf) eşlendi: program Gider Ödemesi'ni bu sürümde YAPMIYOR (kullanıcı 04.12 17:24 — kod sonraki sürüme) → `uygulanmadi` (iş "Gider Ödemesi (GÖ)") → U; aşağıda yalnız durum.

### 0.1 Olaylar

| Kâhin (bakım) | Senaryolar | Programın dışa açık ucu | Eşleme |
|---|---|---|---|
| `kdv_sirayla_mahsup {bugun}` (16) | s165 | `POST /api/workspace/tax/vat-offset/sequential {year}` (yıl = bugünün yılı − 1; yanıt `yapilan` / `atlanan` / `durdu`); 409 `vat-sequence-closed` (yıl devredildi), `vat-sequence-year` | YENİ: Y = yıl(bugun) − 1 gönderilir; `yapilan` ayları kimlik eşlemesine (kdv_mahsup ile aynı fiş); `vat-sequence-closed` ↔ `KDV_SIRAYLA_YIL_DEVREDILDI` (RED_KOD_ESLEME). `durdu` doluysa red (programın `neden`i) |
| `tahsilat {kaynak: "kayit", yol: "pos", pos, tutar, komisyon?, valor?}` (18) | s187a, s187b | kayıt tahsilatı: `POST /api/workspace/cases/<anahtar>/payments {amount, date, method: "card", posId, posInstallments}` (test sunucusunda açık — eski kayıt tahsilatı yolu; kurulu üründe 410 `case-payments-closed` değil, sürücünün mevcut `kayit_tahsilati` yolu) | YENİ: `kayit_tahsilati` yolunun POS dalı (kayıt sürücünün kayıt veri kümesiyle açılır; cari YOK). Bugün sürücü `cariAc(undefined)` → 404 (KTA-POS2 notu) |
| `tahsilat {kaynak: "stok", yol: "pos", pos, tutar, urun, miktar, komisyon?, valor?}` (18) | s187a, s187b | `POST /api/workspace/stock/<ürün>/moves {kind: "out", qty, unitPrice, pay: "cash", method: "card", posId, posInstallments, date}` | YENİ: stok satışının POS'la tahsili (birim fiyat = tutar / miktar) |
| `donem_kilidi_ac {…, yedekten: true}` (16) | s169 | eski sürümde (2.5.1) yapılmış Kilidi Aç — programın bugünkü ucu reddeder (S-KD2-3) | ÖLÇÜLEMEDİ (bu bakımda): kâhin "sürücü bunu eski sürümün gerçek koduyla üretilmiş veride verir" diyor; sürücünün eski sürüm açılışı (SON_YEDEK, v2.4.9) yalnız senaryo başında — olay ortasında eski sürüme geçiş yok. Gereken: senaryonun o noktasına kadar v2.5.1 koduyla üretim → BAŞ MİMAR KARARI GEREKİYOR (0.4) |
| `odeme {gider_odemesi}`, `duzenle {gider_odemesi: false}`, `karsiligini_yaz` (15) | gp01–gp05, rastgele-1/2/3/7 | yok (Gider Ödemesi sonraki sürüm) | U "Gider Ödemesi (GÖ)" (SE2; değişmedi) |
| `devri_yenile` RET `DEVIR_YENILE_CAKISMA` + `cakismalar` (16) | s45 vb. | `POST /api/admin/devir/yenile` → oturum → `…/:id/bitir`; durunca `GET …/yenile/:id` `nedenler` + `cakisma[]` | ÖLÇÜLEMEDİ: sürücü devri UYGULAMIYOR (ön izlemeden sonra senaryo kapanır); Devri Yenile devirden SONRA — 0.4 |
| `devir` (uygulama), `devri_geri_al`, devirden sonraki her olay | 69 devirli senaryo | `POST /api/admin/devir/uygula(-dene)`, `/geri-al`, arşiv oturumu | Bugün U 'D4-*' (BEKLEYEN_ONEK "henüz koda girmemiş") — ETİKET ESKİDİ: program devri uyguluyor (D4b / D4c birleşti). 0.4 |

### 0.2 Red kodları ve red kaydı ekleri

| Kâhin | Program | Eşleme |
|---|---|---|
| `DEVIR_KDV_MAHSUBU` + `aylar` (16; İ18-6 bakiye temelli: mahsupsuz ay VE mahsuptan sonra değişen ay) | ön denetim DURDURUR `kdv-mahsup-yapilmamis`, `kdv-mahsup-sonrasi-degisti` (madde `ayrinti[].ay`) | YENİ: DEVIR_KOD'a iki kod → `DEVIR_KDV_MAHSUBU`; programın `ayrinti[].ay` (artan, tekil) ↔ kâhinin `aylar` — ayrı karşılaştırma (ikisi aynı kod kümesi ama ay listesi farklıysa KOD_FARKLI değil `AYLAR_FARKLI`, sınıfsız) |
| önceki yılların mahsupsuz ayı — durdurmaz (16 İ16-2) | ön denetim UYARIR `onceki-yil-kdv-mahsubu` (`ayrinti[].ay`) ↔ kâhin Devir Raporu `bilgi` `ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS {aylar}` | YENİ (devir_karsilastir): bilgi satırı ↔ uyarı maddesi, ay listesi karşılaştırılır |
| `KDV_SIRAYLA_YIL_DEVREDILDI` (16) | 409 `vat-sequence-closed` | YENİ (RED_KOD_ESLEME) — ancak devredilmiş yıl gerekir → ÖLÇÜLEMEDİ (devir uygulanmıyor; s165'te bu kol yoksa hiç doğmaz) |
| `KILIDI_AC_DUZELTME_FISI` + `adimlar` (15 dar, 17 adım dizisi) | 409 `rule-diff-correction-active` (ledger.mjs; `ileti.neYapmali` Türkçe adım dizisi) | Kod: var olan eşleme. `adimlar`: YENİ — programın `neYapmali` cümleleri kalıpla `{adim: kilidi_geri_al, tarih}` / `{…, once: K}` / `{ters_kaydet, fis, tarih}` / `{kilidi_kaldir}` / `{kural_farki_duzelt}`'e çevrilir; çevrilemeyen cümle → ÖLÇÜLEMEDİ satırı (sessiz atlama yok) |
| `DEVIR_KURAL_FARKI_YENI_YIL` + `adimlar` (17) | ön denetim `kural-farki-fis-yeni-yilda` / `kural-farki-kilit` (madde `neYapmali`) | aynı çevirici (devir red kaydında `aylar` ile birlikte gelebilir) |
| `POS_IADE_ASIMI` (15; 18: devirli dosyada arşiv de sayılır) | 409 `pos-refund-exceeds` | SE2'de var; devirli kol ÖLÇÜLEMEDİ (devir uygulanmıyor) |
| GÖ kodları (`GIDER_TURU_YOK`, `GIDER_ODEMESI_*`, `DONEM_KILITLI` / `DEVIR_ONCESI` / `CEK_SENET`) (15) | yok | U GÖ (SE2) |

### 0.3 Rapor alanları

| Kâhin | Program | Eşleme |
|---|---|---|
| `kural_farki_onerisi` → `yok` / `fazla_fis {fis}` / `yeni_fis {fark}` / `fark_fisi` (16; s169, s178d, s183a, s183b) | `GET /api/admin/ledger/rule-diff-correction` (`code`, `lines`, `vouchers`) | YENİ: `code = rule-diff-over` → `fazla_fis` (fiş = `vouchers[].id` → kâhin fiş kimliği); satır var + etkin fiş yok → `yeni_fis` (fark = satırların hesap[/cari] başına borç − alacak); satır var + etkin fiş var → `fark_fisi`; satır yok ve fazla değil → `yok`. `rule-diff-own-year` kâhinde karşılığı belirsiz → çıkarsa sınıflanır |
| Devir Raporu `bilgi` `ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS` (16) | ön denetim uyarısı `onceki-yil-kdv-mahsubu` | 0.2'de |
| `acik_kalemler` devirli `iade:<belge>` (işaretli; `devir_net`'e katılmaz) (17) | devir ön izlemesinin kalem listesi (planın cari kalemleri) | Devir anındaki (ön izleme) kalem listesinde ölçülür (devir_karsilastir); devirden SONRAKİ dosyada ÖLÇÜLEMEDİ (0.4) |
| `acik_kalemler` / `gecikmis` `odeme:<iade id>` (18; kilitli dönemde bağlı POS tahsilatının kilitten sonraki iadesi) | Cari ekstre / açık kalem okuması (sürücünün var olan `acik_kalemler` yolu) | Kilitli (devirsiz) kolu var olan okumayla ölçülür; kalem kimliği programın iade satırının kimliği → olay eşlemesi |
| `gecikmis` detay `mahsup:<kimlik>` (17) | var olan gecikmiş okuması | Kimlik eşlemesi `mahsup` olayının program kimliğinden |
| `susmalar` KD3-1a (değer `None`), İ16-13-gecikmis, İ16-10 (16 / 17) | — | Karşılaştırılmaz (SUSMA); sürücünün susma listesine kural adları eklenir |
| Mutabakat 'Kilit Günündeki Cari Bakiyeleri' (party:accounts-at-lock; KTB) | `GET /api/workspace/ledger/integrity` | Kâhin modellemiyor (KC-38'e girmez) → ÖLÇÜLEMEDİ; kâhinin `mutabakat_testi` beklentisiyle çakışırsa S7B1-B = C (BİLİNEN SINIR) etiketiyle R |
| Nakit Akış yetkisiz göz (KTB TUR 11) | Nakit Akış raporu | Kâhinin dilinde rapor yok → ÖLÇÜLEMEDİ |
| Mahsupsuz ay iletisinin iki adımlı 'ne yapmalı'sı (KTB) | ön denetim `neYapmali` | Kâhin metni karşılaştırmaz → DEVİR NEDEN DURDU bölümünde AYNEN listelenir (§7) |

### 0.4 BAŞ MİMAR KARARI GEREKİYOR (eşleme sırasında bulundu)
1. **Devrin UYGULANMASI sürücüde yok.** Sürücü (bakım 6'dan beri) yalnız ön izleme koşuyor ve kabul edilen devirde senaryoyu kapatıyor; devirden sonraki olaylar 'D4-*' bekleyen etiketiyle U sayılıyor ("henüz koda girmemiş"). Program artık devri uyguluyor (`/api/admin/devir/uygula`, `/geri-al`, `/yenile`, arşiv oturumu) — bu U'lar ESKİ etiket. Eşlemek: uygulama + dosya takası sonrası yeni yıl / arşiv okumaları + Devri Yenile oturumu + Geri Al = AYRI ve büyük sürücü bakımı (devirli 69 senaryonun devir-sonrası kısmı; bakım 16–18'in `cakismalar`, `KDV_SIRAYLA_YIL_DEVREDILDI`, devirli `iade:` / `odeme:` kalemleri, POS_IADE_ASIMI'nın arşiv kolu buna bağlı). Bu bakımda YAPILMADI; U etiketi raporda 'BEKLEYEN — sürücü devir uygulaması (sonraki sürücü bakımı)' diye okunmalı. Öneri: birleşik düzeltme turundan sonra ayrı sürücü bakımı (devir yeri ajanı), kâhin karşılaştırmasının devir-sonrası yarısı için.
2. **`donem_kilidi_ac {yedekten: true}` (s169)** eski sürüm (v2.5.1) koduyla üretilmiş veri ister; sürücüde olay ortasında eski sürüm yok → ÖLÇÜLEMEDİ.

### 0.5 Bu bakımda eklenen / değişen eşlemeler (kod yazılırken; commit 234826613, 7c0f12e93)

| Kâhin | Program ucu | Sürücüdeki eşleme | Kanıt |
|---|---|---|---|
| `kdv_sirayla_mahsup` | `POST tax/vat-offset/sequential {year: yıl(bugün) − 1}` | 0.1'deki gibi; `vat-sequence-closed` ↔ `KDV_SIRAYLA_YIL_DEVREDILDI` | s165 koşu hatası kalktı, devir geçiyor; öz denetim `olayatla_sirayla` KIRMIZI |
| `tahsilat {kaynak: kayit / stok, yol: pos}` | kayıt: `cases/:key/payments` Kart + posId; stok: `stock/:id/moves` peşin Kart + posId (carisiz) | yol metni 'kayıt kartı › Tahsilat (Kart = POS)' / 'Stok › Çıkış (Satış, Peşin Kart = POS)' | s187a 103 / 103 AYNI; öz denetim `olayatla_kaynakpos` KIRMIZI |
| devir reddi `aylar` | ön denetim `kdv-mahsup-yapilmamis` / `kdv-mahsup-sonrasi-degisti` `ayrinti[].ay` | DEVIR_KOD → `DEVIR_KDV_MAHSUBU`; ay listesi ayrı karşılaştırılır (`AYLAR_FARKLI`) | s04 / s130 / s163 TAM AYNI; öz denetim `kdvaylar` KIRMIZI |
| `duzenle` hedefi `satis_iade_faturasi` / `alis_iade_faturasi` | `POST invoices/:id/edit {kind, originalId, issueDate, lines, force: true}` (iade satırları tek yardımcıda `iadeSatirlari`; `para_iadesi` → api_yok 'eşleme') | yol 'iade kartı › Düzenle (…)'; Düzenle tarihi ileri alıyorsa saat o güne | s175 / s177a / s177b uygulandı; öz denetim `olayatla_iadeduzen` KIRMIZI |
| `donem_kilidi_ac {yedekten: true}` | — | `yedekten` bu olayda SON_YEDEK sınırını ÇEKMEZ (kâhin README 85: alan yalnız kaynak olayının). Önce s169'un Kural Farkı fişi v2.4.9'da 404 alıyordu | s169 4 AYNI; olay 6 ÖLÇÜLEMEDİ (aşağıda) |
| N13 (devir planı) | `newYear.digerAltDefter` | N13 karşılaştırmasına programın diğer alt defter kalemleri katılır | s187a 336,90 / 519 kapandı; öz denetim `altdefter` KIRMIZI |
| programın atladığı Excel satırları (v2.4.9 aynı ad) | devir ön izlemesi `atlandi` olayı | kâhin kopyasından atlanan satır çıkarılır (s181a) | öz denetim `atlandi` KIRMIZI |
| açık iade kalemi `iade:<belge>` | ön izleme kalem açıklaması 'Devir: <belge no> … İade (<tarih>)' | tür 'iade' + açıklamadaki belge no | s176a T1 AYNI; öz denetim `iadekalem` KIRMIZI |
| gerileme aracı | — | sırasız dizi, `chqcol-` / `ev-` kimliği; devir ön izlemesinin `zamanlama` alanı (ms) dışarıda | 10 FARKLI (aşağıda) |

## 3. SONUÇ TABLOSU

Sınıf sayıları kos.mjs'nin son satırından (rapor + red + adım düzeyi birlikte). s7-c = ana oturumun 7. adım koşusu, iki dilim TOPLAMI.

| Koşu | AYNI | U | P | K | R | SINIFLANMADI | ÖLÇÜLEMEDİ | SUSMA | red farkı (sınıfsız) | uygulanamayan (sınıfsız) | sınıfsız adım | koşu hatası | `# tests / pass / fail / skipped` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| s7-c (iki dilim toplamı) | 22.334 | 1.022 | 18 | 94 | 2 | 496 | 472 | 22 | 26 | 16 | 42 | 2 | — |
| sur8-taban-UTC (taban sürücü) | 11.167 | 511 | 9 | 47 | 1 | 248 | 236 | 11 | 13 | 8 | 21 | 1 | 12273 / 11678 / 348 / 247 |
| sur8-taban-Istanbul | 11.167 | 511 | 9 | 47 | 1 | 248 | 236 | 11 | 13 | 8 | 21 | 1 | 12273 / 11678 / 348 / 247 |
| sur8-yeni1-UTC (yeni sürücü, eski kurallar) | 11.324 | 511 | 9 | 47 | 1 | 172 | 235 | 11 | 7 | 4 | 21 | 0 | 12342 / 11835 / 261 / 246 |
| **sur8-son-UTC** (yeni sürücü + yeni kurallar; sürücü commit 39e9e67f2) | **11.324** | **511** | **26** | **93** | **3** | **0** | **353** | **11** | **0** | **0** | **0** | **0** | 12321 / 11835 / 122 / 364 |
| **sur8-son-Europe-Istanbul** | **11.324** | **511** | **26** | **93** | **3** | **0** | **353** | **11** | **0** | **0** | **0** | **0** | 12321 / 11835 / 122 / 364 |

Taban → son (her dilim): AYNI +157 (yeni eşlemeler: s04 / s130 / s163 / s165 / s175 / s177a / s177b / s187a / s187b / s169 / s176a T1 / s181a C1); SINIFLANMADI −248; P +17 (s174a 16 + s188 1); K +46 (s176 hijyen 44 (40 rapor + 2 red + 2 uygulanamayan), S-KSEML-1 s138b / s149c redleri 2); R +2 (s67); ÖLÇÜLEMEDİ +117 (aşağıda §11); red / uygulanamayan / adım sınıfsızı 13 / 8 / 21 → 0; koşu hatası 1 → 0. Taban iki dilim toplamı = s7-c (TAM). `# tests` değişimi: yeni kurallar 'fail'leri sınıflı satıra (skip) çevirir; testler kâhin ↔ program satırları olduğu için sayı sınıflamayla oynar, kapsam düşmedi (AYNI arttı).

Bekleyen kural kimlikleri (U; son-UTC, İstanbul BİREBİR aynı): Gider Ödemesi (GÖ) 7 senaryo / 266 satır · D4-YENI-YIL-KAYIT 39 / 255 · D4-YENI-YIL-RAPOR 72 / 223 · Ç5-C 28 / 127 · GÖRÜNÜM-YOK (açık kalemler) 49 / 96 · D4-ARSIV 27 / 48 · D4-YENI-YIL-BILANCO 34 / 37 · 2.5.1-Ç7b-B1 5 / 20 · D4-DEVRI-YENILE 8 / 11 · D4-IKINCI-DEVIR 6 / 11 · D4-YENI-YIL-HATIRLATMA 3 / 5 · D4-DEVIR-TABANI 1 / 4 · D4-CARI-TURU 2 / 4 · D4-DEVRI-GERI-AL 3 / 3 · D4-KILITLI-DONEM 1 / 1 · D4-DEFTER-TURU 1 / 1 · GÖRÜNÜM-YOK (kilit bağ notu) 1 / 1 · D4-M2 · Ç5-(2) · Ç5-(3) · Ç5-B1 · Ç5-S8 (birer). U toplamı 511 tabanla AYNI. **D4-* etiketleri ESKİ** (program devri uyguluyor) — 0.4 (1).

## 4. P (YENİ önce)

1. **YENİ — s188-b18-mahsuptan-sonra-degisen-ay** (red #7 devir d1; kural `P-YENİ (S-DKD2-2 = A — okuyucu bağı yok)`). Kâhin: `DEVIR_KDV_MAHSUBU {aylar: ['2026-12']}`; program: ön izleme GEÇİYOR. EN KÜÇÜK YENİDEN ÜRETİM (senaryonun olay 3–7'si): 05.12 satış faturası → Aralık 2026 KDV mahsubu → 28.12 satış faturası (Aralık mahsuptan sonra değişti) → devir K = 31.12.2026: program durmuyor, `kdv-mahsup-sonrasi-degisti` maddesi çıkmıyor. DOĞDUĞU YER (ders 6): kural t252-s7-oncesi'nde YOK; KTA-2 (bfa7d0816) `server/lib/devir/preflight.mjs` 450–456'da `facts.kdvMahsupSonrasi`'yı okuyup iletiyi yazıyor, ama bu olguyu üreten yer yok — `grep -rn -E "kdvMahsupSonrasiAylar\(|kdvMahsupSonrasi\s*[:=]" server client` boş (yardımcı `kdvMahsupSonrasiAylar` dışa açık, çağıran yok). Kod yorumu da 'olgu yoksa (okuyucu vermiyorsa) madde çıkmaz' diyor. Sonuç: S-DKD2-2 = A kuralı canlı ön izlemede ÇALIŞMIYOR → **BİRLEŞİK DÜZELTME TURUNA**. Örtüşme: yok (BM-D82 ayrı aile).
2. **P ADAYI — s174a-b17-kilitsiz-iade-devirli** (16 satır, devir ve devir@sadece_bakiye; kural `P-ADAY (devir planı K sonrası kilitsiz iade)`). Senaryo (İ17-2): F1 90.000 (kart KF 3 × 30.000, vade 02-01 / 03-01 / 04-01), 10.12'de 30.000 tahsil, F2 20.000 (vade 05.01), **K'den sonra 03.01.2027 I1 30.000 iade (F1'e)**, 04.01 5.000 tahsilat, devir K = 31.12.2026 (bugün 10.01). Kâhin: K anının resmi — kart KF [03-01 30.000, 04-01 30.000], cari net 60.000, açık kalem yalnız F2. Program: kart KF [04-01 30.000] + **F1 ayrı açık kalem 30.000 (vade 04-01)**, cari net 30.000, 'Borç Toplamı' 60.000 (kâhin 90.000); ekstre sonu iki yanda 80.000 (toplam TUTUYOR). Yani K'den sonraki iade karta K planında düşülüyor, düşülen tutar ayrı açık kalem olarak geri ekleniyor. DOĞDUĞU YER: 67b4de43 (bakım 7 tabanı) ve t252-s7-oncesi'nde AYNI 16 satır → 7. adım getirmedi; daha eski (D4 / KTA ailesi). Örtüşme: BM-D82 (kilit yokken yazılan iadenin belgesi açık görünmüyor) ile AYNI aile DEĞİL (orada bakiye doğru, belge görünümü eksik; burada K planına K sonrası kayıt giriyor). S-KTA2-1 = B (2.5.1'in kilitli iadesi) ile ilgisiz (burada kilit yok). → **BİRLEŞİK DÜZELTME TURUNA**; düzeltme turu planı (İ17-2 'devirli = devirsiz') okur, plan susarsa ders 43 sorusu olur (iki seçenek: A — K planı K anının resmidir, sonraki iade yeni yılda kartı küçültür (kâhin); B — program bugünkü gibi; öneri A, planın cümlesiyle).
3. Bilinen P (tabanla aynı, ÖRTÜŞME): `EKSİK YOL (atanmamış)` s82 red #36 ve kimliksiz uygulanamayan 8 (s14 1, s81 3, s82 1, s94 1, s103 2) — taksit kartı bağının tek kayıt düzeltmesi (S44 = A / S79 = A, bağ düzeltmesi kabul) programda yok. Yeni değil.

## 5. K

1. **S-KSEML-1 = A (kâhin bakımı)** — 49 satır: s138a (10 + red), s149a / s149b (16 + red), s159 (1 + red) tabanda vardı; bu bakımda eklenen: **s138b red #5 mahsup** ve **s149c red #4 mahsup** (kâhin kabul, program aynı kuralın reddi; 'eski kayıtla mahsup' ailesi — kâhinin bakımı bekliyor).
2. **s176a / s176b — senaryo hijyeni** (44 satır: s176a 40 rapor + red satis_faturasi #4; s176b red #4; ikisinde olay satis_iade_faturasi #6 uygulanamayan): senaryo alış iadesini satış serisinden numaralıyor → programda S1 (11.10) giden seride kronoloji 400 alıyor; kâhin bunu kabul ediyor. Program kuralı doğru (giden seri kronolojisi), senaryo düzeltilmeli → kâhin bakımına.

## 6. R / KULLANICIYA SORULMALI

1. **s67-s19-kilit-ilerletme g2b / g2c** (gecikmiş C2: program 0 · kâhin 10.000) — R `KÂHİN BAKIMI (S-T4-1-K = A; BM-KC35-1 (2))`. 67b4de43'te ve t252-s7-oncesi'nde AYNI fark → kilit paketi (kilit tur 3); s73 g2b ile aynı kök: BM-SUR7-2 (3) / BM-KLDK-0 (5) 'program kararla uyumlu, bulgu değil'. Kâhinin Y11 / Y12 'yazıldığı anın kilidi' okuması bağlar için güncel kilide çevrilmedi (BM-KC35-1 (2)) → kâhin bakımı. Yeni soru DEĞİL.
2. `SORU R-7-1` s141 red (tabanda vardı; açık soru değil, kayıtlı).
3. KULLANICIYA SORULMALI: bu bakımda YENİ soru YOK. s174a plan susarsa düzeltme turunda soru olur (§4.2).

ÖRTÜŞME LİSTESİ (bilinen bulgularla): s67 g2b / g2c ↔ s73 g2b (BM-SUR7-2 (3)); s174a ↔ BM-D82 DEĞİL (ayrı aile); s181a / s181b Ş12 farkı ↔ S7B1-B = C (BİLİNEN SINIR: ters sıralı Excel kartında ödenmiş kısım cari tarafta yükleme gününde) — Ş12'nin ÖLÇÜLEMEDİ satırları bu sınırla aynı aileden; s186 POS iadesi ↔ KS38-2 = B (program değişmez); s169 olay 6 ↔ S-KLDK-1 = A.

## 7. BEKLEYEN KURALLAR

Yalnız U kimlikleri (§3 listesi). Yeni bekleyen kural açılmadı. 'D4-*' öneki 'henüz koda girmemiş' diyor ama program devri uyguluyor → bu U'lar sürücü eksiği (0.4 (1)), program eksiği değil. Gider Ödemesi (GÖ) ve Ç5-C kullanıcı kararıyla sonraki sürümde.

## 8. DEVİR NEDEN DURDU / EKSİK İLETİ

Kaynak: son koşunun devir ön izleme durdurma maddeleri (araç: not defteri durdu.py; UTC). Bütün kodlarda `baslik / neOldu / neden / neYapmali / nereye / metin` DOLU; iç kod ya da İngilizce ileti GÖRÜLMEDİ. Görülen kodlar: `kdv-mahsup-yapilmamis` (8 kez; tabanda 10 — s165 artık Sırayla Mahsup Et'le geçiyor), `acilis-olabilir` (4), `kural-farki` (6), `kural-farki-kilit` (10), `kural-farki-fis-yeni-yilda` (6). AYNEN örnekler:

- `kdv-mahsup-yapilmamis` (s04): "Mayıs 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 0,00 TL, İndirilecek KDV 800,00 TL). Devredilen yılın günleri yeni yıl dosyasında kapalıdır; mahsup fişi devirden sonra yazılamaz ve devreden KDV yeni yıla geçmez, bu yüzden devir duruyor. Yapılacaklar: (1) Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Mayıs 2026'yı mahsup edin, sonra devri yeniden başlatın. (2) Ya da Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın. Gidilecek yer: Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur. Verileriniz değişmedi." — KTB'nin iki adımlı 'ne yapmalı'sı VAR.
- `acilis-olabilir` (s124a): "31.12.2026 ve öncesi tarihli 1 kayıt \"Açılış Olabilir\" listesinde onay bekliyor. Bu kayıtların açılış mı olağan hareket mi olduğu devirden sonra yalnız Devri Yenile ile değiştirilebilir. Yapılacaklar: (1) Yönetim › Sistem › Açılış Olabilir Kayıtlar'ı açın. (2) Her kaydı onaylayın ya da reddedin. (3) Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın. Gidilecek yer: Yönetim › Sistem › Açılış Olabilir Kayıtlar."
- `kural-farki` (s125): "Kilitli dönemde (31.03.2026 ve öncesi) 1 kayıtta düzeltilmemiş Kural Değişikliği Farkı var; Kural Farkı Düzeltme Fişi'nin yazacağı tutar 3.000,00 TL (519 Eşleştirilecek Açılış Bakiyeleri alacak 3.000,00 TL ve 602 Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları) borç 3.000,00 TL). Kilitli dönemin defteri eski kuralla donmuş; fark düzeltilmeden devredilirse arşivin kapanışı güncel kuralla tutmaz. Yapılacaklar: (1) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'ni açın. (2) Ön izlemedeki fişi kaydedin (tarihi 01.04.2026). (3) Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın. Gidilecek yer: Yönetim › Sistem › Kural Farkı Düzeltme Fişi."
- `kural-farki-kilit` (s139a, başlık 'Kural Farkı Eski Yılda Düzeltilmeli'): "Dönem Kilidi 31.12.2026 gününde; kilitli dönemde (31.12.2026 ve öncesi) 1 kayıtta Kural Değişikliği Farkı var ve Kural Farkı Düzeltme Fişi kilit yüzünden 01.01.2027 tarihine, yani yeni yıla düşüyor (bugünkü fiş: 519 Eşleştirilecek Açılış Bakiyeleri alacak 3.000,00 TL ve 681 Önceki Dönem Gider ve Zararları borç 3.000,00 TL). Fark 2026 ve öncesindeki kayıtlara ait; fiş yeni yılda yazılırsa 2026 yılının kârı yanlış devreder. Fiş 2026 içinde yazılınca 2026 yılının dönem sonucu 3.000,00 TL azalır." + 4 adım (kilidi 30.12.2026'ya geri al → fişi kaydet (31.12.2026) → kilidi yeniden 31.12.2026 → Ön İzleme).
- `kural-farki-fis-yeni-yilda` (s139a, başlık 'Kural Farkı Fişi Yeni Yılda'): "Kural Farkı Düzeltme Fişi Fiş 2027-000001 (01.01.2027, 3.000,00 TL) yeni yılın içinde yazılmış; düzelttiği fark 2026 ve öncesindeki kayıtlara ait. Fark ait olduğu yılda olmalı; fiş yeni yılda kalırsa 2026 yılının kârı yanlış devreder." + 5 adım (Ters Kaydet → kilit 30.12 → fiş → kilit 31.12 → Ön İzleme).

**EKSİK İLETİ**: (1) `kdv-mahsup-sonrasi-degisti` ('mahsuptan sonra değişen ay') HİÇBİR senaryoda çıkmıyor — iletinin metni kodda var (`kdvMahsupSonrasiIletisi`) ama olgu üretilmediği için kullanıcı devrin neden durması gerektiğini görmüyor; devir durmadan geçiyor (s188, §4.1). (2) DÜŞÜK (görünüm): 'kural-farki-fis-yeni-yilda' cümlesinde 'Kural Farkı Düzeltme Fişi **Fiş** 2027-000001' — 'Fiş' sözcüğü yineleniyor (fiş adı 'Fiş 2027-000001' biçiminde geliyor) → 2.5.1'E (20.11 kuralı) / SONRAKİ SÜRÜME. Başka eksik alan yok.

## 9. ÖZ DENETİM

`devir_oz_denetim.py --kok <ağaç> --cikti <koşu> --tz <dilim>` (programın girdisini bellekte bozar, karşılaştırıcı KIRMIZI vermeli): **UTC 20 / 20 KIRMIZI** (`# tests 20 pass 20 fail 0`), İstanbul **20 / 20 KIRMIZI** (`# tests 20 pass 20 fail 0`; aynı bozmalar, aynı senaryolar). Eski 13: vade, isaret, sira (s22), aktarim (s47), kart (s127), ondenetim (s124a), redkod (s139a), olayatla (s143a), olayatla_kilit (s139b), olayatla_kapanis (s143b), kayitgunu (s140), poskod (s161), olayatla_go (gp01). YENİ 7 (her yeni eşleme için; commit 44fa7a96f, iadekalem 28da218d0): kdvaylar (s04, s163: devir reddinin `aylar`ına '1999-01'), olayatla_sirayla (s165), olayatla_kaynakpos (s187a / s187b), olayatla_iadeduzen (s177a / s175), iadekalem (s176a / s176b: iade kaleminin belge no'su tanınmaz → kırmızı 40 → 42), altdefter (s187a: `digerAltDefter` boşaltılır → 0 → 6), atlandi (s181a / s181b: 'atlandi' → 'yapildi' → 0 → 19). İlk koşuda iadekalem 'UYGULANAMADI' (süzgeç alacak yönlü kalem arıyordu; s176a'nın iade kalemi borç yönlü, rol 'odeme') → süzgeç açıklamadaki 'İade (' ile düzeltildi, yeniden koşuda KIRMIZI. Koşuların içindeki `--boz` öz denetimi: 'öz denetim bozuk 0' (iki dilim).

## 10. GERİLEME (taban sürücü t252-s7-d ↔ yeni sürücü, AYNI program)

`gerileme.py <taban> <son> <dilim>`: UTC 226 koşu — BİREBİR 216 (bir kısmı 'yalnız sıra': devir planı dizilerinin sırası, FARK sayılmaz), FARKLI 10; İstanbul aynı: BİREBİR 216, FARKLI 10 — UTC'dekiyle aynı 10 senaryo, aynı fark sayıları. FARKLI 10'un hepsi yeni eşlemenin beklenen sonucu (yeni1 ↔ son listesi de AYNI):
- s04, s130, s163: yalnız devir reddine eklenen `aylar` alanı (['2026-05'] / ['2026-11'] / ['2026-12']).
- s165: Sırayla Mahsup Et uygulandı → devir geçiyor (531 fark; taban sürücüde koşu hatasıydı).
- s169: `yedekten` kilit açma sınırı çekmiyor → eski sürüm geçişi olay 6 → 2; Mutabakat 'ledger:rule-diff:1' uyarısı (senaryonun konusu fazla fiş — beklenen).
- s175, s177a, s177b: iade Düzenle'si uygulandı.
- s187a, s187b: kaynaklı POS tahsilatı uygulandı.
Taban gerileme ilk koşusunda 100 FARKLI görüldü — hepsi devir ön izlemesinin `zamanlama` (ms) alanı; araç bu alanı dışarıda bırakacak şekilde düzeltildi (28da218d0), sonra 10.

## 11. ÖLÇÜLEMEDİ (353 / dilim; tabanda 236)

Yeni elle sınıflar (siniflama.json `sur8_252`, 125 kural; her biri kanıtlı):
- **OLC-S12-V249-EXCEL / KÂHİN SINIRI Ş12** (s170a, s181a / s181b, s183a / s183b): v2.4.9'da Excel'den yüklenmiş kartların eski kural (519 / 602) adım farkı ve mizan / son ana satırları — eski sürüm verisi kâhinin Ş12 sınırında. **BAŞ MİMAR KARARI GEREKİYOR**: Ş12'nin yeniden ele alınması (S7B1-B = C ile aynı aile).
- **OLC-V249-AYNI-AD-ATLANDI** (s181a / s181b olay taksit_excel 1): v2.4.9 aynı adlı satırı atlıyor; kâhin yüklüyor.
- **OLC-KALEMSIZ-IADE-3-ONDALIK / EŞLEME SINIRI (kalemsiz iade)** (s186a / s186b): kâhinin kalemsiz iadesi programda satırla yazılıyor, matrah 3. ondalıkta yuvarlanıyor → adım / mizan / devir kuruş farkı. Kâhin bakımına (iade matrahı).
- **OLC-POS-IADE-ADIM** (s144, s179b, s187b, s190b): POS iadesinin adım farkı ve gün ilerlemesi (POS valör günü) — kâhin adımı ayrı gün yazıyor.
- **OLC-S169-KILIT-YEDEKTEN / KÂHİN DİLİ (yedekten kilit açma)** (s169 red #6 donem_kilidi_ac): kâhin Kilidi Kaldır'ı kabul ediyor, program `rule-diff-correction-active` (S-KLDK-1 = A gereği düğme pasif). Dilde 'yedekten kilit açma'nın anlamı tanımsız → kâhin bakımı.
- Tabandan sürenler: OLC-R7-SAAT-K-SONRASI, OLC-S110-KART-ACILISSIZ, OLC-S87 / S92 eski sürüm, SÜRÜCÜ-YOLU (açık cariye açılış), rastgele senaryoların devir-sonrası ölçülemeyenleri.
- Mutabakat 'Kilit Günündeki Cari Bakiyeleri' (party:accounts-at-lock): kâhin modellemiyor; hiçbir senaryoda kırmızı çıkmadı.

## 12. DOĞRULANMADI

- s174a'nın programdaki kök nedeni (hangi plan adımının K sonrası iadeyi aldığı) — sürücü program kodunu düzeltmez; yalnız doğduğu sürüm aralığı ölçüldü.
- s188 için 'olgu üretilseydi iletinin cümlesi ne olurdu' — üretilmediği için okunamadı.

## 13. DENENMEYEN

- Nakit Akış yetkisiz göz (KTB TUR 11): kâhinin dilinde rapor yok.
- Devirden SONRAKİ olaylar (devir uygulaması, Devri Yenile oturumu `cakismalar`, Devri Geri Al, devredilmiş yılda Sırayla Mahsup (`KDV_SIRAYLA_YIL_DEVREDILDI`), devirli dosyada POS_IADE_ASIMI'nın arşiv kolu, devirli `iade:` / `odeme:` kalemleri): sürücü devri UYGULAMIYOR (0.4 (1)).
- Tam `npm test`, e2e: görev dışı (ana oturum / CI).

## 14. SONRAKİ SÜRÜME (2.5.1'E — 20.11 kuralı)

- 'Kural Farkı Düzeltme Fişi Fiş …' sözcük yinelemesi (görünüm, DÜŞÜK).
- Sürücünün devir UYGULAMASI eşlemesi (ayrı sürücü bakımı; 0.4 (1)) — kâhin karşılaştırmasının devir-sonrası yarısı.

## 15. KÂHİN BAKIMINA GİRDİ

1. s176a / s176b senaryo hijyeni: alış iadesi giden seride numaralanmasın (K).
2. s169: `donem_kilidi_ac {yedekten: true}`'nun anlamı (eski sürümde yapılmış kilit açma) + S-KLDK-1 = A'ya göre Kilidi Kaldır'ın reddi.
3. Ş12 sınırı (v2.4.9 Excel kartları; s170a / s181 / s183) — baş mimar kararından sonra.
4. S-T4-1-K = A: Y11 / Y12 'yazıldığı anın kilidi' okumasının bağlar için güncel kilide çevrilmesi (s67 g2b / g2c; BM-KC35-1 (2)).
5. s186: kalemsiz iadenin matrah yuvarlaması (3. ondalık).
6. S-KSEML-1 = A ailesine s138b / s149c mahsup redleri.

## 16. BİRLEŞİK DÜZELTME TURUNA

1. **s188** (YENİ P): `facts.kdvMahsupSonrasi` olgusunun üreticisi (KDV ekranının 'Mahsuptan Sonra Değişti' ölçüsüyle aynı; `kdvMahsupSonrasiAylar` yardımcısı hazır, çağıran yok). Kabul: s188 d1 ön izlemesi `kdv-mahsup-sonrasi-degisti` ile durur, `ayrinti[].ay` = ['2026-12'], d2 (mahsup geri alınıp yeniden yapılınca) geçer.
2. **s174a** (P ADAYI): K'den sonra yazılmış kilitsiz iadenin devir planına (K anı) girmemesi; kabul: kart KF [03-01 30.000, 04-01 30.000], F1 ayrı açık kalem YOK, cari net 60.000.

## 17. COMMIT LİSTESİ (claude/ajan-252-sur8; taban c319431b4)

- b26254a6e sur8 rapor: son UTC koşusu (SINIFLANMADI 0), öz denetim 20/20, gerileme 10 açıklanmış; SÜREN KOŞU İstanbul
- 28da218d0 test(sur8): öz denetim iadekalem bozması iade kalemini hedefler; gerileme zamanlamayı dışarıda bırakır
- 39e9e67f2 sürücü bakımı 8: dar elle sınıflar (s188 P yeni, s174a P aday, s67 R, s138b / s149c / s176 K, Ş12 / v2.4.9 aynı ad / kalemsiz iade / POS iadesi adımı / s169 ÖLÇÜLEMEDİ)
- 44fa7a96f sürücü bakımı 8: yeni eşlemelere öz denetim bozmaları (kdvaylar, olayatla_sirayla / _kaynakpos / _iadeduzen, iadekalem, altdefter, atlandi)
- 95d1c37be sur8 taslak: değişiklik 2, doğduğu yer ölçümleri, süren koşu yeni1-UTC
- 7c0f12e93 sürücü bakımı 8: iade Düzenle eşlemesi, kilit açmadaki yedekten sınırı, N13 alt defter
- 234826613 Sürücü bakımı 8: taban İstanbul tam; eşleme kodu 1 (Sırayla Mahsup Et, kaynaklı POS, KDV devir kodları, atlanan Excel, iade kalemi, gerileme sırası)
- 7c542df36 Sürücü bakımı 8: SÜREN KOŞU taban İstanbul
- 18994d364 Sürücü bakımı 8 (sürdürme): taban UTC koşusu tam — SÜREN KOŞU satırı sonuçla değişti
- 171fdf1d2 Sürücü bakımı 8: eşleme tablosu eki (bakım 15–18 ↔ program; koddan önce)
- f3d0567c2 Sürücü bakımı 8: rapor taslağı başladı (SÜREN KOŞU: taban UTC)
- (son) sur8 rapor: son hâli — iki dilim tam, kanıt; bu commit dal ucudur

## 18. DAL UCU

`git ls-remote origin claude/ajan-252-sur8` son gönderimden sonra okunur ve devir iletisine yazılır; bu dosyanın girdiği commit dal ucudur (bir commit kendi kimliğini içeremez).

## 19. YENİDEN KOŞU KOMUTLARI (ağaç = dal ucu; not defteri /root/destek-ortam/sur8)

```
ORTAK='HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/sur8/kanit TMPDIR=/root/destek-ortam/sur8/tmp bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1700'
# tam koşu (dilim başına ~6–9 dk)
$ORTAK node tools/kanit.mjs kos sur8-son-UTC -- node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --tz UTC --cikti /root/destek-ortam/sur8/cikti/son-UTC --veri /root/destek-ortam/sur8/tmp/veri-son-UTC --paralel 2
$ORTAK node tools/kanit.mjs kos sur8-son-Europe-Istanbul -- node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --tz Europe/Istanbul --cikti /root/destek-ortam/sur8/cikti/son-Europe-Istanbul --veri /root/destek-ortam/sur8/tmp/veri-son-Europe-Istanbul --paralel 2
# öz denetim / gerileme
python3 -I test/bagimsiz/muhasebe-surucu/devir_oz_denetim.py --kok $PWD --cikti /root/destek-ortam/sur8/cikti/son-UTC --tz UTC
python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py /root/destek-ortam/sur8/cikti/taban-UTC /root/destek-ortam/sur8/cikti/son-UTC UTC
# tek senaryo (ör. s188)
$ORTAK node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo s188-b18-mahsuptan-sonra-degisen-ay --tz UTC --cikti /root/destek-ortam/sur8/cikti/tek --veri /root/destek-ortam/sur8/tmp/veri-tek
# doğduğu yer: eski kod ayrı kopyada (git archive -o <tar> <rev> server client package.json test/helpers.mjs test/fixtures; tar -x; node_modules bağı) + --program <klasör>
```

## KABUL

- A `git diff --stat t252-s7-d -- test/bagimsiz/muhasebe test/bagimsiz/cari` BOŞ. B `git diff --stat t252-s7-d -- server client tools package.json .github` BOŞ. C öz denetim 20 / 20 KIRMIZI. D gerileme: 10 FARKLI, hepsi açıklandı. E SINIFLANMADI UTC 0 · İstanbul 0.
- Kanıt: docs/kanit/2026-12-10/sur8-{taban-UTC,taban-Istanbul,yeni1-UTC,son-UTC,son-Europe-Istanbul}.{json,log} + -ozet.json; sur8-oz-*.txt, sur8-gerileme-*.txt, sur8-sinif-*.txt, sur8-durdu-UTC.txt. Son koşu sırasında `devir_karsilastir.py`'nin yalnız `boz()` işlevi değişti (iadekalem süzgeci; olağan karşılaştırmaya etkisi yok); sur8-son-UTC'nin kanit kaydındaki commit 39e9e67 bu yüzden; sur8-son-Europe-Istanbul'un b26254a (28da218d0'dan sonra yalnız rapor / kanıt dosyası değişti).

## EK — KOŞU KAYITLARI (zaman sıralı)

TABAN KOŞUSU (UTC) BİTTİ — sur8-taban-UTC: taban sürücü (değişmemiş, ağaç t252-s7-d = c319431b4, kirli 0; '+1 izlenmeyen' = önceki ajanın ağacındaki `node_modules` bağı) × 226 senaryo, komut `node test/bagimsiz/muhasebe-surucu/kos.mjs --tz UTC --cikti /root/destek-ortam/sur8/cikti/taban-UTC --veri …/tmp/veri-taban-UTC --paralel 2` (kanit.mjs kos), 16:42–16:48 UTC (368 sn); `# tests 12273 · pass 11678 · fail 348 · cancelled 0 · skipped 247`, çıkış 1. Sınıflar AYNI 11.167 · U 511 · P 9 · K 47 · R 1 · SINIFLANMADI 248 · ÖLÇÜLEMEDİ 236 · SUSMA 11 · red farkı 13 · uygulanamayan 8 · sınıfsız adım 21 · koşu hatası 1 (s165) — ana oturumun s7-c koşusunun (iki program saat dilimi toplamı) TAM YARISI (22.334 / 1.022 / 18 / 94 / 2 / 496 / 472 / 22 / 26 / 16 / 42 / 2) → TAM ve tutarlı; yeniden koşulmadı (sürdürme eki 3). 10.12 17:1x UTC'de sürdüren ajan doğruladı.

TABAN KOŞUSU (İSTANBUL) BİTTİ — sur8-taban-Istanbul: taban sürücü (ağaç /root/destek-ortam/sur8/taban-kod/agac = git worktree --detach t252-s7-d, commit c319431b4, kirli 0, '+1 izlenmeyen' = node_modules bağı) × 226 senaryo, TZ=Europe/Istanbul, 17:09:28–17:17:57 UTC (508,6 sn); `# tests 12273 · pass 11678 · fail 348 · cancelled 0 · skipped 247`, çıkış 1. Sınıflar UTC ile BİREBİR aynı sayılar: AYNI 11.167 · U 511 · P 9 · K 47 · R 1 · SINIFLANMADI 248 · ÖLÇÜLEMEDİ 236 · SUSMA 11 · red farkı 13 · uygulanamayan 8 · sınıfsız adım 21 · koşu hatası 1 (s165). İki TZ toplamı = ana oturumun s7-c sayıları (22.334 / 1.022 / 18 / 94 / 2 / 496 / 472 / 22 / 26 / 16 / 42 / 2) — TAM. Ham çıktı: /root/destek-ortam/sur8/kanit/2026-12-10/sur8-taban-Istanbul.{json,log} (depoya docs/kanit/2026-12-10/sur8-taban-*.json olarak kopyalandı).

SÜRÜCÜ DEĞİŞİKLİĞİ 1 (10.12 ~17:40 UTC; koşulmadı — yük 5,2 / 4 iken yeni koşu açılmadı, sıradaki adım): program.mjs — `kdv_sirayla_mahsup` (POST tax/vat-offset/sequential {year: bugün − 1}), kaynaklı POS tahsilatı (kayıt: cases/:key/payments Kart + posId; stok: stock/:id/moves peşin Kart + posId; carisiz), devir reddine KDV `aylar`; karsilastir.py — DEVIR_KOD'a kdv-mahsup-yapilmamis / kdv-mahsup-sonrasi-degisti → DEVIR_KDV_MAHSUBU (+ AYLAR_FARKLI), RED_KOD_ESLEME KDV_SIRAYLA_YIL_DEVREDILDI → vat-sequence-closed, Izli'de devirden sonraki Sırayla Mahsup Et'in kararı kâhinin tam koşusundan (s165 koşu hatası); devir_karsilastir.py — programın atladığı Excel satırları çıkarılmış kâhin kopyası (s181a), açık iade kalemi türü 'iade' ve açıklamadaki belge no (s176a T1); gerileme.py — sırasız dizi + ev- / chqcol- kimliği.

SÜRÜCÜ DEĞİŞİKLİĞİ 2 (10.12 ~17:25 UTC; commit 7c0f12e93): program.mjs — iade satırları tek yardımcıda (`iadeSatirlari`), iade belgesinin Düzenle'si (POST invoices/:id/edit; s175 / s177a / s177b önceden 'düzenle: satis_iade_faturasi eşlenmedi'), iade Düzenle'si tarihi ileri alıyorsa saat o güne (s175 400 date-future); `donem_kilidi_ac` üzerindeki `yedekten` eski sürüm sınırını ÇEKMEZ (README 85: alan yalnız kaynak olayının; s169'un Kural Farkı fişi v2.4.9'da 404 'Endpoint bulunamadı' alıyordu); devir_karsilastir.py — N13'te programın `digerAltDefter` kalemleri (s187a 336,90 / 519 kapandı).

HEDEFLİ KOŞULAR (UTC; sınıflama dosyası henüz değişmedi): dene1 (değişiklik 1, 16 senaryo) — s04 / s130 / s163 / s165 TAM AYNI (s165 koşu hatası kalktı), s176a T1 iade kalemi AYNI, s181a C1 satırları kalktı; dene2 (değişiklik 2) — s187a 103 / 103 AYNI, s177a / s177b 14 AYNI + 2 U (bekleyen devir), s169 4 AYNI + red farkı 1 (olay 6 Kilidi Kaldır: kâhin kabul, program ekran 'rule-diff-correction-active' — S-KLDK-1 = A gereği düğme pasif; aşağıda ÖLÇÜLEMEDİ / kâhin bakımı), s175 red farkı (date-future — değişiklik 2'nin saat ilerletmesiyle düzeldi mi tam koşuda okunur).

DOĞDUĞU YER ÖLÇÜMLERİ (ders 6; eski kod `git archive <rev> server client package.json test/helpers.mjs test/fixtures` ayrı klasörde + node_modules bağı, `--program`): s67 g2b / g2c (gecikmiş C2 program 0 · kâhin 10.000) 67b4de43 (sürücü bakımı 7 tabanı, 03.12) ve t252-s7-oncesi'nde AYNI fark → 7. adım getirmedi; kilit paketi (kilit tur 3) s73 g2b ile aynı kök (BM-SUR7-2 (3) / BM-KLDK-0 (5) 'program kararla — S-T4-1-K = A — uyumlu, bulgu değil → muhasebe kâhininin sonraki bakımına'); BM-KC35-1 (2) kâhinin 'yazıldığı anın kilidi' (Y11 / Y12) okumasının bağlar için güncel kilide çevrilmesi hâlâ yapılmadı → R (kâhin bakımı bekliyor). s174a (16 satır) 67b4de43'te ve t252-s7-oncesi'nde AYNI → 7. adım getirmedi. s188 (yeni P) t252-s7-oncesi'nde kural yok; KTA-2 (bfa7d0816) kuralı kodladı ama okuyucu bağı yok (`facts.kdvMahsupSonrasi` hiçbir yerde üretilmiyor — `git grep` bfa7d0816 yalnız preflight.mjs).

SON KOŞULAR: sur8-son-UTC 17:4x UTC bitti (çıkış 1 = sınıflı farklar 'fail' sayılır; koşu hatası 0); sur8-son-Europe-Istanbul 18:14–18:22 UTC (ölçüm kilidinde ~27 dk sırada bekledi; çıkış 1, koşu hatası 0). İki dilimin senaryo × sınıf tablosu ve DEVİR NEDEN DURDU dökümü BİREBİR aynı (diff boş).

## EK — HAZIRLIK
- Ağaç `git reset --hard t252-s7-d` → `c319431b4 sınama (yerel): 7. adım s7-d — çalışma dalı (ZIP + O2 testleri, belgeler) birleşti` (doğrulandı 16:3x UTC).
- Ortam (16:41 UTC): 4 çekirdek, yük 0,57, bellek kullanılabilir 14 GB, disk boş 22 GB.
