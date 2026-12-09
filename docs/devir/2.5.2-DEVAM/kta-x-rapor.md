# KTA-X — rapor (taslak; adım adım yazılır, son ileti bu dosyanın son hâlidir)

Taban: t252-d2b = fdc1f9dd8 (doğrulandı: `git log --oneline -1` → fdc1f9dd8 "2.5.2: DALGA 2 birleşimi adayı …"). Yedek dalı: claude/ajan-252-kta-x.
Ortam (başlangıç 09.12 ~14:40 UTC): Yük 2,01 / 4 çekirdek, bellek boş 15 GB, disk boş 53 GB.

SÜREN KOŞU: KOMŞU parça 1/3 (kta-x-komsu-1, başlangıç 15:00 UTC, kanıt docs/kanit/2026-12-09/kta-x-komsu/) — parça 2 ve 3 sırayla; 15:00 OOM'unda iki dosya SIGKILL (yeniden koşulacak).

## 0. NASIL BOZULUR (testten ÖNCE yazıldı — görev metni listesi + TUR 9 X.4)
| # | bozma | beklenen (karar S-D4A11-2 = A) | test |
|---|---|---|---|
| N1 | K günü (31.12) / K'den bir gün önce (30.12) / K'den önceki ay (01.12, valörü ≤K) satışı | valörü >K olan satış devri DURDURMAZ, yeni yıla brüt + ters komisyon; valörü ≤K (bankaya geçmiş) satış bugünkü gibi budanır | (yazılacak) |
| N2 | banka POS'u (komisyon satışta) + ödeme kuruluşu (komisyon aktarımda) AYNI dosyada | 108.T açılışı = K defter bakiyesi: banka POS'u 800 − 20 = 780 (brüt 800 + ters 20), ödeme kuruluşu 800 (ters 0) | |
| N3 | KDV'li komisyon (ödeme kuruluşu vat_excl) | komisyon aktarımda yazılır → ters satır 0; Ocak aktarımında 653 + 191 devirsizle aynı | |
| N4 | kısmi aktarım (taksitli satışın bir kalemi ≤K bankaya geçmiş) | yalnız bekleyen kalemlerin brütü 108.T açılışında (TUR 9 X.4 #1) | |
| N5 | aynı gün iki terminal | her POS kendi 108.T açılışı | |
| N6 | iade edilen POS satışı (K'de satış + K'de iade; K'de satış + Ocak'ta iade) | iade satırı ters yön; Ocak iadesinde "Asıl POS İşlemi" listesinde 30.12 satışı | |
| N7 | taksitli kart satışı (valörleri Ocak'tan sonra) | 108.T = Σ bekleyen brüt − ≤K komisyon; bekleyen net devirsizle aynı | |
| N8 | Devri Geri Al → eski yıl AYNEN → yeniden devir | eski yıl dosyası bayt bayt aynı mantık (dosya takası); yeniden devir aynı sayılar | |
| N9 | Devri Yenile (takas) — POS satırı iki kez taşınmaz | Yenile aynı kuralla yeniden taşır; 108.T açılışı bir kez | |
| N10 | yarıda kesilen devir | devir işlemi tek işlem; yarım yeni yıl dosyası kalmaz (bugünkü düzen) | |
| N11 | iki devir seçeneği (koddaki adıyla) | ikisinde de aynı POS açılışı | |
| N12 | aynı adlı iki cari, ikisinde de bekleyen POS satışı | her carinin net maddesi kendi; POS izi tutar saymaz (çift sayım yok) | |
| N13 | v2.5.1'in GERÇEK koduyla üretilmiş veri (POS satışı eski düzende) | aynı kural; devir 'done' | |
| N14 | yeni yılda bankaya geçiş işlenince 102 / 108.T / 653 | devirsizle aynı (komisyon iki kez yazılmaz) | |
| N15 | Mutabakat 'Asıl POS İşlemi' listesi | ≤K satış listede (iade için seçilebilir) | |
| N16 | carinin bakiyesi / Cari Ekstre / Cari Listesi / kart / yaşlandırma | devirli = devirsiz (POS izi tutar 0) | |
| N17 | devirsiz dosya | hiçbir sayı değişmez (eşdeğerlik) | |
| N18 | POS satışı taksit kartı tahsilatından / kayıt tahsilatından / perakende satıştan (modül tablosu farklı) | aynı kural her modül satırında | |
| N19 | gece yarısı İstanbul ↔ UTC | iki TZ aynı | |

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)
| ekran / yol | önce (taban t252-d2b) | sonra (KTA-X) | örnek (kabul testinin dünyası) |
|---|---|---|---|
| Yönetim › Yıl Sonu Devri › Ön İzleme (DURDURUR) | K'de bankaya geçmemiş POS tahsilatı varsa 'Bankaya Geçmemiş POS Tahsilatı Var' DURDURUR | durdurmaz; plan 'newYear.pos' POS başına brüt / ≤K komisyonu / net / adet gösterir | Ziraat POS 800 + 300 − 100 iade: brüt 1.000, ≤K komisyon 25, net 975; Kuruluş POS 400 / 0 / 400 |
| Devri Başlat (kuru koşu / takas) | 409 'pos-bekleyen' reddi | 'done' | iki seçenekte ('borc-alacak', 'sadece-bakiye') ve takasta |
| Yeni yıl Yevmiye / Ana Defter (K+1 = 01.01) | (devir yapılamıyordu) | her bekleyen POS kaydı için 'Devir Açılışı' maddesi "Devir · Bankaya Geçmemiş POS Tahsilatı / İadesi": B 108.POS brüt / A 519 (iade ters); ≤K satış günü komisyonu için B 519 / A 108.POS | Ocak 108 Borç 1.502,50 (800 + 300 + 400 + iade komisyonu iadesinin tersi 2,50), Alacak 100 + 27,50 + Ocak aktarımı 1.375 → Ocak sonu 108 = 0 |
| Yeni yıl 108.POS (Alt Hesap Mizanı) K+1 bakiyesi | — | = K defter bakiyesi (net): banka POS'u 975, ödeme kuruluşu 400 | Ocak aktarımından sonra 102 / 108 / 653 / Alt Hesap = devirsiz dosya |
| Yeni yıl 653 | — | ≤K komisyonu yeniden gidere YAZILMAZ; Ocak 653 = devirsizin Ocak 653'ü (ödeme kuruluşunun aktarım komisyonu) | |
| Cari Listesi / cari kartı / Cari Ekstre / taksit kartı / Alacak Yaşlandırma / Cari Bazında Tahsilat (Ocak) | — | POS izi (≤K tarihli, yeni yılda kalan modül satırı) TUTAR SAYILMAZ (0); sayılar devirsizle AYNI | carinin bakiyesi, kartın Ödenen / Kalan'ı, yaşlandırma dilimleri, Ocak tahsilatı devirli = devirsiz |
| Banka › POS (bekleyen, 'Asıl POS İşlemi' önerisi) | — | K'de bekleyen satış yeni yılda da bekleyen listede ve İade'nin asıl işlem önerisinde (kalan 700); K'den önce bankaya geçmiş satış budanır (bugünkü gibi) | |
| Mutabakat Testi (yeni yıl) | — | yeşil; 519 beklenenine POS izinin açılışı eklenir | |
| Bu sürümde taşınamayan alt durum (kısmi aktarımlı taksitli satış, fatura peşini POS, kayıt tahsilatı, stok satışı, Banka Fişi, Onarım Bekliyor, asıl işlemi bulunamayan; 108.POS bakiyesi izlerle tutmayan) | 'pos-bekleyen' (genel) | DARALTILMIŞ durdurma 'pos-bekleyen-kismi' — açık Türkçe cümleyle (POS, tarih, tutar, neden, ne yapmalı, nereye) | 15.10 taksitli 1.200 (bir kısmı ≤K bankaya geçmiş) + 30.12 fatura peşini 600 |
| Devirsiz dosya | — | hiçbir sayı değişmez (§ DEVİRSİZ EŞDEĞERLİK) | |

## 2. DEĞİŞEN DOSYALAR (taban fdc1f9dd8 → dal ucu)
| dosya | ne değişti | sınırdaki yeri |
|---|---|---|
| server/lib/devir/plan-reader.mjs | posCarryOf: K'de bekleyen POS kayıtları (satış tarihi ≤K ve kalemi bekleyen ya da K'den sonra geçmiş) — POS başına brüt / ≤K komisyonu (sigma) / net; desteklenmeyen alt durumlar ve nedenleri | POS bekleyen bloğu |
| server/lib/devir/plan.mjs | newYear.pos (POS satırları banka satırlarından ayrıca; banka satırları AYNEN) | YALNIZ POS geçişi |
| server/lib/devir/preflight.mjs | 'pos-bekleyen' kalktı; posKarsilanmayan → 'pos-bekleyen-kismi' | YALNIZ pos-bekleyen |
| server/lib/devir/iletiler.mjs | 'pos-bekleyen' iletisi kalktı; 'pos-bekleyen-kismi' iletisi + neden sözlüğü | YALNIZ pos-bekleyen |
| server/routes/devir.mjs | başlatma reddi yalnız posKarsilanmayan (ön izlemeyle aynı seçim) | YALNIZ POS reddi |
| server/lib/devir/apply.mjs | keepPosTrace (pruneNewYear: bekleyen satışın olayı + modül satırı budanmaz; account_entries devir_run + devir_role 'pos', plan_entries / fin_events devir_run); writeOpenings: kart açılışından iz tutarı düşülür (posIzOfCard); 108.POS satırının karşılığı | pruneNewYear POS bloğu + X'in işareti (tür işareti bloğuna DOKUNULMADI) |
| server/routes/ledger.mjs | rows(): devir_role 'pos' cari satırı ve ≤taban devir_run'lı taksit satırı açılışa çevrilmez → `devir-pos:<id>` maddesi K+1'de; kayıtların ≤K komisyonu K+1'e, karşılığı 519; devirPlans devirDate yalnız açılış satırından | YALNIZ rows() devir POS bloğu (+ iki süzgeç satırı) |
| server/lib/bank/pos-commission.mjs | devirPosTraceOf / dayAfterOf; commissionTrial devir tabanı | YALNIZ devir tabanı |
| server/lib/bank/accounts.mjs | subTrialData: devir POS izi | YALNIZ subTrialData |
| server/lib/integrity.mjs | 2 import + 519 beklenenine POS izi açılışı (3 satır) | YALNIZ X'in okuması |
| server/lib/accounts.mjs | posIz yüklemi: devir kartında açılıştan önceki tarihli açılış-dışı satır ve devir_role 'pos' cari satırı borç / alacak 0, `posIz` alanı; devirPaid'e iz eklenir (kart kuyruğu) | |
| server/lib/account-lines.mjs | iki SELECT'e devirRole | |
| server/routes/accounts.mjs | liste toplamı / planCredit: kart iz satırları da devirIz'e (devir_role 'pos' çıkarımı zaten vardı) | liste toplamı, planCredit (tür değiştirme reddine DOKUNULMADI) |
| server/lib/insight/case-collections.mjs | kayıt tahsilatı okuyucusu: devir_role 'pos' ve devir_run'lı taksit satırı sayılmaz (kolon korumalı) | YALNIZ devir POS izi |
| server/lib/receivable-aging.mjs | summaryLast: devir_role 'pos' satırı özet satırı sayılmaz | |
| test/devir-kta-x-pos.test.mjs (YENİ) | 25 sınama (§ 3) | |
| test/fixtures/kta-x-v251/ (YENİ) | v2.5.1'in GERÇEK koduyla üretilmiş veri (uret.mjs.txt üretici, destekofis.sqlite.gz, sirketler.json, v251.json) | |
| test/devir-d4a7-on-izleme-nedenleri.test.mjs, test/devir-d3-ileti-tum.test.mjs, test/devir-d4b2-ileti.test.mjs | 'pos-bekleyen' bekleyen eski sınamalar BİLEREK güncellendi (d4a7 POS senaryosu artık durdurmaz → 'done'; ileti örnekleri 'pos-bekleyen-kismi') | |
DEĞİŞMEYEN (bekçi): server/lib/bank/pos.mjs, server/lib/bank/repair.mjs, server/lib/general-ledger.mjs, server/lib/migrations.mjs, server/routes/plans.mjs, server/lib/account-collections.mjs, server/lib/obligation-input.mjs, server/lib/obligation-queue.mjs, server/lib/devir/open-items.mjs, client/** (`git diff fdc1f9dd8 HEAD -- <yol>` boş).
general-ledger.mjs DEĞİŞMEDİ, çünkü: iz satırı rows()'ta `row.devir` almaz (açılışa çevrilmez) → grup kuralının devirNet'ine hiç girmez; ayrı `devir-pos:` maddesi olarak gelir. Sınırdaki 'grup kuralı' iznine gerek kalmadı.

## 3. YENİ / DEĞİŞEN TESTLER — kırmızı nedeni + yeşil (iki TZ)
test/devir-kta-x-pos.test.mjs — 25 sınama, 4 describe: (1) ana kabul × veri kaynağı 'bu sürümün API'si' (11), (2) aynı kabul × 'v2.5.1'in GERÇEK kodu' (11), (3) taşınamayan alt durum DURDURUR (2), (4) Geri Al → AYNEN → yeniden devir (1).
| koşu | tests | pass | fail | cancelled | çıkış | kanıt |
|---|---|---|---|---|---|---|
| TABAN t252-d2b, TZ=UTC | 13* | 1 | 1 | 11 | 1 | docs/kanit/2026-12-09/kta-x-kirmizi/taban-t252-d2b-UTC.txt |
| TABAN t252-d2b, TZ=Europe/Istanbul | 13* | 1 | 1 | 11 | 1 | docs/kanit/2026-12-09/kta-x-kirmizi/taban-t252-d2b-Istanbul.txt |
| SEN, TZ=UTC | (son koşu § 12) | | | | | |
| SEN, TZ=Europe/Istanbul | (son koşu § 12) | | | | | |
*Taban kırmızısı testin ilk sürümüyle (13 sınama; v2.5.1 ve Geri Al describe'ları sonra eklendi) — son hâliyle taban koşusu § 12'de.
TABANDAKİ NEDEN (okundu — ders 38): ana describe'ın before'u `devirliKur` kuru koşusunda 409 "Ön Denetim Devri Durdurdu" — ön izleme iletisi AYNEN (taban-on-izleme-pos-temel-UTC.txt): "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL." + neden "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor."; taşınamayan alt durum sınamasında taban `["pos-bekleyen"]` döndürür ('pos-bekleyen-kismi' yok).
Güncellenen eski sınamalar: test/devir-d4a7-on-izleme-nedenleri (POS senaryosu: önce durdurur ['pos-bekleyen'] bekliyordu → şimdi durdurur [], newYear.pos.posBazinda {brüt 800, komisyon 20, net 780, adet 1}, devir 'done'); devir-d3-ileti-tum ve devir-d4b2-ileti (ileti örneği 'pos-bekleyen' → 'pos-bekleyen-kismi').
