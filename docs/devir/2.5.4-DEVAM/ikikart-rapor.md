# 2.5.4 `ikikart` — rapor (BM-254-IKI-KART)
ANA YANIT HAZIR: f39c1dc12 (18:19 UTC; ürün kodu sonra değişmedi). Taban `t254-birlesik4` (7ad1981a7). Yedek dalı `claude/ajan-254-ikikart`.

## Sonuç
Birden çok taksit kartı olan müşteride devirden sonra her kartın ödenen / kalan taksitleri ve gecikmiş borç devirsiz dosyadakiyle aynı. I1–I14'ün hepsi yeşil; taramada (2 × 350 müşteri) gerileme 0; tek kartlı müşteride eski ↔ yeni fark 0; bakiye farkı 0. Şema 68, göç yok, yeni para kuralı yok.

## Değişen davranış (önce → sonra; I1: 01.12 kart A 900, 05.12 bağsız 600, 20.12 kart B 600, devir 05.01, gün 20.01.2027)
- Cari kartı 'Gecikmiş Borç': 0 → 300. Taksit kartı A: kalan 600 → 300; B: 300 → 600 (15.01 'Gecikti').
- + Tahsilat'ın kart sorusu, Taksitler listesi, Taksit Kartları / Taksit Vade Listesi / Geciken Taksitler, Alacak Yaşlandırma, Cari Listesi aynı dağılımı gösterir.
- 2.5.2 / 2.5.3 ile devredilmiş dosya Devri Yenile koşulana kadar AYNEN; yenilenince düzelir (I12).

## Değişen dosyalar
`devir/plan-reader.mjs` (kart payı: K borç sırasının kalemlerinden) · `devir/plan.mjs` (`siraPayiMinor`) · `devir/apply.mjs` (5. adım: carili kartta pay, carisizde kartın kalanı) · `account-lines.mjs` (İKİ yükleyici) · `accounts.mjs` (`devirShare`) · `obligation-queue.mjs` (`withDevir`: önce pay, sonra artan) · `routes/plans.mjs` (`forAccount`). ALAN DIŞI: yok.
Taslaktan farklar: (1) taslak `ledgerPlansOf`'u unutmuştu (şüpheli alacağın tek carilik yolu) — okutuldu, I14 tutar (mutant M3); (2) şüpheli pay kimlik metninden değil borç sırasının kendi kaleminden düşülür; (3) alan bütün kart yanıtlarına değil yalnız devir kartınınkine eklenir (devirsiz yanıt değişmez); (4) K'de kapanmış kartın payı 0.

## Kabul hücreleri (`test/iki-kart-devir-254.test.mjs`, 20 test; elle sayı + devirsiz ikiz + her okumada Mutabakat Testi)
| Hücre | Durum | Ayırdığı yanlış kod (ders 59) |
|---|---|---|
| T1 tek kart · I3 ödeme sonra · X1 karttan geri ödeme | eski kodda da yeşil (bekçi) | 'ilk kart önce' diyen |
| I1 · I2 · I4 (450) · I5 (üç kart, 750) | yeşil | payı okumayan · yalnız faturalı kart · tam taksit · iki kart |
| I6 · I7 · I7b · I7c | yeşil | payı yeni yıl parasına uygulayan · iadeyi görmeyen |
| I8 · I8b | yeşil | şüpheliyi paya katan (I8b ayırır) |
| I9 · I9b · I10 · I11 | yeşil | payı taksit kimliğine bağlayan · netin önüne geçiren |
| I12 (v2.5.3 gerçek kodu, 10 müşteri, iki yenileme) · I13 (ikinci devir) · I14 (carisiz: 127 = 1.050, 519 = 0, 590 = −3.000) | yeşil | eski alanı yeni anlamla okuyan · yalnız ilk devir · anlamı herkeste değiştiren |
Notlar: I9'da 'Mevcut Borcu Taksitlendir' kartı A'nın yerindedir (B olarak program reddediyor: taksitlendirilecek borç yok). I14'te carisiz kart API'den üretilemiyor; cari bağı program kapalıyken dosyadan kaldırıldı (`devir-d3-eski-kapali-kart` düzeni). I11'de Kart Kalan / Yaşlandırma görünümü iki dosyada farklı (kararlı netleşme); taksitler ve gecikmiş eşit.

## Kanıt (`docs/kanit/2026-12-22/ikikart-*`)
- Yeni kod: 20/20 (UTC ve Europe/Istanbul). Eski kod: 3/20 geçti, 17 kaldı; neden okundu: devirli gecikmiş 0 ↔ 300, kart dağılımı `0/300/300 0/300` ↔ `0/0/300 300/300`; I14'te yalnız alanın değeri.
- Değişen alan: UTC 370/372 — kalan ikisi aşağıdaki beklentiler, düzeltilince o iki dosya 30/30; Istanbul (son hâl, iki kart testi dahil) 392/392. Kaynak tarayıcıları 104/104.
- Ekran `test/e2e/senaryo-iki-kart-devir-254.mjs`: yeni 12/12, eski 5 geçti / 7 kaldı. Görüntülere bakıldı (cari kartı, kart B, Taksitler). CI LİSTESİNE EKLENECEK.

## Beklentisi değişen iki test
- `devir-d4b1-uygula`: alan 80.000 → 0 kuruş (carinin 4.900'lük bağsız çek / senet tahsilatı kartı K'de kapatmış; alanın anlamı değişti).
- `devir-p345e-matris-253` M74 / M75 (2.5.3'ün BİLİNEN FARK'ı): kartlar, yaşlandırma, Geciken Taksitler, WhatsApp artık devirsizle AYNI; ama önceden aynı görünen Nakit Akış / takvim günü M74'te artık FARKLI (aşağıda).

## Mutantlar (8 / 8 yakalandı)
M1 pay okunmaz · M2 toplu yükleyici · M4 cari kartı yolu → 16–17 kırmızı; M3 tek cari yükleyicisi → I14; M5 şüpheli düşülmez → I8b, I12; M6 carisizde pay → I14; M8 pay tüketilmez → 13 kırmızı; M7 (artan net dağıtılmaz) yeni testte YAŞADI, var olan `devir-d4a3-kuyruk` yakaladı.

## Tarama (`test/iki-kart-devir-tarama-254.mjs`)
| Tohum | Müşteri (çok kartlı) | Eski kodda farklı | Yeni kodda farklı | GERİLEME | Gecikmişi farklı: eski → yeni |
|---|---|---|---|---|---|
| 1 | 350 (235) | 80 | 34 | 0 | 42 → 3 |
| 2 | 350 (214) | 72 | 34 | 0 | 36 → 4 |
Gerileme alan alan da 0. Kalan 68 farkın hepsi eski kodda da vardı: alışsız 17 müşteri tek tek okundu (`ikikart-tarama-kalan-farklar.log`); alışlı 51 müşteri yalnız sınıfıyla (alış faturası var) ayrıldı, biri dışında tek tek OKUNMADI.
1. Alış faturası olan müşteri (51) — kararlı yıl sonu netleşmesi; içlerinde öbür sınıflar da olabilir.
2. Devirden SONRA, K'den önce ödenmiş belgeye iade ya da karttan tahsilat: devirsizde açığa çıkan eski ödeme başka borca kayar, devirlide K'deki dağılım sabit. Tek kartta da var.
3. Kapalı kart + şüpheli: kapalı kartın Kalan'ında şüpheli pay görünmüyor.
4. Açık fatura ile kart taksiti AYNI vadede: eşitlikte sıra farklı (tohum 1 no 321, tohum 2 no 32).

## BAŞ MİMAR KARARI GEREKİYOR
1. M74 / M75 (iki kart, 1.500 şüpheli, devirden sonra B'nin vadesi A'nın önüne alınır): şüphelide olmayan 500 Nakit Akış'ta devirlide B'de 20.10, devirsizde A'da 20.11. Şüpheli parça kendi kartına bağlı (2.5.3 kararı). Öneri: BİLİNEN SINIR kalsın; öbür dört alan düzeldi.
2. Kalan 2. sınıf (bu paketten önce de vardı): açık fatura 1.200, K'den önce 1.100 ödenmiş, sonra kart 1.400; devirden sonra faturaya 400 iade → gecikmiş devirsiz 350, devirli 50 (tohum 2 no 75). Düzeltmek devirden sonraki iadeyi K'deki ödemeye bağlamayı ister. Öneri: ayrı kalem, bu pakette değil.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
3. ve 4. sınıf farklar.

## KOMŞU LİSTESİ (ana oturum koşar; * = burada koşuldu)
defter-kaynak-iz-250* · devir-d3-esdeger* · devir-d3-eski-kapali-kart* · devir-d3-kart-tarihi* · devir-d3-plan* · devir-d3-supheli* · devir-d4a1-goc* · devir-d4a2-defter* · devir-d4a3-kuyruk* · devir-d4a3-takas* · devir-d4a4-kilit-istisna* · devir-d4a5-supheli* · devir-d4b1-uygula* · devir-p345e-matris-253* · supheli-kuyruk-defter-250* · kta2-g1-252* · whatsapp-elle-alici-249* · maliyet-247 · maliyet-cekirdek-246 · kilit-mutasyon-251 · e2e/senaryo-maliyet-246.

## DENENMEYEN / DOĞRULANMADI
Tam `npm test`, e2e yığını, kâhin karşılaştırması, gerçek veri, hız, Windows; mobil özet ve WhatsApp ekranı ayrıca açılmadı (WhatsApp sayıları M74 / M75'te okundu); yıl sonu devri ekrandan değil API'den koşuldu; Excel'den yüklenmiş ve bekleyen POS'lu kart iki kartla ayrıca denenmedi.
