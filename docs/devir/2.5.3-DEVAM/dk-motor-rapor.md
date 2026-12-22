# DAR KONTROL dk-motor — RAPOR (22.12.2026; fark 2e0391cf5..b7ca1a90a)

**SONUÇ:** Daraltılan sınıf, motorun işlemleriyle yalancı kırmızı üretmedi: eski sınıfın elediği hiçbir kartı program sınıfa almadı. Ancak aday kartta sınır pencereden okunduğu için motor, eskiden yakaladığı en az iki yanlış
program kodunu artık geçiriyor; baktığım beş kalıcı test dosyası da tutmuyor.
**AÇIK HÜKÜM: YALANCI KIRMIZI bulgusu YOK (yeni sınıf, her işlemde doğrulama). GİZLENEN PROGRAM HATASI: bugünkü programda gizlenen bir hata bulunmadı; TEST DİŞİ EKSİĞİ bulgusu VAR (1 ORTA).**
Kapsam dışında, bu farktan önce de var olan iki şey yeniden üretildi: P1 (program) ve P2 (motorun başka dalı). İkisi de ana oturumun değerlendirmesine.
Betik ve çıktılar: `docs/kanit/2026-12-22/dk-motor/`.

## Bulgular (fark)
### B1 — ORTA (test dişi eksik): aday kartta motor iki sayıyı da kabul ediyor; "sınıf yanlış yerde açılıyor / kapanıyor" hatası görünmüyor
`test/mutabakat/motor.mjs:125-142, 1528-1534`. Betik `iki-kart.mjs` + `mutant.sh`; çıktı `iki-kart.txt`, `mutant.txt`. Mutantlar ayrı kopyada, `server/routes/invoices.mjs` coverKeptClass / retarget:
| Mutant | Örnek (karar sınırı) | Yanlış program | Yeni motor | Eski motor | p1-motor-k8 / p1b / p1c / g1 / p1d testleri |
|---|---|---|---|---|---|
| M7: karttan tahsilat varsa sınıf düşer | Z: kart 900, karttan 100, kilitli iade 300 (500) | 800; 650 KABUL | geçer | KIRMIZI | hepsi yeşil |
| M6: yalnız son iadenin kartları sınıfta | Y: iki fatura, iki kart, iki iade (K1: 300) | 900; 750 KABUL | geçer | KIRMIZI | hepsi yeşil |
| M1: carinin her Mevcut Borç kartı sınıfta | X: K2 elle borç 1.000, bağsız 400 (1.000) | 300; 800 RET | geçer | geçer | hepsi yeşil |
| M5: iade, carinin bütün kartlarını kaydeder | — | — | — | — | p1-motor-k8 KIRMIZI |
| M2: sınıf hiç yok | — | — | — | — | p1-motor-k8, p1c, g1 KIRMIZI |
M6 ve M7 bu farkla yitirilen diştir; M1 eskiden de görünmüyordu. (Eski motor X'te DOĞRU programa da kırmızı veriyor: 1.000 yerine 300 bekliyor → daraltma gerekliydi.) Kâhinin bunları tutup tutmadığı bilinmiyor (yasak kapsam).
Kök neden: model kartın hangi borcu tükettiğini bilmediği için iki sayı da serbest. En küçük düzeltme: `test/p1-motor-k8-253.test.mjs`'e üç kabul hücresi (X 1.000, Y 300, Z 500; sayılar karar metninden) — motor değişmez.
Mutantın gösterdiği eksik test olduğu ve bugünkü program üç örnekte de doğru olduğu için tur AÇMAZ → SONRAKİ SÜRÜME (ya da bu sürümde yalnız test eki).

### B2 — DÜŞÜK: seyrek doğrulamada (`verifyEvery` > 1) üçüncü sayı denetimi kesin kırmızı verir
`motor.mjs:142, 1532`. Kart toplamı programdan yalnız doğrulamada benimsenir (slack / over, 473-501). Yoğunlaştırılmış motor, tohum 22, tek doğrulama yok: işlem 223 "formun sınırı 42.603,6; kendi kalanı 31.444,56" (`seyrek.txt`).
Eskiden bu ayrışma ancak tutar arada kalırsa kırmızıydı. Aynı koşularda motor başka dallarda da kırmızı (eski motorda 14 uyuşmazlık) → seyrek doğrulama zaten güvenilir değildi. Her işlemde doğrulayan koşuda (`kos.mjs` varsayılanı) üretilemedi.
Seyrek koşanlar: tools/olcek-210, tools/kapi-olcum, test/defter-esdegerlik-250, banka-210-hiz-esdegerlik, gg2-hiz, gg-cari, mutabakat-yil-donumu. Bunlarda bu ileti görülürse önce buradan bakılmalı.
Öneri: `room.problem`, kartta benimsenmemiş kesinti (son doğrulamadan sonra slack / over) varken atılmasın. SONRAKİ SÜRÜME.

### B3 — DÜŞÜK (yalnız koddan, üretilemedi): `motor.mjs:1412` satışla açılan kartın gününü `D0` yazar, `day` değil
`heldCoverCandidate`'te fatura günü ≤ kart günü bu kartta neredeyse hiç tutmaz; eski sınıfta da böyleydi. Sekiz kurguda program böyle bir kartı sınıfa almadı (`satis-karti.txt`). Öneri: `registeredOn: day`. SONRAKİ SÜRÜME.

## KAPSAM DIŞI — farktan önce de var
### P1 — PROGRAM, karar metnine aykırı görünen sayı (öneri: ORTA; ana oturum değerlendirsin)
`server/routes/invoices.mjs` retarget (trimCovers `keep` yalnız SON iadenin kartları) + relockCovers. Betik `iki-kart-kirpma.mjs`, çıktı `iki-kart-kirpma.txt`.
Tek cari; F1 900 → K1 900, F2 900 → K2 900 (başka borç yok); kilit 31.12; F1'e 300, sonra F2'ye 300 iade (bakiye 1.200):
- İkinci iadeden sonra K1 Toplam 900 → **300** (coverCuts 600). KS41-2 = B "kart küçülmez (Toplam 900)" diyor. Sınır 300 = görünen Kalan; kilitliyken para sonucu doğru.
- Kilit kaldırılınca **K1 Toplam 0, sınır 0, ama görünen Kalan 600**; K2 600; bakiye 1.200. Kilitsiz yazılsaydı K1 600 / K2 600. K1'e tahsilat sınırı 0 (tahsilatın kendisi denenmedi).
- İkinci fatura kartsızken (F2 tam iade) kilit kalkınca K1 **300**, beklenen 600; F1'de 300 kartsız açık kalıyor.
Kök neden (koddan okuma): aynı iade iki kez kesiliyor — önce kırpma (K1 artık `keep`te değil), kilit kalkınca kayıttaki pay. Carinin bakiyesi doğru, kartın toplamı ve sınırı yanlış.
KULLANICIYA SORULMALI mı: "kilit varken ikinci iade, önceki iadenin kartını kırpar mı" cümlesi verilen karar metinlerinde açıkça yok; ana oturum öbür kararlara (KS42-4 vb.) bakmalı.

### P2 — MOTOR, faturanın KENDİ kartı dalı (`k8Left`, bu farkta değişmedi): yalancı kırmızı üretebilir (öneri: ORTA; Uzun Doğrulama'yı kırabilir)
Yoğunlaştırılmış koşuda tohum 21 işlem 386'da çıktı ("reddedilmesi gerekirken kaydedildi (plan-paid)"; `fuzz-21-teshis.txt`), elle yeniden üretildi (`kendi-kart-geri-odeme.txt`):
fatura kartı 900, karttan 900 tahsil, kilit, iade 300, karttan 600 geri ödeme → program sınırı 600, görünen 300, bakiye 300; motor 300 bekliyor; 500 → program 200, motor plan-overpay.
Kart iade yazılırken tamamen ödenmişse programda tutulan pay 0, motor iadenin tamamını düşüyor. Hangisinin kurala uygun olduğu bana verilen metinlerde yok → hüküm vermiyorum; tohumlu koşu bu iletiyle kırılırsa önce burası.

## NE ARA — satır satır
- (a) DENENDİ. Elle 17 kurgu denetimi (`sinif-disi.mjs`: rest 0 çek + tahsil geri alma, çek + havale, geri ödemeli iade; kendi kartı açık / kapalı / sonradan kapalı; borcu silinen / küçülen kart + sonraki günün faturası; iade → kart, kilit ileri; kilitsiz
  iade; iptal iade): hepsinde program sınıf dışı. Sonda (`fuzz.mjs`; kart / iade yoğun motor kopyası, 8 tohum, her işlemden sonra BÜTÜN açık Mevcut Borç kartları): 5.292 bakış, 2.350 aday dışı kartta sınır = motorun kendi kalanı,
  1.044 kez program sınıfında, sınıfta olup aday olmayan 0, üçüncü sayı 0; 2.942 adayın 553'ünde sınır görünen Kalan.
- (b) DENENDİ — B1 (beş mutant).
- (c) DENENDİ — her işlemde doğrulamada yok (sonda: 2.942 adayda 0); seyrek doğrulamada var (B2).
- (d) DENENDİ. Beklenen sayılar karar metninden (500 / 550 RET = KS42-1 örneği; 1.000 = S118 kendi kalanı); 950 hücresi 700 ↔ 1.000'i ayırıyor. Geçen yanlış kodlar: M1, M6, M7 (tek kartlı, karttan tahsilatsız kurgular).
- (e) KODDAN okundu, koşulmadı: `k8: false` dalında yeni istek ve rastgele çekim yok; sınır alanı olmayan kodda sınır kartın kendi kalanı (önceden min(kendi, görünen) idi — S118'e daha uygun).

## DENENMEYEN
Eski sürüm koduyla motor koşusu; iki saat dilimi; kâhin; e2e; ortak tohumlu 5.000 / 10.000 koşular (ana oturumda); M1 / M6 / M7'nin tam `npm test`'te başka bir testçe yakalanıp yakalanmadığı (yalnız beş dosya koşuldu); P1'in
ekran ve gecikme etkisi, K1'e tahsilat denemesi; P1 / P2'nin hangi commit'le geldiği. Ölçümlerde makine yüklüydü (yük 5–8), süre ölçülmedi.

## SONRAKİ SÜRÜME
B1'in üç hücresi, B2, B3. (P1 ve P2 bu listede DEĞİL — ana oturum kararı.)
