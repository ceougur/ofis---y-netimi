# CARİ KÂHİNİ BAKIMI 51 — RAPOR (kb-3)

ANA YANIT HAZIR: kod a5718b082, dizin e02a5b956 (17:24 UTC)

## Sonuç
- S-255-33 = A modele girdi: tahsilat yazılırken yürürlükteki Dönem Kilidi faturanın gününü kapsıyorsa (eşit gün dahil), faturanın açığını aşan kısım şüpheliden düşmez. Başka normal borç yetiyorsa ondan düşer, yetmiyorsa kayıt alınmaz.
- Kilitten önce yazılmış tahsilat bozulmaz; silinip geri yüklenince sayılar aynı döner, düzeltmede aşan kısım büyütülemez.
- Kart geri yükleme sınırı (B) kural oldu, SUS kalktı. İkinci bakımın öbür maddeleri KARARLAR §63'e yazıldı, model değişmedi.
- 5 yeni senaryo (k51-01 … k51-05), 6 eski senaryonun elle tablosu değişti (k49-04, k49-05, k50-02 … k50-05), 8 yeni mutant (522 – 529), 519 anlam değiştirdi.
- Öz test (UTC, Europe/Istanbul) ve tabana göre fark: koşu sırada (SÜREN KOŞU).

## Kanıt
- Kural yorumu ve elle sayılar koddan ÖNCE: fa3ac75e6. Kod, senaryolar, mutantlar: a5718b082. Sonraki commit'ler yalnız belge ve kanıt.
- Elle tablo ↔ model (`kb-3-elle.py`), yeni ve değişen senaryolarda 0 fark.
- Eski kâhinde (6d722bb0c) aynı senaryolar: 905 denetimin 117'si kırmızı (`kb-3-eski-kirmizi.txt`).

## Eski kâhinde durum
| Senaryo | Kırmızı | Neden |
|---|---|---|
| k49-04 / -05 | 20'şer | SA ve SD'nin 800'ü kilitliyken KABUL ediliyordu |
| k50-02 / -03 / -04 | 5'er | BJ'nin geri yüklemesi SUS'tu |
| k50-05 | 5 | XA (kilit + normal borç) SUS'tu |
| k51-01 | 22 | TE KABUL; TB, TS, TM SUS |
| k51-02 | 18 | FA ve FD'nin ilk 800'ü KABUL |
| k51-03 | 6 | kilitliyken sayı yazılıyordu (yeni SUS alanı) |
| k51-04 | 6 | VB ve VC'nin düzeltmesi RET (dilde yoktu) |
| k51-05 | 5 | BL SUS'tu (sınır brüt tutarla ölçülüyordu) |

Zaten doğruydu (eski kâhinde yeşil): k49-04 / -05 SB, SC; k51-01 TA, TN, TR; k51-03'ün k0 ve k2 kontrolleri; k51-04 VA (900 eskiden de RET'ti, ama düzeltme dilde olmadığı için — bu cari tek başına eski kâhine karşı diş değildir, dişi mutant 527).

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
1. **"Kartın kalanı" (kart geri yükleme):** kartın SİLİNDİĞİ andaki Kalan'ı okundu. Brüt tutar okunsaydı, kısmen ödenmiş 600'lük kart (Kalan 300) araya para girmeden silinip geri yüklenemezdi; girdinin "arada para alınmadıysa geri gelir" sözüne aykırı. Doğrulansın.
2. **k50-05 XA:** ikinci bakımın "kilit + başka normal borç" SUS'u kalktı, değer yazıldı (A 300, B 0, C 400, bakiye 700, şüpheli 500). Dayanak girdinin (a3) kurgusu; girdi bu carinin adını anmıyor.

## DOĞRULANMADI
- Programla karşılaştırma (`npm run test:kahin-cari`), tam mutasyon koşusu ve tohum taraması ana oturumun; koşulmadı. `kos.mjs` açılmadı: `hareket_duzenle`nin bir TAHSİLATI düzeltip düzeltemediği bilinmiyor (k51-04).

## DENENMEYEN
- Kilit yürürlükteyken var olan bir tahsilatın faturaya sonradan BAĞLANMASI: dilde yalnız çek / senedin bağı değişir.
- Düzeltmede açıklama değişikliği (dilde alanı yok); fazlası olmayan tahsilatın açığa kadar büyütülmesi; kilitsiz ya da kilit altında yazılmış tahsilatın düzeltilmesi (girdide yok, kâhin böyle senaryo kabul etmez).
- Şüpheliden Çıkar'dan sonra girilen geriye tarihli bağlı tahsilat (dilde tarihi yok). Yıl sonu devrinin koyduğu kilit yalnız devir eşi olarak yazıldı.

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ (eski → yeni; — = yazılmıyordu; yeni senaryolar hariç)

## SÜRÜCÜ İÇİN
- Yeni işlem türü ve yeni anahtar YOK. YENİ KULLANIM: `hareket_duzenle {hareket: <tahsilat adımının id'si>, tutar?, tarih?}` (k51-04: 900, 800,01, 700 ve tarih 07.01.2027). Ayrıca `hareket_sil` / `hareket_geri_yukle` faturaya bağlı tahsilatta (k51-01 TR).
- YAPIM-ASAMASI.json ve BILINEN.json'a dokunulmadı: k51-* ve değişen anahtarlar orada yok.

| Devir eşi (31.12.2026) | Şu adımdan sonra devredilir | Devirden sonraki adımlar |
|---|---|---|
| k49-04 / -05 SA, SC, SD | s-SA, s-SC, s-SD | 05.01 tahsilatları (SA, SD artık RET) |
| k50-05 XA | f3-XA | 05.01 tahsilatı |
| k51-01 TA / TB, TS, TM / TE | s-TA / b-TB, b-TS, b-TM / i-TE | TE'de şüpheliye alma (02.01); 05.01 tahsilatları |
| k51-02 FA, FD | s-FA, s-FD | t-FA, t-FD; kilidin kalkması devirde yok, u-* kurulamaz |
| k51-05 BL | k2-BL | silme, geri yükleme (11, 13.01) |

Devir eşi OLMAYAN: SB, TR, k51-03, k51-04 (05.01 tahsilatı kilitten ÖNCE yazılmış); TN (bütün belgeleri 2027).

## DERS 59 ve mutantlar
Yanlış yol tablosu KARARLAR §63'te. Ayırt ETMEYEN yerler: TB'nin bakiyesi (800, fazla nereden düşerse düşsün; yalnız şüpheli sınırı 300 ↔ 500 ayırır), BF (sınır 600 = kart 600; BL bunun için eklendi).

| Mutant | Yanlış kural | Yakalayan elle senaryo | Beklenen neden |
|---|---|---|---|
| 519 (yeni anlam) | kart geri yüklemede sınır yok | 3 | k50-02 BJ KABUL |
| 522 | kilide bakılmaz | 5 | k49-04 SA ve k51-01 TE KABUL |
| 523 | geri yüklemede o anki kilit okunur | 1 | TR geri yükleme RET |
| 524 | kilitliyken her fazla reddedilir | 2 | TB, TS ve XA RET |
| 525 / 526 | kilidin günü önemsiz / eşit gün sayılmaz | 1 / 1 | TN RET / TE KABUL |
| 527 | düzeltmede fazla büyür | 1 | VA 900 KABUL |
| 528 | sınır brüt tutarla | 1 | BL RET |
| 529 (SUS kuralı) | susulmaz | 1 | k51-03 UA, UB'nin bakiyesi yazılır |

## Okunan dosyalar
kod-kb-3-istem.txt, kahin-2-ek.md, kb-1-girdi.md (§1.2; başlık listesinde öbür bölümlerin yalnız BAŞLIKLARI), kb-2-rapor.md, yuk-yer.sh; `test/bagimsiz/cari/` içinde KARARLAR.md (dizin, §61'in 1.2 bölümü, §62, bölüm başlıkları), model.py (gereken bölümler), oz-test.py (gereken bölümler), senaryolar/. Program kodu, program testleri, öbür kâhinler, iş listeleri OKUNMADI.
KURAL KAYMASI: (1) KARARLAR.md aranırken dizinin göstermediği bölümlerin tek tek satırları ekrana geldi; kâhinin kendi belgesi. (2) `test/bagimsiz/` klasörünün ve YAPIM-ASAMASI.json, BILINEN.json, kos.mjs dosyalarının yalnız AD ve satır sayısı listelendi, içleri açılmadı; ortak SENARYO-DILI.md'de bir sözcük arandı, sonuç çıkmadı.
(3) tools/kanit.mjs'nin kullanım satırları (3 satır) okundu. (4) Birkaç saniyelik elle karşılaştırma ve mutant denemeleri `yuk-yer.sh` dışında çalıştı.
