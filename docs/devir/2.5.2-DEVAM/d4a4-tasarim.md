# 2.5.2 D4a TUR 4 — kısa tasarım notu ve "nasıl bozulur" listesi (koddan ÖNCE yazıldı; ölçümler eklendikçe güncellenir)

Taban `t252-d4a4-taban` = `t252-d4a3-uc` = 8e7532ee8. Görev metni `docs/devir/2.5.2-DEVAM/d4a4-istem.txt`. Yedek dalı `claude/ajan-252-d4a4`. Kanıt `docs/kanit/2026-12-03/d4a4/`.
Eski kod kopyası: `/dev/shm/d4a4-eski/eski` (seyrek; server client test tools package*.json).

## §0 (a) 8 KIRMIZI — tabanda yeniden üretildi (iki TZ; `d4a4-taban8-{utc,ist}`: 8 / 16 geçti, 8 başarısız — iki TZ AYNI liste)

| # | Test | İleti (tabanda, okundu) | Kök neden (yer) | Düzeltme | Devirsiz dosyada neden DEĞİŞMEZ |
|---|---|---|---|---|---|
| (a) 1–4 | `banka-210-kapi-plan` › günlük işler / Bu Hesaba Ata / Banka Fişi masrafı / Bankaya Tahsile Ver | "süzgeç yolunda tam tarama": `SELECT id FROM account_entries WHERE devir_run <> ''` → `SCAN account_entries USING INDEX idx_account_entries_devir_run`; Tahsile Ver'de ayrıca iki evrak sorgusu `SEARCH … idx_cheque_events_kind (kind=?)` | `server/routes/ledger.mjs` rows(): D4a TUR 2'nin `devirIdsOf` yardımcısı (store.all, süzgeçten bağımsız) ve evrak devir sorgularında `ev.kind = 'devir'` dizinli; tahsil kaydı süzgecinde `store.all` süzgeçsiz | Süzgeçli kurulumda sorgu AYNI süzgeçle (okunan satırların kimlik kümesi / kart kimlikleri / evrak kimlikleri — birincil anahtar ya da kart / evrak dizini) sınırlı; durum kolonları `X` (tekli +) ile dizinsiz; süzgeçsizde kısmi dizin (yalnız devir satırları) | Sorgu sonucu devirsiz dosyada boş küme — eskiden de boştu; türetmenin girdisi aynı (B3 eşdeğerliği + 100 bin veride gövde fark testi) |
| (b) 5 | `defter-kaynak-iz-250` | "kilit izinde OLMAYAN ve istisna listesinde de olmayan türetme sütunları: cheque_events.devir_run, cheque_events.to_status, plan_entries.devir_run, plans.devir_open_minor, plans.devir_run, vat_openings.{account,date,devir_run,id,minor,period}" | D4a TUR 2 türetmeye yeni sütunlar ekledi, kilit izine (lib/integrity.mjs LOCK_SQL — bu turun dosya sınırı DIŞI) ya da istisnaya yazmadı | GEREKÇELİ İSTİSNA (görev metni: "ya kilit izinde ya gerekçeli istisnada — gerekçe testle"): bu sütunları YALNIZ devir uygulayıcısı yazar; yeni test `devir-d4a4-kilit-istisna` kaynak taramasıyla bunu tutar (lib/devir ve göç dışında yazma deyimi yok; evrak olayının to_status'u yalnız eklemede) | Ürün kodu değişmez (yalnız test listesi) |
| (e) 6 | `devir-d3-damga-kaynak` › v-5 | "B / A tablosu damgada sayılmıyor ve gerekçesi yok: vat_openings" | göç 58'in tablosu plan sınıflamasında B; damga listesinde / gerekçe listesinde yok | Gerekçe: devir TÜREVİ — yalnız devir uygulayıcısı yazar (aynı kaynak taraması); kullanıcı yolu yok → ön izleme ↔ uygulama arasında değişemez | Ürün kodu değişmez |
| (d) 7 | `donmus-defter-bellek-250` › B3 | "kaynak sorguları store.all'a düşmemeli": üç D4a TUR 2 sorgusu (account_entries / plans / plan_entries devir) | `routes/ledger.mjs` rows(): `store.all` (Ç3 kuralı: kaynak satırları sıkı okuma — lib/lean-rows.mjs) | `all` / `leanAll` (yukarıdaki (a) düzeltmesiyle AYNI sorgular) | Değerler aynı (B3'ün kendisi store.all'lı türetmeyle BİREBİR'i denetler) |
| (c) 8 | `donmus-defter-bellek-250` › B4 (iş parçacığı kipi; "donmuş = canlı") | donmuş satırlarda açılış karşı hesabı 500 (canlı 519), fazladan Kasa maddesi 100 / 649 | ÜRÜN HATASI DEĞİL — (d)'nin ARDIŞIK sonucu: B3 ilk denetimde düşünce kilit + 2.4.9 dondurması (B3'ün ikinci yarısı) yapılmıyor; B4 kapsamı boş bulup fikstürün GÖÇ'ten bekleyen 2.4.9 koşusunu (S13 = A: eski sürümün ilerlettiği dönem GAP_RULE = 2.4.9 kopyası) dondurur; o aralıkta donmuş = 2.4.9 kuralı (500 / Kasa maddesi) — beklenen kural farkı. KANIT: tabanda yalnız B3'ün store.all denetimi çıkarılmış kopya → B4 GEÇTİ (`b4-ardisik`); iş parçacığının salt okunur ayrı bağlantıyla türetmesi canlıyla 430 / 430 madde AYNI (`b4-debug`); fikstürün koşu tablosu `[{no:1, pending, through 2026-10-05, rule 2.4.9, reason migration}]` (`b4-runs`) | (d) düzeltmesiyle kendiliğinden; ayrıca yeni test `devir-d4a4-is-parcacigi`: 2.4.9 ve 2.5.1 verisinde + devirli dosyada iş parçacığı ↔ canlı (güncel kural) BİREBİR, iki TZ | — |

## §1 (b) 100 BİN VERİ — kuru koşunun sınıf tablosu TABANDA (UTC; `sinif-taban-utc.json`; taslaklar programın API'siyle silindi: 424 / 0 başarısız; ön izleme 21,6 sn DURDURUR yok; kuru koşu 62,5 sn `stopped`)

| Değişmez / sınıf | Tabanda (ileti TAM okundu) | Kök neden (ilk okuma; her biri §2'de küçük senaryoyla doğrulanır) | İş |
|---|---|---|---|
| devirli-devirsiz | 102.00 beklenen 3.989.613,41 / bulunan 0; 108.00 55.832.433,27 / 0 | atanmamış banka / POS açılışı yazılmıyor (apply.mjs `banka-atanmamis` atlanır) | 2a (S-D4B2-1 = A) |
| devirli-devirsiz-bekleyen | 120 (Şüpheli Müşteri B T11) bulunan −1.690,70; 336.90 beklenen −38.675.590,36 / bulunan 0; 519 beklenen −38.315.471,16 / bulunan −17.167.324,14 (fark +21.148.147,02) | 519 farkı = 102.00 + 108.00 − 336.90 + 1.690,70 (kuruşu kuruşuna: 59.822.046,68 − 38.675.590,36 + 1.690,70) → 519'un kendi kök nedeni YOK, öbür sınıfların karşılığı. 336.90 (Sınıflandırılmamış Tahsilatlar — kayıt tahsilatı; KG-3) açılışı planda `digerAltDefter` (neden 'kayit-tahsilati'), uygulayıcı YAZMIYOR (alt defter yeri yok — D3 BM-2) | 2a + 2b + 336.90 (§2d) |
| yeni-k-oncesi-madde | 2 madde `doubtful-take:` (15.09.2026, 03.10.2026) | şüpheli kaydın ≤K "Şüpheli Alacağa Al" maddesi yeni yılda üretiliyor; devir alanlarını (devir_open_minor / devir_provision_minor) hiçbir okuyucu okumuyor | 2b |
| mutabakat-yeni-yil › doubtful:balance / doubtful:records / ledger:rule-diff 1.690,70 | "Şüpheli Müşteri B T11: 120 = −1690.70"; iki kayıt "Şüpheli Alacağa Al başlığı yok"; rule-diff 2 madde 1.690,70 "donmuş defterde yok" | aynı kök neden (≤K şüpheli maddesi) | 2b |
| mutabakat-yeni-yil › stock:opening | 903 satır, ör. "defter 153 679934.81 / 519 679934.81 · hareket 679934.83" (±0,02) | integrity tutarı miktar (1/1000) × birim fiyat (1/10000'e YUVARLANMIŞ) ile hesaplıyor; apply.mjs birim fiyatı değer ÷ miktar (tam ondalık) yazıyor → 4 haneye sığmayan birim fiyatta denetim ±kuruş sapıyor | §2d (kök neden doğrulanır) |
| mutabakat-yeni-yil › opening:519 | fark −7,97 (defter −17.167.324,14 / beklenen −17.167.316,17) | OKUNMADI — zorlanmış takas dosyasında parça parça ölçülecek (§2d) | §2d |
| mutabakat-yeni-yil › invoice:cheque | 5 satır (aynı evrağın kopyaları ~3, ~7, ~11 …) | OKUNMADI — evrağın fatura bağı arşivdeki faturaya (BM-T2-1 yönlendirmesi evrağa uygulanmıyor olabilir) | §2d |
| mutabakat-yeni-yil › cheque:collections | 17: "chqcol-… (withdrawn): verilme başlığı yok", "verilme tarihi (05.01.2026) hesabın açılışından (01.01.2027) önce", "kapanış başlığı yok" | ≤K'de kapanmış (Bankadan Geri Al) tahsil kaydı yeni yılda kalıyor; başlıkları (fin_events ≤K) budanmış | §2d |
| Takas (409) | "Devir için son işlem tarihinde (31.12.2026) hesabı atanmamış banka / POS bakiyesi var: 102.00 … 3.989.613,41 TL ve 108.00 … 55.832.433,27 TL. … Verileriniz değişmedi." (TAM metin `sinif-taban-utc.log`) | S-D4B2-1 bu turda kodlanır | 2a |

## §2 Düzeltmeler (sınıf sınıf; her biri ÖNCE küçük senaryoda kırmızı test)

- 2a S-D4B2-1 = A: plan `banka` satırı `atanmamis` (102.00 / 108.00, sahibi yok) → yeni yılda AYNI alt hesaba K+1 açılış, karşı 519. Yer: hesabı atanmamış eski hareketin alt defteri para satırlarıdır (fin_ref ''). Seçenek: `bank.voucher` (hesabı olan açılış) kullanılamaz — hesap yok. Uygulama (koddan sonra burada yazılı).
- 2b Şüpheli ≤K: okuyucular (lib/doubtful-gl.mjs, lib/bank/doubtful.mjs SQL ikizi, routes/ledger) devir kaydını tanır: ≤K "Al" / karşılık maddeleri yeni yılda üretilmez; açık kalan K+1 açılışı (devir_open_minor 128 / devir_provision_minor 129) açılış maddesi olarak (karşı 519).
- 2c 'Bekleyen' sınıfı (BM-D4A3-1 (1) = A): lib/integrity.mjs `invoice:offset` denetimi devir kalemi hedefini (`devir-<yıl>-kalem-inv:`) tanır; BM-T4-1'in yeniden uygulanmayan mahsubu sayılmaz; devirsiz dosyada sonuç aynı (eşdeğerlik testi).
- 2d kalan sınıflar: kök neden okunur; para / stok değeri KURALI ise KODLANMAZ (KULLANICIYA SORULMALI); program hatasıysa düzeltilir; alt defter yeri / göç gerekiyorsa BAŞ MİMAR KARARI GEREKİYOR (336.90).

## §3 Nasıl bozulur (testler bu listeden)

| # | Bozma | Beklenen | Test |
|---|---|---|---|
| N1 | Devirsiz dosya (hiç devir izi) | türetme / kapı / Mutabakat / iş parçacığı sonucu eski kodla aynı | B3 eşdeğerliği; 100 bin veride gövde fark testi; `devir-d4a4-is-parcacigi` devirsiz |
| N2 | Süzgeçli kurulumda (kapı) devirli carinin satırı | koruma / açılış işareti aynen (süzgeçli = süzgeçsiz) | `devir-d4a4-kapi` (devirli dosyada kapı yolu — süzgeçli ↔ süzgeçsiz madde aynı) |
| N3 | İş parçacığı ↔ canlı (devirli / devirsiz; 2.4.9 / 2.5.1 verisi) | donmuş = canlı (güncel kural) | `devir-d4a4-is-parcacigi` |
| N4 | Sıra: atanmamış hareket önce / banka hesabı sonra açılır; hareket K'den sonra Bu Hesaba Ata | açılış K+1'de 102.00'da; atama sonrası bakiye hesaba geçer, devirli = devirsiz | 2a testi |
| N5 | Şüpheli: Al ≤K, tahsilat ≤K / > K, karşılık ≤K, Değersiz > K, sil + aynı adla yeniden aç | yeni yılda ≤K maddesi yok; devirli = devirsiz | 2b testi |
| N6 | Eski sürümden gelen veri (göç 58 / 59 öncesi dosya) | göç zinciri + türetme | `devir-d4a4-is-parcacigi` (2.4.9 / 2.5.1 fikstürleri) |
| N7 | Yarıda kesilme | devirin mevcut kesme testleri (d4b1 / d4b2) | komşu koşusu |
| N8 | İki TZ (UTC / İstanbul), gece yarısı | aynı sayılar | her test iki TZ |
