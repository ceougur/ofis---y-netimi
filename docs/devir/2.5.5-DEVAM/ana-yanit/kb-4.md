# Cari kâhini bakımı 52 (Gider Ödemesi): BİTTİ

**Dal:** `claude/ajan-255-kb-4`, uç `b8541c86e` (taban ac3fc719d). Model son hâli 56c39af65. Süre 21:48 – 21:56 UTC.

## Sonuç
- İşaretli ödeme artık önce açık borçları, cariden alınan parayı en son kapatıyor. Gider, ödemenin kendi sırasından ölçülüyor.
- Girdinin altı örneği ve bir ek kurgu (gp08 – gp14, 72 beklenen) koddan önce elle yazıldı. Model hepsini ilk koşuda tuttu.
- Eski kâhin gp08, gp10, gp11 ve gp14'te beklenen nedenle kırmızı. gp09, gp12 ve gp13 zaten doğruydu.
- gp01 – gp07 ve k49-11'de hiçbir değer değişmedi.
- Bir uç durumda kâhin susuyor; soru aşağıda. Tam öz testi koşmadım, o sizin.

## Kanıt (`docs/kanit/2026-12-24/kb-4-*`)
| Koşu | Sonuç |
|---|---|
| Dar öz test, UTC ve Europe/Istanbul (15 senaryo, 736'sı saf denetim) | 984 / 984, çıkış 0, iki dilimde |
| Eski kâhin, gp01 – gp14 | 212'nin 12'si kırmızı, çıkış 1 (beklenen) |
| Rastgele 400 dizi: baştan işaretli = girilip hemen işaretli | 400 / 400 (14'ünde kâhin susar) |
| Aynısı, iadeli 400 dizi | 400 / 400 (139'unda susar) |
| Fark, eski ↔ yeni | 47 fark, BEKLENMEYEN 0 |

**Eski kırmızıların nedeni:**
- gp08 (4): Alacak Yaz'ın kalanı 8.000 kalıyor.
- gp10 IA (1): bakiye −10.000; iade borcu görülmüyor.
- gp11 (4): alınan parayı kapatan kısım gider sayılmıyor.
- gp14 (3): ZA'da aynı gün netleşmesi görülmüyor (+5.000), ZC'de Alacak Yaz açık kalıyor.

**İşaretsiz ödeme değişmez, koddan:** sıra yalnız `gider` işaretli satırda ayrılıyor (`model.py` 3207-3208, 2709, 2743). Ölçü yalnız işaretli kayıtta, carisi değişen işaretli ödemede ve kutu sonradan işaretlenince çağrılıyor. Öbür senaryoları koşmadım.

## Değişen anahtarlar (47)
- **gp08, k1 – k4 (24):** `hareket:y1:kalan`, `takvim|vadeTakip|projeksiyon:hareket:y1`, `takvim:cariKalemSayisi`, `projeksiyon:cari`.
- **gp10 (1):** `k1:cari:IA:bakiye`.
- **gp11 (11):**
  - yeni: `adim:z1:durum`, `adim:z1:yazilan`
  - değişen: TH'nin `bakiye` ve `gecikmis`'i, TI'nin `bakiye`'si, `takvim|vadeTakip|projeksiyon:hareket:o2TH`, `takvim:cariKalemSayisi`, `projeksiyon:cari`
  - kalkan: `k1:projeksiyon:cariToplam:TI` (yalnız kalem toplamı bakiyeye eşitken yazılır)
- **gp14 (11):** ZA'nın `bakiye` ve `gecikmis`'i, `hareket:y2:kalan`, `takvim|vadeTakip|projeksiyon:hareket:o1` ve `:y2`, `takvim:cariKalemSayisi`, `projeksiyon:cari`.

## Sürücü için
Yeni işlem türü ve yeni alan yok. Gider ayrı anahtar değil: gider = ödeme − bakiyenin değişimi. Devir eşi 31.12.2026, şu adımdan sonra: gp08 o4, gp09 z1, gp10 o2, gp11 z2, gp12 z1, gp13 o2, gp14 d1.

## Mutantlar (beşi de elle beklenende kırmızı)
| No | Yanlış yol | Yakalayan (beklenen / mutant) |
|---|---|---|
| 530 | alınan para vade sırasında kapanır | gp08 Alacak Yaz kalanı 0 / 8.000 |
| 531 | eski ölçü (borç tarafının tek başına toplamı) | gp14 ZA 0 / 5.000; gp10 IA 0 / −10.000 |
| 532 | sonradan işaretlemede yalnız avans gider | gp11 TH −2.000 / 6.000; TI −2.000 / 0 |
| 533 | sonra alınan para da gider | gp12 0 / −4.000 |
| 534 | alınan para açık borç sayılır | gp08 k1 −50.000 / −38.000 |

Ders 59 tablosu `KARARLAR.md` §64'te. gp09'u eski ölçü de geçer; onu gp14 ZA ayırır.

## KULLANICIYA SORULMALI (uç durum; eski SK-17 sorusunun uzantısı)
Kişiden 01.09'da 500 aldınız, 05.09'da ona 500 Alacak Yaz girdiniz. 10.09'da 500 Borç Yaz girdiniz, aynı gün 2.000 ödeyip gider işaretlediniz. Borç Yaz'ın 500'ü önce neyden düşer?
- **A (öneri; eski olan önce):** alınan paradan. Gider 1.500, hesap 0.
- **B:** Alacak Yaz'dan. Gider 2.000, ona 500 borçlu kalırız.
- **C:** Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).

Borç Yaz ödemeden önceki bir gündeyse iki okumada da gider 1.500.

## BAŞ MİMAR KARARI GEREKİYOR
Yok; yorumun (a) – (d) maddeleri kararlarla çelişmiyor. İki bilgi:
- "Baştan işaretlenen = hemen işaretlenen" cümlesi, ödemeden sonraki tarihli kayıt zaten varsa geçmez: (b) o güne kadarki, (c) bugünkü kayıtlara bakar. İkisini de yazıldığı gibi uyguladım.
- Ödemenin tamamı açık borcu kapatmışsa sonradan işaretleme artık gider 0 ile kabul; önceden kâhin susuyordu.

## DOĞRULANMADI
Programın bu durumlarda ne yaptığı.

## DENENMEYEN
- Tam öz test, tam mutasyon, kâhin ↔ program ve tohum taraması (ana oturumun).
- Alınan çek / senet ve ciroyla Gider Ödemesi: kod çeki alınan para sayıyor, senaryosu yok.
- Stok iadesi ve şüpheli caride alınan para + işaretli ödeme: üç kurguyu elle denedim, sayılar tuttu; kalıcı senaryosu yok.
- SONRAKİ SÜRÜME: Düzenle ile küçülen faturadan doğan avans, işaretli ödemede iade borcu gibi önce kapanıyor; girdide yazmıyor. Yeni susma kuralının kendi mutantı da yok.

## Okunan dosyalar beyanı
- **Okunan:** girdinin başlığı, okuma kuralı ve §6; `KARARLAR.md` dizini, §47, §61, §63 ve aramayla çıkan satırlar; `model.py` ve `oz-test.py`'nin ilgili bölümleri; gp senaryoları.
- **Görev metninin dışına taşan:** senaryo dilinin biçimi için `senaryolar/d*.json`'dan örnek adımlar ve `uretici.py`'den üç arama satırı; girdinin öbür bölümlerinin yalnız başlıkları.
- **Okunmayan:** program kodu, sürücü, `YAPIM-ASAMASI.json`, `BILINEN.json`, iş listeleri.

Yük 0,24 / 4 çekirdek, bellek boş 14 GB, disk boş 8 GB. Arka planda işim yok, kendi çalışma klasörümü sildim.

Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a036ba72c5e0c59bb/docs/devir/2.5.5-DEVAM/kb-4-rapor.md`
