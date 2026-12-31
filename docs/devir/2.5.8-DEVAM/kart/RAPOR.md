# 2.5.8 / KART — PARÇA A raporu (TASLAK, sürüyor)

Taban: 5e0fc9d3e. Dal: ajan-258-kart.

## 1. SONUÇ
- Adım 0 (ET-60): YAZILDI. Fatura kartında kalan taksitlerin toplamını aşan para bir kez sayılır.
- Adım 1, 2, 3, 4: sürüyor.

## 2. Kabul tablosu
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| ET-60: 12.000'lik fatura 6 taksit, son dördü 500'e indi, 7.000 alındı (cari 5.000) | Kalan 4.000 | 5.000 | 5.000 |
| ET-60: 5 taksit silindi, 4.000 alındı (cari 8.000) | 6.000 | 8.000 | 8.000 |

## 5. Eski kodda kırmızı
- `test/kart-fatura-fazla-258.test.mjs`: yeni 24 / 24; eski kodda 16 kırmızı (Tahsil 6.000 / Kalan 6.000, beklenen 4.000 / 8.000), 8 yeşil (o hâller önceden de doğru: Mevcut Borç, cariden alınan, tamamı alınan, silinmeden kapatılan).
