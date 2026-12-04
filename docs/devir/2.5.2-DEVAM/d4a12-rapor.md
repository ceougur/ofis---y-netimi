# D4a TUR 12 — RAPOR

Taban t252-d4a12-taban = 4c27bbf25. Yedek dalı `claude/ajan-252-d4a12`. Kod son hâli **0c981b8e3** (sunucu kodu a6e9a963e ile aynı: İş 5 ilk hâli 24bc4ae43 + 5a düzeltmesi a6e9a963e; 0c981b8e3 yalnız İş 5 testinin kilit-K durumu). Tasarım notu
`docs/devir/2.5.2-DEVAM/d4a12-tasarim.md` (İş 0). Bu rapor AJANIN bildirimidir — ana oturumun AKIŞ'ına (yeniden koşu, hız, dar kontrol) kadar KANIT DEĞİL (ders 16).

SÜREN KOŞU: YOK (bütün koşular bitti; rapor son hâli).

## 0. ÖZET — YAPILAN / YAPILMAYAN
- YAPILDI: İş 0 (yeniden üretim + nasıl bozulur + tasarım), İş 5 (5a, 5b, 5c, 5d) + kanıt 6–9 (aşağıda; durumları tek tek).
- **İş 2 (X — K'de bankaya geçmemiş POS satışının taşınması) YAPILMADI.** Görev metni İş 2'yi 'MUTLAKA' sayıyordu; kodu yazmadım — gerekçe §13 (DUR). 'pos-bekleyen'
  durdurması YERİNDE (cümle AYNEN, §11).
- İş 3 (Sırayla Mahsup Et), İş S (Alacak Yaşlandırma asıl hareket günü, göç 64), İş V (iki doğrulanmamış kabul) YAPILMADI — görev metninin 'zaman yetmezse 3, S ve V sonraki
  devir turuna' kuralı → §14 SONRAKİ DEVİR TURUNA. Göç 64 YAZILMADI.
- 100 bin devirli veride ilk 5a kodunun (24bc4ae43) sıfırlamayı 409 ile reddettiği görüldü (kilit tam K'deyken) → düzeltildi (a6e9a963e), küçük veride aynı 409 testle
  yeniden üretildi (§3).

## 1. ÖNCE → SONRA DAVRANIŞLAR (ekran adıyla; devirli dosya = programın KENDİ devriyle kurulmuş yeni yıl dosyası, K 31.12.2026, bugün 05.01.2027)
1. **Ayarlar › Şirketler › Şirket Verisini Sıfırla** (5a) — devirli dosyada, iki kipte ('Tüm Hareketleri Sil', 'Tümünü Sıfırla'):
   ÖNCE: KDV açılışı (190 / 519, 800,00) ve arşiv başvurusu silinmiyordu → sıfırlanan dosyada Hesap Mizanı 2027'de 190 800 B / 519 800 A, KDV Özeti 'Önceki Dönemden Devreden 800'
   kalıyordu; dönem kilidi '' oluyordu (ama Kilidi Kaldır devir tabanı nedeniyle zaten reddediliyordu — kilit kartı ile gerçek kural ayrışıyordu).
   SONRA: KDV açılışı ve arşiv başvurusu silinir; Hesap Mizanı 2027'de 190 / 191 / 391 / 519 YOK; Mutabakat yeşil; dönem kilidi DEVİR TABANINDA (31.12.2026) — sıfırlamadan önce
   kilit K'den ilerideyse (03.01.2027) de K'ye iner, K'deyse K'de kalır; devir yılı kaydı AYNEN; zorunlu yedekten geri yükleme devirli hâli (KDV açılışı, arşiv başvurusu, kilit
   03.01.2027) AYNEN getirir. Devirsiz dosyada DEĞİŞİKLİK YOK (kilit '' — bugünkü gibi).
2. **Cariler › cari kartı › Düzenle › Tür** (5b) — devirli dosyada KAPALI taksit kartlı (devir açılış satırı almamış ama 2026'da hareketi olan) carinin türü değiştirilmek istenince:
   ÖNCE: 409 `period-locked` "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez. Kapanmış dönemin mizanı değişirdi. Gerekirse yönetici dönem
   kilidini açmalı." (yönetici kilidi devir tabanının altına AÇAMAZ — çıkmaz yol).
   SONRA: 409 `devir-account-type` "Devirli Carinin Türü Değiştirilemez" — devir cümlesi (§11 AYNEN). Açık kalemli / kartlı / tedarikçi carinin TUR 9 cümlesi AYNEN (önce o denetim).
3. **Çek / Senet › evrak kartı** (5b) — devirle gelip Ocak'ta işlem görmüş evrak (DK-1, 05.12.2026'da alınmış, Ocak'ta tahsil):
   ÖNCE: not "…Evrak kapatılmış (kilitli) dönemde alındı (05.12.2026); işlem geri alınsa da tutar, cari ve tarih için yönetici dönem kilidini açmalı."
   SONRA: "…Evrak devredilmiş yılda alındı (05.12.2026; 2026 yılı 31.12.2026 tarihinde devredildi); işlem geri alınsa da tutar, cari ve tarih devrin açılışına girdi — düzeltme
   gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı." İşlem görmemiş devir evrakının cümlesi AYNEN.
4. **Cariler › cari detayı › hareket satırı** (5c): ÖNCE devrin yazdığı açılış satırında (Borç / Alacak Toplamı, açık kalem) Düzelt / Sil görünüyordu, basınca 409 `devir-row`.
   SONRA: satır 'düzenlenemez' işaretli (Düzelt / Sil ÇIKMAZ); Ocak tahsilatı gibi sıradan satır AYNEN düzenlenebilir; doğrudan istek yine 409 `devir-row`, ileti AYNEN.
   İstemci değişikliği GEREKMEDİ (`client/assets/hof-accounts.js` düğmeleri yalnız `entry.editable` ile çiziyor — okundu).
5. **Genel Bakış › Kasa › Bu Ay** (5d): ÖNCE devirli dosyada 'Bu Ay' giriş devrin kasa açılışını sayıyordu (küçük veride devirli 59.100 ↔ devirsiz 3.200; fark 55.900 = kasa
   açılışı). SONRA: devirli 3.200 / 300 = devirsiz; bakiye AYNEN (58.800). Banka görünümünün 'Bu Ay'ı (flows) açılışı zaten saymıyordu — değişmedi; Ocak'ta yeni açılan banka
   hesabının açılışı (500) iki dosyada aynı. Devirsiz dosyada SQL bayt bayt aynı (devir yılı kaydı yoksa koşul eklenmez).

## 2. DEĞİŞEN DOSYALAR (taban → a6e9a963e; `git diff --stat t252-d4a12-taban -- server test`)
| dosya | satır | ne |
|---|---|---|
| server/app.mjs | +21 / −? | YALNIZ resetData: MOVEMENT_TABLES'a vat_openings, archive_refs; devir tabanı varsa kilit + pruneThrough sıfırlama işleminden SONRA ayrı işlemde |
| server/routes/accounts.mjs | +32 | YALNIZ (5b) cari türü yolu (assertTypeDevirBase; lockedSince'in sorgusu movedThrough'a ayrıldı, davranış aynen) ve (5c) detay satırının editable işareti |
| server/routes/cheques.mjs | +3 | YALNIZ işlem görmüş evrak notunun devir dalı |
| server/lib/bank/money-lines.mjs | +21 | YALNIZ summary() 'Bu Ay' giriş / çıkış (genel + kasa) |
| test/devir-d4a12-is5.test.mjs | yeni (171) | İş 5 kabul testi (5 test) |
| test/devir-d4a1-taban.test.mjs | 1 satır | BEKLENTİ DEĞİŞTİ: devirli sıfırlamada kilit '' → K (DK B2 eki (c)) |
| test/devir-d4a4-kilit-istisna.test.mjs | +27 | vat_openings için sıfırlama silme listesi DAR istisna + diş testi |
Yazılmayanlar: pos.mjs, integrity.mjs, bank/repair.mjs, client/**, financial-statements.mjs, routes/ledger.mjs, ledger-snapshots.mjs, account-collections.mjs, report-center.mjs,
finance-report.mjs, test/bagimsiz/**, kilit-mutasyon-251, platform-tasinabilirlik, .github, package.json, tools (`git diff --stat` ile — §16).

## 3. 5a TABLOSU (Şirket Verisini Sıfırla; küçük veri = e8b senaryosu, test `test/devir-d4a12-is5.test.mjs`; iki TZ AYNI)
| kip · durum | şirket | KDV açılışı / arşiv başvurusu | 190 / 191 / 391 / 519 (Hesap Mizanı 2027) | Mutabakat | kilit | devir yılı kaydı | taban (4c27bbf25) |
|---|---|---|---|---|---|---|---|
| Tüm Hareketleri Sil · kilit 03.01.2027 (K'den ileride) | 001 (devirli) | 1 / 1 → 0 / 0 | yok | yeşil | 31.12.2026 | aynen | KDV açılışı 1 kalır, kilit '' (kırmızı) |
| → zorunlu yedekten Geri Yükle | 001 | 1 / 1 geri | — | — | 03.01.2027 (yedekteki) | aynen | — |
| Tüm Hareketleri Sil · kilit 31.12.2026 (TAM K; ≤ K evrak var) | 001 | 0 / — | — | — | 31.12.2026 | aynen | — (24bc4ae43 / M7: **409 ledger-integrity / period-lock**, kırmızı) |
| ardından Tümünü Sıfırla | 001 | 0 / 0 | — | yeşil | 31.12.2026 | aynen | — |
| Kilidi Kaldır (sıfırlamadan sonra) | 001 | — | — | — | 409 (taban altına inmez) | — | aynı 409 |
| Tüm Hareketleri Sil · kilit 31.12.2026 | devirsiz | — | — | — | '' (bugünkü) | '' | aynı |
| 100 bin devirli (temiz-100k + programın devri, UTC) Tüm Hareketleri Sil, kilit K | 001 | vat 0 | — | — | 31.12.2026 | — | 24bc4ae43: 409 (gövde §3.1) · a6e9a963e: 200, 693 ms |
Ham çıktı: `docs/kanit/2026-12-04/d4a12-is5/` (24bc4ae43 yeni yeşil + taban kırmızı), `docs/kanit/2026-12-04/d4a12-is5b/` (a6e9a963e iki TZ 21 / 21 — İş 5 testi + beklentisi değişen
iki komşu; ara kod 24bc4ae43 iki TZ 4 / 5, düşen (5a) iletisi: `Tümünü Sıfırla: 409 {"ok":false,"error":"İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı (Kapanmış dönem
(2026-12-31 ve öncesi) değişemez). …","code":"ledger-integrity","failures":[{"code":"period-lock",…`).

### 3.1 5a'nın düzeltilen hatası (kök neden)
İlk kod (24bc4ae43) kilidi sıfırlama İŞLEMİNİN İÇİNDE tabana koyuyordu ve kilit zaten K'deyse hiç kaldırmıyordu. Mutabakat kapısı işlem sonunda 'kilit aynı kalırken kapanmış dönemin
(≤ K) satırları değişti' denetimini yapar (period-lock); devirli dosyada ≤ K satır vardır (devirle gelen evrak / plan / POS satışı, donmuş defter) → sıfırlama geri alınıyordu. Küçük
testteki ilk senaryo kilidi 03.01.2027'den başlattığı için (kilit önce kalkıyordu) bunu yakalamadı; 100 bin veride (kilit devirden sonra TAM K) görüldü. Düzeltme: sıfırlama işleminde
kilit bugünkü gibi kalkar (işlem geçmişine `ledger.period.unlocked`, `lockedUntil: <taban>`), kilit + donmuş defter (`period.setLock(K)` + `pruneThrough(K)` — devrin yolu) sıfırlama
işlemi BİTTİKTEN SONRA ayrı işlemde konur (devirdeki sıra da budur). Test 'kilit TAM K'deyken Tümünü Sıfırla' durumunu ekledi (ön koşul: ≤ K evrak var — DERS 59).
BİLİNEN SINIR: iki işlem arasında süreç kesilirse kilit '' kalır; devir tabanının ≤ K yazım yasağı kilitten BAĞIMSIZ (D4a tur 1 testi) olduğu için veri açığa düşmez, kilit kartı
'kilitsiz' görünür, yönetici kilidi K'ye yeniden koyabilir. Denenmedi (kesinti benzetimi) — §17.

### 3.2 Sıfırlamadan sonra Devri Geri Al — GÖZLEM YAPILMADI → D4c TUR 2'YE
Görev metni bunu yalnız GÖZLEM istiyordu; bu turda koşulmadı (zaman). D4c TUR 2'nin görev metnine: 'devirli dosyada Şirket Verisini Sıfırla → Yıl Sonu Devri › Devri Geri Al'
yanıtı (kod + cümle AYNEN) ve geri alınan dosyada kilit / KDV açılışı / arşiv başvurusu (§15).

## 4. 5b TABLOSU (TUR 10 §6'nın beş satırı; e8b / e2b senaryosu; iki TZ aynı)
| satır | eski cümle (taban, AYNEN) | yeni cümle (a6e9a963e) |
|---|---|---|
| kapalı kartlı cari (Kapalı Kart Müşteri) türü | 409 period-locked "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez. Kapanmış dönemin mizanı değişirdi. Gerekirse yönetici dönem kilidini açmalı." | 409 devir-account-type, başlık "Devirli Carinin Türü Değiştirilemez"; ne oldu "Kapalı Kart Müşteri carisinin devredilmiş 2026 yılında (31.12.2026 ve öncesi) kaydı var; 2026 yılı 31.12.2026 tarihinde yıl sonu devriyle arşive ayrıldı ve cari Müşteri türüyle devredildi" + §11 |
| Ocak'ta işlem görmüş devir evrakı (DK-1) kart notu | "… Evrak kapatılmış (kilitli) dönemde alındı (05.12.2026); işlem geri alınsa da tutar, cari ve tarih için yönetici dönem kilidini açmalı." | "… Evrak devredilmiş yılda alındı (05.12.2026; 2026 yılı 31.12.2026 tarihinde devredildi); işlem geri alınsa da tutar, cari ve tarih devrin açılışına girdi — düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı." |
| açık kalemli cari türü | 409 devir-account-type (TUR 9) | AYNEN (önce assertTypeFree) |
| kartlı (açık kart) cari / tedarikçi türü | 409 devir-account-type (TUR 9) | AYNEN |
| işlem görmemiş devir evrakı | devir cümlesi | AYNEN |
Kilit iletisinin metnine ve TEK YER işlevine DOKUNULMADI (yeni dal kilit dalından ÖNCE).

## 5. 5c / 5d TABLOLARI (iki TZ aynı)
| ölçü | taban devirli | a6e9a963e devirli | devirsiz |
|---|---|---|---|
| 5c devir 'Borç Toplamı' satırı editable | true (ekranda Düzelt / Sil) | false | — |
| 5c Ocak tahsilatı (1.000) editable | true | true | true |
| 5c devir satırına doğrudan silme isteği | 409 devir-row | 409 devir-row, ileti AYNEN ("Bu cari hareketi 01.01.2027 tarihli devir açılış satırıdır; değiştirilemez. …") | — |
| 5d Kasa 'Bu Ay' giriş / çıkış | 59.100 / 300 | 3.200 / 300 | 3.200 / 300 |
| 5d Kasa bakiyesi | 58.800 | 58.800 | 58.800 |
| 5d Banka 'Bu Ay' (Ocak'ta açılan hesap 500) | aynı | aynı | aynı |
Ekran görüntüsü ALINMADI (ekran yürüyüşü ana oturumda — §17 DENENMEYEN). 100 bin devirli Genel Bakış özeti taban ↔ yeni FARKLI (beklenen: Bu Ay devir açılışı çıktı), devirsiz özet
AYNI (8ab25614a7a78741, §7).

## 6. KÂHİN KARŞILAŞTIRMASI (İş 6; taban = /dev/shm/d4a12-eski (4c27bbf25), yeni = bu ağaç (kod 0c981b8e3); iki TZ; sürücü parça başına tek TZ; kâhin DEĞİŞMEDİ)
| iş | TZ | taban | yeni | normalleştirilmiş satır farkı |
|---|---|---|---|---|
| test:kahin-cari | UTC | 129 senaryo, 30.417 denetim, 0 fark; 29.777 / 29.777 (7 bilinen sınır dahil; 640 yapım aşaması ayrı) | AYNI | 0 |
| test:kahin-cari | İstanbul | AYNI | AYNI | 0 |
| test:kahin-defter | UTC | 187 denetim, 0 fark, 0 atlanan / reddedilen olay, 0 yakalanmayan mutasyon | AYNI | 0 |
| test:kahin-defter | İstanbul | AYNI | AYNI | 0 |
| muhasebe sürücüsü | UTC | 183 senaryo; AYNI 9.645 · U 1.018 · P 9 · K 87 · R 23 · SINIFLANMADI 4 · ÖLÇÜLEMEDİ 417 · SUSMA 22 · red farkı 14 · adım farkı 12; kanıt aracı 10.154 / 10.456, 80 başarısız, 222 atlanan (çıkış 1) | AYNI (bütün sayılar) | 2 (yalnız 'olay döngüsü en çok' ölçüm satırı) |
| muhasebe sürücüsü | İstanbul | AYNI | AYNI | 2 (aynı ölçüm satırı) |
Sürücünün 'BAŞARISIZ (çıkış 1; 80)'u tabanla bayt bayt aynı (TUR 11'in iki TZ birlikte 160'ı = 2 × 80) — bu turun kodu sürücünün kırmızısını DEĞİŞTİRMEDİ. Taban kâhin koşusu yük
4'ü aşınca bir kez DURDURULDU (ilk sürücü İstanbul parçası yarıda), yük düşünce sürücü İstanbul + cari iki TZ yeniden koşuldu; yarım parça kanıt sayılmadı. Ham çıktı
`docs/kanit/2026-12-04/d4a12-kahin/` (kahin-karsilastirma.txt, surucu-sayim.txt, betikler).
## 7. HIZ (İş 7; temiz-100k kopyası, devirli = programın kendi devri (mahsup 51 ay → ön izleme → kuru koşu → takas, yeni yıl Mutabakat 92 / 92); `flock -x -w 3600 olcum.lock`;
UTC eski-önce 18:24–18:40, İstanbul yeni-önce 18:40–18:56; HER koşu başında / sonunda yük ≤ 2 → hepsi GEÇERLİ; olay döngüsü en çok ms; ilk çağrı soğuk)
Değişen yollar: Genel Bakış (5d), cari detay (5c), evrak kartı (5b), cari türü (5b), Şirket Verisini Sıfırla (5a). Değerler ms; 3 çağrı = soğuk / 2. / 3.
| TZ | yol | eski (taban) ms 3 çağrı · medyan · döngü en çok · özet / durum | yeni ms 3 çağrı · medyan · döngü en çok · özet / durum | medyan farkı |
|---|---|---|---|---|
| UTC | devirsiz-genelBakis | 13225 / 150 / 145 · 150 · 13220 · 200 8ab25614a7a78741 | 10759 / 130 / 130 · 130 · 10763 · 200 8ab25614a7a78741 | -13.3% |
| UTC | devirsiz-cariDetay | 206 / 198 / 189 · 198 · 196 · 200 45e6c163a4b37ca5 | 170 / 161 / 170 · 170 · 167 · 200 45e6c163a4b37ca5 | -14.1% |
| UTC | devirsiz-evrakKarti | 13 / 2 / 2 · 2 · 11 · 200 4df2685c06984dbf | 8 / 2 / 1 · 2 · 7 · 200 4df2685c06984dbf | +0.0% |
| UTC | devirsiz-cariTuru | 91 ·  · 89 · 200 | 83 ·  · 82 · 200 | -8.8% |
| UTC | devirsiz-sifirla | 4315 ·  · 0 · 200 0 | 4651 ·  · 0 · 200 0 | +7.8% |
| UTC | sifirla-devirsiz:yük | 1.67 1.73 1.71 ·  ·  · | 1.43 1.65 1.68 ·  ·  · |  |
| Europe-Istanbul | devirsiz-genelBakis | 14230 / 134 / 133 · 134 · 14235 · 200 8ab25614a7a78741 | 10429 / 145 / 134 · 145 · 10427 · 200 8ab25614a7a78741 | +8.2% |
| Europe-Istanbul | devirsiz-cariDetay | 181 / 201 / 198 · 198 · 196 · 200 45e6c163a4b37ca5 | 181 / 171 / 172 · 172 · 169 · 200 45e6c163a4b37ca5 | -13.1% |
| Europe-Istanbul | devirsiz-evrakKarti | 4 / 2 / 2 · 2 · 0 · 200 4df2685c06984dbf | 4 / 2 / 2 · 2 · 0 · 200 4df2685c06984dbf | +0.0% |
| Europe-Istanbul | devirsiz-cariTuru | 106 ·  · 104 · 200 | 93 ·  · 91 · 200 | -12.3% |
| Europe-Istanbul | devirsiz-sifirla | 4393 ·  · 0 · 200 0 | 4367 ·  · 0 · 200 0 | -0.6% |
| Europe-Istanbul | sifirla-devirsiz:yük | 0.95 1.09 1.34 ·  ·  · | 0.74 1.09 1.36 ·  ·  · |  |
| UTC | devirli-genelBakis | 709 / 49 / 50 · 50 · 708 · 200 7078d74b5ed53d73 | 697 / 42 / 39 · 42 · 696 · 200 94a91ae92f7102a1 | -16.0% |
| UTC | devirli-cariDetay | 26 / 14 / 14 · 14 · 13 · 200 f47c7b3277e0f8cb | 15 / 11 / 11 · 11 · 0 · 200 06d036da4f5e9c47 | -21.4% |
| UTC | devirli-evrakKarti | 4 / 2 / 2 · 2 · 0 · 200 427e83302763fe24 | 3 / 1 / 1 · 1 · 0 · 200 427e83302763fe24 | -50.0% |
| UTC | devirli-cariTuru | 4 ·  · 0 · 409 devir-account-type | 3 ·  · 0 · 409 devir-account-type | -25.0% |
| UTC | devirli-sifirla | 744 ·  · 0 · 200 3 | 717 ·  · 0 · 200 2026-12-31 0 | -3.6% |
| UTC | devirli:yük | 1.78 1.73 1.71 · 1.25 1.43 1.57 ·  · | 1.24 1.41 1.56 · 1.56 1.35 1.46 ·  · |  |
| Europe-Istanbul | devirli-genelBakis | 672 / 37 / 36 · 37 · 671 · 200 7078d74b5ed53d73 | 772 / 39 / 35 · 39 · 771 · 200 94a91ae92f7102a1 | +5.4% |
| Europe-Istanbul | devirli-cariDetay | 13 / 17 / 13 · 13 · 0 · 200 f47c7b3277e0f8cb | 14 / 10 / 10 · 10 · 0 · 200 06d036da4f5e9c47 | -23.1% |
| Europe-Istanbul | devirli-evrakKarti | 3 / 1 / 1 · 1 · 0 · 200 427e83302763fe24 | 5 / 1 / 1 · 1 · 0 · 200 427e83302763fe24 | +0.0% |
| Europe-Istanbul | devirli-cariTuru | 3 ·  · 0 · 409 devir-account-type | 3 ·  · 0 · 409 devir-account-type | +0.0% |
| Europe-Istanbul | devirli-sifirla | 832 ·  · 0 · 200 3 | 607 ·  · 0 · 200 2026-12-31 0 | -27.0% |
| Europe-Istanbul | devirli:yük | 1.25 1.30 1.35 · 1.30 1.24 1.30 ·  · | 1.17 1.13 1.34 · 1.39 1.32 1.36 ·  · |  |
SONUÇ: ölçülebilir kötüleşme YOK. Devirsiz özetler (Genel Bakış 8ab25614…, cari detay 45e6c163…, evrak 4df2685c…) taban = yeni (bayt bayt aynı yanıt); devirli Genel Bakış ve
cari detay özetleri BEKLENEN biçimde farklı (Bu Ay devir açılışsız; devir satırı editable false); devirli evrak kartı özeti aynı (100 bin veride Ocak'ta işlem görmüş devir evrakı
yok — 5b'nin evrak dalı bu veride çalışmıyor, DENENMEYEN). Sıfırlama devirsiz UTC +%7,8 / İstanbul −%0,6 (tek ölçüm, iki sırada ters yön — gürültü); devirli sıfırlama yeni
yolda kilit + pruneThrough ikinci işlemi eklendi, yine de taban'dan kısa (vat 3 → 0, kilit '' → 31.12.2026). 'devirli-cariTuru' 100 bin veride TUR 9 dalına düşüyor (açık kalemli
cari) — 5b'nin yeni dalı (kapalı kartlı cari) bu veride ÖLÇÜLMEDİ (küçük veride test var). Ham çıktı `docs/kanit/2026-12-04/d4a12-hiz/`.
## 8. MUTASYON (İş 5 testi; her mutant ayrı, iki TZ; kopya /dev/shm/d4a12-mut = a6e9a963e + son test; betik `docs/kanit/2026-12-04/d4a12-mutasyon/mutasyon.py.txt`)
| mutant | ne | UTC | İstanbul |
|---|---|---|---|
| M1 | 5a: vat_openings / archive_refs silme listesinden çıkar | YAKALANDI (fail 1) | YAKALANDI |
| M2 | 5a: kilit devir tabanına konmaz | YAKALANDI | YAKALANDI |
| M7 | 5a: kilit işlem İÇİNDE K'de kalır (24bc4ae43'ün hatası) | YAKALANDI — 409 ledger-integrity / period-lock | YAKALANDI |
| M8 | 5a: kilit konur ama pruneThrough yok (donmuş koşu yazılmaz) | **YAŞADI** | **YAŞADI** |
| M3 | 5b: devir tabanı tür denetimi kapalı | YAKALANDI | YAKALANDI |
| M4 | 5b: evrak notunun devir dalı kapalı | YAKALANDI | YAKALANDI |
| M5 | 5c: devir satırı işareti kapalı | YAKALANDI | YAKALANDI |
| M6 | 5d: Bu Ay devir dışlaması kapalı | YAKALANDI | YAKALANDI |
İLK koşuda (test kilit-K durumunu 'Tümünü Sıfırla' ile deniyordu) M7 iki TZ'de YAŞADI: 'Tümünü Sıfırla' 'ledger.' ayarlarını (kilit dahil) işlem içinde zaten siler, bu yüzden 24bc4ae43'ün
hatasını ayırt etmiyordu → test K durumunu 'Tüm Hareketleri Sil' ile yapacak biçimde değişti (0c981b8e3), ikinci koşuda M7 yakalandı (`d4a12-is5c/`, `d4a12-mutasyon/`).
M8 YAŞAYAN: pruneThrough'suz kilit bu küçük veride gözlenebilir bir fark üretmiyor (sıfırlamadan sonra ≤ K'de satır kalmadığı için donmuş defterin boş koşusu Mutabakat'ı
etkilemiyor). Devrin aynı yolu izlemesi kuralı (BM-D4A10-1 (3)(c): 'kilit, devrin kilidi K'ye koyduğu AYNI yolla') kod okumasıyla sağlanıyor; davranış farkı gösteren veri
bulunamadı — DOĞRULANMADI (§17); 2.5.1'E BIRAK kuralı gereği (yaşayan mutantın gösterdiği eksik test) bu turda kovalanmadı.
## 9. TAM TEST (İş 9 — `npm test`'in dosya kümesi `test/**/*.test.mjs` = 799 dosya, `--test-concurrency=1`, TZ=UTC, DÖRT PARÇA; TAM worktree kopyası /dev/shm/d4a12-mut =
0c981b8e3 (kirli 0); her parça ayrı `tools/kanit.mjs kos` kaydı, sınır 2400 sn; betik `docs/kanit/2026-12-04/d4a12-tam/tam12.sh.txt`)
| parça | dosya | başla–bitiş (UTC) | başta yük | sonuç |
|---|---|---|---|---|
| 1 | 1–199 (accounts-stock … devir-d2-yedek-250) | 18:56–19:11 | 1,26 | GEÇTİ 1.880 / 1.880, 0 başarısız / iptal / atlanan |
| 2 | 200–399 (devir-d3-acik … hakem-k3-kasa-istek-kimligi) | 19:11–19:32 | 5,88 | GEÇTİ 1.586 / 1.586 |
| 3 | 400–599 (hakem-k4-yineleme-sirasi … schema-map) | 19:32–19:52 | 4,36 | GEÇTİ 2.024 / 2.024 |
| 4 | 600–799 (sections … zip) | 19:52–20:07 | 4,73 | GEÇTİ 1.691 / 1.691 |
TOPLAM 7.181 / 7.181 (TUR 11: 7.175 — fark +6 = bu turun yeni İş 5 testi (5) + kilit-istisna diş testi (1)). Parça 2–4 başında yük 4'ün üstündeydi (aynı anda bu turun kâhin
koşusu + başka oturumların e2e'leri) — tam test ölçüm değil, sonuç etkilenmedi; yine de ortam kuralı (yük > 4) aşıldı: taban kâhin koşusunu yük yüzünden DURDURUP sonra yeniden
başlattım (§6). Ham çıktı `docs/kanit/2026-12-04/d4a12-tam/`.

### 9.1 KOMŞU TESTLERİ (G2 / ders 10, 58 — 154 dosya: devir-*, kilit / dönem, sıfırlama / geri yükleme, şema kapısı, banka özeti, cari detayı, çek, kaynak tarayıcıları
`lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci`; liste `docs/kanit/2026-12-04/d4a12-komsu/komsu-liste-komsu-utc.txt`)
| koşu | kod | TZ | sonuç |
|---|---|---|---|
| komsu-utc (tek parça) | b950a0326 + kirli ağaç (ARA kod — 5a düzeltmesinden ÖNCE) | UTC | BAŞARISIZ 1.407 / 1.409 — düşen iki test beklentisi bu turda DEĞİŞEN iki komşu (`devir-d4a1-taban` 'sıfırlama tabanı korur' — eski beklenti kilit ''; `devir-d4a4-kilit-istisna` kaynak taraması — sıfırlama listesindeki vat_openings); ikisi a6e9a963e'de güncellendi |
| komsu-ist-p1 (77 dosya) | 0c981b8e3 (son kod; commit damgası b10f9eb = yalnız belge) | Europe/Istanbul | GEÇTİ 659 / 659, 0 başarısız / iptal / atlanan |
| komsu-ist-p2 (77 dosya) | 0c981b8e3 (damga 1d55bde = yalnız belge / kanıt) | Europe/Istanbul | GEÇTİ 751 / 751 |
UTC'de son kodun komşu kanıtı §9'un tam testidir (799 dosya, 154 komşuyu kapsar, 7.181 / 7.181 — iki güncellenen komşu dahil). İstanbul toplamı 1.410 (UTC ara koşu 1.409 —
fark +1; kaynağının sonradan eklenen kilit-istisna diş testi olduğunu sanıyorum, test adı tek tek karşılaştırılmadı — DOĞRULANMADI). Ham çıktı `docs/kanit/2026-12-04/d4a12-komsu/`.

## 10. DERS 59 TABLOSU / 100 BİN SINIF / DEVİRSİZ EŞDEĞERLİK / GÖÇ / SÜRÜCÜ
### DERS 59 — hangi yanlış kod bu testi geçerdi? (testin başında da yazılı)
| test | ayırt edici veri | ayırt ettiği yanlış yol | ayırt EDEMEDİĞİ |
|---|---|---|---|
| (5a) | kilit önce 03.01.2027 (K'den ileride), geri yüklemeden sonra TAM K + 'Tüm Hareketleri Sil' (≤ K evrak var), sonra 'Tümünü Sıfırla'; archive_refs elle bir satır; devirsiz eş | tabloları silip kilidi '' bırakan; kilidi önceki yerinde bırakan (03.01 → K beklenir); kilidi işlem İÇİNDE K'de tutan (409 — M7; 'Tümünü Sıfırla' bunu ayırt ETMİYOR, bu yüzden K durumu 'Tüm Hareketleri Sil'); yalnız vat_openings'i silen (archive_refs denetimi); devir yılı kaydını silen | kilidi pruneThrough OLMADAN koyan (M8 YAŞADI — §8) |
| (5b) | KAPALI kartlı cari (devir açılış satırı yok ama 2026 hareketi var) + Ocak'ta tahsil edilmiş devir evrakı | kilit cümlesi veren; devir cümlesini yalnız işlem görmemiş evrak dalına koyan | açık kalemli carinin sırası (TUR 9 cümlesi önce) bu testte yalnız gözlem |
| (5c) | devir satırı + Ocak tahsilatı aynı caride | bütün satırları düzenlenemez yapan; hiçbirini yapmayan | — |
| (5d) | kasa açılışı devirden + Ocak'ta yeni açılan banka hesabı (500) | devir açılışını sayan (taban); banka açılışını da düşüren | devirli dosyada BÜTÜN kasa açılışlarını düşüren kod (yeni yılda ikinci Kasa Açılışı girilemiyor — veri kurulamaz) |

### 100 BİN SINIF TABLOSU (temiz-100k + programın kendi devri; UTC; a6e9a963e)
| sınıf | taban 4c27bbf25 | a6e9a963e |
|---|---|---|
| devirsiz Genel Bakış özeti | 8ab25614a7a78741 | 8ab25614a7a78741 (AYNI) |
| devirsiz cari detay / evrak kartı özeti | 45e6c163… / 4df2685c… | AYNI |
| devirli Genel Bakış | (Bu Ay devir açılışını sayıyor) | özet 94a91ae92f7102a1 (Bu Ay devir açılışsız) |
| devirli Tüm Hareketleri Sil (kilit K) | 200, kilit '', vat 3 kalıyor (B2) | 200, kilit 31.12.2026, vat 0 |
| devirsiz Tüm Hareketleri Sil | 200, kilit '' | 200, kilit '' |

### GÖÇ: YOK (göç 64 yalnız İş S içindi — İş S yapılmadı).

## 11. DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan neden, uyarı ve ret iletisi — AYNEN)
- EKLENEN ret iletisi (devirli dosyada cari türü, 5b): kod `devir-account-type` (TUR 9'daki kodla AYNI; yeni dal), başlık "Devirli Carinin Türü Değiştirilemez";
  ne oldu "`<cari>` carisinin devredilmiş `<yıl>` yılında (`<taban>` ve öncesi) kaydı var; `<yıl>` yılı `<taban>` tarihinde yıl sonu devriyle arşive ayrıldı ve cari `<tür>` türüyle devredildi";
  neden "Tür `<yeni tür>` olursa bu carinin `<yıl>` kayıtları ana defterde başka bir cari hesabına geçer ve arşivdeki `<yıl>` kapanışıyla eşleşmez";
  ne yapmalı "Bu carinin türünü değiştirmeyin; farklı türde çalışacaksanız yeni bir cari açın" + "Türün `<yıl>` yılında da farklı olması gerekiyorsa yönetici Yıl Sonu Devri'nden devri
  geri alıp türü düzelttikten sonra yeniden devretmeli"; nereye: Cariler (DEVIR_TARGETS.cari — TUR 9 iletisiyle aynı); güvence "Verileriniz değişmedi".
- DEĞİŞEN not (evrak kartı, 5b): işlem görmüş, devredilmiş yılda alınmış / verilmiş evrak — "Evrak devredilmiş yılda `<alındı|verildi>` (`<gün>`; `<yıl>` yılı `<taban>` tarihinde
  devredildi); işlem geri alınsa da tutar, cari ve tarih devrin açılışına girdi — düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı." (kilit cümlesinin yerine;
  kilit cümlesi devirsiz dosyada ve devir tabanından sonra alınmış evrakta AYNEN).
- DEĞİŞMEYEN: 5c'nin 409 `devir-row` iletisi AYNEN; **'pos-bekleyen' durdurması KALKMADI** (İş 2 yapılmadı) — cümle AYNEN: başlık "Bankaya Geçmemiş POS Tahsilatı Var"; ne oldu
  "Devir için son işlem tarihinde (`<K>`) bankaya geçmemiş POS tahsilatı var: `<POS tutar>` …"; neden "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz
  yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor"; ne yapmalı (1) "Banka › POS'ta valörü `<K>` ya da öncesi olan bütün POS
  tahsilatlarının bankaya geçişini işleyin" (2) "Valörü `<K>` tarihinden sonra olan (bankaya yeni yılda geçecek) tahsilat varsa bu sürümde devir yapılamaz; destek ekibine başvurun"
  (3) "Bekleyen tahsilat kalmayınca Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın". Mahsupsuz ay cümlesi AYNEN (İş 3 yapılmadı).
- Sıfırlama (5a) yeni bir ret iletisi EKLEMEDİ: devirli dosyada sıfırlama artık 409 vermiyor (ilk kodun 409'u Türkçe ama iç 'Mutabakat' cümlesiydi — düzeltmeyle ortadan kalktı).

## 13. İŞ 2 (X) — YAPILMADI: GEREKÇE (DUR)
Görev metni İş 2'yi 'MUTLAKA' sayıyordu. Yazmadım, çünkü:
1. İş 5'in son adımında 100 bin veride 5a'nın sıfırlamayı reddettiği görüldü; düzeltme + yeniden kanıt (iki TZ, ara kod kırmızısı, 100 bin yeniden üretim, mutasyon, hız, kâhin,
   tam test) bu turun kalan süresini aldı. X para çekirdeğidir (apply.mjs budama istisnası, general-ledger / ledger rows() madde kuralı, lib/accounts.mjs cari izi, pos-commission
   devir tabanı, preflight) ve kabulü X.3'ün 8 alt durumu × iki POS türü × iki TZ + X.4'ün 10 satırı + 100 bin takaslı devir + v2.5.1 verisi + DERS 59 öbür seçenek kırmızısıdır.
   Yarım X kodu (kabulü bitmemiş para kuralı) çalışma dalına girmemeli; 'pos-bekleyen' durdurması (Z) güvenli varsayılan olarak YERİNDE.
2. Görev metninin kendi kuralı: 'X.6 dosya sınırının DIŞINA çıkmak gerekirse DUR' ve 'zaman yetmezse' sırası — X'e başlanıp yarıda bırakılmaktan, başlanmaması daha güvenli.
BAŞ MİMAR KARARI GEREKİYOR (§17): X'in ayrı bir devir turuna (yalnız X — tasarım TUR 9 §X + S-D4A11-2 = A) verilmesi; TUR 11 X TABLOSU ve d4a11-x kanıtı girdidir.

## 14. SONRAKİ DEVİR TURUNA
1. **İş 2 (X)** — S-D4A11-2 = A kodu (TUR 9 §X + X.2 (2) kararla değişmiş hâli; X.6 dosya sınırı); 'pos-bekleyen' durdurmasının kalkışı; X.3 / X.4 kabulü; 100 bin takaslı devir. §13.
2. **İş 3** — S-D4A11-1 = A: KDV Mahsup Fişi ekranında geçen yılın 'Sırayla Mahsup Et' düğmesi (o yıl devredildiyse görünmez) + mahsupsuz ay cümlesinin yeni 'ne yapmalı' adımı.
3. **İş S** — S-D4A11-3 = A: devir kalemine asıl hareket günü (göç 64), Alacak Yaşlandırma o günden; TUR 11 §B4 'vadeli Borç Yaz' farkı (Toplam Gecikmiş 19.100 ↔ 19.800) bu işle kapanır.
4. **İş V** — v2.5.1'in GERÇEK koduyla üretilmiş veride İş 1 (yaşlandırma) ve Nakit Akış 'Faturasız Cari Alacağı' ayırt edici verisi.
5. **5a eki — DOĞRULANMADI (koddan okundu)**: devrin yazdığı öbür açılış tabloları `payment_openings` (kayıt tahsilatı açılışı, göç 60) ve `vat_invoice_openings` (KDV Özeti
   detayının açılışı, göç 63) sıfırlamanın silme listesinde YOK (`server/app.mjs` MOVEMENT_TABLES / CARD_TABLES'ta geçmiyor; tek yazıcısı lib/devir/apply.mjs). Bu turun küçük
   verisinde ikisi de sıfırlamadan önce 0 satır — davranış GÖZLENMEDİ. Beklenen bozulma: sıfırlanan devirli dosyada KDV Özeti detayında / kayıt tahsilatında devrin açılışı kalır
   (vat_openings'in B2'si gibi). Görev metni bu turda yalnız vat_openings + archive_refs'i kapsıyordu → kapsam genişletmesi BAŞ MİMAR KARARI (§17); eklenirse
   `test/devir-d4a4-kilit-istisna.test.mjs`'in RESET_ALLOWED kümesi de genişler (dar istisna bilerek yalnız vat_openings).
6. 5a'nın kesinti durumu (iki işlem arasında süreç kesilirse kilit '') — benzetimle dene (§3.1 BİLİNEN SINIR).

## 15. GÖREV METİNLERİNE GİRMESİ GEREKENLER
- **D4c TUR 2**: (a) sıfırlamadan sonra Devri Geri Al GÖZLEMİ (§3.2 — bu turda yapılmadı): devirli dosyada Şirket Verisini Sıfırla → Devri Geri Al'ın yanıtı ve geri alınan dosyada
  kilit / KDV açılışı / arşiv başvurusu; (b) sıfırlama artık kilidi devir tabanına koyuyor — Devri Geri Al / Yenile'nin kilit beklentisi bununla tutarlı mı; (c) X.4 (6) Devri Yenile ×
  bekleyen POS (X girince).
- **D5**: kılavuz (aşağıda); 5c'de devir satırında Düzelt / Sil'in artık ÇIKMADIĞI ekran yürüyüşünde görülmeli.
- **KİLİT 4b-2**: kilit kartı devirli dosyada sıfırlamadan sonra 31.12.2026 gösterir (önceden ''); kilit iletisinin TEK YER işlevine dokunulmadı — devir cümleleri (cari türü,
  evrak notu) kilit dalından ÖNCE çalışıyor; KİLİT 4b-2'nin tek tablo testi devirli dosyada bu iki yolun DEVİR cümlesini verdiğini beklemeli (kilit cümlesini değil).
- **Gider Ödemesi / Ödeme Hatırlatma**: Genel Bakış 'Bu Ay' artık devir açılışını saymıyor (devirli dosyada) — 'Bu Ay' toplamını okuyan yeni ekran / bildirim aynı kuralı izlemeli.
- **KILAVUZ önerisi (D5'e; kılavuza bu turda DOKUNULMADI)**: 'Yıl sonu devrinden sonra Şirket Verisini Sıfırla: devredilen yılın kilidi açılmaz, sıfırlama yeni yılın hareketlerini
  ve devrin açılışlarını siler; devredilen yıla dönmek için Yıl Sonu Devri › Devri Geri Al.' ve 'Devrin açılış satırları cari detayında düzeltilemez / silinemez.'

## 12. KURU BİRLEŞİM / CI LİSTESİ
- `git merge-tree --write-tree HEAD origin/claude/epic-thompson-w0lc2l` (fetch sonrası 0c8606f76) → çıkış 0, ağaç ed1c78229…, ÇAKIŞMA YOK.
- `git merge-tree --write-tree HEAD t252-c6on-uc` (575ebee66) → çıkış 0, ağaç f6aab193d…, ÇAKIŞMA YOK.
  (HEAD o anda 677a55898 — kod a6e9a963e.)
- SON UÇLA YENİDEN (HEAD fd1058664, kod 0c981b8e3; 20:16 UTC): `git merge-tree --write-tree HEAD origin/claude/epic-thompson-w0lc2l` (fetch sonrası **3215a38c0**) → çıkış 0,
  ağaç 72ab05d15…, ÇAKIŞMA YOK; `git merge-tree --write-tree HEAD t252-c6on-uc` (575ebee66) → ağaç bc1d3360f…, ÇAKIŞMA YOK.
- CI LİSTESİ: yeni e2e YOK. Yeni / değişen birim testleri `test/devir-d4a12-is5.test.mjs` (yeni), `test/devir-d4a1-taban.test.mjs`, `test/devir-d4a4-kilit-istisna.test.mjs` —
  `npm test`'in `test/**/*.test.mjs` kümesinde; ci.yml'ye EKLENMEDİ (gerekmiyor).

## 16. TARAMA (dosya sınırı — `git diff --name-only t252-d4a12-taban HEAD`)
YAZILMAZ listesindeki dosyalarda değişiklik: 0 (pos.mjs, integrity.mjs, bank/repair.mjs, client/**, financial-statements.mjs, routes/ledger.mjs, ledger-snapshots.mjs,
account-collections.mjs, report-center.mjs, finance-report.mjs, migrations.mjs, test/bagimsiz/**, kilit-mutasyon-251, platform-tasinabilirlik, .github, package.json, tools).
server/app.mjs değişikliği YALNIZ resetData içinde; accounts.mjs YALNIZ tür yolu (assertTypeDevirBase + lockedSince'in sorgusunun movedThrough'a ayrılması) ve detay satırının
editable işareti; cheques.mjs YALNIZ işlem görmüş evrak notunun yeni dalı; money-lines.mjs YALNIZ summary()'nin Bu Ay giriş / çıkış sütunları. Kâhin MODEL dosyaları OKUNMADI.
Kanıt dosya adları ders 33'e uygun (yalnız harf büyüklüğüyle ayrışan çift yok; platform-tasinabilirlik komşu koşusunda yeşil).

## 17. KULLANICIYA SORULMALI / BAŞ MİMAR KARARI GEREKİYOR / SONRAKİ SÜRÜME / DOĞRULANMADI / DENENMEYEN
KULLANICIYA SORULMALI: YOK (bu turda yeni para / defter kuralı ayrışması çıkmadı).
BAŞ MİMAR KARARI GEREKİYOR:
1. İş 2 (X) yapılmadı (§13) — ayrı bir devir turu (yalnız X) önerisi; X.6 dosya sınırı + S-D4A11-2 = A.
2. 5a eki (§14 madde 5): sıfırlama `payment_openings` ve `vat_invoice_openings`'i silmiyor (koddan; davranış gözlenmedi). Öneri: bir sonraki devir turunda iki tabloyu da silme
   listesine almak (vat_openings'in emsaliyle; tarayıcı testinin dar istisnası iki tabloya genişler) + ayırt edici veri (KDV'li fatura detaylı + kayıt tahsilatlı devir).
3. 5a'nın iki işlemli yapısı (§3.1): kesintide kilit '' kalır (devir tabanının yazım yasağı sürer). Kabul edilebilir bulundu; istenirse kilit tek işlemde konabilir ama o zaman
   Mutabakat kapısının period-lock denetimine 'devirli sıfırlama' istisnası gerekir (integrity.mjs bu turda YAZILMAZ).
SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen): M8 yaşayan mutantı (pruneThrough'suz kilit küçük veride ayırt edilemiyor) — test eksiği.
DOĞRULANMADI: §14 madde 5 (iki açılış tablosu); M8'in davranış farkı; 5b evrak dalının 100 bin verideki hızı (veride örnek yok).
DENENMEYEN: İş 2, 3, S, V (kod yok); 5a iki şirket (öbürü değişmez — kod şirketin tek dosyasında); 5a kesinti benzetimi; sıfırlamadan sonra Devri Geri Al GÖZLEMİ (§3.2);
v2.5.1'in GERÇEK koduyla üretilmiş veride İş 5 (d4a6-v251 fikstürü bu turda koşulmadı); ekran yürüyüşü ve ekran görüntüsü (ana oturumda); e2e'lerin Windows'u (CI'de); 5c'nin
istemcide çizimi (yalnız API'nin editable alanı denendi; istemci kodu okundu).
BİLİNEN SINIRLAR: §3.1 (iki işlem); DERS 59'un 'ayırt EDEMEDİĞİ' satırları (§10).

## 18. COMMIT LİSTESİ / DAL UCU / YENİDEN KOŞU KOMUTLARI
Commit'ler (taban 4c27bbf25'ten; hepsi `claude/ajan-252-d4a12`'ye gönderildi):
| commit | içerik |
|---|---|
| 24bc4ae43 | İş 5 (5a–5d) kod + test (ilk hâl; 100 bin devirli veride kilit K iken 409 — §3.1) |
| b950a0326 | Kanıt İş 0 + İş 5 taban kırmızısı / yeni yeşili; tasarım notu |
| a6e9a963e | 5a düzeltmesi (kilit devir tabanına AYRI işlemde) + beklentisi değişen iki komşu (`devir-d4a1-taban`, `devir-d4a4-kilit-istisna`) |
| 677a55898 | Kanıt 5a düzeltmesi (yeni yeşil, ara kod 409 kırmızısı); rapor taslağı |
| 25d32a155, 78e3860f3 | rapor taslağı §0–§5, §10, §11, §13 |
| 0c981b8e3 | İş 5 testi: kilit-K durumu 'Tüm Hareketleri Sil' ile (M7 yaşayan mutantı) + mutasyon kanıtı — **KOD SON HÂLİ** |
| caadb1915, b10f9ebe6 | rapor §8, §12, §14–§17 |
| d1f731b13 | Kanıt İş 7 hız; rapor §7 |
| 1d55bde77 | Kanıt İş 9 tam test; rapor §9 |
| fd1058664 | Kanıt İş 6 kâhin; rapor §6 |
| (bu commit) | Kanıt komşu (§9.1), §12 son uç kuru birleşim, §18; rapor son hâli |
Dal ucu: `git rev-parse origin/claude/ajan-252-d4a12` (bu commit). Sunucu / test kodu 0c981b8e3'ten sonra DEĞİŞMEDİ (`git diff --stat 0c981b8e3 HEAD -- server client test` boş).

Yeniden koşu (ana oturum; kendi ayrı kopyasında, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, TMPDIR kendi klasörü):
- İş 5 + iki komşu, iki TZ: `for tz in UTC Europe/Istanbul; do TZ=$tz node tools/kanit.mjs kos d4a12-is5-$tz -- node --test --test-concurrency=1 test/devir-d4a12-is5.test.mjs test/devir-d4a1-taban.test.mjs test/devir-d4a4-kilit-istisna.test.mjs; done` (beklenen 21 / 21 her TZ; ad Windows'ta açılır olsun diye `/` yerine `-`).
- Eski kod kırmızısı: `git worktree add --detach <klasör> 4c27bbf25` + yalnız `test/devir-d4a12-is5.test.mjs`'i (0c981b8e3'teki hâli) kopyala → beklenen 4 / 5 testi kırmızı (5a, 5b, 5c, 5d alt durumları; nedenler §3–§5). Ara kod 24bc4ae43 + aynı test → yalnız 5a kırmızı, ileti `409 … ledger-integrity` (period-lock).
- Mutasyon: `python3 -I docs/kanit/2026-12-04/d4a12-mutasyon/mutasyon.py.txt <a6e9a963e kopyası + son test> <çıktı klasörü>` (M1–M7 yakalanır, M8 yaşar).
- Komşu: `bash docs/kanit/2026-12-04/d4a12-komsu/komsu-parca.sh.txt <kök> <TZ> <ad> 1|2` (liste aynı klasörde; betikteki scratchpad yolunu kendi klasörünle değiştir).
- Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter` (iki TZ) + muhasebe sürücüsü — betik `docs/kanit/2026-12-04/d4a12-kahin/` (taban ↔ yeni karşılaştırma `kahin-karsi.py.txt`).
- Hız: `docs/kanit/2026-12-04/d4a12-hiz/` betikleri (`flock -x olcum.lock`; temiz-100k kopyası; devirli sıra programın kendi devriyle).
- Tam test: `docs/kanit/2026-12-04/d4a12-tam/tam12.sh.txt` (dört parça, her biri ≤ 2400 sn).
