# Cari kâhini bakımı 52 — rapor (24.12.2026)

ANA YANIT HAZIR: 56c39af65 (model, 21:55 UTC)

## Sonuç
İşaretli ödeme (Gider Ödemesi) artık önce açık borçları, cariden alınan parayı en son kapatıyor; gider, ödemenin kendi sırasından ölçülüyor. Girdinin altı örneği ve bir ek kurgu (gp08 – gp14, 72 beklenen) koddan önce elle yazıldı ve tuttu.
Eski kâhin dördünde beklenen nedenle kırmızı, üçünde zaten doğruydu. Eski Gider Ödemesi senaryolarında (gp01 – gp07, k49-11) hiçbir değer değişmedi. Bir uç durumda kâhin susuyor (KULLANICIYA SORULMALI). Tam öz test koşulmadı (ana oturumun).

## Kanıt (docs/kanit/2026-12-24/kb-4-*)
| Koşu | Sonuç |
|---|---|
| Dar öz test, UTC ve Europe/Istanbul (15 senaryo: elle tablo + 736 adım adım saf denetim) | 984 / 984, çıkış 0, iki dilimde |
| Eski kâhin (ac3fc719d), gp01 – gp14 | 212'nin 12'si kırmızı, çıkış 1 (beklenen) |
| Rastgele 400 dizi: baştan işaretli = işaretsiz girilip hemen işaretli | 400 / 400 (14'ünde kâhin susar) |
| Aynısı, iadeli 400 dizi | 400 / 400 (139'unda avans tanımsız olduğundan sonradan işaretleme susar) |
| Fark (gp01 – gp14, k49-11; eski ↔ yeni) | 47 fark, BEKLENMEYEN 0 |

Eski kırmızıların nedeni:
- gp08 (4): Alacak Yaz'ın kalanı 8.000 kalıyor, ödeme eski alınan paraya gidiyor.
- gp10 IA (1): bakiye −10.000; faturayı kapatmış iade, iade borcu sayılmıyor.
- gp11 (4): alınan parayı kapatan kısım gider sayılmıyor; TH'de kâhin susuyor.
- gp14 (3): ZA'da aynı gün netleşmesi görülmüyor (bakiye 5.000); ZC'de Alacak Yaz açık kalıyor.

Zaten doğruydu: gp09, gp12, gp13 (ve gp10 IB).

İşaretsiz ödemede hiçbir şey değişmez (model.py): sıra yalnız `gider` işaretli satırda ayrılır (3207-3208; tek taraflı kuyrukta 2709 ve 2743, `_gider_mi`); ölçü yalnız işaretli kayıtta, carisi değişen işaretli ödemede ve kutu sonradan işaretlenince çağrılır (`_gider_acik`, `_gider_yer`). Öbür senaryolar koşulmadı.

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ
- gp08, k1 – k4 (24): `hareket:y1:kalan`, `takvim|vadeTakip|projeksiyon:hareket:y1`, `takvim:cariKalemSayisi`, `projeksiyon:cari`.
- gp10 (1): `k1:cari:IA:bakiye`.
- gp11 (11): yeni `adim:z1:durum`, `adim:z1:yazilan`; değişen `k1:cari:TH:bakiye`, `k1:cari:TH:gecikmis`, `k1:cari:TI:bakiye`, `takvim|vadeTakip|projeksiyon:hareket:o2TH`, `takvim:cariKalemSayisi`, `projeksiyon:cari`; kalkan `k1:projeksiyon:cariToplam:TI` (yalnız kalem toplamı bakiyeye eşitken yazılır; bakiye artık −2.000, kalem yok).
- gp14 (11): `k1:cari:ZA:bakiye`, `k1:cari:ZA:gecikmis`, `k1:hareket:y2:kalan`, `takvim|vadeTakip|projeksiyon:hareket:o1` ve `:y2`, `takvim:cariKalemSayisi`, `projeksiyon:cari`.
- gp01 – gp07, gp09, gp12, gp13, k49-11: 0.

## SÜRÜCÜ İÇİN
Yeni işlem türü ve yeni alan yok. Gider ayrı anahtar değildir: gider = ödeme − bakiyenin değişimi. Devir eşi 31.12.2026, şu adımdan sonra: gp08 o4; gp09 z1; gp10 o2; gp11 z2; gp12 z1; gp13 o2; gp14 d1.

## Mutantlar ve ders 59
| Mutant | Yanlış yol | Yakalayan (beklenen / mutant) |
|---|---|---|
| 530 | alınan para vade sırasında kapanır | gp08 k1 Alacak Yaz kalanı 0 / 8.000 |
| 531 | A, borç tarafının tek başına toplamı | gp14 ZA 0 / 5.000; gp10 IA 0 / −10.000 |
| 532 | sonradan işaretlemede yalnız avans gider | gp11 TH −2.000 / 6.000, TI −2.000 / 0 |
| 533 | sonra alınan para da gider | gp12 0 / −4.000 |
| 534 | alınan para açık borç sayılır | gp08 k1 −50.000 / −38.000 |

"Hangi yanlış kod bu testi geçerdi?" tablosu KARARLAR §64'te. gp09'u eski ölçü de geçer; onu gp14 ZA ayırır.

## KULLANICIYA SORULMALI (uç durum; kâhin susar)
Kişiden 01.09'da 500 aldınız, 05.09'da ona 500 borçlandınız (Alacak Yaz). 10.09'da ona 500 Borç Yaz girdiniz, aynı gün 2.000 ödeyip gider işaretlediniz. Borç Yaz'ın 500'ü önce neyden düşer?
- A (öneri; vadesi eski olan önce, işaretsiz ödemenin sırasıyla aynı): alınan paradan. Gider 1.500, hesap 0.
- B: Alacak Yaz'dan. Gider 2.000, ona 500 borçlu kalırız.
- C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).

Borç Yaz ödemeden önceki bir günse iki okumada da gider 1.500'dür.

## BAŞ MİMAR KARARI GEREKİYOR
Yok. Yorumun (a) – (d) maddeleri kararlarla çelişmiyor. Bilgi: "baştan işaretlenen = hemen işaretlenen" cümlesi, ödemeden sonraki tarihli kayıt varsa geçmez; (b) o güne kadarki, (c) bugünkü kayıtlara bakar. İkisi de girdide yazıldığı gibi uygulandı.

## DOĞRULANMADI
Programın bu durumlarda ne yaptığı bilinmiyor (kâhin ↔ program karşılaştırması ana oturumun).

## DENENMEYEN
- Tam öz test, tam mutasyon, kâhin ↔ program, tohum taraması (ana oturumun).
- Alınan çek / senet ve ciro ile Gider Ödemesi: kod çeki alınan para sayar, senaryosu yok.
- Faturasız stok iadesi ve şüpheli caride alınan para + işaretli ödeme: üç kurgu elle denendi, sayılar tuttu; senaryosu yok.
- SONRAKİ SÜRÜME: Düzenle ile küçülen faturadan doğan avans, işaretli ödemede iade borcu gibi önce kapanır; girdide yazmıyor.

## Okunan dosyalar beyanı
Girdinin başlığı, okuma kuralı ve §6; KARARLAR.md dizini, bölüm başlıkları, §47, §61, §63 ve aramayla çıkan tek tek satırlar; model.py ve oz-test.py'nin ilgili bölümleri; gp senaryoları. Program kodu, sürücü, YAPIM-ASAMASI.json, BILINEN.json ve iş listeleri okunmadı.
Açıkça: (1) senaryo dilinin biçimi için senaryolar/d*.json dosyalarından örnek adımlar ve uretici.py'den üç arama satırı da okundu; (2) CLAUDE.md bağlamımda yüklüydü; (3) girdideki bölüm başlıkları (§1 – §7) listelendi, öbür bölümlerin metni okunmadı.
