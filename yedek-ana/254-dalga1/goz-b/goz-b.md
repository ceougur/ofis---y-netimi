# goz-b — operator, devir, devirwa iş emirlerinin bağımsız incelemesi (22.12.2026)
Koşu: 13 betiğin hepsi `--bugun` çıkış 0; hücre hücre teslim edilen `.out` ile aynı (operator 71, devir 91, devirwa 48 hücre). Düzeltmeden sonra devir 96, devirwa 49 hücre; değişen dört betik yeniden koşuldu, çıkış 0.

## operator — kesin yanlış bulunmadı, dosyalara dokunulmadı
- Beklenen sayılar (takvim ayı, 7 / 8 gün boşluğu, 14 / 3 / 8, 543 satır) elle yeniden hesaplandı; karardan çıkıyor. Kırmızıların nedeni: özellik yok.
- Boşluk (bırakıldı): 'Günleri Göster' hücresi yalnız yüksekliği ölçer, punto / yazı ailesi ölçülmez (ders 57) → ekran yürüyüşünde bakılmalı.
- Nottaki beş BAŞ MİMAR KARARI açık; önerileri karar metniyle çelişmiyor.

## devir — 6 yanlış / eksik cümle ve 5 hücre boşluğu düzeltildi
1. 3.7.4 / 3.7.5: `code` taşıyan her 5xx ret sayılıyordu. Güncelleme kapısı, süreç istek sürerken kapanınca 503 `MAINTENANCE` döner (supervisor.mjs:488, 506); kilit yazılmış olabilir (plan D6 (4)). → bu kod BELİRSİZ. Hücre YOK: sayfa bu kodda bakım örtüsüne geçip yenilenir, doğru ve yanlış kod aynı görünür.
2. 3.4: durmuş geri alma işi `devir.lastUndo` yazmaz; uç 'bilinmiyor' der, 'Diskte Yer Yok' gibi gerçek neden kaybolurdu (DEVİR NEDEN DURDU). → durmuş iş kendi nedeniyle; uçta 'uygulanamadi' + ilk neden. Yeni hücre: A15, D6, kabul-ekran D5.
3. 3.4: `tamamlanmasi-acilista` uyarılı biten 002 işi de 'bilinmiyor' olup geri almayı yinelemeyi önerirdi; oysa dosya dönmüştür (iletiler.mjs:750). → 'tamam' + uyarı kartı. Hücre yok (zorla üretilmedi).
4. 3.4.1: 002'nin sıfırlaması 001'in dosyasına da iz yazar (routes/companies.mjs:205); şirket kimliğiyle süzülmezse 001'in satırı yanlışlıkla gizlenir. → `entity_id` koşulu. Yeni hücre A14.
5. 3.2: `RESTART` sabiti değişince eski tam cümle genel kalıba düşer ('Yıl Sonu Devri'ne dönüp düzeltme oturumunda…'). → eski tam eşitlik korunur, genel kalıptan önce. D3'e dördüncü cümle.
6. 3.4.1: geri yükleme cümlesi iki türlü okunuyordu. → `notice === false` iken SİLMEZ, öbür çağrılarda siler.
7. M11 yalnız parametresiz iletileri dolaşıyordu; 439, 452, 627, 436'yı unutan kod geçerdi. → M14 kaynağı sayar; bugün girdinin tablosundaki 19 satırı birebir bulur.

## devirwa — 1 yanlış cümle (davranış açığı) ve 4 düzeltme
Denetim için iş emri kendi atılacak kopyamda uygulandı (fark: devirwa-deneme-farki.txt; ürün kodu değildir): 48 / 48 yeşil.
1. 'Örnek yeniden açılır ve recover() çalışır' YANLIŞ: bakım kipi sürerken açılan örnekte recover atlanır (app.mjs:715), sonra da koşmaz. Takas bitip kip kapanmadan 002'yi okuyan açık ekran, DURAKLATILMIŞ işi 'Duraklatıldı' bırakır (K1'e aykırı); ileti gitmez. Zorla üretildi (bakim-penceresi.out). → girdi 2 ve yeni 3.7 (kip kapanırken atlanan recover bir kez), hücre 11a, betikte D9: son3'te kırmızı, ek yokken kırmızı, ekle yeşil.
2. 3.3: çağrı yeri 'takas sonucu elde edildikten sonra' iki türlü okunuyordu. → canlı kopya ölçülünce, rapordan önce (plan D3 (1)).
3. 5. bölüm 'ayırdığı yanlış kod' sütunu, bozmayla ölçüldü (devirwa-bozmalar.txt): defter listesini unutan kod 3'te değil 5'te (B7, B9) yakalanır; resume dalını unutan kod hiçbir hücrede yakalanmaz. → 3, 5, 9 düzeltildi. runJob dalı da ölçülmüyor (recover önce koşar; ikisi savunma dalı).
4. runId'yi yok sayan bozma F1, G2, H9'da; 001'de adı 'geri yükleme' yazan H2, H3, H8'de kırmızı.
- 6. bölümdeki var olan test satırları (devir-d4c1-whatsapp :136-147, :189-191; devir-d3-wa :76) açıldı, tarif doğru.

## BAŞ MİMAR KARARI GEREKİYOR
- devirwa: atlanan recover kip kapanırken koşsun mu? A (öneri, girdi böyle) / B bilinen sınır. Yazım sırası: A defter → açılışta dosya (öneri) / B plandaki harfiyle. 002'de tek yazımlık ölüm penceresi: A bilinen sınır (öneri) / B dosyaya işaret.
- devir: eski söz bütün devir iletilerinde (A, öneri) / yalnız tasarım grubunda; 3.8 kalsın, `para`dan sonra birleşsin (A, öneri) / 2.5.5; 'Not' kutusu metni.
- operator: nottaki beş madde.
## KULLANICIYA SORULMALI — yok.

## Çakışma (tablo ve para iş emirleri yazılmamıştı; deneme kopyalarının farkına bakıldı, son hâl değildir)
| Dosya | Paketler | Not |
|---|---|---|
| server/routes/devir.mjs | devir, devirwa | ayrı işlevler |
| server/lib/devir/preflight.mjs | devir, devirwa | 567 / 573 ile 404-452, 627; ayrı satır |
| server/lib/devir/plan-reader.mjs | devirwa (yorum :648), para | ayrı satır |
| server/routes/invoices.mjs | devir (1225, 4529), para | satır kayar, metinle bulunur |
| client/assets/hof-core.js | devir, tablo | ayrı işlev, birleşimde bakılmalı |
| hof-insight.js, hof-workspace.js | ekran, tablo, (workspace) waresim | bu üç paketin arası |
| hof-ui.css, server/lib/license.mjs | ekran, waresim | bu iki paketin arası |
| ci.yml, release.yml, package.json, kılavuz HTML + PDF | çoğu | PDF en son birleşimde bir kez |
Sıra: operator (ayrı depo, bağımsız) · devirwa → para → devir. ekran / waresim / tablo arası goz-a'nın konusu; hof-core.js için tablo ile devir'den sonra gelen öbürünün üstüne kurulur.

## DENENMEDİ / OKUNMADI
- devir ve operator'ın yeni davranış hücrelerinin yeşili (kod yok); npm test, e2e yığını, Windows, büyük veri, süreç ölümü.
- devirwa ekran betiğinin yeşili recover ekinden ÖNCEKİ kopyada görüldü; ekten sonra üç API betiği koşuldu.
- GECMIS-KARARLAR'daki üç WhatsApp arşiv bölümü okunmadı; devir 6. bölümdeki 'beklentisi değişecek' test satırları tek tek açılmadı.
- devirwa'da iş emri, ilke taslağının 8.1 maddesinden önce açıldı (görevdeki sıra bu pakette tutulmadı).
