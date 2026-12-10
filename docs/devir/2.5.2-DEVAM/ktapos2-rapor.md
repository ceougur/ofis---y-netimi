# KTA-POS2 — rapor (S-KTAPOS-2 = A, S-KTAPOS-1 = B, (2b); 2.5.2 devir turu)

Yazan: KTA-POS2 kod ajanı (taban `t252-ktapos2-taban` a2564b477; yedek dalı `claude/ajan-252-ktapos2`). Görev metni `docs/devir/2.5.2-DEVAM/ktapos2-istem.txt`;
tasarım notu `docs/devir/2.5.2-DEVAM/ktapos2-tasarim.md` (adım 0'da, koddan ÖNCE). Bu rapor adım adım yazılır ve her bölüm hemen commit edilir.
Bu rapordaki sayılar AJANIN BİLDİRDİĞİDİR — ana oturum yeniden koşmadan kanıt değildir (ders 16).


## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

| Ekran / yol | Önce (taban) | Sonra | Örnek sayı (kabul testi dünyası) |
| --- | --- | --- | --- |
| Yönetim › Yıl Sonu Devri — ön denetim / kuru koşu / takas | K'de bankaya geçmemiş KAYIT (DOSYA) TAHSİLATI ya da STOK SATIŞI POS'u varsa DURUR (409 `on-denetim`: "… bir kayıt (dosya) tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor …" / "… bir stok satışında alınmış …") | DURMAZ; bekleyen kısım yeni yıla taşınır (S-D4A11-2 = A: K+1 B 108.POS BRÜT / A 519 + ≤K satış günü komisyonunun ters satırı; ödeme kuruluşunda 0) | DOSYA-K1 1.800 TL 6 taksit (üçü ≤K geçti) → 900; DOSYA-K2 500 (Kuruluş); Toner 600 TL 3 taksit (ikisi geçti) → 200; Toner 300; Kağıt 320 (Kuruluş) |
| Aynı | Kendi ≤K iadesi olan KISMİ kayıt DURDURUR (`kismi-iade`) | DURMAZ ((2b)): satış ve iadesi yalnız ≤K bankaya geçmemiş kalemleriyle taşınır; satışın bütünü ve yeni yılda olmayan ≤K iade parçası `devir_base`'e | 1.200 / 3 taksit, 05.12 iade 500 (400 son taksitten, 100 ikinciden) → satış 400, iade 400 taşındı; taban {brüt 1.200, iade 100} |
| Banka › POS İşlemleri › İade (devirli dosyada kısmi taşınmış kayda) | Üst sınır TAŞINAN KISIM: "satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL" → 409 (devirsiz aynı istek 200) | Üst sınır KAYDIN BÜTÜNÜ (S-KTAPOS-1 = B), devirli = devirsiz; ret iletisi bütünü yazar | (2b) dünyası: 600 kabul; ardından 200 → 409 "satış 1.200,00 TL, önceki iadeler 1.100,00 TL, bu iade 200,00 TL." (iki dosyada AYNI) |
| Yeni yıl stok ekranları (Stok Listesi, stok kartı, Stok Değerleme, Rapor Merkezi stok raporları), kayıt ekranları (kayıt kartı tahsilatları, Kayıt Tahsilatları, Kullanıcı Raporu Tahsilat toplamı) | (devir yapılamıyordu) | ≤K izi GÖRÜNMEZ (miktar / değer / tutar 0); sayılar devirsizle aynı | Toner 5 / 500, Kağıt 16 / 800 iki dosyada; Kullanıcı Raporu Tahsilat devirlide 0 (iz sayılsa 1.400) |
| Devir Raporu › Bekleyen POS | (devir durduğu için yok) | Yeni türler POS başına brüt / komisyon / net + valör aralığına girer | Ziraat 1.400 / 59,50 / 1.340,50 (Valör 04.01.2027–15.03.2027); Kuruluş 820 / 0 / 820; TOPLAM 2.220 / 59,50 / 2.160,50 |
| Devirsiz dosya | — | DEĞİŞMEZ (göç 67 sütunları '' ; süzgeç hiçbir satırı dışlamaz; `devir_base` boş → iade denetimi aynı) | göç testi: v2.4.4 → v2.5.1 dosyası 54 → 67, satır sayıları, Mutabakat, Stok Listesi, Kayıt Tahsilatları aynı |

## 2. DEĞİŞEN DOSYALAR (dosya sınırı içinde)

`server/lib/migrations.mjs` (yalnız göç 67) · `server/lib/devir/apply.mjs` (keepPosTrace payments / stock_moves izi, pruneNewYear `notTrace`, Y1 / Y3 değişmez süzgeci,
carryPartialPos yeniden yazıldı — (2b) + `devir_base`) · `server/lib/devir/plan-reader.mjs` (kayıt / stok / kısmi-iade nedenleri kalktı; stockQtyAt rol süzgeci) ·
`server/lib/devir/devir-worker.mjs` (canlı K miktarı rol süzgeci; writtenRows'a payments) · `server/lib/devir/renew.mjs` (rolü bilen silme) · `server/routes/ledger.mjs`
(devir POS bloğuna payments / stock_moves; 336 beklenen süzgeci) · `server/lib/bank/pos-commission.mjs` (devirPosTraceOf payments / stock_moves) · `server/lib/bank/pos.mjs`
(S-KTAPOS-1: devirBaseOf / grossOf / allRefundedOf; origins / originOf / writeRefund / restoreSale / pos:refund) · okuyucu süzgeçleri: `server/routes/stock.mjs`,
`server/lib/stock-valuation.mjs`, `server/routes/report-center.mjs`, `server/lib/integrity.mjs`, `server/lib/integrity-scope.mjs`, `server/lib/insight/case-collections.mjs`,
`server/lib/profile.mjs`, `server/routes/reports.mjs`, `server/routes/workspace.mjs`, `server/routes/plan-transfer.mjs`. Testler: yeni `test/devir-ktapos2.test.mjs`,
`test/devir-ktapos2-goc.test.mjs`, fikstür `test/fixtures/ktapos2-v251/`; BEKLENTİ BİLEREK DEĞİŞTİ: `test/devir-ktapos.test.mjs` (S-KTAPOS-1 ve (2b)), sürüm iğneleri 63 → 67
(`devir-d4a1-goc`, `devir-d4a2-goc`, `devir-d4a6-v251-zincir`, `donmus-defter-250`, `donmus-defter-yasam-250`, `kural-farki-kapi-disi-250`). YAZILMAZ listesindeki hiçbir
dosyaya dokunulmadı. `swap.mjs` / `undo.mjs` değişmedi (gerek çıkmadı: Geri Al yedekten döner; sınaması yeşil). `report.mjs` / `hof-devir.js` / `iletiler.mjs` /
`preflight.mjs` / `routes/devir.mjs` değişmedi (Bekleyen POS bölümü kaynağa bakmıyor; nedenler plan-reader'dan kalktı).

## 3. OKUYUCU TABLOSU (uygulanan)

Tam tarama tablosu tasarım notu §3'te (git grep; tahmin değil). Uygulanan rol süzgeçleri (sütun yoksa süzgeç yok — `PRAGMA table_info` / hasColumn ile):

| Okuyucu | dosya:satır (bu kodda) | Rol nasıl | Sınama |
| --- | --- | --- | --- |
| Stok kartı hareketleri | routes/stock.mjs:95 (stockTrace) | `devir_role = ''` | kabul: stok kartı (yalnız açılış görünür) |
| Stok Listesi miktar | routes/stock.mjs:123 | aynı | kabul: Stok Listesi devirli = devirsiz; Geri Al sınaması |
| Stok Değerleme | lib/stock-valuation.mjs:83 | aynı | MUTANT tablosu / komşu |
| Rapor Merkezi Stok Hareketleri | routes/report-center.mjs:2942 | aynı | kabul: yalnız Açılış Stoku satırları |
| Rapor Merkezi Stok Özeti | routes/report-center.mjs:2982 | aynı | kabul: Dönem Sonu = devirsiz |
| Stok Durumu / Stok Kategori raporu | stock().list üzerinden | aynı | kabul: devirli = devirsiz |
| Mutabakat stok miktarı | lib/integrity.mjs:675, integrity-scope.mjs:705 | aynı (iki taraf) | kabul: devirli Mutabakat yeşil |
| Devir planı K miktarı / canlı değişmez / açılış değişmezi | plan-reader.mjs:305, devir-worker.mjs:122, apply.mjs:947 | aynı | Geri Al → yeniden devir |
| Ana Defter (kayıt tahsilatı + stok satışı) | routes/ledger.mjs:490 | `devir_role = 'pos'` → devir POS maddesi (K+1 B 108.POS / A 519) | kabul: Ocak 108 borcu 2.220, 519 / 653 = devirsiz |
| Mutabakat 336 beklenen | routes/ledger.mjs:567 | `devir_role = ''` | kabul: 336 = devirsiz, Mutabakat yeşil |
| 519 beklenen / Alt Hesap | lib/bank/pos-commission.mjs:128 / 129 | `devir_role = 'pos'` okunur | kabul: Alt Hesap = devirsiz |
| Kayıt tahsilat analizi | lib/insight/case-collections.mjs:22 | `devir_role = ''` | (rapor girdisi) |
| Çalışma alanı kayıt tahsilatları / kayıt etkinliği / kayıt toplamı / Kullanıcı Raporu | routes/workspace.mjs:102 / 374 / 383 / 704 | aynı | kabul: state.payments'ta iz yok, etkinlikte yok, Kullanıcı Raporu 0 |
| Profil | lib/profile.mjs:181 / 430 | aynı | — |
| Raporlar (kayıt) | routes/reports.mjs:144 | aynı | — |
| Rapor Merkezi Kayıt Tahsilatları | routes/report-center.mjs:3055 | aynı | kabul: devirli = devirsiz |
| Tablodan Aktar | routes/plan-transfer.mjs:195 / 462 / 541 (parmak izi :90 BİLEREK değişmedi — önbellek anahtarı) | aynı | — |
| İz düzenleme / silme | routes/workspace.mjs (PUT / DELETE payments), routes/stock.mjs (PUT / DELETE moves) | değişmedi — devir koruması izi korur | kabul: 409 `devir-closed` ×2, 409 `devir-row` ×2, satırlar yerinde |

Süzülmeyen (bilerek): integrity.mjs:158 / 161 (dönem kilidi parmak izi — ≤K satırların değişmezliği; iz de korunur), integrity.mjs:765 / 773, integrity-scope.mjs:348 / 349 /
715–723 (iz miktarı > 0, `pay='cash'`; kural ihlali üretmez — kabulde Mutabakat yeşil), pos.mjs:1394 / 1397 (`pos:source` — iz POS kaydının kaynağıdır, okunmalı),
ledger-rule-249/ledger-rows.mjs (YAZILMAZ; KTA-X'in cari izinde de süzülmüyor — §KOMŞU'da DOĞRULANMADI notu).

## 4. ALT DURUM TABLOSU (KTA-POS §3 biçimi)

Kabul testi `test/devir-ktapos2.test.mjs`; iki TZ (UTC, Europe/Istanbul) 41 / 41 (son koşu kabul4 — Devri Yenile düzeltmesiz Bitir + oturumda bekleyen POS'lu tahsilat silinince Bitir DURUR testleri dahil; kanıt `docs/kanit/2026-12-10/ktapos2-kabul/ktapos2-kabul4-{UTC,IST}.*`; önceki koşular kabul / kabul2 / kabul3 aynı klasörde). Her satır iki devir
seçeneğinde (Borç ve Alacakları Aktar / Sadece Bakiye) ve iki veri kaynağında (bu sürümün API'si; v2.4.4 → v2.5.1 GERÇEK kodu) aynı.

| Alt durum | POS türü | Devirsiz (Ocak 20 aktarımından sonra) | Devirli | Eşit mi |
| --- | --- | --- | --- | --- |
| Kayıt tahsilatı, 6 taksit KISMİ (15.09, 1.800; üç taksit ≤K geçti) | banka POS'u | bekleyen taksit 4–6: 300 / 15 komisyon her biri | iz 900 (rol 'pos'); taksit tablosu aynı | EVET |
| Kayıt tahsilatı tek çekim (30.12, 500) | ödeme kuruluşu | valör 04.01 | iz 500 | EVET |
| Stok satışı 3 taksit KISMİ (15.10 Toner 3 × 200; iki taksit geçti) | banka POS'u | bekleyen taksit 3: 200 / 7 | iz 200; taksit aynı | EVET |
| Stok satışı tek çekim (30.12 Toner 2 × 150) | banka POS'u | valör 04.01 | iz 300 | EVET |
| Stok satışı tek çekim (30.12 Kağıt 4 × 80) | ödeme kuruluşu | valör 04.01 | iz 320 | EVET |
| Ocak 108 borcu | — | — | 2.220 (900 + 200 + 300 + 500 + 320); bakiye = devirsiz | EVET |
| 102 / 336 / 519 / Alt Hesap / POS bekleyen net / Banka POS Hareketleri (Ocak) | — | — | = devirsiz | EVET |
| Yeni yıl 653 | — | Ocak 653 hareketi | = devirsizin Ocak hareketi | EVET |
| Mutabakat | — | yeşil | yeşil | EVET |
| (2b) kısmi + kendi ≤K iadesi | banka POS'u | — | devir 'done'; satış 400 / iade 400 taşındı, `devir_base` {1.200; iade 100} | — |
| (2b) + yeni yıl iadesi 600 → 200 | banka POS'u | 200 kabul / 409 | 200 kabul / 409, iade kalemi (60.000 / 2.100 / 100 / 57.900, 27.01), 108 / 102 / 653 / POS net / Mutabakat AYNI | EVET |

## 5. STOK TARAFI TABLOSU

| Ölçü | Devirsiz | Devirli (iki seçenek) | Not |
| --- | --- | --- | --- |
| Stok Listesi miktar / değer | Toner 5 / 500, Kağıt 16 / 800; toplam 1.300 | aynı | iz sayılsa Toner 0 (açılış 5 − iz 5) |
| Stok kartı miktar | 5 / 16 | 5 / 16 | |
| Stok kartı Ocak hareketleri | yok | yalnız 01.01 "Devir Açılışı" girişi (5 / 500; 16 / 800) | devrin genel stok gösterimi (D4a6) — bu turun konusu değil |
| Stok Durumu / Stok Kategori raporu | — | = devirsiz | |
| Stok Hareketleri (Ocak) | 0 satır | yalnız 2 Açılış Stoku satırı; "Açılış Stoku Değeri = 1.300,00 TL" | iz satırı YOK |
| Stok Özeti (Ocak) | Dönem Başı 16 / 5 | Dönem Başı 0, Giriş 16 / 5 (açılış giriş olarak); Dönem Sonu miktar / fiyat / değer ve özet = devirsiz | sütun dağılımı devrin genel gösterimi (POS'tan bağımsız) — §SONRAKİ DEVİR TURUNA |
| Mutabakat stok kuralı (stock:qty) | yeşil | yeşil | |
| Maliyet (Stok Değerleme, 31.01.2027) | DBS 1.300, Açılış 0; DSS 1.300; Toner 5 / 500 / 100, Kağıt 16 / 800 / 50 (ortalama) | DBS 0, Açılış 1.300; DSS, SMM payı, ürün miktar / değer / birim maliyet = devirsiz | DBS ↔ Açılış sütun ayrımı devrin genel gösterimi (Stok Özeti ile aynı sınıf; POS'tan bağımsız) — §SONRAKİ DEVİR TURUNA. Sınama DBS + açılış toplamını karşılaştırır (kabul3 iki TZ 40 / 40; ham ayrım kabul2 kanıtında) |
| Devri Yenile (düzeltmesiz Bitir) sonrası | — | iz satırları yeni çalışmanın kimliğine geçer (eski kimlikte 0), iz sayısı / tutarı, Stok Listesi, Ocak 108, Kullanıcı Raporu tahsilatı, Mutabakat aynı | kabul3 |

## 6. POS İADESİ TABLOSU (S-KTAPOS-1 = B)

| Örnek | Devirsiz | Devirli (önce: taban) | Devirli (sonra) |
| --- | --- | --- | --- |
| KTA-POS §9: 1.200 / 3 taksit, 400 taşındı; yeni yıl 300 iade, sonra 500 | 300 → 200, 500 → 200 | 500 → 409 "satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL" | 500 → 200 (= devirsiz); 1.200'ü aşan ikinci iade 409 iletisi "satış 1.200,00 TL, önceki iadeler 800,00 TL, bu iade 500,00 TL" iki dosyada aynı (`test/devir-ktapos.test.mjs`) |
| (2b): ≤K iade 500 (100'ü eski yılda kalan taksitten); yeni yıl 600, sonra 200 | 600 → 200; 200 → 409 "… önceki iadeler 1.100,00 TL …" | (devir yapılamıyordu) | aynı (iki seçenek) |

## 7. DURDURMA TABLOSU ve DEVİR NEDEN DURDU

| Neden | Önce | Sonra | İleti |
| --- | --- | --- | --- |
| kayit-tahsilati | durdurur | KALKTI (taşınır) | — |
| stok-satisi | durdurur | KALKTI | — |
| kismi-iade | durdurur | KALKTI ((2b)) | — |
| onarim (Onarım Bekliyor) | durdurur | durdurur (AYNEN) | KTA-POS iletisi (ne oldu / neden / ne yapmalı / nereye) — `test/devir-ktapos.test.mjs` yeşil |
| kaynaksiz | durdurur | durdurur | aynı |
| banka-fisi | durdurur | durdurur | aynı |
| POS bakiyesi tutmazlığı | durdurur | durdurur | aynı |

Kalan durdurmaların iletileri KTA-POS'unkilerle aynı (bu tur ileti değiştirmedi; iletiler.mjs'teki POS_KISMI_NEDEN sözlüğünde kalkan üç nedenin cümlesi kullanılmıyor — silinmedi,
zararsız).

## 8. GÖÇ TABLOSU

| Ölçü | Sonuç |
| --- | --- |
| Yeni dosya: sürüm 67; sütunlar `TEXT NOT NULL DEFAULT ''` (stock_moves.devir_role, payments.devir_run / devir_role, pos_sales.devir_base); kısmi dizinler `WHERE … <> ''` | `test/devir-ktapos2-goc.test.mjs` iki TZ 4 / 4 |
| v2.4.4 → v2.5.1 GERÇEK kod dosyası (54 → 67): satır sayıları, yeni sütunlar '', bekleyen POS, Mutabakat yeşil, Stok Listesi, Kayıt Tahsilatları (2 satır, 2.300 TL) | aynı test |
| Tabanda kırmızı | user_version 63 ≠ 67, sütun yok (3 / 4 kırmızı; kanıt `ktapos2-goc-taban-UTC.*`) |
| 100 bin devirsiz dosyada göç öncesi / sonrası BÜTÜN gözlenebilir sayılar bayt bayt; göç süresi | §8a DEVİRSİZ BAYT BAYT: 17 okumanın 17'si içerikçe aynı; açılış (göç dahil) eski 20,8 sn (sürüm 63) / yeni 26,4 sn (sürüm 67) — yük 7–14 iken, GEÇERSİZ ölçüm |

## 8a. DEVİRSİZ BAYT BAYT (100 bin temiz kopya, her koşu taze; eski = `t252-ktapos2-taban` kopyası, yeni = bu dal; TZ UTC; kanıt `docs/kanit/2026-12-10/ktapos2-hiz/hiz-devirsiz-*`, `durum-*`)

Yanıt özeti = zaman alanları çıkarılmış yanıtın sha256'sı (ilk 16), her okuma 3 kez. Yük 6,8–14,4 (dört çekirdek; başka ajanların koşuları) → SÜRELER GEÇERSİZ, yalnız içerik eşitliği kanıt.

| Okuma | Eski özet | Yeni özet | Aynı mı |
| --- | --- | --- | --- |
| Stok Listesi | 7d0b1279f651774c | 7d0b1279f651774c | EVET |
| Stok kartı (en çok hareketli ürün) | 2b6e402aeeac7507 | 2b6e402aeeac7507 | EVET |
| Stok Değerleme (31.12.2026) | a044e8c6dbd43090 | a044e8c6dbd43090 | EVET |
| Stok Durumu | af3cd8dd52777e0b | af3cd8dd52777e0b | EVET |
| Stok Hareketleri | 1ad6a05dabc3d5ac | 1ad6a05dabc3d5ac | EVET |
| Stok Özeti | ad0bffdb1260c1aa | ad0bffdb1260c1aa | EVET |
| Stok Kategori | 796cc9c842f86dcc | 796cc9c842f86dcc | EVET |
| Kayıt Tahsilatları | 2e5c9d41afa5e2fb | 2e5c9d41afa5e2fb | EVET |
| Kasa Hareketleri | 292395f2de9fa010 | 292395f2de9fa010 | EVET |
| Kasa Kaynak | f0e284801859d2e8 | f0e284801859d2e8 | EVET |
| Banka › POS | 6e6126b32a9fa2fa | 6e6126b32a9fa2fa | EVET |
| Mutabakat (tam tarama) | 11743c492233e611 | 11743c492233e611 | EVET |
| Ana Defter | da0f85b5b7b0e056 | da0f85b5b7b0e056 | EVET |
| Alt Hesap Mizanı | 598195e6ed0087d8 | 598195e6ed0087d8 | EVET |
| Kayıt etkinliği (en çok tahsilatlı kayıt) | c8e5e84e7642001a | c8e5e84e7642001a | EVET |
| Kullanıcı Raporu | cc64d08338ec32be | cc64d08338ec32be | EVET |
| Çalışma alanı (`/api/workspace/state`) | 34fb6d1d8c47e38d | 542d8d0be26d978b | İÇERİKÇE EVET — fark yalnız ölçümün KENDİ yazdığı denetim izi satırlarının rastgele kimliği |

Çalışma alanı farkı ayrıştırıldı (ders 6; `durum-dok.mjs`): anahtar anahtar özetlerde 13 anahtarın 12'si aynı — kayıt tahsilatları (`payments`, 3.710 satır) 3b7a433536deba99 iki kodda aynı; ayrışan tek anahtar `events` (son 500 denetim izi). Taslak silmeden (`taslaksiz`) de ayrışıyor; 500 olayın türü / varlığı / kişisi / içeriği iki kodda BİREBİR aynı, en yenisi ölçümün kendi girişi (`auth.login`) — fark o satırın her açılışta yeni üretilen kimliği (iki eski koşusu da birbirinden böyle ayrışır). Program farkı DEĞİL.

Göç süresi: açılış (göç dahil) eski 20.825 ms (sürüm 63, göç yok) / yeni 26.364 ms (63 → 67: üç sütun + iki kısmi dizin) — yük 7,1 / 14,4 iken ölçüldü, GEÇERSİZ. Ana oturum düşük yükte yeniden ölçer (§BİRLEŞİK SINAMADA KOŞULACAK).

## 8b. HIZ (ders 47 / 53 (a); betik `docs/kanit/2026-12-10/ktapos2-hiz/olc-ktapos2.mjs.txt`, `hiz.sh`)

| Ölçüm | Sonuç | Geçerli mi |
| --- | --- | --- |
| Devirsiz 100 bin, 17 okuma, eski ↔ yeni (§8a) | içerik 17 / 17 aynı; medyanlar yeni tarafta yüksek (ör. Mutabakat 8.974 → 10.612 ms, Ana Defter 3.503 → 4.279 ms) | SÜRELER GEÇERSİZ — yük eski koşuda 6,8–7,1, yeni koşuda 11–14,4 (dört çekirdek; ders 52: yük > 2 iken ölçüm geçersiz). Değişen okumalar yalnız `devir_role = ''` koşulu ekledi (devirsiz dosyada sütun boş — kısmi dizin); gerçek fark beklenmiyor ama ölçülmedi. |
| Göç 63 → 67 açılış süresi (100 bin) | eski 20,8 sn / yeni 26,4 sn | GEÇERSİZ (yük 7 / 14) |
| Devirli dosyada (OLC_POS = bekleyen POS'lu kayıt / stok satışı) ön izleme, Bitir, Mutabakat, Ana Defter, Kasa / Banka okumaları | ÖLÇÜLMEDİ — yük ajan çalıştığı sürece 5–14 arasında kaldı; ölçüm kilidi alınamadı | DENENMEYEN → ana oturum 7. adımda (BM-HIZ-D2, S-KTB-1 düzeniyle; aynı kopyayla önce / sonra) |

Ana oturumun koşacağı: `bash /root/destek-ortam/ktapos2/hiz/hiz.sh` (ESKİ = taban kopyası, YENİ = bu dal; her koşu taze 100 bin kopya; yük > 2 ise kendisi GEÇERSİZ yazar). Devirli ölçüm: `OLC_KIP=yalniz-ay OLC_POS=<n> node olc-ktapos2.mjs` (betik kanıt klasöründe).

## 9. DERS 59 — hangi yanlış kod bu testleri geçerdi?

| Yanlış kod | Hangi sınama ayırır | Nasıl |
| --- | --- | --- |
| Taban (türler durdurur) | kabul `before` | kuru koşu 409 `on-denetim` "bu tür yeni yıla bu sürümde taşınamıyor" (iki TZ kırmızı) |
| İzi rolsüz bırakan | kabul stok tarafı / kayıt | Toner 0 (5 − 5); Kullanıcı Raporu Tahsilat 1.400 (0 değil) |
| Kısmi kaydın BÜTÜNÜNÜ taşıyan | Ocak 108 borcu, iz tutarı, Devir Raporu | 2.220 yerine 3.520; iz 1.800 / 600 |
| Komisyonu bütün taksitlerden alan | Devir Raporu komisyonu, 653 | 59,50 yerine 118,50 (90 + 21 + 7,50) |
| İade tavanı 'taşınan kısım' | (2b) yeni yıl 600 | devirlide 409 (devirsiz 200) |
| İade tavanı 'yalnız yeni yıl iadeleri' (taşınan 400 + 600 = 1.000 ≤ 1.200) | (2b) ikinci 200 | devirlide 200 (devirsiz 409 "önceki iadeler 1.100,00 TL") |
| ≤K iadeli kısmiyi durduran | (2b) `before` | devirliKur 409 |
| İzi Geri Al'da bırakan / yeniden devirde iki kez yazan | Geri Al sınaması | iz sayısı 0 / 2+3 ve Stok Listesi |
| İzi düzenlenebilir bırakan | kilit sınaması | 409 yerine 200; satır tutarı 900 değişir |
| Göçte NULL'a izin veren / varsayılanı farklı / tam dizin | göç sınaması | sütun tanımı ve dizin SQL'i |

## 10. MUTANT TABLOSU (para çekirdeği; kanıt `docs/kanit/2026-12-10/ktapos2-mutasyon/`)

Üç yol: (a) KABUL — mutant kopyada (`/root/destek-ortam/ktapos2/mut`) kabul testleri (`test/devir-ktapos2.test.mjs`, M11–M13 için `test/devir-ktapos.test.mjs` de);
(b) DOĞRUDAN — kuru koşu / takas değişmezlerinin yakaladığı mutantlar (M01, M07–M09, M11, M18 kabulde `before` iptaliyle öldü) için, DOĞRU kodla devredilmiş dosya
kaydedildi, mutant kodla AÇILIP okumalar karşılaştırıldı (`dogrudan.mjs` / `mutasyon-dogrudan.py`; mutantsız denetim iki TZ FARK YOK);
(c) ÇİFT MUTANT — M18 için devrin kendi değişmez denetimleri (devir-worker / preflight / routes devir) KAPALIYKEN kabul (`cift-mutant.py`; mutantsız denetim 'YOK' 17 / 17 geçti).

| Mutant | Dosya | Bozulan şey | Kabul UTC | Kabul IST | Doğrudan UTC / IST |
| --- | --- | --- | --- | --- | --- |
| M01 | routes/stock.mjs | Stok Listesi iz süzgeci yok | ÖLDÜ (ön izleme iptali 4/2/34) | ÖLDÜ | ÖLDÜ / ÖLDÜ (Stok Listesi Kağıt 12 / Toner 0, Stok Durumu, Kategori) |
| M02 | stock-valuation.mjs | Stok Değerleme süzgeci yok | ÖLDÜ (4 başarısız) | ÖLDÜ | ÖLDÜ / ÖLDÜ (DSS 600 eksik) |
| M03 | routes/report-center.mjs | Stok Özeti süzgeci yok | ÖLDÜ | ÖLDÜ | ÖLDÜ / ÖLDÜ |
| M04 | routes/workspace.mjs | Kullanıcı Raporu tahsilatı izi sayar | ÖLDÜ | ÖLDÜ | ÖLDÜ / ÖLDÜ (1.400) |
| M05 | routes/report-center.mjs | Kayıt Tahsilatları süzgeci yok | ÖLDÜ (2026 aralığı iddiası) | ÖLDÜ | YAŞADI / YAŞADI (doğrudan yalnız 2027 aralığını okur — kabul iddiası yakalıyor) |
| M06 | routes/stock.mjs | stok kartı hareketleri izi gösterir | ÖLDÜ | ÖLDÜ | ÖLDÜ / ÖLDÜ (kart 0 / 12) |
| M07 | integrity.mjs | Mutabakat stok miktarı izi sayar | ÖLDÜ (iptal) | ÖLDÜ | ÖLDÜ / ÖLDÜ (stock:qty kırmızı) |
| M08 | bank/pos-commission.mjs | iz 519'a iki kez | ÖLDÜ (iptal) | ÖLDÜ | ÖLDÜ / ÖLDÜ (opening:519) |
| M09 | routes/ledger.mjs | iz defterde iki kez | ÖLDÜ (iptal) | ÖLDÜ | ÖLDÜ / ÖLDÜ (gl:108, gl:336, ledger:rule-diff, bank:sub) |
| M10 | devir/renew.mjs | Devri Yenile izi silmez | YAŞADI | YAŞADI (41/41 geçti) | — (EŞDEĞER, aşağıda) |
| M11 | routes/ledger.mjs | ≤K komisyon ters satırı yok | ÖLDÜ (iptal) | ÖLDÜ | ÖLDÜ / ÖLDÜ (Ocak mizanı 108 alacağı, opening:519) |
| M12 | bank/pos.mjs | iade tavanı taşınan kısım | ÖLDÜ (3) | ÖLDÜ | — |
| M13 | bank/pos.mjs | ret iletisi taşınan kısmı yazar | ÖLDÜ (3) | ÖLDÜ | — |
| M14 | bank/pos.mjs | (2b) yeni yıl iadesi yanlış taksite | ÖLDÜ (1) | ÖLDÜ | — |
| M15 | devir/apply.mjs | (2b) eski iade payı yanlış | ÖLDÜ (3) | ÖLDÜ | — |
| M16 | devir/plan-reader.mjs | Banka Fişi durdurmaz | ÖLDÜ (KTA-POS testi, 1) | ÖLDÜ | — |
| M17 | routes/workspace.mjs | çalışma alanı kayıt tahsilatı izi gösterir | ÖLDÜ (4) | ÖLDÜ | ÖLDÜ / ÖLDÜ (kayıt durumu 2) |
| M18 | devir/apply.mjs | stok izi rolsüz (iz miktar sayılır) | ÖLDÜ (devrin değişmezi "degismez": Toner açılışı 1.000 / 500) | ÖLDÜ | ÇİFT MUTANT (değişmezler kapalı) UTC / IST: 11 başarısız (Mutabakat, iz rolü, Ocak 108, stok tarafı, Kayıt Tahsilatları, kilit) |

M10 EŞDEĞER (gerekçe, sınandı): Devri Yenile'nin düzeltmesiz Bitir'i bütün izleri yeni çalışmanın kimliğine taşır (`test/devir-ktapos2.test.mjs` "düzeltmesiz Bitir"); oturumda bekleyen
POS'lu bir kayıt tahsilatı silinir / değiştirilirse Bitir `yenile:k-sonrasi` ile DURUR ("Düzeltme Yeni Yıla Dokunuyor", dört alan Türkçe; yeni yıl aynen — "oturumda bekleyen POS'lu
DOSYA-K2 tahsilatı silinir" sınaması, kabul4 iki TZ). Bu yüzden silme satırının çalıştığı ve sonucu değiştirdiği bir yol yok; 'rolsüz silme' de eşdeğer (payments'ta 'pos' dışı devir
satırı yok). Kalıcı sınama iki ucu da tutar.

## 11. KÂHİN / SÜRÜCÜ (taban = `t252-ktapos2-taban` + kc38 kâhin bakımı; yeni = bu dal + kc38; kâhin DEĞİŞMEDİ; kanıt `docs/kanit/2026-12-10/ktapos2-kahin/`)

| Koşu | TZ | Taban | Yeni | Fark |
| --- | --- | --- | --- | --- |
| test:kahin-defter | UTC | 187 denetim, 0 fark, 0 atlanan, 0 reddedilen, 0 yakalanmayan mutasyon, çıkış 0 | aynı | YOK |
| test:kahin-defter | Europe/Istanbul | aynı | aynı | YOK |
| test:kahin-cari | UTC | 136 senaryo, 30.721 denetim, 46 fark (BULGU 30), 7 bilinen sınır, 610 yapım aşaması, 0 yakalanmayan mutasyon, 12 atlanan senaryo, çıkış 1 | AYNI (iki günlük yalnız geçici klasör adında ayrışıyor) | YOK — 46 fark iki tarafta aynı ve önceden var (kc38 bakımının POS iadesi / S-KC37-1 / kilitsiz iade senaryoları d77, d82–d87 ve Gider Ödemesi / Ç5-C yapım aşaması); kâhinde kayıt tahsilatı / stok satışı POS'unun devirli senaryosu YOK → §KÂHİN BAKIMINA GİRDİ |
| test:kahin-cari | Europe/Istanbul | 136 senaryo, 30.721 denetim, 46 fark (BULGU 30), 30.065 / 30.111 geçti, çıkış 1 | AYNI (günlükler bayt bayt, geçici klasör adı hariç) | YOK (UTC ile aynı 46 fark) |
| muhasebe sürücüsü, HEDEFLİ (kc38'in s187a / s187b POS türleri devirli / devirsiz, s190a / s190b POS geçmiş iade) | UTC + IST | 444 sınama, 328 geçti, 116 başarısız, çıkış 1 | AYNI (günlükler yalnız süre ve klasör adında ayrışıyor) | YOK — ama ÖLÇÜLEMEDİ: s187a'nın kayıt (P2, kaynak kayit) ve stok (P3, kaynak stok) POS tahsilatlarını sürücü programa YAZAMIYOR (RED #5 / #6 "kâhin kabul · program 404" — sürücünün tahsilat eşlemesi cari ister, kaynak kayit / stok yolu yok); iki tarafta da devir bu türler olmadan koşuyor. Kalan farklar (stok miktarı 10 / 9, N13 336.90 / 590 / 519, pos_iade adımları) iki tarafta aynı = P2 / P3'ün yazılamamasının ve S-KC37-1 iade kaleminin sonucu → §KÂHİN BAKIMINA GİRDİ (sürücü bakımı) |
| muhasebe sürücüsü, TAM (226 senaryo; 12:49–13:10, iki taraf yan yana) | UTC | 12.273 sınama, 11.676 geçti, 350 başarısız, 0 iptal, 247 atlanan, çıkış 1; denetim sayımı AYNI 11.165 · U 511 · P 9 · K 47 · R 1 · SINIFLANMADI 250 · ÖLÇÜLEMEDİ 236 · SUSMA 11 | AYNI — `ozet.json`'un 18 alanı (sayım, bekleyen, ölçülemedi, devir satırı, durdurur, red farkı, değişmez, hata …) birebir; günlük satırları sıralanıp süre / klasör adı çıkarılınca tek ayrışan s165'in kâhin modeli hata yolunun kırpılmış klasör adı ve en ağır beş senaryonun süre satırı | YOK. s165-b16-kdv-sirayla-mahsup iki tarafta KÂHİN MODELİ koşu hatası (model.py `_o_kdv_sirayla_mahsup`; kâhin bakımı konusu, KTA-POS2 ile ilgisiz) |
| muhasebe sürücüsü, TAM | Europe/Istanbul | KOŞULMADI (§DENENMEYEN; yük / süre — komşu parçalarına öncelik verildi, ders 60) | | |

## 12. KURU BİRLEŞİM (`git merge-tree --write-tree`, HEAD 0d447abd3 iken; sonraki commit'ler yalnız test + kanıt + rapor)

| Hedef | Uç | Sonuç | Ortak dosya | Etkileşen testler (birleşik ağaç, iki TZ) |
| --- | --- | --- | --- | --- |
| claude/epic-thompson-w0lc2l | 995ad0e3d; 12:20 UTC'de bf57634f6 | ÇAKIŞMASIZ (ağaç 007d2875c; yeni uçla 6b28bc5fd) | yok (yalnız belgeler; bf57634f6 yalnız KAYIT satırı ekledi) | gerek yok |
| origin/claude/ajan-252-ktaiade | b3f69c1e5 | ÇAKIŞMASIZ (ağaç 2a42f9cfe) | yok (onlar: hof-invoices.js, hof-ui.css, archive-invoices, open-items, plan.mjs, obligation-queue, invoices.mjs) | 11 dosya (bu turun kabul + göç, KTA-POS, KTA-X, KTA-IS9 mahsup, KTA-IADE a / b-alış / b-iade / b-v251 / b-yenile / c) iki TZ: UTC 137 / 137, İstanbul 137 / 137, çıkış 0 (birleşik ağaç 4268970cb + bu dalın son test dosyası; kanıt `docs/kanit/2026-12-10/ktapos2-birlesik/`) |
| origin/claude/ajan-252-kc38 | bf0c05b44; 12:20 UTC'de 5e52d5881 | ÇAKIŞMASIZ (ağaç dfc231f01; yeni uçla 567700651) | yok (yalnız test/bagimsiz; yeni uç yalnız kc38 raporu + kanıt + muhasebe README — kâhin modeli değişmedi) | §11 kâhin koşuları bu birleşik ağaçta |

## 12a. KOMŞU KOŞUSU (ders 10 / 58 / 60; kanıt `docs/kanit/2026-12-10/ktapos2-komsu/`)

Liste: değişen 18 kod dosyasını içe aktaran / adıyla geçen testler (test/ taraması) + beş kaynak tarayıcı (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni,
ci-kapi-listesi, kanit-araci) + bütün mutabakat ve güvenilirlik testleri (ders 60) + sema-kapisi-bs7 + geri yükleme testleri + göç zinciri + devir-ktapos* / kta-x = 368 dosya,
dört parça (`parca-0N.txt`; 94 / 94 / 91 / 89), `--test-concurrency=2`, TZ UTC.

| Parça | İçerik (öne çıkan) | Sonuç | Başarısızların nedeni / taban |
| --- | --- | --- | --- |
| 3 | mutabakat-213 / -cekirdek / -yil-donumu / -araci-uyari, sema-kapisi-bs7, lisans / platform / yazım / kanıt tarayıcıları | 1.184 sınama: 1.182 geçti, 2 başarısız, 0 iptal, 0 atlanan (5 dk 21 sn) | `test/s127-tek-kez-250.test.mjs` iki alt sınaması (vi ve v: kilitten sonra Mutabakat `party:accounts-at-lock` farkı, beklenen boş). TABANDA (`t252-ktapos2-taban`, ayrı kopya) AYNI iki başarısız, aynı ileti (`ktapos2-s127-taban-UTC`) → KTA-POS2'den ÖNCE VAR; test sabit sahte saatle (tarihe bağlı değil). Kök neden okunmadı — ana oturuma (çalışma dalında da kırmızı mı?) |
| 2 (ilk koşu) | 91 dosya tek parça | KESİLDİ (arka plan 30 dk sınırı; BELİRSİZ — ders 55), günlük `ktapos2-komsu-UTC-p2-KESILDI-30dk.log` | Kesilmeden önce bir kırmızı: `test/devir-d4c3-v251.test.mjs` "ön koşul … şema 63" — beklenen 63, gelen 67 = BU TURUN göçü. BEKLENTİ BİLEREK DEĞİŞTİ (67; 6af68ef), tek başına 4 / 4 geçti (`ktapos2-d4c3v251-UTC`). Kırmızı kanıtı: eski iğneyle yeni kodda kırmızı (kesilen günlük), tabanda 63 doğru. Parça dörde bölündü (`parca-02-0N.txt`, d4c3-v251 hariç 90 dosya) |
| 2a | 23 dosya (`parca-02-00.txt`) | 161 / 161 geçti, 0 iptal, 0 atlanan (10 dk) | — |
| 2b | 23 dosya (`parca-02-01.txt`) | 365 / 365 geçti, 0 iptal, 0 atlanan (1 dk 16 sn) | — |
| 2c | 23 dosya (`parca-02-02.txt`) | 268 / 268 geçti, 0 iptal, 0 atlanan (2 dk 31 sn) | — |
| 2d | 21 dosya (`parca-02-03.txt`) | 87 / 87 geçti, 0 iptal, 0 atlanan (1 dk 9 sn) | — |
| 0 | banka-210 (göç, onarım, post-statik, mutabakat aracı, geri yükleme), ci-kapi-listesi … 94 dosya | 891 sınama: 887 geçti, 4 başarısız, 0 iptal, 0 atlanan (5 dk 51 sn) | (a) `banka-210-goc` "pos_sales kolonları plandakiyle aynı değil" (+ `devir_base`) ve (b) `banka-210-post-statik` "bank.post dışında, izinli listede olmayan para tablosu yazımı: apply.mjs keepPosTrace UPDATE $" — İKİSİ BU TURUN: tabanda geçiyor (25 / 25, 6 / 6; `tek-*-taban-UTC.out`), yeni kodda kırmızı (`tek-*-yeni-eski-iyne-UTC.out`). BEKLENTİ BİLEREK DEĞİŞTİ: (a) göç 67'nin ekleyici sütunu `V67_COLUMNS` olarak beklentiye girdi; (b) `test/bank-post-izinli.json` keepPosTrace girdisine dinamik tablo `$` (yalnız payments / stock_moves; aynı koşulla iz işareti, tutar değişmez) + gerekçe. Düzeltmeden sonra 31 / 31 (`ktapos2-komsu-duzeltme-UTC`). (c) `banka-210-onarim` iki alt sınaması "Donmuş Defter (30.11.2026 ve Öncesi) … Kaynağı Değişti" — TABANDA AYNI (0 / 2) → önceden var; test gerçek saati okuyor (`new Date()`; ders 13 — tarihe bağlı olabilir), kök neden okunmadı → ana oturuma |
| 1 | 94 dosya (`parca-01.txt`) | 578 / 578 geçti, 0 iptal, 0 atlanan (3 dk 49 sn) | — |
| PARA ÇEKİRDEĞİ, Europe/Istanbul (ders 60) | 25 dosya (`ist-liste.txt`: bütün mutabakat + güvenilirlik testleri, devir-ktapos2(-goc), devir-ktapos, devir-kta-x-pos, banka-210-goc / post-statik, d4c3-v251, d4a1 / d4a2 / d4a6 göç, donmuş defter, kural farkı kapı dışı, sema-kapisi-bs7) | 283 / 283 geçti, 0 iptal, 0 atlanan (3 dk 57 sn) | — |
| KAYNAK TARAYICILAR, son ağaç (ders 58; test ve kanıt düzeltmelerinden SONRA) | ci-kapi-listesi, kanit-araci, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni | 73 / 73 geçti | — |
| E2E (ders 9 / 28; `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`, TZ UTC) | `test/e2e/senaryo-ktapos-devir-252.mjs`, `test/e2e/senaryo-kta-x-pos-devir-252.mjs` (Devir Raporu bekleyen POS bölümü — bu turda değişen ekran) | 18 / 18 ve 23 / 23 denetim geçti; ekran görüntüsü `e2e-ktapos-02-on-izleme-bekleyen-pos.png` (bölüm cari POS'uyla; kayıt / stok POS'lu bölüm satırı e2e'de YOK — ekran yürüyüşü §15) | — |

Toplam (UTC): 1.184 + 161 + 365 + 268 + 87 + 891 + 578 = 3.534 sınama; bu turun neden olduğu 3 kırmızı (iki şema iğnesi / sütun listesi, bir izinli liste) BEKLENTİ BİLEREK DEĞİŞTİ ile kapandı, hepsi tabanda yeşil / yeni kodda kırmızı / düzeltmeden sonra yeşil; önceden var olan 4 kırmızı (s127 ×2, banka-210-onarim ×2) tabanda da aynı — ana oturuma.

## 13. CI LİSTESİ

- `test/devir-ktapos2.test.mjs`, `test/devir-ktapos2-goc.test.mjs` — `npm test` deseni (`test/**/*.test.mjs`) kendiliğinden alır; ci.yml'ye ek gerekmez.
- Yeni uçtan uca senaryosu YOK (ekran değişmedi). KTA-POS'un `test/e2e/senaryo-ktapos-devir-252.mjs`'i (7. adımda ci.yml'ye girecek) bu turda §KOMŞU'da koşuldu.
- Fikstür `test/fixtures/ktapos2-v251/` (sıkıştırılmış v2.5.1 dosyası + üretici `uret.mjs.txt`): platform taşınabilirlik taraması §KOMŞU'da.

## 14. EKRAN GÖRÜNTÜLERİ

Ekran DEĞİŞMEDİ: istemci dosyasına (hof-devir.js dahil) dokunulmadı; Devir Raporu'nun "Bekleyen POS" bölümü kaynak türüne bakmadan POS başına toplar (KTA-POS'un bölümü — yeni
türler aynı satırlara girer). Bu yüzden yeni ekran görüntüsü / ders 57 stil denetimi yok; bölümün görünüşü KTA-POS e2e'sinde tutuluyor (§KOMŞU'da koşuldu).

## 15. EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum; kabul testinin dünyası, sahte saat 2027-01-05, K = 31.12.2026)

1. Banka › POS Tanımları: Ziraat (banka POS'u; tek çekim %2,5, 3 taksit %3,5, 6 taksit %5) ve bir ödeme kuruluşu (komisyon 0) tanımlı.
2. Kayıt (dosya) kartı › Tahsilat: 15.09.2026 1.800 TL, POS Ziraat, 6 taksit; 30.12.2026 500 TL ödeme kuruluşu. Stok › Satış: 15.10.2026 Toner 3 × 200 Ziraat 3 taksit;
   30.12.2026 Toner 2 × 150 Ziraat tek çekim; 30.12.2026 Kağıt 4 × 80 ödeme kuruluşu.
3. Banka › POS İşlemleri: ≤K valörlü taksitleri bankaya geçir (kayıt tahsilatının üç taksidi, Toner'in iki taksidi).
4. Yönetim › Yıl Sonu Devri › Ön Denetim: POS için DURDURMA YOK (önce: "… bir kayıt (dosya) tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor …").
5. Ön İzleme › Devir Raporu › Bekleyen POS: Ziraat brüt 1.400 / komisyon 59,50 / net 1.340,50, valör 04.01.2027–15.03.2027; Kuruluş 820 / 0 / 820; TOPLAM 2.220 / 59,50 / 2.160,50.
6. Devri yap (iki seçenekten biri). Yeni yıl: Stok Listesi Toner 5 / 500 TL, Kağıt 16 / 800 TL (toplam 1.300); stok kartında Ocak'ta yalnız "Devir Açılışı"; Raporlar › Kayıt
   Tahsilatları (2027) boş, (2026) boş — iz satırı görünmez; Kullanıcı Raporu Tahsilat 0; Ana Defter Ocak 108 borcu 2.220, 653 Ocak hareketi devirsizle aynı; Mutabakat yeşil.
7. Banka › POS İşlemleri (yeni yıl): bekleyen taksitleri bankaya geçir → 108 sıfır, Mutabakat yeşil.
8. (2b) / S-KTAPOS-1: 1.200 TL 3 taksitli cari POS tahsilatı, 05.12 iade 500 → devir DURMAZ; yeni yılda 600 iade kabul, ardından 200 iade → ileti AYNEN
   "satış 1.200,00 TL, önceki iadeler 1.100,00 TL, bu iade 200,00 TL." (devirsiz dosyada aynı).
9. Devri Yenile: oturumda bekleyen POS'lu 500 TL tahsilatı sil → Bitir DURUR, başlık "Düzeltme Yeni Yıla Dokunuyor", "31.12.2026 tarihinden sonra tarihli … kayıt eklendi,
   değiştirildi ya da silindi" — dört alan (ne oldu / neden / ne yapmalı / nereye) Türkçe; yeni yıl değişmez. Düzeltmesiz Bitir → yeni yıl sayıları aynı.

## 16. KILAVUZ ÖNERİSİ (KTA-POS §24'ün yeni hâli — kılavuza DOKUNULMADI)

"Fatura peşini olarak, taksitli alınıp bir kısmı bankaya geçmiş, kayıt (dosya) tahsilatında ya da stok satışında alınmış POS tahsilatları da yeni yıla taşınır; bankaya
geçmemiş kısım yeni yılın POS bakiyesinde görünür, bankaya geçince kapanır. Banka Fişi'nden yazılmış, Onarım Bekliyor durumundaki ya da asıl işlemi bulunamayan POS satırı varsa
devir durur ve ekranda nedenini ve ne yapacağınızı yazar; valörü son işlem tarihinde ya da öncesindeyse Banka › POS'ta bankaya geçişini işlemek yeterlidir."

## 17. KULLANICIYA SORULMALI

YOK — bu turda yeni para / kapama kuralı çıkmadı (S-KTAPOS-1 = B, S-KTAPOS-2 = A, S-D4A11-2 = A yeterli).

## 18. BAŞ MİMAR KARARI GEREKİYOR

1. `server/lib/devir/devir-worker.mjs` görev metninin YAZAR listesinde adıyla yok: iki satır değişti — (a) kuru koşunun canlı K stok miktarı okuyucusuna rol süzgeci (OKUYUCU TABLOSU
   satırı; yazılmasa önceki devrin stok izi miktar sayılır), (b) değişmez denetiminin 'yazılan satır' sayımına `payments` (kayıt tahsilatı izi artık devir_run taşır; yazılmasa
   'tablo-sayilari' değişmezi devri durdurur). İkisi de devrin kendi değişmez düzeni; onay ya da geri alma kararı ana oturumda.
2. `server/lib/profile.mjs` (kayıt tahsilatı sayımı, kayıt denetimi) — okuyucu tablosu satırı olarak süzüldü (OKUYUCU TABLOSU'nda).

## 19. SONRAKİ DEVİR TURUNA

- Stok Özeti ve Stok Değerleme'de devirli dosyada açılış "Giriş" / "Açılış" sütununda, devirsizde "Dönem Başı" / "DBS"de — devrin genel stok gösterimi (POS'tan bağımsız; toplam,
  dönem sonu, maliyet aynı).
- Devirli dosyada kısmen taşınmış satışın İPTALİ (void) devirsizden ayrışabilir — denenmedi.
- `iletiler.mjs` POS_KISMI_NEDEN sözlüğünde kalkan üç nedenin (kayıt / stok / kısmi-iade) cümlesi kullanılmıyor — temizlik.
- Kilit reddinde stok izi için "devir açılış satırıdır" cümlesi (iz açılış değil, bekleyen POS izi) — DÜŞÜK, ileti netleştirme.

## 20. BİRLEŞİK SINAMADA KOŞULACAK (7. adım)

- KTA-IADE ile: devirden sonra geçen yılın faturasına iade + bu turun POS izi aynı dosyada (birleşik ağaçta ayrı testleri yeşil — §12; birlikte senaryo yok).
- KTA-2 / S-KC37-1 = B: yeni yılda POS iadesinde carinin açılan kalemi devirli = devirsiz — kayıt tahsilatı / stok satışı izli dosyada.
- KTA-X / KTA-POS e2e'leri + bu turun kabulü birleşik dalda iki TZ.
- kc38'in s187a/b (POS türleri devirli / devirsiz) ve s190 (POS geçmiş iade) senaryoları — §11'de birleşik ağaçta koşuldu.

## 21. KÂHİN BAKIMINA GİRDİ (KTA-POS §23'ün uzantısı)

- Kayıt (dosya) tahsilatından ve stok satışından alınmış, K'de bankaya geçmemiş POS tahsilatı yeni yıla cari tahsilatı gibi açılır: POS alt hesabı B brüt / A 519, ≤K komisyonun ters
  satırı (ödeme kuruluşunda 0); kısmi kayıtta yalnız bekleyen taksitler.
- Yeni yıl stok miktarı / değeri / maliyeti ve kayıt tahsilatı toplamları devirsizle aynıdır (eski yılın satışı yeni yılda ikinci kez görünmez).
- Kendi ≤K iadesi olan kısmi POS kaydı devri durdurmaz; satış ve iadesi yalnız bekleyen taksitleriyle taşınır.
- Yeni yılda kısmi taşınmış kayda iadenin üst sınırı kaydın bütünüdür; ret iletisi satışın bütününü ve bütün önceki iadeleri yazar (devirsizle aynı).

SÜRÜCÜ BAKIMINA GİRDİ (kâhin değil, `test/bagimsiz/muhasebe-surucu` — bu turda YAZILMAZ): sürücünün tahsilat eşlemesi her POS tahsilatını cari tahsilatı sanıyor; kaynak `kayit` (dosya
tahsilatı) ve `stok` (stok satışı) POS tahsilatlarını programa yazamıyor (kc38 s187a RED #5 / #6 "kâhin kabul · program 404"). Bu yüzden kayıt / stok POS'unun devri sürücüde
ÖLÇÜLEMEDİ; kanıtı yalnız `test/devir-ktapos2.test.mjs` (kabul) ve mutasyon. Ayrıca s165-b16-kdv-sirayla-mahsup'ta kâhin modeli koşu hatası (iki tarafta aynı) — kâhin bakımında.

## 22. DOĞRULANMADI / DENENMEYEN

- DOĞRULANMADI: `server/lib/ledger-rule-249/**` (YAZILMAZ) bekleyen POS izinin rolünden habersiz okuyor — devirli dosyada eski kural farkı hesabına iz satırı girebilir mi bakılmadı.
- DOĞRULANMADI: Banka Fişi (erken valör) bulunan bekleyen POS satırı — durdurma iletisi kabul testinde var, valörü K'den önce bankaya geçmiş kısmi satırın ayrımı yalnız okumayla.
- DENENMEYEN: devirli 100 bin dosyada hız (§8b); göç 63 → 67'nin düşük yükte süresi (§8a).
- DENENMEYEN: muhasebe sürücüsünün TAM koşusu Europe/Istanbul'da (UTC'de taban = yeni; hedefli POS senaryoları iki TZ'de koşuldu); kayıt / stok POS tahsilatı sürücüde ölçülemiyor (§21).
- DENENMEYEN: kayıt / stok POS'lu Devir Raporu satırının EKRANDA görünümü (iki POS e2e'si cari POS'uyla koşuldu, §12a; yeni e2e yazılmadı) — ekran yürüyüşü ana oturumda (§15).
- DENENMEYEN: devirli dosyada kısmi taşınmış satışın İPTALİ (§19).
- DENENMEYEN: Windows (CI'de; ajan çalışma dalına göndermez).
- Ders 13: kabul testi sabit sahte saatle (2027-01-05), ayın 1'i / yıl sonu K = 31.12.2026 sınırında; hafta sonu ayrıca denenmedi.

## 23. SONRAKİ SÜRÜME (20.11 kuralı)

- `iletiler.mjs` kullanılmayan POS_KISMI_NEDEN cümleleri (temizlik), `profile.mjs`'in her çağrıda sütun denetimi (önemsiz maliyet), sürücünün kayıt / stok POS tahsilatı eşlemesi (§21).

## 24. COMMIT'LER, DAL UCU, YENİDEN KOŞMA

Taban `t252-ktapos2-taban` (a2564b477). Kod / test commit'leri: b862d471c göç 67 · 002fff233 kayıt / stok bekleyen POS'u yeni yıla + okuyucular · f1b7d840e göç öncesi yedek adı
iğnesi · c55a029af S-KTAPOS-1 = B · 186626d7c (2b) · 752a29824 kabul testi + fikstür · d3b1a69cd göç testi · 5a1852075 Devir Raporu bölümü · 0b3892389 kilit · 0d447abd3 Yenile /
Stok Değerleme · ea618006c Yenile'de silme durdurur · 6af68ef31 d4c3-v251 şema iğnesi · ec74a1558 banka-210-goc sütunu + bank-post-izinli keepPosTrace. Geri kalanlar 'Kanıt:' ve rapor
commit'leri. Yedek dalı `claude/ajan-252-ktapos2` (son ucu teslim iletisinde).

Yeniden koşma (ana oturum; kendi kopyasında):
- Kabul: `TZ=UTC node --test test/devir-ktapos2.test.mjs test/devir-ktapos2-goc.test.mjs` (+ `TZ=Europe/Istanbul`); taban kırmızısı: aynı test dosyaları `t252-ktapos2-taban` kopyasında.
- Mutasyon: `python3 -I docs/kanit/2026-12-10/ktapos2-mutasyon/mutasyon.py.txt` düzeni (betik kanıtta; kopya klasörü ve TZ girdi).
- Komşu: `parca-0N.txt` / `parca-02-0N.txt` / `ist-liste.txt` (kanıt klasörü) → `node --test --test-concurrency=2 $(cat <liste>)`.
- Sürücü: `node test/bagimsiz/muhasebe-surucu/kos.mjs --tz UTC --cikti <klasör>` taban ve yeni (kc38 kâhin bakımıyla birlikte); karşılaştırma `surucu-kars.py.txt`.
- Hız / devirsiz bayt bayt: `hiz.sh.txt` + `olc-ktapos2.mjs.txt` (düşük yükte).
