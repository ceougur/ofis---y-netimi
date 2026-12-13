ANA YANIT HAZIR: e1dbfa8e3 (13:09 UTC)

# 2.5.3 P4a raporu: devirli Alacak Yaşlandırma devirsizle aynı (B 235, B 236, B 228)

Bu iş kullanıcı kararını uygular: F-4 = A (BM-SORU-46, 11.12.2026 19:56 UTC, AYNEN: "önerilerinin hepsini uygun"). Karara giren maddeler S-BRLD-1 = A ve S-BRLD-2 = A; ikisi de yeniden sorulmadı ve değiştirilmedi.

Çalışma 13.12 13:09 UTC'de kullanım sınırı nedeniyle durdu. 17:01 UTC'de sürdü. Arada yarım kalan geçici deney (aşağıda "İkinci devir bulgusu") yeniden kuruldu ve kalıcı teste alındı.

Kod commit'leri ve gönderildikleri yedek dalı:
- e1dbfa8e3: düzeltme ve testler.
- 72d63bfe8: Devri Yenile, Devir Raporu ve ikinci devir testleri; D2 vadesi.
- Kanıt commit'leri ayrıca var (aşağıda).

## 1. Davranış değişiklikleri (önce → sonra)

**B 235 / S-BRLD-1 (belge günü esas).** K'de açık kalan alıştan iade, devirsiz dosyada da belge gününden dilimlenir.
- Örnek: 16.12.2026 tarihli açık alıştan iade, 120 TL. Rapor günü 05.01.2027.
  - Önce: devirsiz dosyada 'Vadesi Gelmemiş' 120, devirli dosyada '1–30 Gün' 120.
  - Sonra: iki dosyada da '1–30 Gün' 120.
- Açık tutar programın kendi borç sırasından gelir. Asıl faturasıyla netleşmiş, yani kapanmış iade hareket sayılmaz; o cari bugünkü gibi kalır (T2: 31–60, eski = yeni).
- İkinci veri (T3): avans 300 (15.11) ile açık iade 100 (18.12).
  - Önce: devirsiz 31–60 400.
  - Sonra: 1–30 100 ve 31–60 300, devirli de aynı.
- Değişmeyenler (testte tutuluyor):
  - satış faturası (M1 31–60 500);
  - satıştan iade (M2 61–90 700);
  - Borç Yaz ve tahsilat (M3 90+ 300).

**B 236 / S-BRLD-2 (şüpheli satır kalemlere bölünür).** Şüpheli devir satırı kalemlere bölünür: devirde, Devri Yenile'de ve Devir Raporu'nda.
- Girdinin örneği (D1): 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500.
  - Önce, devirli: 90+ 1.500 / 31–60 500.
  - Sonra: 90+ 1.000 / 31–60 1.000, devirsizle aynı.
- Bölüşüm sırası seçilmedi. Her kalemin payı programın kendi borç sırasından gelir: kuyruğun `item.doubtful` dağılımı (holdDoubtful). Parça kalemin günüyle yazılır: faturada vade, faturasızda hareket günü, önceki devrin parçasında Vade Tarihi.
- Veri tabanında `devir-<yıl>-supheli-<kayıt>` satırı `:1f` / `:2k` gibi eklerle birden çok satıra ayrılır. Her parçanın günü Vade Tarihi'ndedir.
- Not metni: "Devir: Şüpheli Alacak (Kayıt 10.12.2026 · Kalem 20.08.2026)". Tek parçada not bugünkü gibi.
- Göç yok; şema değişmedi.

**B 228 (UX-7).** Faturalı şüphelinin kalem parçası (ek `k`) 'Faturasız Alacak' sütununa girmez.
- Önce, devirli: D2 1.500, D3 1.400; 252 testinde S2 '600,00 TL'.
- Sonra: boş ya da 0, devirsiz gibi. Madde 2'yle birlikte kapandı ve ayrı testle gösterildi.

**Devir Raporu.** "Şüpheli Alacak" satırının adına kırılım eklenir; tutar sütunları ve toplam AYNEN.
- Örnek: "… — Karşılık 0,00 TL — Kalemler: 1.000,00 TL (20.08.2026), 500,00 TL (20.11.2026)".

**Değişmeyenler.**
- Yevmiye ve Mizan: 120 = 4.100, 128 = 4.400; 129 yok. Eski = yeni, devirli = devirsiz.
- Cari bakiye, gecikmiş, Toplam ve şüpheli tutarı.
- DEVİR NEDEN DURDU iletileri: hiçbir ileti metni değişmedi.

**Nakit Akış Projeksiyonu.** Projeksiyon `reconcileReceivables`'ı kullanıyor (overview.mjs `unbilledFlows`, `doubtfulInBalance: false`).
- Açık alıştan iade orada da belge günü dayanağıyla okunur (devirsiz = devirli).
- Şüpheli parçaları orada bugünkü gibi faturasız harekettir.

## 2. Değişen dosyalar

İzinli alan:
- `server/lib/receivable-aging.mjs`
  - Yeni `openPurchaseReturns`: açık alıştan iade tutarını programın borç sırasından okur.
  - Kalem parçası (`:Nk`) kalem olarak okunur.
  - Yeni seçenek `doubtfulInBalance`.
- `server/lib/devir/apply.mjs`: parça başına bir satır yazar; parça yoksa eski tek satır.
- `server/lib/devir/report.mjs`: kırılım metni.

İzin listesinde olmayan ama yasak da olmayan dosyalar (BAŞ MİMAR'ın gözü):
- `server/lib/devir/plan.mjs`
  - `DOUBTFUL_PIECE_LINE`, `doubtfulShares`, `doubtfulPieces`.
  - Parçalar `newYear.supheli[].parcalar` içinde. `vade` (asilGun) korundu.
  - Bölmenin planda yapılması gerekiyordu: apply / renew / report planı okur.
- `server/lib/general-ledger.mjs`: şüpheli devir kimlik kalıbı parça ekini tanır. Parça cari açılış netinden dışarıda kalır ve kayıt kimliği doğru ayrıştırılır. Yapılmasa: 128 açılışı / Mizan bozulurdu.
- `server/lib/obligation-input.mjs`: `devirDoubtfulOf` parça ekini kayıt kimliğinden ayırır. Yapılmasa: parça kaydın gününe bağlanmaz, kuyruk bozulur.
- `server/routes/overview.mjs`: `doubtfulInBalance: false`. Nakit Akış bakiyeden açık şüpheliyi düşüyor; parça orada eskisi gibi hareket.
- `server/lib/devir/renew.mjs` değişmedi: plan ve `writeOpenings` üzerinden aynı bölmeyi kullanıyor; Yenile testi yeşil.

Testler:
- `test/devir-p4a-yaslandirma-253.test.mjs` (YENİ): 3 bölüm, 11 test.
- `test/birlesik-d-ktb-supheli-252.test.mjs` (GÜNCELLENDİ, ders 28; 6 test).
  - 2.5.2'nin BİLİNEN SINIRI (90+ 1.500 / 31–60 500) kullanıcı kararıyla kalktı; beklenti 90+ 1.000 / 31–60 1.000 ve tam satır eşitliği.
  - 'Faturasız Alacak' sütunu artık karşılaştırmada (B 228).

Yasak dosyaların hiçbirine dokunulmadı.

## 3. Madde tablosu

| Madde | Karar | Yapılan | Kanıt (test) |
|---|---|---|---|
| B 235 | S-BRLD-1 = A | Açık alıştan iade devirsizde belge gününden; kapanmış iade aynen | p4a 'devirsiz dosya elle yazılmış dilimlerde' (T1 / T2 / T3) |
| B 236 | S-BRLD-2 = A | Şüpheli satırı kalemlere (devir, Yenile, Rapor) | p4a 'devirli … BİREBİR', 'veri tabanı … bölünmüş', 'Devir Raporu', 'Devri Yenile', 'ikinci devir'; 252 ikinci bölüm |
| B 228 | (B 236 ile) | Faturalı şüpheli parçası 'Faturasız'da yok | p4a 'madde 3 (B 228)'; 252 ilk bölüm (S2) |

## 4. Eski kod kırmızısı ve yeni kod yeşili

Yeni kod iki dosyada (p4a + 252) 17/17 GEÇTİ: hem UTC hem Europe/Istanbul.
- Komut: `kanit.mjs kos p4a-son-<TZ>`, commit 72d63bf.
- Kanıt: `docs/kanit/2026-12-13/p4a-son-UTC.*` ve `p4a-son-Europe-Istanbul.*`.

Eski kodda (t253-p2-brl, ayrı kopya `git worktree add --detach`, yalnız yeni test dosyaları kopyalandı) 17 testin 4'ü geçti, 13'ü KIRMIZI. Bu iki TZ'de de aynı. Kanıt: `p4a-eski-son-t253-p2-brl-UTC.log` ve `-Europe-Istanbul.log`. Okunan nedenler:

| Test | Eski kod nedeni |
|---|---|
| devirsiz dilimler | T1 'Vadesi Gelmemiş' 12.000 kuruş (beklenen 1–30). T3 31–60 400. |
| devirli (iki seçenek) | "D1 Şüpheli İki Borç dilimleri": 31–60 500, 90+ 1.500 (beklenen 1.000 / 1.000). |
| madde 3 (B 228) | D2 / D3 'Faturasız' 150.000 / 140.000 kuruş (beklenen 0). 252 ilk bölüm: S2 '600,00 TL' (beklenen boş). |
| veri tabanı | D1 tek satır 1.500 (beklenen `:1f` 1.000 + `:2f` 500). |
| K sonrası tahsilat | T1 devirsiz ↔ devirli farkı. |
| Devir Raporu / Yenile | Kırılım yok; tek satır. |
| ikinci devir (yıl 3) | Tek satır. |
| 252 ikinci bölüm | Tek satır 1.500, 90+ 1.500. |

Eski kodda geçen 4 test kırmızı olmamalıydı ve olmadı:
- Mizan 120 / 128 / 129 (sayılar değişmedi).
- 252'nin iki devirsiz eş testi.
- 'ikinci devir durmaz' (dönem sonucu sıfır veride).

Yeni kodda değişen alanın testleri yeşil: aging, iade, şüpheli, devir, Mizan / defter, Nakit Akış komşuları.
- 78 dosya, 1.008/1.008, UTC (`p4a-alan-utc.*`).
- Bu koşu e1dbfa8e3 içeriğiyle yapıldı (test dosyasının sonraki eklemeleri öncesinde). Son hâl yalnız p4a + 252 ile iki TZ'de koşuldu.

Kaynak tarayıcılar (ders 58) 78/78 GEÇTİ (`p4a-tarayicilar.*`): lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci.

## 5. Kabul sayıları

Rapor günü 05.01.2027. Sütunlar: Vadesi Gelmemiş / 1–30 / 31–60 / 61–90 / 90+ / Faturasız / Şüpheli / Toplam. Değerler elle yazıldı; devirsiz = borç-alacak devri = yalnız bakiye devri.

| Cari | VG | 1–30 | 31–60 | 61–90 | 90+ | Faturasız | Şüpheli | Toplam |
|---|---|---|---|---|---|---|---|---|
| T1 iade (peşin alış, açık iade 16.12) | 0 | 120 | 0 | 0 | 0 | 120 | 0 | 120 |
| T2 kapanmış iade (ödeme 20.11) | 0 | 0 | 200 | 0 | 0 | 200 | 0 | 200 |
| T3 avans 15.11 + açık iade 18.12 | 0 | 100 | 300 | 0 | 0 | 400 | 0 | 400 |
| M1 satış (vade 20.11) | 0 | 0 | 500 | 0 | 0 | 0 | 0 | 500 |
| M2 satış 10.10 − satıştan iade | 0 | 0 | 0 | 700 | 0 | 0 | 0 | 700 |
| M3 Borç Yaz 01.09 − tahsilat | 0 | 0 | 0 | 0 | 300 | 300 | 0 | 300 |
| D1 Borç Yaz 20.08 + 20.11, şüpheli 1.500 | 0 | 0 | 1.000 | 0 | 1.000 | 2.000 | 1.500 | 2.000 |
| D2 fatura 20.08 + fatura 01.11 (vade 20.11), şüpheli 1.500 | 0 | 0 | 1.000 | 0 | 1.000 | 0 | 1.500 | 2.000 |
| D3 üç fatura 15.07 / 20.10 / 25.11, şüpheli 1.400 | 0 | 0 | 1.000 | 1.000 | 1.000 | 0 | 1.400 | 3.000 |

- **Özet ve cari kartı:** bakiye ve gecikmiş iki dosyada birebir.
- **Mizan 2027:** 120 = 4.100, 128 = 4.400, 129 yok. Devirsiz = iki devirli = eski kod.
- **K sonrası (03.01.2027) D3 bağsız tahsilat 300:** D3 31–60 1.000 / 61–90 1.000 / 90+ 700, Şüpheli 1.100, Toplam 2.700. Üç dosyada bütün satırlar ve özet birebir.
- **Devir Raporu (ilk devir):**
  - D1 "Kalemler: 1.000,00 TL (20.08.2026), 500,00 TL (20.11.2026)".
  - D2 aynı.
  - D3 "Kalemler: 1.000,00 TL (15.07.2026), 400,00 TL (20.10.2026)".
  - Bunlar veri tabanındaki parçalarla aynı.
- **Devri Yenile:** oturumda D1'e Aralık tahsilatı 200 (20.12.2026) girildi; devirsiz eşte aynı tahsilat devirden önce.
  - Yenilenmiş parçalar 800 (20.08) + 500 (20.11); ilk devrin parçaları kalmadı.
  - D1 devirsiz = devirli: 31–60 1.000 / 90+ 800, Şüpheli 1.300.
  - Yenilenmiş Devir Raporu "Kalemler: 800,00 TL (20.08.2026), 500,00 TL (20.11.2026)".
  - Bütün cariler ve özet birebir.
- **İkinci devir** (31.12.2027, bugün 05.01.2028; 2026 dönem sonucu sıfır olan veri — §9'daki bulgu):
  - Devir DURMADI.
  - Yıl 3'te şüpheli parçaları: D1 1.000 (2026-08-20) + 500 (2026-11-20); D3 1.000 (2026-07-15) + 400 (2026-10-20). Kırılım taşındı.
  - Yaşlandırma ve özet devirsiz eşle birebir.
- **2.5.2 ile devredilmiş dosya yeni kodla** (v2.5.2 ayrı kopya; aynı veri; programın v2.5.2 koduyla devir): ÇÖKMEDİ.
  - Mizan 120 / 128 devirsiz = devirli.
  - Kart bakiye ve gecikmiş birebir.
  - Her caride Toplam ve Şüpheli eşit; dilimlerin toplamı Toplam'a eşit.
  - D1 / D2 / D3 dilimleri 2.5.2 hâlinde kalır (tek eksiz satır, faturasız okunur). D1 90+ 1.500 / 31–60 500. D2 Faturasız 1.500.
  - Kırılım için o yılın Devri Yenile'si gerekir (bkz. §10).
  - Bu tek seferlik denetim; kalıcı test değil (v2.5.2 kopyası ister). Kanıt: `p4a-v252-*`.

## 6. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)

| Yanlış yol | D1 (90+ / 31–60) | D3 (90+ / 61–90 / 31–60) | Başka ayırt edici | Sonuç |
|---|---|---|---|---|
| DOĞRU (program payı) | 1.000 / 1.000 | 1.000 / 1.000 / 1.000 | — | yeşil |
| En eski kaleme yığma (2.5.2; mutant M2) | 1.500 / 500 | 1.400 / 600 / 1.000 | D2 Faturasız 1.500 | KIRMIZI (12 test) |
| En yeni kaleme yığma (M1b) | 500 / 1.500 | 0 / 1.000 / 2.000 | — | KIRMIZI (9) |
| Orantılı (M3b) | 750 / 1.250 | 466,67 / 1.066,67 / 1.466,66 | — | KIRMIZI (9) |
| Kalem payının günü belge günü, vade değil (M4) | — | — | D2 500 parçası 01.11 → 61–90 | KIRMIZI (8) |
| İadeyi rapor gününe bırakan (eski) | — | — | T1 VG 120 | KIRMIZI |
| İadeyi tam tutarıyla belge gününe koyan (kapanmış iade dahil) | — | — | T2 1–30 (beklenen 31–60) | KIRMIZI (geliştirmede görüldü) |
| İadeyi tedarikçinin ödeme gününe bırakan | — | — | T3 31–60 400 | KIRMIZI |
| Alış iadesi yerine satıştan iadeyi okuyan (M5) | — | — | T1 VG 120 | KIRMIZI (5) |
| Kalem payını faturasız sayan | — | — | D2 / D3 Faturasız 1.500 / 1.400 | KIRMIZI (eski kod) |

Her yanlış yol en az bir sayıda farklı çıkıyor.

## 7. Mutant tablosu

Mutantlar yeni kodda, `test/devir-p4a-yaslandirma-253` ve `test/birlesik-d-ktb-supheli-252` üzerinde (17 test, UTC). Betik `docs/kanit/2026-12-13/p4a-mutant-uygula.py.txt`; günlükler `p4a-mutant-*.log`.

| Mutant | Ne değişti | Sonuç |
|---|---|---|
| M1 | Payların sıralaması ters (gün ↓) | 3 kırmızı (veri tabanı parça sırası, Rapor, yıl 3). Yaşlandırma yeşil — bkz. not. |
| M1b | Program payı yok sayılır, kalan açık kalemlere EN YENİDEN | 9 kırmızı — ÖLDÜ |
| M2 | Bölme yok: tek satır en eski günle (2.5.2) | 12 kırmızı — ÖLDÜ |
| M3 | Paylar arasında orantılı (program payları üstünde) | 0 kırmızı — YAŞADI, eşdeğer (not) |
| M3b | Program payı yok sayılır, açık kalemlere ORANTILI | 9 kırmızı — ÖLDÜ |
| M4 | Dilim günü: kalem payında vade yerine belge günü | 8 kırmızı — ÖLDÜ |
| M5 | Alış iadesi ↔ satıştan iade | 5 kırmızı — ÖLDÜ |

Not (M1 / M3): bunlar programın kendi pay dağılımının ÜSTÜNDE sıra / oran değiştiriyor.
- Carinin tek şüpheli kaydı varsa kaydın kalanı paylar toplamına eşittir. Bu durumda her pay tam tüketilir ve gün başına tutar aynı çıkar; yaşlandırma değişmez, yalnız parça kimliği / sırası değişir.
- "Bölme sırası" kodda SEÇİLMİYOR; programın kuyruğundan geliyor. Gerçek yanlış yollar M1b, M2 ve M3b; üçü de öldü.
- Aynı carinin birden çok şüpheli kaydında da gün başına tutar aynı kalır: yalnız hangi parçanın hangi kayda yazıldığı değişir. Bunu ayırt eden test yok (§10, SONRAKİ SÜRÜME).

## 8. KOMŞU LİSTESİ

`git grep` ile toplandı; tam komşu taraması yapılmadı (görev gereği).
- `reconcileReceivables` kullananlar:
  - `server/routes/report-center.mjs:2081` (Alacak Yaşlandırma; P4b / P6a / P10 / GÖ-1'in dosyası, DOKUNULMADI);
  - `server/routes/overview.mjs:448` (Nakit Akış Projeksiyonu).
- Şüpheli devir kimliği okuyanlar:
  - `server/lib/general-ledger.mjs` (düzeltildi);
  - `server/lib/obligation-input.mjs` `devirDoubtfulOf` (düzeltildi);
  - `server/lib/devir/renew.mjs` (kayıt kimliğiyle, `doubtful_receivables` tablosundan; parçaya bağlı değil);
  - `server/lib/devir/plan.mjs`.
- Mobil özet: `server/lib/mobile.mjs`'te 'alacak-yaslandirma' listede. Mobil özet ölçümü 2.4.7 kuralıyla yinelenmeli (ana oturum).
- Kâhin tarafı (açılmadı): `test/bagimsiz/**` şüpheli senaryoları (s204a/b kalem kalem, s50 devir) ve `test/mutabakat/motor.mjs`. Parça kimlikleri ve ek ekstre satırları kâhin ↔ program adımında görülebilir. Ana oturum `npm run test:kahin-cari` ve `npm run test:kahin-defter` koşmalı.
- Komşu testler: koşulan 78 dosya `/root/destek-ortam/p4a/alan-listesi.txt`'te. Ders 60 gereği mutabakat / güvenilirlik testleri bu listeye girmedi; görev bunları yasakladı. Ana oturum koşmalı.

## 9. KULLANICIYA SORULMALI

**İKİNCİ DEVİR, 2026'da dönem kârı / zararı olan dosyada DURUYOR.** P4a dışı; eski kodda (t253-p2-brl) da aynı.
- Durma iletisi: "Devir Denetimi Tutmadı — … arşivin dönem kârı / zararı beklenenden farklı çıktı. Fark: Arşivde 590 / 591 Dönem Net Kârı / Zararı: beklenen 0,00 TL, bulunan alacak yönünde 6.320,00 TL … bu bir program hatasıdır".
- Yeniden üretme: P4a verisi → ilk devir → Devri Yenile → ikinci devir (31.12.2027, bugün 05.01.2028).
  - Kanıt (yeni kod): `docs/kanit/2026-12-13/p4a-ikinci-devir-durma-yeni-kod.log`.
  - Eski kodda aynı ileti: `docs/kanit/2026-12-13/p4a-ikinci-devir-durma-eski-kod.log`.
- Aynı veriden dönem sonucu sıfırlanınca ikinci devir geçiyor (kalıcı testte).
- Kök neden (DOĞRULANMADI): ilk devrin 590'a koyduğu 2026 kârı, 2027 yıl sonunda arşivin 590 / 591 denetiminde "bu yılın sonucu" sayılıyor. 590 → 570 aktarımı bekleniyor olabilir.
- Depoda gerçek bir ikinci devir (2027 kesimi) yapan test YOK; mevcut testler arşivi benzetimle kuruyor.
- Bu bir para / defter kuralı (ders 43). Önerim: ayrı pakette, kâhinle. Seçenekler:
  - (a) yeni yıl açılışında önceki yıl sonucu 570 / 580'e;
  - (b) arşiv denetimi açılıştan gelen 590'ı ayırsın;
  - "Uç durum böyle kalsın (BİLİNEN SINIR)" seçeneği UYGUN DEĞİL: her kârlı şirkette ikinci yıl devri durur.
- Yalnız Yenile'siz ikinci devirde de durduğu ayrıca DOĞRULANMADI; geçici deney 600 sn'de takıldı ve kesildi.

## 10. BAŞ MİMAR KARARI GEREKİYOR

1. İzin listesi dışında ama yasak olmayan dört dosyaya dokunuldu: `plan.mjs`, `general-ledger.mjs`, `obligation-input.mjs`, `overview.mjs` (§2). Bölmenin planda olması ve kimlik kalıbının iki okuyucuya öğretilmesi şarttı; yoksa Mizan ve kuyruk bozuluyordu.
2. Nakit Akış Projeksiyonu'nda açık alıştan iade artık belge günü dayanağıyla okunuyor. Davranış değişikliği: devirsiz = devirli, devirsizde iade artık 'bugün'e düşmüyor. Kabul mü?
3. 2.5.2 ile devredilmiş dosyalarda kırılım ancak o yılın Devri Yenile'siyle gelir; tek satır faturasız okunur ve B 228 o dosyada sürer. Göç yapılmadı (görev: göç gerekirse DUR). Kullanıcıya duyurulsun mu, yoksa sürüm notunda "Devri Yenile ile düzelir" mi?

## 11. SONRAKİ SÜRÜME

- Aynı carinin birden çok şüpheli kaydında parçaların kayıtlara dağılımı kayıt gün sırasıyla yapılıyor (holdDoubtful kayıt başına dağılımına yaklaşık). Gün başına tutar doğru; kayıt kimliği ayrımı test edilmedi.
- Taksit kartı (plan) + şüpheli devir parçası durumu testsiz (`kalem` = k olarak işaretlenir).
- Yıl 2'de açılmış bir şüphelinin, taşınan `kalem-line` kaleminde yıl 3 günü `item.date`. Bu önceden var olan kural, değiştirilmedi.
- Nakit Akış'ta kalem parçası hareket olarak kalıyor. Görünen sayı değişmiyor; tutarlılık için ileride parça atlanabilir.
- Hız: `openPurchaseReturns`, açık alıştan iadesi olan her borçlu cari için o carinin kuyruğunu kurar (ders 47). İadesi olmayan dosyada ek okuma yok. Ana oturum büyük veride Alacak Yaşlandırma ve Nakit Akış'ı önce / sonra ölçmeli (ders 53); ölçüm yapılmadı (görev gereği).

## 12. DOĞRULANMADI

- İkinci devir durma bulgusunun kök nedeni (§9).
- Ekran: yalnız sunucu değişti, ekran dosyası değişmedi; ekran görüntüsü alınmadı. Alacak Yaşlandırma ve Devir Raporu ekranı ana oturumun ekran yürüyüşünde okunmalı: kırılım metni uzun satır olabilir, PDF / Excel'de de.

## 13. DENENMEYEN

- Windows / Node 24: CI'de görülecek.
- Tam `npm test`, e2e, mutabakat / güvenilirlik, kâhin karşılaştırması, hız ölçümü: görev gereği.
- Europe/Istanbul'da 78 dosyalık komşu koşusu: yalnız UTC.
- 2.5.2 dosyasında Devri Yenile.
- İki şirket.
- Döviz.
- Karşılık ayrılmış (129) şüpheli: verideki karşılık 0.

## 14. CI listesine eklenecek

Gerek yok. `npm test` `test/**/*.test.mjs` desenini koşuyor; yeni dosya kendiliğinden girer. ci-kapi-listesi testi yeşil.

## 15. Kılavuz önerisi

Kılavuza dokunulmadı. Alacak Yaşlandırma bölümüne önerilen metin:

"Açık kalan alıştan iade, iade belgesinin tarihine göre yaşlandırılır. Yıl sonu devrinden sonra şüpheli alacak, yeni yılda da ait olduğu fatura ya da borç kayıtlarının tarihleriyle görünür; Devir Raporu'nda şüpheli satırının yanında bu kalemler yazar."

## 16. Commit'ler (yedek dalı `claude/ajan-253-p4a`)

- e1dbfa8e3: düzeltme ve testler (ANA YANIT).
- 7007acebf: Kanıt — iki TZ yeşil, eski kod kırmızı, rapor taslağı.
- 72d63bfe8: Devir Raporu, Yenile ve ikinci devir testleri; D2 vadesi.
- (bu commit): Kanıt — son koşular, mutantlar, v2.5.2 açılışı, tarayıcılar ve rapor.

## 17. Ana oturumun yeniden koşacağı komutlar

```
TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p4a-dogrula-utc -- node --test test/devir-p4a-yaslandirma-253.test.mjs test/birlesik-d-ktb-supheli-252.test.mjs
TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p4a-dogrula-ist -- node --test test/devir-p4a-yaslandirma-253.test.mjs test/birlesik-d-ktb-supheli-252.test.mjs
```

- Eski kod kırmızısı: `git worktree add --detach <kopya> t253-p2-brl`, iki test dosyasını kopyala, aynı komut. Beklenen: 17 testin 13'ü kırmızı (§4).
- Kâhin adımları: `npm run test:kahin-cari`, `npm run test:kahin-defter`.
- Hız: Alacak Yaşlandırma ve Nakit Akış, 100 binlik veride önce / sonra.
