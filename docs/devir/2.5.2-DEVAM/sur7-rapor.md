# Devir sürücüsü raporu — sürücü bakımı 7 (2.5.2; kâhinin devir bakımları 2–3 senaryoları ↔ programın DEVİR PLANI)

## SONUÇ (kısa)
Kâhinin devirli **69 senaryosu** (eski 44 + devir bakımları 2–3'ün yeni 25'i) programın devir planıyla iki saat diliminde karşılaştırıldı: **7.076 denetim / TZ**
(rapor satırı + red; kos.mjs `# tests`), iki TZ'de sayılar **birebir aynı**: **AYNI 6.811 · U 45 · P 3 · K 45 (42 satır + 3 red) · R 12 (11 satır + 1 red) ·
ÖLÇÜLEMEDİ 160 · SUSMA 0 · SINIFLANMADI 0**; ayrıca uygulanamayan olay 493 / TZ (hepsi U — devirden sonraki, kimlikli), sınıfsız adım farkı 0. **SINIFLANMADI = 0 iki TZ'de** (ana oturumun
koşusunda yeni 25'in 14'ünde UTC 279 / İstanbul 246 satır + red farkı 15 + rastgele-7'de sınıfsız adım farkı 2 vardı). **s140'ın saat dilimi farkı SÜRÜCÜDEYDİ** (programda
saat dilimine bağlı para farkı YOK): sürücü Excel yükleme anını İstanbul duvar saati yerine mutlak an olarak kuruyordu; en küçük üretimde eski sürücü UTC'de 33 SINIFLANMADI,
İstanbul'da 0; yeni sürücü iki TZ'de 0 (§1). **Program hatası önerisi BİR sınıf (P, rastgele-7'de 3 satır)**: Excel / Sheets kartının "Excel'de ödenmiş" kısmı Kayıt Tarihi'nde
değil yükleme gününde yazılıyor — Kayıt Tarihi ≤ K < yükleme günü olan kartta K günü cari modülü ≠ defter (S-KD-3 = B ile çelişki; 94aef13c'de de VAR, devir / kilit getirmedi).
**K önerisi bir sınıf** (45 satır: kâhin, sonraki karar S-KSEML-1 = A'nın yasakladığı Mahsup Et'i bekliyor), **R iki sınıf**: açık soru S-K3-1 ile örtüşen s137d (11) ve YENİ
soru R-7-1 (K'den sonra tarihli "Açılış Olabilir" adayı devri durdurur mu — s141, 1 red). Öz denetim **22 / 22 KIRMIZI** (eski 6 + yeni 5 bozma × 2 TZ). Devir dışı gerileme yok (102 senaryo: İstanbul 102 / 102 birebir; UTC 101 / 102 — tek fark s91, s140 düzeltmesinin amaçlanan sonucu: UTC artık İstanbul'la aynı). Eski 44 senaryonun
sayıları ana oturumun koşusuyla iki yerde ayrışıyor, ikisi de açıklandı (rastgele-7: bu bakımın sınıflaması; s73: KİLİT PAKETİ — bir gecikmiş satırı AYNI → U, §2.3).

## 1. s140 SAAT DİLİMİ FARKI — kök neden SÜRÜCÜDE (programda saat dilimine bağlı para farkı YOK)
- **Belirti** (ana oturum 02.12): s140 UTC'de 33 SINIFLANMADI (örn. bil_K cari C2 program 500,00 · kâhin 0), İstanbul'da 0.
- **En küçük yeniden üretim** (`devir_uretim7.py` `u140-kayit-tarihi-k1`): s140'tan yalnız EX3 (C2, Toplam 500,00, Kayıt Tarihi **01.01.2027 = K+1**, yükleme anı
  `2027-01-01T00:30:00+03:00`) + bil_K + devir.

  | Sürücü | UTC | Europe/Istanbul |
  |---|---|---|
  | ESKİ (t252-sur7-taban; yükleme anı mutlak an) | **SINIFLANMADI 33** — bil_K 120 / C2 500,00 · 519 −500,00; arşiv 120 \| C2, 519; yeni yıl; ekstre; kart_var EX3 (kâhin 0 / yok) | 0 (AYNI 21) |
  | YENİ (bu bakım; yükleme anı İstanbul duvar saati) | 0 (AYNI 21) | 0 (AYNI 21) |

  Kanıt: `docs/kanit/2026-12-03/sur7-uretim-taban-konsol.txt` (eski sürücü, 33 satır dökümüyle), `sur7-uretim-bu-konsol.txt` (yeni sürücü, iki TZ).
- **Kök neden:** kâhinin yükleme anı İSTANBUL DUVAR SAATİDİR (README K-D 2 KD2-4 — yükleme günü İstanbul yerel günü). Eski sürücü sahte saati o MUTLAK ana kuruyordu:
  TZ=UTC sürecinde 01.01.2027 00:30 İstanbul = 31.12.2026 21:30 UTC → programın "bugün"ü (sürecin yerel günü) 31.12.2026; Excel'in Kayıt Tarihi (01.01.2027) "gelecek" olur ve
  program Kayıt Tarihi'ni bugüne çeker (`server/routes/plans.mjs` `scheduledStart`: `registeredOn <= today() ? registeredOn : today()`) → kart eski yıla düşer. Sürücü öbür
  BÜTÜN olaylarda günü sürecin yerel duvar saatiyle kurar (olay günü = yerel öğlen); yalnız yükleme anı mutlak andı — tutarsızlık sürücüdeydi. Yeni sürücü yükleme anını her
  saat diliminde AYNI duvar saatine kurar (`program.mjs` `istanbulDuvar`; Europe/Istanbul'da önceki davranışla bayt bayt aynı).
- **Programda neden hata DEĞİL:** program "bugün"ü makinenin yerel gününden okur (bütün tarih yolları gibi); İstanbul saatli makinede 01.01 00:30'da bugün 01.01'dir, kart yeni
  yıla girer (İstanbul koşusu iki sürücüde de AYNI). Geleceğe Kayıt Tarihi'ni bugüne çekmek kâhinin hijyen kuralıyla (Kayıt Tarihi ≤ yükleme günü) aynı yönde.
- **Dişi:** öz denetimin `kayitgunu` bozması (K+1 Kayıt Tarihli kartın maddesi K kapanışına eklenir — kart bir gün kaymış gibi) iki TZ'de KIRMIZI (0 → 8) (§9).

## 0. EŞLEME TABLOSU EKİ (koddan ÖNCE yazıldı; 2.5.1 eşleme tablosu `docs/devir/2.5.1-DEVAM/sur-rapor.md` §0 AYNEN sürer)

Kaynaklar: kâhin README "Kâhin bakımı K-D 2 → Sürücü için — devir reddinin ve ret nedenleri kümesinin çıktı sözleşmesi", "Kâhin bakımı K-D 3 → Sürücü için — K-D 3 çıktı
sözleşmesi"; programın dışa açık uçları (yönetim / çalışma alanı API'si; istemci dosyaları `client/assets/admin.js`, `hof-invoices.js` ile aynı gövde) ve ön denetimin DURDURUR
maddeleri (`server/lib/devir/preflight.mjs`; d3 / d3t2 / d4a1 / d4b1 raporları). Yeni 25 devirli senaryonun kullandığı olay türlerinden sürücüde OLMAYANLAR yalnız üç:
`donem_kilidi_ac` (8 olay), `hesapsiz_pos` (4), `devir_kapanisi` (1). Öbür yeni alanlar: devir reddinin `nedenler` kümesi, `taksit_excel.yukleme_ani` (S-KD-3 = B), mahsubun `id`'si
(`sil {kaynak: <mahsup>}`).

### 0.1 Yeni olay türleri ↔ programın ucu
| Kâhin olayı | Programın ekrandaki yolu → ucu | Not / sınır |
|---|---|---|
| `donem_kilidi_ac {tarih}` (kilit `tarih`e geri alınır) | Yönetim › Sistem › Dönem Kilidi: "Son Kapalı Gün (Dahil)" = tarih → Kilitle → `PUT /api/admin/period-lock {lockedUntil: tarih}` | sonra dondurmanın bitmesi beklenir (var olan `donmaBekle`); sürücünün kilit kaydı (`program.kilit`) güncellenir (Kural Farkı Düzeltme Fişi kilit + 1'e yazılır) |
| `donem_kilidi_ac {}` (kilit tamamen kalkar) | Dönem Kilidi › Kilidi Kaldır → `PUT /api/admin/period-lock {lockedUntil: ""}` | ekran ön koşulu: `GET /api/workspace/ledger/lock` `unlock.allowed = false` ise düğme pasif — istek GÖNDERİLMEZ, kayıt "red / ekran" (kod = `unlock.code`); `kural_farki_duzelt`'in pasif düğme düzeniyle aynı |
| `hesapsiz_pos {cari, tutar, tarih}` (hesabı atanmamış POS tahsilatı) | cari kartı › Tahsilat, yol POS, POS seçilmeden → `POST /api/workspace/accounts/:id/entries {kind: in, method: card}` | programda POS tahsilatı yalnız TANIMLI POS YOKKEN hesapsız kalır (`lib/bank/pos.mjs pick`: POS tanımlı değilse `fin_ref` boş → 108.00); senaryoda bir POS açılmışsa ekranda hesapsız POS tahsilatı girilemez → `api_yok` (eşleme sınırı, nedeniyle) |
| `devir_kapanisi {tarih, yol: "pos", pos?}` | Banka Hesapları › yeni hesap (açılış günü = tarih, açılış 0,00) → Kurulum ve Aktarım Sihirbazı (Devir Kapanışı açık, eski havale bağlama yok) → `POST /api/workspace/bank/accounts` + `POST /api/workspace/bank/setup {accountId, carryClose: true, assign: "none"}` | programda Devir Kapanışı bir hesabın kurulumunun parçası (açılış gününden önceki 102.00 / 108.00 bakiyesi kapanır — `lib/bank/accounts.mjs carryOf`); yol ayrımı YOK (POS + banka birlikte). Sürücü kâhinde olmayan 0 bakiyeli bir hesap açar (anahtar `DK<tarih>`, karşılaştırmada 0 hücre yok sayılır). `pos` alanı (POS hesabı düzeyi) programda karşılıksız → yalnız tarih kullanılır |
| `sil {kaynak: <mahsup id>}` (Mahsup Et silinir) | fatura kartı › Mahsuplar › Sil → `DELETE /api/workspace/invoices/:fatura/offsets/:offsetId` | sürücü mahsubun `offsetId`'sini (POST yanıtı) saklar; önceden mahsubun kimliği tutulmuyordu → `api_yok` "silinecek kayıt programda yok" (s137b) |
| `taksit_excel.yukleme_ani` (S-KD-3 = B: sayıları DEĞİŞTİRMEZ; yalnız hijyen — Kayıt Tarihi ≤ yükleme günü) | Taksitler › Excel / Sheets'ten Yükle — yükleme anı = sahte saatin anı | bkz. §3 (s140): kâhinin anı İstanbul duvar saatidir; sürücü her saat diliminde AYNI duvar saatini kurar |

### 0.2 Yeni red kodları ↔ ön denetimin DURDURUR maddeleri / 409 kodları (anlamıyla)
Kâhinin devir red kaydı artık `nedenler` KÜMESİDİR (K-D 2 KD2-5; `kod` = ilk eleman). Karşılaştırma: programın DURDURUR kodları eşleme tablosuyla kâhin kodlarına çevrilir, KÜMELER
karşılaştırılır (önceden programın kodu yalnız kâhinin `kod`'uyla — tek eleman — karşılaştırılıyordu).

| Kâhin kodu (durum) | Programın maddesi (`onDenetim.durdurur[].kod` — başlık) | Anlam eşlemesi |
|---|---|---|
| `DEVIR_ACILIS_OLABILIR` (onay bekleyen aday, "tarihi ne olursa olsun") | `acilis-olabilir` (Açılış Olabilir Kayıtları Onaylayın) — program yalnız K ve öncesi tarihli adayı sayar | birebir (tarih kapsamı ayrışırsa fark — §2) |
| `DEVIR_KURAL_FARKI` (fişle düzeltilebilir fark, etkin fiş yok; kilit < K) | `kural-farki` (Kural Farkı Düzeltme Fişi'ni Yazın) | birebir |
| `DEVIR_KURAL_FARKI` + `DEVIR_KURAL_FARKI_YENI_YIL` (KD2-3 (a): fişsiz fark VE kilit ≥ K → fiş K+1'e düşer; iki neden birlikte) | `kural-farki-kilit` (Kural Farkı Eski Yılda Düzeltilmeli — "kilitli dönemde … Kural Değişikliği Farkı var ve Kural Farkı Düzeltme Fişi kilit yüzünden K+1 tarihine, yani yeni yıla düşüyor") | TEK program maddesi = İKİ kâhin nedeni: madde "düzeltilmemiş fark" (S-3) ile "fiş yeni yıla düşer" (S-KD-2) durumlarını birlikte söyler → { `DEVIR_KURAL_FARKI`, `DEVIR_KURAL_FARKI_YENI_YIL` } |
| `DEVIR_KURAL_FARKI_YENI_YIL` (KD2-3 (b): etkin fiş K'den sonra) | `kural-farki-fis-yeni-yilda` (Kural Farkı Fişi Yeni Yılda) | birebir |
| `DEVIR_KURAL_FARKI_ALT_DEFTER` (S-KD-1) | `kural-farki-alt-defter` (Kilidi Açıp Yeniden Kilitleyin) | birebir (JSON senaryosu yok — kâhin yalnız birim testinde; DENENMEYEN) |
| `DEVIR_YIL_DEVREDILDI` / `DEVIR_SONRAKI_YIL_DEVREDILDI` (KD2-7) | `devir-yil-devredilmis` / `devir-sonraki-yil-devredilmis` | birebir; ama program devri UYGULAMIYOR (D4b TUR 2 — takas) → ikinci devir hep "bekleyen" (U `D4-IKINCI-DEVIR`), red karşılaştırılamaz |
| `KILIDI_AC_DUZELTME_FISI` (S-KD2-3 = A; `donem_kilidi_ac` reddi) | `PUT period-lock` 409 `rule-diff-correction-active` ("Önce Düzeltme Fişini Ters Kaydedin"); Kilidi Kaldır'da düğme pasif (`unlock.allowed = false`, aynı kod) | devir DIŞI olay reddi: "ikisi de reddetti" = AYNI (var olan red karşılaştırması) |
| (kâhinde yok) `devir-yarim-kalmis`, `e-belge-*`, `taslak-fatura`, `banka-isi`, `defter-mutabakati`, `dondurma-suruyor`, `plan-*`, `degismez-*` | — | 2.5.1 §0.2 AYNEN (kâhin kabul ederken program bunlarla durursa FARK) |

### 0.3 Kâhinin devir raporunun yeni alanları ↔ plan
| Kâhin alanı | Plan | Eşleme |
|---|---|---|
| `acilis.acik_kalemler` (S-T2-1 ayrılmış durum; S-T5-1 bakiyesi 0 caride ayrılmış kalem) | `newYear.cariler[].satirlar[tur = acik-kalem]` + `newYear.mahsupAyirmalari` | var olan açık kalem eşlemesi (§0.3 2.5.1) AYNEN; `mahsupAyirmalari` yalnız gösterim (kâhinde karşılığı yok) |
| `acilis.ekstre` (S-T5-1: bakiyesi 0 caride Devir Bakiyesi / Borç–Alacak Toplamı + açık kalem) | `cariler[].satirlar` | var olan ekstre eşlemesi AYNEN |
| 108.00 açılışı (`devir_pos_atanmamis`, K-D 2 KD2-6) | `newYear.banka[]` `alt: "108.00"` (d3t2 §1: atanmamış 108.00 aynen) | anahtar `108.00` (2.5.1 §0.3 AYNEN) |
| `kapanis` (S-KD-2 yolu: fiş eski yılda → kâr fiş tutarı kadar azalır) | `archive.donemSonucuMinor`, `kapanisFisleri[N-07]` | var olan kapanış eşlemesi AYNEN |
| `donem_toplamlari` raporu (S-UZ-1) | yalnız devirden SONRA (s147 yeni yıl / arşiv) → program devri uygulamıyor | U `D4-YENI-YIL-RAPOR` / `D4-ARSIV` (bekleyen) |
| `susmalar` {kural: KD3-AF} (Açık Faturalar susması) | — | yeni senaryolarda devirden sonraki raporlarda → bekleyen (karşılaştırılmaz) |

### 0.4 Eşlenemeyen (ÖLÇÜLEMEDİ — neden)
- `devir_kapanisi.pos` (POS hesabı düzeyi; kâhin KD3-17 (iii)): programın Devir Kapanışı hesap kurulumuna bağlı, POS hesabı ayrımı yok — senaryolarda YOK (yalnız kâhin birim testi).
- `hesapsiz_pos` senaryoda POS tanımlıyken: programda ekran yolu yok (yukarıda) — senaryolarda YOK.
- Excel / Sheets şablonu düzensiz vade (s126 EX1 — 2.5.1 AYNEN; s147 EX1 aynı sınıf: 01.07 / 01.08 / 01.02.2027 — şablon aylık eşit taksit üretir).
- Devirden SONRAKİ her şey (B): 2.5.1 §0.4 AYNEN → U (bekleyen; kural kimliği + paket).

## 2. SONUÇ TABLOSU (senaryo × sınıf; UTC ve Europe/Istanbul HER senaryoda birebir aynı — `docs/kanit/2026-12-03/sur7-devirli-tablo.txt`)
Sütunlar: rapor satırları (fark.json `ozet`) · red farkı (sınıfıyla) · uygulanamayan olay (sınıfıyla; hepsi U = devirden sonraki, kimlikli) · sınıfsız adım farkı.

### 2.1 Yeni 25 senaryo (kâhin devir bakımları 2–3)
| Senaryo | Rapor satırları | Red farkı | Olay | Adım |
|---|---|---|---|---|
| s136a-kd2-mahsup-k-oncesi-alis-devirli | AYNI=58 | — | U=5 | 0 |
| s137a-kd2-mahsup-kismi | AYNI=58 | — | U=3 | 0 |
| s137b-kd2-mahsup-devirden-once-silindi | AYNI=58 | — | U=3 | 0 |
| s137c-kd2-mahsup-devirden-sonra-silindi | AYNI=58 | — | U=4 | 0 |
| s137d-kd2-mahsup-kilit-K-iken-yazildi | AYNI=47 **R=11** | — | U=3 | 0 |
| s138a-kd2-mahsup-k-oncesi-satis-devirli | AYNI=57 **K=10** | **K=1** | U=4 | 0 |
| s139a-kd2-kilit-K-fis-yeni-yila | AYNI=76 | — | U=3 | 0 |
| s139b-kd2-kilit-tamamen-acilir | AYNI=76 | — | U=4 | 0 |
| s140-kd2-excel-kayit-tarihi-devir | AYNI=83 | — | U=3 | 0 |
| s141-kd2-ret-nedenleri-kumesi | AYNI=81 | **R=1** | — | 0 |
| s142-kd2-ayni-yil-ikinci-devir | AYNI=57 | — | U=8 | 0 |
| s143a-kd2-hesapsiz-pos-devir-kapanissiz | AYNI=86 | — | U=3 | 0 |
| s143b-kd2-hesapsiz-pos-devir-kapanisli | AYNI=86 | — | U=3 | 0 |
| s145-kd3-kart-kapat-belge-tarihi | AYNI=75 U=2 | — | — | 0 |
| s146a-kd3-bm5-k-sonrasi-kart-kapat-devirli | AYNI=69 | — | U=4 | 0 |
| s147-kd3-uzman-ilk-kabul-raporlar | AYNI=97 ÖLÇÜLEMEDİ=2 | — | U=5 | 0 |
| s148a-kd3-kilidi-ac-etkin-fis-kilit-K-oncesi | AYNI=78 | — | U=1 | 0 |
| s148b-kd3-kilidi-ac-etkin-fis-kilit-K | AYNI=76 | — | U=3 | 0 |
| s149a-kd3-st51-bakiye-sifir-sadece-bakiye | AYNI=44 **K=16** | **K=1** | U=4 | 0 |
| s149b-kd3-st51-bakiye-sifir-borc-alacak | AYNI=44 **K=16** | **K=1** | U=4 | 0 |
| s150-kd3-stok-urun-urun-devir | AYNI=113 | — | U=1 | 0 |
| s151-kd3-evrak-yon-durum-devir | AYNI=139 | — | U=8 | 0 |
| s152-kd3-bm6-odeme-kalemi-devir | AYNI=94 | — | U=2 | 0 |
| s155-kd3-devri-yenile-st21 | AYNI=58 | — | U=5 | 0 |
| s156-kd3-zincirleme-devir-st21 | AYNI=57 | — | U=9 | 0 |
| **Toplam / TZ** | **AYNI 1.825 · K 42 · R 11 · U 2 · ÖLÇÜLEMEDİ 2 · SINIFLANMADI 0** | K 3 · R 1 | U 92 | 0 |

### 2.2 Eski 44 senaryo
Toplam / TZ: **AYNI 4.986 · U 43 · P 3 · ÖLÇÜLEMEDİ 158 · K 0 · R 0 · SUSMA 0 · SINIFLANMADI 0**; red farkı 0; uygulanamayan olay 401 (hepsi U); sınıfsız adım farkı 0. AYNI dışı satırı olanlar:
rastgele-1 / -2 / -3 (U 4 · ÖLÇÜLEMEDİ 34'er), rastgele-7 (U 4 · **P 3** · ÖLÇÜLEMEDİ 50), s04 (U 4), s126 / s27 / s50 (ÖLÇÜLEMEDİ 2'şer), s132 (U 1), s56 (U 3), s63 (U 7),
s66 (U 6), s73 (U 6). Öbür 32 senaryo yalnız AYNI (+ devirden sonraki U olaylar).

### 2.3 Ana oturumun koşusuyla (02.12 18:02–18:16, kilit HARİÇ ağaç) senaryo senaryo karşılaştırma (iki TZ aynı)
- Eski 44'te YALNIZ iki senaryo ayrışıyor:
  - **rastgele-7**: ÖLÇÜLEMEDİ 51 → 50, SUSMA 2 → 0, P 0 → 3, sınıfsız adım farkı 2 → 0 — BU BAKIMIN sınıflaması (§12: SUS-R7-S-KD-3 kalktı — kâhin S-KD-3'ü işledi;
    bil_canli_K C4 ve EXD1 → P önerisi; iki sınıfsız adım farkı → `OLC-R7-SAAT-K-SONRASI/ADIM-POS-IADESI`).
  - **s73-s24-devir-k-kilidi: AYNI 86 → 85, U 5 → 6 — KİLİT PAKETİ (t252-kilit3-uc) getirdi**, sürücü değil. Satır `g2b gecikmis:C2` (01.02.2027, kilit 31.12.2026'ya
    ilerletildikten sonra): kilitsiz ağaçta program 100,00 = kâhin 100,00 (F5 açık, vadesi 05.01 geçmiş); kilitli ağaçta program 0,00 (programın Açık Faturalar'ında C2: F4
    100,00 vade 31.03 açık, F5 kapalı) · kâhin 100,00 · "bugün" 0 → karşılaştırıcı "program = bugün" kuralıyla U (kimlik D4-M2 / Ç5-(2) / Ç5-(3) / Ç5-B1 / Ç5-S8) verdi.
    Kurgu: F2 (03.11, vade 30.11) · P2 bağsız nakit 100,00 (20.12) · T2 100,00 (10.01.2027) F2'ye BAĞLI · sonra kilit 30.11 → 31.12. Kilit anında P2 F2'yi kapatıyor; kilitten
    SONRA tarihli T2'nin bağlandığı F2 kilit anında kapalı → T2'nin kesilen tutarı nereye gider: program F5'e (vadesi en erken), kâhin F4'e (F5 açık, gecikmiş). Bu, açık soru
    **S-K3-1'in tahsilat bağı eşi** (S-K3-1 Mahsup Et için). Sınıf U kaldı (karşılaştırıcıda "program = bugün" U'su elle sınıfın önünde — §15), ama **R önerisi**: S-K3-1
    ile örtüşür, YENİ soru açılmadı (§5.2). Yeniden koşu: `diff` iki koşunun `s73-s24-devir-k-kilidi.fark.json`'u (ana oturum `scratchpad/k252-dv/sur-devir/UTC`, bu bakım
    `scratchpad/sur7d/cikti-devirli-UTC/UTC`); program çıktısının `raporlar.g2b.acik_faturalar`'ı ayrımı gösterir.
- Yeni 25'te ana oturumun SINIFLANMADI'ları (UTC 279 / İstanbul 246 satır, red farkı 15) bu bakımda: s137b (11), s139a (24 + 3 red), s139b (26 + 2 red), s140 (33, yalnız UTC),
  s141 (24 + 3 red), s143a (24), s143b (32), s148a (26 + 1 red), s148b (24 + 2 red) → **AYNI** (yeni olay eşlemeleri: Mahsup Et silme, Dönem Kilidi aç / kaldır, hesapsız POS,
  Devir Kapanışı, ret nedenleri kümesi; s140 yükleme anı); s137d (11) → **R** (S-K3-1); s138a (10 + 1 red), s149a / s149b (16 + 1 red'er) → **K**; s141'in 1 redi → **R-7-1**;
  s147 (2) → **ÖLÇÜLEMEDİ** (Excel şablonu düzensiz vade).

## 3. P ÖNERİLERİ (kararı veren ben değilim — öneri; `siniflama.json` `P-D-EXCEL-ODENEN-YUKLEME-GUNU/*`)
**P-1 (7): Excel / Sheets'ten yüklenen taksit kartının "Excel'de ödenmiş" kısmı YÜKLEME GÜNÜNDE yazılıyor (S-KD-3 = B: kart ve defter maddesi KAYIT TARİHİ'ne göre).**
- Senaryo: rastgele-7 EXD1 (C4; Kayıt Tarihi 15.11.2026, Ödenen 100,00, yükleme 05.01.2027) — 3 satır: `kart_acik_taksitler:EXD1` (devir, iki seçenek) ve `bil_canli_K cari:C4`.
- En küçük yeniden üretim (`devir_uretim7.py` `u-excel-odenen-k-sonrasi`): C1, Toplam 900,00 (3 × 300,00; vade 15.12 / 15.01 / 15.02), Ödenen 100,00, Kayıt Tarihi 15.11.2026,
  yükleme 05.01.2027 10:00; K = 31.12.2026. **bil_K Cari Mizanı C1: program 900,00 · kâhin 800,00** (ana 120 iki tarafta 800,00 — AYNI) → K günü **cari modülü ≠ defter**;
  devir planı kartın açık taksitlerini Ödenen'siz taşır: **ilk taksit program 300,00 · kâhin 200,00** (iki seçenek). Denetim eşi `u-excel-odenen-kayit-gunu` (aynı kart, yükleme
  Kayıt Tarihi'nde) **AYNI** → fark yalnız yükleme gününden. İki TZ aynı.
- Planın alanı: `newYear.kartlar[].taksitler` (açık taksit) ve K günü Cari Mizanı (`bil_K`); defterde 120 doğru.
- Neden (koddan okundu): Excel yüklemesi ödenmiş kısmın açılış satırını `openingDate = today()` ile (yükleme günü) yazıyor (`server/routes/plans.mjs` `createScheduled`),
  defter maddesi (T − P) ise Kayıt Tarihi'nde.
- Aynı kök neden devir DIŞINDA da görünüyor: s91 (Kayıt Tarihi 10.02, yükleme 10.03) 09.03 Cari Mizanı C1 program 30,00 · kâhin 20,00 · defter 120 AYNI — bugün var olan
  s91 kuralıyla ÖLÇÜLEMEDİ (kuralın açıklaması KG-5'in "ekstre ↔ defter ayrışması BİLİNEN SINIR" okumasına dayanıyor; program defter maddesini S-KD-3 = B ile Kayıt Tarihi'ne
  aldı, açık kalan yalnız "Excel'de ödenmiş" satırı). Ana oturum isterse sınıfı P-1'e bağlanır (§15). DİKKAT: KG-5'in BİLİNEN SINIR'ı aynı yıl içindeki ayrışmayı kabul ediyordu;
  K sınırında ise devir planı yeni yıla kartı Ödenen'siz (900,00), cariyi 800,00 taşıyor — yeni yılda kart kalanı ≠ cari bakiyesi. Ana oturum bunu KG-5 BİLİNEN SINIR'ının
  içinde sayarsa P-1 'KULLANICIYA SORULMALI' olur (A — öneri: "Excel'de ödenmiş" satırı Kayıt Tarihi'nde, K'de 800,00 / 800,00; B: bugünkü — K'de modül 900,00 · defter 800,00,
  yeni yılın ilk taksiti 300,00; C: uç durum böyle kalsın, BİLİNEN SINIR — Kayıt Tarihi ≤ K < yükleme günü olan Ödenen'li Excel kartı).
- **Doğduğu yer (ders 6): çalışma dalının 94aef13c kodunda da VAR** (`--program <94aef13c git archive kopyası>`, UTC: aynı 3 satır, aynı sayılar —
  `docs/kanit/2026-12-03/sur7-uretim-94aef13c-konsol.txt`) → D4a tur 1 / D4b tur 1 / kilit GETİRMEDİ; Excel yüklemesinin eski davranışı, devirle (K ≤ Kayıt Tarihi sınırı)
  görünür oldu.
- Kullanıcı kararı AYNEN (S-KD-3 = B): "kart ve defter maddesi Kayıt Tarihi'ne göre ESKİ yıla sayılır ... programdaki öbür kayıtlar gibi tarih esas alınır, yükleme anı değil".
  Para kuralı yeni değil (karar var) → soru açmıyorum; düzeltme sıradaki kod turunun işi (D4a TUR 2 ya da Excel yüklemesine dokunan tur — §17).

## 4. K ÖNERİLERİ (`siniflama.json` `K-S-KSEML-1/*`; 45 satır / TZ = 42 rapor + 3 red)
**K-1: kâhin, sonraki kullanıcı kararı S-KSEML-1 = A'nın yasakladığı Mahsup Et'i bekliyor** — s138a (10 + red #5), s149a (16 + red #4), s149b (16 + red #4).
- Kâhinin satış yönü S-T2-1 / S-T5-1 senaryoları (K-D 2 / K-D 3, 27.11) bağsız tahsilatla KAPANMIŞ satış faturasına sonradan alışla Mahsup Et yapılabildiğini varsayıyor.
  Kullanıcı kararı S-KSEML-1 = A (28.11, "önerilerini uygula") AYNEN: "Mahsup Et yalnız faturanın bağsız tahsilattan sonra kalan açığına yapılır ... kâhin bu sınıfta susar";
  program 409 "Mahsup tutarı faturanın açık tutarını (0,00 TL) aşamaz." (karar gereği; ileti açık Türkçe).
- Kanıt: Mahsup Et çıkarılınca senaryonun BÜTÜN kalanı programla AYNI (`devir_uretim7.py` `u138a-mahsupsuz` 67 / `u149a-mahsupsuz` 44 / `u149b-mahsupsuz` 44 satır AYNI,
  iki TZ ve 94aef13c'de).
- NOT (kâhin bakımına): S-T5-1 = A'nın örneği (bakiyesi 0 caride yeni yıl Mahsup Et'i) S-KSEML-1 = A ile programda KURULAMAZ (ret) — senaryo kararlara uygun yeniden kurulmalı.

## 5. R / KULLANICIYA SORULMALI
### 5.1 Yeni soru
**R-7-1 (SORULACAK — devir ön denetimi; para / kapama kuralı DEĞİL → "önerileri uygula" kapsamında, öneri uygulanabilir; kodlamak sıradaki devir turunun işi): K'den SONRA
tarihli, onay bekleyen bir "Açılış Olabilir" kaydı devri durdurur mu?**
- Durum (s141 olay 5): BY9 (05.01.2027, "Açılış bakiyesi" açıklamalı, yedekten) onay bekliyor; ayrıca kilitli dönemde düzeltilmemiş Kural Değişikliği Farkı var. Kâhin S-2 = A'yı
  "onay bekleyen aday, TARİHİ NE OLURSA OLSUN" okuyor → ret nedenleri {Açılış Olabilir, Kural Farkı, Kural Farkı Yeni Yıl}; program yalnız K ve öncesi tarihli adayı sayıyor
  (ileti "31.12.2026 ve öncesi tarihli … kayıt") → {Kural Farkı, Kural Farkı Yeni Yıl}. İki taraf da devri durduruyor; ayrışma yalnız neden listesinde (kullanıcının gördüğü
  "Devir neden durdu" maddesi bir eksik).
- **A (ÖNERİ — bugünkü program):** yalnız K ve öncesi tarihli aday durdurur; K'den sonraki aday yeni yılın kaydıdır, devirden sonra yeni yılda onaylanır (eski yılın kapanışını
  değiştirmez). s141'de: neden listesi 2 madde; kâhin bakımına girer.
- **B (kâhinin okuması):** tarihi ne olursa olsun durdurur. s141'de: neden listesi 3 madde (Açılış Olabilir Kayıtları Onaylayın eklenir); kullanıcı K'den sonraki adayı da
  devirden önce onaylamak / reddetmek zorunda.
- **C:** Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — K'den sonra tarihli açılış adayı seyrek (yedekten geri yüklenmiş, yeni yıla düşen "açılış" açıklamalı kayıt).
- Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz).

### 5.2 Açık sorularla örtüşenler (YENİ soru AÇILMADI; KODLANMADI — ders 43)
- **R (açık soru S-K3-1)** — s137d (11 satır / TZ): kilit = K iken 17.01.2027'de yazılmış Mahsup Et S2 ↔ A1; A1 (alış, 10.12.2026) kilit anında kâhinin kuyruğunda S1 ile bağsız
  netleşmiş. Kâhin: K'de S1 250,00 açık, A1 yok; program: K'de S1 400,00 + A1 −150,00 ayrı (devir planı A1'i mahsuba ayırır). Fark DEVİRDE DEĞİL: devirsiz eşte de
  (`u137d-devirsiz`) 20.01 gecikmiş program 400,00 · kâhin 250,00; 94aef13c'de de aynı. S-K3-1'in yanıtı (A → program; B / C → kâhin) bu satırları kapatır.
- **R önerisi (açık soru S-K3-1'in tahsilat bağı eşi)** — s73 `g2b gecikmis:C2` (§2.3; karşılaştırıcıda U görünüyor): program 0 · kâhin 100,00; kilit paketi getirdi.
  S-K3-1'in A okuması ("kesilen kısım bağsız tahsilat gibi en eski açık alacağa gider") burada da hedefi soruyor: en eski = vadesi en erken (program: F5) mi, belge tarihi en
  eski / kilit anında açık olan (kâhin: F4) mı. S-K3-1 yanıtlanırken bu eş de birlikte okunmalı (ana oturum ölçer; kilit dar kontrolünün NE ARA listesine).

## 6. BEKLEYEN KURALLAR (U; kimlik → paket → senaryo / satır-olay sayısı, TZ başına)
| Kimlik | Paket | Senaryo | Satır / olay |
|---|---|---|---|
| D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) | D4b TUR 2 (takas) | 24 | 219 |
| D4-YENI-YIL-RAPOR (yeni yıl dosyası) | D4b TUR 2 | 56 | 156 |
| D4-ARSIV (arşiv dosyası raporu) | D4b TUR 2 (+ G-4 arşiv başvurusu D4a TUR 2) | 25 | 45 |
| D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) | D4b TUR 2 | 34 | 37 |
| GÖRÜNÜM-YOK (açık kalemler: okunacak uç yok) | planlı görünüm (D4c / sonrası) | 5 | 14 |
| 2.5.1-Ç7b-B1 (F-06 finansman 780) | Ç7b B-1 | 5 | 10 |
| D4-IKINCI-DEVIR (KD2 / KD24; S-1 aktarım) | D4b TUR 2 (takas; ikinci devir) | 5 | 10 |
| Ç5-C (Ödeme Hatırlatma) | Ç5-C | 4 | 9 |
| D4-DEVRI-YENILE (N-14 / M9) | D4c | 7 | 8 |
| D4-YENI-YIL-HATIRLATMA (KD7 Ödeme Sözü; Ç5-C) | Ç5-C + D4b TUR 2 | 3 | 5 |
| D4-DEVIR-TABANI (KD10 / KD19) | D4a TUR 2 | 1 | 4 |
| D4-DEVRI-GERI-AL (N-15 / KD23) | D4c | 3 | 3 |
| Ödeme Sözü (S52 / S72 / S73; cari düzeyi yok) | Ç5-C | 2 | 2 |
| D4-CARI-TURU (KD21; S-D4A1-1 = A) | D4a TUR 2 | 1 | 2 |
| D4-KILITLI-DONEM (KD10) | D4a TUR 2 | 1 | 1 |
| D4-DEFTER-TURU (KD20) | D4a TUR 2 | 1 | 1 |
| GÖRÜNÜM-YOK (kilit bağ notu) | kilit — G3 bağ notu (BM-KILIT3 (3) = B, SONRAKİ SÜRÜME) | 1 | 1 |
| D4-M2 · Ç5-(2) · Ç5-(3) · Ç5-B1 · Ç5-S8 (s73 g2b — §2.3, öneri R / S-K3-1 eşi) | kilit — S-K3-1 | 1 | 1 |

## 7. DEVİR NEDEN DURDU — yeni senaryolarda programın DURDURUR maddeleri (AYNEN; madde → cümle → gidilecek yer)
Yeni 25 senaryoda programın durdurduğu her devir ön izlemesi (`devir_tablo7.py --neden 1`; iki seçenek, iki TZ aynı). Ön denetim DIŞI ret (POST reddi) YOK.
1. **[kural-farki-kilit] Kural Farkı Eski Yılda Düzeltilmeli** (s139a #4, s139b #4, s141 #5 / #7, s148b #4) — "Dönem Kilidi 31.12.2026 gününde; kilitli dönemde (31.12.2026 ve
   öncesi) 1 kayıtta Kural Değişikliği Farkı var ve Kural Farkı Düzeltme Fişi kilit yüzünden 01.01.2027 tarihine, yani yeni yıla düşüyor (bugünkü fiş: 519 Eşleştirilecek Açılış
   Bakiyeleri alacak 3.000,00 TL ve 681 Önceki Dönem Gider ve Zararları borç 3.000,00 TL). Fark 2026 ve öncesindeki kayıtlara ait; fiş yeni yılda yazılırsa 2026 yılının kârı
   yanlış devreder. Fiş 2026 içinde yazılınca 2026 yılının dönem sonucu 3.000,00 TL azalır. Yapılacaklar: (1) Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına
   30.12.2026 yazıp Kilitle'yi seçin (kilit geriye alınır). (2) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde ön izlemedeki fişi kaydedin (tarihi 31.12.2026, tutarı
   3.000,00 TL). (3) Dönem Kilidi'nde yeniden Son Kapalı Gün (Dahil) alanına 31.12.2026 yazıp Kilitle'yi seçin. (4) Dondurma bitince Ön İzleme'yi yeniden başlatın. Gidilecek
   yer: Yönetim › Sistem › Dönem Kilidi." → **Yönetim › Sistem › Dönem Kilidi**.
2. **[kural-farki-fis-yeni-yilda] Kural Farkı Fişi Yeni Yılda** (s139a #6) — "Kural Farkı Düzeltme Fişi Fiş 2027-000001 (01.01.2027, 3.000,00 TL) yeni yılın içinde yazılmış;
   düzelttiği fark 2026 ve öncesindeki kayıtlara ait. Fark ait olduğu yılda olmalı; fiş yeni yılda kalırsa 2026 yılının kârı yanlış devreder. Fiş 2026 içinde yazılınca 2026
   yılının dönem sonucu 3.000,00 TL azalır. Yapılacaklar: (1) Yönetim › Sistem › Kural Farkı Düzeltme'de bu fişi Ters Kaydet ile geri alın. (2) Yönetim › Sistem › Dönem
   Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.12.2026 yazıp Kilitle'yi seçin (kilit geriye alınır). (3) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde ön izlemedeki fişi
   kaydedin (tarihi 31.12.2026, tutarı 3.000,00 TL). (4) Dönem Kilidi'nde yeniden Son Kapalı Gün (Dahil) alanına 31.12.2026 yazıp Kilitle'yi seçin. (5) Dondurma bitince Ön
   İzleme'yi yeniden başlatın. Gidilecek yer: Yönetim › Sistem › Kural Farkı Düzeltme Fişi." → **Yönetim › Sistem › Kural Farkı Düzeltme Fişi**.
3. **[kural-farki] Kural Farkı Düzeltme Fişi'ni Yazın** (s141 #9) — "Kilitli dönemde (30.11.2026 ve öncesi) 1 kayıtta düzeltilmemiş Kural Değişikliği Farkı var; Kural Farkı
   Düzeltme Fişi'nin yazacağı tutar 3.000,00 TL (519 Eşleştirilecek Açılış Bakiyeleri alacak 3.000,00 TL ve 602 Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları) borç
   3.000,00 TL). Kilitli dönemin defteri eski kuralla donmuş; fark düzeltilmeden devredilirse arşivin kapanışı güncel kuralla tutmaz. Yapılacaklar: (1) Yönetim › Sistem › Kural
   Farkı Düzeltme Fişi'ni açın. (2) Ön izlemedeki fişi kaydedin (tarihi 01.12.2026). (3) Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın. Gidilecek yer: Yönetim › Sistem ›
   Kural Farkı Düzeltme Fişi." → **Yönetim › Sistem › Kural Farkı Düzeltme Fişi**.

**EKSİK İLETİ: YOK** — üç maddenin hepsinde başlık, ne oldu, neden, ne yapmalı (adım adım) ve gidilecek yer var; iç kod / İngilizce izi yok (betiğin taraması + okuma).
Yol iletileri izlendi: s148b'de kullanıcı 1. maddenin yolunu izlemeyip fişi K+1'de yazınca Dönem Kilidi geri alma reddi de açık Türkçe ("Fiş 2027-000001 … numaralı Kural Farkı
Düzeltme Fişi kilitli dönemin … Farkını düzeltiyor. Kilit 30.11.2026 gününe alınırsa … fark iki kez sayılır, defter tutmaz. Yapılacaklar: (1) … Yazılmış Düzeltme Fişleri'n…"),
Kilidi Kaldır düğmesi pasif ve nedeni yazılı (s148a). İfade ayrıntıları (sayılar doğru; SONRAKİ SÜRÜME): 2. maddede "Kural Farkı Düzeltme Fişi Fiş 2027-000001" (çift "Fiş");
aynı ekran 2. maddenin (1). adımında "Kural Farkı Düzeltme", öbür adımlarda "Kural Farkı Düzeltme Fişi" diye anılıyor; R-7-1'de (A) seçilirse s141 #5 maddesi doğru, (B)
seçilirse "Açılış Olabilir Kayıtları Onaylayın" maddesi eksik kalır.

## 8. KÂHİNİN ÜÇ BOŞLUĞU ve BM-1 / BM-5 / BM-6 (BAŞ MİMAR 27.11 (1)–(3))
| Konu | Senaryo | Sonuç |
|---|---|---|
| Ödeme Sözü'nün yeni yıla taşınması (KD7) | s132, rastgele-7 | 2.5.1 §5 AYNEN: söz programa cari düzeyinde girilemiyor (Ç5-C) → ÖLÇÜLEMEDİ / U `D4-YENI-YIL-HATIRLATMA`; s132'nin açık kalemi / ekstresi AYNI |
| Bakiyesi 0 carinin ödenmiş kartı + iptalle kapanmış kart (KD8) | s127 | AYNI (2.5.1'deki P-1 `P-D-KART-KALANI-BELGE-TARIHI` satırları S-SUR-1 = B ile artık AYNI — kural kalktı) |
| Arşivde hareketi olan carinin türü (KD21) | s131 | U `D4-CARI-TURU` (devirden sonraki istek); kural S-D4A1-1 = A ile D4a TUR 2'de |
| **BM-1** (şüpheli carinin "Alacak Toplamı"na şüpheliye aktarma) | s50, s27 | **AYNI** (bütün devir satırları; s50 / s27'nin ÖLÇÜLEMEDİ 2'şeri 2.5.1'deki şüpheli kalem dökümü sınırı) → soru GEREKMEZ |
| **BM-5** (K'den SONRA "Borçta Kalsın" ile kapanan kart) | **s146a (YENİ)** | **AYNI** — TK2 yeni yılda var, açık taksitler 01.01.2027 300,00 + 01.03.2027 300,00 (iki seçenek); C3 ekstresi AYNI. 2.5.1'deki "kâhinde senaryosu yok" kapandı |
| **BM-6** (ödeme rolündeki açık kalem — tedarikçiye avans) | **s152 (YENİ)** | **AYNI** — C1 / T2 açık kalem türü `odeme` (1'er), asıl vadeleriyle (20.12 / 05.12.2026) ve ekstre ödeme satırıyla. 2.5.1'deki "kâhinde senaryosu yok" kapandı |

## 9. ÖZ DENETİM (sürücünün dişi; `devir_oz_denetim.py` — karşılaştırmanın program girdisi bellekte bozulur, programın kodu DEĞİŞMEZ)
| Bozma | Senaryo | Kırmızı (bozmasız → bozuk) | Yakalayan |
|---|---|---|---|
| vade | s22 | 0 → 2 | devir açık kalem vadesi |
| isaret | s22 | 0 → 6 | Borç / Alacak Toplamı yönü |
| sira | s22 | 0 → 1 | kapanış fişi sırası |
| aktarim | s47 | 0 → 1 | önceki yıl sonucu fişi |
| kart | s127 | 0 → 1 | kart_var |
| ondenetim | s124a | 0 → 1 | RED KAHIN_REDDETTI |
| **redkod** (YENİ: `kural-farki-kilit` tek nedenli okunur) | s139a | 0 → 1 | RED #4 KOD_FARKLI |
| **olayatla** (YENİ: ilk yeni olay atlanır — hesapsiz_pos) | s143a | 0 → 1 | OLAY #3 hesapsiz_pos api_yok |
| **olayatla_kilit** (YENİ: Dönem Kilidi aç / kaldır atlanır) | s139b | 0 → 1 | OLAY #5 donem_kilidi_ac api_yok |
| **olayatla_kapanis** (YENİ: Devir Kapanışı atlanır) | s143b | 0 → 1 | OLAY #4 devir_kapanisi api_yok |
| **kayitgunu** (YENİ: s140 — K+1 Kayıt Tarihli kart bir gün kayar) | s140 | 0 → 8 | arşiv 120 \| C2, 519 (iki seçenek) |
İki saat diliminde **22 / 22 KIRMIZI** (eski 6 + yeni 5 bozma × 2 TZ; 2.5.1'in "12 / 12"si = eski 6 × 2). Kanıt `docs/kanit/2026-12-03/sur7-oz-*-konsol.txt` (her biri `# tests 11 · pass 11`).
Ayrıca kos.mjs'in senaryo başı öz denetimi (raporlar / redler aynı) 69 × 2 TZ'de TAMAM.

## 10. GERİLEME (devir DIŞI 102 senaryo; aynı program, TABAN sürücüsü ↔ bu sürücü)
Aynı program (bu ağaç; server / client tabanla aynı — kabul B), sürücü TABAN (`git archive t252-sur7-taban test/bagimsiz`; eski sürüm etiketleri için `test/guvenilirlik/surumler.mjs`
bu ağacınkine bağlı — dosya tabanla aynı) ↔ bu sürücü; 102 senaryo × 2 TZ; `gerileme.py` program çıktılarını (olay durumu, red kodu, olay başına mizan farkı, bütün rapor okumaları,
son durum, Mutabakat Testi) BİREBİR karşılaştırır.
| TZ | gerileme.py | kos.mjs sınıfları (taban → bu sürücü) |
|---|---|---|
| Europe/Istanbul | **102 / 102 BİREBİR** | birebir aynı (2.583 / 2.657 geçti, 17 sınıflı fark, 57 ÖLÇÜLEMEDİ — iki sürücüde) |
| UTC | **101 / 102 BİREBİR**; FARKLI 1: s91-b5-kg5-yukleme-yerel-gunu `mz0` Cari Mizanı C1 (09.03.2026): alacak 10,00 → 0,00, bakiye 20,00 → 30,00 | s91 dışında birebir; s91 `mz0 cari:C1` AYNI → ÖLÇÜLEMEDİ (var olan s91 kuralı) |

**s91 farkı beklenen sonuçtur (s140 düzeltmesinin kendisi):** s91'in yükleme anları UTC ile yazılmış (TE1 `2026-03-09T22:30:00Z` = 10.03 01:30 İstanbul). Eski sürücü TZ=UTC'de
programın "bugün"ünü 09.03 yapıyordu → "Excel'de ödenmiş" 10,00 09.03'e yazılıyordu; yeni sürücüde 10.03 (İstanbul günü). **Bu sürücüyle UTC = İstanbul (102 senaryonun
hepsinde sayılar birebir); taban sürücüsünde s91 iki TZ'de AYRIŞIYORDU** (taban UTC / taban İstanbul: AYNI 23 / 22, ÖLÇÜLEMEDİ 1 / 2). Kanıt
`docs/kanit/2026-12-03/sur7-gerileme-{UTC,Istanbul}-konsol.txt`, `sur7-disi-*.json` + `-son.txt`. NOT: s91'in `mz0` / `mz1` C1 ÖLÇÜLEMEDİ satırı (program 30,00 · kâhin
20,00) P-1'in aynı kök nedeni (§3) — kuralın açıklaması S-KD-3 = B'den önceki okumaya dayanıyor; sınıfını DEĞİŞTİRMEDİM (devir dışı; gerileme kapsamı), §13 / §15.
NOT 2: taban UTC koşusu ilk denemede 26 senaryoda "program koşusu düştü" verdi (taban kopyası git deposu değildi, eski sürüm etiketi okunamadı) — bağ kurulup yeniden koşuldu;
kanıttaki sonuç ikinci koşunundur.

## 11. ÖLÇÜLEMEDİ (sürücünün eşleme sınırı; geçti SAYILMAZ — `# skipped`; 160 / TZ)
- Eski 158: rastgele-1 / -2 / -3 (34'er) ve s27 / s50 / s126 (2'şer) 2.5.1 §7 AYNEN (kalemsiz iade, geçmiş günlü raporlar, şüpheli kalem dökümü, Excel düzensiz vade);
  rastgele-7 50 (2.5.1'in 51'inden bil_canli_K C4 P'ye geçti; `OLC-R7-SAAT-K-SONRASI` — EXD1 yükleme anında saat 05.01.2027'ye sıçrar, sonraki 15.11–31.12 olayları geçmiş
  tarihli giriş olur; ayrıca POS iadesi k633'ün adım farkı `…/ADIM-POS-IADESI`).
- Yeni 2: s147 EX1 (`OLC-S147-EXCEL-DUZENSIZ-VADE`; kâhin vadeleri 01.07 / 01.08.2026 / 01.02.2027, programın Excel şablonu aylık eşit taksit üretir — K'deki kalan 1.000,00
  iki tarafta AYNI, yalnız kalan taksitin vadesi taşınamıyor).
- Eşleme ekinde (§0.4): `devir_kapanisi.pos` (POS hesabı düzeyi) ve POS tanımlıyken `hesapsiz_pos` senaryolarda YOK (yalnız kâhin birim testi).

## 12. `siniflama.json` — bu bakımda ELLE eklenen / kalkan kurallar (44 → 60; her biri kanıtlı)
Eklenen 35: `P-D-EXCEL-ODENEN-YUKLEME-GUNU/*` 2 (§3) · `K-S-KSEML-1/*` 24 (s138a 6, s149a 9, s149b 9 — §4) · `R-S-K3-1/s137d/*` 6 (§5.2) · `R-D-ACILIS-OLABILIR-K-SONRASI` 1
(§5.1) · `OLC-S147-EXCEL-DUZENSIZ-VADE` 1 · `OLC-R7-SAAT-K-SONRASI/ADIM-POS-IADESI` 1 (§11).
Kalkan 19: `P-D-KART-KALANI-BELGE-TARIHI/*` 2 ve `R-D-POS-IADESI/*` 5 (S-SUR-1 = B ve S-SUR-2 = A programın davranışını seçti, satırlar AYNI) · `SUS-R7-S-KD-3/*` 9 (kâhin S-KD-3'ü
işledi — susma değil karşılaştırma) · `OLC-R7-SAAT-K-SONRASI/bil_canli_K-*` 3 (120 / 519 AYNI; C4 → P).
Değişen 9: `OLC-R7-SAAT-K-SONRASI/*` açıklamaları yeni kök nedenle (EXD1'in yükleme anı) yeniden yazıldı.

## 13. DOĞRULANMADI
- s91'in ÖLÇÜLEMEDİ kuralı (§10): P-1'in aynı kök nedeni mi, KG-5 BİLİNEN SINIR'ı mı — ana oturum kararı (sınıf değiştirilmedi).
- s73 `g2b` (§2.3): kilit paketinin T2'yi F5'e yönlendirmesinin kilit tasarımının bilinçli sonucu mu olduğu (kilit tur 3 raporu okunmadı — görev metni kapsamı dışı); ana oturum
  ve kilit dar kontrolü.
- P-1'in Excel yüklemesinde Kayıt Tarihi > K + Ödenen > 0 kartta yeni yılın tarafı (devirden sonra — program devri uygulamıyor, bekleyen).
- DEVİR NEDEN DURDU iletilerinin ekranda görünümü (yalnız API gövdesi okundu; ekran yürüyüşü ana oturumda).

## 14. DENENMEYEN
- `DEVIR_KURAL_FARKI_ALT_DEFTER` (S-KD-1) — kâhinde JSON senaryosu yok (yalnız birim testi).
- `devir_kapanisi.pos` ve POS tanımlıyken `hesapsiz_pos` (senaryoda yok).
- Devirden sonraki her şey (takas, Devri Yenile / Geri Al, ikinci devir) — program uygulamıyor (U).
- Tam `npm test` (görev metni gereği YOK); ekran (tarayıcı) yolu — sürücü API'yle.

## 15. SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen)
- Karşılaştırıcıda "program = bugün" U'su elle sınıfın ÖNÜNDE (`karsilastir.py` `tyk_satir`): bir satır AYNI → U'ya geçince (s73 g2b) elle R / P yazılamıyor; sürücüye
  "önceki koşuda AYNI olan satır U oldu" uyarısı (taban koşusuyla satır satır fark) eklenmeli.
- DEVİR NEDEN DURDU ifade ayrıntıları (§7 sonu): çift "Fiş", ekran adının iki biçimi.
- s91 kuralının (`siniflama.json`) açıklaması S-KD-3 = B'den önceki okumayla yazılı; P-1 kararından sonra güncellenmeli (sayılar ve sınıf bugün doğru — ÖLÇÜLEMEDİ).
- `kanit.mjs` `.log` dosyası kısa (konsolun tamamı `*-konsol.txt` olarak ayrıca kondu).

## 16. KÂHİN BAKIMINA GİRDİ
1. K-1 (S-KSEML-1 = A): kapanmış satış faturasına Mahsup Et senaryoları (s138a / s149a / s149b) — ret ya da susma; S-T5-1 = A örneği kararlara uygun yeniden kurulmalı.
2. R-7-1 yanıtı A ise: s141'in ret nedenleri kümesi (K'den sonraki aday sayılmaz).
3. S-K3-1 yanıtı B / C ise: s137d ve s73 g2b (kilit paketine göre).

## 17. 'D4a TUR 2'YE', 'D4b TUR 2'YE', 'D4c'YE' (programın yapması gerekenler, kural kimliğiyle)
- **D4a TUR 2'YE:** P-1 (S-KD-3 = B: Excel kartının "Excel'de ödenmiş" açılış satırı Kayıt Tarihi'nde — K günü modül = defter; devir planı Ödenen'i K'deki kartta düşer;
  yeniden üretim `u-excel-odenen-k-sonrasi`) · R-7-1 yanıtı B gelirse ön denetimin `acilis-olabilir` maddesi tarih süzgecisiz · D4-CARI-TURU (S-D4A1-1 = A) · D4-DEVIR-TABANI /
  D4-KILITLI-DONEM / D4-DEFTER-TURU (devirli dosyanın kuralları).
- **D4b TUR 2'YE:** D4-YENI-YIL-KAYIT / -RAPOR / -BILANCO, D4-ARSIV, D4-IKINCI-DEVIR (takas — yeni yıl ve arşiv dosyası okunabilsin; sürücünün U'larının çoğu bunlar) ·
  D4-YENI-YIL-HATIRLATMA (Ödeme Sözü yeni yılda) · ileti kataloğu taraması (§7 ifade ayrıntıları, BM-D4B1 (5)).
- **D4c'YE:** D4-DEVRI-YENILE (N-14 / M9), D4-DEVRI-GERI-AL (N-15 / KD23).
- **Kilit paketine (sonraki küçük tur / dar kontrol):** S-K3-1 yanıtıyla s137d ve s73 `g2b` (tahsilat bağı eşi).

## 18. KABUL KOŞULLARI
- **A** `git diff --stat t252-sur7-taban -- test/bagimsiz/muhasebe` → BOŞ.
- **B** `git diff --stat t252-sur7-taban -- server client` → BOŞ.
- **C** Öz denetim 22 / 22 KIRMIZI (eski 12 + yeni 10).
- **D** Devir dışı gerileme YOK: İstanbul 102 / 102 BİREBİR; UTC 101 / 102 — tek fark s91, s140 düzeltmesinin amaçlanan sonucu (UTC artık İstanbul'la aynı) (§10).
- **E** SINIFLANMADI = 0 iki TZ'de (her fark bir sınıfta, gerekçesiyle).

## 19. COMMIT LİSTESİ (dal `claude/ajan-252-sur7`; taban `t252-sur7-taban` = 67b4de43; kesik uç `t252-sur7-kesik` = f5d71f6c)
- 9cc22498f Kanıt: devir sürücüsü bakımı 7 — devir dışı gerileme (102 senaryo; İstanbul 102 / 102 birebir, UTC 101 / 102 — s91 farkı s140 düzeltmesinin amaçlanan sonucu) + devir_tablo7.py yineleme düzeltmesi
- 93ece6ed0 Kanıt: devir sürücüsü bakımı 7 — öz denetim 22 / 22 KIRMIZI (11 bozma × 2 TZ) + en küçük yeniden üretimler (s140: eski sürücü UTC'de 33 SINIFLANMADI, İstanbul'da 0; yeni sürücü iki TZ'de 0 · P önerisi 94aef13c'de de var)
- 8ada284c8 Devir sürücüsü bakımı 7 (devam): öz denetimde her yeni olay türünün atlanması ayrı bozma (olayatla_kilit: Dönem Kilidi aç / kaldır · olayatla_kapanis: Devir Kapanışı)
- c818548c0 Kanıt: devir sürücüsü bakımı 7 — devirli 69 senaryo UTC + İstanbul (SINIFLANMADI 0 iki TZ'de; sayılar iki TZ'de birebir) + senaryo × sınıf tablosu
- 497192f55 Devir sürücüsü bakımı 7 (devam): s140'ın en küçük yeniden üretimi (u140-kayit-tarihi-k1; --surucu ile eski sürücü kopyası) + sonuç tablosu / DEVİR NEDEN DURDU dökümü (devir_tablo7.py)
- f5d71f6cb Kanıt: devir sürücüsü bakımı 7 — devirli 69 senaryo UTC (SINIFLANMADI 0; P 3 · K 45 · R 12 öneri / soru satırları)
- cb6ac352f Devir sürücüsü bakımı 7: öz denetime üç yeni bozma (ret nedenleri kümesi eşlemesi, yeni olay türü atlanır, s140 Kayıt Tarihi bir gün kayar)
- 34f84cb87 Devir sürücüsü bakımı 7: elle sınıflar (öneri P Excel kartının Ödenen'i yükleme gününde, öneri K S-KSEML-1 = A, R açık soru S-K3-1, R-7-1 Açılış Olabilir K sonrası, sürücü sınırları) + en küçük yeniden üretim betiği; kalkan kurallar (S-KD-3 susması, S-SUR-1 / S-SUR-2 sonrası P-1 / R-1)
- aa389bd35 Devir sürücüsü bakımı 7: yeni olay eşlemeleri (Dönem Kilidi aç / kaldır, hesabı atanmamış POS tahsilatı, Devir Kapanışı, Mahsup Et silme), ret nedenleri kümesi eşlemesi, yükleme anı İstanbul duvar saatiyle
- 3cb24bf9d Devir sürücüsü bakımı 7: eşleme tablosu eki (yeni olay türleri, ret nedenleri kümesi ↔ ön denetim maddeleri) — koddan önce
- (+ bu raporun commit'i — dal ucu raporun sonunda ve `git ls-remote origin claude/ajan-252-sur7`)

İlk beş commit önceki ajanındır (02.12 ~19:00 UTC kullanım sınırıyla kesildi; ağaçta commit edilmemiş iş yoktu); sonrakiler bu ajanın (03.12). Yedek dalına her commit'ten sonra gönderildi (zorla gönderme yok).

## 20. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (kök = bu ağaç; `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `flock -s …/olcum.lock`; her biri ≤ ~5 dk)
```
# devirli 69 senaryo, TZ başına ayrı (≈ 4 dk'şar):
node tools/kanit.mjs kos sur7-devirli-UTC -- node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo <devirli 69> --tz UTC --cikti <K>/cikti-devirli-UTC --paralel 2
node tools/kanit.mjs kos sur7-devirli-Istanbul -- node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo <devirli 69> --tz Europe/Istanbul --cikti <K>/cikti-devirli-Istanbul --paralel 2
# (senaryo listesi: olaylarında devir / devri_yenile / devri_geri_al olanlar — betik scratchpad/sur7d/kos7d.sh)
# tablo + DEVİR NEDEN DURDU:
python3 -I -B test/bagimsiz/muhasebe-surucu/devir_tablo7.py --cikti <K>/cikti-devirli-UTC,<K>/cikti-devirli-Istanbul --yeni <yeni 25> --neden 1
# öz denetim (program koşmaz):
python3 -I -B test/bagimsiz/muhasebe-surucu/devir_oz_denetim.py --kok . --cikti <K>/cikti-devirli-UTC --tz UTC     # ve İstanbul klasörüyle --tz Europe-Istanbul
# en küçük yeniden üretimler (P-1, K-1, S-K3-1, s140):
python3 -I -B test/bagimsiz/muhasebe-surucu/devir_uretim7.py --kok . --cikti <K>/uretim-bu
python3 -I -B test/bagimsiz/muhasebe-surucu/devir_uretim7.py --kok . --cikti <K>/uretim-taban --surucu <git archive t252-sur7-taban test/bagimsiz>/test/bagimsiz/muhasebe-surucu --program . --yalniz u140-kayit-tarihi-k1
python3 -I -B test/bagimsiz/muhasebe-surucu/devir_uretim7.py --kok . --cikti <K>/uretim-94aef13c --program <git archive 94aef13c + node_modules bağı> --tz UTC
# gerileme: devir dışı 102 senaryo, bu sürücü ve TABAN sürücüsü (taban kopyasında test/guvenilirlik/surumler.mjs bu ağacınkine bağ — eski sürüm etiketleri git deposundan), sonra
python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py <K>/cikti-disi-taban-<TZ> <K>/cikti-disi-yeni-<TZ> <TZ dizini>
```

## 21. KANIT (`docs/kanit/2026-12-03/sur7-*`; her koşu `node tools/kanit.mjs kos`, `flock -s` ölçüm kilidi, lisans servisi yerel ölü adres)
`sur7-devirli-{UTC,Istanbul}.json` + `-konsol.txt` (69 senaryo; `# tests 7076 · pass 6856 · fail 60 · skipped 160` iki TZ — fail = P 3 + K 45 + R 12, hepsi sınıflı) ·
`sur7-devirli-tablo.txt` · `sur7-oz-denetim-{UTC,Istanbul}.json` + `sur7-oz-*-konsol.txt` (11 / 11 iki TZ) · `sur7-uretim-bu-surucu.json` + konsol (14 / 14) ·
`sur7-uretim-taban-surucu-u140.json` + konsol (UTC 33 SINIFLANMADI dökümü) · `sur7-uretim-94aef13c-UTC.json` + konsol · `sur7-disi-{yeni,taban}-{UTC,Istanbul}.json` + `-son.txt` (102 senaryo; dördünde de `# tests 2657 · fail 17`) · `sur7-gerileme-{UTC,Istanbul}.json` + konsol (101 / 102 · 102 / 102).
Gerileme ve öz denetimin son koşuları `+2 değişmiş dosya` gösteriyor: `devir_tablo7.py`'nin yineleme düzeltmesi ve tablo kanıtı (koşulara girmeyen dosyalar; sonraki commit'te).
Önceki ajanın UTC kanıtı `docs/kanit/2026-12-02/sur7-devirli-UTC*` (cb6ac352; aynı sürücü kodu, aynı sayılar).
