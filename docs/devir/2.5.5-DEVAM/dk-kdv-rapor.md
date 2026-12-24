YÜKSEK / ORTA bulgu VAR (B1, B2 YÜKSEK; B3 ORTA)

# dk-kdv — Değersiz Alacak'ta KDV payı, bağımsız dar kontrol (t255-birlesim-7..151fa3e44)

## Bulgular
### B1 — YÜKSEK (K3, K1; KARAR (1)): yıl sonu devri, yazılmış Değersiz satırını KENDİ faturasından değil en eski borçtan düşüyor; yeni yılda pay yanlış faturadan ayrılıyor
Silme ya da kutu gerekmez. Betik: /root/destek-ortam/dk-kdv/b/s1.mjs (iki ikiz şirket, biri programın kendi devriyle devredildi).
| Örnek (2026'da) | 20.02.2027'de yazılacak | devirsiz ikiz | devirli |
|---|---|---|---|
| S5: Borç Yaz 3.000 (vade 31.12) → 3.000 şüpheli; fatura 8.400 + 1.680 (vade 20.11) → 10.080 şüpheli; Aralık'ta yalnız Borç Yaz kaydı KUTUSUZ değersiz yazılır | ikinci kayıt 10.080 | 1.680 | 1.180 + "Tutarın 3.000,00 TL'si faturadan doğmadığı için…" (yanlış neden) |
| S4: A 5.000 + 1.000, B 5.000 + 500, aynı gün 6.000 ve 5.500 şüpheli; Aralık'ta ikincisi KUTUSUZ yazılır | ilk kayıt 6.000 | 1.000 | 583,33 |
| S2: aynısı, ikincisi KUTULU (pay 500) | ilk kayıt 6.000 | 1.000 | 583,33 (B'den toplam 1.000 pay; B'nin KDV'si 500) |
| S1: tek kayıt 11.500; 6.000 kutusuz, 5.500 kutulu, ilki silinir | kalan 6.000 | 1.000 | 583,33 |
Kök: server/lib/devir/plan.mjs:254 `doubtfulShares` payları, Değersiz satırlarını en eski borçtan düşen kuyruktan okur; farktaki düzeltme yalnız canlı dosyaya girdi (doubtfulHoldings). Yeni yılda önceki payların birikimi de arşivden okunmuyor (doubtful-vat.mjs `rows` yalnız canlı).

### B2 — YÜKSEK (K1): yaz → sil → yeniden yaz → Silinenler'den geri yükle: aynı faturadan iki kez pay
A 5.000 + 1.000, B 5.000 + 500, tek kayıt 11.500. 5.500 kutulu (916,67) → silinir → 5.500 kutulu (916,67) → ilki geri yüklenir (kabul edilir): A'dan 1.833,34 pay, A'nın KDV'si 1.000. Kalan 500 yazılınca toplam 1.878,79; beyan edilen KDV 1.500. 6.000 yaz + sil, 5.500 yaz, geri yükle: A'dan 1.916,67.
Geri yükleme saklı payı olduğu gibi koyar (server/lib/bank/doubtful.mjs restore, kind "writeoff"). Önceki kodda da aynı sonuç (fark getirmedi; K1 bu sırayı açıkça sayıyor).

Önceki kod (t255-birlesim-7) ile B1: S4 ve S5'te iki ikiz de aynı yanlış sayıyı veriyordu (583,33 / 1.180); fark devirsiz dosyayı düzeltti, devirliyi düzeltmedi. 2.5.4'ün gerçek koduyla devredilmiş dosyada S2, S4, S5 aynı (s1-254.txt).

### B3 — ORTA (K5 "tarih değiştirme"; KARAR (5)'in komşusu): tarih elle yazılınca kullanıcının koyduğu işaret sessizce kalkıyor, KDV payı yazılmıyor
Tek fatura 5.000 + 1.000, 6.000 şüpheli (10.10). Form açılır, kutu işaretlenir, Tarih'e 20.10.2026 elle yazılır (180 ms / tuş). Yazarken oluşan ara tarihler (05.01.2026, 0002, 0020, 0202 yılı) sorgulanıyor, pay 0 dönüyor, işaret kalkıyor. Sonunda tarih doğru, "KDV payı: 1.000,00 TL", kutu açık ama İŞARETSİZ. Onay KDV'den söz etmiyor; yazılan [6.000, pay 0].
client/assets/hof-accounts.js: `dateInput.addEventListener("change", () => refresh())`. Programda bunun için hazır yardımcı var: HOF.dateEntry (client/assets/hof-core.js, 2.5.2 BKT-1). Yalnız gün değiştirilirse ya da takvimden seçilirse işaret duruyor. Önceki kodda da aynı.

B1'in şartları: devirden önce o caride en az bir Değersiz satırı + şüphelide kalan borç + satırın düştüğü borcun, kalan borçlardan daha geç vadeli olması + kalanın farklı KDV oranlı ya da faturasız borçla karışık olması. Kayıtlar kendi sırasıyla ve silmesiz yazılsa da oluşur (gen2 tohum 119: devirsiz 56,06, devirli 102,77).

### B4 — DÜŞÜK (K4): faturası hiç olmayan borcun kartında kutunun nedeni yanlış
Borç Yaz 3.000 → Mevcut Borcu Taksitlendir (3 taksit) → 3.000 şüpheli → Değersiz formu: "Bu borç sonradan taksitlendirildiği için hangi faturadan geldiği ayrılamıyor; KDV payı yok." Caride hiç fatura yok; doğru neden "faturadan doğmadığı". Pay iki cümlede de 0, sayı yanlış değil. Farkla geldi (ref.covers, doubtful-vat.mjs sourcesOf; önceki kodda bu cümle yoktu). 3 şart: faturasız borç + borç kartı + şüpheli. Öneri: cümle "Bu borç sonradan taksitlendirildiği için faturasıyla eşleştirilemiyor; KDV payı yok." (her iki durumda da doğru).

### B5 — DÜŞÜK (K1 "TAM olarak o KDV"): önceki şüpheli kayıt silinip daha geç günle yeniden alınınca pay eksik kalıyor
A 5.000 + 1.000, B 5.000 + 500; 01.03'te 6.000, 03.03'te 5.500 şüpheli; ikincisi kutulu yazılır (B, 500); ilk kayıt silinir, 05.03 ile yeniden alınır: 6.000'in payı 83,33 (beklenen 1.000). Eksik indirim, fazla değil. Önceki kodda da 83,33. 5 şart: farklı oranlı iki fatura + iki kayıt + ikincisi önce kutulu yazılmış + ilk kayıt silinmiş + daha geç günle yeniden alınmış. SONRAKİ SÜRÜME.

### B6 — DÜŞÜK (K1): payı alınmış fatura sonradan düzenlenip KDV'si düşürülürse alınan pay düzeltilmiyor
A'nın 6.000'i kutulu yazılır (pay 1.000), sonra fatura düzenlenip %10'a çevrilir (200 döner, uyarı yok): KDV 545,45, alınmış pay 1.000. Sorulmakta olan iade sınıfının (152,17) aynısı, başka yoldan; önceki kodda da aynı. 3 şart: kutulu yazım + sonra faturanın düzenlenmesi + KDV'nin düşmesi. İade sorusunun yanıtına bağlansın.

### B7 — DÜŞÜK (K5 "onayda görünen pay yazılan paydır"): onay açıkken başka kullanıcı aynı kayda yazarsa
Onay 333,33 der; o sırada öbür kullanıcı 2.000 yazar; yazılan pay 666,67. Bildirim doğru payı (666,67) söylüyor, defter doğru. 2 kullanıcı + aynı kayıt + onay penceresi açıkken. Önceki kodda da form aynı (eski kodda koşulmadı). SONRAKİ SÜRÜME.

### B8 — DÜŞÜK (K5): payı olmayan tutardan sonra yeni tutar yazıp HEMEN kutuya tıklanırsa tıklama boşa gider
Kutu o anda kapalı; 0,4 sn (yavaş ağda 1,2 sn+) sonra açılıyor, işaretsiz. Ekranda görünüyor, onay KDV'den söz etmiyor. 3 şart: karışık alacak + önce payı olmayan tutar + hemen tıklama. SONRAKİ SÜRÜME.

## İddialar
- K1: ÇÜRÜTÜLDÜ (B2; ayrıca devirde B1). Bunların dışında tutuyor: kendi modelim, 150 cari / 415 yazım (farklı günlü fatura ve kayıt, normal borç, nakit / POS / çek / bağlı tahsilat, taksitli fatura, iade, düzenleme, iptal, Şüpheliden Çıkar, 214 silme, 33 geri yükleme) → 0 fark, 0 aşım; tamamı yazılan 12 caride pay tam KDV. Üretecin dişi: aynı tohumlar önceki kodda 104 yazımda 16 fark.
- K2: TUTUYOR. 25 cari, 38 kutusuz satır: birleşim-7 ile 0 fark; v2.5.4 ile yevmiye, mizan, KDV Özeti, ekstre, şüpheli kaydı aynı (yalnız yeni alanlar eklenmiş); 2.5.4'ün yazdığı veri bu kodda aynı okunuyor.
- K3: ÇÜRÜTÜLDÜ (B1). Üreteç: bu kodun devrinde 60 caride 4 farklı; 2.5.4'ün devrinde rastgele 30 caride 0, elle kurulan örneklerde S2, S4, S5 farklı.
- K4: B4 dışında tutuyor (15 durum; pay yoksa sunucunun reddi = formun cümlesi). Kayıttan önceki tarihte sunucu tarih nedenini, kutu "Bu tarihle … tutar yok" der; ikisi de doğru.
- K5: ÇÜRÜTÜLDÜ (B3; küçükler B7, B8). Tuş tuş tutar, silip yeniden yazma, Tab, Enter, 1,2 sn'lik ağ, Vazgeç sonrası: işaret duruyor.
- K6: TUTUYOR (700 fatura / 930 satırlık cari): form 9–55 ms (önceki 23–67), kutulu yazım 148–188 ms (152–186). Yük 4,7–5,0 iken ölçüldü: kabul ölçümü sayılmaz, yalnız "saniye düzeyinde yavaşlama yok" der. Binlerce satır denenmedi.
- T1: (a) devir testindeki bütün devir öncesi yazımlar sırayla → B1'li kod geçiyor; (b) geri yükleme testi araya yeniden yazım koymuyor → B2 geçiyor; (c) e2e tarih adımı tarihten sonra kutuya yeniden tıklıyor → B3'ü örtüyor.

## Karar çelişkisi
Yeni kararlarla çelişen eski karar bulunmadı (arama: GECMIS-KARARLAR, 2.* iş listeleri, plan, C7B). B1, "devirli = devirsiz" ilkesine (BM-UD4586-DVR-1 = A) aykırı.
## İşleyiş süzgeci
Kutusuz çalışan ofiste değişen yok. Çek karşılıksız çıkınca (faturadan çekle tahsil) pay doğru: 1.000. Avanslı müşteri doğru. Kutu yalnız davalık + değersiz yazımda görünür.
## KULLANICIYA SORULMALI
Yeni soru yok (B6, sorulmakta olan iade sorusuna eklenir).
## DOĞRULANMADI
B7'nin önceki kodda da oluştuğu.
## DENENMEYEN
Dönem Kilidi konmuş dosyada üreteç (süre sınırında kesildi, yinelemesi durduruldu: sonuç yok); iki yıl üst üste devir ve Devri Yenile (rastgele akışla); tevkifatlı fatura (denememde tevkifat alanı işlenmedi); binlerce satırlık cari ve kilitli hız ölçümü; telefon genişliği; Karşılık'ın pay ile birlikte defter satırları; 2.5.4 devrinde silmeli akış.
Betikler ve ham çıktı: /root/destek-ortam/dk-kdv/b, /root/destek-ortam/dk-kdv/cikti.
