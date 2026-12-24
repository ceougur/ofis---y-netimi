# ÇÜRÜTME NOTU — PAKET `para` (tasarım: `tasarim.md`, 225 satır, tamamı okundu)

Ağaç: `/root/destek-ortam/ana-yk/aday-254` (salt okunur). OQ = `server/lib/obligation-queue.mjs`, OI = `server/lib/obligation-input.mjs`, ACC = `server/routes/accounts.mjs`, PLN = `server/routes/plans.mjs`,
APP / REN = `server/lib/devir/apply.mjs` / `renew.mjs`, İL = `docs/devir/2.5.4-IS-LISTESI.md`. Betik ve ham çıktı: `cz/`. "KOŞTUM" = kendi denemem; "KODDAN" = okundu, koşulmadı.
"İkiz" = devredilmemiş, 31.12'si kilitli dosya. "Öneri" = tasarımcının deneme kancası + çıktı çevirisi YOK.

**HÜKÜM: çekirdek (geçmişi saklayıp aynı kuyruğu koşmak) çürütülemedi; tasarım bu hâliyle koda verilmemeli.** 1.1–1.4 yazılmadan Adım 1 ve 2 başlamasın. Adım 0 ve Adım 3'ün Alacak Yaz kısmı (1.4 ve 1.6 eklenerek) başlayabilir.

## 1. Düzeltilmesi gerekenler (önem sırasıyla)

**1.1 İkinci devirde geçmiş yeniden yazılmazsa sayı SESSİZCE yanlış çıkar (KOŞTUM).** Tasarım bunu Adım 5'e koyuyor ve "sıkışırsa düşer: 4, 5, 2" diyor (§10). Geçmiş ilk devirdeki hâliyle kalınca (`cz/sinif.mjs cek iki`):
C1 Gecikmiş 300 (doğrusu 600), C2 100 (400), C3 100 (400), C5 300 (350), C7 kart 300 / Gecikmiş 300 iken bakiye 200. Mutabakat YEŞİL, devir "bitti". Bugünkü kod aynı hücrelerde doğru → Adım 5 düşerse yeni gerileme.
Geçmiş her devirde birleşik girdiden yeniden yazılınca C1–C9 ve P1–P3'ün hepsi doğru (`taze` kipi). **İstenen:** "geçmiş her devirde yeniden yazılır" Adım 1'in ölçüsüne girsin; Adım 5'te yalnız POS bağı ve iade sınırı kalsın.

**1.2 Satırı olmayan kalem listelerden düşer; 2.5.4'e göre gerileme (sıra KOŞTUM, liste davranışı KODDAN).** 31.12'de kapanmış belge yeni yılda yeniden açılınca devir satırı yoktur. Okuyucular satırı bulamayınca kalemi uyarısız atlar:
ACC 2490-2503 (`if (!row) continue;` — Vade Takip, takvim, zil, nakit akışı) ve `server/lib/receivable-aging.mjs:131-137` (`splice`).
- C6: kart 300 (vade 10.01), Borç Yaz 200, bağsız 300; 06.01'de kart 03.12'ye alınır → Borç Yaz yeniden açılır, Gecikmiş 200, satırı yok. C8: aynısı faturayla, Gecikmiş 300.
- C4: Borç Yaz 300 + 200, 500 şüpheli, 08.01'de çıkarılır → hedef yalnız `-supheli-…f` satırıdır; faturasız kalemin kendi satırı hiç yazılmaz (`server/lib/devir/plan.mjs:344-405`). C5 aynı aile (100).
- Tasarım §2.2-5 yalnız "Kapatılacak Fatura'da seçilemez, yetişmezse BİLİNEN SINIR" diyor; asıl etki Gecikmiş toplamı ile listenin tutmamasıdır. Yön de ters: kart ileri değil GERİ (erken) tarihe alınınca oluyor.
- **İstenen:** "salt görünür kalem" Adım 1'in zorunlu parçası olsun; C4 / C5 için çeviri hedefi (şüpheli satırı) yazılsın.

**1.3 Adım 2, Devri Yenile'yi yanlış nedenle durdurur (KOŞTUM, `cz/yenile.mjs`).** Kart 3 × 300, 10.12'de 3. taksite 300, devir; yenileme oturumunda kart yeniden dağıtılır, Bitir. Bugün `done`. Açılış satırı taksite bağlanınca
(Adım 2'nin yazacağı biçim) Bitir `yenile:taksit-tahsilati` ile durur: "…bu taksite yeni yılda 01.01.2027 günü 300,00 TL tahsilat bağlanmış". O satır kullanıcının değil devrin kendi satırıdır. Neden: `heldInstallments` sorgusunda `devir_run`
süzgeci yok (REN 307-318). DEVİR NEDEN DURDU kuralına da aykırı. **İstenen:** REN 307-318 Adım 2'nin dosya tablosuna ve hücresine girsin.

**1.4 Adım 2'nin "tek açılış" varsayımı OQ'da da var (KODDAN).** `withDevir` açılışları karta göre haritalar, son satır kazanır (OQ 358). §2.2-7 "yeni kod onlara dokunmaz" diyor, §3 tablosunda OQ yok. Geçmiş yazılmayan 'Yalnız Bakiye' seçeneğinde
kart açılışı yine yazılır (APP 682-697) → iki taksite bağlı tahsilatta yalnız son satır sayılır. Aynı varsayım `server/lib/accounts.mjs:135` (`find`, tek satır) ve ACC 524 (kart başına tek kayıt) — bunlar tabloda var.
Ayrıca Adım 2'nin gerekçesi zayıf: tasarımcının koşularında öneri taksite bağlı tahsilatlı müşterilerde de Adım 2 OLMADAN 0 farktı. Adım 2'nin hangi ekranı düzelttiği yazılsın; yoksa çıkarılsın (1.3 ve bu madde de düşer).

**1.5 Boyut ve ilk açılış bütçesi tutmuyor (KOŞTUM, KABA: yük 2,9–4,6 / 4 çekirdek, ders 52'ye göre kabul ölçümü değil).** 100 bin satır (1.484 cari, 126.043 defter satırı), 284 MB dosya:
- Geçmiş 44,9 MB = dosyanın ~%16'sı (tasarım 20–25 MB kestirmiş, kendi tavanı %10). En büyük cari 55 KB. Kısa alan adı / sıkıştırma denenmedi.
- Bütün carilerin kuyruğu: bugünkü devirli dosyada girdi 1,1–1,3 sn + kuyruk 1,6–2,1 sn ≈ **3 sn**; önerinin okuyacağı bütün girdiyle 2,8–3,1 + 7,3–7,6 ≈ **10 sn**. Fark ~7 sn, saniye düzeyidir (Hız İlkesi'ne göre bulgu). Yer: açılıştan sonraki ilk
  Cari Listesi / zil, gün dönümü, kilit değişimi. Sunucu tek iş parçacığı; her devirde büyür.
- Geçmişi yalnız gereken carilere yazmak kurtarmıyor: açık kartlı ya da şüpheli 638 cari satırların 59.212'sini ve kuyruk süresinin ~6 sn'sini tutuyor (`cz/hiz3.txt`).
- **İstenen:** Adım 1'in ölçüsüne bu süre ve bütçesi girsin. "72–119 ms" 60–90 müşterilik dosyadandır, dayanak olamaz. 5.000 cari ÖLÇÜLMEDİ.

**1.6 Adım 0, 2.5.2 devirlerini de açar; test ve cümle listesinde yok (KODDAN).** Göç genel olduğu için şema 67 (2.5.2) kaynağı da yenilenir. `test/d1-supheli-fatura-devir-254.test.mjs:260-264` 409 `yenile:sema-farki` BEKLER ve yorumu "burası kırmızıya
döner ve cümle Devri Yenile'ye çevrilir" der; cümle `server/lib/devir/open-items.mjs:151-154`. İkisi de §3 ve §7'de yok. **İstenen:** ya ikisi eklensin ya da göç şema 68 ile sınırlansın; hangisi olduğu yazılsın.

**1.7 Yeni kart sınırı (§2.4): kartı küçülten kural eski ölçüyle kalıyor (KODDAN).** `trimCovers` (PLN 1048-1097) kapsananı kartların KENDİ kalanıyla ölçer ve fazlayı en yeni karttan keser. Örnekten sonra 600 + 600 kart, bakiye 900 → fazla 300 görünür;
sonraki iade / Alacak Yaz, iadenin yanında bu 300'ü de yeni karttan kesebilir. Çağıran listesinde yok. **İstenen:** aynı ölçü `trimCovers`'a da girsin, hücresi yazılsın (P33 + 100 iade).

**1.8 "Tek giriş `withExtras`" cümlesi yanlış (KODDAN).** `server/routes/invoices.mjs` ~984 (`settledFor`) ve ~2730 (`repairScreen`) `accountSettleInput`'u `withExtras`'sız okur. Yanlış sayı ürettiği GÖSTERİLEMEDİ, ama iki yer yazma yoludur; tasarım bunları adıyla ele alsın.

**1.9 Bölünme.** Adım 4 (Ajan 2) hareket gününü kuyruktaki kalemden okur; o gün ancak Adım 1 (Ajan 1) ile doğru gelir. "İki ajan yan yana" yalnız Adım 3 için doğru; `receivable-aging.mjs` Ajan 1'e geçsin (1.2 zaten oraya dokunuyor).

**1.10 Alacak Yaz payının "İade ile Kapanan"a eklenmesi (§2.3)** kullanıcının gördüğü göstergenin anlamını değiştirir: iade olmayan 100 TL "iade" görünür. Kararın (Kalan düşsün) dışında; kullanıcıya bildirilmeli.

## 2. Atlanan komşular
Arama: `grep -n "devirOpening|isDevirCardEntry|opening = 1|devir_run <> ''" -r server` + `lineId` okuyan yerler.
- ACC 199 ve 273 (cari kartı satır Kalan'ı), 371, 495, 1285, 2490-2503, 2549 · `server/lib/receivable-aging.mjs` 24, 28, 100, 131-137 · `server/lib/finance-report.mjs:28` · `server/routes/overview.mjs:579` · `server/lib/integrity.mjs` 800-868. §2.2-4 listesinde yok.
- `server/routes/whatsapp.mjs:69` (kart açılış satırını eler), `server/routes/report-center.mjs:249` (devir satırı kümesi), `server/lib/ledger-opening.mjs` 70-75, 202: Adım 2'nin çok satırlı açılışını okur; toplam aldıkları için bozulma GÖSTERİLEMEDİ, hücre yeter.
- REN 307-318 (1.3) · OQ 358 (1.4) · PLN 1048-1097 (1.7) · `open-items.mjs:151-154` (1.6).
- OQ 1033-1042 Mahsup Et'in devir dalı `devir-…-kalem-` kimliğine bakar; geçmişli dosyada kimlik asıl belge olunca dal çalışmaz, kesme kilit kuralına kalır. Hücre gerek (sonuç: §6).

## 3. Kabul hücreleri
Elle yeniden hesapladım, TUTTU: H03, H04, H05, H07, H08, H10, H12, H13 (toplam 250), H16, H17, H18, P21, P22 (71 / 19 gün), P26 (591 / 384 gün), P29, P33, P34 (250 / 550).
- **P24 çelişkili:** "devir biter, bakiye 0" bekliyor; aynı konu §2.6'da (sınıf 17) BİLİNEN SINIR. Hiçbir adım bu hücreyi yeşile çevirmez → hücre çıkmalı ya da adım yazılmalı.
- **H17, H18** bugün de yeşil: gerileme bekçisi olur, eski kod kırmızısı sayılmaz.
- **H06, H13:** vadeler notta yok (yalnız betikte); kodu görmeyen hesaplayamaz.
- **H03 / H04'teki "iade 100"** Taksit İadesi'dir (900 − 500 + 100 = 500 ancak böyle tutar); **H16 / H18 / P21'deki** satıştan iadedir. İki ad ayrılmalı.
- "Hangi yanlış kod geçerdi?": hiçbir hücre "liste satırlarının toplamı = Gecikmiş" demiyor → 1.2'deki yanlış kod bütün hücrelerden geçer. İkinci devir hücreleri geçmişin yeniden yazıldığını ayırt etmiyor → 1.1 de geçer.

Eksik hücreler (beklenen = ikiz):
1. C4, C6, C8: Gecikmiş 500'lük / 200 / 300 senaryolarında Vade Takip, Yaşlandırma ve Açık Faturalar satır toplamı = Gecikmiş.
2. İkinci devirden sonra C1 600 · C2 400 · C3 400 · C5 350 · C7 bakiye 200 (Gecikmiş).
3. Adım 2 + Devri Yenile'de Yeniden Dağıt → biter (1.3).
4. 'Yalnız Bakiye' + iki ayrı taksite bağlı tahsilat (1.4).
5. Bankaya geçmemiş POS: taksite bağlı (P1) ve bağsız (P3). Bugün yanlış, öneri doğru → iyi kırmızı kanıt.
6. Mevcut Borç kartlı müşteri: tasarımcının rastgele denemesi bu kartı HİÇ üretmiyor.
7. P33'ten sonra 100 iade (1.7) · 2.5.2 ile devredilmiş dosyada Yenile (1.6) · 100 binde ilk açılış süresi (1.5).

## 4. Sorular
- **S-255-PARA-1: GEREKLİ** (İL 95 ders 43'e bırakmış). Ama §2.5'teki köşenin (C59) kök nedeni bilinmeden "A yeter" denemez; soru metninde bu açıkça yazılsın.
- **S-255-PARA-2: GEREKSİZ sayılabilir.** İL 111 ("Devri Yenile hepsini düzeltir") ve İL 342 (eski devir aynen kalır, Devri Yenile ile düzelir) A'yı zaten söylüyor. Bildirimle A.
- **S-255-PARA-3: GEREKLİ.** S-254-KART-KALAN = B yalnız Alacak Yaz'ı söylüyor (İL 139).
- **Yeni Borç kartı varken Mevcut Borç kartı** (§2.4 uyarısı): SK-57 = A gerekçesi yönü veriyor ama bugün kabul edilen işlemi reddeder; "ana oturum onaylasın" yetmez, kullanıcıya gösterilmeli.
- **Sorulmamış:** İL 123 (1) — devirden önce yazılmış yeni yıl iadesinin sonradan iptali "KURAL SORUSU 2.5.5'in soru iletisine" bırakılmış; tasarımda hiç geçmiyor.

## 5. Çürütülemeyen ana iddialar
- Borç sırası: Mevcut Borç kartlı ayrı rastgele deneme (`cz/dene-mb.mjs`, tohum 31, 60 müşteri): aynı adımlı 59 müşteride öneri 0 fark, bugünkü kod en çok 4; Mutabakat iki tarafta yeşil.
- Çek, karşılıksız, Borç Yaz, şüpheli (C1–C9) ve POS (P1–P3) tek devirde: öneri ikizle aynı. Bugünkü kod C6, C8, P1 (0 / 300) ve P3'te (300 / 300) yanlış.
- Adım 0 gerekli: şema 69 olunca 2.5.3 / 2.5.4 devirleri `sema-farki`ye takılır (`server/routes/devir.mjs:1286-1342`).
- (A) yolunun yetmediği doğru: C6 ve C8'de para kapanmış kaleme geri döner.
- Sınıf 16, 17, 24 için BİLİNEN SINIR yerinde. 9, 13, 14, 21 seyrek.
- **Daha küçük çözüm:** tasarımcının altı koşusunu yeniden saydım (`cikti-12…18.json`, aynı adımlı alışsız 411 müşteri): bugün 33'ü farklı; **Gecikmiş'i yanlış olan yalnız 5'i ve beşinde de taksite bağlı tahsilat var.** Kalan 28'de yalnız vade / kart dağılımı farklı.
  Yani en görünür hata yalnız sınıf 2 düzeltilerek (geçmiş tablosu olmadan) kapanabilir; ilişki sayımdan, bu yolla koşu YAPILMADI. (B)'nin bedeli (~7 sn, ~%16 dosya) tutmazsa geri dönüş yolu budur; tasarım iki yolu bu sayılarla yan yana koymalı.

## 6. GÖSTERİLEMEDİ / OKUNMADI
<!--MAHSUP-->
- GÖSTERİLEMEDİ: 1.8'in yanlış sayı ürettiği; önerinin ana defter açılışını, Dönem Kilidi'ni ya da Geri Al'ı bozduğu.
- DENENMEDİ: 1.7; Geri Al; çıktı çevirisi (yazılı kodu yok); PDF / Excel; 5.000 cari; Adım 2'nin gerçek uygulaması (1.3'te satır elle bağlandı); C59'un kök nedeni.
- OKUNMADI: öbür 2.5.5 paketlerinin PLN / `ledger.mjs` çakışması.
