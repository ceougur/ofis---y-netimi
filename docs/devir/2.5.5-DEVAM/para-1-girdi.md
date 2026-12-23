# İŞ EMRİ `para-1` — devir geçmişi, yaş günü, satırı olmayan kalem, durma cümleleri

Amaç: Yıl Sonu Devri ile devredilmiş dosyada müşterinin borç sırası (hangi para hangi taksiti / faturayı kapattı, ne kadarı gecikmiş) hiç devredilmemiş dosyadakiyle AYNI olsun.
Yol: devir, yeni yıla özet satırları yazarken her carinin eski yıl hareketlerini kısa biçimde saklar; yeni yılda gereken caride borç sırası bu geçmişle, AYNI kuyruk koduyla hesaplanır.
Satır numaraları 4dc6c5185 ağacındandır; ZEMİN paketinin birleşiminden sonra birkaç satır kayabilir. K = devrin son günü (31.12.2026). "Kuyruk" = `buildObligations` (`server/lib/obligation-queue.mjs:487`).

## 1. KARARLAR
- S-KD3-3 = a (kullanıcı): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR". Bütün işin tek ölçüsü budur; yeni para kuralı YOKTUR.
- S-255-7 = A (kullanıcı, 23.12.2026, AYNEN: "Hepsinde öneri"): şüpheli müşteride faturanın açığını aşan bağlı tahsilat kilitli dönemde de kilitsizdeki gibi sıradaki borçtan düşer.
- S-T4-1-K = A (kullanıcı): kilitten sonra kurulan bağ, faturanın kilit günündeki AÇIĞI kadarını kapatır; artanı bağsız paradır. Değişmez.
- S168 = B ve S25 (kullanıcı) DEĞİŞMEZ: şüpheli müşteride faturayı düpedüz aşan bağlı tahsilat, kilitli olsun olmasın, bugünkü 409 cümlesiyle reddedilir. S-255-7 yalnız KİLİDİN kestiği kısmı kilitsizle eşitler.
- S-255-8 (eski kararla kapandı): 2.5.3 / 2.5.4 ile devredilmiş şirketin sayısı kendiliğinden DEĞİŞMEZ; Devri Yenile yapılırsa düzelir.
- BM-254-OLU-BAG (BAŞ MİMAR KARARI; dayanak S-KD3-3 = a): geçerliliği kalmamış kayıt (iptal edilmiş belge, silinmiş çek) bağ sayılmaz. Devirden ÖNCE yazılıp sonra iptal edilen yeni yıl iadesi için de geçerlidir.
- BM-255-PARA-YOLU (BAŞ MİMAR KARARI): geçmiş HER devirde yeniden yazılır; satırı olmayan kalem listelerde görünür; ÖNCE ölçüm kapısı. Kart açılışının taksitlere bölünmesi YAPILMAZ (kart açılışı tek satır kalır).
- DEVİR NEDEN DURDU (kullanıcı, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program"): ne oldu (kayıt / cari / tutar / tarih), neden, ne yapmalı, nereye; iç kod ve İngilizce yok; birden çok neden birlikte.

## 2. BUGÜN NASIL
- Devir (`server/lib/devir/devir-worker.mjs:77` `runApplyDry`) yeni yıl kopyasını `pruneNewYear` ile budar (`apply.mjs:494`), `writeOpenings` ile açılışları yazar (`apply.mjs:558`). Açık her borç bir satır olur: `devir-<yıl>-kalem-inv:<fatura>`, `…-kalem-line:<satır>`, şüpheli pay `devir-<yıl>-supheli-<kayıt>:<sıra><f|i.<fatura>|t.<taksit>>`, taksit kartına TEK açılış satırı. Paranın günü, sırası, hangi taksite yazıldığı ve KAPANMIŞ belgeler kaybolur.
- Yeni yılda kuyruk girdisi `server/lib/obligation-input.mjs` `withExtras` (:337) ile kurulur; `withDevir` (`obligation-queue.mjs:376`) devir satırlarından eski hâli TAHMİN eder. `doubtfulBefore` (:1747; 128 / 120 payı) aynı ön geçişi kendisi çağırır (:1753).
- `buildObligations` çağıranlar: `receivable-aging.mjs` 50, 131 · `devir/plan-reader.mjs` 505, 904–927 · `bank/doubtful.mjs` 211 · `routes/accounts.mjs` 209 · `routes/invoices.mjs` 846, 936, 984, 995, 2730.
- Devir satırını VERİ TABANINDAN okuyanlar (kalemin satırı yoksa kalem burada kaybolur): `devir/open-items.mjs` `devirOpenInvoiceItems` (:81; çağıranları `routes/overview.mjs` 211, 388 ve `routes/report-center.mjs` 2088, 2655) · `server/lib/accounts.mjs` `openDueItems` (:2490, `if (!row) continue`), `devirPartials` (:2549) · `receivable-aging.mjs` ~100–135 · `routes/invoices.mjs` `withDevirSide` (:763), `devirStatesOf` (:4115), `devirItemsOf` (:4117).
- ZEMİN paketi `devir_history` tablosunu açmıştır: `account_id`, `year`, `run_id`, `data`, `created_at` (hepsi TEXT NOT NULL; anahtar `account_id, year`) ve üç sınıf listesine koymuştur. Tablo BOŞTUR; bu paket yazar.

### Sınıf tablosu (güncel; "2.5.4'te kapandı" = yeni devirde; kanıt `test/iki-kart-devir-254.test.mjs`)
| No | Yanlış | Durum | Hücre |
|---|---|---|---|
| 1, 3, 4 | taksite yazılmış tahsilat; onunla iade / karşılıksız / silinen taksit | açık → bu paket | P01, P03, P04, P16 |
| 2 | açık görünen taksite tahsilat "ödendi" diye reddedilir | açık → bu paket (3.9) | P02 |
| 5, 10–13 | bağsız para sonradan başka karta / kapanmış belgeye döner | açık → bu paket | P05, P06, P10, P13, P18 |
| 6 | payın kartı | 2.5.4'te KAPANDI (K16, K26–K29) | gerileme |
| 7 | aynı gün vadeli kalemler | 2.5.4'te KAPANDI (K21–K24b); kalan: AYNI GÜN YAZILMIŞ fatura + kart, aynı vade | P07 |
| 8 | payı olmayan devreden faturanın kendi günü, şüphelide | 2.5.4'te KAPANDI (S-254-IKI-SUPHELI = A; K31i) | gerileme: P08 |
| 9 | iki şüpheli kaydın arası | 2.5.4'te KAPANDI (kullanıcı kararı S-254-IKI-SUPHELI = A: carinin bütün günleri KESİNSE devreden kalem kayda KENDİ belge günüyle girer; K31–K31m). 2.5.3 ve öncesiyle devredilmiş dosyada günler kesin değildir, dağılım o sürümdeki gibi kalır (I12) — bu kural (`markOwnDays`'in dönüşü, `holdDay`) geçmişsiz yolda AYNEN durur | gerileme: P17 |
| 14 | fazladan iade satırı | bu adımlarla bugün de TEK satır (ölçüldü) | gerileme: P21 |
| 15 | borcun yaşı | açık → bu paket (3.7) | P22 |
| 21 | karttan ÖNCE alınmış bağsız para, yeni borç kartının taksitlere bölünmemiş kalanını en sona bırakıyor (DEVREDİLMEMİŞ dosyada ve yeni yılda açılan kartta; devirle gelen kart DOĞRU) | açık → bu paket (3.0a) | P41–P46 |
| 22 | Mevcut Borcu Taksitlendir kartının Kayıt Tarihi, kapsadığı borçtan ESKİ yazılmışsa devirden sonra kart Kayıt Tarihi'nde doğmuş sayılır (devredilmemiş dosyada kapsadığı son borcun gününde: `coverForcing`), şüpheli kayıt yanlış kalemi tutar | açık → bu paket (geçmişle okunan caride kart kapsadığı borçlarıyla kurulur; 3.4 (6)) | P47 |
| 19 | ikinci devirde faturasız borcun günü | 2.5.4'te KAPANDI (K30g: 591 gün) | gerileme |
| 20, faturanın numarası, bekleyen POS, iade sınırı | ikinci devir | `para-2` | — |
2.5.3 / 2.5.4 ile devredilmiş dosyada geçmiş yoktur: bu tablodaki bütün eski davranış AYNEN sürer.

## 3. YAPILACAK
**3.0a SIRA DÜZELTMESİ — ilk commit; ölçüm kapısından ve geçmişten bağımsız, dar yolda da yapılır.** Karar (1) = A (kullanıcı; kabul edilen metin kural kitabı EK-2B madde 23, AYNEN): "artan kısım avanstır ve sonra doğan her borç kalemine doğduğu gün aynı sırayla uygulanır" (sıra: vade → belge tarihi → giriş). Bir kartın kalemleri aynı anda doğar; taksitlere bölünmemiş kalanın (`plan-rest`) vadesi kartın kendi günüdür (S91 = A), yani sıranın başıdır. `addInstallments` (`obligation-queue.mjs:873`) ona en büyük `sub`'ı verdiği için bekleyen avans YENİ BORÇ kartında onu en sona bırakır → "Taksitlendirilmemiş Kalan" gecikmiş görünür. Aynı para karttan sonra gelince, Mevcut Borç kartında (`prepay`) ve devirle gelen kartta sıra bugün de doğrudur.
Yapılacak tek şey: kartın kalemlerinin `sub`'ı `s2` sırasıyla verilir (hazırlıkta denendi: `addInstallments`'ın sonunda `[...card.installments].sort(s2)` üzerinden yeniden numara; P41–P46'da devredilmemiş = devredilmiş = elle hesap). Görünen sonuç: böyle kartı olan müşterinin Gecikmiş Borç'u azalabilir, açık taksiti değişebilir; bakiye, defter ve şüpheli toplam değişmez. Komşular: kuyruğu okuyan BÜTÜN testler (ders 10 / 60); beklentisi değişen test varsa adım adım gerekçesi rapora yazılır.
**3.0 ÖLÇÜM KAPISI — önce bu, başka ekran işi yapılmadan.** 3.1–3.4 yazılır, 100 bin satırlık dosyada (`docs/devir/2.5.2-DEVAM/ortam/veri-100k.sh`; ölçüm kilidi `flock -x /root/destek-ortam/olcum.lock`) bugünkü kodla AYNI kopyada ölçülür:
(a) devirden sonra programın açılışından sonraki İLK Cari Listesi: fark < 1 sn; (b) yeni yıl dosyası en çok %10 büyür; (c) devrin toplam süresi yazılır (bugün plan ~20 sn, yazım ~4 sn). (a) ya da (b) tutmazsa DUR: commit et, sayılarla rapor ver, dar yola (Bölüm 13) kendin geçme.
Hazırlıkta aynı veride kaba ölçüldü (1.484 cari, 126.043 satır, dosya 284 MB; yalnız kuyruk, ekran değil): geçmiş HER caride okunursa +8 sn; düz metin 32,6 MB (%11,5, bütçeyi AŞAR), sıkıştırılmış 7,5 MB (metne çevrilince ~10 MB, %3,5). Devir sonrası sırası farklı 107 cari vardı (yalnız onları okumak +1,4 sn, bütçeyi AŞAR); taksitlerin K'deki kapanışları yazılınca (3.2-5) 1 cari kaldı (+0 sn). Bu yüzden sıkıştırma ve 3.2-5 seçenek değil ŞARTTIR.
**3.1 Yeni modül `server/lib/devir/history.mjs`** — geçmişi bilen TEK yer. Dışarı verdiği işlevler: `writeHistory`, `readHistory`, `mergeHistory`, `translateDevir`, `historyMovements`, `historyRows`. Eski yolda yalnız `withDevir` 3.2-5'in verisiyle genişler; veri yoksa çıktısı AYNEN. `joinInvoiceShares`, `keepOnCards`, `foldCardShares`, `markOwnDays` değişmez.
**3.2 Yazma — `writeHistory(store, services, { K, runId, at })`.** `runApplyDry`'ın yeni yıl işleminde, `pruneNewYear`'dan ÖNCE, aynı işlemin içinde girdiyi toplar; `writeOpenings`'ten SONRA satırı yazar (işareti 3.4 (S) için yeni yılın kuyruğu gerekir). Kurallar:
1. Her cari için `batchInputs` / `obligationExtras`'ın ürettiği BİRLEŞİK girdinin tarihi ≤ K olan kısmı: satırlar, faturalar, bağlar, çek olayları ve ters kayıt eşleri, mahsuplar, vade / söz günleri, POS iadeleri, bağ zamanları (`linkTimes`, `linkMoments` — kilit izi olsun olmasın), iadenin asıl faturası. ≤K hareketi olmayan cariye satır yazılmaz. Açık çek / senedin ≤K alış ve veriliş satırının kimliği de yazılır (Ocak'ta karşılıksız çıkınca eşi buradan bulunur).
2. Girdi BİRLEŞİK olduğu için ikinci devirde önceki yılın geçmişi de içindedir. Yazarken carinin eski yıl satırı silinir: cari başına TEK satır (yeni yıl), zincir yok.
3. `option: "sadece-bakiye"` devrinde hiç yazılmaz; eski yılın satırı da silinir.
4. KISA BİÇİM: `data` = okuma işareti (`+` her zaman okunur, `-` yalnız olay olursa) + biçim sürümü (1 rakam) + 5. maddenin kısa JSON'u + `|` + geçmişin `zlib.deflateSync` + base64 metni. Geçmiş metni alan adı taşımayan diziler, tutar tam sayı kuruş, boş alan 0. Açıklama metni, ad, telefon YAZILMAZ (KVKK): yalnız kimlik, belge no, gün, tutar, tür, bağ, taksit.
5. TAKSİT KAPANIŞLARI: carinin her açık devir kartı için, K'deki kuyrukta her taksidin KAPANMIŞ tutarı, TÜRÜYLE: tahsilat, iade, Alacak Yaz, alış (`{ kart: { taksit: [kuruş × 4] } }`; bölünmemiş kalan `rest`). Geçmişi okunmayan caride `withDevir` bununla çalışır: kartın açık parçaları her taksitten kendi kapanışı düşülerek kurulur (en eski vadeden değil) ve devrin tek açılış ödemesi BELLEKTE taksit ve tür başına bağlı satırlara bölünür (`itemId` dolu; artanı bağsız; satırların toplamı açılışa eşit). Kuyruk kapanışın türünü bu satırdan okur: tahsilat `collected`, iade `returned`; Alacak Yaz ve alış ikisine de girmez (devredilmemiş dosyadaki gibi; adlarını `para-3` ekler) → kartın göstergeleri geçmişi okunmayan caride de ikizle aynıdır. Veri tabanındaki açılış TEK satır kalır. Taksiti silinmiş kapanış bağsıza döner.
6. Dönem Kilidi, açılış fişi, bakiye, bütün devir satırları bugünküyle bayt bayt aynıdır; geçmiş yalnız ektir.
**3.3 Okuma — `withExtras` (`obligation-input.mjs:337`) tek giriştir.** Cari 3.4'e göre "gereken" ise dönüş `mergeHistory(canlıGirdi, geçmiş)`:
1. Canlı girdiden ÇIKAR: kimliği `devir-` ile başlayan satırlar, `devirCard` kart satırı, `devirOpening`, `plan-entry:devir-…` ve tarihi ≤ K olan her satır (bekleyen POS izi gibi). Geçmişin satır, fatura, bağ, mahsup, vade kayıtları girer.
2. Yeni yılın bağları asıl belgeye çevrilir: `devir-<yıl>-kalem-inv:…<fatura>` → fatura kimliği, `…-kalem-line:<satır>` → satır kimliği (kimliğin son parçası); mahsubun İKİ tarafı da; arşive başvuran iadenin asıl faturası `archiveReturns.returns`'ten.
3. Kart: bugünkü tutarı (`plans.total`; Mevcut Borç kartında taşıdığı tutar en çok bu kadar), taksitleri bugünkü `plan_items`. Taksiti silinmiş bağ BAĞSIZ sayılır (devirsizdeki gibi).
4. `devirPayments`, `devirDoubtful`, `archiveReturns` boş geçer. Sonuç girdide tek `devir-` kimliği kalmaz → `withDevir` onu AYNEN geri verir. En güçlü ölçü budur: birleşik girdi = hiç devredilmemiş ikizin girdisi.
5. `accountSettleInput` / `batchSettleInput`'ta ZEMİN'in `withoutExpensePairs` çağrısı yerinde kalır; geçmiş de onun süzdüğü satırlardan yazılır.
6. `plan-reader.mjs:904–927`: `queued.invoices` / `queued.offsets` süzgeci `withExtras`'tan ÖNCE uygulanır; sonra kalırsa ikinci devirde geçmişin faturaları süzülüp kaybolur.
7. Bellek: ayrıştırılmış geçmiş, `linkedMemoOf` (`bank/doubtful.mjs:~330`) ile aynı anahtarla (store + `total_changes` + `data_version`) tutulur; işlem içinde bellek yok.
8. Satır var ama okunamıyorsa (bozuk / bilinmeyen sürüm) sessizce eski yola DÖNÜLMEZ: hata, "Carinin devir geçmişi okunamadı (cari “<ad>”). Yönetim › Yıl Sonu Devri'nden Devri Yenile'yi çalıştırın; sürerse destek ekibine yazın." (kod `devir-history-unreadable`, 500).
**3.4 Gereken cari — kesin ölçüt.** Aşağıdakilerden BİRİ varsa geçmiş okunur, hiçbiri yoksa bugünkü yol koşar. Hepsi toplu SQL; cari başına sorgu yok:
- (S) Devir anında yazılan işaret `+`: K+1 günü eski yolun (3.2-5 ile) ve geçmişle koşan kuyruğun AÇIK YÜKÜMLÜLÜK dizisi farklı. Karşılaştırılan: sıra, kalem / taksit kimliği, vade, kalan, şüpheli pay ve fatura durumu (kalan, kapanan). Yükümlülük olmayan alacakta (avans, fazla ödeme) yalnız TOPLAM karşılaştırılır; günü karşılaştırılırsa aynı veride 318 cari boş yere okunur. Kalemin kendi günü de karşılaştırılmaz (yaş 3.7'den gelir).
- (1) Devirle gelen kartın taksitleri (kimlik, sıra, vade, tutar), toplamı ya da durumu geçmişteki kopyasından farklı, ya da kart silinmiş.
- (2) ≤K bir kaleme / taksite / karta K'den sonra bağlanan tutar, onun K'deki kalanından büyük; ya da hedef K'de kapalı.
- (3) ≤K belgeye K'den sonra iade ya da iptal (iptal edilmiş iade dahil).
- (4) K'den sonra Taksit İadesi (karttan para çıkışı), faturaya geri ödeme ya da aslı ≤K olan POS iadesi.
- (5) ≤K çekin / senedin K'den sonra cariye satır yazan olayı (karşılıksız, geri alma).
- (6) Caride K'de açık olan ya da sonradan açılmış şüpheli kayıt.
- (7) Bir tarafı ≤K belge olan Mahsup Et.
- (8) K'den sonra açılmış Mevcut Borç kartı.
- (9) Geçmişinde satıştan / alıştan iade olan caride K'den sonra ters yönde bağsız para (müşteriye ödeme, tedarikçiden tahsilat): iadenin geri ödemesi sayılabilir.
Kaçan müşteri olmadığı P40 hücresiyle gösterilir. Ölçüt P40'ta kaçırırsa kaçan olay listeye eklenir; "hepsini oku"ya dönülmez.
**3.5 Çeviri — `translateDevir(sonuç)`, çağrıldığı tek yer `buildObligations`'ın sonu.** Geçmişle hesaplanan sonuç, okuyucuların bugün beklediği devir biçimine çevrilir:
1. ≤K fatura kalemi: `kind: "entry"`, `invoiceId: ""`, `lineId` ve anahtar `devir-<yıl>-kalem-inv:<fatura>`, `invoices` haritasından çıkar, fatura durumu `DEVIR_SIDE`'a (kalan, kapanan) girer. `kind: "invoice"` bırakılırsa `accounts.mjs` `dueItemOf` kalemi atar.
2. Faturasız kalem: `…-kalem-line:<satır>`; tamamı şüpheliyken o satır yazılmamışsa `devir-…-supheli-…f` satırı. Avans / fazla ödeme devrin net satırıdır.
3. Taksitler `planId` / `itemId` ile AYNEN. `date` ve `day` kalemin KENDİ günü. `offsetShares`, `returnShares`, `closuresOf` anahtarları da çevrilir. Sonuca yeni sayılabilir alan EKLENMEZ (bekçisi `supheli-kuyruk-defter-250`).
4. `doubtfulBefore` da birleşik girdiyi okur; dönüşünün anahtarı `inv:<fatura>` çağıranın (`cutOf`, `bank/doubtful.mjs:305`) aradığı devir anahtarına çevrilir.
**3.6 Satırı olmayan kalem görünür.** 31.12'de kapalıyken yeni yılda yeniden açılan kalemin (kart ileri alındı, bağsız para karta döndü) veri tabanında devir satırı yoktur. Kimliği devrin YAZACAĞI kimliktir. `historyRows(store, ids)` geçmişten salt okunur satır üretir: tutar, kendi günü, vade, açıklama `Devir: <belge no / tür> (gg.aa.yyyy)`. Bölüm 2'deki veri tabanı okuyucuları kendi satırlarına bunları ekler: Açık Faturalar, cari kartı, Vade Takip / zil / takvim / Nakit Akışı, Alacak Yaşlandırma. Her listede satırların toplamı = Gecikmiş + vadesi gelmemiş. "Kapatılacak Fatura" ve Mahsup Et listesine EKLENMEZ (bağ hedefi satır ister; Bölüm 9).
**3.7 Yaş günü.** `receivable-aging.mjs` (:100–131): geçmişi olan HER caride (gereken olsun olmasın) `moves` listesi devir satırlarından değil `historyMovements`'ın verdiği ≤K borç hareketlerinden (tür `debt` / `out`, kaynağı fatura olmayan; aynı sıralama) + yeni yıl satırlarından kurulur; bu carilerde `pieceItems` boştur. Fatura kalemleri bugünkü yoldan. Kuyruk kurulmaz, yalnız geçmiş ayrıştırılır.
**3.8 S-255-7 — kilidin kestiği bağlı tahsilat.** Kilit, bağlı tahsilatın faturayı kapatmasını kilit günündeki açıkla sınırlar; kesilen kısım kuyrukta ödeme kaleminin `lockCut`'ıdır (`obligation-queue.mjs:~1252`) ve bağsız para gibi sıradaki borca gider. `doubtfulBefore` dönüş haritasına `lockCut` özelliği (kesit satırının ödeme kalemininki, kuruş; yoksa 0). `cutOf` (`bank/doubtful.mjs:305`) bağlı fatura payından sonra bu tutarı `view.open` kayıtlarının en eskisinden başlayarak ekler (aynı kayda düşen toplanır; kaydın kalanını aşmaz). Bellek anahtarı değişmez, `doubtful-gl.mjs` değişmez.
Kilitle ilgisi OLMAYAN fazla (tahsilat faturanın açığını düpedüz aşıyor) bugünkü gibi kalır: `routes/accounts.mjs:1245–1252`'nin 409 reddi (`doubtful-normal-exceeds`; S168 = B). O denetim aynı 128 payını okuduğu için kilitli dosyada kesilen kısmı artık kendiliğinden kabul eder; koduna dokunulmaz. Geçmişi olmayan (2.5.3 / 2.5.4 ile devredilmiş) dosyada bugünkü 409 sürer; Devri Yenile'den sonra kabul edilir.
**3.9 Açık taksite tahsilat.** `routes/plans.mjs:~1534` "Seçilen N. taksit ödendi" denetimi, devirle gelen kartta ve carinin geçmişi varsa, kartın tek açılış satırı yerine geçmişteki kart ödemeleriyle (taksitleriyle) + yeni yıl ödemeleriyle kurulan `allocate` sonucunu okur. Yalnız bu denetim; kartın sınırı ve göstergeleri değişmez.
**3.10 Devri Yenile (`renew.mjs`).** (a) Silme listesine (:528–536) `devir_history` (sütun adı `run_id`; eski çalışmanınki); yeni çalışmanın satırları `vat_invoice_openings` örneğindeki gibi (:584) `n.` şemasından kopyalanır. (b) `LIVE_BOND.cheque_events` (:208): karşılıksız çıkmış çekin bağı da canlı bağ sayılmaz (devirsizde o faturanın iptali geçer). (c) Canlıda İPTAL edilmiş, tarihi > K olan iade oturumun kaynağında da iptal sayılır: oturum açılırken taban ve oturum kopyasının İKİSİNDE de aynı belge iptal edilmiş duruma getirilir (iptalin defter / stok etkisiyle, programın kendi iptal işleviyle; fark `sessionDiff`'e düşmez). Fatura oturumda İptal Et / Düzenle ile açılır, Bitir tamamlanır. (d) Oturumda elle açılmış, Kayıt Tarihi > K olan taksit kartı `yenile-k-sonrasi` nedenine girer (bugün sessizce yeni yıla geçiyor; :175'teki `NEVER_PRUNED` atlaması kart için kayıt gününe bakar). (e) `on-denetim` ya da `degismez` ile duran Yenile'de `brokenReturns` (:336) yine okunur ve `ayrinti.ek`'e konur; `routes/devir.mjs:1572` ek nedenleri de yazar → KDV nedeni ile "Yeni Yılda İadesi Olan Fatura Değişmiş" AYNI listede. (f) Yenile, yeni yıla taşıdığı iadelerin "hangi taksiti kapattı" kaydını yeni yılın kuyruğuyla YENİDEN kurar (2.5.4 ile devredilmiş dosyada yanlış yazılmış kayıt da düzelir). Yapılamıyorsa DUR değil: nedenini rapora yaz, sınır olarak kullanıcıya gösterilir.
**3.11 Durma cümleleri** (`server/lib/devir/iletiler.mjs`; `iletiDenetimi` geçer):
| Yer | Önce | Sonra |
|---|---|---|
| `taksit-tahsilati` :1011 | Oturumda bu kartı küçülten düzeltmeyi (iade / iptal) yapmadan öbür Aralık kayıtlarını düzeltin · Bu iadeyi ya da iptali yeni yılda girin | Oturumda bu kartın taksitlerini azaltan düzeltmeyi (iade, iptal, taksitleri yeniden dağıtma, kartı silme) yapmadan öbür Aralık kayıtlarını düzeltin · Bu düzeltmeyi yeni yılda girin |
| aynı neden, açık oturum :1121 | bu kartı küçülten düzeltmeyi (iade / iptal) geri alın | bu kartın taksitlerini azaltan düzeltmeyi (iade, iptal, taksitleri yeniden dağıtma, kartı silme) geri alın |
| `YENILE_ACIK_ADIMLAR`'ın `OTURUMA_DON` ile başlayan her nedeni | (kilitten söz etmez; Bitir kilidi geri koyduğu için ilk düzeltme reddedilir) | ilk adımdan sonra yeni adım: "Dönem Kilidi yeniden 31.12.2026 gününde duruyor; şeritteki Dönem Kilidi'nden onu düzelteceğiniz günden bir gün öncesine alın" (gün = K) |
| `tasinan-kalem` :990 | Düzeltme yeni yıla taşınan açık çek / senet kümesini değiştiriyor | Düzeltme yeni yıla taşınan kaydı değiştiriyor: “ABC Ltd” carisinin 15.03.2027 vadeli 5.000,00 TL çeki (no 123456) · şüphelide: “ABC Ltd” carisinin 10.12.2026 tarihli 900,00 TL şüpheli alacağı. En çok 5 kayıt, sonra "ve N kayıt daha". `renew.mjs:388–410` kümelerin FARKINI (cari, no, gün, tutar) verir |
| `degismez`, şüpheli toplamı bozuk (oturumda şüphelideki fatura iptal / iade edilmiş) | Devir Denetimi Tutmadı … maddesi 1 kayıtta tutmadı … destek ekibine iletin | başlık "Şüphelideki Tutar Borçtan Büyük Kaldı"; ne oldu: "“Z4 Şüpheli İptal”: FIS2026000000004 (950,00 TL) iptal edildi; carinin borcu 410,00 TL, şüphelideki 1.000,00 TL"; neden: "Şüpheliye alınan tutar carinin borcundan büyük olamaz"; ne yapmalı: "Oturumu Vazgeç ile kapatın; yeni yılda önce şüpheli alacağı azaltın, sonra bu faturanın iadesini girin". İadede "950,00 TL fatura için 500,00 TL iade yazıldı" |
Öbür `degismez` nedenleri AYNEN. `server/lib/period.mjs:53` cümlesi `kucuk-e` paketinindir, DOKUNMA.

## 4. DOKUNULMAZ
Bakiye, mizan, açılış fişi, devrin yazdığı satırlar, kart açılışının TEK satır oluşu, tahsilat sınırı, kilit kuralları, geçmişsiz dosyanın bütün sayıları ve kuyruğun kapama sırası (ikisinde de TEK istisna 3.0a'nın kartları), defter kuralı sürümü, `package.json`, `ci.yml`, kılavuz. `routes/invoices.mjs:984` (`settledFor`) ve `:2730` (`repairScreen`) ek girdi okumaz: kart yazma kuralıdır, AYNEN.

## 5. KABUL HÜCRELERİ
Her hücre iki dosyada koşar: hiç devredilmemiş ikiz ve 05.01.2027'de devredilmiş. İkizde Dönem Kilidi 05.01.2027'de 31.12.2026'ya konur (S11 ve S-255-7 kilide bağlıdır). Vadesi yazılmayan faturanın vadesi belge günüdür. İkisi de elle hesaba eşit olur. Biçim: Gecikmiş 20.01 / 20.02 · kart kalanları taksit taksit (TL). "Kart 3×300 (01.02)" = üç aylık taksit, ilk vade 01.02.2027. Aralık günleri 2026, Ocak 2027.
| No | Adımlar | Beklenen | Yanlış kod ne verir |
|---|---|---|---|
| P01 | 01.12 kart 3×300 (01.02); 10.12 üçüncü taksite 300 | 0/300 · 300,300,0 | bugün 0/0 · 0,300,300 |
| P02 | P01 + 10.01 birinci taksite 300 | kabul; 0/0 · 0,300,0 | 409 "Seçilen 1. taksit ödendi" |
| P03 | kart 3×300 (10.01); 10.12 üçüncüye 200; 08.01 birinciye 300; 12.01 Taksit İadesi 100 | 0/300 · 0,300,200 | 0/200 · 0,200,300 |
| P04 | aynı kart (10.01), taksite yazılmış tahsilat yok; 10.12 bağsız 300; 08.01 ikinciye 300; 12.01 Taksit İadesi 100 | 0/100 · 0,100,300 | 100/100 · 100,0,300 |
| P05 | 01.12 kart 300 (10.01); 05.12 fatura 200 (vade 15.01); 20.12 bağsız 300; 06.01 kart 01.03'e yeniden dağıtılır | 0/0 · kart 200 | 200/200 · 0 |
| P06 | 01.11 kart 200 (10.01); 05.11 kart 300 (01.02); 10.11 bağsız 350; 20.11 kart 400 (15.01); 06.01 ilk kart 01.03'e | 400/400 · 150 / 0 / 400 | 400/550 · 0 / 150 / 400 |
| P07 | 01.11 AYNI GÜN sırayla fatura 300, kart 300, kart 300 (üçü de vade 15.01); 28.12 şüpheli 350; 12.01 bağsız 200 | 550/550 · 300 / 300 | kart 100 / 300 |
| P08 | 20.11 fatura 200 (10.01); 01.12 kart 300 (05.01); 28.12 şüpheli 170; 06.01 kart 01.03'e | 30/30 · 300 | 200/200 |
| P10 | 01.11 kart 200 (15.12), 10.12 karttan 200; 05.11 kart 2×150 (10.01); 20.12 fatura 150 (12.01); 28.12 bağsız 100; 06.01 ikinci kart tek taksit 01.03; 08.01 ikinci karttan 250 | 50/50 · 0 / 50 | 100/100 · 0 / 0 |
| P12 | 01.12 kart 3×300 (10.01); 10.12 üçüncü taksite 300; 28.12 şüpheli 300; 08.01 şüpheliden çıkarılır | 300/600 · 300,300,0 | 0/300 · 0,300,300 |
| P13 | 10.11 fatura 300 (10.12), 12.12 bağsız 300; 15.12 Borç Yaz 200; 16.12 fatura 300 (08.01), 05.01 ona bağlı 200 (devirden önce yazılır); 17.12 kart 3×100 (10.01), 20.12 ikinciye 100; 09.01 bağsız 250 | 150/150 · 100,0,100 | 50/150 · 0,100,100 |
| P16 | 01.11 taksitli fatura 600, 2×300 (10.01); 10.12 ikinci taksite 200; 12.01 satıştan iade 300 | 0/100 · 0,100 | yalnız okuması değişen kod 100/100 (iade kapattığı taksiti yazarken eski yolu okur) |
| P17 | 01.12 fatura 300 (05.01); 10.12 şüpheli 300; 15.12 fatura 200 (12.01); 28.12 şüpheli 100; 08.01 bağsız 300 | 100/100 | yanlış kaydı düşen 0 ya da 200 (bugün doğru: gerileme) |
| P18 | 10.11 fatura 300 (10.12), 12.12 bağsız 300; 16.12 kart 2×150 (10.01); 06.01 o faturaya satıştan iade 100 | 50/200 · 50,150 | iadeyi yok sayan 150/300 (bugün doğru: gerileme) |
| P21 | 01.12 fatura 600; 03.01 bağlı 200; devir; 12.01 satıştan iade 100 | Açık Faturalar'da TEK satır, 300 | fazladan "Borç (Satıştan İade)" satırı (bugün doğru: gerileme) |
| P22 | 10.11.2026 Borç Yaz 300 | Alacak Yaşlandırma 20.01'de 71 gün | devrin gününden sayan 19 |
| P23 | P05, P06, P10 devredilmiş dosyada 20.02 | Cari Listesi Gecikmiş = cari kartı = Vade Takip = Alacak Yaşlandırma = Açık Faturalar + taksitler | satırsız kalemi atlayan liste 200 / 150 eksik |
| P24 | 01.10 fatura A 1.000; 02.10 fatura B 500; 05.10 A'ya iade 400; 06.10 şüpheli 1.100; 05.01 A'ya bağlı 800, SONRA kilit 31.12 (ikinci koşu: önce kilit, sonra tahsilat) | iki sırada da kabul; bakiye 300; 120 = 0, 128 = 300; Mutabakat yeşil | bugün ilk sırada −200 / 500 ve kırmızı, ikinci sırada 409; kilitsiz 0 / 300 (koşuldu) |
| P25 | 01.10 fatura A 500; 02.10 fatura B 1.000; 05.10 B'ye iade 400; 06.10 şüpheli 500; 05.01 B'ye bağlı 300, sonra kilit 31.12. İkinci veri: bağlı 800; bu veri ayrıca devredilir, tahsilat devirden ÖNCE ve SONRA yazılarak | 300'de 120 = 300, 128 = 500; 800'de 0 / 300; devir iki sırada da BİTER | bütün tahsilatı şüpheliden düşen kod 300'de 600 / 200; bugün 800'de −200 / 500 ve devirden önce yazılınca devir 'Devir Denetimi Tutmadı' ile durur (koşuldu) |
| P25b | 01.10 fatura A 500; 02.10 fatura B 600; şüpheli 500; 05.01 B'ye bağlı 800 (iade yok), kilitli ve kilitsiz | ikisinde de 409, cümle bugünkü: "… Tutarı 600,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın." | fazlayı kilit aramadan şüpheliden düşen kod KABUL eder |
| P26 | "Yalnız Bakiye" seçeneğiyle devir | `devir_history` 0 satır; sayılar bugünküyle aynı | taşınmayan kalemler geri gelir, borç iki kat |
| P27 | v2.5.4 etiketinin GERÇEK koduyla devredilmiş dosya, bu kodla açılır (2.5.3 ve öncesiyle hiç devir yapılmadı — kullanıcı 23.12.2026) | bütün listeler o sürümdekiyle AYNI; geçmiş 0 satır | sayı kendiliğinden değişir |
| P28 | P27 + Devri Yenile (düzeltmesiz) | P01 = 0/300 · 300,300,0; geçmiş 1 satır / cari, `run_id` yeni | eski çalışmanın satırı kalır (2 satır) |
| P29 | P01 devredildikten sonra Devri Yenile iki kez | sayılar aynı, satır sayısı aynı | borç iki kat |
| P30 | 01.12 kart 2×300 (10.01); 28.12 alınan 300'lük çek; 12.01 karşılıksız | S11 (kilitli Aralık'ın kapanışı değişmez, karşılıksız tutar AYRI borçtur): 300/600 · 0,300 (bakiye 600; ikizde ve devirlide ölçüldü) | çeki hiç alınmamış sayan (S11'i atlayan) kart 300,300; eşini bulamayıp kapanışı da geri açan 600/900 |
| P31 | devrin yazımı ortasında kesilir (`test.kes`) | canlı dosya ve arşiv değişmemiş, geçmiş yok | yarım geçmiş |
| P32 | bozuk `data` (testte elle) | 3.3-8'deki hata cümlesi | sessizce eski sayı |
| P38 | 01.12 kart 3×300 (01.02), 10.12 üçüncü taksite 300; devir; başka olay yok | işaret `-`, geçmiş OKUNMAZ (okuma sayacı 0), sayılar P01'deki gibi | 3.2-5'i yazmayan kod işareti `+` yapar (sayı doğru, hız bozuk) |
| P33 | Devri Yenile: yeni yılda iptal edilmiş, devirden önce yazılmış 07.01 iadesi (210); oturumda 840'lık fatura iptal; Bitir | tamamlanır; bakiye 840 azalır | "Düzeltme Yeni Yıla Dokunuyor" |
| P34 | Yenile: faturaya bağlı 300'lük çek yeni yılda karşılıksız; oturumda o fatura iptal | tamamlanır | `yenile-cakisma` ile durur |
| P35 | Yenile: oturumda Kayıt Tarihi 10.01.2027 olan kart 300 | "k-sonrasi" nedeniyle durur, kart adıyla | kart yeni yıla geçer, borç +300 |
| P36 | Yenile: KDV mahsubu nedeni + yeni yılda iadesi olan fatura iptal edilmiş | iki neden aynı listede | ikincisi ancak sonraki Bitir'de |
| P37 | Yenile: 3.11'in her satırı | cümle "Sonra" sütunundaki gibi; cari, tutar, tarih dolu | eski cümle |
| P41 | 05.12 bağsız 250; 20.12 kart 600 = 300 (10.04) + 150 (10.05) + 150 bölünmemiş; 21.12 şüpheli 280; 01.02 bağsız 100 | 0/0 · 20.02'de 100,150; 12.05'te Gecikmiş 70 (3.0a) | bugün devredilmemiş dosyada 50,150 |
| P42 | P41'in yalnız 05.12 ve 20.12 adımları | 0/0 · 200,150 | bugün devredilmemiş dosyada 150/150 · 50,150 |
| P42b | P42, para 21.12'de (karttan SONRA) | P42 ile AYNI | paranın geliş sırasına göre değişen sayı (bugün doğru: gerileme) |
| P43 | P41 + 08.01 Borç Yaz 320 (vade 10.02) | 0/220 · 200,150 | bugün devredilmemiş dosyada 0/320 · 50,150 |
| P44 | P43, şüpheli yok | 0/220 · 200,150 | bugün devredilmemiş dosyada 150/370 · 50,150 |
| P45 | 05.12 bağsız 350; 08.12 kart 100 (10.02); sonra P43'ün kartı, şüphelisi, Borç'u, 01.02 tahsilatı | 0/220 · ilk kart 0; ikinci 200,150 | bugün devredilmemiş dosyada 0/320 · 50,150 |
| P46 | 01.12 kart 150 (10.02) + 75 (10.03) + 75 bölünmemiş; 03.12 bağsız 340; 08.12 kart 50 (10.03) + 25 (10.04) + 25 bölünmemiş; 21.12 şüpheli 60 | 0/0 · ilk kart 0; ikinci 35,25 | bugün devredilmemiş dosyada 10,25 |
| P47 | 01.12 fatura 100 (20.01); 07.12 şüpheli 60; 08.12 fatura 200 (12.01); 09.12 Mevcut Borcu Taksitlendir 300, Kayıt Tarihi 05.12, 2 taksit (15.02, 15.03); 10.12 fatura 90 (08.01) | 30/180 · 150,150 | bugün devirli dosyada 90/180 |
| P40 | Rastgele ikiz: 8 tohum, tohum başına 60–90 cari (kart, taksite bağlı / bağsız tahsilat, iade, şüpheli, çek, mahsup, kart değiştirme) | (a) devirli = ikiz, fark 0; (b) "hepsini oku" = "gerekirse oku", fark 0; (c) birleşik girdi = ikizin girdisi | ölçütü dar kod (b)'de, çevirisi eksik kod (a)'da düşer |
"Hangi yanlış kod P01'i geçerdi?" Parayı en geç taksite koyan kod: P03 ve P13 onu düşürür. P24'ü "128'i en çok bakiye kadar tutan" ya da bütün tahsilatı şüpheliden düşen kod geçerdi: P25'in 300'lük verisi ve P25b düşürür.

### 5b. Yaşayan mutantların hücreleri (yalnız test; program değişmez; yalnız geçmişsiz yol)
Her biri mutantla KIRMIZI, asıl kodla yeşil görülür. İlk beş satır `withDevir`'e elle kurulmuş girdidir; iki sütunun sayıları hazırlıkta asıl kodda ve mutantta KOŞULDU. Son iki satır koşulmadı.
| Mutant (bozulan ifade) | Girdi | Beklenen · mutant |
|---|---|---|
| `havuz-biri-yeter` (`every(sourceId)` → `some`) | net 300; kart A 300 (01.02; payı 200), kart B 300, ödenmiş 100 (01.03; payı 100); pay 100 A'nın taksitine (kartı yazılı), pay 100 silinmiş taksite (kartı yazısız) | ikinci pay satırı 0, B açılışı 100 · 100 ve 200 |
| `fold-vade-satirdan`, `fold-vade-yok`, `fold-sira-ters` | kart A 150 (tek taksit); silinmiş iki taksitin payı 100 + 100, Vade Tarihleri 01.03 ve 01.02, satır günleri aynı | 01.03'ün payı 0, 01.02'ninki 100 · tersi |
| `hareket-gunu-yok` | faturasız pay, açıklaması "… · Kalem 10.11.2026)", Vade Tarihi 20.02.2027 | satırın kendi günü 2026-11-10 · 2027-02-20 |
| `fatura-payi-gunu-tasinmaz` (`share \|\| line.devirLead` → `share`) | kalem "Devir: F1 (01.12.2026)" 100 + payı 200, ikisi 10.02 vadeli | payın günü 2026-12-01 · boş |
| `en-eskiden-konur` | kart A 100 (01.02) + 100 (01.03); silinmiş taksitin payı 100, kartı yazılı | pay 01.03 taksitinin yerinde · 01.02 |
| `vadeye-bakilmaz` (`cardOrder`'da vade koşulu; beklenen devredilmemiş dosyada koşuldu) | devredilmiş dosya, `devir_history` satırı testte silinir (2.5.4'ün dosyası): AYNI GÜN sırayla fatura 300 (15.01), kart A 300 (15.01), kart B 300 (10.01); şüpheli 450; 06.01 kart B 15.02'ye; 08.01 bağsız 300 | kartlar 300 / 300 (fatura kapanır) · 0 / 300 |
| `d5-bos` (`let capped = trimless(prepaid)` → `null`, :771) | el hesabıyla kurulamadı: Mevcut Borç kartı + avansla kapanmış pay + kilitten sonra bağlı tahsilat üreten tohumlu aramayla (en çok 20.000 girdi) asıl ↔ mutant farkı veren EN KÜÇÜK girdi bulunur, beklenen elle yazılır | bulunamazsa raporda "20.000 girdide fark yok" yazılır, iş uzatılmaz |

## 6. TESTLER
- Yeni: `test/kart-avans-sirasi-255.test.mjs` (P41–P46; 3.0a'nın ilk commit'iyle), `test/devir-gecmis-255.test.mjs` (P01–P32, P47), `test/devir-gecmis-rastgele-255.test.mjs` (P40; tohumlu), `test/devir-yenile-cumle-255.test.mjs` (P33–P37), `test/devir-eski-yol-mutant-255.test.mjs` (5b). Eski kodda P01–P07, P10, P12, P13, P16, P24, P25'in devirden önceki koşusu, P33–P37, P47 ve devredilmemiş dosyada P41, P42, P43–P46 KIRMIZI görülür ve nedeni okunur; P08, P17, P18, P21, P22, P26, P27, P42b ve devirli dosyada P41–P46 gerileme bekçisidir.
- Beklentisi değişen (dayanak S-KD3-3 = a): `test/iki-kart-devir-254.test.mjs` K31j (`bilinenSinir` işareti ve açıklaması silinir, hücre öbürleri gibi devredilmemiş dosyayla karşılaştırılır); `test/devir-p345e-matris-253.test.mjs` `ACIK_FARK` (:492; M45, P01), `ACIK_OZET` (:505), `KODLAR_2028` (:887) → boş; "BİLİNEN FARK" cümleleri kalkar. Bunun dışında bir beklenti değişecekse DUR ve rapor et.
- Dar liste (sırayla): yeni dört dosya; `devir-p345e-matris-253`, `iki-kart-devir-254`, `d1-supheli-sinif-254`, `d1-supheli-fatura-devir-254`, `d1b-ocak-iadesi-devir-254`, `d1-ocak-tahsilati-devir-254`, `d2-yenile-durak-254`, `d2-yenile-iadeli-fatura-254`, `devir-d4a11-yaslandirma`, `devir-p4a-yaslandirma-253`, `devir-d4a7-yenile-okuyucu`, `supheli-kuyruk-defter-250`, `supheli-degersiz-hiz-m2t2-251`; sonra `npm run test:mutabakat` ve `npm run test:guvenilirlik` (kısa biçim), `npm run test:kahin-cari`, `npm run test:kahin-defter`; `lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci`.

## 7. KOMŞULAR
`git grep -lE "waitJob|devir/uygula" -- test` → 35 dosya · `git grep -lE "DEVIR_TABLE_CLASSES|APPLY_RULES|LATEST_VERSION" -- test` (tablo sınıfı) · `git grep -l "doubtfulBefore\|linkedShares\|doubtful-normal-exceeds" -- test` (3.8; `tyk-api-250` S81 ve `kasa-acilis-once-250` S56 AYNEN yeşil) · `git grep -l "iletiDenetimi\|YENILE_ACIK" -- test` (3.11). Listeden devirli ve şüpheli olanlar koşulur; tam `npm test`'i tur sonunda ana oturum koşar.

## 8. KILAVUZA GİRECEK CÜMLE
"Devirden sonra bir müşterinin borcu eski sürümde farklı görünüyorsa Yönetim › Yıl Sonu Devri › Devri Yenile düzeltir." Görüntüsü değişen ekran yok; yalnız sayılar ve durma cümleleri.

## 9. BİLİNEN SINIRLAR
- 31.12'de kapanmış, yeni yılda yeniden açılan fatura "Kapatılacak Fatura"da ve Mahsup Et'te seçilemez; para bağsız girilince aynı sonuca gider.
- Devirden sonra iptal edilen Ocak iadesinin tutarı karta kendiliğinden dönmez (kart 500 + açık 100, bakiye 600 doğru); elle Mahsup Et.
- Eski kodla yazılmış iadenin "hangi taksiti kapattı" kaydı kendiliğinden düzelmez; Devri Yenile yeniden kurar (3.10 f). 2.5.3 / 2.5.4 ile devredilmiş dosya Devri Yenile'ye kadar eski sayıyı gösterir; kilitli Ocak varsa 'Kural Değişikliği Farkı' uyarısı görünür.
- Aralık'ta tam kapanmış, açığından fazla bağlı tahsilatı ve iadesi olan faturada devir 'Devir Denetimi Tutmadı' ile durabilir (devirsizde de aynı hesap; nadir). Kilitle bölünen ödemenin başka bir köşesi 630 rastgele müşteride 1 kez görüldü, nedeni ÇÖZÜLMEDİ; karşılaşılırsa rapora yazılır, kovalanmaz.
- Devreden taksit kartında "Açılış (devir) ₺0,00" satırı görünür (2.5.2'den beri).

## 10. DOSYA ALANI
Yeni `server/lib/devir/history.mjs`. Değişen: `obligation-input.mjs` (ZEMİN'den sonra yalnız bu paket), `obligation-queue.mjs` (yalnız `buildObligations` sonu ve `doubtfulBefore`), `receivable-aging.mjs` (go-sunucu'dan sonra), `accounts.mjs` ve `routes/accounts.mjs` (go-sunucu → fatura-1 → bu paket), `bank/doubtful.mjs` (yalnız `cutOf`; go-sunucu'dan sonra, fatura-2'den önce), `devir/{devir-worker,apply,plan-reader,renew,open-items,iletiler}.mjs`, `routes/devir.mjs`, `routes/invoices.mjs` (yalnız `withDevirSide`, `devirStatesOf`), `routes/overview.mjs` ve `routes/report-center.mjs` (yalnız `devirOpenInvoiceItems` çağrısı değişirse), `routes/plans.mjs` (yalnız 3.9; `para-3` bundan sonra). Ekran dosyası, `period.mjs`, `migrations.mjs` YOK.

## 11. HIZ
3.0'ın bütçesi. Ayrıca: gereken cari ölçütü en çok 10 toplu sorgu; Alacak Yaşlandırma, Açık Faturalar, Vade Takip, tek cari kartı ve Cari Listesi (ilk ve ikinci açılış) önce / sonra aynı kopyada. Saniye düzeyinde kötüleşen birleşmez; milisaniye farkı yalnız yazılır. Olay döngüsünün en uzun duruşu da yazılır.

## 12. SIRA (her parça commit + kendi yedek dalı)
0) 3.0a + P41–P46 (ayrı commit) · 1) 3.1–3.4 + P40'ın (b) ve (c)'si → ÖLÇÜM KAPISI (sonuç yazılmadan devam yok) · 2) 3.5–3.6 + P01–P23 · 3) 3.7, 3.9 · 4) 3.8 · 5) 3.10–3.11 · 6) 5b · 7) matris beklentileri ve komşular. DÖNGÜ FRENİ: bu paket TEK turdur; tur sonunda ana oturum tam test koşar; aile başına en çok iki tur.

## 13. DAR YOL — yalnız ölçüm kapısı tutmazsa ve ana oturum "dar yol" derse
Tek kural: "taksite yazılmış tahsilat taksitiyle taşınır" (sınıf 1–4).
1. `writeHistory` yalnız 3.2-5'in kısa JSON'unu yazar, içinde yalnız K'de o taksite BAĞLI net tahsilat (kuyruğun bütün kapanışı değil); geçmişin metni yazılmaz; işaret `d`.
2. `withDevir` 3.2-5'teki gibi: bağlı tutar KENDİ taksitinden düşülür, açılış bellekte taksit başına bölünür, kalan ödeme bugünkü gibi en eski vadeden. Taksit silinmişse tutar bağsıza döner. Verisi olmayan kartta AYNEN. Devir planı (`plan-reader.mjs`) aynı tutarları alır.
3. 3.9 aynı veriyle çalışır; 3.7, 3.8, 3.10, 3.11 ve 5b AYNEN yapılır. 3.3'ün birleştirmesi, 3.4, 3.5, 3.6 YAPILMAZ.
4. Hücreler: P01–P04, P12, P16, P24–P37. P05–P08, P10, P13, P23, P40 ile sınıf 5, 7, 8, 10–14 BİLİNEN SINIR olur; 3.0a ve P41–P46 dar yolda da AYNEN yapılır; matris testinde yalnız P01 satırı kapanır, M45 ve `KODLAR_2028` kalır.
