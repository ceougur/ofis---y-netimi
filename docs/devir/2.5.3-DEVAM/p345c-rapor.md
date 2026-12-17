ANA YANIT HAZIR: 5ab63fd00 (14.12.2026 04:05 UTC). Düzeltme c90cc688b, kalıcı test a0199b791, kanıt 5ab63fd00. Son hâl: 6ee8c4719 (ders 59 ikinci verileri) ve kanıt commit'leri 8f528c77b + son commit. Yedek dalı: claude/ajan-253-p345c.

# P345c — dar kontrol dk-p345b'nin iki bulgusu (2.5.3): RAPOR

SÜREN KOŞU: yok. Değişen alanın testleri bitti: 175 dosya, 3 parça × iki saat dilimi, hepsi geçti. Kullanım sınırı yüzünden iş 14.12 04:20 UTC'de durdu, 17.12'de sürdü. Kesilen koşu olmadı: altı parçanın kaydı da tam.

## 1. Kullanıcının göreceği değişiklikler (önce → sonra)

Değişiklik yalnız DEVİRLİ dosyada. Rapor günü 05.01.2027, örnek sayılar dk-p345b betiğinden.

**Madde 1 (ORTA-1, gerilemeydi)**
- Örnek: kart 3.000 (taksitler 20.09 / 20.10 / 20.11), 25.09'da 500 tahsilat, 10.12'de 2.000 şüpheli.
- Nakit Akış'ın gecikmiş satırı:
  - Önce: "A · 20.11.2026 · 500 · Cari · Tahsil Edilecek Borç"
  - Sonra: "A kart · 20.11.2026 · 500 · Taksit · 3. taksit (kalan)" (devirsiz dosyayla aynı)
- Vade Takip / takvim:
  - Önce: "20.11.2026 · 500 · Tahsil Edilecek Borç"
  - Sonra: "20.11.2026 · 500 · 3. taksit"
- Değişmeyenler: tutar, gün, bakiye, Gecikmiş, Alacak Yaşlandırma, Mizan.

**Madde 2 (ÖNCE-1, S-DKP345B-1 = A)**
- Örnek: kart 2.000 (taksitler 20.11.2026 / 20.01.2027), 1. taksit şüpheli 1.000, 04.01.2027'de karta 400 taksit tahsilatı.
- Alacak Yaşlandırma:
  - Önce: Vadesi Gelmemiş 600 · 31–60 1.000
  - Sonra: Vadesi Gelmemiş 1.000 · 31–60 600
  - Toplam 1.600 ve Şüpheli 600 değişmedi.
- Cari kartı Gecikmiş: 400 → 0.
- Nakit Akış:
  - "C · 20.11.2026 · 400 · Tahsil Edilecek Borç" satırı KALKTI.
  - "C kart · 20.01.2027 · 600 · 2. taksit (kalan)" → "C kart · 20.01.2027 · 1.000 · 2. taksit".
- Takvim: "20.11.2026 · 400 · Tahsil Edilecek Borç" KALKTI.
- Alacak Yaşlandırma özeti (betikteki bütün cariler), şimdi devirsizle aynı:
  - Vadesi Gelmemiş 2.600 → 3.000
  - 31–60 5.000 → 4.600
  - Toplam Gecikmiş 10.100 → 9.700
- Taksit Kartları, C satırı (devirsizle aynı değil; ayrıntı bölüm 7'de):
  - Ödenen 1.400 → 1.000
  - Kalan 600 → 1.000
  - Sıradaki Vade "20.01.2027 · 600" → "20.01.2027 · 1.000"
- Mizan 120 / 128 / 129 değişmedi. Defter taksit tahsilatını bağsız tahsilat gibi ayırır: en eski açık şüpheli kayıttan düşer, borç sırasında hangi kalemi kapattığına bakmaz.

**DEVİRSİZ dosya değişmedi.** Kanıtı üç yerden:
- dk betiğinin bütün devirsiz satırları ve iç borç sırası önce = sonra.
- Kalıcı testin devirsiz kâhin adımı eski kodda da yeni kodda da geçiyor.
- Değişikliklerin hepsi devir izine bağlı (devir satırı ya da devir kartı); devirsiz girdide çalışmıyor.

Devir neden durdu iletileri: devre ve devrin iletilerine dokunulmadı, değişen cümle yok.

## 2. Kök neden ve düzeltme (yalnız `server/lib/obligation-queue.mjs`)

**Madde 1**
- Kök neden: devrin şüpheli parçasının belge tarihi şüpheli kaydın günü (10.12). Kart yeni yıla kendi Kayıt Tarihi'yle (01.09) taşınıyor. Borç sırası eşit vadede belge tarihine baktığı için kartın taksiti parçanın önüne geçiyor. Şüpheli pay kartın taksitine düşüyor, parça şüphesiz açık kalıyordu.
- Düzeltme: S2 anahtarına eşit vadede "devrin şüpheli satırı önce" kuralı eklendi (`item.lead`; yalnız `devir-<yıl>-supheli-…` borç satırında var).
  - Devirsiz dosyada eşit vadede tutulan pay zaten her zaman önce gelir, kural buna dayanıyor.
  - Hem şüpheli kuyruğu (holdDoubtful) hem bağsız dağılım aynı S2'yi kullanıyor.
- Bağsız dağılımın da bu sırayı izlemesi gerekiyor. Q4 bunu gösteriyor: eşit vadeye uzanan 1.800'lük bağsız tahsilat. M1c mutantı bu yüzden kırmızı.

**Madde 2**
- Kök neden: devir, kartın şüpheli taksit payını karttan 128 parçasına alıyor. Devir açılışı kartın o taksitini kapatıyor. Yeni yıldaki kart tahsilatı da kartın bir sonraki taksitine düşüyordu.
- Düzeltme 1, `withDevir (2b)`: kartın K'de açık olup net satırda tutulmayan taksit payı aynı vadeli şüpheli KALEM parçasına (`:<n>k`) eşlenir. Eşleme geç uçtan yapılır: şüpheli pay, K'den önce bağsız parayla kapanan paydan sonra gelir. Sonuç karta yazılır: `devirParts: [{ key, itemId, minor }]`.
- Düzeltme 2, kuyruğun 1c adımı (kart tahsilatı): devir açılışı dışındaki kart tahsilatı ÖNCE bu parçaları kapatır.
  - "Hangi Taksite" bağı varsa yalnız o taksitin parçasını kapatır.
  - Artan tutar bugünkü gibi kartın havuzuna girer.
  - Kilit sınırı taksitlerdekiyle aynı biçimde uygulanır (bondLock, lockCaps, lockTook).
- Göç yok, şema yok, `apply.mjs` / `plan.mjs` / `obligation-input.mjs` değişmedi. Muhasebe fişi değişmedi (Mizan iki dosyada aynı), bu yüzden "KULLANICIYA SORULMALI" durumu doğmadı.

## 3. Değişen dosyalar
- `server/lib/obligation-queue.mjs`: düzeltme.
- `test/devir-p4a-yaslandirma-253.test.mjs`: yeni 'P345c' bölümü (kalıcı test).
- `docs/kanit/2026-12-14/p345c-*`, `docs/kanit/2026-12-17/p345c-*`: kanıt.
- `docs/devir/2.5.3-DEVAM/p345c-rapor.md`: bu rapor.

## 4. Madde tablosu

| Bulgu | Yapılan | Test | Durum |
|---|---|---|---|
| ORTA-1 (madde 1) | S2'de eşit vadede devir şüpheli satırı önce | P345c 'madde 1' (Q1, Q2) ve 'madde 1 ikinci veri' (Q4) | yeni kod iki TZ yeşil, eski kod kırmızı |
| ÖNCE-1 (madde 2, S-DKP345B-1 = A) | Karta gelen taksit tahsilatı önce eşlenen şüpheli parçayı kapatır | P345c 'madde 2' (Q5, Q6, Q7, Q9) | yeni kod iki TZ yeşil, eski kod kırmızı |
| Komşu yollar eski = yeni | Bağsız tahsilat (Q1), faturaya bağlı tahsilat (Q8) | P345c 'komşu yollar' | eski ve yeni kodda yeşil |
| Mizan ve özet | — | P345c 'Mizan …' | yeni kodda yeşil; eskide 'özet sonra' kırmızı (Mizan adımı eski kodda da geçiyor) |

## 5. Kalıcı testin eski ve yeni koddaki sonucu

Test: `test/devir-p4a-yaslandirma-253.test.mjs`, bölüm "2.5.3 P345c". Bütün dosya 23/23 geçiyor, iki saat diliminde.

**Yeni kod**
- 6/6 geçti, UTC ve Europe/Istanbul.
- Kayıtlar: `docs/kanit/2026-12-17/p345c-yeni2-dosya-UTC` ve `-Europe-Istanbul`.

**Eski kod** (t253-p345b, ayrı worktree kopyası)
- 2/6 geçti, 4 kırmızı, iki saat diliminde aynı. Kayıt: `docs/kanit/2026-12-17/p345c-eski2-*`.
- Kırmızıların nedeni:
  - 'madde 1': `Q1 Nakit Akış: ["Q1 2026-11-20 500 account Tahsil Edilecek Borç"]`. Beklenen "Q1 kart … plan 3. taksit (kalan)".
  - 'madde 2': `devirli Q5 cari kartı (bakiye, Gecikmiş)` → [160000, **40000**], beklenen [160000, 0]; yani Gecikmiş 400.
  - 'madde 1 ikinci veri': Q4 Nakit Akış.
  - 'Mizan …': 'özet sonra' (Vadesi Gelmemiş 1.200, beklenen 2.700).
- Geçenler: kâhin (devirsiz) adımı ve 'komşu yollar'. Bu yolların eski = yeni olduğunu gösteriyor.

## 6. Kabul koşulunun sayıları (yeni kod; devirli = devirsiz)
- Q1, Q2 ve Q4: kalem kart taksiti olarak görünüyor.
  - Q1: "Q1 kart 2026-11-20 500 plan 3. taksit (kalan)".
  - Q2: "Q2 Y kart 2026-11-20 1000 plan 1. taksit".
  - Q4: "Q4 kart 2026-11-20 500 plan 3. taksit (kalan)".
  - Takvimde 'Tahsil Edilecek Borç' yok.
- Q5 (karta 400):
  - Dilimler: Vadesi Gelmemiş 1.000 · 31–60 600 · Şüpheli 600 · Toplam 1.600.
  - Cari kartı: bakiye 1.600, Gecikmiş 0.
  - Nakit Akış: yalnız "Q5 kart 2027-01-20 1000 plan 2. taksit".
- Q6 (karta 1.300, parçadan büyük): Vadesi Gelmemiş 700 · Toplam 700 · Gecikmiş 0. Nakit Akış "Q6 kart 2027-01-20 700 plan 2. taksit (kalan)".
- Q7 ("Hangi Taksite" 1. taksite 400): Q5 ile aynı.
- Q9 (iki kart, Y kartına 300): 31–60 1.200 · Şüpheli 700 · Gecikmiş 500. Nakit Akış "Q9 Y kart 2026-11-20 500 plan 1. taksit (kalan)".
- Mizan 120 / 128 / 129, devir öncesinde ve K sonrasında: devirli = devirsiz. Örnek, K sonrası {120: 5000, 128: 4700}. Alacak Yaşlandırma özeti de aynı.

## 7. DERS 59 TABLOSU

| Yanlış yol | Ayırt eden test / veri | Sonucu (beklenen yerine) |
|---|---|---|
| Eski sıra (eşit vadede belge tarihi) | madde 1 (Q1, Q2), Q4, Q9 | Nakit Akış / takvim 'Tahsil Edilecek Borç' |
| Parça yalnız şüpheli kuyruğunda önde (bağsız dağılım eski sırada) | Q4 (bağsız 1.800) | 'Q4 kart … 200 (kalan)' + '… 300 Tahsil Edilecek Borç' (Q1 / Q2 ayırt edemez; ikinci veri eklendi) |
| Tahsilat önce gelecek taksidi kapatır (taban) | Q5, Q6, Q7 | Q5 Gecikmiş 400 / Vadesi Gelmemiş 600 · 31–60 1.000; Q6 Gecikmiş 1.000 |
| Çift sayım (parçayı da taksidi de kapatır) | Q5, Q6 | Q5 Toplam 1.200 (1.600 değil); Q6 Toplam 0 |
| "Hangi Taksite" bağını yok sayan | Q7 | Q7 = tabanın sonucu (Gecikmiş 400) |
| Parçayı kartın ERKEN ucundan eşleyen | Q9 (iki kart, K'den önce bağsız 500) | 'Q9 Y kart … 200 (kalan)' + '… 300 Tahsil Edilecek Borç' (Q5–Q7 tek kartlı, ayırt edemez) |
| Kapamayı bağsız / faturalı tahsilata da yayan | Q1 bağsız 300, Q8 faturaya bağlı 300 | Devirsizle karşılaştırılıyor (bu yollar eski = yeni) |
| **Parçayı her zaman öne al** (vadeden önce; şüphesiz erken taksiti de geçer) | **AYIRT EDİLEMEZ** | Aşağıda |

Son satırın gerekçesi: devrin parçaları K'de şüpheli kuyruğunun tuttuğu en erken vadeli paylardır. Parçadan daha erken vadeli, şüphesiz açık bir kalem ancak şu durumda kurulabilir: kalem şüpheli kayıttan sonra doğmuş, vadesi de doğduğu günden önce. Program bunu reddediyor; denendi: kart Kayıt 15.12, taksit vadesi 01.12 → 400 "Taksit Vadesi (01.12.2026) işlem tarihinden (15.12.2026) önce olamaz." ('due-before-start'). Bu yüzden bu yanlış yol geçerli veride aynı sonucu veriyor; M1b mutantı yaşıyor.

## 8. Mutant tablosu

UTC'de koşuldu; komutlar `docs/kanit/2026-12-14/p345c-mutant.py.txt` dosyasında, çıktılar `p345c-mutant-M*.txt` dosyalarında.

| Mutant | Kırmızı test | Sonuç |
|---|---|---|
| M1a eşit vadede lead yok (eski sıra) | madde 1, madde 2 (Q9), Q4 | ÖLDÜ |
| M1b lead vadeden önce (parçayı her zaman öne al) | — | YAŞADI (yukarıda: geçerli veride kurulamıyor) |
| M1c lead yalnız holdDoubtful'da | Q4 | ÖLDÜ |
| M2a parçaya kapama yok (taban) | madde 2, Mizan / özet | ÖLDÜ |
| M2b çift sayım (havuz parçaya gideni düşmüyor) | madde 2, özet | ÖLDÜ |
| M2c "Hangi Taksite" bağında parça atlanır | madde 2 (Q7), özet | ÖLDÜ |
| M2d eşleme erken uçtan | madde 2 (Q9) | ÖLDÜ |

## 9. KOMŞU LİSTESİ (ana oturum koşacak; ders 10 / 60)
- Para çekirdeği komşuları, bütün mutabakat ve güvenilirlik testleri:
  - `npm run test:mutabakat`, `npm run test:guvenilirlik`
  - `test/mutabakat-213.test.mjs`, `test/mutabakat-araci-uyari-250.test.mjs`, `test/banka-210-mutabakat-araci.test.mjs`, `test/guvenilirlik-221-*.test.mjs`
- Kâhin karşılaştırması: `npm run test:kahin-cari`, `npm run test:kahin-defter`.
- Kuyruğu içe aktaranlar (`git grep -n "obligation-queue.mjs\|buildObligations\|doubtfulBefore" -- 'server/**/*.mjs' | grep import`):
  - `server/lib/bank/doubtful.mjs`
  - `server/lib/devir/plan-reader.mjs`: ikinci devrin planı yeni kuyruğu okur.
  - `server/lib/obligation-input.mjs`
  - `server/lib/receivable-aging.mjs`
  - `server/routes/accounts.mjs`
  - `server/routes/invoices.mjs`
  - Bunlara dokunan testler: değişen alanın 175 dosyası koşuldu, tam `npm test` ana oturumda.
- Değişen alanın testleri: `test/devir*.test.mjs`, `*yaslandirma*`, `*supheli*`, `*taksit*`, `*obligation*` (175 dosya).
  - UTC: 421 + 362 + 671 test geçti.
  - Europe/Istanbul: aynı sayılarla geçti.
  - Kayıt: `docs/kanit/2026-12-14/p345c-alan-<TZ>-p00..p02`.
  - Bu koşu son test eklemesinden (Q4, Q9) önce yapıldı. Eklemeden sonra test dosyasının tamamı iki saat diliminde yeniden koşuldu: 23/23.
- Kaynak tarayıcılar (ders 58; yeni dosya yok, yine koşuldu): 78/78 geçti (`docs/kanit/2026-12-17/p345c-kaynak-tarayicilar`).

## 10. Ekran görüntüleri
Yok. İstemciye dokunulmadı; değişen sayılar API yanıtlarından okundu (Nakit Akış, Vade Takip, Alacak Yaşlandırma, cari kartı). Ekran yürüyüşü ana oturumda.

## 11. KULLANICIYA SORULMALI
Yok. Muhasebe fişi değişmedi; para ya da kapama kuralı yeni bir yoruma girmedi, uygulanan kural S-DKP345B-1 = A.

## 12. BAŞ MİMAR KARARI GEREKİYOR

**(1) Taksit Kartları ve Geciken Taksitler devirli dosyada devirsizle aynı değil (önceden de böyleydi).**
- Bu fark eski ve yeni kodda var. Örnek: devirsiz "A kart Ödenen 500 · Kalan 2.500", devirli "Ödenen 2.500 · Kalan 500". Geciken Taksitler devirlide yalnız devirde kartta kalan taksitleri listeliyor.
- Madde 2'nin yan etkisi: C kartı Taksit Kartları'nda "Ödenen 1.400 · Kalan 600" yerine "Ödenen 1.000 · Kalan 1.000" gösteriyor.
  - 400, kartın 128'e alınmış parçasına yazıldı.
  - Kalan ve Sıradaki Vade (1.000) devirsizdeki 2. taksitle aynı.
  - Ancak Ödenen, karta yeni gelen 400'ü saymıyor. Devirsiz: Ödenen 400 · Kalan 1.600.
- Ortak ilke bu iki ekranı da "devirli = devirsiz" diye sayıyor, ama düzeltmesi rapor / kart okuyucusunda, alanım dışında.
- ÖNERİ: 2.5.4'te ayrı paket. Taksit Kartları ve Geciken Taksitler devir kartının 128'e alınmış payını şüpheli parçadan okusun. Seçenek: uç durum böyle kalsın (BİLİNEN SINIR).

**(2) ≤K fatura kalemi devirli dosyada başka görünüyor (önceden de böyleydi, ders 59'un Q8 / D verisi).**
- Nakit Akış'ta "invoice … (kalan)" yerine "account Satış faturası …" görünüyor.
- Takvimde "Tahsil Edilecek Fatura FIS…" yerine "Tahsil Edilecek Borç" görünüyor.
- Eski ve yeni kodda aynı; bu turun kapsamında değil. ÖNERİ: dar kontrol kaydına "ÖNCE" olarak eklenip ayrıca değerlendirilsin.

## 13. SONRAKİ SÜRÜME
- 2.5.2 biçimindeki (eksiz, tek satırlık) şüpheli devir satırı karta eşlenmez. 2.5.2 ile devredilmiş dosyalarda madde 2'deki davranış bugünkü gibi kalır: taksit tahsilatı gelecek taksidi kapatır.
  - Düzeltmesi için ya göç ya da satırın kart payını bilmek gerekiyor; ikisi de bu görevin dışında.
  - BİLİNEN SINIR olarak yazılması önerilir.
- Aynı vadede hem bir faturanın hem bir kartın şüpheli payı varsa ve bu paylar tek parçada birleşmişse, eşleme vadeyle yapıldığı için parçanın bir kısmı karta yazılabilir.
  - Etkisi: o tutardaki yeni yıl kart tahsilatı faturanın şüpheli payını kapatır.
  - Toplam, Mizan ve bakiye değişmez; yalnız kalem türü değişir.
  - Seyrek uç durum, denenmedi.

## 14. DOĞRULANMADI
- K'den önce gelmiş bağsız tahsilatın bir kartın şüpheli payıyla aynı vadede kesiştiği durum Q9'da denendi ve geçti. Üç ve daha çok kartlı, farklı Kayıt Tarihi'li karışımlar denenmedi.
- Dönem Kilidi'nin K'den ileri bir güne alındığı (yeni yılda ikinci kilit) durumda parçaya yazılan kart tahsilatının kilit sınırı denenmedi. Kod taksitlerle aynı kilit yolunu kullanıyor.

## 15. DENENMEYEN
Hepsi görev metni gereği ana oturuma ya da CI'ye bırakıldı:
- tam `npm test`
- uçtan uca yığın (yeni ya da değişen uçtan uca senaryo yok)
- mutabakat ve güvenilirlik koşuları
- kâhin karşılaştırması
- hız ölçümü
- Windows (dosyaya dokunan test yok)
- ikinci saat diliminde geniş koşu (değişen alan iki saat diliminde koşuldu)

## 16. CI listesine eklenecek
Yok; yeni uçtan uca dosyası yok.

## 17. Kılavuz metni önerisi
Yok. Davranış kullanıcının beklediğine döndü: devirden sonra taksit tahsilatı, devirsiz dosyada olduğu gibi önce şüpheli taksiti kapatır.

## 18. Commit listesi
- c90cc688b: düzeltme (obligation-queue)
- a0199b791: kalıcı test
- 5ab63fd00: kanıt (yeni / eski iki TZ, dk betiği)
- 515400e93, 7752c11a7: rapor taslağı
- 6ee8c4719: test, ders 59 ikinci verileri (Q4, Q9)
- 8f528c77b: kanıt (değişen alan, son test, eski kod, mutantlar, kaynak tarayıcılar)
- Kanıt: 17.12 kayıtları gün klasörüne
- Bu rapor commit'i

## 19. Ana oturumun yeniden koşacağı komutlar
1. `TZ=UTC node --test test/devir-p4a-yaslandirma-253.test.mjs` ve `TZ=Europe/Istanbul node --test test/devir-p4a-yaslandirma-253.test.mjs` (beklenen 23/23).
2. Eski kod kırmızısı: `git worktree add --detach <dizin> t253-p345b`, ardından bu test dosyasını kopyalayıp `node --test --test-name-pattern=P345c test/devir-p4a-yaslandirma-253.test.mjs` (beklenen 2/6; madde 1 'Tahsil Edilecek Borç', madde 2 Gecikmiş 40000).
3. dk betiği: `ROOT=<ağaç> TZ=UTC SONDA=A,C node docs/kanit/2026-12-14/dk-p345b/p1-taksit-kenar.mjs` (betik 74cb17b1a'da). Beklenen: C ve A satırları ile özet AYNI. Nakit Akış'ta yalnız D'nin ≤K faturası FARKLI kalır (bölüm 12, madde 2).
4. Komşu listesi (bölüm 9) ve tam `npm test`.
