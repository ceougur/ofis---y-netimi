# 2.5.8 / devir — rapor (taslak)

Taban: 5e0fc9d3e · dal ajan-258-devir · yedek claude/ajan-258-devir. SÜREN KOŞU: yok.

## 1. SONUÇ
(yazılıyor) Biten adım: 0 (ET-58), 0b (ET-27), 1 (S8), 2 (4-p1.7).

## 2. Kabul tablosu
| Adım | Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|---|
| ET-58 | Devri Yenile; faturalar 500 ve 1.000, 1.000'likten 300 iade (arşiv kimliğiyle) | 200 / 1.000, gecikmiş 200 | 500 / 700, gecikmiş 500 | 500 / 700, 500 |
| ET-58 | Taksitli 900, 300 iade: kart toplamı | 900 | 600 | 600 |
| ET-58 | 10 masa satışı, 3'ü iade, sonra asıl fatura iptal | 200; borç −300, stok 23 | 409; borç 700, stok 13 | 409 |
| ET-58 | Oturumda 1.000 → 500 düzeltilen faturadan 800 iade | 200, borç −300 | 400, borç 500 | ret |
| ET-58 | Oturumda iptal edilen faturadan 800 iade | 200, borç −800 | 400, borç 0 | ret (*) |
| ET-27 | Ocak'ta silinen iade; oturumda Aralık faturası iptal | 409, Bitir durur | 200, Bitir biter, borç 0 | borç 0 |
| S8 | Borç Yaz 300, alış 300, satış 50, alıştan iade 50; 2027'de tahsilat 250, ödeme 250; ikinci devirden sonra Açık Faturalar | satır yok | satış 50 | satış 50 (bakiye 100) |
| 4-p1.7 | 2026: müşteriye 100 ödeme, 900 satış, 600 tahsilat; Ocak: 600 satış, ondan 50 iade | 400 / 550 | 350 / 600 | 350 / 600 |
| 4-p1.7 | aynı, Kasım satışı taksitli: kart Kalan | 400 | 350 | 350 |
| 4-p1.7 | stoktan satış iadesi 50, 50 geri ödeme, sonra 600 satış | 400 / 600 | 350 / 600 | 350 / 600 |
| 4-p1.7 | tedarikçi: stoktan alış iadesi 50 | 400 / 600 | 350 / 600 | 350 / 600 |

(*) Görev metni 409 yazıyor; program iptal edilmiş faturaya iadeyi her yerde 400 ile reddeder ("İptal edilmiş ya da taslak faturanın iadesi olmaz."). İlk satırdaki davranışla aynı kaldı, kod değiştirilmedi.
