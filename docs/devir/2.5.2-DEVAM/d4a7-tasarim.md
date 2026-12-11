# D4a TUR 7 — İş 0: yeniden üretim, "nasıl bozulur" ve kısa tasarım (koddan ÖNCE)

Yazan: D4a TUR 7 ajanı, 03.12.2026. Taban `t252-d4a7-taban` = `d30be786e` (TUR 6 ucu; KİLİT TUR 4a — S-KLDK-1 = A — tabanda VAR). Eski kod ayrı kopya: `git worktree add --detach /dev/shm/d4a7-eski/kod t252-d4a7-taban` (ders 23, 54).
Ham çıktılar not defterinde (`scratchpad/d4a7/cikti/`) ve bu turun kanıtında (`docs/kanit/2026-12-03/d4a7-taban/` — yeni testlerin tabanda koşusu, iki TZ).

## 0 (a) 100 bin sınıf tablosu — TABANDA

Yöntem TUR 6 §12 (betik `scratchpad/d4a7/betik/sinif.sh` + `olc-sinif.mjs`; TUR 6'nın betiği, yalnız yollar d4a7). Veri `ana-kabul/temiz-100k`'nın kopyası (`/dev/shm/d4a7-*`), okunur kaynak değişmedi.

| TZ | Ön izleme | DURDURUR | Kuru koşu | Kırmızı değişmez | Takas | Yeni yıl Mutabakat | Yük (başta) |
|---|---|---|---|---|---|---|---|
| UTC | done 18.685 ms | boş | done 53.622 ms | YOK | done 53.925 ms | ok (bütün denetimler yeşil) | 1,04 |
| Europe/Istanbul | done 18.174 ms | boş | done 52.358 ms | YOK | done 51.318 ms | ok | 1,16 |

TUR 6 §12 'Bu tur' sütunlarıyla AYNI (takas done, Mutabakat yeşil, DURDURUR boş). Süreler bilgi içindir (ölçüm değil — `flock -s`, yük < 2).

## 0 (b) 'BEKLEYEN' sınıfı

**Tanım (git grep, satırıyla):**
- `server/lib/devir/apply.mjs:756` `yeni-k-oncesi-madde` — `kabul: false` (yeni yılda ≤K tarihli Ana Defter maddesi).
- `server/lib/devir/apply.mjs:692` `pendingRuleAccount` (PARTY_LIKE 101/103/120/121/126–129/131/136/159/320/321/326/331/336/340/436, KDV 190/191/193/360/391, 519, 6 / 7 sınıfı) → `:823–826` `devirli-devirsiz-bekleyen` — `kabul: false`; öbür hesaplar `devirli-devirsiz` (`kabul: true`).
- `server/lib/devir/apply.mjs` `mutabakat("yeni-yil", …, false)` → `mutabakat-yeni-yil` — `kabul: false` (arşivinki `true`).
- `server/lib/devir/devir-worker.mjs:164` `bozuk = degismezler.filter(row => row.kabul && !row.ok)` → KURU KOŞU yalnız `kabul: true` kırmızısında durur; bekleyen kırmızılarla 'done' biter (sonuç listesinde `ok: false` görünür).
- `server/routes/devir.mjs:~475` takas şartı: HERHANGİ bir `!ok` değişmezde durur ("Devir Denetimi Tutmadı"); `:394` rapor yanıtı `kabul` alanını taşır; `writeDevirReport` saklar.
- Testler: `devir-d4b1-uygula` (üç bekleyen kodu bekler), `devir-d4b1-durma` (`kabul && !ok`), `devir-d4b1-hiz-olcum`, `devir-d4a2-defter`, `devir-d4a6-iletiler`.

**Davranış:** ön izlemede görünmez (değişmezler kuru koşuda ölçülür); kuru koşu 'done' (bekleyen kırmızı listede); takas DURUR. Yani sınıf "kuru koşuda uyar, takasta durdur" — kullanıcı kuru koşuda "geçti" görüp takasta durur.

**TUR 4 2c ↔ TUR 6 §18-2 çelişkisi — ikisi de doğru, farklı YOL:** küçük senaryo (`uret0.mjs bag`, tabanda UTC): Ocak'ta eski yıl faturasına nakit / havale Kapatılacak Fatura ve Mahsup Et (TUR 4'ün kapsadığı `account_entries.invoice_id` ve `invoice_offsets` yolları) yeni yılda YEŞİL; ama aynı dosyada Ocak'ta alınan ÇEKLE Kapatılacak Fatura (`cheque_events.invoice_id` → `devir-2026-kalem-inv:<F6>`) yeni yıl Mutabakat'ında `invoice:offset` KIRMIZI: "evrak bağı cevent-…" (adet 1). Kuru koşu 'done' (bekleyen), takas 'stopped' — "Devir Denetimi Tutmadı … Mutabakat Testi (Yeni Yıl)". Kök neden: `lib/integrity.mjs:47` `CHEQUE_BOND_SQL` (koşulu `integrity-scope.mjs:93` `CHEQUE_BOND_BAD`) faturayı yalnız `invoices`'ta arar; TUR 4 `badLinks` / `badOffsets`'e devir kalemi dalını ekledi, evrak bağına EKLEMEDİ. TUR 4'ün küçük senaryosunda çek yoktu; TUR 6'nın cümlesi genel ("Kapatılacak Fatura") — evrakla kapatma bu yoldur.

**Tasarım (İş 2):** (1) `integrity.mjs` devir dosyasında (`devir_run` dolu satır varsa — mevcut `devirFile` ölçütü) evrak bağı sorgusu devir kalemini tanır: `LEFT JOIN account_entries d ON d.id = ev.invoice_id AND d.devir_run <> '' AND d.id GLOB 'devir-[0-9][0-9][0-9][0-9]-kalem-inv:*' AND d.account_id = c.account_id`; kötü = `CHEQUE_BOND_BAD AND (d.id IS NULL OR c.plan_id <> '' OR (c.direction = 'in' AND d.kind <> 'debt') OR (c.direction = 'out' AND d.kind <> 'credit'))` (yön kuralı faturalınınkiyle aynı: alınan evrak alacak kalemini — satış / SMM / alıştan iade — verilen evrak borç kalemini — alış / satıştan iade — kapatır). Devirsiz dosyada sorgu bayt bayt AYNEN. (2) `apply.mjs` üç değişmez `kabul: true`; `pendingRuleAccount` ayrımı kalkar — `devirli-devirsiz` bütün hesaplar (kod `devirli-devirsiz-bekleyen` artık üretilmez); `devir-worker.mjs` `bozuk = !ok`. (3) Bağlı testlerin beklentisi. **Kalan risk (dosya sınırı):** yeni yılda o çekle yapılan işlemi kapsamlı kapı (`integrity-scope.mjs:846–854`, `CHEQUE_BOND_BAD`, devir bilgisi yok) reddederse BAŞ MİMAR KARARI GEREKİR — kalıcı testte "devir kalemine bağlı çekle Bankaya Tahsile Ver 200" denetlenir.

## 0 (c) İş 1'in altı alt maddesi — yeniden üretim + kök neden

| Madde | Küçük senaryo (tabanda) | Sonuç | Kök neden |
|---|---|---|---|
| (a) Ödeme Sözü | Borç Yaz 900, Vade 20.12, Beklenen 15.01.2027; 12.12'de 300 | **ZATEN DOĞRU**: plan satırı `beklenenTarih` 2027-01-15, yeni yıl `expected_date` 2027-01-15, Cari Listesi `promiseUntil`, Vade Takip, kart devirli = devirsiz (iki TZ — kanıt `d4a7-taban-odeme-sozu-*`) | plan.mjs:294 (`item.promise` ← obligation-queue.mjs:681), apply.mjs:435 — KOD YAZILMAZ; kalıcı KORUMA testi `devir-d4a7-odeme-sozu`; dişi mutasyonla: apply'ın `expected_date`'i boş yazması → 2 kırmızı (not defteri ön denemesi; resmî mutasyon Kanıt 7) |
| (b) POS bekleyen 108.NN | 30.12 POS 800 (valör 04.01), 01.12 POS 400 | plan banka satırı `108.01` 78000 (K bakiyesi), ön izleme DURDURUR **boş**; kuru koşu **stopped** "Devir Denetimi Tutmadı … 108.01: beklenen borç 780,00, bulunan alacak 20,00" (+ bekleyen `yeni-k-oncesi-madde` `pos-commission:psale-…` 30.12); takas başlatma 409 `pos-bekleyen` | (1) açılış yazılmıyor (apply 108 satırını "yazılmadı" sayar); (2) yeni yılda kalan `pos_sales` satırı (`acik-kalir`) ≤K satış günü komisyon maddesini yeni yılda yeniden türetiyor (`lib/pos-commission.mjs` SCOPE — YAZILABİLİR LİSTEDE DEĞİL) → **BAŞ MİMAR KARARI GEREKİYOR** (rapor). Bu turda yapılabilen: nedenin ÖN İZLEMEDE görünmesi (aşağıda (e)) |
| (c) BM-K2-1 | kilit K iken fark 3.000 → fiş 01.01.2027 (yeni yılda); kural 5.000'e çıkar | 'kural-farki-kilit' iletisinin ilk adımı "kilidi 30.12'ye alın" — sunucu 409 (etkin fiş 31.12'yi düzeltiyor) → **KIRMIZI** | `plan-reader.mjs:456` `etkinFisler` yalnız alt defter farkı varken dolu. **YENİ BULGU:** S-KLDK-1 = A (KİLİT TUR 4a, tabanda) ile sunucu kuralı değişti — kilit, etkin fişin DÜZELTTİĞİ günün (fiş tarihi − 1) ÖNCESİNE alınamaz, o güne / sonrasına alınabilir. Fiş eski yılda (≤ K) ise "kilit K − 1" adımı ZATEN yürür (deneme: 200; fiş yerinde kalır, ikinci fiş 2.000 yazılır, devir geçer). Ters Kaydet YALNIZ fiş yeni yılda (> K) iken gerekir. Düzeltme: liste koşulsuz dolar; `reverseFirst` kilidin gideceği güne göre YALNIZ engelleyen fişleri yazar (sunucunun `unlockBlock` kuralıyla aynı); 'kaldırılamaz' (alt defter, Kilidi Kaldır) bütün etkin fişler. Ekran adı da düzelir: "Kural Farkı Düzeltme Fişi'nde" (DEVIR_TARGETS) |
| (d) K sonrası ters kayıt | ≤K fiş (15.12) 03.01.2027'de ters kaydedildi | ön izleme DURDURUR **boş**; kuru koşu ve takas 409 `on-denetim` → `ters-kayit-k-sonrasi` | `preflight.mjs` `tersKayitKSonrasiOlgusu` yalnız `routes/devir.mjs:681` startApply'da çağrılıyor. Düzeltme: `preflightFacts` olguyu okur, `devirPreflight` DURDURUR'a koyar (aynı cümle) |
| (e) Bankaya geçmemiş POS | (b) ile aynı | ön izleme "Devir Yapılabilir" der, nedenin gerçeği takas başlatılınca çıkar; kuru koşu YANLIŞ nedenle durur | Düzeltme: preflight planın banka satırlarından `pos-bekleyen` (ve `atanmamis-banka`) DURDURUR maddesi — `devirTakasIletisi` metni, ön izlemede "başlatılmadı" denmez. Asıl açılış (b)'deki karar. Para kuralı AÇIK (K bakiyesi 108.NN'ye devreder, komisyon ≤K'de yazıldı) — kullanıcıya sorulacak para ayrışması YOK; engel dosya sınırı |
| (f) Devri Yenile iki dosyalı okuyucu | — | arayüz yok | `linksAfter` / K sonrası mahsup okuması TEK dosya (canlı) okur; Yenile'de ≤K arşivden, > K yeni yıldan gelir ve yeni yıldaki bağ hedefi devir kalemi (`devir-<yıl>-kalem-inv:<fatura>`) ya da '' + `archive_refs.archive_id` (eski hedef). Düzeltme (yalnız okuyucu): `linksAfterTwoFiles({ archive, newYear, K })` aynı satır biçimini döndürür; kalıcı test: devirsiz `linksAfter(canlı)` = `linksAfterTwoFiles(arşiv, yeni yıl)` |

## 0 (d) İş 3 — evrak arşiv başvurusunun numarası neden boş

`apply.mjs` 6b (TUR 6 İş 7) başvuruyu `arsiv: { yil, no: "", tarih: row.givenDate }` ile kuruyor. ≤K tahsil başlığı (`fin_events`, BNK-2026-…) yeni yıl kopyasında `pruneNewYear`'da (writeOpenings'ten ÖNCE) budanıyor; numara orada okunamaz. Devirsiz: `BNK-2026-000002` (uret0 evrak). Tasarım: plan okuyucu `chequesAt` banka durumundaki evrağın açık tahsil kaydının kimliğini, başlık numarasını ve verilme gününü okur; plan.mjs evrak satırına `tahsilFisi: { kayit, no, tarih }` (yalnız `bank`); apply 6b numarayı oradan yazar (kayıt kimliğiyle eşleşir). Devri Yenile aynı planı okuduğu için aynı numarayı yazar. Sayılar ve kart görünümü değişmez.

## 0 (e) Nasıl bozulur

| # | Bozan | Bu turda denetim |
|---|---|---|
| 1 | Sıra değiştir: çek önce / fatura sonra; mahsup ≤K belgeyle; evrak tahsili K günü / K+1 günü | bekleyen testi: çek Ocak'ta alınır, ≤K kapanmış faturaya bağ ('' + başvuru) ve açık faturaya bağ (kalem) birlikte; evrak testi 20.12 / 22.12 / 28.12 + Ocak tahsil |
| 2 | Ad / kod değiştir | bağ kimlikle (devir kalemi carisiyle eşleşmeli) — yanlış cari DİŞ testi |
| 3 | Sil + aynı adla yeniden aç | var olmayan kalem kimliğine bağ DİŞ testi (kırmızı kalmalı) |
| 4 | Eski sürümden gelen veri (v2.5.1) | İş 4 (zaman kalırsa) + TUR 6 zincir testi tam testte |
| 5 | Yarıda kesilen devir | kuru koşu / takas yolu değişmedi (worker yalnız `bozuk` ölçütü) — tam testte `devir-d4b2-*` |
| 6 | Yedekten geri yükleme | `archive_refs` ve ileti metinleri yedekte AYNEN — tam testte geri yükleme testleri (ders 10) |
| 7 | Devri Geri Al → yeniden devir | Geri Al mantığı değişmez; yeniden devirde evrak numarası planla yeniden yazılır — tam testte `devir-d4c*` |
| 8 | Devirli ↔ devirsiz | her yeni testte devirsiz kıyas; İş 2'de devirsiz Mutabakat 100 bin veride bayt bayt |
| 9 | İki şirket | İş 4 |
| 10 | Gece yarısı İstanbul ↔ UTC | her yeni test iki TZ |
| 11 | K günü / K+1 günü kayıt | POS valörü K+1'den sonra; ters kayıt 03.01 vs 20.12 (Aralık içi ters kayıt DURDURMAZ) |
| 12 | Yanlış yönde evrak (verilen çekle satış kalemi) | İş 2 tasarımının yön koşulu — DİŞ testinde |
| 13 | Etkin fiş eski yılda ve yeni yılda birlikte | (c) testinin iki durumu; reverseFirst yalnız engelleyeni yazar |
