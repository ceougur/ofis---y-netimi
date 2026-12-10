# KTA-IADE — RAPOR (DEVİR YERİ; 2.5.2; taban t252-kta2-taban = 2b5262568; yedek dalı claude/ajan-252-ktaiade)

SÜREN KOŞU: YOK (10.12 ~11:45 UTC — bütün koşular bitti, ham çıktılar okundu; kanıt e9e76a490).

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

(a) S-KTAH-1 = A — Rapor Merkezi › Açık Faturalar (devirli dosya)
- Devir satış kaleminin Kalan'ı artık aynı carinin yeni yıldaki AÇIK alış faturasıyla düşmüyor (karşı yönlü iki belge yalnız Mahsup Et ile kapanır — devirsizdeki gibi).
  Örnek (test/devir-ktaiade-a-acik): X'e ≤K satış 1.200 + bağsız tahsilat 100, yeni yılda X'ten açık alış 600; ikinci cari X2'nin açık satışı 600 → X satış kaleminin Kalan'ı 500 → 1.100;
  Açık Alacak 1.100 → 1.700 (= devirsiz 1.700), Açık Borç 600 → 600.
  Cari bakiyesi, Alacak Yaşlandırma özeti, 120, Mutabakat: değişmedi (devirli = devirsiz).
- Aynı değişiklikle KTA-HAZIR İş 9 testinin (devir-kta-is9-mahsup) Açık Alacak eşitliği geri alındı (artık devirli = devirsiz).

(b) S-DKD2-3 = A — Satış / Alış › İade penceresi (devirli dosya)
- Önce: devirden sonra geçen yılın faturası iade penceresinin arama listesinde YOKTU; iade isteği 404 'Fatura bulunamadı.'.
- Sonra: listede canlı faturalardan sonra '<yıl> (Devredilmiş Yıl)' grubu (ipucu: "Geçen yılın faturaları arşivdedir: salt okunur; iade yeni yılda kaydedilir."); seçilen fatura salt okunur
  ('İade Edilen Fatura … 2026 (Devredilmiş Yıl) — salt okunur', bağlantısız); iade edilebilir = arşivdeki miktar − arşivdeki (≤K) iadeler − yeni yıldaki iadeler; iade yeni yılda kaydedilir:
  satıştan iade 610 / 191 ↔ 120 (cari), alıştan iade 320 ↔ 153 / 391; KDV iade ayında; stok yeni yıla; asıl fatura K'de açıksa iade ÖNCE onun devir kalemini kapatır (bağ = devir kalemi),
  kapanmış / taksitli faturada bağ '' + arşiv başvurusu (iade kartında asıl fatura no + tarih; e-Belge BillingReference aynı). Arşiv dosyası değişmez (bayt bayt).
- Devri Yenile: iadenin arşiv başvurusu KORUNUR (kullanıcıya ait satır, devir_run ''); Devri Geri Al: iade de gider (dosya devir öncesine döner).
- Devirli dosyada K ve öncesi tarihli iade reddi devirli dosyanın 'devir-closed' cümlesiyle (devirsizde 'period-locked') — kod DEĞİŞMEDİ, bkz. BAŞ MİMAR 4.

(c) D4a TUR 14 İş 3 — devir planı / Yıl Sonu Devri ön izlemesi + devirli dosyanın açık kalemleri
- Devir planı K'de açık alıştan iade kalemini 'Devir: <belge no> Alıştan İade (<gün>)' yazar (önce 'Devir: Cari Kalemi (<gün>)'). Tutar, rol (ödeme), vade (asıl gün): AYNI.
- open-items'a `returns: true` seçeneği: devirli dosyada açık iade kalemi 'Alacak (Alıştan İade)' satırı olarak döner (Kalan devirsizle aynı: S1 120, S2 70 — Ocak'ta 50 geri ödeme).
  Varsayılan (seçeneksiz) çağrı AYNEN (Genel Bakış, Alacak Yaşlandırma, Şirketler Özeti değişmez).
- AÇIK FATURALAR EKRANI BU TURDA DEĞİŞMEDİ: Rapor Merkezi çağrısı (routes/report-center.mjs) dosya sınırı DIŞINDA — `returns: true` geçmesi BAŞ MİMAR KARARI (öneri yaması + kanıt aşağıda).
  Yani devirli dosyada K'de açık iade belgesi Açık Faturalar'da HÂLÂ görünmez (Açık Alacak / Açık Borç 0); carinin bakiyesi doğru.

## 2. DEĞİŞEN DOSYALAR (t252-kta2-taban..HEAD)
- Ürün: server/routes/invoices.mjs (iade dalı: arşivden asıl fatura, arama grubu, iade edilebilir miktar, bağ sütunu, arşiv başvurusunun çağrısı; (a) için allSettled çıktısına attachDevirSide ile bağlanan okuyucu — haritaya alan EKLENMEZ),
  server/lib/devir/archive-invoices.mjs (YENİ — arşive salt okunur başvuru + writeReturnArchiveRef: iadenin arşiv başvurusu yazımı, devir_run sütunu yalnız lib/devir/ yazar kuralı gereği burada), server/lib/devir/open-items.mjs ((a) attachDevirSide / WeakMap okuma; (c) returns seçeneği),
  server/lib/devir/plan.mjs ((c) iade kalemi açıklaması), server/lib/obligation-queue.mjs ((a) devirSideOf — sonucun DIŞINDA WeakMap; yalnız devir kalemi olan caride kurulur), client/assets/hof-invoices.js (iade penceresi seçicisi grubu),
  client/assets/hof-ui.css (+4 satır, grup başlığı).
- Test: test/devir-ktaiade-a-acik, -b-iade, -b-yenile, -b-alis, -b-v251, -c-iade-kalemi (.test.mjs); test/devir-kta-is9-mahsup.test.mjs (değişti); test/fixtures/ktaiade-v251/
  (v2.5.1 gerçek koduyla üretilmiş veri + üretici .txt); test/e2e/senaryo-ktaiade-iade-devir-252.mjs (ci.yml'ye EKLENMEDİ).
- Belge / kanıt: docs/devir/2.5.2-DEVAM/ktaiade-tasarim.md, ktaiade-rapor.md; docs/kanit/2026-12-10/ktaiade-*/.
- YAZILMAZ listesinden hiçbir dosyaya dokunulmadı; göç YOK.

## 3. TARAMA (git grep ile komşular — komsu-liste.txt; ayrıntı kanıtta)
| Aranan | Ürün isabeti (dosya) | Test dosyası |
|---|---|---|
| `devirOpenInvoiceItems` | 3: server/lib/devir/open-items.mjs server/routes/overview.mjs server/routes/report-center.mjs  | 1 |
| `allEntryStates` | 6: server/lib/devir/open-items.mjs server/lib/obligation-input.mjs server/routes/accounts.mjs server/routes/invoices.mjs server/routes/overview.mjs server/routes/report-center.mjs  | 3 |
| `devirSide` | 4: server/lib/devir/open-items.mjs server/lib/integrity.mjs server/lib/obligation-queue.mjs server/routes/invoices.mjs  | 0 |
| `archive_refs` | 11: server/app.mjs server/lib/bank/collections.mjs server/lib/devir/apply.mjs server/lib/devir/archive-invoices.mjs server/lib/devir/plan-reader.mjs server/lib/devir/renew.mjs server/lib/integrity.mjs server/lib/migrations.mjs server/routes/accounts.mjs server/routes/cheques.mjs server/routes/invoices.mjs  | 17 |
| `invoices/returnable` | 2: client/assets/hof-invoices.js server/routes/invoices.mjs  | 4 |
| `Cari Kalemi` | 3: server/lib/devir/open-items.mjs server/lib/devir/plan.mjs server/lib/receivable-aging.mjs  | 1 |
| `returns: true` | 2: server/lib/devir/open-items.mjs server/routes/report-center.mjs  | 2 |
| `original_id` | 8: server/lib/bank/pos.mjs server/lib/devir/plan-reader.mjs server/lib/devir/renew.mjs server/lib/integrity-scope.mjs server/lib/migrations.mjs server/lib/obligation-input.mjs server/routes/accounts.mjs server/routes/invoices.mjs  | 20 |
| `buildObligations` | 5: server/lib/devir/plan-reader.mjs server/lib/devir/plan.mjs server/lib/obligation-input.mjs server/lib/obligation-queue.mjs server/routes/invoices.mjs  | 19 |
| `archivedOriginal` | 1: server/routes/invoices.mjs  | 0 |
| `itemText(` | 4: server/lib/devir/plan.mjs server/lib/plan-report.mjs server/routes/plans.mjs server/routes/report-center.mjs  | 0 |
Okuma: `devirOpenInvoiceItems` çağıranları report-center (Açık Faturalar; sınır dışı — BAŞ MİMAR 1) ve overview (Genel Bakış / Şirketler Özeti) — ikisi de seçeneksiz, davranış AYNEN; `devirSide` integrity.mjs'te yalnız yerel ad (ilgisiz); 'Cari Kalemi' receivable-aging.mjs'te yalnız yorum (not metnini ayrıştıran kod yok — iade açıklaması değişikliği Yaşlandırma'yı etkilemez); `itemText(` plan-report / plans / report-center'da başka işlev (aynı ad, ilgisiz). Komşu test listesi = git grep isabetleri (test/, e2e hariç) ∪ bütün test/devir-*.test.mjs ∪ mutabakat / güvenilirlik dosyaları ∪ beş kaynak tarayıcı = 220 dosya (komsu-test.txt), beş parça.

## 4. TESTLER — tabanda kırmızı (neden) / yeni kodda yeşil (iki TZ)
| Test | Taban (ayrı kopya, yalnız yeni test) | UTC | Europe/Istanbul |
|---|---|---|---|
| devir-ktaiade-a-acik | KIRMIZI: 'devirli Açık Faturalar özeti = devirsiz' — gelen [1.100, 600], beklenen [1.700, 600] | 10/10 | 10/10 |
| devir-ktaiade-b-iade | 2/7: 'arama listesinde geçen yılın faturaları' (devirli liste boş) | 7/7 | 8/8 (b2 koşusunda a+is9+b+yenile 20/20) |
| devir-ktaiade-b-yenile | 0/3: 'arama listesinde geçen yılın faturaları'; ayrıca de54f7421'de Yenile adımı kırmızı (başvuru null) | 3/3 | 3/3 (b2) |
| devir-ktaiade-b-alis | 1/3: 'devirli: arama listesinde P1 yok' | 3/3 | 3/3 |
| devir-ktaiade-b-v251 | 1/2: 'devirli: arama listesinde geçen yılın faturaları' | 2/2 | 2/2 |
| devir-ktaiade-c-iade-kalemi | 1/3: kalem notu 'Devir: Cari Kalemi (16.12.2026)'; returns satırı yok | 3/3 | 3/3 |
| e2e senaryo-ktaiade-iade-devir-252 | 5/11 (grup başlığı yok) | 19/19 | — (e2e tek TZ) |
Ham: docs/kanit/2026-12-10/ktaiade-kos/ (ktaiade-<ad>-<TZ>.json/.log; tabanlar *-eski-UTC).

## 5. AÇIK FATURALAR TABLOSU
| Durum | Ölçü | Devirsiz (K kilitli eş) | Devirli taban | Devirli sen | TZ |
|---|---|---|---|---|---|
| (a) X: ≤K satış 1.200, tahsilat 100, yeni yıl açık alış 600; X2 açık 600 | Açık Alacak / Açık Borç | 1.700 / 600 | 1.100 / 600 | 1.700 / 600 | UTC = İst |
| (a) | X satış Kalan · yön | 1.100 Alacak | 500 Alacak | 1.100 Alacak | UTC = İst |
| (a) | Fatura Tutarı | 1.200 | 1.200 (kalem) | 1.200 (kalem) | |
| (c) alış 240 peşin + 16.12 alıştan iade 120 açık (S1) | 'Alacak (Alıştan İade)' Kalan · Açık Alacak | 120 · 120 | satır yok · 0 | ekran: satır yok · 0 (Rapor Merkezi çağrısı sınır dışı); open-items returns: true → 120 (= devirsiz) | UTC = İst |
| (c) S2 + Ocak geri ödemesi 50 | Kalan | 70 | yok | ekran yok; returns: true → 70 | UTC = İst |
| (c) Fatura Tutarı | | 120 (belgenin toplamı) | — | returns: true → 120 (= devredilen açık tutar; BİLİNEN SINIR cümlesi aşağıda) | |
| (c) satıştan iade 120 açık (M) | 'Borç (Satıştan İade)' · Açık Borç | 120 · 120 | yok · 0 | yok · 0 (devir kalemi yok — net satır; BAŞ MİMAR 3) | UTC = İst |
| (c) öneri yamasıyla (report-center returns: true) | Açık Alacak | 120 (S2 70) | — | 120 (S2 70) = devirsiz | kanıt ktaiade-oneri/c-oneri-out*.json |
| (b) iade sonrası (X/Y/Z) | Açık Alacak / Açık Borç; satırlar | 700 / 480; FIS…02 100, FIS…04 600, IAD2027…03 480 | iade yazılamıyor | aynı (devirli = devirsiz) | UTC = İst |
BİLİNEN SINIR (AYNEN): "Devirli dosyada iade belgesinin Fatura Tutarı devredilen (açık) tutardır; belgenin asıl toplamı arşiv yılındadır."
D4c TUR 3 BİLİNEN SINIRI (düzeltilmiş cümle, ekranda hâlâ geçerli — çağrı sınır dışı): "Devirli dosyada K'de açık iade belgesi Açık Faturalar'da görünmez (Açık Alacak / Açık Borç 0); carinin bakiyesi doğrudur."

## 6. İADE TABLOSU ((b); devirsiz = aynı veri + Dönem Kilidi 31.12.2026; NOW 05.01.2027; iade 04.01.2027; UTC ve Europe/Istanbul AYNI)
Veri: X açık satış inv1 3 × 400+KDV (1.800; Aralık'ta 1 adet iade 600 → K'de açık 1.200) + inv2 100; Y taksitli 3 × 300 (kart 900); Z peşin kapanmış 480. Yeni yılda her birine 1 adet iade.
| Ölçü | Devirsiz kilitli eş | Devirli (sen) |
|---|---|---|
| bakiye X / Y / Z | 700 / 300 / −480 | 700 / 300 / −480 |
| Açık Alacak / Açık Borç | 700 / 480 | 700 / 480 |
| gecikmiş (X / Y / Z) | 700 / 0 / 0 | aynı |
| kart Y (toplam / kalan) | 900 / 300 (küçülmez — S-KS35-2 = A) | aynı |
| Alacak Yaşlandırma | Vadesi Gelmemiş 300 · 31–60 gün 700 · Toplam Gecikmiş 700 · Toplam 1.000 | aynı |
| KDV Özeti Ocak | Hesaplanan KDV (391) (İadeler Düşülmüş) −180 · Sonraki Döneme Devreden 180 | aynı |
| stok U | 9 (10 − 3 + 1 Aralık + 1 Ocak), değer 900 | aynı |
| Hesap Mizanı farkı (iade öncesi → sonrası) | 120 −1.380 · 610 +1.200 · 191 +180 · 391 0 | aynı |
| Cari Mizanı kapanış | Açık 700 · Taksitli 300 · Peşin −480 | aynı |
| Mutabakat | temiz (kırmızı yok) | temiz |
| bağ sütunu | — | X: devir-2026-kalem-inv:<inv1>; Y: ''; Z: '' (+ arşiv başvurusu, devir_run '') |
| ikinci iade 2 Adet | 400 return-exceeds | 400 return-exceeds |
| ALIŞTAN İADE (b-alis): tedarikçi S, P2 01.12 300 + P1 10.12 3 × 200+KDV 720, bağsız ödeme 200, Aralık alıştan iade 1; 04.01 1 adet | P1 240 / P2 100 kalır; 320 +240; 153 −200; 191+391 −40; 610 0; stok 1; Açık Borç 340; KDV Önceki Dönemden Devreden 130, İndirilecek −40, Sonraki Döneme Devreden 90 | aynı; başvuru devir_run ''; bağ devir kalemi |
| v2.5.1 VERİSİ (v2.5.1'in GERÇEK koduyla üretilmiş; X 1.300, Z 0, S −480; 04.01'de üç iade) | bakiye 700 / −480 / −240; stok 9 / 1; kart künyeleri FIS…03 10.12 600 · FIS…02 05.12 480 · AL-V251-1 10.12 240; Açık Alacak 700 / Açık Borç 720; Mutabakat temiz | aynı; grup '2026 (Devredilmiş Yıl)' |
| DEVRİ YENİLE (iade X ve Z sonrası) | — | durum değişmez: iade kartında asıl fatura künyesi kalır (önceki commit'te kayboluyordu) |
| DEVRİ GERİ AL | — | iadeler gider; inv1 kalan [2] (iade edilebilir), bakiye [1.300, 0] (devir öncesi) |

## 7. RET İLETİLERİ TABLOSU (AYNEN)
| Durum | Devirsiz | Devirli |
|---|---|---|
| iade tarihi K ve öncesi | 409 period-locked: "Fatura 31.12.2026 tarihli; 31.12.2026 ve öncesi kapatılmış (kilitli) dönemdir. Değişiklik için yönetici dönem kilidini açmalı." | 409 devir-closed: devirli dosyanın var olan cümlesi ("… Gidilecek yer: Yönetim › Yıl Sonu Devri. Verileriniz değişmedi." ile biten dört alanlı ileti — kod değişmedi) |
| kalanı aşan miktar | 400 return-exceeds: "1. kalem (İade Ürünü): en çok 2 Adet iade edilebilir (faturada 3, önce iade edilen 1)." | AYNI (arşivdeki iade sayılır) |
| arşivde olmayan fatura (arsiv: belirteci) | — | 404 return-original-missing: "İade edilecek fatura bulunamadı (2026 arşivinde de yok): kimlik invoice-olmayan. Silinmiş ya da başka şirketin faturası olabilir. İade, asıl faturası seçilmeden kaydedilmez. Ne yapmalı: …" |
| ham kimlik (bu yılda da arşivde de yok) | — | 404 return-original-missing: "… (bu yılda da, devredilmiş yılların arşivinde de yok) …" |

## 8. E-BELGE TABLOSU (sahte servis; gerçek EDM'ye istek YOK)
| Ölçü | Devirsiz | Devirli |
|---|---|---|
| iade UBL BillingReference | `<cbc:ID>FIS2026000000004</cbc:ID><cbc:IssueDate>2026-12-10</cbc:IssueDate><cbc:DocumentTypeCode>IADE</cbc:DocumentTypeCode>` | AYNI (asıl belge no + tarih arşiv başvurusundan) |

## 9. ARŞİV BÜTÜNLÜĞÜ
- Arşiv dosyası ve klasörü iadeden önce / sonra: özet (sha256 + boyut + klasör listesi) AYNI (b-iade testi 'arşiv dosyası ve klasörü değişmedi'). Arşiv yalnız salt okunur açılır (readOnly; yan dosya yok).

## 10. DEVİR NEDEN DURDU
- Yeni / değişen ileti YOK (devir ön denetim / durdurma iletilerine dokunulmadı).

## 11. DERS 59 — hangi yanlış kod bu testi geçerdi?
| Test | Ayırt edici veri | Yanlış yol → farklı sayı |
|---|---|---|
| (a) | aynı cariye yeni yılda AÇIK alış (karşı yön) + ikinci cari | net geçişten okuyan kod → 1.100 (≠ 1.700); yalnız yönü süzen ama bağsız tahsilatı düşmeyen → ikinci cari sayısı farklı |
| (b) iade | 3 adetten 1'i Aralık'ta (arşivde), 1'i yeni yılda iade; kalan 1 | arşiv iadesini saymayan → 2 kalır (M5 yakalandı); yeni yılı saymayan → 2; bağsız dağıtan → inv2 0 / inv1 700 (testte 100 / 600) |
| (b) taksitli / kapanmış | Y taksitli (kart), Z peşin kapanmış | kartı küçülten → 600 (≠ 900); kapanmışa bağ yazan → Z bakiye farklı |
| (b) Yenile | iade sonrası Devri Yenile | başvuruyu devrin çalışma kimliğiyle yazan → künye kaybolur (M4 yakalandı) |
| (c) | S2'ye Ocak'ta 50 geri ödeme | kalem tutarını okuyan → 120 (≠ 70; M2 yakalandı); yönü ters → 'purchase' (M1); iade tarihi yerine vade/K+1 → days farklı |

## 12. MUTANT TABLOSU (ayrı kopya /root/destek-ortam/ktaiade-mut; 7 test dosyası, 28 test; iki TZ; M1–M9 a4a338931'de, M3 / M8 / M10 hız düzeltmelerinden sonra f287cb4f8'de ve son kodda f7b719a70'de yeniden (mutasyon3))
| Mutant | Dosya | UTC | İstanbul | Hüküm |
|---|---|---|---|---|
| M1 iade yönü ters (sale ↔ purchase) | open-items.mjs | 1 düştü | 1 | YAKALANDI |
| M2 Kalan yerine kalem tutarı | open-items.mjs | 1 | 1 | YAKALANDI |
| M3 fatura durumu yerine net geçiş ((a) geri) | open-items.mjs | 3 | 3 | YAKALANDI |
| M4 arşiv başvurusu devrin çalışma kimliğiyle (a4a338931 routes/invoices.mjs; dcf0c49c7 lib/devir/archive-invoices.mjs — mutasyon4) | invoices.mjs → archive-invoices.mjs | 3 | 3 | YAKALANDI (ikisinde) |
| M5 arşivdeki önceki iade sayılmaz (a4a338931 ve dcf0c49c7) | routes/invoices.mjs | 5 | 5 | YAKALANDI |
| M6 iade açık devir kalemine bağlanmaz (a4a338931 ve dcf0c49c7) | routes/invoices.mjs | 5 | 5 | YAKALANDI |
| M7 iade etiketi ters (Alıştan ↔ Satıştan) | plan.mjs | 2 | 2 | YAKALANDI |
| M3 (f287cb4f8 ve f7b719a70) | open-items.mjs | 3 | 3 | YAKALANDI |
| M10 devir kalemi süzgeci ters (f287cb4f8 ve f7b719a70) | obligation-queue.mjs | 7 | 7 | YAKALANDI |
| M8 kapsayan kartın ödenmeyen payı devirSide'a eklenmez (a4a338931, f287cb4f8 ve f7b719a70) | obligation-queue.mjs | 0 | 0 | YAŞADI — eksik test: devir kalemini kapsayan Mevcut Borç kartı senaryosu yok (formül var olan `entries` satırıyla AYNI; SONRAKİ SÜRÜME, 20.11 kuralı) |
| M9 iade kalemi açık kalemlere girmez | open-items.mjs | 1 | 1 | YAKALANDI |

## 13. HIZ TABLOSU (100 bin temiz veri; ölçüm kilidi özel; yük her koşuda < 2 — GEÇERLİ; UTC; ms medyan)
Tam ölçüm (olc-ktaiade.mjs; her açılışta temiz kopya; okumalar 9'ar kez, medyan ms). Eski = t252-kta2-taban, yeni = son kod f7b719a70 ("son" koşusu, sıra yeni → eski, 10:40–10:53 UTC, yük 1,00 / 1,84 — GEÇERLİ). Önceki iki sıra (ab / ba) a4a338931 kodunda.

| Okuma | eski (son) | yeni (son) | eski ab / ba | yeni ab / ba (a4a338931) | Yanıt özeti eski = yeni |
|---|---|---|---|---|---|
| devirsiz Cari Listesi | 500 | 578 | 526 / 523 | 559 / 536 | EVET |
| devirsiz Açık Faturalar | 659 | 572 | 568 / 487 | 711 / 560 | EVET |
| devirsiz Alacak Yaşlandırma | 1767 | 1539 | 1500 / 1259 | 1458 / 1394 | EVET |
| devirsiz Genel Bakış | 132 | 121 | 132 / 105 | 131 / 114 | EVET |
| devirsiz iade arama (cari / tümü) | 6 / 107 | 3 / 94 | 6 / 103 · 3 / 86 | 5 / 93 · 3 / 95 | EVET |
| devir ön izleme (2. / 3.) | 14465 / 14651 | 13606 / 12719 | 13955 / 12577 · 13696 / 13778 | 14640 / 12477 · 13031 / 13272 | DURDURUR [] her ikisinde |
| kuru koşu | 45070 | 42315 | 41548 / 44106 | 43587 / 44372 | kırmızı değişmez YOK |
| devir (takas) | 43887 | 44268 | 44738 / 41712 | 44699 / 40902 | — |
| devirli Cari Listesi | 513 | 484 | 445 / 469 | 434 / 518 | EVET |
| devirli Açık Faturalar | 62 | 44 | 55 / 50 | 46 / 72 | EVET (100 bin veride iade kalemi yok) |
| devirli Alacak Yaşlandırma | 986 | 1113 | 1000 / 964 | 1036 / 1090 | EVET |
| devirli Genel Bakış | 44 | 48 | 45 / 46 | 40 / 49 | EVET |
| devirli iade arama (cari / tümü) | 1 / 1 | 85 / 238 | 2 / 1 · 1 / 1 | 74 / 197 · 85 / 227 | HAYIR — YENİ ÖZELLİK (eski: arşiv aranmaz, liste boş) |
| devirli iade yaz (arşivdeki faturaya) | 'iade edilebilir fatura yok' | 96 | — | 80 / 86 | YENİ ÖZELLİK |

Odaklı ölçümler (olc-af.mjs; devirsiz; eski / yeni dönüşümlü; yalnız yük < 2 olan açılışlar):
- a4a338931 (ilk biçim): Açık Faturalar eski 568 / 487 / 681 / 636 / 810 / 740 ↔ yeni 711 / 560 / 735 / 779 / 875 / 913 → ~%10–15 YAVAŞ. Tabanın obligation-queue.mjs'iyle kurulan varyant = taban → neden: her carinin kuyruk sonucuna 'side' geçişini kapanışla tutan tembel okuyucu. Düzeltme f287cb4f8.
- f287cb4f8 (ölçüm 4): Açık Faturalar ≈ eşit (yeni 626 / 646 ↔ eski 563 / 638 / 681); Alacak Yaşlandırma yeni 1580 / 1628 ↔ eski 1300 / 1440 / 1435 (~%10 YAVAŞ). Kuşku: satır durumu haritasına eklenen getter alanı. Düzeltme f7b719a70 (WeakMap; sonuca ve haritaya alan eklenmez).
- f7b719a70 (ölçüm 5): Açık Faturalar yeni 567 / 553 ↔ eski 736 / 607; Alacak Yaşlandırma yeni 1451 / 1672 ↔ eski 1706 / 1575; Genel Bakış yeni 131 / 127 ↔ eski 115 / 151 → EŞİT (gürültü içinde). Tam "son" ölçümü de aynı yönde.

Değerlendirme: devirsiz yollarda gerileme YOK (son kod). Devirli Alacak Yaşlandırma son ölçümde +%13 (986 → 1113), önceki iki sırada +%4 / +%13 — (a)'nın kendisi: Kalan artık FATURA DURUMU geçişinden okunuyor (bütün carilerin devirSide haritası bir kez birleştirilir); ~100 ms / 1 sn, BİLİNEN SINIR olarak yazıldı (ana oturumun hız kabulü karar verir). Devirli iade arama 85 / 238 ms yeni özelliğin maliyeti (arşiv salt okunur açılır, iade edilmiş miktarlar okunur).
Kanıt: docs/kanit/2026-12-10/ktaiade-hiz/ (hiz-ab, hiz-ba, hiz-son, hiz-af1–5 çıktıları ve JSON'ları).

## 14. KÂHİN / SÜRÜCÜ (taban ↔ sen)
| Koşu | Kod | UTC | Europe/Istanbul |
|---|---|---|---|
| kahin-cari (sen) | 648bd6343 (son kod; dcf0c49'un farkı yalnız yazım taşıması) | 29806/29806 GEÇTİ | 29806/29806 GEÇTİ |
| kahin-defter (sen) | 648bd6343 | 187/187 GEÇTİ | 187/187 GEÇTİ |
| surucu-muhasebe (sen) | 648bd6343 (koşu 11:07'de başladı; 11:09'da arşiv başvurusu yazımı lib/devir/'e TAŞINDI — davranış aynı, bkz. DOĞRULANMADI) | 21484 test · 20898 geçti · 154 başarısız · 432 atlanan | — (sürücü iki TZ'yi kendi içinde koşar) |
| surucu-muhasebe (taban t252-kta2-taban = 2b5262568, ayrı kopya) | taban | 21484 · 20898 · 154 · 432 | — |
- sen ↔ taban sürücü günlüğü (surucu-fark.py: süre / yol satırları arındırılıp sıralı karşılaştırma): 1036 = 1036 satır; tek fark s165 KOŞU HATASI satırındaki dosya yolunun kısaltması
  (aynı model.py satır 3797 — iki tarafta da var) ve süre özet satırı. 154 başarısızın HEPSİ tabanda da AYNI (benim kodumdan YENİ fark YOK). Kanıt ktaiade-kos/surucu-fark.out.txt.
- Önceki koşular (a4a338931 / f287cb4f8 kodu): kahin-defter iki TZ 187/187, kahin-cari İstanbul ve UTC 29806/29806; ilk UTC kahin-cari bellek sınırında öldürüldü (137, BELİRSİZ) — son kodda yeniden GEÇTİ.

## 15. KOMŞU TABLOSU
| Parça | Kod | UTC sonuç |
|---|---|---|
| p00 (343 test) | 648bd6343 | 343/343 GEÇTİ |
| p01 (279) | 648bd6343 | 278/279 BAŞARISIZ — test/devir-d4a4-kilit-istisna 'devir_run / devir_open_minor'ı yalnız devir uygulayıcısı yazar': gelen ['server/routes/invoices.mjs: INSERT archive_refs'] |
| p01 (279) | dcf0c49c7 (yazım lib/devir/archive-invoices.mjs writeReturnArchiveRef'e taşındı) | 279/279 GEÇTİ |
| p02 (259) | 648bd6343 | 259/259 GEÇTİ |
| p03 (548) | 648bd6343 | 548/548 GEÇTİ |
| p04 (577) | 648bd6343 | 577/577 GEÇTİ |
| e2e (17; komsu-liste) | dcf0c49c7 | 15 GEÇTİ (gg243-dar2-ekran 21, senaryo-215 73, -217 65, -224 69, -c7b-tur3-250 39, -d5t3-b5 25, -defter-243 33, -dkfix-250 21, -fatura-243 61, -izt-250 20, -izt2-250 24, -kilit4b3-252 22, ui-ux-217 407, uiux-244-ux9-ux10 74, uiux-b-243 58) |
| e2e senaryo-ktaiade-iade-devir-252 | dcf0c49c7 | 3/4 BAŞARISIZ: yeniden başlatmadan sonra page.goto ERR_CONNECTION_REFUSED (test düzeni: sayaç kapanıştan ÖNCE artıyor) → 4c7814541 söz beklenir → 19/19 GEÇTİ |
| e2e yuruyus-s229-250 | dcf0c49c7 | ilk koşu ROOT / OUT verilmeden düştü (betik hatası, benim); yeniden ROOT / OUT ile: çıkış 0, 18 ✓ / 0 ✗, 'BEKLENEN DEĞİL: 0' (kanıt aracı özet satırını tanımadı → BELİRSİZ yazdı; ham çıktı okundu) |
| Kaynak tarayıcılar (ders 58: lisans izolasyonu, platform taşınabilirlik, yazım düzeni, ci-kapı listesi, kanıt aracı + d4a4) | 4c7814541 + kanıt klasörü | 81/81 GEÇTİ |
- Komşu listesi git grep ile (TARAMA, komsu-liste.txt): 150 dosya, beş parça. Europe/Istanbul komşu koşusu YAPILMADI (DENENMEYEN).
- Ders 60 (mutabakat / güvenilirlik): komşu parçalarında yalnız kısa birim sürümleri; UZUN koşular yok (DENENMEYEN).

## 16. GÖÇ
- YOK (göç 69 gerekmedi; archive_refs tablosu var olan göçle — devir_run '' satırı var olan sütunlarla yazılır).

## 17. KURU BİRLEŞİM (git merge-tree --write-tree HEAD <hedef>; 10.12 05:24 UTC; yazma yok)
| Hedef | Uç | Sonuç | Benim dosyalarımla ortak |
|---|---|---|---|
| claude/epic-thompson-w0lc2l | 6576db1ba | ÇAKIŞMASIZ | yok |
| claude/ajan-252-ktb | 171c5ccf7 | ÇAKIŞMASIZ | yok (preflight.mjs / integrity.mjs tabanın geçmişinden) |
| claude/ajan-252-kta2 | c03daada6 | ÇAKIŞMASIZ | server/lib/obligation-queue.mjs (metin çakışması yok) |
| claude/ajan-252-ktapos | 5ea6d43b4 | ÇAKIŞMASIZ | server/lib/devir/plan.mjs (metin çakışması yok) |

## 18. CI LİSTESİNE EKLENECEK
- test/e2e/senaryo-ktaiade-iade-devir-252.mjs (ci.yml e2e listesine; ben eklemedim). Yeni birim testleri `node --test test/*.test.mjs` kalıbıyla zaten koşar.

## 19. EKRAN GÖRÜNTÜLERİ (docs/kanit/2026-12-10/ktaiade-ekran/)
- 01-iade-penceresi-devredilmis-yil.png (arama listesi: canlı + '2026 (Devredilmiş Yıl)' grubu), 02-iade-formu.png, 03-iade-kaydedildi.png, 04-iade-karti.png (asıl fatura künyesi).
- Stil denetimi (ders 57, e2e'de hesaplanmış stil): canlı satır ↔ devredilmiş satır: "DM Sans" 13px 650, yükseklik 55, çerçeve 1px — AYNI. Görüntülere baktım: grup başlığı ve satırlar komşularıyla aynı yazı ailesi / punto.

## 20. EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum)
1. Devirli dosya (K 31.12.2026): Satış › Faturalar › İade (Satıştan) → cari X → arama listesinde canlı faturalardan sonra '2026 (Devredilmiş Yıl)' başlığı ve ipucu cümlesi.
2. Geçen yılın faturasını seç → 'İade Edilen Fatura … 2026 (Devredilmiş Yıl) — salt okunur', bağlantı yok; kalemde 'en çok 2 Adet' (3 − 1 Aralık iadesi).
3. 1 Adet, 04.01.2027 → onay penceresi '₺600,00' → kaydet → iade kartında Asıl Fatura no + 10.12.2026.
4. X bakiyesi 1.300 → 700; Açık Faturalar: inv1 600, inv2 100; KDV Özeti Ocak: Hesaplanan −180; stok +1.
5. 2 Adet daha dene → "1. kalem (…): en çok 1 Adet iade edilebilir (…)" ileti cümlesi.
6. 31.12.2026 tarihli iade dene → devirli dosyanın 'Yıl Sonu Devri' cümlesi.
7. Yıl Sonu Devri › Devri Yenile → iade kartı künyesi korunur; Devri Geri Al → iade gider.
8. Alış tarafında aynısı (tedarikçi; 320 ↔ 153 / 391).

## 21. KILAVUZ ÖNERİSİ (kılavuza dokunmadım)
"Geçen yılın faturasına iade: Yıl Sonu Devri'nden sonra geçen yılın faturası iade penceresinin arama listesinde '<yıl> (Devredilmiş Yıl)' başlığı altında görünür. Faturayı seçin, iade edilecek miktarı girin ve kaydedin; iade bu yılın tarihiyle kaydedilir, geçen yılın kayıtları değişmez. Geçen yılın faturası bu pencerede yalnız görüntülenir, düzenlenemez."

## 22. KULLANICIYA SORULMALI
- YOK (para / kapama kuralında yeni uyuşmazlık görülmedi; (c)'deki ekran ve Yaşlandırma farkları dosya sınırı / mimari kararıdır — aşağıda).

## 23. BAŞ MİMAR KARARI GEREKİYOR
1. Rapor Merkezi Açık Faturalar çağrısı (routes/report-center.mjs ~2641, sınır dışı) `devirOpenInvoiceItems(…, { entryStates, returns: true })` geçmeli — yama: docs/kanit/2026-12-10/ktaiade-oneri/oneri-report-center.patch.txt; kanıt (yamalı kopyada): devirli Açık Faturalar = devirsiz (Açık Alacak 120; geri ödemeyle 70), Genel Bakış aynı.
2. Alacak Yaşlandırma'da açık alıştan iade dilimi: devirsiz 'Vadesi Gelmemiş 120 (faturasız)', devirli '1–30 Gün 120' (devir özet satırı K+1 tarihli dağıtılıyor) — receivable-aging.mjs (sınır dışı). Deneme yaması (taşınmak üzere değil): ktaiade-oneri/oneri-report-center-aging.patch.txt; yamayla da fark kaldı → ayrı tur.
3. Satıştan iade (müşterinin alacağı) devirde kalem değil net 'Devir — Alacak Toplamı' satırına gidiyor → devirli Açık Borç 0 (devirsiz 120). Ayrı kalem için plan + kâhin değişikliği gerekir (bakiye / defter değişmez, yalnız gösterim kalemi olarak kurulabilir) — ayrı tur.
4. Devirli dosyada K ve öncesi tarihli iade reddi 'devir-closed' cümlesiyle, devirsizde 'period-locked' — iki ileti farklı ama ikisi de doğru yönlendiriyor; birleştirme period / devir kilit katmanında (sınır dışı).

## 24. SONRAKİ SÜRÜME (20.11 kuralı)
- M8 yaşayan mutant: devir kalemini kapsayan Mevcut Borç kartı testi eksik.
- İade formunda asıl fatura seçilmeden boş satırda "En çok null Adet" yazısı (tabanda da var; görünüm).
- e2e yuruyus-s229-250'nin özet satırı kanıt aracınca tanınmıyor (çıkış 0 ama 'BELİRSİZ'): aracın kalıbı ya da senaryonun son satırı uyumlu hâle getirilmeli (test aracı).
- Hız ölçüm betiğinde (olc-af.mjs) yük > 2 olan açılışlar otomatik yinelenmiyor (yalnız GEÇERSİZ yazılıyor).

## 25. DOĞRULANMADI
- surucu-muhasebe (sen) koşusu 11:07'de 648bd6343 koduyla başladı; 11:09'da arşiv başvurusu yazımı routes/invoices.mjs'ten lib/devir/archive-invoices.mjs'e taşındı (aynı SQL, aynı
  sütunlar; davranış aynı — kendi 28 test + d4a4 taraması iki TZ GEÇTİ, mutasyon M4 taşınan yerde YAKALANDI). Sürücü bu taşımadan sonra YENİDEN koşulmadı.
- kahin-cari / kahin-defter ve komşu p00 / p02–p04 648bd6343'te (taşımadan önce); dcf0c49 / 4c78145 farkı yalnız yazım taşıması + e2e test düzeni.
- Devirli Alacak Yaşlandırma (a)'dan sonra ~%4–13 yavaş (986 → 1113 ms, 100 bin veri) — (a)'nın kendisi (bütün carilerin devirSide haritası birleştirilir); kabul ana oturumun hız kararında.
- Kök neden kuşkusu (getter alanının gizli sınıfı) DOĞRULANMADI; yalnız WeakMap'e geçişten sonra gerilemenin gürültü içine indiği ölçüldü.

## 26. DENENMEYEN
- test:mutabakat / test:guvenilirlik UZUN koşuları (5.000+ işlem) — son aday, GitHub Uzun Doğrulama.
- Windows (CI'de görülecek; dosya silen / taşıyan yeni test yok, arşiv yalnız okunur).
- Tam `npm test` (görev metni yasaklıyor).
- Europe/Istanbul'da komşu parçaları (yalnız UTC koşuldu; kendi testlerim, kâhin cari / defter iki TZ).
- Komşu e2e'ler tek TZ (e2e düzeni); ci.yml'nin bütün e2e listesi (aday kapısı) koşulmadı — yalnız git grep komşuları (17).
- Eski kod kırmızısı WeakMap / taşıma düzeltmeleri için ayrı yeniden üretilmedi (bunlar hız ve yapı düzeltmesi; davranış testleri aynı — kırmızılar §4'te tabanda).

## 27. SONRAKİ DEVİR TURUNA
- BAŞ MİMAR 1–3'ün kodu (report-center returns: true; Yaşlandırma iade dilimi; satıştan iade gösterim kalemi).

## 28. BİRLEŞİK SINAMADA KOŞULACAK
- devirli iade × iade kilidi (KTA-2'nin kilit değişiklikleri) — b-iade, b-alis, b-v251.
- Devri Yenile: benim iadem (devir_run '' başvurusu) + KTA-2'nin renew.mjs değişiklikleri — b-yenile.
- obligation-queue.mjs (KTA-2 ile ortak) — a-acik, kta-is9-mahsup, c-iade-kalemi; plan.mjs (KTA-POS ile ortak) — c-iade-kalemi + POS testleri.
- e2e senaryo-ktaiade-iade-devir-252.
- test/devir-d4a4-kilit-istisna (devir sütunu yazımı yalnız lib/devir/ — iade arşiv başvurusu artık archive-invoices.mjs'te).

## 29. KÂHİN BAKIMINA GİRDİ
- S-DKD2-3 = A: "Devirden sonra geçen yılın (arşivdeki) faturasına iade yazılabilir: iade yeni yılın tarihiyle; satıştan iade 610 / 191 ↔ cari, alıştan iade cari ↔ 153 / 391; KDV iade ayında; stok yeni yıla; iade edilebilir miktar = faturadaki − geçen yıl iade edilen − bu yıl iade edilen; asıl fatura K'de açıksa iade önce onun devir kalemini kapatır, kapanmış ya da taksitli faturada bağsızdır (kart küçülmez); sonuç K kilitli devirsiz eşle aynı."
- S-KTAH-1 = A: "Devirli dosyada devir kalemlerinin açık tutarı belge bazındadır: karşı yönlü iki belge (devir satış kalemi ile yeni yılın açık alışı) birbirini yalnız Mahsup Et ile kapatır; Açık Faturalar devirsizle aynı."
- (c) plan açıklaması: "K'de açık iade belgesinin devir kalemi 'Devir: <belge no> Alıştan İade (<gün>)' açıklamasıyla yazılır (tutar, rol, vade değişmez)."

## 30. COMMIT LİSTESİ / DAL UCU
Dal ucu (git ls-remote origin claude/ajan-252-ktaiade): e9e76a4907b1f73c405a2a80fa81c412d97a53cd refs/heads/claude/ajan-252-ktaiade
```
e9e76a490 Kanıt: KTA-IADE koşuları, mutasyon, hız, ekran, betikler (10.12.2026)
4c7814541 KTA-IADE e2e: yeniden başlatma bitene kadar bekle (yükte ERR_CONNECTION_REFUSED)
dcf0c49c7 KTA-IADE (b): iadenin arşiv başvurusu yazımı lib/devir/'e (devir sütunu kuralı)
648bd6343 KTA-IADE rapor taslağı: WeakMap düzeltmesi + süren koşular
f7b719a70 KTA-IADE (a): devirSide kuyruk sonucunun ve haritanın DIŞINDA (WeakMap)
e3b850d3b KTA-IADE rapor taslağı: hız gerilemesi ve düzeltmesi, süren koşular
f287cb4f8 KTA-IADE (a): devirSide yalnız devir kalemi olan caride, değer olarak (devirsiz hız gerilemesi giderildi)
9a7b2719d KTA-IADE rapor taslağı: süren koşular (kâhin, mutasyon)
a4a338931 KTA-IADE rapor taslağı: kuru birleşim (dört hedef çakışmasız)
775370473 KTA-IADE rapor taslağı: (b), (c) bölümleri + süren koşu
bf5806229 KTA-IADE (c): devir planında açık iade kalemi belge no + türüyle; açık iade satırı (returns seçeneği)
e82635dec KTA-IADE (b): v2.5.1'in gerçek verisinde devirden sonra geçen yılın faturasına iade (satıştan + alıştan)
aa1932a83 KTA-IADE (b): alıştan iade testi (devirden sonra geçen yılın alış faturasına iade — devirli = devirsiz)
9d83f483a KTA-IADE (b): iadenin arşiv başvurusu kullanıcıya ait (Devri Yenile'de korunur) + Yenile / Geri Al testi
de54f7421 KTA-IADE (b): iade penceresinde '<yıl> (Devredilmiş Yıl)' grubu + ekran senaryosu
c4f8f5f22 KTA-IADE (b): S-DKD2-3 = A — devirden sonra geçen yılın faturasına iade (sunucu)
dce8f818a KTA-IADE rapor taslağı: (a) bölümü
5b88aec29 KTA-IADE (a): S-KTAH-1 = A — devirli Açık Faturalar'da devir satış kalemi karşı yönlü açık alışla düşmez
b3a566475 KTA-IADE 0: tasarım + tabanda üç maddenin iki TZ yeniden üretimi
```

## 31. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
```
cd <ağaç>; export HUKUK_LICENSE_URL=http://127.0.0.1:9
for tz in UTC Europe/Istanbul; do TZ=$tz node --test --test-concurrency=2 test/devir-ktaiade-a-acik.test.mjs test/devir-kta-is9-mahsup.test.mjs test/devir-ktaiade-b-iade.test.mjs test/devir-ktaiade-b-yenile.test.mjs test/devir-ktaiade-b-alis.test.mjs test/devir-ktaiade-b-v251.test.mjs test/devir-ktaiade-c-iade-kalemi.test.mjs; done
PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node test/e2e/senaryo-ktaiade-iade-devir-252.mjs
npm run test:kahin-cari; npm run test:kahin-defter; npm run test:surucu-muhasebe
# eski kod kırmızısı: git worktree add --detach <yer> t252-kta2-taban; yalnız yeni test dosyalarını (+ test/fixtures/ktaiade-v251) kopyala, aynı komut
# mutasyon: docs/kanit/2026-12-10/ktaiade-betik/mutasyon.py.txt (KOK = ayrı kopya); hız: ktaiade-betik/hiz.sh.txt + olc-ktaiade.mjs.txt (flock -x ölçüm kilidi)
```
