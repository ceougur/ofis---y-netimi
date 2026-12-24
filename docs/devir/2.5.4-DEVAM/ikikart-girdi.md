# 2.5.4 `ikikart` paketi — iş emri: iki taksit kartlı müşteride devirden sonra kartların payı (BM-254-IKI-KART; ana oturum küçük örnekle üretti)

Taban `t254-birlesik4`: 2.5.3 + 2.5.4'ün ilk dalgası + para taslakları (devir iadesi, eksi kasa, şüpheli fatura, kart ailesi, tahsilat formu). Onların davranışı değişmez. K = devrin kesim günü (31.12).

## 1 KARAR (kullanıcı; yeniden tartışılmaz)
- S-KD3-3 = a: devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR. Yeni para kuralı YOK; bu paket yalnız devrin kaybettiği bilgiyi taşır.
- Yıl sonunda alışla satışın netleşmesi (S-K4B2-4 = A, S-KS35-6 = A) KARARLI tasarımdır, değişmez.

## 2 BUGÜN NASIL (2.5.3'te de var; betik: `/root/destek-ortam/ana-yk/para254-tmp/ik/ikikart.mjs`, `KOD=<ağaç>` ile koşulur, yalnız oku)
01.12 satış 900 = 3 × 300 (kart A; vade 01.02, 01.03, 01.04) → 05.12 bağsız tahsilat 600 → 20.12 satış 600 = 2 × 300 (kart B; vade 15.01, 15.02) → 05.01'de devir.

| | 20.01.2027 | 20.02.2027 |
|---|---|---|
| devirsiz | A kalan 300 (0 / 0 / 300), B kalan 600; gecikmiş **300** | gecikmiş **600** |
| devirli (yanlış) | A kalan 600 (0 / 300 / 300), B kalan 300 (0 / 300); gecikmiş **0** | gecikmiş **300** |

Bakiye iki dosyada da 900. Ödeme iki karttan SONRA alınmışsa fark yok; kart + açık faturada fark yok (açık fatura K'deki kalanıyla kendi kalemini taşır).

## 3 NEDEN
Devirsiz dosyada 600, alındığı gün ortada olan tek kartı (A) kapattı. Devir kartların borcunu tek 'Devir Bakiyesi' satırında taşır; yeni yılda `withDevir` (`server/lib/obligation-queue.mjs`, 2. madde) bu net satırı bütün kartların K'de açık taksitlerine EN GEÇ vadeden geriye dağıtır: ödemenin hangi karta gittiği bilinmez, bütün kartlar bir arada 'en eski vade ödendi' sayılır. Oysa doğru dağılım devir sırasında bellidir: plan her taksitin K'de borç sırasında kalanını zaten hesaplar (`plan-reader.mjs` `card.installments[].remainingMinor` → `plan.newYear.kartlar[].taksitler[].kalanMinor`), dosyaya yazılmaz.

## 4 YAPILACAK
1. **Yaz:** devir, CARİLİ kartın K'de borç sırasında kalan payını (taksitlerin kalanı + taksitlere bölünmemiş kalan; şüpheliye alınmış pay HARİÇ — net satırda o pay yok) kartın var olan `plans.devir_open_minor` alanına yazar (`apply.mjs` 5. adım `markPlan`; plan alanı ör. `kartlar[].siraPayiMinor`). CARİSİZ kartta alan bugünkü anlamıyla kalır (toplam − tahsilat; Ana Defter'in 127 açılışı onu okur: `ledger-opening.mjs`, `ledger.mjs`). ŞEMA DEĞİŞMEZ, göç yok.
2. **Taşı:** kartın defter satırı (`server/lib/accounts.mjs` kart satırı: `devirTotal`, `devirPaid` yanında) payı da taşır. Kart satırını yükleyen HER yol aynı alanı okur (cari kartı, `waFacts`, liste / rapor toplu yükleyicisi `account-lines.mjs`, mobil özet): unutulan yol hata vermeden eski dağılımı gösterir.
3. **Oku:** `withDevir`'de tutulan net aynı sırayla (en geç vadeden geriye) dağıtılır ama önce her kart EN ÇOK kendi payı kadar tutar; artan net kalırsa (pay yetmedi) kalan, bugünkü sırayla dağıtılır. Üst sınır değişmez: `min(net, açık taksit toplamı)`.
   - Böylece 2.5.2 / 2.5.3 ile devredilmiş dosyada (alanda kartın kendi kalanı yazılı; pay hiç bağlamaz) sonuç BAYT BAYT bugünkü kalır; bu dosya Devri Yenile ile yeniden yazılınca düzelir.
   - Kart içi kural değişmez: ödenen en eski vade, tutulan en yeni vade.
4. Şüpheli parçanın karta eşlenmesi (2b) aynı kodla sürer; yalnız 'K'de tutulmayan pay' artık kart kart doğrudur.
5. Kartın, Devir Raporu'nun ve ön izlemenin YAZISI değişmez.

6. TASLAK (ana oturum, 17.40 UTC): `ikikart-taslak.patch` (bu belgenin yanında; `git apply --check` ile tabana oturur) bu tasarımın en dar hâlidir; ana oturum atılacak bir kopyada denedi, aşağıdaki hücrelerin ikizi tuttu (I7 / I7b'nin görünümü ve ikinci devir dahil). Onu BAŞLANGIÇ al, körü körüne alma: temiz koda çevir (adlar, tek yardımcı, tekrar eden okuma, kısa yorum + karar numarası), unutulan okuyan yol var mı bak, bozan veri ara. Yanlış bulursan nedeniyle yaz.

## 5 DOKUNULMAZ
Bakiye, Kasa, Ana Defter, 519; devirsiz dosyada tek bir sayı; tek kartlı müşterinin bütün sayıları; yıl sonu netleşmesi; kart ailesi (`trimCovers`, `runQueue`, kilit); `renew.mjs`'in çakışma ve bağ kuralları (alan orada zaten `DEVIR_TOUCHED`'ta, `taksit-kalan` denetiminde).

## 6 KABUL HÜCRELERİ (kâhin: aynı kayıtların DEVİRSİZ ikizi + elle sayı; 20.01 ve 20.02'de okunur: bakiye, gecikmiş, her kartın toplam / kalan / taksitleri, Açık Faturalar, Alacak Yaşlandırma, Taksitler listesi)
| No | Veri | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| I1 | bölüm 2 | A 300, B 600; gecikmiş 300 → 600 | bugünkü |
| I2 | elle açılmış iki kart, aynı tutarlar | aynısı | yalnız faturalı kartı ele alan |
| I3 | ödeme iki karttan SONRA (25.12) | A 600, B 300; gecikmiş 0 → 300 (bugünkü) | 'ilk kart önce' diyen |
| I4 | tahsilat 450 (05.12) | A 450 (0 / 150 / 300), B 600 | tam taksit varsayan |
| I5 | üç kart; ödeme ikinci ile üçüncü arasında | elle + ikiz | iki kartla sınırlı |
| I6 | I1 + 10.01'de bağsız 300 | B'nin 15.01'i kapanır: A 300, B 300, gecikmiş 0 | payı yeni yıl parasına da uygulayan |
| I7 | I1 + devirden SONRA A'dan 300 iade; I7b: B'den; I7c: iade devirden ÖNCE ama Ocak tarihli | bakiye, gecikmiş, kartların KALANI ve raporlar ikiz (I7: A 0, B 600, gecikmiş 300 → 600; I7b: A 300, B 300, gecikmiş 0 → 300). I7 / I7b'de kartın TOPLAMI devirli dosyada küçülmez (900 / 600 kalır, devirsizde 600 / 300) — bugünkü görünüm, bu paketin konusu değil | payı iadeyle küçültmeyen |
| I8 | K'den önce B'nin 300'ü Şüpheliye Al; I8b: A'nın | ikiz (şüpheli dahil) | şüpheliyi paya katan |
| I9 | kart A + Mevcut Borcu Taksitlendir kartı; I9b: 'Borçta Kalsın' ile kapanmış kart + kart B | ikiz | — |
| I10 | yeni yılda A'nın taksitleri aynı toplamla yeniden dağıtılır | A'nın kalanı 300 kalır | payı taksit kimliğine bağlayan |
| I11 | I1 + 15.12 alış faturası 400 (vade 05.01) | bakiye 500; netleşme durur (alış Açık Faturalar'da yok — kararlı tasarım), kalan 500'ün KARTLARA dağılımı artık doğru: A 0, B 500 (200 / 300), gecikmiş 200 → 500 (devirsizle aynı; bugün A 500, B 0, gecikmiş 0) | netleşmeyi değiştiren; payı netin önüne geçiren |
| I12 | v2.5.3 ile devredilmiş I1 dosyası yeni kodla açılır | 2.5.3'ün gösterdiğiyle AYNI; düzeltmesiz Devri Yenile'den sonra I1'in doğru sayıları; ikinci yenilemede aynen | eski alanı yeni anlamla okuyan |
| I13 | I1'in dosyası bir yıl sonra (31.12.2027) YENİDEN devredilir | ikiz | payı yalnız ilk devirde yazan |
| I14 | carisiz iki kart | Ana Defter 127 ve 519 bugünküyle aynı | alanın anlamını herkeste değiştiren |
Tarama: rastgele 300+ müşteri (1–3 kart, 0–2 açık fatura, ödemeler kartlardan önce / arada / sonra, Ocak kayıtları), devirli ↔ devirsiz: eski kodda kaç müşteri farklı, yeni kodda kaç; eskide eşit olup yenide farklı olan (GERİLEME) = 0. Kalan her farkın nedeni raporda (kararlı netleşme mi, başka mı). Tohum yazılır. İki tuzak: aynı güne düşen iki kayıtta saat İLERLEMELİ (saat her adımda aynı ana dönerse yazım sırası rastgele olur, ikizin kendisi koşudan koşuya değişir); rapor yanıtı ilk 200 satırı verir → cari süzgeciyle ya da küçük kümeyle oku.
Her hücrede Mutabakat Testi yeşil.

## 7 TESTLER VE KOMŞULAR
- YENİ `test/iki-kart-devir-254.test.mjs`; yardımcılar `test/fixtures/para-254-ortak.mjs` (`islemler`, `saat`; vade vermek için kendi taksit nesneni kur), `test/fixtures/devir-d4b2-ortak.mjs` (`takas`), `test/fixtures/d4c2-yenile-ortak.mjs`, `test/guvenilirlik/surumler.mjs` (`bootVersion`).
- Değişen alan: `devir-d4a3*`, `devir-d5t2-saf`, `d1-*-254`, `d1b-*-254`, `d5-*-254`, `p1-*-254`, `devir-d4c2-yenile`, `mutabakat*`.
- Komşu: `git grep -lE "withDevir|devirPaid|devirTotal|devir_open_minor|devirCard|kartlar\[|newYear.kartlar" -- test server`.

## 8 KILAVUZ
Değişmez.

## 9 BİLİNEN SINIRLAR
2.5.2 / 2.5.3 ile devredilmiş dosyada bugünkü dağılım, Devri Yenile koşulana kadar kalır.

## 10 DOSYA ALANI
`server/lib/devir/plan-reader.mjs` (kartın payı) · `server/lib/devir/plan.mjs` (kartlar) · `server/lib/devir/apply.mjs` (yalnız 5. adım) · `server/lib/accounts.mjs` (kart satırı) ve kart yükleyicileri (`server/routes/plans.mjs`, `server/lib/account-lines.mjs`: yalnız okunan alan) · `server/lib/obligation-queue.mjs` (yalnız `withDevir`) · bölüm 7'deki testler.
Aynı anda `yenile` paketi `renew.mjs`, `devir-worker.mjs`, `iletiler.mjs`, `routes/devir.mjs`, `routes/ledger.mjs`'i; `d4` paketi `routes/plans.mjs`'in kart görünümünü değiştiriyor; oralara dokunma.
YOL: önce I1 ve I2'nin testini eski kodda kırmızı gör; sonra en dar kod; I1–I6 yeşil olunca HEMEN gönder ve taslağa 'ARA TESLİM' yaz (ana oturum yönü oradan okur), sonra kalan hücreler ve tarama.
