# P345d — rapor (2.5.3; ajan p345d; dk-p345c'nin dört bulgusu tek turda)

ANA YANIT HAZIR: 2e27791ff (03:51 UTC) — kod 27936d8bb + kalıcı test (P345d bölümü) + ilk kanıt. Son kanıt: 6be4dd5bb (değişen alan iki TZ, mutantlar, dk senaryoları, ekran görüntüleri).

SÜREN KOŞU: yok (bütün arka plan koşuları bitti, sonuçları aşağıda).

## 1. Gözlenebilir davranış (önce → sonra; devirli dosya, K = 31.12.2026, rapor günü 05.01.2027)

1. R9 tipi cari (kartın 1. taksiti K'de bağsız parayla kapanmış, şüpheli pay FATURADA, yeni yılda karta 400 tahsilat):
   - Alacak Yaşlandırma: VG 1.000 · 31–60 600 → VG 600 · 31–60 1.000.
   - Cari kartı Gecikmiş Borç: 0 → 400.
   - Taksit Kartı Ödenen / Kalan: 1.000 / 1.000 → 1.400 / 600.
   - Nakit Akış: fatura kalanı 400 + "2. taksit (kalan)" 600.
   - Sonuç devirsizle aynı (madde 1).
2. R6 (bağlı 1.200, taksitten artan var): Gecikmiş 200 → 0; Yaşlandırma VG 1.000 · 90+ 800; Nakit Akış'taki 200 "Tahsil Edilecek Borç" satırı kalkar; kart 2.000 / 1.000 → 1.200 / 1.800.
   X2 (2. taksite bağlı 500): 61–90 1.000 · 90+ 500 → 61–90 500 · 90+ 1.000 (madde 2).
3. R7: Nakit Akış ve takvimde "Tahsil Edilecek Borç 300" → "R7 kart · 2. taksit (kalan) 300" (kaynak: kart; takvimde "2. taksit"). X1'de de "1. taksit (kalan)" (madde 3).
4. Taksit Kartları (Ödenen / Kalan, taksit satırları, durum) devirsizle aynı (madde 4):
   - R8: 1.000 / 1.000 → 800 / 1.200.
   - R9: 1.400 / 600.
   - R6: 1.200 / 1.800.
   - C: 400 / 1.600.
   - K'den sonra hiç işlem yokken de: devrin şüpheliye aldığı taksit artık "Ödendi" değil, devirsizdeki gibi açık ve "Gecikti" görünür. Örnek: R8 1.000 / 1.000 → 0 / 2.000.
   - Geciken Taksitler raporu öncekiyle aynı ve devirsizle aynı.
5. Devir parça kimliği (yalnız yeni devirlerde):
   - Kart taksitinin payı `devir-<yıl>-supheli-<kayıt>:<n>t.<taksit kimliği>` olarak yazılır; taksitlere bölünmemiş kalanda kalem kartın kendi kimliğidir. Önceden `:<n>k` yazılıyordu.
   - Fatura payı `:<n>k`, faturasız pay `:<n>f` olarak aynen kalır.
   - 2.5.2 ile devredilmiş dosyalarda eksiz satır aynen kalır; göç yok.
   - Tutar, vade ve parça sayısı değişmedi (senaryo-4: W1 500 / 1.000 / 500, W2 1.000, W3 1.000 eski = yeni).
6. İkinci devir ön izlemesi (senaryo-4, sahte saat 05.01.2028, K2 = 31.12.2027):
   - W1 / W2 kart taksit kalanları artık devirsiz tek devirle aynı. Önceden devirli taksitler 0 görünüyordu: W1 "0 / 0 / 500" → "200 / 1.000 / 1.000", W2 "0 / 1.000" → "600 / 1.000".
   - W3 (R9 benzeri): kart 2. taksit 1.000 → 600, fatura parçasının şüphesiz kalanı 400 ayrı Açık Kalem olur ("Devir: Borç Yaz (10.12.2026)", vade 20.11.2026, Borç Toplamı 1.000 → 600).
   - Devirsiz dosyanın tek devri (K2) bunu "2. taksit 1.000, açık kalem yok" diye taşıyor. Ayrıntı ve soru: §9.
7. Değişmeyenler:
   - Bakiye, Mizan (120 / 128 / 129 / 100), Mutabakat Testi (devirli 69 / devirsiz 68 denetim, hepsi yeşil; eski = yeni) aynı.
   - Devirsiz dosyanın bütün görünümleri eski = yeni (senaryo-1…5, iki TZ).
   - Kilit davranışı aynı (senaryo-2: 6 RED aynı ileti).
   - 2.5.2 ile devredilmiş dosya aynı (senaryo-3: eski = yeni).
   - Muhasebe fişi aynı (§4).

## 2. Değişen dosyalar (t253-p345c → HEAD)

- `server/lib/devir/plan.mjs`:
  - Parça kimliğinde kart kalemi eki `t.<kalem>` (`DOUBTFUL_PIECE_LINE`, `cardRefOf`, `doubtfulShares`, `doubtfulPieces`).
  - Aynı vadeli kalemler yalnız aynı kalemse birleşir.
- `server/lib/obligation-queue.mjs`:
  - withDevir (2b): parça karta vadeyle değil kalem kimliğiyle eşlenir.
  - 1c: bağlı tahsilat, devir açılışının kapattığı payı almaz (`openingShare`); parçaya giden bütçe, açılış dışındaki tahsilat havuzunun iade düşülmüş netidir.
  - assemble: parça kartın taksit satırına katlanır ve görünüm kalemine `devirCard` yazılır.
- `server/lib/receivable-aging.mjs`:
  - `KALEM_PIECE` artık `t.` ekini de tanır.
  - Parça, veri tabanı tutarıyla değil borç sırasındaki kalanıyla girer; karta katlanmış (`devirCard`) ya da kalanı 0 olan parça atlanır.
- `server/lib/general-ledger.mjs` (ALAN LİSTESİ DIŞI, zorunlu): yalnız kimlik ayrıştırma düzenli ifadesi `t.` ekini tanır. Bu olmadan devir "Devir Denetimi Tutmadı" (120 / 519) ile durur. Defter kuralı değişmedi.
- `server/routes/accounts.mjs` (ALAN LİSTESİ DIŞI, rota): `dueItemOf` `devirCard` kalemini atlar. Bu, madde 3'ün "Tahsil Edilecek Borç olarak ikinci kez çıkmaz" kısmıdır.
- `test/devir-p4a-yaslandirma-253.test.mjs`:
  - P345d bölümü eklendi (7 test, R1 / R2 / R6 / R7 / R8 / R9 / X1 / X2 / C, devirli ve devirsiz yan yana) ve DERS 59 yorumu yazıldı.
  - P345c'nin yanlış "program bu veriyi reddeder" yorumu düzeltildi.
  - P345b'nin parça biçimi beklentisi `t` olarak güncellendi.
- YASAK listedeki dosyalara, kılavuza, package.json'a ve göçlere dokunulmadı.

## 3. Madde tablosu

| B satırı | Yapılan | Test | Durum |
|---|---|---|---|
| Madde 1 YÜKSEK-1 (gerileme) | Parça kalem kimliği (`t.`), fatura payı karta eşlenmez | P345d "madde 1" (R9) | yeşil (iki TZ) |
| Madde 2 YÜKSEK-2 | Açılış payı sınırı + net havuz + yaşlandırmada kuyruk kalanı | P345d "madde 2" (R6, X2) + R1 / R2 | yeşil (iki TZ) |
| Madde 3 ORTA-1 | Parça kartın taksitinde, `devirCard` → vade kalemi değil | P345d "madde 3" (R7, X1) | yeşil (iki TZ) |
| Madde 4 ORTA-2 (S-DKP345C-1 = A) | assemble katlama (Ödenen / Kalan / satır / durum) | P345d "madde 4" (R8 önce, R9, R6, C) + "bütün cariler" | yeşil (iki TZ) |

## 4. Kabul koşulları — sayılar

- Yeni kod, P345d bölümü: UTC 7/7, Europe/Istanbul 7/7 (`docs/kanit/2026-12-17/p345d-yeni-*`).
- Eski kod (t253-p345c, ayrı worktree; yeni test dosyası kopyalandı): iki TZ'de 6 kırmızı, 1 yeşil (`p345d-eski-*`). Kırmızıların nedeni okundu:
  - R9 cari `[160000, 0]` (Gecikmiş 0; beklenen 400);
  - R6 `[180000, 20000]` (Gecikmiş 200);
  - R7 'account · Tahsil Edilecek Borç' (beklenen kart '2. taksit (kalan)');
  - R8 kart 100000 / 100000 (beklenen 80000 / 120000);
  - R6 yaşlandırma dilimleri;
  - parça kimliği `k` (beklenen `t`).
  - Yeşil kalan, devirsiz kâhin testidir.
- Değişen alan: 223 test dosyası, 4 parça × 2 TZ, her parça 30 dakikanın altında. Sonuç UTC 2.048 / 2.048, Europe/Istanbul 2.048 / 2.048; fail, iptal ve atlanan 0 (`p345d-alan-*`, dosya listeleri `p345d-alan-liste-p0*.txt`, koşucu `p345d-alan-kos.sh`). Test dosyasının tamamı (P4a / P345b / P345c / P345d) bunun içinde.
- dk senaryoları (`p345d-dk-senaryo-ozet.txt`):
  - senaryo-1 ve senaryo-5 (UTC + IST, UTC = IST):
    - Kalan devirli ≠ devirsiz farkları yalnız R5 / RA / R9 / X1 / X3'ün FATURA payının Nakit Akış ve takvimdeki adı ('account · Tahsil Edilecek Borç'; devirsizde 'invoice · Satış faturası … (kalan)').
    - Bu fark eski kodda da var ve dk-p345c'nin "önceden var 2-c" sınıfı; sayılar aynı.
    - Taksit Kartı farkı 0 (eski kodda 9 + 3 carinin kartı farklıydı).
    - Geciken Taksitler eşit, Mizan eşit, DEVİRSİZ eski = yeni.
  - senaryo-2 (kilit):
    - İşlem günlüğü ve 6 RED iletisi eski = yeni.
    - cari, nakit, takvim, geciken, özet ve mizan eski = yeni; YALNIZ kartlar farklı. Bu madde 4'ün amaçlanan farkı: yeni kodda devirli kart = devirsiz.
    - DEVİRSİZ eski = yeni.
  - senaryo-3 (v2.5.2 koduyla üretilmiş devirli dosya): UTC ve IST'de eski = yeni, birebir.
  - senaryo-4 (ikinci devir): iki TZ'de sorunlar listesi boş. Farklar parça eki (`t.`) ile §1-6'daki kart taksiti / W3 açık kalemi.
- Mutabakat Testi (senaryo-1 verisi, K sonrası işlemlerden sonra, UTC): devirli 69 / devirsiz 68 denetimin hepsi yeşil; eski kod aynı.
- Muhasebe fişi değişmedi: Mizan bütün senaryolarda devirli = devirsiz ve eski = yeni; ikinci devirde kapanış bakiyeleri (120 / 128) eski = yeni. KULLANICIYA SORULMALI gerektiren fiş değişikliği yok.

## 5. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)

| Yanlış kod | Ayırt eden veri / sayı | Sonuç |
|---|---|---|
| Parçayı yalnız vadeyle eşle (taban; fatura payını da karta eşler) | R9 Gecikmiş 0, VG 1.000 · 31–60 600, kart 1.000 / 1.000 | kırmızı |
| "Hangi Taksite"yi yok say (bağlıyı en erken parçaya yaz) | X2 61–90 1.000 · 90+ 500 (beklenen 500 / 1.000) | kırmızı |
| Parçayı her zaman öne al (erken vadeli şüphesiz faturayı da geçer) | X1 fatura kalanı 500, '1. taksit (kalan)' yok | kırmızı |
| Artanı kapanmış taksite yaz (taban) | R6 Gecikmiş 200, 'Tahsil Edilecek Borç' 200 | kırmızı |
| Kartta parçaya giden tahsilatı gösterme (taban) | R8 1.000 / 1.000, C 1.000 / 1.000, R6 2.000 / 1.000 | kırmızı |
| Yaşlandırma parçayı veri tabanı tutarıyla alır (taban) | X2 61–90 1.000 · 90+ 500 | taban kodunda kırmızı. Yeni kodda X2'nin parçası `t`; satır yalnız `k` parçası için yük taşıyor → M2b yaşıyor (§6) |
| İadeyi parça bütçesinden düşmeyen | R1 Faturasız 400 + kart 400 / 1.600; R2 kart 1.000 / 1.000 | kırmızı |

Ayırt edilemeyen: fatura payının şüphesiz kalanının ADI ('k' parçası). Bu önceden var, bu bölüm sınamıyor.

## 6. Mutant tablosu (`docs/kanit/2026-12-17/p345d-mutant/`; test dosyasının tamamı UTC'de, 30 test)

| Mutant | Madde | Sonuç |
|---|---|---|
| M1a: `k` parçası vadeyle karta da eşlenir (eski davranış) | 1 | YAKALANDI (3 fail: madde 1 R9, madde 4, bütün cariler) |
| M1b: parça kartın herhangi bir taksitine (kimlik yok sayılır) | 1 | YAKALANDI (5) |
| M1c: plan kart kimliği yazmaz (hep `k`) | 1 | YAKALANDI (8) |
| M2a: açılış payı sınırı yok | 2 | YAKALANDI (3) |
| M2b: yaşlandırma parçayı veri tabanı tutarıyla alır | 2 | YAŞIYOR: satır yalnız `k` parçası kısmen kapanıp ondan ESKİ açık kalem varken iş görüyor; test verisinde böyle bir durum yok → SONRAKİ SÜRÜME (eksik test) |
| M2c: brüt havuz (iade düşülmez) | 2 | YAKALANDI (2) |
| M2d: karttaki parçayı yaşlandırmada da sayar | 2 | YAKALANDI (8) |
| M3a: `dueItemOf` `devirCard`'ı atlamaz | 3 | YAKALANDI (2) |
| M3b: `devirCard` yazılmaz | 3 | YAKALANDI (8) |
| M4a: katlama yok | 4 | YAKALANDI (3) |
| M4b: `slot.paid` düşülmez | 4 | EŞDEĞER: taksit haritasının `paid` alanını hiçbir okuyucu kullanmıyor (routes/plans.mjs `collected`, plan-reader `remaining` okur) → SONRAKİ SÜRÜME (ölü alan temizliği) |
| M4c: tahsil edilen düşülmez | 4 | YAKALANDI (11) |

## 7. KOMŞU LİSTESİ (git grep; ana oturumun koşacağı)

- Değişen fonksiyonları kullanan üretim yolları:
  - `buildObligations` / `withDevir` / `installments`: lib/accounts, lib/integrity, lib/obligation-input, lib/devir/plan-reader (ikinci devirde taksit kalanı), routes/plans (withQueue, queueExtras, openByQueue, 1911), routes/accounts, routes/overview, routes/report-center, routes/invoices.
  - `reconcileReceivables`: receivable-aging ← report-center (Alacak Yaşlandırma), overview.
  - `DOUBTFUL_PIECE_LINE` / parça eki: plan.mjs, general-ledger.mjs, obligation-input.mjs (`:`'den önceki kısım, `t.` ile uyumlu), obligation-queue.mjs, receivable-aging.mjs.
  - WhatsApp eleme (`plans().forAccount`) ile takvim / zil / Vade Takip / Nakit Akış aynı kuyruk satırını okur (kod okuması). "Hangi Taksite" listesi kartın kendi hesabından okur (S118 = B), değişmez.
- Testler:
  - `docs/kanit/2026-12-17/p345d-alan-liste-p0*.txt` (223 dosya, burada iki TZ yeşil).
  - Ders 60: `npm run test:mutabakat`, `npm run test:guvenilirlik`, `npm run test:kahin-cari`, `npm run test:kahin-defter` (koşulmadı — ana oturum).
  - e2e: senaryo-d5-devir-252, senaryo-d5-devirsiz-dom-252, senaryo-d5-v251-devir-252, senaryo-d5t2-*, senaryo-d5t3-*, senaryo-p3a-devir-253, senaryo-ktaiade-iade-devir-252, senaryo-ktapos-devir-252, senaryo-kta-x-pos-devir-252, Taksit Kartları ve cari e2e'leri (senaryo-cari-243, senaryo-cari-vade-245).
  - Yeni test dosyası eklenmedi; mevcut dosya değişti. Kaynak tarayıcılar (yazim-duzeni, platform-tasinabilirlik, lisans-servisi-izolasyonu) ders 58 gereği dar teste önerilir.

## 8. Ekran görüntüleri (`docs/kanit/2026-12-17/p345d-ekran/`, IST, rapor günü 05.01.2027; bakıldı)

- `devirli-R8kart.png` = `devirsiz-R8kart.png`: Tahsil Edilen 800 · Kalan 1.200 · Geciken 200 (1 taksit); 1. taksit 800 / 200 "Kısmen · Gecikti", 2. taksit 1.000 "Bekliyor".
- `devirli-R7kart.png` = `devirsiz-R7kart.png`: 300 / 2.700, Geciken 2.000 (2 taksit), 3. taksit 300 / 700 "Kısmen · Bekliyor".
- `devirli-R9.png`: Bakiye 1.600 Borçlu, Gecikmiş Borç 400 · 1 kalem, R9 kart 2.000 / 1.400 / 600 "Devam Ediyor".
- Sayfa hatası yok. Yeni düğme / kutu yok; ders 57 kapsamı yok.
- Fark (önceden var, eski kodda da aynı): devirli kartın Hareketler listesinde "01.01.2027 Açılış (devir) · Kasa Dışı ₺0,00" satırı var, devirsizde yok → SONRAKİ SÜRÜME.

## 9. KULLANICIYA SORULMALI

S-P345D-1 (ders 43, para / kapama sırası — ikinci devir):
- Veri (senaryo-4 W3 = R9 benzeri, 2027'de karta 400, K2 = 31.12.2027).
- Devirli dosyanın ikinci devri artık yılın kendi ekranlarını izliyor: kart 2. taksit kalan 600 ve fatura payının şüphesiz kalanı 400 ayrı Açık Kalem (vade 20.11.2026, gecikmiş yaşıyla).
- 2027 ekranları devirli ve devirsiz dosyada aynı şeyi gösteriyor: kart 2. taksit 600, fatura 400 gecikmiş.
- DEVİRSİZ dosyanın tek devri (K2) ise "2. taksit 1.000, fatura kalanı Borç Toplamı içinde" taşıyor. Devirsiz planın kuyruğu 2027 ekranından farklı; bu önceden var, eski kodda da aynı.
- Eski devirli kod devirsiz planla aynıydı, ama YÜKSEK-1 hatasıyla (400 fatura parçasını kapatıyordu).
- Bakiye, 120 / 128, şüpheli 600 ve toplam kuyruk (1.000) üç yolda da aynı. Değişen yalnız 400'ün hangi kalemde taşındığı.
- Seçenekler:
  - A: ikinci devir yılın ekranlarını izler (yeni davranış). Devirsiz planın ekrandan farkı ayrı bulgu olarak incelenir.
  - B: ikinci devir devirsiz tek devir planıyla aynı olur; plan veya plan-reader'a ayrı kural gerekir.
  - Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
- Öneri: A. 2027'nin bütün ekranları ve gecikmiş 400 bu dağılımı gösteriyor; devirsiz planın sapması ayrı incelenmeli.
- Yaygın programlarda nasıl: belgesi okunmadı, dayanak yazılmadı.

## 10. BAŞ MİMAR KARARI GEREKİYOR

- Göç yok, bu başlıkta durma yok.
- Görünürlük için yapısal seçim: kart kaleminin kimliği parça kimliğine ek olarak (`t.<kalem>`) yazıldı. Yeni yıl verisinden fatura payı ile kart payı ayırt edilemiyor (R9: bağsız kapanan kart ile şüpheli fatura aynı vadede). apply.mjs değişmedi, kimliği aynen yazar.
- P4a / P345c'nin `k` parçaları yayımlanmadı. 2.5.2 eksiz satırı aynen kalır (senaryo-3 eski = yeni).
- İki alan dışı dosya (§2: general-ledger.mjs düzenli ifadesi, routes/accounts.mjs `dueItemOf`) ana oturumun onayına.

## 11. SONRAKİ SÜRÜME

- M2b eksik test: `k` parçası kısmen kapanmış ve ondan eski açık kalem var.
- M4b: taksit haritasındaki `paid` alanı okuyucusuz; temizlenebilir.
- Devirli kartta "Açılış (devir) ₺0,00 Kasa Dışı" hareket satırı (önceden var; sayılar doğru).
- Fatura payının şüphesiz kalanının adı ('account · Tahsil Edilecek Borç', devirsizde 'Satış faturası … (kalan)') — dk-p345c 2-c sınıfı, önceden var.
- dk senaryo-4 betiğinin parça maskesi `t.` ekini tanımıyor (`supheliIds`'te eksiz görünüyor). Bu yalnız test aracında.

## 12. DOĞRULANMADI

- Devirsiz tek devir planının (plan-reader kuyruğu) R9 benzeri caride 2027 ekran kuyruğundan farklı dağıtma nedeni (§9). Kök neden okunmadı.
- WhatsApp hatırlatmasının yeni Taksit Kartı satırını okuduğu yalnız kod okumasıyla doğrulandı; koşulmadı.

## 13. DENENMEYEN

- Tam `npm test`, e2e yığını, mutabakat / güvenilirlik / kâhin koşuları, hız ölçümü: görev gereği ana oturumda.
- Ekran yürüyüşü: yalnız ekran görüntüsü alındı (R8 / R7 / R9 kartı, R9 / R7 carisi). Ekrandan işlem yapılmadı.
- Mutantlar yalnız UTC'de koşuldu.

## 14. CI listesine eklenecek

- Yok: yeni test dosyası yok; değişen dosya CI'nin `npm test` kapsamında.

## 15. Kılavuz metni önerisi

- Yok: kullanıcının yaptığı iş değişmedi. Devirli dosyada kart artık devirsizdeki gibi görünüyor.

## 16. Commit listesi (claude/ajan-253-p345d)

- 27936d8bb kod
- 780fa0c01 kalıcı test
- 51da84290 test sırası (madde 4 önce R8)
- 2e27791ff kanıt (yeni 7/7, eski 6 kırmızı)
- 5f0e7638f rapor taslağı
- 6be4dd5bb kanıt (alan, mutant, dk, ekran)
- bu rapor commit'i (bkz. yedek dalının ucu)

## 17. Ana oturumun yeniden koşacağı komutlar

```
cd <sınama ağacı>
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p345d-$tz -- node --test test/devir-p4a-yaslandirma-253.test.mjs; done
# eski kod kırmızısı (ayrı kopya): git worktree add --detach <yol> t253-p345c; yeni test dosyasını kopyala; aynı komut → P345d bölümünde 6 kırmızı
# değişen alan: docs/kanit/2026-12-17/p345d-alan-kos.sh + p345d-alan-liste-p0*.txt
# mutant: docs/kanit/2026-12-17/p345d-mutant/kos.sh <ad> (tanim.py; ayrı worktree'de)
npm run test:kahin-cari; npm run test:kahin-defter; npm run test:mutabakat; npm run test:guvenilirlik
```
