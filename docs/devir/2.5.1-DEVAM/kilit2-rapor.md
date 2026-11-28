# KİLİT PAKETİ TUR 2 raporu — S-T4-1-K = A, S-SUR-1 = B program yolu, BM (b) (c) (d) (e) (2.5.1)

Taban: `t251-kilit-tur1` (45d3e3ce — kilit paketi tur 1'in dal ucu). Dal: `worktree-agent-afef9a8ddbf1cf3c0`. (Rapor adım adım yazılır; son hâli en sonda.)

## 0. NASIL BOZULUR (koddan ÖNCE yazıldı; testler buradan)

Kısaltmalar: **K** = GÜNCEL Dönem Kilidi günü (örneklerde 31.12.2026), **bağ** = kilit duyarlı bağ (Kapatılacak Fatura'lı tahsilat / ödeme, iade → asıl fatura, Mahsup Et, kart tahsilatı, "Hangi Taksite"),
**bağın tarihi** = bağı taşıyan hareketin tarihi (Mahsup Et'te mahsubun tarihi). S-T4-1-K = A: kural "hedef ≤ K ve bağın tarihi > K" iken uygulanır; ölçüm K'de (güncel kilit) yapılır; bağın YAZILDIĞI an bakılmaz.
Karşılıksız çek (S11 / S18 / S19) AYNEN yazım anındaki kilitle kalır.

### S-T4-1-K = A (bağın kilit sınırı: tarih + güncel kilit)
| # | Bozulma | Beklenen (karar) | Test |
|---|---|---|---|
| r-1 | Bağ kilitten ÖNCE yazılmış (06.01 tarihli), kilit K sonra (10.01) konmuş — bugün kural uygulanmıyor (yazım anında kilit yok) | A: kural uygulanır → 280,00 / 1.245,40 (a); 172,00 / 800,00 (e2) | kalıcı (§9 satır 1) |
| r-2 | Kilit K iken yazılan bağ; kilit sonra KALDIRILDI — bugün kural sürüyor (280) | A: güncel kilit yok → bağ önceliği → 408,00 / 1.117,40 (a); 300,00 / 672,00 (e2) | kalıcı (§9 satır 2) |
| r-3 | Kilit sonra 30.06'ya GERİ alındı — bugün 280 (kural sürüyor; ölçüm K'de) | A: hedef (13.05) ≤ 30.06 ama FIS-1'in kapanışı 30.06'da yok → bağ önceliği → 408,00 / 1.117,40 — ÖLÇÜLÜR (tur 1 türetmişti) | kalıcı (§9 satır 3) |
| r-4 | Kilit İLERİ alındı (K → 31.01.2027): bağın tarihi (06.01) artık kilit içinde → bağ kilitli dönemin parçası | A: tarih ≤ K → kural UYGULANMAZ (bağ kilit anında vardı) → bağ önceliği; bugün yazım anı K → kural sürüyor | kalıcı (ileri alma) |
| r-5 | Bağın tarihi ≤ K, hedef ≤ K, bağ kilitten önce yazılmış (kilitli dönemin içi) — yeni kural yanlışlıkla sınırlar | uygulanmaz (bağ önceliği; kilitsiz eşdeğer) | eşdeğerlik |
| r-6 | Kilit aç → bağı yaz (tarih ≤ eski K) → yeniden kilitle K | bağ kilit anında var → bağ önceliği (tarih ≤ K) | kalıcı ya da eşdeğerlik |
| r-7 | Karşılıksız çek (S19): karşılıksız kilitten SONRA yazılmış, evrak alışı ≤ K — tarih okuması karşılıksızı da yakalar ya da bırakır | yazım anı AYNEN (değişmez); komşu cheques / S19 testleri yeşil kalır | komşu (tyk-kilit-*, cheques-overview) |
| r-8 | Düzeltmeyle kurulan bağ (O-1: kilitten önce yazılmış tahsilat, kilitten SONRA düzeltmeyle bağlanmış) | bağın tarihi = hareketin tarihi; tarih > K ise kural (bugün de: düzeltme anı > kilit) — sonuç aynı | komşu (tyk-tur2a O-1) |
| r-9 | Kart tahsilatı havuzu (taksit kartı): havuzda ≤K ve >K tarihli tahsilatlar | havuzun bağ tarihi = havuzdaki en geç tahsilatın tarihi (bugünkü "en geç yazım anı"nın tarih karşılığı) | komşu (tyk-kilit-taksitli) |
| r-10 | Mahsup Et (kilitten sonra mahsup, ana belge ≤ K) | mahsubun tarihi > K → kural; mahsup ≤ K tarihli olamaz (kilit) | (d) sınıfı + K3/K4 devir testi |
| r-11 | Kilit izi (denetim izi) YOK ama kilit VAR (eski sürüm verisi / iz kaybı) | güncel kilit ayardan okunur → kural uygulanır (bugün iz yoksa hiç uygulanmıyordu) — BAŞ MİMAR değerlendir | ölçüm |
| r-12 | Önbellek: kilit değişince tek borç sırası eski sonucu verir | kilit yazımı ayar satırını değiştirir → önbellek anahtarı (total_changes / data_version) değişir; ayrıca kilit değeri anahtara katılır | kalıcı (kilit değişimi aynı sunucuda) |
| r-13 | İki şirket: bir şirketin kilidi öbürünün kuyruğunu etkiler | kilit şirketin kendi ayarından (store) — ayrı | komşu (şirket testleri) |
| r-14 | Yedek geri yükleme: geri yüklenen veride kilit ayarı ve iz birlikte döner | kuyruk saf işlev, girdi şirketin veri tabanından | komşu |
| r-15 | Devir: 'Ocak tahsilatı girildikten sonra Aralık kilidi' sınıfında devirli ≠ devirsiz | devir gerçek veri 3 tohum × 2 TZ: S-T4-1 sayacı 0, açıklanmamış fark 0 | iş 1 |
| r-16 | v2.5.0 verisi: v2.5.0'da kilit hep yazım anına bağlıydı | v2.5.0 sınıf karşılaştırması; fark yalnız beklenen farklar dosyasındaki sınıflarda (karar numarasıyla) | iş 6 |

### S-SUR-1 = B (POS iadesi — kilitsiz dönem) ve S-KD3-1 = a (kilitli dönem)
| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| p-1 | POS İşlemleri › İade, kısmi, tahsilat bağsız, kilitsiz: iade ayrı borç kalemi (A) | B: iade edilen tahsilat azalır, kapattığı fatura o kadar yeniden açılır, kendi vadesiyle; kararın örneği 3.577,42 / 189,00 / 10,00 → fatura 627,63 açık; 12.11'de gecikmiş 627,63 | kalıcı (örnek AYNEN) |
| p-2 | Aynı, tahsilat faturaya BAĞLI | B: bağlı faturası yeniden açılır | kalıcı |
| p-3 | Tam iade (189,00) | B: tahsilat sıfırlanır, fatura 189 kadar açılır; ayrı kalem yok | kalıcı |
| p-4 | Birden çok kısmi iade, toplamı tahsilatı aşmaz | her biri tahsilatı azaltır; toplam ≤ tahsilat (POS kuralı zaten sınırlar) | kalıcı |
| p-5 | Fatura peşinindeki POS tahsilatının iadesi (POS İşlemleri › İade) | B: peşin azalır, fatura o kadar açılır | ölçüm + kalıcı |
| p-6 | Taksit kartı POS tahsilatının iadesi (kartın geri ödemesi / POS İşlemleri) | ölçülür; kart havuzu zaten azalıyor mu | ölçüm |
| p-7 | Satıştan iade faturası POS İadesi (belgeli iade) | belge iadesi (mal iadesi) — S-SUR-1'in konusu değil; değişmez (ölçülür) | ölçüm |
| p-8 | Kilitli dönem: tahsilat ≤ K, iade > K (S-KD3-1 = a) | iade AYRI kalem (vade = iade günü), kilitli dönem değişmez — tur 1 testi yeşil kalır | kilit-s-kd3-1 (bozulmaz) |
| p-9 | Kilit sonradan konur (iade kilitten ÖNCE yazılmış, ikisinin de tarihi ≤ K) | iade de kilitli dönemin parçası → B (tahsilat azalır) — güncel kilit + tarih | kalıcı ya da ölçüm |
| p-10 | Kilit kaldırılınca (S-KD3-1 sınıfı) | güncel kilit yok → B (fatura açılır) — S-T4-1-K = A ile aynı okuma | ölçüm (kullanıcıya gösterilir) |
| p-11 | İadenin asıl satışı iptal / silinmiş, asıl tahsilat başka cariye taşınmış | eşleşme yoksa iade ayrı kalem (bugünkü) — çift sayım yok | kalıcı |
| p-12 | Kaynaksız (Eski Satış) POS iadesi | asıl tahsilat yok → ayrı kalem (bugünkü) | kalıcı |
| p-13 | Bakiye / toplam değişir | her seçenekte aynı (kalemler toplamı = cari bakiyesi) | kalıcı (değişmez) |
| p-14 | Cari ekstresi / Kasa / banka / defter etkilenir | yalnız tek borç sırasının açık kalem ve gecikmiş görünümü değişir; hareketler aynen | komşu (banka-220 POS, kasa raporları) |
| p-15 | v2.5.0 verisi ve devir planı | v2.5.0 sınıf karşılaştırmasında POS kilitsiz biçimleri 'beklenen fark (S-SUR-1 = B)'; devir planı aynı veride ne taşıyor — ölçülür | iş 2 / 6 |
| p-16 | İki şirket / yedek geri yükleme | eşleşme şirketin kendi pos tablolarından | komşu |

### BM (b) (c) (d) (e)
| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| m-1 | Devir ön denetimi alt defter iletisi 'Kilidi Aç / Yeniden Kilitle' — ekranda yok | ekrandaki adlar ('Kilidi Kaldır' / 'Kilitle'); tarama testi ekranın düğme adlarını kaynaktan okur | kalıcı |
| m-2 | S-KD-2 iletisi (`kural-farki-kilit`) etkin fiş varken 'kilidi geriye alın' der — program reddeder | etkin fiş varken 1. adım 'önce Ters Kaydet'; fiş yokken AYNEN | kalıcı |
| m-3 | Kesilen bağın izi yalnız paranın gittiği faturada | tahsilat hareketinde (cari kartı satırı) ve bağlanan faturanın kartında da kısa not; yazım düzeni; ekran = PDF ekstre | kalıcı + ekran |
| m-4 | Not kilitsiz / kesilmeyen bağda da görünür | yalnız kesilen kısım > 0 iken | kalıcı |
| m-5 | Satış ↔ ödenecek yönü netleşme asimetrisi | iki yön × sınıflar ÖLÇÜLÜR; sayı farkı çıkarsa KODLANMAZ — KULLANICIYA SORULMALI | ölçüm |
