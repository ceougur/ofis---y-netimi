# 2.5.5 `tablo-2` — rapor

ANA YANIT HAZIR: 2a6fe76fe (24.12.2026 08:34 UTC) — H1, H2, H3. Son kod: 50c21c86e. Taban 1a52d95f9. SÜREN KOŞU: yok.

## 1 SONUÇ
On bir maddenin hepsi yapıldı; H3'ün 'Yevmiye'nin hesap hücresi' parçası yapılmadı (İŞ EMRİ EKSİK, §4). Hiçbir genel toplam değişmedi; değişen, tutarların hangi kalemde durduğudur.

| Madde | Commit | Ne oldu |
|---|---|---|
| H3 | b9f4e6728 | 570.<yıl> / 580.<yıl> alt hesaplarının adı: '2025 Yılı Kârı' / '2025 Yılı Zararı' (iki seçici, Büyük Defter başlığı, Bilanço) |
| H1 | 814cbb0ee | Devrin Açılış Fişi'yle gelen geçen yılın sonucu Geçmiş Yıllar Kârları / Zararları'nda, yılı yazılı; Dönem Net Kârı yalnız içinde bulunulan yıl |
| H2 | 2a6fe76fe | Kilitsiz dosyada düzeltme fişinin ayrıntısı fişin KENDİ satırlarının tersi; tablonun yılına göre yeniden eşlenmez |
| P1 | 116402a52 | PDF'te TOPLAM etiketi tam yazılır |
| N1 N2 T1 D1 D2 K1 K2 | 100486128 | Tek commit: parçalar aynı dosyalarda iç içeydi, madde madde ayrılmadı |
| beklentisi kararla değişen testler | 57c633ae4 | c6h-bilanco-uc (1), c6h-esdegerlik (2) |
| ekran senaryosu + iki yıllı pay hücresi | 4d6f6e91b, cad38f06c, 50c21c86e | |

## 2 KANIT (ham çıktılar docs/kanit/2026-12-24/tablo-2-*)
| Koşu | Saat dilimi | Sonuç |
|---|---|---|
| son-utc: mali-tablo-*-255, buyuk-defter-255, gl-adlari-255, yevmiye-hesap-suzgeci-255, c6h-*, c6on-* | UTC | 203/203, çıkış 0 |
| yeni-h1-ist, degisen-ist (devir; çıktı, buyuk-defter, iki c6h, kural-farki) | İstanbul | 13/13, 44/44 |
| komsu2: 12 dosya (defter-243-raporlar, -ux24-toplam, banka-210-raporlar, devir-p3a, p4b, raporlar-224, rapor-cikti-esdegerlik-255, yazim-duzeni, lisans-servisi, platform, ci-kapi-listesi, kanit-araci) | UTC | 169/169, çıkış 0 |
| ekran: senaryo-mali-tablo-255 | UTC ve İstanbul | 77/77 (İstanbul koşusu T1'in kaydırılmamış hâli eklenmeden önceydi) |
| senaryo-bkt2-rapor-merkezi-252 · senaryo-iz1-kasa-acilis · senaryo-defter-243 | İstanbul | 50/50 · 21/21 · 33/33 |
| komsu1-ist: ilk koşu, 21 dosya | İstanbul | 171/174; 3 kırmızı yukarıdaki iki c6h dosyasının eski beklentisiydi, düzeltildikten sonra yeşil |

ESKİ KOD KIRMIZISI (1a52d95f9'un ayrı kopyası, yalnız testler kopyalandı):
- H1 / H3: 13'te 12 kırmızı (Geçmiş Yıllar satırı yok, Dönem Net Kârı 6.000). Yeşil kalan H1-4. H1-9'a sonradan eklenen '2027 payı 400' hücresi eski kodda ayrıca koşulmadı (dişi M5 / M6 mutantlarında görüldü).
- H2: 2'de 2 kırmızı (stok: 671 −500 / 681 +500; kasa: 671 700 / 681 −700, 770 satırları düşmüş).
- P1: 2 kırmızı ('TOPLAM Açılış Stoku' PDF'te tam değil).
- Büyük Defter testleri (K2 cari hesapları listesi, kasa satırının günü): kırmızı; koşunun çıktısı ayrıca saklanmadı.
- Ekran: 51 geçti, 26 kaldı; kırmızılar N1-1, N1-2, N1-3, N2-1, N2-2, T1 (5), D1 (3), D2 (3), K1-1, K1-2, K2-1, K2-2 — hepsi beklenen nedenle.
- T1 ilk hâliyle eski kodda YEŞİLDİ (yalnız tablo sonuna kaydırılmış hâl ölçülüyordu); kaydırılmamış hâl eklendi, eski kod 5 yerde üst üste binme verdi.

MUTANT: 13 / 13 yakalandı, değişiklik yokken 13/13 yeşil.
| Mutant | Kırılan test sayısı |
|---|---|
| M1 devrin fişi kendi yılına (−1 yok) | 9 |
| M2 ters kayıt kendi yılına | 1 (H1-7) |
| M3 yıl içi fiş de geçmiş yıl | 13 |
| M4 pay iki kez sayılır | 10 |
| M5 / M6 iki yıl tek satırda (kalem / rapor anahtarı) | 1 / 1 (H1-9) |
| M7 kısmi satırda düğme çizilir | 9 |
| M8 'Gelir Tablosu Sonucu' yazılmaz | 12 |
| M9 591 kâr kaleminde | 2 |
| M10 fişin tersi değil kendisi | 5 |
| M11 dönem dışındaki fiş de | 2 |
| M12 hesap süzgeci yok | 4 |
| M13 580 da 'Kârı' | 1 |
M5 ve M6 ilk testlerde ayırt edilemiyordu; bu yüzden H1-9'a iki ayrı yılın payı eklendi (5.000 (2026) + 400 (2027)).

DERS 59 — hangi yanlış kod bu sayılarla geçerdi? 2025 kârı 700, 2026 kârı 5.000, Ocak 2027 kârı 1.000, 2027 payı 400: her toplama ayrı (5.700 · 6.000 · 6.700 · 1.400 · 5.400), yanlış yıl / çift sayma / birleştirme ayrı sayı verir.

EKRAN (görüntüye bakıldı: 1440, 1366, 390): devredilmiş dosyanın 31.01.2027 Bilanço'su — Geçmiş Yıllar Kârları 700 | 5.700 (570.2025 2025 Yılı Kârı 700; 590 Önceki Yıl Kârı — Dağıtılmamış (2026) 5.000), Dönem Net Kârı 5.000 | 1.000, toplam 55.700 | 56.700. Büyük Defter 1366'da Kayda Git sütunuyla sığıyor, TOPLAM satırları ayrı, telefonda seçici bölmenin içinde, Kasa raporun üstünde kaydın gününde.

HIZ (100 binlik veri, 3 × 3 ölçüm, sıcak kopya, yük 1,4–2,4): Bilanço ortanca eski 4.975 ms, yeni 4.983 ms. Ölçüm kilidi alınamadı (380 sn beklendi), YÜK koşusu olarak ölçüldü; kabul ölçümü ana oturumda. Bu veri devredilmiş dosya DEĞİLDİR: H1'in sorgusu çalışır ama devir fişi bulmaz.

## 3 ALAN DIŞI
- `server/routes/report-center.mjs`: katalogda `cariHesaplari` alanı (K2'nin istemci süzgeci listeyi sunucudan okur).
- `test/c6h-bilanco-uc.test.mjs`, `test/c6h-esdegerlik.test.mjs`, `test/fixtures/mali-tablo-255.mjs`: H1 ile değişen beklenti.
- `LEDGER_PATHS`: iş emri yalnız KDV mahsubunu sayıyor; aynı bulgunun Yönetim yolları (fiş ters kaydı, kural farkı düzeltmesi, açılış eşleştirme) da eklendi.

## 4 KARAR / BİLGİ
- İŞ EMRİ EKSİK (H3): 'Yevmiye'nin hesap hücresi' adla isteniyor; hücre bütün hesaplarda yalnız kod yazar (`hesapHucresi`). Yalnız 570 / 580'e ad yazmak o düzeni bozardı → dokunulmadı.
- P1: iş emri 'veri satırı iki satır' diyor; koddaki sınır 4. Veri satırına dokunulmadı.
- K1-2: 'aynı pencere o güne geçer' yerine Kasa kapatılıp o günle en üstte yeniden açılır (pencere yardımcısında öne alma yok, o dosya alan dışı). Tek pencere kalır; Kasa'da elle seçilmiş dönem / süzgeç sıfırlanır.
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok.
- KAPSAM DIŞI GÖZLEM (nedeni ARAŞTIRILMADI): 2.5.4'te devredilen ana şirket, 2.5.4 bir kez yeniden açılmadan DOĞRUDAN güncel kodla açılınca devir devreye girmedi; dosya devredilmemiş hâliyle, verisi sağlam açıldı. 2.5.4 bir kez yeniden açılınca sorun yok (test böyle). Ocak 2027'deki ilk gerçek devirde 'devret, program kapanırken güncelleme kurulsun' sırası buna denk gelebilir → ana oturumun bakması önerilir.

## 5 SONRAKİ SÜRÜME
- Aynı kullanıcının ikinci sekmesi defter değişikliği olayını almaz (olay o kullanıcıya gönderilmiyor).
- Hafif raporun ilk yüklenişi sürerken gelen değişiklik raporu kendiliğinden yenilemez.
- Büyük Defter'in altında iki toplam satırı yapışıkken 1366 px'te az veri satırı görünür (kaydırılır).

## 6 DENENMEYEN
Tam `npm test`, e2e yığını, komşu taramasının kalanı, Windows, tohum, kâhin karşılaştırması, gerçek veri; devredilmiş büyük dosyada hız; Gelir Tablosu'nda çok yıllı devir ekrandan (test düzeyinde denendi).

## 7 CI LİSTESİNE EKLENECEK
`test/e2e/senaryo-mali-tablo-255.mjs` (ci.yml'de YOK; ölçülen süre 3 dakikanın altında).

## 8 KOMŞU LİSTESİ (`git grep`; koşulanlar §2'de, kalanı ana oturum)
test/banka-210-altin.test.mjs test/banka-210-kabul-mizan.test.mjs test/bulgu-223.test.mjs test/c6h-ba.test.mjs test/c6h-bilanco.test.mjs test/c6h-esdegerlik.test.mjs test/c6h-gelir-tablosu.test.mjs test/c6h-kural-farki-fis.test.mjs test/c6h-s209.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-uc.test.mjs test/c6on-bulgu1.test.mjs test/c6on-surum-sinif.test.mjs test/cari-vade-245.test.mjs test/cheques-overview.test.mjs test/defter-243-vergi.test.mjs test/devir-d3-hacim-tyk.mjs test/devir-d3-hacim.mjs test/devir-d4a1-modul.test.mjs test/devir-d4a13-o2.test.mjs test/devir-d4a6-kayit-tahsilati.test.mjs test/devir-d4a6-stok-degeri.test.mjs test/devir-d4a9-kg17.test.mjs test/devir-kta-x-pos.test.mjs test/devir-p345e-matris-253.test.mjs test/donmus-defter-esdegerlik-250.mjs test/donmus-defter-eski-sifirla-250.mjs test/donmus-defter-kilit-ucu-250.test.mjs test/donmus-defter-olcum-250.mjs test/donmus-defter-tur1-250.test.mjs test/e2e/senaryo-mali-tablo-255.mjs test/fis-defteri-koruma-250.test.mjs test/fis-defteri-olcum-250.mjs test/fixtures/hiz-210-eski/report-center.mjs test/gl-adlari-255.test.mjs test/guvenilirlik/m30-olgular.mjs test/guvenilirlik/s127-v249-veri.mjs test/is-akisi.test.mjs test/kapali-kart-ekstre-tarihi-250.test.mjs test/kta2-g1-252.test.mjs test/mali-tablo-arsiv-255.test.mjs test/mali-tablo-cikti-255.test.mjs test/mali-tablo-devir-255.test.mjs test/mali-tablo-rapor-255.test.mjs test/rapor-220.test.mjs test/tablo-raporlari-u3-244.test.mjs test/ux18-cek-fatura-244.test.mjs test/yevmiye-sira-244.test.mjs 

Rapor Merkezi / Kasa penceresine dokunan ekran senaryoları: run.mjs senaryo-211.mjs senaryo-213.mjs senaryo-214.mjs senaryo-216.mjs senaryo-220.mjs senaryo-223.mjs senaryo-224.mjs senaryo-banka-210-temel.mjs senaryo-banka-210.mjs senaryo-banka-rapor-243.mjs senaryo-bkt1-bildirim-252.mjs senaryo-bkt2-canli-252.mjs senaryo-bkt2-rapor-merkezi-252.mjs senaryo-bkt3-canli-yukleme-252.mjs senaryo-c7b-kabul-250.mjs senaryo-d4a11-rapor-merkezi-252.mjs senaryo-d5-devir-252.mjs senaryo-d5-devirsiz-dom-252.mjs senaryo-d5t2-devirsiz.mjs senaryo-d5t2-v251.mjs senaryo-d5t2-yenile.mjs senaryo-d5t3-b5.mjs senaryo-defter-243.mjs senaryo-duzeltme-kilidi-250.mjs senaryo-duzeltme-kilidi-tur3-250.mjs senaryo-ekstre-ayrinti-245.mjs senaryo-ekstre-ayrinti-247.mjs senaryo-form-izolasyon-243.mjs senaryo-grup-raporu-252.mjs senaryo-iz1-kasa-acilis.mjs senaryo-kasa-acilis-uyari-250.mjs senaryo-kdv-devreden-251.mjs senaryo-kdv-donemi-250.mjs senaryo-kdv-kayitsiz-atlama-252.mjs senaryo-kdv-mahsup-sonrasi-251.mjs senaryo-kdv-zincir-251.mjs senaryo-ktapos-devir-252.mjs senaryo-mali-tablo-255.mjs senaryo-raporlar.mjs senaryo-ui251-gorunum.mjs suzgec-cubugu-yaris.mjs tarih-elle-tarama-252.mjs tarih-form-tarama-252.mjs ui-ux-217.mjs uiux-a-243.mjs uiux-ui11-244.mjs yuruyus-s229-250.mjs 
