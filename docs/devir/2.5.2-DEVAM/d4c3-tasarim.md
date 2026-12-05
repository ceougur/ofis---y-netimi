# 2.5.2 D4c TUR 3 — tasarım notu (koddan ÖNCE; görev metni `d4c3-istem.txt`)

Taban: `t252-d4c3-taban` (fddd92c56). Yedek dalı `claude/ajan-252-d4c3`. Yalnız sunucu + testler; istemciye yazılmaz (D5 TUR 2).

## (a) 001'in Devri Yenile'si — takasın 001 deseni ("yeniden başlatmada uygula")

Neden ayrı: 001'in veri dosyası ortak katmanı da taşır (kullanıcılar, oturumlar, roller, mobil, ortak ayarlar). Çalışırken
değiştirilemez; devir (D4b TUR 2) ve Devri Geri Al (D4c TUR 1) da 001'de dosyayı yeniden başlatmada değiştirir.

| Adım | 002+ (bugün, DEĞİŞMEZ) | 001 (yeni) |
|---|---|---|
| POST /yenile | bakım kipi, devir yedeği, oturum kopyası | AYNI. Ek ret: 001'de bekleyen başka hazırlık (geri yükleme / devir / Geri Al) varsa `yenile:bekleyen-hazirlik` (dört alan) |
| Oturum (düzeltme) | arşivin kopyası (`yenile-kaynak.sqlite`) | AYNI — canlı 001 ve arşiv Bitir'e kadar dokunulmaz (Vazgeç / 2 saat: bayt bayt aynı) |
| Bitir → iş parçacığı | runRenewDry (oturum farkı, plan, kuru devir, yeni yıl kopyası, mutabakat) | AYNI (`isRoot: true`) |
| Takas: kapat | closeCompany + adım `kapat` | closeCompany (yalnız arşiv örnekleri) + adım `kapat` |
| Günlük | `devri-yenile.json` | AYNI + `yontem: "yeniden-baslatma"` |
| İz | canlıya takastan sonra `devir.renewed` | `devir.renewed` yeni yıl dosyasına HAZIRLIKTAN ÖNCE (açılışta canlı olur; uygulanamazsa iz de gider, yerine açılış izi `devir.renew_failed`) |
| Hazırlık | yok | `stageRootDevir(yeni yıl, { devir: { runId, year, cutoff, yenile: <iş> } })` → `geri-yukleme.json` + `geri-yukleme/` ; adım `hazirlik` |
| Eski arşiv | arşiv klasörü → `arsiv/silinen/<an>-yenile/<yıl>` (adım `eski-arsiv`) | AYNI |
| Yeni arşiv | arşiv + `devir-kaynagi.sqlite` + önceki raporlar (adım `arsiv`) | AYNI |
| Canlı | `swapInRestoredFileAsync` (adım `canli`) | YOK — açılışta `applyStagedRestore` |
| Kayıt | `updateArchive(patch)` (adım `kayit`) | AYNI (adım `kayit`) — kayıt yeni çalışmayı tuttuğu için açılışta `assertDevirConsistent` hazırlığı kabul eder |
| Bakım kipi | iş bitince kapanır | AÇIK kalır (yeniden başlatmaya kadar; `restartPending`, neden `devri-yenile`) |
| Günlük silme | iş sonunda | açılışta (`resolveRenewJournalSync`) |
| Yanıt | `state: done` | `state: done`, `sonuc.yenidenBaslatma: { gerekli: true, istendi }`, uyarı `yenile:yeniden-baslatma` (seviye uyarır) |

Açılışta (aynı `createApp` yolu — testte `restart()`; ders 14):
1. `applyStagedRestore` (app.mjs, veri tabanı açılmadan): hazırlık yenile alanını taşır → sonuçta `devir.yenile`.
   Uygulandıysa canlı 001 = yeni yıl (ortak katman güvenlik yedeğinden aktarılır — `transplantCommon`); güvenlik yedeği `devir-takasi-oncesi-001`.
2. Uygulanamadıysa (kayıttan önce kesinti → `assertDevirConsistent` reddeder; güncellemenin deneme açılışı; okunamayan hazırlık):
   app.mjs'in `rollbackRootDevirSync`'i YENİLE İÇİN ÇALIŞMAZ (o, kaydı SİLER — Yenile'de önceki devrin arşiv kaydı dururken silinmemeli). Yerine
   `resolveRenewJournalSync` (routes/devir.mjs açılış döngüsü) `onceki` yolu: yeni arşiv klasörü kaldırılmış arşivlere, eski arşiv yerine, kayıt
   ESKİ kayda (birleştirme değil DEĞİŞTİRME: `renewedFrom` / `sourceSha256` gibi yeni alanlar kalmaz). Günlük silinir.
3. Uygulandıysa `resolveRenewJournalSync` `yenilendi` yolu: arşiv / kaynak yerinde mi, kayıt yeni çalışmada mı → günlük silinir.
4. app.mjs izi: `devir.renew_applied` / `devir.renew_failed` (denetim izi) + `devir.lastSwap` (ok, yenile: true, ileti — uygulanamadıysa
   `yenile:hazirlik-uygulanmadi` dört alanlı). Bakım kipinin izi yalnız yenile işinin kimliğiyse silinir (stagedRunId = `devir.yenile`).

Kayıttan ÖNCE hata (aynı süreç): hazırlık bu işinse iptal (`cancelRestore`), arşiv önceki çifte döner, günlük silinir → `stopped` + neden
(`yenile:kilitli-dosya` / `beklenmeyen`). Kayıttan SONRA hata: yeniden başlatmada uygulanır (iş `done`).

Bitir'den sonra kullanıcı: iş `done` + "Program Yeniden Başlatılacak" (Yenile cümlesi); program kendiliğinden yeniden başlar (istendi) ya da
"Programı kapatıp yeniden açın". O arada 001'de bakım kipi (bakım kapısının iletisi "yeniden başlatma bekliyor"). Açılışta yeni yıl.
Yeniden başlatma OLMAZSA: canlı eski hâlinde, bakım kipi açık (yazma yok), arşiv + kayıt yeni çalışmada; bir sonraki açılışta uygulanır.
Durum yanıtı (`GET /api/admin/devir/archives` satırları) bu sürede `yenile.durum = "yeniden-baslatma-bekliyor"`.

DURUM YANITI biçimi (D5 TUR 2): arşiv satırı başına `yenile: { mumkun: bool, durum: "hazir" | "yeniden-baslatma-bekliyor" | "engel", neden: <dört alanlı ileti> | null }`
+ yanıtın kökünde `sonYenile` (son 001 hazırlığının açılış sonucu — `devir.lastSwap` yenile: true ise; yoksa null). Hesap ucuz: dosya özeti
alınmaz (taban yedeğinin denetimi POST'ta kalır).

## (b) B5 + K1

- Açık Faturalar (Rapor Merkezi `acik-faturalar`), Genel Bakış fatura özeti (`overview.mjs` invoiceBlock: openSale / overdueSale / openPurchase /
  overduePurchase) ve Şirketler Özeti (aynı özetten okur — `companies.mjs` view.invoices) yalnız `invoices` tablosunu okuyor; devirli dosyada ≤K açık
  fatura yeni yılda `devir-<yıl>-kalem-inv:<fatura>` cari satırıdır → üçünde de 0.
- Düzeltme yeri: `routes/invoices.mjs openItems` YAZILMAZ dosya → yeni yardımcı `server/lib/devir/open-items.mjs`
  `devirOpenInvoiceItems(store, day, { entryStates })`: devir fatura kalemleri, openItems'ın biçiminde (numara / tarih notundan, vade = kalemin asıl vadesi,
  kalan = TEK BORÇ SIRASININ net kalanı — `invoices().allEntryStates()`; seçicinin `devirItemsOf` sorgusu yalnız bağlı ödemeyi düşer, bağsız tahsilatın
  dağılımını bilmez → devirsizle ayrışır). Devirsiz dosyada kısmi dizinli tek satırlık yoklama → boş dizi (sonuç ve sorgular bugünkünün aynısı).
  Çağıranlar: report-center `acik-faturalar` ve overview invoiceBlock. Nakit akışı / Vade Takip / zil (net openItems) bu turda DEĞİŞMEZ
  (orada devir kalemi bugün de cari kalemi olarak sayılıyor — çift sayım riski; dokunulmaz, raporun DENENMEYEN'ine).
- 'Faturasız' (receivable-aging): kalem yaşlandırması TUR 13'ün (değişmez). Devir fatura kalemi `source <> 'invoice'` olduğu için faturasız harekete
  giriyor; Alacak Yaşlandırma'nın KALEM listesine fatura kalemi olarak eklenirse 'Faturasız'dan çıkar. Yer: Alacak Yaşlandırma raporunun kalem listesi
  (report-center) — kalem olarak eklenir, `reconcileReceivables` `skip` ile o satırı faturasız dağılımdan çıkarır. Kalem yaşlandırmasının kodu değişmez.
- K1: Genel Bakış 'Bugün' (giriş toplamı) devir açılışını saymaz — 'Bu Ay' ile aynı süzgeç (devir_run boş).
- Ders 59 verisi: açık fatura 1.200 (KDV dahil) + Ocak'ta bağlı 400 + BAĞSIZ 100 tahsilat + faturasız borç 300; yanlış yollar: kalem hiç sayılmaz (0),
  iki kez (fatura + faturasız), bağsız tahsilat düşülmez (800 yerine 800/700 ayrımı), vade yerine K+1 (dilim değişir).

## (c) K — ön denetimin kilit hesabı

`preflight.mjs` (`reverseFirst` / `lockSteps`) kendi kopyasını kullanıyor; KİLİT 4b-2'nin tek yer işlevi `lockGuide` `routes/ledger.mjs`'in
`registerLedgerRoutes` kapanışının İÇİNDE (dışa açık değil, `store` kapanışına bağlı); ön denetim iş parçacığında (plan-reader) koşar. Çağırmak için
işlevin bir kütüphaneye taşınması gerekir — `routes/ledger.mjs` bu turun YAZAR listesinde değil, işlevin kendisi YAZILMAZ. → KODLANMAZ:
raporun 'BAŞ MİMAR KARARI GEREKİYOR / D4a TUR 14'E' başlığına yama metni (lockGuide → `server/lib/lock-guide.mjs createLockGuide({ store, previous })`,
ledger.mjs onu çağırır, preflight `facts.kuralFarki`'na planı koyar). Tek tablo testine satır o yama girince.

## (d) G kalanı (kaynak bölümleriyle)

| Madde | Kaynak | Plan |
|---|---|---|
| G1 Geri Al sayımına payment_openings / vat_invoice_openings (`devir_run = ''`) | d4a6 §21-2 | sayım tablosu listesine ekle; beklenen 0 (test) |
| G2 fiyat geçmişi (stock_price_history) sayımda | d4a6 §21-4 | öneri: ürün kartı değişikliği sayılıyorsa ayrıca gerekmez — test kararı belgeler (fiyat değişince stock_items `degisen` sayılır mı) |
| G3 göç 60–63 tabloları geri yüklenen dosyada | d4a6 §21-1 | test: Geri Al'dan sonra şema sürümü ve tablolar |
| G4 devir_role yeniden yazılır (Yenile) | d4a6 §21-3 | test |
| G5 archive_refs no Yenile'de yeniden yazılır | d4a6 §21-5, d4a7 §26 | test |
| G6 Geri Al / Yenile reddi dört alan | d4a6 §21-7 | ileti testi (katalog) |
| G7 KG-17 net maddeleri Geri Al → yeniden devir sonrası aynı | d4a9 §16 | test |
| G8 7a izi Geri Al → yeniden devir / geri yükleme sonrası AYNI | d4a10 §18, tasarım §A a4 | test |
| G9 sıfırlamadan sonra Geri Al | d4a12 §15 (a), tasarım §A a3 | test (kilit / KDV açılışı / arşiv başvurusu) |
| G10 Açık Faturalar devirli ↔ devirsiz | tasarım §A c | = B5 |
| G11 kural farkı fişi yeni yılda — ilk adım | tasarım §A d | = K (yama) |

Para / kapama kuralı gerektiren madde KODLANMAZ → KULLANICIYA SORULMALI.

## NASIL BOZULUR (testler buradan)

1. Kesinti — Bitir'den sonra, kayıttan ÖNCE (kapat / hazirlik / eski-arsiv / arsiv): ölüm ve hata; açılışta ÖNCEKİ çift.
2. Kesinti — kayıttan SONRA, yeniden başlatmadan önce: açılışta YENİ çift.
3. Yeniden başlatma sırasında uygulama hatası (deneme açılışı / bozuk hazırlık / dosya kilitli): ÖNCEKİ çift, dört alanlı cümle, bakım izi temiz.
4. Uygulama iki kez koşmaz (işaret ilk denemede silinir; ikinci açılışta değişiklik yok).
5. İki pencere aynı anda Bitir: tek iş (`oturum-durumu` 409).
6. 001 ile 002 aynı anda Yenile / Bitir: tek devir kilidi (`devir-suruyor`).
7. Dosya kilitli (Windows): adım yeniden denenir; kayıttan önce düşerse önceki çift (ders 48 — Windows CI'de, DOĞRULANMADI).
8. Disk dolu: POST'ta ret (001 çarpanı daha büyük).
9. Yenile → Geri Al: ilk devrin yedeğine (001'de yeniden başlatmalı).
10. Geri Al → yeniden devir → Yenile: kayıt zinciri.
11. Sıfırlamadan sonra Geri Al (G9).
12. v2.5.1 verisi (gerçek kodla üretilmiş) 001 + 002.
13. Ad / kod değiştir (şirket): yedek klasörü değişir — hazırlık 001'in veri klasöründe (etkilenmez).
14. Sil + aynı adla yeniden aç: 001 silinemez; 002 silinip açılırsa yeni kimlik (arşiv yok → `arsiv-yok`).
15. Ayın 1'i / yıl sonu / sahte saat: ikinci onay (beyan dönemi) mevcut kural; K1 1 Ocak.
16. Test ortamı ≠ gerçek kurulum (ders 14): yeniden başlatma testte `createApp` ile aynı klasörlerde (gerçek yol); `requestRestart` testte kanca.
17. Bekleyen başka hazırlık (geri yükleme) varken 001 Yenile: ret.
18. Bakım kipi yeniden başlatmaya kadar açık: 001'e yazma 503; başka Yenile / devir reddi.
