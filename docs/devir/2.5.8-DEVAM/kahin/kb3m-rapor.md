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

## Eski kâhin kırmızısı (taban modeli, yeni senaryolar; iki saat diliminde çıktı aynı)
Kırmızı (ayrışan beklenen sayısı): s251 8 · s252 5 · s253 9 · s254 5 · s255 6 · s256 9 · s257 10 · s257d 8 · s258 9 · s259 10 · s260 9 · s261 6 · s262a 4 · s262e 2 · s263 6. Neden beklenen: eski sıra (18333, 58333 / 91667, 122727), eksik red, fazla ödeme (−10000), durmayan devir, ilk taksite yazılan indirim.
Zaten doğru (yeşil kalan): s262b, s262c, s262d (devir durmaz); tek tek: 9b'nin örneği (s252 C1), 9c (1) ve (3), 9n (1), 6b (3), beklerken Gecikmiş (s251 a1).

## Mutantlar
24 yeni (B29A – B29Z), hepsi beklenen nedenle kırmızı. Değişen işlevlere dokunan 74 eski mutant da koşuldu, hepsi kırmızı; 603 mutantın parça denetimi geçti. Tam mutasyon ana oturumun.

## Öz test
UTC tamamı: 568 / 568, atlanan 0, çıkış 0. Europe/Istanbul: bütün elle senaryolar + bakım 27, 28, 29 birimleri 383 / 383, çıkış 0. İlk UTC koşusu 567 / 568 idi: s254'te belge seri sırası senaryo düzeni kuralına aykırıydı, sıra düzeltildi (beklenen değişmedi).
Ek denetim (depoda değil): 600 rastgele şüpheli / değersiz / çıkar dizisi küçük bağımsız sayaçla karşılaştırıldı, 564'ü devirli eşiyle de: fark 0, istisna 0 (aynı denetim eski kâhinde 200 dizide 260 fark). Ödemeli 400 dizide 388'i koştu: kırık değişmez 0, devirli ↔ devirsiz farkı 0, sil / geri yükle farkı 0; 6'sında kâhin sustu, 6'sı devirde KDV mahsubu reddi.

## KULLANICIYA SORULMALI (uç durum değil)
Mehmet Bey'in vadesi 15 Kasım 1.200 ve 15 Şubat 1.100 faturaları var; 1.100'ü şüpheliye aldınız, sonra fatura seçmeden 300 ödedi, kalan 800'ü Değersiz yazdınız.
- (A, öneri) 300 de 800 de 1.100'lükten: o fatura kapanır, 1.200'lük 1.200 açık, Gecikmiş 1.200.
- (B) 300 en eski borçtan, 800 1.100'lükten: 1.200'lük 900, 1.100'lük 300 açık; Gecikmiş 15 Şubat'a kadar 900, sonra 1.200.
- (C) Uç durum, böyle kalsın (bilinen sınır).
Toplam borç 1.200 ve KDV payı 72,73 her şıkta aynı. Kâhin bugün B ("beklerken en eski borcu tutar" sözü); senaryo kurulmadı.

## BAŞ MİMAR GÖRSÜN
- Fatura silme ve kart silme de `BORC_DEGERSIZ` ile reddediliyor ("Faturadaki gibi dursun" sözünden).
- Yarısı ödenmiş, yarısı değersiz satışın iadesi, müşterinin başka borcu yoksa kararda yok: kâhin reddeder, senaryo kurulmadı.
- Yeni red kodu adları (`BORC_DEGERSIZ`, `DEVIR_KDV_MAHSUBU_ESKI`) kâhinindir; sürücü programın iletisiyle eşlemeli. Taksit indirimi olayının biçimi README "SÜRÜCÜ İÇİN (bakım 29)".

## SONRAKİ SÜRÜME
Aynı gün Değersiz ile ödeme birlikteyken kâhin seyrek olarak sayı vermeyip durur (400 dizide eski kâhin 8, yeni 6; yanlış sayı görülmedi).

## DENENMEYEN
Tam mutasyon ve programla karşılaştırma (ana oturum) · İstanbul saatinde rastgele ve eski birim testleri · birden çok farklı fatura kümesinin toplamına eşit tutar · indirimi duran kartın retleri (cari kâhininin) · şüpheli kaydı açık caride taksit indirimi (susar).

## Beyan
Okunan: görev metni, girdinin kendi bölümleri (1, 5, 6, 6b, 6c, 7, 8i, 8m, 8p, 9a – 9f, 9n, 9o; 7, 9d ve 9e kullanılmadı), önceki iki girdi, `kb2m-rapor.md`, kâhinin kendi klasörü. Programın kodu, testleri, sürücü, öbür kâhinler, iş listeleri okunmadı; program koşulmadı. Kural kayması yok.
