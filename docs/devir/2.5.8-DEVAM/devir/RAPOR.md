# 2.5.8 / devir — rapor (taslak)

Taban: 5e0fc9d3e · dal ajan-258-devir · yedek claude/ajan-258-devir. SÜREN KOŞU: yok.

## 1. SONUÇ
(yazılıyor) Biten adım: 0 (ET-58), 0b (ET-27).

## 2. Kabul tablosu
| Adım | Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|---|
| ET-58 | Devri Yenile; faturalar 500 ve 1.000, 1.000'likten 300 iade (arşiv kimliğiyle) | 200 / 1.000, gecikmiş 200 | 500 / 700, gecikmiş 500 | 500 / 700, 500 |
| ET-58 | Taksitli 900, 300 iade: kart toplamı | 900 | 600 | 600 |
| ET-58 | 10 masa satışı, 3'ü iade, sonra asıl fatura iptal | 200; borç −300, stok 23 | 409; borç 700, stok 13 | 409 |
| ET-58 | Oturumda 1.000 → 500 düzeltilen faturadan 800 iade | 200, borç −300 | 400, borç 500 | ret |
| ET-58 | Oturumda iptal edilen faturadan 800 iade | 200, borç −800 | 400, borç 0 | ret (*) |
| ET-27 | Ocak'ta silinen iade; oturumda Aralık faturası iptal | 409, Bitir durur | 200, Bitir biter, borç 0 | borç 0 |

(*) Görev metni 409 yazıyor; program iptal edilmiş faturaya iadeyi her yerde 400 ile reddeder ("İptal edilmiş ya da taslak faturanın iadesi olmaz."). İlk satırdaki davranışla aynı kaldı, kod değiştirilmedi.
