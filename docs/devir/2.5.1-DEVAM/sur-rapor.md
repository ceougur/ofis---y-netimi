# Devir sürücüsü raporu — kâhinin devir senaryoları ↔ programın DEVİR PLANI (2.5.1; sürücü bakımı 6)

## SONUÇ (kısa)

Kâhinin devir olayı içeren **44 senaryosu** (40 elle + 4 rastgele tohum; eski senaryolar dahil) × **iki saat dilimi** × **iki cari seçeneği** programın DEVİR PLANI ön izlemesiyle karşılaştırıldı: devir başına
**4.462 karşılaştırma satırı** (her saat diliminde; iki dilim birebir aynı), sınıflar: **AYNI 4.270 · ÖLÇÜLEMEDİ 160 · SUSMA 18 · R 10 · P 4 · K 0 · U 0 · SINIFLANMADI 0** (U'lar devir
satırında değil, devirden sonraki olaylarda: **399 bekleyen olay** her dilimde, 12 kural kimliğine bağlı). Kâhinin **5 devir reddi** (DEVIR_K_31_ARALIK, DEVIR_K_GELECEK, DEVIR_ACILIS_OLABILIR ×2,
DEVIR_KURAL_FARKI) programın POST reddi / ön denetim DURDURUR maddesiyle **birebir AYNI**; kâhinin kabul ettiği hiçbir devirde program DURDURMADI, programın plan değişmezlerinden hiçbiri tutmuyor
değil. Para tutarında **program hatası önerisi YOK**: arşiv kapanışı, yeni yıl açılışı (519 dahil), kapanış fişleri ve sırası, önceki yıl sonucu fişleri, açık kalemler ve vadeleri, ekstre satırları,
kartlar (kapalı / ödenmiş / iptalle kapanmış dahil), şüpheli, stok, N-13 her elle senaryoda AYNI. **Bir P önerisi (DÜŞÜK, görünüm + eşit vadede sıra)**: kapatılmış kartın vadesi gelmemiş kalanının
belge tarihi. **Bir R (KULLANICIYA SORULMALI R-1)**: POS iadesinin açık kalemde ayrı kalem mi, faturanın kalanı mı olduğu. ÖLÇÜLEMEDİ'lerin hepsi sürücünün eşleme sınırı (kalemsiz iade, saat
sırası, Excel şablonu, şüpheli kalem dökümü) — her biri aşağıda nedeniyle. Kabul koşulları A–E sağlandı (§10).


## 0. EŞLEME TABLOSU (koddan ÖNCE yazıldı)

Kaynaklar: kâhin README "Sürücü için — devir olaylarının çıktı sözleşmesi" (bakım K-D) + "Senaryo dili / Çıktı anahtarları"; programın plan biçimi
`docs/devir/2.5.1-DEVAM/d3-rapor.md` §12 + tur 2 değişiklikleri (`d3t2-rapor.md` §1: `newYear.banka[].posTerminali`, 108 `tur: "pos"`, `baglar[].alan` `counter_id` / `tablo: "invoices"` `original_id`).
Ortak birimler: İKİ tarafta da tutar KURUŞ tamsayı; işaret borç + / alacak −; tarih `YYYY-MM-DD`. Programın ön izleme ucu: `POST /api/admin/devir/preview {company: "sirket-001", cutoff: K,
option}` → `GET /api/admin/devir/preview/:id` → `result {plan, onDenetim, rapor, zamanlama}` (yönetim ucu; ön izleme HİÇBİR ŞEY YAZMAZ).

Kimlik çevirisi (sürücünün kendi eşlemesi — kâhin anahtarı ↔ programın kaydı; sürücü kaydı açarken tutar): cari `account-…` → kâhin cari anahtarı (C1, T1 …); ürün `stock-…` → U1 …;
fatura / cari hareketi `invoice-…` / `aentry-…` → kâhin olay kimliği (F1, BY1 …); taksit kartı `plan-…` → TK1 / EX1 …; banka / kart / kredi / POS alt hesabı `102.01` → `102.B1`, `309.NN` → `309.KK1`,
`300.NN` → `300.KR1`, `108.NN` → `108.POS1` (Banka Hesapları / POS listesinin `glSub`'ı); belge numarası (`FIS2026000000002`, `A2-2026-06-01`) → kâhin fatura kimliği.

### 0.1 Seçenek ve olay
| Kâhin | Program | Not |
|---|---|---|
| `devir {K, secenek, bugun?, ad}` | `POST …/preview {cutoff: K, option}` | `borc_alacak` ↔ `"borc-alacak"`, `sadece_bakiye` ↔ `"sadece-bakiye"`; `secenek` yazılmamışsa kâhin `borc_alacak` (beklenen dosyasının `secenek` alanı) |
| `bugun` (yalnız verilmişse `K < bugun` denetimi) | programın "bugün"ü = sürücünün sahte saati | sürücü saati `bugun`'e (verilmişse) ya da en az K+1'e ilerletir; saat geri ALINMAZ |
| devir kabul (rapor üretilir) | ön izleme `state: done` ve `onDenetim.gecebilir = true` (DURDURUR yok) | program devri UYGULAMAZ: senaryo bu olayda kapanır, sonraki olaylar "bekleyen" (B) |
| ikinci seçenek | aynı anda, aynı veride ikinci ön izleme | kâhinin ikinci seçenekteki beklenenini sürücü kâhin modelini bellekte (senaryonun yalnız `secenek` alanı değişmiş kopyasıyla) koşarak alır — kâhin dosyasına yazılmaz |

### 0.2 Red kodları ↔ ön denetim
| Kâhin red kodu | Program | Eşleme |
|---|---|---|
| `DEVIR_K_31_ARALIK` | POST 400 `code: DEVIR_K_31_ARALIK` | birebir |
| `DEVIR_K_GELECEK` | POST 400 `code: DEVIR_K_GELECEK` | birebir (programın "bugün"ü = sürücü saati) |
| `DEVIR_ACILIS_OLABILIR` (S-2 = A) | `onDenetim.durdurur[].kod = "acilis-olabilir"` ("Açılış Olabilir Kayıtları Onaylayın") | birebir |
| `DEVIR_KURAL_FARKI` (S-3 = A) | `onDenetim.durdurur[].kod = "kural-farki"` ("Kural Farkı Düzeltme Fişi'ni Yazın") | birebir |
| (kâhinde yok) | öbür DURDURUR maddeleri: `e-belge-bekleyen`, `e-belge-listeden-silinen`, `e-belge-belirsiz`, `taslak-fatura`, `banka-isi`, `defter-mutabakati`, `dondurma-suruyor`, `plan-<sorun>`, `degismez-<kod>` | kâhin devri kabul ederken program bunlardan biriyle durursa FARK (sınıflanır); kâhin reddederken program ek madde de verirse kodlar ayrı ayrı yazılır |
| `DEVIR_TABANI`, yeni yılda `KILITLI_DONEM`, `DEVIR_YENILE_CAKISMA` | yok (devirden SONRAKİ istekler — D4) | ÖLÇÜLEMEDİ değil, **U (bekleyen; D4)** |

### 0.3 Devir raporu alanları ↔ plan
| Kâhin alanı | Plan alanı | Birim / gösterim farkı ve eşleme |
|---|---|---|
| `arsiv_kapanis {anahtar: bakiye}` | `archive.kapanisBakiyeleri [{hesap, alt, cari, minor}]` | anahtar: cari boyutluysa `hesap|<kâhin cari>`, alt hesaplıysa kâhin alt hesabı (`102.B1`, `101.01`, `570.2025`), değilse `hesap`. 129: kâhin cari boyutlu (`129|C1`), program CARİSİZ (d3t2 H5) → 129 ANA hesap düzeyinde (toplam) karşılaştırılır. `570.Y` / `580.Y` alt + ana düzeyde (README K-D). 0 bakiyeli hücre iki tarafta da yok sayılır |
| `yeni_acilis {anahtar: bakiye}` (yalnız K+1 devir açılışlarının bakiyesi) | plandan TOPLANIR: `newYear.kasa.minor` → 100; `banka[]` → alt hesap (`102.00` / `108.00` atanmamış aynen); `cariler[].satirlar` (borç +, alacak −; Σ = carinin CH açılışı) → `hesap|cari`; `supheli[]` → `128|cari` (kalan), 129 (karşılık, carisiz — ANA düzey); `evraklar[]` → `hesap` / `alt` (101.01 …; ciro / karşılıksız: defter bakiyesi yok); `stok[]` → 153 (Σ `degerMinor`); `vergi[]` → hesap (191 / 391 dönem boyutu ana hesapta toplanır); `digerAltDefter[]` → alt hesap; `acilisFisi.lines` → hesap / alt; 519 = −Σ öbürleri (her modül açılışının karşısı 519 — N-09) | aynı anahtar kuralı; plandaki 519'un ayrıca `degismezler[gecici-hesap]` ile denetimi yazılır |
| `kapanis.N01 {yıl: tutar}` | `archive.kapanisFisleri[kod = "N-01"]` 621 borç satırı (B 621 / A 153; ters yönde A 621 / B 153 → eksi) | tutar kuruş; fiş yoksa 0 |
| `kapanis.R {yıl: sonuç}`, `kapanis.sonuc` | `archive.donemSonucuMinor` (kâr +) ve `kapanisFisleri[N-07]` 590 alacak / 591 borç | iki ayrı satır (Ç6 sonucu + fişin tutarı) |
| `kapanis.DSS` | `newYear.stok` Σ `degerMinor` (= kapanıştan sonra arşiv 153; `degismezler[stok-dss]`) | — |
| `kapanis.onceki_yil {Y: {SMM, R}}` | `archive.oncekiYillar [{yil, tutarMinor (R), smmMinor}]` + `kapanisFisleri[kod = "onceki-yil-Y"]` | Y ↔ `yil` (metin ↔ sayı) |
| `kapanis.aktarim {Y}` (ikinci devir; S-1) | `kapanisFisleri[type = "prior-year-result"]` 590 → 570.Y | ikinci devir programda kurulamaz (ilk devir UYGULANMIYOR) → U (D4) |
| kapanış fişi SIRASI (sözleşme: Önceki Yıl Sonucu Fişleri eskiden yeniye → N-01 → N-02 … N-07; s134 `yevK`) | `archive.kapanisFisleri[]` dizi sırası (`kod`) | planın kod dizisi kuralın sırasına uymalı; boş fiş yazılmaz (iki tarafta) |
| `acilis.acik_kalemler [{cari, k, tur, kalan, vade, belge_tarihi}]` | `newYear.cariler[].satirlar[tur = "acik-kalem"]` `{yon, tutarMinor, vade, belge.tarih, kalemSinifi, kaynakKimlik, rol}` | kalan = yon `debt` + / `credit` − × `tutarMinor`; eşleşme carinin içinde (vade, belge tarihi, kalan) çoklu kümesiyle; `k` ↔ `kaynakKimlik` (`fatura:F` ↔ `inv:<fatura>`, `borc:X` / `acilis:X` / `odeme:X` ↔ `line:<satır>`, `kart_kalani:TK` ↔ `plan:<kart>:<taksit>`) gösterim için; `tur` ↔ `kalemSinifi` (`fatura` ↔ `fatura`, `borc_yaz` ↔ `elle`, `acilis` ↔ `elle`?, `kart_kalani` ↔ `kart-kalani`, `odeme` ↔ rol `odeme`) ayrı satır |
| `acilis.cariler {cari: {bakiye, acilis}}` | `newYear.cariler[] {kBakiyeMinor, netMinor}` | `bakiye` ↔ `kBakiyeMinor` (CH; 128 hariç), `acilis` (= net kalan satırı) ↔ `netMinor` |
| `acilis.ekstre {cari: {"Borç Toplamı", "Alacak Toplamı" \| "Devir Bakiyesi", acik_kalemler, satirlar[tarih, aciklama, borc, alacak, vade, bakiye]}}` | `cariler[].satirlar` (dizi sırası = ekstre sırası, M12) | `Borç Toplamı` ↔ `tur = "borc-toplami"` tutarı; `Alacak Toplamı` ↔ `alacak-toplami`; `Devir Bakiyesi` ↔ `devir-bakiyesi` (yönlü); `acik_kalemler` ↔ `acikKalemSayisi`; satır: tarih ↔ `tarih` (K+1), borç / alacak ↔ yon × tutar, vade ↔ `vade` (kâhin `null` ↔ program `""`), bakiye = sürücünün yürüyen toplamı; açıklama: kâhin "Devir: F2 (2026-12-20)" ↔ program "Devir: <belge no> (20.12.2026)" — belge no sürücünün numara eşlemesiyle kâhin kimliğine, gün `GG.AA.YYYY` → ISO çevrilir; "Devir — Borç Toplamı" vb. birebir |
| `acilis.ekstre_cariler` | satırı olan `cariler[]` | küme |
| `acilis.kartlar {kart: {cari, acik_taksitler [{vade, kalan}]}}` | `newYear.kartlar [{kart, cari, durum, odenenMinor, taksitler [{vade, kalanMinor}]}]` | kart: sürücü eşlemesi; açık taksit = `kalanMinor > 0`; kâhinin listesindeki her kart planda OLMALI (kapalı / ödenmiş / S15 dahil — KD8) |
| `acilis.supheli {cari: {tutar, kalemler}}` | `newYear.supheli [{cari, kalanMinor, karsilikMinor}]` | cari başına Σ `kalanMinor` ↔ `tutar` (kalem dökümü planda yok → kalem satırları ÖLÇÜLEMEDİ) |
| `acilis.stok {urun: {deger, miktar}}`, `acilis.eksi_stok` | `newYear.stok [{urun, miktar, degerMinor, eksi}]` | miktar: kâhin metin ("7", "10000/3" gibi kesir) ↔ sayı → sayıya çevrilir; eksi stok ↔ `eksi: true` |
| `acilis.N13 {hesap | hesap@dönem: tutar}` | `newYear.acilisFisi.lines` + `newYear.vergi[]` (`hesap@donem`) | program vergi hesaplarını (190 / 191 / 193 / 360 / 391) fişte değil vergi alt defter listesinde taşır (d3 §12, BM-2) → N13'ün 519 DIŞI satırları (fiş ∪ vergi) karşılaştırılır; N13'ün 519 satırı programın fişindekiyle aynı tanımda değil → ÖLÇÜLEMEDİ (519 toplamı `yeni_acilis`'te karşılaştırılır) |
| `degismezler`, `s19_devir` | `plan.degismezler` | kâhinin kendi denetimi — karşılaştırılmaz (README); programın değişmezleri ayrıca listelenir (ok = false → ön denetimde DURDURUR) |
| Devri Yenile (`fark`, `gecikmis_degisen`, `bag_degisen`, `uyarilar`) | yok (D4) | U (bekleyen) |
| Ödeme Sözü (KD7) | açık kalemin `beklenenTarih`'i (programda söz hareketin Beklenen Ödeme Tarihi) | kâhinin cari düzeyindeki sözü programa girilemez (sürücü `odeme_sozu` = uygulanmadı, Ç5-C) → ÖLÇÜLEMEDİ / U |

### 0.4 Eşlenemeyen (ÖLÇÜLEMEDİ — neden)
- Şüpheli kalem dökümü (`acilis.supheli[].kalemler`): planda kayıt başına kalan var, fatura kalemi dökümü yok.
- (Koddan önce yazılmıştı: N13'ün 519 satırı ÖLÇÜLEMEDİ — koşuda §0.5'teki eşlemeyle KARŞILAŞTIRILDI, AYNI.)
- Ödeme Sözü'nün devir satırına taşınması (KD7): kâhinin söz kaydı cari düzeyinde; programda karşılığı hareketin Beklenen Ödeme Tarihi — sürücü sözü programa giremiyor.
- Devirden sonraki her şey (B): yeni yıl / arşiv dosyası raporları, `DEVIR_TABANI`, cari türü / Defter Türü değişimi, Devri Yenile / Geri Al, ikinci devir → U (bekleyen), ÖLÇÜLEMEDİ değil.

### 0.5 Eşleme tablosuna koşudan SONRA eklenen sürücü eşlemeleri (açıkça; kural değil, gösterim çevirisi)
| Konu | Gözlem | Sürücünün eşlemesi |
|---|---|---|
| Kâhinin `acilis.cariler[].acilis` | s27 C3: kâhin `acilis` 0, plan `netMinor` 60.000; ikisinin ekstre satırları (Borç Toplamı 90.000 / Alacak Toplamı 30.000) AYNI; carinin açık kartı 60.000 | kâhinin `acilis`'i açık kartın tükettiği payı İÇERMEZ (README "net kalan satırı"); planınki içerir (tasarım §3.5 madde 5) → kâhin `acilis` + carinin açık kart taksitlerinin kâhin kalanı ↔ plan `netMinor` |
| Kapalı kartın taksitleri | s127 TK2 (Borçta Kalsın): planın taksit dağılımı ham kalanlarla durur, kart düzeyi `kalanMinor` 0, kalan carinin `kart-kalani` kaleminde | kapalı kartta açık taksit listesi BOŞ sayılır |
| Kart düzeyi `kalanMinor` | rastgele-1 TK5: 61.000 − kartın kendi tahsilatı 34.400 = 26.600; taksit kalanları 0 (carinin avansı kuyrukta taksitleri kapattı); kâhinde karşılığı yok | KARŞILAŞTIRILMAZ (yalnız taksit düzeyi açık kalanlar) |
| Fatura dışı kalemin açıklaması | kâhin "Devir: BY1 (2026-01-02)" (kendi kayıt kimliği), program "Devir: Borç Yaz (02.01.2026)" (kayıt türü) | yalnız fatura numarası kâhin kimliğine çevrilir, öbürü `<kayıt>`; GÜN iki tarafta karşılaştırılır |
| N-13'ün 519 satırı | program vergi açılışlarını (190 / 191 / 193 / 360 / 391) fiş dışında `vergi[]` listesinde taşır | 519 ↔ fişin 519'u − Σ vergi açılışı (ÖLÇÜLEMEDİ değil, karşılaştırılır — §0.4'teki ÖLÇÜLEMEDİ bu eşlemeyle kalktı) |
| Yılsız geçmiş yıl alt hesabı | s31: kâhin `570.0000` (yılı belirtilmemiş eşleştirme — kâhin SONRAYA 3), program alt hesapsız 570 | kâhinin `.0000` anahtarı ana hesaba çevrilir |
| Kalemsiz iade | programda iade asıl satırdan MİKTARLA seçilir ve stoğa döner; kâhinin kalemsiz iadesi miktarsız | sürücü gönderdiği iade miktarını yalnız devir kaydına yazar (`kalemsiz_iade`); stok miktarı kâhin + bu miktarla karşılaştırılır (AYNI çıktı), değere bağlı satırlar ÖLÇÜLEMEDİ (§7) |
| Borç / Alacak Yaz düzenlemesi | sürücü "eşlenmedi" (api_yok) diyordu → s129'da devir öncesi düzenleme uygulanmıyordu | cari kartında Düzenle (PUT …/entries/:satır) eklendi; s129 AYNI'ya döndü (senaryolarda yalnız s129'da var) |

## 1. SONUÇ TABLOSU (senaryo × sınıf; devir karşılaştırma satırları, UTC — Europe/Istanbul HER senaryoda birebir aynı; iki seçenek birlikte)

| Senaryo | AYNI | U | P | K | R | SUSMA | OLCULEMEDI | SINIFLANMADI | Devir reddi (kâhin ↔ program) | Bekleyen olay | İstanbul |
|---|---|---|---|---|---|---|---|---|---|---|---|
| rastgele-1 | 294 | 0 | 0 | 0 | 0 | 0 | 34 | 0 | — | 54 | aynı |
| rastgele-2 | 260 | 0 | 0 | 0 | 10 | 0 | 34 | 0 | — | 59 | aynı |
| rastgele-3 | 302 | 0 | 0 | 0 | 0 | 0 | 34 | 0 | — | 51 | aynı |
| rastgele-7 | 232 | 0 | 0 | 0 | 0 | 18 | 52 | 0 | — | 56 | aynı | öncesi: {'OLCULEMEDI': 3}
| s04-gider-yansitma-stopaj-devir | 120 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 4 | aynı |
| s122-kd-kredi-devri | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 5 | aynı |
| s123-kd-hesapsiz-acilis-oncesi-devir | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 2 | aynı |
| s124a-kd-acilis-olabilir-onay-devir | 82 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | #3:DEVIR_ACILIS_OLABILIR↔DEVIR_ACILIS_OLABILIR=AYNI | 2 | aynı |
| s124b-kd-acilis-olabilir-ret-devir | 74 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | #3:DEVIR_ACILIS_OLABILIR↔DEVIR_ACILIS_OLABILIR=AYNI | 2 | aynı |
| s125-kd-kural-farki-devir | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | #4:DEVIR_KURAL_FARKI↔DEVIR_KURAL_FARKI=AYNI | 3 | aynı |
| s126-kd-excel-karti-devir | 58 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | — | 6 | aynı |
| s127-kd-kapali-odenmis-kart-devir | 92 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | — | 5 | aynı |
| s128-kd-degersiz-alacak-devir | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 4 | aynı |
| s129-kd-k-oncesi-kayit-devir-tabani | 90 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 8 | aynı |
| s130-kd-esmm-defter-turu-devir | 118 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 5 | aynı |
| s131-kd-cari-turu-devir | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 5 | aynı |
| s132-kd-odeme-sozu-devir | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 4 | aynı |
| s133-kd-geri-al-yeniden-devir | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 3 | aynı |
| s134-kd-ikinci-yil-devri-kar | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 8 | aynı |
| s135-kd-ikinci-yil-devri-zarar | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 4 | aynı |
| s21-devir-ayni-adli-iki-cari | 78 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 2 | aynı |
| s22-devir-temel | 144 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 6 | aynı |
| s23-devir-pos-valor-kg6 | 38 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 3 | aynı |
| s24-devir-eksi-stok-kg9 | 94 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 4 | aynı |
| s25-devir-onceki-yil-kg12 | 122 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 3 | aynı |
| s26a-devir-borc-ve-alacaklari-aktar | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 2 | aynı |
| s26b-devir-sadece-bakiyeyi-aktar | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 2 | aynı |
| s27-devir-yoldaki-supheli-evrak-taksit | 134 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | — | 7 | aynı |
| s28-devri-yenile-kg7 | 80 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 9 | aynı |
| s29-devri-geri-al | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 3 | aynı |
| s31-eslestirme-sonra-devir | 102 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 1 | aynı |
| s32-yil-donumu-29-subat | 80 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | #12:DEVIR_K_31_ARALIK↔DEVIR_K_31_ARALIK=AYNI #13:DEVIR_K_GELECEK↔DEVIR_K_GELECEK=AYNI | 4 | aynı |
| s34-ocakta-aralik-iadesi | 100 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 5 | aynı |
| s39-mahsup-acik-kalem | 54 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 0 | aynı |
| s45-m2-devirde-gecikmis-ayni | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 7 | aynı |
| s46-m3-m12-tek-net-satir-ekstre | 94 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 2 | aynı |
| s47-m4-onceki-yil-kilitli | 138 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 6 | aynı |
| s48-m5-eksi-stok-devri | 82 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 5 | aynı |
| s50-m13-supheli-devir | 64 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | — | 6 | aynı |
| s56-r3-kilitli-bag | 62 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 3 | aynı |
| s63-s11-kilitli-karsiliksiz | 62 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 11 | aynı |
| s66-s18-avans-evrak-karsiliksiz | 90 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 4 | aynı |
| s72-s21-pos-valor-resmi-tatil | 46 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 2 | aynı |
| s73-s24-devir-k-kilidi | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | 12 | aynı |

Toplam (TZ başına): AYNI 4.270 · ÖLÇÜLEMEDİ 160 · SUSMA 18 · R 10 · P 4 · K 0 · U 0 · SINIFLANMADI 0 = 4.462 satır; iki TZ 8.924 (kos.mjs: "karşılaştırılan devir satırı 8924").

Devir reddi: kâhinin 5 reddi programla birebir AYNI (s32 #12 DEVIR_K_31_ARALIK, #13 DEVIR_K_GELECEK; s124a / s124b #3 DEVIR_ACILIS_OLABILIR; s125 #4 DEVIR_KURAL_FARKI); red sonrası olaylar
(onay / ret / Kural Farkı Düzeltme Fişi) uygulandı ve ikinci devir kabul edildi (kâhinle aynı). Programın kabul ettiği ama kâhinin reddettiği, ya da tersi devir YOK. Programın ön izlemesinde plan
değişmezi tutmayan ya da `sorunlar` dolu hiçbir devir YOK (88 ön izleme × 2 seçenek).

Devir öncesi (devir DIŞI) satırlarda devirli senaryolarda kalan tek fark: rastgele-7 `bil_canli_K` (K günü canlı Bilanço; 120 / 519 / C4 80.000) — taban sürücüde de SINIFLANMADI'ydı; nedeni §7
(OLC-R7-SAAT-K-SONRASI), şimdi ÖLÇÜLEMEDİ.

## 2. P ÖNERİLERİ (kararı veren ben değilim — öneri; siniflama.json'da `P-D-KART-KALANI-BELGE-TARIHI/*`)

**P-1 (DÜŞÜK; para tutarı aynı) — kapatılmış kartın VADESİ GELMEMİŞ kalanının belge tarihi.** En küçük yeniden üretim: s127 (herhangi bir saat dilimi, iki seçenek), devir olayı (#13), planın
`newYear.cariler[C3].satirlar[tur = acik-kalem, kalemSinifi = kart-kalani]`:
- Olaylar: F2 01.05.2026 900,00 → TK2 (3 × 300,00: 01.06, 01.07.2026, 01.02.2027) → 01.06 tahsilat 300,00 → 01.11.2026 Kartı Kapat (Borçta Kalsın).
- Kâhin (bakım 14 A5 — S220 = A: "vadesi gelmemişlerin toplamı kapanış tarihli tek kalem"): `kart_kalani:TK2` 300,00 vade 01.07.2026 belge 01.05.2026 · `kart_kalani:TK2` 300,00 vade **01.11.2026 belge 01.11.2026**.
- Program: 300,00 vade 01.07.2026 belge 01.05.2026 · 300,00 vade **01.11.2026 belge 01.05.2026** (açıklama "Devir: Taksit Kartı Kalanı (01.05.2026)").
- Etki: yeni yıl ekstresinde açıklamanın tarihi; eşit vadeli iki açık kalemde tek borç sırasının S2 sıra bozucusu (belge günü) → tahsilatın hangi kaleme gideceği. Bakiye, gecikmiş toplamı AYNI.
- Kaynak (gözlem): planın kalemi, tek borç sırasındaki kart kalanı kaleminin belge gününü taşıyor (devirsiz kuyrukta açık kalem görünümü sürücüde ölçülemediği için — taban sürücüde GÖRÜNÜM-YOK — ilk kez burada göründü).
  S220'nin karar metni bu turda okunmadı; "kapanış tarihli"nin belge gününü de kapsadığı kâhinin yorumudur → bu yüzden P "öneri"; kesinleşmesi kâhin bakımı / kod turu girdisi.
- Betik: `python3 -I test/bagimsiz/muhasebe-surucu/devir_yeniden_uret.py --kok . --cikti <kos.mjs çıktısı>` (P-1 bölümü).

## 3. K ÖNERİLERİ
YOK.

## 4. R / KULLANICIYA SORULMALI

**R-1 (kapama kuralı — ders 43; KODLANMADI) — POS iadesi açık kalemde nasıl görünür?** En küçük yeniden üretim: rastgele-2 (UTC / İstanbul aynı), devir olayı, C1:
- Olaylar: F366 29.10.2026 satış 3.577,42 (vadesiz) · P377 11.11.2026 POS tahsilatı 189,00 (faturasız → tek borç sırası F366'ya) · k629 12.11.2026 **POS iadesi 10,00** (P377'nin kısmi iadesi).
- Kâhin: F366 kalan 617,63 (vade 29.10.2026) + ayrı borç yönlü **ödeme kalemi `odeme:k629` 10,00 vade 12.11.2026** (EK-1 §1 adım 5 "netleşmemiş borç yönlü ödeme").
- Program (tek borç sırası; plan aynen taşır): iade tahsilatı azaltır → **F366 kalan 627,63 (vade 29.10.2026)**, ayrı kalem yok.
- Sayılar: carinin bakiyesi ve toplam açık AYNI; K+1'de gecikmiş AYNI (iki kalem de K'de vadesi geçmiş). Fark: yeni yıl ekstresinde 6 ↔ 5 açık kalem satırı, 10,00'un vadesi 12.11 ↔ 29.10. Plan bu
  ayrımı tek borç sırasından aynen alıyor (devirsiz programda açık kalem görünümü bugün sürücüde ölçülmüyor). Gecikmiş yalnız iade GÜNÜ (12.11) ayrışır: A'da 617,63 (iade kalemi o gün vadesinde, gecikmemiş), B'de 627,63; 13.11'den sonra ikisi aynı.
- **A:** POS iadesi ayrı borç kalemidir, vadesi iade günü (kâhin). **B (öneri):** iade, iade edilen tahsilatın kendisini azaltır; tahsilatın kapattığı fatura (ya da kalem) yeniden açılır, vadesi o
  kalemin vadesi (program; muhasebede "tahsilatın ters kaydı"na en yakın okuma, kullanıcının gördüğü fatura kalanı iadeyle artar). **C:** uç durum böyle kalsın (BİLİNEN SINIR — kısmi POS iadesi
  seyrek; tutar ve gecikmiş toplamı iki okumada aynı).
- Yaygın programlarda nasıl: belgesi okunmadı — DOĞRULANMADI. Kâhine ve koda karar gelmeden dokunulmaz; rastgele-7 C4'te (k632) aynı durum ÖLÇÜLEMEDİ'nin içinde.

## 5. KÂHİNİN ÜÇ BOŞLUĞU — programdaki durum (BAŞ MİMAR 27.11 (1))
| Boşluk (kâhin README K-D) | Senaryo | Programın planı | Sınıf |
|---|---|---|---|
| Ödeme Sözü'nün yeni yıla taşınması (KD7) | s132, rastgele-7 | Programda söz cari hareketinin Beklenen Ödeme Tarihi; kâhinin cari düzeyindeki sözü programa GİRİLEMİYOR (sürücü `odeme_sozu` = uygulanmadı, Ç5-C). Planın açık kaleminde `beklenenTarih` alanı VAR (boş). Kâhinin devir raporu da sözü alan olarak taşımıyor; s132'nin açık kalemi / ekstresi AYNI | ÖLÇÜLEMEDİ (eşleme §0.4); yeni yıldaki etkisi (hatırlatma h1–h3) U `D4-YENI-YIL-HATIRLATMA (KD7; Ç5-C)` |
| Bakiyesi 0 carinin ödenmiş kartı + faturası iptal edilip kapanmış kart (KD8 (i), (ii)) | s127 | TK1 (C1 bakiye 0, ödenmiş) ve TK3 (F3 iptal, S15) planın `newYear.kartlar`'ında VAR, carileri doğru, açık taksit yok; C1'e cari satırı yok (M12) — kâhinle AYNI | AYNI (kart_var / kart_cari / kart_acik_taksitler × 3 kart × 2 seçenek × 2 TZ) |
| Arşivde hareketi olan carinin türü (KD21) | s131 | Devirden SONRAKİ istek (yeni yılda tür değişimi `KILITLI_DONEM`) — program devri uygulamıyor | U `D4-CARI-TURU (KD21)` (D4) |

## 6. BM-1 / BM-5 / BM-6
- **BM-1 (şüpheli carinin "Alacak Toplamı"na şüpheliye aktarmanın girmesi):** kâhin ile program **AYNI**. s50 C1: kâhin Borç Toplamı 700,00 / Alacak Toplamı 700,00 / açık kalem F2 300,00 / 128 700,00;
  program aynı satırlar, aynı tutarlar (iki seçenek; Sadece Bakiyeyi Aktar'da net 0 → yalnız açık kalem). s27 C1: 1.500,00 / 1.500,00 iki tarafta. Fark yok → KULLANICIYA SORU GEREKMEZ (tur 1'in BM-1
  önerisi "bugünkü (CH muavini)" kâhinle doğrulandı).
- **BM-5 (K'den SONRA "Borçta Kalsın" ile kapanan kart):** kâhin senaryolarında devirden ÖNCE girilmiş, K'den sonra tarihli Kartı Kapat **YOK** → kâhin bakımına girdi. Yalnız rastgele-7 TK229'da
  sürücü sınırı yüzünden benzer bir durum oluştu (olay günü 22.12.2026, programda kapanış günü = programın bugünü 01.01.2027): plan kartı K'de AÇIK sayıp kalanı kart taksitlerinde bıraktı (tur 2
  BM-T2-3 davranışı), kâhin 22.12'de kapalı sayıp carinin kart kalanı kalemine taşıdı — ÖLÇÜLEMEDİ (§7), BM-5'in programdaki davranışını gösterir ama kâhin beklenenine karşı ölçülmedi.
- **BM-6 (ödeme rolündeki açık kalem — tedarikçiye avans gibi):** kâhinde avans türü ödeme kalemli devir senaryosu **YOK** (s66 avans + karşılıksız evrak AYNI ama K'de açık ödeme kalemi yok) →
  kâhin bakımına girdi. Kâhinin `odeme` türündeki tek açık kalemleri POS iadeleri (rastgele-2 k629, rastgele-7 k632): program bunları ödeme rolünde kalem olarak DEĞİL, faturanın kalanı olarak taşıyor → R-1.
  Planın hiçbir devirinde `rol: "odeme"` kalem çıkmadı.

## 7. ÖLÇÜLEMEDİ (her biri sürücünün eşleme sınırı; geçti SAYILMAZ — `# skipped`)
| Aile | Senaryo | Satır (TZ başına) | Neden |
|---|---|---|---|
| Kalemsiz iade → stok miktarı | rastgele-1 (10 iade), -2 (6), -3 (3), -7 (6) | 34 + 34 + 34 + 34 (153, 590 / 591, 519, N-13, N-01, Ç6 sonucu, DSS, stok değeri) | Programda mal faturasının miktarsız iadesi yok (iade asıl satırdan miktarla seçilir, stoğa döner); kâhinin kalemsiz iadesi miktarsız. Stok MİKTARLARI sürücünün gönderdiği iade miktarı eklenince **AYNI** (ör. rastgele-1: U1 376 + 2,25 = 378,25; U2 153 + 5 = 158; U3 282 + 1,5 = 283,5) → kalan bütün fark bu iadelerden; değere bağlı satırlar karşılaştırılamaz |
| Saat K'yi geçmişken K öncesi olay | rastgele-7 (C4, TK229; + `bil_canli_K` 3 satır devir öncesi) | 18 | Senaryo sırasında 2027 tarihli olaylardan SONRA gelen 690 Excel kartı (Kayıt Tarihi 15.11.2026) ve 691 Kartı Kapat (22.12.2026): programda yükleme / kapanış günü = programın bugünü (01.01.2027); saat geri alınamaz. C4'te R-1 (k632) de var |
| Excel şablonu düzensiz vade taşımaz | s126 EX1 | 2 | Excel / Sheets taksit yüklemesi Toplam + Taksit Sayısı + İlk Vade ile aylık eşit taksit üretir; kâhinin vadeleri 01.10.2026 / 15.01.2027 / 15.03.2027 |
| Şüpheli kalem dökümü | s27 C1, s50 C1 | 2 + 2 | Planda şüpheli kaydın fatura kalemi dökümü yok (kayıt başına kalan; tutar AYNI) |

SUSMA (18 / TZ): rastgele-7 EXD1 + 120|C4 / 519 (arşiv / yeni, ayrıntı + ana) — **S-KD-3** girişi (Excel kartı Kayıt Tarihi ≤ K, yükleme > K; kullanıcı S-KD-3 = B, kâhin henüz işlemedi, program henüz
kodlamadı → görev metni gereği susma). S-KD-1 / S-KD-2 girişleri senaryolarda YOK (kâhin "sürücü bu girişleri denemez" listesinde).

## 8. BEKLEYEN KURALLAR (devirden SONRAKİ olaylar — U; kimlik → senaryo / olay, TZ başına; paket D4 = devri uygulayan paket, Ç5-C = Ödeme Hatırlatma)
- D4-ARSIV (arşiv dosyası raporu): 20 senaryo, 40 olay
- D4-CARI-TURU (KD21): 1 senaryo, 2 olay
- D4-DEFTER-TURU (KD20): 1 senaryo, 1 olay
- D4-DEVIR-TABANI (KD10 / KD19: arşivdeki kayda dokunma): 1 senaryo, 4 olay
- D4-DEVRI-GERI-AL (N-15 / KD23): 2 senaryo, 2 olay
- D4-DEVRI-YENILE (N-14 / M9): 6 senaryo, 7 olay
- D4-IKINCI-DEVIR (KD2 / KD24; S-1 aktarım): 3 senaryo, 3 olay
- D4-KILITLI-DONEM (KD10: K öncesi yeni kayıt): 1 senaryo, 1 olay
- D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi): 27 senaryo, 30 olay
- D4-YENI-YIL-HATIRLATMA (KD7 Ödeme Sözü; Ç5-C): 3 senaryo, 5 olay
- D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt): 18 senaryo, 204 olay
- D4-YENI-YIL-RAPOR (yeni yıl dosyası): 35 senaryo, 100 olay

Toplam **399 bekleyen olay / TZ** (44 senaryonun 43'ünde; s39'da devirden sonra olay yok). Hiçbiri sessiz geçmedi: her biri `uygulanamayan` listesinde kimliğiyle, `ozet.json` `bekleyen` alanında.

## 9. DEVİR NEDEN DURDU — ön denetimin DURDURAN maddeleri

Koşularda GÖRÜLEN DURDURUR maddeleri (programın cümlesi AYNEN):
- `acilis-olabilir` · **Açılış Olabilir Kayıtları Onaylayın** · "31.12.2026 ve öncesi tarihli 1 kayıt "Açılış Olabilir" listesinde onay bekliyor. Devirden sonra yalnız Devri Yenile ile değiştirilebilir; önce onaylayın ya da reddedin." → Yönetim › Sistem › Açılış Olabilir Kayıtlar (s124a, s124b) — **TAM**.
- `kural-farki` · **Kural Farkı Düzeltme Fişi'ni Yazın** · "Kilitli dönemde düzeltilmemiş Kural Değişikliği Farkı var (3.000,00 TL). Önce Kural Farkı Düzeltme Fişi'ni yazın." → Yönetim › Sistem › Kural Farkı Düzeltme Fişi (s125) — **TAM** (iç kod `kod` alanında; ekranda gösterilmemesi D5).
- POST reddi `DEVIR_K_31_ARALIK` "Devir için son işlem tarihi yalnız bir yılın 31 Aralık'ı olabilir." / `DEVIR_K_GELECEK` "Devir yalnız geçmiş bir yıl için yapılabilir; bu yılın ya da gelecek yılın sonu seçilemez." (s32) — **KISMİ** (gidilecek yer yok — sihirbazın kendi adımı).

Bütün DURDURUR maddeleri (kaynakta tanımlı; görülmeyenler şablonuyla):

Ölçüt (görev metni): cümlesi olmayan, iç kod / İngilizce gösteren ya da NE YAPILACAĞINI söylemeyen madde = **EKSİK İLETİ** (sıradaki kod turunun girdisi; sürücü düzeltmez).
"Neden duruyor" parçası (devrin neden beklediği) eksik olan ama ne yapılacağını söyleyen madde = **KISMİ** (kullanıcı kuralının dört parçasından biri yok).

| Kod (iç — ekranda gösterilmemeli) | Başlık | Cümle (şablon; `{K}` = GG.AA.YYYY, `{n}` adet) | Gidilecek yer | Değerlendirme |
|---|---|---|---|---|
| (POST) `DEVIR_K_31_ARALIK` | — | "Devir için son işlem tarihi yalnız bir yılın 31 Aralık'ı olabilir." | yok | KISMİ (ne yapmalı örtük: 31 Aralık seçin; nereye yok — sihirbazın kendi adımı) |
| (POST) `DEVIR_K_GELECEK` | — | "Devir yalnız geçmiş bir yıl için yapılabilir; bu yılın ya da gelecek yılın sonu seçilemez." | yok | KISMİ (aynı) |
| `e-belge-bekleyen` | Gönderilecek e-Belge | "{K} ve öncesi tarihli {n} belge Gönderilecekler'de bekliyor. Devirden önce gönderin." | Faturalar › Gönderilecekler | TAM |
| `e-belge-listeden-silinen` | Listeden Silinen e-Belge | "{K} ve öncesi tarihli {n} belge Listeden Sil ile gönderilmeyecek olarak bırakılmış. Yeni yılda gönderilirse numara çakışabilir; devirden önce gönderin ya da iptal edin." | Faturalar › Gönderilecekler | TAM |
| `e-belge-belirsiz` | Sonucu Belirsiz e-Belge Gönderimi | "{n} belgenin gönderim sonucu henüz belli değil (İşleniyor). Sonucunu sorgulayın." | Faturalar | KISMİ (devrin neden beklediği yok) |
| `taslak-fatura` | Taslak Fatura | "{K} ve öncesi tarihli {n} taslak fatura var. Kaydedin ya da silin." | Faturalar | KISMİ (neden yok) |
| `banka-isi` | Bekleyen Banka İşi | "{n} banka / POS işi bekliyor (ör. ay sonu komisyon faturası). Tamamlayın ya da iptal edin." | Banka › Bekleyen İşler | KISMİ (neden yok) |
| `defter-mutabakati` | Defter Mutabakatı | "Ana Defter alt defterlerle tutmuyor[ (defter dengesiz)][: <hesap>: fark <tutar>, …]. Önce farkı giderin." | Raporlar › Ana Defter › Defter Mutabakatı | KISMİ ("farkı giderin" — nasıl giderileceği yok) |
| `acilis-olabilir` (S-2) | Açılış Olabilir Kayıtları Onaylayın | "{K} ve öncesi tarihli {n} kayıt "Açılış Olabilir" listesinde onay bekliyor. Devirden sonra yalnız Devri Yenile ile değiştirilebilir; önce onaylayın ya da reddedin." | Yönetim › Sistem › Açılış Olabilir Kayıtlar | TAM |
| `dondurma-suruyor` | Dönem Kilidi Dondurması Sürüyor | "Kilitli dönemin defteri dondurulurken devir başlatılamaz; dondurma bitince yeniden deneyin." | Yönetim › Sistem › Dönem Kilidi | TAM |
| `kural-farki` (S-3) | Kural Farkı Düzeltme Fişi'ni Yazın | "Kilitli dönemde düzeltilmemiş Kural Değişikliği Farkı var[ (<tutar>)]. Önce Kural Farkı Düzeltme Fişi'ni yazın[; alt defter hesabındaki fark için Kilidi Aç → Yeniden Kilitle]." | Yönetim › Sistem › Kural Farkı Düzeltme Fişi | TAM |
| `plan-yil-kapanmis` | Devir Hesabı Tutmuyor | "{yıl} yılı için Kapanış Fişi zaten var; bu yıl yeniden devredilemez." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok — Devri Yenile mi, başka yıl mı?) |
| `plan-donem-sonucu-farki` | Devir Hesabı Tutmuyor | "{yıl} dönem sonucu Ana Defter'le tutmuyor (beklenen …, kapanış …). Plan dışı sonuç hesabı olabilir." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok) |
| `plan-onceki-yil-dengesiz` | Devir Hesabı Tutmuyor | "{yıl} yılının Önceki Yıl Sonucu Fişi dengede değil (fark …). Plan dışı sonuç hesabı olabilir." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok) |
| `plan-sonuc-hesabi-kaldi` | Devir Hesabı Tutmuyor | "Kapanıştan sonra sonuç hesaplarında bakiye kalıyor: <hesap> <tutar>, …." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok; yalnız hesap kodu) |
| `plan-yedi-sinifi-kaldi` | Devir Hesabı Tutmuyor | "<hesap>[ (<alt>)] hesabı 7/A yansıtmasıyla kapanmıyor (<tutar>)." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok) |
| `plan-modul-farki` | Devir Hesabı Tutmuyor | "<hesap>[ (<alt>)] hesabının Ana Defter bakiyesi (…) modülün açılışıyla (…) karşılanmıyor." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok; hangi kayıt / modül söylenmiyor) |
| `plan-cari-satir-farki` | Devir Hesabı Tutmuyor | "Bir carinin devir satırları K bakiyesini vermiyor (beklenen …, satırlar …)." | Devir Raporu | **EKSİK İLETİ** (hangi cari yok; ne yapmalı yok) |
| `plan-supheli-farki` | Devir Hesabı Tutmuyor | "Şüpheli alacak (<hesap>) bakiyesi şüpheli kayıtlarıyla tutmuyor (Ana Defter …, kayıtlar …)." | Devir Raporu | **EKSİK İLETİ** (hangi cari / kayıt yok; ne yapmalı yok) |
| `plan-siniflandirilmamis-tablo` | Devir Hesabı Tutmuyor | "Veri dosyasındaki “<tablo>” tablosunun devirde ne olacağı tanımlı değil; program güncellemesi gerekir." | Devir Raporu | **EKSİK İLETİ** (iç / İngilizce tablo adı gösterir) |
| `plan-<öbür>` (varsayılan) | Devir Hesabı Tutmuyor | "Devir hesabında beklenmeyen durum (<iç kod>)." | Devir Raporu | **EKSİK İLETİ** (iç kod gösterir, ne yapmalı yok) |
| `degismez-<kod>` | Devir Hesabı Tutmuyor | "Devir denetimi tutmadı: <değişmezin adı> (beklenen …, bulunan …)." | Devir Raporu | **EKSİK İLETİ** (ne yapmalı yok) |
| (iş parçacığı düşerse) `devir-preview-failed` | — | "Devir ön izlemesi hesaplanamadı." | yok | **EKSİK İLETİ** (ne yapmalı yok) |

Not: maddelerin `kod` alanı iç koddur (ekranda gösterilmemesi D5'in işi — d3t2 §17). Birden çok neden birlikte listelenir (ön denetim dizisi); Devir Raporu'nun "Listeler" bölümündeki yeri ayrıca D5'te.

## 10. KABUL KOŞULLARI
- **A** Kâhinin öz testi dokunulmadan yeşil: `sur-kahin-oz-UTC` / `-Europe-Istanbul` **249 / 249** (çıkış 0); `git diff --stat t251-surucu-taban -- test/bagimsiz/muhasebe` BOŞ.
- **B** Programın kodu değişmedi: `git diff --stat t251-surucu-taban -- server client` BOŞ.
- **C** Öz denetim bozmalarının HEPSİ kırmızı: **12 / 12** (6 bozma × 2 TZ) — §11.
- **D** Devir dışı senaryolarda gerileme yok: **96 senaryo × 2 TZ = 192 koşu**, program.json BİREBİR 192, fark.json (karşılaştırma sonucu) BİREBİR 192 — §12.
- **E** SINIFLANMADI = 0 (devirli 44 senaryonun devir satırlarında ve devir öncesi satırlarında; elle kurallar §13'te tek tek).

## 11. ÖZ DENETİM (sürücünün dişi; `devir_oz_denetim.py` — karşılaştırmanın program girdisi bellekte bozulur, programın kodu değil)
| Bozma | Senaryo | Yer | Kırmızı (bozmasız → bozuk) | Yakalayan satır |
|---|---|---|---|---|
| Bir açık kalemin vadesi +1 gün | s22 | T1'in A2 kalemi | 0 → 2 | `acik_kalem:T1`, `ekstre_satirlar:T1` |
| Bir carinin net / toplam satırı işaret değiştirir | s22 | T1 "Devir — Borç Toplamı" yönü ters | 0 → 6 | `yeni:320|T1`, `yeni:519`, `yeni_ana`, `ekstre_toplam:T1`, `ekstre_satirlar:T1` |
| Kapanış fişlerinin sırası değişir | s22 | N-01 ↔ N-07 | 0 → 1 | `kapanis:fiş sırası` |
| Önceki yıl sonucunun aktarım fişi çıkarılır | s47 | `onceki-yil-2024` | 0 → 1 | `kapanis:onceki_yil 2024 fiş` |
| Kapalı / ödenmiş kart listeden düşer | s127 | ilk kapalı / ödenmiş kart (UTC TK2, İstanbul TK1 — kimlik sırası) | 4 → 5 | `kart_var` |
| Durdurması gereken ön denetim maddesi geçer | s124a | `devir_red`'in DURDURUR maddesi kaldırıldı | 0 → 1 | RED #3 KAHIN_REDDETTI |
İki saat diliminde 12 / 12 KIRMIZI (s127'nin bozmasız 4'ü P-1 satırlarıdır).

## 12. GERİLEME (devir DIŞI)
`gerileme.py` (taban sürücü 2cc4023f ↔ bu sürücü, aynı program kodu): 280 koşudan BİREBİR 192 — FARKLI 88'in HEPSİ devirli 44 senaryo × 2 TZ (beklenen: devir artık ön izlemeyle, sonrası bekleyen).
Devir dışı 96 senaryo: program.json 192 / 192 BİREBİR; karşılaştırma sonucu (fark.json) 192 / 192 BİREBİR. Taban sürücünün toplamı (bütün senaryolar): AYNI 8.072 · U 536 · P 18 · R 4 · SINIFLANMADI 24
· uygulanamayan olay 4 — hepsi devirli K-D senaryolarında: SINIFLANMADI 24 = (rastgele-7 9 + s126 3) × 2 TZ, uygulanamayan 4 = (s129 Borç Yaz düzenlemesi + s130 Defter Türü) × 2 TZ; bu sürücüde 0 / 0.

## 13. siniflama.json'a ELLE eklenen kurallar (29; her biri kanıtlı)
- `P-D-KART-KALANI-BELGE-TARIHI/acik_kalem`, `/ekstre_aciklama` (s127 C3) — P önerisi P-1.
- `R-D-POS-IADESI/acik_kalem`, `/acik_kalem_turu`, `/ekstre_satirlar`, `/ekstre_aciklama`, `/ekstre_acik_kalem_sayisi` (rastgele-2 C1) — R-1.
- `OLC-R7-SAAT-K-SONRASI/*` (rastgele-7 C4 × 8 alan, TK229, `bil_canli_K` 120 / 519 / C4) — sürücü sınırı.
- `SUS-R7-S-KD-3/*` (rastgele-7 EXD1 + arşiv / yeni 120|C4, 519, ana 120 / 519) — S-KD-3 susması.
- `OLC-S126-EXCEL-DUZENSIZ-VADE` (s126 EX1) — sürücü eşleme sınırı.

## 14. DOĞRULANMADI
- P-1'in dayanağı S220'nin karar metni bu turda okunmadı (kâhinin bakım 14 A5 metninden).
- Kalemsiz iadeli 4 rastgele tohumda 153 / 590 / DSS / N-01 değerleri (miktar farkının bütünü iadeden çıktı; değer ayrıştırılmadı).
- Kâhinin README'sinde görev metninin andığı "güncel kurallar dizini" başlığı BULUNAMADI (aranıp yok); README'nin senaryo dili / çıktı anahtarları bölümü ve bakım K-D bölümü okundu.

## 15. DENENMEYEN
- Devirden sonraki her şey (B): yeni yıl / arşiv dosyası, `DEVIR_TABANI`, cari türü, Defter Türü, Devri Yenile, Devri Geri Al, ikinci devir — program uygulamıyor (U, §8).
- S-KD-1 / S-KD-2 (kâhin susuyor, senaryo yok); S-KD-3 yalnız rastgele-7'de sürücü sınırıyla oluştu (SUSMA).
- Devir Raporu PDF / Excel (ön izlemenin `rapor` satırları program.json'da; ayrıca karşılaştırılmadı — kâhinde karşılığı yok).
- Ön izlemenin hız / olay döngüsü (bu turda ölçüm değil; koşu ölçümleri kos.mjs özetinde gösterge).
- 1 M satır, eşzamanlı ön izleme, şirket 002.

## 16. KÂHİN BAKIMINA GİRDİ
1. BM-5: devirden önce girilmiş, K'den SONRA tarihli Kartı Kapat (Borçta Kalsın) senaryosu.
2. BM-6: K'de açık tedarikçi avansı (ödeme rolü) senaryosu; yeni yılda alış faturasıyla netleşme.
3. R-1'in yanıtı (POS iadesi) gelince kâhinin `odeme` kalemi.
4. P-1: S220 "kapanış tarihli tek kalem"in belge gününü kapsayıp kapsamadığı (karar metniyle).
5. S-KD-1 / S-KD-2 / S-KD-3 (kullanıcı yanıtladı; kâhin henüz işlemedi — ayrı bakım planlı).
6. Kalemsiz iade: kâhinin dilinde mal faturasının iadesi miktarlı verilirse rastgele tohumlarda DSS ölçülebilir (sürücü sınırı — kâhinin dili ya da programın miktarsız iade yolu).
7. Rastgele üreticinin K öncesi olayı K sonrası olaydan sonra sıralaması (rastgele-7 690 / 691): sürücü saati geri alamıyor.

## 17. SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen)
- Sürücünün Excel şablonu düzensiz vadeyi taşımıyor (s126) — kâhin dili ya da şablon.
- `kos.mjs` özetinde bekleyen olaylar `# tests`'e sayılmıyor (ayrı satır: "BEKLEYEN OLAY …") — biçim.
- Ön izlemenin `rapor` (Devir Raporu) satırları ile planın aynı olduğu (ekran = plan) ayrıca denetlenebilir.

## 18. COMMIT LİSTESİ (dal `worktree-agent-ae02d026ae52fa58b`, taban 2cc4023f `t251-surucu-taban`)
- 47ebfb7c Kanıt: devir sürücüsü — taban / yeni / yeni 2 tam koşu, devirli 44 senaryo son koşu (SINIFLANMADI 0), öz denetim 12/12, devir dışı gerileme 384/384, kâhin öz testi 249/249 iki TZ, yeniden üretim
- 244616a8 Devir sürücüsü: elle sınıflar (P önerisi kart kalanı belge tarihi, R-1 POS iadesi, rastgele-7 saat sınırı, S-KD-3 susması, Excel düzensiz vade) + en küçük yeniden üretim betiği
- 40f9e71a Devir sürücüsü: eşleme düzeltmeleri — kâhin acilis'i açık kartın payı hariç, kapalı kartın taksitleri, fatura dışı kalem açıklaması, N-13 519'u vergi listesiyle, yılsız 570, Borç / Alacak Yaz düzenlemesi, kalemsiz iadenin stoğa dönen miktarı
- 28058836 Devir sürücüsü (sürücü bakımı 6): devir olayında programın ön izlemesi (iki seçenek) ↔ kâhinin devir raporu; devirden sonraki olaylar bekleyen (U, kimlikli); öz denetim bozmaları
- 90494123 Devir sürücüsü: eşleme tablosu (kâhinin devir çıktısı ↔ DEVİR PLANI; red kodları ↔ ön denetim) — koddan önce
- (bu rapor commit'i — son)

## 19. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
```
cd <dal ağacı>   # node_modules bağlantısı; ders 30 için HUKUK_LICENSE_URL=http://127.0.0.1:9
# devirli 44 senaryo × 2 TZ (son kanıt; ~25 dk, 2 süreç):
node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$(python3 -I -c "import json,glob;print(','.join(f.split('/')[-1][:-5] for f in sorted(glob.glob('test/bagimsiz/muhasebe/senaryolar/*.json')) if any(o['tur'] in ('devir','devri_yenile','devri_geri_al') for o in json.load(open(f))['olaylar'])))")" --cikti <klasör> --paralel 2
# öz denetim (yukarıdaki çıktı üstünde; program koşmaz):
python3 -I test/bagimsiz/muhasebe-surucu/devir_oz_denetim.py --kok . --cikti <klasör>            # 12 / 12 KIRMIZI
# gerileme: aynı komut taban ağacında (git worktree add --detach <yer> t251-surucu-taban) bütün senaryolarla, sonra
python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py <taban çıktı> <yeni çıktı>                    # FARKLI yalnız devirli 44 × 2
# yeniden üretim (P-1, R-1):
python3 -I test/bagimsiz/muhasebe-surucu/devir_yeniden_uret.py --kok . --cikti <klasör>
# kâhinin öz testi (dokunulmadı): TZ=UTC / Europe/Istanbul python3 -I test/bagimsiz/muhasebe/test_model.py   # 249 / 249
```

## 20. KANIT (`docs/kanit/2026-11-27/sur-*`; her koşu `node tools/kanit.mjs kos`, `flock -s` ölçüm kilidi, lisans servisi yerel ölü adres)
- `sur-taban-tum` (taban sürücü 2cc4023f, bütün 140 senaryo × 2 TZ): 8.608 / 8.810 geçti, 50 başarısız (P 18 + R 4 + SINIFLANMADI 24 + uygulanamayan 4 — eski sınıflar), 152 atlanan; 869,8 sn.
- `sur-yeni-tum` (ilk deneme, 28058836) ve `sur-yeni-tum2` (40f9e71a; gerileme bu koşuyla): 15.010 / 15.532 geçti, 132 başarısız (P 18 + R 4 + SINIFLANMADI 110 — elle sınıflar yazılmadan ÖNCE).
- `sur-devir-son` (SON kod 244616a8; devirli 44 senaryo × 2 TZ): **9.990 / 10.380 geçti, 28 başarısız (= P 8 + R 20 — bilerek kırmızı bırakılan öneri / soru satırları), SINIFLANMADI 0**, 362 atlanan
  (ÖLÇÜLEMEDİ 326 + SUSMA 36); `sur-devir-son-ozet.json` (kos.mjs özeti: bekleyen kimlikler, durdurur cümleleri), `sur-devir-son-tablo.txt` (`sur-tablo.py`).
- `sur-oz-denetim` 12 / 12 GEÇTİ · `sur-gerileme-devirdisi` 384 / 384 GEÇTİ (betik `sur-gerileme-devirdisi.py`) · `sur-kahin-oz-UTC` / `-Europe-Istanbul` 249 / 249 · `sur-yeniden-uretim`
  (çıkış 0; araç özet satırı tanımıyor — BELİRSİZ yazar, içerik günlükte).
- Ortam: 4 çekirdek; koşular boyunca yük 3,5–7,5 (başka ajanların işleri; tek seferlik beklemelerle), boş disk 11–12 GB, kullanılabilir bellek 9–12 GB.
