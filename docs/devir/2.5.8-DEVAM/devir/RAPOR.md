# 2.5.8 / devir — rapor (taslak)

Taban: 5e0fc9d3e · dal ajan-258-devir · yedek claude/ajan-258-devir. SÜREN KOŞU: yok.

## 1. SONUÇ
(yazılıyor) Biten adım: 0 (ET-58), 0b (ET-27), 1 (S8), 2 (4-p1.7), 3 (A24), 4 (ET-47 a, b), 5 (ET-57), 6 (4-p1.11; ilk denemede tuttu).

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
| A24 | 31.12'de satış 400 ↔ alış 400; Ocak'ta Kapatılacak Fatura | liste boş | iki belge de seçilir | devirsiz = seçilir |
| A24 | satış 4.000, alış 1.500; Ocak satışı 2.000 alışla mahsup: yeni satışın kalanı / Gecikmiş | 2.000 / 2.500 (aday yok) | 500 / 4.000 | 500 / 4.000 |
| A24 | satış 400 ve 600, alış 1.000; 600'lük fatura ödenir: açık satış | 600 | 400 | 400 |
| ET-47 b | satış 400, Alacak Yaz 600; Ocak satışı 900 mahsup: aday / kalan / Gecikmiş | 200 / 700 / 0 | 600 / 300 / 400 | 600 / 300 / 400 |
| ET-47 b | satış da 600 | aday yok | 600 | 600 |
| ET-47 a | Mahsup Et'te geçen yılın faturası | "Borç Yaz · 01.01.2027 · Devir: FIS… " | "Satış Faturası FIS… · belge günü" | devirsizdeki ad |
| ET-47 | mahsuba giren Alacak Yaz 600, Devri Yenile oturumunda silinir / 300'e iner | yok (mahsup yapılamıyordu) | Bitir çakışma cümlesiyle durur, sayılar aynı kalır | S-YEN-1 = A |
| ET-57 alıcı | kilitli yıl ya da ay: satış 400, alış 400; yeni satış 1.000 ile 400 mahsup. Vade Takip ve Zil / Yaşlandırma gecikmişi | yok / 0 | 400 mahsup günüyle / 400 | 400 / 400 |
| ET-57 satıcı | satış 12.000, alış 1.200; yeni alış 12.000 mahsup. Vade Takip, Zil | yok | 1.200 "Ödenecek Borç" | 1.200 |
| ET-57 | Nakit Akışı: kesilen kısım | yeni faturanın vadesinde | mahsup gününde, bir kez | bir kez |
| 4-p1.11 | alış 360, tahsilat 100, ödeme 410; iade 140 (08.01.2027), ödeme 540; ikinci devir; 14.01.2028 borç 450: Vade Gecikme | 407 | 381 | 381 |

(*) Görev metni 409 yazıyor; program iptal edilmiş faturaya iadeyi her yerde 400 ile reddeder ("İptal edilmiş ya da taslak faturanın iadesi olmaz."). İlk satırdaki davranışla aynı kaldı, kod değiştirilmedi.
