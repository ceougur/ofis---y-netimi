# D4c TUR 4 — rapor (TASLAK; adım adım doldurulur)

Taban: t252-d4a14-taban = 5f07e01df. Yedek dalı: claude/ajan-252-d4c4. Kanıt (ham): scratchpad/d4c4/kanit/2026-12-05/ → docs/kanit/2026-12-05/d4c4-*.
SÜREN KOŞU: —

## İLERLEME
- İş 0 tasarım notu — 9cc3aa90f (d4c4-tasarim.md).
- İş 1 B1 — d9ce48ee7: yeni UTC + İstanbul 1/1 GEÇTİ; eski kopya KIRMIZI (kuru koşu 'Devir Denetimi Tutmadı').
- İş 2 yanlış neden — 3acd663d5: yeni 4/4 iki TZ; eski 1/5 (3 kırmızı beklenen nedenle 'yenile:kilitli-dosya'; donmuş saatte ikinci yenileme stopped).
- İş 3 F — 17f50d964: yeni 6/6 iki TZ; eski 0/6 iki TZ.
- İş 4 K — 552a9ce3b: yeni 2/2 iki TZ; eski 0/2 (satır 1: ön denetimin kendi cümlesi; satır 2: olgu yok); bilerek değişen komşu beklentileri 3 dosya (d3-kural, d4a7, kilit-bm-t5-3).
- İş 5 K1 — 0a378458b: money-lines summary() 'Bugün' CASE'leri (todayIn/Out, cashTodayIn/Out, otherTodayIn/Out) notDevir süzgecinden geçer; Genel Bakış'ın geçici K1 bloğu kalktı (nakit = cashOnly). Yeni b5 + komşular (d4a12-is5, d4a10-sur7, banka-210-*) iki TZ 82/82; eski özet + blok kaldırılmış overview KIRMIZI 1/2 (d4c4-eski-k1-blok-yok — K1 satırı: Genel Bakış Bugün devir açılışını sayıyor).
- İş 6 KDV — 2f2e98006: oncekiYilMahsupsuz { var, aylar } (vatView + GET vat-offset); devredilmiş yılın ayına mahsup 409 devrin cümlesiyle; pencerede koşullu bilinen fark cümlesi. Yeni 3/3 iki TZ; eski 1/3 (alan tanımsız; ileti kilit cümlesi); KDV komşuları UTC 122/122.
- İş 7 çakışma — c05a838a6: cakisma[] satırında cariAd / belgeNo; 'Ne Oldu' cümlesinin başında '<cari adı>, <belge no> numaralı belge — '. Yeni + d4c2-yenile iki TZ 14/14; eski 0/1 (cümlede ad / no yok).
- İş 8 'Sırayla Mahsup Et' — SONRAKİ DEVİR TURUNA (aşağıda gerekçe).
- İş 9 Mahsup Et'te devir kalemi — DOĞRULANDI: FARK VAR; kök neden obligation-queue.mjs'te (YAZILMAZ dosya) → BAŞ MİMAR KARARI GEREKİYOR + öneri yaması (aşağıda İŞ 9 FARK TABLOSU). Kod yazılmadı.

## İŞ 9 FARK TABLOSU (Mahsup Et'te devir kalemi; UTC; aynı veri devirsiz ↔ devirli)
Veri: cari 'Hem Müşteri Hem Tedarikçi'; 10.12.2026 satış 1.000 + KDV %20 = 1.200,00 açık; Aralık KDV mahsubu; devir K = 31.12.2026 (devirliKur, NOW 05.01.2027); yeni yılda 05.01.2027 alış 500 + KDV = 600,00 açık; alış faturasında Mahsup Et 600,00, tarih 05.01.2027. Ham çıktı: docs/kanit/2026-12-05/d4c4-mahsup-sonda-UTC.log, d4c4-mahsup-sonda2-UTC.log (iz: kapatanlar, cari satırları, mahsup satırı). Sonda betiği commit'lenmedi (scratchpad/d4c4/is9/).

| Ölçü | Devirsiz | Devirli (taban kodu = bu tur) | Devirli + öneri yaması (geçici, commit'lenmedi) |
|---|---|---|---|
| Mahsup penceresinin adayı | Fatura FIS2026000000001 açık 1.200,00 | Satır 'Borç Yaz' 1.200,00 ('Devir: FIS2026000000001 (10.12.2026)') — devir kalemi | aynı |
| Kayıt (POST) | 200 | 200 | 200 |
| Saklanan karşı belge | counter_type invoice | counter_type entry, counter_id devir-2026-kalem-inv:invoice-… | aynı |
| Cari bakiyesi | 600,00 | 600,00 | (bkz. YAMA SONUCU) |
| 120 Hesap Mizanı (2027) | 600,00 | 600,00 | (bkz. YAMA SONUCU) |
| Alış faturası sonra: açık / ödenen / kapatanlar | 0 / 600 / [Mahsup 600] | **600 / 0 / []** — fatura AÇIK kalıyor | (bkz. YAMA SONUCU) |
| Karşı belgenin kalanı (Mahsup penceresi) | satış kapandı (aday yok) | kalem 600,00 | (bkz. YAMA SONUCU) |

FARK: devirli dosyada Mahsup Et kaydediliyor, karşı devir kaleminin kalanı düşüyor (1.200 → 600; invoices.mjs offsetCandidates 'used' toplamı), cari bakiyesi ve 120 doğru; ama ALIŞ FATURASI kapanmıyor (açık 600, Ödeme Durumu 'Açık', kapatanlar boş). Açık kalemler toplamı ≠ bakiye görünümü: kalem 600 alacak + alış 600 borç açık (net 0) ↔ bakiye 600.

KÖK NEDEN (okundu, kodlanmadı): server/lib/obligation-queue.mjs — withDevir (3) BM-T2-1 = (b) fatura sınıfı devir kalemini kuyrukta `inv:devir-<yıl>-kalem-inv:…` anahtarıyla kurar (satır ~243, devirKey); Mahsup Et satırı ise karşı belgeyi `counter_type = 'entry'` ile saklar (Mahsup penceresi kalemi 'Borç Yaz' satırı olarak sunuyor) ve '0: Mahsup Et' döngüsü (satır ~805) karşı belgeyi `line:<id>` anahtarıyla arar → b bulunamaz → KİLİT 4b-3'ün devir dalı (devirB) da, olağan dal da çalışmaz (`if (!a || !b) continue`) → mahsup kuyrukta YOK SAYILIR. Devirsiz dosyada Borç Yaz satırıyla mahsup alış faturasını kapatır (test/fatura-217.test.mjs 'Alacak Yaz satırı mahsupta karşı belge olabilir' — paid +300) → devirli ≠ devirsiz.

NEDEN KODLANMADI: düzeltme invoices.mjs offsets uçlarında değil, kuyruğun anahtar aramasında (obligation-queue.mjs — bu turda YAZILMAZ; KİLİT 4b-3'ün alanı). invoices.mjs tarafında karşı belgeyi `counter_type = 'invoice'` diye saklamak bütünlük denetimini (integrity.mjs invoice:offset — ci.id IS NULL) ve 'used' toplamını bozar; ≤ 40 satırlık temiz bir invoices.mjs düzeltmesi yok.

### BAŞ MİMAR KARARI GEREKİYOR — BM-D4C4-9 (yer / dosya sınırı; para kuralı DEĞİL — S-K4B2-4 = A 'devirli = devirsiz' zaten karar; bu bir anahtar uyuşmazlığı hatası)
Öneri yaması (obligation-queue.mjs, '0: Mahsup Et' döngüsü, TEK satır):
```
-    const b = offset.counterType === "invoice" ? itemByKey.get(`inv:${offset.counterId}`) : itemByKey.get(`line:${offset.counterId}`);
+    const b = offset.counterType === "invoice" ? itemByKey.get(`inv:${offset.counterId}`) : itemByKey.get(`line:${offset.counterId}`) || (DEVIR_INVOICE_ITEM.test(String(offset.counterId)) ? itemByKey.get(`inv:${offset.counterId}`) : undefined);
```
Seçenekler: (A — ÖNERİ) yama KİLİT ailesinin sonraki turuna (ya da D4a TUR 14'ten sonra obligation-queue'ya dokunan ilk tura) + bu sondanın kalıcı testi (devirsiz ↔ devirli, iki TZ; Mahsup Et alış tarafından ve karşı belgenin sayfasından; kalem tükenince ve kısmi) + mutabakat / güvenilirlik komşuları (ders 60); (B) invoices.mjs'te Mahsup penceresi fatura sınıfı devir kalemini 'fatura' adayı olarak sunar ve `counter_type = 'invoice'` saklar — bütünlük denetimi, offsetLabel, 'used' toplamı, devir plan okuyucusu (plan-reader take('invoice_offsets' … counter_type)) birlikte değişir; daha geniş, önerilmez.
