# Muhasebe kâhini bakım 29 (kb3m) — rapor
Taban `5a69c5bf6`; dal `claude/ajan-258-kb3m`; 02.01.2027.

## Sonuç
Girdinin muhasebeye düşen on bölümü modele işlendi. Şüpheliye alınan tutar bir borcun açığına (ya da birkaç borcun toplamına) kuruşu kuruşuna eşitse Değersiz o borçtan düşer, KDV payı onundur; dağılım satırla saklanır, sonraki silme ve kayıtlar onu kaydırmaz.
Değersiz yazılmış borç silinmez, altına düşürülmez, malı iade alınmaz. Eskiyen KDV mahsubunun farkı yıl içinde tümüyle kullanılmadıysa ikinci yıl devri durur. Taksit indirimi satırı bugünkü İndirim / İskonto fişini yazar.
Var olan senaryoların hiçbirinin beklenen dosyası değişmedi; 18 yeni senaryo (s251 – s263). Ayrıntı: `test/bagimsiz/muhasebe/README.md` "Kâhin bakımı 29 / K-D 17".

## Sonucu verilmeyen örnekler (elle; TL)
| Örnek | Sonuç |
|---|---|
| 9c (1) iki 1.100'lük fatura | Vadesi ilk gelen (15 Kasım) kapanır, KDV payı onun; öbürü 1.100 açık |
| 9c (2) 1.200, 1.100, 2.300; 2.300 yazıldı | 2.300'lük kapanır, KDV onun; 1.200 + 1.100 açık |
| 9c (3) sonra kesilen 1.100 | Şüphelideki eski fatura kapanır; yenisi 1.100 açık |
| 6c (1) Şubat KDV'si 100 | Yıl sonu Devreden 220, Ödenecek 380 → devir durur, Ocak yazar; mahsuplar yenilenince 0 / 160 |
| 6c (1) Şubat 320 · 900 | 0 / 380 · 0 / 960 → durmaz |
| 6c (2) devreden 1.120 → 800, Şubat 100 | 0 / 800 → durmaz; Ocak'tan sonra mahsup yoksa −320 / 380 → durur |
| 1.200'ün 400'ü değersiz | 800 iade geçer, 800,01 durur; borç 400'e iner, 399,99'a inmez |

## Tabana göre değişen beklenenler (tam liste)
Var olan senaryolarda değişen: 0 (rastgele tohumlar dahil). Kalkan: 0. Birim testlerinde değişen beklenti: 0. Yeni: s251, s252, s253, s254, s255, s256, s257, s257d, s258, s259, s260, s261, s262a – s262e, s263. Girdiyle açıklanmayan değişiklik: 0.
Girdinin eski örneğinden değişen tek sayı: 583,33 / 916,67 yerine 1.000 / 500 (S-258-120 = A; s253).
