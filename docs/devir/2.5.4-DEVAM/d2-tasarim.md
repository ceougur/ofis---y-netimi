# 2.5.4 D2 — HAZIRLIK NOTU (yalnız okuma; kod: son3 = 1b62dd023)

Hiçbir program / test / betik koşulmadı. "Üretilmiş" denen yerler dk-msuxc raporundan (dal claude/ajan-253-dk-msuxc, a3 / a4 / a5 / a6); gerisi koddan okuma.
Kısaltma: renew = server/lib/devir/renew.mjs, plans = server/routes/plans.mjs, K = devrin kesim günü. Taban = oturum açılırken alınan geçen yıl kopyası.

## 1. KÖK NEDEN

### S2 — taksitli faturanın iadesi Bitir'i hep durduruyor
- Karşılaştırma: `sameRow` (renew:172), çağıran döngü renew:234-270. 'Devrin değiştirdiği alanlar' listesi `DEVIR_TOUCHED` (renew:57); plans için yalnız `devir_run`, `devir_open_minor`.
- Devir, yeni yılda kalan taksit kartının `invoice_id` bağını boşaltır (plan.mjs:751-758 karar; apply.mjs:780-789 yazım; :791-796 arşiv başvurusu). Liste bunu bilmiyor → tabandaki dolu bağ ≠ yeni yıldaki boş bağ → "iki yerde değişti" (renew:261-262, stop :271).
- İade bağı DEĞİŞTİRMEZ; kartın toplamını küçültür (`shrinkPlan` plans:917-926 → `cutPlan` :899-911: `plans.total / updated_by / updated_at` + `plan_items`). Satır 'değişen' olunca karşılaştırma başlar ve devrin boşalttığı bağa takılır.
- Demek ki yalnız iade değil, faturadan gelen kartın plans SATIRINA dokunan her düzeltme takılır: ad / not, cari taşıma, elle kapama, fatura iptali (`removeForInvoice` :2273-2293, `closeForInvoice` :2297-2309).

### S3 — oturumda girilip silinen Ocak kaydı
- Sayım renew:95-101: taban ya da oturum satırının tarihi > K ise 'geç'. Satırın iptal / silinmiş olduğuna BAKILMAZ. Durak: server/lib/devir/devir-worker.mjs runRenewDry (`diff.kSonrasi.length`).
- Kasa satırı silinince para satırı gider ama işlem başlığı `fin_events`'te `cancelled` olarak ve Ocak tarihiyle KALIR (server/lib/bank/event-copy.mjs:73-81). İz tabanda yok, oturumda var → 'eklenen, geç'.
- Raporun "kök neden araştırılmadı" dediği yer budur; koddan okundu, betiği yeniden koşulmadı.

### Küçükler
- **Kilit geri konmamış:** oturum kilidi PUT period-lock ile değişir (server/routes/ledger.mjs:833-894); Bitir onu geri koymaz. Yeni arşiv yine K'de kilitlenir (apply.mjs:295-333) → arşiv etkilenmez; açık kilit yalnız saklanan oturum kaynağında kalır.
- **30.12 POS, valör Ocak:** `pos_items` tarihi `value_date` (server/lib/devir/plan-reader.mjs:69) → ≤K satışın kalemi 'K sonrası' sayılır. Bugün valörü geçmişse Ocak gün fişi de yazılır (server/lib/bank/pos.mjs:893-950).
- **Başka pencereden kilit isteği (D-1):** istek `await snapshots.cancel()` (ledger.mjs:854) beklerken Bitir oturum örneğini kapatır (server/routes/devir.mjs:1466). Uyanınca sonraki satırlar kapalı dosyaya gider → `ERR_INVALID_STATE` → genel 500.
- **Kapanış:** server/app.mjs close() :1681-1683 `children` ve `archiveChildren`'ı kapatır; `renewChildren` (:978) unutulmuş.

## 2. EN KÜÇÜK DÜZELTME

### S2
1. renew:57 → `plans: ["devir_run", "devir_open_minor", "invoice_id"]`.
2. **Bağ dirilir mi? BUGÜNKÜ KODDA HAYIR.** `compare` hem karşılaştırmanın (:261) hem yazmanın (`set`, :265) listesidir; alan ikisinden birden çıkar, yeni yıldaki boş bağ boş kalır. Planın "yalnız ekleme bağı diriltir" uyarısı bu kodda DOĞRU DEĞİL.
   Dirilme ancak düzeltmeyi yapan kişi yazma listesini `cols`'tan kurarsa olur; o durumda bağlar adımı (:333-348) onu kullanıcının bağı sanıp korur (`korunanBag`), yani KALICI olur. Kabul hücresi 2 bunu tutar.
3. **Tek satır YETMEZ — silinen taksit.** İade bir taksiti tümüyle bitirirse satır SİLİNİR (`cutPlan`: `amount <= 0.005 && !linked` → DELETE plan_items, plans:904). Yenileme silinenleri yeni yılda BIRAKIR (renew:268). Bugün durak bunu örtüyor; durak kalkınca kart toplamı 500 iken altında 2 × 500 taksit kalır.
   Taksitler ekranda ve borç sırası girdisinde okunur (server/lib/obligation-input.mjs:126, :181) → yanlış vade / gecikme. Yenileme denetimi (renew:372-413) ve `plans:totals` (server/lib/integrity.mjs:625-640) taksit satırlarının toplamına bakmıyor.
   Düzeltme: YALNIZ `plan_items` için silinen satır, (a) yeni yıldaki hâli tabandakiyle aynıysa ve (b) yeni yılda ona bağlı tahsilat (`plan_entries.item_id`) yoksa SİLİNİR; değilse mevcut 'iki-yerde' durağı.
   Taksit yeniden dağıtımı (`replaceItems` plans:812-819: hepsini siler, yeni kimlikle yazar) da aynı yoldan düzelir.
   (b) için dikkat: devirden önce de var olan tahsilat bağı ile yeni yılda konan bağ ayrılmalı; devrin / oturumun kendi bağı durağa yol açmamalı.
4. DEĞİŞMEZ: öbür D sınıfı kartların (cari, ürün, banka) 'silinen yeni yılda kalır' kuralı; gerçek iki-yerde durağı; plan.mjs / apply.mjs; devrin kendisi.

### Aynı sınıfta başka alan / tablo
- Devrin, birleştirme döngüsüne giren tablolarda yazdığı alanlar tarandı: plans (`devir_run`, `devir_open_minor` apply:684, 696; `invoice_id` 9. adım), `bank_accounts.opening_date` (:621), `doubtful_receivables` (:750), `cheque_collections` (:739). Listede eksik TEK alan `plans.invoice_id`.
- Fatura iptali: aynı durak, aynı düzeltmeyle açılır (bağ '' olur, yeni yılda zaten '').
- Kart taşıma (plans:1247): aynı.
- Kapsayan Mevcut Borç kartı: `invoice_id` zaten boş → bu durağa TAKILMAZ; ama trimCovers taksit silerse 3. maddedeki sorun orada BUGÜN de var (faturasız kart). Koşularak üretilmedi.

### S3
- renew:95-101'de geç sayımından YALNIZ şu satır çıkar: tabanda YOK, oturumda VAR (`a && !b`) ve **ölü iz**: `fin_events.status = 'cancelled'`.
- Aynı davranış için küme (her biri tek satırlık koşul, tek küçük tabloda):

| Tablo | Ölü iz koşulu | Kaynak |
|---|---|---|
| fin_events | status = 'cancelled' | event-copy.mjs:73-81 |
| pos_sales / pos_items | status = 'void' (kalemde satışı da void) | pos.mjs:775-780 |
| cheques / cheque_events | çekin `deleted_at` dolu | cheques.mjs:801-803 |

- Durdurmaya DEVAM eden: ters kayıtlı banka fişi (reversed + reversal, gerçek iki kayıt), iptal edilen fatura (numara kullanılmıştır), tarihi Ocak olan yaşayan her kayıt.
- **Oturumda DEĞİŞTİRİLEN / SİLİNEN (tabanda olan) yeni yıl kaydı neden yine durdurmalı:** yenileme yeni yılın canlı dosyasını esas alır; tarihli kayıtların > K satırlarını oturumdan TAŞIMAZ (yalnız D ve taksit tabloları birleştirilir, renew:237). Durmazsa değişiklik SESSİZCE kaybolur ve yeni plan, yeni yılda olmayan bir hâlden hesaplanır.
- Çıkarılan iz yeni yıla da arşive de girmez: yeni yıl oturumdan almaz, arşivde > K budanır (apply.mjs pruneArchive).

### Küçükler
| Konu | Yer | Düzeltme |
|---|---|---|
| Kilidi Bitir koysun | devir-worker.mjs `finishSessionFreeze` | Oturum kilidi `job.kilit`ten GERİDEYSE, aynı işlemde `period.setLock` + `snapshots.lockChanged({ …, sync: true })` (desen apply.mjs:302-331) ve ledger.mjs'teki kart yeniden kurma (`relockCards` :712-716). Kilit aynıysa YAZMAZ |
| 30.12 POS | renew sessionDiff, POS satırı | Durma KALIR, ileti `tasinan-kalem` (metni hazır: iletiler.mjs:933, :1043) — seçenekler §5 |
| Kilit isteği 500 | ledger.mjs PUT period-lock, `cancel()` sonrası | Örnek kapandıysa 409 + "Düzeltme oturumu bitirildiği için kilit değiştirilmedi" |
| Kapanış | app.mjs:1683 ardı | `for (const child of renewChildren.values()) await child.close(); renewChildren.clear();` |

- Kilit satırı görünenden büyük: normal yol POS ön adımını da (`beforeLock`, bekleyen varsa 409) ve kart yeniden kurmayı çalıştırır; kart yeniden kurma SAYI değiştirebilir. İki seçenek: (A) Bitir normal yolun aynısını yapar; (B) yalnız "Dönem Kilidi'ni 31.12'ye geri koyun" hatırlatması güçlenir. **Öneri A**, ama kabul 'elle geri koyup Bitir' ile bayt bayt aynı olmalı; tutmazsa B.

### 2.5.2 / 2.5.3 ile devredilmiş dosya
Göç GEREKMEZ. Düzeltme yalnız yenilemenin okuma / birleştirme adımında; şema değişmez. Eski dosyada bağ zaten boş, izler zaten 'cancelled'; güncelleme sonrası ilk Bitir'de çalışır. Durmuş, açık oturum da yeniden Bitir ile geçer.
v2.5.2'de `DEVIR_TOUCHED` ve geç sayımı AYNI (renew farkı yalnız yazma izni satırı) → iki durak 2.5.2'den beri var. `finishSessionFreeze` 2.5.2'de yok.

### Dondurma / valörlü stok adımıyla çakışma
Görünmüyor. Sıra: dondurmayı tamamla → fark al → durak → devir. Donmuş defter ve stok fiyat geçmişi tabloları fark dışı (`DIFF_SKIP` renew:53). Tek temas kilidin geri konması: o da yeni koşu açar; `finishPendingSync`'ten SONRA ve fark alınmadan ÖNCE olmalı.

## 3. KOMŞULAR
Arama: `grep -rln "renewNewYear|sessionDiff|yenile-k-sonrasi|yenile-iki-yerde|DEVIR_TOUCHED|yenile/bitir" test server`; plans için `grep -n "plan_items" server/routes/plans.mjs`.
- Yenile: devir-d4c2-yenile (:149 çakışma, :173-184 K sonrası), son-mm1-yenile-durma (:212-223), kta2-yenile-denetim-252, msux-oturum-kilidi-253, devir-ktapos2, devir-ktaiade-b-yenile, devir-d4a7-yenile-okuyucu, devir-d4c2-b1-bag, devir-d4c2-yenile-kesinti, devir-d4c2-d5-girdileri, devir-d4c3-001-yenile (+ -kesinti), devir-d4c3-yaris, devir-d4c4-cakisma / -neden.
- İleti: son-mm1-ileti, devir-d4c1-ileti. Plan: devir-d3-plan, devir-d4b1-sinif.
- **Beklentisi değişecek:** devir-ktapos2:525-555 (bugün `yenile:k-sonrasi` bekliyor) — yalnız POS iletisi değişirse.
- e2e: senaryo-d5t2-yenile, senaryo-d5-devir-252, senaryo-ktapos-devir-252, senaryo-msux-253.
- Zorunlu: bütün mutabakat ve güvenilirlik testleri (ders 60); yeni test dosyası için kaynak tarayanlar (ders 58).
- Okunan yenile testlerinde silinen taksit satırını kapsayan YOK (arama sonucu).

## 4. KABUL HÜCRELERİ
Kâhin: 'devirden ÖNCE aynı düzeltme yapılmış ikinci kurulumun kendi devri' (dk-msuxc `karsilastir` deseni). Sayılar ondan ya da elle hesaptan.

| # | Veri | Beklenen | Hangi yanlış kod geçerdi? (bu hücre neden tutar) |
|---|---|---|---|
| 1 | Taksitli satış 1.200 = 3 × 400 (vade 15.12, 15.02, 15.03); 15.12'de 400 tahsil; oturumda 31.12 tarihli 300 iade | Bitir tamam; kart toplam 900, kalan 500; taksitler 400 / 100 / 400; cari 500 borçlu | Sondan kesen kod 400 / 400 / 100 verir; toplam aynı, satırlar ayırır |
| 2 | 1 ile aynı | Yeni yılda kartın fatura bağı BOŞ; arşiv başvurusu yeni çalışmada tek satır | Alanı yalnız karşılaştırmadan çıkaran, yazmada bırakan kod: 1'i geçer, bunu geçemez |
| 3 | 1.000 = 700 (Ocak) + 300 (Şubat), tahsilatsız; 700 iade | Yeni yılda TEK taksit: 300, Şubat | Yalnız listeye alan ekleyen kod: 700'lük taksit de kalır. Eşit taksit (500 / 500) seçilmedi: hangisinin kaldığını göstermez |
| 4 | 3'ün kartında Şubat taksiti yeni yılda 28.02'ye alınmış; oturumda Şubat taksiti de değişir | 'İki yerde' durağı sürer | Karşılaştırmayı büsbütün kaldıran kod |
| 5 | 3'te 700'lük taksite yeni yılda 50 tahsilat bağlanmış | Durur (taksit de tahsilat da duruyor) | Silineni bağa bakmadan silen kod |
| 6 | Faturanın oturumda iptali: (a) tahsilatsız, (b) 400 tahsilatlı | Bitir tamam; kâhinle aynı kart durumu ve cari | Yalnız iadeyi özel durum yapan kod |
| 7 | Oturumda 05.01 tarihli 10 TL gider gir + sil | Bitir tamam; yeni yıl kasası değişmez; iz yeni yılda ve arşivde yok | İzi yeni yıla taşıyan kod |
| 8 | 7'nin aynısı, silinmeden | `k-sonrasi`, 1 kayıt | Durağı tümden kaldıran kod |
| 9 | DEVİRDEN ÖNCE girilmiş 05.01 gideri (25 TL) oturumda (a) 35 yapılır, (b) silinir | İkisi de durur; yeni yılda 25 durur | 'cancelled ise sayma' deyip tabana bakmayan kod: (b)'de sessiz geçer |
| 10 | Ocak tarihli çek ve POS satışı gir + sil | Bitir tamam | Yalnız kasa başlığını tanıyan kod |
| 11 | 30.12 POS satışı, valör 02.01 | Durur; ileti 'Yeni Yıla Taşınan Kalem' (öneri A) | — (yalnız ileti) |
| 12 | Oturumda kilit 30.11'e, 10.12 kaydı düzeltilir, kilit geri konmadan Bitir | Sonuç 'elle 31.12 konup Bitir' ile aynı; saklanan kaynağın kilidi 31.12 | Kilidi dondurmasız yazan kod |
| 13 | Kilide dokunulmamış oturum | Kopya dosyanın özeti Bitir'in bu adımında değişmez | Her Bitir'de yazan kod (dk-msuxc D-2'nin eksik testi) |
| 14 | Oturum açıkken program kapanır | Oturum dosyasında açık tutamak yok (Windows CI'de iki kez) | — |

Eski kod kırmızısı: 1, 2, 3, 6, 7, 10 'durdu' iletisiyle; 11-13 kendi nedeniyle. 4, 5, 8, 9 eski kodda da yeşildir (koruma hücresi) → dişleri mutasyonla gösterilir.

## 5. RİSK
- **ORTA.** S2'nin tek satırı doğru ama yalnız başına birleşirse, bugün gürültülü duran bir durum SESSİZ yanlış taksit listesine döner. İki parça aynı pakette olmalı.
- S3 dar; tehlikesi koşulun tabanda olan kayda taşması (hücre 9).
- Yeni para KURALI gerekmiyor: beklenen, devirsiz dosyadaki aynı işlemdir.
- **KULLANICIYA SORULMALI (davranış, uç durum): Aralık POS'u oturumda girilirse.** Örnek: 30.12'de 1.000 TL POS, valör 02.01.
  - A) Bitir durur, ileti doğru nedeni söyler; satış yeni yılda ilgili ekrandan ya da Devri Geri Al ile düzeltilir. **ÖNERİ** (bugünkü sınır, küçük iş).
  - B) Satış yeni yıla bekleyen POS olarak taşınır: büyük iş (POS kümesi denetimi renew:203-208 bilerek durduruyor), ayrı paket.
  - C) Uç durum böyle kalsın (BİLİNEN SINIR).

## 6. SÜRE TAHMİNİ
Yaklaşık 1 gün (planın yarım günü yerine). Dayanak: kod ~40-60 satır, 14 hücre; ek yük silinen taksit birleştirmesi ve kilidin Bitir'de konması. Ayrıca para çekirdeği komşusu sayıldığından bir tam test (~1,5 saat) + dar kontrol. Kilit (12-13) ve POS iletisi (11) ayrılırsa yarım güne yaklaşır.

## DOĞRULANMADI
- Silinen taksitin yeni yılda kaldığı: koddan okundu, ÜRETİLMEDİ (hücre 3 ilk iş olarak bugünkü kodda faturasız kartla denenmeli).
- `status='cancelled'` izinin a4 betiğindeki durağın TEK nedeni olduğu.
- Kilidin Bitir'de konmasında kart yeniden kurma ve POS ön adımının etkisi.
- D-1: hatanın tam düştüğü satır ve kancasız gerçek sürede oluşup oluşmadığı.
- Kapanışta açık kalan oturum örneğinin görünür zararı (Windows).

## OKUNMADI
İstemcinin yenileme ekranı ve kilit şeridi (client/assets/hof-devir.js); server/routes/invoices.mjs iade yolunun tamamı; dk-msuxc betiklerinin kendileri (yalnız rapor); testlerin çoğunun gövdesi (yalnız arama ve belirtilen satırlar).

## ÖNERİ (kapsam dışı)
- Mutabakat Testi'ne 'taksit satırları toplamı ↔ kart toplamı' uyarısı (elle bölünmemiş tutar meşru olduğundan hata değil, uyarı).
- `yeniYildaKalan` listesi hesaplanıyor ama arama onu yalnız renew'de buluyor; Devir Raporu'nda gösterilebilir.
- ≤K kaydın tarihi oturumda Ocak'a alınıp sonra silinirse yine durur (tabanda var); BİLİNEN SINIR önerilir.
- 'İki yerde' iletisi kartın adını yazmıyor, yalnız sayı söylüyor (iletiler.mjs:941-948) — 'nedenini açıkça yaz' kuralına göre ad eklenebilir.

Not: okuma sırasında v2.5.2 renew.mjs'in geçici bir kopyası oturumun not klasörüne yazılıp silindi (depo dışı); başka dosyaya yazılmadı.
