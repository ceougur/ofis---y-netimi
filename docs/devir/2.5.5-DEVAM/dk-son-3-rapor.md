YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK, 5 ORTA

Kapsam: t255-birlesim-4..t255-birlesim-5 (aeeaff31f). Betikler ve ham çıktı: dk-son-3-betik/ (cikti/).

## YÜKSEK
Y1 (Ş2, devir) — Yeni kodun kabul ettiği fazla tahsilattan sonra Ocak da kilitlenirse yıl sonu devri YAPILAMIYOR. s5.mjs: 01.10 fatura 1000, 02.10 fatura 500, 05.10 iade 400, 06.10 Şüpheliye Al 1100; 31.12 kilit; 06.01'de ilk faturaya 800; 31.01 kilit; 10.02'de 2026 devri. Devirden önce bakiye 300, şüpheli 300, Mutabakat yeşil; devir "Devir Denetimi Tutmadı" ile durur: 120 beklenen 0, bulunan alacak 200; 128 beklenen 300, bulunan 500; Kural Değişikliği Farkı. 700 ile de aynı. Yalnız 31.12 kilitliyken (Ocak açık), normal borç 500 varken ve 600'lük (aşan yok) tahsilatta devir tamam.
  2.5.4 aynı tahsilatı baştan reddediyor (409, "Tutarı 600,00 TL'ye indirin"), bu hâl orada bu yolla doğmuyor; tahsilat kilitten önce girilmiş 2.5.4 dosyasının devri DENENMEDİ. Neden kesin saptanmadı: hazırlanan yeni yıl dosyasında S-255-7 payı düşülmüyor (128 = 500, 2.5.4'ün sayısı). Yol: Ocak kilidini 31.12'ye çekip devretmek (31.12 kilitli hücre devrediliyor).

## ORTA
O5 (Ş1 — EN ÖNEMLİSİ) — 2.5.4'te Mutabakat Testi YEŞİL olan dosya bu kodla açılınca KIRMIZI; aynı tahsilatı 2.5.4 alıyor, yeni kod reddediyor. server/lib/bank/doubtful.mjs:324-334 (S-255-7 payı). Doğal Ocak akışı (s4.mjs F; v2.5.4'ün gerçek koduyla yazıldı): müşteriye 01.10 borç 500, 02.10 A faturası 1000, 05.10 iade 400, 06.10 Şüpheliye Al 500 · 31.12 kilitli · 15.01 Şüpheliden Çıkar · 20.01'de 14.01 tarihli 800 tahsilat, Kapatılacak Fatura A.
  2.5.4: bakiye 300, şüpheli 0, Mutabakat yeşil. Aynı dosya yeni kodda: bakiye 300, şüpheli 0, Mutabakat KIRMIZI (doubtful:records: "Şüpheliden Çıkar başlığı 500,00 TL, yevmiyedeki çıkarılan 300,00 TL"). Yeni kodda aynı tahsilat: 409 "İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı … yöneticinize bildirin". Değersiz Yaz'lı ikizi (G) de aynı: "kaydın kalanını 200,00 TL aşıyor". Kısa örnekler s3.mjs A–D; üreteçte tohum 901.
  Neden: kilidin kestiği 200, tahsilatın gününde hâlâ açık olan kayıttan düşülüyor; kaydın o tutarı sonra çözülmüş / Değersiz yazılmış. Para sayısı değişmiyor; uyarı yanlış alarm. Düzeltme önerisi: S-255-7 payı kaydın sonradan çözülen / Değersiz yazılan kısmına dokunmasın (o kısım 2.5.4'teki gibi 120'de kalsın).
O1 (F2; bu farkla geldi) — İptal Et'e çift tıklanınca İKİ iptal penceresi üst üste açılıyor. client/assets/hof-invoices.js:2908-2913. Kart → İptal Et'e çift tıkla → üstteki pencerede İptal Et → "iptal edildi" bildirimi, ama ekranda aynı "… İptal Edilsin mi?" penceresi duruyor (pencere sayısı 2, kayıttan sonra 1; veri tabanı cancelled). İkincisinde İptal Et: "Bu fatura zaten iptal edilmiş." Önceki kodda (t255-birlesim-4) çift tıklamadan sonra ekranda pencere kalmıyor (0). Neden: pencere artık bir isteğin yanıtından sonra açılıyor, ikinci tıklama da kendi isteğini başlatıyor. Düzeltme: istek sürerken ikinci tıklamayı yok say (düğmeyi kapat).
O2 (F2; bu farkla geldi) — Bağlantı düşmüşken / sunucu hata verirken İptal Et HİÇBİR ŞEY yapmıyor: pencere yok, bildirim yok (yakalanmamış hata "Sunucuya ulaşılamadı…"). Önceki kodda pencere açılıyordu. Aynı satırlar; belge silinmişse canlı yenileme yokken de sessiz. Düzeltme: isteği try / catch + HOF.toastError.
O3 (F2; birlesim-4'te de var) — İptal penceresi açıkken gün dönerse pencerede yazan gün yazılan gün değildir: 31.03 23:58'de açılan pencere "31.03.2026 tarihiyle ters kayıt yazılır" der, 00:02'de İptal Et → cancel_date 2026-04-01 (ay da değişir). Baş mimar kararı "pencerede yazan gün = yazılan gün" bu hâlde tutmuyor. Düzeltme: pencere gördüğü günü istekle göndersin, sunucuda farklıysa 409 + pencere yeni günle yenilensin.
O4 (K1; cümle birlesim-4'te de var, 2.5.4'te yok) — 'Taksit Kartı Yeni Yıldaki Hâliyle Kaldı' cümlesinin yolu sonuç vermiyor. server/lib/devir/iletiler.mjs neYapmali[0]. 600'lük fatura (2 taksit), 200 iade Aralık'ta, iade Ocak'ta iptal, bir taksitin vadesi değişmiş, Devri Yenile: kart 400, cari 600. "eksikse taksit ekleyin" → 200'lük taksit eklenir (200 OK) ama Kalan'ı 0, kart toplamı yine 400; Toplam Borç'u 600 yapmak 409 (devir açılış satırı), Otomatik Dağıt 600 409. Sonuç veren yol: cari kartında + Taksit Planı → Carinin Mevcut Borcu ile 200'lük yeni kart (denendi: 400 + 200 = 600, Mutabakat yeşil). Düzeltme: cümle bu yolu söylesin.

## DÜŞÜK
D1 (F2) Canlı yenileme kopukken belgeyi başkası düzenlemişse pencere yine açılıyor, arkadaki kart eski tutarı gösteriyor; karar "kart yenilenir, pencere açılmaz" diyor, kod yalnız durumu karşılaştırıyor (hof-invoices.js:2911). Canlı yenileme açıkken kart 2 sn içinde kendiliğinden yenileniyor.
D2 (F3) Hesap sütunu en dar hâldeyken "Temmuz" iki satıra bölünüyor ("Temmu / z 2026"); ay ve yıl okunuyor, kesilme yok.
D3 (F1, devirli) Devredilmiş yılda yalnız iptal edilmiş faturası olan carinin türü yeni yılda değişiyor (200); aynı yılda açık faturası olan 409 alıyor (KS36-2 = A'nın sınıfı). Arşiv mizanı, Devri Yenile ve Mutabakat bozulmuyor (f1y.mjs).
D4 (Ş1) Kilitli hâlde yeni kodun kabul edip 2.5.4'ün ve kilitsiz ikizin reddettiği seyrek istek: geriye tarihli bağlı tahsilat carinin borcunu eksiye indiriyor (üreteç tohum 704; bakiye -500, şüpheli 0). Defter tutarlı.
D5 (K1) 5'ten çok kartta kalanlar "ayrıca 1 kart daha" diye adsız söyleniyor.

## HÜKÜMLER
F1 doğru (kilitli dönem: 23 carinin hepsi bağımsız kâhinle aynı; devirli ayakta D3). F2 ÇÜRÜDÜ (O1, O2, O3). F3 doğru (D2). A1 doğru, A2 doğru (S-255-28'in kendi hücresi ayrıca kurulmadı). K1 ÇÜRÜDÜ: nedenler doğru, yol yanlış (O4). Ş1 ÇÜRÜDÜ (O5); kilitsiz dosyada fark yok. Ş2 ÇÜRÜDÜ (Y1 ve aşağıdaki SORU).
T1: devir-gecmis-255 P24 / P25 hücrelerinde normal borç, Şüpheliden Çıkar / Değersiz ve 31.01 kilidinden sonra devir yok → Y1 ve O5 testlerden geçer. senaryo-fatura-iptal-255 D2 tek tıklama ve çalışan bağlantı dener → O1, O2; pencere açıkken gün döndürmez → O3.

## KANIT
Üreteç (v2.5.4 ile adım adım): kilitsiz 30 tohum, yanıt ve cümle farkı 0 (tek durum farkı tohum 101: düzenlenen faturanın sırası, S-255-12). Kilitli 30 tohum (tohum 508 süre sınırında yarım). Alış fiyatı: v2.5.4 ve v2.5.1 dosyaları; devir ve Devri Yenile dahil fark yalnız KALAN (1). Çıktıdaki 'HATA' ve 'KALAN1-YANLIŞ' satırları betiğimdendir (tanımsız yanıt; 0,0745 kuruşa yuvarlanınca 0,07 doğru).

## KARAR ÇELİŞKİSİ
Bakılan: GECMIS-KARARLAR, 2.5.0 / 2.5.1 / 2.5.2 iş listeleri (S56, S155, S168, S181, S193, S-D4B1-1), Banka planı A3. Anahtar sözcükle arandı. Çelişen tek yer: S-255-7 = A ("kilitlenince şüpheli tutar geri çıkmaz") ile baş mimarın "önce normal borçtan" yorumu.

## KULLANICIYA SORULMALI
Müşterinin 500 TL normal borcu da var, şüpheli alacağı 300 TL kalmış (iade 400, tahsilat 800 örneği). 31 Aralık'ı kilitleyince ekranda şüpheli 500'e çıkıyor, kilidi açınca 300'e dönüyor, yıl devredilince yine 300 (s2.mjs N2, s2b.mjs). 2.5.4'te de böyle; birlesim-4'ün kuralı da aynı.
A (ÖNERİ): kilitlenince de 300 kalsın (S-255-7'nin sözü; kilitsiz ve devirli dosyayla aynı). B: 500'e çıksın, 2.5.4'teki gibi. C: uç durum böyle kalsın (BİLİNEN SINIR).

## DOĞRULANMADI
Y1 ve O5'in birlesim-4'te de olup olmadığı koşulmadı (O5'te kod okuması aynı sonucu düşündürüyor).

## DENENMEYEN
Banka / POS'lu tahsilat, mahsup; Değersiz Alacak KDV payı; gerçek e-Belge servisi; S-255-28 ve listeden toplu iptalin ekranı (kod okundu, pencerede gün yazmıyor); 2.5.4 ile DEVREDİLMİŞ dosyada O5; TZ=UTC / İstanbul ayrımı; farktaki zorunlu yedek ve 'karşılığı girilmemiş ödeme' uyarısı (iddialarda yok).
