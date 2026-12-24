YÜKSEK / ORTA bulgu VAR (taslak — sürüyor)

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
