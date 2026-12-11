# 2.5.2 D4c TUR 2 — Rapor

Dal: `claude/ajan-252-d4c2` (taban `t252-d4c2-taban` = 361f50fd5). Görev metni: `docs/devir/2.5.2-DEVAM/d4c2-istem.txt`. Tasarım notu (koddan ÖNCE yazıldı; sapmalar
gerekçeleriyle): `docs/devir/2.5.2-DEVAM/d4c2-tasarim.md`. Kanıt: `docs/kanit/2026-12-05/d4c2-*`. Bu rapor ajan bildirimidir; ana oturumun yeniden koşusuna kadar KANIT DEĞİLDİR (ders 16).

## 0. Özet

| İş | Durum | Commit |
|---|---|---|
| 0 (tasarım notu, yeniden üretim tabanda kırmızı) | YAPILDI | eaa816c9e, 0b0f8b28d |
| Y — Devri Yenile | YAPILDI — 002 ve sonraki şirketlerde; **001'in Yenile'si bu turda açık iletiyle REDDEDİLİR** (§13 BAŞ MİMAR KARARI GEREKİYOR 1) | 25525c419, f62bd52fe, 8f38dc0b8 |
| D — D5 TUR 2'nin sunucu girdileri (1)–(7) | YAPILDI | 484fb66ac ((4) 25525c419'da), a7bfb23f9 + 59f9daf2a (hız düzeltmeleri, §7) |
| B1 — devir kalemine bağlı tahsilatın düzeltmesi bağı korur | YAPILDI | b2af959b3 |
| B5 — Açık Faturalar / Genel Bakış / Şirketler Özeti devirli = devirsiz | YAPILMADI → D4c TUR 3 | — |
| K — kilit hesabı (ön denetim) | YAPILMADI → D4c TUR 3 | — |
| G | DÜŞÜK-2, DÜŞÜK-3 YAPILDI; kalanı → D4c TUR 3 | b2af959b3 |
| 6 kâhin · 7 hız · 8 mutasyon · 9 tam test · 9.1 komşu | §6 · §7 · §8 · §10 · §11 | kanıt commit'leri §24 |

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

1. **Yönetim › Yıl Sonu Devri › Devri Yenile (YENİ uç; ekranı D5 TUR 2'de)** — önce: yapılmış bir devrin Aralık'ını düzeltmenin tek yolu Devri Geri Al → düzelt → yeniden devir
   (aradaki Ocak kayıtları geri almayı engeller / kaybolurdu). Sonra: 002 ve sonraki şirketlerde `POST /api/admin/devir/yenile` (gerekçe + uyarı onayı) bakım kipini açar,
   `devri-yenile-oncesi-<yıl>` yedeğini alır, devir kaynağının (ilk devirde devir öncesi yedek) yazılabilir kopyasında DÜZELTME OTURUMU açar
   (`/?hofCompany=<şirket>&hofArchive=<yıl>&yenile=<oturum>`: yalnız fatura, cari, kasa, stok, çek / senet, taksit, banka ve KDV mahsup ekranları yazar; e-Belge gönderimi kapalı).
   **Bitir**: kaynak kopyası devrin KENDİ iş parçacığından geçer → yeni arşiv + yeni yılın devir satırları yeni çalışma kimliğiyle; Ocak (K sonrası) kullanıcı kayıtları AYNEN kalır, bağları
   aynı kaleme yönelir; iki dosya günlükle takaslanır. **Vazgeç / 2 saatlik süre aşımı**: canlı ve arşiv bayt bayt aynı (oturumda hiç yazılmadılar). Örnek (kabul testi; kâhin =
   aynı düzeltmeler devirden ÖNCE girilmiş kurulumun kendi devri): Aralık cari borcu 700,00 → 900,00, yeni Aralık faturası 500,00 + KDV (600,00 ayrı kalem), Aralık stok çıkışı 1, Aralık KDV mahsubu geri alınıp yeniden kuruldu → yeni yılın açılışları (cari, kasa, stok, KDV, açılış fişi) ve Ocak tahsilatının bağı devirsiz kâhinle AYNI (yenilemeden önce cari 700 / stok 7 / KDV 200, kâhinde 900 / 6 / 300).
   100 bin veride: düzeltmesiz Yenile → bütün açılış sınıfları aynı; oturumda 31.12 kasa girişi 10,00 → yalnız kasa açılışı +10,00 ve açılış fişinin iki satırı ±10,00 (§9).
2. **S-YEN-1 çakışması** — Yenile'de devir kalemine bağlı Ocak kaydı varken kalem bağlı tutarın altına inerse / kalkarsa / cari değişirse Yenile DURUR, liste cümleyle (iletisi §15 AYNEN:
   "03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem 600,00 TL (önceki 1.200,00 TL)"), hiçbir dosya değişmez.
3. **Oturumda K sonrası tarihli değişiklik** Bitir'de DURDURUR ("yenile:k-sonrasi"; §15).
4. **Kural farkı** — ilk devir arşivin defter kuralını kayıt defterine (ve arşivin yan kaydına) yazar; arşivin kuralı programınkinden farklıysa Yenile BAŞLAMAZ (409 "yenile:kural-farki").
   2.5.2'de bütün arşivler aynı kuralla — durum ancak sonraki bir sürüm kuralı değiştirince oluşur.
5. **İkinci onay** — yılın beyan dönemi (izleyen yılın 30 Nisan'ı) geçtiyse Yenile ikinci onaysız başlamaz (30.04 onaysız başlar, 01.05 409 "yenile:ikinci-onay").
6. **Tek devir işlemi kilidi** — devir, Devri Geri Al ve Devri Yenile tek kilitte; başka şirketin işi sürerken 409 ("devir-suruyor" / "geri-al:geri-al-suruyor"; ileti süren işin şirketini adlandırır).
7. **Yenile → Geri Al** — İLK devrin `devir-oncesi` yedeğine döner (zincir `renewedFrom`); Devir Raporu'nun önceki sürümleri adıyla saklı.
8. **D (D5 TUR 2 girdileri)** — (1) `GET /api/admin/devir/arsiv-bilgi`: yönetici olmayan kullanıcı yalnız erişebildiği şirketlerin arşiv bilgisini görür (dosya yolu yok); (2) Çek / Senet
   kartında VE listesinde `collection.archive` = { "Arşiv 2026", arşivdeki tahsil fişinin no'su, asıl gün }; (3) `GET /api/admin/devir/rapor` (+ `.pdf`, `.xlsx`) uygulanmış devrin
   ölçülmüş Devir Raporu — program yeniden açılınca da; `sonGeriAl`; (4) ileti kataloğunda "Ayarlar › Yıl Sonu Devri" → "Yönetim › Yıl Sonu Devri" (bütün katalog);
   (5) arşiv örneğinin JSON yanıtlarında yazma bayrakları (`can…`, `editable`) KAPALI (okuma bayrakları `canReport`, `canRefresh` aynen); (6) Kapatılacak Fatura / Mahsup Et
   seçicisinde `devirKalemleri` (eski fatura no, tarih, kalan; seçilince bağ devir kalemine); (7) devir yedeği satırında `title` = "Devir Öncesi Yedek · 2026 · 05.12.2026 03:52 · Ofis yöneticisi".
   Devirsiz dosyada bu alanların HİÇBİRİ yanıtta yok (testle).
9. **B1** — devirli dosyada Ocak tahsilatı devir kalemine bağlıyken 800,00 → 700,00 düzeltmesi: önce bağ sessizce '' oluyordu (kalem kalanı 1.000,00) → sonra bağ KALIR, kalem kalanı
   300,00 (devirsizdeki fatura kalanıyla aynı). Bağlı tahsilatın carisi değiştirilmek istenince devirsizdeki ret AYNEN (409 "carisini değiştirmeden önce bağı kaldırın").
10. **G DÜŞÜK-2** — Devri Geri Al ön bilgisinin "devirden sonra" sayımı: önce yalnız `date` sütunlu tablolarda silineni görüyordu (silinen fatura "Cari Hareketleri 2" diye) → sonra
    Faturalar / Cariler / Çek ve Senetler silinen 1'er; fatura / evrak kaynaklı cari / kasa / stok satırları belgenin kendisiyle BİR kez sayılır; yumuşak silme (cari, ürün, evrak,
    taksit kartı) "silinen" sayılır.
11. **G DÜŞÜK-3** — "Devir Dosyası Kullanımda" güvencesi: yarım arşiv o anda taşındıysa "… kaldırılmış arşivlere taşındı" (önce her durumda "bir sonraki devirde … taşınır").

## 2. Değişen dosyalar (taban 361f50fd5 → 8f38dc0b8; kanıt hariç)
`server/app.mjs` (oturum örneği, yazma izin listesi, bakım kapısında oturum denetim ucu istisnası, arşiv yanıtında yazma bayrakları), `server/lib/devir/renew.mjs` (YENİ — Yenile
çekirdeği: kaynak, yeni yılın yerinde yeniden yazımı, çakışma, günlüklü takas, açılışta günlük çözümü), `server/lib/devir/devir-worker.mjs` (Yenile iş parçacığı), `server/routes/devir.mjs`
(Yenile uçları, tek kilit, arşiv bilgisi, Devir Raporu ucu, kural sürümü kaydı), `server/lib/devir/iletiler.mjs` (Yenile iletileri, gidilecek yer, DÜŞÜK-3), `server/lib/devir/undo.mjs`
(DÜŞÜK-2 sayımı, Y-7 zinciri), `server/lib/devir/archives.mjs`, `server/lib/devir/swap.mjs` (ledgerRule), `server/lib/devir/devir-backups.mjs` (yedek başlığı),
`server/lib/ledger-vouchers.mjs` (önceki açılış fişinin dar kaldırılması — yalnız bu işlev), `server/routes/accounts.mjs` (B1), `server/routes/cheques.mjs` (arşiv künyesi, liste
tek sorgu), `server/routes/invoices.mjs` (seçicide devir kalemleri). Testler: `test/devir-d4c2-{yenile,yenile-kesinti,d5-girdileri,b1-bag,geri-al-sayim}.test.mjs`,
`test/fixtures/d4c2-yenile-ortak.mjs`; beklentisi değişen 5 dosya (§12). Göç dosyası YOK; `.github`, `package.json`, `tools`, kılavuz DOKUNULMADI.

## 3. TARAMA tablosu (değişen işlev → çağıranlar, uzaklık 2; `git grep`)
| Değişen | Çağıranlar (1) | Uzaklık 2 / akış | Koşulan testler |
|---|---|---|---|
| app.mjs arşiv kipi (`archiveFlagsOff`, oturum örneği, izin listesi) | bütün `/api/workspace/*` GET'leri arşiv örneğinde | arşiv ekranları, D5 saf testleri | d2-arsiv*, d5-saf, devir-d4c2-d5-girdileri, mesaj arşivi |
| bakım kapısı (`assertNotInMaintenance` istisnası) | bütün HUB_ONLY uçları | devir / Geri Al / Yenile / yedek / güncelleme | d2-bakim-250, d4b2-*, d4c1-*, devir-d4c2-yenile |
| routes/devir.mjs (tek kilit `devirIsi`, `startApply`, Geri Al, Yenile) | devir sihirbazı uçları | takas, Geri Al, rapor | devir-*.test.mjs (hepsi komşu listesinde) |
| renew.mjs (YENİ), devir-worker.mjs (Yenile dalı) | routes/devir.mjs Yenile | açılış (`resolveRenewJournalSync`) | devir-d4c2-yenile, -kesinti; açılış: d4b2-takas kesinti |
| swap.mjs `archiveEntryOf` (ledgerRule), archives.mjs (yan kayıt) | takas, arşiv uzlaştırma | yedekten arşiv kurtarma | d4b2-takas, d2-arsiv-kayit, devir-d4c2-yenile (kural farkı) |
| undo.mjs `countAfterDevir`, `pickDevirBackup` | Geri Al ön bilgi + uygulama | Geri Al onay sayısı | d4c1-*, devir-d4c2-geri-al-sayim |
| iletiler.mjs | bütün devir iletileri | ileti denetimi, ekran metni | d4b2-ileti, d4c1-ileti, d3-ikinci, d4a1-taban, d2-bakim-250 |
| ledger-vouchers.mjs (dar fiş kaldırma) | yalnız renew.mjs | — | devir-d4c2-yenile; defter kâhini |
| routes/accounts.mjs bağ çözümü | cari hareket ekle / düzelt | Kapatılacak Fatura, Mahsup Et | devir-d4c2-b1-bag, cari-*, kayit-bagi, fatura kapama testleri |
| routes/cheques.mjs künye | çek kartı / listesi | Tahsile Ver, Kayda Git | banka-220 (dört dosya), ux18, d4a7, d4a4 |
| routes/invoices.mjs seçici | Kapatılacak Fatura / Mahsup Et seçicisi | fatura listesi | devir-d4c2-d5-girdileri, fatura-* |
| devir-backups.mjs başlık | devir yedek listesi, Geri Al ön bilgi | Yedekler ekranı | d2-yedek, d4c1-*, devir-d4c2-d5-girdileri |
Komşu listesi dosya adlarıyla: `docs/kanit/2026-12-05/d4c2-komsu/komsu-liste.txt` (349 dosya; betik `komsu.sh` aynı klasörde). Sonuçlar §11.

## 4. Yeni / değişen testler — tabanda kırmızı (nedeniyle) + yeşil (iki TZ)
| Test | Taban (361f50fd5, ayrı kopya) | Yeni kod |
|---|---|---|
| devir-d4c2-yenile (13) + -kesinti (10) | 20'de 18 kırmızı: "yenile: 404 Endpoint bulunamadı" (Yenile yok); geçen 2: ön koşul (ders 59) + Yenile → Geri Al (tabanda Yenile yapılamadığından zayıf — §17) | UTC 13/13, İstanbul 13/13 (8f38dc0b8; `d4c2-test/y5-*`); kesinti 10/10 iki TZ (`d4c2-yenile/`) |
| devir-d4c2-d5-girdileri (6) | 6/6 kırmızı: arşiv-bilgi / rapor 404, `collection.archive` yok, arşivde yazma bayrağı açık, `devirKalemleri` yok, yedekte `title` yok | 6/6 iki TZ (`d4c2-d/`, `d4c2-test/y5d-*` — çek listesi denetimi dahil) |
| devir-d4c2-b1-bag (4) | kırmızı: bağ '' (750,00 düzeltmesinde), cari değişimi 409 yerine 200 (zincirleme) | 4/4 iki TZ |
| devir-d4c2-geri-al-sayim (2) | kırmızı: silinen yalnız "Cari Hareketleri 2"; güvence "bir sonraki devirde … taşınır" | 2/2 iki TZ |
| Mutant Y5 testi (tek kilit şirketler arası; yeni) | (taban: Yenile yok → kırmızı) mutantta kırmızı nedeni `'on-izleme-gerekli' !== 'devir-suruyor'` | iki TZ yeşil |
Ham: `docs/kanit/2026-12-05/d4c2-kirmizi/`, `d4c2-yenile/`, `d4c2-d/`, `d4c2-test/`.

## 5. Kabul koşullarının sayıları
- Küçük senaryo (kabul testi): yukarıdaki §1.1 sayıları kâhinle (aynı düzeltmeler devirden ÖNCE girilmiş ikinci kurulumun KENDİ devri) AYNI; Ocak tahsilatının bağı korunur; Yenile → Geri Al
  ilk devrin öncesine (devir.years boş, düzeltmeler gider).
- 100 bin veri (temiz-100k; 72 ay mahsup; takas `done`), iki TZ: devirden sonra Mutabakat 92 / 92; Yenile 1 (düzeltmesiz) açılış farkı YOK, Mutabakat 92 / 92; Yenile 2 (kasa 10,00) yalnız
  kasa +10,00 ve fiş 519 / 590 ±10,00, Mutabakat 92 / 92; yeniden açılış 92 / 92. Yenile 2'den sonra Geri Al (İstanbul, iki koşu): `done`, `devir-oncesi` yedeğine, devir satırı 0,
  Mutabakat 91 / 91. UTC'de Yenile'den sonra Geri Al: §5a (`done`, 91 / 91).
- v2.5.1'in gerçek koduyla üretilmiş veride devir → Yenile → Geri Al: **DOĞRULANMADI** (bu turda koşulmadı — §16).

### 5a. 100 bin UTC Yenile → Geri Al
Koşu 04:07–04:17 UTC, yeni kod (8f38dc0b8 ağacı), `hiz-kabul.sh UTC yeni` (ölçüm kilidi alındı; başta 1 dk yük 3,12 → bu koşunun SÜRELERİ hız kanıtı DEĞİL, yalnız kabul):
ön izleme `done` (DURDURUR yok) → takas `done` → devir Mutabakat 92 / 92 → Yenile 1 (düzeltmesiz) `done`, açılış farkı YOK, 92 / 92 → Yenile 2 (oturumda 31.12 kasa +10,00) `done`,
yalnız kasa +10,00 ve fiş, 92 / 92 → yeniden açılış 92 / 92 → **Devri Geri Al `done`** (ön bilgi 591 ms, uygulama 4.945 ms, olay döngüsü en çok 700 ms), dönülen yedek
`…-devir-oncesi-2026` (İLK devrin yedeği), devir satırı 0, Mutabakat 91 / 91 (devirsiz dosyanın kendi sayısı). Kancasız (test kancası yok). Ham:
`docs/kanit/2026-12-05/d4c2-hiz/kabul-yeni-UTC.{log,json}`, `gorev-bmrcd7dly-kabul-UTC.txt`.
Böylece 100 bin takaslı devir → Yenile → Geri Al iki TZ'de kancasız `done`, her adımdan sonra Mutabakat yeşil.

## 6. Kâhin karşılaştırması (kâhin DEĞİŞMEDİ; TUR 12 yöntemi: süre / yol / commit ayıklanır, satırlar birebir)
| Koşu | Taban | Bu tur | Normalleştirilmiş satır farkı |
|---|---|---|---|
| `test:kahin-defter` UTC | 187 denetim, 0 fark | 187 denetim, 0 fark | 0 |
| `test:kahin-defter` İstanbul | 187 / 0 | 187 / 0 | 0 |
| `test:kahin-cari` UTC | 129 senaryo, 30.417 denetim, 0 fark; 29.806 / 29.806 geçti (7 bilinen sınır); 611 yapım aşaması | aynı | 0 |
| `test:kahin-cari` İstanbul | aynı | aynı | 0 |
| muhasebe sürücüsü UTC | 10.457 / 10.155 geçti, 82 başarısız, 220 atlanan (çıkış 1) | AYNI sayılar | 2 — yalnız "Ölçüm (olay döngüsü en çok, ms)" satırı (zamanlama) |
| muhasebe sürücüsü İstanbul | 10.457 / 10.155 geçti, 82 başarısız, 220 atlanan (çıkış 1) | AYNI sayılar | 2 — yalnız "Ölçüm (olay döngüsü en çok, ms)" satırı |
Sürücü kırmızıları / ölçülemedi satırları taban ↔ bu tur AYNI, iki TZ: "RED #" satırı 18 ↔ 18, "OLCULEMEDI" 5 ↔ 5, "OLAY #" (api_yok) 9 ↔ 9; başarısız denetim 82 ↔ 82 (yeni kırmızı yok, kapanan yok). Parçalar (TEST BÖLME): defter iki TZ + cari UTC (03:28–03:39), cari İstanbul + sürücü UTC (03:39–03:59), sürücü İstanbul (04:00–04:07); her parça taban ve bu tur aynı anda, her biri ≤ 12 dk. Ham: `docs/kanit/2026-12-05/d4c2-kahin/`.
KÂHİNİN SONRAKİ BAKIMINA GİRDİ: (a) Devri Yenile olayları sürücü eşlemesinde yok (yenile başlat / oturumda düzelt / Bitir / Vazgeç — tasarım §8); (b) Yenile → Geri Al'ın ilk devrin öncesine
dönmesi (kâhin cümlesi); (c) S-YEN-1 çakışma kuralı (kalem < bağlı tutar → durur) kâhin kurallarında yok; (d) B1 (düzeltmede devir kalemi bağı) sürücüde "api_yok" (s94 OLAY #13 — taksit kartı
bağı ayrı) — bağ düzeltmesi olayı eşlenmeli.

## 7. Hız (100 bin veri; `flock -x -w 3600` ölçüm kilidi; UTC eski önce, İstanbul yeni önce; 1 dk yük her ölçümden önce yazıldı, hepsi ≤ 2 → GEÇERLİ)
Okuma uçları 15 tekrar (medyan; ilk çağrı soğuk ayrıca), Yenile / Geri Al tek koşu. Ham: `docs/kanit/2026-12-05/d4c2-hiz/` (`okuma-*`, `hiz-*`, `geri-*`, `gorev-*.txt`, sayım A/B `gorev-b2umf4nda.txt`).
| Yol | UTC eski → yeni (ms) | İstanbul eski → yeni (ms) | Olay döngüsü en çok (yeni) | Hüküm |
|---|---|---|---|---|
| Çek kartı (medyan; ilk soğuk ~3,9–4,4 sn iki kodda) | 1 → 1 | 1 → 1 | ilk çağrı 3,9–4,4 sn (iki kodda AYNI — soğuk açılış) | aynı |
| Çek listesi (195 KB) | 88 → 98 (ilk düzeltmeden önce 106) | 97 → 89 | 99 / 94 | aynı (gürültü bandında; satır başına okuma kaldırıldı — 59f9daf2a) |
| Kapatılacak Fatura seçicisi | 1 → 1 | 1 → 1 | 0 | aynı (yeni `devirKalemleri` 2 KB) |
| Arşiv cari detay | 97 → 99 | 97 → 97 | 119 / 120 | aynı |
| Arşiv fatura listesi (275 KB) | 485 → 513 | 421 → 472 | 612 / 514 | +6 / +12 % sıcak; soğuk ilk çağrı eski 9.380 ↔ yeni 9.428 (aynı). Tek kod farkı yazma bayrağı değiştirmesi (mikro ölçüm 275 KB'ta ~0,35 ms — `rx.mjs`) → gürültü sayıldı; ana oturum A/B ile yeniden ölçmeli |
| Arşiv Genel Bakış | 106 → 89 | 103 → 97 | 1.804 / 2.053 (ilk çağrı, iki kodda aynı) | aynı |
| Geri Al ön bilgi | 597 → 529 | 468 → 654 | 13 | KARIŞIK — İstanbul +40 % (yeni ÖNCE ölçüldü, soğuk); aynı dosya çiftinde dönüşümlü 12 tur A/B: `countAfterDevir` UTC 153 → 181, İstanbul 150 → 182 (**+~30 ms, +20 %**) — §13 BAŞ MİMAR 4 |
| Devri Geri Al (uygulama, tek koşu) | 3.419 → 3.563 (döngü 787 → 841) | 3.068 → 3.650 (döngü 720 → 824) | 841 / 824 | +4 / +19 % tek örnek; sayım farkı (+30 ms) dışındakini açıklayan kod değişikliği yok; ~800 ms döngü bloğu tabanda da var (720–787) — DOĞRULANMADI (çok örnekli A/B ana oturumda) |
| Devir yedekleri | 1 → 1 | 1 → 1 | 0 | aynı |
| Arşiv bilgisi (YENİ) | — → 1 | — → 1 | 0 | yeni uç |
| Devir Raporu (YENİ, 3,3 MB) | — → 53 | — → 56 | 54 / 244 (tek aykırı) | yeni uç; öneri: D5 sayfalasın ya da özet + bölüm isteği |
| Ön izleme (devirli 100 bin) | 12.661 → 14.025 | 15.321 → 14.723 | — | aynı (tek koşu, iki yönde) |
| Takas | 41.555 → 43.834 | 44.383 → 44.450 | — | aynı |
| Yenile başlat | — → 1.938 / 2.783 | — → 1.923 / 2.330 | 404 / 385 | yeni |
| Yenile oturum ilk okuma | — → 7.395 / 8.550 | — → 8.493 / 8.323 | — | yeni (oturum örneğinin soğuk açılışı) |
| Yenile Bitir | — → 61.049 / 61.152 | — → 60.651 / 60.055 | 164 / 153 | yeni (devir iş parçacığında; ana döngü ≤ 164 ms) |
DÜZELTİLEN KÖTÜLEŞMELER (bu turda, ölçümle bulundu): (a) arşiv yanıtında bayrak kapatma JSON ayrıştır + yeniden yaz arşiv fatura listesini / Genel Bakış'ı %10–40 yavaşlatıyordu → tek geçişli
değiştirme (a7bfb23f9); (b) çek listesinde satır başına arşiv başvurusu okuması (UTC 88 → 106) → tek sorgu (59f9daf2a; İstanbul 97 → 89).
KALAN KÖTÜLEŞME: Geri Al sayımı +~30 ms (+20 %) — nedeni DÜŞÜK-2'nin doğruluk düzeltmesi (budanmayan tablolarda silinen satır + yumuşak silme sayımı; daha çok tablo taranır); iş parçacığında
koşar, ana döngü ≤ 13 ms. Öneri: kabul (ön bilgi zaten ~0,5–0,65 sn; kullanıcı farkı görmez) ya da sonraki turda tablo başına tek birleşik sorgu. Kural gereği "kötüleşen yol birleşmez" —
karar ana oturumda (§13 BAŞ MİMAR 4). 1 M satırlı arşivde iki dosyalı okuyucunun belleği: ÖLÇÜLMEDİ → §16 DOĞRULANMADI. Cari hareket düzeltmesi ve Şirketler Özeti ayrıca ölçülmedi (§16).

## 8. Mutasyon (ayrı kopya `/dev/shm/d4c2-tam`, iki TZ; betik `mut.py` / `mut.sh`; ham `docs/kanit/2026-12-05/d4c2-mut/`)
| Mutant | Kural | UTC | İstanbul | Kırmızı test |
|---|---|---|---|---|
| Y1-cakismada-durmaz | S-YEN-1 B'si — çakışmada durmaz | ÖLDÜ | ÖLDÜ | S-YEN-1 |
| Y2-kural-farkinda-durmaz | kural farkında Yenile başlar | ÖLDÜ | ÖLDÜ | başlatma redleri |
| Y2b-ilk-devir-kurali-yazmaz | ilk devir kural sürümünü yazmaz | ÖLDÜ | ÖLDÜ | başlatma redleri |
| Y3-eski-calisma-kimligi | Yenile eski çalışma kimliğini kullanır | ÖLDÜ | ÖLDÜ | Bitir |
| Y4-geri-al-yenile-yedegi | Geri Al `devri-yenile-oncesi` yedeğine döner | ÖLDÜ | ÖLDÜ | Yenile → Geri Al |
| Y4b-geri-al-son-calisma | zincirin ilki yerine son çalışmanın yedeği | YAŞADI | YAŞADI | — EŞDEĞER: her zincirde yalnız İLK devrin `devir-oncesi` yedeği vardır (Yenile `devri-yenile-oncesi` alır); `byName` önce denenir → seçilen yedek aynı |
| Y5-iki-kilit | Yenile işi kilide yazılmaz (iki değişken eşdeğeri) | ÖLDÜ (ilk koşuda YAŞADI) | ÖLDÜ (ilk koşuda YAŞADI) | yeni test "tek kilit şirketler arası" (8f38dc0b8) — ilk koşuda bakım kapısı (bir şirket bakımdayken bütün devir uçları 503) kilidi gizliyordu; aralık bakım kipinin açılışı bekletilerek ZORLA kuruldu (ders 20); kırmızı nedeni `'on-izleme-gerekli' !== 'devir-suruyor'` |
| Y6-ikinci-onay-yok | 30 Nisan sınırı yok | ÖLDÜ | ÖLDÜ | ikinci onay |
| D1-yazma-bayragi-acik | arşivde yazma bayrağı açık | ÖLDÜ | ÖLDÜ | D (5) |
| D2-secicide-kalem-yok | seçici devir kalemini listelemez | ÖLDÜ | ÖLDÜ | D (6) |
| B1-bag-bosalir | bağ yine boşalır | ÖLDÜ | ÖLDÜ | B1 (2 test) |
| G-silinen-sayilmaz | silinen satır sayılmaz | ÖLDÜ | ÖLDÜ | geri-al-sayim |
Toplam 12 mutant: 11 öldü (Y5 eklenen testle), 1 eşdeğer (Y4b). B5 ve K mutantları: iş yapılmadı (D4c TUR 3).

## 9. 100 BİN SINIF TABLOSU (yeni yılın devir satırları; hiz-yeni-*.json — iki TZ AYNI)
| Sınıf | Devir sonrası | Yenile 1 (düzeltmesiz) | Yenile 2 (oturumda 31.12 kasa +10,00) |
|---|---|---|---|
| Cari kalem borç | 7.945 satır · 100.023.785,95 | aynı | aynı |
| Cari net borç | 1.485 · 537.475.330,04 | aynı | aynı |
| Cari kalem alacak | 10.600 · 276.426.588,00 | aynı | aynı |
| Cari net alacak | 1.483 · 475.637.153,92 | aynı | aynı |
| Kasa | 1 · 20.707.394,68 | aynı | 20.707.404,68 (+10,00) |
| Stok | 1.060 satır · 524.269,216 miktar · 347.291.666,11 | aynı | aynı |
| KDV açılışı 190 / 193 / 360 (kuruş) | 1.209.518.598 / 14.074.587 / −50.929.164 | aynı | aynı |
| Açılış fişi 255 / 519 / 570 / 590 (kuruş) | 207.795.086 B / 23.526.050.823 B / 19.419.265.004 A / 4.314.580.905 A | aynı | 519 +1.000 B, 590 +1.000 A (±10,00) |
| Kaleme bağlı K sonrası kayıt | 0 | 0 | 0 |
| Çalışma başına satır | 21.513 | 21.513 (yeni çalışma) | 21.513 (yeni çalışma) |
| Mutabakat | 92 / 92 | 92 / 92 | 92 / 92 (yeniden açılışta da) |
Banka açılışı bu ölçümde ayrı sınıf olarak okunmadı (küçük kabul testinde var) — §17.

## 9a. YENİLE TABLOSU (küçük senaryo testleri iki TZ; 100 bin §5 / §9)
| Senaryo | Yer | Son | Yeni yılın açılışları (cari / kasa / banka / stok / KDV) | Mutabakat | Devirli ↔ devirsiz | TZ |
|---|---|---|---|---|---|---|
| Aralık borcu 700 → 900, yeni Aralık faturası 500 + KDV, Aralık stok çıkışı 1, KDV mahsubu geri al + yeniden | 002, iki dosyalı (arşiv + yeni yıl, günlüklü takas) | Bitir | cari 700 → 900 + 600 ayrı kalem / kasa aynı / banka aynı / stok 7 → 6 / KDV 200 → 300 = kâhin | (küçük testte Mutabakat yok — 100 bin'de 92 / 92) | AYNI (kâhin: düzeltmeler devirden önce girilmiş kurulumun kendi devri) | UTC + İstanbul |
| S-YEN-1: kalem 1.200 → 600, bağlı Ocak tahsilatı 1.000 | 002 | DURUR (Bitir) | hiçbiri değişmez; canlı + arşiv bayt bayt aynı | — | — | iki TZ |
| Oturumda K sonrası tarihli değişiklik | 002 | DURUR (Bitir) | değişmez | — | — | iki TZ |
| Vazgeç | 002 | Vazgeç | değişmez (bayt bayt); ikinci Vazgeç reddedilir | — | — | iki TZ |
| Süre aşımı (test süresi kısaltılmış) | 002 | kendiliğinden kapanır | değişmez | — | — | iki TZ |
| Kesme noktaları: kes @ kapat / eski-arşiv / arşiv → önceki çift; kes @ canlı / kayıt → yenilenmiş çift; ölüm (süreç durur, yeniden açılış) aynı beş nokta | 002 | — | YA önceki YA yenilenmiş çift (ara durum 0) | — | — | iki TZ (10 / 10) |
| Yenile → Geri Al | 002 | Geri Al | İLK devrin öncesi (devir.years boş, düzeltmeler gider) | 100 bin: 91 / 91 | — | iki TZ (küçük); 100 bin İstanbul ×2 + UTC §5a |
| 100 bin: düzeltmesiz / kasa +10,00 | 002, iki dosyalı | Bitir ×2 | §9 | 92 / 92 her adımda | — | iki TZ |
| 001 | — | REDDEDİLİR | — | — | — | iki TZ |
S-YEN-1 çakışma iletisi AYNEN (testin verisiyle): "03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem 600,00 TL (önceki 1.200,00 TL)" — tam ileti §15a "yenile:cakisma".

## 9b. D TABLOSU (örnek yanıtlar `docs/kanit/2026-12-05/d4c2-d5/ornek-yanit.json`)
| Uç | Yöntem | Örnek yanıt (kısa) | Yetki | Devirsizde |
|---|---|---|---|---|
| (1) `/api/admin/devir/arsiv-bilgi` | GET | `{ archives: [{ companyId, companyLabel: "002 · Örnek Şirketi", year: "2026", cutoff: "2026-12-31", createdAt, renewedAt: "", readOnly: true }] }` | oturum açmış her kullanıcı; yalnız erişebildiği şirketler (muhasebe kullanıcısı 002'ye yetkisizken `[]`) | arşiv yoksa `[]` |
| (2) `/api/workspace/cheques/:id` ve liste | GET | `collection.archive = { yil: "2026", label: "Arşiv 2026", fisNo: "BNK-2026-000005", tarih: "2026-12-10" }`; `collection.eventNo` yeni yılın devir fişi `BNK-2027-000005` | aynı | alan YOK |
| (3) `/api/admin/devir/rapor` (+ `.pdf`, `.xlsx`; `?year=`) | GET | `{ yil, kesim, runId, secenek, an, yapan, yedek, yenilenen: [], oncekiRaporlar: [], rapor: {title, headers, rows, footers, summary, sections…}, sonGeriAl: null }`; devirsiz 404 "devri uygulanmamış" | system.manage | 404 (Türkçe, dört alan) |
| (4) ileti kataloğu | — | "Gidilecek yer: Yönetim › Yıl Sonu Devri" | — | — |
| (5) arşiv örneği yanıtları | GET | `canEdit: false, canDelete: false, canSend: false …` (okuma bayrakları aynen); arşive POST 403 | — | canlıda bayraklar AYNEN açık |
| (6) seçici `/api/workspace/invoices?…&pay=open&side=sale&account=` | GET | `devirKalemleri: [{ id: "devir-2026-kalem-inv:<fatura>", devirKalemi: true, number: "FIS2026000000001", issueDate: "2026-12-12", dueDate: "2027-01-31", openingDate: "2027-01-01", year: "2026", total: 900, remaining: 500, label: "Arşiv 2026 · FIS2026000000001" }]` (ilk sayfada; alış yönünde alan yok) | aynı | alan YOK |
| (7) `/api/admin/devir/backups` | GET | `title: "Devir Öncesi Yedek · 2026 · 05.12.2026 03:52 · Ofis yöneticisi"`; Geri Al ön bilgisinde `yedek.baslik` aynı | system.manage | — |

## 9c. B1 TABLOSU
| Düzeltme | Bağ | Kalem / fatura kalanı | Devirli ↔ devirsiz | Taban ↔ bu tur |
|---|---|---|---|---|
| 800,00 → 750,00 (gövdede bağ yok) | devirli: kalem bağı KALIR | — | — | taban: bağ '' (sessiz) ↔ bu tur: kalır |
| 750,00 → 700,00 (gövdede bağ = devir kalemi) | kalır | 300,00 | devirsiz fatura kalanı 300,00 = devirli kalem kalanı 300,00 | taban: kalan 1.000,00 ↔ 300,00 |
| Carisi değişir | 409 "… carisini değiştirmeden önce bağı kaldırın" (code `entry-link-first`); bağ, cari, tutar aynen | — | devirsizde de AYNI ret | taban: 200 (bağ zaten boşalmış — zincirleme) |
B5 TABLOSU / K TABLOSU: iş yapılmadı → D4c TUR 3 (§18). G TABLOSU:
| Madde | Önce → sonra | Test |
|---|---|---|
| DÜŞÜK-2 (sayım silineni görür, fatura doğru adla) | silinen yalnız "Cari Hareketleri 2" → Faturalar 1 / Cariler 1 / Çek ve Senetler 1, fatura satırı Cari Hareketleri'ne girmez | devir-d4c2-geri-al-sayim (1) |
| DÜŞÜK-3 (güvence olanı anlatır) | "… bir sonraki devirde kaldırılmış arşivlere taşınır" (taşınmışken) → "… kaldırılmış arşivlere taşındı" | devir-d4c2-geri-al-sayim (2) |
| d4a6 §21, d4a7 §26, d4a9 §16, d4a10 §18, TUR 12 §15 (a), Sıfırla → Geri Al | YAPILMADI | → D4c TUR 3 |

## 9d. DERS 59 TABLOSU
| Test | Beklenen sayı | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| Yenile açılışları = kâhin | cari 900 (yenilemeden önce 700), fatura kalemi 1.200 + 600 ayrı kalem, stok 6 (önce 7), KDV 300 (önce 200) | açılışı yeniden yazmayan; yalnız arşivi değiştiren; açılışları iki kez yazan (sayılar ikilenir) | — |
| S-YEN-1 | kalem 600 < bağlı 1.000 → durur | yalnız "kalem yok olunca" duran (M9); çakışmada yine yazan (bayt bayt karşılaştırma) | eşik "≤" / "<" sınırı (bağlı = kalem) bu veride denenmedi → küçük eksik, D4c TUR 3 |
| Vazgeç / süre aşımı | canlı ve arşiv özeti önceki çiftle aynı | kaynak kopyasını yine uygulayan | — |
| Yenile → Geri Al | devir.years boş, ilk devir öncesi özet | `devri-yenile-oncesi` yedeğine dönen (Y4 mutantı öldü) | son çalışmanın yedeği (Y4b eşdeğer — tek `devir-oncesi` yedeği) |
| Tek kilit şirketler arası | 001 devri 409 `devir-suruyor`, Geri Al 409 `geri-al:geri-al-suruyor` | kilidi Yenile işine yazmayan (Y5 öldü); yalnız bakım kapısına güvenen | — |
| İkinci onay | 30.04.2027 onaysız başlar, 01.05.2027 durur | sınırı bir gün kaydıran (≥ / >), denetimi atlayan (Y6) | — |
| B1 | bağ = kalem, tutar 700, kalan 300 | bağı '' yapan (taban); bağı koruyup tutarı yazmayan (800) | — |
| Geri Al sayımı | Faturalar / Cariler / Çek ve Senetler silinen 1 | yalnız `date` sütunlu tabloyu sayan (taban); fatura satırını Cari Hareketleri sayan | — |
| D (6) seçici | total 900, remaining 500 | bağsız çeki kaleme düşmeyen (1.200), Ocak tahsilatını düşmeyen (900) | — |

## 9e. Devirsiz eşdeğerlik
| Ekran / uç | Devirsiz dosyada | Kanıt |
|---|---|---|
| Çek kartı / listesi | `collection.archive` YOK, yanıt aynı | D (2); 100 bin çek listesi özeti eski = yeni (`35c7caa3…`) |
| Kapatılacak Fatura seçicisi | `devirKalemleri` YOK | D (6); 100 bin fatura listesi özeti eski = yeni |
| Canlı yanıtların yazma bayrakları | AYNEN açık | D (5) ön koşulu |
| Cari hareket bağı (B1) | yol AYNEN (kalem kimliği yalnız devirli dosyada) | B1 devirsiz satırı |
| Kâhin (cari, defter, sürücü) | satır farkı 0 (sürücüde yalnız ölçüm satırı) | §6 |
GÖÇ: yok (şema değişmedi; yeni ayar anahtarı yok — kural sürümü kayıt defterine ve arşivin yan kaydına yazılır).

## 10. TAM `npm test` (dört parça, UTC, `--test-concurrency=1`, `/dev/shm/d4c2-tam` = son kod commit'inin TAM kopyası)
Kod: 8f38dc0b8 (son SUNUCU / İSTEMCİ commit'i; kopya kirli 0). Bütün `test/**/*.test.mjs` = 809 dosya, `LC_ALL=C` sırasıyla dörde bölündü (TEST BÖLME: her parça ayrı `kanit.mjs kos`
kaydı, iç süre ≤ ~21 dk; parça bitince kanıtı commit + yedek dalı). Her parçadan önce 1 dk yük okundu (> 4 ise başlamaz). Ham: `docs/kanit/2026-12-05/d4c2-tam/` (`d4c2-tam-p<k>.{json,log}`,
`gorev-p<k>.txt`, betik `tam.sh.txt`, liste `tam-liste.txt`).

| Parça | Dosyalar | Başla (UTC) / başta yük (1 dk) | Test süresi | Sonuç | Kırmızılar | Tabanda da var mı / neden |
|---|---|---|---|---|---|---|
| 1 | 1–202 | 04:17:26 / 1,22 | 767 sn | 1.888 / 1.891 (3 başarısız) | banka-210-post-statik (1); devir-d3-bag (2) | statik: BENİM — Yenile'nin yeni yıl kopyası yazımları izin listesinde yoktu → `ef49b8534` (izin listesine gerekçeyle iki girdi); iki TZ 6 / 6 yeşil (`d4c2-test/d4c2-statik-*`). d3-bag: TABAN (aşağıda) |
| 2 | 203–404 | 04:30:19 / 3,10 | 1.189 sn | 1.671 / 1.676 (5 başarısız) | devir-d3-mahsup (1); devir-d3-tarih (3); devir-d4a4-bekleyen (1) | d3-*: TABAN. d4a4: BENİM, BİLEREK — tabanın "BİLİNEN: bağ boşalır ('')" satırı B1 düzeltmesini kırmızıyla gösterdi → `aae9a5949` beklenti bağ = devir kalemi; iki TZ 8 / 8 yeşil (`d4c2-test/d4c2-d4a4-*`) |
| 3 | 405–606 | 04:55:13 (kilit beklendi; test 05:11:14) / 3,09 | 1.279 sn | 2.060 / 2.060 | — | — |
| 4 | 607–809 | 05:37:51 (test 05:40:21) / 2,02 | 872 sn | 1.704 / 1.704 | — | — |
| **Toplam** | **809** | | **4.107 sn** | **7.323 / 7.331 (8 başarısız; 0 iptal, 0 atlanan)** | 6 taban + 2 benim (ikisi düzeltildi) | |

TABAN KIRMIZILARI (görev metninin bildirdiği altı test, iki TZ): devir-d3-bag :144 / :160, devir-d3-mahsup :171, devir-d3-tarih :65 / :70 / :84 — iletileri "2027-01-01 gecikmiş · 40000 !== 25000"
(KİLİT 4b-2'nin Mahsup Et kuralının devir planı okuyucusunda karşılığı yok; BM 1). Taban kopyasında (361f50fd5, `/dev/shm/d4c2-eski/kod`) aynı üç dosya iki TZ'de yeniden koşuldu: §10a.
SON AĞAÇ: 8f38dc0b8 → dal ucu arasında sunucu / istemci / araç değişmedi; değişen yalnız iki test dosyası (`test/bank-post-izinli.json`, `test/devir-d4a4-bekleyen.test.mjs`) — ikisinin dosyası
iki TZ'de yeniden koşuldu (yukarıda). Parça 3'ün ve 4'ün sonunda yük 7,28 / 4,18 (başka ajanların yükü; parçalar bu yüzden süre kanıtı değildir, yalnız geçti / kaldı).

### 10a. Taban kırmızılarının tabanda yeniden koşusu (ders 6, 38)
Taban kopyası 361f50fd5 (`/dev/shm/d4c2-eski/kod`, kirli 0), üç dosya (devir-d3-bag, devir-d3-tarih, devir-d3-mahsup), iki TZ paralel, 06:0x UTC (başta yük 3,84):
UTC 13 / 19 (6 başarısız), Europe/Istanbul 13 / 19 (6 başarısız) — konumlar (bag :144 / :160, mahsup :171, tarih :65 / :70 / :84) ve iletiler ("2027-01-01 gecikmiş · 40000 !== 25000" ve
deep-equal farkları) bu turun tam testindekilerle AYNI. Yani bu altı kırmızı bu turun değil; bu tur onlara yenisini eklemedi, hiçbirini de kapatmadı. Ham:
`docs/kanit/2026-12-05/d4c2-test/d4c2-taban-d3-{UTC,Europe-Istanbul}.{json,log}`, `taban-d3-*.txt`, `gorev-taban-d3.txt`.

## 11. KOMŞU (son kod; UTC = tam test parçaları; Europe/Istanbul = 349 dosya, 2 parça)
Komşu listesi (`docs/kanit/2026-12-05/d4c2-komsu/komsu-liste.txt`, 349 dosya; üretici `komsu.sh`): değişen işlevlerin çağıranları (arşiv / oturum kipi, devir uçları, Yenile, takas, arşiv kaydı,
devir yedekleri, Geri Al, iletiler, açılış fişi, cari hareket bağı, Kapatılacak Fatura seçicisi, evrak tahsile ver, bakım kipi) + bütün `test/devir-*` ve şema kapısı + komşu akışlar
(Şirket Verisini Sıfırla, yedek / geri yükleme, iki şirket, mobil özet, WhatsApp Gönderimler; ders 10) + kaynak tarayan testler (ders 58: lisans-servisi-izolasyonu, platform-tasinabilirlik,
yazim-duzeni, ci-kapi-listesi, kanit-araci). UTC tarafı tam testin parçalarında (§10; 349'un hepsi 809'un içinde). Europe/Istanbul iki parça, kod 8f38dc0b8:

| Parça | Dosya | Başla (UTC) | Süre | Sonuç | Kırmızılar |
|---|---|---|---|---|---|
| ist-p1 | 175 | 04:17:27 | 868 sn | 1.748 / 1.752 (4 başarısız) | devir-d3-mahsup :171; devir-d3-tarih :65 / :70 / :84 — TABAN |
| ist-p2 | 174 | 04:32:05 | 1.110 sn | 1.786 / 1.790 (4 başarısız) | banka-210-post-statik :87 (→ `ef49b8534`); devir-d3-bag :144 / :160 — TABAN; devir-d4a4-bekleyen :181 (→ `aae9a5949`, BİLEREK) |
| **Toplam** | **349** | | | **3.534 / 3.542 (8)** | iki TZ'de aynı 8 test, aynı ileti (TZ'ye bağlı kırmızı yok) |

Not: komşu parçaları tam testin 1. / 2. parçasıyla AYNI ANDA koştu (iki ayrı süreç; 4 çekirdek) — sonuçlar geçti / kaldı kanıtıdır, süre kanıtı değildir.
Ham: `docs/kanit/2026-12-05/d4c2-komsu/d4c2-komsu-ist-p{1,2}.{json,log}`, `gorev-ist-p{1,2}.txt`, `komsu-ist-p{1,2}.liste`.

## 12. Beklentisi değişen testler
| Dosya | Değişen beklenti | Neden |
|---|---|---|
| test/devir-d4b2-takas.test.mjs | gidilecek yer "Ayarlar › Yıl Sonu Devri" → "Yönetim › Yıl Sonu Devri" | D (4) — bütün katalog |
| test/devir-d2-bakim-250.test.mjs | aynı | D (4) |
| test/devir-d4b2-ileti.test.mjs | aynı | D (4) |
| test/devir-d4a1-taban.test.mjs | aynı | D (4) |
| test/devir-d3-ikinci.test.mjs | aynı | D (4) |
| test/devir-d4a4-bekleyen.test.mjs | "BİLİNEN: bağ SESSİZCE boşalır ('')" → "bağ KALIR (= devir kalemi)"; test adı da | B1 — tabanın kendi yorumu "düzeltilince bu satır bilerek değişir" diyordu; ayrıntılı kabul test/devir-d4c2-b1-bag.test.mjs |
| test/bank-post-izinli.json | iki yeni izinli yer: `renew.mjs renewNewYear` (kopyada önceki devrin satırlarını kaldırma), `devir-worker.mjs runRenewDry` (yalnız test kancası 'yenile-kasa', cash_entries UPDATE) | K6 statik: Yenile yalnız iş parçacığındaki yeni yıl KOPYASINA yazar (ayrı bağlantı); canlı dosyaya yazmaz. Kasa / banka açılışı yine bank.post içinde |

## 13. BAŞ MİMAR KARARI GEREKİYOR
1. **001'in Devri Yenile'si bu turda REDDEDİLİR** (iletisi §15 "yenile:yenile-001"): 001'in dosyası ortak katmanın dosyasıdır; iki dosyanın birlikte değişmesi programın yeniden başlatılmasında
   uygulanmalı (takasın 001 hazırlığı gibi) — ayrı hazırlık / günlük ister. Öneri: D4c TUR 3'te 001 için "yeniden başlatmada uygula" yolu (takasın 001 deseni), o zamana kadar ret.
2. **Oturumun yazma izin listesine `tax` (KDV mahsup) eklendi** — görev metni "fatura / tahsilat / stok / KDV" düzeltmesi istiyor; KDV düzeltmesi mahsup ekranından. Onay gerekir.
3. **Bakım kapısı istisnası**: Yenile oturumu bakım kipinde sürer; yalnız o oturumun Bitir / Vazgeç uçları (aynı iş kimliği, neden `devri-yenile`) kipin içinden çağrılabilir — başka her
   bakımda 503 aynen. Mimari seçim (kapıda dar istisna) onay ister.
4. **Geri Al sayımı +~30 ms (+20 %)** — §7: doğruluk düzeltmesinin bedeli; kabul ya da sonraki turda birleşik sorgu.
5. Yenile'de kasa / banka açılış olaylarının İşlem No'su yeni sırayla (devrin kendi yolu) — BİLİNEN SINIR olarak kabul mü (tasarım Y-2)?

## 14. KULLANICIYA SORULMALI
Bu turda yeni para / kapama kuralı sorusu ÇIKMADI (S-YEN-1 = A uygulandı; B1 devirsizdeki davranışla birebir).

## 15. DEVİR NEDEN DURDU — eklenen / değişen iletiler (AYNEN; üretici `iletiler-uret.mjs`, örnek ayrıntılarla)
### 15a. Devri Yenile iletileri (YENİ, 23; `devirYenileIletisi` — dört alan + güvence; ayrıntılar üreticinin örnek değerleri; `iletiDenetimi` temiz, iç kod / ISO tarih / dosya adı / İngilizce yok — testle)
S-YEN-1'in kabul testindeki cümlesi: "03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem 600,00 TL (önceki 1.200,00 TL)" (aşağıdaki örnekte üreticinin değerleri).
- **yenile:yenile-001** (İlk Şirketin Devri Bu Sürümde Yenilenemez) — İlk şirketin (001) devri yenilenmek istendi. İlk şirketin dosyası programın ortak dosyasıdır; devri yenilemek iki dosyanın programı yeniden başlatırken birlikte değişmesini ister, bu sürümde yalnız ikinci şirket ve sonrası yenilenir. Yapılacaklar: (1) Düzeltme çok gerekliyse Devri Geri Al ile devri geri alıp Aralık'ı düzeltin ve devri yeniden yapın. (2) Ya da düzeltmeyi yeni yılda düzeltme kaydıyla girin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:arsiv-yok** (Yenilenecek Devir Yok) — Bu şirkette 2026 yılına ait yenilenebilecek bir yıl sonu devri bulunamadı. Devri Yenile yalnız yapılmış bir devrin arşivi kayıtlıyken çalışır. Yapılacak: Yıl Sonu Devri'nde şirketin devir geçmişini ve arşivlerini kontrol edin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:son-devir-degil** (Yalnız Son Devir Yenilenir) — 2026 yılının devri yenilenmek istendi; şirketin son devri daha sonraki bir yıla ait. Sonraki yılın açılışları önceki devrin sonucuna dayanır; önceki bir devir yenilenirse sonraki yılın arşivi dayanaksız kalır. Yapılacak: Düzeltmeyi son devredilen yılda yapın ya da düzeltme kaydıyla girin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:devir-tutarsiz** (Devir Kaydı Tutarsız) — 2026 arşivinin kaydı ile şirketin çalışma dosyasındaki devir bilgisi birbirini tutmuyor. Hangi devrin yenileneceği kesin bilinmeden yenileme yapılırsa yılın kayıtları iki dosyada birden ya da hiçbirinde görünebilir. Yapılacaklar: (1) Yönetim › Yedekler › Devir Yedekleri'nde arşivi “Doğrula” ile denetleyin. (2) Sorun sürerse bu iletiyi destek ekibine iletin. Gidilecek yer: Yönetim › Yedekler › Devir Yedekleri. Verileriniz değişmedi.
- **yenile:devir-suruyor** (Başka Bir Devir İşlemi Sürüyor) — “002 · Örnek” şirketinde bir devir, devri geri alma ya da devri yenileme işlemi sürüyor. Aynı anda yalnız bir devir işlemi yapılır. Yapılacaklar: (1) Süren işlemin bitmesini bekleyin. (2) Sonra Devri Yenile'yi yeniden başlatın. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:uyari-onayi** (Uyarı Onaylanmadı) — Devri Yenile uyarısı onaylanmadan başlatılmak istendi. Bu yılın beyannamesi verildiyse ya da e-Defter beratı yüklendiyse burada yapacağınız düzeltme yasal defterinizi ve beyannamenizi değiştirmez; düzeltme beyannamesi gerekebilir. Yapılacaklar: (1) Uyarıyı okuyup onay kutusunu işaretleyin. (2) Mali müşavirinizle görüşün. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:ikinci-onay** (İkinci Onay Gerekli) — 2026 yılının yıllık beyan dönemi geçti (30.04.2027 sonrası). Beyan dönemi geçmiş bir yılın düzeltmesi verilmiş beyannameyi ve e-Defteri değiştirmez; ikinci kez onaylanmadan başlamaz. Yapılacaklar: (1) Mali müşavirinizle görüşün. (2) Düzeltmeye devam edecekseniz ikinci onay kutusunu da işaretleyin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:gerekce-eksik** (Gerekçe Eksik) — Devri Yenile gerekçe yazılmadan başlatılmak istendi. Devrin neden yenilendiği denetim izine ve Devir Raporu'na yazılır; en az üç harflik bir gerekçe gerekir. Yapılacak: Gerekçe kutusuna düzeltmenin nedenini yazın (ör. Aralık faturasının tutarı yanlış girilmiş). Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:kural-farki** (Arşivin Defter Kuralı Farklı) — 2026 arşivi programın şimdiki defter kuralından farklı bir kuralla dondurulmuş. Devri yenilemek arşivi şimdiki kuralla yeniden üretir; eski kuralla dondurulmuş defter sessizce değişirdi. Yapılacaklar: (1) Düzeltmeyi yeni yılda düzeltme kaydıyla girin. (2) Sorun sürerse bu iletiyi destek ekibine iletin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:sema-farki** (Devir Kaynağı Eski Sürümde) — Devrin kaynak dosyası programın daha eski bir sürümünde alınmış. Düzeltme oturumu kaynak dosyayı programın sürümüne taşımadan açılamaz; bu sürümde bu taşıma yapılmıyor. Yapılacaklar: (1) Düzeltmeyi yeni yılda düzeltme kaydıyla girin. (2) Sorun sürerse bu iletiyi destek ekibine iletin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:kaynak-yok** (Devrin Kaynağı Bulunamadı) — 2026 devrinden önce alınan kalıcı yedek ya da önceki yenilemenin kaynak dosyası bulunamadı veya denetimden geçmedi. Devri Yenile düzeltmeyi devrin okuduğu dosyanın kopyasında yapar; o dosya olmadan arşiv yeniden üretilemez. Yapılacaklar: (1) Yönetim › Yedekler › Devir Yedekleri'nde yedeği “Doğrula” ile denetleyin. (2) Yedek yoksa düzeltmeyi yeni yılda düzeltme kaydıyla girin. Gidilecek yer: Yönetim › Yedekler › Devir Yedekleri. Verileriniz değişmedi.
- **yenile:oturum-yok** (Düzeltme Oturumu Bulunamadı) — İstenen devir düzeltme oturumu bulunamadı ya da kapanmış (süresi dolmuş, vazgeçilmiş ya da program yeniden başlatılmış olabilir). Düzeltme oturumu yalnız açıkken kullanılabilir. Yapılacak: Yıl Sonu Devri'nde Devri Yenile ile yeni bir oturum açın. Gidilecek yer: Yönetim › Yıl Sonu Devri. Şirketin verisi ve arşivi değişmedi.
- **yenile:oturum-durumu** (Oturum Şu Anda Bitirilemez) — Düzeltme oturumu zaten bitiriliyor ya da kapanmış. Aynı oturum iki kez bitirilemez. Yapılacak: Oturumun durumunu yenileyip izleyin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi.
- **yenile:k-sonrasi** (Düzeltme Yeni Yıla Dokunuyor) — Düzeltme oturumunda 31.12.2026 tarihinden sonra tarihli 1 kayıt eklendi, değiştirildi ya da silindi. Devri Yenile yalnız devredilen yılı (kesim gününe kadar) düzeltir; yeni yılın kayıtları şirketin kendi ekranlarında düzeltilir. Yapılacaklar: (1) Oturumu Vazgeç ile kapatın. (2) Yeni yılın kayıtlarını şirketin olağan ekranlarında düzeltin. (3) Devredilen yılın düzeltmesi için Devri Yenile'yi yeniden başlatın. Gidilecek yer: Yönetim › Yıl Sonu Devri. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:cakisma** (Yeni Yıldaki Bağlı Kayıt Çakışıyor) — Düzeltme, yeni yılda ona bağlı kayıt bulunan 1 devir kalemini bağlı tutarın altına indiriyor ya da kaldırıyor: 10.01.2027 tarihli tahsilat 800,00 TL, düzeltilen kalem 600,00 TL (önceki 1.000,00 TL). Yeni yıldaki tahsilat / ödeme / mahsup bu kalemi kapatıyor; kalem küçülürse bu kayıtlar açıkta kalır ya da fazla kapatır. Yapılacaklar: (1) Yeni yılda bu kalemlere bağlı kayıtların tutarını ya da bağını önce düzeltin. (2) Ya da Aralık düzeltmesini bağlı tutarı karşılayacak biçimde yapın. (3) Sonra Devri Yenile'yi yeniden başlatın. Gidilecek yer: Cari. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:tasinan-kalem** (Düzeltme Yeni Yıla Taşınan Kalemi Değiştiriyor) — Düzeltme yeni yıla taşınan açık çek / senet kümesini değiştiriyor. Açık çek / senet, şüpheli alacak ve bekleyen POS satışı yeni yıl dosyasında da durur; bunların Aralık düzeltmesi bu sürümde Devri Yenile ile yapılamaz. Yapılacaklar: (1) Oturumu Vazgeç ile kapatın. (2) Bu düzeltmeyi yeni yılda ilgili ekrandan yapın ya da Devri Geri Al ile devri geri alıp Aralık'ı düzeltin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:iki-yerde** (Aynı Kayıt İki Yerde Değişti) — 2 kart (cari, ürün, banka hesabı ya da taksit kartı) hem düzeltme oturumunda hem devirden sonra yeni yılda değiştirilmiş. Hangi değişikliğin geçerli olacağı bilinmeden birleştirme yapılırsa biri sessizce kaybolurdu. Yapılacaklar: (1) Oturumda bu kartlara dokunmadan yalnız Aralık kayıtlarını düzeltin. (2) Kartın bilgisini yeni yılda düzeltin. Gidilecek yer: Cari. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:fis-ters** (Açılış Fişi Ters Kaydedilmiş) — Devrin yeni yıla yazdığı açılış fişi devirden sonra ters kaydedilmiş. Ters kaydı duran fiş kaldırılamaz; yenileme yeni açılış fişini yazamaz. Yapılacaklar: (1) Fişin ters kaydını Ana Defter'den kaldırın. (2) Sonra Devri Yenile'yi yeniden başlatın. Gidilecek yer: Raporlar › Ana Defter › Defter Mutabakatı. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:mutabakat** (Yenilemeden Sonra Mutabakat Tutmadı) — Yenilenmiş yeni yıl dosyasında Mutabakat Testi'nde yeni kırmızı çıktı (1 denetim). Yenileme ancak bütün denetimler yenilemeden önceki gibi tutarsa uygulanır. Yapılacaklar: (1) Yönetim › Sistem › Mutabakat Testi'ni çalıştırın. (2) Sorun sürerse bu iletiyi destek ekibine iletin. Gidilecek yer: Yönetim › Sistem › Mutabakat Testi. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:sure-doldu** (Düzeltme Oturumunun Süresi Doldu) — Düzeltme oturumu iki saat içinde bitirilmediği için kapatıldı. Oturum açıkken şirket bakımdadır; uzun süre açık kalmasın diye oturum iki saatle sınırlıdır. Yapılacak: Gerekirse Devri Yenile'yi yeniden başlatın ve düzeltmeyi iki saat içinde bitirin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:vazgecildi** (Düzeltmeden Vazgeçildi) — Düzeltme oturumu Vazgeç ile kapatıldı. Oturumda yapılanlar yalnız oturumun kopyasındaydı. Yapılacak: Gerekirse Devri Yenile'yi yeniden başlatın. Gidilecek yer: Yönetim › Yıl Sonu Devri. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı.
- **yenile:kilitli-dosya** (Devir Dosyası Kullanımda) — Yenilemenin son adımında şirketin dosyası ya da arşiv klasörü başka bir program tarafından kullanıldığı için taşınamadı. Dosya kullanımdayken arşiv ve yeni yıl birlikte değiştirilemez. Yapılacaklar: (1) Şirketin klasörünü açık tutan programları (yedekleme, eşitleme, virüs tarayıcı) kapatın. (2) Devri Yenile'yi yeniden başlatın. Gidilecek yer: Yönetim › Yıl Sonu Devri. Şirketin verisi ve arşivi yenilemeden önceki hâlinde.
- **yenile:beklenmeyen** (Beklenmeyen Hata) — Devri Yenile beklenmeyen bir hata yüzünden tamamlanamadı. Program bu durumu öngörmüyordu. Yapılacaklar: (1) Devri Yenile'yi yeniden deneyin. (2) Sorun sürerse bu iletiyi destek ekibine iletin. Gidilecek yer: Yönetim › Yıl Sonu Devri. Veriniz değişmedi.

### 15b. Değişen iletiler
- DÜŞÜK-3 ("Devir Dosyası Kullanımda" güvencesi), yarım arşiv taşındıysa: "Şirketin verisi devirden önceki hâlinde; yarım kalan arşiv dosyası silinmedi, kaldırılmış arşivlere taşındı"
  (taşınmadıysa AYNEN: "… bir sonraki devirde kaldırılmış arşivlere taşınır").
- Bütün devir kataloğunda gidilecek yer "Ayarlar › Yıl Sonu Devri" → "Yönetim › Yıl Sonu Devri" (D (4)).
- Tek kilit: takasın "devir-suruyor" ve Geri Al'ın "geri-al-suruyor" iletileri artık Yenile'yi de kapsar (metinleri AYNEN; Yenile'nin kendi "yenile:devir-suruyor"'u yukarıda).

### 15c. Yeni ret iletileri (devir durdurma nedeni değil; uç / oturum)
- Devir Raporu yok (404, dört alan): başlık "Devir Raporu Bulunamadı"; ne oldu "<yıl> devri uygulanmamış" / "Bu şirketin devri uygulanmamış"; neden "Devir Raporu yalnız uygulanmış devir için saklanır";
  yapılacak "Yıl Sonu Devri'nden devri uygulayın ya da arşiv yılını seçin"; gidilecek yer Yönetim › Yıl Sonu Devri; "Verileriniz değişmedi".
- Rapor dosyası eski devirde yok (404): "Devir Raporu bu devirde saklanmamış." (tek cümle — D5 TUR 2 ekranı bu durumda ekran raporunu göstermez; DÜŞÜK, dört alana çevrilebilir).
- Düzeltme oturumunda izinsiz yazma (403): "<yıl> devir düzeltme oturumunda yalnız fatura, cari, kasa, stok, çek / senet, taksit, banka ve KDV mahsup kayıtları düzeltilir; bu işlem oturumda yapılamaz."
- Kapanmış / bilinmeyen oturum (404): "Devir düzeltme oturumu bulunamadı ya da kapanmış; Yıl Sonu Devri'nde Devri Yenile ile yeni oturum açın."
- B1 (devir kalemi bağı): yanlış cari 404 "Kapatılacak fatura bu caride bulunamadı."; yanlış yön 409 — faturanın mevcut iletileriyle AYNI metin.
KALDIRILAN ileti YOK.

## 16. DOĞRULANMADI / DENENMEYEN
- DOĞRULANMADI: v2.5.1'in gerçek koduyla üretilmiş veride devir → Yenile → Geri Al (koşulmadı); 1 M satırlı arşivde Yenile / iki dosyalı okuyucunun belleği; Geri Al uygulamasının +4 / +19 %'ü
  (tek örnek); arşiv fatura listesinin +6 / +12 %'ü (gürültü hükmü — A/B yok); Yenile Vazgeç'in 100 bin süresi; Şirketler Özeti ve cari hareket düzeltmesinin 100 bin süresi.
- DENENMEYEN: ekran (D5 TUR 2'nin işi — bu tur yalnız sunucu; ekran görüntüsü YOK); e2e senaryoları (CI'de); Windows (dosya taşıyan Yenile takası ve kesinti testleri — CI Windows'ta okunmalı,
  ders 48); 001 Yenile (reddedilir); Yenile'nin iki şirket aynı anda Bitir yarışı (tek kilit testle, yarış zorlanmadı); B5, K, G kalanı (D4c TUR 3); "Yenile → Geri Al" satırı tabanda da geçiyor
  (Yenile yok) — dişi yalnız yeni kodda (Y4 mutantı öldürüyor).
- BİLİNEN SINIRLAR: Yenile oturumu devir anındaki dosyayı gösterir (K sonrası satırlar devir anındaki hâliyle; onlar yeni yılın dosyasında düzeltilir); oturumda K sonrası değişiklik Bitir'de
  DURDURUR; Yenile'nin kasa / banka açılış İşlem No'ları yeni sırayla; test ortamında devir yedeğinin başlığındaki saat gerçek saatten (sahte saat değil) — gerçek kurulumda aynı saat.

## 17. SONRAKİ SÜRÜME (programı / kullanıcıyı etkilemeyen)
- Devir Raporu ucunun 3,3 MB tek yanıtı (≈55 ms; bir ölçümde döngü 244 ms) — D5'te sayfalama önerisi.
- Ölçüm betiklerine banka açılışı sınıfı eklenmeli; sayım A/B betiği kalıcı araç olabilir.
- `Yenile → Geri Al` satırının tabanda da geçmesi (test düzeni).

## 18. SONRAKİ DEVİR TURUNA (D4c TUR 3)
B5 (Açık Faturalar / Genel Bakış / Şirketler Özeti devirli = devirsiz; 'Faturasız' sütunu `receivable-aging.mjs`'te ise D4a TUR 14'e öneri yaması); K (ön denetimin kilit hesabı — Kilit 4b-2'nin
tek yer işlevi, 2.4.9 / 2.5.1 gerçek verisi, tek tablo testine satır); G kalanı: d4a6 §21 (yedi madde, fiyat geçmişi sayımı kararı), d4a7 §26, d4a9 §16, d4a10 §18 (7a izi Geri Al → yeniden devir /
geri yükleme sonrası AYNI; sıfırlamadan sonra Geri Al), TUR 12 §15 (a); tasarım §A'nın a3 (Sıfırla → Geri Al), a4 (7a izi), c, d satırları; 001 Yenile (§13-1); v2.5.1 verisinde devir → Yenile →
Geri Al; 1 M bellek ölçümü.

## 19. D5 TUR 2'YE (uç · alan · örnek yanıt · ekranın göstermesi gereken cümleler)
Uçlar ve alanlar §9b'de (örnek yanıtların tamamı `docs/kanit/2026-12-05/d4c2-d5/ornek-yanit.json`, üretici `ornek-yanit.mjs.txt`). Ekranın göstermesi gereken cümleler (öneri):
- Arşiv Görüntüleme şeridi (yönetici olmayan kullanıcı dahil, `arsiv-bilgi`): "Arşiv 2026 (31.12.2026'ya kadar) — yalnız görüntülenir." Yenilenmişse: "… · <gün> tarihinde yenilendi."
- Çek / Senet kartında tahsile verme satırı (`collection.archive`): "Bankada Tahsilde · <banka> · 10.12.2026 — tahsile verme kaydı Arşiv 2026'da (fiş BNK-2026-000005)."
- Yıl Sonu Devri › Sonuç (`rapor`): sayfa yenilense de Devir Raporu; PDF / Excel düğmeleri `rapor.pdf` / `rapor.xlsx`; `sonGeriAl` ({ ok, id, yil, an }) doluysa "Son Devri Geri Al: <gün saat> (<yıl> devri geri alındı)".
- Arşivde yazma düğmeleri GİZLİ (sunucu bayrakları false); istemci süzgeci ikinci kat.
- Kapatılacak Fatura / Mahsup Et seçicisi (`devirKalemleri`): satır "Arşiv 2026 · FIS2026000000001 · 12.12.2026 · Kalan 500,00" — seçilince bağ devir kalemine.
- Devir yedekleri: satır başlığı `title` ("Devir Öncesi Yedek · 2026 · 05.12.2026 03:52 · Ofis yöneticisi"), ham klasör adı gösterilmez.
- Devri Yenile (bu turun yeni uçları): `POST /api/admin/devir/yenile` { company, gerekce (≥ 3 harf), uyari: true, ikinciOnay? } → iş (`state` "oturum", `oturum.adres`, `sonGun`, `uyari`, `yedek`, `kaynak`);
  `GET /api/admin/devir/yenile/:id` (durum; `nedenler`, `cakisma`, `rapor`, `canli.ayni`); `POST …/bitir`, `POST …/vazgec`. Ekran: uyarı kutusu `uyari` metniyle (onay kutusu), beyan dönemi geçtiyse
  ikinci onay kutusu ("yenile:ikinci-onay" iletisinin cümlesiyle); oturum açıkken üstte "Devir düzeltme oturumu · <sonGun>'e kadar · Bitir · Vazgeç" şeridi; Bitir'den sonra Devir Raporu
  (önceki rapor adıyla saklı — `oncekiRaporlar`); durdurulursa `nedenler` dört alanla (çakışmada `cakisma` listesi cümleleriyle).
- 001 için Devri Yenile düğmesi pasif + nedeni görünür yazı ("yenile:yenile-001" iletisinin cümlesi).

## 20. D4a TUR 13 / 14 ile kesişen noktalar
- `server/lib/receivable-aging.mjs` (D4a TUR 13'ün dosyası) — DOKUNULMADI (B5 yapılmadı).
- D4a TUR 13'ün devir kalemi yaşlandırması (S-D4A11-3) ↔ bu turun seçicideki `devirKalemleri.dueDate` / `openingDate`: aynı kalem kimliği (`devir-<yıl>-kalem-inv:<fatura>`) — kuru birleşim çakışmasız (§21).
- Tek borç sırası (`lib/obligation-queue.mjs`) — bu tur okuyor, değiştirmiyor; B1 bağı onun kalem hedefine yönelir.

## 21. KURU BİRLEŞİM
Çalışma dalının ucu (075cc9dbb) ve hız turunun dalı (851f7f24a) ile `git merge --no-commit --no-ff` kuru birleşim: ÇAKIŞMASIZ (o an; ana oturum birleşimden önce yeniler). `kilit4b3` dalı yok.

## 22. CI LİSTESİ (ana oturum ekler — `ci.yml` ve `ci-kapi-listesi`)
Yeni test dosyaları `test/devir-d4c2-yenile.test.mjs`, `test/devir-d4c2-yenile-kesinti.test.mjs`, `test/devir-d4c2-d5-girdileri.test.mjs`, `test/devir-d4c2-b1-bag.test.mjs`,
`test/devir-d4c2-geri-al-sayim.test.mjs` — `npm test` kümesinde (test/**/*.test.mjs) zaten koşar; yeni e2e YOK.

## 23. KILAVUZ önerisi — Devri Yenile (nasıl yapılır)
**Devri Yenile — devredilmiş yılı düzeltmek.** Devirden sonra geçmiş yılda (ör. Aralık) bir kaydı düzeltmeniz gerekirse: Yönetim › Yıl Sonu Devri › Devri Yenile. Düzeltme gerekçesini yazın,
uyarıyı okuyup onaylayın (beyanname verildiyse mali müşavirinizle görüşün). Açılan düzeltme ekranında yalnız devredilen yılın faturasını, carisini, kasasını, stokunu, çek / senedini,
taksitini, bankasını ve KDV mahsubunu düzeltin; Bitir'e basın. Program yeni yılın açılış bakiyelerini düzeltilmiş yıla göre yeniden hesaplar; yeni yılda girdiğiniz kayıtlar olduğu gibi kalır.
Vazgeç derseniz hiçbir şey değişmez. Düzeltme yeni yılda kapattığınız bir faturanın tutarını, kapatılan tutarın altına indirirse program durur ve hangi kaydın etkilendiğini yazar.

## 24. Commit listesi, dal ucu, yeniden koşu komutları
Taban `t252-d4c2-taban` = 361f50fd5. Commit'ler (eskiden yeniye; KOD = sunucu / istemci / test, KANIT = docs/kanit, RAPOR = bu belge):
| Commit | Tür | İçerik |
|---|---|---|
| eaa816c9e | belge | tasarım notu (yeniden üretim planı, Yenile sapmaları, NASIL BOZULUR, ders 59) |
| b2af959b3 | KOD | B1 (devir kalemine bağ düzeltmede korunur) + G DÜŞÜK-2 (Geri Al sayımı silineni görür) + DÜŞÜK-3 (güvence olanı anlatır) |
| 0b0f8b28d | KANIT | B1 / DÜŞÜK-2 / DÜŞÜK-3 tabanda kırmızı (iki TZ), tasarım §A sonuçları |
| 25525c419 | KOD | Y: Devri Yenile (oturum, Bitir, Vazgeç, süre aşımı, tek kilit, kesme noktaları) |
| 484fb66ac | KOD | D: D5 TUR 2'nin sunucu girdileri |
| c05cdfd27 | RAPOR | taslak |
| f62bd52fe | KOD | Yenile — ilk devir defter kuralını yazar; kural farkı ve ikinci onay testleri; ileti dilbilgisi |
| 65af0f096 | KANIT | 100 bin Yenile kabulü + hız (yeni, UTC); Yenile testi iki TZ |
| a7bfb23f9 | KOD | D (5): arşiv yanıtında yazma bayrakları tek geçişli değiştirme |
| 59f9daf2a | KOD | D (2): Çek / Senet listesinde arşiv künyesi tek sorguyla (ders 47) |
| 8f38dc0b8 | KOD (test) | tek devir kilidi şirketler arası (bakım kipi açılmadan önceki aralık, zorla); çek listesinde arşiv künyesi — SON SUNUCU KODU |
| 32cd1ae92 | KANIT | 100 bin hız (eski ↔ yeni, iki TZ), mutasyon (13 mutant, iki TZ), Y5 testi |
| f99a6add4 | RAPOR | taslak |
| 3316ef035 | KANIT | kâhin (taban ↔ bu tur, iki TZ), komşu listesi, D5 örnek yanıtları, iletiler |
| 752cbe0d0 | KANIT + RAPOR | 100 bin UTC takas → Yenile ×2 → Geri Al; rapor tabloları |
| ef49b8534 | KOD (test verisi) | K6 statik izin listesi (renewNewYear, runRenewDry) |
| aae9a5949 | KOD (test) | devir-d4a4-bekleyen B1 beklentisi bilerek değişti |
| c41ad4973 | KANIT | tam test parça 1–2, komşu Europe/Istanbul 2 / 2, düzeltilen iki kırmızının iki TZ yeniden koşusu |
| 2acc6645f | KANIT | tam test parça 3 |
| (bu raporu taşıyan son commit) | KANIT + RAPOR | tam test parça 4, taban kırmızılarının tabanda yeniden koşusu, rapor son hâli |

DAL UCU: `claude/ajan-252-d4c2` = bu raporu taşıyan commit (gönderildikten sonra `git ls-remote origin claude/ajan-252-d4c2` ile okundu; değeri teslim iletisinde). Çalışma dalına, master'a,
etiketlere gönderim YOK.

YENİDEN KOŞU KOMUTLARI (betikler `docs/kanit/2026-12-05/d4c2-*/` altında `.sh` / `.sh.txt` olarak; not defteri yolu `S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad`):
- Dar testler, iki TZ paralel: `bash $S/d4c2/kos.sh <ad> <kod kökü> test/devir-d4c2-yenile.test.mjs test/devir-d4c2-d5-girdileri.test.mjs test/devir-d4c2-b1-bag.test.mjs …`
  (eski kod kırmızısı: aynı komut `<kod kökü>` = `git worktree add --detach <klasör> t252-d4c2-taban` kopyası, ders 23 / 51).
- Kâhin (taban ↔ bu tur, iki süreç aynı anda): `bash $S/d4c2/kahin.sh defter@UTC cari@UTC surucu@UTC defter@Europe/Istanbul cari@Europe/Istanbul surucu@Europe/Istanbul` (parçalı koşuldu, §6) → `python3 -I $S/d4c2/kahin-karsi.py`.
- Hız (100 bin): `flock -x -w 3600 $S/olcum.lock bash $S/d4c2/hiz.sh <TZ> "eski yeni"` (ve `"yeni eski"`), okuma uçları `hiz-okuma.sh`, Geri Al `hiz-geri.sh`, sayım A / B `sayim-ab.sh`; kabul `flock -x -w 3600 $S/olcum.lock bash $S/d4c2/hiz-kabul.sh UTC yeni` (§7, §5a).
- Mutasyon: `bash $S/yuk-kilit.sh bash $S/d4c2/mut.sh` (ayrı kopya `/dev/shm/d4c2-tam`, iki TZ; mutantlar `mut.py`'de; §8).
- Tam test: `bash $S/d4c2/tam.sh <1..4>` (her parça ayrı; yük > 4 ise başlamaz; §10).
- Komşu: `bash $S/d4c2/komsu.sh /dev/shm/d4c2-tam Europe/Istanbul ist liste` sonra `bash $S/d4c2/komsu.sh /dev/shm/d4c2-tam Europe/Istanbul ist kos <1|2> 2` (§11).
- Taban kırmızıları tabanda: `bash $S/d4c2/kos.sh taban-d3 /dev/shm/d4c2-eski/kod test/devir-d3-bag.test.mjs test/devir-d3-tarih.test.mjs test/devir-d3-mahsup.test.mjs` (§10a).
- Bütün koşularda `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/<benzersiz>`, `--test-concurrency=1`; `GIT_DIR` / `GIT_WORK_TREE` verilmez.
