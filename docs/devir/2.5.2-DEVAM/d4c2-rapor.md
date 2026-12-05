# 2.5.2 D4c TUR 2 — Rapor

SÜREN KOŞU: (yazılırken) kâhin sürücü Europe/Istanbul (04:00 UTC), ardından 100 bin UTC Yenile → Geri Al kabulü, tam `npm test` 4 parça (UTC), komşu Europe/Istanbul 2 parça —
sonuçlar §6, §10, §11'e yazılır; bu satır son commit'te kalkar.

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
| 6 kâhin · 7 hız · 8 mutasyon · 9 tam test · 9.1 komşu | §6 · §7 · §8 · §10 · §11 | kanıt commit'leri §19 |

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

1. **Yönetim › Yıl Sonu Devri › Devri Yenile (YENİ uç; ekranı D5 TUR 2'de)** — önce: yapılmış bir devrin Aralık'ını düzeltmenin tek yolu Devri Geri Al → düzelt → yeniden devir
   (aradaki Ocak kayıtları geri almayı engeller / kaybolurdu). Sonra: 002 ve sonraki şirketlerde `POST /api/admin/devir/yenile` (gerekçe + uyarı onayı) bakım kipini açar,
   `devri-yenile-oncesi-<yıl>` yedeğini alır, devir kaynağının (ilk devirde devir öncesi yedek) yazılabilir kopyasında DÜZELTME OTURUMU açar
   (`/?hofCompany=<şirket>&hofArchive=<yıl>&yenile=<oturum>`: yalnız fatura, cari, kasa, stok, çek / senet, taksit, banka ve KDV mahsup ekranları yazar; e-Belge gönderimi kapalı).
   **Bitir**: kaynak kopyası devrin KENDİ iş parçacığından geçer → yeni arşiv + yeni yılın devir satırları yeni çalışma kimliğiyle; Ocak (K sonrası) kullanıcı kayıtları AYNEN kalır, bağları
   aynı kaleme yönelir; iki dosya günlükle takaslanır. **Vazgeç / 2 saatlik süre aşımı**: canlı ve arşiv bayt bayt aynı (oturumda hiç yazılmadılar). Örnek (kabul testi): Aralık faturası
   1.000,00 → 1.250,00, Aralık kasa gideri 25,00 silindi, stok girişi 10 → 12 → yeni yılın açılışları devirsiz kâhinle AYNI (cari +250,00, kasa +25,00, stok +2 / +200,00, KDV aynı kural).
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
  Mutabakat 91 / 91. UTC'de Yenile'den sonra Geri Al: §5a (SÜREN KOŞU).
- v2.5.1'in gerçek koduyla üretilmiş veride devir → Yenile → Geri Al: **DOĞRULANMADI** (bu turda koşulmadı — §16).

### 5a. 100 bin UTC Yenile → Geri Al
(SÜREN KOŞU — sonuç yazılacak)

## 6. Kâhin karşılaştırması (kâhin DEĞİŞMEDİ; TUR 12 yöntemi: süre / yol / commit ayıklanır, satırlar birebir)
| Koşu | Taban | Bu tur | Normalleştirilmiş satır farkı |
|---|---|---|---|
| `test:kahin-defter` UTC | 187 denetim, 0 fark | 187 denetim, 0 fark | 0 |
| `test:kahin-defter` İstanbul | 187 / 0 | 187 / 0 | 0 |
| `test:kahin-cari` UTC | 129 senaryo, 30.417 denetim, 0 fark; 29.806 / 29.806 geçti (7 bilinen sınır); 611 yapım aşaması | aynı | 0 |
| `test:kahin-cari` İstanbul | aynı | aynı | 0 |
| muhasebe sürücüsü UTC | 10.457 / 10.155 geçti, 82 başarısız, 220 atlanan (çıkış 1) | AYNI sayılar | 2 — yalnız "Ölçüm (olay döngüsü en çok, ms)" satırı (zamanlama) |
| muhasebe sürücüsü İstanbul | (SÜREN KOŞU) | | |
Sürücü kırmızıları / ölçülemedi satırları taban ↔ bu tur AYNI (yeni kırmızı yok, kapanan yok). Ham: `docs/kanit/2026-12-05/d4c2-kahin/`.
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

## 10. TAM `npm test` (dört parça, UTC, `--test-concurrency=1`, `/dev/shm/d4c2-tam` = son kod commit'inin TAM kopyası)
(SÜREN KOŞU — parça tablosu yazılacak)

## 11. KOMŞU (son kod; UTC = tam test parçaları; Europe/Istanbul = 349 dosya, 2 parça)
(SÜREN KOŞU — tablo yazılacak)

## 12. Beklentisi değişen testler
| Dosya | Değişen beklenti | Neden |
|---|---|---|
| test/devir-d4b2-takas.test.mjs | gidilecek yer "Ayarlar › Yıl Sonu Devri" → "Yönetim › Yıl Sonu Devri" | D (4) — bütün katalog |
| test/devir-d2-bakim-250.test.mjs | aynı | D (4) |
| test/devir-d4b2-ileti.test.mjs | aynı | D (4) |
| test/devir-d4a1-taban.test.mjs | aynı | D (4) |
| test/devir-d3-ikinci.test.mjs | aynı | D (4) |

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
(§15a'da tam liste)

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
(§19a'da)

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
(son commit'te yazılır)
