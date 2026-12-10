# Muhasebe sürücüsü raporu — SÜRÜCÜ BAKIMI 8 (2.5.2; kâhin bakımları 15–18 ↔ program; taban t252-s7-d = c319431b4) — TASLAK

TABAN KOŞUSU (UTC) BİTTİ — sur8-taban-UTC: taban sürücü (değişmemiş, ağaç t252-s7-d = c319431b4, kirli 0; '+1 izlenmeyen' = önceki ajanın ağacındaki `node_modules` bağı) × 226 senaryo, komut `node test/bagimsiz/muhasebe-surucu/kos.mjs --tz UTC --cikti /root/destek-ortam/sur8/cikti/taban-UTC --veri …/tmp/veri-taban-UTC --paralel 2` (kanit.mjs kos), 16:42–16:48 UTC (368 sn); `# tests 12273 · pass 11678 · fail 348 · cancelled 0 · skipped 247`, çıkış 1. Sınıflar AYNI 11.167 · U 511 · P 9 · K 47 · R 1 · SINIFLANMADI 248 · ÖLÇÜLEMEDİ 236 · SUSMA 11 · red farkı 13 · uygulanamayan 8 · sınıfsız adım 21 · koşu hatası 1 (s165) — ana oturumun s7-c koşusunun (iki program saat dilimi toplamı) TAM YARISI (22.334 / 1.022 / 18 / 94 / 2 / 496 / 472 / 22 / 26 / 16 / 42 / 2) → TAM ve tutarlı; yeniden koşulmadı (sürdürme eki 3). 10.12 17:1x UTC'de sürdüren ajan doğruladı.

TABAN KOŞUSU (İSTANBUL) BİTTİ — sur8-taban-Istanbul: taban sürücü (ağaç /root/destek-ortam/sur8/taban-kod/agac = git worktree --detach t252-s7-d, commit c319431b4, kirli 0, '+1 izlenmeyen' = node_modules bağı) × 226 senaryo, TZ=Europe/Istanbul, 17:09:28–17:17:57 UTC (508,6 sn); `# tests 12273 · pass 11678 · fail 348 · cancelled 0 · skipped 247`, çıkış 1. Sınıflar UTC ile BİREBİR aynı sayılar: AYNI 11.167 · U 511 · P 9 · K 47 · R 1 · SINIFLANMADI 248 · ÖLÇÜLEMEDİ 236 · SUSMA 11 · red farkı 13 · uygulanamayan 8 · sınıfsız adım 21 · koşu hatası 1 (s165). İki TZ toplamı = ana oturumun s7-c sayıları (22.334 / 1.022 / 18 / 94 / 2 / 496 / 472 / 22 / 26 / 16 / 42 / 2) — TAM. Ham çıktı: /root/destek-ortam/sur8/kanit/2026-12-10/sur8-taban-Istanbul.{json,log} (depoya docs/kanit/2026-12-10/sur8-taban-*.json olarak kopyalandı).

SÜRÜCÜ DEĞİŞİKLİĞİ 1 (10.12 ~17:40 UTC; koşulmadı — yük 5,2 / 4 iken yeni koşu açılmadı, sıradaki adım): program.mjs — `kdv_sirayla_mahsup` (POST tax/vat-offset/sequential {year: bugün − 1}), kaynaklı POS tahsilatı (kayıt: cases/:key/payments Kart + posId; stok: stock/:id/moves peşin Kart + posId; carisiz), devir reddine KDV `aylar`; karsilastir.py — DEVIR_KOD'a kdv-mahsup-yapilmamis / kdv-mahsup-sonrasi-degisti → DEVIR_KDV_MAHSUBU (+ AYLAR_FARKLI), RED_KOD_ESLEME KDV_SIRAYLA_YIL_DEVREDILDI → vat-sequence-closed, Izli'de devirden sonraki Sırayla Mahsup Et'in kararı kâhinin tam koşusundan (s165 koşu hatası); devir_karsilastir.py — programın atladığı Excel satırları çıkarılmış kâhin kopyası (s181a), açık iade kalemi türü 'iade' ve açıklamadaki belge no (s176a T1); gerileme.py — sırasız dizi + ev- / chqcol- kimliği.

## Hazırlık
- Ağaç `git reset --hard t252-s7-d` → `c319431b4 sınama (yerel): 7. adım s7-d — çalışma dalı (ZIP + O2 testleri, belgeler) birleşti` (doğrulandı 16:3x UTC).
- Ortam (16:41 UTC): 4 çekirdek, yük 0,57, bellek kullanılabilir 14 GB, disk boş 22 GB.

## 0. EŞLEME TABLOSU EKİ (bakım 15–18 ↔ program; KODDAN ÖNCE yazıldı)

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
