# 2.5.8 / DEĞERSİZ — tutar hangi faturadan düştüyse orada dursun (8, ET-65, 6, 7-1.11 / 4–6, ET-20)

Ad: `degersiz` · Dal: `ajan-258-degersiz` · Taban: KART C, DEVİR-SAYI, DEVİR-FATURA, EKRAN ve RAPOR birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ (ortak borç sırası): mutasyon, rastgele dizi, kâhin ve mutabakat şart.
**GÖÇ 72** (planda ve denemelerde "göç 71" yazan yer 72'dir; 71 = Teklif, tabanda vardır): yalnız `account_entries.debt_detail`. Boş = bilinmiyor; göç hiçbir satırı doldurmaz, tahmin yazmaz.
Planlar: `plan-arastirma/isler/degersiz/plan.md` (tamamı) · `…/son-degersiz/plan.md` "D1" ve "D2a". `deneme.patch` ve `deneme-D1.patch` yolu gösterir, ürün kodu değildir.

## Sıra (her adım ayrı commit; ilk üçünün arasında dar mutabakat)
1. **8**: Değersiz satırı düştüğü borçları saklar (kutulu ve KUTUSUZ), pay önerisi saklı dökümü okur. `vat_detail`'e yazılmaz. Başka açık kayıt varken susma kuralı aynen kalır. Kilit izine alan eklenmez.
2. **ET-65** (S-258-50): dökümü DOLU satır, borç sırasında düştüğü faturaya bağlı sayılır: A 1.200, B 0, Gecikmiş 1.200. Dökümü boş (eski) satır bugünkü gibi en eski borçtan düşer; eski dosyada HİÇBİR sayı oynamaz (2.5.7'nin gerçek verisiyle önce / sonra aynı).
   Denenmemiş olanlar denenir: iki faturaya bölünen satır, taksitli fatura, kilit ile birlikte, devir ve ikinci devir, tahsilat başka faturaya bağlıyken, satır silinip geri yüklenince.
3. **6** (S-258-27): Değersiz yazılmış tutarın altına inen iade, iptal ya da tutar düşürme başka borç varken de durur ve üç adımı yazar (satırı sil, iadeyi gir, kalanı yeniden yaz). Faturanın değersiz yazılmamış kısmına yapılan iade serbesttir.
4. **7-1.11 / 4**: arşiv okunamazken KDV paylı satır geri yüklenmez, nedeni yazar. **7-1.11 / 5** 1. adımla kapanır (8.500 için 1.227,27).
5. **7-1.11 / 6 ve ET-20** (S-258-28): şüpheliden sonra girilen eski tarihli borçta pay önerilmez, nedeni yazar; pencere payın hangi faturadan ne kadar geldiğini yazar (6.000 için 83,33 + 500).

## Dokunulmaz
4-p1.1 (yıl kilidi şüpheliyi geri getiriyor): S-258-29 = A, böyle kalır; sürüm notuna BİLİNEN SINIR. Davalık sınıf (S-255-36), "eski kaydı her okuyuşta yeniden yorumlayan hiçbir yol" (2.5.6-IS-LISTESI.md:110) ve hangi borcun hangi şüpheli kayıtta durduğu (M13) değişmez. ET-12 ayrı görevdir.

## YANITLAR (ana oturum doldurdu)
- S-258-27 = A (öneri) · Değersiz yazılmış faturadan mal geri gelirse: Başka borç varken de dursun ve yolu yazsın: Değersiz satırını silin, iadeyi girin, kalanı yeniden yazın. Bedeli: faturanın küçük bir kısmı Değersiz yazılmışken de iade, iptal ve tutar düşürme bu üç adımı ister.
- S-258-28 = A (öneri) · Değersiz yazarken önerilen KDV payı: İkisi de önerdiğim gibi olsun.
- S-258-29 = A (öneri) · Yılı kilitleyince şüpheli alacak geri geliyor: Uç durum, böyle kalsın. Görürseniz müşterinin kartında Şüpheliden Çıkar'a basın; hemen düzeliyor.
- S-258-50 = A (öneri) · Değersiz yazdığınız tutar öbür faturadan düşüyor: Değersiz yazılan tutar kendi faturasından düşsün: kalanlar 1.200 ve 0, gecikmiş 1.200. Güncellemeden sonra yazdıklarınızda geçerli olur, eskiler değişmez.

## Bitti ölçüsü
- Yeni testler: `test/degersiz-borc-dokumu-258.test.mjs`, `test/degersiz-kendi-faturasi-258.test.mjs`, `test/degersiz-iade-258.test.mjs`, `test/goc72-258.test.mjs` (boş / dolu dosya, 70 → 71 → 72 ve doğrudan 72; devredilmiş dosya ve arşivi; geri yüklenen eski yedek).
- Rastgele dizi: en az 3 tohum × 1.000 işlem, Değersiz ağırlıklı; düzelen ve BOZULAN ayrı yazılır, bozulan 0 (ders 64). İkiz: Değersiz satırını sil = hiç yazılmamış.
- "Nasıl bozulur?" planın listeleri + iki kişi aynı anda + mobil özet ve WhatsApp tutarı (aynı borç sırasını okur) + Mutabakat.
- Beklentisi değişen testler planda adıyla yazılı (`degersiz-kdv-gecmis-257`, `degersiz-kdv-payi-devir-255`); başkası değişmez.
- Komşular: bütün `degersiz-*`, `supheli-*`, `d1-supheli-*`, `sema-kapisi-bs7`, `devir-*`, `goc*`, `mutabakat*`, `guvenilirlik*`, `ikiz-*`; e2e senaryo-kucuk-255, senaryo-d5-*.
- 100 bin satırlık dosyada Açık Faturalar, Gecikmiş ve Değersiz penceresi önce / sonra ölçümü ana oturumundur; toplu okuma satır başına sorgu açmaz (ders 47).
