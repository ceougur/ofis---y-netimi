ANA YANIT HAZIR: f31b1bd51 (04:44 UTC)

# P3a raporu — devir görünüm paketi (SAYI DEĞİŞMEZ)

SÜREN KOŞU: yok (son koşuların kanıtı docs/kanit/2026-12-12/p3a-*; ayrıntı §Kanıt).

Ortam (başta / sonda): 4 çekirdek; yük 5,14 → ~3; bellek boş 14 GB (kullanılabilir); disk boş 31 GB.

## 1. Davranış önce → sonra (kullanıcının gördüğü)

| Madde | Önce (t253-taban) | Sonra |
|---|---|---|
| B 211 (1) | Denetle / Devri Başlat SON DENETİMDE durunca Ön İzleme'nin Devir Raporu (ekran / PDF / Excel) 'Devri Durduran Neden: Yok' diyordu; neden yalnız sonuç kutusunda | Rapor nedeni taşır: başlık kutusu 'Devri Durduran Neden 1', Özet satırı '1 neden (Devri Durduran Nedenler bölümünde)', 'Devri Durduran Nedenler' bölümünde dört satır (Ne Oldu / Neden Duruyor / Ne Yapmalı / Nereye — iletinin cümleleri AYNEN), alt başlıkta '· Devir Durdu'. Tutar satırları DOKUNULMADAN aynı. Sonraki deneme başarılı olunca neden rapordan kalkar |
| B 211 (2) | Hareketler Kod sütununda `cash_entries`, `account_entries` … | 'Kasa Hareketleri', 'Cari Hareketleri' … (planın B / A / O sınıfındaki her tablo; bilinmeyen tablo 'Diğer Kayıtlar'). Listeler'in bağ satırlarında da |
| B 222 | Yıl Sonu Devri durum kartı (arşivli) 390 px'te 503 px'e yayılıp sayfayı yana kaydırıyordu; Devir Raporu'nda Kod sütunu harf harf bölünüyordu ('Ön İzle / mey / i …') — masaüstünde de | Kart 390 px'e sığar, arşiv tablosu kendi kutusunda kayar; rapor tablosunda sözcük ortadan bölünmez, Kod sütunu okunur genişlikte; dar ekranda tablo en az 600 px (önce 720) |
| B 223 | Devir Tamamlandı ve kalıcı raporda yedek adı ham: `2026-12-11T00-21-27-882Z-devir-oncesi-2026` | '11.12.2026 03:21 — Devir Öncesi Yedek (2026)' (ham ad fare üstü ipucunda) |
| B 224 | 001'de Geri Al hazırlanınca durum bandı ve Devri Yenile düğmesinin cümlesi 'Devir yenilemesi hazırlandı …' / 'Devri Yenile: Program Yeniden Başlatılınca Uygulanacak.' | Bant 'Devri geri alma hazırlandı; program yeniden başlatılmayı bekliyor', düğme cümlesi 'Devri Geri Al: Program Yeniden Başlatılınca Uygulanacak.' (devirden sonra: 'Devir hazırlandı; …' / 'Yıl Sonu Devri: …'). İletinin kendisi (iletiler.mjs) AYNEN |
| B 225 | Geri Al penceresi 'Dönülecek Yedek': 'Devir Öncesi Yedek · 2026 · <sunucu saati> · Yapan' + '<tarayıcı saati> · 1,5 MB' (UTC sunucuda iki ayrı saat) | Tek satır '12.12.2026 06:00 — Devir Öncesi Yedek (2026)' + boyut; saat tarayıcının saat diliminden bir kez |
| B 226 (kısmi) | 'Sadece Bakiyeyi Aktar' açıklaması 'Her cari için tek açılış satırı geçer (kesim gününün bakiyesi); açık kalemlerin ayrıntısı arşivde kalır.' — davranış (S-T5-1 = A) açık kalemleri yeni yıla taşıyor | 'Açık kalemler (fatura, taksit, borç kaydı) yine asıl tarihleri ve vadeleriyle yeni yıla geçer; kalan tutar her cari için tek Devir Bakiyesi satırıyla açılır. Kapanmış hareketlerin ayrıntısı arşivde kalır.' — 'Borç ve Alacakları Aktar': '… yeni yıla geçer; kalan tutar Borç Toplamı ve Alacak Toplamı satırlarıyla açılır. Yaşlandırma ve vade takibi sürer.' (önce: '… yeni yıla geçer; yaşlandırma ve vade takibi sürer.'). Ekstre etiketleri ve 'Devir — Borç / Alacak Toplamı' adı YAPILMADI (§7) |
| B 231 | — | YAPILMADI: metin yasak dosyada (§7) |
| B 233 | Salt okunur arşivde sağ altta 'TAHSİLAT ALINMADI · 355 GÜN GECİKTİ Gama Yapı …' bandı ve zil rozeti 2 | Bant ve zil rozeti yok (yalnız ödeme / tahsilat kalemleri süzülür; görevler, süreli uyarılar, güncelleme, açılış bildirimleri aynen; düzeltme oturumunda — Devri Yenile — aynen) |
| B 207 (1) | Cari görme yetkili kişide (yönetici) Nakit Akış / Vade Takip'te devirli faturanın kalemi 'Devir: FIS2026000000001 (10.12.2026)' | 'Satış faturası FIS2026000000001' / 'Alış faturası TED…' — devirsizdeki ve yetkisiz gözdeki adla aynı; tarih / tutar / yön / kaynak AYNEN; iade kalemi ve tanınmayan açıklama değişmez |
| B 212 (3) | — | YAPILMADI: kalemin asıl fatura tutarı yeni yılda yok (§7) |
| B 220 | (doğrulama) | Kod değişmedi: şirkette 'Bilanço Esası' seçiliyken ön izleme raporu, uygulanan rapor ve 2026 arşivinin ayarı 'Bilanço Esası' / balance — yeni test yeşil. 'Seçilmedi' yalnız şirket hiç seçmemişse. Eski arşivler için §5 KULLANICIYA SORULMALI |
| B 221 | Muhasebe Devir Raporu'nda 403 | Devir Raporu (ekran / PDF / Excel) Finans Raporları yetkisiyle (overview.view; Muhasebe rolünde varsayılan) 200; arşiv şeridinde 'Devir Raporu' bağlantısı (rapor okuyabilen herkese). Devir işlemleri (ön izleme, Denetle, Devri Başlat, Geri Al, Devri Yenile, Arşivi Doğrula, Devir Yedekleri, arşiv listesi, Geri Al ön bilgisi) Muhasebe'de 403 — yönetici yetkisinde kalır |

Ek (ekranda görülen, madde dışı değil): arşiv şeridinde yeni 'Devir Raporu' bağlantısı ('Çalışma Yılına Dön'ün solunda; aynı stil — ders 57 denetimi).

## 2. Değişen dosyalar
- server/lib/devir/report.mjs — `TABLE_NAMES` / `tableName`, `reasonLines` (ön denetimle ortak satır biçimi), `withStopReasons` (yeni nesne döner; tutar satırları aynen).
- server/routes/devir.mjs — ön izlemeye `durma` (uygulama durunca), `durmaRaporu` yanıtta + PDF / Excel aynı veriden; `requireReportReader` (üç rapor ucu); `renewStatusOf` → `bekleyen`; yeni denemede eski neden silinir.
- server/routes/overview.mjs — `dueLabelOf` (yalnız etiket).
- client/assets/hof-devir.js — D5 saf blokta `yedekAdi`, `BEKLEME_BANDI` / `BEKLEYEN_ISLEM`; seçenek metinleri; rapor `durmaRaporu`; ön izleme tazeleme; arşiv şeridi bağlantısı.
- client/assets/hof-devir.css — dar ekran (kart, arşiv tablosu, rapor tablosu), şerit bağlantı yeri.
- client/assets/hof-alerts.js — salt okunur arşivde ödeme / tahsilat kalemleri yok.
- Yeni test: test/devir-p3a-rapor-253.test.mjs; yeni ekran senaryosu: test/e2e/senaryo-p3a-devir-253.mjs.
- Yasak dosyaların HİÇBİRİNE dokunulmadı (accounts.mjs, ledger.mjs, invoices.mjs, app.mjs, report-center.mjs, open-items.mjs, stock-valuation.mjs, apply.mjs, iletiler.mjs, preflight.mjs, tools/**, .github/**, package.json, göçler, kılavuz, ci.yml, test/bagimsiz/**).

## 3. Eski kod kırmızısı (t253-taban, ayrı kopya /root/destek-ortam/p3a/eski-taban; yalnız yeni test dosyaları kopyalandı)
Birim / API testi (UTC): 7/7 KIRMIZI, nedenler beklenen:
- B 211 (2): 'report.tableName yok'
- B 211 (1): 'durmaRaporu yok: id,company,cutoff,option,state,asama,startedAt,finishedAt,stale,result'
- B 221: 'muhasebe /api/admin/devir/rapor — 403 !== 200'
- B 224: bekleyen undefined !== 'devri-geri-al'; saf: 'devir: Devri Yenile: Program Yeniden Başlatılınca Uygulanacak.' (beklenen 'Yıl Sonu Devri: …')
- B 223 / 225: 'D5.yedekAdi yok'
- B 207 (1): devirli etiket 'Devir: FIS2026000000001 (10.12.2026)' ≠ 'Satış faturası FIS2026000000001'
- (B 220 doğrulama testi tabanda da yeşil — kod değişmedi; eklenme amacı gerileme bekçisi.)
Ekran senaryosu tabanda (DEPO=eski kopya, Europe/Istanbul): 11 kırmızı — rapor 'Devir Denetimi Tutmadı' yok, Özet 'Yok', 'Kasa Hareketleri' yok (iç ad), ham yedek adı, arşiv şeridinde bağlantı yok, arşivde bant 'TAHSİLAT ALINMADI · 355 GÜN GECİKTİ Gama Yapı …' + zil 2, Geri Al'da iki saat, Muhasebe rapor 403, Muhasebe şeritte bağlantı yok, 390 px arşivli durum belge 503 px.

Yeni kodda: birim / API testi UTC 8/8 ve Europe/Istanbul 8/8 yeşil (B 220 dahil); ekran senaryosu 25/25 (UTC ve Europe/Istanbul). Tabanda birim / API: 8 testten 7'si kırmızı (B 220 doğrulaması tabanda da yeşil), ekran: 23 denetimden 11'i kırmızı.

## 4. Kabul sayıları
- Eşdeğerlik (B 211 (1)): durma raporunun 'Devri Durduran Nedenler' bölümü ve Özet'in 'Devri Durduran Neden' satırı DIŞINDAKİ bütün satırları, başlıkları ve öbür özet kutuları ön izlemenin raporuyla `deepEqual` (programın kendi verisi; kasa 50 + Ocak gideri 5). Özet kutusu '1' (taban gösterimi 'Yok'). Excel neden satırları ekranla birebir, PDF'te her cümle.
- Etiket (B 207): devirsiz ve devirli yönetici gözü Nakit Akış satırları 'P3a Müşteri|2027-01-20|1200|in|Satış faturası FIS2026000000001' ve 'P3a Tedarikçi|2027-01-25|800|out|Alış faturası TED2026000000077' — iki dosyada AYNI (gün / tutar / yön / etiket).
- Yetki tablosu (B 221; iki rol × uç): admin ve muhasebe GET rapor / rapor.pdf / rapor.xlsx 200; avukat ve personel 403; muhasebe 403: POST preview, uygula-dene, uygula, geri-al, yenile, archives/verify, backups/verify; GET backups, archives, geri-al/on-bilgi. Muhasebe'nin gördüğü rapor yöneticininkiyle `deepEqual`.
- Yedek adı (B 223 / 225): '2026-12-11T00-21-27-882Z-devir-oncesi-2026' → UTC '11.12.2026 00:21 — Devir Öncesi Yedek (2026)', Europe/Istanbul '11.12.2026 03:21 — Devir Öncesi Yedek (2026)'; tek HH:MM.
- 390 px belge genişliği: devirsiz durum 390 / 390; adım 4 390; Devir Tamamlandı 390; arşivli durum 503 → 390.

## 5. KULLANICIYA SORULMALI
S-P3A-1 (B 220, eski arşivler) — Defter türü devir anında şirketin ayarından arşive geçiyor (doğrulandı). Şirket defter türünü devirden SONRA seçerse (ya da 2.5.0 öncesi / seçilmemiş hâlde devredilmiş arşivlerde) arşivin Devir Raporu ve arşivin kendi ayarı 'Seçilmedi' kalır. Sayılar DEĞİŞMEZ; yalnız rapor kutusundaki ad ve arşivi okuyan Bilanço / Gelir Tablosu'nun defter türü.
- A) Arşiv devir anındaki ayarı taşır; 'Seçilmedi' kalan arşiv öyle kalır (geçmiş yıl başka defter türünde tutulmuş olabilir — sessiz çıkarım yapılmaz, 2.5.0 Ç4 kuralı).
- B) Arşivde ayar 'Seçilmedi' ise şirketin bugünkü ayarı gösterilir (raporda '(şirketin bugünkü ayarı)' notuyla).
- C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
- Öneri: A (yaygın programlarda dönem ayarı döneme aittir; Logo / Mikro'da dönem açılışında defter türü dönemle birlikte tutulur — belgesi okunmadı, hafızadan değil diye dayanak YAZILMADI). Kod değişikliği gerekmez.

## 6. BAŞ MİMAR KARARI GEREKİYOR
- BM-P3A-1 (B 221 yorumu): 'Muhasebe rolü Devir Raporu'nu okur' rol adıyla değil Finans Raporları yetkisiyle (overview.view) uygulandı: Muhasebe'de varsayılan açık; yönetici kişiden yetkiyi kaldırırsa rapor da kapanır; Finans Raporları verilmiş başka rolde de açılır. Gerekçe: programın yetki düzeni rol adına değil yetkiye bakar (Anlık Durum / Finans Raporları kararı 2.4.3). Kabul edilmezse değişiklik tek satır (`requireReportReader`).
- BM-P3A-2 (B 231 'Devir · evrak No' → 'Evrak No'): metin server/routes/ledger.mjs:347 (ayrıca 'Devir · KDV açılışı' :432) — P3a'ya YASAK dosya. Ya P0 / P4b'nin turuna eklenir ya da sonraki temiz ajana tek satırlık iş.
- BM-P3A-3 (B 226 kalan): 'Devir — Borç Toplamı / Alacak Toplamı / Devir Bakiyesi' yeni yıl verisine YAZILAN açıklamadır (server/lib/devir/plan.mjs; kâhin test/bagimsiz/muhasebe dosyaları bu metni bekliyor) ve ekstre görünümü accounts.mjs / ledger.mjs'te (yasak). Ad değişikliği ya veri metnini (kâhin bakımı + yenile / eski arşiv uyumu) ya da yasak dosyadaki görünümü değiştirir; görünüm paketinin sınırını aşar. Öneri: ekstre görünümünde ad eşlemesi (veri aynen) — accounts / ledger sahibi pakette.
- BM-P3A-4 (B 212 (3) '(kalan)' eki, yetkisiz göz): devirli kalemde '(kalan)' asıl faturanın tutarına göre verilmeli; yeni yıl dosyasında asıl fatura budanmış (B sınıfı), kalem yalnız kalan tutarı taşıyor; asıl tutar ancak open-items.mjs (yasak) ya da apply.mjs'in kalem sütunları (yalnız arşiv ayarı satırları izinli) değişirse bilinir. Aynı neden yönetici gözündeki '(kalan)' için de geçerli: K'den önce kısmen ödenmiş faturanın devir kalemi bugün '(kalan)' EKİ OLMADAN 'Satış faturası <no>' yazar (devirsiz dosyada '(kalan)' var). Öneri: kalem açılırken asıl tutar alanı (veri değişikliği → P2 / P4a turu ya da sonraki sürüm).

## 7. SONRAKİ SÜRÜME
- Arşiv ana sayfasında 'Tahsilat Takvimi' şeridi ('2 gecikmiş', '355 gün gecikti') ve Anlık Durum'daki '₺1.250 gecikmiş taksit' yazısı arşivde de çıkıyor (ekran görüntüsü 06-masaustu-arsiv). B 233 yalnız hatırlatma bandını istedi; şerit takvim görünümüdür — arşivde gizlemek / 'devredildi' demek ayrı karar.
- Devir Yedekleri listesinde (Yedekler sekmesi) başlıkta sunucu saatiyle yazılmış zaman + ayrı 'Alındı' sütunu: UTC sunucuda aynı yedek iki saatle görünebilir (B 225'in komşusu; devir-backups.mjs'in başlığı). Bu turda yalnız Geri Al penceresi ve sihirbaz düzeltildi.
- Yedek adının saati yedek dosyasının adındaki zamandır; sahte saatli testte gerçek saat görünür (ör. Devir Anı 05.01.2027 10:00, yedek 12.12.2026 06:00) — gerçek kurulumda ikisi aynı gün.
- Devir Raporu tablosu dar ekranda yine yana kayar (600 px); kart düzenine (satır başına kart) geçmek ayrı tasarım.

## 8. DOĞRULANMADI / DENENMEYEN
- B 224'ün bandı EKRANDA görülmedi: ekran senaryosunda 001'in yeniden başlatması hemen yapılıyor (bekleme anı yok); API (bekleyen = devri-geri-al) ve saf (cümle) testleriyle doğrulandı.
- B 225 gerçek Windows kurulumunda (yerel saat dilimi Türkiye) DOĞRULANMADI (ders 14); UTC ve Europe/Istanbul süreç saatiyle birim ve ekran testleri yeşil.
- Tam npm test, e2e yığını, komşu taraması, mutabakat / güvenilirlik, kâhin, hız ölçümü KOŞULMADI (görev metni: ana oturumda).
- Mutasyon: para çekirdeğine dokunulmadı; aşağıdaki mutant tablosu elle (kod geri alınarak) değil, taban kopyası kırmızısıyla karşılanıyor — ayrı mutant koşusu YAPILMADI.

## 9. Mutant tablosu (taban kopyası = tek tek her maddenin 'düzeltmesiz' hâli)
| Mutant (düzeltme yok) | Yakalayan |
|---|---|
| withStopReasons yok / durma kaydı yok | B 211 (1) testi + e2e 'rapor kutusunda Devir Denetimi Tutmadı' |
| tableName yok | B 211 (2) saf + e2e 'Kasa Hareketleri' |
| requireReportReader yok | B 221 testi + e2e Muhasebe 200 |
| bekleyen alanı yok | B 224 API + saf |
| yedekAdi yok / iki saat | B 223 / 225 saf (iki TZ) + e2e Geri Al tek saat |
| dueLabelOf yok | B 207 testi |
| arşivde süzgeç yok | e2e bant / zil |
| CSS yok | e2e 390 px arşivli durum |

## 10. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)
| Test | Yanlış kod | Neden yakalanır |
|---|---|---|
| B 211 (1) | Nedeni yalnız sonuç kutusuna yazan | durmaRaporu + Özet '1 neden …' aranır |
| B 211 (1) | Tutarları yeniden hesaplayan | neden dışı satırlar deepEqual |
| B 211 (1) | Sayacı ön denetim + son denetim yanlış toplayan | özet kutusu tam '1' |
| B 211 (1) | Eski nedeni bırakan | ikinci başarılı Denetle'den sonra durmaRaporu YOK |
| B 211 (1) | PDF / Excel'i ön denetimle bırakan | PDF cümleleri + Excel satırları |
| B 211 (2) | Yalnız birkaç tabloyu çeviren | B / A / O'daki her tablo zorunlu |
| B 221 | Bütün devir uçlarını Muhasebe'ye açan | 10 yazma / yönetim ucu 403 |
| B 221 | Raporu Avukat / Personel'e açan | 403 |
| B 223 / 225 | Saati sunucu + tarayıcı diye iki kez yazan | tek HH:MM, iki TZ'de farklı beklenen |
| B 224 | Her bekleyişte 'Devri Yenile' yazan | 'devri-geri-al' ve 'Devri Geri Al:' |
| B 207 | 'Devir: <no> (<gün>)' bırakan | devirsiz etiketle deepEqual |
| B 220 | Defter türünü sabit 'Seçilmedi' yazan | 'Bilanço Esası' / balance (ön izleme, uygulanan rapor, arşiv, yeni yıl) |
| e2e 390 | Kartı sabit genişlikte bırakan | belge genişliği ≤ 390 (taban 503) |
| e2e B 233 | Süzmeyen | bant ve zil rozeti yok (veride vadesi geçmiş açık borç VAR) |

## 11. KOMŞU LİSTESİ (ana oturum koşar; komut)
`git grep -l "devirReport\|withStopReasons\|devir/report.mjs\|hof-devir.js\|hof-alerts\|nakit-akisi\|vade-takip\|/api/admin/devir/rapor\|yenileDugmesi\|restartPending\|archives\b" -- 'test/*.test.mjs' 'test/e2e/*.mjs'`
(76 birim / API dosyası + 21 e2e; listeden yalnız devir ve etiket ağırlıklı 18 dosya + 5 kaynak tarayıcı ajanda koşuldu — §Kanıt.) Ekran komşuları: senaryo-d5-devir-252, senaryo-d5t3-001, senaryo-kta2-ileti-252, senaryo-225-uyari (zil / bant), senaryo-raporlar (Nakit Akış).

## 12. Ekran görüntüleri
ÖNCE (taban): docs/kanit/2026-12-12/p3a-ekran/once/ — SONRA: docs/kanit/2026-12-12/p3a-ekran/sonra/ (00-390-durum, 01-masaustu-rapor-durma, 02-390-adim4, 03-390-rapor, 04-masaustu-sonuc, 05-390-sonuc, 06-masaustu-arsiv, 06b-390-durum-arsivli, 07-masaustu-geri-al, 08-390-geri-al, 09-muhasebe-arsiv). Bakıldı: 06b (önce 503 px, İşlemler sütunu taşıyor → sonra kart içinde kayıyor), 01 (Kod sütunu harf harf bölünmüyor; nedenin dört satırı), 03 (390 px rapor), 06 (şeritte iki düğme yan yana, bant yok), 07 (tek saat).

## 13. CI LİSTESİNE EKLENECEK
- test/e2e/senaryo-p3a-devir-253.mjs (ci.yml'e EKLENMEDİ — görev metni). Not: test/ci-kapi-listesi.test.mjs bu dosya ci.yml'de olmadan da yeşil geçti (dar test 368/368) — ana oturum listeyi eklerken o testi yeniden koşar.

## 14. Kılavuz metni önerisi (yalnız öneri; kılavuza dokunulmadı)
- Yıl Sonu Devri › Denetle: "Denetle devri durdurursa nedeni Devir Raporu'nun 'Devri Durduran Nedenler' bölümünde de yazar; PDF / Excel'i destek ekibine gönderebilirsiniz."
- Arşiv: "Arşivi açınca üstteki şeritte Devir Raporu düğmesi o yılın devrinin raporunu açar. Muhasebe kullanıcıları da raporu görür; devir işlemlerini yalnız yönetici yapar."

## 15. Commit listesi ve yedek dalı
- f31b1bd51 kod + çekirdek test (ANA YANIT)
- e49a9fbc7 rapor taslağı (ANA YANIT HAZIR)
- 696c1c623 dar ekran (B 222) + ekran senaryosu + ikinci Denetle'de rapor tazeleme
- a6f2aad22 rapor taslağı (bütün bölümler)
- fb25d820e B 220 doğrulama testi
- 31303c9ae Kanıt
- (bu commit) rapor son hâli
Yedek dalı: claude/ajan-253-p3a (ucu bu raporun commit'i; `git ls-remote origin claude/ajan-253-p3a`).

## Kanıt (docs/kanit/2026-12-12/)
- p3a-dar-UTC / p3a-dar-Europe-Istanbul: 23 dosya (devir-p3a-rapor-253, devir-d5-saf, devir-d5t2-saf, devir-d5t3-saf, devir-d3-ileti, devir-d4a6-iletiler, devir-d4c1-ileti, devir-d4c2-d5-girdileri, devir-d4c2-yenile, devir-d4c3-001-yenile, son-mm1-ileti, son-mm1-yenile-durma, devir-ktb-tur11-kabul, devir-d4a14-is-s, yetki-243-muhasebe-finans, nakit-akis-ileri-tarihli-yol, vade-takip-kaynak-yetki-210, uyari-ufku-225 + kaynak tarayıcılar lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) — UTC 368/368, Istanbul 369/369 (Istanbul koşusu B 220 testi eklenirken başladı: 'kirli 1' yalnız o test dosyası; commit 696c1c623'teki kod), çıkış 0, iptal / atlanan 0.
- p3a-rapor-UTC / -Europe-Istanbul: fb25d820e, 8/8, kirli 0. p3a-rapor-eski-taban-UTC: 2b3282a3a (t253-taban), 1 geçti (B 220) / 7 başarısız, çıkış 1.
- p3a-e2e-UTC / -Europe-Istanbul: 696c1c623 kodu, 25/25 (kirli 1 = yalnız B 220 test dosyası). p3a-e2e-eski-taban: DEPO = t253-taban kopyası, 12 geçti / 11 başarısız (§3).
- Ekran görüntüleri: p3a-ekran/once, p3a-ekran/sonra (Europe/Istanbul koşusu).

## 16. Ana oturumun yeniden koşacağı komutlar
- `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/devir-p3a-rapor-253.test.mjs` ve `TZ=Europe/Istanbul …` (8/8)
- `LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node test/e2e/senaryo-p3a-devir-253.mjs` (25/25; `DEPO=<taban kopyası> EKRAN_DIR=<klasör>` ile ÖNCE)
- Dar test: docs/kanit/2026-12-12/p3a-dar-UTC.json içindeki komut (23 dosya).
