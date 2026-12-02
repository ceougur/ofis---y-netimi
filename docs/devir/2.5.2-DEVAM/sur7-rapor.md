# Devir sürücüsü raporu — sürücü bakımı 7 (2.5.2; kâhinin devir bakımları 2–3 senaryoları ↔ programın DEVİR PLANI)

(TASLAK — adım adım yazılır; SONUÇ en sonda en üste konur.)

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
