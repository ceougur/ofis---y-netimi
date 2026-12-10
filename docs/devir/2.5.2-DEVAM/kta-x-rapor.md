# KTA-X — rapor (taslak; adım adım yazılır, son ileti bu dosyanın son hâlidir)

Taban: t252-d2b = fdc1f9dd8 (doğrulandı: `git log --oneline -1` → fdc1f9dd8 "2.5.2: DALGA 2 birleşimi adayı …"). Yedek dalı: claude/ajan-252-kta-x.
Ortam (başlangıç 09.12 ~14:40 UTC): Yük 2,01 / 4 çekirdek, bellek boş 15 GB, disk boş 53 GB.

SÜREN KOŞU: YOK (10.12 03:06 UTC) — bütün koşular bitti; kanıt commit'li ve yedek dalında.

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
| Yeni yıl 653 | — | ≤K komisyonu yeniden gidere YAZILMAZ; Ocak 653 = devirsizin Ocak 653'ü (ödeme kuruluşunun KDV'li komisyonu aktarımda sağlayıcı carisinden kesilir, gideri sağlayıcının faturasıyla — aktarım günü 653'e yazılmaz; e2e'de yeni yıl 653 = 0 okundu) | |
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
| TABAN fdc1f9dd8, SON test dosyası (25), TZ=UTC | 25 | 1 | 2 | 22 | 1 | docs/kanit/2026-12-09/kta-x-kirmizi-son/2026-12-09/kta-x-taban-pos-UTC.{json,log} |
| TABAN fdc1f9dd8, SON test dosyası (25), TZ=Europe/Istanbul | 25 | 1 | 2 | 22 | 1 | …/kta-x-taban-pos-Istanbul.{json,log} |
| SEN (ebe87d5d9; sonraki commit'ler yalnız kanıt / rapor), TZ=UTC | 25 | 25 | 0 | 0 | 0 | docs/kanit/2026-12-09/kta-x-yesil/2026-12-09/kta-x-pos-son-UTC.{json,log} |
| SEN, TZ=Europe/Istanbul | 25 | 25 | 0 | 0 | 0 | …/kta-x-pos-son-Istanbul.{json,log} |
*İlk iki satır testin ilk sürümüyle (13 sınama; v2.5.1 ve Geri Al describe'ları sonra eklendi); son hâliyle taban koşusu 3. ve 4. satır (2 başarısız = ana describe'ın before'u 409 + taşınamayan alt durum sınaması taban `["pos-bekleyen"]` döndürür; 22 iptal = before düştüğü için).
TABANDAKİ NEDEN (okundu — ders 38): ana describe'ın before'u `devirliKur` kuru koşusunda 409 "Ön Denetim Devri Durdurdu" — ön izleme iletisi AYNEN (taban-on-izleme-pos-temel-UTC.txt): "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL." + neden "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor."; taşınamayan alt durum sınamasında taban `["pos-bekleyen"]` döndürür ('pos-bekleyen-kismi' yok).
Güncellenen eski sınamalar: test/devir-d4a7-on-izleme-nedenleri (POS senaryosu: önce durdurur ['pos-bekleyen'] bekliyordu → şimdi durdurur [], newYear.pos.posBazinda {brüt 800, komisyon 20, net 780, adet 1}, devir 'done'); devir-d3-ileti-tum ve devir-d4b2-ileti (ileti örneği 'pos-bekleyen' → 'pos-bekleyen-kismi').

## 4. X.3 TABLOSU (alt durum · devirsiz · devirli · iki TZ; banka POS'u ve ödeme kuruluşu) — test/devir-kta-x-pos.test.mjs
Dünya (her iki veri kaynağında AYNI): Ziraat POS (banka, komisyon satışta %2,5, BSMV dahil) + Kuruluş POS (ödeme kuruluşu, KDV hariç, komisyon aktarımda); cari M: 01.12 POS 400 (K'den önce bankaya geçer), 30.12 POS 800 (Ziraat) + 400 (Kuruluş), 31.12 (K) 800'ün 100'ü iade; cari N: taksit kartı "Kart N" (3.000), 30.12 POS ile 300 tahsilat; valör 04.01.2027.
| alt durum | devirsiz (Ocak, aktarımdan sonra) | devirli — borc-alacak | devirli — sadece-bakiye | UTC | İstanbul |
|---|---|---|---|---|---|
| K'de bekleyen kayıtlar (veri tabanı) | banka 800 / kuruluş 400 / banka 300 (kart) / banka iade 100 | aynı (devirsizden kurulur) | aynı | ✓ | ✓ |
| K 108 bakiyesi (Alt Hesap Mizanı ≤K) | Ziraat 975 (1.000 brüt − 25 komisyon), Kuruluş 400 | — | — | ✓ | ✓ |
| devir sonucu | — | 'done', Mutabakat yeşil (kırmızı madde []) | 'done', Mutabakat yeşil | ✓ | ✓ |
| iz satırları (yeni yıl) | — | account_entries [in 800, in 400, out 100] devir_role 'pos'; kart plan_entries [300 (iz, opening 0), 0 (açılış, opening 1)] | aynı | ✓ | ✓ |
| Ocak 108 Borç (DERS 59 b) | — | 1.502,50 (brüt 800 + 300 + 400 + iade komisyonu iadesinin ters satırı 2,50) | aynı | ✓ | ✓ |
| Ocak 108 Alacak | — | 100 (iade) + 27,50 (≤K komisyon ters satırı) + 1.375 (Ocak aktarımı) | aynı | ✓ | ✓ |
| 102 / 108 Ocak bakiyesi | Ocak aktarımından sonra | = devirsiz | = devirsiz | ✓ | ✓ |
| 653 (DERS 59 c) | Ocak 653 hareketi (bu dünyada aktarım günü 653 yazılmaz — KDV'li kuruluş komisyonu sağlayıcı faturasıyla) | yeni yıl defterinin bütün 653'ü = devirsiz Ocak 653 | aynı | ✓ | ✓ |
| Alt Hesap Mizanı 102.NN / 108.NN | | = devirsiz | = devirsiz | ✓ | ✓ |
| Banka › POS bekleyen net | | = devirsiz | = devirsiz | ✓ | ✓ |
| Cari Listesi / cari kartı / Cari Ekstre 'Dönem Sonu' / taksit kartı Ödenen-Kalan / Alacak Yaşlandırma / Ocak Cari Bazında Tahsilat (DERS 59 e / f) | | = devirsiz | = devirsiz | ✓ | ✓ |
| 'Asıl POS İşlemi' (İade önerisi) | 30.12 satışı, brüt 800, kalan 700 | aynı satır; 01.12 satışı (K'den önce bankaya geçmiş) budanmış → listede yalnız 30.12 | aynı | ✓ | ✓ |
| Geri Al → eski yıl AYNEN → yeniden devir (takas; saat 02.01, valörden önce) | — | ilk takas 'done', Ocak 108 [borç 1.502,50, bakiye 1.375], 3 iz; Geri Al 'done' → veri özeti devir öncesiyle AYNI, iz 0; yeniden takas 'done' → 108 aynı, 3 iz (iki kez taşınmaz), Mutabakat yeşil | (takas tek seçenekle) | ✓ | ✓ |
| taşınamayan alt durum (15.10 taksitli 1.200 kısmi aktarım + 30.12 fatura peşini POS 600) | — | ön izleme 'pos-bekleyen-kismi' DURDURUR (cümle § 9) | | ✓ | ✓ |
Not: ödeme kuruluşunun ≤K komisyonu 0 (komisyon aktarımda yazılır) → ters satırı yok; banka POS'unun ters satırı (B 519 / A 108.POS) ≤K komisyon 25'in brüt yönleri: satış 20 + kart 7,50 (alacak) ve iade komisyonu iadesi 2,50 (borç).

## 5. X.4 SATIRLARI (TUR 9 X.4 + bu turun ekleri)
| # | satır | durum | test |
|---|---|---|---|
| 1 | kısmi aktarım (taksitli satışın bir kalemi ≤K bankaya geçmiş) | bu sürümde TAŞINMAZ → daraltılmış durdurma 'pos-bekleyen-kismi' (neden 'kismi-aktarim') | devir-kta-x-pos 3. describe |
| 2 | iade (K günü iadesi) | iz ters yön (out 100), iade komisyonu iadesi ters satırla | 1./2. describe |
| 3 | taksit kartı POS tahsilatı | kart iz satırı (opening 0) + kart açılışı iz kadar az (300 − 300 = 0); kart Ödenen / Kalan devirsizle aynı | 1./2. describe |
| 4 | banka POS'u + ödeme kuruluşu aynı dosyada | ikisi de; kuruluşun ters satırı 0 | 1./2. describe |
| 5 | fatura peşini POS | bu sürümde TAŞINMAZ → 'pos-bekleyen-kismi' (neden 'fatura-pesini'; aşağıda BAŞ MİMAR KARARI GEREKİYOR) | 3. describe |
| 6 | Devri Yenile (takas) — POS satırı iki kez taşınmaz | Geri Al → yeniden devir ile denendi (3 iz, 108 aynı). Devri Yenile'nin KENDİSİ denenmedi → 'SONRAKİ DEVİR TURUNA' (D4c TUR 2 notu) | 4. describe |
| 7 | v2.5.1'in GERÇEK koduyla üretilmiş veri | `git worktree add --detach /dev/shm/kta-x-v251 v2.5.1` (2525b2f98), o kodun sunucusu çalıştırılıp AYNI dünya kendi API'sinden girildi (test/fixtures/kta-x-v251/uret.mjs.txt); v2.5.1'in Mutabakat'ı yeşil; bu sürüm açınca göç zinciri koşar (54 → bu sürüm); kabulün 11 sınaması aynen yeşil | 2. describe |
| 8 | Geri Al → eski yıl AYNEN → yeniden devir | yukarıda | 4. describe |
| 9 | iki devir seçeneği | borc-alacak + sadece-bakiye | 1./2. describe |
| 10 | kayıt tahsilatı / stok satışı / Banka Fişi / Onarım Bekliyor / asıl işlemi yok POS | 'pos-bekleyen-kismi' nedenleri (kod yolu var; SINAMASI YOK — DENENMEYEN) | — |

## 6. S1 OKUYUCU TABLOSU (okuyucu · satır · iz nasıl sayılıyor · test)
| okuyucu | satır | iz nasıl | test |
|---|---|---|---|
| Cari Listesi (routes/accounts.mjs liste toplamı) | account_entries devir_role 'pos'; devir kartının iz satırı (opening 0, tarih < kart açılış satırı) | devirIz'e eklenir → toplamdan düşülür (0) | kta-x 'cari okuyucuları' + M4 |
| cari kartı / planCredit (lib/accounts.mjs, routes/accounts.mjs) | aynı | posIz yüklemi: borç / alacak 0, `posIz` alanı; planCredit'te iz | kta-x + M5 / M10 |
| taksit kartı Ödenen / Kalan / kuyruk (lib/accounts.mjs devirPaid, posIz) | kart iz satırı | devirPaid = açılış + Excel izi + POS izi (kartın açılışı iz kadar az yazıldığı için toplam tek sayım); kart satırında borç / alacak 0 | kta-x (kart [300,0],[0,1]) + M6 / M10 |
| Cari Ekstre (account-lines) | account_entries | devirRole → iz 0 | kta-x ekstre 'Dönem Sonu' |
| Alacak Yaşlandırma (receivable-aging) | account_entries devir_role 'pos' | özet satırı sayılmaz (summaryLast dışı), tutar 0 | kta-x + M7 |
| Cari Bazında Tahsilat / grup tahsilatı (account-collections) | account_entries, plan_entries | dosya DEĞİŞMEDİ — okuyucu devir_run dolu satırları zaten dönem tahsilatından dışlar (S-UZ-1, D4a tur 1); iz satırı devir_run taşıdığı için kendiliğinden 0 (yeni yıl dosyasında 2026 dönemi seçilse de) | kta-x 'Ocak tahsilatı' |
| kayıt tahsilatı (insight/case-collections) | account_entries devir_role 'pos'; devir_run'lı plan_entries | sorgudan dışlanır (kolon korumalı) | SINAMASI YOK (dünyada dosyaya bağlı cari yok) — DENENMEYEN |
| obligation-input (kuyruk rolü) | — | dosya DEĞİŞMEDİ: kuyruğun girdisi lib/accounts satırlarından (iz 0) gelir | kta-x (kart kuyruğu Kalan) |
| Ana Defter (routes/ledger.mjs rows) | iz satırları | `devir-pos:<id>` maddesi K+1: B 108.POS brüt / A 519 (iade ters); ≤K komisyonu K+1'e, karşılık 519 | kta-x Ocak 108 + M1 / M2 / M3 / M11 / M12 |
| Ana Defter devirPlans devirDate | kart iz satırı | devir tarihi yalnız açılış satırından (opening = 1) | SINAMASI YOK (carisiz kartta görünür) — DENENMEYEN |
| Alt Hesap Mizanı (bank/accounts subTrialData) | iz | 108.POS açılışı K+1 = K bakiyesi | kta-x altHesap |
| Mutabakat 519 (integrity) | iz | 519 beklenenine brüt − sigma | kta-x Mutabakat + M8 |
| Mutabakat pos:source (bank/pos.mjs) | — | DEĞİŞMEDİ: kaynak satırı (iz) yeni yılda duruyor → pos:source kendiliğinden tutar | kta-x Mutabakat yeşil |
| POS komisyonu (pos-commission) | ≤K komisyon | devir tabanı: kayıt tutuluyorsa komisyon K+1'de 519 karşılıklı | kta-x 653 + M3 |

## 7. DEVİR NEDEN DURDU
KALDIRILAN İLETİ 'pos-bekleyen' (taban fdc1f9dd8, server/lib/devir/iletiler.mjs; ön izleme örneği taban kırmızısından AYNEN — docs/kanit/2026-12-09/kta-x-kirmizi/taban-on-izleme-pos-temel-UTC.txt):
- Başlık: "Bankaya Geçmemiş POS Tahsilatı Var"
- Ne oldu: "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL."
- Neden: "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor." (başlatma reddinde "… bu yüzden devir başlatılmadı.")
- Ne yapmalı: "Banka › POS'ta valörü 31.12.2026 ya da öncesi olan bütün POS tahsilatlarının bankaya geçişini işleyin." · "Valörü 31.12.2026 tarihinden sonra olan (bankaya yeni yılda geçecek) tahsilat varsa bu sürümde devir yapılamaz; destek ekibine başvurun." · "Bekleyen tahsilat kalmayınca Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın."
- Nereye: "Banka › POS"; güvence "Verileriniz değişmedi".
EKLENEN İLETİ 'pos-bekleyen-kismi' (yalnız bu sürümde taşınamayan alt durumda; ön izleme DURDURUR + başlatma reddi aynı seçimle). Testteki gerçek çıktı (3. describe):
- Başlık: "Bankaya Geçmemiş POS Tahsilatı Yeni Yıla Taşınamıyor"
- Ne oldu: "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatlarından biri yeni yıla taşınamıyor — Ziraat POS: 15.10.2026 tarihli 1.200,00 TL tahsilat taksitli ve taksitlerinin bir kısmı son işlem tarihinde ya da öncesinde bankaya geçmiş; 30.12.2026 tarihli 600,00 TL tahsilat bir faturanın peşin tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor"
- Neden: "Bankaya geçmemiş POS tahsilatı yeni yıla POS kaydıyla birlikte açılır; bu tahsilatların türü programın bu sürümünde yeni yıla taşınamadığı için devredilirse yeni yıldaki banka aktarımı yanlış bakiye üretir, bu yüzden devir duruyor." (bakiye tutmazlığında: "… POS hesabındaki bakiyesi bekleyen kayıtlarla tutmadığı için …"; başlatma reddinde "başlatılmadı")
- Ne yapmalı (nedene göre): "Taksitlerinin bir kısmı bankaya geçmiş tahsilat için: kalan taksitler bankaya geçene kadar devri bekletin ya da destek ekibine başvurun" · "Kayıt tahsilatından, stok satışından ya da Banka Fişi'nden alınmış POS tahsilatı için: valörü son işlem tarihinde ya da öncesindeyse bankaya geçişini işleyin; değilse destek ekibine başvurun" · "Faturanın peşin tahsilatı olarak alınmış POS tahsilatı için: tahsilat bankaya geçene (valör gününe) kadar devri bekletin ya da destek ekibine başvurun" · "Banka › POS'ta Onarım Bekliyor ya da asıl işlemi bulunamayan kaydı düzeltin (Mutabakat Testi'nin POS maddesi yol gösterir)" · "Sonra Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın."
- Nereye: "Banka › POS"; güvence "Verileriniz değişmedi." İç kod / İngilizce / undefined / NaN yok (test denetler).
Bakiye tutmazlığı satırı (nedensiz): "<POS adı>: POS hesabının bakiyesi X TL, bekleyen tahsilatların neti ise Y TL; aradaki fark bir POS tahsilatına bağlı değil" (ör. 108.POS'a elle Banka Fişi). Sınaması yok — DENENMEYEN.

## 8. BEKÇİ
| dosya | fark (taban fdc1f9dd8 → uç) |
|---|---|
| server/lib/bank/repair.mjs | DEĞİŞMEDİ (`git diff` boş) |
| server/lib/bank/pos.mjs | DEĞİŞMEDİ (`git diff` boş) — pos:source izi yeni yılda kaynak satırı durduğu için kendiliğinden tutar |
| server/lib/integrity.mjs | yalnız şu bloklar: (1) `import { devirPosTraceOf } from "./bank/pos-commission.mjs";` (2) `import { DEVIR_YEARS_KEY, devirBaseOf } from "./devir/kurallar.mjs";` (3) açılış 519 denetiminde: `const posTrace = devirPosTraceOf(store, devirBaseOf(store.setting?.(DEVIR_YEARS_KEY, "") \|\| ""));` + `if (posTrace.sales.size) want[519] -= posTrace.grossMinor - posTrace.sigmaMinor;` (+ 2 satır yorum). Devirsiz dosyada taban yok → 0. |
| server/lib/general-ledger.mjs | DEĞİŞMEDİ (grup kuralı izni kullanılmadı — § 2) |
| server/lib/migrations.mjs | DEĞİŞMEDİ (§ GÖÇ) |

## 9. GÖÇ
Göç YAZILMADI (göçsüz yol yetti): devir_run (account_entries / plan_entries / fin_events) ve devir_role (account_entries, göç 62) kolonları tabanda zaten var; iz işareti bu kolonlarla. Göç 64 boş kaldı (KTA-HAZIR'ın 65'i ile çakışma yok). v2.5.1 verisi (şema 54) açılışta bu sürümün göç zinciriyle yükseldi (2. describe, `PRAGMA user_version` > 54).

## 10. DERS 59 — HANGİ YANLIŞ KOD BU TESTLERİ GEÇERDİ? (yazılı yanıt; veri ayırt edici seçildi)
| yanlış yol | kabul testinde (test/devir-kta-x-pos) neden kırmızı | e2e'de (senaryo-kta-x-pos-devir-252) | mutant |
|---|---|---|---|
| (a) 'pos-bekleyen' durdurmasını koruyan kod (taban) | kuru koşu / takas 409 (neden 'pos-bekleyen') | Ön Denetim'de 'Bankaya Geçmemiş POS Tahsilatı Var' (1 durduran), İleri pasif | taban kırmızısı (§ 3) |
| (b) Kararın öbür seçeneği B: 108.POS açılışı NET tek satır | bakiyeler aynı ama Ocak 108 Borç net 1.375 ≠ brüt 1.502,50 — veri komisyonlu banka POS'u + komisyonsuz (aktarımda) ödeme kuruluşu + iade birlikte, yani net ile brüt her POS'ta ayrışır | Ocak 108 Borç 1.180 ≠ brüt 1.200 | M1 (öldü, iki TZ) |
| (c) ≤K komisyonunu yeni yılda ikinci kez gidere yazan kod | yeni yıl 653 ≠ devirsiz Ocak 653; devir denetimi (519 / 6-7 sınıfı) kuru koşuyu durdurur | yeni yıl 653 ≠ 0 | M3 |
| (d) ters satırı unutan kod | 108.POS K+1 bakiyesi brüt → devir denetimi ve Mutabakat kırmızı | — | M2 |
| (e) izi cari bakiyesinde / kartta / yaşlandırmada sayan okuyucu | Cari Listesi / kart / ekstre / yaşlandırma devirsizden 800 (kartta 300) farklı; Mutabakat 120 farkı | cari bakiyesi 3.800 ≠ 3.000 | M4, M5, M6, M7 |
| (f) izi tahsilat raporunda sayan | Ocak Cari Bazında Tahsilat devirsizden 800 fazla | — | M10 |
| (g) açılışı K günü ya da valör / vade günü yazan | K günü: 'Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok' değişmezi kuru koşuyu durdurur; valör günü (04.01): yevmiyede K+1 (01.01) tarihli POS açılış maddesi aranır → yok | e2e Ocak ayının tamamını okur — bu yolu AYIRT ETMEZ (kabul testi eder) | M11, M14 |
| (h) iz satırını budayan kod | yeni yılda iz yok, POS bekleyen 0, 'Asıl POS İşlemi' satırı yok | POS İşlemleri'nde 30.12 satırları yok, POS Bekleyen 0 | M12 |
| (i) devir POS satırını 'Devir Açılışı (Net)' grubuna katan kod | devir denetimi 108.01 farkı (hesap bazında devirli ≠ devirsiz) | — | M13 |
| (j) taşınamayan alt durumu sessizce taşıyan kod | 3. describe: 'pos-bekleyen-kismi' maddesi yok | — | M9 |
AYIRT EDEMEDİĞİ: (1) kayıt tahsilatı / stok satışı / Banka Fişi / Onarım Bekliyor / asıl işlemi yok nedenleri ve bakiye tutmazlığı satırı ayrı ayrı sınanmadı (DENENMEYEN); (2) Devri Yenile'nin kendisi (D4c TUR 2 notu).

## 11. MUTANT TABLOSU (14 mutant × iki TZ, son test dosyası — 25 sınama; kanıt docs/kanit/2026-12-09/kta-x-mutant2/)
Komut: `MUT_TZ=<TZ> bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 python3 -I mutant2.py <kök> mut-kod mut2-cikti` (betik kanıt klasöründe; her mutant ayrı disk kopyasında — git worktree — uygulanır, test koşulur, geri alınır; kopya iş bitince `git worktree remove` ile kaldırıldı).
| mutant | dosya | ne bozuldu | UTC (pass / fail / iptal) | İstanbul | öldüren sınama / neden |
|---|---|---|---|---|---|
| M1-B-net | routes/ledger.mjs | açılış brüt yerine NET, ters satır yok (seçenek B) | 20 / 5 / 0 | 20 / 5 / 0 | 'iz satırları … K+1 açılışı brüt + ≤K komisyonunun ters satırı (DERS 59 b)' — Ocak 108 Borç beklenenden farklı |
| M2-ters-satir-yok | routes/ledger.mjs | ≤K komisyon ters satırı yok | 2 / 1 / 22 | 2 / 1 / 22 | devirliKur: 'Devir Denetimi Tutmadı' — 108.01 hesap bazında devirli ≠ devirsiz + Mutabakat (Yeni Yıl) |
| M3-komisyon-iki-kez | routes/ledger.mjs | ≤K komisyonu yeni yılda 653'e de | 2 / 1 / 22 | 2 / 1 / 22 | 'Devir Denetimi Tutmadı' — 519 ve 6/7 sınıfı farkı |
| M4-liste-izi-sayar | routes/accounts.mjs | Cari Listesi izi tutar sayar | 2 / 1 / 22 | 2 / 1 / 22 | 'Devir Denetimi Tutmadı' — Mutabakat 120: beklenen 20.100, bulunan 21.200 |
| M5-kart-izi-sayar | lib/accounts.mjs | kart iz satırı tutar sayılır | 21 / 4 / 0 | 21 / 4 / 0 | 'cari okuyucuları izi 0 sayar' |
| M6-kart-acilisi-azalmaz | devir/apply.mjs | kart açılışından iz düşülmez | 17 / 8 / 0 | 17 / 8 / 0 | 'iz satırları …' (kart plan_entries) + okuyucular |
| M7-yaslandirma-ozet | receivable-aging.mjs | iz özet satırı sayılır | 21 / 4 / 0 | 21 / 4 / 0 | 'cari okuyucuları izi 0 sayar' (Alacak Yaşlandırma) |
| M8-mutabakat-519 | integrity.mjs | 519 beklenenine iz eklenmez | 2 / 1 / 22 | 2 / 1 / 22 | 'Devir Denetimi Tutmadı' — Mutabakat Açılış Karşılığı (519) |
| M9-desteklenmeyen-durdurmaz | devir/preflight.mjs | taşınamayan alt durum durdurmaz | 24 / 1 / 0 | 24 / 1 / 0 | 'ön izleme DURDURUR: pos-bekleyen-kismi' — durdurur [] |
| M10-tahsilat-izi-sayar | lib/accounts.mjs | izi tahsilat sayar | 21 / 4 / 0 | 21 / 4 / 0 | 'cari okuyucuları izi 0 sayar' (Ocak tahsilatı / Ödenen) |
| M11-K-gunu-acilis | routes/ledger.mjs | açılış K+1 yerine K günü | 2 / 1 / 22 | 2 / 1 / 22 | 'Devir Denetimi Tutmadı' — 108.01 + Mutabakat |
| M12-iz-budanir | devir/apply.mjs | iz satırı budanır (keepPosTrace yok) | 2 / 1 / 22 | 2 / 1 / 22 | 'Devir Denetimi Tutmadı' — 108.01 + Mutabakat |
| M13-iz-devir-net-grubuna | routes/ledger.mjs | devir POS satırı row.devir alır ('Devir Açılışı (Net)' grubuna) | 2 / 1 / 22 | 2 / 1 / 22 | 'Devir Denetimi Tutmadı' — 108.01 hesap bazında devirli ≠ devirsiz |
| M14-valor-gunu-acilis | routes/ledger.mjs | açılış K+1 yerine K+4 (= valör günü 04.01) | 21 / 4 / 0 | 21 / 4 / 0 | 'iz satırları … K+1 açılışı brüt …' — 'yevmiyede POS açılışı' (K+1 tarihli madde yok) |
SONUÇ: 28 / 28 öldü (14 mutant × iki TZ; yaşayan yok). M14 sonradan eklendi (valör / vade günü yanlış yolu — DERS 59 g), ayrı koşu mut3-M14.log. 'İptal 22' olanlarda programın kendi devir denetimi kuru koşuyu durdurdu (before kancası) — öldüren neden AÇIK Türkçe 'Devir Denetimi Tutmadı' cümlesi, sözdizimi / çökme değil (ham çıktı okundu — ders 38).

## 12. YEŞİL — SON HÂLİYLE (iki TZ, temiz ağaç)
`node --test test/devir-kta-x-pos.test.mjs` — UTC 25 / 25 (18,5 sn), İstanbul 25 / 25, çıkış 0, iptal / atlanan 0 (§ 3 tablosu). Test dosyasından sonra kod / test değişmedi (sonraki commit'ler kanıt ve rapor; e2e dosyası ayrı, § 13).
E2E (§ 13) 23 / 23 iki TZ; komşu (§ 14) — UTC ve İstanbul.

## 13. E2E — test/e2e/senaryo-kta-x-pos-devir-252.mjs (YENİ; ci.yml'de YOK)
Akış (insan hızı, onay kodu klavyeyle): banka POS'u (Ziraat, %2,5 BSMV dahil, komisyon satışta) + ödeme kuruluşu (Kuruluş, KDV hariç, komisyon aktarımda) → 30.12 cariden POS 800 + 400 → saat 02.01.2027 → Yönetim › Yıl Sonu Devri → Başlat → Ön Denetim → Seçenekler → Ön İzleme → Onay → Devri Başlat → program bir kez yeniden başlar → Devir Tamamlandı → yeni yıl Banka › POS (POS İşlemleri, POS Ödeme Takvimi) → saat 04.01 → Şimdi Aktar.
| koşu | sonuç | kanıt |
|---|---|---|
| YENİ, TZ=UTC | 23 / 23 GEÇTİ, çıkış 0 | docs/kanit/2026-12-09/kta-x-e2e/2026-12-09/kta-x-e2e-UTC.{json,log} |
| YENİ, TZ=Europe/Istanbul | 23 / 23 GEÇTİ, çıkış 0 | …/kta-x-e2e-Istanbul.{json,log} |
| TABAN fdc1f9dd8, TZ=UTC | 3 / 8 — 5 başarısız (Ön Denetim'de 1 durduran neden; 'Bankaya Geçmemiş POS Tahsilatı Var' cümlesi ekranda; İleri pasif; plan boş; Seçenekler'e geçilemedi) | docs/kanit/2026-12-09/kta-x-kirmizi-son/2026-12-09/kta-x-taban-e2e-UTC.{json,log} + ekran-taban-01-on-denetim-pos-bekleyen-durdurur.png |
İlk UTC koşusunda iki beklenti YANLIŞTI (ben yazmıştım, program değil): (1) 'Ocak 108 bakiyesi = POS Bekleyen (Net) 1.168' — doğrusu devirsiz K'deki 108 bakiyesi 1.180 (ödeme kuruluşunun komisyonu + KDV'si 12 aktarımda düşülür; POS Bekleyen (Net) bunu önceden düşer); (2) '653 = 10' — KDV'li kuruluş komisyonu aktarımda sağlayıcı carisinden kesilir, gideri sağlayıcının faturasıyla yazılır → yeni yıl 653 = 0. Beklenti devirsiz sayıdan alınacak şekilde düzeltildi (devirli = devirsiz ilkesi; kabul testi 653'ü devirsizle zaten karşılaştırıyordu), ön koşul olarak 'devirsiz K'de 108 = 1.180' eklendi. Program DEĞİŞMEDİ.
EKRAN GÖRÜNTÜLERİ (bakıldı): docs/kanit/2026-12-09/kta-x-e2e/ekran-{UTC,Istanbul}/01–07.
- 01 Ön Denetim: 'Devri Durduran Nedenler 0 — Devri durduran neden yok.'; uyarılar (Aralık mahsubu, yeniden başlatma, Aralık belgeleri) — POS cümlesi yok. Taban görüntüsünde aynı yerde kırmızı 'Bankaya Geçmemiş POS Tahsilatı Var … Ziraat POS 780,00 TL ve Kuruluş POS 400,00 TL'.
- 02 Ön İzleme: Devir Raporu, 'Devri Durduran Neden Yok', Uyarı 3.
- 03 Onay: şirket kodu 001 yazılı, 'Devri Başlat'.
- 04 Devir Tamamlandı: '2026 yılı 31.12.2026 tarihinde devredildi', yedek adı, durduran 0.
- 05 yeni yıl POS İşlemleri: 30.12 Ziraat POS brüt ₺800,00 / komisyon ₺20,00 / net ₺780,00; Kuruluş POS ₺400,00 / ₺10,00 / ₺388,00 — devir öncesiyle AYNEN; 'POS Bekleyen (Net) ₺1.168,00'; 'Şimdi Aktar' pasif (valör 04.01).
- 06 POS Ödeme Takvimi: valör 04.01.2027, net 780 + 388 'Bekliyor', toplam ₺1.168,00.
- 07 aktarımdan sonra: '2 POS gün sonu fişi bankaya yazıldı.', POS Bekleyen ₺0,00.
GÖRÜNÜM NOTU (yalnız gözlem, bu turun işi değil): 05'te 'Provizyon süresi geçti; POS İadesi yapın.' yanında 'İptal Et' bağlantısı da görünüyor (tabanda da aynı davranış); pencere arkasında bulanık kırmızı bir bildirim kartı var (okunamadı — sayfa hatası yok sınaması yeşil). Yeni düğme / kutu eklenmedi (ders 57 kapsamı yok).

## 14. KOMŞU (ders 10 / 58 / 60) — test/ taramasıyla 439 dosya (`komsu.py`: devir · POS / alt hesap · cari okuyucuları · Mutabakat / güvenilirlik + 5 kaynak tarayıcı), üç parça (≤ 30 dk), kanıt docs/kanit/2026-12-09/kta-x-komsu/
| parça | TZ | dosya | sonuç | not |
|---|---|---|---|---|
| 1 (accounts-stock … devir-d3-olgu) | UTC | 146 | 1312 / 1316 — 4 başarısız | accounts-stock ve banka-210-altin SIGKILL (~15:00 OOM); banka-210-post-statik (keepPosTrace izinli listede değildi → 88e8de992); defter-kaynak-iz-250 (devir_role kilit izinde / istisnada değildi → 5a607be48) |
| 2 (devir-d3-plan … hakem-k5) | UTC | 146 | 1211 / 1213 — 2 başarısız | devir-hiz-onizleme (veride DURDURUR kalmadı → 4b9c7c2e2); goc-243-iade-ref ENOENT (paylaşılan sürüm kodu önbelleğinde v2.4.2 kopyası yarışta yarım — tek başına yeniden koşuldu) |
| 3 (hesap-plani-sinif-250 … yazim-duzeni) | UTC | 147 | 1784 / 1784 GEÇTİ | |
| YENİDEN (OOM — yeniden koşuldu) — accounts-stock, banka-210-altin, banka-210-post-statik, defter-kaynak-iz-250, devir-hiz-onizleme, goc-243-iade-ref + 5 kaynak tarayıcı (yeni e2e işlendikten sonra), --test-concurrency=1 | UTC | 11 | 127 / 127 GEÇTİ | docs/kanit/2026-12-09/kta-x-komsu-yeniden/ |
| aynı | İstanbul | 11 | 127 / 127 GEÇTİ | aynı |
| 1–12 / 12 (01:16 ana oturum bildirimi: --test-concurrency=1 → parça başına ≤ ~6,5 dk; 10.12 01:24–03:05) | İstanbul | 439 | 4330 / 4330 GEÇTİ (12 parçanın hepsi çıkış 0; iptal / atlanan 0) | docs/kanit/2026-12-09/kta-x-komsu/2026-12-10/kta-x-komsu-Istanbul-12-{1..12}; parça 1 ve 2 ölçüm kilidi beklemesinden sonra koştu |
DERS 60 satırları (ayrı): mutabakat-213, mutabakat-araci-uyari-250, mutabakat-cekirdek, mutabakat-yil-donumu, guvenilirlik-221-ariza, guvenilirlik-221-bulgular, guvenilirlik-221-goc, guvenilirlik-221-rastgele, guvenilirlik-221-tatbikat — hepsi UTC parça 2–3'te GEÇTİ; İstanbul'da güvenilirlik beşi parça 8 / 12'de (291 / 291), mutabakat dördü parça 11 / 12'de (352 / 352) GEÇTİ.
SAYI NOTU: UTC üç parçanın toplamı 4313, İstanbul 4330 — fark 17; olası neden UTC parça 1'de SIGKILL'lenen iki dosyanın alt sınamalarının sayılamaması (yeniden koşuda ayrı koşuldu, 127 / 127); ayrıştırılmadı (DOĞRULANMADI).
DÜZELTİLEN KOMŞU KIRMIZILARI (bilerek; eski kodda kırmızı değildi — yeni kodun yan etkisi):
- test/bank-post-izinli.json: keepPosTrace girdisi (devir KOPYASINDA iz işareti; account_entries / plan_entries / fin_events UPDATE; tutar değişmez; canlı dosyaya yazmaz). K6 statik 6 / 6.
- test/defter-kaynak-iz-250.test.mjs EXCEPTIONS: account_entries.devir_role ('yalnız devir uygulayıcısı yazar'; kaynak taraması devir-d4a4-kilit-istisna) — BİLEREK DEĞİŞTİ yorumuyla. 'Dürüst' sınaması (istisnalar türetmede okunuyor) yeşil.
- test/devir-hiz-onizleme.test.mjs: veriye fatura peşini POS'u (taşınamayan alt durum) eklendi — cari POS tahsilatı artık durdurmadığı için testin DURDURUR koşulu (DERS 59) korunur. 5 / 5.

## 15. HIZ (ders 47 / 53) — temiz 100 bin (/root/destek-ortam/temiz-100k), her koşu TAZE kopya, `flock -x -w 3600 /root/destek-ortam/olcum.lock`, TZ=UTC; kanıt docs/kanit/2026-12-09/kta-x-hiz/
ABBA sırası: eski 16:14 → yeni 16:25 → yeni 16:35 → eski 16:46 (bitti 16:56). /proc/loadavg her koşu başında ve sonunda yazıldı: 1,05 / 1,37 / 1,78 / 1,02 başta, 1,28 sonda — dördü de GEÇERLİ (yük ≤ 2 = çekirdek sayısının yarısı). Her okuma 3 kez; tabloda medyan (ms), A = eski iki koşunun, B = yeni iki koşunun ortalaması.
NOT (30 dk bölme): ABBA dört koşu tek çağrıda ~42 dk sürdü (her koşu ~10,5 dk, her biri ayrı .json / .log); kopma olsaydı yalnız yarım koşu yinelenecekti — bir sonraki ölçümde her koşu ayrı çağrı olmalı.
| okuma | eski 1 | yeni 2 | yeni 3 | eski 4 | A (eski) | B (yeni) | fark |
|---|---|---|---|---|---|---|---|
| devirsiz Cari Listesi | 730 | 673 | 896 | 856 | 793 | 785 | ≈ |
| devirsiz cari kartı (en büyük cari) | 169 | 147 | 209 | 161 | 165 | 178 | ≈ (+13 ms) |
| devirsiz Alacak Yaşlandırma | 2.293 | 2.125 | 2.160 | 2.330 | 2.312 | 2.143 | −7 % |
| devirsiz Mutabakat Testi | 9.205 | 8.196 | 9.106 | 8.921 | 9.063 | 8.651 | −5 % |
| devirsiz Ana Defter | 3.837 | 3.185 | 3.866 | 3.838 | 3.838 | 3.526 | −8 % |
| devirsiz Alt Hesap Mizanı | 2 | 2 | 2 | 2 | 2 | 2 | = |
| devir ön izleme (2.) | 21.403 | 18.875 | 21.143 | 20.440 | 20.922 | 20.009 | ≈ |
| kuru koşu | 62.262 | 56.901 | 63.527 | 63.321 | 62.792 | 60.214 | ≈ |
| ön izleme (3.) | 19.713 | 20.115 | 20.542 | 22.248 | 20.981 | 20.329 | ≈ |
| takas | 65.929 | 68.747 | 61.619 | 62.499 | 64.214 | 65.183 | ≈ (+1,5 %) |
| yeni yıl Mutabakat (takas sonrası) | 3.121 | 3.408 | 2.822 | 2.971 | 3.046 | 3.115 | ≈ |
| devirli Cari Listesi | 816 | 748 | 569 | 627 | 722 | 659 | ≈ |
| devirli cari kartı | 23 | 19 | 22 | 16 | 20 | 21 | = |
| devirli Alacak Yaşlandırma | 1.614 | 1.370 | 1.594 | 1.293 | 1.454 | 1.482 | ≈ |
| devirli Mutabakat Testi | 2.295 | 2.758 | 2.622 | 2.218 | 2.257 | 2.690 | **+19 % (+433 ms)**; döngü en çok 2.363 / 2.319 → 3.016 / 2.653 |
| devirli Ana Defter | 1.430 | 1.490 | 1.443 | 1.281 | 1.356 | 1.467 | +8 % (+111 ms) |
| devirli Alt Hesap Mizanı | 2 | 2 | 2 | 2 | 2 | 2 | = |
Yanıt özetleri (sha, zaman alanları hariç): Cari Listesi, Yaşlandırma, Mutabakat, Ana Defter, Alt Hesap Mizanı eski = yeni (devirsiz ve devirli, dört koşu). Cari kartı özeti eski ≠ yeni (devirsiz ve devirli) — nedeni § 16'da (yalnız eklenen `devirRole` alanı).
DEĞERLENDİRME: devirsiz yollarda kötüleşme yok. Devirli Mutabakat Testi +433 ms (100 bin satırda 2,3 → 2,7 sn) ve devirli Ana Defter +111 ms TUTARLI (iki yeni koşu da iki eski koşudan yavaş) — X'in eklediği devir POS izi okuması (integrity 519 beklenenine `devirPosTraceOf`, ledger rows()'ta devir POS bloğu); bu veride POS izi YOK, yani maliyet izin varlığını sorgulamaktan. Kullanıcının 09.12 14:49 'bu civarlardaysa düzeltme yapmayalım' kararının kapsamına girip girmediği BAŞ MİMAR'ın (§ BAŞ MİMAR KARARI GEREKİYOR).
POS'LU 100 BİN (OLC_POS = 50; ayrı çağrı, 17:15–17:42, yük 1,11 → 1,16, GEÇERLİ): veriye 'Ölçüm POS Hesabı' + 'Ölçüm POS' ve 30.12 tarihli 50 POS tahsilatı (50 bekleyen). YENİ: ön izleme DURDURUR [] (19,4 sn), kuru koşu 'done' (57,5 sn, kırmızı değişmez yok), takas 'done' (56,6 sn), yeni yıl Mutabakat 99 / 99 yeşil (2,9 sn), devirli Ana Defter 1.357 ms, yeni yılda 50 POS izi satırı. TABAN: ön izleme DURDURUR ['pos-bekleyen'] (16,0 sn) — eski kod burada durur.

## 16. DEVİRSİZ EŞDEĞERLİK (BM netleştirmesi (c)) — kanıt docs/kanit/2026-12-09/kta-x-esdeger/
Devir YAPILMAMIŞ dosyada aynı dünya (banka POS'lu cari tahsilatı, ödeme kuruluşu, taksit kartı POS'u, fatura peşini POS'u, K günü iadesi, Ocak aktarımı) taban fdc1f9dd8 ve yeni kodda programın API'siyle kuruldu (betik esdeger.mjs.txt); 30 okuma (Cari Listesi, üç cari kartı, taksit kartı, Mutabakat Testi, Ana Defter tüm / Ocak, Alt Hesap Mizanı tüm / K yılı, POS listesi, Genel Bakış, Vade Takip, Rapor Merkezi'nin 16 raporu, iki cari ekstresi, Cari Mizanı) zaman alanı ve kimlik ayıklanarak karşılaştırıldı.
| TZ | taban | yeni | fark |
|---|---|---|---|
| UTC | çıkış 0 | çıkış 0 | 8 — hepsi `/cari{M,F}/data/entries[i]/devirRole` ANAHTARI (tabanda yok, yenide ''); SAYI / METİN farkı 0 |
| Europe/Istanbul | çıkış 0 | çıkış 0 | aynı 8 anahtar; sayı farkı 0 |
Hüküm: devirsiz dosyada gözlenebilir SAYI değişmedi. Cari kartı yanıtına boş `devirRole` alanı eklendi (istemci okumuyor; § BAŞ MİMAR KARARI GEREKİYOR 3). HIZ § 15'te de cari kartı özetinin farkı yalnız bu alan.

## 17. KÂHİN / SÜRÜCÜ (taban ↔ yeni, iki TZ) — kanıt docs/kanit/2026-12-09/kta-x-kahin/
`npm run test:kahin-cari` ve `npm run test:kahin-defter` karşılığı (kahin1.sh: taban fdc1f9dd8 diskteki ayrı kopyada, yeni dal ucunda; TMPDIR diskte). Kâhin verisi POS bekleyen devir durumu içermiyor → beklenen: iki tarafta AYNI sayı, 0 fark.
| kâhin | TZ | taban | yeni |
|---|---|---|---|
| defter | UTC | 187 / 187 GEÇTİ | 187 / 187 GEÇTİ |
| defter | İstanbul | 187 / 187 GEÇTİ | 187 / 187 GEÇTİ |
| cari | UTC | 29806 / 29806 GEÇTİ | 29806 / 29806 GEÇTİ |
| cari | İstanbul | 29806 / 29806 GEÇTİ | 29806 / 29806 GEÇTİ |
HÜKÜM: sekiz koşunun sekizi GEÇTİ; taban ↔ yeni sayılar aynı (iki TZ). Kâhin cari ve defter POS bekleyen devir durumunu içermiyor → X'in yeni davranışını kâhin DENETLEMİYOR (§ 25 KÂHİN BAKIMINA GİRDİ); bu koşu yalnız 'X başka bir sayıyı bozmadı' kanıtıdır.
Kâhin cari taban UTC ilk zincirde koşmamıştı (yük kilidi beklemesi — 75 çıkışı olası; günlük okunamadı); 10.12 00:43'te yeniden koşuldu, GEÇTİ. 10.12 00:22 kapsayıcı yeniden başlaması /dev/shm kopyasını sildi; taban kopyası diske yeniden kuruldu (koşular ondan sonra).

## 18. KURU BİRLEŞİM (`git merge-tree --write-tree`)
| karşı uç | sha | sonuç |
|---|---|---|
| claude/epic-thompson-w0lc2l (ilk deneme) | 44e12e0c1 | çakışmasız |
| origin/claude/ajan-252-kta-hazir (ilk deneme) | 8f9543aad | çakışmasız |
| claude/epic-thompson-w0lc2l (10.12 ~01:15, güncel uç) | 9bce54ce6 | çakışmasız (ağaç 95d7c1c6a), çıkış 0 |
| origin/claude/ajan-252-kta-hazir (10.12 ~01:15, güncel uç) | 9660d1ee0 | çakışmasız (ağaç 45c1af3b7), çıkış 0 |
Not: KTA-HAZIR da apply.mjs'e (tür işareti bloğu) ve routes/accounts.mjs'e (tür değişikliği reddi) dokunuyor; metin çakışması yok, ama birleşimden sonra iki işin testleri BİRLİKTE koşulmalı (devir-kta-x-pos + KTA-HAZIR'ın testleri; apply.mjs ortak).

## 19. CI LİSTESİNE EKLENECEK (ana oturum; .github/** ve package.json bu turda YAZILMAZ)
- package.json: `"test:senaryo-kta-x-pos-devir-252": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-kta-x-pos-devir-252.mjs",`
- ci.yml e2e işi: `- run: node tools/kanit.mjs kos e2e-senaryo-kta-x-pos-devir-252 npm run test:senaryo-kta-x-pos-devir-252` (d4a11 satırının yanına) + Doğrulama Kapısı `--beklenen` listesine `e2e-senaryo-kta-x-pos-devir-252`.
- release.yml: `- run: npm run test:senaryo-kta-x-pos-devir-252` (ci-kapi-listesi ci.yml ↔ release.yml aynılığını denetler — ikisi birlikte).
- Birim test test/devir-kta-x-pos.test.mjs `npm test`'in test/ taramasıyla kendiliğinden girer (ek satır gerekmez).
- Ekledikten sonra komşu: test/ci-kapi-listesi, test/kanit-araci, test/lisans-servisi-izolasyonu, test/platform-tasinabilirlik, test/yazim-duzeni (ders 58; bu turda beşi de yeni e2e ile yeşil — ci-kapi-listesi yalnız ci ↔ release aynılığını denetlediği için e2e'nin listede olmaması onu kırmadı).

## 20. BAŞ MİMAR KARARI GEREKİYOR
1. TAŞINAMAYAN POS ALT DURUMLARI hâlâ durdurur ('pos-bekleyen-kismi', kalem başına neden cümlesi): fatura peşini, kayıt (dosya) tahsilatı, stok satışı, taksitlerin bir kısmı ≤ K bankaya geçmiş, Banka Fişi'nden yazılmış, Onarım Bekliyor, asıl işlemi bulunamayan + POS bakiyesi ↔ bekleyen net tutmazlığı. Gerekçe: bunların ≤ K iz satırı cari hesap satırı değil (fatura / kayıt / stok / banka fişi tabloları), iz işareti (devir_role) ve okuyucu kuralı yalnız account_entries için yazıldı; kısmi aktarımda kartın yarısı eski yılda kapanmış. SEÇENEKLER: (A) bu sürümde böyle kalsın (en sık durum — cariden POS tahsilatı — çözüldü; kalanlar ileti + ne yapmalı ile durur) — ÖNERİ; (B) sonraki devir turunda fatura peşini ve kayıt tahsilatı için aynı iz düzeni (iz işareti invoices / payments tarafına; okuyucular: Açık Faturalar, kayıt tahsilatı raporu, case-collections) — dosya sınırı dışı (routes/invoices.mjs YAZILMAZ). Uç durum (banka fişi, onarım, kaynaksız) BİLİNEN SINIR olarak kalabilir.
2. HIZ: devirli Mutabakat Testi +19 % (100 binde 2.257 → 2.690 ms) ve devirli Ana Defter +8 % (1.356 → 1.467 ms), iki yeni koşuda tutarlı; devirsiz yollarda kötüleşme yok (§ 15). Kullanıcının 09.12 14:49 'bu civarlardaysa düzeltme yapmayalım' kararının kapsamında mı? Önerim: kapsamında (mutlak artış < 0,5 sn, yalnız devirli dosyada); değilse sorgu iz varlığını önce tek COUNT ile denetleyip yoksa atlayacak şekilde daraltılabilir (integrity devirPosTraceOf, ledger rows()).
3. Cari kartı yanıtına (`/api/workspace/accounts/:id` entries) eklenen `devirRole` alanı devirsiz dosyada '' — sayı değişmiyor, istemci okumuyor; JSON şekli değişti. Önerim: kalsın (iz satırını istemcinin ileride 'Devir İzi' diye gösterebilmesi için); istenirse yalnız devirli satırda gönderilir.

## 21. KULLANICIYA SORULMALI
YOK — para kuralı S-D4A11-2 = A ile verilmiş; devirli sayılar devirsiz sayılarla aynı (kabul testi ve e2e bunu karşılaştırıyor), kâhin farkı yok.

## 22. SONRAKİ SÜRÜME
- ≤ K'de bankaya geçmiş (kapanmış) satışların 'Asıl POS İşlemi' bağının devir kopyasında budanması — taban davranışı, X değiştirmedi.
- HIZ betiğinin her koşusu ayrı çağrı (30 dk bölme; § 15 notu) — ölçüm aracı iç bakımı.
- § 13 görünüm notu ('İptal Et' bağlantısı provizyon süresi geçmiş satırda; arkadaki bulanık bildirim kartı) — tabanda da aynı, X'in işi değil.

## 23. SONRAKİ DEVİR TURUNA
- X.4 #6 Devri Yenile (POS izli dosyada yenile → iz satırlarının yeniden işaretlenmesi) — D4c TUR 2'ye NOT (bu turda yalnız Geri Al → yeniden devir denendi: aynı sayılar).
- § 20 (1) B seçilirse fatura peşini / kayıt tahsilatı izi.

## 24. D5'E
- Devir Raporu'nda yeni yıla taşınan bekleyen POS'lar ayrı bölüm olarak (POS başına brüt / komisyon / net, valör) — bugün ön izlemede newYear.pos.posBazinda var, raporun ekran düzeni D5'in işi.

## 25. KÂHİN BAKIMINA GİRDİ (kâhin kodu görmez — yalnız kural cümleleri)
- K'de bankaya geçmemiş POS tahsilatı devri durdurmaz. K+1 açılışında: POS alt hesabı (108.T) BORÇ = bekleyen satışların BRÜTÜ, karşı 519 ALACAK; ≤ K'de yazılmış komisyon için ters satır (108.T ALACAK / 519 BORÇ); ödeme kuruluşunda (KDV hariç, komisyon aktarımda) ters satır 0.
- Yeni yıl 653 = devirsiz K'deki 653'ün yeni yıla düşen kısmı (banka POS'unda satış anındaki komisyon eski yılda kalır; kuruluşta gider sağlayıcının faturasıyla).
- ≤ K'de kalan iz satırları (cari tahsilatının POS hareketi) yeni yıl okuyucularında 0 sayılır: cari bakiyesi, Cari Listesi, ekstre, taksit kartı ödenen, yaşlandırma, Cari Mizanı.
- Ocak aktarımı devirli ve devirsiz dosyada aynı banka / POS / 653 sayılarını verir.

## 26. KILAVUZ ÖNERİSİ (kılavuza dokunulmadı)
Yıl Sonu Devri bölümüne kısa hap: "Bankaya henüz geçmemiş POS tahsilatları devri durdurmaz; yeni yılda Banka › POS'ta aynı tutar ve valörle görünür, valör günü 'Şimdi Aktar' ile bankaya geçer. Fatura peşini, kayıt tahsilatı, stok satışı ya da Banka Fişi'nden alınmış POS tahsilatı varsa program devri durdurur ve ne yapılacağını yazar."

## 27. DOĞRULANMADI / DENENMEYEN
- DOĞRULANMADI: case-collections (Kasa tahsilat raporunda POS izinin 0 sayılması) ve ledger devirDate yolu için ayrı kalıcı test YOK (kabul testi dolaylı okuyor; mutant tablosunda bu iki satır yok).
- DENENMEYEN: taşınamayan alt durumların yalnız 'fatura-pesini' denendi (birim + devir-hiz-onizleme); kayit-tahsilati, stok-satisi, kismi-aktarim, onarim, banka-fisi, kaynaksiz ve 'bakiye tutmuyor' satırı test edilmedi (ileti kodu okundu). Devri Yenile POS izli dosyada (D4c TUR 2). Windows (CI'de görülecek). 1 milyon satır (S-HIZ20-1: son adayda UD). İki şirket. HIZ İstanbul'da koşulmadı (UTC ABBA + OLC_POS).
- Ders listesinden uygulananlar: 2, 3, 5 (kâhin kodu görmeden; taban ↔ yeni), 6, 7 (taban kırmızısı + 28 mutant), 10 / 58 / 60 (komşu taraması, tarayıcılar, mutabakat / güvenilirlik ayrı satır), 12 (e2e insan hızı + klavye), 13 (sahte saat), 15 / 52 (ABBA, özel kilit, loadavg), 17 (v2.5.1 gerçek kodu verisi), 23 (eski kod ayrı worktree), 24 (disk), 36, 44, 47 / 53, 55 (parça ≤ 30 dk), 56, 59.

## 28. COMMIT'LER, DAL UCU, YENİDEN KOŞMA KOMUTLARI
Commit'ler (taban fdc1f9dd8 → uç; kod: c49e99ffb, e4e5008ba, b5c8d093d, 0ce9e0983, 88e8de992, 5a607be48, 4b9c7c2e2, f8e81885c — kalanı rapor / kanıt): `git log --oneline fdc1f9dd8..claude/ajan-252-kta-x` (30 commit).
Dal ucu: `git ls-remote origin claude/ajan-252-kta-x` → (son iletide yazılır).
Yeniden koşma (dal ucunda; çalışma kökünde):
- Birim: `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/devir-kta-x-pos.test.mjs` ve `TZ=Europe/Istanbul …` (beklenen 25 / 25).
- Taban kırmızısı: `git worktree add --detach <ayrı klasör> fdc1f9dd8`, yeni test dosyasını oraya kopyala, aynı komut (beklenen 1 geçti / 2 başarısız / 22 iptal; neden 409 'Ön Denetim Devri Durdurdu', `["pos-bekleyen"]`).
- E2E: `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node --disable-warning=ExperimentalWarning test/e2e/senaryo-kta-x-pos-devir-252.mjs` (beklenen 23 / 23; ekran görüntüleri çıktı klasöründe).
- Komşu: test/ taraması listesi docs/kanit/2026-12-09/kta-x-komsu/*.json'daki `komut` alanında AYNEN (12 parça, --test-concurrency=1).
- Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter` (iki TZ; taban kopyasında da).
- Mutasyon: docs/kanit/2026-12-09/kta-x-mutant2/ (mutant listesi ve özetler; M14 ayrı).
- Hız: docs/kanit/2026-12-09/kta-x-hiz/ (betik + ABBA çıktıları; `flock -x -w 3600 /root/destek-ortam/olcum.lock`).
Temizlik: taban kopyası (diskteki worktree) ve geçici klasör kaldırıldı; mutasyon kopyası daha önce kaldırılmıştı. /dev/shm'deki eski taban worktree'sinin git kaydı (kapsayıcı yeniden başlamasıyla klasörü silinmiş) budanmadı — `git worktree prune` başka ajanların kayıtlarına da dokunabileceği için ana oturuma bırakıldı.
