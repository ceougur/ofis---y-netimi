ANA YANIT HAZIR: 15c963f36 (03:37 UTC)

# 2.5.3 P1c — rapor (ajan: p1c; PARA ÇEKİRDEĞİ)

SÜREN KOŞU: yok (03:58 UTC). Rapor TAMAM; son kod commit'i bac5d9674.

Taban: t253-p1c-taban (82a2dcbdc). Yedek dalı: claude/ajan-253-p1c.

## 1. Madde tablosu (ana yanıt)

| Madde | Karar | Durum | Hücre |
|---|---|---|---|
| Kapsayan Mevcut Borç kartı — sınır görünen Kalan | KS41-2 = B | YAPILDI | K1 k42-02, K2 k40-16 / k40-17 |
| Kart dışı paranın payı sınıra girer | KS42-1 = A | YAPILDI | K3 k42-03, K4 k43-01 |
| 'Fazlasını Avans Yaz' — fazla = tutar − görünen Kalan, iade belgesi açık 0 | KS42-2 = A | YAPILDI | K5 k43-02 |
| Kilit kalkınca kart iade kaydıyla küçülür (ödenenin altına da) | KS42-4 = A | YAPILDI | K6 k43-04, K5 (KS1) |
| Tahsil Edilen = alınan paranın tamamı | KS43-1 = A | YAPILDI | K5, K4 |
| İade iptali — bölünme yazıldığı gibi kalır | KS43-2 = A | YAPILDI | K7 k44-01 |
| İade iptali — Tahsil Edilen karttan alınanın tamamı | KS44-1 = A | YAPILDI | K8 k45-01 |
| B 259 devirli kart (Cari Listesi kartın kendi kalanı) | devirli = devirsiz (BM-UD4586-DVR-1 = A) | YENİDEN ÜRETİLDİ + YAPILDI (32fce47a2) | B1, B2 (test/p1c-b259-devirli-253) |

## 2. Taban kırmızısı → yeni kod yeşili (iki TZ)

Test: test/p1c-kapsayan-kart-253.test.mjs (9 hücre; girdi §6'nın 41 kaydı bu hücrelerde).
Taban koşusu ayrı worktree'de (git worktree add --detach t253-p1c-taban + yalnız yeni test kopyalandı; ders 23 / 54).

| Hücre | Taban UTC | Taban İstanbul | Kırmızının nedeni (ilk satır, okundu) | Yeni UTC | Yeni İstanbul |
|---|---|---|---|---|---|
| K1 k42-02 | KIRMIZI | KIRMIZI | kart toplam program 60000 ≠ beklenen 90000 (kart iadeyle küçülüyor) | YEŞİL | YEŞİL |
| K2 k40-16 | KIRMIZI | KIRMIZI | kart toplam 60000 ≠ 90000 | YEŞİL | YEŞİL |
| K2 k40-17 | KIRMIZI | KIRMIZI | kart toplam 60000 ≠ 90000 | YEŞİL | YEŞİL |
| K3 k42-03 | KIRMIZI | KIRMIZI | M4 gecikmiş 40000 ≠ 20000; kart toplam 50000 ≠ 90000; ödenen 0 ≠ 10000 | YEŞİL | YEŞİL |
| K4 k43-01 | KIRMIZI | KIRMIZI | N1 gecikmiş 40000 ≠ 20000; kart toplam 50000 ≠ 90000 | YEŞİL | YEŞİL |
| K5 k43-02 | KIRMIZI | KIRMIZI | KA1 toplam 60000 ≠ 90000; KA2 taksit2 10000 ≠ 30000 | YEŞİL | YEŞİL |
| K6 k43-04 | yeşil (koruma) | yeşil (koruma) | — (tabanda kart zaten küçülüyor; KS42-4 bu hücrede bozulmasın diye) | YEŞİL | YEŞİL |
| K7 k44-01 | KIRMIZI | KIRMIZI | P1 gecikmiş 15000 ≠ 5000; KP1 kalan 20000 ≠ 30000 (iptalde bölünme yeniden yapılıyor) | YEŞİL | YEŞİL |
| K8 k45-01 | KIRMIZI | KIRMIZI | KQ1 ödenen 80000 ≠ 70000 | YEŞİL | YEŞİL |

Kanıt (depoda): docs/kanit/2026-12-18/p1c-eski-taban-UTC.{json,log}, p1c-eski-taban-Europe-Istanbul.{json,log} (1/9 geçti, 8 başarısız);
p1c-yeni-UTC.{json,log}, p1c-yeni-Europe-Istanbul.{json,log} (9/9 geçti, 0 başarısız / iptal / atlanan).

## 3. Kabul komşuları (iki TZ)

Komut: `node --test test/p1b-iade-taksit-253.test.mjs test/kf-guncel-kilit-253.test.mjs test/p1-*.test.mjs test/p0-kilit-artimli-253.test.mjs test/devir-p345e-matris-253.test.mjs test/devir-p4a-yaslandirma-253.test.mjs`
UTC: tests 91 / pass 91 / fail 0 / cancelled 0 / skipped 0, çıkış 0. Europe/Istanbul: tests 91 / pass 91 / fail 0 / cancelled 0 / skipped 0, çıkış 0.
(DOKUNMA (c): P1b2'nin dalları — KS41-1/3/5, KS42-3, kf, WhatsApp — bu testlerde; hepsi yeşil, önce → sonra değişiklik yok.)

### 3b. Değişen alan testleri + kabul komşuları (son kod bac5d9674, iki TZ)
Liste (72 dosya; ana oturum yeniden üretir):
`{ git grep -l -E "obligation-queue|obligation-input|routes/plans|routes/invoices|routes/accounts" -- 'test/*.test.mjs'; ls test/p1b-iade-taksit-253.test.mjs test/kf-guncel-kilit-253.test.mjs test/p1-*.test.mjs test/p0-kilit-artimli-253.test.mjs test/devir-p345e-matris-253.test.mjs test/devir-p4a-yaslandirma-253.test.mjs test/p1c-*.test.mjs; } | sort -u`
UTC: 797 / 797 geçti, 0 başarısız / iptal / atlanan, çıkış 0. Europe/Istanbul: 797 / 797, çıkış 0. Kanıt: docs/kanit/2026-12-18/p1c-komsu-{UTC,Europe-Istanbul}.{json,log}.
Kaynak tarayıcılar (ders 58: lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) UTC 78 / 78.
İLK KOŞUDA (145cb8883) 5 KIRMIZI — nedeni okundu, düzeltildi (bac5d9674):
- t3hiz-esdegerlik-250 H1+H2 / H3: kuyruk girdisinin fatura satırlarında yeni keptCovers / keptSplits sütunları hakemde yok → hakem programla AYNI ifadeyi okur, boş değer atlanır (P1'in heldCuts emsali; BEKLENTİ BİLEREK DEĞİŞTİ, testte yazılı).
- supheli-kuyruk-defter-250 K-1 ("kuyruğun bugünkü çıktısına alan eklenmez"), obligation-input-250 iki hakem vakası: kuyruk çıktısına her zaman eklenen avansSplit anahtarı → PROGRAM düzeltildi: alan YALNIZ bölünmüş kart varsa çıktıya girer; kayıt yoksa çıktı AYNEN (bu üç testin beklentisi DEĞİŞMEDİ).

## 4. Değişen gözlenebilir davranış (önce → sonra; ekran adıyla)

Kurgu (hücrelerin ortak düzeni): cari, 01.12.2026 fatura 900 = kart dışı; Mevcut Borç kartı 900 (3 × 300); Dönem Kilidi 31.12.2026; kilitten sonra (10.01.2027) faturaya 300 iade.
- Taksit kartı penceresi / kart listesi: Toplam 600 → **900** (kart iadeyle küçülmez, KS41-2 = B); Kalan 600 (iade İade ile Kapanan'da).
- Kart penceresi → Tahsilat 700: önce KABUL (fazlası eski borca / avansa sessizce) → sonra **RET 409**, ileti: "Tutar kartın Kalan'ını aşıyor: kartın görünen Kalan'ı 600,00 TL (kilitli dönemdeki faturaya yazılan iade ve kart seçilmeden alınan tahsilatlar kartın taksitlerini kapattı), girilen 700,00 TL, fazlası 100,00 TL; … Kalan kadar yazın; fazlasını cari tahsilatına (avans) yazın." 600 KABUL, 600,01 RET.
- Kart seçilmeden 100 TL tahsilattan sonra (KS42-1 = A): sınır 600 → **500** (550 RET, 500 KABUL, 500,01 RET).
- 'Fazlasını Avans Yaz' ile 700 (KS42-2 = A): karta görünen Kalan kadarı (600 / 500), fazlası (100 / 200) carinin avansı (öbür açık borçları en eskiden kapatır; k43-02: DA2 60, DA1 40); iade belgesi açık 0. Kartın 'Tahsil Edilen'i **700** (KS43-1 = A; önce 600 / 500).
- Kilit kalkınca (Dönem Kilidi faturanın gününün gerisine alınınca; KS42-4 = A): kart iade kaydıyla **sondan 300 küçülür** (900 → 600, t3 0) — ödenmiş 700'ün altına da (önce: kart zaten 600'dü). Kilit kısmen geri alınıp fatura hâlâ kilitliyse kart 900 kalır (k40-16 / k40-17).
- İade İPTAL (KS43-2 = A / KS44-1 = A): 'Fazlasını Avans Yaz'lı tahsilatın bölünmesi yazıldığı gibi kalır (önce: iptalde 700'ün tamamı karta yeniden dağılıyordu — k44-01 kart Kalan 200, gecikmiş 150; şimdi Kalan 300, gecikmiş 50); başka açık borç yoksa avans kuyrukta karta döner (k45-01 t3 200, Kalan 100); Tahsil Edilen 700.
- Cari Listesi (B 259 devirli): devirli dosyada kartın kendi kalanı (planOwnRemaining; yalnız yanıt alanı — onarım / göç karşılaştırması okur, ekranda görünmez) 900 → **600** (devirsizle aynı). Ekrandaki Taksitten Kalan, kart listesi ve kart penceresi iki dosyada zaten aynıydı (değişmedi).
- DEĞİŞMEYEN: kasa, cari bakiyesi, muhasebe fişi (bölünme yalnız kuyrukta; tahsilat aynı kayıtla yazılır — hücrelerde kasa ve bakiye okunuyor); sınıf dışındaki kartlar; tahsilat düzeltme (update) bugünkü kural.

## 5. Değişen dosyalar
server/lib/obligation-input.mjs (keptCovers, keptSplits okuması), server/lib/obligation-queue.mjs (sınıf kartı, bölünme, gösterim aktarımı, avansSplit), server/routes/plans.mjs (assertRoom sınırı + ileti + bölünme kaydı, splitShown, shrinkTail, trimCovers keep), server/routes/invoices.mjs (coverKeptClass / coverKeptLeft / keepSplit, retarget keptCovers, relockCovers, keptPlanIds devirli), test/p1c-kapsayan-kart-253.test.mjs (yeni), test/p1c-b259-devirli-253.test.mjs (yeni). accounts.mjs DEĞİŞMEDİ. Yasak dosyalara dokunulmadı.

## 6. B 259 devirli kart — yeniden üretim
test/p1c-b259-devirli-253.test.mjs (test/p1-devirli-253 düzeni: devirsiz sunucu + programın kendi devriyle devirli kopya, aynı işlemler).
Taban (t253-p1c-taban) UTC ve İstanbul 0/2: B1 devirli kendiKalan 90000 ≠ devirsiz 60000; B2 60000 ≠ 30000 (Taksitten Kalan, kart listesi, kart penceresi eşit). Neden: keptPlanIds canlı dosyadaki faturayla birleşiyordu, devirli kartın faturası arşivde.
Düzeltme (32fce47a2): keptPlanIds arşivdeki faturaya yazılmış işaretli etkin iadelerin arşiv başvurusundan (archive_refs, archivedCardHeld ile aynı ilişki) kartı da ekler. Yeni kod iki TZ 2/2.
Kanıt: docs/kanit/2026-12-18/p1c-b259-eski-taban-{UTC,Europe-Istanbul}.*, p1c-b259-yeni-*.

## 7. DERS 59 tablosu (hangi yanlış kod bu testi geçerdi?)
| Hücre | Ayırt ettiği yanlış yollar |
|---|---|
| K1 | kartı iadeyle küçülten (2.5.2 / KS41-2 C) → Toplam 600; sınırı Toplam − alınan (900) tutan → 700 KABUL, bakiye −100; eşit tutarı reddeden; 600,01'i kabul eden |
| K2 | kilit kısmen geri alınınca kartı küçülten → Toplam 600 (fatura hâlâ kilitli); iki bugün (15.03 / 15.04) gecikmiş 300 / 600 ile vade ayırt edilir |
| K3 / K4 | sınırı kart dışı payı saymadan (600) okuyan → 550 / 500,01 / 600 KABUL; kartı carinin bakiyesine kırpan (2.5.2) → Toplam 500, Ödenen 0, gecikmiş 400 |
| K5 | tamamını karta yazan (KS42-2 B) → t3 Ödenen 100, IA2 açık > 0; Tahsil Edilen'i kartı kapatan kısım yapan → 600 / 500; kart seçilmeden alınanı da sayan → 800 |
| K6 | kilit kalkınca küçültmeyen → Toplam 900 / Kalan 300; küçülmeyi ödenmişte durduran → Toplam 700; Tahsil Edilen 600 gösteren |
| K7 / K8 | iptalde bölünmeyi yeniden yapan → k44-01 Kalan 200, gecikmiş 150; avansı karta döndürmeyen → k45-01 Kalan 300; Tahsil Edilen'i kuyruktaki ödenen yapan → 800 |
| B1 / B2 | devirli kartta tutulan payı bilmeyen liste → +300; payı iki kez düşen → −300; iki bakiye (iadeli / tahsilatlı) ile ayırt edilir |
Ayırt edemediği: k44-01 bakiyesi (iki okumada 350 — yalnız bilgi).

## 8. Mutant tablosu (UTC; hepsi ÖLDÜ; betik docs/kanit/2026-12-18/p1c-mutant-uygula.py, kanıt p1c-mutant-*.{json,log})
| Mutant | Değişiklik | Kırmızı hücreler | Okunan neden |
|---|---|---|---|
| m1 KS41-2 → Toplam | assertRoom sınıf kuralı kapalı (sınır kartın Toplam − alınan) | K1, K2×2, K3, K4, K5, K7, K8 (8/9) | t-M1 700 "ok" ≠ "ret"; bakiye −10000 ≠ 60000 |
| m2 KS42-1 → kart dışı paysız görünen Kalan | coverKeptLeft kart dışı paranın kapattığını geri ekler | K3, K4, K5 | t-M4 / t-N1 / t-N4 "ok" ≠ "ret" |
| m3 KS42-4 ödenmişte dur | shrinkTail kesimi Toplam − ödenen ile sınırlı | K6 | KS1 toplam 70000 ≠ 60000 |
| m4a KS43-1 Tahsil Edilen = karta bağlanan | splitShown kapalı | K3, K5, K7, K8 | KM5 / KA1 / KA2 ödenen 60000 ≠ 70000 |
| m4b KS43-1 kart dışı para Tahsil Edilen değil | gösterim aktarımı kapalı | K4, K5 | KN2 ödenen 50000 ≠ 60000, taksit2 20000 ≠ 30000 |
| m5 KS44-1 avans karta dönmez | bölünmenin fazlası kuyruğa girmez | K5, K7, K8 | A1 gecikmiş 6000 ≠ 0; P1 gecikmiş 15000 ≠ 5000 |
| m6 KS43-2 iptalde bölünme yeniden | splitsOf yalnız etkin iade belgesi | K7, K8 | P1 gecikmiş 15000 ≠ 5000; KQ1 ödenen 80000 ≠ 70000 |
Not (görev metnindeki "KS43-1'de Tahsil Edilen'i karttan alınanın tamamı yap" doğru davranışın kendisi okunuyor; ters yönleri m4a / m4b olarak koşuldu). B 259'un mutantı tabanın kendisi (keptPlanIds devirsiz sorgu) — 0/2.

## 9. HIZ — eklenen okumalar (ana oturum ABBA ölçecek, ders 53)
1. Kuyruk girdisi (obligation-input COVER_CUTS, her cari kuyruğunda): faturalar sorgusuna iki CASE sütunu (keptCovers yalnız etkin satış iadesi, keptSplits her durumdaki satış iadesi — payment_json LIKE). Yeni sorgu yok; satır başına iki LIKE denetimi (satış iadesi satırlarında). SICAK YOL — ölçülmeli.
2. Kuyruk (obligation-queue): splitsOf ve keptCoverPlans faturalar üzerinde O(n) döngü (alan yoksa hemen atlar); gösterim aktarımı yalnız sınıf kartında (asıl faturanın kapatıcıları); avansSplit kartlar üzerinde O(k). Yeni sorgu yok.
3. Kart penceresi / kart listesi / Cari Listesi gösterimi (withQueue, shownTotalsOf): Set araması; toplamı yalnız avansSplit kartında taksit satırlarından. Yeni sorgu yok.
4. Cari Listesi (accounts → invoices.keptPlanIds, B 259): +1 sorgu (archive_refs src_table / field süzgeci + invoices birincil anahtar birleşimi, LIKE yalnız arşivdeki faturaya bağlı iadelerde); devirsiz dosyada tablo boş. İkinci sorgu yalnız sonuç doluysa. SICAK YOL — ölçülmeli (devirli büyük dosyada).
5. Yazma yolu (kart tahsilatı assertRoom): Mevcut Borç kartında (faturasız, coversBalance) carinin işaretli iade belgeleri tek sorgu (LIKE '%keptCovers%'); sınıftaysa o carinin kuyruğu (obligationsOf) bir kez. 'Fazlasını Avans Yaz'da +1 SELECT +1 UPDATE (keepSplit).
6. Kilit değişikliği ve açılış (invoices.relockOwnCards → relockCovers): keptCovers taşıyan satış iadeleri üzerinde tek LIKE taraması; kilit kalkmışsa kart başına shrinkTail. Sıcak yol değil.
7. İade yazımı (retarget): keptCovers payment_json'a — var olan yazımın içinde.

## 10. KULLANICIYA SORULMALI (ders 43 — kod / kâhin bu yanıta kadar kesinleşmez; uç durum)
S-P1C-1: Kilit kalkınca iade kaydıyla küçülen kapsayan Mevcut Borç kartı (KS42-4 = A), Dönem Kilidi YENİDEN faturanın gününün ilerisine alınırsa ne olur?
- A (ÖNERİ; programın şimdiki hâli): kart küçülmüş kalır (600) — kilit kalkınca yapılan kesim kalıcı kayıttır (kart hareketinde 'İade' kesimi); 2.5.2'de kart zaten iadeyle küçülüyordu, sonuç onunla aynı. Yaygın programlarda (Logo / Mikro) kesinleşmiş kart düzeltmesi kilitle geri alınmaz.
- B: kart yeniden 900'e büyür, iade yeniden 'İade ile Kapanan'a döner (kesim geri alınır).
- C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
(S-P1B2-1 ile aynı aile; kâhinde bu sıranın senaryosu yok.)

## 11. BAŞ MİMAR KARARI GEREKİYOR
- Bölünmenin kaydı iade belgesinin ödeme alanında (keptSplits; iptal edilen iadede de okunur). Okuma (bu pakette uygulandı): yeni tablo / göç gerekmesin diye (migrations.mjs yasak). Sonucu: iade belgesi SİLİNİRSE (Listeden Sil / arşiv) bölünme kaydı da gider, tahsilat bütünüyle karta dağılır → bkz. BİLİNEN SINIRLAR. Onay ya da başka yer (göçle ayrı alan) kararı.
- shrinkTail: kilit kalkınca kartı ödenmişin altına da kesen yeni küçültme yolu (KS42-4 = A'nın uygulanması); öbür küçülme yolları (iade, iptal, trimCovers, açılış onarımı) değişmedi.

## 12. SONRAKİ SÜRÜME / BİLİNEN SINIRLAR
- 'Fazlasını Avans Yaz' bölünmesi yalnız kart penceresinden yeni tahsilatta yazılır; çek / senet ile karta tahsilat ve Çöp Kutusu'ndan geri alma yollarında assertRoom sınırı uygulanır ama bölünme kaydı yazılmaz (bu yollarda tahsilat sınıra kadar karta bağlanır). Programın sayılarını yalnız 'Fazlasını Avans Yaz' + çek gibi seyrek birleşimde etkiler; kâhinde senaryo yok.
- İade belgesi silinirse bölünme kaydı kaybolur (yukarıda).
- Tahsilatın düzeltilmesi (update) bugünkü kural (görev metni).

## 13. DOĞRULANMADI
- yok (B 259 yeniden üretildi).

## 14. DENENMEYEN (ajana verilmeyenler — ana oturum / CI)
Tam `npm test`; mutabakat ve güvenilirlik testlerinin tamamı (ders 60 — komşu); kâhin ↔ program koşusu (`npm run test:kahin-cari`, `test:kahin-defter`); uçtan uca yığını; hız ölçümü; ekran yürüyüşü; Windows.

## 14b. KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
- Bütün mutabakat ve güvenilirlik testleri (para çekirdeği — ders 60; ajana verilmedi).
- Kâhin ↔ program: `npm run test:kahin-cari`, `npm run test:kahin-defter` (girdi §6'nın 41 kaydının kapanması; d78 farkları DOKUNMA (a) — program 408'de).
- Şema kapısı ve geri yükleme (ortak alana yazım: iade belgesinin ödeme alanına keptCovers / keptSplits; kilit değişikliğinde kart küçülmesi + denetim kaydı): sema-kapisi-bs7, geri yükleme testleri.
- Değişen alan (yukarıdaki git grep; 63 dosya) — ajan iki TZ koştu (3b), ana oturum tam `npm test` içinde yeniden görür.
- Ekran yürüyüşü: kart penceresi (Toplam / Tahsil Edilen / İade ile Kapanan / Kalan), 700 TL ret iletisi ve 'Fazlasını Avans Yaz' sorusu, Dönem Kilidi kaldırma → kart küçülmesi, iade iptali; Cari Listesi Taksitten Kalan.

## 15. CI listesine eklenecek
test/p1c-kapsayan-kart-253.test.mjs, test/p1c-b259-devirli-253.test.mjs (ci.yml'ye ajan dokunmadı).

## 16. Kılavuz metni önerisi (ana oturum karar verir; kılavuza dokunulmadı)
"Kilitli döneme ait faturaya iade yazıldıysa, bu faturayı içine alan Mevcut Borç kartının tutarı değişmez; kartın Kalan'ı iadeyi düşer. Kalan'dan fazla tahsilat girerseniz program sorar: Kalan kadarını karta yazıp fazlasını carinin avansı olarak kaydetmek için 'Fazlasını Avans Yaz'ı seçin."

## 17. Commit'ler (yedek dalı claude/ajan-253-p1c)
11cf22a9b test (hücreler) · 6bb351b21 ara · 15c963f36 ANA YANIT (kapsayan kart + iade iptali) · 49aa48209 Kanıt (ana yanıt) · 32fce47a2 B 259 devirli · 145cb8883 Kanıt (mutant + B 259) · 1eb546b13 rapor · bac5d9674 avansSplit koşullu + t3hiz hakemi · (bu rapor + komşu kanıtı: son commit).
Yedek dalının ucu: `git ls-remote origin claude/ajan-253-p1c`.

## 18. Ana oturumun yeniden koşacağı komutlar
- Hücreler: `TZ=UTC node --test test/p1c-kapsayan-kart-253.test.mjs test/p1c-b259-devirli-253.test.mjs` (ve `TZ=Europe/Istanbul`).
- Taban kırmızısı: `git worktree add --detach <yeni klasör> t253-p1c-taban`, iki yeni testi kopyala, aynı komut (beklenen: 1/9 ve 0/2; nedenler §2 / §6).
- Mutantlar: `python3 -I docs/kanit/2026-12-18/p1c-mutant-uygula.py <kopya kökü> <m1|m2|m3|m4a|m4b|m5|m6>` sonra hücre testi (her biri kırmızı; §8).
- Komşular: §3b listesi.

## 19. Ekran görüntüleri
Yok (ekran yürüyüşü ana oturumda — görev metni).
