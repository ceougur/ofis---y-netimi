# Cari kâhini bakımı 53 (KB-5) — rapor

ANA YANIT HAZIR: bu dosyanın ilk commit'i (23:33 UTC)
SÜREN KOŞU: kanıt araçlı koşular (iki saat dilimi, eski kâhin, fark, rastgele) makine sırasında bekliyor.

## Sonuç
- Gider Ödemesi'nin ölçüsü artık ödeme gününün sonunda AÇIK duran ödenecek kalemlerdir; kapanmış çift yeniden açılmaz, iade borcu alınmış para kadardır. Kural başına yorum koddan önce ayrı commit'te: `25c7fef97` (KARARLAR §65).
- Örnek 2 (gp09) elle yeniden yazıldı; 7 – 10 yeni gp15 – gp18, örnek 2'nin yıl sınırı yeni gp19.
- Örnek 8'in sonucu (elle): **A 5.000, gider 3.000, bakiye −45.000** (borcumuz 45.000). Alacak Yaz ve Borç Yaz 0.
- Bir soru açık: örnek 10'da işaretlemeden sonra alış faturasının kalanı (KS53-1). Kâhin o dört denetimi yazmıyor.

## KULLANICIYA SORULMALI
**KS53-1.** Cariden 10.000 TL almıştık. Sonra 12.000 TL ödedik, birkaç gün sonra 3.000 TL'lik alış faturası geldi. Ödemeyi sonradan "gider" diye işaretledik: 10.000'i gider, 2.000'i borca gitti, carinin bize göre alacağı 11.000 TL. Bu 2.000 neyi kapatmış görünsün?
| Şık | Alış faturasının kalanı | Alınan paradan kalan | Bakiye / gider |
|---|---|---|---|
| A | 3.000 (2.000, ödeme günü duran alınan paradan düşer) | 8.000 | −11.000 / 10.000 |
| B (ÖNERİ) | 1.000 (2.000 faturayı kapatır) | 10.000 | aynı |
| C | uç durum böyle kalsın (BİLİNEN SINIR), kâhin susar | — | aynı |

Önerinin nedeni: gider 10.000 bulunurken 2.000'in faturayı kapattığı sayıldı; S-255-37 = A da "alınan para borç olarak kalır" diyor. İki metin yan yana: girdi §3 (a) "borç sırasına işaretsiz ödeme gibi girer" (A) ↔ "alınan parayı EN SON kapatmasıdır" (B). Yaygın programlarda nasıl olduğu okunmadı.

## BAŞ MİMAR KARARI GEREKİYOR
- Şüpheliye alınmış borcu duran caride açık Alacak Yaz varsa: girdinin denetimi ("borçluysa 0") A = 0 verir; §61 Y49-6 "A yalnız ödenecek kalemlerdir" ise Alacak Yaz'ı A sayar. Örnek: şüpheli 1.000 + Alacak Yaz 500, ödeme 800 → gider 800 ya da 300. Kâhin 800 yazar; senaryosu yok.
