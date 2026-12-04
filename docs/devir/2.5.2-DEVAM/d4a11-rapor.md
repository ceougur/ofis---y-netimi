# 2.5.2 D4a TUR 11 — RAPOR (taslak adım adım; son ileti bu dosyanın son hâlidir)

SÜREN KOŞU (12:16 UTC): İş 6 kâhin (`scratchpad/d4a11/betik/kahin11.sh`, iki zincir yeni / taban; cari, defter, sürücü × iki TZ); İş 7 hız UTC (`hiz11.sh`, özel kilit
bekleniyor). Sonra: hız İstanbul, R mutantları (e2e), tam `npm test` dört parça, kuru birleşim. Kesilirse yalnız yarım kalan madde yeniden koşulur.

## 1. ÖNCE → SONRA DAVRANIŞLAR (ekran adıyla)
1. Raporlar › Rapor Merkezi (İş R): ön izleme ağ / sunucu hatasıyla düştükten sonra para olayı, bağlanışta eşitleme ve planlı yenileme ekranı KENDİLİĞİNDEN yenilemez.
   ÖNCE (taban, BKT-3 hâli): T1'de para olayından sonra Başlangıç kutusu yazılan 25.10.2026'dan bugünün ayına (2026-12-04) dönüyor, odak düşüyor (BODY), ana alan 2 kez
   yeniden kuruluyor, 1 ön izleme isteği; T2'de cari aramasına yazılan 'Al' siliniyor, ana alan 3 kez kuruluyor; kalıcı 500'de her para olayında yeni istek (4–6) ve
   "Sunucu işlemi tamamlayamadı." bildirimi 4–5 kez. SONRA: kutu 2026-10-25 / 'Al' kalır, odak yerinde, kurulum 0, istek 0, yeni bildirim 0, "Sunucuya ulaşılamadı" yazısı
   kalır; ön izleme VARKEN para olayında canlı yenileme AYNEN (istek 1, tutar 100,00 → 105,00). Ön İzle'ye basınca yazılan dönemle istek (from 2026-10-25).
2. Raporlar › Alacak Yaşlandırma (İş 1) — devirli dosyada ('Borç ve Alacakları Aktar'): devrin Borç / Alacak Toplamı satırları artık kalanı EN SON alır; açık kalemler asıl
   vadeleriyle yaşlanır. Örnekler (bugün 05.01.2027): kısmen ödenmiş fatura (10.000, 5.000 ödenmiş, vade 30.11.2026) ÖNCE 1–30 gün 4.000 + 31–60 gün 1.000 → SONRA 31–60 gün
   5.000 (devirsizle aynı); açılış borcu 2.000 (01.08.2026) ÖNCE 1–30 gün 500 + 90+ 1.500 → SONRA 90+ 2.000; evraklı carinin Vade Gecikme'si ÖNCE 4 → SONRA 26 gün; fatura +
   Borç Yaz carisi ÖNCE 1–30 1.500 / 31–60 800 → SONRA 900 / 1.400. 'Sadece Bakiyeyi Aktar' seçeneğinde bu sınıflar zaten aynıydı. Devirsiz dosyada değişiklik YOK.
   BİLİNEN FARK (BAŞ MİMAR KARARI GEREKİYOR, §12): vadeli Borç Yaz (28.12.2026, vade 10.02.2027, 700) devirli dosyada vadesine göre 'Vadesi Gelmemiş', devirsizde hareket
   gününe göre 1–30 gün; Toplam Gecikmiş devirli 19.100 ↔ devirsiz 19.800 (Toplam 24.100 aynı).
3. Banka › Raporlar › Alt Hesap Mizanı (İş 4) — devirli dosyada: 2026 aralığında devirle gelen evrak artık "cariye işlenmemiş evrak" sayılmaz (ÖNCE 101.01 3.050 / 121.01 450
   borç; Hesap Mizanı boş — SONRA boş); 2027'de evrakın açılışı Devir sütununda değil 01.01.2027 hareketi (ÖNCE 101.01 Devir 3.050, 121.01 Devir 450 — SONRA Devir 0, Borç
   3.050 / 450), Hesap Mizanı ile aynı. Devirsiz dosyada değişiklik YOK.
4. Değişmeyenler: İş 2 (K'de bekleyen POS satışında devir yine DURUR — cümle AYNEN, §DEVİR NEDEN DURDU), İş 3 ('Sırayla Mahsup Et' düğmesi YOK), İş 5 (TUR 10'un kalanları
   yapılmadı — sonraki devir turuna).

## 2. DEĞİŞEN DOSYALAR
- `client/assets/hof-report-center.js` (İş R; BKT-3'ün 3 satırı geri alındı — dosya 1be55d8c7 ile aynı)
- `server/lib/receivable-aging.mjs` (İş 1; sıra anahtarı + açık kalemin vadesi)
- `server/lib/bank/collections.mjs` (İş 4; computeChequeSubTrial devir olayı)
- testler: `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` (yeni), `test/e2e/senaryo-bkt3-canli-yukleme-252.mjs` (R adımının beklentisi), `test/platform-tasinabilirlik.test.mjs`
  (İş T), `test/kilit-mutasyon-251.mjs` (İş K; yalnız N2 / M10 / M11), `test/devir-d4a11-yaslandirma.test.mjs` (yeni), `test/devir-d4a1-uzman.test.mjs` (ikinci veri),
  `test/devir-d4a11-alt-mizan.test.mjs` (yeni)
- belgeler: `docs/devir/2.5.2-DEVAM/d4a11-tasarim.md`, bu rapor; kanıt `docs/kanit/2026-12-04/d4a11-*`
- DOKUNULMAYAN (bekçi): `pos.mjs`, `integrity.mjs`, `bank/repair.mjs`, `financial-statements.mjs`, kilit uçları / kilit iletisi, `ledger-snapshots.mjs`, `account-collections.mjs`,
  `report-center.mjs`, `finance-report.mjs`, `hof-core.js` / `hof-live.js`, kılavuz, göç (64 kullanılmadı), `.github/**`, `package.json`, `tools/**`.

## 3. TARAMA (komşular — `git grep`, tahminle değil)
- `reconcileReceivables` çağıranları: `server/routes/report-center.mjs` (Alacak Yaşlandırma) ve `server/routes/overview.mjs` unbilledFlows (Nakit Akış Projeksiyonu,
  `skip` ile). Vade Takip / Açık Faturalar / Ödeme Hatırlatma / cari kartı bu işlevi ÇAĞIRMIYOR (değişmedi). Nakit Akış Projeksiyonu sınıf verisinde taban = bu tur, dört
  liste, iki TZ (bu veride 'Faturasız Cari Alacağı' satırı iki tarafta da yok — ayırt edici veri DENENMEDİ, §16).
- `computeChequeSubTrial` çağıranı: `server/routes/bank.mjs` /bank/sub-trial (Alt Hesap Mizanı; PDF / Excel aynı işlev).
- Rapor Merkezi yenileyicisi: yalnız `hof-report-center.js`; komşu e2e'ler (BKT-2 canlı, BKT-2 Rapor Merkezi, BKT-3, grup raporu, süzgeç çubuğu yarışı, raporlar) iki TZ yeşil.

⟨SONRAKİ BÖLÜMLER YAZILIYOR⟩
