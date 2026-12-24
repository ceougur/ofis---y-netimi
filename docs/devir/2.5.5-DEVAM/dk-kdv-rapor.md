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
