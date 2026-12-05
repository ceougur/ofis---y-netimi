# D4c TUR 2 — yeniden üretim, NASIL BOZULUR ve kısa tasarım (koddan ÖNCE)

Yazan: D4c TUR 2 ajanı, 05.12.2026. Taban: `t252-d4c2-taban` (361f50fd5 — çalışma dalı + D4a TUR 13 e8defbaef + KİLİT TUR 4b-2 ucu 799841471). Görev metni
`docs/devir/2.5.2-DEVAM/d4c2-istem.txt`. Bu belge kodla birlikte büyür: (a)–(d)'nin sayıları kırmızı testler tabanda koşulunca §A'ya eklenir (aynı turda, ayrı commit).

## A. Yeniden üretim (tabanda; programın KENDİ devri — `test/fixtures/devir-d4b2-ortak.mjs` takas senaryosu ve `devir-d4a-yeni-yil.mjs`)
Kalıcı testler aynı zamanda yeniden üretimdir; her biri tabanda beklenen NEDENLE kırmızı (ileti okunur), sonra kodla yeşil. İki saat dilimi (UTC, Europe/Istanbul).
| # | Ne üretilir | Test | Beklenen taban kırmızısı |
|---|---|---|---|
| a1 | Devirden sonra Ocak faturası kesilir, sonra fatura + cari + çek silinir → Geri Al ön bilgisi | `test/devir-d4c2-geri-al-sayim.test.mjs` | silinen 0 (fatura / cari / çek görünmez); Ocak faturası "Cari Hareketleri" adıyla |
| a2 | Takasın canlı adımında kilitli dosya (zorla EPERM) → yarım arşiv kaldırılmış arşivlere taşınır → ileti | aynı dosya | güvence "bir sonraki devirde … taşınır" (olan: taşındı) |
| a3 | Şirket Verisini Sıfırla → Geri Al | aynı dosya | (ölçülür; §A sonuç satırı) |
| a4 | 7a izi Geri Al → yeniden devir | aynı dosya | (ölçülür) |
| b | Aralık faturası 1.000,00 devredildi, Ocak 800,00 tahsilatı kaleme bağlı → 700,00'e düzelt | `test/devir-d4c2-b1-bag.test.mjs` | bağ '' (sessizce boşalır), kalem kalanı 1.000,00 |
| c | Açık Faturalar / Genel Bakış / Şirketler Özeti devirli ↔ devirsiz | `test/devir-d4c2-b5.test.mjs` (zaman kalırsa) | — |
| d | Kilit 31.12.2025 → fiş 01.01.2026 → kilit 31.03.2026 → ön izleme 'Kural Farkı Fişi Yeni Yılda' | `test/devir-d4c2-k.test.mjs` (zaman kalırsa) | ilk adım 'Ters Kaydet ile geri alın' kilitli döneme düşer |

### A sonuç (05.12.2026; tabanda koşuldu — ham çıktı `docs/kanit/2026-12-05/d4c2-kirmizi/`)
Taban t252-d4c2-taban (361f50fd5), seyrek ayrı kopya; iki test dosyası, UTC ve Europe/Istanbul: ikisinde de çıkış 1, tests 6 / pass 2 / fail 4 (kırmızılar aynı):
- a1 (UTC + İstanbul): ön bilgi `{"toplam":2,"eklenen":0,"degisen":0,"silinen":2,"tablolar":[{"tablo":"account_entries","ad":"Cari Hareketleri",…,"silinen":2}]}` — Faturalar / Cariler / Çek ve Senetler hiç yok; silinen fatura ve çekin cari satırları "Cari Hareketleri 2" diye sayılıyor.
- a2 (UTC + İstanbul): güvence AYNEN "Şirketin verisi devirden önceki hâlinde; yarım kalan arşiv dosyası silinmedi, bir sonraki devirde kaldırılmış arşivlere taşınır." (dosya o anda taşınmıştı).
- b (UTC + İstanbul): 750,00 düzeltmesinde (gövdede bağ yok) bağ '' oldu (kalem kalanı 1.000,00); bağsız kaldığı için cari değişimi 409 yerine 200 ile geçti (zincirleme kırmızı).
- a3 / a4 / c / d: bu turda koşulmadı (Y önceliği) — rapor 'SONRAKİ DEVİR TURUNA'.
Yeni kodda (b2af959b3) iki saat diliminde 6 / 6 yeşil.

## B. Yenile tasarımı — `d4c-yenile-tasarim.md` §1 ↔ bugünkü kod ve GEREKÇELİ SAPMALAR
D4a TUR 2–12'de değişenler: plan okuyucusu iki dosyalı okuyucuyu (`linksAfterTwoFiles`) taşır; arşiv hazırlığı (`prepareArchive`) kart fiyatını K gününe çeker, ters kayıt durumunu geri kurar,
kapanış fişlerini kilitle aynı işlemde yazar; yeni yıl yazımı (`writeOpenings`) evrak tahsil olayını, banka hesabı açılış gününü, şüpheli / taksit işaretlerini, KDV / kayıt tahsilatı
açılışlarını, arşiv başvurularını yazar. Tasarım notunun "arşiv kopyasında fiş dar silinir + kurallı yeniden donma" adımı (6) bu yüzden ESKİDİ: arşivin her parçası artık
`prepareArchive`'ın ürünüdür, ikinci bir elle yazılmış donma yolu aynı sayıları ancak kopyalayarak tutturur.

**SAPMA Y-1 (tasarım §1 adım 4–6): düzeltme oturumu arşivin değil DEVİR KAYNAĞININ çalışma kopyasında.** Devir kaynağı = ilk devirde devir öncesi yedeğin veri dosyası (devrin okuduğu
dosyanın bayt bayt kopyası); her Yenile'den sonra düzeltilmiş kaynak `arsiv/<yıl>/devir-kaynagi.sqlite` olarak saklanır (bir sonraki Yenile oradan başlar; özeti kayıt defterinde).
Bitir'de kaynak kopyası devrin KENDİ iş parçacığından (`runApplyDry`: plan → arşiv hazırlığı → yeni yıl → değişmezler) geçer → yeni arşiv ve yeni yılın devir satırları devrin
kodundan çıkar (ikinci kod yolu yok). Kazanç: kapanış fişleri, kilit, donma, kart fiyatı, ters kayıt durumu devirle birebir; kapanış fişlerinin numarası ≤K fiş sırası aynı kaldıkça aynı
(B-5); arşiv yılı programın kuralıyla donar. Bedeli: oturum ekranları devir anındaki dosyayı gösterir (K sonrası satırlar devir anındaki hâliyle görünür, onlar yeni yılın dosyasında
düzeltilir); oturumda K sonrası tarihli değişiklik Bitir'de saptanır ve DURDURUR (aşağıda). Kural sürümü: arşivin kuralı programın kuralından farklıysa Yenile BAŞLAMAZ (ileti) —
2.5.2'de bütün arşivler 2.5.2 kuralıyla, durum ancak sonraki bir sürüm kuralı değiştirince oluşur → BAŞ MİMAR KARARI GEREKİYOR (o sürümde kurallı yeniden donma ya da kural farkı fişi).
**SAPMA Y-2 (adım 7): yeni yıl YERİNDE, kopyada.** Canlı yeni yılın kopyasında: önceki devrin yazdığı satırlar (`devir_run` = önceki çalışma) silinir, taksit / şüpheli işaretleri
sıfırlanır, devrin DEĞİŞTİRDİĞİ alanlar (evrak tahsil kaydının verilme günü — arşiv başvurusundan; K'de var olan banka hesabının açılış günü — arşivden) eski değerine döner, önceki
açılış fişi (kaynak `devir:<önceki>`) dar yolla kalkar (`ledger-vouchers.mjs` yalnız bu işlev); sonra devrin `writeOpenings`'i YENİ planla, YENİ çalışma kimliğiyle yazar. Kullanıcı
kayıtları (`devir_run = ''`) dokunulmaz — devirden sonra açılan banka hesabı açılışı dahil. Kimlikler deterministik (`devir-<yıl>-…`) → K sonrası bağlar aynı kaleme yönelir.
Kasa / banka açılış olaylarının İşlem No'su yeni sırayla (devrin kendi yolu); BİLİNEN SINIR olarak rapora.
**Y-3 ÇAKIŞMA (S-YEN-1 = A, M9):** yeni yılın kopyasında devir kalemine bağlı K sonrası kullanıcı kayıtları (Cari hareketi bağı / iadesi, Mahsup Et, iade faturası, evrak, banka olayı,
taksit kartı) toplanır; kalem yeni planda yoksa, başka cariye geçtiyse ya da tutarı bağlı tutarın ALTINA indiyse (ve düştüyse) Yenile DURUR, liste cümleyle ("10.01.2027 tahsilatı
800,00 TL, düzeltilen kalem 600,00 TL"); hiçbir dosya değişmez.
**Y-4 OTURUM:** `POST /api/admin/devir/yenile` → bakım kipi (neden `devri-yenile`), zorunlu `devri-yenile-oncesi-<yıl>` yedeği, kaynak kopyası, yazılabilir oturum örneği
(`?hofArchive=<yıl>&yenile=<id>` — e-Belge / e-SMM kapalı, arka plan yazıcıları kapalı, izinli uç listesi dışındaki yazma 403). `POST …/bitir` iş parçacığında üretir; `POST …/vazgec`
ve süre aşımı (2 saat) oturumu kapatıp kopyayı siler → canlı ve arşiv OTURUM BOYUNCA HİÇ YAZILMADIĞINDAN önceki çift bayt bayt aynıdır (tasarımdaki "yedekten dön" gereksiz; yedek
yine alınır ve kalır).
**Y-5 TAKAS (iki dosya, günlük `devri-yenile.json`):** önceki arşiv klasörü `arsiv/silinen/<zaman>/<yıl>`'a → yeni arşiv + kaynak + rapor `arsiv/<yıl>/`'a → yeni yıl canlının yerine →
kayıt defteri (yeni çalışma, özet, `renewedFrom`, `ledgerRule`, kaynak özeti) → günlük silinir. Açılışta günlük varsa: canlının `devir.years`'ı YENİ çalışmayı taşıyorsa tamamlanır, ESKİYİ
taşıyorsa yeni arşiv kaldırılır, önceki arşiv geri konur → her kesme noktasında YA önceki çift YA yenilenmiş çift.
**Y-6 TEK KİLİT (BM-D4C1 (4)):** `applyRunning` + `undoRunning` yerine tek `devirIsi` (devir / Geri Al / Yenile).
**Y-7 GERİ AL ZİNCİRİ:** Yenile'den sonra Geri Al ilk devrin `devir-oncesi` yedeğine döner (`pickDevirBackup` `renewedFrom` zincirini izler; yedeğin çalışması zincirde olmalı).
**Y-8 001:** iki dosyanın yeniden başlatmada birlikte uygulanması ayrı hazırlık ister; bu turda 001 Yenile'si açık Türkçe iletiyle REDDEDİLİR → SONRAKİ DEVİR TURUNA (D4c TUR 3), sapma.

## C. NASIL BOZULUR (tasarım §5'in 28 maddesi AYNEN + bu tur)
1. Yenile arşivin ESKİ kapanış fişlerini bırakıp yenilerini ekler → yevmiyede iki kapanış (N-14 "önceki devir maddesi kalmaz" bozulur).
2. Yeniden yazılan fiş "en büyük + 1" numara alır → B-5 (AYNI numara) bozulur; ya da aynı numara İKİ fişte.
3. Dar silme modül dışından (`withTriggersLifted` dışa açılır) → başka yollar fiş silebilir.
4. Fiş izleri (`ledger.voucher.created`) budanır / rowid sırası değişir → C2 §11b onarımı kuşkuya düşer.
5. Geri çekme bütün donmuş satırları kaldırıp YENİ kuralla dondurur → arşiv yılı sessizce kural değiştirir (C3 kısıt 1).
6. Bekleyen eski kurallı dondurma koşusu varken `freezeSync` çağrılır → göç dönemi yanlış kuralla donar (C3 kısıt 3).
7. Yazılabilir arşivde GET'te yazan yol (tekrarlayan fatura) arşive yeni fatura yazar; ya da test serisi başlangıcı yazılır.
8. Arka plan yazıcısı (WhatsApp işçisi, POS kuyruğu, Mutabakat taraması) yazılabilir arşivde çalışır.
9. Düzeltme tarihi > K ile arşive yazılır (arşiv yılının dışı) ya da yeni yıla ≤ K tarihli kayıt.
10. Yeni yılın devir satırları deterministik kimlik yerine yeni kimlikle yazılır → K sonrası bağlar (Mahsup Et, Kapatılacak Fatura) kopar (s28 / G10.24).
11. K sonrası kullanıcı kaydı (devir_run = '') yenilemede silinir / değişir — özellikle devirden sonra açılan banka hesabının açılışı (plan madde 24).
12. Tamamen kapanan kaleme K sonrası bağ varken sessizce sürer (M9 çakışması yakalanmaz) → bağlı tahsilat boşa düşer.
13. Kısmen ödenmiş kalem ödenenin altına düşer (S-YEN-1) → eksi kalan / sessiz avans.
14. Kasa / banka günlük bakiyesi eksiye düşer, uyarı yok.
15. Yalnız arşiv takaslanır, yeni yıl takaslanmadan süreç ölür → arşiv yeni, açılışlar eski (iki dosya tutarsız).
16. Yenile sırasında ikinci istek (Yenile / Geri Al / devir / öbür şirket) → çift işlem.
17. En son olmayan arşiv yenilenir / sonraki yılın devri varken yenilenir → zincir kopar.
18. 30 Nisan'dan sonra ikinci onay istenmez; G14 (4) uyarısı metni değişir.
19. Zorunlu yedek alınamadığı hâlde sürer.
20. Önceki Devir Raporu kaybolur (yeni rapor üzerine yazar) → "önceki ↔ yeni" karşılaştırması yapılamaz.
21. Yenile'den sonra Geri Al yanlış yedeğe döner (`devri-yenile-oncesi` → yenilenmiş ama devirli hâl; ya da zincir kopuk) — §3 karar 3.
22. Yenile'den sonra kayıt defterinin sha256'sı güncellenmez → arşiv doğrulaması "değişmiş" der (D2).
23. Yenile kâhinle uyuşmaz: yeni yıl Gelir Tablosu ≠ 0 (G14 değişmezi), Geçmiş Yıllar kârı (S-1 = A) yeni sonuçla güncellenmez.
24. e-Belge: yazılabilir arşivde "Kes ve Gönder" açık kalır → arşiv yılına yeni e-Belge / kullanım kaydı (değişmez: kullanım sayısı aynı).
25. 001: iki dosyanın hazırlığı yeniden başlatmada yalnız birini uygular (güncellemenin deneme açılışı).
26. Windows: arşiv dosyası (açık arşiv örneği tutamağı) takas anında kilitli → yeniden denemesiz düşer; "açmayı denedi → sonra dosya değişti".
27. Ödeme Hatırlatma / gecikmiş tutar Yenile'den sonra eski tutarla kalır (önbellek) — rapor "Gecikmiş Tutarı Değişen Cariler" boş.
28. DEVİR NEDEN DURDU: çakışma / ret iletisi İngilizce, iç kodlu ya da sayısız.

Bu turun ekleri:
29. Yenile → Geri Al → yeniden devir: Geri Al yenilenmiş çalışmayı tanımaz (zincir) ya da yeniden devir eski Devir Raporu'nu üretir.
30. Yenile sürerken ikinci sekme canlı yeni yıla yazar (bakım kipi atlanır) → Bitir'in kopyası bayatlar.
31. Her kesme noktasında kesinti (kip, yedek, kaynak, oturum, uretim, cakisma, gunluk, arsiv-takas, yeni-yil-takas, kayit, rapor, iz) → ara durum.
32. Arşivin kuralı ≠ programın kuralı → arşiv sessizce yeni kurala geçer.
33. S-YEN-1 çakışması: liste var ama bir dosya yine değişti (yarı uygulama).
34. İki şirket: Yenile 002'de sürerken 001 de kilitlenir ya da 002'nin dosyası 001'in klasörüne yazılır.
35. Sıfırlamadan sonra Yenile (devir.years korunur, arşiv durur; yeni yılda kullanıcı kaydı yok) → kaynak ile canlı tutarsız.
36. v2.5.1'den gelen veri (devir öncesi yedek eski şemada) → oturum açılışında göç; kaynak kopyası göçle değişir, değişmez denetimi yanlış damga.
37. Gece yarısı İstanbul ↔ UTC: oturum süre aşımı / ikinci onay sınırı (30 Nisan) yerel günle hesaplanmazsa bir gün kayar.
38. 1 M satırlı arşiv: kaynak kopyası / değişmez ölçümü belleği aşar (BM-D4A7-2 (7)).
39. Oturumda K sonrası tarihli kayıt değişir → yeni arşive girer ya da sessizce kaybolur (yeni yılın dosyasında yok).
40. Önceki devrin `devir_run`'lı satırı silinmeden yenisi yazılır (aynı kimlik — UNIQUE hatası) ya da eskisi kalır (çift açılış).
41. Evrak tahsil kaydının verilme günü / olayı eski devrin değerinde kalır → yeni tahsil olayı yazılmaz, evrak "bankada" görünmez.
42. Oturum örneği kapanmadan kaynak dosyası taşınır (Windows kilidi) / oturum örneği Bitir'den sonra açık kalır.
43. Geri Al sayımı silinen kaydı görmez (DÜŞÜK-2); ileti olmayanı anlatır (DÜŞÜK-3).
44. Cari hareket düzeltmesi devir kalemine bağı sessizce boşaltır (B1).

## D. DERS 59 — kalıcı kabul testleri: "hangi yanlış kod bu testi geçerdi?"
| Kabul testi | Ayırt edici veri | Hangi yanlış kod geçerdi (yanıt) |
|---|---|---|
| Yenile: Aralık düzeltmesi → yeni yılın açılışı = devirsiz | Aralık faturası 1.000,00 → 1.250,00 (cari açılışı +250,00), Aralık kasa gideri 25,00 silinir (kasa +25,00), stok girişi 10 → 12 (miktar +2, değer +200,00) | Açılışı yeniden yazmayan kod (eski açılış kalır): 3 sayı da eski değerde → kırmızı. Yalnız arşivi değiştiren: yeni yıl eski. Yalnız yeni yılı değiştiren: arşivin kapanış fişi eski (kasa 649) → arşiv kapanışı ölçülür. |
| S-YEN-1 çakışması | kalem 1.000,00, Ocak bağlı tahsilat 800,00, düzeltme 600,00 | Çakışmayı yalnız "kalem yok olunca" yakalayan kod (M9) geçmez (kalem var, 600,00). Çakışmada canlıyı yine değiştiren kod: canlı özeti testle karşılaştırılır. Tutar 800 > 700 eşiği: 700,00'lük düzeltme ayrı satır (çakışma VAR), 900,00 (çakışma YOK — kalem azaldı ama bağlının üstünde). |
| Vazgeç / süre aşımı | oturumda Aralık faturası değiştirildi | Vazgeç'te kaynağı yine kullanan kod: canlı + arşiv özeti önceki çiftle bayt bayt karşılaştırılır. |
| Yenile → Geri Al | ilk devir öncesi canlı özeti (dataDigest) ve kasa | `devri-yenile-oncesi` yedeğine dönen kod: devirli dosya döner, `devir.years` dolu → kırmızı. |
| B1 bağ | Aralık 1.000,00 kalem, Ocak 800,00 bağlı → 700,00 | Bağı '' yapan (taban) → bağ alanı kırmızı; kalem kalanı 300,00 (devirsiz de 300,00); bağı koruyup tutarı yazmayan → amount 800 kırmızı. |
| Geri Al sayımı | Ocak faturası (cari satırı fatura kaynaklı) silinir + cari + çek silinir | Yalnız `date` sütunlu tabloyu sayan (taban): silinen 0; fatura satırını "Cari Hareketleri" sayan: ad kırmızı. |
