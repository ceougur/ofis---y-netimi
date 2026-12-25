# Cari kâhini bakımı 53 (KB-5) — rapor

ANA YANIT HAZIR: 29108ced6 (23:44 UTC). İlk taslak 83120d456 (23:31 UTC); arada yalnız şüpheli cari ölçüsü ve notu değişti. Süren koşu yok.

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
Yok.

## Kanıt (commit 29108ced6; `docs/kanit/2026-12-24/kb-5-*`)
| Koşu | Çıkış | Sonuç |
|---|---|---|
| Gider Ödemesi geçen 20 senaryo + mutant 530 – 539, UTC | 0 | 496 / 496, atlanan 0 |
| Aynısı, Europe/Istanbul | 0 | 496 / 496, atlanan 0; satırlar UTC ile aynı |
| Eski kâhin (8d9bc7587), yeni senaryolarla | 1 | 298 / 337; 39 kırmızı |
| Fark (taban ↔ yeni) | 0 | 108 fark, hepsi gp09 / gp15 / gp17 / gp18 / gp19'da; BEKLENMEYEN 0 |
| Rastgele 600 tohum (alış, satış, borç, alacak, tahsilat, ödeme, iade karışık) | 0 | 1.677 / 1.677; 41 tohum SK-17 ile sustu |

Rastgele koşu şunu sınar: baştan işaretlenen = hemen işaretlenen; A alacaklı bakiyeyi aşmaz ve alacaklı bakiye − bütün tahsilatlardan az değildir. Öz testteki ayrı ölçü (`saf_gider_olcu`) 30 işaretli ödemede modelle aynı.

**Eski kâhinde kırmızı, neden:** gp09 bakiye +5.000; gp15 +3.000; gp17 +4.000; gp18 yalnız alış faturasının açığı (iki okuma, KS53-1); gp19 bakiye +5.000 / +5.000 / +7.000. **Zaten doğruydu:** gp16 ve gp18'in bakiyesi.

## İşaretsiz ödeme değişmedi (koddan)
`model.py` (29108ced6): ölçü bayrağı `olcu` yalnız `_gider_yer`'in geçici satırına konur; onu yalnız `_gider_acik` (işaretli ödeme, işaretli ödemenin carisi) ve `karsiligini_yaz`'ın `kutu` yolu çağırır. Kuyruktaki yeni dallar `r.get("olcu")`, `r.get("ilk")` ya da `_y53_alt` ister. `_y53_alt` dünyası yalnız etkin işaretli ödeme ve aynı caride para varsa kurulur. İşaretsiz senaryoların hepsi koşularak karşılaştırılmadı.

## Değişen anahtarların tam listesi (kuruş)
- **gp09 k1:** KB ve KC bakiye ve gecikmiş 500000 → 0; AB ve AC `acik`, `gosterilen`, `liste:gosterilen` 0 → 500000; `takvim:fatura:SB` ve `SC` 500000 → "yok".
- **Yeni senaryolar:** gp15, gp16, gp17, gp18, gp19 (bütün anahtarları yeni). Taban aynı senaryolarda ayrışır: gp15 22, gp17 36, gp18 4, gp19 34 anahtar; tam döküm `kb-5-fark.log`.
- **Kalkan:** yok. gp01 – gp08, gp10 – gp14 ve k49-11'de fark 0.

## Sürücü için
Yeni işlem türü ve yeni anahtar yok. Devir eşi 31.12.2026: gp09 z1, gp15 z1, gp16 z1, gp17 z2, gp18 z1, gp19 a3 adımından sonra. gp19'da ödemeler 10.01.2027'dedir ve senaryoda 31.12.2026 kilidi vardır.

## Mutantlar ve ders 59
| Mutant | Yanlış kod | Yakalandığı sayı |
|---|---|---|
| 535 | kapanmış çifti yeniden açar | gp15 MA +3.000, gp09 KB +5.000 |
| 536 | iadenin tamamını borç sayar | gp17 +4.000 |
| 537 | çifti yalnız sonradan işaretlemede açar | gp15 MB +3.000 (MA doğru kalır) |
| 538 | S95'i ölçüde görmez | gp16 −50.000 |
| 539 | sonraki borcun kapattığı avansı gider sayar | gp18 −13.000 |

530 – 534 de yeniden kırmızı. Tek senaryoyu geçen yanlış yollar KARARLAR §65'te: A'yı hep 0 sayan yol gp15'i geçer, gp09 ayırır; alacaklı bakiyenin tamamını borç sayan yol gp09'u geçer, gp16 ve gp08 ayırır.

## DOĞRULANMADI
- Şüpheliye almadan sonra Alacak Yaz yazılmış caride sonuç değişti (şüpheli 1.000, Alacak Yaz 500, işaretli 800: A 500 → 0, gider 300 → 800). Dayanak: Alacak Yaz önce şüpheliden düşer, kapanmış çifttir. Elle senaryosu yok.
- Taksit kartlı caride ölçü denetim eşitliğinden okunur; elle senaryosu yok, izlenemeyen hâlde kâhin susar.

## DENENMEYEN
- Tam öz test, tam mutasyon, `npm run test:kahin-cari`, tohum taraması (ana oturumun). Programla karşılaştırma ve devir yapılmadı.
- SONRAKİ SÜRÜME: ödeme gününden sonra ciro edilen ya da karşılıksız çıkan çek, geriye tarihli ölçüde bugünkü durumuyla sayılır.

## Okunan dosyalar
Görev metni, `kahin-4-girdi.md` (tamamı), `kahin-3-girdi.md`; kâhin klasöründe `KARARLAR.md` (ilgili bölümler), `model.py`, `oz-test.py`, `gp*.json`; `yuk-yer.sh`. Programın kodu, testleri, sürücü ve iş listeleri okunmadı.
**Kural kayması:** `kahin-3-girdi.md`'nin yalnız §6'sı izinliydi; süzgecim yüzünden §1 – §5 ve §7 de ekrana geldi. Bunlar öbür kâhin kararlarıdır, program bilgisi içermez; kullanılmadı.
