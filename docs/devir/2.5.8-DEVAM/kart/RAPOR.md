# 2.5.8 / KART — PARÇA A raporu (TASLAK: komşu testler ve son rastgele dizi sürüyor)

Taban 5e0fc9d3e · dal ajan-258-kart · yedek claude/ajan-258-kart

## 1. SONUÇ
Parça A'nın beş işi yazıldı. ET-60: faturanın kartında taksitlerin toplamını aşan para bir kez sayılıyor. 1 + 1-İ + 1-K: iki kartı kısmen bölünmüş müşteride para, iade ve karttan tahsilat kartın kendi borcundan düşüyor; bütün borç kartlardaysa kartların Kalan toplamı bakiye.
13/2-p3.184: kart açıldığı gün indirim ya da alış yazılmışsa da borç silinince kart küçülüyor. 10: faturada plan değişince pencere, elle verilenlerin silineceğini söylüyor. Göç yok.

## 2. Kabul tablosu
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| ET-60: 12.000'lik fatura 6 taksit, son dördü 500'e indi, 7.000 alındı (cari 5.000) | Kalan 4.000 | 5.000 | 5.000 |
| ET-60: 5 taksit silindi, 4.000 alındı (cari 8.000) | Kalan 6.000 | 8.000 | 8.000 |
| 1: 600 + 600, her kartın 300'ü taksitli, 1.200 alındı (borç 0) | kartlar 300 + 300 | 0 + 0 | 0 + 0 |
| 1: aynısı, 1.000 alındı (borç 200) | 300 + 300 | 0 + 200 | 0 + 200 |
| 1: aynısı, 700 alındı, mayıs ortası Gecikmiş | 0 | 200 | 200 |
| 1-İ: iki kart tam, stoktan iade 800 (borç 400) | Kalan 200, 20 Ocak Gecikmiş 100 | 400, 300 | 400, 300 |
| 1-K: ikinci kartın içinden 500 (borç 700) | 400 + 100, Gecikmiş 100 | 600 + 100, 300 | 600 + 100, 300 |
| 13: 200 + 1.000 borç, 6 × 200, aynı gün indirim 200, 200'lük borç silindi (borç 800) | Kalan 1.000 | 800 | 800 |
| 13: 120 + 180 + 490, indirim 200, 120 silindi (borç 470) | 590 | 470 | 470 |
| 10: elle vade verilmiş kart, taksit sayısı 3 → 4 | pencere susuyor | cümle var | cümle var |

Planın kural tablosu (`kart-sayi/tablo.mjs`, 46 satır): eski 21, yeni 45 doğru. Kalan 21. satır (tek borç, iki kart): toplam doğru, hangi kartın önce düştüğüne kural yok; değişmedi.

## 3. Değişen dosyalar
- `server/routes/plans.mjs`: shownTotals (ET-60), cutTargets / cutPlan `unsplit` (1), debtCovers (13).
- `server/lib/obligation-queue.mjs`: kart ölçüsü kartın tutarı; bölünmemiş pay o kartın; stoktan iade (1-İ); karttan alınan para (1-K); döküm sırası.
- `server/lib/invoice-settle.mjs`: kapama defteri aynı kural. Notun (a) maddesi: bölünmemiş pay artık kuyruktaki gibi önce seçilen, sonra öbür borçlardan ayrılıyor.
- `server/routes/invoices.mjs`: `plan.handSet`; "elle dokunulmuş" ölçüsü tek işlevde (`handSetItems`), Düzenle'nin davranışı aynı. `client/assets/hof-invoices.js`: onay cümlesi.
- Yeni testler: `kart-fatura-fazla-258` (24), `kart-iki-kismen-258` (90; İş 2'nin M1–M7'si içinde), `kart-ayni-gun-indirim-258` (24), `plan-degisince-uyari-258` (11). `test/e2e/senaryo-dkfix-250.mjs` F–H adımları.
- Plandan ayrılan: 10'un cümlesine "tutar" eklendi ("vade, tutar ve açıklamalar"): yalnız tutarı elle değiştirilmiş taksit de siliniyor.

## 4. Beklentisi değişen test
Yok (koşulanlarda).
