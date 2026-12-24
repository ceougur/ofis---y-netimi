# DAR KONTROL tablo-2 — rapor (TASLAK, sürüyor)
YÜKSEK / ORTA bulgu VAR (ara hüküm).

## O1 (ORTA, B1): "Önceki Yıl Kârı — Dağıtılmamış (2026)" satırı 2026'nın olmayan tutarı 2026'ya yazar
- Örnek 1 (İLK devir): 01.03.2025 kasa açılışı 50.000, Açılış Eşleştirme 500 = 40.000 / 590 = 10.000; 2025 kasa girişi 700; 2026 kasa girişi 5.000 → 31.12.2026 devri → 01.01.2027 Bilanço'su.
  Devirden önce 31.12.2026: "(2025)" 10.000 + dönem 5.000. Devirden sonra: "(2025)" Cari 0,00; "(2026)" Cari 15.000 — 2026'nın kârı 5.000 (aynı satırın üstünde Önceki sütunda dönem 5.000).
- Örnek 2 (ikinci devir): 2026 kârı 5.000, 2027 kârı 1.000 → 31.01.2028: "(2027)" 6.000. Zarar 3.000 (2026) + kâr 3.000 (2027): "Önceki Yıl Kârı (2027) 3.000" ve "Önceki Yıl Zararı (2027) −3.000" birlikte.
- Yer: server/lib/financial-statements.mjs priorResultsOf (satır 994–1007): devrin Açılış Fişi satırının tamamı "fişin yılı − 1" sayılıyor.
Betik (yerel): /root/destek-ortam/dk-tablo-2/is/a.mjs.
