# DAR KONTROL B — P3a + P00 (son rapor)

Ağaç: t253-d3b (42982336d). Eski kod: t253-taban (2b3282a3a), ayrı worktree /root/destek-ortam/dk-b/eski (iş bitince kaldırıldı).
Betikler ve ham çıktılar: docs/kanit/2026-12-12/dk-b/.

SÜREN KOŞU: yok.

## SONUÇ (üç cümle)
YÜKSEK / ORTA YOK: P3a'nın sayıları eski kodla birebir (ön izleme ve uygulanmış rapor 83'er satır, özet ve Nakit Akış toplamı aynı; fark yalnız Kod sütunundaki Türkçe adlar ve Nakit Akış etiketi), B 221 yetkisi Finans Raporları ile tutarlı, P00'ın yeni testleri eski kodda beklenen nedenle kırmızı. Beş DÜŞÜK bulgu var: ikisi P3a görünümü (saklı 2.5.2 raporunda iç tablo adları; Geri Al penceresinde yedeği alan kişi kayboldu — gerileme), biri önceden var olan Stok iç kimliği, ikisi P00 denetiminin kör noktası (paketlenmemiş arayüz senaryosu, komşu listesinin mutabakat koşucularını elemesi). Hiçbiri para / defter / KDV sayısını değiştirmiyor; para kuralı sorusu yok.

## Bulgular

### DÜŞÜK-1 (P3a) — 2.5.2 ile uygulanmış devrin SAKLI Devir Raporu yeni kodla açılınca 'Hareketler' Kod sütununda iç tablo adları kalıyor (B 211 (2) eski devirlerde düzelmiyor)
- Dosya: server/lib/devir/report.mjs:318 (tableName yalnız rapor ÜRETİLİRKEN), server/routes/devir.mjs:255–273 (/api/admin/devir/rapor, rapor.pdf, rapor.xlsx saklı satırları aynen verir).
- Betik: eski-rapor-tablo-adi.mjs → eski-rapor-tablo-adi.out. Eski kodla (t253-taban) 001'de takaslı devir + yeniden başlatma; aynı veri yeni kodla açıldı:
  YENI /rapor 200, Hareketler Kod'unda iç tablo adı 32 (account_entries, bank_lines, cash_entries …); rapor.pdf 200, PDF'te 'account_entries' VAR.
- Kök neden: Türkçe ad rapor üretiminde yazılıyor; saklı rapor (arsiv/<yıl>/devir-raporu.json) yeniden çevrilmiyor.
- Eski kodda: aynı (önceden var; gerileme değil). Sayı yok, yalnız görünüm.
- En küçük düzeltme: okurken (appliedReportOf ya da devirReportPdf / Xlsx / ekran) 'Hareketler' bölümünün Kod hücresi TABLE_NAMES'te bir iç adsa Türkçe ada çevrilir.

### DÜŞÜK-2 (P3a) — Geri Al penceresinde 'Dönülecek Yedek' artık yedeği ALAN KİŞİYİ göstermiyor
- Dosya: client/assets/hof-devir.js:1650 (yedekAdi tanınan adda sunucunun başlığının — devirBackupTitle: iş, yıl, gün / saat, alan kişi — yerine geçiyor).
- Betik: geri-al-yedek-adi.mjs → geri-al-yedek-adi.out (iki TZ). Sunucu başlığı 'Devir Öncesi Yedek · 2026 · 12.12.2026 08:29 · Ofis yöneticisi' (İstanbul);
  yeni pencerede görünen '12.12.2026 08:29 — Devir Öncesi Yedek (2026)'; alan kişi: başlıkta VAR, pencerede YOK. Saat iki TZ'de tek ve doğru (UTC 05:29, İstanbul 08:29).
- Eski kodda: alan kişi görünüyordu (başlık + ayrıca alındı saati — B 225'in çift saati). GERİLEME (yalnız görünüm, bilgi eksilmesi).
- En küçük düzeltme: yedekAdi'nin sonuna sunucunun verdiği alan kişi eklenir ('· <kişi>').

### DÜŞÜK-3 (P3a komşusu; önceden var) — Devir Raporu 'Modüller' bölümünde Stok Kodu olmayan ürünün Kod hücresi ürünün iç kimliği ('Stok · stock-<uuid>')
- Dosya: server/lib/devir/report.mjs:279 (`Stok · ${item.kod || item.urun}`).
- Betik: sayi-esdeger.mjs → sayi-esdeger.out: ön izleme ve uygulanmış raporun 48. satırı 'Stok · stock-e56d1ebf-…' (eski ve yeni kodda aynı).
- Eski kodda: aynı (gerileme değil).
- En küçük düzeltme: kod yoksa yalnız 'Stok' (ad zaten Ad sütununda).

### DÜŞÜK-4 (P00) — B 182 / B 190 denetimi yalnız package.json'a bakıyor; hiçbir betiğe bağlanmamış arayüz senaryosu (P3a'nın kendi e2e'si dahil) yakalanmıyor
- Dosya: test/ci-kapi-listesi.test.mjs:157–190 (e2e listesi pkg.scripts'ten türetiliyor; test/e2e/ klasöründeki dosyalar taranmıyor).
- Deneme: birleşik ağaçta `node --test test/ci-kapi-listesi.test.mjs` 7/7 GEÇTİ; oysa test/e2e/senaryo-p3a-devir-253.mjs ne package.json'da ne ci.yml'de ne CI_DISI_ARAYUZ'da.
  Aynı durumda 12 senaryo dosyası: 211-yaris-zorla, 222-yaris, 225-yaris (üst senaryolarca çağrılıyor — sorun değil), d5-devir-252 (kta-x / ktaiade çağırıyor),
  d5-devirsiz-dom-252, d5-v251-devir-252, d5t2-devirsiz, d5t2-v251, d5t3-v251 (hiçbir yerden çağrılmıyor; ortam değişkeni isteyen tur karşılaştırma betikleri),
  is-akisi-248, tarih-248 (yalnız README), p3a-devir-253.
- Kök neden: denetim 'package.json'da senaryo var → CI'de ya da CI dışı listede' yönünü bakıyor; 'test/e2e'de senaryo var → bir betikte' yönü yok.
- Eski kodda: denetim hiç yoktu (gerileme değil). Program davranışı etkilenmez; P3a e2e'sinin CI'ye bağlanması ana oturumun birleşim işi (görev metninde 'henüz CI'de değil' yazılı).
- En küçük düzeltme: test/e2e/senaryo-*.mjs dosyalarını tarayıp ya bir package.json betiğinde ya başka senaryonun içe aktarmasında ya da gerekçeli bir 'çağrılmayan' listesinde olmayı isteyen bir `it`. → SONRAKİ SÜRÜME uygun (20.11 kuralı), yalnız P3a e2e'sinin bağlanması bu sürümde.

### DÜŞÜK-5 (P00; tasarım gereği, SONRAKİ SÜRÜME) — komşu listesi aracı mutabakat / güvenilirlik koşucularını ve devir e2e'lerini 'test dosyası değil' diye eliyor
- Dosya: tools/komsu-listesi.mjs:23 (neden metni) ve süzgeç (yalnız test/**/*.test.mjs).
- Deneme: `--desen 'lib/devir/|routes/devir|hof-devir'` → 95 test, 29 elendi; elenenlerde 11 devir e2e senaryosu. test/mutabakat/kos.mjs ve test/guvenilirlik/kos.mjs de aynı nedenle düşer;
  ders 60 bunların para çekirdeği turlarında komşu listesine zorunlu girmesini istiyor.
- Kök neden: B 218'in kararı (node --test'e .mjs betik verilmesin) doğru; ama eleme nedeni 'koşturma' yerine 'listede yok' gibi okunuyor ve e2e / mutabakat ayrı yoldan koşulsun uyarısı yok.
- Eski kodda: araç yoktu. Program davranışı etkilenmez.
- En küçük düzeltme: elenen satırında 'ayrı koşulur: npm run …' bilgisi; para çekirdeği deseninde mutabakat / güvenilirlik betiklerinin adı ayrı çıktı satırında.

## NE ARA (a)–(k)
- (a) DENENDİ: eski-rapor-tablo-adi.mjs (bilinmeyen / eski tablo adı, 2.5.2'de devredilmiş dosya → DÜŞÜK-1); durma ileti dört alanı ve birden çok neden kodda okundu (withStopReasons, reasonLines); ön denetimin UYGULAMA anında durdurma yolu (iletide 'yedek de alınmadı', özet iletinin neden sayısına +1 girmesi) yalnız kod okumayla → DOĞRULANMADI.
- (b) DENENDİ: yetki-b221.mjs → yetki-b221.out (muhasebe varsayılan rapor / pdf / xlsx 200, arşiv ve geri-al 403; Finans Raporları kaldırılınca hepsi 403; personel 403, Finans Raporları verilince rapor 200, arşiv 403; Nakit Akış her durumda raporla aynı yönde). Cari adları Finans Raporları'nın zaten gösterdiğinden fazlası değil.
- (c) DENENDİ: geri-al-yedek-adi.mjs iki TZ (UTC / İstanbul) + yedekAdi UTC / İstanbul / New York gün dönümü (23:30Z → 01.01.2027 02:30 İstanbul) doğru; tek saat. Bekleyen yeniden başlatma bandı: restartPending nedeni üç yolda (devir / devri-geri-al / devri-yenile) okundu; tek arşivli şirkette Geri Al sonrası bant eski metne ('Devri geri alma sürüyor') düşüyor — yeniden üretilmedi, DOĞRULANMADI.
- (d) KISMEN: hof-alerts readOnlyArchive ve yazım düzeni kodda okundu; ekran görüntüsü / hesaplanmış stil (ders 57) DENENMEDİ — ekran yürüyüşü ana oturumda.
- (e) DENENDİ: sayi-esdeger.mjs (TZ İstanbul, eski ↔ yeni): ön izleme ve uygulanmış rapor 83'er satır; fark 32 Kod adı + 1 rastgele stok kimliği; özet eşit; Nakit Akış 2 satır aynı tarih / tutar / yön, etiket 'Tahsil Edilecek Borç' → 'Satış faturası FIS2026000000001'; toplam eşit → SAYI DEĞİŞMEZ.
- (f) DENENDİ: ci.yml paths-ignore python yaml ile ayrıştırıldı = BELGE_YOLLARI birebir; yeni '[0-9]*-IS-LISTESI' deseninin kapsadığı listeleri hiçbir test / araç okumuyor; birleşim commit'i (t253-d3b) → diff-tree boş → BELİRSİZ; zincirde kod commit'i → BELİRSİZ; sınıra varınca BELİRSİZ + neden. Yanlış YEŞİL bulunamadı.
- (g) DENENDİ: Node 22 gerçek TAP ve spec çıktısı (atlanan describe / test / todo / iç içe) → iki biçimde atlanan_grup = 3; depoda platforma / ortama bağlı atlanan describe yok (hepsi etiket / fikstür; CI etiketleri çekiyor) → beklenmedik kırmızı yok. Node 24 spec DOĞRULANMADI.
- (h) DENENDİ (kod okuma + yardımcı taraması): açıkça dataDir veren her yardımcı / araç dokunulmuyor; test/mutabakat/kos.mjs zaten finally'de close() ile siliyordu; guvenilirlik/rastgele.mjs kendi klasörü. Yalnız `destekofis-test-*` izlenen klasörler siliniyor. Windows kilitli dosya yalnız kod okumayla (3 deneme × 100 ms) → DOĞRULANMADI. Ana oturumun betikleri okunamadı (bağımsızlık) → DOĞRULANMADI.
- (i) DENENDİ: komsu-listesi devir deseni → DÜŞÜK-5.
- (j) DENENDİ: ci-kapi-listesi 7/7 birleşik ağaçta; kör nokta → DÜŞÜK-4. GIT_DIR: releaseGate / yapimAsamasiGate / ciState temizlenmiş git ile; release.mjs'te başka git çağrısı yok.
- (k) DENENDİ: eski kodda kanit-araci-253 11 test 1 geçti 10 düştü, komsu-listesi-253 düştü (araç yok), test-gecici-klasor-253 8 test 2 geçti 6 düştü — nedenler beklenen (k-eski-*.out). P3a testleri (devir-p3a-rapor-253, e2e) eski kodda koşulmadı → DENENMEDİ. Ders 59: B 221 testinde yetkiyi rol adıyla veren yanlış kod 'Finans Raporları kaldırılınca 403' satırında ayrışıyor (yetki-b221.out ile aynı ayrım).

## Baş mimar yorumları
- (P3a-a) B 221 Finans Raporları yetkisiyle: UYUYOR (yetki-b221.out; rol adıyla değil yetkiyle — kullanıcı yetki değiştirince tutarlı, arşiv ve geri alma yönetici-yalnız kalıyor).
- (P3a-b) B 231, B 226 kalanı → P3b, B 212(3) '(kalan)' → G1: not edildi; '(kalan)' eksikliği yönetici gözünde görüldü, bulgu yazılmadı.
- (P00-a) ata arama üst sınırı 500, sınırda BELİRSİZ: UYUYOR (yanlış YEŞİL yok; sınır nedeni yazılıyor).
- (P00-b) HOF_TEST_KLASOR_BIRAK (basarisiz / hep): UYUYOR (basarisiz çıkış koduna bakıyor, hep hep bırakıyor).

## DOĞRULANMADI
Node 24 spec çıktısı; ön denetimin uygulama anındaki durma iletisi; tek arşivli şirkette Geri Al sonrası bant; Windows kilitli klasör silme; ana oturum betiklerinin geçici klasörleri.

## DENENMEYEN
P3a e2e senaryosu ve ekran görüntüleri (ders 57; ekran yürüyüşü ana oturumda); 2.5.1 (v251) verisiyle devir raporu; iki kişi aynı anda; tam npm test / e2e yığını (görev gereği).

## SONRAKİ SÜRÜME
DÜŞÜK-4'ün genel denetimi (P3a e2e'sinin bağlanması hariç); DÜŞÜK-5; DÜŞÜK-3 (önceden var). DÜŞÜK-1 ve DÜŞÜK-2 görünüm — baş mimarın takdirine.

## Okunan dosyalar
docs/devir/2.5.3-DEVAM/dk-b-istem.txt, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/DEVIR-PLANI.md (50–62, 435–460), iki diff (P3a, P00) tamamı; tools/kanit.mjs, tools/komsu-listesi.mjs, tools/release.mjs (git çağrıları), .github/workflows/ci.yml, test/helpers.mjs, test/ci-kapi-listesi.test.mjs, test/kanit-araci-253.test.mjs, test/test-gecici-klasor-253.test.mjs, test/komsu-listesi-253.test.mjs (baş), test/devir-p3a-rapor-253.test.mjs (baş + B 207 / B 221), test/mutabakat/kos.mjs, test/guvenilirlik/rastgele.mjs; server/lib/devir/report.mjs, server/routes/devir.mjs, server/routes/overview.mjs, server/lib/devir/plan.mjs, server/lib/devir/devir-backups.mjs, server/lib/permissions.mjs; client/assets/hof-devir.js, hof-devir.css, hof-alerts.js, hof-core.js (formatDateTime).
