# Devir sürücüsü raporu — kâhinin devir senaryoları ↔ programın DEVİR PLANI (2.5.1; sürücü bakımı 6)

(Taslak — adım adım yazılır. Sonuç özeti, sonuç tablosu ve sınıflar koşulardan sonra en başa gelir.)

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
- N13'ün 519 satırı: program vergi açılışlarını fişin dışında taşır (yukarıda).
- Ödeme Sözü'nün devir satırına taşınması (KD7): kâhinin söz kaydı cari düzeyinde; programda karşılığı hareketin Beklenen Ödeme Tarihi — sürücü sözü programa giremiyor.
- Devirden sonraki her şey (B): yeni yıl / arşiv dosyası raporları, `DEVIR_TABANI`, cari türü / Defter Türü değişimi, Devri Yenile / Geri Al, ikinci devir → U (bekleyen), ÖLÇÜLEMEDİ değil.
