# Dar kontrol dk-ud4586e — rapor (2.5.2 UD #4586 devam 4: kesim kaydı + K8)

Fark: `git diff 4a40408b3..f7beac70c -- . ':!docs'`. Taban 4a40408b3. İncelemeci yalnız hata arar; kod / test dosyasına dokunmadı.

## SONUÇ (üç cümle)

YÜKSEK / ORTA YOK: kesim kaydı (kaldırmada yazılır, yeniden kilitte ve kilit kalkıkken iade iptalinde aynı taksitlere geri yazılır, kapat → aç aynı) bütün denenen yollarda (tek / iki iade, kilit kalkıkken iade düzenleme, kart tahsilatı, yeniden dağıtım, Borçta Kalsın kapatma, tahsilat silme, ara kilit günleri, iki saat dilimi) para sayılarını baştan yazılmış eşiyle aynı verdi ve Mutabakat her adımda doğru kaldı. K8 (kilitli hâlde kartın kendi hesabı) devirsiz dosyada beklenen sayıları verdi; yeni test eski kodda 9 / 11 kırmızı, beklenen nedenlerle. Beş DÜŞÜK bulgu var (devirli dosyada K8 uygulanmıyor; iki iadede yol bağımlılığı; cari kartının tahsilat seçicisi K8'den habersiz; dağıtımdan sonra çift sıra no; testte iki iadeli hücre yok) — hepsinde para doğru, BİLİNEN SINIR + 2.5.3.

SÜREN KOŞU: yok (sonda 1–4 bitti).

## BULGULAR

### B-1 (DÜŞÜK): K8 devirli dosyada uygulanmıyor — devirli ≠ devirsiz
- Yer: `server/routes/invoices.mjs:2482` ownCardHeld — aday sorgusu `invoices i WHERE i.plan_id = ? ... r.original_id = i.id`; devirli dosyada asıl fatura arşivde, iadenin `original_id`'i boş (arşiv başvurusu) → sorgu boş → pay null → `assertRoom` ve ayrıntı eski hesap.
- Betik: `docs/kanit/2026-12-11/dk-ud4586e/sonda2.mjs` (B3 verisi; devirsiz + programın kendi devriyle devirli kopya; K 31.12.2026; 10.01.2027 1 adet iade; 12.01 sırayla 700 / 600 / 100). Çıktı `s2-yeni-utc.jsonl`, eski kod `s2-eski-utc.jsonl`.
- Sayılar (f7beac70c): devirsiz 700 → 409 plan-overpay, 600 → 200, 100 → 409 plan-paid; ayrıntı ownNext 01.03 / 300, kendi kalan 600. DEVİRLİ: 700 → 200 (bakiye 900, gecikmiş 900, kendi kalan 200), 600 → 409 plan-overpay, 100 → 200 (bakiye 800, gecikmiş 800); ayrıntı ownNext 01.02 / 300, kendi kalan 900. Gösterilen kart (900 / 900 / 0), bakiye ve gecikmiş her adımda tutarlı (para doğru — fazla tutar carinin eski borcunu kapatıyor).
- Eski kodda: devirli ve devirsiz ikisi de 700 kabul → GERİLEME DEĞİL; K8'in devirli kapsamı eksik (devirli = devirsiz ilkesine aykırı ama para doğru).
- En küçük düzeltme: ownCardHeld'in aday sorgusu, iadenin arşiv bağından kartın faturasını bulan mevcut yolla (ud4586c'nin devirli çözümü) genişletilir — 2.5.3.

### B-2 (DÜŞÜK — uç durum; yol bağımlılığı): iki işaretli iadeden biri kilit kalkıkken iptal edilip kilit yeniden konup yeniden kaldırılınca kalan iadenin kestiği taksit değişiyor
- Betik: `sonda1.mjs` hücre `iki-iade` (D 1.000; F 900 = 3 × 300; kilit 31.12; R1 10.01 ve R2 20.01, ikisi 1 adet işaretli; bugün 15.03.2027). Çıktı `s1-yeni-utc.jsonl`.
- Sayılar: kaldır → kart 01.04:300, kayıt R1 01.02:300 · R2 01.03:300 ✓; R1 iptal → kart 01.02:300 01.04:300 (S238 = A) ✓; 31.12 → 3 × 300 ✓; YENİDEN kaldır → kart 01.03:300 01.04:300, R2'nin yeni kaydı 01.02:300 — önceki kilitsiz hâl (01.02 / 01.04) ile aynı DEĞİL. 15.03'te gecikmiş iki hâlde 1.300; 01.02–28.02 arasındaki bir 'bugün'de gecikmiş 1.300 ↔ 1.000 (fark 300). Bakiye, F açığı, D aynı.
- Kök neden: kaldırmada kesim günlüğü rowid sırasıyla yalnız o an kuralı dışında olan iadelere bölünür (`splitCuts`, invoices.mjs:2694); R1 yokken R2 ilk payı alır. Yeni hâl, aynı kayıtlar o kilitle baştan yazılınca çıkanla aynı (`tek-iade-20.01-s`: 01.03 / 01.04). 2.5.1'in kendisi de yola bağlı (R2'nin kesimi yazıldığı andaki karttan).
- Eski kodda: kayıt yok, 01.04'e 600 yığıyordu (başka sayı).
- Değerlendirme: kural metinleri (S238 = A, KS35-1 = A) bu sırayı ayırmıyor; uç (aynı faturaya kilitten sonra iki iade + kilit kalkıkken birinin iptali + kilit döngüsü). İstenirse KULLANICIYA SORULMALI: A) böyle kalsın (baştan yazımla aynı); B) kesim, iadenin ilk kaldırmadaki kaydına bağlı kalsın (2.5.1'in bu yoldaki sonucu); C) uç durum böyle kalsın (BİLİNEN SINIR). Öneri A / C.

### B-3 (DÜŞÜK — görünüm / boşa düşen öneri; TASARIM B4'te bilinçli değiştirilmedi): cari kartının tahsilat seçicisi K8 kartında sunucunun sınırından farklı kalan gösteriyor
- Yer: `client/assets/hof-accounts.js:1631` `(plan.totals.ownRemaining ?? plan.totals.remaining) > 0.005` — `totals.ownRemaining` cari kartı / liste yolundan (forAccount) geliyor, K8'in `heldLedger`'ını görmüyor. (`client/assets/hof-workspace.js:77 / 119` aynı alanı okuyor — DOĞRULANMADI, ekranı açılmadı.)
- Betik: `sonda4.mjs` (B3, B2 verisi); çıktı `s4-yeni-utc.jsonl` / `s4-eski-utc.jsonl`.
- Sayılar (yeni): B3 ayrıntı ownTot 600 (ownNext 01.03 / 300) ↔ cari kartı ve liste ownRemaining 900; B2 ayrıntı ownTot 0 (ownNext yok) ↔ cari kartı ownRemaining 600, remaining 0 → seçici kartı açık sunar ("Taksite Yaz"), karta yazılan tutar sunucuda 409 plan-paid ile reddedilir. Eski kodda cari kartı aynı sayıları veriyordu, sunucu da kabul ediyordu (para eski borca gidiyordu) — yani seçici aynı, değişen sunucunun sınırı.
- Para: doğru (ret, kayıt yazmıyor). Sınıf DÜŞÜK; ayrıntı ekranı (ownNext, satır kalanı) doğru.
- En küçük düzeltme: forAccount'ın totals.ownRemaining'i de ownCardHeld payıyla (withHeld) hesaplanır — 2.5.3.

### B-4 (DÜŞÜK — görünüm): kilit kalkıkken yeniden dağıtılmış kartta kilit yeniden konunca geri gelen taksit çift sıra no alıyor
- Betik: `sonda3.mjs` hücre `dagit` / `dagit-s`; çıktı `s3-yeni-utc.jsonl`.
- Sayılar: kayıtlı 02-01:300 aynı kimlikle yeniden ekleniyor, sıra no 1, 1, 2. Para baştan yazımla aynı (F 600, gecikmiş 1.000); dağılım farklı (05-01 açık 300 ↔ baştan yazımda 150) — kullanıcı kartı farklı tutarla böldüğü için hata değil.
- Kök neden: S238 iptal yolunun mevcut büyüme davranışı (growForInvoice restore'u kayıttaki satırı olduğu gibi geri koyar). Eski kodda kayıt olmadığından bu yol yoktu.
- 2.5.3: geri gelen satıra sıra no yeniden verilir.

### B-5 (DÜŞÜK — test eksiği, ders 59): yeni testte iki iadeli hücre yok
- `test/ud4586e-kilit-kaydi-252.test.mjs`: bütün hücreler tek işaretli iadeli. Kesim günlüğünü hepsini ilk ya da son iadeye yazan bir kod testi geçerdi. Bölüşümün kendisi sonda1 `iki-iade`de doğru çıktı (R1 01.02, R2 01.03). 2.5.3'te iki iadeli hücre eklenir.

## NE ARA (a)–(i)
- (a) Kaldırmada kayıt yazımı ve yeniden konmada aynı taksitlere dönüş: odeme300 / odeme600 / duzenle / iki-iade / aragun / E1–E3 kurguları, kapat → aç; baştan yazılan eşleriyle aynı. HATA YOK.
- (b) Kilit kalkıkken iade iptali / düzenlemesi: duzenle (1 → 2 → 1 adet) kayıt doğru güncelleniyor; iptalde kart iadesiz takvime dönüyor. HATA YOK (B-2 uç yol bağımlılığı hariç).
- (c) Kilit kalkıkken kartta değişiklik (tahsilat, dağıtım, kapatma, tahsilat silme): para baştan yazımla aynı; B-4 görünüm.
- (d) K8 kapsamı (assertRoom sınırı, installment-paid, ownNext, ownRemaining, extra): devirsizde beklenen sayılar (B3 700 → 409, 600 → kabul, 100 → 409; B2 100 → 409; k8-taksit 01.02 → 409, 01.03 kabul; k8-kismi; k8-duzelt 700 / 650 → 409, 550 → kabul). Devirli eksik (B-1); cari kartı seçici (B-3).
- (e) İşaretsiz iade (kilit yokken yazılmış): her kilit değişiminde yeni = eski, birebir. HATA YOK.
- (f) Kesinti / eşzamanlılık: DENENMEDİ; koddan: kayıt ve kart aynı store.tx içinde yazılıyor (ledger PUT period-lock, ledger-vouchers lockThrough, açılış relock).
- (g) Ana Defter / KDV / Mutabakat: Mutabakat her adımda true (sonda 1 / 3); Ana Defter ve KDV yalnız kod okumasıyla — fark yalnız taksit kartına ve sınır hesabına dokunuyor, yevmiye yazmıyor.
- (h) Devir yolları: devir `setLock` çağrıları (lib/devir/apply.mjs:303 / 329 / 569 / 845, app.mjs:1529) relock çağırmıyor; yeni yıl dosyasında asıl faturalar budanmış ve iadenin `original_id`'i boş → aday yok; arşiv kopyasında K'den sonraki iadeler budanıyor; açılıştaki relock durumu uzlaştırıyor → etkilenmez (gerekçeli, koddan). Devirli K8 eksiği B-1.
- (i) Saat dilimi: İstanbul koşuları UTC ile birebir (s1 42 satır, s3 23 satır, 0 fark).

## DEĞERLENDİRMELER
- UYGULAMASI: uyuyor — kayıt kaldırmada `relockOwnCards` (invoices.mjs:2715) içinde `splitCuts` + `putOwnCuts` ile yazılıyor, kural içine dönen iadede `growForInvoice` restore + kayıt silme; kapat → aç idempotent.
- K8 KAPSAMI: devirsiz dosyada uyuyor (heldLedger / withHeld, plans.mjs:443 / 476; assertRoom plans.mjs:1271); devirli dosyada uymuyor (B-1, para doğru); cari kartı / liste alanları kapsam dışı bırakılmış (B-3).
- TEST DEĞİŞİKLİĞİ: uyuyor — tyk-birlesik8 izin listesine heldLedger eklenmesi testin dişini zayıflatmıyor (heldLedger gösterim yeri değil, detailView kuyruğa bağlı kalıyor; yeni bir gösterim çağıranı yine yakalanır); ud4586b'deki yorum değişikliği yalnız yorum. Yeni test eski kodda 9 / 11 kırmızı (ham çıktı `h-eski-yeni-test-utc.txt`; E4-B3d ve E5 tasarım gereği yeşil); eksiği B-5.
- TASARIM: uyuyor (B4'ün değiştirmediği giriş noktası B-3 olarak not edildi).
- BEKLENEN SAYILAR: uyuyor — sonda sayıları testteki ve görev metnindeki beklenenlerle aynı (B3: 01.03 / 300, kendi kalan 600; B2: sıradaki yok, 100 → 409; E1b gecikmiş 1.600; E3 01.11 dönüşü).

## DOĞRULANMADI
- v2.5.1'in gerçek koduyla karşılaştırma (disk ve süre nedeniyle eski kopya yalnız taban 4a40408b3; "2.5.1'deki gibi" iddiaları tabandan ve test beklentilerinden).
- hof-workspace.js'in ownRemaining okuması ekranda.
- Kapsayan Mevcut Borç kartında kayıt davranışı (yalnız kod okuması).

## DENENMEYEN
- Devirli dosyada K'nin üstünde kilit değişimi; yedekten geri yükleme; eşzamanlı iki kullanıcı; Mizan / KDV raporları ekranı; alış iadesi; ekran yürüyüşü.
- `iki-iade-ters` (yazım sırası ≠ tarih sırası): IAD serisinde daha eski tarihli belge 400 "chronology" ile reddediliyor — kurgu programda kurulamıyor.

## SONRAKİ SÜRÜME (2.5.3)
- B-1 ownCardHeld'in devirli aday çözümü; B-3 forAccount totals.ownRemaining'in K8 payıyla hesabı; B-4 geri gelen satıra sıra no; B-5 iki iadeli test hücresi; B-2 kullanıcı A seçmezse kayda bağlı kesim.
- Açılışta aday başına okuma (coverState, lockKeptReturns, keptParts) — yalnız işaretli iadeli faturalar aday; büyük veride hız ölçümü ana oturumda (ders 53).

## OKUNAN DOSYALAR
CLAUDE.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; docs/devir/2.5.2-DEVAM/dk-ud4586e-istem.txt; fark 4a40408b3..f7beac70c; server/routes/invoices.mjs (keptParts, lockKeptOf, ownCardHeld, ownCutsOf / putOwnCuts / splitCuts, relockOwnCards), server/routes/plans.mjs (heldLedger, withHeld, detailView, assertRoom, entries create / update), server/routes/ledger.mjs (period-lock), server/lib/ledger-vouchers.mjs (lockThrough), server/routes/cheques.mjs, server/lib/obligation-queue.mjs, server/lib/obligation-input.mjs, server/lib/devir/apply.mjs (setLock bağlamları), server/app.mjs (açılış relock, 1529); client/assets/hof-plans.js (788–795), client/assets/hof-accounts.js (1631); test/ud4586e-kilit-kaydi-252.test.mjs, test/ud4586c-*, test/ud4586b-iade-kart-252.test.mjs, test/tyk-birlesik8-ekranlar-250.test.mjs, test/guvenilirlik/surumler.mjs.

Kanıt: `docs/kanit/2026-12-11/dk-ud4586e/` (sonda1–4.mjs, s1–s4 jsonl, h-eski-yeni-test-utc.txt). Komut: `ROOT=<ağaç> TZ=UTC|Europe/Istanbul TMPDIR=/root/destek-ortam/dk-ud4586e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node sondaN.mjs [hücre]`.

## git ls-remote origin claude/ajan-252-dk-ud4586e
`ef928525785028767a68b601e473fd7516d8781f	refs/heads/claude/ajan-252-dk-ud4586e` (rapor ve sonda 4 commit'i; bu satırı ekleyen commit ondan sonraki tek belge commit'i)
