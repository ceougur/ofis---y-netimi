# D4a TUR 12 — RAPOR

Taban t252-d4a12-taban = 4c27bbf25. Yedek dalı `claude/ajan-252-d4a12`. Kod son hâli **a6e9a963e** (İş 5 ilk hâli 24bc4ae43 + 5a düzeltmesi a6e9a963e). Tasarım notu
`docs/devir/2.5.2-DEVAM/d4a12-tasarim.md` (İş 0). Bu rapor AJANIN bildirimidir — ana oturumun AKIŞ'ına (yeniden koşu, hız, dar kontrol) kadar KANIT DEĞİL (ders 16).

SÜREN KOŞU: (taslak — §6–§9 koşular bittikçe doldurulur)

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
| Tümünü Sıfırla · kilit 31.12.2026 (TAM K) | 001 | 0 / 0 | — | yeşil | 31.12.2026 | aynen | — (24bc4ae43'te **409 ledger-integrity / period-lock**, kırmızı) |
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
