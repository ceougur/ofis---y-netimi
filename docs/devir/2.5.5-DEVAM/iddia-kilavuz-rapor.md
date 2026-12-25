# 2.5.5 — İddia sınaması: KILAVUZ (taslak)

Sınanan program 8499a3f30. Betikler `/root/destek-ortam/iddia-255/kilavuz/`. SÜREN KOŞU: ekran betikleri.

## API ile sınananlar (k1, k2)
Doğru: gider kutusu (borç yok → bakiye 0, 770 +9.000; borç 3.000 + ödeme 10.000 → gider 7.000; önceden tahsilat 500 iki yol), Karşılığını Yaz ve ödeme silinince karşılığın silinmesi,
çekle ödeme (Alacak Yaz + çek → 0), indirim 611, kart kapat → aç → dağıt, kart kutuları (300 / 100 / 150 / 650), taksitli fatura tutarı, alış fiyatı, çek düzenle, geçen yılın iptali (31.12, mahsup sırası), 780.

## Bulgu 1
"önceki ayların sayıları değişmez" — Ekim faturası Kasım'da iptal: Gelir Tablosu ve KDV aynı; ama Ekim'in Satış Faturaları (Ciro) 1.500 → 900, Cari Bazında Satış, Kasa, Stok, Bilanço değişiyor.

## Bulgu 2 (devir, para) — k5.mjs
Kılavuz "Devirden önce" adımı: "geçen yıla Dönem Kilidi koyun … yanlış fiyatlı alış varsa Alış Fiyatı'nı düzeltin". Ocak'ta kilitten sonra düzeltilen fiyat devre GİRMEZ: 100 adet × 200 = 20.000 (doğrusu 1.000).
Yalnız faturasız (Yalnız Miktar / fiyatsız) girişli üründe; düzelt → SONRA kilitle sırası doğru sonucu verir (1.000); kilitsizken de girmez.

## Bulgu 3 — k3.mjs, k42 resmi
"Kesin Değil yazıyorsa nedenleri giderin (ör. yapılmamış KDV mahsubu)": stok satan işletmede "Satışların Maliyeti Tahminidir" hiç giderilemez; bu yılın yapılmamış mahsubu ise Kesin Değil yapmaz (Bilgi satırı).

## Bulgu 4 — u2.mjs 9b
"Değersiz Alacak Var" sorusu, müşterinin başka açık borcu varsa çıkmaz (5.000 yeni borç, 500 indirim → sorusuz yazıldı).
