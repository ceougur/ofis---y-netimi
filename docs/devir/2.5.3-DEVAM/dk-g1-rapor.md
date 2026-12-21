# DAR KONTROL — 2.5.3 G1 (KART GÖRÜNÜMÜ, YEDİ MADDE) — RAPOR

SÜREN KOŞU: yok (bütün koşular bitti).

## SONUÇ
KARARA AYKIRI bulgu VAR (iki ORTA); GERİLEME bulgusu YOK. Para eşdeğerliği tutuyor: sınanan her sınıfta bakiye, kartın / taksitin Kalan'ı, Gecikmiş, Geciken, Taksitten Kalan, Cari Listesi,
Tahsilat Takvimi, Vade Takip, Nakit Akış, Kasa, kart tahsilatları raporu ve Mutabakat Testi (62 denetim) t253-g1-taban = t253-g1-aday (UTC = İstanbul). Bulgular kullanıcının gördüğü
cümle / göstergede: B1 kilit kesimi notu kart sonradan kapanınca yine yanlış cümleye dönüyor (madde 7); B2 kararın "ayrı 'İade ile Kapanan' göstergesi" ekranda yok (madde 4).

Karşılaştırma: taban = /root/destek-ortam/dk-g1/t (git worktree, t253-g1-taban 0f07fcb3d), aday = kendi ağacım (t253-g1-aday 7a6a3044f). Veri programın kendi API'siyle (test/banka-220-pos-ortak.mjs
bootBank; sahte saat sabit), `HUKUK_LICENSE_URL=http://127.0.0.1:9`. Betikler ve ham çıktılar docs/kanit/2026-12-21/dk-g1/.

## BULGULAR

### B1 — madde 7 — KARARA AYKIRI (eksik uygulama) — ORTA
- Dosya: server/routes/invoices.mjs:1085 (lockCutRestOf), server/routes/accounts.mjs:292-301 (restOf); istemci client/assets/hof-accounts.js:573-575, client/assets/hof-invoices.js:2707.
- Betik: docs/kanit/2026-12-21/dk-g1/p7-kilit-notu.mjs (kilit3-zincir G3 'Selim': SKF 900; Mevcut Borç kartı KSK 600; 10.12 bağsız 300; kilit 31.12; SKF2 05.01 300; 10.01 tahsilat 300 SKF'ye bağlı → kesilen 300; ardından 15.01 KSK'ya 600 ya da 200 kart tahsilatı). Çıktı cikti/p7-*.json, p7i-* (İstanbul = UTC).
- Sayılar (cari satırı / fatura penceresi):
  | durum | taban | aday |
  |---|---|---|
  | kart tahsilatından önce (SKF kartta 600 açık) | lockCut 300, lockCutRest yok | lockCut 300, lockCutRest true ("…faturanın kart dışı kısmı…") |
  | KSK'ya 200 (kısmi) | yok | true |
  | KSK'ya 600 (kart kapandı; bakiye 0) | yok | **yok → "bağlı olduğu fatura kilitli dönemde kapandığı için…"** |
  Bakiye / Gecikmiş / kesilen tutar her satırda taban = aday (60.000 / 0 / 30.000 kuruş; tam sonrası bakiye 0).
- Karar (2.5.2 iş listesi satır 179, AYNEN): "G3 sınıfındaki bağ notu 'bağlı olduğu fatura kilitli dönemde kapandığı için…' diyor; faturanın yalnız kart dışı kısmı kapanmıştı".
  Kart 15.01'de (kilitten SONRA) kapanınca SKF'nin kilitli dönemde kapanan kısmı yine yalnız kart dışı 300'dür; cümle yeniden kararın yanlış dediği cümleye döner.
- Kök neden: ölçü faturanın BUGÜNKÜ açığı (`open > 0`) — kesimin nedeni (kilitli dönemde kapanan kısım) sonradan değişmediği hâlde kart kısmı ödenince alan düşer.
- En küçük düzeltme: ölçü "faturanın kart payı (kendi kartı / kapsanan kısım) kilitli dönemde kapanmamıştı" olsun (kilit günündeki ya da kesim anındaki durum); bugünkü `open`a bakılmasın.
  Dikkat: kendi kartı kilitten ÖNCE tamamen ödenmiş taksitli faturada eski cümle doğru kalmalı (yalnız `open` koşulunu silmek bunu bozar).
- Gerileme değil (tabanda bu durumda da eski cümle); B 179'un eksik kapanışı.

### B2 — madde 4 — KARARA AYKIRI (kararın dördüncü parçası yok) — ORTA (KULLANICIYA SORULABİLİR)
- Dosya: client/assets/hof-plans.js:509 (kart penceresi göstergeleri), client/assets/hof-accounts.js:578 (cari kartı Taksit Kartları satırı planRow), Taksitler listesi satırı; rapor merkezi taksit-kartlari.
- Betik: docs/kanit/2026-12-21/dk-g1/p4-iade-okuyucular.mjs (temel / tam / coklu / kapsayan …) + ekran görüntüsü docs/kanit/2026-12-21/dk-g1/ekran/10-kart-penceresi-iade-ile-kapandi.png (senaryo-g1-kart-253 bir kez, yalnız görüntü için; İstanbul).
- Gözlenen (aday, F 900 / 3 × 300, kart tahsilatı 300, kilit 31.12, iade 300): kart penceresinde dört kutu "Toplam Tutar 900 · Tahsil Edilen 300 · Kalan 300 · Geciken 0"; iadenin kapattığı 300
  YALNIZ Tahsil Edilen kutusunun alt yazısında küçük harfle "iade / değersiz ile kapanan ₺300,00" — ayrı bir 'İade ile Kapanan' göstergesi yok. Cari kartının Taksit Kartları satırı ve
  Taksitler listesi yalnız Toplam / Tahsil Edilen / Kalan gösterir (iade sütunu / ipucu yok): 900 / 300 / 300 — 300 hiçbir yerde açıklanmaz (tabanda 900 / 600 / 300 toplanıyordu).
  Rapor merkezi 'Taksit Kartları' satırı da 900 / 300 / 300 (taban 900 / 600 / 300); 'Taksit Tahsilat Performansı' Ocak oranı %100 → %66,7 (taksit tamamen kapalı, Kalan 0).
- Karar (S-K4B3-1 = C, B 203 AYNEN): "kartta iadenin kapattığı kısım ayrı görünsün (taksitte 'İade ile Kapandı', Hareketler'de iade satırı, 'Tahsil Edilen' yalnız para, ayrı 'İade ile Kapanan' göstergesi)".
  İlk üç parça ekranda VAR (görüntüye bakıldı: taksit 2 'İade ile Kapandı' rozeti 'Ödendi' ile aynı görünüm; Hareketler'de "İade ile Kapandı · 2. taksit IAD… İade ile kapanan ₺300,00 · tahsilat değildir, Kasa'ya girmez"; Tahsil Edilen 300). Dördüncüsü yok.
- Kök neden: tasarım kararı (baş mimar notu: "Ayrı bir 'İade ile Kapanan' kutusu AÇILMADI — mevcut 'iade / değersiz ile kapanan ₺X' gösterimi kullanıldı"); liste görünümleri S151 = B sınıfında da iade sütunu taşımıyordu (önceden var), G1 bu sınıfı oraya ekledi.
- En küçük düzeltme: kart penceresinde 'İade ile Kapanan' adlı ayrı gösterge (beşinci kutu ya da Tahsil Edilen'in yanında ayrı kutu); cari kartının Taksit Kartları satırında ve Taksitler listesinde returned > 0 ise kısa ipucu ("İade ile Kapanan ₺300,00").
- KULLANICIYA SORULMALI (metin birebir; karar yorumu baş mimarın değil kullanıcının): A — karar metnindeki gibi ayrı 'İade ile Kapanan' göstergesi (kart penceresi + listelerde ipucu) — bu veride kart penceresi 900 / 300 / İade ile Kapanan 300 / 300 (ÖNERİ: karar metni bunu söylüyor; listelerde 300'ün açıklanmaması kullanıcıyı şaşırtır);
  B — mevcut alt yazı yeterli; listeler böyle kalsın (Uç durum böyle kalsın — BİLİNEN SINIR olarak yazılır; seyrek sınıf: kilitten sonra taksitli faturaya iade).

### DÜŞÜK (SONRAKİ SÜRÜME — 20.11 kuralı)
- D1 (madde 4): kart penceresinin "Hareketler" başlığındaki sayı ve "Tümü" çipi yalnız para hareketini sayar (görüntüde "Hareketler 1", "Tümü 1"; tabloda iki satır). client/assets/hof-plans.js:514.
- D2 (madde 4): ilerleme çubuğu ve "Tahsil Edilen · %33" yalnız parayı oranlar; taksit 2 kapalıyken kart %33 görünür (S151 sınıfında da böyle). 'Taksit Vadeleri' raporunda Ödenen 0 + 'Kısmen ödendi' (iade 200 ile) aynı nedenden.
- D3 (madde 4, kapsam): Mevcut Borç kartı (kapsayan, KS41-2 sınıfı) iadenin TAMAMEN kapattığı taksitte 'Ödendi' rozeti ve Hareketler'de iade satırı yok (kapsayan senaryosu: "3:0/30000/0/paid"); kendi kartında 'İade ile Kapandı' + iade satırı. Taban = aday (G1 bilinçli dışarıda bıraktı); karar metni "taksitli faturaya" der, kapsayan kartı söylemez → kullanıcı isterse sonraki sürümde (Uç durum böyle kalsın seçeneğiyle).
- D4 (madde 2): iade formunda boş satırda alt yazı " · 0 yazılırsa iade edilmez" ile başlıyor (baştaki ayıraç; tabanda da " · En çok null Adet · …"). 'null' gitti (karar karşılandı). ekran/02-iade-formu-bos-satir.png.

## NE ARA
- (a) Madde 1–7 hücreleri: denendi — madde 1 (p1-pos-kalan.mjs), madde 4 / 5 (p4-iade-okuyucular.mjs, 9 senaryo), madde 7 (p7-kilit-notu.mjs); madde 2 / 6 kod okuması + ekran (madde 6 iade belgesinde istemci Kapatanlar'ı çizmez — `isReturn` → ""). Madde 3 yalnız kod okuması (aşağıda).
- (b) Eşdeğerlik: denendi — p4 temel / tam / iptal / kilitac / kapsayan / coklu / kilitsiztam / sonrakilit + p1 + p7: para alanlarının hepsi taban = aday; farklı olan yalnız gösterim alanları (paid / returned / returnRows / returnClosed / collectLeft / remaining / lockCutRest) ve madde 5'in DOĞRU yönde değişen sonucu (taban seçicisi reddedilen kartı / tutarı öneriyordu).
- (c) Komşular: denendi (git grep + koşu) — totals.paid okuyanlar: kart penceresi, cari özeti, Taksitler listesi, rapor merkezi taksit-kartlari / taksit-vadeleri / geciken-taksitler / taksit-performans (hepsi queueLedger / withQueue — tutarlı); Cari Listesi shownTotalsOf yalnız remaining okur (değişmez); plan-report.mjs PDF 'İade / değersiz ile kapanan' satırı returned'i okur; mobil özet ve WhatsApp kuyruğu bu alanları okumuyor; Mutabakat Testi 62 denetim iki ağaçta temiz. entry.remaining'i sunucuda başka okuyan yok.
- (d) Eski sürüm verisi (v2.5.2 gerçek koduyla yazılmış veri): DENENMEDİ (süre) — aşağıda DENENMEYEN.
- (e) Görünüm / yazım: denendi — ekran 01 (Kalan ₺100,00 notu vadeli Borç'un 'Vade · Kalan' notuyla aynı görünüm), 02 (madde 2), 10 (madde 4; rozet ve iade satırı komşusuyla aynı — e2e'nin hesaplanmış stil denetimi geçti). Program adları ('İade ile Kapandı', 'Taksit Kartı · N. taksit') her sözcük büyük; cümleler cümle düzeninde.
- Saat dilimi: UTC ve Europe/Istanbul — p4 (temel, kapsayan, coklu, tam), p1, p7 tam: iki dilimde aynı.

## BAŞ MİMAR YORUMLARI (1)–(8)
- (1) Madde 1: UYUYOR. Kilitli POS iadesi kalemi: aday remaining 100 / 150 = Tahsilat Takvimi = Vade Takip (taban alan yok); bakiye / gecikmiş aynı. Tedarikçiye Kredi Kartı (kart hesabı) ödemesi alan ALMIYOR; faturaya bağlı / elle POS'lu ödeme API'de zaten reddediliyor (400 / 409). Kısmen / kapanmış / kilitsiz hücreleri farktaki test kapsıyor (yeniden koşulmadı). İki şirket denenmedi (obligationInput yalnız o şirketin store'una bağlı, önbelleksiz — kod okuması).
- (2) Madde 2: UYUYOR (null / undefined'da 'En çok' yok; biliniyorsa aynen — ekran 02/03). 0 sınırı ve ondalıklı miktar denenmedi; kalan ayıraç DÜŞÜK D4.
- (3) Madde 3: kod okuması — tutar / gün / durum / kimlik değişmiyor (yalnız partial), arşiv yılı başına bir salt okunur açılış (withOriginalPayables), arşiv yoksa / açılamazsa (withArchiveDb null) ek yok, hata yok. overview.mjs app.mjs'te `...context` ile companies / companyId alıyor. DOĞRULANMADI: iki ardışık devirde ikinci yılın kalemi `kalem-inv` değil (önceki devrin kalemi) → ek düşebilir (devirli ≠ devirsiz olabilir); Ödeme Sözü ile bölünmüş devir kalemi (parça tutarı < özgün tutar → ek) devirsizle aynı mı.
- (4) Madde 4: para eşdeğerliği UYUYOR (i, iii, iv kısmen); okuyucular birbiriyle tutarlı (ii); Kasa / tahsilat raporu değişmedi. (v) dört parçadan üçü var, 'ayrı İade ile Kapanan göstergesi' yok → B2. İade iptali, kilit kaldırma, iki iade, kilitsiz iade, iade-sonra-kilit: gösterim doğru / taban ile aynı. Kart silme: faturanın kartı silinemiyor (409) — sınıfta geri yükleme yolu yok. Devirli dosya denenmedi (farktaki p1-devirli testleri ana oturumda).
- (5) Madde 5: UYUYOR. roomOf ↔ taban assertRoom gövdesi birebir (yalnız `row` → parametre; exceptId / op / coverKeptLeft aynen). Seçicinin önerdiği kalan sunucuda kabul, +0,01 ret: kendi kartı iade 300 → 400 kabul / 400,01 plan-overpay; iade 900 → 0 (önerilmez) / 0,01 plan-paid; iki iade → 100; kapsayan → 400 (taban seçicisi 700 öneriyor, sunucu 400'de reddediyordu). Z1 dışında yeni okuyucu bulunmadı.
- (6) Madde 6: kod okuması — toplam eşitliği ve tek gün koşulu sağlanmazsa satırlar AYNEN; istemci iade belgesinde Kapatanlar'ı çizmiyor (görünür etki yok). Birden çok kart / alış iadesi koşulmadı.
- (7) Madde 7: kart açıkken UYUYOR; kart sonradan kapanınca → B1. Cari kartı ve fatura penceresi aynı alanı aynı kuralla taşıyor (p7 çıktısı).
- (8) Testler: ders 59 — B1'i yakalayacak veri testte yok (kart tahsilatı sonrası); B2'yi hiçbir test denetlemiyor (karar parçası e2e'de 'İade ile Kapanan' kutusu aranmıyor). Değişen yedi eski testte 'Tahsil Edilen + İade ile Kapanan' toplamı önceki 'Tahsil Edilen' sayısını taşıdığı için iade / para ayrımını sınamaz ama g1-iade-kapanan-253 ayrımı ayrıca sınıyor — zayıflama kabul edilebilir.

## DOĞRULANMADI
- Madde 3: iki ardışık devir, Ödeme Sözü bölünmüş devir kalemi (yukarıda).
- Madde 1: iki şirketli kurulum.

## DENENMEYEN
- v2.5.2'nin gerçek koduyla yazılmış veri (kilit sonrası iade / ayrı POS iadesi / devirli dosya) aday ile açılınca (süre; ~1,5 saat hedefi).
- Devirli dosyada madde 4 (heldCutItems yolu) ve madde 3'ün devirli = devirsiz hücreleri (farktaki testler ana oturumda; yeniden koşulmadı).
- Madde 6: birden çok kart, taksitlere bölünmemiş kalan, alış iadesi; madde 2: 0 sınırlı ve ondalıklı kalem.
- İnsan hızı / klavye (ders 12), iki kişi aynı anda, yarıda kesilme.

## SONRAKİ SÜRÜME (20.11 kuralı)
- D1–D4 (yukarıda).

## Okunan dosyalar
CLAUDE.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; docs/devir/2.5.3-DEVAM/dk-g1-istem.txt; docs/devir/2.5.3-DEVAM/dk-g1-girdi.md; farktaki program dosyaları (server/routes/accounts.mjs, invoices.mjs, overview.mjs, plans.mjs; client/assets/hof-accounts.js, hof-invoices.js, hof-plans.js);
farktaki testler test/g1-iade-kapanan-253.test.mjs, test/g1-tahsilat-siniri-253.test.mjs, test/g1-pos-iade-kalan-253.test.mjs, test/g1-kart-notlari-253.test.mjs, test/g1-kalan-eki-253.test.mjs, test/e2e/senaryo-g1-kart-253.mjs (baş);
komşu okuma: server/lib/obligation-queue.mjs (byNote / collected bölümü), server/lib/devir/open-items.mjs, server/lib/devir/archive-invoices.mjs, server/routes/report-center.mjs (taksit raporları), server/routes/trash.mjs, server/lib/plan-report.mjs, server/lib/whatsapp/queue.mjs (bir bölüm), server/app.mjs (bağlam), test/banka-220-pos-ortak.mjs, test/fixtures/kilit3-zincir.mjs (başlık).

## Yedek dalı
claude/ajan-253-dk-g1 (son commit aşağıdaki teslim iletisinde).
