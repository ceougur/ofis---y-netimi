# KTA-POS2 — rapor (S-KTAPOS-2 = A, S-KTAPOS-1 = B, (2b); 2.5.2 devir turu)

Yazan: KTA-POS2 kod ajanı (taban `t252-ktapos2-taban` a2564b477; yedek dalı `claude/ajan-252-ktapos2`). Görev metni `docs/devir/2.5.2-DEVAM/ktapos2-istem.txt`;
tasarım notu `docs/devir/2.5.2-DEVAM/ktapos2-tasarim.md` (adım 0'da, koddan ÖNCE). Bu rapor adım adım yazılır ve her bölüm hemen commit edilir.
Bu rapordaki sayılar AJANIN BİLDİRDİĞİDİR — ana oturum yeniden koşmadan kanıt değildir (ders 16).

SÜREN KOŞU: mutasyon IST (A bitti, B sürüyor) — /root/destek-ortam/ktapos2/mut, çıktı /root/destek-ortam/ktapos2/mutasyon/mut-b-IST.*; kâhin cari UTC — /root/destek-ortam/ktapos2/kahin/cari-UTC.out. Kesilirse yalnız yarım parça yeniden koşulur.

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
| 100 bin devirsiz dosyada göç öncesi / sonrası BÜTÜN gözlenebilir sayılar bayt bayt; göç süresi | (aşağıda §DEVİRSİZ BAYT BAYT — ölçülüyor) |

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
