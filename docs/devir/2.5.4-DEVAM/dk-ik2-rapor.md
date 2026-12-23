HÜKÜM: GERİLEME / KARARA AYKIRI bulgu VAR (2 YÜKSEK gerileme A'da, 1 ORTA B'de)

# dk-ik2 — dar kontrol raporu (yeni t254-d1t2 = 71c647f21 ↔ eski t254-birlesik7 = 312ca06dd ↔ 2.5.3 ↔ devredilmemiş ikiz)
Betikler /root/destek-ortam/dk-ik2/b/, çıktılar cikti/ (depoda değil). Tutarlar TL.

## BULGULAR
### YÜKSEK-1 (GERİLEME, A2) — iki kartlı müşteride taksit tutarı azaltılınca / taksit silinince öbür karta ait ödeme bu karta kayıyor
Aykırı olduğu karar: "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR".
Adımlar (b/d.mjs D1): 01.12 kart A 600 (2 × 300; 10.03, 10.04) → 02.12 karttan tahsilat 350 → 03.12 kart B 1.200 (4 × 300; ilk 05.01) → 04.12 bağsız tahsilat 100 → 2026 devri → 11.01 A'nın 2. taksiti 300 → 200.
| 20.01.2027 | ikiz | eski | YENİ | 2.5.3 |
|---|---|---|---|---|
| Gecikmiş Borç | 200 | 200 | 300 | 300 |
| Kart kalanı A / B | 250 / 1.100 | 250 / 1.100 | 150 / 1.200 | 150 / 1.200 |
D3 (2. taksiti sil) ve D7 (karttan tahsilat 100) aynı: 200 / 200 / 300. Taksit satırları, Alacak Yaşlandırma, Nakit Akışı ve hatırlatma metni de değişiyor (rastgelede Cari 11-046: üç günde bütün ekranlar eskide ikizle eşit, yenide farklı).
Kök: server/lib/obligation-queue.mjs:257 openCardPieces bölünmemiş kalanı listenin SONUNA koyuyor, kartın ödemesi önce taksitleri kapatıyor; oysa bu kalanın vadesi kart günüdür (en eski). Bölünmemiş 100 açık kalıyor, keepOnCards en eski diye onu bırakıyor. Eski kodda kart payı K'deki kalanla sınırlı olduğu için görünmüyordu; pay gevşeyince (plan.mjs:416 cardLimits) ortaya çıktı.
En küçük öneri: openCardPieces'te ödemeyi dağıtmadan önce parçaları vadeye göre sırala: `own.sort((x, y) => x.vade < y.vade ? -1 : x.vade > y.vade ? 1 : x.sub - y.sub)`. YALNIZ kendi atılacak kopyamda denendi: D0–D7'nin hepsi ikizle eşit; tohum 11, 12, 17'de (180 cari) değişen 4 hâlin dördü de ikizle eşitlendi, kötüleşen yok. Öbür tohumlarda denenmedi.

### YÜKSEK-2 (GERİLEME, A3 / A4) — şüpheli kaydı HÂLÂ AÇIK olan müşteride kart değişince olmayan gecikmiş borç çıkıyor
Aykırı olduğu karar: aynı cümle; ayrıca A4 yalnız "şüpheliden çıkınca" der, burada şüpheli 150 olduğu gibi duruyor. Tek kartta, ödeme yokken oluyor (bilinenlerdeki "kartlar arasında yer değiştiren ödeme" değil).
Adımlar (b/c.mjs C3): 04.12 tek kart 300 (3 × 100; 05.05, 05.06, 05.07) → 10.12 şüpheliye 150 → 2026 devri → 11.01 son taksitin vadesi 05.02 yapılır.
| Gecikmiş Borç | ikiz | eski | YENİ | 2.5.3 |
|---|---|---|---|---|
| C3 vade öne (20.02, 20.03, 21.04) | 0 | 0 | 50 | 0 |
| C2 ortadaki taksiti sil (20.01'den sonra her gün; en eski gün 04.12.2026) | 0 | 0 | 50 | 0 |
| C12 taksit ekle (05.02) | 0 | 0 | 50 | 0 |
| C1 yeniden dağıt (05.02'den) 20.02 / 20.03 / 21.04 | 0 / 50 / 150 | 0 / 0 / 0 | 100 / 150 / 150 | 0 / 0 / 0 |
Müşteriye giden metne de giriyor: "Vadesi geçen: 1 kalem, 50,00 TL" (ikizde ve eskide bu satır yok). 2.5.3 ile devredilmiş dosya yeni kodla açılınca da aynı (C1, C2, C3, C12), yenileme gerekmiyor. C1'in 21.04 sütununda yeni kod doğru, eski yanlıştı: düzeltme kısmen işe yarıyor.
Kök: obligation-queue.mjs:1758 holdDoubtful şüpheli tutarı parçanın ESKİ vadesine göre dağıtıyor; :2057 sonrası (devirRows) ve overdue (:2122) aynı parçayı GÜNCEL taksit vadesiyle sayıyor. İzde görüldü (C3, 20.02): 05.06 vadeli 50'lik parça şüpheli sayılmadı ama güncel vadesi 05.02 olduğu için gecikmişe girdi; 05.05'teki taksitin 50'si şüpheli tutuldu.
Öneri (DENENMEDİ): devirParts'ı olan kartta şüpheli tutar da güncel taksit vadesi sırasıyla (en eskiden) dağıtılsın.
Rastgelede: Cari 33-008 (0 → 43,54). Cari 15-027 (0 → 100) aynı belirti, üç tekrarda da aynı; iki kartlı ve ödemeli olduğu için kökü ayrıca ayrıştırılmadı.

### ORTA-1 (B2 / B3) — iadesi İPTAL EDİLMİŞ açık faturada Bitir duruyor, yeni cümle çıkmaza götürüyor
Aykırı olduğu karar: DEVİR NEDEN DURDU ("ne yapmalı"); B2 yorumu.
Adımlar (b/b.mjs bölüm 4): açık fatura (satış ya da alış) → devir → yeni yılda iade → iade iptal → Devri Yenile → fatura iptal (ya da Aralık'ta tam iade / 1.000 tahsilatla kapama) → Bitir DURUR: "Yeni Yıldaki Bağlı Kayıt Çakışıyor … iade faturası". İkizde aynı iptal kabul (200).
Yeni ileti "önce yeni yıldaki iadeyi iptal edin, sonra Devri Yenile'yi yeniden başlatın" diyor (iletiler.mjs:1014-1021, :1121); kullanıcı bunu yapınca ikinci duruşa düşüyor. İkinci ileti iadenin iptalli olduğunu yazmıyor; tek çıkış iadeyi Listeden Sil, hiçbir yerde yazmıyor. Taksitli ve borç kartlı fatura geçiyor. Durmanın kendisi eski kodda da var; yeni olan yönlendirme.
Kök: renew.mjs:208-230 bondsOfNewYear yalnız deleted_at süzüyor. Öneri (denenmedi): faturada status = 'cancelled' de süzülsün.

## BAŞ MİMAR YORUMLARI
- A1: UYGUN; dokunulmamış 326 müşteride (1.354 hâl) kart kalanı eskiyle aynı.
- A2: UYGUN DEĞİL — YÜKSEK-1. "Dokunulmamışta hiçbir sayı değişmez": 1 istisna, Cari 17-010'da Gecikmiş adedi 4 → 3 (ikiz 3); A4'ün doğru düzelttiği sayım.
- A3: UYGUN DEĞİL — YÜKSEK-2 tek kartta ve 2.5.3 ile devredilmiş dosyada da var. Şüphelisi olmayan tek kartta fark çıkmadı.
- A4: KISMEN — tutar şüpheliden çıkınca doğru, şüpheli açıkken yanlış (YÜKSEK-2). Adet bazı hâllerde ikizden 1 fazla (27-027, 27-040, 29-039; tutar eşit): parça ile taksit ayrı sayılıyor.
- A5: UYGUN; 90 müşteride ikinci yıl devrinde Gecikmiş TUTARI eskiden kötü değil (23-030, 05.01.2028: ikiz 1.000, eski 1.250, yeni 1.050); aynı müşteride 20.02.2028 adedi 4 (ikiz ve eski 3).
- B1: UYGUN; 6 fatura türünde iptal, düzenleme ve fazla iade durdu (eskide fazla iade −100 / −1.100 bakiyeyle sessiz geçiyordu).
- B2: KISMEN — sığan iade, dokunulmamış fatura ve geri alma geçti; iptal edilmiş iade açık faturada durduruyor (ORTA-1). "Önceden de tutmayan dosyada yalnız kötüleşince durur" denenmedi.
- B3: UYGUN; fatura, cari, iade, miktar ve yapılacak yazıyor, iki neden birlikte çıkıyor; ORTA-1'deki yönlendirme hariç.
- B4: DENENMEDİ.

## KOŞULAR
18 tohumda 1.010 müşteri, 4.220 müşteri-gün; ayrıca tohum 26 (2.5.3 devri + yenileme, 40 müşteri; eski kodla koşulmadı). Bütün Mutabakat'lar ok. Gecikmiş tutarında: yenide düzelen 61 hâl, eskide doğru olup yenide yanlış 8 hâl (Cari 11-035, 11-046, 15-027, 33-008).
Kapsanan: iki kart, tek kart, şüpheli yoğun, 2.5.3 ile devredilmiş dosya, Geri Al → yeniden devir, üst üste Yenile, ikinci yıl. B: 4 bölüm.
33-032 bulgu değil: yalnız aynı vadeli ve eşit tutarlı iki açık faturanın sırası değişiyor.

## KULLANICIYA SORULMALI
Yok; üç bulgu da var olan kararlara aykırı, yeni para kuralı gerekmiyor.

## SONRAKİ SÜRÜME (2.5.3'te de olan ya da eskide de yanlış)
- E3 / 11-035: 31.12'de kapanmış ikinci kart + kart yeniden dağıtıldıktan sonra karta kalanından fazla tahsilat: Gecikmiş ikiz 50, yeni ve 2.5.3 0, eski 50 (21.04'te eski 175). Kart kalanı eskide de yanlış.
- İade dururken Aralık tahsilatı faturayı tam kapatırsa Bitir durur (eskide de); ikizde izinli.
- 23-026: tek taksiti silinen kartta bölünmemiş kalan gecikmiş görünüyor (yeni = eski).

## DOĞRULANMADI
- 15-027'nin YÜKSEK-2 ile aynı kökten olduğu. YÜKSEK-2 ve ORTA-1 önerilerinin sonucu.

## DENENMEYEN
2.5.2 ile devredilmiş dosya; carisiz kart; iki şirket; düzeltmeli Devri Yenile + iki kart; alacaklı müşteri ayrıca; mobil özet ve genel bakış karşılaştırması (kaydedildi, kıyaslanmadı); ekranların tarayıcıda görünümü (yalnız API); devredilmemiş dosyada eski ↔ yeni yalnız 8 müşteride (eşit); tam npm test (yasak).
