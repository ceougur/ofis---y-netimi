# DY3 — D4a TUR 10 doğrulama koşuları + TUR 6–10 birleşim ağacının tam testi

## 0. SONUÇ
TUR 10 raporunun bu görevde denetlenen her iddiası yeniden koşuyla AYNI çıktı: eski kod kırmızıları (12 / 10 / 3 iptal, nedenler birebir) ve yeni testler (25 / 25), kâhin (cari 29.777 / 29.777, defter 187 / 187, iki TZ), muhasebe sürücüsünde yalnız tabanda kalan 10 fark (sınama ağacına özgü fark 0), TUR 10 mutantları 20 / 20, kilit mutasyonu 39 yakalandı + bilinen 3 geçersiz, v2.5.1 zinciri 'SONUC AYNI' (iki TZ) ve 100 bin veride fark yalnız BİLEREK satırlarında (21 alan, iki TZ'de birebir). TUR 6–10 birleşim ağacının tam testi 796 dosya, **7.160 / 7.160 GEÇTİ** (UTC, 10 parça); TUR 10'un 7.045'inden farkı 4 yeni test dosyasıyla TAM açıklandı; komşu listesi (269 dosya) İstanbul saatinde 2.781 / 2.781. YÜKSEK ya da ORTA bulgu YOK. DÜŞÜK (test aracı): `kilit-mutasyon-251` `git archive` kopyasında T1–T9'u 'YAŞIYOR' gösteriyor — kopyada `.git` olmadığı için testleri atlanıyor (`.git`'li kopyada dokuzu iki TZ'de YAKALANDI); ve İş 5'in t9 sürücü koşusu yük altında 30 dk sınırını ~2 dk aştı (bölünmedi). DOĞRULANMADI: TUR 10 §10'un 'ÖLÇÜLEMEDİ 10 = 10' sayımının yöntemi (sürücü çıktısında karşılığı bulunamadı; TUR 10'un etkisi −4 ÖLÇÜLEMEDİ iki koşuda aynı).

SÜREN KOŞU: YOK (bütün koşular bitti; 04.12.2026 ~16:10 UTC).

## Hazırlık
| kopya | kurulum | denetim |
|---|---|---|
| `/dev/shm/dy3-sin` (SINAMA AĞACI, tam) | `worktree add -b dy3-sinama` fb6c9295e + `merge --no-ff t252-d4a11-taban` | HEAD^{tree} = b2e065d7d8014a64264d91097ea70a5e9bb18f7d (BEKLENEN — AYNI); birleşim commit'i 40d9783e2 |
| `/dev/shm/dy3-t9` (TUR 10'suz taban, seyrek) | fb6c9295e + `merge --no-ff t252-d4a9-uc` | HEAD^{tree} = 861159db4e58ad55ffa39e8e20cbc85cb09c2e91 (BEKLENEN — AYNI) |
| `/dev/shm/dy3-e10` (TUR 10'un kendi tabanı, seyrek) | `t252-d4a10-taban` = e8d6fbd84 + YALNIZ dört yeni test `t252-d4a10-uc`'dan | yeni testlerin içe aktardığı yardımcılar (`banka-210-ortak`, `fixtures/devir-d4a-yeni-yil`, `devir-d4a9-ortak`, `devir-d4b1-ortak`) tabanda VAR ve TUR 10'da DEĞİŞMEDİ (diff boş) → kopyalanmadı; `devir-d3-ileti-tum` / `devir-d3-ileti` eski hâlinde (ders 51) |

Koşu düzeni: `kos.sh` (kanıtta `kos.sh.txt`) = görev metnindeki satır AYNEN (`yuk-kilit.sh` + `timeout -k 5` + `kanit.mjs kos dy3-<ad>`; `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/dy3-tmp`, `LANG=C.UTF-8`).

## 1. ESKİ KOD KIRMIZILARI VE YENİ TESTLER (İş 1)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is1/`.
| iddia (rapor) | komut | UTC | İstanbul | çıkış | sonuç |
|---|---|---|---|---|---|
| §21: dört yeni test tabanda 12 geçti / 10 kırmızı / 3 iptal | `node --test --test-concurrency=1` dört dosya, `/dev/shm/dy3-e10` | 25 / 12 geçti / 10 / 3 iptal | 25 / 12 / 10 / 3 | 1 / 1 | AYNI |
| kırmızıların nedenleri (`d4a10-is1234/taban-hepsi-*.txt`) | `neden.py` (her 'not ok' adı + failureType + ilk error satırı) iki tarafta, `diff` | 19 satır, rapor kanıtıyla `diff` BOŞ | 19 satır, `diff` BOŞ | — | AYNI |
| §4: sınama ağacında 25 / 25 | aynı dört dosya, `/dev/shm/dy3-sin` | 25 / 25 / 0 / 0 | 25 / 25 / 0 / 0 | 0 / 0 | AYNI |
| §13 + görev: uyarlanan iki test + `devir-d4a4-kapi` birleşimde 18 / 18 | `devir-d3-ileti-tum`, `devir-d3-ileti`, `devir-d4a4-kapi`, sınama ağacı | 18 / 18 / 0 | 18 / 18 / 0 | 0 / 0 | AYNI (`devir-d4a4-kapi` birleşimde YEŞİL — TUR 9'un 7ec22826a'sı kapattı) |

Eski koddaki kırmızı nedenleri (iki TZ aynı): Cari Mizanı 'strictly deep-equal' (Devir 0, Borç / Alacak dolu); kapı 'evrak vade: evrak bazında eski sapma'; KDV 'kdv-mahsup-yapilmamis (beklenen true, gelen false)' + deep-equal; ekstre / tarihli bakiye / Vade Takip 'strictly equal'; 7a kancası 'devirliKur: kuru koşu bitmedi … Devir Denetimi Tutmadı' → üç alt test 'cancelledByParent'. Hepsi DAVRANIŞ nedeni; dosya / modül / sözdizimi nedeni YOK.
NOT (DÜŞÜK, raporla AYNI — bulgu değil): on kırmızıdan biri ('49 ay … bölünmesi') yeni yardımcıyı doğrudan çağıran birim testi; tabanda nedeni 'oncekiYilKdvIletisi is not a function' (yardımcı tabanda yok). Davranış dişi aynı dosyanın API bölümlerinde (üç DAVRANIŞ kırmızısı).

## 2. KOMŞULAR — `git grep` listesi, TZ=Europe/Istanbul (İş 2)
Değişen ürün dosyaları (`git diff --name-only t252-d4a10-taban t252-d4a10-uc -- server client`, 9): server/lib/accounts.mjs, server/lib/devir/{apply,plan-reader,plan,preflight}.mjs, server/lib/finance-report.mjs, server/lib/integrity.mjs, server/routes/accounts.mjs, server/routes/report-center.mjs.

Yöntem: önce §3'ün altı değişen yeri için geniş desenler (a1–a6; birleşimi 612 dosya — a3 `/api/workspace/accounts` ve a4 `kapı/kapi` deseni neredeyse bütün testleri yakaladığı için ayırt edici değil), sonra daraltılmış komşu kümesi (n1–n5). Geniş kümenin dar kümede olmayan 346 dosyası İş 10'un tam testinde (UTC) koştu, hepsi geçti. Desenler (sınama ağacında, `test/*.test.mjs` + `test/**/*.test.mjs`):
| küme | desen (özet) | dosya |
|---|---|---|
| n1 Excel ∩ cari defteri | a1 (`accountLedger`, `allLedgers`, `lib/accounts.mjs`, ekstre, Vade Takip, Yaşlandırma, Cari Bazında / Taksit Tahsilat, Hatırlatma) ∩ Excel (`import_id`, xlsx, Sheets, Excel, Tablodan, `paidBefore`, Önceden Ödenen) | 75 |
| n2 devir | `devir/`, `/api/workspace/devir`, `devirPreflight`, `buildDevirPlan` | 108 |
| n2b devir (ek) | adında `devir` olan testler + `fixtures/devir`, `devir-d4`, Yıl Sonu Devri + a6 ön denetim (`preflight`, `kdvMahsupsuz`, `onceki-yil`, `kdv-mahsup`, `oncekiYilKdv`; 12) | 94 |
| n3 kapı | `chequeDrift`, `eski sapma`, `integrity-scope`, `lib/integrity.mjs` | 33 |
| n4 mizan | `finance-report`, `trialBalance`, Cari Mizan, `cari-mizan`, `cariMizan` | 67 |
| n5 cari tahsilat | `cari-tahsilat`, Cari Bazında Tahsilat | 16 |
| **birleşim (tekil)** | | **269** |
Listeler: `docs/kanit/2026-12-04/dy3-d4a10/is2/` (n*.txt, a1_ledger.txt, a6_preflight.txt, excel.txt, komsu.txt, komsu-parca-0…3.txt).

§3 tablosuyla karşılaştırma (TUR 10 §3, komşu olarak adıyla andığı test dosyaları):
| §3'te adı geçen | benim listemde |
|---|---|
| devir-d4a10-sur7, devir-d4a10-kapi, devir-d4a10-cari-mizani, devir-d4a10-kdv-kapsam | VAR (dördü) |
| "komşu d4a8 / d4a9 KDV testleri" | VAR: devir-d4a8-kdv-mahsup, devir-d4a9-kdv-devreden, devir-d4a9-kdv-ileti |
| devir-d4a9-sur7 (Kilitli Kayıt Tarihi) | VAR |
EKSİK (§3'te olup listemde olmayan): YOK. FAZLA: §3 komşuları dosya dosya saymıyor, "tam test (§13)" diyor — benim listemin §3'te adı geçmeyen 261 dosyası (269 − 8) FAZLA sayılır (Cari Ekstre / Vade Takip / Yaşlandırma / Tahsilat okumaları, kapı, mizan, devir sürücüleri); hepsi aşağıda geçti. §3'ün "v2.5.1 zinciri" ve "100 bin devirsiz bayt bayt" satırları test dosyası değil, İş 8 / İş 9'da.

Koşu (sınama ağacı, TZ=Europe/Istanbul, `--test-concurrency=1`, 4 parça; `sure_sn` kilit beklemesi hariç):
| parça | dosya | tests | pass | fail | cancelled | skipped | çıkış | süre sn |
|---|---|---|---|---|---|---|---|---|
| 0 | 67 | 715 | 715 | 0 | 0 | 0 | 0 | 351,7 |
| 1 | 69 | 441 | 441 | 0 | 0 | 0 | 0 | 225,3 |
| 2 | 67 | 702 | 702 | 0 | 0 | 0 | 0 | 952,8 |
| 3 | 66 | 923 | 923 | 0 | 0 | 0 | 0 | 330,1 |
| **toplam** | **269** | **2.781** | **2.781** | 0 | 0 | 0 | | |
Kayıtlar: `is2/dy3-komsu-p<n>-Europe-Istanbul.{json,log}` (hüküm GEÇTİ), konsol `is2/komsu-p<n>-konsol.txt`, özet `is2/komsu-ozet.txt`. Parça 2 sırasında sahibi bilinmeyen bir chrome-headless süreci (pid 3376) bellek yetmezliğinden öldürüldü (benim sürecim değil); parça 2 yine 702 / 702 geçti.

## 3. KAYNAK TARAYICILAR + HARF BÜYÜKLÜĞÜ (İş 3)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is3/`.
| iddia | komut | UTC | İstanbul | çıkış | sonuç |
|---|---|---|---|---|---|
| ders 58 tarayıcıları yeşil (rapor §2: fikstürler `.txt`, tarayıcılardan geçer) | `lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci` (sınama ağacı) | 71 / 71 / 0 / 0 | 71 / 71 / 0 / 0 | 0 / 0 | AYNI |
| §19 'CI listesine eklenecek: YOK' | `ci-kapi-listesi` | yeşil: testi ci.yml kanıt kayıtları ↔ kapının `--beklenen` listesi, yayın iş akışının e2e senaryoları, `test:kahin-*` betiklerinin CI'de koşması ve Uzun Doğrulama matrisini denetler; tek tek birim test dosyası listesi TUTMAZ — dört yeni test `test/**/*.test.mjs` kalıbıyla `npm test`'e girer | aynı | 0 | AYNI (ekleme yapılmadı) |
| harf büyüklüğü (ders 33) | `git ls-files \| sort -f \| uniq -di` (sınama ağacı, kanıt commit'lerimle birlikte) | BOŞ | — | — | AYNI (TUR 10 ucundaki `d4a2-ice-UTC.*` / `d4a2-ice-utc.*` çifti birleşimde YOK) |

## 11. ÖBÜR MUTASYON ARAÇLARININ KURU DENETİMİ (İş 11)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is11/` (`mutkuru.py.txt` — not defterindeki geçici çözümleyici; araçları ÇALIŞTIRMAZ / içe AKTARMAZ: JS kaynağını kendi belirteçleyicisiyle okur, (hedef dosya, eski, yeni) üçlülerini — dizi biçimi `[…, DOSYA, eski, yeni, …]`, iç içe `[[DOSYA, eski, yeni]]`, nesne biçimi `file: / from: / to:`, dize sabitleri, tek hedefli `[no, ad, eski, yeni]` — bulur, eski metni hedef dosyada sayar; tam 1 = geçerli).
Çözümleyicinin sağlaması: `kilit-mutasyon-251` için 42 mutant, 39 geçerli, geçersiz N2 / M10 / M11 (0 kez) — iş listesi D BM-D4A10-1 (5)'in bilinen üçlüsüyle BİREBİR.
Kapsam: `test/` altındaki 35 mutasyon aracından hedef yolu `server/` / `client/` olan 24'ü tarandı (5 Python / sahte-Meta / m30 aracı yalnız model ya da test yardımcısını değiştirir — kapsam dışı; `kapi-247/248`, `mobil-eslesme`, `tunel`, `kimlik-bag` Python araçlarının hedefleri TUR 6–10'da değişmedi); TUR 6–10'un değiştirdiği 23 ürün dosyası (`degisen-tur6-10.txt` = `git diff --name-only fb6c9295e HEAD -- server client`) ile kesişen araç 22.
KARŞILAŞTIRMA: aynı çözümleyici çalışma dalının kodunda (fb6c9295e; `kuru-fb6c9295e.txt`) koşuldu → iki ağaç arasındaki TEK fark `kilit-mutasyon-251` M10 (fb6c9295e'de geçerli, birleşimde 0 kez — devir birleşiminden). Öbür bütün geçersiz okumalar fb6c9295e'de de AYNI → TUR 6–10'dan GELMİYOR (önceden var; ya aracın kaynak metni eskimiş ya da araç çok adımlı / tümünü değiştir yöntemi kullanıyor — aracın kendi koşusuyla DOĞRULANMADI).
| araç | kapsam | üçlü | geçerli | geçersiz | geçersiz okunanlar (ad; sayı; hedef) |
|---|---|---|---|---|---|
| `acilis-519-250-mutasyon.mjs` | kapsamda | 22 | 20 | 2 | KG-5 tarihi kartın Kayıt Tarihi (yükleme günü değil; B5) (0 kez; `general-ledger.mjs`); katlamanın dişi: cari açılışı (Borç Yaz) 500'de kalır (eski  (0 kez; `general-ledger.mjs`) |
| `acilis-eslestirme-250-mutasyon.mjs` | kapsamda | 10 | 10 | 0 | — |
| `acilis-olabilir-250-mutasyon.mjs` | kapsamda | 7 | 7 | 0 | — |
| `b2-249/mutasyon.mjs` | kapsamda | 6 | 5 | 1 | M1 waFacts'ta plans: [] (taksit kartları alıcıya gelmez) (0 kez; `accounts.mjs`) |
| `bs234-250-mutasyon.mjs` | kapsamda | 11 | 8 | 3 | BS-3 (d): stok düzeltmesi işlem içinde hareketi yeniden dene (0 kez; `stock.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); BS-3 (f): tahsilat düzeltmesi işlem içinde tahsilatı yeniden (0 kez; `plans.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); BS-3 (g): taksit düzeltmesi işlem içinde taksiti yeniden den (0 kez; `plans.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `c7a-banka-250-mutasyon.mjs` | kapsamda | 24 | 23 | 1 | K-14: 519 ikinci yükleyicisi açılışta sayılmış satırları bil (0 kez; `ledger-opening.mjs`) |
| `c7b-kabul-250-mutasyon.mjs` | kapsamda | 16 | 15 | 1 | KDV İndirim Dönemi'ni yok say (KG-7 → hep belge ayı) (0 kez; `tax.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `devir-d2-250-mutasyon.mjs` | kapsamda | 49 | 48 | 1 | devir yedeğinin veri tabanı kopyası rutin klasöre (budama sı (0 kez; `devir-backups.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `devir-d3-mutasyon.mjs` | kapsamda | 66 | 65 | 1 | ön izleme e-Belge servisine istek gönderir (2 kez; `devir.mjs`) |
| `devir-d4on-251-mutasyon.mjs` | kapsam DIŞI (hedefi değişmedi) | 11 | 11 | 0 | — |
| `devir-d4on-251-mutasyon-t2.mjs` | kapsam DIŞI (hedefi değişmedi) | 10 | 10 | 0 | — |
| `donmus-defter-250-mutasyon.mjs` | kapsamda | 78 | 76 | 2 | K4: denetim adı Yazım düzeni dışında (2 kez; `ledger-snapshots.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); §5: kural geçmişinden sürüm silinir (0 kez; `ledger-snapshots.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `fis-defteri-250-mutasyon.mjs` | kapsamda | 55 | 54 | 1 | integrity taban karşılaştırması sınırsız JSON'la (her açılış (0 kez; `integrity.mjs`) |
| `hesap-plani-sinif-250-mutasyon.mjs` | kapsamda | 21 | 21 | 0 | — |
| `kasa-acilis-once-250-mutasyon.mjs` | kapsamda | 20 | 17 | 3 | Z9 B: Silinenler'den geri yükleme de reddedilir (geri yüklem (0 kez; `trash.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S20 sınır: uyarı açılış GÜNÜNÜ de sayar (açılışın kendisi ve (2 kez; `cash-opening.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S56 B: Normal Cari sınırı aşan düzeltme kabul (assertNormalR (0 kez; `accounts.mjs`) |
| `kasa-acilis-tur2-250-mutasyon.mjs` | kapsamda | 14 | 10 | 4 | açılış tabanı / günlüğü uyarıyı sapma sayar (0 kez; `integrity.mjs`); tarama uyarıyı 'yeni sapma' sayar (günlük + zil) (0 kez; `integrity.mjs`); Yönetim › Sistem uyarıyı sapma listesine katar (kırmızı) (0 kez; `admin.js`, hedef TUR 6–10’da DEĞİŞMEDİ); işlem kapsamı eklenen satırın önceki hâlini 'eklendiği hâl'  (0 kez; `db.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `kilit-mutasyon-251.mjs` | kapsamda | 42 | 39 | 3 | M10 devirin alt defter iletisinde 'önce Ters Kaydet' adımı d (0 kez; `preflight.mjs`); N2 POS iadesi yine ayrı kalem olsun (S-SUR-1 = B) (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); M11 etkin fiş ekran yanıtında görünmesin (Kilidi Kaldır etki (0 kez; `ledger.mjs`) |
| `kural-farki-alarm-250-mutasyon.mjs` | kapsamda | 3 | 3 | 0 | — |
| `kural-farki-duzeltme-250-mutasyon.mjs` | kapsamda | 10 | 9 | 1 | fazla düzeltme görünmez (0 kez; `ledger-snapshots.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `mobil-yazma-247-mutasyon.mjs` | kapsamda | 22 | 22 | 0 | — |
| `obligation-input-250-mutasyon.mjs` | kapsamda | 26 | 25 | 1 | kart haritasında bir kart atlanır (ilk kart) (2 kez; `account-lines.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `supheli-kuyruk-defter-250-mutasyon.mjs` | kapsamda | 20 | 19 | 1 | export const doubtfulKeepOf = ({ kind, source = "", invoiceI (0 kez; `doubtful.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
| `t3hiz-esdegerlik-250-mutasyon.mjs` | kapsamda | 14 | 13 | 1 | H2 tek cari Vade sorgusu yanlış satır türünü okur (elle satı (2 kez; `obligation-input.mjs`) |
| `tyk-mutasyon-250.mjs` | kapsamda | 127 | 105 | 22 | ORTA-1 geri — çek / senet bağının anı hiç okunmaz (0 kez; `obligation-input.mjs`); ORTA-1 — çek satırında kesin an yok (tutar düzeltmesinin yen (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S99 — G2 kilit ölçümünde taksitli faturanın kendi kartı isti (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 B — kart açık borç fazlayken de vade sırasıyla (S2) büt (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 sınır — açık borç kart tutarına EŞİTKEN de tetiklenir (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 sınır — 1 kuruş fazla tetiklemez (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 — satışla açılan kart kendi satışını tanımaz (elle kol) (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 / Tablodan Aktar — kararlar Excel / Tablodan Aktar kart (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S120 B — eşit tek elle borç yoksa bütün borçlar vade sırasıy (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S120 — 'TEK elle borç' istisnası yok (eşit elle borç olsa da (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S126 — açık borca eşit kartın içine alma sırası elle borçlar (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S98 × S99 B — fatura durumunda karşı tarafın avansı gelen pa (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 satış kolu (kaynağı bilinmeyen kart) — en son kaydedile (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S110 satış kolu (kaynağı bilinmeyen kart) — stok iadesi / al (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); ORTA-1 geri — kaynağı bilinen kart da eski tanımaya düşer (t (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); ORTA-1 — kartın satış kimliği stok İADESİ satırını da göster (0 kez; `obligation-queue.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); ORTA-1 — toplu yol (bütün cariler) kaynağı vermez (liste / V (2 kez; `account-lines.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S264 B — Değersiz sınırı gün sonu kalanı (o günün bağlı payı (0 kez; `doubtful.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S264 sınır kayması — aynı günün BAĞSIZ alacakları da sınıra  (0 kez; `doubtful.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S264 komşu yol — Silinenler'den geri yüklemede sınır gün son (0 kez; `doubtful.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S129 — satırın Ödenen'i tutar − kuyruk kalanı (netleşme / kı (0 kez; `plans.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ); S129 — kapatılmış kartın göstergesi de kuyruktan (kural yazı (0 kez; `plans.mjs`, hedef TUR 6–10’da DEĞİŞMEDİ) |
Sonuç (İş 11): TUR 6–10 birleşiminin YENİ getirdiği geçersiz mutant YALNIZ `kilit-mutasyon-251` M10 (bilinen; D4a TUR 11 İş K). Öbür araçlarda 46 eski metin okuması (kilit N2 / M11 dahil değil; onlar da fb6c9295e’de geçersiz) fb6c9295e'de de geçersiz okunuyor (TUR 6–10 dışı; test aracı bakımı — ana oturumun kararına, düzeltme YAPILMADI). DOĞRULANMADI: çözümleyici okuması aracın kendi `--kuru` / koşusuyla karşılaştırılmadı (araç çalıştırılmadı — görev metni).

## 4. KÂHİN (İş 4)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is4/` (kanit.mjs kayıtları + konsol). Sınama ağacı; süre = kanit.mjs `sure_sn` (yük kilidi beklemesi HARİÇ — defter UTC kilidi ~25 dk bekledi: ana oturum / D4a TUR 11 ölçümü).
| iddia | komut | UTC | İstanbul | çıkış | sonuç |
|---|---|---|---|---|---|
| cari kâhini: geçen = toplam; toplam çalışma dalınınkiyle AYNI = 29.777 (BM-SE2-2; TUR 10 §10'un 29.333'ü KC-35 + SE2 öncesi tabandaydı) | `npm run test:kahin-cari` | 29.777 / 29.777 (773 sn) | 29.777 / 29.777 (853 sn) | 0 / 0 | AYNI (beklenen 29.777) |
| defter kâhini 187 / 187 | `npm run test:kahin-defter` | 187 / 187 (5,6 sn) | 187 / 187 (7,4 sn) | 0 / 0 | AYNI |
Cari kâhininin özet satırı (iki TZ): 129 senaryo, 30.417 denetim, 0 fark (BULGU 0), 7 bilinen sınır, 640 yapım aşaması (TUR 10 ucunda 121 senaryo / 385 yapım aşaması — fark KC-35 + SE2 birleşiminin Gider Ödemesi (GÖ) 245 yapım aşaması kaydı vb.; geçti sayılmaz, kâhin aracının kendi kuralı).

## 5. MUHASEBE SÜRÜCÜSÜ — TUR 10'suz taban ↔ birleşim ağacı (İş 5)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is5/` (kanit.mjs kayıtları `dy3-surucu-t9.*` / `dy3-surucu-sin.*` — `.log` ham çıktı; `t9-ozet.json` / `sin-ozet.json`; `surucu-karsi.txt` = TUR 10'un `kahin-karsi.py.txt` betiği AYNEN). Komut (sınama ağacından, AYNI sürücü iki programa): `node test/bagimsiz/muhasebe-surucu/kos.mjs --program /dev/shm/dy3-<t9|sin> --cikti /dev/shm/dy3-surucu-<t9|sin>`, dış TZ=UTC, `--tz` VERİLMEDİ → sürücü her senaryoyu İÇERİDE iki saat diliminde (UTC + Europe/Istanbul) ayrı süreçte koşar (çıktıda `[TZ=UTC]` / `[TZ=Europe/Istanbul]` satırları; FARKLAR satırları iki TZ'yi ayrı listeler). Tek parça, `--senaryo` bölmesi yapılmadı: sin 1.232 sn; t9 1.906 sn (~32 dk — yük altında 30 dk sınırını ~2 dk AŞTI; koşu yarıda kalmadı — kayıtta `zaman_asimi: false`, çıkış 1 sürücünün bilinen farklarından; kanit.mjs `sure_sn`, kilit beklemesi hariç). Kural ihlali olarak yazıyorum: t9 koşusu parçalanmalıydı.
| iddia (rapor §10) | t9 (TUR 10'suz) | sin (birleşim) | sonuç |
|---|---|---|---|
| YALNIZ TABANDA olan farklar = TUR 10'un kapattığı 10 fark (hepsi `rastgele-7` C4 / EXD1, iki TZ) | — | — | AYNI: 10 satır — `bil_arsiv` / `bil_canli_K` / `mz_arsiv` cari:C4 program 1.186.069 · kâhin 1.176.069 (×2 TZ = 6) ve `devir` / `devir@sadece_bakiye` kart_acik_taksitler:EXD1 program 2026-12-15 30.000 · kâhin 20.000 (×2 TZ = 4) |
| YALNIZ SINAMA AĞACINDA olan fark: YOK | — | — | AYNI: 0 (gerileme yok) |
| FARKLAR sayısı (TUR 10: 180 → 170) | 180 | 170 | AYNI (fark −10) |
| RED satırları aynı (TUR 10: 34 = 34) | 34 ('RED' geçen satır) · 'red farkı 14' | 34 · 'red farkı 14' | AYNI |
| ÖLÇÜLEMEDİ aynı (TUR 10: '10 = 10') | özet satırı 426; liste başlığı 416; listelenen ilk 40 satır | 422; 412; ilk 40 satır t9 ile BİREBİR | FARKLI SAYIM — aşağıda açıklama |
| kanit.mjs özeti | çıkış 1 · 20.294 / 20.912 geçti · 170 başarısız · 448 atlanan | çıkış 1 · 20.308 / 20.912 · 160 · 444 | — |
ÖLÇÜLEMEDİ AÇIKLAMASI (bulgu DEĞİL): TUR 10'un kendi koşusunda da taban → yeni 'atlanan' 444 → 440 (−4) ve 'ÖLÇÜLEMEDİ' özet satırı 418'di; benim t9 → sin 448 → 444 (−4), ÖLÇÜLEMEDİ 426 → 422: TUR 10'un etkisi İKİ koşuda da AYNI (−4 ÖLÇÜLEMEDİ → AYNI'ya; özet satırı t9 'AYNI 19.276 · P 24 · SINIFLANMADI 8' → sin 'AYNI 19.290 · P 18 · SINIFLANMADI 4': +14 AYNI = 10 kapanan fark + 4 ölçülebilir olan). Raporun '10 = 10' sayısı bu sürücü çıktısında karşılığını bulamadım (ÖN DENETİM DURDURUR listesi iki tarafta 10 = 10 satır — muhtemelen o) — DOĞRULANMADI (sayım yöntemi raporda yazılı değil).
MUTLAK SAYILAR: toplam denetim 20.912 (TUR 10: 19.924; +988), U 1.018 (TUR 10: 474), ÖLÇÜLEMEDİ +4 — taban artık çalışma dalının KC-35 + SE2 birleşimini içeriyor (Gider Ödemesi senaryoları kâhinde 'program özelliği yok' / bekleyen; cari kâhini de 121 → 129 senaryo). İki taraf AYNI sürücüyle, AYNI tabanla koşulduğu için fark yalnız TUR 10'un ürün kodudur.
Sürücü çıktı klasörleri (`/dev/shm/dy3-surucu-t9`, `/dev/shm/dy3-surucu-sin`, 34 MB'şar) karşılaştırmadan sonra TAM yoluyla silindi.

## 6. TUR 10 MUTASYONU — birleşim ağacının kopyasında (İş 6)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is6/` (her mutant × TZ ham çıktı `M*-<TZ>.txt`, özet `mut10-<TZ>-konsol.txt`, betik `mutant.py.txt` = TUR 10'un `mutant.py.txt`'i; YALNIZ üç satır değişti: ROOT `/dev/shm/dy3-mut`, OUT kendi not defteri klasörüm, TMPDIR `/dev/shm/dy3-tmp`). Kopya `/dev/shm/dy3-mut` = sınama ağacının HEAD'i (b54cc7443; ürün kodu birleşimle aynı), seyrek. Komut: `python3 -I mutant.py <TZ>` (kanit.mjs `dy3-mut10-<TZ>` — biçimi tanımadığı için kayıt BELİRSİZ / çıkış 1 görünebilir; sonuç satırları aşağıda).
| mutant | UTC | İstanbul | kırmızı test adları ↔ TUR 10 `d4a10-mutasyon/` | sonuç |
|---|---|---|---|---|
| M1 kapı düzenli ifadesi | YAKALANDI (3 / 2 / 1 / 0) | YAKALANDI | AYNI | AYNI |
| M2 Cari Mizanı Devir koşulu | YAKALANDI (5 / 2 / 3 / 0) | YAKALANDI | AYNI | AYNI |
| M3 KDV yıl süzgeci | YAKALANDI (4 / 2 / 2 / 0) | YAKALANDI | AYNI | AYNI |
| M4 önceki yıl uyarısı | YAKALANDI (4 / 2 / 2 / 0) | YAKALANDI | AYNI | AYNI |
| M5 ekstre Kayıt Tarihi | YAKALANDI (13 / 10 / 3 / 0) | YAKALANDI | AYNI | AYNI |
| M6 Tahsilat yükleme günü | YAKALANDI (13 / 11 / 2 / 0) | YAKALANDI | AYNI | AYNI |
| M7 devir açılışı izi | YAKALANDI (13 / 12 / 1 / 0) | YAKALANDI | AYNI | AYNI |
| M8 Cari Listesi izi | YAKALANDI (13 / 10 / 0 / 3 iptal) | YAKALANDI (3 iptal) | AYNI; kuru koşu iletisi AYNEN: "Devir Denetimi Tutmadı" — "Mutabakat Testi'nde 120 Alıcılar (Müşteri Carileri) (alt defter ↔ Ana Defter): beklenen borç yönünde 4.000,00 TL, bulunan borç yönünde 8.000,00 TL." (iki TZ; TUR 10'unkiyle `neOldu` birebir) | AYNI |
| M9 iz ledger'da alacak | YAKALANDI (13 / 12 / 1 / 0) | YAKALANDI | AYNI | AYNI |
| M10 arşiv izi budanır | YAKALANDI (13 / 10 / 0 / 3 iptal) | YAKALANDI (3 iptal) | AYNI; "Devir Denetimi Tutmadı" — "İlk 3 fark: 120 Alıcılar (Müşteri Carileri) (cari): beklenen borç yönünde 8.000,00 TL, bulunan borç yönünde 12.000,00 TL; 519 … beklenen alacak yönünde 8.000,00 TL …" (iki TZ; `neOldu` TUR 10'unkiyle birebir) | AYNI |
(sayılar: tests / pass / fail / cancelled; İstanbul sayıları UTC ile aynı.) Toplam 20 / 20 YAKALANDI; geçersiz (kaynak metni bulunamadı) YOK; yaşayan YOK → TUR 10 ucunda (`dy3-mut10`) ek koşu GEREKMEDİ. Her mutanttan sonra kopya temiz ('KOPYA TEMİZ', iki TZ). Kopya `/dev/shm/dy3-mut` TAM yoluyla kaldırıldı.

## 7. KİLİT MUTASYONU — 42 mutant, iki TZ (İş 7)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is7/` (`kmut-<parça>-<TZ>.*` kanit.mjs kayıtları + konsol; `kmut-ozet.txt`). Komut (sınama ağacından): `node test/kilit-mutasyon-251.mjs --kopya /dev/shm/dy3-kmut --secim <adlar>`; `/dev/shm/dy3-kmut` = görev metnindeki gibi `git archive HEAD server client test package.json` + node_modules bağı. Her parçadan önce kopyanın `server/`'ı sınama ağacıyla `diff -rq` → aynı.
| parça | adlar | UTC (tests / pass / fail; süre) | İstanbul |
|---|---|---|---|
| A | M1–M12 | 12 / 10 / 2 (182 sn, kilit beklemesi dahil) | 12 / 10 / 2 (35 sn) |
| B | N1–N8, P1–P4 | 12 / 11 / 1 (67 sn) | 12 / 11 / 1 (60 sn) |
| C | R1–R9 | 9 / 9 / 0 (38 sn) | 9 / 9 / 0 (35 sn) |
| D | T1–T9 | 9 / 0 / 9 (7 sn) | 9 / 0 / 9 (5 sn) |
Parçalar birlikte 42 mutantı TAM BİR KEZ kapsar (12 + 12 + 9 + 9).
- GEÇERSİZ (kaynakta 0 kez): M10, M11 (A), N2 (B) — iki TZ — BEKLENEN (bilinen; D4a TUR 11 İş K).
- A / B / C'nin kalan 30 mutantı iki TZ'de YAKALANDI.
- **D: T1–T9 iki TZ'de 'YAŞIYOR (çıkış 0, kırmızı 0)'** — BEKLENENDEN FARKLI. KÖK NEDEN (yeniden üretildi): T1–T9'un tek testi `test/kilit4b1-tablo-252.test.mjs` 2.5.1'in gerçek koduyla veri üretir; etiketi `test/guvenilirlik/surumler.mjs` `tagCommit` → `git -C <kopya kökü> rev-parse v2.5.1^{commit}` ile arar. `git archive` kopyasında `.git` YOK → etiket bulunamaz → test `# SKIP v2.5.1 etiketi yok` ile atlanır (kopyada mutantsız elle koşu: `# tests 0 · skipped` — suite 'ok … # SKIP') → araç `status 0 && fail 0`'ı 'YAŞIYOR' sayar. Yani T1–T9'un 'yaşaması' TEST ORTAMI'ndan (görev metnindeki arşiv kopyası yöntemi), ürün kodundan değil; sınama ağacının tam testinde (parça 06) aynı test SKIP'siz koştu ve yeşil. DOĞRULAMA: aynı dokuz mutant `.git`'li seyrek worktree kopyasında (`/dev/shm/dy3-kmutg`, sınama HEAD'i; `server/` sınama ağacıyla aynı; `v2.5.1` görünür) iki TZ'de koşuldu: **T1–T9 UTC 9 / 9 YAKALANDI, İstanbul 9 / 9 YAKALANDI** (`kmutg-D-<TZ>.*`; kopya `server/` her koşudan sonra temiz).
- SAĞLAMA (arşiv kopyasının A–C sonuçları gerçek mi): mutantsız arşiv kopyasında A–C'nin 13 test dosyası (kilit4b1 hariç) UTC `77 / 77 GEÇTİ, 0 atlanan` (`dy3-kmut-mutantsiz-arsiv-UTC.*`) → A–C'deki kırmızılar ortamdan değil mutanttan; `kilit4b1` arşiv kopyasında `tests 0` (`dy3-kmut-kilit4b1-atlanir-UTC.*` — kanit.mjs 'BELİRSİZ (hiç test koşmadı)').
- SONUÇ (İş 7): 42 mutant × iki TZ → 39 YAKALANDI (A–C arşiv kopyasında 30 + D `.git`'li kopyada 9) + 3 GEÇERSİZ (M10, M11, N2 — bilinen). BEKLENENLE AYNI. Bilinen üçlü DIŞINDA geçersiz ya da gerçekten yaşayan mutant YOK → YÜKSEK YOK.
- ARAÇ ZAYIFLIĞI (DÜŞÜK — test aracı bakımı, D4a TUR 11 İş K'ya ana oturum kararıyla): `kilit-mutasyon-251.mjs` 'tests 0' / atlanmış koşuyu 'YAŞIYOR' diye raporluyor (doğru) ama NEDENİNİ ('test atlandı') yazmıyor; görev metnindeki `git archive` yöntemi T1–T9 için GEÇERSİZ bir kopya kuruyor (aracın başlık yorumu da `git archive` diyor). Öneri: araç `# tests 0` görünce 'BELİRSİZ (test atlandı)' yazsın; kopya `git worktree add --detach` ile kurulsun ya da `kilit4b1` için ayrı not. DÜZELTME YAPILMADI.

## 9. 100 BİN VERİDE YANIT EŞDEĞERLİĞİ — TUR 10'suz taban ↔ birleşim ağacı (İş 9; HIZ ÖLÇÜMÜ DEĞİL)
Betik: TUR 10'un `d4a10-hiz/olc10.mjs.txt`'i AYNEN (`diff` boş); sarıcı `esd.sh` (hiz10.sh'ın yerine: özel kilit ve 90 sn bekleme YOK, `yuk-kilit.sh` paylaşılan kilit; parola her koşuda bellekte `openssl rand`, dosyaya yazılmadı). Eski = `/dev/shm/dy3-t9` (fb6c9295e + t252-d4a9-uc, ağaç 861159db…), yeni = `/dev/shm/dy3-sin`. Veri: `ana-kabul/temiz-100k/data`'nın KOPYASI, her taraf × TZ ayrı (`/dev/shm/dy3-veri-<t9|sin>-<UTC|Europe-Istanbul>`), sırayla (aynı anda tek kopya), koşudan hemen sonra TAM yoluyla silindi; aslına yazılmadı. Karşılaştırma `esd-karsi.py` (süre / yük / olay döngüsü alanları dışında JSON'un BÜTÜN alanları). Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is9/` (`esd-<taraf>-<TZ>.json|log`, `karsi-<TZ>.txt`, kanit.mjs kayıtları `dy3-esd-*`). kanit.mjs dört koşuyu 'BELİRSİZ (özet satırı tanınmadı) · çıkış 0' yazdı — betik node:test biçiminde değil; komutların gerçek çıkışı 0.
| iddia (TUR 10 §9 + görev metni) | UTC | Europe/Istanbul | sonuç |
|---|---|---|---|
| devirsiz Hesap Planı Mizanı 2026 | AYNI (34 / 34 satır, 200) | AYNI | AYNI |
| devirsiz Yevmiye Aralık | AYNI (0 / 0) | AYNI | AYNI |
| devirsiz Cari Mizanı 2026 — 1.484 satır bayt bayt | AYNI (özet karması eşit, 1.484 / 1.484) | AYNI | AYNI |
| devirsiz Cari Mizanı 01.01–30.11 | AYNI (1.484) | AYNI | AYNI |
| devirsiz Cari Ekstre (97 satır) | AYNI | AYNI | AYNI |
| devirsiz Cari Listesi | AYNI | AYNI | AYNI |
| devirsiz Cari Bazında Tahsilat (200) / Taksit Tahsilatları (200) | AYNI / AYNI | AYNI / AYNI | AYNI |
| devirsiz Vade Takip (5.000) | AYNI | AYNI | AYNI |
| devirsiz Mutabakat | AYNI | AYNI | AYNI |
| ön izleme 1 durdurur: eski 49 ay → yeni 10 ay (Ocak–Ekim 2026) — BİLEREK | eski "…mahsubu yapılmamış 49 ayı, ilki Ekim 2022 ve sonuncusu Ekim 2026…" → yeni "…10 ayı, ilki Ocak 2026 ve sonuncusu Ekim 2026…" | aynı | AYNI (iddiayla) |
| uyarı 39 ay (2022–2025) — BİLEREK | yeni uyarı `onceki-yil-kdv-mahsubu` "Önceki Yıl KDV Mahsubu Yapılmamış" — "2022, 2023, 2024 ve 2025 yıllarında … 39 ay var — 2022: 3 ay …; 2023: 12 ay …; 2024: 12 ay …; 2025: 12 ay …"; öbür uyarılar (`aralik-mahsubu`, `yeniden-baslatma` …) iki tarafta aynı | aynı | AYNI |
| ön izleme 2 / 3 | durdurur [] / [] (iki taraf) | aynı | AYNI |
| kuru koşu | done, kırmızı değişmez YOK (iki taraf) | aynı | AYNI |
| takaslı devir | done (iki taraf) | aynı | AYNI |
| yeni yıl Mutabakat | 92 / 92 (iki taraf) | 92 / 92 (iki taraf) | AYNI |
| yeni yıl Hesap Planı Mizanı | fark YOK (120, 128, 190, 191, 320, 336, 391, 519 bakiyeleri eşit) | aynı | AYNI |
| yeni yıl Cari Mizanı toplamı — BİLEREK | eski Devir 0 · Borç 637.499.115,99 · Alacak 752.063.741,92 → yeni Devir −114.564.625,93 · Borç 0 · Alacak 0; Bakiye (closing) farklar arasında YOK = AYNI −114.564.625,93; 1.484 cari | aynı | AYNI (iddiayla birebir) |
| devir evrakı yazımları (vade / tahsil / ciro / karşılıksız) — BİLEREK | 4 yazım 200; kapı 'evrak bazında eski sapma' ×4 → 'temiz' ×4 | aynı | AYNI |
| BİLEREK satırlarının dışında fark | YOK — FARKLI ALAN SAYISI 21 = kdvCumlesi (4 alan) + onIzleme1Durdurur (2) + onIzleme1Uyarir (1) + yeni.cariMizani.toplam (5) + yeni.cariMizaniToplam (5) + yeni.evrak.yazimlar[0–3].kapi (4) | 21; alan listesi VE değerler UTC ile birebir (`diff` boş) | AYNI |
Not (iki tarafta AYNI, fark DEĞİL): betiğin kendi mahsup adımı iki tarafta da "51 ay yazıldı · reddedilen 2021-01 … 2022-09: 409" yazıyor (2021–2022 ayları 409 ile reddediliyor); TUR 10'un §9'u bu satırı anmıyor — ham satır `esd-*-*.log`'da. Süreler yazılmadı (görev: yorum yok; ham değerler json'da).
`/dev/shm/dy3-t9` İş 9 bittikten sonra kaldırıldı (aşağıda kopyalar listesi).

## 10. TAM `npm test` — TUR 6–10 birleşim ağacı (İş 10)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/tam/` (kanit.mjs `dy3-tam-pNN.*`, parça listeleri `tam-parca-NN.txt`, tam liste `tam-liste.txt`, betikler `tam.sh.txt` / `tam-zincir.sh.txt`, `tam-ozet.txt`). Sınama ağacı `/dev/shm/dy3-sin` (TAM çıkış, node_modules bağı), UTC, `node --disable-warning=ExperimentalWarning --test --test-concurrency=1 <parça dosyaları>`; küme = `find test -name '*.test.mjs' | LC_ALL=C sort` = 796 dosya (package.json "test" kalıbı `test/**/*.test.mjs` ile aynı küme), `split -n l/10` → 10 parça. Süre = kanit.mjs `sure_sn` (yük kilidi beklemesi hariç; parça 06 / 08 ana oturum + D4a TUR 11 hız ölçümleri yüzünden kilitte uzun bekledi, parça 08'in ilk denemesi 2 saatlik arka plan sınırında kilit beklerken kesildi — hiç test koşmadan; ikinci denemede koşuldu).
| parça | dosya | başladı (UTC) | süre sn | tests | pass | fail | cancelled | skipped | çıkış |
|---|---|---|---|---|---|---|---|---|---|
| 00 | 81 | 11:49:56 | 441 | 792 | 792 | 0 | 0 | 0 | 0 |
| 01 | 78 | 11:57:41 | 359 | 747 | 747 | 0 | 0 | 0 | 0 |
| 02 | 86 | 12:03:42 | 375 | 637 | 637 | 0 | 0 | 0 | 0 |
| 03 | 77 | 12:10:01 | 844 | 719 | 719 | 0 | 0 | 0 | 0 |
| 04 | 84 | 12:42:24 | 628 | 611 | 611 | 0 | 0 | 0 | 0 |
| 05 | 80 | 12:53:25 | 952 | 854 | 854 | 0 | 0 | 0 | 0 |
| 06 | 83 | 13:54:39 | 685 | 816 | 816 | 0 | 0 | 0 | 0 |
| 07 | 79 | 14:29:43 | 547 | 818 | 818 | 0 | 0 | 0 | 0 |
| 08 | 74 | 15:06:27 | 446 | 565 | 565 | 0 | 0 | 0 | 0 |
| 09 | 74 | 15:13:56 | 341 | 601 | 601 | 0 | 0 | 0 | 0 |
| TOPLAM | 796 | | | 7160 | 7160 | 0 | 0 | 0 | |
Sonuç: 796 dosya, **7.160 / 7.160 GEÇTİ**, 0 kırmızı, 0 iptal, 0 atlanan (TAP `# SKIP` satırı da 0); her parça çıkış 0. Kırmızı olmadığı için (b) çalışma dalı karşılaştırması ve (c) iki kez yeniden koşu GEREKMEDİ; `/dev/shm/dy3-cal` kurulmadı.
TUR 10 ile fark (§13: 792 dosya, 7.045 test) TAM açıklandı (`tam/sayim/` — dosya başına ayrı koşu, UTC):
| değişiklik (`git diff t252-d4a10-uc HEAD -- test`) | dosya | TUR 10 ucu | birleşim |
|---|---|---|---|
| YENİ `test/bkt2-canli-imlec-252.test.mjs` | +1 | — | 3 |
| YENİ `test/bkt2-grup-tahsilat-acilis-252.test.mjs` | +1 | — | 8 |
| YENİ `test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs` | +1 | — | 12 |
| YENİ `test/kilit4b1-tablo-252.test.mjs` | +1 | — | 92 |
| DEĞİŞEN `kilit4a-s-kldk-1-252` / `mi2-grup-ozeti-251` / `mi2d-grup-raporu-252` | 0 | 3 / 14 / 19 | 3 / 14 / 19 (sayı aynı) |
| toplam | 792 → 796 | 7.045 | 7.045 + 115 = **7.160** (AYNI) |
Silinen test dosyası yok. Uyarlanan iki test (`devir-d3-ileti-tum`, `devir-d3-ileti`) ve TUR 10'un taban kırmızısı `devir-d4a4-kapi` tam testte de YEŞİL (İş 1 (c) ile aynı).

## 8. v2.5.1 ZİNCİRİ (İş 8)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is8/` (`uret-cikti.txt`, `zincir-<TZ>.txt`, `zincir-sonuc-<TZ>.json`, kanit.mjs kayıtları — biçimi tanımadığı için 'BELİRSİZ', komut çıkışı 0; `zincir.sh.txt`). Etiket `v2.5.1` = 2525b2f988fd6ddb843091416a5be85736a15dd5 (`rev-parse` ile denetlendi). Üretim: v2.5.1'in GERÇEK kodu (`/dev/shm/dy3-v251`, `worktree add --detach --no-checkout` + seyrek), TUR 10'un üreticisi (`test/fixtures/d4a10-v251/uret.mjs.txt` — sınama ağacındakiyle `diff` boş) tohum 2510, TZ=UTC; veri not defterinde (disk). Zincir: TUR 10'un `zincir.mjs.txt`'i (aynı), ROOT = sınama ağacı, iki TZ, her biri ayrı `/dev/shm/dy3-zincir/<TZ>`.
| iddia (rapor §4.6) | TUR 10 | DY3 | sonuç |
|---|---|---|---|
| üretim: istek sayısı / müşteri / tohum | 3.782 / 30 / 2510 | 3.782 / 30 / 2510 (109 sn) | AYNI |
| her şirket: şema 54; accounts 38, account_entries 1.739, plans 3, plan_entries 5, invoices 48, cheques 4, stock_moves 49, payments 2, cash_entries 3, doubtful_receivables 1, bank_lines 52; vat_offsets 001: 17, 002: 24; Mutabakat yeşil, kırmızı yok | (aynı) | iki şirkette `sayilar` sözlüğü TUR 10'unkiyle BİREBİR | AYNI |
| zincirin 15 ADIM satırı + BILINEN + SONUC (göç 54 → 63; Mutabakat açılış; 001 ön izleme yalnız `kdv-mahsup-yapilmamis` [2026-12] + uyarı [2025-07…12]; kuru koşu / takaslı devir 'done' iki şirket; öbür şirket değişmedi; devirli = devirsiz; Vade Takip 280 / 275; Geç Yüklenen Öğrenci 8.000, Ocak 'Önceden Ödenen (Açılış)' 4.000; KDV 191 4.512 · 391 −14.973,60 · 360 −30.012 / 002 360 −40.219,20; 153 37.484 = 37.504 − 20; özkaynak −3.457.374 / −3.460.654) | `d4a10-is5/zincir-<TZ>.txt` | şirket kimliği (`sirket-<uuid>` → `sirket-002`) eşlenince 17 satırın 17'si BİREBİR (UTC ve İstanbul ayrı `diff`) | AYNI |
| 'SONUC AYNI farklar=0'; tek izinli fark S-D4A8-2 = B BİLİNEN FARKI (001 KDV Özeti Ocak 2027 'Mahsup Edilmemiş Ay: Temmuz 2025 … Aralık 2025' devirsizde var, devirlide yok) | iki TZ | iki TZ: 'SONUC AYNI farklar=0' + aynı BILINEN satırı | AYNI |
Zincirin süresi (bilgi): UTC 14 sn, İstanbul 17 sn (kanit.mjs `sure_sn`). v2.5.1 kopyası `/dev/shm/dy3-v251` ve üretilen veri (not defteri `dy3/v251/veri`, 9,5 MB) TAM yoluyla silindi.

## DENENMEYEN (adıyla, nedeniyle)
- İş 10 (b) çalışma dalında aynı dosya / (c) iki kez yeniden koşu: kırmızı OLMADIĞI için gerekmedi; `/dev/shm/dy3-cal` kurulmadı.
- İş 6'da TUR 10 ucunda (`/dev/shm/dy3-mut10`) ek mutant koşusu: geçersiz ya da yaşayan mutant OLMADIĞI için gerekmedi.
- İş 2'nin UTC koşusu ayrıca yapılmadı — görev metni gereği UTC'yi İş 10'un tam testi kapsıyor (269 dosyanın hepsi tam test kümesinde, hepsi geçti).
- İş 5 iki tarafta `--senaryo` ile bölünmedi (tek parça); t9 koşusu 30 dk'yı ~2 dk aştı (yukarıda §5).
- İş 7 A–C parçaları `.git`'li kopyada ayrıca koşulmadı: arşiv kopyasında mutantsız sağlama 77 / 77 (atlanan 0) gösterdi, kırmızılar mutanttan.
- İş 11'deki araçlar ÇALIŞTIRILMADI (görev: kuru denetim); okuma not defterindeki çözümleyiciyle.
- Uçtan uca (Playwright) senaryolar, CI, Windows, hız ölçümü: bu görevin kapsamında değil (İş 9 bilerek hız ölçümü değil; süreler yorumlanmadı).
- Bağımsız (kodu görmeyen) gözden geçirme ve dar kontrol: bu görev kod yazmayan doğrulama yardımcısı; ana oturuma ait.

## DOĞRULANMADI
- TUR 10 §10'un 'ÖLÇÜLEMEDİ 10 = 10' sayısının yöntemi (sürücü çıktısında aynı sayıyı bulamadım; bulduğum karşılık 'ÖN DENETİM DURDURUR' listesi 10 = 10 satır — tahmin). TUR 10'un etkisi (−4 ÖLÇÜLEMEDİ, +14 AYNI) iki koşuda aynı.
- İş 11 çözümleyicisinin eski / geçersiz okumaları (46 okuma, hepsi fb6c9295e'de de var) aracın kendi koşusuyla karşılaştırılmadı — bir kısmı aracın çok adımlı ya da tümünü değiştir yönteminden kaynaklanıyor olabilir.
- İş 8'de ikinci şirketin klasör adı TUR 10'un kanıtında `sirket-<uuid>`; karşılaştırma bu ad `sirket-002`'ye eşlenerek `diff` ile yapıldı (eşleme dışında 17 satır birebir) — eşlemenin kendisi bir yorumdur.
- İş 2 parça 2 sırasında öldürülen chrome-headless sürecinin (pid 3376) sahibi bilinmiyor; benim koşularımın hiçbiri tarayıcı açmadı ve hepsi tam sayıyla bitti.

## KULLANICIYA SORULMALI
YOK (para / defter kuralı yorumu gerektiren bir ayrışma çıkmadı).

## BULGULAR (önem sırasıyla)
| önem | bulgu | yeniden üretim | öneri (düzeltme YAPILMADI) |
|---|---|---|---|
| DÜŞÜK (test aracı) | `kilit-mutasyon-251.mjs` görev metnindeki `git archive` kopyasında T1–T9'u 'YAŞIYOR' gösteriyor; nedeni kopyada `.git` olmaması → `kilit4b1-tablo-252` `v2.5.1` etiketini bulamayıp atlanıyor (`# tests 0`) | iki TZ; `.git`'li kopyada (`worktree add --detach`) dokuzu iki TZ'de YAKALANDI | araç `tests 0` / atlanmış koşuyu 'BELİRSİZ (test atlandı)' yazsın; aracın başlık yorumu ve görev metni kopyayı `git worktree add --detach` ile kursun (D4a TUR 11 İş K'ya — ana oturum kararı) |
| DÜŞÜK (süreç) | İş 5'in t9 sürücü koşusu 1.906 sn (30 dk sınırı ~2 dk aşıldı; yük altında) | kayıt `is5/dy3-surucu-t9.json` | bir dahaki koşuda `--senaryo` ile iki parça |
| bilgi | İş 11: TUR 6–10'un yeni getirdiği tek geçersiz mutasyon `kilit-mutasyon-251` M10 (bilinen; D4a TUR 11 İş K) | `is11/` | — |

## KOPYALAR (hepsi kendi oluşturduklarım; silinenler TAM yoluyla)
| kopya | ne için | durum |
|---|---|---|
| `/dev/shm/dy3-sin` (git worktree, dal `dy3-sinama`) | sınama ağacı | KALDI (görev gereği; ana oturum buradan okur) — `node_modules` bağlantısı izlenmeyen dosya olarak duruyor |
| `/dev/shm/dy3-t9` (worktree, seyrek) | TUR 10'suz taban (İş 5, İş 9) | SİLİNDİ — `git -C /home/user/ofis---y-netimi worktree remove --force /dev/shm/dy3-t9` |
| `/dev/shm/dy3-e10` (worktree, seyrek) | TUR 10'un kendi tabanı (İş 1) | SİLİNDİ (worktree remove --force) |
| `/dev/shm/dy3-u10` (worktree, seyrek, `t252-d4a10-uc`) | İş 10 test sayımı (`tam/sayim/`) | SİLİNDİ (worktree remove --force) |
| `/dev/shm/dy3-mut` (worktree, seyrek) | İş 6 TUR 10 mutantları | SİLİNDİ (worktree remove --force) |
| `/dev/shm/dy3-kmut` (`git archive` kopyası) | İş 7 A–C | SİLİNDİ (`rm -rf /dev/shm/dy3-kmut`) |
| `/dev/shm/dy3-kmutg` (worktree) | İş 7 D (T1–T9, `.git`'li) | SİLİNDİ (worktree remove --force) |
| `/dev/shm/dy3-v251` (worktree, seyrek, `v2.5.1`) | İş 8 veri üretimi | SİLİNDİ (worktree remove --force) |
| `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dy3/v251/veri` | İş 8 üretilen veri (9,5 MB) | SİLİNDİ |
| `/dev/shm/dy3-zincir` (`UTC` / `Europe-Istanbul` alt klasörleri) | İş 8 zincirin çalışma kopyaları | SİLİNDİ |
| `/dev/shm/dy3-cal-kuru` (`git archive fb6c9295e`) | İş 11 çalışma dalı karşılaştırması | SİLİNDİ |
| `/dev/shm/dy3-surucu-t9`, `/dev/shm/dy3-surucu-sin` | İş 5 sürücü çıktıları | SİLİNDİ |
| `/dev/shm/dy3-veri-t9-UTC`, `/dev/shm/dy3-veri-sin-UTC`, `/dev/shm/dy3-veri-t9-Europe-Istanbul`, `/dev/shm/dy3-veri-sin-Europe-Istanbul` | İş 9 veri kopyaları | SİLİNDİ (her biri koşusundan hemen sonra) |
| `/dev/shm/dy3-tmp` | TMPDIR | SİLİNDİ (bütün koşular bittikten sonra; 478 MB) |
`git worktree prune --dry-run` boş (dy3 artığı yok); `/dev/shm`'de yalnız `dy3-sin` kaldı. Not defterindeki `scratchpad/dy3/` (betikler, ham konsol çıktıları, kanit.mjs kayıtları) duruyor; depoya giden kopyaları `docs/kanit/2026-12-04/dy3-d4a10/`'da.

## YEDEK DALI
`git ls-remote origin claude/ajan-252-dy3` (bu bölüm yazılmadan hemen önce): `3280cb9239ea762d43899861c306bb1994f0bf9a` (İş 9 kanıtı). Rapor commit'i 69253bfd41a6c1cf0f6fbc14633c51d8c49d88e6 olarak gönderildi (`ls-remote` ile okundu); bu satırı düzelten commit onun üstünde — son karma devir iletisinde. Bütün gönderimler zorlamasız kabul edildi; çalışma dalına / master'a / etiketlere gönderim YOK.

## ANA OTURUMUN YENİDEN KOŞMASI İÇİN EN KISA PARÇA
İş 1'in dört yeni testi, sınama ağacında (kayıt `is1/dy3-is1-yeni-<TZ>.json`, ~20 sn / TZ; BEKLENEN 25 / 25):
`cd /dev/shm/dy3-sin && TZ=Europe/Istanbul LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 node /home/user/ofis---y-netimi/tools/kanit.mjs kos ana-dy3-is1 -- node --test --test-concurrency=1 test/devir-d4a10-sur7.test.mjs test/devir-d4a10-kapi.test.mjs test/devir-d4a10-cari-mizani.test.mjs test/devir-d4a10-kdv-kapsam.test.mjs`
İkinci seçenek (kilit çekirdeği, ~40 sn): İş 7 parça C — `node test/kilit-mutasyon-251.mjs --kopya <git archive kopyası> --secim R1,R2,R3,R4,R5,R6,R7,R8,R9` → BEKLENEN 9 / 9 YAKALANDI (kayıt `is7/`).
